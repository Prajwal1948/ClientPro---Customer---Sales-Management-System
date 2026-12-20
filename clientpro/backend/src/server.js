const app = require('./app');
const config = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const User = require('./models/User');
const { seedDatabase } = require('./seed/seedData');

let server;

const startServer = async () => {
  try {
    const { usingEmbeddedDb } = await connectDB();

    if (usingEmbeddedDb) {
      const userCount = await User.countDocuments();
      if (userCount === 0) {
        console.log('Embedded database is empty — seeding initial ClientPro demo data...');
        const summary = await seedDatabase();
        console.log('Seeded demo data:', summary);
      }
    }

    server = app.listen(config.port, () => {
      console.log(`ClientPro backend running on http://localhost:${config.port} [${config.nodeEnv}]`);
    });
  } catch (error) {
    console.error('Failed to start ClientPro server:', error.message);
    process.exit(1);
  }
};

const shutdown = async (signal) => {
  console.log(`\nReceived ${signal}. Shutting down gracefully...`);
  if (server) {
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  } else {
    await disconnectDB();
    process.exit(0);
  }
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
