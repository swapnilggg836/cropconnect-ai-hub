const mongoose = require('mongoose');

const LaborJobSchema = new mongoose.Schema({
  // Parties
  farmer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  laborer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'LaborProfile',
    required: true
  },
  // Job Details
  title: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  skills: [{
    type: String
  }],
  // Work Schedule
  workType: {
    type: String,
    enum: ['full-time', 'part-time', 'seasonal', 'contract', 'daily'],
    default: 'daily'
  },
  startDate: {
    type: Date,
    required: true
  },
  endDate: {
    type: Date
  },
  workingHours: {
    start: String,
    end: String
  },
  // Location
  location: {
    city: String,
    state: String,
    address: String
  },
  // Payment
  agreedWage: {
    type: Number,
    required: true
  },
  wageType: {
    type: String,
    enum: ['hourly', 'daily', 'weekly', 'monthly', 'contract'],
    default: 'daily'
  },
  totalAmount: {
    type: Number,
    default: 0
  },
  advancePaid: {
    type: Number,
    default: 0
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'partial', 'completed'],
    default: 'pending'
  },
  // Status
  status: {
    type: String,
    enum: ['pending', 'accepted', 'rejected', 'in-progress', 'completed', 'cancelled', 'disputed'],
    default: 'pending'
  },
  // Chat Thread
  chatId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Chat'
  },
  // Completion
  completedAt: {
    type: Date
  },
  completionNotes: {
    type: String
  },
  // Rating (after completion)
  farmerRating: {
    rating: Number,
    comment: String,
    createdAt: Date
  },
  laborerRating: {
    rating: Number,
    comment: String,
    createdAt: Date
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
LaborJobSchema.index({ farmer: 1, status: 1 });
LaborJobSchema.index({ laborer: 1, status: 1 });
LaborJobSchema.index({ createdAt: -1 });

module.exports = mongoose.model('LaborJob', LaborJobSchema);
