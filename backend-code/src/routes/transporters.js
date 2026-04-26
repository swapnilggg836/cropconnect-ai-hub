const express = require('express');
const TransporterProfile = require('../models/TransporterProfile');
const TransportTrip = require('../models/TransportTrip');
const TransportRoute = require('../models/TransportRoute');
const Chat = require('../models/Chat');
const { protect } = require('../middleware/auth');

const router = express.Router();

// ==================== TRANSPORTER PROFILES ====================

// @route   GET /api/transporters
// @desc    Get all transporters with filters
// @access  Public
router.get('/', async (req, res) => {
  try {
    const {
      vehicleType, city, state, maxPrice, minCapacity,
      available, online, rating, page = 1, limit = 20
    } = req.query;

    let query = { isAvailable: true };

    if (vehicleType) query.vehicleType = vehicleType;
    if (city) query['serviceArea.city'] = { $regex: city, $options: 'i' };
    if (state) query['serviceArea.state'] = { $regex: state, $options: 'i' };
    if (maxPrice) query.basePricePerKm = { $lte: Number(maxPrice) };
    if (minCapacity) query['loadCapacity.value'] = { $gte: Number(minCapacity) };
    if (online === 'true') query.isOnline = true;
    if (rating) query.rating = { $gte: Number(rating) };

    const transporters = await TransporterProfile.find(query)
      .populate('user', 'name avatar')
      .sort({ isOnline: -1, rating: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    const total = await TransporterProfile.countDocuments(query);

    res.json({
      success: true,
      transporters,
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

// @route   GET /api/transporters/vehicle-types
// @desc    Get all vehicle types
// @access  Public
router.get('/vehicle-types', (req, res) => {
  const vehicleTypes = [
    { id: 'pickup', name: 'Pickup', nameHi: 'पिकअप', capacity: '500kg-1ton' },
    { id: 'mini-truck', name: 'Mini Truck', nameHi: 'मिनी ट्रक', capacity: '1-2 ton' },
    { id: 'tractor-trolley', name: 'Tractor Trolley', nameHi: 'ट्रैक्टर ट्राली', capacity: '2-4 ton' },
    { id: 'tempo', name: 'Tempo', nameHi: 'टेम्पो', capacity: '1-3 ton' },
    { id: 'truck-small', name: 'Small Truck', nameHi: 'छोटा ट्रक', capacity: '4-7 ton' },
    { id: 'truck-medium', name: 'Medium Truck', nameHi: 'मध्यम ट्रक', capacity: '7-12 ton' },
    { id: 'truck-heavy', name: 'Heavy Truck', nameHi: 'भारी ट्रक', capacity: '12-25 ton' },
    { id: 'tanker', name: 'Tanker', nameHi: 'टैंकर', capacity: 'Various' },
    { id: 'container', name: 'Container', nameHi: 'कंटेनर', capacity: '15-30 ton' }
  ];

  res.json({ success: true, vehicleTypes });
});

// @route   GET /api/transporters/:id
// @desc    Get single transporter profile
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const profile = await TransporterProfile.findById(req.params.id)
      .populate('user', 'name avatar')
      .populate('reviews.farmer', 'name avatar');

    if (!profile) {
      return res.status(404).json({ success: false, message: 'Transporter not found' });
    }

    res.json({ success: true, profile });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/transporters
// @desc    Create transporter profile
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const existing = await TransporterProfile.findOne({ user: req.user._id });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Profile already exists' });
    }

    const profile = await TransporterProfile.create({
      ...req.body,
      user: req.user._id
    });

    res.status(201).json({ success: true, profile });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/transporters/me
// @desc    Update own transporter profile
// @access  Private
router.put('/me', protect, async (req, res) => {
  try {
    let profile = await TransporterProfile.findOne({ user: req.user._id });

    if (!profile) {
      profile = await TransporterProfile.create({
        ...req.body,
        user: req.user._id
      });
    } else {
      profile = await TransporterProfile.findOneAndUpdate(
        { user: req.user._id },
        { ...req.body, updatedAt: new Date() },
        { new: true }
      );
    }

    res.json({ success: true, profile });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/transporters/me/online
// @desc    Toggle online status
// @access  Private
router.put('/me/online', protect, async (req, res) => {
  try {
    const { isOnline, currentLocation } = req.body;

    const updateData = {
      isOnline,
      updatedAt: new Date()
    };

    if (currentLocation) {
      updateData.currentLocation = {
        ...currentLocation,
        updatedAt: new Date()
      };
    }

    const profile = await TransporterProfile.findOneAndUpdate(
      { user: req.user._id },
      updateData,
      { new: true }
    );

    if (!profile) {
      return res.status(404).json({ success: false, message: 'Profile not found' });
    }

    res.json({ success: true, profile });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/transporters/me/location
// @desc    Update current location (for live tracking)
// @access  Private
router.put('/me/location', protect, async (req, res) => {
  try {
    const { lat, lng } = req.body;

    const profile = await TransporterProfile.findOneAndUpdate(
      { user: req.user._id },
      {
        currentLocation: { lat, lng, updatedAt: new Date() }
      },
      { new: true }
    );

    // Also update active trip location
    const activeTrip = await TransportTrip.findOne({
      transporter: profile._id,
      status: { $in: ['accepted', 'on-the-way', 'arrived', 'loading', 'in-transit', 'reached', 'unloading'] }
    });

    if (activeTrip) {
      activeTrip.currentLocation = { lat, lng, updatedAt: new Date() };
      activeTrip.locationHistory.push({ lat, lng, timestamp: new Date() });
      await activeTrip.save();

      // Emit socket event for live tracking
      const io = req.app.get('io');
      if (io) {
        io.to(`trip:${activeTrip._id}`).emit('location-update', {
          tripId: activeTrip._id,
          location: { lat, lng, updatedAt: new Date() }
        });
      }
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==================== TRANSPORT TRIPS ====================

// @route   POST /api/transporters/:id/book
// @desc    Book a transport trip
// @access  Private
router.post('/:id/book', protect, async (req, res) => {
  try {
    const transporter = await TransporterProfile.findById(req.params.id);

    if (!transporter) {
      return res.status(404).json({ success: false, message: 'Transporter not found' });
    }

    if (!transporter.isAvailable) {
      return res.status(400).json({ success: false, message: 'Transporter not available' });
    }

    // Create chat
    let chat = await Chat.findOne({
      participants: { $all: [req.user._id, transporter.user] }
    });

    if (!chat) {
      chat = await Chat.create({
        participants: [req.user._id, transporter.user],
        chatType: 'direct'
      });
    }

    // Calculate fare
    const { pickup, dropoff, loadDetails, scheduledDate, scheduledTime, isUrgent } = req.body;
    const distance = req.body.estimatedDistance || 10; // Should be calculated

    const baseFare = transporter.minimumCharge || 100;
    const distanceCharge = distance * transporter.basePricePerKm;
    const loadingCharge = transporter.loadingCharges || 0;
    const urgentCharge = isUrgent ? (baseFare + distanceCharge) * 0.2 : 0;
    const totalFare = baseFare + distanceCharge + loadingCharge + urgentCharge;

    // Generate OTPs
    const pickupOtp = Math.floor(1000 + Math.random() * 9000).toString();
    const deliveryOtp = Math.floor(1000 + Math.random() * 9000).toString();

    const trip = await TransportTrip.create({
      farmer: req.user._id,
      transporter: transporter._id,
      tripType: req.body.tripType || 'general',
      pickup,
      dropoff,
      loadDetails,
      scheduledDate,
      scheduledTime,
      isUrgent,
      estimatedDistance: distance,
      fare: {
        baseFare,
        distanceCharge,
        loadingCharge,
        urgentCharge,
        totalFare
      },
      chatId: chat._id,
      pickupOtp: { code: pickupOtp },
      deliveryOtp: { code: deliveryOtp }
    });

    // Notify transporter via socket
    const io = req.app.get('io');
    if (io) {
      io.to(`user:${transporter.user}`).emit('new-trip-request', {
        tripId: trip._id,
        farmerId: req.user._id
      });
    }

    res.status(201).json({ success: true, trip, chatId: chat._id });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/transporters/trips/farmer
// @desc    Get farmer's trips
// @access  Private
router.get('/trips/farmer', protect, async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;

    let query = { farmer: req.user._id };
    if (status) query.status = status;

    const trips = await TransportTrip.find(query)
      .populate('transporter', 'driverName vehicleType vehicleNumber phone rating')
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    const total = await TransportTrip.countDocuments(query);

    res.json({
      success: true,
      trips,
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

// @route   GET /api/transporters/trips/driver
// @desc    Get transporter's trips
// @access  Private
router.get('/trips/driver', protect, async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;

    const transporterProfile = await TransporterProfile.findOne({ user: req.user._id });
    if (!transporterProfile) {
      return res.status(404).json({ success: false, message: 'Transporter profile not found' });
    }

    let query = { transporter: transporterProfile._id };
    if (status) query.status = status;

    const trips = await TransportTrip.find(query)
      .populate('farmer', 'name phone avatar')
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    const total = await TransportTrip.countDocuments(query);

    res.json({
      success: true,
      trips,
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

// @route   GET /api/transporters/trips/:tripId
// @desc    Get trip details
// @access  Private
router.get('/trips/:tripId', protect, async (req, res) => {
  try {
    const trip = await TransportTrip.findById(req.params.tripId)
      .populate('farmer', 'name phone avatar')
      .populate('transporter', 'driverName vehicleType vehicleNumber phone rating currentLocation');

    if (!trip) {
      return res.status(404).json({ success: false, message: 'Trip not found' });
    }

    res.json({ success: true, trip });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/transporters/trips/:tripId/status
// @desc    Update trip status
// @access  Private
router.put('/trips/:tripId/status', protect, async (req, res) => {
  try {
    const { status, otp } = req.body;
    const trip = await TransportTrip.findById(req.params.tripId);

    if (!trip) {
      return res.status(404).json({ success: false, message: 'Trip not found' });
    }

    const transporterProfile = await TransporterProfile.findOne({ user: req.user._id });
    const isTransporter = transporterProfile && trip.transporter.toString() === transporterProfile._id.toString();
    const isFarmer = trip.farmer.toString() === req.user._id.toString();

    if (!isTransporter && !isFarmer) {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    // Verify OTP for pickup/delivery
    if (status === 'loading' && otp !== trip.pickupOtp.code) {
      return res.status(400).json({ success: false, message: 'Invalid pickup OTP' });
    }
    if (status === 'completed' && otp !== trip.deliveryOtp.code) {
      return res.status(400).json({ success: false, message: 'Invalid delivery OTP' });
    }

    // Update timestamps
    const timestamps = {
      'accepted': 'acceptedAt',
      'on-the-way': 'startedAt',
      'loading': 'pickedUpAt',
      'completed': 'completedAt',
      'cancelled': 'cancelledAt'
    };

    if (timestamps[status]) {
      trip[timestamps[status]] = new Date();
    }

    if (status === 'loading') {
      trip.pickupOtp.verified = true;
    }
    if (status === 'completed') {
      trip.deliveryOtp.verified = true;

      // Update transporter stats
      if (transporterProfile) {
        transporterProfile.completedTrips += 1;
        transporterProfile.totalDistance += trip.estimatedDistance || 0;
        transporterProfile.totalEarnings += trip.fare.totalFare;
        await transporterProfile.save();
      }
    }

    trip.status = status;
    trip.updatedAt = new Date();
    await trip.save();

    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.to(`trip:${trip._id}`).emit('trip-status-update', {
        tripId: trip._id,
        status
      });
    }

    res.json({ success: true, trip });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/transporters/trips/:tripId/rate
// @desc    Rate completed trip
// @access  Private
router.post('/trips/:tripId/rate', protect, async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const trip = await TransportTrip.findById(req.params.tripId);

    if (!trip) {
      return res.status(404).json({ success: false, message: 'Trip not found' });
    }

    if (trip.status !== 'completed') {
      return res.status(400).json({ success: false, message: 'Can only rate completed trips' });
    }

    const isFarmer = trip.farmer.toString() === req.user._id.toString();

    if (isFarmer) {
      trip.farmerRating = { rating, comment, createdAt: new Date() };

      // Update transporter's overall rating
      const transporter = await TransporterProfile.findById(trip.transporter);
      if (transporter) {
        transporter.reviews.push({
          farmer: req.user._id,
          rating,
          comment,
          tripId: trip._id
        });

        const totalRating = transporter.reviews.reduce((sum, r) => sum + r.rating, 0);
        transporter.rating = totalRating / transporter.reviews.length;
        transporter.reviewCount = transporter.reviews.length;
        await transporter.save();
      }
    } else {
      trip.transporterRating = { rating, comment, createdAt: new Date() };
    }

    await trip.save();
    res.json({ success: true, trip });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/transporters/me
// @desc    Get own transporter profile
// @access  Private
router.get('/me', protect, async (req, res) => {
  try {
    const profile = await TransporterProfile.findOne({ user: req.user._id })
      .populate('reviews.farmer', 'name avatar');

    if (!profile) {
      return res.json({ success: true, profile: null });
    }

    res.json({ success: true, profile });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/transporters/me/earnings
// @desc    Get earnings summary
// @access  Private
router.get('/me/earnings', protect, async (req, res) => {
  try {
    const transporterProfile = await TransporterProfile.findOne({ user: req.user._id });
    if (!transporterProfile) {
      return res.status(404).json({ success: false, message: 'Profile not found' });
    }

    const completedTrips = await TransportTrip.find({
      transporter: transporterProfile._id,
      status: 'completed'
    })
      .populate('farmer', 'name')
      .sort({ completedAt: -1 })
      .limit(50);

    const stats = {
      totalEarnings: transporterProfile.totalEarnings,
      completedTrips: transporterProfile.completedTrips,
      totalDistance: transporterProfile.totalDistance,
      rating: transporterProfile.rating,
      reviewCount: transporterProfile.reviewCount
    };

    res.json({ success: true, trips: completedTrips, stats });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/transporters/me/dashboard
// @desc    Get transporter dashboard stats (combined)
// @access  Private
router.get('/me/dashboard', protect, async (req, res) => {
  try {
    const profile = await TransporterProfile.findOne({ user: req.user._id });
    if (!profile) {
      return res.json({ success: true, profile: null });
    }

    // Get all trips
    const allTrips = await TransportTrip.find({ transporter: profile._id })
      .populate('farmer', 'name avatar phone')
      .sort({ createdAt: -1 });

    const pending = allTrips.filter(t => t.status === 'pending');
    const active = allTrips.filter(t => ['accepted', 'picked-up', 'in-transit'].includes(t.status));
    const completed = allTrips.filter(t => t.status === 'completed');

    // Today's trips
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayTrips = allTrips.filter(t => new Date(t.createdAt) >= today);

    // Earnings from completed trips
    const totalEarnings = completed.reduce((sum, t) => sum + (t.fare?.totalFare || 0), 0);

    res.json({
      success: true,
      stats: {
        totalTrips: allTrips.length,
        completedTrips: completed.length,
        activeTrips: active.length,
        pendingRequests: pending.length,
        todayTrips: todayTrips.length,
        totalEarnings: profile.totalEarnings || totalEarnings,
        totalDistance: profile.totalDistance || 0,
        avgRating: profile.rating || 0,
        reviewCount: profile.reviewCount || 0,
        isOnline: profile.isOnline,
        isAvailable: profile.isAvailable
      },
      pendingTrips: pending.slice(0, 8),
      activeTrips: active.slice(0, 5),
      recentTrips: completed.slice(0, 8),
      profile: {
        _id: profile._id,
        driverName: profile.driverName,
        vehicleType: profile.vehicleType,
        vehicleNumber: profile.vehicleNumber,
        isOnline: profile.isOnline,
        isAvailable: profile.isAvailable,
        rating: profile.rating,
        reviewCount: profile.reviewCount
      }
    });
  } catch (error) {
    console.error('Transporter dashboard error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==================== SHARED ROUTES ====================

// @route   POST /api/transporters/routes
// @desc    Post a shared route
// @access  Private
router.post('/routes', protect, async (req, res) => {
  try {
    const profile = await TransporterProfile.findOne({ user: req.user._id });
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Transporter profile not found' });
    }

    const route = await TransportRoute.create({
      ...req.body,
      transporter: profile._id,
      driver: req.user._id,
      vehicleType: profile.vehicleType
    });

    res.status(201).json({ success: true, route });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/transporters/routes
// @desc    Search shared routes
// @access  Public
router.get('/routes', async (req, res) => {
  try {
    const { fromCity, toCity, date, vehicleType, page = 1, limit = 20 } = req.query;

    let query = { status: 'active' };

    if (fromCity) query['startLocation.city'] = { $regex: fromCity, $options: 'i' };
    if (toCity) query['endLocation.city'] = { $regex: toCity, $options: 'i' };
    if (date) {
      const start = new Date(date);
      const end = new Date(date);
      end.setHours(23, 59, 59, 999);
      query.departureTime = { $gte: start, $lte: end };
    }
    if (vehicleType) query.vehicleType = vehicleType;

    const routes = await TransportRoute.find(query)
      .populate('transporter', 'driverName rating avatar reviewCount')
      .sort({ departureTime: 1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    const total = await TransportRoute.countDocuments(query);

    res.json({
      success: true,
      routes,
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

// @route   GET /api/transporters/routes/me
// @desc    Get my posted routes
// @access  Private
router.get('/routes/me', protect, async (req, res) => {
  try {
    const routes = await TransportRoute.find({ driver: req.user._id })
      .sort({ createdAt: -1 });
    res.json({ success: true, routes });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   DELETE /api/transporters/routes/:id
// @desc    Cancel a shared route
// @access  Private
router.delete('/routes/:id', protect, async (req, res) => {
  try {
    const route = await TransportRoute.findOne({ _id: req.params.id, driver: req.user._id });
    if (!route) {
      return res.status(404).json({ success: false, message: 'Route not found or unauthorized' });
    }

    route.status = 'cancelled';
    await route.save();

    res.json({ success: true, message: 'Route cancelled' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;

