require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Status = require('./models/Status');
const Task = require('./models/Task');
const Notification = require('./models/Notification');

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');
    console.log(`📦 Database: ${mongoose.connection.name}`);
  } catch (error) {
    console.error('❌ MongoDB connection error:', error);
    process.exit(1);
  }
};

const seedUsers = async () => {
  console.log('\n👥 Seeding users...');
  
  const users = [
    {
      name: 'Admin User',
      email: 'admin@taskhub.com',
      password: 'admin123',
      role: 'admin'
    },
    {
      name: 'John Doe',
      email: 'john@example.com',
      password: 'john123',
      role: 'user'
    },
    {
      name: 'Jane Smith',
      email: 'jane@example.com',
      password: 'jane123',
      role: 'user'
    },
    {
      name: 'Bob Johnson',
      email: 'bob@example.com',
      password: 'bob123',
      role: 'user'
    },
    {
      name: 'Alice Williams',
      email: 'alice@example.com',
      password: 'alice123',
      role: 'user'
    }
  ];

  for (const userData of users) {
    const existingUser = await User.findOne({ email: userData.email });
    if (!existingUser) {
      const user = await User.create(userData);
      console.log(`  ✓ Created user: ${user.name} (${user.email})`);
    } else {
      console.log(`  - User already exists: ${userData.email}`);
    }
  }
};

const seedStatuses = async () => {
  console.log('\n📊 Seeding statuses...');
  
  const statuses = [
    { name: 'To Do', color: '#6B7280', icon: 'circle', order: 0, isDefault: true },
    { name: 'In Progress', color: '#3B82F6', icon: 'spinner', order: 1, isDefault: false },
    { name: 'In Review', color: '#F59E0B', icon: 'eye', order: 2, isDefault: false },
    { name: 'Completed', color: '#10B981', icon: 'check-circle', order: 3, isDefault: false },
    { name: 'Cancelled', color: '#EF4444', icon: 'times-circle', order: 4, isDefault: false }
  ];

  for (const statusData of statuses) {
    const existingStatus = await Status.findOne({ name: statusData.name });
    if (!existingStatus) {
      const status = await Status.create(statusData);
      console.log(`  ✓ Created status: ${status.name}`);
    } else {
      console.log(`  - Status already exists: ${statusData.name}`);
    }
  }
};

const seedTasks = async () => {
  console.log('\n📝 Seeding tasks...');
  
  // Get users and statuses
  const admin = await User.findOne({ email: 'admin@taskhub.com' });
  const john = await User.findOne({ email: 'john@example.com' });
  const jane = await User.findOne({ email: 'jane@example.com' });
  const bob = await User.findOne({ email: 'bob@example.com' });
  
  const statuses = await Status.find().sort({ order: 1 });
  const todoStatus = statuses.find(s => s.name === 'To Do');
  const inProgressStatus = statuses.find(s => s.name === 'In Progress');
  const inReviewStatus = statuses.find(s => s.name === 'In Review');
  const completedStatus = statuses.find(s => s.name === 'Completed');

  const tasks = [
    {
      title: 'Design new landing page',
      description: 'Create a modern and responsive landing page design for the website',
      status: todoStatus._id,
      priority: 'high',
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      color: '#6366F1',
      assignedTo: john._id,
      createdBy: admin._id
    },
    {
      title: 'Implement user authentication',
      description: 'Set up JWT-based authentication system with login and registration',
      status: inProgressStatus._id,
      priority: 'high',
      dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      color: '#EF4444',
      assignedTo: jane._id,
      createdBy: admin._id
    },
    {
      title: 'Write unit tests',
      description: 'Create comprehensive unit tests for all components',
      status: todoStatus._id,
      priority: 'medium',
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      color: '#F59E0B',
      assignedTo: bob._id,
      createdBy: admin._id
    },
    {
      title: 'Setup CI/CD pipeline',
      description: 'Configure automated testing and deployment pipeline',
      status: completedStatus._id,
      priority: 'medium',
      dueDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      color: '#10B981',
      assignedTo: john._id,
      createdBy: admin._id
    },
    {
      title: 'Database optimization',
      description: 'Optimize database queries and add proper indexing',
      status: inReviewStatus._id,
      priority: 'high',
      dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      color: '#8B5CF6',
      assignedTo: jane._id,
      createdBy: admin._id
    },
    {
      title: 'Create API documentation',
      description: 'Document all API endpoints with examples and usage guidelines',
      status: todoStatus._id,
      priority: 'low',
      dueDate: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000),
      color: '#06B6D4',
      assignedTo: bob._id,
      createdBy: admin._id
    },
    {
      title: 'Mobile responsive testing',
      description: 'Test application on various mobile devices and screen sizes',
      status: inProgressStatus._id,
      priority: 'medium',
      dueDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
      color: '#EC4899',
      assignedTo: john._id,
      createdBy: admin._id
    },
    {
      title: 'Security audit',
      description: 'Perform security audit and fix any vulnerabilities',
      status: todoStatus._id,
      priority: 'high',
      dueDate: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000),
      color: '#EF4444',
      assignedTo: jane._id,
      createdBy: admin._id
    }
  ];

  for (const taskData of tasks) {
    const existingTask = await Task.findOne({ title: taskData.title });
    if (!existingTask) {
      const task = await Task.create(taskData);
      console.log(`  ✓ Created task: ${task.title}`);
    } else {
      console.log(`  - Task already exists: ${taskData.title}`);
    }
  }
};

const seedNotifications = async () => {
  console.log('\n🔔 Seeding notifications...');
  
  const users = await User.find();
  const tasks = await Task.find().limit(5);

  const notificationTypes = [
    { type: 'task_created', title: 'New Task Created', message: 'A new task has been created' },
    { type: 'task_updated', title: 'Task Updated', message: 'A task has been updated' },
    { type: 'task_assigned', title: 'Task Assigned', message: 'You have been assigned to a task' },
    { type: 'status_changed', title: 'Status Changed', message: 'Task status has been changed' }
  ];

  for (const user of users) {
    for (let i = 0; i < 3; i++) {
      const randomType = notificationTypes[Math.floor(Math.random() * notificationTypes.length)];
      const randomTask = tasks[Math.floor(Math.random() * tasks.length)];
      
      const notification = await Notification.create({
        user: user._id,
        type: randomType.type,
        title: randomType.title,
        message: randomType.message,
        taskId: randomTask ? randomTask._id : null,
        read: Math.random() > 0.5
      });
      
      console.log(`  ✓ Created notification for ${user.name}: ${notification.title}`);
    }
  }
};

const seedDatabase = async () => {
  console.log('🌱 Starting database seeding...\n');
  console.log('=========================================');

  try {
    await seedUsers();
    await seedStatuses();
    await seedTasks();
    await seedNotifications();

    console.log('\n=========================================');
    console.log('✅ Database seeding completed successfully!');
    console.log('=========================================\n');
    
    console.log('📋 Demo Credentials:');
    console.log('  Admin: admin@taskhub.com / admin123');
    console.log('  User 1: john@example.com / john123');
    console.log('  User 2: jane@example.com / jane123');
    console.log('  User 3: bob@example.com / bob123\n');

  } catch (error) {
    console.error('❌ Error seeding database:', error);
  } finally {
    await mongoose.connection.close();
    console.log('👋 Database connection closed');
    process.exit(0);
  }
};

// Run seeding
connectDB().then(() => seedDatabase());