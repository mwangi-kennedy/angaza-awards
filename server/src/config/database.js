// server/src/config/database.js
//
// Same as before, but logger.error now receives the real error detail
// (message + stack) so logs/error.log actually shows WHY the connection failed.

import mongoose from 'mongoose';
import logger from './logger.js';
import env from './env.js';

const connectDatabase = async () => {
  try {
    const conn = await mongoose.connect(env.databaseUrl);
    logger.info(`MongoDB connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    logger.error(`MongoDB connection error: ${error.message}`, {
      name: error.name,
      code: error.code,
      stack: error.stack,
    });
    process.exit(1);
  }
};

export default connectDatabase;
