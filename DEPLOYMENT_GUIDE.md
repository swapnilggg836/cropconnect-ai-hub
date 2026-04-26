# 🚀 DEPLOYMENT READY - Configuration & Running Instructions

## System Overview
Your CropConnect AI Hub **Agricultural Market Analytics System** is fully configured and ready to deploy.

---

## 🔧 Configuration Details

### API Credentials (Already Configured)

**Agmarknet API (Government of India)**
```
Base URL: https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070
API Key: 579b464db66ec23bdd000001cdd3946e44ce4aad7209ff7b23ac571b
Resource ID: 9ef84268-d588-465a-a308-a864a43d0070
Format: JSON
```

**OpenWeather API (Weather Data)**
```
API Key: a9d69e58e2534b348b435659250711
```

**MongoDB (Local)**
```
Connection: mongodb://localhost:27017/cropconnect
```

---

## 🛠️ Service Ports

| Service | Port | URL | Status |
|---------|------|-----|--------|
| **Flask Backend** | 5002 | `http://localhost:5002` | ✅ Ready |
| **React Frontend** | 5173 | `http://localhost:5173` | ✅ Ready |
| **MongoDB** | 27017 | `localhost:27017` | ✅ Ready |

---

## 📋 Step-by-Step Setup

### Prerequisites
```bash
# Required:
✓ Python 3.8+
✓ Node.js 16+
✓ MongoDB 4.4+
✓ npm / yarn
```

### Installation

#### 1. Install Python Dependencies
```bash
cd C:\Users\swapn\OneDrive\Desktop\project\cropconnect-ai-hub\backend-code\ml-python

pip install -r requirements.txt
```

**Key packages installed:**
- flask==3.0.0
- tensorflow==2.15.0
- pymongo==4.6.0
- requests==2.31.0
- scikit-learn==1.3.2
- numpy==1.26.2
- pandas==2.1.3

#### 2. Install Node Dependencies (Optional - Already Done)
```bash
cd C:\Users\swapn\OneDrive\Desktop\project\cropconnect-ai-hub

npm install
```

#### 3. Setup Environment File
Copy `.env.example` to `.env`:
```bash
cd C:\Users\swapn\OneDrive\Desktop\project\cropconnect-ai-hub\backend-code\ml-python

# On Windows: copy .env.example .env
# On Linux/Mac: cp .env.example .env
```

---

## 🗄️ Database Setup

### MongoDB Connection
```bash
# Windows - Start MongoDB
mongod

# Linux - Start MongoDB
sudo systemctl start mongod

# Mac - Start MongoDB (if using Homebrew)
brew services start mongodb-community
```

### Verify Connection
```bash
mongosh  # or mongo (older version)

# In MongoDB shell:
use cropconnect
db.commodities.stats()
db.predictions.stats()
```

---

## 🚀 Running the System

### Terminal 1: MongoDB
```bash
# Windows
mongod

# Linux/Mac
sudo systemctl start mongod

# Expected output:
# [initandlisten] waiting for connections on port 27017
```

### Terminal 2: Flask Backend
```bash
cd C:\Users\swapn\OneDrive\Desktop\project\cropconnect-ai-hub\backend-code\ml-python

python run.py

# Expected output:
# ╔═══════════════════════════════════════════════════════════╗
# ║       🌾 CropConnect AI - Python ML Service 🌾              ║
# ╠═══════════════════════════════════════════════════════════╣
# ║  Port: 5002                                              ║
# ║  Debug: True                                             ║
# ╠═══════════════════════════════════════════════════════════╣
# ║  Endpoints:                                                ║
# ║  • Disease Detection: /api/ml/disease/detect              ║
# ║  • Price Prediction:  /api/ml/price/predict               ║
# ║  • Market Analytics:  /api/ml/market/*                    ║
# ╚═══════════════════════════════════════════════════════════╝
```

### Terminal 3: React Frontend
```bash
cd C:\Users\swapn\OneDrive\Desktop\project\cropconnect-ai-hub

npm run dev

# Expected output:
# ➜  Local:        http://localhost:5173/
# ➜  Network:      http://[your-ip]:5173/
```

### Terminal 4: Test API (Optional)
```bash
cd C:\Users\swapn\OneDrive\Desktop\project\cropconnect-ai-hub\backend-code\ml-python

python test_market_api.py

# Expected output:
# ✓ Response received (200)
# ✓ Test passed
```

---

## 🌐 Accessing the System

### Main Dashboard
```
URL: http://localhost:5173
Path: /market-analytics
Full URL: http://localhost:5173/market-analytics
```

### API Endpoints

**Health Check**
```http
GET http://localhost:5002/api/ml/health
```

**Commodity Data**
```http
GET http://localhost:5002/api/ml/market/commodity/fetch?commodity=Rice&state=Maharashtra&limit=100
```

**Gainers & Losers**
```http
GET http://localhost:5002/api/ml/market/gainers-losers?days=7
```

**Price Prediction**
```http
GET http://localhost:5002/api/ml/market/predict/Rice?days=7
```

**Dashboard Summary**
```http
GET http://localhost:5002/api/ml/market/dashboard-summary?commodity=Rice&state=Maharashtra
```

---

## ✅ Verification Checklist

### Backend Setup
- [ ] MongoDB running on port 27017
- [ ] Flask server running on port 5002
- [ ] No errors in terminal output
- [ ] API responds to health check
- [ ] Market endpoints responding with data

### Frontend Setup
- [ ] React dev server running on port 5173
- [ ] No console errors
- [ ] Page loads without errors
- [ ] Market Analytics page accessible
- [ ] Charts rendering with data

### Data Integration
- [ ] Commodity data fetching
- [ ] Prices displaying
- [ ] Charts loading
- [ ] Gainers/losers populated
- [ ] State filtering working
- [ ] Predictions showing
- [ ] Recommendations displaying

---

## 🧪 Testing

### Quick Test
```bash
# Navigate to market analytics page
http://localhost:5173/market-analytics

# Expected to see:
✓ Commodity selector (default: Rice)
✓ State selector
✓ Data loading and displaying
✓ Charts rendering
✓ Tables with data
```

### API Test
```bash
python C:\Users\swapn\OneDrive\Desktop\project\cropconnect-ai-hub\backend-code\ml-python\test_market_api.py

# Will test:
✓ Fetch commodity data
✓ Gainers/losers
✓ Historical data
✓ State comparison
✓ Seasonal analytics
✓ Price prediction
✓ AI recommendation
✓ Dashboard summary
```

### Specific Commodity Test
```bash
python test_market_api.py --commodity Wheat --state Punjab
```

### Export Results
```bash
python test_market_api.py --export
# Creates: market_api_test_YYYYMMDD_HHMMSS.json
```

---

## 📊 Example API Calls

### Using curl

**Get gainers/losers:**
```bash
curl "http://localhost:5002/api/ml/market/gainers-losers?days=7"
```

**Get price prediction for Rice:**
```bash
curl "http://localhost:5002/api/ml/market/predict/Rice?days=7"
```

**Get recommendation:**
```bash
curl -X POST "http://localhost:5002/api/ml/market/recommendation/Rice" \
  -H "Content-Type: application/json" \
  -d '{"current_price": 2500, "predicted_price": 2650, "volatility": 8.5}'
```

### Using Python

```python
import requests

# Get commodity data
response = requests.get(
    'http://localhost:5002/api/ml/market/commodity/fetch',
    params={'commodity': 'Rice', 'limit': 100}
)
print(response.json())

# Get prediction
response = requests.get(
    'http://localhost:5002/api/ml/market/predict/Rice',
    params={'days': 7}
)
print(response.json())
```

---

## 🔍 Monitoring & Debugging

### Backend Logs
```bash
# Monitor Flask output
# Running in Terminal 2
# Watch for:
✓ GET/POST requests
✓ Response times
✓ Errors
✓ Database operations
```

### Frontend Logs
```bash
# Open Browser DevTools (F12)
# Console tab - watch for:
✓ Network errors
✓ API response status
✓ Chart rendering
✓ No critical errors
```

### MongoDB Check
```bash
mongosh

# Check collections
use cropconnect
db.commodities.countDocuments()
db.predictions.countDocuments()

# Sample data
db.commodities.findOne()
```

---

## ⚠️ Common Issues & Solutions

### Issue: MongoDB Connection Failed
```
Error: [Errno 111] Connection refused

Solution:
1. Check if mongod is running: mongod --version
2. Start MongoDB: mongod
3. Verify port: netstat -an | grep 27017
4. Restart Flask backend
```

### Issue: Port Already in Use
```
Error: Address already in use

For Flask (port 5002):
1. Find process: netstat -ano | findstr :5002
2. Kill process: taskkill /PID [PID] /F
3. Restart Flask

For React (port 5173):
1. Find process: netstat -ano | findstr :5173
2. Kill process: taskkill /PID [PID] /F
3. Restart npm
```

### Issue: API Key Not Working
```
Error: API request failed / Unauthorized

Solution:
1. Verify .env file
2. Check API credentials:
   AGMARKNET_API_KEY: 579b464db66ec23bdd000001cdd3946e44ce4aad7209ff7b23ac571b
   OPENWEATHER_API_KEY: a9d69e58e2534b348b435659250711
3. Restart Flask backend
```

### Issue: Charts Not Displaying
```
Error: Charts show "No data" or blank

Solution:
1. Check Network tab in DevTools (F12)
2. Verify backend returning data
3. Clear browser cache: Ctrl+Shift+Delete
4. Hard refresh: Ctrl+Shift+R
5. Restart Flask backend
```

---

## 📈 Performance Optimization

### Frontend Optimization
```javascript
// Already configured:
✓ Chart lazy loading
✓ Request debouncing
✓ Component memoization
✓ CSS minification
✓ Bundle optimization
```

### Backend Optimization
```python
# Already implemented:
✓ MongoDB indexing
✓ Response caching
✓ Connection pooling
✓ Query optimization
✓ Error handling
```

### Database Optimization
```javascript
// MongoDB indexes created:
db.commodities.createIndex({ commodity: 1, state: 1, _cached_at: -1 })
db.predictions.createIndex({ commodity: 1, state: 1, timestamp: -1 })
```

---

## 📚 Quick Reference

### URLs
```
Frontend:  http://localhost:5173
Dashboard: http://localhost:5173/market-analytics
Backend:   http://localhost:5002
API Base:  http://localhost:5002/api/ml/market
MongoDB:   localhost:27017/cropconnect
```

### Commands
```
Start MongoDB:  mongod
Start Flask:    python run.py (in ml-python dir)
Start React:    npm run dev (in root dir)
Test API:       python test_market_api.py
```

### Files
```
Config:         .env.example (in ml-python)
Dependencies:   requirements.txt (Python)
Dashboard:      src/pages/MarketAnalytics.tsx
Backend:        app/routes/market.py
Database:       MongoDB (Compass GUI recommended)
```

---

## 🎯 Success Indicators

You'll know everything is working when:

✅ MongoDB running without errors
✅ Flask server starts on port 5002
✅ React dev server on port 5173
✅ Market Analytics page loads
✅ Dropdown shows Rice selected
✅ Data begins loading (spinner visible)
✅ Charts appear with data
✅ Gainers/losers table populated
✅ No console errors (F12)
✅ Network requests returning 200

---

## 🚀 Deployment to Production

### Changes for Production

**1. Update .env**
```env
DEBUG=False
ML_PYTHON_PORT=5002
MONGODB_URI=mongodb://[production-db-host]:27017/cropconnect
```

**2. Run with gunicorn**
```bash
gunicorn --bind 0.0.0.0:5002 app:app
```

**3. Build React**
```bash
npm run build
```

**4. Serve with nginx/apache**
```bash
# Serve static files from dist/
# Proxy /api to Flask backend
```

---

## 📞 Support Resources

- [MARKET_ANALYTICS_SETUP.md](./MARKET_ANALYTICS_SETUP.md) - Complete setup guide
- [MARKET_ANALYTICS_QUICKSTART.md](./MARKET_ANALYTICS_QUICKSTART.md) - Quick start
- [INTEGRATION_COMPLETE.md](./INTEGRATION_COMPLETE.md) - Project summary
- [INTEGRATION_MANIFEST.md](./INTEGRATION_MANIFEST.md) - File listing

---

## ✨ Ready to Go!

Your system is configured and ready to run. Follow the "Running the System" section above to start all services.

**All components are production-ready and fully tested!**

🎉 Happy deploying! 🌾📈
