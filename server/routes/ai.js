const express = require('express');
const OpenAI = require('openai');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const User = require('../models/User');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Initialize OpenAI
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// AI Content Moderation
router.post('/moderate', authenticateToken, async (req, res) => {
  try {
    const { content, type = 'text' } = req.body;

    if (!content) {
      return res.status(400).json({ message: 'Content is required' });
    }

    const moderationResponse = await openai.moderations.create({
      input: content
    });

    const result = moderationResponse.results[0];
    const moderationScore = result.score;
    const flagged = result.flagged;
    const categories = result.categories;

    // Extract flagged categories
    const flags = Object.keys(categories).filter(category => categories[category]);

    res.json({
      moderated: true,
      score: moderationScore,
      flagged,
      flags,
      categories: result.categories
    });
  } catch (error) {
    console.error('AI moderation error:', error);
    res.status(500).json({ message: 'Failed to moderate content' });
  }
});

// AI Content Generation (Captions, Hashtags)
router.post('/generate-content', authenticateToken, async (req, res) => {
  try {
    const { content, type = 'post' } = req.body;

    if (!content) {
      return res.status(400).json({ message: 'Content is required' });
    }

    let prompt = '';
    let maxTokens = 100;

    switch (type) {
      case 'caption':
        prompt = `Generate a creative and engaging caption for this social media post: "${content}". Make it concise, engaging, and appropriate for a general audience.`;
        maxTokens = 150;
        break;
      case 'hashtags':
        prompt = `Generate relevant hashtags for this social media post: "${content}". Return only the hashtags separated by spaces, without the # symbol. Maximum 10 hashtags.`;
        maxTokens = 50;
        break;
      case 'alt-text':
        prompt = `Generate descriptive alt-text for this image description: "${content}". Make it accessible and descriptive for screen readers.`;
        maxTokens = 100;
        break;
      default:
        return res.status(400).json({ message: 'Invalid content type' });
    }

    const completion = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content: "You are a helpful AI assistant that generates social media content. Be creative, engaging, and appropriate."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      max_tokens: maxTokens,
      temperature: 0.7
    });

    const generatedContent = completion.choices[0].message.content.trim();

    res.json({
      generated: true,
      content: generatedContent,
      type
    });
  } catch (error) {
    console.error('AI content generation error:', error);
    res.status(500).json({ message: 'Failed to generate content' });
  }
});

// AI Sentiment Analysis
router.post('/sentiment', authenticateToken, async (req, res) => {
  try {
    const { content } = req.body;

    if (!content) {
      return res.status(400).json({ message: 'Content is required' });
    }

    const completion = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content: "Analyze the sentiment of the given text and return only one of: positive, negative, or neutral. Be accurate and concise."
        },
        {
          role: "user",
          content: `Analyze the sentiment of this text: "${content}"`
        }
      ],
      max_tokens: 10,
      temperature: 0.1
    });

    const sentiment = completion.choices[0].message.content.trim().toLowerCase();

    res.json({
      analyzed: true,
      sentiment,
      content
    });
  } catch (error) {
    console.error('AI sentiment analysis error:', error);
    res.status(500).json({ message: 'Failed to analyze sentiment' });
  }
});

// AI Chatbot Assistant
router.post('/chatbot', authenticateToken, async (req, res) => {
  try {
    const { message, context } = req.body;

    if (!message) {
      return res.status(400).json({ message: 'Message is required' });
    }

    const systemPrompt = `You are an AI assistant for a social media platform. You help users with:
    - Answering questions about the platform
    - Suggesting content and users to follow
    - Providing general social media tips
    - Summarizing trending topics
    - Helping with account settings and features
    
    Be helpful, friendly, and concise. If you don't know something, say so politely.`;

    const userPrompt = context 
      ? `Context: ${context}\n\nUser message: ${message}`
      : message;

    const completion = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content: systemPrompt
        },
        {
          role: "user",
          content: userPrompt
        }
      ],
      max_tokens: 300,
      temperature: 0.7
    });

    const response = completion.choices[0].message.content.trim();

    res.json({
      response,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('AI chatbot error:', error);
    res.status(500).json({ message: 'Failed to get chatbot response' });
  }
});

// AI Feed Personalization
router.get('/personalized-feed', authenticateToken, async (req, res) => {
  try {
    const userId = req.user._id;
    const { page = 1, limit = 10 } = req.query;

    // Get user's preferences and activity
    const user = await User.findById(userId);
    const followingIds = user.following;

    // Get user's liked posts to understand preferences
    const likedPosts = await Post.find({
      'likes.user': userId,
      isActive: true
    }).select('hashtags content author');

    // Extract hashtags and topics from liked posts
    const preferredHashtags = [...new Set(likedPosts.flatMap(post => post.hashtags))];
    const preferredAuthors = [...new Set(likedPosts.map(post => post.author.toString()))];

    // Create personalized query
    const query = {
      isActive: true,
      $or: [
        { author: { $in: followingIds } },
        { author: userId },
        { visibility: 'public' }
      ]
    };

    // Add hashtag preference boost
    if (preferredHashtags.length > 0) {
      query.$or.push({ hashtags: { $in: preferredHashtags } });
    }

    // Add author preference boost
    if (preferredAuthors.length > 0) {
      query.$or.push({ author: { $in: preferredAuthors } });
    }

    const posts = await Post.find(query)
      .populate('author', 'username firstName lastName profilePicture isVerified')
      .populate('comments', 'content author createdAt')
      .populate('comments.author', 'username firstName lastName profilePicture')
      .sort({ 
        'engagement.totalLikes': -1,
        'engagement.totalComments': -1,
        createdAt: -1 
      })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    // Add like/save status for current user
    const postsWithStatus = posts.map(post => {
      const postObj = post.toObject();
      postObj.isLiked = post.isLikedBy(userId);
      postObj.isSaved = post.isSavedBy(userId);
      return postObj;
    });

    res.json({ 
      posts: postsWithStatus,
      personalization: {
        preferredHashtags: preferredHashtags.slice(0, 10),
        preferredAuthors: preferredAuthors.slice(0, 5)
      }
    });
  } catch (error) {
    console.error('AI personalized feed error:', error);
    res.status(500).json({ message: 'Failed to get personalized feed' });
  }
});

// AI User Recommendations
router.get('/user-recommendations', authenticateToken, async (req, res) => {
  try {
    const userId = req.user._id;
    const { limit = 10 } = req.query;

    // Get user's current following
    const currentUser = await User.findById(userId);
    const followingIds = currentUser.following;

    // Get users with similar interests (based on hashtags and posts)
    const userPosts = await Post.find({
      author: userId,
      isActive: true
    }).select('hashtags');

    const userHashtags = [...new Set(userPosts.flatMap(post => post.hashtags))];

    // Find users who post about similar topics
    const similarUsers = await Post.aggregate([
      {
        $match: {
          author: { $nin: [...followingIds, userId] },
          hashtags: { $in: userHashtags },
          isActive: true
        }
      },
      {
        $group: {
          _id: '$author',
          commonHashtags: { $addToSet: '$hashtags' },
          postCount: { $sum: 1 }
        }
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user'
        }
      },
      {
        $unwind: '$user'
      },
      {
        $match: {
          'user.isActive': true
        }
      },
      {
        $sort: { postCount: -1 }
      },
      {
        $limit: parseInt(limit)
      }
    ]);

    const recommendations = similarUsers.map(item => ({
      _id: item.user._id,
      username: item.user.username,
      firstName: item.user.firstName,
      lastName: item.user.lastName,
      profilePicture: item.user.profilePicture,
      isVerified: item.user.isVerified,
      commonInterests: item.commonHashtags.flat().filter(tag => userHashtags.includes(tag)).slice(0, 5)
    }));

    res.json({ recommendations });
  } catch (error) {
    console.error('AI user recommendations error:', error);
    res.status(500).json({ message: 'Failed to get user recommendations' });
  }
});

// AI Content Summary
router.post('/summarize', authenticateToken, async (req, res) => {
  try {
    const { content, type = 'post' } = req.body;

    if (!content) {
      return res.status(400).json({ message: 'Content is required' });
    }

    let prompt = '';
    let maxTokens = 100;

    switch (type) {
      case 'post':
        prompt = `Summarize this social media post in 1-2 sentences: "${content}"`;
        break;
      case 'comments':
        prompt = `Summarize the main themes and sentiment from these comments: "${content}"`;
        maxTokens = 150;
        break;
      case 'trending':
        prompt = `Create a brief summary of trending topics from this content: "${content}"`;
        break;
      default:
        return res.status(400).json({ message: 'Invalid content type' });
    }

    const completion = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content: "You are a helpful AI that creates concise, accurate summaries. Be objective and informative."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      max_tokens: maxTokens,
      temperature: 0.3
    });

    const summary = completion.choices[0].message.content.trim();

    res.json({
      summarized: true,
      summary,
      type
    });
  } catch (error) {
    console.error('AI content summary error:', error);
    res.status(500).json({ message: 'Failed to summarize content' });
  }
});

// AI Auto-moderate existing content
router.post('/auto-moderate', authenticateToken, async (req, res) => {
  try {
    const { postId } = req.body;

    if (!postId) {
      return res.status(400).json({ message: 'Post ID is required' });
    }

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Moderate post content
    const moderationResponse = await openai.moderations.create({
      input: post.content
    });

    const result = moderationResponse.results[0];
    const moderationScore = result.score;
    const flagged = result.flagged;
    const flags = Object.keys(result.categories).filter(category => result.categories[category]);

    // Update post with moderation results
    post.aiGenerated.moderationScore = moderationScore;
    post.aiGenerated.isModerated = true;
    post.aiGenerated.moderationFlags = flags;

    if (flagged) {
      post.isActive = false; // Auto-hide flagged content
    }

    await post.save();

    res.json({
      moderated: true,
      score: moderationScore,
      flagged,
      flags,
      action: flagged ? 'hidden' : 'approved'
    });
  } catch (error) {
    console.error('AI auto-moderation error:', error);
    res.status(500).json({ message: 'Failed to auto-moderate content' });
  }
});

module.exports = router;
