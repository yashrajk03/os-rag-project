const express = require('express');
const axios = require('axios');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const FLASK_API_URL = process.env.FLASK_API_URL || 'http://localhost:5000';

// Middleware
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get('/health', async (req, res) => {
  try {
    const response = await axios.get(`${FLASK_API_URL}/health`);
    res.json({
      nodeStatus: 'healthy',
      flaskStatus: response.data
    });
  } catch (error) {
    res.status(500).json({
      nodeStatus: 'healthy',
      flaskStatus: 'unhealthy',
      error: error.message
    });
  }
});

// Ask question endpoint
app.post('/api/ask', async (req, res) => {
  try {
    const { question } = req.body;
    
    if (!question) {
      return res.status(400).json({ error: 'Question is required' });
    }

    console.log(`📝 Question received: ${question}`);

    // Forward request to Flask API
    const response = await axios.post(`${FLASK_API_URL}/ask`, {
      question: question
    }, {
      timeout: 30000 // 30 second timeout
    });

    console.log(`✅ Answer generated successfully`);
    res.json(response.data);

  } catch (error) {
    console.error('❌ Error:', error.message);
    
    if (error.response) {
      res.status(error.response.status).json({
        error: error.response.data.error || 'Error from Python service'
      });
    } else if (error.code === 'ECONNREFUSED') {
      res.status(503).json({
        error: 'Python service is not available. Please ensure Flask server is running.'
      });
    } else {
      res.status(500).json({
        error: 'Internal server error',
        details: error.message
      });
    }
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Node.js server running on http://localhost:${PORT}`);
  console.log(`📡 Flask API URL: ${FLASK_API_URL}`);
});
