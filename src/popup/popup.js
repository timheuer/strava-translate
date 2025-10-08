// Popup JavaScript - Handles extension settings UI
// Manages user preferences and communicates with background script

// DOM elements
let enableExtensionToggle;
let targetLanguageSelect;
let saveButton;
let resetButton;
let statusMessage;

// Default preferences (should match background script)
const DEFAULT_PREFERENCES = {
  targetLanguage: 'en',
  enabled: true
};

// Supported languages (should match background script) - organized by region
const SUPPORTED_LANGUAGES = {
  // Most common languages first
  'en': 'English',
  'es': 'Spanish (Español)',
  'fr': 'French (Français)', 
  'de': 'German (Deutsch)',
  'it': 'Italian (Italiano)',
  'pt': 'Portuguese (Português)',
  'nl': 'Dutch (Nederlands)',
  
  // Nordic languages
  'sv': 'Swedish (Svenska)',
  'da': 'Danish (Dansk)',
  'no': 'Norwegian (Norsk)',
  'fi': 'Finnish (Suomi)',
  
  // Other European
  'ru': 'Russian (Русский)',
  'pl': 'Polish (Polski)',
  'cs': 'Czech (Čeština)',
  'hu': 'Hungarian (Magyar)',
  'tr': 'Turkish (Türkçe)',
  
  // Asian languages
  'ja': 'Japanese (日本語)',
  'ko': 'Korean (한국어)',
  'zh': 'Chinese (中文)',
  'ar': 'Arabic (العربية)'
};

// Initialize popup when DOM is loaded
document.addEventListener('DOMContentLoaded', async () => {
  console.log('Popup loaded');
  
  // Get DOM references
  initializeDOMReferences();
  
  // Populate language dropdown FIRST
  populateLanguageOptions();
  
  // Set up event listeners
  setupEventListeners();
  
  // Load current settings AFTER dropdown is populated
  await loadCurrentSettings();
  
  // Check extension status
  await checkExtensionStatus();
});

// Initialize DOM element references
function initializeDOMReferences() {
  enableExtensionToggle = document.getElementById('enableExtension');
  targetLanguageSelect = document.getElementById('targetLanguage');
  saveButton = document.getElementById('saveButton');
  resetButton = document.getElementById('resetButton');
  statusMessage = document.getElementById('statusMessage');
}

// Load current settings from storage
async function loadCurrentSettings() {
  try {
    showLoadingState(true);
    
    const response = await chrome.runtime.sendMessage({ action: 'getPreferences' });
    
    if (response.error) {
      throw new Error(response.error);
    }
    
    const preferences = response.preferences || DEFAULT_PREFERENCES;
    
    console.log('Raw response from background:', response);
    console.log('Preferences to apply:', preferences);
    console.log('Available language options:', Array.from(targetLanguageSelect.options).map(opt => opt.value));
    
    // Update UI with current settings
    enableExtensionToggle.checked = preferences.enabled;
    
    // Set target language with validation
    if (targetLanguageSelect.querySelector(`option[value="${preferences.targetLanguage}"]`)) {
      targetLanguageSelect.value = preferences.targetLanguage;
      console.log('Successfully set target language to:', preferences.targetLanguage);
    } else {
      console.warn('Target language not found in options:', preferences.targetLanguage);
      targetLanguageSelect.value = 'en'; // fallback to English
    }
    
    console.log('Final targetLanguageSelect.value:', targetLanguageSelect.value);
    
  } catch (error) {
    console.error('Failed to load settings:', error);
    showStatusMessage('Failed to load settings', 'error');
  } finally {
    showLoadingState(false);
  }
}

// Populate language dropdown options
function populateLanguageOptions() {
  targetLanguageSelect.innerHTML = '';
  
  Object.entries(SUPPORTED_LANGUAGES).forEach(([code, name]) => {
    const option = document.createElement('option');
    option.value = code;
    option.textContent = name;
    targetLanguageSelect.appendChild(option);
  });
}

// Set up event listeners
function setupEventListeners() {
  // Save button click
  saveButton.addEventListener('click', handleSaveSettings);
  
  // Reset button click
  resetButton.addEventListener('click', handleResetSettings);
  
  // Auto-save on changes (optional - commented out for now)
  // enableExtensionToggle.addEventListener('change', handleAutoSave);
  // targetLanguageSelect.addEventListener('change', handleAutoSave);
  // showButtonsToggle.addEventListener('change', handleAutoSave);
  
  // Enter key in popup
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      handleSaveSettings();
    }
  });
}

// Handle save settings button click
async function handleSaveSettings() {
  try {
    showLoadingState(true);
    
    console.log('Saving preferences...');
    
    // Use enhanced validation and save
    const success = await validateAndSaveSettings();
    
    if (success) {
      showStatusMessage('Settings saved successfully!', 'success');
      
      // Refresh status after save
      await checkExtensionStatus();
      
      // Auto-close popup after short delay
      setTimeout(() => {
        window.close();
      }, 1500);
    }
    
  } catch (error) {
    console.error('Failed to save settings:', error);
    showStatusMessage('Failed to save settings', 'error');
  } finally {
    showLoadingState(false);
  }
}

// Handle reset to default settings
async function handleResetSettings() {
  try {
    showLoadingState(true);
    
    const response = await chrome.runtime.sendMessage({
      action: 'setPreferences',
      preferences: DEFAULT_PREFERENCES
    });
    
    if (response.error) {
      throw new Error(response.error);
    }
    
    // Update UI with default values
    enableExtensionToggle.checked = DEFAULT_PREFERENCES.enabled;
    targetLanguageSelect.value = DEFAULT_PREFERENCES.targetLanguage;
    
    showStatusMessage('Settings reset to default', 'success');
    
  } catch (error) {
    console.error('Failed to reset settings:', error);
    showStatusMessage('Failed to reset settings', 'error');
  } finally {
    showLoadingState(false);
  }
}

// Handle auto-save on change (if enabled)
async function handleAutoSave() {
  // Debounced auto-save implementation
  clearTimeout(handleAutoSave.timeout);
  
  handleAutoSave.timeout = setTimeout(async () => {
    try {
      const preferences = {
        enabled: enableExtensionToggle.checked,
        targetLanguage: targetLanguageSelect.value,
        showTranslateButton: showButtonsToggle.checked
      };
      
      await chrome.runtime.sendMessage({
        action: 'setPreferences',
        preferences: preferences
      });
      
      showStatusMessage('Settings saved', 'success');
      
    } catch (error) {
      console.error('Auto-save failed:', error);
    }
  }, 1000);
}

// Show status message to user
function showStatusMessage(message, type = 'success') {
  const statusIcon = statusMessage.querySelector('.status-icon');
  const statusText = statusMessage.querySelector('.status-text');
  
  // Update content
  statusText.textContent = message;
  statusIcon.textContent = type === 'success' ? '✓' : '❌';
  
  // Update styling
  statusMessage.className = `status-message ${type}`;
  statusMessage.style.display = 'flex';
  
  // Auto-hide after delay
  clearTimeout(showStatusMessage.timeout);
  showStatusMessage.timeout = setTimeout(() => {
    statusMessage.style.display = 'none';
  }, 3000);
}

// Show/hide loading state
function showLoadingState(loading) {
  saveButton.disabled = loading;
  resetButton.disabled = loading;
  
  if (loading) {
    saveButton.textContent = 'Saving...';
  } else {
    saveButton.textContent = 'Save Settings';
  }
}

// Handle extension context invalidation (if popup stays open during extension reload)
chrome.runtime.onConnect.addListener(() => {
  // Extension context is still valid
});

// Listen for runtime errors
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'contextInvalidated') {
    showStatusMessage('Extension reloaded. Please close and reopen this popup.', 'error');
  }
});

// Close popup on escape key
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    window.close();
  }
});

// Check extension status and display in popup
async function checkExtensionStatus() {
  const statusDot = document.getElementById('statusDot');
  const statusLabel = document.getElementById('statusLabel');
  const statusDetails = document.getElementById('statusDetails');
  
  try {
    // Check if we're on a Strava page
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    const currentTab = tabs[0];
    const isStravaPage = currentTab?.url?.includes('strava.com');
    
    if (!isStravaPage) {
      statusDot.className = 'status-dot warning';
      statusLabel.textContent = 'Not on Strava';
      statusDetails.textContent = 'Extension only works on strava.com pages';
      return;
    }
    
    // Check API status from background script
    const apiStatus = await chrome.runtime.sendMessage({ action: 'getAPIStatus' });
    
    if (apiStatus?.apiStatus) {
      const healthyAPIs = Object.values(apiStatus.apiStatus).filter(api => api.healthy).length;
      const totalAPIs = Object.keys(apiStatus.apiStatus).length;
      
      if (healthyAPIs === totalAPIs) {
        statusDot.className = 'status-dot';
        statusLabel.textContent = 'Ready on Strava';
        statusDetails.textContent = `All translation services available • ${apiStatus.cacheSize || 0} cached translations`;
      } else if (healthyAPIs > 0) {
        statusDot.className = 'status-dot warning';
        statusLabel.textContent = 'Partially Ready';
        statusDetails.textContent = `${healthyAPIs}/${totalAPIs} translation services available`;
      } else {
        statusDot.className = 'status-dot error';
        statusLabel.textContent = 'Service Issues';
        statusDetails.textContent = 'Translation services temporarily unavailable';
      }
    } else {
      statusDot.className = 'status-dot';
      statusLabel.textContent = 'Ready on Strava';
      statusDetails.textContent = 'Ready to translate activity content';
    }
    
  } catch (error) {
    console.error('Status check failed:', error);
    statusDot.className = 'status-dot warning';
    statusLabel.textContent = 'Status Unknown';
    statusDetails.textContent = 'Unable to check extension status';
  }
}

// Enhanced save with real-time validation
async function validateAndSaveSettings() {
  const preferences = {
    enabled: enableExtensionToggle.checked,
    targetLanguage: targetLanguageSelect.value
  };
  
  // Validate target language
  if (!SUPPORTED_LANGUAGES[preferences.targetLanguage]) {
    showStatusMessage('Invalid target language selected', 'error');
    return false;
  }
  
  // Save preferences
  try {
    const response = await chrome.runtime.sendMessage({
      action: 'setPreferences',
      preferences: preferences
    });
    
    if (response.error) {
      throw new Error(response.error);
    }
    
    return true;
  } catch (error) {
    showStatusMessage('Failed to save settings: ' + error.message, 'error');
    return false;
  }
}

// Accessibility improvements
document.addEventListener('DOMContentLoaded', () => {
  // Focus first interactive element
  enableExtensionToggle.focus();
  
  // Add keyboard navigation
  const focusableElements = [
    enableExtensionToggle,
    targetLanguageSelect,
    saveButton,
    resetButton
  ];
  
  focusableElements.forEach((element, index) => {
    element.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') {
        // Custom tab handling if needed
      }
    });
  });
});