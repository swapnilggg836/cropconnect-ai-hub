const mongoose = require('mongoose');

const TransportRouteSchema = new mongoose.Schema({
    transporter: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'TransporterProfile',
        required: true
    },
    driver: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    startLocation: {
        address: String,
        city: { type: String, required: true },
        state: { type: String, required: true },
        lat: Number,
        lng: Number
    },
    endLocation: {
        address: String,
        city: { type: String, required: true },
        state: { type: String, required: true },
        lat: Number,
        lng: Number
    },
    departureTime: {
        type: Date,
        required: true
    },
    availableSpace: {
        value: Number,
        unit: { type: String, enum: ['kg', 'ton', 'quintal'], default: 'ton' }
    },
    vehicleType: {
        type: String,
        required: true
    },
    baseFare: {
        type: Number,
        required: true
    },
    status: {
        type: String,
        enum: ['active', 'completed', 'cancelled'],
        default: 'active'
    },
    notes: String,
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

// Indexes for searching
TransportRouteSchema.index({ 'startLocation.city': 1, 'endLocation.city': 1 });
TransportRouteSchema.index({ departureTime: 1 });
TransportRouteSchema.index({ status: 1 });

module.exports = mongoose.model('TransportRoute', TransportRouteSchema);
