const express = require('express');
const mongoose = require('mongoose');
const Status = require('../models/Status');
const Task = require('../models/Task');
const { authMiddleware, adminMiddleware, previewModeMiddleware } = require('../middleware/auth');
const router = express.Router();

const isObjectId = (id) => mongoose.Types.ObjectId.isValid(id) && String(new mongoose.Types.ObjectId(id)) === String(id);

// Get all statuses
router.get('/', authMiddleware, async (req, res) => {
  try {
    const statuses = await Status.find().sort({ order: 1 });
    res.json(statuses);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching statuses', error: error.message });
  }
});

// Create status (admin only)
router.post('/', authMiddleware, adminMiddleware, previewModeMiddleware, async (req, res) => {
  try {
    const { name, color, icon, order, isDefault } = req.body;
    if (!name || !String(name).trim()) {
      return res.status(400).json({ message: 'Status name is required' });
    }
    if (await Status.exists({ name: String(name).trim() })) {
      return res.status(400).json({ message: 'A status with this name already exists' });
    }

    const status = await Status.create({
      name: String(name).trim(),
      color: color || '#2F6BFF',
      icon: icon || 'circle',
      order: order || 0,
      isDefault: isDefault || false
    });

    res.status(201).json(status);
  } catch (error) {
    if (error.name === 'ValidationError') return res.status(400).json({ message: error.message });
    res.status(500).json({ message: 'Error creating status', error: error.message });
  }
});

// Update status (admin only)
router.put('/:id', authMiddleware, adminMiddleware, previewModeMiddleware, async (req, res) => {
  try {
    if (!isObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid status id' });
    const { name, color, icon, order, isDefault } = req.body;

    const status = await Status.findById(req.params.id);
    if (!status) return res.status(404).json({ message: 'Status not found' });

    if (name !== undefined && (!String(name).trim() ||
        await Status.exists({ name: String(name).trim(), _id: { $ne: status._id } }))) {
      return res.status(400).json({ message: 'Status name is required and must be unique' });
    }
    if (status.isDefault && isDefault === false) {
      return res.status(400).json({ message: 'Cannot unset the default status' });
    }

    status.name = name !== undefined ? String(name).trim() : status.name;
    status.color = color || status.color;
    status.icon = icon || status.icon;
    status.order = order !== undefined ? order : status.order;
    status.isDefault = isDefault !== undefined ? isDefault : status.isDefault;

    await status.save();
    res.json(status);
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: 'Error updating status', error: error.message });
  }
});

// Delete status (admin only) - never delete the default or a status in use
router.delete('/:id', authMiddleware, adminMiddleware, previewModeMiddleware, async (req, res) => {
  try {
    if (!isObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid status id' });
    const status = await Status.findById(req.params.id);
    if (!status) return res.status(404).json({ message: 'Status not found' });
    if (status.isDefault) {
      return res.status(400).json({ message: 'Default statuses cannot be deleted' });
    }
    if (await Status.countDocuments() <= 1) {
      return res.status(400).json({ message: 'At least one status is required' });
    }

    const taskCount = await Task.countDocuments({ status: status._id });
    if (taskCount > 0) {
      return res.status(400).json({
        message: `Cannot delete "${status.name}" — ${taskCount} task${taskCount > 1 ? 's' : ''} still use it. Move them first.`
      });
    }

    await Status.findByIdAndDelete(req.params.id);
    res.json({ message: 'Status deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting status', error: error.message });
  }
});

module.exports = router;
