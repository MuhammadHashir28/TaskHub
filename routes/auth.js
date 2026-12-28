const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { getJwtSecret } = require('../middleware/auth');
const router = express.Router();

const signToken = (user) => jwt.sign(
  { userId: user._id, email: user.email, role: user.role },
  getJwtSecret(),
  { expiresIn: '7d' }
);

const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role
});

// Register - public signup is always a regular member; admins are promoted by an existing admin
router.post('/register', async (req, res) => {
  try {
    if (process.env.isPreviewMode === 'true') {
      return res.status(403).json({
        success: false,
        message: 'User creation is blocked in test mode.'
      });
    }

    const { name, email, password } = req.body;
    if (typeof name !== 'string' || typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ message: 'Name, email and password must be text' });
    }
    if (!name.trim() || !email.trim() || !password) {
      return res.status(400).json({ message: 'Name, email and password are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const user = await User.create({ name, email, password, role: 'user' });

    res.status(201).json({
      message: 'User registered successfully',
      token: signToken(user),
      user: publicUser(user)
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'User already exists' });
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    if (error.message.startsWith('JWT_SECRET')) {
      return res.status(500).json({ message: 'Server authentication is not configured' });
    }
    console.error('Registration error:', error.message);
    res.status(500).json({ message: 'Error registering user' });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    res.json({
      message: 'Login successful',
      token: signToken(user),
      user: publicUser(user)
    });
  } catch (error) {
    if (error.message.startsWith('JWT_SECRET')) {
      return res.status(500).json({ message: 'Server authentication is not configured' });
    }
    res.status(500).json({ message: 'Error logging in' });
  }
});

module.exports = router;
