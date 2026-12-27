require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const taskRoutes = require('./routes/tasks');
const statusRoutes = require('./routes/statuses');
const notificationRoutes = require('./routes/notifications');

const app = express();

// Auto-seed database on first run if empty
const autoSeed = async () => {
  try {
    const User = require('./models/User');
    const Status = require('./models/Status');
    const userCount = await User.countDocuments();
    const statusCount = await Status.countDocuments();
    
    if (userCount === 0 && statusCount === 0) {
      console.log('\n🌱 First run detected - Auto-seeding database...\n');
      
      // Import seed functions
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

// CORS configuration — allow the client origin in production
const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map(origin => origin.trim())
  : ['http://localhost:3000'];

app.use(cors({
  origin: allowedOrigins,
  credentials: true
}));
app.use(express.json());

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

// Database diagnostic endpoint
app.get('/api/diagnostic', async (req, res) => {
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
      collections: {
        users: userCount,
        tasks: taskCount,
        statuses: statusCount,
        notifications: notificationCount
      },
      sampleData: {
        recentUsers,
        recentTasks
      },
      status: 'healthy'
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: error.message,
      database: {
        connected: false
      }
    });
  }
});

// Unknown API routes
app.use('/api', (req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// Serve the React build from the same server when it exists.
// Run `npm run build` in client/ (or `npm run client:build` from the root) first.
const clientBuildPath = path.join(__dirname, 'client', 'build');
const clientIndexPath = path.join(clientBuildPath, 'index.html');
const hasClientBuild = fs.existsSync(clientIndexPath);

if (hasClientBuild) {
  app.use(express.static(clientBuildPath, {
    setHeaders: (res, filePath) => {
      // Never let browsers cache the SPA shell - it points at hashed bundles,
      // so a stale index.html keeps showing an outdated UI after a rebuild.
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
  console.error(err.stack);
  res.status(500).json({
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : {}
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
      
      // Auto-seed on first run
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

// Start the server
connectWithRetry();


