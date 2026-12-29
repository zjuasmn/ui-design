const puppeteer = require('puppeteer-core');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { findChrome } = require('./browser');

const CHROME = findChrome();
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'oms-dashboard', 'screenshots');
const PAGE = '/oms-dashboard/index.html';
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
console.log(`浏览器: ${CHROME}`);
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

function serve() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const pathname = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      const file = path.join(ROOT, pathname);
      if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        res.writeHead(404);
        res.end('not found');
        return;
      }
      res.writeHead(200, {
        'Content-Type': MIME[path.extname(file)] || 'application/octet-stream',
        'Cache-Control': 'no-store',
      });
      fs.createReadStream(file).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

const DESKTOP = { width: 1600, height: 1080, deviceScaleFactor: 1 };
const TABLET = { width: 1024, height: 768, deviceScaleFactor: 1 };
const PORTRAIT = { width: 768, height: 1024, deviceScaleFactor: 1 };
const MOBILE = { width: 390, height: 844, deviceScaleFactor: 1 };

const shots = [
  { name: '01-overview-light.png', query: '', viewport: DESKTOP },
  { name: '02-overview-full.png', query: '', viewport: DESKTOP, fullPage: true },
  { name: '03-overview-dark.png', query: '?theme=dark', viewport: DESKTOP, fullPage: true },
  { name: '04-prep-topics.png', query: '?step=topics', viewport: DESKTOP },
  { name: '05-process-monitor.png', query: '?dialog=process', viewport: DESKTOP },
  { name: '06-entry-qr.png', query: '?dialog=qr-proctor', viewport: DESKTOP },
  { name: '07-overview-1024.png', query: '', viewport: TABLET },
  { name: '08-overview-768.png', query: '', viewport: PORTRAIT, fullPage: true },
  { name: '09-mobile-light.png', query: '', viewport: MOBILE, fullPage: true },
  { name: '10-mobile-dark.png', query: '?theme=dark', viewport: MOBILE, fullPage: true },
];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = await serve();
  const base = `http://127.0.0.1:${server.address().port}${PAGE}`;
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--no-sandbox', '--disable-gpu', '--force-color-profile=srgb'],
    defaultViewport: DESKTOP,
  });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  for (const shot of shots) {
    await page.setViewport(shot.viewport);
    await page.goto(base + shot.query, { waitUntil: 'networkidle0' });
    await page.evaluate(() => document.fonts.ready);
    // The stable scrollbar gutter is useful in the product, but it would make
    // the exported artboards 15px narrower than the declared viewports.
    await page.addStyleTag({ content: 'html { scrollbar-gutter: auto !important; }' });
    await delay(450);
    await page.evaluate(() => {
      for (const animation of document.getAnimations()) {
        if (animation.animationName === 'live-pulse') {
          animation.pause();
          animation.currentTime = 900;
        }
      }
    });
    await delay(120);
    await page.screenshot({ path: path.join(OUT, shot.name), fullPage: Boolean(shot.fullPage) });
    console.log(`已生成 ${shot.name}`);
  }

  if (errors.length > 0) {
    console.error('页面出现运行时错误：');
    for (const error of errors) console.error(`  ${error}`);
  }
  await browser.close();
  server.close();
  process.exitCode = errors.length ? 1 : 0;
})();
