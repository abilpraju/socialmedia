import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  theme: 'light',
  sidebarOpen: true,
  mobileMenuOpen: false,
  modal: {
    isOpen: false,
    type: null,
    data: null,
  },
  toast: {
    isVisible: false,
    message: '',
    type: 'info',
  },
  loading: {
    global: false,
    auth: false,
    posts: false,
    chat: false,
  },
  search: {
    query: '',
    results: [],
    isOpen: false,
  },
  ai: {
    chatbotOpen: false,
    moderationEnabled: true,
    personalizationEnabled: true,
  },
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setTheme: (state, action) => {
      state.theme = action.payload;
      localStorage.setItem('theme', action.payload);
    },
    toggleSidebar: (state) => {
      state.sidebarOpen = !state.sidebarOpen;
    },
    setSidebarOpen: (state, action) => {
      state.sidebarOpen = action.payload;
    },
    toggleMobileMenu: (state) => {
      state.mobileMenuOpen = !state.mobileMenuOpen;
    },
    setMobileMenuOpen: (state, action) => {
      state.mobileMenuOpen = action.payload;
    },
    openModal: (state, action) => {
      state.modal = {
        isOpen: true,
        type: action.payload.type,
        data: action.payload.data || null,
      };
    },
    closeModal: (state) => {
      state.modal = {
        isOpen: false,
        type: null,
        data: null,
      };
    },
    showToast: (state, action) => {
      state.toast = {
        isVisible: true,
        message: action.payload.message,
        type: action.payload.type || 'info',
      };
    },
    hideToast: (state) => {
      state.toast = {
        isVisible: false,
        message: '',
        type: 'info',
      };
    },
    setLoading: (state, action) => {
      const { key, value } = action.payload;
      state.loading[key] = value;
    },
    setSearchQuery: (state, action) => {
      state.search.query = action.payload;
    },
    setSearchResults: (state, action) => {
      state.search.results = action.payload;
    },
    setSearchOpen: (state, action) => {
      state.search.isOpen = action.payload;
    },
    clearSearch: (state) => {
      state.search = {
        query: '',
        results: [],
        isOpen: false,
      };
    },
    toggleChatbot: (state) => {
      state.ai.chatbotOpen = !state.ai.chatbotOpen;
    },
    setChatbotOpen: (state, action) => {
      state.ai.chatbotOpen = action.payload;
    },
    setModerationEnabled: (state, action) => {
      state.ai.moderationEnabled = action.payload;
    },
    setPersonalizationEnabled: (state, action) => {
      state.ai.personalizationEnabled = action.payload;
    },
    resetUI: (state) => {
      return { ...initialState, theme: state.theme };
    },
  },
});

export const {
  setTheme,
  toggleSidebar,
  setSidebarOpen,
  toggleMobileMenu,
  setMobileMenuOpen,
  openModal,
  closeModal,
  showToast,
  hideToast,
  setLoading,
  setSearchQuery,
  setSearchResults,
  setSearchOpen,
  clearSearch,
  toggleChatbot,
  setChatbotOpen,
  setModerationEnabled,
  setPersonalizationEnabled,
  resetUI,
} = uiSlice.actions;

export default uiSlice.reducer;
