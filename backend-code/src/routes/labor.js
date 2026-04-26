const express = require('express');
const Labor = require('../models/Labor');
const { protect } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/labor
// @desc    Get all labor listings
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { skill, location, available } = req.query;
    
    let query = {};
    if (skill) query.skills = { $in: [skill] };
    if (location) query.location = { $regex: location, $options: 'i' };
    if (available !== undefined) query.available = available === 'true';

    const laborers = await Labor.find(query)
      .populate('user', 'name avatar')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      laborers: laborers.map(l => ({
        id: l._id,
        userId: l.user._id,
        name: l.name,
        skills: l.skills,
        experience: l.experience,
        dailyRate: l.dailyRate,
        location: l.location,
        phone: l.phone,
        available: l.available,
        rating: l.rating,
        reviewCount: l.reviewCount,
        avatar: l.avatar || l.user?.avatar
      }))
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/labor
// @desc    Create labor listing
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const { name, skills, experience, dailyRate, location, phone, avatar } = req.body;

    const labor = await Labor.create({
      user: req.user._id,
      name,
      skills,
      experience,
      dailyRate,
      location,
      phone,
      avatar
    });

    res.status(201).json({
      success: true,
      labor: {
        id: labor._id,
        userId: labor.user,
        name: labor.name,
        skills: labor.skills,
        experience: labor.experience,
        dailyRate: labor.dailyRate,
        location: labor.location,
        phone: labor.phone,
        available: labor.available,
        rating: labor.rating,
        reviewCount: labor.reviewCount,
        avatar: labor.avatar
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/labor/:id
// @desc    Update labor listing
// @access  Private
router.put('/:id', protect, async (req, res) => {
  try {
    const labor = await Labor.findById(req.params.id);
    
    if (!labor) {
      return res.status(404).json({ success: false, message: 'Labor listing not found' });
    }

    if (labor.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    const updatedLabor = await Labor.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    res.json({ success: true, labor: updatedLabor });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   DELETE /api/labor/:id
// @desc    Delete labor listing
// @access  Private
router.delete('/:id', protect, async (req, res) => {
  try {
    const labor = await Labor.findById(req.params.id);
    
    if (!labor) {
      return res.status(404).json({ success: false, message: 'Labor listing not found' });
    }

    if (labor.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    await labor.deleteOne();

    res.json({ success: true, message: 'Labor listing deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
