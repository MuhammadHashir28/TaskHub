const jwt = require('jsonwebtoken');

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error('JWT_SECRET is not configured (minimum 16 characters)');
  }
  return secret;
};

// Middleware to verify JWT token
const authMiddleware = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');

  if (!token) {
    return res.status(401).json({ message: 'No token, authorization denied' });
  }

  try {
    req.user = jwt.verify(token, getJwtSecret());
    next();
  } catch (error) {
    if (error.message.startsWith('JWT_SECRET')) {
      console.error('Auth configuration error:', error.message);
      return res.status(500).json({ message: 'Server authentication is not configured' });
    }
    res.status(401).json({ message: 'Token is not valid' });
  }
};

// Middleware to verify admin role
const adminMiddleware = (req, res, next) => {
  if (req.user && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  next();
};

// Middleware to verify previewMode role
const previewModeMiddleware = (req, res, next) => {
  if (process.env.isPreviewMode === 'true') {
    return res.status(403).json({
      success: false,
      message: 'Api blocked in test mode.'
    });
  }
  next();
};

module.exports = { previewModeMiddleware, authMiddleware, adminMiddleware, getJwtSecret };
