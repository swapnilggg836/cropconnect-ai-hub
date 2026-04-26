const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');

// In-memory storage (replace with MongoDB model when ready)
let doctorProfiles = [];

// GET all doctor profiles
router.get('/', async (req, res) => {
  try {
    const { specialization, location, available } = req.query;
    let filtered = [...doctorProfiles];
    
    if (specialization) {
      filtered = filtered.filter(d => d.specialization?.toLowerCase().includes(specialization.toLowerCase()));
    }
    if (location) {
      filtered = filtered.filter(d => 
        d.location?.city?.toLowerCase().includes(location.toLowerCase()) ||
        d.location?.state?.toLowerCase().includes(location.toLowerCase())
      );
    }
    if (available === 'true') {
      filtered = filtered.filter(d => d.isAvailable);
    }

    res.json({ success: true, profiles: filtered });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET single doctor profile
router.get('/:id', async (req, res) => {
  try {
    const profile = doctorProfiles.find(d => d._id === req.params.id);
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Doctor profile not found' });
    }
    res.json({ success: true, profile });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// CREATE doctor profile
router.post('/', protect, async (req, res) => {
  try {
    const profile = {
      _id: Date.now().toString(),
      user: req.user._id,
      userName: req.user.name,
      ...req.body,
      isAvailable: true,
      rating: 0,
      consultations: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    doctorProfiles.push(profile);
    res.status(201).json({ success: true, profile });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// UPDATE doctor profile
router.put('/:id', protect, async (req, res) => {
  try {
    const index = doctorProfiles.findIndex(d => d._id === req.params.id);
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Doctor profile not found' });
    }
    doctorProfiles[index] = { ...doctorProfiles[index], ...req.body, updatedAt: new Date() };
    res.json({ success: true, profile: doctorProfiles[index] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// UPDATE availability
router.put('/:id/availability', protect, async (req, res) => {
  try {
    const index = doctorProfiles.findIndex(d => d._id === req.params.id);
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Doctor profile not found' });
    }
    doctorProfiles[index].isAvailable = req.body.isAvailable;
    doctorProfiles[index].updatedAt = new Date();
    res.json({ success: true, profile: doctorProfiles[index] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
