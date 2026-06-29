const express = require('express');
const Status = require('../models/Status');
const { authMiddleware, adminMiddleware,previewModeMiddleware } = require('../middleware/auth');
const router = express.Router();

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

    const status = await Status.create({
      name,
      color,
      icon: icon || 'circle',
      order: order || 0,
      isDefault: isDefault || false
    });

    res.status(201).json(status);
  } catch (error) {
    res.status(500).json({ message: 'Error creating status', error: error.message });
  }
});

// Update status (admin only)
router.put('/:id', authMiddleware, adminMiddleware,previewModeMiddleware, async (req, res) => {
  try {
    const { name, color, icon, order, isDefault } = req.body;
    
    const status = await Status.findById(req.params.id);
    
    if (!status) {
      return res.status(404).json({ message: 'Status not found' });
    }

    status.name = name || status.name;
    status.color = color || status.color;
    status.icon = icon || status.icon;
    status.order = order !== undefined ? order : status.order;
    status.isDefault = isDefault !== undefined ? isDefault : status.isDefault;

    await status.save();

    res.json(status);
  } catch (error) {
    res.status(500).json({ message: 'Error updating status', error: error.message });
  }
});

// Delete status (admin only)
router.delete('/:id', authMiddleware, adminMiddleware,previewModeMiddleware, async (req, res) => {
  try {
    const status = await Status.findById(req.params.id);
    
    if (!status) {
      return res.status(404).json({ message: 'Status not found' });
    }

    await Status.findByIdAndDelete(req.params.id);

    res.json({ message: 'Status deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting status', error: error.message });
  }
});

module.exports = router;