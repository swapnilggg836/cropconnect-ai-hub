const express = require('express');
const Shop = require('../models/Shop');
const { protect } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/shops
// @desc    Get all shops
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { type, location, isOpen } = req.query;
    
    let query = {};
    if (type) query.type = type;
    if (location) query.location = { $regex: location, $options: 'i' };
    if (isOpen !== undefined) query.isOpen = isOpen === 'true';

    const shops = await Shop.find(query)
      .populate('user', 'name avatar')
      .sort({ rating: -1 });

    res.json({
      success: true,
      shops: shops.map(s => ({
        id: s._id,
        userId: s.user._id,
        name: s.name,
        type: s.type,
        products: s.products,
        location: s.location,
        address: s.address,
        phone: s.phone,
        openTime: s.openTime,
        closeTime: s.closeTime,
        rating: s.rating,
        reviewCount: s.reviewCount,
        isOpen: s.isOpen
      }))
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/shops
// @desc    Register a shop
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const { name, type, products, location, address, phone, openTime, closeTime } = req.body;

    const shop = await Shop.create({
      user: req.user._id,
      name,
      type,
      products: products || [],
      location,
      address,
      phone,
      openTime,
      closeTime
    });

    res.status(201).json({
      success: true,
      shop: {
        id: shop._id,
        userId: shop.user,
        name: shop.name,
        type: shop.type,
        products: shop.products,
        location: shop.location,
        address: shop.address,
        phone: shop.phone,
        openTime: shop.openTime,
        closeTime: shop.closeTime,
        rating: shop.rating,
        reviewCount: shop.reviewCount,
        isOpen: shop.isOpen
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/shops/:id
// @desc    Update shop
// @access  Private
router.put('/:id', protect, async (req, res) => {
  try {
    const shop = await Shop.findById(req.params.id);
    
    if (!shop) {
      return res.status(404).json({ success: false, message: 'Shop not found' });
    }

    if (shop.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    const updatedShop = await Shop.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    res.json({ success: true, shop: updatedShop });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
