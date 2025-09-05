const express = require('express');
const Message = require('../models/Message');
const Chat = require('../models/Chat');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { authenticateToken } = require('../middleware/auth');
const { validateMessage } = require('../middleware/validation');

const router = express.Router();

// Create or get chat
router.post('/chat', authenticateToken, async (req, res) => {
  try {
    const { participantId } = req.body;
    const currentUserId = req.user._id;

    if (participantId === currentUserId.toString()) {
      return res.status(400).json({ message: 'Cannot create chat with yourself' });
    }

    // Check if participant exists
    const participant = await User.findById(participantId);
    if (!participant || !participant.isActive) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if private chat already exists
    let chat = await Chat.findOne({
      type: 'private',
      participants: {
        $all: [currentUserId, participantId]
      }
    });

    if (!chat) {
      // Create new private chat
      chat = new Chat({
        type: 'private',
        participants: [
          { user: currentUserId, role: 'member' },
          { user: participantId, role: 'member' }
        ],
        createdBy: currentUserId
      });
      await chat.save();
    }

    // Populate participants
    await chat.populate('participants.user', 'username firstName lastName profilePicture isVerified');

    res.json({ chat });
  } catch (error) {
    console.error('Create chat error:', error);
    res.status(500).json({ message: 'Failed to create chat' });
  }
});

// Create group chat
router.post('/chat/group', authenticateToken, async (req, res) => {
  try {
    const { name, description, participantIds } = req.body;
    const currentUserId = req.user._id;

    if (!participantIds || participantIds.length === 0) {
      return res.status(400).json({ message: 'At least one participant is required' });
    }

    // Add current user to participants
    const allParticipants = [currentUserId, ...participantIds];

    // Check if all participants exist
    const participants = await User.find({
      _id: { $in: allParticipants },
      isActive: true
    });

    if (participants.length !== allParticipants.length) {
      return res.status(400).json({ message: 'One or more participants not found' });
    }

    const chat = new Chat({
      name,
      description,
      type: 'group',
      participants: allParticipants.map(id => ({
        user: id,
        role: id.toString() === currentUserId.toString() ? 'admin' : 'member'
      })),
      createdBy: currentUserId
    });

    await chat.save();
    await chat.populate('participants.user', 'username firstName lastName profilePicture isVerified');

    res.status(201).json({ chat });
  } catch (error) {
    console.error('Create group chat error:', error);
    res.status(500).json({ message: 'Failed to create group chat' });
  }
});

// Get user's chats
router.get('/chats', authenticateToken, async (req, res) => {
  try {
    const currentUserId = req.user._id;

    const chats = await Chat.find({
      'participants.user': currentUserId,
      isActive: true
    })
    .populate('participants.user', 'username firstName lastName profilePicture isVerified')
    .populate('lastMessage')
    .populate('lastMessage.sender', 'username firstName lastName profilePicture')
    .sort({ lastActivity: -1 });

    res.json({ chats });
  } catch (error) {
    console.error('Get chats error:', error);
    res.status(500).json({ message: 'Failed to get chats' });
  }
});

// Get chat messages
router.get('/chat/:chatId/messages', authenticateToken, async (req, res) => {
  try {
    const { chatId } = req.params;
    const { page = 1, limit = 50 } = req.query;
    const currentUserId = req.user._id;

    // Check if user is participant
    const chat = await Chat.findById(chatId);
    if (!chat || !chat.isActive) {
      return res.status(404).json({ message: 'Chat not found' });
    }

    if (!chat.isParticipant(currentUserId)) {
      return res.status(403).json({ message: 'Not authorized to view this chat' });
    }

    const messages = await Message.find({
      chat: chatId,
      isActive: true
    })
    .populate('sender', 'username firstName lastName profilePicture isVerified')
    .populate('replyTo')
    .populate('replyTo.sender', 'username firstName lastName profilePicture')
    .sort({ createdAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);

    res.json({ messages: messages.reverse() });
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ message: 'Failed to get messages' });
  }
});

// Send message
router.post('/send', authenticateToken, validateMessage, async (req, res) => {
  try {
    const { content, chatId, messageType = 'text', media, replyTo } = req.body;
    const senderId = req.user._id;

    // Check if chat exists and user is participant
    const chat = await Chat.findById(chatId);
    if (!chat || !chat.isActive) {
      return res.status(404).json({ message: 'Chat not found' });
    }

    if (!chat.isParticipant(senderId)) {
      return res.status(403).json({ message: 'Not authorized to send messages to this chat' });
    }

    const messageData = {
      sender: senderId,
      chat: chatId,
      messageType
    };

    if (content) {
      messageData.content = content;
    }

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

    // Create notifications for other participants
    const otherParticipants = chat.participants
      .filter(p => p.user.toString() !== senderId)
      .map(p => p.user);

    for (const participantId of otherParticipants) {
      await Notification.createNotification({
        recipient: participantId,
        sender: senderId,
        type: 'message',
        title: 'New Message',
        message: `${req.user.firstName} ${req.user.lastName} sent you a message`,
        data: { chatId, messageId: message._id }
      });
    }

    res.status(201).json({
      message: 'Message sent successfully',
      messageData: message
    });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ message: 'Failed to send message' });
  }
});

// Mark messages as read
router.put('/chat/:chatId/read', authenticateToken, async (req, res) => {
  try {
    const { chatId } = req.params;
    const currentUserId = req.user._id;

    // Check if user is participant
    const chat = await Chat.findById(chatId);
    if (!chat || !chat.isActive) {
      return res.status(404).json({ message: 'Chat not found' });
    }

    if (!chat.isParticipant(currentUserId)) {
      return res.status(403).json({ message: 'Not authorized to access this chat' });
    }

    // Mark all unread messages in this chat as read
    await Message.updateMany(
      {
        chat: chatId,
        recipient: currentUserId,
        isRead: false
      },
      {
        isRead: true,
        readAt: new Date()
      }
    );

    // Update participant's last read message
    await Chat.updateOne(
      { _id: chatId, 'participants.user': currentUserId },
      { $set: { 'participants.$.lastReadMessage': null } }
    );

    res.json({ message: 'Messages marked as read' });
  } catch (error) {
    console.error('Mark messages as read error:', error);
    res.status(500).json({ message: 'Failed to mark messages as read' });
  }
});

// Add reaction to message
router.post('/:messageId/reaction', authenticateToken, async (req, res) => {
  try {
    const { messageId } = req.params;
    const { emoji } = req.body;
    const userId = req.user._id;

    const message = await Message.findById(messageId);
    if (!message || !message.isActive) {
      return res.status(404).json({ message: 'Message not found' });
    }

    // Check if user is participant in the chat
    const chat = await Chat.findById(message.chat);
    if (!chat.isParticipant(userId)) {
      return res.status(403).json({ message: 'Not authorized to react to this message' });
    }

    await message.addReaction(userId, emoji);

    res.json({ 
      message: 'Reaction added successfully',
      reactions: message.reactions
    });
  } catch (error) {
    console.error('Add reaction error:', error);
    res.status(500).json({ message: 'Failed to add reaction' });
  }
});

// Remove reaction from message
router.delete('/:messageId/reaction', authenticateToken, async (req, res) => {
  try {
    const { messageId } = req.params;
    const userId = req.user._id;

    const message = await Message.findById(messageId);
    if (!message || !message.isActive) {
      return res.status(404).json({ message: 'Message not found' });
    }

    // Check if user is participant in the chat
    const chat = await Chat.findById(message.chat);
    if (!chat.isParticipant(userId)) {
      return res.status(403).json({ message: 'Not authorized to remove reaction from this message' });
    }

    await message.removeReaction(userId);

    res.json({ 
      message: 'Reaction removed successfully',
      reactions: message.reactions
    });
  } catch (error) {
    console.error('Remove reaction error:', error);
    res.status(500).json({ message: 'Failed to remove reaction' });
  }
});

// Delete message
router.delete('/:messageId', authenticateToken, async (req, res) => {
  try {
    const { messageId } = req.params;
    const userId = req.user._id;

    const message = await Message.findById(messageId);
    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    // Check if user is the sender or admin
    const chat = await Chat.findById(message.chat);
    if (message.sender.toString() !== userId && 
        chat.getParticipantRole(userId) !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to delete this message' });
    }

    // Soft delete
    message.isActive = false;
    await message.save();

    res.json({ message: 'Message deleted successfully' });
  } catch (error) {
    console.error('Delete message error:', error);
    res.status(500).json({ message: 'Failed to delete message' });
  }
});

module.exports = router;
