const axios = require('axios');

// Test configuration
const BASE_URL = 'http://localhost:3002/api';
let authToken = null;

// Test utility class for endpoint testing
class EndpointTester {
  constructor() {
    this.testResults = [];
    this.baseURL = BASE_URL;
  }

  // Set authentication token
  setAuthToken(token) {
    authToken = token;
  }

  // Make authenticated request
  async makeRequest(method, endpoint, data = null, headers = {}) {
    try {
      const config = {
        method,
        url: `${this.baseURL}${endpoint}`,
        headers: {
          'Content-Type': 'application/json',
          ...headers
        }
      };

      if (authToken) {
        config.headers.Authorization = `Bearer ${authToken}`;
      }

      if (data) {
        config.data = data;
      }

      const response = await axios(config);
      return { success: true, data: response.data, status: response.status };
    } catch (error) {
      return { 
        success: false, 
        error: error.response?.data || error.message, 
        status: error.response?.status || 500 
      };
    }
  }

  // Test authentication endpoints
  async testAuthEndpoints() {
    console.log('\n🔐 Testing Authentication Endpoints...');
    
    // Test login
    const loginResult = await this.makeRequest('POST', '/auth/login', {
      username: 'su-admin',
      password: 'admin123'
    });
    
    if (loginResult.success) {
      this.setAuthToken(loginResult.data.token);
      console.log('✅ Login successful');
    } else {
      console.log('❌ Login failed:', loginResult.error);
    }
    
    return loginResult.success;
  }

  // Test project membership endpoints
  async testProjectMembershipEndpoints() {
    console.log('\n👥 Testing Project Membership Endpoints...');
    
    // First, get a project ID
    const projectsResult = await this.makeRequest('GET', '/projects');
    if (!projectsResult.success || !projectsResult.data.projects.length) {
      console.log('❌ No projects available for testing');
      return false;
    }
    
    const projectId = projectsResult.data.projects[0].id;
    console.log(`📋 Using project ID: ${projectId}`);
    
    // Get users for testing
    const usersResult = await this.makeRequest('GET', '/users/all');
    if (!usersResult.success || !usersResult.data.users.length) {
      console.log('❌ No users available for testing');
      return false;
    }
    
    const userId = usersResult.data.users[0].id;
    console.log(`👤 Using user ID: ${userId}`);
    
    // Test assign user to project
    const assignResult = await this.makeRequest('POST', `/projects/${projectId}/members`, {
      userId: userId
    });
    
    if (assignResult.success) {
      console.log('✅ Assign user to project successful');
    } else {
      console.log('❌ Assign user to project failed:', assignResult.error);
    }
    
    // Test list project members
    const listResult = await this.makeRequest('GET', `/projects/${projectId}/members`);
    if (listResult.success) {
      console.log(`✅ List project members successful (${listResult.data.members.length} members)`);
    } else {
      console.log('❌ List project members failed:', listResult.error);
    }
    
    // Test remove user from project
    const removeResult = await this.makeRequest('DELETE', `/projects/${projectId}/members/${userId}`);
    if (removeResult.success) {
      console.log('✅ Remove user from project successful');
    } else {
      console.log('❌ Remove user from project failed:', removeResult.error);
    }
    
    return true;
  }

  // Test section membership endpoints
  async testSectionMembershipEndpoints() {
    console.log('\n📂 Testing Section Membership Endpoints...');
    
    // First, get a section ID
    const sectionsResult = await this.makeRequest('GET', '/sections');
    if (!sectionsResult.success || !sectionsResult.data.sections.length) {
      console.log('❌ No sections available for testing');
      return false;
    }
    
    const sectionId = sectionsResult.data.sections[0].id;
    console.log(`📁 Using section ID: ${sectionId}`);
    
    // Get users for testing
    const usersResult = await this.makeRequest('GET', '/users/all');
    if (!usersResult.success || !usersResult.data.users.length) {
      console.log('❌ No users available for testing');
      return false;
    }
    
    const userId = usersResult.data.users[0].id;
    console.log(`👤 Using user ID: ${userId}`);
    
    // Test assign user to section
    const assignResult = await this.makeRequest('POST', `/sections/${sectionId}/members`, {
      userId: userId,
      accessLevel: 'read_write'
    });
    
    if (assignResult.success) {
      console.log('✅ Assign user to section successful');
    } else {
      console.log('❌ Assign user to section failed:', assignResult.error);
    }
    
    // Test list section members
    const listResult = await this.makeRequest('GET', `/sections/${sectionId}/members`);
    if (listResult.success) {
      console.log(`✅ List section members successful (${listResult.data.members.length} members)`);
    } else {
      console.log('❌ List section members failed:', listResult.error);
    }
    
    // Test update section membership
    const updateResult = await this.makeRequest('PUT', `/sections/${sectionId}/members/${userId}`, {
      accessLevel: 'read_only'
    });
    
    if (updateResult.success) {
      console.log('✅ Update section membership successful');
    } else {
      console.log('❌ Update section membership failed:', updateResult.error);
    }
    
    // Test remove user from section
    const removeResult = await this.makeRequest('DELETE', `/sections/${sectionId}/members/${userId}`);
    if (removeResult.success) {
      console.log('✅ Remove user from section successful');
    } else {
      console.log('❌ Remove user from section failed:', removeResult.error);
    }
    
    return true;
  }

  // Test audit log endpoints
  async testAuditLogEndpoints() {
    console.log('\n📊 Testing Audit Log Endpoints...');
    
    // Test get all audit logs
    const allLogsResult = await this.makeRequest('GET', '/audit-logs');
    if (allLogsResult.success) {
      console.log(`✅ Get all audit logs successful (${allLogsResult.data.logs.length} logs)`);
    } else {
      console.log('❌ Get all audit logs failed:', allLogsResult.error);
    }
    
    // Test get audit logs for a project
    const projectsResult = await this.makeRequest('GET', '/projects');
    if (projectsResult.success && projectsResult.data.projects.length) {
      const projectId = projectsResult.data.projects[0].id;
      const projectLogsResult = await this.makeRequest('GET', `/projects/${projectId}/audit-logs`);
      if (projectLogsResult.success) {
        console.log(`✅ Get project audit logs successful (${projectLogsResult.data.logs.length} logs)`);
      } else {
        console.log('❌ Get project audit logs failed:', projectLogsResult.error);
      }
    }
    
    return true;
  }

  // Test access control
  async testAccessControl() {
    console.log('\n🔒 Testing Access Control...');
    
    // Test with non-Super Admin user (if available)
    const usersResult = await this.makeRequest('GET', '/users/all');
    if (usersResult.success && usersResult.data.users.length > 1) {
      const regularUserId = usersResult.data.users.find(u => u.username !== 'su-admin')?.id;
      if (regularUserId) {
        // Try to access Super Admin only endpoint
        const unauthorizedResult = await this.makeRequest('POST', '/users', {
          username: 'testuser',
          email: 'test@example.com',
          password: 'password123'
        });
        
        if (!unauthorizedResult.success && unauthorizedResult.status === 403) {
          console.log('✅ Access control working correctly (unauthorized access blocked)');
        } else {
          console.log('❌ Access control not working correctly');
        }
      }
    }
    
    return true;
  }

  // Run all tests
  async runAllTests() {
    console.log('🚀 Starting Endpoint Tests...');
    
    // Test authentication first
    const authSuccess = await this.testAuthEndpoints();
    if (!authSuccess) {
      console.log('❌ Authentication failed, stopping tests');
      return;
    }
    
    // Test all endpoint categories
    await this.testProjectMembershipEndpoints();
    await this.testSectionMembershipEndpoints();
    await this.testAuditLogEndpoints();
    await this.testAccessControl();
    
    console.log('\n✅ All tests completed!');
  }
}

// Export for use
module.exports = EndpointTester;

// If run directly, execute tests
if (require.main === module) {
  const tester = new EndpointTester();
  tester.runAllTests().catch(console.error);
} 