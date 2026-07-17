const AuditService = require('../services/auditService');

// Get audit logs for a specific project
exports.getProjectAuditLogs = async (req, res) => {
  const { projectId } = req.params;
  const { limit = 50, offset = 0 } = req.query;
  
  try {
    const logs = await AuditService.getAuditLogs('project', projectId, parseInt(limit), parseInt(offset));
    res.json({ logs });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// Get audit logs for a specific section
exports.getSectionAuditLogs = async (req, res) => {
  const { sectionId } = req.params;
  const { limit = 50, offset = 0 } = req.query;
  
  try {
    const logs = await AuditService.getAuditLogs('section', sectionId, parseInt(limit), parseInt(offset));
    res.json({ logs });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// Get audit logs for a specific user
exports.getUserAuditLogs = async (req, res) => {
  const { userId } = req.params;
  const { limit = 50, offset = 0 } = req.query;
  
  try {
    const logs = await AuditService.getUserAuditLogs(userId, parseInt(limit), parseInt(offset));
    res.json({ logs });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// Get all audit logs (Super Admin only)
exports.getAllAuditLogs = async (req, res) => {
  const { limit = 100, offset = 0, action, resourceType, startDate, endDate } = req.query;
  
  try {
    const filters = {};
    if (action) filters.action = action;
    if (resourceType) filters.resourceType = resourceType;
    if (startDate) filters.startDate = startDate;
    if (endDate) filters.endDate = endDate;
    
    const logs = await AuditService.getAllAuditLogs(parseInt(limit), parseInt(offset), filters);
    res.json({ logs });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// Get audit log statistics (Super Admin only)
exports.getAuditLogStats = async (req, res) => {
  const { startDate, endDate } = req.query;
  
  try {
    // This would require additional methods in AuditService
    // For now, return basic structure
    res.json({ 
      message: 'Audit log statistics endpoint - to be implemented',
      filters: { startDate, endDate }
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
}; 