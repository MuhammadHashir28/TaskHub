const express = require('express');
const User = require('../models/User');
const Task = require('../models/Task');
const { authMiddleware, adminMiddleware, previewModeMiddleware } = require('../middleware/auth');
const router = express.Router();

// Get all users
router.get('/', authMiddleware, async (req, res) => {
  try {
    const users = await User.find().select('-password');
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching users', error: error.message });
  }
});

// Get current user
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching user', error: error.message });
  }
});

// Update user (admin only)
router.put('/:id', authMiddleware, adminMiddleware, previewModeMiddleware, async (req, res) => {
  try {
    const { name, role } = req.body;
    if (role !== undefined && !['admin', 'user'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role' });
    }
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Prevent locking the workspace out of its last admin
    if (user.role === 'admin' && role === 'user') {
      const adminCount = await User.countDocuments({ role: 'admin' });
      if (adminCount <= 1) {
        return res.status(400).json({ message: 'At least one administrator is required' });
      }
    }

    user.name = name || user.name;
    user.role = role || user.role;

    await user.save();

    res.json({
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role
    });
  } catch (error) {
    res.status(500).json({ message: 'Error updating user', error: error.message });
  }
});

// Delete user (admin only)
router.delete('/:id', authMiddleware, adminMiddleware, previewModeMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    if (user.role === 'admin' && (await User.countDocuments({ role: 'admin' })) <= 1) {
      return res.status(400).json({ message: 'Cannot delete the last administrator' });
    }

    // Reassign user's tasks to the admin performing the deletion
    await Task.updateMany(
      { assignedTo: user._id },
      { $set: { assignedTo: req.user.userId } }
    );

    // Also preserve tasks created by the deleted user
    await Task.updateMany(
      { createdBy: user._id },
      { $set: { createdBy: req.user.userId } }
    );

    await User.findByIdAndDelete(req.params.id);

    res.json({ message: 'User deleted successfully', reassignedTasks: true });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting user', error: error.message });
  }
});

module.exports = router;