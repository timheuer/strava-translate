// Content Script - Detects Strava activity content and injects translation overlays
// Runs on all Strava.com pages

// Extension state
let extensionEnabled = true;
let userPreferences = {};
let translationElements = new Map(); // Track elements with translation overlays
let observer = null;

// Selectors for Strava activity elements (focused on actual activity titles and descriptions only)
const ACTIVITY_SELECTORS = {
  // Activity titles - only the main activity names, not athlete names or other titles
  titles: [
    // Main activity title on activity detail pages
    'h1.activity-name',
    'h1[data-testid="activity_name"]',
    
    // Feed activity titles (but not athlete names)
    '.feed-entry .entry-title a', // The actual activity name link
    
    // Profile activity list titles
    '.training-activity-row .entry-title a' // Activity name in training log
  ],
  
  // Activity descriptions - only actual activity description text
  descriptions: [
    // Main description on activity detail pages
    '.activity-description',
    '.activity-description p',
    '[data-testid="activity-description"]',
    
    // Feed activity descriptions
    '.feed-entry .entry-body',
    
    // Profile activity descriptions
    '.training-activity-row .description'
  ]
};

// Translation states - comprehensive state machine
const TRANSLATION_STATES = {
  ORIGINAL: 'original',      // Initial state, showing original text
  TRANSLATING: 'translating', // Currently being translated
  TRANSLATED: 'translated',   // Translation displayed
  ERROR: 'error',            // Translation failed
  RESTORING: 'restoring'     // Restoring to original text
};

// Legacy compatibility mapping
const BUTTON_STATES = {
  TRANSLATE: TRANSLATION_STATES.ORIGINAL,
  TRANSLATING: TRANSLATION_STATES.TRANSLATING,
  TRANSLATED: TRANSLATION_STATES.TRANSLATED,
  ERROR: TRANSLATION_STATES.ERROR
};

// State transition rules
const STATE_TRANSITIONS = {
  [TRANSLATION_STATES.ORIGINAL]: [TRANSLATION_STATES.TRANSLATING],
  [TRANSLATION_STATES.TRANSLATING]: [TRANSLATION_STATES.TRANSLATED, TRANSLATION_STATES.ERROR],
  [TRANSLATION_STATES.TRANSLATED]: [TRANSLATION_STATES.RESTORING],
  [TRANSLATION_STATES.RESTORING]: [TRANSLATION_STATES.ORIGINAL],
  [TRANSLATION_STATES.ERROR]: [TRANSLATION_STATES.TRANSLATING, TRANSLATION_STATES.ORIGINAL]
};

// Visual indicators for each state with proper SVG icons
const STATE_VISUAL_CONFIG = {
  [TRANSLATION_STATES.ORIGINAL]: {
    buttonTitle: 'Translate to target language',
    buttonIcon: 'translate', // Use original SVG translate icon
    textClass: null,
    textStyle: {}
  },
  [TRANSLATION_STATES.TRANSLATING]: {
    buttonTitle: 'Translating...',
    buttonIcon: 'loading', // Use SVG loading spinner
    textClass: 'strava-translating-text',
    textStyle: { opacity: '0.7' }
  },
  [TRANSLATION_STATES.TRANSLATED]: {
    buttonTitle: 'Show original text',
    buttonIcon: 'revert', // Use SVG revert icon
    textClass: 'strava-translated-text',
    textStyle: { fontStyle: 'italic', color: '#fc4c02' }
  },
  [TRANSLATION_STATES.RESTORING]: {
    buttonTitle: 'Restoring...',
    buttonIcon: 'loading', // Use SVG loading spinner
    textClass: 'strava-restoring-text',
    textStyle: { opacity: '0.7' }
  },
  [TRANSLATION_STATES.ERROR]: {
    buttonTitle: 'Translation failed - click to retry',
    buttonIcon: 'error', // Use SVG error icon
    textClass: 'strava-error-text',
    textStyle: { color: '#d32f2f' }
  }
};

// Initialize content script
async function initialize() {
  console.log('Strava Activity Translator: Content script loaded');
  
  // Load user preferences
  await loadUserPreferences();
  
  if (!extensionEnabled) {
    console.log('Extension disabled by user');
    return;
  }
  
  // Start observing page changes
  startPageObserver();
  
  // Initial scan of existing content
  scanForActivityElements();
}

// Load user preferences from storage
async function loadUserPreferences() {
  try {
    const response = await chrome.runtime.sendMessage({ action: 'getPreferences' });
    if (response.preferences) {
      userPreferences = response.preferences;
      extensionEnabled = response.preferences.enabled;
      console.log('Content script loaded preferences:', userPreferences);
    }
  } catch (error) {
    console.error('Failed to load preferences:', error);
    // Use defaults if can't load preferences
    userPreferences = { targetLanguage: 'en', enabled: true };
  }
}

// Check if translation buttons should be shown based on user preferences
function shouldShowTranslateButtons() {
  // Check if extension is enabled
  return extensionEnabled;
}

// Start MutationObserver to watch for page changes
function startPageObserver() {
  if (observer) {
    observer.disconnect();
  }
  
  observer = new MutationObserver(debounce((mutations) => {
    let shouldScan = false;
    
    mutations.forEach((mutation) => {
      if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
        // Check if any added nodes contain activity content
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === Node.ELEMENT_NODE) {
            if (containsActivityContent(node)) {
              shouldScan = true;
            }
          }
        });
      }
    });
    
    if (shouldScan) {
      // Clean up stale references before scanning
      cleanupStaleElements();
      scanForActivityElements();
    }
  }, 300)); // Debounce for 300ms
  
  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
}

// Check if a node contains activity content (focused check)
function containsActivityContent(node) {
  if (!node || node.nodeType !== Node.ELEMENT_NODE) return false;
  
  const allSelectors = [...ACTIVITY_SELECTORS.titles, ...ACTIVITY_SELECTORS.descriptions];
  
  // Check if node itself matches any of our specific selectors
  for (const selector of allSelectors) {
    try {
      if (node.matches && node.matches(selector)) return true;
      if (node.querySelector && node.querySelector(selector)) return true;
    } catch (e) {
      // Skip invalid selectors
      continue;
    }
  }
  
  // Only check for very specific activity-related classes
  const classList = node.classList;
  if (classList) {
    if (classList.contains('activity-name') || 
        classList.contains('activity-description') ||
        (classList.contains('feed-entry') && node.querySelector('.entry-title, .entry-body'))) {
      return true;
    }
  }
  
  return false;
}

// Clean up stale element references
function cleanupStaleElements() {
  const elementsToRemove = [];
  
  for (const [element, data] of translationElements) {
    // Check if element is still connected to DOM
    if (!element || !element.isConnected) {
      elementsToRemove.push(element);
      // Also clean up the button if it exists
      if (data.button && data.button.isConnected) {
        data.button.remove();
      }
    }
  }
  
  // Remove stale references
  elementsToRemove.forEach(element => {
    translationElements.delete(element);
  });
  
  if (elementsToRemove.length > 0) {
    console.log(`Cleaned up ${elementsToRemove.length} stale translation elements`);
  }
}

// Scan page for activity elements and add translation buttons
function scanForActivityElements() {
  if (!extensionEnabled) return;
  
  console.log('Strava Translator: Scanning for activity elements...');
  let elementsFound = 0;
  
  // Find all activity titles with enhanced detection
  ACTIVITY_SELECTORS.titles.forEach(selector => {
    try {
      const elements = document.querySelectorAll(selector);
      elements.forEach(element => {
        if (addTranslationOverlay(element, 'title')) {
          elementsFound++;
        }
      });
    } catch (e) {
      console.warn('Strava Translator: Invalid selector:', selector, e);
    }
  });
  
  // Find all activity descriptions with enhanced detection
  ACTIVITY_SELECTORS.descriptions.forEach(selector => {
    try {
      const elements = document.querySelectorAll(selector);
      elements.forEach(element => {
        if (addTranslationOverlay(element, 'description')) {
          elementsFound++;
        }
      });
    } catch (e) {
      console.warn('Strava Translator: Invalid selector:', selector, e);
    }
  });
  
  // Enhanced detection for dynamic content
  scanForDynamicElements();
  
  console.log(`Strava Translator: Found ${elementsFound} translatable elements`);
}

// Add translation overlay button to an element
function addTranslationOverlay(element, type) {
  // Enhanced validation for activity content only
  if (!element || !element.textContent || !element.textContent.trim()) {
    return false;
  }
  
  // Skip if already has overlay
  if (translationElements.has(element) || element.hasAttribute('data-translate-id')) {
    return false;
  }
  
  // Additional validation for element stability
  if (!element || !element.isConnected || !element.textContent) {
    return false;
  }
  
  const textContent = element.textContent.trim();
  
  // Validate based on type
  if (type === 'title') {
    // Activity titles: should be substantial but not too long
    if (textContent.length < 3 || textContent.length > 200) {
      return false;
    }
    // Skip if it looks like metadata (dates, times, stats)
    if (/^\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}$/.test(textContent) || // dates
        /^\d+:\d{2}(:\d{2})?$/.test(textContent) || // times
        /^\d+(\.\d+)?\s*(km|mi|m|ft)$/.test(textContent)) { // distances
      return false;
    }
  } else if (type === 'description') {
    // Activity descriptions: should be meaningful user text
    if (textContent.length < 10) {
      return false;
    }
    // Skip if it looks like UI text or labels
    if (/^(kudos|comments?|segments?|stats|elevation|distance|time|pace|speed)$/i.test(textContent)) {
      return false;
    }
  }
  
  // Skip if text is only emojis, numbers, or common UI words
  if (/^[\d\s\p{Emoji}\-\/\.]+$/u.test(textContent)) {
    return false;
  }
  
  // Skip if element is not visible
  const style = window.getComputedStyle(element);
  if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
    return false;
  }
  
  // Check if buttons should be shown based on user preferences
  if (!shouldShowTranslateButtons()) {
    console.log('Translation buttons disabled by user preference');
    return false;
  }
  
  try {
    // Create unique identifier for this element
    const elementId = generateElementId();
    element.setAttribute('data-translate-id', elementId);
    
    // Create translation button
    const button = createTranslationButton(elementId, type);
    
  // Position button relative to element with animation
  positionTranslationButton(element, button);
  
  // Add entrance animation
  requestAnimationFrame(() => {
    button.classList.add('animate-in');
  });    // Store element reference with proper state initialization
    const elementData = {
      id: elementId,
      button: button,
      type: type,
      originalText: textContent,
      state: TRANSLATION_STATES.ORIGINAL,
      // Translation data (populated when translated)
      translatedText: null,
      sourceLang: null,
      confidence: 0
    };
    
    translationElements.set(element, elementData);
    
    // Set initial visual state
    setElementState(element, elementData, TRANSLATION_STATES.ORIGINAL);
    
    console.log(`Strava Translator: Added overlay to ${type}:`, textContent.substring(0, 50) + '...');
    return true;
    
  } catch (error) {
    console.error('Strava Translator: Failed to add overlay:', error);
    return false;
  }
}

// Create translation button element with enhanced UI
function createTranslationButton(elementId, type) {
  const button = document.createElement('button');
  button.className = 'strava-translate-btn';
  button.setAttribute('data-element-id', elementId);
  button.setAttribute('data-type', type);
  button.setAttribute('aria-label', `Translate this ${type}`);
  button.title = `Translate this ${type}`;
  
  // Create SVG icon for better visual quality
  const svgIcon = createTranslateIcon();
  
  // Add icon-only button content with tooltip
  button.innerHTML = `
    <span class="translate-icon">${svgIcon}</span>
    <span class="translate-tooltip">Click to translate</span>
  `;
  
  // Add enhanced event listeners
  button.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    handleTranslationButtonClick(elementId);
  });
  
  // Add keyboard accessibility
  button.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      handleTranslationButtonClick(elementId);
    }
  });
  
  // Add hover tracking for analytics
  button.addEventListener('mouseenter', () => {
    button.setAttribute('data-hovered', 'true');
  });
  
  return button;
}

// Get SVG icon for translation state
function getSVGIconForState(iconType) {
  switch (iconType) {
    case 'translate':
      return createTranslateIcon();
    case 'loading':
      return createLoadingIcon();
    case 'revert':
      return createRevertIcon();
    case 'error':
      return createErrorIcon();
    default:
      return createTranslateIcon();
  }
}

// Create SVG translate icon for better visual quality
function createTranslateIcon() {
  return `
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" class="translate-svg">
      <path d="M12.87 15.07l-2.54-2.51.03-.03c1.74-1.94 2.98-4.17 3.71-6.53H17V4h-7V2H8v2H1v1.99h11.17C11.5 7.92 10.44 9.75 9 11.35 8.07 10.32 7.3 9.19 6.69 8h-2c.73 1.63 1.73 3.17 2.98 4.56l-5.09 5.02L4 19l5-5 3.11 3.11.76-2.04zM18.5 10h-2L12 22h2l1.12-3h4.75L21 22h2l-4.5-12zm-2.62 7l1.62-4.33L19.12 17h-3.24z"/>
    </svg>
  `;
}

// Position translation button relative to target element with enhanced UX
function positionTranslationButton(element, button) {
  // Set up relative positioning within the parent element
  const parent = element.offsetParent || element.parentElement || document.body;
  
  // Make parent relative if it's not already positioned
  const parentStyle = window.getComputedStyle(parent);
  if (parentStyle.position === 'static') {
    parent.style.position = 'relative';
  }
  
  // Get element dimensions and position
  const rect = element.getBoundingClientRect();
  const parentRect = parent.getBoundingClientRect();
  
  // Calculate position relative to parent
  const relativeTop = rect.top - parentRect.top;
  const relativeLeft = rect.left - parentRect.left;
  
  // Enhanced positioning with responsive behavior
  let top = relativeTop;
  let left = relativeLeft + rect.width + 8; // Compact spacing for circular button
  
  // Check viewport constraints and adjust positioning  
  const buttonWidth = 32; // Compact circular button width
  const viewportWidth = window.innerWidth;
  const isMobile = viewportWidth < 768;
  
  if (left + buttonWidth > viewportWidth - 20) { // Leave some margin
    // Try left side
    left = relativeLeft - buttonWidth - 12;
    if (left < 20) {
      // Position below on mobile, above on desktop
      left = relativeLeft;
      if (isMobile) {
        top = relativeTop + rect.height + 8;
      } else {
        top = Math.max(0, relativeTop - 40);
      }
    }
  }
  
  // Ensure button stays within bounds with margins
  top = Math.max(10, Math.min(top, window.innerHeight - 60));
  left = Math.max(10, Math.min(left, viewportWidth - buttonWidth - 10));
  
  // Apply positioning with initial hidden state for animation
  button.style.position = 'absolute';
  button.style.top = top + 'px';
  button.style.left = left + 'px';
  button.style.zIndex = '10000';
  button.style.opacity = '0';
  button.style.transform = 'scale(0.8) translateY(-5px)';
  
  // Add to the appropriate parent container
  parent.appendChild(button);
  
  // Trigger entrance animation
  requestAnimationFrame(() => {
    button.style.transition = 'all 0.2s ease-out';
    button.style.opacity = '0.8';
    button.style.transform = 'scale(1) translateY(0)';
  });
}

// Handle translation button click with state machine logic
async function handleTranslationButtonClick(elementId) {
  const element = findElementById(elementId);
  if (!element || !element.isConnected) {
    console.warn(`Translation target element ${elementId} not found or disconnected`);
    return;
  }
  
  const elementData = translationElements.get(element);
  if (!elementData) {
    console.warn(`Translation data not found for element ${elementId}`);
    return;
  }
  
  const currentState = getElementState(elementData);
  
  // Handle state-based actions
  switch (currentState) {
    case TRANSLATION_STATES.ORIGINAL:
      // Start translation
      await translateElement(element, elementData);
      break;
      
    case TRANSLATION_STATES.TRANSLATED:
      // Restore to original
      restoreOriginalText(element, elementData);
      break;
      
    case TRANSLATION_STATES.ERROR:
      // Retry translation
      await translateElement(element, elementData);
      break;
      
    case TRANSLATION_STATES.TRANSLATING:
    case TRANSLATION_STATES.RESTORING:
      // Do nothing - operation in progress
      console.log('Operation already in progress:', currentState);
      break;
      
    default:
      console.warn('Unknown translation state:', currentState);
      // Reset to original state as fallback
      resetElementState(element, elementData);
      break;
  }
}

// Translate an element's content with comprehensive state management
async function translateElement(element, elementData) {
  const { button, originalText } = elementData;
  
  // Validate element is still in DOM
  if (!element || !element.isConnected || !element.textContent) {
    console.warn('Translation target element is no longer valid');
    showTemporaryMessage(button, 'Element no longer available');
    return;
  }
  
  // Validate originalText exists
  if (!originalText || originalText.trim().length === 0) {
    console.warn('Original text is empty or null');
    showTemporaryMessage(button, 'No text to translate');
    return;
  }
  
  // Check if translation is allowed from current state
  if (!canTransitionToState(elementData.state, TRANSLATION_STATES.TRANSLATING)) {
    console.warn('Invalid state transition attempted:', elementData.state, '->', TRANSLATION_STATES.TRANSLATING);
    return;
  }
  
  // Update state and UI
  setElementState(element, elementData, TRANSLATION_STATES.TRANSLATING);
  
  try {
    // Send translation request to background script (always default to English)
    const response = await chrome.runtime.sendMessage({
      action: 'translate',
      text: originalText,
      targetLanguage: userPreferences?.targetLanguage || 'en'
    });
    
    if (response.error) {
      throw new Error(response.error);
    }
    
    if (response.isOriginal) {
      // Text is already in target language or no translation needed
      setElementState(element, elementData, TRANSLATION_STATES.ORIGINAL);
      const message = response.note || response.message || 'Text appears to already be in target language';
      showTemporaryMessage(button, message);
      return;
    }
    
    // Validate element is still valid before applying translation
    if (!element || !element.isConnected) {
      console.warn('Translation target element was removed during translation');
      showTemporaryMessage(button, 'Element no longer available');
      return;
    }
    
    // Apply translation with state management
    applyTranslation(element, elementData, response);
    
    // Show translation info briefly
    const targetLang = userPreferences?.targetLanguage || 'en';
    const sourceInfo = response.sourceLang && response.sourceLang !== 'auto' ? 
      ` (${response.sourceLang}→${targetLang})` : '';
    showTemporaryMessage(button, `Translated${sourceInfo}`);
    
  } catch (error) {
    console.error('Translation failed:', error);
    setElementState(element, elementData, TRANSLATION_STATES.ERROR);
    showTemporaryMessage(button, error.message || 'Translation failed');
    
    // Reset to original state after delay (with proper state transition)
    setTimeout(() => {
      if (elementData.state === TRANSLATION_STATES.ERROR) {
        setElementState(element, elementData, TRANSLATION_STATES.ORIGINAL);
      }
    }, 3000);
  }
}

// Restore original text with state management
function restoreOriginalText(element, elementData) {
  const { button, originalText } = elementData;
  
  // Validate element is still valid
  if (!element || !element.isConnected) {
    console.warn('Cannot restore text - element is no longer in DOM');
    showTemporaryMessage(button, 'Element no longer available');
    return;
  }
  
  // Check if restoration is allowed from current state
  if (!canTransitionToState(elementData.state, TRANSLATION_STATES.RESTORING)) {
    console.warn('Invalid state transition attempted:', elementData.state, '->', TRANSLATION_STATES.RESTORING);
    return;
  }
  
  // Set restoring state briefly for visual feedback
  setElementState(element, elementData, TRANSLATION_STATES.RESTORING);
  
  // Use setTimeout to show restoring state briefly
  setTimeout(() => {
    // Restore original content
    element.textContent = originalText;
    
    // Clear translated text data
    delete elementData.translatedText;
    delete elementData.sourceLang;
    
    // Set back to original state
    setElementState(element, elementData, TRANSLATION_STATES.ORIGINAL);
    
    showTemporaryMessage(button, 'Original text restored');
  }, 200); // Brief delay for visual feedback
}

// State management functions for translation state machine

// Check if state transition is allowed
function canTransitionToState(currentState, targetState) {
  if (!currentState) currentState = TRANSLATION_STATES.ORIGINAL;
  
  // Allow same-state transitions (no-op)
  if (currentState === targetState) {
    return true;
  }
  
  const allowedTransitions = STATE_TRANSITIONS[currentState];
  if (!allowedTransitions) {
    console.warn('Unknown current state:', currentState);
    return false;
  }
  
  return allowedTransitions.includes(targetState);
}

// Set element state with visual updates
function setElementState(element, elementData, newState) {
  const oldState = elementData.state;
  
  // Validate state transition
  if (oldState && !canTransitionToState(oldState, newState)) {
    console.warn('Invalid state transition:', oldState, '->', newState);
    return false;
  }
  
  // Skip if same state (no-op)
  if (oldState === newState) {
    console.log('Same state transition (no-op):', oldState, '->', newState);
    return true;
  }
  
  // Update element data
  elementData.state = newState;
  
  // Apply visual changes
  updateElementVisuals(element, elementData, newState);
  
  // Update button state
  if (elementData.button) {
    updateButtonState(elementData.button, newState);
  }
  
  console.log('State transition:', oldState, '->', newState);
  return true;
}

// Update element visuals based on state
function updateElementVisuals(element, elementData, state) {
  if (!element || !element.isConnected) return;
  
  const config = STATE_VISUAL_CONFIG[state];
  if (!config) {
    console.warn('No visual config for state:', state);
    return;
  }
  
  // Remove old state classes
  Object.keys(STATE_VISUAL_CONFIG).forEach(stateKey => {
    const stateConfig = STATE_VISUAL_CONFIG[stateKey];
    if (stateConfig.textClass && element.classList) {
      element.classList.remove(stateConfig.textClass);
    }
  });
  
  // Add new state class
  if (config.textClass && element.classList) {
    element.classList.add(config.textClass);
  }
  
  // Apply inline styles
  if (config.textStyle && element.style) {
    Object.assign(element.style, config.textStyle);
  }
}

// Apply translation with proper state management
function applyTranslation(element, elementData, response) {
  // Store translation data
  elementData.translatedText = response.translatedText;
  elementData.sourceLang = response.sourceLang;
  elementData.confidence = response.confidence || 0;
  
  // Update element content
  element.textContent = response.translatedText;
  
  // Set translated state
  setElementState(element, elementData, TRANSLATION_STATES.TRANSLATED);
}

// Get current state of element
function getElementState(elementData) {
  return elementData.state || TRANSLATION_STATES.ORIGINAL;
}

// Reset element to original state
function resetElementState(element, elementData) {
  setElementState(element, elementData, TRANSLATION_STATES.ORIGINAL);
  
  // Clear translation data
  delete elementData.translatedText;
  delete elementData.sourceLang;
  delete elementData.confidence;
  
  // Restore original text
  if (elementData.originalText && element) {
    element.textContent = elementData.originalText;
  }
}

// Update button appearance based on state with icon-only design
function updateButtonState(button, state) {
  if (!button) return;
  
  button.className = `strava-translate-btn state-${state}`;
  button.setAttribute('data-state', state);
  
  const icon = button.querySelector('.translate-icon');
  const tooltip = button.querySelector('.translate-tooltip');
  
  // Get visual config for state
  const config = STATE_VISUAL_CONFIG[state] || STATE_VISUAL_CONFIG[TRANSLATION_STATES.ORIGINAL];
  
  // Update button content based on state (icon-only)
  if (icon) {
    icon.innerHTML = getSVGIconForState(config.buttonIcon);
  }
  
  if (tooltip) {
    tooltip.textContent = getButtonText(state);
  }
  
  // Update accessibility attributes
  button.title = config.buttonTitle;
  button.setAttribute('aria-label', config.buttonTitle);
  
  // Handle button interaction state
  switch (state) {
    case TRANSLATION_STATES.ORIGINAL:
    case TRANSLATION_STATES.ERROR:
    case TRANSLATION_STATES.TRANSLATED:
      button.disabled = false;
      break;
      
    case TRANSLATION_STATES.TRANSLATING:
    case TRANSLATION_STATES.RESTORING:
      button.disabled = true;
      break;
  }
}

// Get button text for tooltip based on state
function getButtonText(state) {
  switch (state) {
    case TRANSLATION_STATES.ORIGINAL:
      return 'Translate';
    case TRANSLATION_STATES.TRANSLATING:
      return 'Translating...';
    case TRANSLATION_STATES.TRANSLATED:
      return 'Show original';
    case TRANSLATION_STATES.RESTORING:
      return 'Restoring...';
    case TRANSLATION_STATES.ERROR:
      return 'Retry translation';
    default:
      return 'Translate';
  }
}

// Create loading icon animation
function createLoadingIcon() {
  return `
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" class="translate-svg loading">
      <path d="M12,4V2A10,10 0 0,0 2,12H4A8,8 0 0,1 12,4Z">
        <animateTransform attributeName="transform" type="rotate" from="0 12 12" to="360 12 12" dur="1s" repeatCount="indefinite"/>
      </path>
    </svg>
  `;
}

// Create revert/original icon
function createRevertIcon() {
  return `
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" class="translate-svg">
      <path d="M12.5 8c-2.65 0-5.05.99-6.9 2.6L2 7v9h9l-3.62-3.62c1.39-1.16 3.16-1.88 5.12-1.88 3.54 0 6.55 2.31 7.6 5.5l2.37-.78C21.08 11.03 17.15 8 12.5 8z"/>
    </svg>
  `;
}

// Create error icon
function createErrorIcon() {
  return `
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" class="translate-svg">
      <path d="M11 15h2v2h-2v-2zm0-8h2v6h-2V7zm.99-5C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8z"/>
    </svg>
  `;
}

// Show temporary message on button
function showTemporaryMessage(button, message) {
  if (!button || !button.isConnected) return;
  
  // For icon-only buttons, show message in tooltip
  const tooltip = button.querySelector('.translate-tooltip');
  if (!tooltip) {
    console.warn('Button tooltip element not found');
    return;
  }
  
  const originalText = tooltip.textContent;
  tooltip.textContent = message;
  
  // Make tooltip visible temporarily using CSS class
  tooltip.classList.add('show-message');
  
  setTimeout(() => {
    if (tooltip && tooltip.isConnected) {
      tooltip.textContent = originalText;
      tooltip.classList.remove('show-message');
    }
  }, 2000);
}

// Find element by ID attribute
function findElementById(elementId) {
  return document.querySelector(`[data-translate-id="${elementId}"]`);
}

// Generate unique element ID
function generateElementId() {
  return 'translate-' + Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}

// Debounce function for performance
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

// Listen for preference changes from background script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'preferencesChanged') {
    const oldPreferences = userPreferences;
    userPreferences = request.preferences;
    extensionEnabled = request.preferences.enabled;
    
    console.log('Preferences changed:', oldPreferences, '->', userPreferences);
    
    // Handle extension enable/disable
    if (!extensionEnabled) {
      // Remove all translation overlays
      removeAllTranslationOverlays();
      return;
    }
    
    // Re-scan if extension is enabled (for other preference changes)
    if (extensionEnabled) {
      scanForActivityElements();
    }
  }
});

// Remove all translation overlays with smooth animations
function removeAllTranslationOverlays() {
  const removePromises = [];
  
  translationElements.forEach((elementData, element) => {
    // Animate button removal
    if (elementData.button && elementData.button.parentNode) {
      const removePromise = animateButtonRemoval(elementData.button).then(() => {
        if (elementData.button.parentNode) {
          elementData.button.parentNode.removeChild(elementData.button);
        }
      });
      removePromises.push(removePromise);
    }
    
    // Restore original text if translated
    if (elementData.state === BUTTON_STATES.TRANSLATED) {
      element.textContent = elementData.originalText;
      element.classList.remove('strava-translated-text');
    }
    
    // Remove ID attribute
    element.removeAttribute('data-translate-id');
  });
  
  // Clear map after animations complete
  Promise.all(removePromises).then(() => {
    translationElements.clear();
  });
}

// Animate button removal
function animateButtonRemoval(button) {
  return new Promise((resolve) => {
    button.style.transition = 'all 0.2s ease-in';
    button.style.opacity = '0';
    button.style.transform = 'scale(0.8) translateY(-5px)';
    
    setTimeout(resolve, 200);
  });
}

// Scan for dynamic elements with specific Strava patterns (limited to activity content only)
function scanForDynamicElements() {
  // Only look for activity-specific content that our main selectors might miss
  // Focus on elements that are clearly activity titles or descriptions
  
  // Look for activity titles that might use different markup
  const potentialTitles = document.querySelectorAll('[class*="activity"] h1, [class*="entry"] h1');
  potentialTitles.forEach(element => {
    // Only add if it's not already detected and looks like an activity name
    if (!element.hasAttribute('data-translate-id') && 
        element.textContent && 
        element.textContent.trim().length > 3 &&
        element.textContent.trim().length < 200) { // Activity titles shouldn't be super long
      addTranslationOverlay(element, 'title');
    }
  });
  
  // Look for activity descriptions that might use different markup
  const potentialDescriptions = document.querySelectorAll('[class*="activity"] p, [class*="entry"] p');
  potentialDescriptions.forEach(element => {
    // Only add if it looks like a user-written description (substantial text)
    if (!element.hasAttribute('data-translate-id') && 
        element.textContent && 
        element.textContent.trim().length > 10 &&
        !element.closest('.stats') && // Don't translate stats/metrics
        !element.closest('.kudos') && // Don't translate kudos/comments
        !element.closest('.segments')) { // Don't translate segment names
      addTranslationOverlay(element, 'description');
    }
  });
}

// Enhanced page change detection for Strava's SPA navigation
function detectStravaPageChange() {
  let currentURL = window.location.href;
  
  // Watch for URL changes (Strava uses pushState for navigation)
  const originalPushState = history.pushState;
  history.pushState = function(...args) {
    originalPushState.apply(history, args);
    setTimeout(scanForActivityElements, 500); // Delay to allow content to load
  };
  
  // Also watch for popstate events
  window.addEventListener('popstate', () => {
    setTimeout(scanForActivityElements, 500);
  });
  
  // Periodic check for URL changes (fallback)
  setInterval(() => {
    if (window.location.href !== currentURL) {
      currentURL = window.location.href;
      setTimeout(scanForActivityElements, 1000);
    }
  }, 2000);
}

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
  if (observer) {
    observer.disconnect();
  }
  removeAllTranslationOverlays();
});

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initialize);
} else {
  initialize();
}

// Set up Strava page change detection
detectStravaPageChange();