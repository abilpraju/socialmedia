import { io } from 'socket.io-client';

let socket = null;

// Store reference will be set when needed
let storeRef = null;

export const setStoreReference = (store) => {
  storeRef = store;
};

export const setupSocketConnection = () => {
  if (!storeRef) {
    console.warn('Store reference not set');
    return;
  }

  const state = storeRef.getState();
  const { accessToken, isAuthenticated } = state.auth;

  if (!isAuthenticated || !accessToken) {
    console.warn('Cannot setup socket connection: User not authenticated');
    return;
  }

  if (socket && socket.connected) {
    console.log('Socket already connected');
    return;
  }

  socket = io(process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000', {
    auth: {
      token: accessToken,
    },
    transports: ['websocket', 'polling'],
  });

  // Connection events
  socket.on('connect', () => {
    console.log('Socket connected:', socket.id);
  });

  socket.on('disconnect', (reason) => {
    console.log('Socket disconnected:', reason);
  });

  socket.on('connect_error', (error) => {
    console.error('Socket connection error:', error);
  });

  // Chat events
  socket.on('new_message', (data) => {
    console.log('New message received:', data);
    // Dispatch will be handled by components
  });

  socket.on('message_updated', (data) => {
    console.log('Message updated:', data);
  });

  socket.on('message_deleted', (data) => {
    console.log('Message deleted:', data);
  });

  socket.on('user_typing', (data) => {
    console.log('User typing:', data);
  });

  socket.on('user_stopped_typing', (data) => {
    console.log('User stopped typing:', data);
  });

  socket.on('message_reaction', (data) => {
    console.log('Message reaction:', data);
  });

  socket.on('message_read', (data) => {
    console.log('Message read:', data);
  });

  // User events
  socket.on('user_online', (user) => {
    console.log('User online:', user);
  });

  socket.on('user_offline', (user) => {
    console.log('User offline:', user);
  });

  socket.on('status_update', (data) => {
    console.log('Status update:', data);
  });

  // Post events
  socket.on('new_post', (data) => {
    console.log('New post:', data);
  });

  socket.on('post_updated', (data) => {
    console.log('Post updated:', data);
  });

  // Notification events
  socket.on('notification', (notification) => {
    console.log('Notification received:', notification);
  });

  // Error events
  socket.on('error', (error) => {
    console.error('Socket error:', error);
  });
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

// Socket event emitters
export const joinChat = (chatId) => {
  if (socket) {
    socket.emit('join_chat', { chatId });
  }
};

export const leaveChat = (chatId) => {
  if (socket) {
    socket.emit('leave_chat', { chatId });
  }
};

export const sendMessage = (data) => {
  if (socket) {
    socket.emit('send_message', data);
  }
};

export const startTyping = (chatId) => {
  if (socket) {
    socket.emit('typing_start', { chatId });
  }
};

export const stopTyping = (chatId) => {
  if (socket) {
    socket.emit('typing_stop', { chatId });
  }
};

export const addReaction = (messageId, emoji) => {
  if (socket) {
    socket.emit('add_reaction', { messageId, emoji });
  }
};

export const markAsRead = (chatId, messageId = null) => {
  if (socket) {
    socket.emit('mark_read', { chatId, messageId });
  }
};

export const updateStatus = (status) => {
  if (socket) {
    socket.emit('update_status', status);
  }
};

export const getSocket = () => socket;

export const isSocketConnected = () => socket && socket.connected;