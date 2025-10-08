// Strava Translation Extension - Debug Script
// Run this in the browser console on a Strava page to diagnose issues

console.log('🔍 STRAVA TRANSLATION EXTENSION DEBUG SCRIPT');
console.log('============================================');

// 1. Check if extension content script loaded
console.log('\n1. EXTENSION LOADING CHECK:');
if (typeof translationElements !== 'undefined') {
  console.log('✅ Extension content script loaded successfully');
  console.log('   translationElements map size:', translationElements.size);
} else {
  console.log('❌ Extension content script not loaded');
  console.log('   Check extension is installed and enabled');
}

// 2. Test our selectors on current page
console.log('\n2. DOM SELECTOR TEST:');
const titleSelectors = [
  'h1.activity-name',
  'h1[data-testid="activity_name"]',
  '.feed-entry .entry-title a',
  '.training-activity-row .entry-title a'
];

const descriptionSelectors = [
  '.activity-description',
  '.activity-description p',
  '[data-testid="activity-description"]',
  '.feed-entry .entry-body',
  '.training-activity-row .description'
];

let totalTitles = 0;
let totalDescriptions = 0;

console.log('   Testing title selectors:');
titleSelectors.forEach(selector => {
  try {
    const elements = document.querySelectorAll(selector);
    if (elements.length > 0) {
      console.log(`   ✅ ${selector}: ${elements.length} elements`);
      totalTitles += elements.length;
    } else {
      console.log(`   ⚪ ${selector}: 0 elements`);
    }
  } catch (e) {
    console.log(`   ❌ ${selector}: ERROR - ${e.message}`);
  }
});

console.log('   Testing description selectors:');
descriptionSelectors.forEach(selector => {
  try {
    const elements = document.querySelectorAll(selector);
    if (elements.length > 0) {
      console.log(`   ✅ ${selector}: ${elements.length} elements`);
      totalDescriptions += elements.length;
    } else {
      console.log(`   ⚪ ${selector}: 0 elements`);
    }
  } catch (e) {
    console.log(`   ❌ ${selector}: ERROR - ${e.message}`);
  }
});

console.log(`\n   TOTALS: ${totalTitles} titles, ${totalDescriptions} descriptions found`);

// 3. Check existing translation buttons
console.log('\n3. TRANSLATION BUTTON CHECK:');
const existingButtons = document.querySelectorAll('.strava-translate-btn');
console.log(`   Found ${existingButtons.length} translation buttons on page`);

existingButtons.forEach((btn, i) => {
  const elementId = btn.getAttribute('data-element-id');
  const type = btn.getAttribute('data-type');
  console.log(`   Button ${i + 1}: type=${type}, elementId=${elementId}`);
});

// 4. Page type detection
console.log('\n4. PAGE TYPE DETECTION:');
const url = window.location.href;
const pathname = window.location.pathname;

if (pathname.includes('/activities/')) {
  console.log('   📄 Activity detail page detected');
} else if (pathname.includes('/dashboard') || pathname === '/') {
  console.log('   📱 Dashboard/feed page detected');
} else if (pathname.includes('/athletes/')) {
  console.log('   👤 Athlete profile page detected');
} else {
  console.log('   ❓ Unknown page type:', pathname);
}

// 5. Sample some actual text content
console.log('\n5. SAMPLE TEXT CONTENT:');
const sampleElements = document.querySelectorAll('h1, h2, h3, .entry-title, .activity-name');
const maxSamples = 3;
let sampleCount = 0;

for (let element of sampleElements) {
  if (sampleCount >= maxSamples) break;
  const text = element.textContent?.trim();
  if (text && text.length > 3) {
    console.log(`   "${text.substring(0, 50)}${text.length > 50 ? '...' : ''}"`);
    sampleCount++;
  }
}

// 6. Extension state check
console.log('\n6. EXTENSION STATE:');
if (typeof extensionEnabled !== 'undefined') {
  console.log('   Extension enabled:', extensionEnabled);
}
if (typeof userPreferences !== 'undefined') {
  console.log('   User preferences:', userPreferences);
}

// 7. Performance check
console.log('\n7. PERFORMANCE CHECK:');
const observer = typeof observer !== 'undefined' ? 'running' : 'not found';
console.log('   MutationObserver:', observer);

// 8. Manual trigger scan (if extension loaded)
console.log('\n8. MANUAL SCAN TRIGGER:');
if (typeof scanForActivityElements === 'function') {
  console.log('   Triggering manual scan...');
  scanForActivityElements();
  console.log('   Manual scan completed - check for new buttons');
} else {
  console.log('   ❌ scanForActivityElements function not available');
}

console.log('\n============================================');
console.log('🔍 DEBUG COMPLETE');
console.log('');
console.log('Next steps:');
console.log('- If selectors found elements but no buttons appear: check console for errors');
console.log('- If no elements found: selectors may need updating for this page type');
console.log('- If extension not loaded: check chrome://extensions for errors');
console.log('- Try refreshing page and running script again');