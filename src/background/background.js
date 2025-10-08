// Background Service Worker - Handles translation API calls and extension state
// Manifest V3 service worker for Strava Activity Translator

import { franc } from 'franc-min';
import iso6393To1 from 'iso-639-3-to-1';

// Enhanced translation service configuration
const TRANSLATION_CONFIG = {
  // Multiple API endpoints for fallback support
  APIs: {
    MYMEMORY: {
      url: 'https://api.mymemory.translated.net/get',
      maxLength: 500,
      rateLimit: 1000,
      priority: 1
    },
    LIBRETRANSLATE: {
      url: 'https://translate.argosopentech.com/translate', // Alternative public instance with better CORS support
      maxLength: 5000,
      rateLimit: 2000,
      priority: 2
    }
  },
  MAX_TEXT_LENGTH: 500,
  RATE_LIMIT_DELAY: 1000,
  MAX_CONCURRENT_REQUESTS: 3,
  TIMEOUT_MS: 10000, // 10 second timeout
  RETRY_ATTEMPTS: 2,
  CACHE_DURATION: 300000 // 5 minutes cache
};

// Store for managing translation requests and caching
let activeRequests = new Set();
let lastRequestTime = 0;
let translationCache = new Map();
let apiHealthStatus = new Map();

// Initialize API health status
Object.keys(TRANSLATION_CONFIG.APIs).forEach(api => {
  apiHealthStatus.set(api, { healthy: true, lastError: null, errorCount: 0 });
});

// Default user preferences - English as default target
const DEFAULT_PREFERENCES = {
  targetLanguage: 'en', // Default to English
  enabled: true
};

// Language codes mapping
const SUPPORTED_LANGUAGES = {
  'en': 'English',
  'es': 'Spanish',
  'fr': 'French',
  'de': 'German',
  'it': 'Italian',
  'pt': 'Portuguese',
  'nl': 'Dutch',
  'ru': 'Russian',
  'ja': 'Japanese',
  'ko': 'Korean',
  'zh': 'Chinese',
  'ar': 'Arabic'
};

// Initialize extension on install
chrome.runtime.onInstalled.addListener(async () => {
  console.log('Strava Activity Translator installed');
  
  // Set default preferences
  await chrome.storage.sync.set(DEFAULT_PREFERENCES);
});

// Handle messages from content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('Background received message:', request.action);
  
  switch (request.action) {
    case 'translate':
      handleTranslationRequest(request, sendResponse);
      return true; // Keep message channel open for async response
      
    case 'getPreferences':
      handleGetPreferences(sendResponse);
      return true;
      
    case 'setPreferences':
      handleSetPreferences(request.preferences, sendResponse);
      return true;
      
    default:
      sendResponse({ error: 'Unknown action' });
  }
});

// Enhanced translation request handler with caching and fallbacks
async function handleTranslationRequest(request, sendResponse) {
  try {
    // Always default to English for target language
    const { text, targetLanguage = 'en' } = request;
    
    // Ensure target language is always valid (fallback to English)
    const validTargetLang = targetLanguage && SUPPORTED_LANGUAGES[targetLanguage] ? targetLanguage : 'en';
    
    // Validate input
    if (!text || text.trim().length === 0) {
      sendResponse({ error: 'Empty text provided' });
      return;
    }
    
    const cleanText = text.trim();
    if (cleanText.length > TRANSLATION_CONFIG.MAX_TEXT_LENGTH) {
      sendResponse({ error: `Text too long (max ${TRANSLATION_CONFIG.MAX_TEXT_LENGTH} characters)` });
      return;
    }
    
    // Check cache first using validated target language
    const cacheKey = `${cleanText}:${validTargetLang}`;
    const cachedResult = getCachedTranslation(cacheKey);
    if (cachedResult) {
      console.log('Returning cached translation');
      sendResponse(cachedResult);
      return;
    }
    
    // Check rate limiting
    const now = Date.now();
    if (now - lastRequestTime < TRANSLATION_CONFIG.RATE_LIMIT_DELAY) {
      sendResponse({ 
        error: 'Please wait before making another translation request',
        retryAfter: TRANSLATION_CONFIG.RATE_LIMIT_DELAY - (now - lastRequestTime)
      });
      return;
    }
    
    // Check concurrent request limit
    if (activeRequests.size >= TRANSLATION_CONFIG.MAX_CONCURRENT_REQUESTS) {
      sendResponse({ error: 'Too many concurrent translation requests. Please try again.' });
      return;
    }
    
    const requestId = generateRequestId();
    activeRequests.add(requestId);
    lastRequestTime = now;
    
    try {
      // Perform translation with fallback APIs using validated target language
      const result = await translateTextWithFallback(cleanText, validTargetLang);
      
      // Cache successful result
      if (result && !result.error) {
        cacheTranslation(cacheKey, result);
      }
      
      sendResponse(result);
    } finally {
      activeRequests.delete(requestId);
    }
    
  } catch (error) {
    console.error('Translation request error:', error);
    sendResponse({ 
      error: 'Translation service temporarily unavailable',
      details: error.message
    });
  }
}

// Enhanced translation with multiple API support and fallbacks
async function translateTextWithFallback(text, targetLang) {
  // Quick check: if text is likely already in target language, skip translation
  if (isLikelyInTargetLanguage(text, targetLang)) {
    return {
      translatedText: text,
      sourceLang: targetLang,
      isOriginal: true,
      confidence: 0.9,
      note: 'Text appears to already be in target language'
    };
  }
  
  const apis = Object.entries(TRANSLATION_CONFIG.APIs)
    .sort(([,a], [,b]) => a.priority - b.priority)
    .filter(([name]) => apiHealthStatus.get(name).healthy);
  
  let lastError = null;
  
  for (const [apiName, apiConfig] of apis) {
    try {
      console.log(`Attempting translation with ${apiName}`);
      const result = await translateWithAPI(text, targetLang, apiName, apiConfig);
      
      // Mark API as healthy on success
      updateAPIHealth(apiName, true);
      
      return {
        ...result,
        apiUsed: apiName,
        timestamp: Date.now()
      };
      
    } catch (error) {
      console.warn(`${apiName} translation failed:`, error.message);
      lastError = error;
      
      // Mark API as unhealthy on repeated failures
      updateAPIHealth(apiName, false, error);
      
      // Continue to next API
      continue;
    }
  }
  
  // All APIs failed - provide helpful error message
  console.error('All translation APIs failed:', lastError);
  
  return {
    error: 'Translation services temporarily unavailable',
    details: lastError?.message || 'All translation services failed',
    suggestedAction: 'The translation service may be experiencing issues. Please try again in a few moments.',
    fallbackSuggestion: 'You can try refreshing the page and attempting the translation again.'
  };
}

// Translate using specific API
async function translateWithAPI(text, targetLang, apiName, apiConfig) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TRANSLATION_CONFIG.TIMEOUT_MS);
  
  try {
    let response, data;
    
    if (apiName === 'MYMEMORY') {
      // MyMemory doesn't support 'auto' - try common source languages
      const commonLanguagePairs = [
        `es|${targetLang}`, // Spanish
        `fr|${targetLang}`, // French
        `de|${targetLang}`, // German
        `it|${targetLang}`, // Italian
        `pt|${targetLang}`, // Portuguese
        `nl|${targetLang}`, // Dutch
        `sv|${targetLang}`, // Swedish
        `da|${targetLang}`, // Danish
        `no|${targetLang}`, // Norwegian
        `fi|${targetLang}`, // Finnish
        `ru|${targetLang}`, // Russian
        `ja|${targetLang}`, // Japanese
        `ko|${targetLang}`, // Korean
        `zh|${targetLang}`, // Chinese
        `en|${targetLang}`, // English (in case target is different)
      ].filter(pair => !pair.endsWith(`|${pair.split('|')[0]}`)); // Remove same-language pairs
      
      let bestResult = null;
      let lastApiError = null;
      
      // Try to detect most likely source language first using franc-min
      const likelySourceLang = detectLanguage(text);
      const prioritizedPairs = commonLanguagePairs.sort((a, b) => {
        const aLang = a.split('|')[0];
        const bLang = b.split('|')[0];
        if (aLang === likelySourceLang) return -1;
        if (bLang === likelySourceLang) return 1;
        return 0;
      });
      
      console.log(`Detected likely source language: ${likelySourceLang}, trying pairs in order:`, prioritizedPairs);
      
      // Try different source languages to find the best match
      for (const langPair of prioritizedPairs) {
        try {
          const url = `${apiConfig.url}?q=${encodeURIComponent(text)}&langpair=${langPair}`;
          
          response = await fetch(url, { 
            signal: controller.signal,
            headers: {
              'Accept': 'application/json'
            }
          });
          
          if (!response.ok) {
            continue; // Try next language pair
          }
          
          data = await response.json();
          
          if (data.responseStatus === 200 && data.responseData && data.responseData.translatedText) {
            const translatedText = data.responseData.translatedText;
            const confidence = data.responseData.match || 0;
            
            // If we got a good translation (high confidence or very different from original)
            if (confidence > 0.5 || translatedText !== text) {
              return {
                translatedText,
                sourceLang: langPair.split('|')[0],
                isOriginal: translatedText === text,
                confidence: confidence
              };
            }
            
            // Keep track of the best result in case no high-confidence match is found
            if (!bestResult || confidence > bestResult.confidence) {
              bestResult = {
                translatedText,
                sourceLang: langPair.split('|')[0],
                isOriginal: translatedText === text,
                confidence: confidence
              };
            }
          }
          
        } catch (fetchError) {
          lastApiError = fetchError;
          continue; // Try next language pair
        }
      }
      
      // Return best result if we found any translation
      if (bestResult) {
        return bestResult;
      }
      
      // All language pairs failed
      if (lastApiError) {
        if (lastApiError.name === 'AbortError') {
          throw new Error('MyMemory request timed out');
        }
        if (lastApiError.name === 'TypeError') {
          throw new Error('MyMemory service unavailable (network error)');
        }
      }
      
      throw new Error('MyMemory could not translate text (no matching language pairs)');
      
    } else if (apiName === 'LIBRETRANSLATE') {
      try {
        response = await fetch(apiConfig.url, {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: JSON.stringify({
            q: text,
            source: 'auto',
            target: targetLang,
            format: 'text'
          }),
          signal: controller.signal
        });
        
        if (!response.ok) {
          throw new Error(`LibreTranslate API error: ${response.status} ${response.statusText}`);
        }
        
        data = await response.json();
        
        if (data.error) {
          throw new Error(`LibreTranslate error: ${data.error}`);
        }
        
        return {
          translatedText: data.translatedText,
          sourceLang: data.detectedLanguage?.language || 'auto',
          isOriginal: data.translatedText === text,
          confidence: data.detectedLanguage?.confidence || 0
        };
        
      } catch (fetchError) {
        // Handle CORS and network errors specifically
        if (fetchError.name === 'TypeError' || fetchError.message.includes('CORS') || fetchError.message.includes('fetch')) {
          throw new Error('LibreTranslate service unavailable (CORS/Network error)');
        }
        throw fetchError;
      }
    }
    
    throw new Error(`Unknown API: ${apiName}`);
    
  } finally {
    clearTimeout(timeoutId);
  }
}

// Extract source language from API response
function extractSourceLanguageFromAPI(apiData) {
  // MyMemory API doesn't always return source language clearly
  // For now, return 'auto' - we can enhance this later
  return 'auto';
}

// Handle get preferences request
async function handleGetPreferences(sendResponse) {
  try {
    // Get stored values, fallback to defaults for missing keys
    const stored = await chrome.storage.sync.get(DEFAULT_PREFERENCES);
    
    // Merge with defaults to ensure all required keys exist
    const preferences = { ...DEFAULT_PREFERENCES, ...stored };
    
    console.log('Background: Retrieved preferences:', preferences);
    console.log('Background: Stored values from chrome.storage:', stored);
    
    sendResponse({ preferences });
  } catch (error) {
    console.error('Error getting preferences:', error);
    sendResponse({ error: 'Failed to load preferences' });
  }
}

// Handle set preferences request
async function handleSetPreferences(newPreferences, sendResponse) {
  try {
    console.log('Background: Saving preferences:', newPreferences);
    
    // Validate preferences before saving
    const validPreferences = {
      targetLanguage: newPreferences.targetLanguage || DEFAULT_PREFERENCES.targetLanguage,
      enabled: newPreferences.enabled !== undefined ? newPreferences.enabled : DEFAULT_PREFERENCES.enabled
    };
    
    await chrome.storage.sync.set(validPreferences);
    
    // Verify the save was successful
    const verification = await chrome.storage.sync.get(Object.keys(validPreferences));
    console.log('Background: Verified saved preferences:', verification);
    
    sendResponse({ success: true });
    
    // Notify all content scripts about preference changes
    notifyContentScriptsOfPreferenceChange(validPreferences);
    
  } catch (error) {
    console.error('Error saving preferences:', error);
    sendResponse({ error: 'Failed to save preferences' });
  }
}

// Notify content scripts of preference changes
async function notifyContentScriptsOfPreferenceChange(preferences) {
  try {
    const tabs = await chrome.tabs.query({ url: '*://*.strava.com/*' });
    
    for (const tab of tabs) {
      chrome.tabs.sendMessage(tab.id, {
        action: 'preferencesChanged',
        preferences: preferences
      }).catch(() => {
        // Ignore errors if content script not loaded
      });
    }
  } catch (error) {
    console.error('Error notifying content scripts:', error);
  }
}

// Cache management functions
function getCachedTranslation(cacheKey) {
  const cached = translationCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < TRANSLATION_CONFIG.CACHE_DURATION) {
    return cached.result;
  }
  if (cached) {
    translationCache.delete(cacheKey); // Remove expired cache
  }
  return null;
}

function cacheTranslation(cacheKey, result) {
  // Limit cache size to prevent memory issues
  if (translationCache.size > 100) {
    const oldestKey = translationCache.keys().next().value;
    translationCache.delete(oldestKey);
  }
  
  translationCache.set(cacheKey, {
    result,
    timestamp: Date.now()
  });
}

// API health management
function updateAPIHealth(apiName, isHealthy, error = null) {
  const status = apiHealthStatus.get(apiName);
  if (isHealthy) {
    status.healthy = true;
    status.errorCount = 0;
    status.lastError = null;
  } else {
    status.errorCount++;
    status.lastError = error?.message || 'Unknown error';
    
    // Mark as unhealthy after 3 consecutive failures
    if (status.errorCount >= 3) {
      status.healthy = false;
      console.warn(`Marking ${apiName} as unhealthy after ${status.errorCount} failures`);
      
      // Re-enable after 5 minutes
      setTimeout(() => {
        status.healthy = true;
        status.errorCount = 0;
        console.log(`Re-enabling ${apiName} after cooldown`);
      }, 300000);
    }
  }
}



// Generate unique request ID
function generateRequestId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// Enhanced language detection using franc-min with French pattern override
function detectLanguage(text) {
  if (!text || typeof text !== 'string' || text.trim().length < 3) {
    return 'und'; // Undetermined
  }

  const lowerText = text.toLowerCase();

  // French pattern override for short text (common misdetection as Italian)
  const frenchIndicators = [
    // Distinctive French words that are unlikely to be Italian
    /\b(alors|ça|c'est|première|français|je|tu|nous|vous|ils|elles)\b/,
    // French contractions and apostrophes
    /\bc'est\b|qu'|d'|l'|j'|n'|s'/,
    // French-specific character patterns
    /ç|à|é|è|ê|ë|ù|û|ü|î|ï|ô|ö/
  ];
  
  // Check for strong French indicators
  const hasFrenchIndicators = frenchIndicators.some(pattern => pattern.test(lowerText));
  
  try {
    const detected3 = franc(text);
    
    // Handle common mappings manually since iso-639-3-to-1 might not have all
    const commonMappings = {
      'fra': 'fr', 'eng': 'en', 'spa': 'es', 'deu': 'de', 'ita': 'it',
      'por': 'pt', 'nld': 'nl', 'swe': 'sv', 'dan': 'da', 'nor': 'no',
      'fin': 'fi', 'rus': 'ru', 'jpn': 'ja', 'kor': 'ko', 'zho': 'zh',
      'ara': 'ar', 'tur': 'tr', 'pol': 'pl', 'ces': 'cs', 'hun': 'hu'
    };
    
    const detectedLang = commonMappings[detected3] || iso6393To1[detected3] || detected3;
    
    // Override Italian detection with French if we have strong French indicators
    if (detectedLang === 'it' && hasFrenchIndicators) {
      console.log(`Overriding Italian detection with French due to indicators in: "${text}"`);
      return 'fr';
    }
    
    return detectedLang;
  } catch (error) {
    console.warn('Language detection failed:', error);
    
    // Fallback: if we have French indicators, assume French
    if (hasFrenchIndicators) {
      return 'fr';
    }
    
    return 'und';
  }
}

function isLikelyInTargetLanguage(text, targetLang = 'en') {
  if (!text || typeof text !== 'string' || text.trim().length < 3) {
    return true; // Conservative - assume already in target language
  }

  const detected = detectLanguage(text);
  
  // If we couldn't determine the language, be conservative
  if (detected === 'und') {
    return targetLang === 'en'; // Assume short English text if undetermined
  }

  return detected === targetLang;
}

// Additional message handlers
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getSupportedLanguages') {
    sendResponse({ languages: SUPPORTED_LANGUAGES });
    return;
  }
  
  if (request.action === 'getAPIStatus') {
    const status = {};
    for (const [apiName, health] of apiHealthStatus) {
      status[apiName] = {
        healthy: health.healthy,
        errorCount: health.errorCount,
        lastError: health.lastError
      };
    }
    sendResponse({ 
      apiStatus: status,
      cacheSize: translationCache.size,
      activeRequests: activeRequests.size
    });
    return;
  }
  
  if (request.action === 'clearCache') {
    translationCache.clear();
    sendResponse({ success: true, message: 'Translation cache cleared' });
    return;
  }
});