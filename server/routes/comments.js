const express = require('express');
const Comment = require('../models/Comment');
const Post = require('../models/Post');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { authenticateToken } = require('../middleware/auth');
const { validateComment } = require('../middleware/validation');

const router = express.Router();

// Create comment
router.post('/', authenticateToken, validateComment, async (req, res) => {
  try {
    const { content, postId, parentCommentId } = req.body;
    const authorId = req.user._id;

    // Verify post exists
    const post = await Post.findById(postId);
    if (!post || !post.isActive) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Check if parent comment exists (for replies)
    if (parentCommentId) {
      const parentComment = await Comment.findById(parentCommentId);
      if (!parentComment || !parentComment.isActive) {
        return res.status(404).json({ message: 'Parent comment not found' });
      }
    }

    const commentData = {
      post: postId,
      author: authorId,
      content
    };

    if (parentCommentId) {
      commentData.parentComment = parentCommentId;
    }

    const comment = new Comment(commentData);
    await comment.save();

    // Add comment to post
    await Post.findByIdAndUpdate(postId, {
      $addToSet: { comments: comment._id },
      $inc: { 'engagement.totalComments': 1 }
    });

    // Add reply to parent comment if it's a reply
    if (parentCommentId) {
      await Comment.findByIdAndUpdate(parentCommentId, {
        $addToSet: { replies: comment._id }
      });
    }

    // Populate author information
    await comment.populate('author', 'username firstName lastName profilePicture isVerified');

    // Create notification (don't notify if user comments on their own post)
    if (post.author.toString() !== authorId) {
      await Notification.createNotification({
        recipient: post.author,
        sender: authorId,
        type: 'comment',
        title: 'New Comment',
        message: `${req.user.firstName} ${req.user.lastName} commented on your post`,
        data: { postId, commentId: comment._id }
      });
    }

    res.status(201).json({
      message: 'Comment created successfully',
      comment
    });
  } catch (error) {
    console.error('Create comment error:', error);
    res.status(500).json({ message: 'Failed to create comment' });
  }
});

// Get comments for a post
router.get('/post/:postId', async (req, res) => {
  try {
    const { postId } = req.params;
    const { page = 1, limit = 20 } = req.query;

    // Verify post exists
    const post = await Post.findById(postId);
    if (!post || !post.isActive) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const comments = await Comment.find({
      post: postId,
      parentComment: null, // Only top-level comments
      isActive: true
    })
    .populate('author', 'username firstName lastName profilePicture isVerified')
    .populate({
      path: 'replies',
      populate: {
        path: 'author',
        select: 'username firstName lastName profilePicture isVerified'
      }
    })
    .sort({ createdAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);

    res.json({ comments });
  } catch (error) {
    console.error('Get comments error:', error);
    res.status(500).json({ message: 'Failed to get comments' });
  }
});

// Get single comment
router.get('/:commentId', async (req, res) => {
  try {
    const { commentId } = req.params;

    const comment = await Comment.findById(commentId)
      .populate('author', 'username firstName lastName profilePicture isVerified')
      .populate({
        path: 'replies',
        populate: {
          path: 'author',
          select: 'username firstName lastName profilePicture isVerified'
        }
      });

    if (!comment || !comment.isActive) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    res.json({ comment });
  } catch (error) {
    console.error('Get comment error:', error);
    res.status(500).json({ message: 'Failed to get comment' });
  }
});

// Like/Unlike comment
router.post('/:commentId/like', authenticateToken, async (req, res) => {
  try {
    const { commentId } = req.params;
    const userId = req.user._id;

    const comment = await Comment.findById(commentId);
    if (!comment || !comment.isActive) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    const isLiked = comment.isLikedBy(userId);
    
    if (isLiked) {
      await comment.removeLike(userId);
    } else {
      await comment.addLike(userId);
    }

    res.json({ 
      message: isLiked ? 'Comment unliked' : 'Comment liked',
      isLiked: !isLiked,
      likeCount: comment.likes.length
    });
  } catch (error) {
    console.error('Like comment error:', error);
    res.status(500).json({ message: 'Failed to like comment' });
  }
});

// Update comment
router.put('/:commentId', authenticateToken, async (req, res) => {
  try {
    const { commentId } = req.params;
    const { content } = req.body;
    const userId = req.user._id;

    const comment = await Comment.findById(commentId);
    if (!comment || !comment.isActive) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    // Check if user is the author
    if (comment.author.toString() !== userId) {
      return res.status(403).json({ message: 'Not authorized to edit this comment' });
    }

    comment.content = content;
    comment.isEdited = true;
    comment.editedAt = new Date();

    await comment.save();

    res.json({
      message: 'Comment updated successfully',
      comment
    });
  } catch (error) {
    console.error('Update comment error:', error);
    res.status(500).json({ message: 'Failed to update comment' });
  }
});

// Delete comment
router.delete('/:commentId', authenticateToken, async (req, res) => {
  try {
    const { commentId } = req.params;
    const userId = req.user._id;

    const comment = await Comment.findById(commentId);
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    // Check if user is the author or admin
    if (comment.author.toString() !== userId && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to delete this comment' });
    }

    // Soft delete
    comment.isActive = false;
    await comment.save();

    // Remove comment from post
    await Post.findByIdAndUpdate(comment.post, {
      $pull: { comments: commentId },
      $inc: { 'engagement.totalComments': -1 }
    });

    // Remove from parent comment if it's a reply
    if (comment.parentComment) {
      await Comment.findByIdAndUpdate(comment.parentComment, {
        $pull: { replies: commentId }
      });
    }

    res.json({ message: 'Comment deleted successfully' });
  } catch (error) {
    console.error('Delete comment error:', error);
    res.status(500).json({ message: 'Failed to delete comment' });
  }
});

// Get comment replies
router.get('/:commentId/replies', async (req, res) => {
  try {
    const { commentId } = req.params;
    const { page = 1, limit = 10 } = req.query;

    const comment = await Comment.findById(commentId);
    if (!comment || !comment.isActive) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    const replies = await Comment.find({
      parentComment: commentId,
      isActive: true
    })
    .populate('author', 'username firstName lastName profilePicture isVerified')
    .sort({ createdAt: 1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);

    res.json({ replies });
  } catch (error) {
    console.error('Get comment replies error:', error);
    res.status(500).json({ message: 'Failed to get comment replies' });
  }
});

module.exports = router;
