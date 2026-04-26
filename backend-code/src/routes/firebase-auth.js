// Firebase OTP Authentication Routes
const express = require('express');
const router = express.Router();
const User = require('../models/User');
const jwt = require('jsonwebtoken');

// Generate JWT Token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'your_super_secret_key', {
    expiresIn: '30d'
  });
};

// OTP Store (in production, use Redis)
const otpStore = new Map();

// Generate OTP
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Send OTP (mock - in production, integrate with SMS provider)
router.post('/send-otp', async (req, res) => {
  try {
    const { phone, type = 'login' } = req.body; // type: 'login', 'signup', 'reset'
    
    if (!phone) {
      return res.status(400).json({ success: false, message: 'Phone number is required' });
    }
    
    // Validate phone format (Indian numbers)
    const phoneRegex = /^(\+91)?[6-9]\d{9}$/;
    if (!phoneRegex.test(phone.replace(/\s/g, ''))) {
      return res.status(400).json({ success: false, message: 'Invalid phone number format' });
    }
    
    // Check if user exists for login/reset
    if (type === 'login' || type === 'reset') {
      const user = await User.findOne({ phone: phone.replace(/\s/g, '') });
      if (!user && type === 'login') {
        return res.status(404).json({ success: false, message: 'User not found. Please signup first.' });
      }
    }
    
    // Generate OTP
    const otp = generateOTP();
    const expiresAt = Date.now() + 5 * 60 * 1000; // 5 minutes
    
    // Store OTP
    otpStore.set(phone.replace(/\s/g, ''), { otp, expiresAt, type, attempts: 0 });
    
    // In production, send OTP via SMS (Twilio, Firebase, MSG91, etc.)
    console.log(`📱 OTP for ${phone}: ${otp}`); // Remove in production!
    
    res.json({
      success: true,
      message: 'OTP sent successfully',
      // Don't send OTP in response in production!
      // Only for development:
      devOtp: process.env.NODE_ENV === 'development' ? otp : undefined
    });
    
  } catch (error) {
    console.error('Send OTP error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Verify OTP
router.post('/verify-otp', async (req, res) => {
  try {
    const { phone, otp, name, role } = req.body;
    
    if (!phone || !otp) {
      return res.status(400).json({ success: false, message: 'Phone and OTP are required' });
    }
    
    const cleanPhone = phone.replace(/\s/g, '');
    const storedData = otpStore.get(cleanPhone);
    
    if (!storedData) {
      return res.status(400).json({ success: false, message: 'OTP expired or not found. Please request again.' });
    }
    
    // Check attempts
    if (storedData.attempts >= 3) {
      otpStore.delete(cleanPhone);
      return res.status(400).json({ success: false, message: 'Too many attempts. Please request new OTP.' });
    }
    
    // Check expiry
    if (Date.now() > storedData.expiresAt) {
      otpStore.delete(cleanPhone);
      return res.status(400).json({ success: false, message: 'OTP expired. Please request again.' });
    }
    
    // Verify OTP
    if (storedData.otp !== otp) {
      storedData.attempts++;
      return res.status(400).json({ success: false, message: 'Invalid OTP' });
    }
    
    // OTP verified - delete from store
    otpStore.delete(cleanPhone);
    
    // Handle based on type
    let user = await User.findOne({ phone: cleanPhone });
    
    if (storedData.type === 'signup' && !user) {
      // Create new user
      if (!name || !role) {
        return res.status(400).json({ success: false, message: 'Name and role required for signup' });
      }
      
      user = await User.create({
        name,
        phone: cleanPhone,
        role,
        email: `${cleanPhone}@cropconnect.temp`, // Temporary email
        password: Math.random().toString(36).slice(-8) // Random password
      });
    }
    
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    const token = generateToken(user._id);
    
    res.json({
      success: true,
      message: 'OTP verified successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        location: user.location,
        avatar: user.avatar
      },
      token
    });
    
  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Reset password with OTP
router.post('/reset-password', async (req, res) => {
  try {
    const { phone, otp, newPassword } = req.body;
    
    if (!phone || !otp || !newPassword) {
      return res.status(400).json({ success: false, message: 'All fields are required' });
    }
    
    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
    }
    
    const cleanPhone = phone.replace(/\s/g, '');
    const storedData = otpStore.get(cleanPhone);
    
    if (!storedData || storedData.type !== 'reset') {
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
    }
    
    if (Date.now() > storedData.expiresAt || storedData.otp !== otp) {
      otpStore.delete(cleanPhone);
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
    }
    
    // Find and update user
    const user = await User.findOne({ phone: cleanPhone });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    user.password = newPassword;
    await user.save();
    
    otpStore.delete(cleanPhone);
    
    res.json({
      success: true,
      message: 'Password reset successfully'
    });
    
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Check phone registration status
router.get('/check-phone/:phone', async (req, res) => {
  try {
    const cleanPhone = req.params.phone.replace(/\s/g, '');
    const user = await User.findOne({ phone: cleanPhone });
    
    res.json({
      success: true,
      exists: !!user,
      role: user?.role
    });
    
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
