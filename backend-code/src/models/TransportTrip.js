const mongoose = require('mongoose');

const TransportTripSchema = new mongoose.Schema({
  // Parties
  farmer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  transporter: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'TransporterProfile',
    required: true
  },
  // Trip Details
  tripType: {
    type: String,
    enum: ['crop-delivery', 'mandi-delivery', 'equipment-transport', 'fertilizer-pickup', 'livestock', 'general'],
    required: true
  },
  // Locations
  pickup: {
    address: { type: String, required: true },
    city: String,
    state: String,
    pincode: String,
    landmark: String,
    lat: Number,
    lng: Number,
    contactName: String,
    contactPhone: String
  },
  dropoff: {
    address: { type: String, required: true },
    city: String,
    state: String,
    pincode: String,
    landmark: String,
    lat: Number,
    lng: Number,
    contactName: String,
    contactPhone: String
  },
  // Load Details
  loadDetails: {
    description: { type: String, required: true },
    weight: Number,
    weightUnit: { type: String, enum: ['kg', 'quintal', 'ton'], default: 'kg' },
    quantity: Number,
    quantityUnit: String,
    isFragile: { type: Boolean, default: false },
    requiresColdStorage: { type: Boolean, default: false },
    specialInstructions: String
  },
  // Scheduling
  scheduledDate: {
    type: Date,
    required: true
  },
  scheduledTime: {
    type: String
  },
  isUrgent: {
    type: Boolean,
    default: false
  },
  // Distance & Pricing
  estimatedDistance: {
    type: Number // in km
  },
  estimatedDuration: {
    type: Number // in minutes
  },
  fare: {
    baseFare: { type: Number, required: true },
    distanceCharge: { type: Number, default: 0 },
    loadingCharge: { type: Number, default: 0 },
    urgentCharge: { type: Number, default: 0 },
    tollCharges: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    totalFare: { type: Number, required: true }
  },
  // Payment
  paymentMethod: {
    type: String,
    enum: ['cash', 'upi', 'bank-transfer', 'wallet'],
    default: 'cash'
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'partial', 'completed', 'refunded'],
    default: 'pending'
  },
  advancePaid: {
    type: Number,
    default: 0
  },
  // Trip Status
  status: {
    type: String,
    enum: [
      'pending',        // Farmer requested
      'accepted',       // Transporter accepted
      'rejected',       // Transporter rejected
      'on-the-way',     // Transporter heading to pickup
      'arrived',        // At pickup location
      'loading',        // Loading goods
      'in-transit',     // On the way to destination
      'reached',        // Reached destination
      'unloading',      // Unloading goods
      'completed',      // Trip completed
      'cancelled'       // Cancelled by either party
    ],
    default: 'pending'
  },
  // Live Tracking
  currentLocation: {
    lat: Number,
    lng: Number,
    updatedAt: Date
  },
  locationHistory: [{
    lat: Number,
    lng: Number,
    timestamp: Date
  }],
  // Timestamps
  requestedAt: {
    type: Date,
    default: Date.now
  },
  acceptedAt: Date,
  startedAt: Date,
  pickedUpAt: Date,
  deliveredAt: Date,
  completedAt: Date,
  cancelledAt: Date,
  // Cancellation
  cancellation: {
    cancelledBy: { type: String, enum: ['farmer', 'transporter'] },
    reason: String,
    refundAmount: Number
  },
  // Chat
  chatId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Chat'
  },
  // OTP Verification
  pickupOtp: {
    code: String,
    verified: { type: Boolean, default: false }
  },
  deliveryOtp: {
    code: String,
    verified: { type: Boolean, default: false }
  },
  // Ratings
  farmerRating: {
    rating: Number,
    comment: String,
    createdAt: Date
  },
  transporterRating: {
    rating: Number,
    comment: String,
    createdAt: Date
  },
  // Notes
  notes: [{
    author: { type: String, enum: ['farmer', 'transporter', 'system'] },
    content: String,
    createdAt: { type: Date, default: Date.now }
  }],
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
TransportTripSchema.index({ farmer: 1, status: 1 });
TransportTripSchema.index({ transporter: 1, status: 1 });
TransportTripSchema.index({ scheduledDate: 1 });
TransportTripSchema.index({ createdAt: -1 });

module.exports = mongoose.model('TransportTrip', TransportTripSchema);
