const mongoose = require('mongoose');

const TransportSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  driverName: {
    type: String,
    required: true
  },
  vehicleType: {
    type: String,
    enum: ['tractor', 'truck', 'mini-truck', 'pickup', 'tempo'],
    required: true
  },
  vehicleNumber: {
    type: String,
    required: true
  },
  capacity: {
    type: String,
    required: true
  },
  pricePerKm: {
    type: Number,
    required: true
  },
  location: {
    type: String,
    required: true
  },
  phone: {
    type: String,
    required: true
  },
  available: {
    type: Boolean,
    default: true
  },
  rating: {
    type: Number,
    default: 0
  },
  reviewCount: {
    type: Number,
    default: 0
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Transport', TransportSchema);
