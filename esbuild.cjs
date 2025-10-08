const esbuild = require('esbuild');
const path = require('path');
const fs = require('fs');

// Ensure dist directory exists
if (!fs.existsSync('dist')) {
  fs.mkdirSync('dist', { recursive: true });
}

// Copy static assets
function copyAssets() {
  // Copy manifest.json
  fs.copyFileSync('manifest.json', 'dist/manifest.json');
  
  // Copy popup HTML and CSS
  fs.mkdirSync('dist/src/popup', { recursive: true });
  fs.copyFileSync('src/popup/popup.html', 'dist/src/popup/popup.html');
  fs.copyFileSync('src/popup/popup.css', 'dist/src/popup/popup.css');
  
  // Copy content CSS
  fs.mkdirSync('dist/src/content', { recursive: true });
  fs.copyFileSync('src/content/content.css', 'dist/src/content/content.css');
  
  // Copy assets folder if it exists
  if (fs.existsSync('assets')) {
    fs.cpSync('assets', 'dist/assets', { recursive: true });
  }
  
  console.log('✅ Static assets copied');
}

// Build configuration
const buildConfig = {
  entryPoints: [
    'src/background/background.js',
    'src/content/content.js', 
    'src/popup/popup.js'
  ],
  bundle: true,
  outdir: 'dist/src',
  format: 'iife',
  platform: 'browser',
  target: 'chrome88',
  minify: true,
  sourcemap: false,
  define: {
    'process.env.NODE_ENV': '"production"'
  },
  external: [],
  loader: {
    '.js': 'js',
    '.ts': 'ts'
  }
};

async function build() {
  try {
    console.log('🚀 Building Strava Activity Translator...');
    
    // Copy static assets first
    copyAssets();
    
    // Build JavaScript bundles
    await esbuild.build(buildConfig);
    
    console.log('✅ Build completed successfully!');
    console.log('📦 Extension ready in ./dist folder');
    
  } catch (error) {
    console.error('❌ Build failed:', error);
    process.exit(1);
  }
}

// Handle different build modes
const isDev = process.argv.includes('--dev');
const isWatch = process.argv.includes('--watch');
const isMinify = process.argv.includes('--minify');

if (isDev) {
  buildConfig.minify = false;
  buildConfig.sourcemap = true;
  buildConfig.define['process.env.NODE_ENV'] = '"development"';
  console.log('🔧 Development build mode');
} else if (isMinify) {
  buildConfig.minify = true;
  buildConfig.sourcemap = false;
  buildConfig.define['process.env.NODE_ENV'] = '"production"';
  console.log('📦 Production build mode (minified)');
} else {
  buildConfig.minify = false;
  buildConfig.sourcemap = false;
  console.log('🏗️  Standard build mode');
}

if (isWatch) {
  buildConfig.watch = {
    onRebuild(error, result) {
      if (error) {
        console.error('❌ Watch build failed:', error);
      } else {
        copyAssets(); // Copy assets on each rebuild
        console.log('✅ Watch build succeeded');
      }
    },
  };
  console.log('👀 Watch mode enabled');
}

// Run the build
build();

module.exports = { build, copyAssets };