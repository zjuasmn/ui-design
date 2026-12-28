const fs = require('fs');
const os = require('os');
const path = require('path');

function isExecutable(file) {
  try {
    if (!fs.statSync(file).isFile()) return false;
    if (process.platform !== 'win32') fs.accessSync(file, fs.constants.X_OK);
    return true;
  } catch (error) {
    return false;
  }
}

function systemCandidates() {
  if (process.platform === 'darwin') {
    return [
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Chromium.app/Contents/MacOS/Chromium',
      '/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    ];
  }
  if (process.platform === 'win32') {
    const programFiles = process.env.PROGRAMFILES || 'C:\\Program Files';
    const programFilesX86 = process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)';
    const localAppData = process.env.LOCALAPPDATA || '';
    return [
      path.join(programFiles, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(programFilesX86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      localAppData && path.join(localAppData, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(programFiles, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      path.join(programFilesX86, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    ].filter(Boolean);
  }
  return [
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/snap/bin/chromium',
  ];
}

function puppeteerCacheCandidates() {
  const roots = [
    process.env.PUPPETEER_CACHE_DIR,
    path.join(os.homedir(), '.cache', 'puppeteer', 'chrome'),
    path.join(os.homedir(), '.cache', 'puppeteer', 'chrome-headless-shell'),
    path.join(os.homedir(), 'Library', 'Caches', 'puppeteer', 'chrome'),
    path.join(os.homedir(), 'Library', 'Caches', 'puppeteer', 'chrome-headless-shell'),
  ].filter(Boolean);
  const candidates = [];

  for (const root of roots) {
    if (!fs.existsSync(root)) continue;
    let versions = [];
    try {
      versions = fs.readdirSync(root);
    } catch (error) {
      continue;
    }
    for (const version of versions) {
      const versionDir = path.join(root, version);
      let dirs = [versionDir];
      try {
        for (const entry of fs.readdirSync(versionDir, { withFileTypes: true })) {
          if (entry.isDirectory()) dirs.push(path.join(versionDir, entry.name));
        }
      } catch (error) {
        continue;
      }
      for (const dir of dirs) {
        candidates.push(
          path.join(dir, 'Google Chrome for Testing.app', 'Contents', 'MacOS', 'Google Chrome for Testing'),
          path.join(dir, 'Google Chrome.app', 'Contents', 'MacOS', 'Google Chrome'),
          path.join(dir, 'chrome-mac-arm64', 'Google Chrome for Testing.app', 'Contents', 'MacOS', 'Google Chrome for Testing'),
          path.join(dir, 'chrome-mac-x64', 'Google Chrome for Testing.app', 'Contents', 'MacOS', 'Google Chrome for Testing'),
          path.join(dir, 'chrome-mac', 'Chromium.app', 'Contents', 'MacOS', 'Chromium'),
          path.join(dir, 'chrome-linux64', 'chrome'),
          path.join(dir, 'chrome-linux', 'chrome'),
          path.join(dir, 'chrome-win64', 'chrome.exe'),
          path.join(dir, 'chrome-win', 'chrome.exe'),
          path.join(dir, 'chrome-headless-shell-mac-arm64', 'chrome-headless-shell'),
          path.join(dir, 'chrome-headless-shell-mac-x64', 'chrome-headless-shell'),
          path.join(dir, 'chrome-headless-shell-linux64', 'chrome-headless-shell'),
          path.join(dir, 'chrome-headless-shell-win64', 'chrome-headless-shell.exe'),
        );
      }
    }
  }
  return candidates;
}

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    process.env.PUPPETEER_EXECUTABLE_PATH,
    ...systemCandidates(),
    ...puppeteerCacheCandidates(),
  ].filter(Boolean);
  const found = candidates.find(isExecutable);
  if (!found) {
    throw new Error(
      '找不到可用的 Chrome / Chromium。请安装 Google Chrome，或通过环境变量 CHROME_PATH 指定浏览器可执行文件，例如：\n' +
        'CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" npm test'
    );
  }
  return found;
}

module.exports = { findChrome };
