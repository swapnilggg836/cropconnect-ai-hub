const express = require('express');
const Post = require('../models/Post');
const { protect } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/posts
// @desc    Get all posts
// @access  Public
router.get('/', async (req, res) => {
  try {
    const posts = await Post.find()
      .populate('user', 'name avatar role location')
      .populate('comments.user', 'name avatar')
      .sort({ createdAt: -1 });

    const formattedPosts = posts.map(post => ({
      id: post._id,
      user: {
        id: post.user._id,
        name: post.user.name,
        avatar: post.user.avatar,
        role: post.user.role,
        location: post.user.location
      },
      content: post.content,
      imageUrl: post.imageUrl,
      videoUrl: post.videoUrl,
      location: post.location,
      likes: post.likes.length,
      isLiked: false,
      comments: post.comments.map(c => ({
        id: c._id,
        user: { id: c.user._id, name: c.user.name, avatar: c.user.avatar },
        text: c.text,
        createdAt: c.createdAt
      })),
      tags: post.tags,
      createdAt: post.createdAt
    }));

    res.json({ success: true, posts: formattedPosts });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/posts
// @desc    Create a post
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const { content, imageUrl, videoUrl, location, tags } = req.body;

    const post = await Post.create({
      user: req.user._id,
      content,
      imageUrl,
      videoUrl,
      location,
      tags: tags || []
    });

    const populatedPost = await Post.findById(post._id)
      .populate('user', 'name avatar role location');

    res.status(201).json({
      success: true,
      post: {
        id: populatedPost._id,
        user: {
          id: populatedPost.user._id,
          name: populatedPost.user.name,
          avatar: populatedPost.user.avatar,
          role: populatedPost.user.role,
          location: populatedPost.user.location
        },
        content: populatedPost.content,
        imageUrl: populatedPost.imageUrl,
        videoUrl: populatedPost.videoUrl,
        location: populatedPost.location,
        likes: 0,
        isLiked: false,
        comments: [],
        tags: populatedPost.tags,
        createdAt: populatedPost.createdAt
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/posts/:id/like
// @desc    Like/Unlike a post
// @access  Private
router.put('/:id/like', protect, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    const likeIndex = post.likes.indexOf(req.user._id);
    if (likeIndex > -1) {
      post.likes.splice(likeIndex, 1);
    } else {
      post.likes.push(req.user._id);
    }

    await post.save();

    res.json({
      success: true,
      likes: post.likes.length,
      isLiked: post.likes.includes(req.user._id)
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/posts/:id/comment
// @desc    Add comment to post
// @access  Private
router.post('/:id/comment', protect, async (req, res) => {
  try {
    const { text } = req.body;
    const post = await Post.findById(req.params.id);
    
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    post.comments.push({
      user: req.user._id,
      text
    });

    await post.save();

    const updatedPost = await Post.findById(req.params.id)
      .populate('comments.user', 'name avatar');

    const lastComment = updatedPost.comments[updatedPost.comments.length - 1];

    res.status(201).json({
      success: true,
      comment: {
        id: lastComment._id,
        user: { id: lastComment.user._id, name: lastComment.user.name, avatar: lastComment.user.avatar },
        text: lastComment.text,
        createdAt: lastComment.createdAt
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   DELETE /api/posts/:id
// @desc    Delete a post
// @access  Private
router.delete('/:id', protect, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    if (post.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    await post.deleteOne();

    res.json({ success: true, message: 'Post deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
