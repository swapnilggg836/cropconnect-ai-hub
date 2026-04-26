const express = require('express');
const router = express.Router();
const Chat = require('../models/Chat');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

// Get all chats for current user
router.get('/', protect, async (req, res) => {
  try {
    const chats = await Chat.find({ participants: req.user.id })
      .populate('participants', 'name avatar phone')
      .sort({ updatedAt: -1 });

    // Format chats for response
    const formattedChats = chats.map(chat => {
      const otherParticipant = chat.participants.find(
        p => p._id.toString() !== req.user.id
      );
      return {
        _id: chat._id,
        participant: otherParticipant,
        lastMessage: chat.lastMessage,
        unreadCount: chat.unreadCount.get(req.user.id) || 0,
        updatedAt: chat.updatedAt
      };
    });

    res.json({ success: true, chats: formattedChats });
  } catch (error) {
    console.error('Get chats error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Get or create chat with specific user
router.post('/start/:userId', protect, async (req, res) => {
  try {
    const otherUserId = req.params.userId;

    if (otherUserId === req.user.id) {
      return res.status(400).json({ success: false, message: 'Cannot chat with yourself' });
    }

    // Check if chat already exists
    let chat = await Chat.findOne({
      participants: { $all: [req.user.id, otherUserId] }
    }).populate('participants', 'name avatar phone');

    if (!chat) {
      // Create new chat
      chat = new Chat({
        participants: [req.user.id, otherUserId],
        messages: [],
        unreadCount: new Map()
      });
      await chat.save();
      await chat.populate('participants', 'name avatar');
    }

    res.json({ success: true, chat });

  } catch (error) {
    console.error('Start chat error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Get messages for a chat
router.get('/:chatId/messages', protect, async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;

    const chat = await Chat.findById(req.params.chatId)
      .populate('participants', 'name avatar phone');

    if (!chat) {
      return res.status(404).json({ success: false, message: 'Chat not found' });
    }

    // Verify user is participant
    if (!chat.participants.some(p => p._id.toString() === req.user.id)) {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    // Get paginated messages (most recent first, then reverse for display)
    const skip = (Number(page) - 1) * Number(limit);
    const messages = chat.messages
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(skip, skip + Number(limit))
      .reverse();

    // Mark messages as read
    chat.messages.forEach(msg => {
      if (msg.sender.toString() !== req.user.id) {
        msg.isRead = true;
      }
    });
    chat.unreadCount.set(req.user.id, 0);
    await chat.save();

    const otherParticipant = chat.participants.find(
      p => p._id.toString() !== req.user.id
    );

    res.json({
      success: true,
      messages,
      participant: otherParticipant,
      hasMore: chat.messages.length > skip + Number(limit)
    });
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Send message (REST fallback - Socket.io preferred)
router.post('/:chatId/messages', protect, async (req, res) => {
  try {
    const { content, messageType = 'text', attachmentUrl, productRef } = req.body;

    const chat = await Chat.findById(req.params.chatId);

    if (!chat) {
      return res.status(404).json({ success: false, message: 'Chat not found' });
    }

    // Verify user is participant
    if (!chat.participants.some(p => p.toString() === req.user.id)) {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    const message = {
      sender: req.user.id,
      content,
      messageType,
      attachmentUrl,
      productRef,
      createdAt: new Date()
    };

    chat.messages.push(message);
    chat.lastMessage = {
      content,
      sender: req.user.id,
      createdAt: new Date()
    };

    // Update unread count for other participant
    const otherUserId = chat.participants.find(p => p.toString() !== req.user.id);
    const currentUnread = chat.unreadCount.get(otherUserId.toString()) || 0;
    chat.unreadCount.set(otherUserId.toString(), currentUnread + 1);

    chat.updatedAt = new Date();
    await chat.save();

    res.json({ success: true, message: chat.messages[chat.messages.length - 1] });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Get unread message count
router.get('/unread/count', protect, async (req, res) => {
  try {
    const chats = await Chat.find({ participants: req.user.id });

    let totalUnread = 0;
    chats.forEach(chat => {
      totalUnread += chat.unreadCount.get(req.user.id) || 0;
    });

    res.json({ success: true, unreadCount: totalUnread });
  } catch (error) {
    console.error('Get unread count error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
