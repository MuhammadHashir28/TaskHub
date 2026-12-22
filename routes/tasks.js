const express = require('express');
const Task = require('../models/Task');
const Status = require('../models/Status');
const Notification = require('../models/Notification');
const { authMiddleware , previewModeMiddleware } = require('../middleware/auth');
const router = express.Router();

// Get all tasks
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { status, priority, search, assignedTo } = req.query;
    
    let query = {};
    
    // Filter by status
    if (status) {
      query.status = status;
    }
    
    // Filter by priority
    if (priority) {
      query.priority = priority;
    }
    
    // Filter by assigned user
    if (assignedTo) {
      query.assignedTo = assignedTo;
    }
    
    // Search in title and description
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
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

// Get single task
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('status', 'name color')
      .populate('assignedTo', 'name email')
      .populate('createdBy', 'name email');

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    res.json(task);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching task', error: error.message });
  }
});

// Create task
router.post('/', authMiddleware,previewModeMiddleware, async (req, res) => {
  try {
    const { title, description, status, priority, dueDate, color, assignedTo } = req.body;

    // Get default status if not provided
    let statusId = status;
    if (!statusId) {
      const defaultStatus = await Status.findOne({ isDefault: true });
      if (defaultStatus) {
        statusId = defaultStatus._id;
      }
    }

    const task = await Task.create({
      title,
      description,
      status: statusId,
      priority: priority ? priority.toLowerCase() : 'medium',
      dueDate,
      color: color || '#6366F1',
      assignedTo: assignedTo || null,
      createdBy: req.user.userId
    });

    const populatedTask = await Task.findById(task._id)
      .populate('status', 'name color')
      .populate('assignedTo', 'name email')
      .populate('createdBy', 'name email');

    // Create notification for assigned user
    if (assignedTo) {
      await Notification.create({
        user: assignedTo,
        type: 'task_assigned',
        title: 'New Task Assigned',
        message: `You have been assigned to task: ${title}`,
        taskId: task._id
      });
    }

    res.status(201).json(populatedTask);
  } catch (error) {
    res.status(500).json({ message: 'Error creating task', error: error.message });
  }
});

// Update task
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const { title, description, status, priority, dueDate, color, assignedTo } = req.body;

    const task = await Task.findById(req.params.id);
    
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const oldStatus = task.status;

    task.title = title || task.title;
    task.description = description || task.description;
    task.status = status || task.status;
    task.priority = priority ? priority.toLowerCase() : task.priority;
    task.dueDate = dueDate !== undefined ? dueDate : task.dueDate;
    task.color = color || task.color;
    task.assignedTo = assignedTo !== undefined ? assignedTo : task.assignedTo;

    await task.save();

    const populatedTask = await Task.findById(task._id)
      .populate('status', 'name color')
      .populate('assignedTo', 'name email')
      .populate('createdBy', 'name email');

    // Create notification for status change
    if (status && status.toString() !== oldStatus.toString()) {
      await Notification.create({
        user: task.createdBy,
        type: 'status_changed',
        title: 'Task Status Updated',
        message: `Task "${task.title}" status has been changed`,
        taskId: task._id
      });
    }

    res.json(populatedTask);
  } catch (error) {
    res.status(500).json({ message: 'Error updating task', error: error.message });
  }
});

// Delete task
router.delete('/:id', authMiddleware , previewModeMiddleware, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    await Task.findByIdAndDelete(req.params.id);

    res.json({ message: 'Task deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting task', error: error.message });
  }
});

module.exports = router;