const mongoose = require('mongoose');

// Universal "Post Anything" Schema
const UniversalPostSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  // Post Type
  postType: {
    type: String,
    enum: ['sell', 'rent', 'service', 'labor'],
    required: true
  },
  // Basic Info
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    maxlength: 200
  },
  description: {
    type: String,
    default: '',
    maxlength: 5000
  },
  // Category - flexible string (no strict enum)
  category: {
    type: String,
    required: true,
    default: 'other'
  },
  subcategory: {
    type: String,
    default: ''
  },
  // Pricing
  price: {
    type: Number,
    required: true,
    min: 0
  },
  priceType: {
    type: String,
    enum: ['fixed', 'negotiable', 'per-kg', 'per-quintal', 'per-piece', 'per-day', 'per-hour', 'per-month', 'per-km', 'per-acre'],
    default: 'fixed'
  },
  isNegotiable: {
    type: Boolean,
    default: false
  },
  // Quantity
  quantity: {
    type: Number,
    default: 1
  },
  unit: {
    type: String,
    enum: ['kg', 'quintal', 'ton', 'piece', 'bag', 'liter', 'acre', 'hour', 'day', 'month', 'trip', 'job', 'other'],
    default: 'piece'
  },
  // Availability
  availableFrom: {
    type: Date,
    default: Date.now
  },
  availableTo: {
    type: Date
  },
  isAvailable: {
    type: Boolean,
    default: true
  },
  // Location
  location: {
    city: { type: String, required: true },
    state: { type: String, required: true },
    pincode: { type: String },
    address: { type: String }
  },
  // Delivery Options
  deliveryAvailable: {
    type: Boolean,
    default: false
  },
  deliveryRadius: {
    type: Number, // in km
    default: 0
  },
  deliveryCharge: {
    type: Number,
    default: 0
  },
  // Contact
  contactVisible: {
    type: Boolean,
    default: true
  },
  phone: {
    type: String
  },
  whatsappEnabled: {
    type: Boolean,
    default: true
  },
  // Images
  images: [{
    url: String,
    caption: String
  }],
  // Engagement
  views: {
    type: Number,
    default: 0
  },
  saves: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  interests: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    message: String,
    createdAt: { type: Date, default: Date.now }
  }],
  // Status
  status: {
    type: String,
    enum: ['active', 'sold', 'rented', 'expired', 'deleted'],
    default: 'active'
  },
  // Rent-specific fields
  rentDuration: { type: String },
  securityDeposit: { type: Number, default: 0 },
  rentDetails: {
    minDuration: Number,
    maxDuration: Number,
    securityDeposit: Number
  },
  // Service-specific fields
  serviceArea: { type: String },
  availability: { type: String },
  // Labor-specific fields
  skillType: { type: String },
  experienceYears: { type: Number, default: 0 },
  workSchedule: { type: String },
  laborDetails: {
    workType: {
      type: String,
      enum: ['full-time', 'part-time', 'seasonal', 'contract', 'daily']
    },
    experienceRequired: String,
    numberOfWorkers: Number
  },
  // Quality/Condition
  condition: {
    type: String,
    enum: ['new', 'like-new', 'good', 'fair', 'used'],
    default: 'good'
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

// Index for search and filtering
UniversalPostSchema.index({ title: 'text', description: 'text' });
UniversalPostSchema.index({ 'location.city': 1, 'location.state': 1 });
UniversalPostSchema.index({ category: 1, postType: 1 });
UniversalPostSchema.index({ price: 1 });
UniversalPostSchema.index({ createdAt: -1 });

module.exports = mongoose.model('UniversalPost', UniversalPostSchema);
