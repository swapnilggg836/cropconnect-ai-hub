# CropConnect AI - Backend Setup Guide

## Quick Start

### 1. Start MongoDB
```bash
# Make sure MongoDB is running
mongod --dbpath /data/db
```

### 2. Start Node.js Backend (Main API)
```bash
cd backend-code
npm install
npm start
# Runs on http://localhost:5000
```

### 3. Start Python ML Service (Optional - for ML features)
```bash
cd backend-code/ml-python
pip install -r requirements.txt
python run.py
# Runs on http://localhost:5002
```

---

## Environment Variables

Create `.env` file in `backend-code/`:
```env
MONGODB_URI=mongodb://localhost:27017/cropconnect
JWT_SECRET=your_super_secret_key_change_this_in_production
PORT=5000
OPENAI_API_KEY=your_openai_key_here  # Optional for AI chatbot
```

Create `.env` file in `backend-code/ml-python/`:
```env
OPENAI_API_KEY=your_openai_key_here
PORT=5002
```

---

## Demo Mode (No Backend Required)

The frontend works without backend! It automatically shows:
- ✅ Mock posts in Feed
- ✅ Demo products in Marketplace  
- ✅ Local AI responses in Chatbot
- ✅ Sample data for all services

When backend is connected, it switches to real MongoDB data automatically.

---

## API Endpoints

### Core Backend (Port 5000)

#### Health & Auth
- `GET /api/health` - Health check
- `POST /api/auth/login` - User login
- `POST /api/auth/signup` - User registration
- `GET /api/auth/profile` - Get user profile (protected)

#### Feed & Posts
- `GET /api/posts` - Get feed posts
- `POST /api/posts` - Create post (protected)
- `PUT /api/posts/:id/like` - Like/unlike post

#### Marketplace (Universal Posts)
- `GET /api/universal-posts` - Get all marketplace posts
- `GET /api/universal-posts/:id` - Get single post
- `POST /api/universal-posts` - Create listing (protected)
- `PUT /api/universal-posts/:id` - Update listing (protected)
- `DELETE /api/universal-posts/:id` - Delete listing (protected)
- `POST /api/universal-posts/:id/save` - Save/unsave post
- `POST /api/universal-posts/:id/interest` - Express interest

#### AI Chatbot
- `GET /api/ai/suggestions` - Get chatbot suggestions
- `POST /api/ai/chat` - Chat with AI assistant
- `GET /api/ai/health` - AI service status

#### Services
- `GET /api/labor` - Get labor listings
- `GET /api/doctors` - Get doctors
- `GET /api/shops` - Get fertilizer shops
- `GET /api/transport` - Get transport providers

### ML Python Service (Port 5002)

- `POST /api/ml/disease/detect` - Disease detection from image
- `POST /api/ml/price/predict` - Crop price prediction
- `POST /api/ml/chatbot/message` - AI chatbot (OpenAI)
- `POST /api/ml/recommendations/crops` - Crop recommendations
- `POST /api/ml/nearby/posts` - Find nearby posts

---

## Project Structure

```
backend-code/
├── src/
│   ├── config/
│   │   └── db.js              # MongoDB connection
│   ├── middleware/
│   │   └── auth.js            # JWT authentication
│   ├── models/
│   │   ├── User.js            # User model (5 roles)
│   │   ├── Post.js            # Feed posts
│   │   ├── UniversalPost.js   # Marketplace listings
│   │   ├── Labor.js           # Labor profiles
│   │   └── ...
│   ├── routes/
│   │   ├── auth.js            # Authentication
│   │   ├── posts.js           # Feed API
│   │   ├── universalPosts.js  # Marketplace API
│   │   ├── ai.js              # AI Chatbot
│   │   └── ...
│   └── server.js              # Express server
├── ml-python/                  # Python ML Service
│   ├── app/routes/
│   │   ├── disease.py         # TensorFlow disease detection
│   │   ├── price.py           # PyTorch price prediction
│   │   └── ...
│   ├── models/                # Your trained ML models go here
│   └── run.py
└── .env
```

---

## ML Model Integration (Your Models)

Place your trained models in:
```
backend-code/ml-python/models/
├── disease_model.h5        # TensorFlow/Keras
├── price_model.pt          # PyTorch
└── crop_classifier.pkl     # Scikit-learn
```

Update the respective route files to load and use your models:
```python
# In app/routes/disease.py
import tensorflow as tf
model = tf.keras.models.load_model('models/disease_model.h5')
```

---

## Troubleshooting

### Backend won't start
1. Check MongoDB is running: `mongod --version`
2. Check port 5000 is free: `lsof -i :5000`
3. Install dependencies: `npm install`

### ML service errors
1. Install Python 3.8+
2. Create virtual environment: `python -m venv venv`
3. Activate and install: `pip install -r requirements.txt`

### Frontend shows "Demo Mode"
- This is normal when backend isn't running
- Start backend to see real MongoDB data
