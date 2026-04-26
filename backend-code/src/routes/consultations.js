const express = require('express');
const Consultation = require('../models/Consultation');
const Doctor = require('../models/Doctor');
const Chat = require('../models/Chat');
const Notification = require('../models/Notification');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

const router = express.Router();

// @route   POST /api/consultations/request
// @desc    Farmer creates a consultation request
// @access  Private
router.post('/request', protect, async (req, res) => {
    try {
        const { doctorId, cropType, imageUrl, problem, aiPrediction } = req.body;

        const doctor = await Doctor.findById(doctorId);
        if (!doctor) {
            return res.status(404).json({ success: false, message: 'Doctor not found' });
        }

        // Create or find chat
        let chat = await Chat.findOne({
            participants: { $all: [req.user._id, doctor.user] }
        });

        if (!chat) {
            chat = await Chat.create({
                participants: [req.user._id, doctor.user],
                chatType: 'direct'
            });
        }

        const consultation = await Consultation.create({
            farmer: req.user._id,
            doctor: doctorId,
            doctorUser: doctor.user,
            cropType,
            imageUrl,
            problem,
            aiPrediction: aiPrediction || {},
            chatId: chat._id
        });

        // Create notification for doctor
        const farmer = await User.findById(req.user._id).select('name');
        await Notification.create({
            user: doctor.user,
            type: 'consultation-request',
            title: 'New Consultation Request',
            message: `${farmer?.name || 'A farmer'} needs help with ${cropType}: "${problem}"`,
            fromUser: req.user._id,
            chat: chat._id,
            actionUrl: '/dashboard'
        });

        // Socket.io notification
        const io = req.app.get('io');
        if (io) {
            io.to(`user:${doctor.user}`).emit('new-consultation', {
                consultationId: consultation._id,
                farmerId: req.user._id,
                farmerName: farmer?.name,
                cropType,
                problem
            });
        }

        // Initial chat message
        const msg = {
            sender: req.user._id,
            content: `🌾 Consultation Request\nCrop: ${cropType}\nIssue: ${problem}${aiPrediction?.disease ? `\nAI Prediction: ${aiPrediction.disease} (${Math.round((aiPrediction.confidence || 0) * 100)}%)` : ''}`,
            messageType: 'text',
            createdAt: new Date()
        };
        chat.messages.push(msg);
        chat.lastMessage = { content: msg.content, sender: req.user._id, createdAt: new Date() };
        chat.unreadCount = chat.unreadCount || new Map();
        chat.unreadCount.set(doctor.user.toString(), (chat.unreadCount.get(doctor.user.toString()) || 0) + 1);
        chat.updatedAt = new Date();
        await chat.save();

        res.status(201).json({ success: true, consultation, chatId: chat._id });
    } catch (error) {
        console.error('Create consultation error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   GET /api/consultations/doctor
// @desc    Doctor gets their consultation requests
// @access  Private
router.get('/doctor', protect, async (req, res) => {
    try {
        const { status, page = 1, limit = 20 } = req.query;

        let query = { doctorUser: req.user._id };
        if (status) query.status = status;

        const consultations = await Consultation.find(query)
            .populate('farmer', 'name avatar phone')
            .sort({ createdAt: -1 })
            .skip((Number(page) - 1) * Number(limit))
            .limit(Number(limit));

        const total = await Consultation.countDocuments(query);

        res.json({
            success: true,
            consultations,
            pagination: {
                page: Number(page),
                limit: Number(limit),
                total,
                pages: Math.ceil(total / Number(limit))
            }
        });
    } catch (error) {
        console.error('Get doctor consultations error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   GET /api/consultations/farmer
// @desc    Farmer gets their consultations
// @access  Private
router.get('/farmer', protect, async (req, res) => {
    try {
        const { status, page = 1, limit = 20 } = req.query;

        let query = { farmer: req.user._id };
        if (status) query.status = status;

        const consultations = await Consultation.find(query)
            .populate('doctor', 'name specialization')
            .populate('doctorUser', 'name avatar')
            .sort({ createdAt: -1 })
            .skip((Number(page) - 1) * Number(limit))
            .limit(Number(limit));

        const total = await Consultation.countDocuments(query);

        res.json({
            success: true,
            consultations,
            pagination: {
                page: Number(page),
                limit: Number(limit),
                total,
                pages: Math.ceil(total / Number(limit))
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   PUT /api/consultations/:id/accept
// @desc    Doctor accepts consultation
// @access  Private
router.put('/:id/accept', protect, async (req, res) => {
    try {
        const consultation = await Consultation.findById(req.params.id);
        if (!consultation) {
            return res.status(404).json({ success: false, message: 'Consultation not found' });
        }

        if (consultation.doctorUser.toString() !== req.user._id.toString()) {
            return res.status(401).json({ success: false, message: 'Not authorized' });
        }

        consultation.status = 'accepted';
        consultation.acceptedAt = new Date();
        consultation.updatedAt = new Date();
        await consultation.save();

        // Notify farmer
        const doctor = await User.findById(req.user._id).select('name');
        await Notification.create({
            user: consultation.farmer,
            type: 'consultation-response',
            title: 'Consultation Accepted',
            message: `Dr. ${doctor?.name || 'Your doctor'} has accepted your consultation for ${consultation.cropType}`,
            fromUser: req.user._id,
            actionUrl: '/dashboard'
        });

        // Send automated chat message
        if (consultation.chatId) {
            const chat = await Chat.findById(consultation.chatId);
            if (chat) {
                const welcomeMsg = {
                    sender: req.user._id,
                    content: `Hello! I have accepted your consultation request for ${consultation.cropType}. Please share more details about the issue so I can assist you better.`,
                    messageType: 'text',
                    createdAt: new Date()
                };
                chat.messages.push(welcomeMsg);
                chat.lastMessage = { content: welcomeMsg.content, sender: req.user._id, createdAt: new Date() };
                chat.unreadCount = chat.unreadCount || new Map();
                chat.unreadCount.set(consultation.farmer.toString(), (chat.unreadCount.get(consultation.farmer.toString()) || 0) + 1);
                chat.updatedAt = new Date();
                await chat.save();

                // Emit new message event so farmer sees it immediately if online
                const io = req.app.get('io');
                if (io) {
                    // Emit to the specific chat room or user
                    io.to(`user:${consultation.farmer}`).emit('new-message', {
                        chatId: chat._id,
                        message: welcomeMsg
                    });
                }
            }
        }

        const io = req.app.get('io');
        if (io) {
            io.to(`user:${consultation.farmer}`).emit('consultation-accepted', {
                consultationId: consultation._id
            });
        }

        res.json({ success: true, consultation });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   PUT /api/consultations/:id/reject
// @desc    Doctor rejects consultation
// @access  Private
router.put('/:id/reject', protect, async (req, res) => {
    try {
        const consultation = await Consultation.findById(req.params.id);
        if (!consultation) {
            return res.status(404).json({ success: false, message: 'Consultation not found' });
        }

        if (consultation.doctorUser.toString() !== req.user._id.toString()) {
            return res.status(401).json({ success: false, message: 'Not authorized' });
        }

        consultation.status = 'rejected';
        consultation.updatedAt = new Date();
        await consultation.save();

        res.json({ success: true, consultation });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   PUT /api/consultations/:id/respond
// @desc    Doctor sends diagnosis and prescription
// @access  Private
router.put('/:id/respond', protect, async (req, res) => {
    try {
        const { diagnosis, prescription } = req.body;
        const consultation = await Consultation.findById(req.params.id);

        if (!consultation) {
            return res.status(404).json({ success: false, message: 'Consultation not found' });
        }

        if (consultation.doctorUser.toString() !== req.user._id.toString()) {
            return res.status(401).json({ success: false, message: 'Not authorized' });
        }

        consultation.diagnosis = diagnosis;
        consultation.prescription = prescription || {};
        consultation.status = 'completed';
        consultation.completedAt = new Date();
        consultation.updatedAt = new Date();
        await consultation.save();

        // Notify farmer
        const doctor = await User.findById(req.user._id).select('name');
        await Notification.create({
            user: consultation.farmer,
            type: 'consultation-response',
            title: 'Diagnosis Ready',
            message: `Dr. ${doctor?.name} has sent you a diagnosis for ${consultation.cropType}`,
            fromUser: req.user._id,
            actionUrl: '/dashboard'
        });

        // Send prescription in chat
        if (consultation.chatId) {
            const chat = await Chat.findById(consultation.chatId);
            if (chat) {
                const prescriptionMsg = {
                    sender: req.user._id,
                    content: `💊 Diagnosis: ${diagnosis}\n${prescription?.steps?.length ? '\nTreatment Steps:\n' + prescription.steps.map((s, i) => `${i + 1}. ${s}`).join('\n') : ''}${prescription?.notes ? `\nNotes: ${prescription.notes}` : ''}`,
                    messageType: 'text',
                    createdAt: new Date()
                };
                chat.messages.push(prescriptionMsg);
                chat.lastMessage = { content: prescriptionMsg.content, sender: req.user._id, createdAt: new Date() };
                chat.unreadCount = chat.unreadCount || new Map();
                chat.unreadCount.set(consultation.farmer.toString(), (chat.unreadCount.get(consultation.farmer.toString()) || 0) + 1);
                chat.updatedAt = new Date();
                await chat.save();
            }
        }

        const io = req.app.get('io');
        if (io) {
            io.to(`user:${consultation.farmer}`).emit('consultation-response', {
                consultationId: consultation._id,
                diagnosis
            });
        }

        res.json({ success: true, consultation });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   POST /api/consultations/:id/rate
// @desc    Farmer rates consultation
// @access  Private
router.post('/:id/rate', protect, async (req, res) => {
    try {
        const { rating, comment } = req.body;
        const consultation = await Consultation.findById(req.params.id);

        if (!consultation) {
            return res.status(404).json({ success: false, message: 'Consultation not found' });
        }

        if (consultation.farmer.toString() !== req.user._id.toString()) {
            return res.status(401).json({ success: false, message: 'Not authorized' });
        }

        consultation.rating = { score: rating, comment, createdAt: new Date() };
        await consultation.save();

        // Update doctor rating
        if (consultation.doctor) {
            const doctor = await Doctor.findById(consultation.doctor);
            if (doctor) {
                const newRating = ((doctor.rating * doctor.reviewCount) + rating) / (doctor.reviewCount + 1);
                doctor.rating = Math.round(newRating * 10) / 10;
                doctor.reviewCount += 1;
                await doctor.save();
            }
        }

        res.json({ success: true, consultation });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   GET /api/consultations/doctor/dashboard
// @desc    Get doctor dashboard stats
// @access  Private
router.get('/doctor/dashboard', protect, async (req, res) => {
    try {
        const doctor = await Doctor.findOne({ user: req.user._id });

        const allConsultations = await Consultation.find({ doctorUser: req.user._id });
        const pending = allConsultations.filter(c => c.status === 'pending');
        const completed = allConsultations.filter(c => c.status === 'completed');
        const accepted = allConsultations.filter(c => c.status === 'accepted');

        // Calculate avg rating
        const rated = allConsultations.filter(c => c.rating?.score);
        const avgRating = rated.length > 0
            ? rated.reduce((sum, c) => sum + c.rating.score, 0) / rated.length
            : doctor?.rating || 0;

        // Today's consultations
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const todayConsultations = allConsultations.filter(c => new Date(c.createdAt) >= today);

        // Recent pending consultations
        const recentPending = await Consultation.find({
            doctorUser: req.user._id,
            status: { $in: ['pending', 'accepted'] }
        })
            .populate('farmer', 'name avatar phone')
            .sort({ createdAt: -1 })
            .limit(10);

        // Estimated earnings from completed consultations
        const consultationFee = doctor?.consultationFee || 0;
        const totalEarnings = completed.length * consultationFee;

        res.json({
            success: true,
            stats: {
                totalConsultations: allConsultations.length,
                pendingRequests: pending.length,
                activeConsultations: accepted.length,
                completedConsultations: completed.length,
                todayConsultations: todayConsultations.length,
                totalEarnings,
                avgRating: Math.round(avgRating * 10) / 10,
                reviewCount: rated.length
            },
            recentConsultations: recentPending,
            doctor: doctor ? {
                _id: doctor._id,
                name: doctor.name,
                specialization: doctor.specialization,
                consultationFee: doctor.consultationFee,
                available: doctor.available
            } : null
        });
    } catch (error) {
        console.error('Doctor dashboard error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   PUT /api/consultations/doctor/availability
// @desc    Toggle doctor availability status
// @access  Private
router.put('/doctor/availability', protect, async (req, res) => {
    try {
        const { available } = req.body;
        const doctor = await Doctor.findOneAndUpdate(
            { user: req.user._id },
            { available, updatedAt: new Date() },
            { new: true }
        );

        if (!doctor) {
            return res.status(404).json({ success: false, message: 'Doctor profile not found' });
        }

        res.json({ success: true, doctor });
    } catch (error) {
        console.error('Toggle doctor availability error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;
