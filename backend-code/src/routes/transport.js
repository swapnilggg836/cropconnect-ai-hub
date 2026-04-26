const express = require('express');
const Transport = require('../models/Transport');
const { protect } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/transport
// @desc    Get all transport providers
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { vehicleType, location, available } = req.query;
    
    let query = {};
    if (vehicleType) query.vehicleType = vehicleType;
    if (location) query.location = { $regex: location, $options: 'i' };
    if (available !== undefined) query.available = available === 'true';

    const transports = await Transport.find(query)
      .populate('user', 'name avatar')
      .sort({ rating: -1 });

    res.json({
      success: true,
      transports: transports.map(t => ({
        id: t._id,
        userId: t.user._id,
        driverName: t.driverName,
        vehicleType: t.vehicleType,
        vehicleNumber: t.vehicleNumber,
        capacity: t.capacity,
        pricePerKm: t.pricePerKm,
        location: t.location,
        phone: t.phone,
        available: t.available,
        rating: t.rating,
        reviewCount: t.reviewCount
      }))
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/transport
// @desc    Register transport
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const { driverName, vehicleType, vehicleNumber, capacity, pricePerKm, location, phone } = req.body;

    const transport = await Transport.create({
      user: req.user._id,
      driverName,
      vehicleType,
      vehicleNumber,
      capacity,
      pricePerKm,
      location,
      phone
    });

    res.status(201).json({
      success: true,
      transport: {
        id: transport._id,
        userId: transport.user,
        driverName: transport.driverName,
        vehicleType: transport.vehicleType,
        vehicleNumber: transport.vehicleNumber,
        capacity: transport.capacity,
        pricePerKm: transport.pricePerKm,
        location: transport.location,
        phone: transport.phone,
        available: transport.available,
        rating: transport.rating,
        reviewCount: transport.reviewCount
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/transport/:id
// @desc    Update transport
// @access  Private
router.put('/:id', protect, async (req, res) => {
  try {
    const transport = await Transport.findById(req.params.id);
    
    if (!transport) {
      return res.status(404).json({ success: false, message: 'Transport not found' });
    }

    if (transport.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    const updatedTransport = await Transport.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    res.json({ success: true, transport: updatedTransport });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
