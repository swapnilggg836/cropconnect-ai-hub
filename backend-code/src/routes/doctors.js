const express = require('express');
const Doctor = require('../models/Doctor');
const { protect } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/doctors
// @desc    Get all doctors
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { specialization, location, available } = req.query;
    
    let query = {};
    if (specialization) query.specialization = { $regex: specialization, $options: 'i' };
    if (location) query.location = { $regex: location, $options: 'i' };
    if (available !== undefined) query.available = available === 'true';

    const doctors = await Doctor.find(query)
      .populate('user', 'name avatar')
      .sort({ rating: -1 });

    res.json({
      success: true,
      doctors: doctors.map(d => ({
        id: d._id,
        userId: d.user._id,
        name: d.name,
        specialization: d.specialization,
        experience: d.experience,
        consultationFee: d.consultationFee,
        location: d.location,
        phone: d.phone,
        available: d.available,
        rating: d.rating,
        reviewCount: d.reviewCount,
        avatar: d.avatar || d.user?.avatar,
        languages: d.languages
      }))
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/doctors
// @desc    Register as doctor
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const { name, specialization, experience, consultationFee, location, phone, languages, avatar } = req.body;

    const doctor = await Doctor.create({
      user: req.user._id,
      name,
      specialization,
      experience,
      consultationFee,
      location,
      phone,
      languages: languages || [],
      avatar
    });

    res.status(201).json({
      success: true,
      doctor: {
        id: doctor._id,
        userId: doctor.user,
        name: doctor.name,
        specialization: doctor.specialization,
        experience: doctor.experience,
        consultationFee: doctor.consultationFee,
        location: doctor.location,
        phone: doctor.phone,
        available: doctor.available,
        rating: doctor.rating,
        reviewCount: doctor.reviewCount,
        avatar: doctor.avatar,
        languages: doctor.languages
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/doctors/:id
// @desc    Update doctor profile
// @access  Private
router.put('/:id', protect, async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.id);
    
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    if (doctor.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    const updatedDoctor = await Doctor.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    res.json({ success: true, doctor: updatedDoctor });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
