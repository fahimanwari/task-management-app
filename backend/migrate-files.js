#!/usr/bin/env node

const fileOrganization = require('./src/utils/fileOrganization');
const path = require('path');
const fs = require('fs').promises;
const fsSync = require('fs');

/**
 * File Migration Script
 * 
 * This script initializes the new file organization structure and migrates existing files.
 * It's designed to be safe and can be run multiple times without issues.
 */

async function initializeFileStructure() {
  console.log('🚀 Initializing new file organization structure...');
  
  try {
    await fileOrganization.initializeStructure();
    console.log('✅ File structure initialized successfully');
    return true;
  } catch (error) {
    console.error('❌ Error initializing file structure:', error);
    return false;
  }
}

async function migrateExistingFiles() {
  console.log('📁 Migrating existing files to new structure...');
  
  try {
    const baseUploadsDir = path.join(__dirname, 'uploads');
    
    // Check if uploads directory exists
    if (!fsSync.existsSync(baseUploadsDir)) {
      console.log('ℹ️  No uploads directory found, nothing to migrate');
      return 0;
    }
    
    const files = await fs.readdir(baseUploadsDir);
    let migratedCount = 0;
    
    for (const file of files) {
      // Skip our new directories
      if (file === 'avatars' || file === 'projects' || file === 'temp' || file === 'system') {
        continue;
      }
      
      const filePath = path.join(baseUploadsDir, file);
      const stats = await fs.stat(filePath);
      
      if (stats.isFile()) {
        // Move to temp directory for now
        const tempPath = path.join(baseUploadsDir, 'temp', file);
        await fs.rename(filePath, tempPath);
        migratedCount++;
        console.log(`📦 Migrated: ${file}`);
      }
    }
    
    console.log(`✅ Migrated ${migratedCount} files to temp directory`);
    return migratedCount;
  } catch (error) {
    console.error('❌ Error during file migration:', error);
    return 0;
  }
}

async function showStorageStats() {
  console.log('📊 Getting storage statistics...');
  
  try {
    const stats = await fileOrganization.getStorageStats();
    if (stats) {
      console.log('📈 Storage Statistics:');
      console.log(`   Total Size: ${(stats.total / (1024 * 1024)).toFixed(2)} MB`);
      console.log(`   Projects: ${stats.projects}`);
      console.log(`   Avatars: ${(stats.avatars / (1024 * 1024)).toFixed(2)} MB`);
      console.log(`   Temp: ${(stats.temp / (1024 * 1024)).toFixed(2)} MB`);
      console.log(`   System: ${(stats.system / (1024 * 1024)).toFixed(2)} MB`);
      
      if (Object.keys(stats.breakdown).length > 0) {
        console.log('   Project Breakdown:');
        for (const [projectId, size] of Object.entries(stats.breakdown)) {
          console.log(`     ${projectId}: ${(size / (1024 * 1024)).toFixed(2)} MB`);
        }
      }
    } else {
      console.log('❌ Could not get storage statistics');
    }
  } catch (error) {
    console.error('❌ Error getting storage stats:', error);
  }
}

async function cleanupTempFiles() {
  console.log('🧹 Cleaning up temporary files...');
  
  try {
    await fileOrganization.cleanupOrphanedFiles();
    console.log('✅ Temp file cleanup completed');
  } catch (error) {
    console.error('❌ Error during cleanup:', error);
  }
}

async function main() {
  console.log('🔄 File Organization Migration Script');
  console.log('=====================================');
  
  // Check if user wants to proceed
  const readline = require('readline');
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });
  
  const answer = await new Promise((resolve) => {
    rl.question('This will reorganize your file structure. Continue? (y/N): ', resolve);
  });
  
  rl.close();
  
  if (answer.toLowerCase() !== 'y' && answer.toLowerCase() !== 'yes') {
    console.log('❌ Migration cancelled');
    process.exit(0);
  }
  
  // Step 1: Initialize structure
  const structureInitialized = await initializeFileStructure();
  if (!structureInitialized) {
    console.log('❌ Failed to initialize structure, aborting');
    process.exit(1);
  }
  
  // Step 2: Migrate existing files
  const migratedCount = await migrateExistingFiles();
  
  // Step 3: Show storage stats
  await showStorageStats();
  
  // Step 4: Cleanup temp files
  await cleanupTempFiles();
  
  console.log('\n🎉 Migration completed successfully!');
  console.log(`📦 Migrated ${migratedCount} files`);
  console.log('\n📋 Next Steps:');
  console.log('1. Test file uploads in your application');
  console.log('2. Verify file downloads work correctly');
  console.log('3. Check that new files are being organized properly');
  console.log('4. Once everything is working, you can manually review and organize files in the temp directory');
}

// Run the migration
if (require.main === module) {
  main().catch((error) => {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  });
}

module.exports = {
  initializeFileStructure,
  migrateExistingFiles,
  showStorageStats,
  cleanupTempFiles
}; 