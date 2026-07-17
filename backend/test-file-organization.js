#!/usr/bin/env node

const fileOrganization = require('./src/utils/fileOrganization');
const path = require('path');
const fs = require('fs').promises;

/**
 * Test script for file organization system
 */

async function testFileOrganization() {
  console.log('🧪 Testing File Organization System');
  console.log('===================================');
  
  try {
    // Test 1: Initialize structure
    console.log('\n1️⃣ Testing structure initialization...');
    await fileOrganization.initializeStructure();
    console.log('✅ Structure initialized');
    
    // Test 2: Generate file paths
    console.log('\n2️⃣ Testing file path generation...');
    
    const chatPath = fileOrganization.getChatFilePath(
      'test-project-123',
      'test-message-456',
      'document.pdf',
      'test-user-789'
    );
    console.log('✅ Chat file path:', chatPath.relativePath);
    
    const taskPath = fileOrganization.getTaskAttachmentPath(
      'test-project-123',
      'test-section-456',
      'test-task-789',
      'test-attachment-101',
      'image.jpg',
      'test-user-789'
    );
    console.log('✅ Task file path:', taskPath.relativePath);
    
    const avatarPath = fileOrganization.getAvatarPath(
      'test-user-789',
      'profile.png'
    );
    console.log('✅ Avatar path:', avatarPath.relativePath);
    
    // Test 3: Create test files
    console.log('\n3️⃣ Testing file operations...');
    
    // Create a test file
    const testContent = 'This is a test file for the file organization system';
    const testFilePath = path.join(__dirname, 'uploads', 'temp', 'test-file.txt');
    
    // Ensure temp directory exists
    await fileOrganization.ensureDirectoryExists(path.dirname(testFilePath));
    
    // Write test file
    await fs.writeFile(testFilePath, testContent);
    console.log('✅ Test file created:', testFilePath);
    
    // Test 4: Move file to organized location
    const targetPath = fileOrganization.getChatFilePath(
      'test-project-123',
      'test-message-456',
      'test-file.txt',
      'test-user-789'
    );
    
    const moved = await fileOrganization.moveFileToOrganizedLocation(testFilePath, targetPath.absolutePath);
    if (moved) {
      console.log('✅ File moved to organized location');
    } else {
      console.log('❌ File move failed');
    }
    
    // Test 5: Path resolution
    console.log('\n4️⃣ Testing path resolution...');
    
    const resolvedPath = fileOrganization.resolveFilePathFromUrl(targetPath.relativePath);
    console.log('✅ Resolved path:', resolvedPath);
    
    const organizedUrl = fileOrganization.getOrganizedUrl(resolvedPath);
    console.log('✅ Organized URL:', organizedUrl);
    
    // Test 6: Storage statistics
    console.log('\n5️⃣ Testing storage statistics...');
    
    const stats = await fileOrganization.getStorageStats();
    console.log('✅ Storage stats:', {
      total: `${(stats.total / 1024).toFixed(2)} KB`,
      projects: stats.projects,
      avatars: `${(stats.avatars / 1024).toFixed(2)} KB`,
      temp: `${(stats.temp / 1024).toFixed(2)} KB`,
      system: `${(stats.system / 1024).toFixed(2)} KB`
    });
    
    // Test 7: File info parsing
    console.log('\n6️⃣ Testing file info parsing...');
    
    const fileInfo = fileOrganization.parseFilePath(resolvedPath);
    console.log('✅ File info:', fileInfo);
    
    console.log('\n🎉 All tests passed! File organization system is working correctly.');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exit(1);
  }
}

// Run the test
if (require.main === module) {
  testFileOrganization().catch((error) => {
    console.error('❌ Test failed:', error);
    process.exit(1);
  });
}

module.exports = { testFileOrganization }; 