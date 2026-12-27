const express = require('express');
const mongoose = require('mongoose');
const Task = require('../models/Task');
const Status = require('../models/Status');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { authMiddleware, previewModeMiddleware } = require('../middleware/auth');
const router = express.Router();

const isObjectId = (id) => mongoose.Types.ObjectId.isValid(id) && String(new mongoose.Types.ObjectId(id)) === String(id);
const isAdmin = (req) => req.user?.role === 'admin';
const ownsTask = (task, req) => isAdmin(req) ||
  String(task.createdBy) === String(req.user.userId) ||
  String(task.assignedTo || '') === String(req.user.userId);

// GET /api/tasks - admins see all; members see tasks they created or are assigned to
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { status, priority, search, assignedTo } = req.query;
    const query = {};

    if (!isAdmin(req)) {
      query.$or = [
        { createdBy: req.user.userId },
        { assignedTo: req.user.userId }
      ];
    }

    if (status) {
      if (!isObjectId(status)) return res.status(400).json({ message: 'Invalid status id' });
      query.status = status;
    }
    if (priority) {
      if (!['high', 'medium', 'low'].includes(priority.toLowerCase())) {
        return res.status(400).json({ message: 'Invalid priority' });
      }
      query.priority = priority.toLowerCase();
    }
    if (assignedTo) {
      if (!isObjectId(assignedTo)) return res.status(400).json({ message: 'Invalid assignee id' });
      query.assignedTo = assignedTo;
    }
    if (search) {
      const safeSearch = String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.$and = query.$and || [];
      query.$and.push({
        $or: [
          { title: { $regex: safeSearch, $options: 'i' } },
          { description: { $regex: safeSearch, $options: 'i' } }
        ]
      });
    }

    const tasks = await Task.find(query)
      .populate('status', 'name color')
      .populate('assignedTo', 'name email')
      .populate('createdBy', 'name email')
      .sort({ status: 1, order: 1, createdAt: -1 });

    res.json(tasks);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching tasks', error: error.message });
  }
});

// GET /api/tasks/:id
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    if (!isObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid task id' });
    const task = await Task.findById(req.params.id)
      .populate('status', 'name color')
      .populate('assignedTo', 'name email')
      .populate('createdBy', 'name email');

    if (!task) return res.status(404).json({ message: 'Task not found' });
    if (!ownsTask(task, req)) return res.status(403).json({ message: 'Not authorized to view this task' });

    res.json(task);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching task', error: error.message });
  }
});

// POST /api/tasks
router.post('/', authMiddleware, previewModeMiddleware, async (req, res) => {
  try {
    const { title, description, status, priority, dueDate, color, assignedTo } = req.body;
    if (!title || !String(title).trim()) {
      return res.status(400).json({ message: 'Task title is required' });
    }

    let statusId = status;
    if (statusId) {
      if (!isObjectId(statusId) || !(await Status.exists({ _id: statusId }))) {
        return res.status(400).json({ message: 'Invalid status' });
      }
    } else {
      const defaultStatus = await Status.findOne({ isDefault: true });
      if (defaultStatus) statusId = defaultStatus._id;
    }

    let assigneeId = assignedTo || null;
    if (assigneeId) {
      if (!isObjectId(assigneeId) || !(await User.exists({ _id: assigneeId }))) {
        return res.status(400).json({ message: 'Invalid assignee' });
      }
      if (!isAdmin(req) && String(assigneeId) !== String(req.user.userId)) {
        return res.status(403).json({ message: 'You can only assign new tasks to yourself' });
      }
    }

    if (priority && !['high', 'medium', 'low'].includes(String(priority).toLowerCase())) {
      return res.status(400).json({ message: 'Invalid priority' });
    }

    const task = await Task.create({
      title: String(title).trim(),
      description: description || '',
      status: statusId,
      priority: priority ? String(priority).toLowerCase() : 'medium',
      dueDate,
      color: color || '#6366F1',
      assignedTo: assigneeId,
      createdBy: req.user.userId
    });

    const populatedTask = await Task.findById(task._id)
      .populate('status', 'name color')
      .populate('assignedTo', 'name email')
      .populate('createdBy', 'name email');

    if (assigneeId) {
      await Notification.create({
        user: assigneeId,
        type: 'task_assigned',
        title: 'New Task Assigned',
        message: `You have been assigned to task: ${task.title}`,
        taskId: task._id
      }).catch(err => console.error('Failed to create assignment notification:', err.message));
    }

    res.status(201).json(populatedTask);
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: 'Error creating task', error: error.message });
  }
});

// PUT /api/tasks/:id
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    if (!isObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid task id' });
    const { title, description, status, priority, dueDate, color, assignedTo } = req.body;

    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });
    if (!ownsTask(task, req)) return res.status(403).json({ message: 'Not authorized to update this task' });

    if (status !== undefined) {
      if (!isObjectId(status) || !(await Status.exists({ _id: status }))) {
        return res.status(400).json({ message: 'Invalid status' });
      }
    }
    if (priority !== undefined && !['high', 'medium', 'low'].includes(String(priority).toLowerCase())) {
      return res.status(400).json({ message: 'Invalid priority' });
    }
    if (assignedTo !== undefined) {
      if (!isAdmin(req)) {
        return res.status(403).json({ message: 'Only administrators can reassign tasks' });
      }
      if (assignedTo !== null && (!isObjectId(assignedTo) || !(await User.exists({ _id: assignedTo })))) {
        return res.status(400).json({ message: 'Invalid assignee' });
      }
    }

    const oldStatus = task.status;
    if (title !== undefined) task.title = String(title).trim();
    if (description !== undefined) task.description = description || '';
    if (status !== undefined) task.status = status;
    if (priority !== undefined) task.priority = String(priority).toLowerCase();
    if (dueDate !== undefined) task.dueDate = dueDate;
    if (color !== undefined) task.color = color;
    if (assignedTo !== undefined) task.assignedTo = assignedTo;

    await task.save();

    const populatedTask = await Task.findById(task._id)
      .populate('status', 'name color')
      .populate('assignedTo', 'name email')
      .populate('createdBy', 'name email');

    if (status && String(status) !== String(oldStatus)) {
      await Notification.create({
        user: task.createdBy,
        type: 'status_changed',
        title: 'Task Status Updated',
        message: `Task "${task.title}" status has been changed`,
        taskId: task._id
      }).catch(err => console.error('Failed to create status notification:', err.message));
    }

    res.json(populatedTask);
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: 'Error updating task', error: error.message });
  }
});

// DELETE /api/tasks/:id
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    if (!isObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid task id' });
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });
    if (!ownsTask(task, req)) return res.status(403).json({ message: 'Not authorized to delete this task' });

    await Task.findByIdAndDelete(req.params.id);
    res.json({ message: 'Task deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting task', error: error.message });
  }
});

module.exports = router;
