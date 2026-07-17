const pool = require('../config/pool');

// Audit service for logging permission changes and user assignments
class AuditService {
  // Log a membership assignment
  static async logMembershipAssignment(req, resourceType, resourceId, userId, roleOrAccessLevel) {
    try {
      const action = resourceType === 'project' ? 'PROJECT_MEMBERSHIP_ASSIGNED' : 'SECTION_MEMBERSHIP_ASSIGNED';
      await pool.query(`
        INSERT INTO audit_logs (user_id, action, resource_type, resource_id, new_values, ip_address, user_agent)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
      `, [
        req.user.id,
        action,
        resourceType,
        resourceId,
        JSON.stringify({
          assigned_user_id: userId,
          role: roleOrAccessLevel,
          assigned_by: req.user.username,
          assigned_at: new Date().toISOString()
        }),
        req.ip,
        req.get('User-Agent')
      ]);
    } catch (error) {
      console.error('Error logging membership assignment:', error);
    }
  }

  // Log a membership removal
  static async logMembershipRemoval(req, resourceType, resourceId, userId, roleOrAccessLevel) {
    try {
      const action = resourceType === 'project' ? 'PROJECT_MEMBERSHIP_REMOVED' : 'SECTION_MEMBERSHIP_REMOVED';
      await pool.query(`
        INSERT INTO audit_logs (user_id, action, resource_type, resource_id, old_values, ip_address, user_agent)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
      `, [
        req.user.id,
        action,
        resourceType,
        resourceId,
        JSON.stringify({
          removed_user_id: userId,
          role: roleOrAccessLevel,
          removed_by: req.user.username,
          removed_at: new Date().toISOString()
        }),
        req.ip,
        req.get('User-Agent')
      ]);
    } catch (error) {
      console.error('Error logging membership removal:', error);
    }
  }

  // Log a membership update (role/access level change)
  static async logMembershipUpdate(req, resourceType, resourceId, userId, oldValue, newValue) {
    try {
      const action = resourceType === 'project' ? 'PROJECT_MEMBERSHIP_UPDATED' : 'SECTION_MEMBERSHIP_UPDATED';
      await pool.query(`
        INSERT INTO audit_logs (user_id, action, resource_type, resource_id, old_values, new_values, ip_address, user_agent)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      `, [
        req.user.id,
        action,
        resourceType,
        resourceId,
        JSON.stringify({
          user_id: userId,
          old_value: oldValue,
          updated_by: req.user.username,
          updated_at: new Date().toISOString()
        }),
        JSON.stringify({
          user_id: userId,
          new_value: newValue,
          updated_by: req.user.username,
          updated_at: new Date().toISOString()
        }),
        req.ip,
        req.get('User-Agent')
      ]);
    } catch (error) {
      console.error('Error logging membership update:', error);
    }
  }

  // Log bulk membership assignments
  static async logBulkMembershipAssignment(req, resourceType, resourceId, assignments) {
    try {
      const action = resourceType === 'project' ? 'BULK_PROJECT_MEMBERSHIP_ASSIGNED' : 'BULK_SECTION_MEMBERSHIP_ASSIGNED';
      await pool.query(`
        INSERT INTO audit_logs (user_id, action, resource_type, resource_id, new_values, ip_address, user_agent)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
      `, [
        req.user.id,
        action,
        resourceType,
        resourceId,
        JSON.stringify({
          assignments: assignments,
          assigned_by: req.user.username,
          assigned_at: new Date().toISOString(),
          total_assigned: assignments.length
        }),
        req.ip,
        req.get('User-Agent')
      ]);
    } catch (error) {
      console.error('Error logging bulk membership assignment:', error);
    }
  }

  // Get audit logs for a specific resource
  static async getAuditLogs(resourceType, resourceId, limit = 50, offset = 0) {
    try {
      const result = await pool.query(`
        SELECT al.*, u.username as performed_by_username
        FROM audit_logs al
        LEFT JOIN users u ON al.user_id = u.id
        WHERE al.resource_type = $1 AND al.resource_id = $2
        ORDER BY al.created_at DESC
        LIMIT $3 OFFSET $4
      `, [resourceType, resourceId, limit, offset]);
      return result.rows;
    } catch (error) {
      console.error('Error getting audit logs:', error);
      return [];
    }
  }

  // Get audit logs for a specific user
  static async getUserAuditLogs(userId, limit = 50, offset = 0) {
    try {
      const result = await pool.query(`
        SELECT al.*, u.username as performed_by_username
        FROM audit_logs al
        LEFT JOIN users u ON al.user_id = u.id
        WHERE al.user_id = $1
        ORDER BY al.created_at DESC
        LIMIT $2 OFFSET $3
      `, [userId, limit, offset]);
      return result.rows;
    } catch (error) {
      console.error('Error getting user audit logs:', error);
      return [];
    }
  }

  // Get all audit logs (Super Admin only)
  static async getAllAuditLogs(limit = 100, offset = 0, filters = {}) {
    try {
      let queryText = `
        SELECT al.*, u.username as performed_by_username
        FROM audit_logs al
        LEFT JOIN users u ON al.user_id = u.id
      `;
      const queryParams = [];
      const conditions = [];

      if (filters.action) {
        conditions.push(`al.action = $${queryParams.length + 1}`);
        queryParams.push(filters.action);
      }
      if (filters.resourceType) {
        conditions.push(`al.resource_type = $${queryParams.length + 1}`);
        queryParams.push(filters.resourceType);
      }
      if (filters.startDate) {
        conditions.push(`al.created_at >= $${queryParams.length + 1}`);
        queryParams.push(filters.startDate);
      }
      if (filters.endDate) {
        conditions.push(`al.created_at <= $${queryParams.length + 1}`);
        queryParams.push(filters.endDate);
      }
      if (conditions.length > 0) {
        queryText += ` WHERE ${conditions.join(' AND ')}`;
      }
      queryText += ` ORDER BY al.created_at DESC LIMIT $${queryParams.length + 1} OFFSET $${queryParams.length + 2}`;
      queryParams.push(limit, offset);

      const result = await pool.query(queryText, queryParams);
      return result.rows;
    } catch (error) {
      console.error('Error getting all audit logs:', error);
      return [];
    }
  }
}

module.exports = AuditService;
