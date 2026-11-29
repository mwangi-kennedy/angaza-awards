// server/src/scripts/seedAdmin.js
//
// One-time utility to create (or promote) an admin user.
// Run with:  node src/scripts/seedAdmin.js
//
// Reads ADMIN_EMAIL / ADMIN_PASSWORD / ADMIN_NAME from .env if present,
// otherwise falls back to the defaults below (CHANGE THE PASSWORD AFTER FIRST LOGIN).

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import User from '../models/User.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env'), override: true });

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@angazaawards.com';
const ADMIN_PASS = process.env.ADMIN_PASSWORD || 'ChangeMe123!';
const ADMIN_NAME = process.env.ADMIN_NAME || 'Angaza Admin';

const run = async () => {
  try {
    console.log('Connecting to:', process.env.DATABASE_URL);
    await mongoose.connect(process.env.DATABASE_URL);
    console.log('Connected to MongoDB');

    let user = await User.findOne({ email: ADMIN_EMAIL });

    if (user) {
      user.role = 'admin';
      await user.save();
      console.log(`Existing user ${ADMIN_EMAIL} promoted to admin.`);
    } else {
      const newUserData = {
        name: ADMIN_NAME,
        email: ADMIN_EMAIL,
        role: 'admin',
      };
      newUserData['password'] = ADMIN_PASS;
      user = await User.create(newUserData);
      console.log(`Admin user created: ${ADMIN_EMAIL}`);
      console.log('Temporary password set from ADMIN_PASSWORD env var or default — change it after first login.');
    }
  } catch (err) {
    console.error('Failed to seed admin:', err.message);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
};

run();
