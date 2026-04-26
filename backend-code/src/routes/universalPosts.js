const express = require('express');
const UniversalPost = require('../models/UniversalPost');
const { protect } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/universal-posts
// @desc    Get all posts with filters
// @access  Public
router.get('/', async (req, res) => {
  try {
    const {
      postType, category, city, state, minPrice, maxPrice,
      search, page = 1, limit = 20, sortBy = 'createdAt'
    } = req.query;

    let query = { status: 'active' };

    if (postType) query.postType = postType;
    if (category) query.category = category;
    if (city) query['location.city'] = { $regex: city, $options: 'i' };
    if (state) query['location.state'] = { $regex: state, $options: 'i' };
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }
    if (search) {
      query.$text = { $search: search };
    }

    const sortOptions = {
      'createdAt': { createdAt: -1 },
      'price-low': { price: 1 },
      'price-high': { price: -1 },
      'views': { views: -1 }
    };

    const posts = await UniversalPost.find(query)
      .populate('user', 'name avatar location')
      .sort(sortOptions[sortBy] || { createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    const total = await UniversalPost.countDocuments(query);

    res.json({
      success: true,
      posts,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/universal-posts/categories
// @desc    Get all categories
// @access  Public
router.get('/categories', (req, res) => {
  const categories = {
    vegetables: [
      'vegetables-tomato', 'vegetables-potato', 'vegetables-onion', 'vegetables-cabbage',
      'vegetables-cauliflower', 'vegetables-brinjal', 'vegetables-ladyfinger', 'vegetables-spinach',
      'vegetables-carrot', 'vegetables-beans', 'vegetables-peas', 'vegetables-cucumber',
      'vegetables-capsicum', 'vegetables-garlic', 'vegetables-ginger', 'vegetables-chilli',
      'vegetables-other'
    ],
    fruits: [
      'fruits-mango', 'fruits-banana', 'fruits-apple', 'fruits-orange', 'fruits-grapes',
      'fruits-papaya', 'fruits-pomegranate', 'fruits-guava', 'fruits-watermelon', 'fruits-other'
    ],
    grains: [
      'grains-wheat', 'grains-rice', 'grains-maize', 'grains-barley', 'grains-jowar',
      'grains-bajra', 'grains-ragi', 'grains-oats', 'grains-other'
    ],
    pulses: [
      'pulses-chana', 'pulses-moong', 'pulses-urad', 'pulses-masoor', 'pulses-arhar',
      'pulses-rajma', 'pulses-other'
    ],
    oilseeds: [
      'oilseeds-groundnut', 'oilseeds-soybean', 'oilseeds-mustard', 'oilseeds-sunflower',
      'oilseeds-sesame', 'oilseeds-cotton', 'oilseeds-other'
    ],
    spices: [
      'spices-turmeric', 'spices-cumin', 'spices-coriander', 'spices-cardamom',
      'spices-clove', 'spices-pepper', 'spices-other'
    ],
    fertilizers: [
      'fertilizer-urea', 'fertilizer-dap', 'fertilizer-npk', 'fertilizer-organic',
      'fertilizer-vermicompost', 'fertilizer-potash', 'fertilizer-other'
    ],
    pesticides: [
      'pesticide-insecticide', 'pesticide-fungicide', 'pesticide-herbicide',
      'pesticide-bio', 'pesticide-other'
    ],
    seeds: [
      'seeds-vegetable', 'seeds-grain', 'seeds-pulse', 'seeds-flower', 'seeds-hybrid',
      'seeds-organic', 'seeds-other'
    ],
    equipment: [
      'equipment-tractor-mini', 'equipment-tractor-medium', 'equipment-tractor-heavy',
      'equipment-plough', 'equipment-harrow', 'equipment-cultivator', 'equipment-rotavator',
      'equipment-seeder', 'equipment-sprayer', 'equipment-thresher', 'equipment-harvester',
      'equipment-pump', 'equipment-drip', 'equipment-sprinkler', 'equipment-pipe'
    ],
    tools: ['tools-hand', 'tools-power', 'tools-garden', 'tools-other'],
    livestock: [
      'livestock-cow', 'livestock-buffalo', 'livestock-goat', 'livestock-sheep',
      'livestock-poultry', 'livestock-pig', 'livestock-horse', 'livestock-other'
    ],
    feed: ['feed-cattle', 'feed-poultry', 'feed-fish', 'feed-supplements', 'feed-other'],
    labor: [
      'labor-harvesting', 'labor-planting', 'labor-weeding', 'labor-irrigation',
      'labor-spraying', 'labor-loading', 'labor-driving', 'labor-general', 'labor-other'
    ],
    transport: ['transport-local', 'transport-mandi', 'transport-interstate', 'transport-other'],
    other: ['other']
  };

  res.json({ success: true, categories });
});

// @route   GET /api/universal-posts/:id
// @desc    Get single post
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const post = await UniversalPost.findById(req.params.id)
      .populate('user', 'name avatar phone location followers');

    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    // Increment views
    post.views += 1;
    await post.save();

    res.json({ success: true, post });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/universal-posts
// @desc    Create a new post
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const postData = {
      ...req.body,
      user: req.user._id,
      phone: req.body.phone || req.user.phone
    };

    const post = await UniversalPost.create(postData);
    await post.populate('user', 'name avatar location');

    res.status(201).json({ success: true, post });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/universal-posts/:id
// @desc    Update post
// @access  Private
router.put('/:id', protect, async (req, res) => {
  try {
    const post = await UniversalPost.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    if (post.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    const updatedPost = await UniversalPost.findByIdAndUpdate(
      req.params.id,
      { ...req.body, updatedAt: new Date() },
      { new: true }
    ).populate('user', 'name avatar location');

    res.json({ success: true, post: updatedPost });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   DELETE /api/universal-posts/:id
// @desc    Delete post
// @access  Private
router.delete('/:id', protect, async (req, res) => {
  try {
    const post = await UniversalPost.findById(req.params.id);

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

// @route   POST /api/universal-posts/:id/save
// @desc    Save/unsave post
// @access  Private
router.post('/:id/save', protect, async (req, res) => {
  try {
    const post = await UniversalPost.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    const saveIndex = post.saves.indexOf(req.user._id);

    if (saveIndex > -1) {
      post.saves.splice(saveIndex, 1);
    } else {
      post.saves.push(req.user._id);
    }

    await post.save();
    res.json({ success: true, saved: saveIndex === -1 });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/universal-posts/:id/interest
// @desc    Express interest in post
// @access  Private
router.post('/:id/interest', protect, async (req, res) => {
  try {
    const post = await UniversalPost.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    const existingInterest = post.interests.find(
      i => i.user.toString() === req.user._id.toString()
    );

    if (existingInterest) {
      return res.status(400).json({ success: false, message: 'Already expressed interest' });
    }

    post.interests.push({
      user: req.user._id,
      message: req.body.message || ''
    });

    await post.save();

    // TODO: Send notification to post owner

    res.json({ success: true, message: 'Interest registered' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/universal-posts/user/my-posts
// @desc    Get current user's posts
// @access  Private
router.get('/user/my-posts', protect, async (req, res) => {
  try {
    const { status, postType, page = 1, limit = 20 } = req.query;

    let query = { user: req.user._id };
    if (status) query.status = status;
    if (postType) query.postType = postType;

    const posts = await UniversalPost.find(query)
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    const total = await UniversalPost.countDocuments(query);

    res.json({
      success: true,
      posts,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/universal-posts/user/saved
// @desc    Get user's saved posts
// @access  Private
router.get('/user/saved', protect, async (req, res) => {
  try {
    const posts = await UniversalPost.find({
      saves: req.user._id,
      status: 'active'
    })
      .populate('user', 'name avatar location')
      .sort({ createdAt: -1 });

    res.json({ success: true, posts });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
