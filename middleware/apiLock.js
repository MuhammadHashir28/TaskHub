const AppSetting = require('../models/AppSetting');

// Short-lived cache so unlocking via CLI takes effect within a few seconds
const CACHE_MS = 3000;
let cache = { enabled: null, message: null, checkedAt: 0 };

// Database-backed lockdown: when enabled in the `appsettings` collection,
// every /api endpoint except /api/auth/login is blocked with 423 Locked.
const apiLock = async (req, res, next) => {
  if (req.path === '/auth/login') return next();

  try {
    const now = Date.now();
    if (cache.enabled === null || now - cache.checkedAt > CACHE_MS) {
      const doc = await AppSetting.findOne({ key: 'apiLock' }).lean();
      cache = {
        enabled: !!(doc && doc.value && doc.value.enabled),
        message: (doc && doc.value && doc.value.message) || 'API is locked. Only login is available.',
        checkedAt: now
      };
    }

    if (cache.enabled) {
      return res.status(423).json({ message: cache.message });
    }
    return next();
  } catch (err) {
    console.error('API lock check failed:', err.message);
    // Fail closed if the settings store cannot be reached
    return res.status(503).json({ message: 'Service temporarily unavailable' });
  }
};

const clearApiLockCache = () => { cache = { enabled: null, message: null, checkedAt: 0 }; };

module.exports = { apiLock, clearApiLockCache };
