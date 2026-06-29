const jwt = require('jsonwebtoken');

// Middleware to verify JWT token
const authMiddleware = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');

  if (!token) {
    return res.status(401).json({ message: 'No token, authorization denied' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    req.user = decoded;
    next();
  } catch (error) {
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
    console.log(`[previewModeMiddleware] isPreviewMode=${process.env.isPreviewMode} method=${req.method} path=${req.path}`);
    if (process.env.isPreviewMode === 'true') {
      console.log(`[previewModeMiddleware] BLOCKED: ${req.method} ${req.path}`);
      return res.status(403).json({
        success: false,
        message: 'Api blocked in test mode.'
      });
    }
    console.log(`[previewModeMiddleware] ALLOWED: ${req.method} ${req.path}`);
  next();
};



 

module.exports = { previewModeMiddleware,authMiddleware, adminMiddleware };
