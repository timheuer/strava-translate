#!/usr/bin/env node

// Build validation script for Strava Activity Translator
// Validates that the built extension has all required files and structure

import fs from 'fs';
import path from 'path';

const DIST_DIR = './dist';
const REQUIRED_FILES = [
  'manifest.json',
  'src/background/background.js',
  'src/content/content.js', 
  'src/content/content.css',
  'src/popup/popup.html',
  'src/popup/popup.js',
  'src/popup/popup.css',
  'assets/icons/icon16.png',
  'assets/icons/icon32.png', 
  'assets/icons/icon48.png',
  'assets/icons/icon128.png'
];

function validateBuild() {
  console.log('🔍 Validating extension build...\n');

  // Check if dist directory exists
  if (!fs.existsSync(DIST_DIR)) {
    console.error('❌ Error: dist directory not found. Run npm run build first.');
    process.exit(1);
  }

  let allValid = true;
  let totalSize = 0;

  // Check each required file
  console.log('📁 Checking required files:');
  for (const file of REQUIRED_FILES) {
    const filePath = path.join(DIST_DIR, file);
    
    if (fs.existsSync(filePath)) {
      const stats = fs.statSync(filePath);
      const sizeKB = (stats.size / 1024).toFixed(2);
      totalSize += stats.size;
      console.log(`  ✅ ${file} (${sizeKB} KB)`);
    } else {
      console.log(`  ❌ ${file} - MISSING`);
      allValid = false;
    }
  }

  // Validate manifest.json structure
  console.log('\n📋 Validating manifest.json:');
  try {
    const manifestPath = path.join(DIST_DIR, 'manifest.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    
    const requiredFields = ['manifest_version', 'name', 'version', 'permissions', 'background', 'content_scripts', 'action'];
    
    for (const field of requiredFields) {
      if (manifest[field]) {
        console.log(`  ✅ ${field}: ${typeof manifest[field] === 'object' ? 'configured' : manifest[field]}`);
      } else {
        console.log(`  ❌ ${field} - MISSING`);
        allValid = false;
      }
    }

    // Check version
    if (manifest.version === '1.0.0') {
      console.log(`  ✅ Version: ${manifest.version}`);
    } else {
      console.log(`  ⚠️  Version: ${manifest.version} (expected 1.0.0)`);
    }

  } catch (error) {
    console.log('  ❌ Invalid JSON format');
    allValid = false;
  }

  // Check JavaScript files for basic syntax
  console.log('\n🔍 Checking JavaScript files:');
  const jsFiles = ['src/background/background.js', 'src/content/content.js', 'src/popup/popup.js'];
  
  for (const file of jsFiles) {
    const filePath = path.join(DIST_DIR, file);
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, 'utf8');
      
      // Basic syntax checks
      if (content.includes('function') || content.includes('=>') || content.includes('const ')) {
        console.log(`  ✅ ${file} - Contains JavaScript code`);
      } else {
        console.log(`  ⚠️  ${file} - May be empty or malformed`);
      }
      
      // Check for required extensions
      if (file.includes('background') && content.includes('chrome.runtime')) {
        console.log(`  ✅ Background script has Chrome API calls`);
      }
      
      if (file.includes('content') && content.includes('translationElements')) {
        console.log(`  ✅ Content script has translation logic`);
      }
      
    }
  }

  // Summary
  const totalSizeMB = (totalSize / (1024 * 1024)).toFixed(2);
  console.log(`\n📊 Build Summary:`);
  console.log(`  Total size: ${totalSizeMB} MB`);
  console.log(`  Files checked: ${REQUIRED_FILES.length}`);

  if (allValid) {
    console.log(`\n✅ Build validation passed! Extension is ready for packaging.`);
    return true;
  } else {
    console.log(`\n❌ Build validation failed. Please fix the issues above.`);
    return false;
  }
}

// Run validation
if (validateBuild()) {
  process.exit(0);
} else {
  process.exit(1);
}