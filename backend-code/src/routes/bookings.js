const express = require('express');
const router = express.Router();
const Booking = require('../models/Booking');
const Transport = require('../models/Transport');
const Doctor = require('../models/Doctor');
const Labor = require('../models/Labor');
const { protect } = require('../middleware/auth');

// Get user's bookings
router.get('/', protect, async (req, res) => {
  try {
    const { type, status, page = 1, limit = 10 } = req.query;
    
    const query = { user: req.user.id };
    if (type) query.bookingType = type;
    if (status) query.status = status;

    const skip = (Number(page) - 1) * Number(limit);

    const [bookings, total] = await Promise.all([
      Booking.find(query)
        .populate('transport', 'driverName vehicleType vehicleNumber phone')
        .populate('doctor', 'name specialization phone')
        .populate('labor', 'name skills phone')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Booking.countDocuments(query)
    ]);

    res.json({
      success: true,
      bookings,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    console.error('Get bookings error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Get single booking
router.get('/:id', protect, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('user', 'name phone email')
      .populate('transport', 'driverName vehicleType vehicleNumber phone pricePerKm')
      .populate('doctor', 'name specialization phone consultationFee')
      .populate('labor', 'name skills phone dailyWage');

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    res.json({ success: true, booking });
  } catch (error) {
    console.error('Get booking error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Create transport booking
router.post('/transport', protect, async (req, res) => {
  try {
    const { 
      transportId, 
      pickup, 
      dropoff, 
      distance,
      cargo,
      scheduledDate, 
      scheduledTime,
      notes 
    } = req.body;

    const transport = await Transport.findById(transportId);
    if (!transport) {
      return res.status(404).json({ success: false, message: 'Transport not found' });
    }

    const estimatedPrice = distance * transport.pricePerKm;

    const booking = new Booking({
      user: req.user.id,
      bookingType: 'transport',
      transport: transportId,
      pickup,
      dropoff,
      distance,
      cargo,
      scheduledDate,
      scheduledTime,
      estimatedPrice,
      notes,
      statusHistory: [{
        status: 'pending',
        note: 'Booking created'
      }]
    });

    await booking.save();
    await booking.populate('transport', 'driverName vehicleType vehicleNumber phone');

    res.status(201).json({ success: true, booking });
  } catch (error) {
    console.error('Create transport booking error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Create doctor booking
router.post('/doctor', protect, async (req, res) => {
  try {
    const { 
      doctorId, 
      consultationType,
      symptoms,
      scheduledDate, 
      scheduledTime,
      notes 
    } = req.body;

    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    const booking = new Booking({
      user: req.user.id,
      bookingType: 'doctor',
      doctor: doctorId,
      consultationType,
      symptoms,
      scheduledDate,
      scheduledTime,
      estimatedPrice: doctor.consultationFee,
      notes,
      statusHistory: [{
        status: 'pending',
        note: 'Consultation request submitted'
      }]
    });

    await booking.save();
    await booking.populate('doctor', 'name specialization phone consultationFee');

    res.status(201).json({ success: true, booking });
  } catch (error) {
    console.error('Create doctor booking error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Create labor booking
router.post('/labor', protect, async (req, res) => {
  try {
    const { 
      laborId, 
      workType,
      numberOfWorkers,
      workDuration,
      scheduledDate, 
      scheduledTime,
      notes 
    } = req.body;

    const labor = await Labor.findById(laborId);
    if (!labor) {
      return res.status(404).json({ success: false, message: 'Labor not found' });
    }

    const booking = new Booking({
      user: req.user.id,
      bookingType: 'labor',
      labor: laborId,
      workType,
      numberOfWorkers,
      workDuration,
      scheduledDate,
      scheduledTime,
      estimatedPrice: labor.dailyWage * numberOfWorkers,
      notes,
      statusHistory: [{
        status: 'pending',
        note: 'Labor request submitted'
      }]
    });

    await booking.save();
    await booking.populate('labor', 'name skills phone dailyWage');

    res.status(201).json({ success: true, booking });
  } catch (error) {
    console.error('Create labor booking error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Update booking status
router.put('/:id/status', protect, async (req, res) => {
  try {
    const { status, note } = req.body;

    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    booking.status = status;
    booking.statusHistory.push({
      status,
      note,
      timestamp: new Date()
    });
    booking.updatedAt = new Date();

    await booking.save();

    res.json({ success: true, booking });
  } catch (error) {
    console.error('Update booking status error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Cancel booking
router.post('/:id/cancel', protect, async (req, res) => {
  try {
    const { reason } = req.body;

    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    if (booking.user.toString() !== req.user.id) {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    if (['completed', 'cancelled'].includes(booking.status)) {
      return res.status(400).json({ success: false, message: 'Cannot cancel this booking' });
    }

    booking.status = 'cancelled';
    booking.statusHistory.push({
      status: 'cancelled',
      note: reason || 'Cancelled by user',
      timestamp: new Date()
    });
    booking.updatedAt = new Date();

    await booking.save();

    res.json({ success: true, booking });
  } catch (error) {
    console.error('Cancel booking error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Rate and review booking
router.post('/:id/review', protect, async (req, res) => {
  try {
    const { rating, review } = req.body;

    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    if (booking.user.toString() !== req.user.id) {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    if (booking.status !== 'completed') {
      return res.status(400).json({ success: false, message: 'Can only review completed bookings' });
    }

    booking.rating = rating;
    booking.review = review;
    await booking.save();

    // Update service provider rating
    let provider;
    if (booking.bookingType === 'transport') {
      provider = await Transport.findById(booking.transport);
    } else if (booking.bookingType === 'doctor') {
      provider = await Doctor.findById(booking.doctor);
    } else if (booking.bookingType === 'labor') {
      provider = await Labor.findById(booking.labor);
    }

    if (provider) {
      const newRating = ((provider.rating * provider.reviewCount) + rating) / (provider.reviewCount + 1);
      provider.rating = Math.round(newRating * 10) / 10;
      provider.reviewCount += 1;
      await provider.save();
    }

    res.json({ success: true, booking });
  } catch (error) {
    console.error('Review booking error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
