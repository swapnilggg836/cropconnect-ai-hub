const mongoose = require('mongoose');

const ConsultationSchema = new mongoose.Schema({
    farmer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    doctor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Doctor',
        default: null
    },
    doctorUser: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    // Crop details
    cropType: {
        type: String,
        required: true
    },
    imageUrl: {
        type: String,
        default: null
    },
    problem: {
        type: String,
        required: true
    },
    // AI prediction
    aiPrediction: {
        disease: String,
        confidence: Number,
        treatments: [String],
        severity: String
    },
    // Doctor's response
    diagnosis: {
        type: String,
        default: null
    },
    prescription: {
        medicines: [{ name: String, dosage: String, instructions: String }],
        fertilizers: [{ name: String, amount: String }],
        steps: [String],
        notes: String
    },
    // Status
    status: {
        type: String,
        enum: ['pending', 'accepted', 'completed', 'rejected'],
        default: 'pending'
    },
    // Chat reference
    chatId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Chat'
    },
    // Rating
    rating: {
        score: { type: Number, min: 1, max: 5 },
        comment: String,
        createdAt: Date
    },
    // Timestamps
    acceptedAt: Date,
    completedAt: Date,
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

ConsultationSchema.index({ farmer: 1, status: 1 });
ConsultationSchema.index({ doctorUser: 1, status: 1 });
ConsultationSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Consultation', ConsultationSchema);
