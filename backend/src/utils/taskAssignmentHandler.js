const pool = require('../config/pool');

// Task assignment handler for membership removal validation
class TaskAssignmentHandler {

  // Check if user has assigned tasks in a project
  static async checkUserTasksInProject(userId, projectId) {
    try {
      const result = await pool.query(`
        SELECT COUNT(*) as task_count
        FROM tasks t
        JOIN sections s ON t.section_id = s.id
        WHERE t.assigned_to = $1 AND s.project_id = $2
          AND t.status NOT IN ('done')
      `, [userId, projectId]);
      return parseInt(result.rows[0].task_count);
    } catch (error) {
      console.log('Error checking tasks in project:', error.message);
      return 0;
    }
  }

  // Check if user has assigned tasks in a section
  static async checkUserTasksInSection(userId, sectionId) {
    try {
      const result = await pool.query(`
        SELECT COUNT(*) as task_count
        FROM tasks
        WHERE assigned_to = $1 AND section_id = $2
          AND status NOT IN ('done')
      `, [userId, sectionId]);
      return parseInt(result.rows[0].task_count);
    } catch (error) {
      console.log('Error checking tasks in section:', error.message);
      return 0;
    }
  }

  // Get detailed task information for a user in a project
  static async getUserTasksInProject(userId, projectId) {
    try {
      const result = await pool.query(`
        SELECT t.id, t.title, t.status, t.priority, t.deadline as due_date
        FROM tasks t
        JOIN sections s ON t.section_id = s.id
        WHERE t.assigned_to = $1 AND s.project_id = $2
          AND t.status NOT IN ('done')
        ORDER BY t.priority DESC, t.deadline ASC
      `, [userId, projectId]);
      return result.rows;
    } catch (error) {
      console.log('Error getting tasks in project:', error.message);
      return [];
    }
  }

  // Get detailed task information for a user in a section
  static async getUserTasksInSection(userId, sectionId) {
    try {
      const result = await pool.query(`
        SELECT id, title, status, priority, deadline as due_date
        FROM tasks
        WHERE assigned_to = $1 AND section_id = $2
          AND status NOT IN ('done')
        ORDER BY priority DESC, deadline ASC
      `, [userId, sectionId]);
      return result.rows;
    } catch (error) {
      console.log('Error getting tasks in section:', error.message);
      return [];
    }
  }

  // Reassign tasks to another user
  static async reassignTasks(userId, newUserId, resourceType, resourceId) {
    try {
      let queryText;
      if (resourceType === 'project') {
        queryText = `
          UPDATE tasks t
          SET assigned_to = $1
          FROM sections s
          WHERE t.section_id = s.id
            AND t.assigned_to = $2
            AND s.project_id = $3
            AND t.status NOT IN ('done')
        `;
      } else if (resourceType === 'section') {
        queryText = `
          UPDATE tasks
          SET assigned_to = $1
          WHERE assigned_to = $2 AND section_id = $3
            AND status NOT IN ('done')
        `;
      } else {
        throw new Error('Invalid resource type');
      }
      const result = await pool.query(queryText, [newUserId, userId, resourceId]);
      return result.rowCount;
    } catch (error) {
      console.log('Error reassigning tasks:', error.message);
      return 0;
    }
  }

  // Unassign tasks (set assigned_to to null)
  static async unassignTasks(userId, resourceType, resourceId) {
    try {
      let queryText;
      if (resourceType === 'project') {
        queryText = `
          UPDATE tasks t
          SET assigned_to = NULL
          FROM sections s
          WHERE t.section_id = s.id
            AND t.assigned_to = $1
            AND s.project_id = $2
            AND t.status NOT IN ('done')
        `;
      } else if (resourceType === 'section') {
        queryText = `
          UPDATE tasks
          SET assigned_to = NULL
          WHERE assigned_to = $1 AND section_id = $2
            AND status NOT IN ('done')
        `;
      } else {
        throw new Error('Invalid resource type');
      }
      const result = await pool.query(queryText, [userId, resourceId]);
      return result.rowCount;
    } catch (error) {
      console.log('Error unassigning tasks:', error.message);
      return 0;
    }
  }

  // Generate warning message for task assignments
  static generateTaskWarning(taskCount, resourceType, resourceName) {
    if (taskCount === 0) return null;
    return {
      warning: true,
      message: `User has ${taskCount} active task(s) in this ${resourceType}.`,
      taskCount,
      resourceType,
      resourceName,
      suggestions: [
        'Complete or reassign the tasks before removing the user',
        'The tasks will be unassigned if you proceed',
        'Consider reassigning tasks to another team member'
      ]
    };
  }
}

module.exports = TaskAssignmentHandler;
