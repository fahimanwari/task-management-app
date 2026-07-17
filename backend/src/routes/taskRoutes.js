const express = require('express');
const router = express.Router();
const taskController = require('../controllers/taskController');
const { authenticateJWT } = require('../middlewares/authMiddleware');
const { requireSectionAccess } = require('../middlewares/accessControlMiddleware');
const pool = require('../config/pool');

// Helper middleware to extract sectionId from taskId for endpoints that operate on a task by ID
const requireTaskSectionAccess = (accessLevel = 'read_only') => async (req, res, next) => {
  const { id } = req.params;
  if (!id) return res.status(400).json({ message: 'Task ID is required.' });
  try {
    const result = await pool.query('SELECT section_id FROM tasks WHERE id = $1', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Task not found.' });
    }
    req.params.sectionId = result.rows[0].section_id;
    return requireSectionAccess(accessLevel, 'sectionId')(req, res, next);
  } catch (err) {
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// Get all tasks for a section
router.get('/sections/:sectionId/tasks', 
  authenticateJWT, 
  requireSectionAccess('read_only', 'sectionId'), 
  taskController.getTasksBySection
);

// Get tasks assigned to current user
router.get('/tasks/my', 
  authenticateJWT, 
  taskController.getMyTasks
);

// Create a new task in a section
router.post('/sections/:sectionId/tasks', 
  authenticateJWT, 
  requireSectionAccess('read_write', 'sectionId'), 
  taskController.createTask
);

// Get a single task by ID
router.get('/tasks/:id', 
  authenticateJWT, 
  requireTaskSectionAccess('read_only'), 
  taskController.getTaskById
);

// Update a task
router.put('/tasks/:id', 
  authenticateJWT, 
  requireTaskSectionAccess('read_write'), 
  taskController.updateTask
);

// Delete a task
router.delete('/tasks/:id', 
  authenticateJWT, 
  requireTaskSectionAccess('read_write'), 
  taskController.deleteTask
);

// Assign task to user
router.patch('/tasks/:id/assign', 
  authenticateJWT, 
  requireTaskSectionAccess('read_write'), 
  taskController.assignTask
);

// Change task status
router.patch('/tasks/:id/status', 
  authenticateJWT, 
  requireTaskSectionAccess('read_write'), 
  taskController.changeTaskStatus
);

// Reorder tasks in a section
router.patch('/sections/:sectionId/tasks/reorder', 
  authenticateJWT, 
  requireSectionAccess('read_write', 'sectionId'), 
  taskController.reorderTasks
);

// Get task statistics for a section
router.get('/sections/:sectionId/tasks/stats', 
  authenticateJWT, 
  requireSectionAccess('read_only', 'sectionId'), 
  taskController.getTaskStats
);

module.exports = router; 