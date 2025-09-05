import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';

// Async thunks with dynamic imports to avoid circular dependencies
export const getFeed = createAsyncThunk(
  'posts/getFeed',
  async (params, { rejectWithValue }) => {
    try {
      const { postAPI } = await import('../../services/api');
      const response = await postAPI.getFeed(params);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to get feed');
    }
  }
);

export const getUserPosts = createAsyncThunk(
  'posts/getUserPosts',
  async ({ userId, params }, { rejectWithValue }) => {
    try {
      const { postAPI } = await import('../../services/api');
      const response = await postAPI.getUserPosts(userId, params);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to get user posts');
    }
  }
);

export const getPost = createAsyncThunk(
  'posts/getPost',
  async (postId, { rejectWithValue }) => {
    try {
      const { postAPI } = await import('../../services/api');
      const response = await postAPI.getPost(postId);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to get post');
    }
  }
);

export const createPost = createAsyncThunk(
  'posts/createPost',
  async (data, { rejectWithValue }) => {
    try {
      const { postAPI } = await import('../../services/api');
      const response = await postAPI.createPost(data);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to create post');
    }
  }
);

export const likePost = createAsyncThunk(
  'posts/likePost',
  async (postId, { rejectWithValue }) => {
    try {
      const { postAPI } = await import('../../services/api');
      const response = await postAPI.likePost(postId);
      return { postId, ...response.data };
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to like post');
    }
  }
);

export const sharePost = createAsyncThunk(
  'posts/sharePost',
  async (postId, { rejectWithValue }) => {
    try {
      const { postAPI } = await import('../../services/api');
      const response = await postAPI.sharePost(postId);
      return { postId, ...response.data };
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to share post');
    }
  }
);

export const savePost = createAsyncThunk(
  'posts/savePost',
  async (postId, { rejectWithValue }) => {
    try {
      const { postAPI } = await import('../../services/api');
      const response = await postAPI.savePost(postId);
      return { postId, ...response.data };
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to save post');
    }
  }
);

export const deletePost = createAsyncThunk(
  'posts/deletePost',
  async (postId, { rejectWithValue }) => {
    try {
      const { postAPI } = await import('../../services/api');
      await postAPI.deletePost(postId);
      return postId;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to delete post');
    }
  }
);

export const searchPosts = createAsyncThunk(
  'posts/searchPosts',
  async (params, { rejectWithValue }) => {
    try {
      const { postAPI } = await import('../../services/api');
      const response = await postAPI.searchPosts(params);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to search posts');
    }
  }
);

export const getTrending = createAsyncThunk(
  'posts/getTrending',
  async (params, { rejectWithValue }) => {
    try {
      const { postAPI } = await import('../../services/api');
      const response = await postAPI.getTrending(params);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to get trending posts');
    }
  }
);

const initialState = {
  feed: [],
  userPosts: [],
  currentPost: null,
  searchResults: [],
  trending: [],
  savedPosts: [],
  isLoading: false,
  error: null,
  hasMore: true,
  page: 1,
};

const postSlice = createSlice({
  name: 'posts',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    clearFeed: (state) => {
      state.feed = [];
      state.page = 1;
      state.hasMore = true;
    },
    clearUserPosts: (state) => {
      state.userPosts = [];
    },
    clearSearchResults: (state) => {
      state.searchResults = [];
    },
    clearCurrentPost: (state) => {
      state.currentPost = null;
    },
    addPost: (state, action) => {
      state.feed.unshift(action.payload);
    },
    updatePost: (state, action) => {
      const { postId, updates } = action.payload;
      const post = state.feed.find(p => p._id === postId);
      if (post) {
        Object.assign(post, updates);
      }
    },
    removePost: (state, action) => {
      const postId = action.payload;
      state.feed = state.feed.filter(p => p._id !== postId);
      state.userPosts = state.userPosts.filter(p => p._id !== postId);
    },
    setPage: (state, action) => {
      state.page = action.payload;
    },
    setHasMore: (state, action) => {
      state.hasMore = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      // Get Feed
      .addCase(getFeed.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(getFeed.fulfilled, (state, action) => {
        state.isLoading = false;
        if (state.page === 1) {
          state.feed = action.payload.posts;
        } else {
          state.feed = [...state.feed, ...action.payload.posts];
        }
        state.hasMore = action.payload.posts.length > 0;
        state.error = null;
      })
      .addCase(getFeed.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      // Get User Posts
      .addCase(getUserPosts.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(getUserPosts.fulfilled, (state, action) => {
        state.isLoading = false;
        state.userPosts = action.payload.posts;
        state.error = null;
      })
      .addCase(getUserPosts.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      // Get Post
      .addCase(getPost.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(getPost.fulfilled, (state, action) => {
        state.isLoading = false;
        state.currentPost = action.payload.post;
        state.error = null;
      })
      .addCase(getPost.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      // Create Post
      .addCase(createPost.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(createPost.fulfilled, (state, action) => {
        state.isLoading = false;
        state.feed.unshift(action.payload.post);
        state.error = null;
      })
      .addCase(createPost.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      // Like Post
      .addCase(likePost.fulfilled, (state, action) => {
        const { postId, isLiked, likeCount } = action.payload;
        const post = state.feed.find(p => p._id === postId) || 
                    state.userPosts.find(p => p._id === postId) ||
                    (state.currentPost && state.currentPost._id === postId ? state.currentPost : null);
        if (post) {
          post.isLiked = isLiked;
          post.engagement.totalLikes = likeCount;
        }
      })
      // Share Post
      .addCase(sharePost.fulfilled, (state, action) => {
        const { postId, shareCount } = action.payload;
        const post = state.feed.find(p => p._id === postId) || 
                    state.userPosts.find(p => p._id === postId) ||
                    (state.currentPost && state.currentPost._id === postId ? state.currentPost : null);
        if (post) {
          post.engagement.totalShares = shareCount;
        }
      })
      // Save Post
      .addCase(savePost.fulfilled, (state, action) => {
        const { postId, isSaved, saveCount } = action.payload;
        const post = state.feed.find(p => p._id === postId) || 
                    state.userPosts.find(p => p._id === postId) ||
                    (state.currentPost && state.currentPost._id === postId ? state.currentPost : null);
        if (post) {
          post.isSaved = isSaved;
          post.engagement.totalSaves = saveCount;
        }
      })
      // Delete Post
      .addCase(deletePost.fulfilled, (state, action) => {
        const postId = action.payload;
        state.feed = state.feed.filter(p => p._id !== postId);
        state.userPosts = state.userPosts.filter(p => p._id !== postId);
        if (state.currentPost && state.currentPost._id === postId) {
          state.currentPost = null;
        }
      })
      // Search Posts
      .addCase(searchPosts.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(searchPosts.fulfilled, (state, action) => {
        state.isLoading = false;
        state.searchResults = action.payload.posts;
        state.error = null;
      })
      .addCase(searchPosts.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      // Get Trending
      .addCase(getTrending.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(getTrending.fulfilled, (state, action) => {
        state.isLoading = false;
        state.trending = action.payload.posts;
        state.error = null;
      })
      .addCase(getTrending.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      });
  },
});

export const {
  clearError,
  clearFeed,
  clearUserPosts,
  clearSearchResults,
  clearCurrentPost,
  addPost,
  updatePost,
  removePost,
  setPage,
  setHasMore,
} = postSlice.actions;

export default postSlice.reducer;