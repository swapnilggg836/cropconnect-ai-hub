const mongoose = require('mongoose');

const TransporterProfileSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  // Driver Details
  driverName: {
    type: String,
    required: true
  },
  avatar: {
    type: String,
    default: null
  },
  phone: {
    type: String,
    required: true
  },
  alternatePhone: {
    type: String
  },
  // Vehicle Details
  vehicleType: {
    type: String,
    enum: ['pickup', 'mini-truck', 'tractor-trolley', 'tempo', 'truck-small', 'truck-medium', 'truck-heavy', 'tanker', 'container'],
    required: true
  },
  vehicleBrand: {
    type: String
  },
  vehicleModel: {
    type: String
  },
  vehicleNumber: {
    type: String,
    required: true
  },
  vehicleYear: {
    type: Number
  },
  fuelType: {
    type: String,
    enum: ['petrol', 'diesel', 'cng', 'electric'],
    default: 'diesel'
  },
  loadCapacity: {
    value: { type: Number, required: true },
    unit: { type: String, enum: ['kg', 'ton', 'quintal'], default: 'ton' }
  },
  // Pricing
  basePricePerKm: {
    type: Number,
    required: true
  },
  basePricePerTrip: {
    type: Number
  },
  minimumCharge: {
    type: Number,
    default: 0
  },
  loadingCharges: {
    type: Number,
    default: 0
  },
  // Service Area
  serviceArea: {
    city: { type: String, required: true },
    state: { type: String, required: true },
    radius: { type: Number, default: 50 } // km
  },
  willingToTravel: {
    type: Boolean,
    default: true
  },
  maxTravelDistance: {
    type: Number, // in km
    default: 500
  },
  // Availability
  isOnline: {
    type: Boolean,
    default: false
  },
  isAvailable: {
    type: Boolean,
    default: true
  },
  availableDays: [{
    type: String,
    enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
  }],
  availableHours: {
    start: { type: String, default: '06:00' },
    end: { type: String, default: '22:00' }
  },
  // Current Location (for live tracking)
  currentLocation: {
    lat: Number,
    lng: Number,
    updatedAt: Date
  },
  // Documents
  licenseNumber: {
    type: String,
    required: true
  },
  licenseExpiry: {
    type: Date
  },
  insuranceNumber: {
    type: String
  },
  insuranceExpiry: {
    type: Date
  },
  rcNumber: {
    type: String
  },
  documents: [{
    type: { type: String, enum: ['license', 'rc', 'insurance', 'permit', 'pollution'] },
    url: String,
    expiryDate: Date,
    verified: { type: Boolean, default: false }
  }],
  // Specializations
  specializations: [{
    type: String,
    enum: ['perishables', 'grains', 'livestock', 'equipment', 'fertilizers', 'cold-storage', 'fragile', 'bulk', 'mandi-delivery']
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
    tripId: { type: mongoose.Schema.Types.ObjectId, ref: 'TransportTrip' },
    createdAt: { type: Date, default: Date.now }
  }],
  // Stats
  completedTrips: {
    type: Number,
    default: 0
  },
  totalDistance: {
    type: Number,
    default: 0 // in km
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
TransporterProfileSchema.index({ 'serviceArea.city': 1, 'serviceArea.state': 1 });
TransporterProfileSchema.index({ vehicleType: 1 });
TransporterProfileSchema.index({ isOnline: 1, isAvailable: 1 });
TransporterProfileSchema.index({ rating: -1 });
TransporterProfileSchema.index({ basePricePerKm: 1 });

module.exports = mongoose.model('TransporterProfile', TransporterProfileSchema);
