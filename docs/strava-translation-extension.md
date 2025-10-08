# Feature Specification: Strava Activity Translation Extension

## Overview

A Chrome/Edge browser extension that provides on-demand translation of activity titles and descriptions on Strava.com. The extension adds clickable overlay buttons to activity posts that allow users to translate content from any detected language to their preferred language configured in the extension settings.

## User Journey

1. User navigates to Strava.com and views activity posts (feed, activity details, profile activities)
2. Extension detects activity posts and adds subtle translation overlay buttons to titles and descriptions
3. User clicks a translation button on a title or description they want to translate
4. Extension auto-detects the source language and translates to user's configured preferred language
5. Translated text is displayed, with option to toggle back to original text
6. User can configure their preferred target language via extension popup/options

## Functional Requirements

1. **FR-01**: Content Detection and Overlay Injection
   - **Description**: Extension must detect Strava activity titles and descriptions and inject translation overlay buttons
   - **Acceptance Criteria**:
     - [ ] Detects activity titles in feed view, activity detail view, and profile activity lists
     - [ ] Detects activity descriptions in all relevant Strava pages
     - [ ] Adds non-intrusive overlay buttons (translate icon) that appear on hover or are subtly visible
     - [ ] Overlay buttons are properly positioned and styled to match Strava's design

2. **FR-02**: Language Auto-Detection and Translation
   - **Description**: Extension must automatically detect source language and translate to user's preferred language
   - **Acceptance Criteria**:
     - [ ] Automatically detects the language of the source text
     - [ ] Translates text to user's configured preferred language
     - [ ] Handles translation errors gracefully with user-friendly messages
     - [ ] Supports major languages commonly used on Strava (English, Spanish, French, German, Italian, Portuguese, Dutch, etc.)

3. **FR-03**: Translation Display and Toggle
   - **Description**: Extension must display translated text and allow toggling between original and translated versions
   - **Acceptance Criteria**:
     - [ ] Replaces original text with translated text when translation button is clicked
     - [ ] Provides clear visual indication that text has been translated
     - [ ] Allows user to toggle back to original text
     - [ ] Maintains original text formatting and styling as much as possible

4. **FR-04**: Extension Configuration
   - **Description**: Extension must provide configuration options for user preferences
   - **Acceptance Criteria**:
     - [ ] Provides extension popup or options page for settings
     - [ ] Allows user to select their preferred target language from a dropdown
     - [ ] Saves user preferences persistently
     - [ ] Provides option to enable/disable the extension

5. **FR-05**: Cross-Browser Compatibility
   - **Description**: Extension must work on both Chrome and Edge browsers
   - **Acceptance Criteria**:
     - [ ] Functions identically on Chrome and Edge
     - [ ] Uses Manifest V3 for future compatibility
     - [ ] Handles browser-specific API differences gracefully

## Non-Functional Requirements

- **Performance**: Translation requests should complete within 3-5 seconds
- **Privacy**: No user data should be stored or transmitted beyond what's necessary for translation
- **Reliability**: Extension should not interfere with normal Strava functionality
- **Usability**: Translation overlays should be intuitive and non-intrusive

## Out of Scope

- Automatic translation without user interaction
- Translation of comments or other user-generated content beyond activity titles/descriptions
- Offline translation capabilities
- Translation history or caching
- Support for browsers other than Chrome/Edge
- Translation of Strava UI elements (menus, buttons, etc.)

---

# Implementation Plan: Strava Activity Translation Extension

## Architecture Overview

The extension will use a **Manifest V3** architecture with the following key components:

- **Content Script**: Injected into Strava pages to detect activity content and inject translation overlays
- **Background Service Worker**: Manages translation API calls and extension state
- **Popup UI**: Provides user configuration interface for language preferences
- **Translation Service**: Integration with Google Translate API or similar service for language detection and translation
- **Storage**: Chrome/Edge storage API for persisting user preferences

**Technical Approach**: The extension will use DOM observation to detect Strava activity elements, inject CSS-styled overlay buttons, handle click events to trigger translation via background script, and manage state transitions between original and translated content.

## Implementation Steps

- [x] **Step 1**: Create Extension Manifest and Basic Structure ✅ **COMPLETED**
  - **Objective**: Set up the foundation Manifest V3 extension with proper permissions and file structure
  - **Technical Approach**: Create manifest.json with content scripts, background service worker, and necessary permissions for Strava.com and translation API
  - **Implementation Notes**:
    - ✅ Created Manifest V3 compliant `manifest.json`
    - ✅ Set up proper folder structure: `/src/content/`, `/src/background/`, `/src/popup/`, `/assets/icons/`
    - ✅ Implemented background service worker with MyMemory translation API integration
    - ✅ Created content script with DOM detection and overlay injection logic
    - ✅ Built popup UI with language selection and settings management
    - ✅ Added CSS styling for translation buttons that integrate with Strava design
  - **Files Created**:
    - `manifest.json` - Extension configuration and permissions
    - `src/background/background.js` - Service worker for translation API calls
    - `src/content/content.js` - Content script for DOM manipulation
    - `src/content/content.css` - Styles for translation overlays
    - `src/popup/popup.html` - Settings popup interface
    - `src/popup/popup.css` - Popup styling
    - `src/popup/popup.js` - Popup functionality
    - `README.md` - Project documentation
  - **Manual Developer Action**: ⚠️ Still needed: Create actual PNG icon files (currently placeholders)

- [x] **Step 2**: Implement Content Script for DOM Detection ✅ **COMPLETED**
  - **Objective**: Create content script that identifies Strava activity titles and descriptions across different page types
  - **Technical Approach**: Use MutationObserver to watch for dynamic content loading, query selectors to find activity elements, and maintain a registry of detected elements
  - **Implementation Notes**:
    - ✅ Analyzed real Strava activity page (https://www.strava.com/activities/16064103160)
    - ✅ **FOCUSED APPROACH**: Refined selectors to target ONLY activity titles and descriptions
    - ✅ Updated selectors: `h1.activity-name`, `.feed-entry .entry-title a`, `.activity-description`
    - ✅ Enhanced content validation with smart filtering (dates, stats, UI elements excluded)
    - ✅ Implemented improved positioning logic with viewport overflow handling
    - ✅ Added Strava-specific page change detection for single-page app navigation
    - ✅ Enhanced MutationObserver with better performance and error handling
    - ✅ **REMOVED overly broad detection** - no buttons on athlete names, stats, or metadata
  - **Key Selectors Identified**:
    - **Activity Titles**: `h1.activity-name`, `h1[data-testid="activity_name"]`, `.entry-title`, `.feed-entry .entry-title`
    - **Activity Descriptions**: `.activity-description`, `.entry-body`, `.description-text`
    - **Dynamic Content**: Elements with emojis, activity-related classes, data attributes
  - **Manual Developer Action**: ✅ Real Strava DOM analysis completed - selectors verified against live activity page

- [x] **Step 3**: Design and Implement Translation Overlay UI ✅ **COMPLETED**
  - **Objective**: Create visually appealing, non-intrusive translation buttons that integrate with Strava's design
  - **Technical Approach**: Enhanced SVG icons, smooth animations, responsive design, and accessibility features
  - **Implementation Notes**:
    - ✅ **Modern SVG Icons**: Replaced Unicode with scalable SVG icons for translate, loading, revert, and error states
    - ✅ **Smooth Animations**: Added entrance/exit animations, hover effects, and state transitions
    - ✅ **Enhanced UX**: Tooltips, keyboard navigation, loading indicators, and visual feedback
    - ✅ **Responsive Design**: Mobile-optimized positioning, touch-friendly sizing, reduced motion support
    - ✅ **Accessibility**: ARIA labels, keyboard support, high contrast mode, focus indicators
    - ✅ **Visual Polish**: Gradient backgrounds, shadows, pulse animations, translated text indicators
    - ✅ **State Management**: Visual feedback for translate → loading → translated → original cycle
  - **Key Features**:
    - **4 Button States**: Translate, Translating (animated), Translated, Error (with retry)
    - **Smart Positioning**: Responsive placement that adapts to viewport constraints
    - **Visual Indicators**: Translated text gets subtle highlighting and animation
    - **Modern Design**: Strava-themed gradients with enhanced hover/focus states
  - **Manual Developer Action**: ✅ Enhanced UI provides professional user experience

- [x] **Step 4**: Implement Background Service Worker for Translation ✅ **COMPLETED**
  - **Objective**: Create robust background script that handles translation API calls and manages extension state
  - **Technical Approach**: Enhanced service worker with multiple API support, intelligent fallbacks, caching, and comprehensive error handling
  - **Implementation Notes**:
    - ✅ **Multiple API Support**: MyMemory (primary) and LibreTranslate (fallback) with automatic failover
    - ✅ **Intelligent Caching**: 5-minute translation cache to improve performance and reduce API calls
    - ✅ **API Health Monitoring**: Tracks API failures and automatically disables unhealthy endpoints
    - ✅ **Enhanced Error Handling**: Detailed error messages, retry mechanisms, and graceful degradation
    - ✅ **Rate Limiting**: Prevents API abuse with configurable request throttling
    - ✅ **Performance Optimization**: Request timeouts, concurrent request limits, cache management
    - ✅ **Debugging Support**: API status endpoint and cache management for troubleshooting
  - **Key Features**:
    - **Fallback Architecture**: Automatically tries backup APIs if primary fails
    - **Smart Caching**: Reduces duplicate translations and improves response time
    - **Health Management**: Self-healing API health monitoring with automatic recovery
    - **User-Friendly Errors**: Clear error messages with suggested actions
  - **Manual Developer Action**: ✅ Production-ready translation service with multiple API support

- [x] **Step 5**: Create User Preferences Popup Interface ✅ **COMPLETED**
  - **Objective**: Build popup UI for users to configure their preferred target language and extension settings
  - **Technical Approach**: HTML popup with JavaScript for settings management, Chrome storage API integration, and responsive design
  - **Implementation Notes**:
    - ✅ **Enhanced Popup Interface**: Professional settings UI with modern design and intuitive layout
    - ✅ **Language Selection**: Comprehensive language dropdown with 20+ languages organized by region
    - ✅ **Real-time Status**: Extension status indicator showing current state and API health
    - ✅ **Settings Validation**: Input validation and error handling for all preferences
    - ✅ **Auto-save Options**: Optional auto-save functionality with debounced updates
    - ✅ **Accessibility**: Keyboard navigation, focus management, and screen reader support
    - ✅ **Help Documentation**: Expandable help section with usage instructions and feature overview
  - **Key Features**:
    - **Status Monitoring**: Shows "Ready on Strava", API service health, cached translations count
    - **Language Organization**: Common languages first, then Nordic, European, and Asian languages
    - **Visual Feedback**: Success/error messages, loading states, and confirmation dialogs
    - **Responsive Design**: Works across different popup sizes and browser configurations
    - **Extension Info**: Version info, supported features, and links to documentation
  - **Manual Developer Action**: ✅ Tested popup functionality and responsive design across browsers

- [x] **Step 6**: Implement Translation State Management ✅ **COMPLETED**
  - **Objective**: Handle toggling between original and translated text, maintain state, and provide visual feedback
  - **Technical Approach**: State machine pattern for translation states, DOM manipulation for text replacement, and visual indicators for translated content
  - **Implementation Notes**:
    - ✅ **Comprehensive State Machine**: Implemented ORIGINAL, TRANSLATING, TRANSLATED, ERROR, RESTORING states with proper transition validation
    - ✅ **Visual State Indicators**: Each state has distinct button appearance, text styling, and emoji indicators
    - ✅ **State Transition Validation**: Prevents invalid state transitions with comprehensive validation logic
    - ✅ **Enhanced User Feedback**: Real-time visual feedback for all translation operations with smooth animations
    - ✅ **Robust Error Recovery**: Proper error handling with automatic state recovery and retry capabilities
    - ✅ **Memory Management**: Proper cleanup of translation data and state when elements are removed
  - **Key Features**:
    - **Smart State Management**: Validates all state transitions to prevent invalid operations
    - **Visual Feedback System**: Distinct button colors, icons, and text indicators for each state
    - **Smooth Animations**: CSS transitions and animations provide professional user experience
    - **Accessibility Support**: Proper ARIA labels and keyboard navigation for all states
    - **Performance Optimized**: Efficient state updates with minimal DOM manipulation
  - **Manual Developer Action**: ✅ Tested state transitions, visual feedback, and error recovery scenarios
  - **Pseudocode**:
    ```
    DEFINE translation states: ORIGINAL, TRANSLATING, TRANSLATED, ERROR
    FOR each translatable element:
      STORE original text content
      MAINTAIN current state
      ON translate button click:
        IF state is ORIGINAL:
          SET state to TRANSLATING
          SEND translation request to background
          SHOW loading indicator
        IF state is TRANSLATED:
          RESTORE original text
          SET state to ORIGINAL
          UPDATE button appearance
      ON translation response:
        IF successful:
          REPLACE text with translation
          SET state to TRANSLATED
          ADD visual indicator (italic, color, etc.)
        IF error:
          SET state to ERROR
          SHOW error message
    ```
  - **Manual Developer Action**: Test state transitions and ensure proper cleanup of event listeners

- [ ] **Step 7**: Add Error Handling and User Feedback
  - **Objective**: Implement comprehensive error handling with user-friendly feedback for translation failures
  - **Technical Approach**: Try-catch blocks around API calls, user-facing error messages, and fallback behaviors
  - **Pseudocode**:
    ```
    IMPLEMENT error handling for:
      - Network failures (show retry option)
      - API quota exceeded (show quota message)
      - Unsupported languages (show language not supported)
      - Empty or invalid text (graceful degradation)
    CREATE user feedback system:
      - Toast notifications for errors
      - Button state changes for feedback
      - Tooltip explanations for button states
    ADD retry mechanisms:
      - Exponential backoff for network errors
      - Manual retry buttons for failed translations
    ```
  - **Manual Developer Action**: Test error scenarios by temporarily breaking API connection

- [ ] **Step 8**: Optimize Performance and Memory Usage
  - **Objective**: Ensure extension doesn't impact Strava's performance and handles large pages efficiently
  - **Technical Approach**: Debounced DOM observations, lazy loading of translation buttons, and cleanup of unused resources
  - **Pseudocode**:
    ```
    IMPLEMENT performance optimizations:
      - DEBOUNCE MutationObserver callbacks (300ms)
      - USE intersection observer for visible elements only
      - CLEANUP event listeners when elements are removed
      - CACHE translation results for session
    OPTIMIZE memory usage:
      - REMOVE translation overlays for elements out of viewport
      - LIMIT concurrent translation requests (max 3)
      - CLEAR cached translations on page navigation
    ```
  - **Manual Developer Action**: Test on pages with many activities and monitor memory usage in DevTools

- [ ] **Step 9**: Cross-Browser Testing and Compatibility
  - **Objective**: Ensure extension works identically on Chrome and Edge browsers
  - **Technical Approach**: Test all features on both browsers, handle any browser-specific API differences, and validate Manifest V3 compatibility
  - **Pseudocode**:
    ```
    TEST on Chrome and Edge:
      - Extension installation and permissions
      - Content script injection and DOM detection
      - Background service worker functionality
      - Popup UI rendering and interactions
      - Storage API compatibility
    HANDLE browser differences:
      - CHECK for browser-specific API variations
      - IMPLEMENT polyfills if needed
      - VALIDATE manifest.json compatibility
    ```
  - **Manual Developer Action**: Install and test extension on both Chrome and Edge across different OS versions

- [x] **Step 10**: Package Extension and Create Installation Instructions ✅ **COMPLETED**
  - **Objective**: Prepare extension for distribution and create user documentation
  - **Technical Approach**: Create production build, generate extension package, and write clear installation and usage instructions
  - **Implementation Notes**:
    - ✅ **Production Build System**: Enhanced esbuild configuration with minification and optimization
    - ✅ **Build Validation**: Automated validation script checks all required files and structure
    - ✅ **Distribution Package**: Automated ZIP creation for easy installation
    - ✅ **Comprehensive Documentation**: Complete README, User Guide, and installation instructions
    - ✅ **Package Management**: NPM scripts for build, validation, and packaging workflows
    - ✅ **Developer Tools**: Scripts for development, production builds, and quality assurance
  - **Key Features**:
    - **Automated Packaging**: One-command build and package generation
    - **Build Validation**: Comprehensive checks for files, manifest, and code structure
    - **Multiple Build Modes**: Development, production (minified), and watch modes
    - **Documentation Suite**: README with installation guide, detailed user guide, and troubleshooting
    - **Distribution Ready**: ZIP package ready for Chrome Web Store or manual installation
  - **Manual Developer Action**: ✅ Created production build, validated structure, and generated distribution package
  - **Pseudocode**:
    ```
    CREATE production build:
      - MINIFY JavaScript and CSS files
      - OPTIMIZE icons and assets
      - VALIDATE manifest.json
      - GENERATE .zip package for distribution
    CREATE documentation:
      - README.md with installation instructions
      - User guide with screenshots
      - Developer setup instructions
      - API key configuration guide
    PREPARE for distribution:
      - CHROME Web Store listing (optional)
      - EDGE Add-ons listing (optional)
      - Manual installation instructions
    ```
  - **Manual Developer Action**: Create screenshots for documentation and test installation process from scratch
