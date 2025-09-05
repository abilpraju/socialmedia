import axios from 'axios';

// Store reference will be set when needed
let storeRef = null;

export const setStoreReference = (store) => {
  storeRef = store;
};

// Create axios instance
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    if (storeRef) {
      const state = storeRef.getState();
      const token = state.auth.accessToken;
      
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle token refresh
api.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error) => {
    const originalRequest = error.config;
    
    if (error.response?.status === 401 && !originalRequest._retry && storeRef) {
      originalRequest._retry = true;
      
      const state = storeRef.getState();
      const refreshToken = state.auth.refreshToken;
      
      if (refreshToken) {
        try {
          const response = await axios.post(
            `${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/auth/refresh`,
            { refreshToken }
          );
          
          const { accessToken, refreshToken: newRefreshToken } = response.data;
          
          // Update store with new tokens
          storeRef.dispatch({
            type: 'auth/setCredentials',
            payload: {
              user: state.auth.user,
              accessToken,
              refreshToken: newRefreshToken,
            },
          });
          
          // Retry original request with new token
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return api(originalRequest);
        } catch (refreshError) {
          // Refresh failed, logout user
          const { clearCredentials } = require('../store/slices/authSlice');
          storeRef.dispatch(clearCredentials());
          window.location.href = '/login';
          return Promise.reject(refreshError);
        }
      } else {
        // No refresh token, logout user
        const { clearCredentials } = require('../store/slices/authSlice');
        storeRef.dispatch(clearCredentials());
        window.location.href = '/login';
      }
    }
    
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  logout: () => api.post('/auth/logout'),
  refreshToken: (refreshToken) => api.post('/auth/refresh', { refreshToken }),
  verifyToken: () => api.get('/auth/verify'),
  getMe: () => api.get('/auth/me'),
};

// User API
export const userAPI = {
  getProfile: (userId) => api.get(`/users/${userId}`),
  updateProfile: (data) => api.put('/users/profile', data),
  changePassword: (data) => api.put('/users/password', data),
  followUser: (userId) => api.post(`/users/${userId}/follow`),
  unfollowUser: (userId) => api.delete(`/users/${userId}/follow`),
  getFollowers: (userId, params) => api.get(`/users/${userId}/followers`, { params }),
  getFollowing: (userId, params) => api.get(`/users/${userId}/following`, { params }),
  searchUsers: (params) => api.get('/users/search', { params }),
  getSuggestions: (params) => api.get('/users/suggestions', { params }),
  updatePreferences: (data) => api.put('/users/preferences', data),
  updateAISettings: (data) => api.put('/users/ai-settings', data),
};

// Post API
export const postAPI = {
  createPost: (data) => api.post('/posts', data),
  getFeed: (params) => api.get('/posts/feed', { params }),
  getUserPosts: (userId, params) => api.get(`/posts/user/${userId}`, { params }),
  getPost: (postId) => api.get(`/posts/${postId}`),
  likePost: (postId) => api.post(`/posts/${postId}/like`),
  sharePost: (postId) => api.post(`/posts/${postId}/share`),
  savePost: (postId) => api.post(`/posts/${postId}/save`),
  updatePost: (postId, data) => api.put(`/posts/${postId}`, data),
  deletePost: (postId) => api.delete(`/posts/${postId}`),
  getTrending: (params) => api.get('/posts/trending', { params }),
  searchPosts: (params) => api.get('/posts/search', { params }),
};

// Comment API
export const commentAPI = {
  createComment: (data) => api.post('/comments', data),
  getPostComments: (postId, params) => api.get(`/comments/post/${postId}`, { params }),
  getComment: (commentId) => api.get(`/comments/${commentId}`),
  likeComment: (commentId) => api.post(`/comments/${commentId}/like`),
  updateComment: (commentId, data) => api.put(`/comments/${commentId}`, data),
  deleteComment: (commentId) => api.delete(`/comments/${commentId}`),
  getCommentReplies: (commentId, params) => api.get(`/comments/${commentId}/replies`, { params }),
};

// Message API
export const messageAPI = {
  createChat: (data) => api.post('/messages/chat', data),
  createGroupChat: (data) => api.post('/messages/chat/group', data),
  getChats: () => api.get('/messages/chats'),
  getChatMessages: (chatId, params) => api.get(`/messages/chat/${chatId}/messages`, { params }),
  sendMessage: (data) => api.post('/messages/send', data),
  markAsRead: (chatId) => api.put(`/messages/chat/${chatId}/read`),
  addReaction: (messageId, data) => api.post(`/messages/${messageId}/reaction`, data),
  removeReaction: (messageId) => api.delete(`/messages/${messageId}/reaction`),
  deleteMessage: (messageId) => api.delete(`/messages/${messageId}`),
};

// AI API
export const aiAPI = {
  moderateContent: (data) => api.post('/ai/moderate', data),
  generateContent: (data) => api.post('/ai/generate-content', data),
  analyzeSentiment: (data) => api.post('/ai/sentiment', data),
  getChatbotResponse: (data) => api.post('/ai/chatbot', data),
  getPersonalizedFeed: (params) => api.get('/ai/personalized-feed', { params }),
  getUserRecommendations: (params) => api.get('/ai/user-recommendations', { params }),
  summarizeContent: (data) => api.post('/ai/summarize', data),
  autoModerate: (data) => api.post('/ai/auto-moderate', data),
};

// Upload API
export const uploadAPI = {
  uploadImage: (formData) => api.post('/upload/image', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  }),
  uploadVideo: (formData) => api.post('/upload/video', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  }),
  uploadMultiple: (formData) => api.post('/upload/multiple', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  }),
};

// Notification API
export const notificationAPI = {
  getNotifications: (params) => api.get('/notifications', { params }),
  markAsRead: (notificationId) => api.put(`/notifications/${notificationId}/read`),
  markAllAsRead: () => api.put('/notifications/read-all'),
  deleteNotification: (notificationId) => api.delete(`/notifications/${notificationId}`),
};

export default api;
