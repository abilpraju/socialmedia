import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';

// Async thunks
export const getChats = createAsyncThunk(
  'chat/getChats',
  async (_, { rejectWithValue }) => {
    try {
      const { messageAPI } = await import('../../services/api');
      const response = await messageAPI.getChats();
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to get chats');
    }
  }
);

export const getChatMessages = createAsyncThunk(
  'chat/getChatMessages',
  async ({ chatId, params }, { rejectWithValue }) => {
    try {
      const { messageAPI } = await import('../../services/api');
      const response = await messageAPI.getChatMessages(chatId, params);
      return { chatId, messages: response.data.messages };
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to get messages');
    }
  }
);

export const sendMessage = createAsyncThunk(
  'chat/sendMessage',
  async (data, { rejectWithValue }) => {
    try {
      const { messageAPI } = await import('../../services/api');
      const response = await messageAPI.sendMessage(data);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to send message');
    }
  }
);

export const createChat = createAsyncThunk(
  'chat/createChat',
  async (data, { rejectWithValue }) => {
    try {
      const { messageAPI } = await import('../../services/api');
      const response = await messageAPI.createChat(data);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to create chat');
    }
  }
);

export const createGroupChat = createAsyncThunk(
  'chat/createGroupChat',
  async (data, { rejectWithValue }) => {
    try {
      const { messageAPI } = await import('../../services/api');
      const response = await messageAPI.createGroupChat(data);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to create group chat');
    }
  }
);

export const markAsRead = createAsyncThunk(
  'chat/markAsRead',
  async (chatId, { rejectWithValue }) => {
    try {
      const { messageAPI } = await import('../../services/api');
      await messageAPI.markAsRead(chatId);
      return chatId;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to mark as read');
    }
  }
);

const initialState = {
  chats: [],
  currentChat: null,
  messages: {},
  activeChats: [], // Changed from Set to Array for serialization
  onlineUsers: [],
  typingUsers: {},
  isLoading: false,
  error: null,
};

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setCurrentChat: (state, action) => {
      state.currentChat = action.payload;
    },
    clearCurrentChat: (state) => {
      state.currentChat = null;
    },
    addMessage: (state, action) => {
      const { chatId, message } = action.payload;
      if (!state.messages[chatId]) {
        state.messages[chatId] = [];
      }
      state.messages[chatId].push(message);
    },
    updateMessage: (state, action) => {
      const { chatId, messageId, updates } = action.payload;
      if (state.messages[chatId]) {
        const messageIndex = state.messages[chatId].findIndex(m => m._id === messageId);
        if (messageIndex !== -1) {
          state.messages[chatId][messageIndex] = { ...state.messages[chatId][messageIndex], ...updates };
        }
      }
    },
    removeMessage: (state, action) => {
      const { chatId, messageId } = action.payload;
      if (state.messages[chatId]) {
        state.messages[chatId] = state.messages[chatId].filter(m => m._id !== messageId);
      }
    },
    setTypingUser: (state, action) => {
      const { chatId, userId, isTyping } = action.payload;
      if (!state.typingUsers[chatId]) {
        state.typingUsers[chatId] = [];
      }
      if (isTyping) {
        if (!state.typingUsers[chatId].includes(userId)) {
          state.typingUsers[chatId].push(userId);
        }
      } else {
        state.typingUsers[chatId] = state.typingUsers[chatId].filter(id => id !== userId);
      }
    },
    setOnlineUsers: (state, action) => {
      state.onlineUsers = action.payload;
    },
    addOnlineUser: (state, action) => {
      const user = action.payload;
      if (!state.onlineUsers.find(u => u.id === user.id)) {
        state.onlineUsers.push(user);
      }
    },
    removeOnlineUser: (state, action) => {
      const userId = action.payload;
      state.onlineUsers = state.onlineUsers.filter(u => u.id !== userId);
    },
    updateChatLastMessage: (state, action) => {
      const { chatId, message } = action.payload;
      const chat = state.chats.find(c => c._id === chatId);
      if (chat) {
        chat.lastMessage = message;
        chat.lastActivity = new Date();
      }
    },
    markChatAsRead: (state, action) => {
      const chatId = action.payload;
      const chat = state.chats.find(c => c._id === chatId);
      if (chat) {
        chat.unreadCount = 0;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Get Chats
      .addCase(getChats.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(getChats.fulfilled, (state, action) => {
        state.isLoading = false;
        state.chats = action.payload.chats;
        state.error = null;
      })
      .addCase(getChats.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      // Get Chat Messages
      .addCase(getChatMessages.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(getChatMessages.fulfilled, (state, action) => {
        state.isLoading = false;
        const { chatId, messages } = action.payload;
        state.messages[chatId] = messages;
        state.error = null;
      })
      .addCase(getChatMessages.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      // Send Message
      .addCase(sendMessage.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(sendMessage.fulfilled, (state, action) => {
        state.isLoading = false;
        const { chatId, messageData } = action.payload;
        if (!state.messages[chatId]) {
          state.messages[chatId] = [];
        }
        state.messages[chatId].push(messageData);
        state.error = null;
      })
      .addCase(sendMessage.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      // Create Chat
      .addCase(createChat.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(createChat.fulfilled, (state, action) => {
        state.isLoading = false;
        state.chats.unshift(action.payload.chat);
        state.error = null;
      })
      .addCase(createChat.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      // Create Group Chat
      .addCase(createGroupChat.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(createGroupChat.fulfilled, (state, action) => {
        state.isLoading = false;
        state.chats.unshift(action.payload.chat);
        state.error = null;
      })
      .addCase(createGroupChat.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      // Mark As Read
      .addCase(markAsRead.fulfilled, (state, action) => {
        const chatId = action.payload;
        if (state.messages[chatId]) {
          state.messages[chatId].forEach(message => {
            message.isRead = true;
            message.readAt = new Date();
          });
        }
      });
  },
});

export const {
  clearError,
  setCurrentChat,
  clearCurrentChat,
  addMessage,
  updateMessage,
  removeMessage,
  setTypingUser,
  setOnlineUsers,
  addOnlineUser,
  removeOnlineUser,
  updateChatLastMessage,
  markChatAsRead,
} = chatSlice.actions;

export default chatSlice.reducer;
