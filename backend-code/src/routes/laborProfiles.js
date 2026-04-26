const express = require('express');
const LaborProfile = require('../models/LaborProfile');
const LaborJob = require('../models/LaborJob');
const Chat = require('../models/Chat');
const Notification = require('../models/Notification');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

const router = express.Router();

// ==================== LABOR PROFILES ====================

// @route   GET /api/labor-profiles
// @desc    Get all labor profiles with filters
// @access  Public
router.get('/', async (req, res) => {
  try {
    const {
      skill, city, state, minWage, maxWage, workType,
      available, rating, page = 1, limit = 20
    } = req.query;

    let query = { isOpenToWork: true };

    if (skill) query.skills = { $in: [skill] };
    if (city) query['location.city'] = { $regex: city, $options: 'i' };
    if (state) query['location.state'] = { $regex: state, $options: 'i' };
    if (workType) query.workType = workType;
    if (minWage || maxWage) {
      query.wageAmount = {};
      if (minWage) query.wageAmount.$gte = Number(minWage);
      if (maxWage) query.wageAmount.$lte = Number(maxWage);
    }
    if (rating) query.rating = { $gte: Number(rating) };

    const laborers = await LaborProfile.find(query)
      .populate('user', 'name avatar')
      .sort({ rating: -1, completedJobs: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    const total = await LaborProfile.countDocuments(query);

    res.json({
      success: true,
      laborers,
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

// @route   GET /api/labor-profiles/skills
// @desc    Get all available skills
// @access  Public
router.get('/skills', (req, res) => {
  const skills = [
    { id: 'harvesting', name: 'Harvesting', nameHi: 'कटाई' },
    { id: 'planting', name: 'Planting', nameHi: 'बुवाई' },
    { id: 'weeding', name: 'Weeding', nameHi: 'निराई' },
    { id: 'irrigation', name: 'Irrigation', nameHi: 'सिंचाई' },
    { id: 'pesticide-spraying', name: 'Pesticide Spraying', nameHi: 'कीटनाशक छिड़काव' },
    { id: 'packing', name: 'Packing', nameHi: 'पैकिंग' },
    { id: 'loading-unloading', name: 'Loading/Unloading', nameHi: 'लोडिंग/अनलोडिंग' },
    { id: 'tractor-driving', name: 'Tractor Driving', nameHi: 'ट्रैक्टर चलाना' },
    { id: 'greenhouse-work', name: 'Greenhouse Work', nameHi: 'ग्रीनहाउस कार्य' },
    { id: 'nursery-work', name: 'Nursery Work', nameHi: 'नर्सरी कार्य' },
    { id: 'pruning', name: 'Pruning', nameHi: 'छंटाई' },
    { id: 'grafting', name: 'Grafting', nameHi: 'कलम बांधना' },
    { id: 'soil-preparation', name: 'Soil Preparation', nameHi: 'मिट्टी तैयारी' },
    { id: 'mulching', name: 'Mulching', nameHi: 'मल्चिंग' },
    { id: 'transplanting', name: 'Transplanting', nameHi: 'रोपाई' },
    { id: 'livestock-care', name: 'Livestock Care', nameHi: 'पशु देखभाल' },
    { id: 'milking', name: 'Milking', nameHi: 'दूध दोहना' },
    { id: 'poultry-care', name: 'Poultry Care', nameHi: 'मुर्गी पालन' },
    { id: 'machinery-operation', name: 'Machinery Operation', nameHi: 'मशीनरी संचालन' },
    { id: 'equipment-repair', name: 'Equipment Repair', nameHi: 'उपकरण मरम्मत' },
    { id: 'construction', name: 'Construction', nameHi: 'निर्माण' },
    { id: 'fencing', name: 'Fencing', nameHi: 'बाड़ लगाना' },
    { id: 'other', name: 'Other', nameHi: 'अन्य' }
  ];

  res.json({ success: true, skills });
});

// @route   GET /api/labor-profiles/:id
// @desc    Get single labor profile
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const profile = await LaborProfile.findById(req.params.id)
      .populate('user', 'name avatar followers following')
      .populate('reviews.farmer', 'name avatar');

    if (!profile) {
      return res.status(404).json({ success: false, message: 'Profile not found' });
    }

    res.json({ success: true, profile });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/labor-profiles
// @desc    Create labor profile
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    // Check if profile already exists
    const existing = await LaborProfile.findOne({ user: req.user._id });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Profile already exists' });
    }

    const profile = await LaborProfile.create({
      ...req.body,
      user: req.user._id
    });

    res.status(201).json({ success: true, profile });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/labor-profiles/me
// @desc    Update own labor profile
// @access  Private
router.put('/me', protect, async (req, res) => {
  try {
    let profile = await LaborProfile.findOne({ user: req.user._id });

    if (!profile) {
      // Create if doesn't exist
      profile = await LaborProfile.create({
        ...req.body,
        user: req.user._id
      });
    } else {
      profile = await LaborProfile.findOneAndUpdate(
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

// @route   PUT /api/labor-profiles/me/availability
// @desc    Update availability status
// @access  Private
router.put('/me/availability', protect, async (req, res) => {
  try {
    const { isOpenToWork, availableFrom, availableTo } = req.body;

    const profile = await LaborProfile.findOneAndUpdate(
      { user: req.user._id },
      { isOpenToWork, availableFrom, availableTo, updatedAt: new Date() },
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

// ==================== LABOR JOBS ====================

// @route   POST /api/labor-profiles/:id/hire
// @desc    Send hiring request to laborer
// @access  Private
router.post('/:id/hire', protect, async (req, res) => {
  try {
    const laborProfile = await LaborProfile.findById(req.params.id);

    if (!laborProfile) {
      return res.status(404).json({ success: false, message: 'Laborer not found' });
    }

    if (!laborProfile.isOpenToWork) {
      return res.status(400).json({ success: false, message: 'Laborer is not available' });
    }

    // Create chat for communication
    let chat = await Chat.findOne({
      participants: { $all: [req.user._id, laborProfile.user] }
    });

    if (!chat) {
      chat = await Chat.create({
        participants: [req.user._id, laborProfile.user],
        chatType: 'direct'
      });
    }

    // Create job request
    const job = await LaborJob.create({
      farmer: req.user._id,
      laborer: laborProfile._id,
      title: req.body.title,
      description: req.body.description,
      skills: req.body.skills || [],
      workType: req.body.workType || 'daily',
      startDate: req.body.startDate,
      endDate: req.body.endDate,
      location: req.body.location,
      agreedWage: req.body.wage || laborProfile.wageAmount,
      wageType: req.body.wageType || laborProfile.wageType,
      chatId: chat._id
    });

    // Send notification to laborer
    const farmer = await User.findById(req.user._id).select('name');
    const notification = await Notification.create({
      user: laborProfile.user,
      type: 'job-request',
      title: 'New Job Request',
      message: `${farmer?.name || 'A farmer'} wants to hire you for "${req.body.title}"`,
      fromUser: req.user._id,
      chat: chat._id,
      actionUrl: '/dashboard'
    });

    // Send Socket.io real-time event
    const io = req.app.get('io');
    if (io) {
      io.to(`user:${laborProfile.user}`).emit('new-job-request', {
        jobId: job._id,
        farmerId: req.user._id,
        farmerName: farmer?.name,
        title: req.body.title,
        notification
      });
    }

    // Send initial chat message
    const systemMessage = {
      sender: req.user._id,
      content: `Hi! I'd like to hire you for "${req.body.title}". Wage: ₹${req.body.wage || laborProfile.wageAmount}/${req.body.wageType || laborProfile.wageType}. Please accept or discuss details.`,
      messageType: 'text',
      createdAt: new Date()
    };
    chat.messages.push(systemMessage);
    chat.lastMessage = {
      content: systemMessage.content,
      sender: req.user._id,
      createdAt: new Date()
    };
    chat.unreadCount = chat.unreadCount || new Map();
    chat.unreadCount.set(laborProfile.user.toString(), 1);
    chat.updatedAt = new Date();
    await chat.save();

    res.status(201).json({ success: true, job, chatId: chat._id });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/labor-profiles/jobs/received
// @desc    Get job requests received (for laborers)
// @access  Private
router.get('/jobs/received', protect, async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;

    const laborProfile = await LaborProfile.findOne({ user: req.user._id });
    if (!laborProfile) {
      return res.status(404).json({ success: false, message: 'Labor profile not found' });
    }

    let query = { laborer: laborProfile._id };
    if (status) query.status = status;

    const jobs = await LaborJob.find(query)
      .populate('farmer', 'name avatar phone location')
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    const total = await LaborJob.countDocuments(query);

    res.json({
      success: true,
      jobs,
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

// @route   GET /api/labor-profiles/jobs/sent
// @desc    Get job requests sent (for farmers)
// @access  Private
router.get('/jobs/sent', protect, async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;

    let query = { farmer: req.user._id };
    if (status) query.status = status;

    const jobs = await LaborJob.find(query)
      .populate('laborer', 'name avatar phone location rating skills')
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    const total = await LaborJob.countDocuments(query);

    res.json({
      success: true,
      jobs,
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

// @route   PUT /api/labor-profiles/jobs/:jobId/status
// @desc    Update job status (accept/reject/complete)
// @access  Private
router.put('/jobs/:jobId/status', protect, async (req, res) => {
  try {
    const { status, notes } = req.body;
    const job = await LaborJob.findById(req.params.jobId);

    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }

    const laborProfile = await LaborProfile.findOne({ user: req.user._id });
    const isLaborer = laborProfile && job.laborer.toString() === laborProfile._id.toString();
    const isFarmer = job.farmer.toString() === req.user._id.toString();

    if (!isLaborer && !isFarmer) {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    // Validate status transitions
    const validTransitions = {
      'pending': ['accepted', 'rejected'],
      'accepted': ['in-progress', 'cancelled'],
      'in-progress': ['completed', 'cancelled'],
      'completed': [],
      'rejected': [],
      'cancelled': []
    };

    if (!validTransitions[job.status].includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot change status from ${job.status} to ${status}`
      });
    }

    job.status = status;

    if (status === 'completed') {
      job.completedAt = new Date();
      job.completionNotes = notes;

      // Update laborer stats
      if (laborProfile) {
        laborProfile.completedJobs += 1;
        laborProfile.totalEarnings += job.totalAmount || job.agreedWage;
        await laborProfile.save();
      }
    }

    job.updatedAt = new Date();
    await job.save();

    res.json({ success: true, job });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/labor-profiles/jobs/:jobId/rate
// @desc    Rate completed job
// @access  Private
router.post('/jobs/:jobId/rate', protect, async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const job = await LaborJob.findById(req.params.jobId);

    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }

    if (job.status !== 'completed') {
      return res.status(400).json({ success: false, message: 'Can only rate completed jobs' });
    }

    const laborProfile = await LaborProfile.findOne({ user: req.user._id });
    const isLaborer = laborProfile && job.laborer.toString() === laborProfile._id.toString();
    const isFarmer = job.farmer.toString() === req.user._id.toString();

    if (isFarmer) {
      job.farmerRating = { rating, comment, createdAt: new Date() };

      // Update laborer's overall rating
      const targetProfile = await LaborProfile.findById(job.laborer);
      if (targetProfile) {
        targetProfile.reviews.push({
          farmer: req.user._id,
          rating,
          comment,
          jobId: job._id
        });

        const totalRating = targetProfile.reviews.reduce((sum, r) => sum + r.rating, 0);
        targetProfile.rating = totalRating / targetProfile.reviews.length;
        targetProfile.reviewCount = targetProfile.reviews.length;
        await targetProfile.save();
      }
    } else if (isLaborer) {
      job.laborerRating = { rating, comment, createdAt: new Date() };
    }

    await job.save();
    res.json({ success: true, job });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/labor-profiles/me
// @desc    Get own labor profile
// @access  Private
router.get('/me', protect, async (req, res) => {
  try {
    const profile = await LaborProfile.findOne({ user: req.user._id })
      .populate('reviews.farmer', 'name avatar');

    if (!profile) {
      return res.json({ success: true, profile: null });
    }

    res.json({ success: true, profile });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/labor-profiles/me/earnings
// @desc    Get earnings history
// @access  Private
router.get('/me/earnings', protect, async (req, res) => {
  try {
    const laborProfile = await LaborProfile.findOne({ user: req.user._id });
    if (!laborProfile) {
      return res.status(404).json({ success: false, message: 'Profile not found' });
    }

    const completedJobs = await LaborJob.find({
      laborer: laborProfile._id,
      status: 'completed'
    })
      .populate('farmer', 'name')
      .sort({ completedAt: -1 })
      .limit(50);

    const stats = {
      totalEarnings: laborProfile.totalEarnings,
      completedJobs: laborProfile.completedJobs,
      rating: laborProfile.rating,
      reviewCount: laborProfile.reviewCount
    };

    res.json({ success: true, earnings: completedJobs, stats });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/labor-profiles/me/dashboard
// @desc    Get dashboard stats for logged-in laborer
// @access  Private
router.get('/me/dashboard', protect, async (req, res) => {
  try {
    const profile = await LaborProfile.findOne({ user: req.user._id });
    if (!profile) {
      return res.json({ success: true, stats: null, profile: null });
    }

    const allJobs = await LaborJob.find({ laborer: profile._id });
    const pending = allJobs.filter(j => j.status === 'pending');
    const active = allJobs.filter(j => j.status === 'in-progress' || j.status === 'accepted');

    res.json({
      success: true,
      stats: {
        totalJobs: allJobs.length,
        completedJobs: profile.completedJobs,
        activeJobs: active.length,
        pendingRequests: pending.length,
        totalEarnings: profile.totalEarnings,
        avgRating: profile.rating,
        reviewCount: profile.reviewCount,
        isOpenToWork: profile.isOpenToWork,
      },
      profile: {
        _id: profile._id,
        name: profile.name,
        skills: profile.skills,
        wageAmount: profile.wageAmount,
        wageType: profile.wageType,
        location: profile.location,
        isOpenToWork: profile.isOpenToWork,
      }
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;

