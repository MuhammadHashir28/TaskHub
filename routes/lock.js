const express = require('express');
const { isValidLockKey, getLockState, setDbLockState } = require('../middleware/apiLock');
const router = express.Router();

// Requires the secret API_LOCK_KEY in the X-API-Lock-Key header.
// Mounted before the apiLock middleware so it remains reachable while locked.
const requireLockKey = (req, res, next) => {
  if (!process.env.API_LOCK_KEY) {
    return res.status(503).json({ message: 'API_LOCK_KEY is not configured' });
  }
  if (!isValidLockKey(req)) {
    return res.status(403).json({ message: 'Invalid lock key' });
  }
  next();
};

router.use(requireLockKey);

// Inspect current lock state (DB + environment)
router.get('/', async (req, res) => {
  try {
    res.json({ lock: await getLockState() });
  } catch (err) {
    res.status(500).json({ message: 'Could not read lock state' });
  }
});

// Enable or disable the DB-backed lock: { "enabled": true|false }
router.post('/', async (req, res) => {
  try {
    if (typeof req.body?.enabled !== 'boolean') {
      return res.status(400).json({ message: 'enabled must be a boolean' });
    }
    await setDbLockState(req.body.enabled);
    res.json({ lock: await getLockState() });
  } catch (err) {
    res.status(500).json({ message: 'Could not update lock state' });
  }
});

module.exports = router;
