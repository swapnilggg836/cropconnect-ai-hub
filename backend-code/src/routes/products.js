const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const { protect } = require('../middleware/auth');

// Get all products with filters
router.get('/', async (req, res) => {
  try {
    const { 
      category, 
      state, 
      city, 
      minPrice, 
      maxPrice, 
      search,
      page = 1,
      limit = 20,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const query = { isAvailable: true };

    if (category) query.category = category;
    if (state) query['location.state'] = state;
    if (city) query['location.city'] = new RegExp(city, 'i');
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }
    if (search) {
      query.$text = { $search: search };
    }

    const skip = (Number(page) - 1) * Number(limit);
    const sort = { [sortBy]: sortOrder === 'desc' ? -1 : 1 };

    const [products, total] = await Promise.all([
      Product.find(query)
        .populate('user', 'name avatar location phone')
        .sort(sort)
        .skip(skip)
        .limit(Number(limit)),
      Product.countDocuments(query)
    ]);

    res.json({
      success: true,
      products,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    console.error('Get products error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Get single product
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('user', 'name avatar location phone email')
      .populate('interestedBuyers', 'name avatar');

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    // Increment views
    product.views += 1;
    await product.save();

    res.json({ success: true, product });
  } catch (error) {
    console.error('Get product error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Create product
router.post('/', protect, async (req, res) => {
  try {
    const product = new Product({
      ...req.body,
      user: req.user.id
    });

    await product.save();
    await product.populate('user', 'name avatar location');

    res.status(201).json({ success: true, product });
  } catch (error) {
    console.error('Create product error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Update product
router.put('/:id', protect, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    if (product.user.toString() !== req.user.id) {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    const updated = await Product.findByIdAndUpdate(
      req.params.id,
      { ...req.body, updatedAt: Date.now() },
      { new: true }
    ).populate('user', 'name avatar location');

    res.json({ success: true, product: updated });
  } catch (error) {
    console.error('Update product error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Delete product
router.delete('/:id', protect, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    if (product.user.toString() !== req.user.id) {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    await product.deleteOne();
    res.json({ success: true, message: 'Product deleted' });
  } catch (error) {
    console.error('Delete product error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Express interest in product
router.post('/:id/interest', protect, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const alreadyInterested = product.interestedBuyers.includes(req.user.id);

    if (alreadyInterested) {
      product.interestedBuyers = product.interestedBuyers.filter(
        id => id.toString() !== req.user.id
      );
    } else {
      product.interestedBuyers.push(req.user.id);
    }

    await product.save();
    res.json({ 
      success: true, 
      isInterested: !alreadyInterested,
      interestedCount: product.interestedBuyers.length 
    });
  } catch (error) {
    console.error('Interest error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Get my products
router.get('/user/my-products', protect, async (req, res) => {
  try {
    const products = await Product.find({ user: req.user.id })
      .sort({ createdAt: -1 });

    res.json({ success: true, products });
  } catch (error) {
    console.error('Get my products error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Get categories list
router.get('/meta/categories', (req, res) => {
  const categories = {
    vegetables: [
      'vegetables-tomato', 'vegetables-onion', 'vegetables-potato', 'vegetables-cabbage',
      'vegetables-cauliflower', 'vegetables-brinjal', 'vegetables-ladyfinger', 'vegetables-spinach',
      'vegetables-carrot', 'vegetables-radish', 'vegetables-cucumber', 'vegetables-pumpkin'
    ],
    fruits: [
      'fruits-mango', 'fruits-banana', 'fruits-apple', 'fruits-grapes', 'fruits-orange',
      'fruits-pomegranate', 'fruits-guava', 'fruits-papaya', 'fruits-watermelon', 'fruits-coconut'
    ],
    grains: [
      'grains-wheat', 'grains-rice', 'grains-maize', 'grains-bajra', 'grains-jowar',
      'grains-ragi', 'grains-barley', 'grains-oats'
    ],
    pulses: [
      'pulses-chana', 'pulses-toor', 'pulses-moong', 'pulses-urad', 'pulses-masoor',
      'pulses-rajma', 'pulses-soybean', 'pulses-groundnut'
    ],
    seeds: [
      'seeds-vegetable', 'seeds-flower', 'seeds-grain', 'seeds-hybrid', 'seeds-organic'
    ],
    fertilizers: [
      'fertilizer-urea', 'fertilizer-dap', 'fertilizer-npk', 'fertilizer-organic',
      'fertilizer-vermicompost', 'fertilizer-bio'
    ],
    equipment: [
      'equipment-tractor', 'equipment-cultivator', 'equipment-plough', 'equipment-sprayer',
      'equipment-harvester', 'equipment-pump', 'equipment-drip-irrigation'
    ],
    livestock: [
      'livestock-cow', 'livestock-buffalo', 'livestock-goat', 'livestock-poultry'
    ]
  };

  res.json({ success: true, categories });
});

module.exports = router;
