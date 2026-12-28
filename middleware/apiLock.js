const crypto = require('crypto');
const AppSetting = require('../models/AppSetting');

// Short-lived cache so changes via CLI or /api/lock take effect within seconds
const CACHE_MS = 3000;
let cache = { enabled: null, checkedAt: 0 };

const isValidLockKey = (req) => {
  const expected = process.env.API_LOCK_KEY;
  const provided = req.header('X-API-Lock-Key');
  if (!expected || !provided) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(provided);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

const isEnvLockEnabled = () => process.env.API_LOCK_ENABLED === 'true';

// Database + environment backed lockdown: when enabled, every /api endpoint
// except /api/auth/login returns 423 Locked. Requests carrying the valid
// X-API-Lock-Key header bypass the lock (master key for test mode).
const apiLock = async (req, res, next) => {
  if (req.path === '/auth/login') return next();
  if (isValidLockKey(req)) return next();

  try {
    const now = Date.now();
    if (cache.enabled === null || now - cache.checkedAt > CACHE_MS) {
      const doc = await AppSetting.findOne({ key: 'apiLock' }).lean();
      cache = { enabled: !!(doc && doc.value && doc.value.enabled), checkedAt: now };
    }

    if (cache.enabled || isEnvLockEnabled()) {
      return res.status(423).json({ message: 'API is locked. Only login is available.' });
    }
    return next();
  } catch (err) {
    console.error('API lock check failed:', err.message);
    return res.status(503).json({ message: 'Service temporarily unavailable' });
  }
};

const getLockState = async () => {
  const doc = await AppSetting.findOne({ key: 'apiLock' }).lean();
  return {
    dbEnabled: !!(doc && doc.value && doc.value.enabled),
    envEnabled: isEnvLockEnabled(),
    enabled: !!(doc && doc.value && doc.value.enabled) || isEnvLockEnabled()
  };
};

const setDbLockState = async (enabled) => {
  await AppSetting.findOneAndUpdate(
    { key: 'apiLock' },
    {
      $set: {
        key: 'apiLock',
        value: {
          enabled: !!enabled,
          message: enabled ? 'API is locked. Only login is available.' : 'API is unlocked.',
          updatedAt: new Date().toISOString()
        }
      }
    },
    { upsert: true, returnDocument: 'after' }
  );
  cache.enabled = null;
};

const clearApiLockCache = () => { cache.enabled = null; };

module.exports = {
  apiLock,
  isValidLockKey,
  getLockState,
  setDbLockState,
  clearApiLockCache
};
