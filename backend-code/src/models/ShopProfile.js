const mongoose = require('mongoose');

const ShopProfileSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  // Shop Details
  shopName: {
    type: String,
    required: true
  },
  ownerName: {
    type: String,
    required: true
  },
  shopType: {
    type: String,
    enum: ['fertilizer', 'seeds', 'pesticides', 'equipment', 'feed', 'general', 'organic', 'irrigation', 'nursery'],
    default: 'general'
  },
  description: {
    type: String,
    maxlength: 1000
  },
  // Business Details
  gstNumber: {
    type: String
  },
  licenseNumber: {
    type: String
  },
  panNumber: {
    type: String
  },
  establishedYear: {
    type: Number
  },
  // Images
  logo: {
    type: String
  },
  shopImages: [{
    url: String,
    caption: String
  }],
  // Location
  location: {
    address: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    pincode: { type: String },
    landmark: String,
    lat: Number,
    lng: Number
  },
  // Contact
  phone: {
    type: String,
    required: true
  },
  alternatePhone: {
    type: String
  },
  email: {
    type: String
  },
  whatsappEnabled: {
    type: Boolean,
    default: true
  },
  // Business Hours
  businessHours: {
    monday: { open: String, close: String, isClosed: { type: Boolean, default: false } },
    tuesday: { open: String, close: String, isClosed: { type: Boolean, default: false } },
    wednesday: { open: String, close: String, isClosed: { type: Boolean, default: false } },
    thursday: { open: String, close: String, isClosed: { type: Boolean, default: false } },
    friday: { open: String, close: String, isClosed: { type: Boolean, default: false } },
    saturday: { open: String, close: String, isClosed: { type: Boolean, default: false } },
    sunday: { open: String, close: String, isClosed: { type: Boolean, default: true } }
  },
  isOpen: {
    type: Boolean,
    default: true
  },
  // Delivery
  deliveryAvailable: {
    type: Boolean,
    default: false
  },
  deliveryRadius: {
    type: Number, // in km
    default: 0
  },
  freeDeliveryAbove: {
    type: Number,
    default: 0
  },
  deliveryCharges: {
    type: Number,
    default: 0
  },
  // Service Area
  serviceArea: [{
    type: String // List of cities/villages served
  }],
  // Payment Methods
  acceptedPayments: [{
    type: String,
    enum: ['cash', 'upi', 'card', 'bank-transfer', 'credit']
  }],
  upiId: {
    type: String
  },
  // Products (categories this shop deals in)
  productCategories: [{
    type: String,
    enum: [
      'fertilizers-chemical', 'fertilizers-organic', 'fertilizers-bio',
      'pesticides-insecticide', 'pesticides-fungicide', 'pesticides-herbicide', 'pesticides-bio',
      'seeds-vegetable', 'seeds-grain', 'seeds-pulse', 'seeds-hybrid', 'seeds-organic',
      'micronutrients', 'growth-promoters', 'soil-conditioners',
      'equipment-sprayers', 'equipment-tools', 'equipment-irrigation',
      'feed-cattle', 'feed-poultry', 'feed-fish',
      'accessories', 'packaging', 'other'
    ]
  }],
  // Brands
  brands: [{
    type: String
  }],
  // Ratings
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
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'ShopOrder' },
    createdAt: { type: Date, default: Date.now }
  }],
  // Stats
  totalProducts: {
    type: Number,
    default: 0
  },
  totalOrders: {
    type: Number,
    default: 0
  },
  totalSales: {
    type: Number,
    default: 0
  },
  // Verification
  isVerified: {
    type: Boolean,
    default: false
  },
  verifiedAt: {
    type: Date
  },
  // Status
  status: {
    type: String,
    enum: ['active', 'inactive', 'suspended', 'pending-verification'],
    default: 'active'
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

// Indexes
ShopProfileSchema.index({ 'location.city': 1, 'location.state': 1 });
ShopProfileSchema.index({ shopType: 1 });
ShopProfileSchema.index({ rating: -1 });
ShopProfileSchema.index({ isOpen: 1, isVerified: 1 });

module.exports = mongoose.model('ShopProfile', ShopProfileSchema);
