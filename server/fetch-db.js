const path = require('path');
const mongoose = require('mongoose');
const fs = require('fs');
const { DB_NAME, fetchSanitizedPortfolio } = require('./portfolioData');

const DEFAULT_OUTPUT_PATH = path.join(__dirname, '..', 'public', 'data', 'portfolio.json');

async function fetchAndSaveData(options = {}) {
  const {
    outputPath = DEFAULT_OUTPUT_PATH,
    mongoUri = process.env.MONGODB_URI,
    exitOnError = false,
  } = options;

  if (!mongoUri) {
    const message = 'ERROR: MONGODB_URI is not set. Cannot fetch data for build.';
    console.error(message);
    if (exitOnError) {
      process.exit(1);
    }
    throw new Error(message);
  }

  try {
    console.log(`Connecting to MongoDB (${DB_NAME})...`);
    await mongoose.connect(mongoUri, { dbName: DB_NAME });
    console.log(`Connected to MongoDB (${DB_NAME}).`);

    console.log('Fetching professional profile and active public resumes...');
    const sanitizedProfile = await fetchSanitizedPortfolio({ verifyResumeUrls: true });

    if (!sanitizedProfile) {
      throw new Error('Professional profile not found.');
    }

    const publicDir = path.dirname(outputPath);
    if (!fs.existsSync(publicDir)) {
      fs.mkdirSync(publicDir, { recursive: true });
    }

    fs.writeFileSync(outputPath, JSON.stringify(sanitizedProfile, null, 2));

    const resolvedLanguages = Object.keys(sanitizedProfile.publicResumes || {});
    console.log(
      resolvedLanguages.length > 0
        ? `Resolved reachable publicResumes from MongoDB for: ${resolvedLanguages.join(', ')}`
        : 'No reachable active publicResumes resolved from MongoDB; frontend will fall back to .env URLs.'
    );
    console.log(`Wrote portfolio data to ${outputPath}`);
    return sanitizedProfile;
  } catch (error) {
    console.error('Error fetching portfolio data:', error);
    if (exitOnError) {
      process.exit(1);
    }
    throw error;
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB.');
  }
}

if (require.main === module) {
  require('dotenv').config({ path: path.resolve(__dirname, '../.env.local') });
  require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
  fetchAndSaveData({ exitOnError: true });
}

module.exports = {
  DEFAULT_OUTPUT_PATH,
  fetchAndSaveData,
};
