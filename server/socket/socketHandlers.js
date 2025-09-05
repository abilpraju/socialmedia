const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Message = require('../models/Message');
const Chat = require('../models/Chat');
const Notification = require('../models/Notification');

// Store active connections
const activeConnections = new Map();

// Authenticate socket connection
const authenticateSocket = async (token) => {
  try {
    if (!token) {
      throw new Error('No token provided');
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).select('-password');
    
    if (!user || !user.isActive) {
      throw new Error('Invalid or inactive user');
    }

    return user;
  } catch (error) {
    throw new Error('Authentication failed');
  }
};

// Setup Socket.IO handlers
const setupSocketHandlers = (io) => {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];
      const user = await authenticateSocket(token);
      socket.userId = user._id.toString();
      socket.user = user;
      next();
    } catch (error) {
      next(new Error('Authentication failed'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`User ${socket.user.username} connected with socket ${socket.id}`);
    
    // Store connection
    activeConnections.set(socket.userId, socket);

    // Join user to their personal room
    socket.join(`user_${socket.userId}`);

    // Update user's last active status
    socket.user.updateLastActive();

    // Handle joining chat rooms
    socket.on('join_chat', async (chatId) => {
      try {
        const chat = await Chat.findById(chatId);
        if (!chat || !chat.isActive) {
          socket.emit('error', { message: 'Chat not found' });
          return;
        }

        if (!chat.isParticipant(socket.userId)) {
          socket.emit('error', { message: 'Not authorized to join this chat' });
          return;
        }

        socket.join(`chat_${chatId}`);
        socket.emit('joined_chat', { chatId });
        
        // Notify others in the chat
        socket.to(`chat_${chatId}`).emit('user_joined', {
          chatId,
          user: {
            id: socket.user._id,
            username: socket.user.username,
            firstName: socket.user.firstName,
            lastName: socket.user.lastName
          }
        });
      } catch (error) {
        console.error('Join chat error:', error);
        socket.emit('error', { message: 'Failed to join chat' });
      }
    });

    // Handle leaving chat rooms
    socket.on('leave_chat', (chatId) => {
      socket.leave(`chat_${chatId}`);
      socket.emit('left_chat', { chatId });
      
      // Notify others in the chat
      socket.to(`chat_${chatId}`).emit('user_left', {
        chatId,
        user: {
          id: socket.user._id,
          username: socket.user.username
        }
      });
    });

    // Handle sending messages
    socket.on('send_message', async (data) => {
      try {
        const { chatId, content, messageType = 'text', media, replyTo } = data;

        // Verify chat exists and user is participant
        const chat = await Chat.findById(chatId);
        if (!chat || !chat.isActive) {
          socket.emit('error', { message: 'Chat not found' });
          return;
        }

        if (!chat.isParticipant(socket.userId)) {
          socket.emit('error', { message: 'Not authorized to send messages to this chat' });
          return;
        }

        // Create message
        const messageData = {
          sender: socket.userId,
          chat: chatId,
          content,
          messageType
        };

        if (media && media.length > 0) {
          messageData.media = media;
        }

        if (replyTo) {
          messageData.replyTo = replyTo;
        }

        const message = new Message(messageData);
        await message.save();

        // Update chat's last message and activity
        await Chat.findByIdAndUpdate(chatId, {
          lastMessage: message._id,
          lastActivity: new Date()
        });

        // Populate message data
        await message.populate('sender', 'username firstName lastName profilePicture isVerified');
        if (replyTo) {
          await message.populate('replyTo');
          await message.populate('replyTo.sender', 'username firstName lastName profilePicture');
        }

        // Emit message to all participants in the chat
        io.to(`chat_${chatId}`).emit('new_message', {
          message,
          chatId
        });

        // Create notifications for other participants
        const otherParticipants = chat.participants
          .filter(p => p.user.toString() !== socket.userId)
          .map(p => p.user);

        for (const participantId of otherParticipants) {
          // Check if participant is online
          const participantSocket = activeConnections.get(participantId.toString());
          
          if (!participantSocket) {
            // Create notification for offline users
            await Notification.createNotification({
              recipient: participantId,
              sender: socket.userId,
              type: 'message',
              title: 'New Message',
              message: `${socket.user.firstName} ${socket.user.lastName} sent you a message`,
              data: { chatId, messageId: message._id }
            });
          }
        }
      } catch (error) {
        console.error('Send message error:', error);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    // Handle typing indicators
    socket.on('typing_start', (data) => {
      const { chatId } = data;
      socket.to(`chat_${chatId}`).emit('user_typing', {
        chatId,
        user: {
          id: socket.user._id,
          username: socket.user.username
        }
      });
    });

    socket.on('typing_stop', (data) => {
      const { chatId } = data;
      socket.to(`chat_${chatId}`).emit('user_stopped_typing', {
        chatId,
        user: {
          id: socket.user._id,
          username: socket.user.username
        }
      });
    });

    // Handle message reactions
    socket.on('add_reaction', async (data) => {
      try {
        const { messageId, emoji } = data;

        const message = await Message.findById(messageId);
        if (!message || !message.isActive) {
          socket.emit('error', { message: 'Message not found' });
          return;
        }

        // Check if user is participant in the chat
        const chat = await Chat.findById(message.chat);
        if (!chat.isParticipant(socket.userId)) {
          socket.emit('error', { message: 'Not authorized to react to this message' });
          return;
        }

        await message.addReaction(socket.userId, emoji);

        // Emit reaction to all participants in the chat
        io.to(`chat_${message.chat}`).emit('message_reaction', {
          messageId,
          reactions: message.reactions
        });
      } catch (error) {
        console.error('Add reaction error:', error);
        socket.emit('error', { message: 'Failed to add reaction' });
      }
    });

    // Handle message read receipts
    socket.on('mark_read', async (data) => {
      try {
        const { chatId, messageId } = data;

        // Verify chat exists and user is participant
        const chat = await Chat.findById(chatId);
        if (!chat || !chat.isActive) {
          socket.emit('error', { message: 'Chat not found' });
          return;
        }

        if (!chat.isParticipant(socket.userId)) {
          socket.emit('error', { message: 'Not authorized to access this chat' });
          return;
        }

        // Mark message as read
        if (messageId) {
          await Message.findByIdAndUpdate(messageId, {
            isRead: true,
            readAt: new Date()
          });
        } else {
          // Mark all messages in chat as read
          await Message.updateMany(
            {
              chat: chatId,
              recipient: socket.userId,
              isRead: false
            },
            {
              isRead: true,
              readAt: new Date()
            }
          );
        }

        // Emit read receipt to other participants
        socket.to(`chat_${chatId}`).emit('message_read', {
          chatId,
          messageId,
          user: {
            id: socket.user._id,
            username: socket.user.username
          }
        });
      } catch (error) {
        console.error('Mark read error:', error);
        socket.emit('error', { message: 'Failed to mark as read' });
      }
    });

    // Handle online status
    socket.on('update_status', (status) => {
      // Emit status update to user's followers
      socket.to(`user_${socket.userId}`).emit('status_update', {
        user: {
          id: socket.user._id,
          username: socket.user.username
        },
        status
      });
    });

    // Handle disconnect
    socket.on('disconnect', () => {
      console.log(`User ${socket.user.username} disconnected`);
      activeConnections.delete(socket.userId);
      
      // Emit offline status to user's followers
      socket.broadcast.emit('user_offline', {
        user: {
          id: socket.user._id,
          username: socket.user.username
        }
      });
    });
  });

  // Handle errors
  io.on('error', (error) => {
    console.error('Socket.IO error:', error);
  });
};

// Get online users
const getOnlineUsers = () => {
  return Array.from(activeConnections.values()).map(socket => ({
    id: socket.user._id,
    username: socket.user.username,
    firstName: socket.user.firstName,
    lastName: socket.user.lastName,
    profilePicture: socket.user.profilePicture
  }));
};

// Send notification to user
const sendNotificationToUser = (userId, notification) => {
  const socket = activeConnections.get(userId.toString());
  if (socket) {
    socket.emit('notification', notification);
  }
};

// Send message to chat
const sendMessageToChat = (chatId, message) => {
  io.to(`chat_${chatId}`).emit('new_message', message);
};

module.exports = {
  setupSocketHandlers,
  getOnlineUsers,
  sendNotificationToUser,
  sendMessageToChat
};
