const express = require('express');
const http = require('http');

const router = express.Router();

const ML_HOST = process.env.ML_PYTHON_HOST || '127.0.0.1';
const ML_PORT = process.env.ML_PYTHON_PORT || 5002;

router.all('/*', (req, res) => {
  try {
    // Forward the incoming request to the Python ML service
    const options = {
      hostname: ML_HOST,
      port: ML_PORT,
      path: req.originalUrl, // keep the full path (includes /api/ml/...)
      method: req.method,
      headers: Object.assign({}, req.headers)
    };

    // Create proxy request
    const proxyReq = http.request(options, (proxyRes) => {
      res.writeHead(proxyRes.statusCode, proxyRes.headers);
      proxyRes.pipe(res, { end: true });
    });

    proxyReq.on('error', (err) => {
      console.error('ML proxy error:', err.message);
      res.status(502).json({ success: false, message: 'Failed to reach ML service', error: err.message });
    });

    // Pipe request body
    req.pipe(proxyReq, { end: true });
  } catch (err) {
    console.error('ML proxy exception:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
