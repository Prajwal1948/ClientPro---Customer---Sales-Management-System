const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const config = require('./env');

let memoryServer = null;
let usingEmbeddedDb = false;

const startEmbeddedMongo = async () => {
  const { MongoMemoryServer } = require('mongodb-memory-server');
  const dbPath = path.resolve(__dirname, '../../.local-db');
  if (!fs.existsSync(dbPath)) {
    fs.mkdirSync(dbPath, { recursive: true });
  }

  memoryServer = await MongoMemoryServer.create({
    instance: {
      dbPath,
      storageEngine: 'wiredTiger',
    },
  });
  usingEmbeddedDb = true;
  return memoryServer.getUri();
};

const connectDB = async () => {
  let uri = config.mongoUri;

  try {
    if (config.useInMemoryDb) {
      uri = await startEmbeddedMongo();
      console.log('Starting embedded MongoDB instance (USE_IN_MEMORY_DB=true)...');
    }

    const conn = await mongoose.connect(uri, {
      autoIndex: true,
      serverSelectionTimeoutMS: 3000,
    });

    console.log(`MongoDB connected: ${conn.connection.host} (${conn.connection.name})`);
    return { conn, usingEmbeddedDb };
  } catch (error) {
    const isLocalUri =
      uri.includes('127.0.0.1') || uri.includes('localhost');

    if (!config.useInMemoryDb && config.nodeEnv === 'development' && isLocalUri) {
      console.warn(
        `Local MongoDB unavailable (${error.message}). Falling back to embedded persistent MongoDB...`
      );
      try {
        const embeddedUri = await startEmbeddedMongo();
        const conn = await mongoose.connect(embeddedUri, {
          autoIndex: true,
        });
        console.log(`Embedded MongoDB connected: ${conn.connection.host} (data stored in .local-db)`);
        return { conn, usingEmbeddedDb: true };
      } catch (fallbackErr) {
        console.error(`Embedded MongoDB fallback failed: ${fallbackErr.message}`);
        throw fallbackErr;
      }
    }

    console.error(`MongoDB connection error: ${error.message}`);
    console.error('Tip: Ensure MongoDB is running locally or set a valid MONGO_URI in clientpro/backend/.env');
    throw error;
  }
};

const disconnectDB = async () => {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
};

module.exports = { connectDB, disconnectDB };
