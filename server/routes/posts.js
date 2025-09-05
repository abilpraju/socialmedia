const express = require('express');
const Post = require('../models/Post');
const User = require('../models/User');
const Comment = require('../models/Comment');
const Notification = require('../models/Notification');
const { authenticateToken, optionalAuth } = require('../middleware/auth');
const { validatePost } = require('../middleware/validation');

const router = express.Router();

// Create post
router.post('/', authenticateToken, validatePost, async (req, res) => {
  try {
    const { content, images, videos, hashtags, mentions, visibility, location } = req.body;
    const authorId = req.user._id;

    const postData = {
      author: authorId,
      content,
      visibility: visibility || 'public'
    };

    if (images && images.length > 0) {
      postData.images = images;
    }

    if (videos && videos.length > 0) {
      postData.videos = videos;
    }

    if (hashtags && hashtags.length > 0) {
      postData.hashtags = hashtags.map(tag => tag.toLowerCase().replace('#', ''));
    }

    if (mentions && mentions.length > 0) {
      postData.mentions = mentions;
    }

    if (location) {
      postData.location = location;
    }

    const post = new Post(postData);
    await post.save();

    // Populate author information
    await post.populate('author', 'username firstName lastName profilePicture isVerified');

    res.status(201).json({
      message: 'Post created successfully',
      post
    });
  } catch (error) {
    console.error('Create post error:', error);
    res.status(500).json({ message: 'Failed to create post' });
  }
});

// Get posts (newsfeed)
router.get('/feed', authenticateToken, async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const currentUserId = req.user._id;

    // Get user's following list
    const currentUser = await User.findById(currentUserId);
    const followingIds = currentUser.following;

    // Create query for posts
    const query = {
      isActive: true,
      $or: [
        { author: { $in: followingIds } },
        { author: currentUserId },
        { visibility: 'public' }
      ]
    };

    const posts = await Post.find(query)
      .populate('author', 'username firstName lastName profilePicture isVerified')
      .populate('comments', 'content author createdAt')
      .populate('comments.author', 'username firstName lastName profilePicture')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    // Add like/save status for current user
    const postsWithStatus = posts.map(post => {
      const postObj = post.toObject();
      postObj.isLiked = post.isLikedBy(currentUserId);
      postObj.isSaved = post.isSavedBy(currentUserId);
      return postObj;
    });

    res.json({ posts: postsWithStatus });
  } catch (error) {
    console.error('Get feed error:', error);
    res.status(500).json({ message: 'Failed to get feed' });
  }
});

// Get user's posts
router.get('/user/:userId', optionalAuth, async (req, res) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 10 } = req.query;
    const currentUserId = req.user?._id;

    const query = {
      author: userId,
      isActive: true
    };

    // Check if user is viewing their own posts or if posts are public
    if (currentUserId !== userId) {
      query.visibility = 'public';
    }

    const posts = await Post.find(query)
      .populate('author', 'username firstName lastName profilePicture isVerified')
      .populate('comments', 'content author createdAt')
      .populate('comments.author', 'username firstName lastName profilePicture')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    // Add like/save status for current user if authenticated
    let postsWithStatus = posts;
    if (currentUserId) {
      postsWithStatus = posts.map(post => {
        const postObj = post.toObject();
        postObj.isLiked = post.isLikedBy(currentUserId);
        postObj.isSaved = post.isSavedBy(currentUserId);
        return postObj;
      });
    }

    res.json({ posts: postsWithStatus });
  } catch (error) {
    console.error('Get user posts error:', error);
    res.status(500).json({ message: 'Failed to get user posts' });
  }
});

// Get single post
router.get('/:postId', optionalAuth, async (req, res) => {
  try {
    const { postId } = req.params;
    const currentUserId = req.user?._id;

    const post = await Post.findById(postId)
      .populate('author', 'username firstName lastName profilePicture isVerified')
      .populate('comments', 'content author createdAt')
      .populate('comments.author', 'username firstName lastName profilePicture');

    if (!post || !post.isActive) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Check visibility
    if (post.visibility === 'private' && post.author._id.toString() !== currentUserId) {
      return res.status(403).json({ message: 'Post is private' });
    }

    const postObj = post.toObject();
    if (currentUserId) {
      postObj.isLiked = post.isLikedBy(currentUserId);
      postObj.isSaved = post.isSavedBy(currentUserId);
    }

    res.json({ post: postObj });
  } catch (error) {
    console.error('Get post error:', error);
    res.status(500).json({ message: 'Failed to get post' });
  }
});

// Like/Unlike post
router.post('/:postId/like', authenticateToken, async (req, res) => {
  try {
    const { postId } = req.params;
    const userId = req.user._id;

    const post = await Post.findById(postId);
    if (!post || !post.isActive) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const isLiked = post.isLikedBy(userId);
    
    if (isLiked) {
      await post.removeLike(userId);
      
      // Remove notification if exists
      await Notification.findOneAndDelete({
        recipient: post.author,
        sender: userId,
        type: 'like',
        'data.postId': postId
      });
    } else {
      await post.addLike(userId);
      
      // Create notification (don't notify if user likes their own post)
      if (post.author.toString() !== userId) {
        await Notification.createNotification({
          recipient: post.author,
          sender: userId,
          type: 'like',
          title: 'New Like',
          message: `${req.user.firstName} ${req.user.lastName} liked your post`,
          data: { postId }
        });
      }
    }

    res.json({ 
      message: isLiked ? 'Post unliked' : 'Post liked',
      isLiked: !isLiked,
      likeCount: post.likes.length
    });
  } catch (error) {
    console.error('Like post error:', error);
    res.status(500).json({ message: 'Failed to like post' });
  }
});

// Share post
router.post('/:postId/share', authenticateToken, async (req, res) => {
  try {
    const { postId } = req.params;
    const userId = req.user._id;

    const post = await Post.findById(postId);
    if (!post || !post.isActive) {
      return res.status(404).json({ message: 'Post not found' });
    }

    await post.addShare(userId);

    // Create notification (don't notify if user shares their own post)
    if (post.author.toString() !== userId) {
      await Notification.createNotification({
        recipient: post.author,
        sender: userId,
        type: 'share',
        title: 'Post Shared',
        message: `${req.user.firstName} ${req.user.lastName} shared your post`,
        data: { postId }
      });
    }

    res.json({ 
      message: 'Post shared successfully',
      shareCount: post.shares.length
    });
  } catch (error) {
    console.error('Share post error:', error);
    res.status(500).json({ message: 'Failed to share post' });
  }
});

// Save/Unsave post
router.post('/:postId/save', authenticateToken, async (req, res) => {
  try {
    const { postId } = req.params;
    const userId = req.user._id;

    const post = await Post.findById(postId);
    if (!post || !post.isActive) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const isSaved = post.isSavedBy(userId);
    
    if (isSaved) {
      await post.removeSave(userId);
    } else {
      await post.addSave(userId);
    }

    res.json({ 
      message: isSaved ? 'Post unsaved' : 'Post saved',
      isSaved: !isSaved,
      saveCount: post.saves.length
    });
  } catch (error) {
    console.error('Save post error:', error);
    res.status(500).json({ message: 'Failed to save post' });
  }
});

// Update post
router.put('/:postId', authenticateToken, async (req, res) => {
  try {
    const { postId } = req.params;
    const { content, hashtags, visibility } = req.body;
    const userId = req.user._id;

    const post = await Post.findById(postId);
    if (!post || !post.isActive) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Check if user is the author
    if (post.author.toString() !== userId) {
      return res.status(403).json({ message: 'Not authorized to edit this post' });
    }

    const updateData = {};
    if (content) updateData.content = content;
    if (hashtags) updateData.hashtags = hashtags.map(tag => tag.toLowerCase().replace('#', ''));
    if (visibility) updateData.visibility = visibility;

    updateData.isEdited = true;
    updateData.editedAt = new Date();

    const updatedPost = await Post.findByIdAndUpdate(
      postId,
      updateData,
      { new: true, runValidators: true }
    ).populate('author', 'username firstName lastName profilePicture isVerified');

    res.json({
      message: 'Post updated successfully',
      post: updatedPost
    });
  } catch (error) {
    console.error('Update post error:', error);
    res.status(500).json({ message: 'Failed to update post' });
  }
});

// Delete post
router.delete('/:postId', authenticateToken, async (req, res) => {
  try {
    const { postId } = req.params;
    const userId = req.user._id;

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Check if user is the author or admin
    if (post.author.toString() !== userId && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to delete this post' });
    }

    // Soft delete
    post.isActive = false;
    await post.save();

    res.json({ message: 'Post deleted successfully' });
  } catch (error) {
    console.error('Delete post error:', error);
    res.status(500).json({ message: 'Failed to delete post' });
  }
});

// Get trending posts
router.get('/trending', optionalAuth, async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const currentUserId = req.user?._id;

    // Get posts with high engagement in the last 7 days
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    
    const posts = await Post.find({
      isActive: true,
      visibility: 'public',
      createdAt: { $gte: sevenDaysAgo }
    })
    .populate('author', 'username firstName lastName profilePicture isVerified')
    .sort({ 'engagement.totalLikes': -1, 'engagement.totalComments': -1, createdAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);

    // Add like/save status for current user if authenticated
    let postsWithStatus = posts;
    if (currentUserId) {
      postsWithStatus = posts.map(post => {
        const postObj = post.toObject();
        postObj.isLiked = post.isLikedBy(currentUserId);
        postObj.isSaved = post.isSavedBy(currentUserId);
        return postObj;
      });
    }

    res.json({ posts: postsWithStatus });
  } catch (error) {
    console.error('Get trending posts error:', error);
    res.status(500).json({ message: 'Failed to get trending posts' });
  }
});

// Search posts
router.get('/search', optionalAuth, async (req, res) => {
  try {
    const { q, page = 1, limit = 10 } = req.query;
    const currentUserId = req.user?._id;

    if (!q || q.trim().length < 2) {
      return res.status(400).json({ message: 'Search query must be at least 2 characters' });
    }

    const searchRegex = new RegExp(q.trim(), 'i');
    
    const query = {
      isActive: true,
      visibility: 'public',
      $or: [
        { content: searchRegex },
        { hashtags: { $in: [searchRegex] } }
      ]
    };

    const posts = await Post.find(query)
      .populate('author', 'username firstName lastName profilePicture isVerified')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    // Add like/save status for current user if authenticated
    let postsWithStatus = posts;
    if (currentUserId) {
      postsWithStatus = posts.map(post => {
        const postObj = post.toObject();
        postObj.isLiked = post.isLikedBy(currentUserId);
        postObj.isSaved = post.isSavedBy(currentUserId);
        return postObj;
      });
    }

    res.json({ posts: postsWithStatus });
  } catch (error) {
    console.error('Search posts error:', error);
    res.status(500).json({ message: 'Failed to search posts' });
  }
});

module.exports = router;
