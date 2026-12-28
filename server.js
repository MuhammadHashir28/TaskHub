require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const path = require('path');
const fs = require('fs');
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const taskRoutes = require('./routes/tasks');
const statusRoutes = require('./routes/statuses');
const notificationRoutes = require('./routes/notifications');
const lockRoutes = require('./routes/lock');
const { authMiddleware, adminMiddleware } = require('./middleware/auth');
const { verifyCaptcha } = require('./middleware/captcha');
const { apiLock } = require('./middleware/apiLock');

const app = express();

// Only trust X-Forwarded-For when deployed behind a known reverse proxy/CDN.
// Otherwise a client could spoof it to bypass rate limits.
if (process.env.TRUST_PROXY === 'true') {
  app.set('trust proxy', 1);
}

const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map(origin => origin.trim())
  : ['http://localhost:3000'];

// Security headers (CSP tuned for the React SPA + Google Fonts)
app.use(helmet({
  crossOriginEmbedderPolicy: false,
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      baseUri: ["'self'"],
      fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
      imgSrc: ["'self'", 'data:', 'https:'],
      objectSrc: ["'none'"],
      scriptSrc: ["'self'", 'https://www.google.com/recaptcha/', 'https://www.gstatic.com/recaptcha/'],
      scriptSrcAttr: ["'none'"],
      frameSrc: ['https://www.google.com/recaptcha/', 'https://www.gstatic.com/recaptcha/'],
      styleSrc: ["'self'", 'https://fonts.googleapis.com', 'https://www.gstatic.com/recaptcha/', "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'https:', 'https://www.google.com/recaptcha/'],
      connectSrc: ["'self'", 'https://www.google.com/recaptcha/', ...allowedOrigins],
      frameAncestors: ["'none'"],
      upgradeInsecureRequests: []
    }
  }
}));

app.use(cors({
  origin: allowedOrigins,
  credentials: true
}));

// Discourage indexing of API responses and block obvious vulnerability scanners
app.use('/api', (req, res, next) => {
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  const ua = req.headers['user-agent'] || '';
  if (!ua || /sqlmap|nikto|acunetix|nessus|nmap|masscan|zgrab|gobuster|dirsearch|wpscan/i.test(ua)) {
    return res.status(403).json({ message: 'Blocked' });
  }
  next();
});

// Fixed JSON body limit prevents memory-exhaustion via huge payloads
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '100kb' }));

const rateLimitHandler = (req, res) => {
  res.status(429).json({ message: 'Too many requests. Please slow down and try again later.' });
};

// Flood / DDoS protection at the application layer (use a CDN/WAF for volumetric attacks)
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 400,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: rateLimitHandler
});

// Brute-force & registration-flood protection on auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  skipSuccessfulRequests: false,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: rateLimitHandler
});

// Write-rate limiter for data-changing API calls
const writeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 120,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: rateLimitHandler
});

// Lock control route (requires X-API-Lock-Key) stays reachable while locked
app.use('/api/lock', lockRoutes);

app.use('/api', apiLock);
app.use('/api', apiLimiter);
app.use('/api/auth/login', authLimiter, verifyCaptcha);
app.use('/api/auth/register', authLimiter, verifyCaptcha);
app.use('/api/tasks', writeLimiter);
app.use('/api/statuses', writeLimiter);
app.use('/api/users', writeLimiter);

// Auto-seed database on first run if empty
const autoSeed = async () => {
  try {
    const User = require('./models/User');
    const Status = require('./models/Status');
    const userCount = await User.countDocuments();
    const statusCount = await Status.countDocuments();

    if (userCount === 0 && statusCount === 0) {
      console.log('\n🌱 First run detected - Auto-seeding database...\n');

      const { seedUsers, seedStatuses, seedTasks, seedNotifications } = require('./seed');

      await seedUsers();
      await seedStatuses();
      await seedTasks();
      await seedNotifications();

      console.log('\n✅ Auto-seeding completed!\n');
    }
  } catch (error) {
    console.error('⚠️  Auto-seed failed:', error.message);
    console.log('You can manually seed later with: npm run seed\n');
  }
};

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/statuses', statusRoutes);
app.use('/api/notifications', notificationRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'TaskHub API is running',
    timestamp: new Date().toISOString()
  });
});

// Database diagnostic endpoint - admin only, disabled in production
if (process.env.NODE_ENV !== 'production') {
  app.get('/api/diagnostic', authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const User = require('./models/User');
      const Task = require('./models/Task');
      const Status = require('./models/Status');
      const Notification = require('./models/Notification');

      const [userCount, taskCount, statusCount, notificationCount] = await Promise.all([
        User.countDocuments(),
        Task.countDocuments(),
        Status.countDocuments(),
        Notification.countDocuments()
      ]);

      const recentUsers = await User.find().sort({ createdAt: -1 }).limit(3).select('name email role createdAt');
      const recentTasks = await Task.find().sort({ createdAt: -1 }).limit(3).select('title status priority createdAt');

      res.json({
        database: {
          connected: mongoose.connection.readyState === 1,
          name: mongoose.connection.name,
          host: mongoose.connection.host
        },
        collections: { users: userCount, tasks: taskCount, statuses: statusCount, notifications: notificationCount },
        sampleData: { recentUsers, recentTasks },
        status: 'healthy'
      });
    } catch (error) {
      res.status(500).json({ status: 'error', message: 'Diagnostic unavailable' });
    }
  });
}

// Unknown API routes
app.use('/api', (req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// Serve the React build from the same server when it exists.
const clientBuildPath = path.join(__dirname, 'client', 'build');
const clientIndexPath = path.join(clientBuildPath, 'index.html');
const hasClientBuild = fs.existsSync(clientIndexPath);

if (hasClientBuild) {
  app.use(express.static(clientBuildPath, {
    setHeaders: (res, filePath) => {
      // Never let browsers cache the SPA shell - it points at hashed bundles
      if (filePath.endsWith('index.html')) {
        res.setHeader('Cache-Control', 'no-store, must-revalidate');
      }
    }
  }));
  // SPA fallback - any non-API GET returns the React index.html
  app.get('*', (req, res, next) => {
    if (path.extname(req.path)) return next();
    res.sendFile(clientIndexPath);
  });
}

// Error handling middleware (must be last)
app.use((err, req, res, next) => {
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Request payload is too large (max 100kb)' });
  }
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ message: 'Invalid JSON body' });
  }
  console.error(err.stack);
  res.status(err.status || 500).json({
    message: process.env.NODE_ENV === 'production'
      ? 'Something went wrong!'
      : (err.message || 'Something went wrong!')
  });
});

const PORT = process.env.PORT || 5000;

// MongoDB connection with retry logic
const connectWithRetry = async (retries = 3, delay = 2000) => {
  for (let i = 0; i < retries; i++) {
    try {
      await mongoose.connect(process.env.MONGODB_URI);
      console.log('✅ Connected to MongoDB');
      console.log(`📦 Database: ${mongoose.connection.name}`);

      await autoSeed();

      app.listen(PORT, () => {
        console.log(`🚀 Server running on port ${PORT}`);
        console.log(`📝 Environment: ${process.env.NODE_ENV || 'development'}`);
        console.log(`🔗 API: http://localhost:${PORT}/api`);
        if (hasClientBuild) {
          console.log(`🌐 App (client + API): http://localhost:${PORT}`);
        } else {
          console.log(`ℹ️  No client build found - run "npm run client:build" to serve the UI from this server`);
        }
        console.log(`\n💡 Demo Credentials:`);
        console.log(`   Admin: admin@taskhub.com / admin123`);
        console.log(`   User:  john@example.com / john123\n`);
      });

      return;
    } catch (err) {
      console.error(`\n❌ MongoDB Connection Attempt ${i + 1}/${retries} Failed`);
      console.error('Error:', err.message);

      if (i < retries - 1) {
        console.log(`\n⏳ Retrying in ${delay/1000} seconds...\n`);
        await new Promise(resolve => setTimeout(resolve, delay));
      } else {
        console.error('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.error('TROUBLESHOOTING GUIDE:');
        console.error('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.error('1. Check MongoDB Atlas cluster status:');
        console.error('   https://cloud.mongodb.com/');
        console.error('   - Ensure cluster is not paused');
        console.error('   - Check cluster is running (green status)');
        console.error('');
        console.error('2. Verify IP whitelist:');
        console.error('   - Go to Network Access in MongoDB Atlas');
        console.error('   - Add your IP or use 0.0.0.0/0 (allows all)');
        console.error('');
        console.error('   - Check your MongoDB Atlas credentials in .env file');
        console.error('   - Verify MONGODB_URI is correctly formatted');
        console.error('   - Database: taskhub');
        console.error('');
        console.error('4. Test connection manually:');
        console.error('   mongodb+srv://<username>:<password>@cluster0.fcdfmxr.mongodb.net/taskhub');
        console.error('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
        process.exit(1);
      }
    }
  }
};

connectWithRetry();
