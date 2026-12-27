const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env.local') });
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const {
  DB_NAME,
  resolveProfessionalId,
  fetchSanitizedPortfolio,
} = require('./portfolioData');

try {
  resolveProfessionalId();
} catch (error) {
  console.error(`ERROR: ${error.message}`);
  process.exit(1);
}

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
    res.status(200).json(sanitizedProfile);
  } catch (error) {
    console.error('Error fetching portfolio data:', error);
    if (error?.code === 'PROFILE_NOT_FOUND') {
      return res.status(404).json({ error: error.message });
    }
    if (
      error?.code === 'MISSING_PROFESSIONAL_ID' ||
      error?.code === 'INVALID_PROFESSIONAL_ID'
    ) {
      return res.status(500).json({ error: error.message });
    }
    res.status(500).json({ error: 'An error occurred while fetching data.' });
  }
});

// Start Server
app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
