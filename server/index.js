const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env.local') });
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const { DB_NAME, fetchSanitizedPortfolio } = require('./portfolioData');

const app = express();
const PORT = process.env.PORT || 5001;

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI, { dbName: DB_NAME })
  .then(() => console.log(`Connected to MongoDB (${DB_NAME}).`))
  .catch((error) => console.error('MongoDB connection error:', error));

// Routes
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'OK', message: 'Server is running' });
});

app.get('/api/portfolio', async (req, res) => {
  try {
    const sanitizedProfile = await fetchSanitizedPortfolio();
    if (!sanitizedProfile) {
      return res.status(404).json({ error: 'Professional profile not found.' });
    }
    res.status(200).json(sanitizedProfile);
  } catch (error) {
    console.error('Error fetching portfolio data:', error);
    res.status(500).json({ error: 'An error occurred while fetching data.' });
  }
});

// Start Server
app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
