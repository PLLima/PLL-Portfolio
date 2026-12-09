const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env.local') });
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const fs = require('fs');
const { DB_NAME, fetchSanitizedPortfolio } = require('./portfolioData');

async function fetchAndSaveData() {
  if (!process.env.MONGODB_URI) {
    console.error('ERROR: MONGODB_URI is not set. Cannot fetch data for build.');
    process.exit(1);
  }

  try {
    console.log(`Connecting to MongoDB (${DB_NAME})...`);
    await mongoose.connect(process.env.MONGODB_URI, { dbName: DB_NAME });
    console.log(`Connected to MongoDB (${DB_NAME}).`);

    console.log('Fetching professional profile and active public resumes...');
    const sanitizedProfile = await fetchSanitizedPortfolio({ verifyResumeUrls: true });

    if (!sanitizedProfile) {
      throw new Error('Professional profile not found.');
    }

    const publicDir = path.join(__dirname, '..', 'public', 'data');
    if (!fs.existsSync(publicDir)) {
      fs.mkdirSync(publicDir, { recursive: true });
    }

    const filePath = path.join(publicDir, 'portfolio.json');
    fs.writeFileSync(filePath, JSON.stringify(sanitizedProfile, null, 2));

    const resolvedLanguages = Object.keys(sanitizedProfile.publicResumes || {});
    console.log(
      resolvedLanguages.length > 0
        ? `Resolved reachable publicResumes from MongoDB for: ${resolvedLanguages.join(', ')}`
        : 'No reachable active publicResumes resolved from MongoDB; frontend will fall back to .env URLs.'
    );
    console.log(`Wrote portfolio data to ${filePath}`);
  } catch (error) {
    console.error('Error fetching portfolio data:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB.');
  }
}

fetchAndSaveData();
