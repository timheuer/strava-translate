# Strava Activity Translator

A professional Chrome/Edge browser extension that adds instant translation capabilities to Strava activity titles and descriptions. Translate content with a single click while browsing your activity feed or viewing individual activities.

## ✨ Features

- **One-Click Translation**: Translate activity titles and descriptions instantly
- **Smart Language Detection**: Advanced language recognition using Franc-min library
- **20+ Supported Languages**: Translate to English, Spanish, French, German, Italian, Portuguese, Dutch, Swedish, Norwegian, Danish, Finnish, Russian, Polish, Czech, Hungarian, Turkish, Japanese, Korean, Chinese, Arabic, and more
- **Toggle Functionality**: Click once to translate, click again to show original text
- **Visual State Indicators**: Clear visual feedback showing translation status with professional SVG icons
- **Seamless Integration**: Clean, icon-only buttons that blend perfectly with Strava's design
- **Dual Translation Services**: Uses MyMemory API with LibreTranslate fallback for maximum reliability
- **Intelligent Caching**: 5-minute cache reduces API calls and improves performance
- **Privacy Focused**: Only translates when you click - no automatic data collection or tracking
- **Comprehensive State Management**: Professional state machine with proper error handling and recovery

## 🚀 Installation

### Method 1: Manual Installation (Recommended)

1. **Download the Extension**
   - Download the latest release from [Releases](../../releases)
   - Or clone this repository: `git clone https://github.com/timheuer/strava-translate.git`

2. **Build the Extension** (if cloning from source)

   ```bash
   cd strava-translate
   npm install
   npm run build
   ```

3. **Install in Chrome/Edge**
   - Open Chrome or Edge browser
   - Navigate to `chrome://extensions/` (Chrome) or `edge://extensions/` (Edge)
   - Enable "Developer mode" (toggle in top-right corner)
   - Click "Load unpacked"
   - Select the `dist` folder from the extension files
   - The extension should now appear in your extensions list

4. **Verify Installation**
   - Visit any Strava activity page or your activity feed
   - Look for small circular translation buttons next to activity titles and descriptions
   - Click the extension icon in your browser toolbar to access settings

### Method 2: Chrome Web Store (Future)
*Extension will be available on Chrome Web Store and Edge Add-ons store in the future*

## 📖 Usage Guide

### Basic Translation

1. **Visit Strava Pages**
   - Activity feed (main timeline)
   - Individual activity pages
   - Profile activity lists
   - Training log pages

2. **Find Translation Buttons**
   - Look for small orange circular buttons with globe icons
   - Buttons appear next to activity titles and descriptions
   - Hover over content to see buttons more clearly

3. **Translate Content**
   - **Click once**: Translates text to your preferred language (button turns green)
   - **Click again**: Restores original text (button returns to orange)
   - **Visual feedback**: Button icons change to indicate current state

### Settings Configuration

1. **Open Settings**: Click the extension icon in your browser toolbar
2. **Configure Options**:
   - **Enable Translation**: Main on/off switch for the entire extension
   - **Target Language**: Choose from 20+ supported languages (default: English)
3. **Save Settings**: Click "Save Settings" to apply changes
4. **Reset**: Use "Reset to Default" to restore original settings

### Extension Status

The popup shows real-time status information:
- **Green dot**: Extension ready and working on Strava
- **Yellow dot**: Partial functionality or warnings
- **Red dot**: Service issues or extension disabled
- **Translation count**: Number of cached translations

## Translation Service

Currently uses MyMemory API (free translation service). 

## License

MIT License - see LICENSE file for details

## Privacy

This extension:
- Only accesses Strava.com pages
- Sends text to translation APIs for processing
- Stores user preferences locally in browser
- Does not collect or transmit personal information beyond translation requests