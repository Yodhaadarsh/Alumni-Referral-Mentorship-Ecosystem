
const mongoose = require('mongoose');

const connectDB = async () => {
  let mongoUri = process.env.MONGO_URI;

  // Check if environment variable exists
  if (!mongoUri) {
    throw new Error('MONGO_URI is missing in environment variables');
  }

  // Clean accidental spaces and quotation marks
  mongoUri = mongoUri.trim();

  if (
    (mongoUri.startsWith('"') && mongoUri.endsWith('"')) ||
    (mongoUri.startsWith("'") && mongoUri.endsWith("'"))
  ) {
    mongoUri = mongoUri.slice(1, -1);
  }

  // Remove accidental MONGO_URI= prefix
  mongoUri = mongoUri.replace(/^MONGO_URI\s*=/i, '').trim();

  // Validate MongoDB connection string
  if (!/^mongodb(\+srv)?:\/\//i.test(mongoUri)) {
    throw new Error(
      'Invalid MONGO_URI. It must start with mongodb:// or mongodb+srv://'
    );
  }

  try {
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 15000
    });

    console.log('MongoDB connected successfully');

    return mongoose.connection;

  } catch (error) {
    console.error('MongoDB connection failed:', error.message);
    throw error;
  }
};

module.exports = connectDB;
