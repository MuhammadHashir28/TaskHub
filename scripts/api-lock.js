// Manage the MongoDB-backed API lockdown without needing any API access.
// Usage: node scripts/api-lock.js [lock|unlock|status]
require('dotenv').config();
const mongoose = require('mongoose');
const AppSetting = require('../models/AppSetting');

const action = (process.argv[2] || 'status').toLowerCase();

(async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);

    if (action === 'lock' || action === 'unlock') {
      const enabled = action === 'lock';
      await AppSetting.findOneAndUpdate(
        { key: 'apiLock' },
        {
          $set: {
            key: 'apiLock',
            value: {
              enabled,
              message: enabled
                ? 'API is locked. Only login is available.'
                : 'API is unlocked.',
              updatedAt: new Date().toISOString()
            }
          }
        },
        { upsert: true, returnDocument: 'after' }
      );
      console.log(`✅ API lock ${enabled ? 'ENABLED' : 'DISABLED'} in MongoDB (only /api/auth/login allowed${enabled ? '' : '; full API restored'})`);
    } else if (action === 'status') {
      const doc = await AppSetting.findOne({ key: 'apiLock' }).lean();
      console.log('API lock:', doc?.value?.enabled ? 'ENABLED (only login allowed)' : 'DISABLED (normal API access)');
    } else {
      console.error('Usage: node scripts/api-lock.js [lock|unlock|status]');
      process.exitCode = 1;
    }
  } catch (err) {
    console.error('Failed to update API lock:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
