# Strava Activity Translator - User Guide

## Quick Start

### 1. Installation
- Download and install the extension following the [Installation Guide](../README.md#installation)
- The extension icon will appear in your browser toolbar

### 2. First Use
- Visit strava.com and log into your account
- Navigate to your activity feed or any activity page
- Look for small orange circular buttons next to activity titles and descriptions

### 3. Basic Translation
- Click any translation button to translate that text
- The button turns green after translation
- Click the green button to restore original text

## Detailed Features

### Translation Buttons

**Button Appearance:**
- **Orange with Globe Icon** (🌐): Ready to translate
- **Orange with Loading Spinner**: Translation in progress
- **Green with Back Arrow**: Showing translated text, click to restore original
- **Red with Warning**: Translation failed, click to retry

**Button Locations:**
- Next to activity titles in your feed
- Next to activity descriptions
- On individual activity detail pages
- In profile activity lists

### Supported Content

**What Gets Translated:**
- Activity titles (running, cycling, swimming activities, etc.)
- Activity descriptions and notes
- User-generated text content

**What Doesn't Get Translated:**
- Athlete names
- Statistics (distance, time, elevation)
- UI elements and labels
- Comments (not currently supported)

### Language Support

**Target Languages (20+):**
- English, Spanish, French, German, Italian
- Portuguese, Dutch, Russian, Swedish, Danish
- Norwegian, Finnish, Polish, Czech, Hungarian
- Turkish, Japanese, Korean, Chinese, Arabic

**Source Language Detection:**
The extension automatically detects the source language using advanced language recognition. Supported detection for:
- All major European languages
- Asian languages (Japanese, Korean, Chinese)
- Arabic and other languages
- Enhanced detection for short French text (common issue resolved)

## Settings and Configuration

### Extension Settings

**Access Settings:**
1. Click the extension icon in your browser toolbar
2. The settings popup will open

**Available Settings:**
- **Enable Translation**: Master on/off switch for the entire extension
- **Target Language**: Choose your preferred translation language from the dropdown
- **Save Settings**: Apply and save your configuration
- **Reset to Default**: Restore original settings (English, enabled)

### Extension Status

The settings popup shows real-time status information:

**Status Indicators:**
- **Green Dot**: Extension ready and working properly on Strava
- **Yellow Dot**: Partial functionality or minor issues
- **Red Dot**: Service problems or extension disabled

**Status Messages:**
- "Ready on Strava": Extension working normally
- "Not on Strava": Visit strava.com to use translation features
- "Service Issues": Translation APIs temporarily unavailable

**Additional Info:**
- Translation service health status
- Number of cached translations
- Extension version information

## Translation Services

### Primary Service: MyMemory
- Free translation API with good quality
- Supports most language pairs
- Daily usage limits apply

### Fallback Service: LibreTranslate
- Open-source translation service
- Automatically used if MyMemory is unavailable
- Provides reliable backup translations

### Caching System
- Translations are cached for 5 minutes
- Reduces API calls and improves performance
- Saves bandwidth and respects rate limits
- Cache clears automatically on page navigation

## Troubleshooting

### Common Issues

**Translation buttons not appearing:**

*Possible Causes & Solutions:*
- Extension disabled → Check settings, ensure "Enable Translation" is on
- Not on Strava page → Navigate to strava.com
- Page not fully loaded → Refresh the page
- Content already translated → Look for green buttons instead of orange

**Translation not working:**

*Possible Causes & Solutions:*
- No internet connection → Check your connection
- Translation service down → Try again later, fallback service may activate
- Rate limit reached → Wait a few minutes before trying again
- Text too short/long → Some text may not be suitable for translation

**Settings not saving:**

*Possible Causes & Solutions:*
- Browser permissions issue → Reload the extension
- Extension update pending → Restart browser
- Storage quota exceeded → Clear browser data for the extension

**Extension popup not opening:**

*Possible Causes & Solutions:*
- Extension disabled → Re-enable in browser extensions page
- Browser compatibility issue → Try refreshing or restarting browser
- Extension corrupted → Reinstall the extension

### Debug Information

**Get Debug Info:**
1. Open browser Developer Tools (F12)
2. Go to Console tab
3. Look for messages starting with "Strava Activity Translator"
4. Include relevant messages when reporting issues

**Check Extension Status:**
1. Go to `chrome://extensions/` (or `edge://extensions/`)
2. Find "Strava Activity Translator" in the list
3. Check if it's enabled and has no errors
4. Click "Details" to see permissions and version

### Getting Help

**Before Contacting Support:**
1. Try refreshing the Strava page
2. Check if the extension is enabled
3. Verify you're on a supported Strava page
4. Test with different activities/content

**When Reporting Issues:**
Please include:
- Browser version (Chrome/Edge)
- Extension version
- Steps to reproduce the problem
- Console error messages (if any)
- Screenshots showing the issue

## Privacy and Data Usage

### Data Collection
- **No personal data collection**: Extension only processes text you choose to translate
- **No tracking**: No analytics or user behavior tracking
- **Local storage only**: Preferences stored locally in your browser

### Translation Data
- **On-demand only**: Text is only sent for translation when you click a button
- **Temporary processing**: Text is processed by translation services and not stored permanently
- **API services**: Uses MyMemory and LibreTranslate APIs according to their privacy policies

### Permissions Used
- **Active tab**: To detect Strava pages and inject translation buttons
- **Storage**: To save your language preferences locally
- **Host permissions**: Only for strava.com domains

## Advanced Usage

### Keyboard Shortcuts
- **Tab**: Navigate between translation buttons
- **Enter/Space**: Activate focused translation button
- **Escape**: Close settings popup

### Performance Tips
- **Cache benefits**: Repeated translations load instantly from cache
- **Rate limiting**: Extension automatically manages API request frequency
- **Memory usage**: Extension cleans up unused resources automatically

### Browser Compatibility

**Fully Supported:**
- Google Chrome 88+
- Microsoft Edge 88+
- Chromium-based browsers

**Features:**
- Manifest V3 architecture for modern security
- Service worker background processing
- Cross-browser storage API compatibility

---

## Support and Community

- **Issues**: Report bugs on [GitHub Issues](../../issues)
- **Feature Requests**: Suggest improvements on [GitHub Discussions](../../discussions)
- **Updates**: Follow releases for new features and fixes

**Version 1.0.0** - Professional translation extension built for the Strava community