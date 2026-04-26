const mongoose = require('mongoose');

const BookingSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  bookingType: {
    type: String,
    enum: ['transport', 'doctor', 'labor'],
    required: true
  },
  // Reference to specific service provider based on type
  transport: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Transport'
  },
  doctor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Doctor'
  },
  labor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Labor'
  },
  // Transport booking details
  pickup: {
    address: String,
    city: String,
    pincode: String
  },
  dropoff: {
    address: String,
    city: String,
    pincode: String
  },
  distance: {
    type: Number // in km
  },
  cargo: {
    type: String,
    description: String,
    weight: String
  },
  // Doctor booking details
  consultationType: {
    type: String,
    enum: ['video', 'phone', 'in-person']
  },
  symptoms: {
    type: String
  },
  // Labor booking details
  workType: {
    type: String
  },
  numberOfWorkers: {
    type: Number
  },
  workDuration: {
    type: String // e.g., "2 days", "1 week"
  },
  // Common fields
  scheduledDate: {
    type: Date,
    required: true
  },
  scheduledTime: {
    type: String
  },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'in-progress', 'completed', 'cancelled'],
    default: 'pending'
  },
  statusHistory: [{
    status: String,
    timestamp: {
      type: Date,
      default: Date.now
    },
    note: String
  }],
  estimatedPrice: {
    type: Number
  },
  finalPrice: {
    type: Number
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'refunded'],
    default: 'pending'
  },
  rating: {
    type: Number,
    min: 1,
    max: 5
  },
  review: {
    type: String
  },
  notes: {
    type: String
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Index for user bookings
BookingSchema.index({ user: 1, createdAt: -1 });
BookingSchema.index({ status: 1 });

module.exports = mongoose.model('Booking', BookingSchema);
