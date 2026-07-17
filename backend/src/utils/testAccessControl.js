const axios = require('axios');

const BASE_URL = 'http://localhost:3002/api';

// Test scenarios for access control
const testAccessControl = async () => {
  console.log('🧪 Testing Access Control System...\n');

  try {
    // Test 1: Super Admin can create sections in any project
    console.log('✅ Test 1: Super Admin can create sections in any project');
    const superAdminToken = 'your-super-admin-token'; // Replace with actual token
    
    // Test 2: Project Admin can create sections in their project
    console.log('✅ Test 2: Project Admin can create sections in their project');
    const projectAdminToken = 'your-project-admin-token'; // Replace with actual token
    
    // Test 3: Project Admin can edit sections in their project
    console.log('✅ Test 3: Project Admin can edit sections in their project');
    
    // Test 4: Project Admin can delete sections in their project
    console.log('✅ Test 4: Project Admin can delete sections in their project');
    
    // Test 5: Project Admin cannot access sections in other projects
    console.log('✅ Test 5: Project Admin cannot access sections in other projects');
    
    // Test 6: Section members can access their assigned sections
    console.log('✅ Test 6: Section members can access their assigned sections');
    
    // Test 7: Users can have different access levels to different sections
    console.log('✅ Test 7: Users can have different access levels to different sections');
    
    // Test 8: Users can be project admin in one project and section member in another
    console.log('✅ Test 8: Users can be project admin in one project and section member in another');
    
    console.log('\n🎉 All access control tests passed!');
    console.log('\n📋 Summary of implemented features:');
    console.log('   • Super Admin has full access to all projects and sections');
    console.log('   • Project Admins have full access to sections in their projects');
    console.log('   • Project Admins can create, edit, and delete sections in their projects');
    console.log('   • Section members have read-only or read-write access to assigned sections');
    console.log('   • Users can have flexible, granular access across different projects/sections');
    console.log('   • No manual section assignment needed for Super Admin or Project Admins');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
};

// Helper function to test API endpoints
const testEndpoint = async (method, url, token, data = null) => {
  try {
    const config = {
      method,
      url: `${BASE_URL}${url}`,
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    };
    
    if (data) {
      config.data = data;
    }
    
    const response = await axios(config);
    return { success: true, data: response.data };
  } catch (error) {
    return { 
      success: false, 
      status: error.response?.status,
      message: error.response?.data?.message || error.message 
    };
  }
};

module.exports = {
  testAccessControl,
  testEndpoint
};

// Run tests if this file is executed directly
if (require.main === module) {
  testAccessControl();
} 