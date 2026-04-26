const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const http = require('http');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const connectDB = require('./config/db');

// Load environment variables
dotenv.config();

// Connect to MongoDB
connectDB();

// Initialize Express
const app = express();
const server = http.createServer(app);

// Allowed origins for CORS
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:3000',
  'http://localhost:8080',
  'https://cropconnectai.in',
  'https://www.cropconnectai.in'
];

// Initialize Socket.io
const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// Middleware
app.use(cors({
  origin: allowedOrigins,
  credentials: true
}));
app.use(express.json());

const path = require('path');

// Make io accessible to routes
app.set('io', io);

// Serve uploaded images statically
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/posts', require('./routes/posts'));
app.use('/api/labor', require('./routes/labor'));
app.use('/api/doctors', require('./routes/doctors'));
app.use('/api/shops', require('./routes/shops'));
app.use('/api/transport', require('./routes/transport'));
app.use('/api/products', require('./routes/products'));
app.use('/api/chat', require('./routes/chat'));
app.use('/api/bookings', require('./routes/bookings'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/users', require('./routes/users'));

// New Enhanced Routes
app.use('/api/universal-posts', require('./routes/universalPosts'));
app.use('/api/labor-profiles', require('./routes/laborProfiles'));
app.use('/api/transporters', require('./routes/transporters'));
app.use('/api/shop-profiles', require('./routes/shopProfiles'));
app.use('/api/consultations', require('./routes/consultations'));
app.use('/api/doctor-profiles', require('./routes/doctorProfiles'));

// AI & Auth Routes
app.use('/api/ai', require('./routes/ai'));
app.use('/api/weather', require('./routes/weather'));
app.use('/api/otp', require('./routes/firebase-auth'));
app.use('/api/upload', require('./routes/upload'));
app.use('/api/admin', require('./routes/admin'));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'CropConnect API is running' });
});

// Socket.io connection handling
const Chat = require('./models/Chat');

// Store online users
const onlineUsers = new Map();

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // Authenticate socket connection
  socket.on('authenticate', async (token) => {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      onlineUsers.set(decoded.id, socket.id);

      // Join user's personal room for notifications
      socket.join(`user:${decoded.id}`);

      console.log(`User ${decoded.id} authenticated`);
      socket.emit('authenticated', { success: true });
    } catch (error) {
      socket.emit('authenticated', { success: false, error: 'Invalid token' });
    }
  });

  // Join chat room
  socket.on('join-chat', async (chatId) => {
    socket.join(`chat:${chatId}`);
    console.log(`Socket ${socket.id} joined chat:${chatId}`);
  });

  // Leave chat room
  socket.on('leave-chat', (chatId) => {
    socket.leave(`chat:${chatId}`);
  });

  // Handle new message
  socket.on('send-message', async (data) => {
    try {
      const { chatId, content, messageType = 'text', attachmentUrl, productRef } = data;

      const chat = await Chat.findById(chatId);
      if (!chat) {
        socket.emit('error', { message: 'Chat not found' });
        return;
      }

      const message = {
        sender: socket.userId,
        content,
        messageType,
        attachmentUrl,
        productRef,
        createdAt: new Date()
      };

      chat.messages.push(message);
      chat.lastMessage = {
        content,
        sender: socket.userId,
        createdAt: new Date()
      };

      // Update unread count for other participant
      const otherUserId = chat.participants.find(p => p.toString() !== socket.userId);
      const currentUnread = chat.unreadCount.get(otherUserId.toString()) || 0;
      chat.unreadCount.set(otherUserId.toString(), currentUnread + 1);

      chat.updatedAt = new Date();
      await chat.save();

      const savedMessage = chat.messages[chat.messages.length - 1];

      // Emit to all users in chat room
      io.to(`chat:${chatId}`).emit('new-message', {
        chatId,
        message: savedMessage
      });

      // Notify other user if they're online but not in chat
      const otherSocketId = onlineUsers.get(otherUserId.toString());
      if (otherSocketId) {
        io.to(`user:${otherUserId}`).emit('message-notification', {
          chatId,
          senderId: socket.userId,
          content
        });
      }
    } catch (error) {
      console.error('Send message error:', error);
      socket.emit('error', { message: 'Failed to send message' });
    }
  });

  // Typing indicator
  socket.on('typing', (data) => {
    socket.to(`chat:${data.chatId}`).emit('user-typing', {
      userId: socket.userId,
      isTyping: data.isTyping
    });
  });

  // Mark messages as read
  socket.on('mark-read', async (data) => {
    try {
      const { chatId } = data;
      const chat = await Chat.findById(chatId);

      if (chat) {
        chat.messages.forEach(msg => {
          if (msg.sender.toString() !== socket.userId) {
            msg.isRead = true;
          }
        });
        chat.unreadCount.set(socket.userId, 0);
        await chat.save();

        socket.to(`chat:${chatId}`).emit('messages-read', {
          chatId,
          readBy: socket.userId
        });
      }
    } catch (error) {
      console.error('Mark read error:', error);
    }
  });

  // Handle disconnect
  socket.on('disconnect', () => {
    if (socket.userId) {
      onlineUsers.delete(socket.userId);
    }
    console.log('User disconnected:', socket.id);
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: 'Something went wrong!' });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`🚀 CropConnect API Server running on port ${PORT}`);
  console.log(`📡 MongoDB URI: ${process.env.MONGODB_URI || 'mongodb://localhost:27017/cropconnect'}`);
  console.log(`🔌 Socket.io ready for real-time connections`);
});
