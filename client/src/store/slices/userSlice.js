import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';

// Async thunks
export const getProfile = createAsyncThunk(
  'user/getProfile',
  async (userId, { rejectWithValue }) => {
    try {
      const { userAPI } = await import('../../services/api');
      const response = await userAPI.getProfile(userId);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to get profile');
    }
  }
);

export const updateProfile = createAsyncThunk(
  'user/updateProfile',
  async (data, { rejectWithValue }) => {
    try {
      const { userAPI } = await import('../../services/api');
      const response = await userAPI.updateProfile(data);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to update profile');
    }
  }
);

export const followUser = createAsyncThunk(
  'user/followUser',
  async (userId, { rejectWithValue }) => {
    try {
      const { userAPI } = await import('../../services/api');
      await userAPI.followUser(userId);
      return userId;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to follow user');
    }
  }
);

export const unfollowUser = createAsyncThunk(
  'user/unfollowUser',
  async (userId, { rejectWithValue }) => {
    try {
      const { userAPI } = await import('../../services/api');
      await userAPI.unfollowUser(userId);
      return userId;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to unfollow user');
    }
  }
);

export const searchUsers = createAsyncThunk(
  'user/searchUsers',
  async (params, { rejectWithValue }) => {
    try {
      const { userAPI } = await import('../../services/api');
      const response = await userAPI.searchUsers(params);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to search users');
    }
  }
);

export const getSuggestions = createAsyncThunk(
  'user/getSuggestions',
  async (params, { rejectWithValue }) => {
    try {
      const { userAPI } = await import('../../services/api');
      const response = await userAPI.getSuggestions(params);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to get suggestions');
    }
  }
);

const initialState = {
  currentProfile: null,
  searchResults: [],
  suggestions: [],
  followers: [],
  following: [],
  isLoading: false,
  error: null,
};

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    clearSearchResults: (state) => {
      state.searchResults = [];
    },
    clearSuggestions: (state) => {
      state.suggestions = [];
    },
    updateCurrentProfile: (state, action) => {
      if (state.currentProfile) {
        state.currentProfile = { ...state.currentProfile, ...action.payload };
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Get Profile
      .addCase(getProfile.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(getProfile.fulfilled, (state, action) => {
        state.isLoading = false;
        state.currentProfile = action.payload.user;
        state.error = null;
      })
      .addCase(getProfile.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      // Update Profile
      .addCase(updateProfile.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.isLoading = false;
        state.currentProfile = action.payload.user;
        state.error = null;
      })
      .addCase(updateProfile.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      // Follow User
      .addCase(followUser.fulfilled, (state, action) => {
        const userId = action.payload;
        if (state.currentProfile && state.currentProfile._id === userId) {
          state.currentProfile.followers += 1;
        }
      })
      // Unfollow User
      .addCase(unfollowUser.fulfilled, (state, action) => {
        const userId = action.payload;
        if (state.currentProfile && state.currentProfile._id === userId) {
          state.currentProfile.followers -= 1;
        }
      })
      // Search Users
      .addCase(searchUsers.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(searchUsers.fulfilled, (state, action) => {
        state.isLoading = false;
        state.searchResults = action.payload.users;
        state.error = null;
      })
      .addCase(searchUsers.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      // Get Suggestions
      .addCase(getSuggestions.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(getSuggestions.fulfilled, (state, action) => {
        state.isLoading = false;
        state.suggestions = action.payload.suggestions;
        state.error = null;
      })
      .addCase(getSuggestions.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      });
  },
});

export const {
  clearError,
  clearSearchResults,
  clearSuggestions,
  updateCurrentProfile,
} = userSlice.actions;

export default userSlice.reducer;
