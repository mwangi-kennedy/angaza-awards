// server/src/scripts/resetAdminPassword.js
//
// One-time utility to set a NEW password for the admin account.
// Run with:  node src/scripts/resetAdminPassword.js
//
// Set the new password via env var before running, e.g. (PowerShell):
//   $env:NEW_ADMIN_PASSWORD="YourNewStrongPassword!23"
//   node src/scripts/resetAdminPassword.js

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import User from '../models/User.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env'), override: true });

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@angazaawards.com';
const NEW_PASS = process.env.NEW_ADMIN_PASSWORD;

const run = async () => {
  if (!NEW_PASS) {
    console.error('Set NEW_ADMIN_PASSWORD before running this script.');
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.DATABASE_URL);
    console.log('Connected to MongoDB');

    const user = await User.findOne({ email: ADMIN_EMAIL });
    if (!user) {
      console.error(`No user found with email ${ADMIN_EMAIL}`);
      return;
    }

    user['password'] = NEW_PASS; // triggers the model's pre('save') hash hook
    await user.save();
    console.log(`Password updated for ${ADMIN_EMAIL}.`);
  } catch (err) {
    console.error('Failed to reset password:', err.message);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
};

run();
