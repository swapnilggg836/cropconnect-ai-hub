const mongoose = require('mongoose');

const ShopSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  name: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['fertilizer', 'seeds', 'pesticides', 'equipment', 'general'],
    default: 'general'
  },
  products: [{
    type: String
  }],
  location: {
    type: String,
    required: true
  },
  address: {
    type: String,
    required: true
  },
  phone: {
    type: String,
    required: true
  },
  openTime: {
    type: String,
    default: '9:00 AM'
  },
  closeTime: {
    type: String,
    default: '6:00 PM'
  },
  rating: {
    type: Number,
    default: 0
  },
  reviewCount: {
    type: Number,
    default: 0
  },
  isOpen: {
    type: Boolean,
    default: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Shop', ShopSchema);
