const mongoose = require('mongoose');

const LaborProfileSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  // Personal Details
  name: {
    type: String,
    required: true
  },
  avatar: {
    type: String,
    default: null
  },
  bio: {
    type: String,
    maxlength: 500
  },
  // Skills
  skills: [{
    type: String,
    enum: [
      'harvesting', 'planting', 'weeding', 'irrigation', 'pesticide-spraying',
      'packing', 'loading-unloading', 'tractor-driving', 'greenhouse-work',
      'nursery-work', 'pruning', 'grafting', 'soil-preparation', 'mulching',
      'transplanting', 'seed-treatment', 'composting', 'livestock-care',
      'milking', 'poultry-care', 'fish-farming', 'beekeeping', 'machinery-operation',
      'equipment-repair', 'construction', 'fencing', 'well-digging', 'other'
    ]
  }],
  experience: {
    years: { type: Number, default: 0 },
    description: { type: String, default: '' }
  },
  // Wage Expectations
  wageType: {
    type: String,
    enum: ['hourly', 'daily', 'weekly', 'monthly', 'contract'],
    default: 'daily'
  },
  wageAmount: {
    type: Number,
    required: true
  },
  wageNegotiable: {
    type: Boolean,
    default: true
  },
  // Work Preferences
  workType: {
    type: String,
    enum: ['full-time', 'part-time', 'seasonal', 'contract', 'daily'],
    default: 'daily'
  },
  // Availability
  isOpenToWork: {
    type: Boolean,
    default: true
  },
  availableFrom: {
    type: Date,
    default: Date.now
  },
  availableTo: {
    type: Date
  },
  availableDays: [{
    type: String,
    enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
  }],
  // Location
  location: {
    city: { type: String, required: true },
    state: { type: String, required: true },
    pincode: { type: String }
  },
  workingRadius: {
    type: Number, // in km
    default: 25
  },
  willingToTravel: {
    type: Boolean,
    default: false
  },
  // Languages
  languages: [{
    type: String,
    enum: ['hindi', 'english', 'marathi', 'gujarati', 'punjabi', 'tamil', 'telugu', 'kannada', 'bengali', 'malayalam', 'odia', 'assamese', 'other']
  }],
  // Tools Owned
  toolsOwned: [{
    type: String
  }],
  hasOwnTransport: {
    type: Boolean,
    default: false
  },
  // Contact
  phone: {
    type: String,
    required: true
  },
  whatsappEnabled: {
    type: Boolean,
    default: true
  },
  contactVisible: {
    type: Boolean,
    default: true
  },
  // Ratings & Reviews
  rating: {
    type: Number,
    default: 0,
    min: 0,
    max: 5
  },
  reviewCount: {
    type: Number,
    default: 0
  },
  reviews: [{
    farmer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    rating: { type: Number, min: 1, max: 5 },
    comment: String,
    jobId: { type: mongoose.Schema.Types.ObjectId, ref: 'LaborJob' },
    createdAt: { type: Date, default: Date.now }
  }],
  // Stats
  completedJobs: {
    type: Number,
    default: 0
  },
  totalEarnings: {
    type: Number,
    default: 0
  },
  // Verification
  isVerified: {
    type: Boolean,
    default: false
  },
  idProof: {
    type: String // Aadhaar/Voter ID etc
  },
  // Timestamps
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Index for search
LaborProfileSchema.index({ 'location.city': 1, 'location.state': 1 });
LaborProfileSchema.index({ skills: 1 });
LaborProfileSchema.index({ rating: -1 });
LaborProfileSchema.index({ wageAmount: 1 });
LaborProfileSchema.index({ isOpenToWork: 1 });

module.exports = mongoose.model('LaborProfile', LaborProfileSchema);
