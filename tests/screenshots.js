const puppeteer = require('puppeteer-core');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { findChrome } = require('./browser');

const CHROME = findChrome();
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'screenshots');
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
      const file = path.join(ROOT, pathname === '/' ? 'index.html' : pathname);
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

(async () => {
  const server = await serve();
  const base = `http://127.0.0.1:${server.address().port}/index.html`;
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--no-sandbox', '--force-color-profile=srgb'],
    defaultViewport: { width: 1600, height: 1080, deviceScaleFactor: 1 },
  });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  async function nextStep(p) {
    await p.type('#examCodeInput', '0001');
    await p.click('#querySubmit');
    await delay(900);
  }

  // Freeze the QR ripple at a representative frame for still screenshots.
  async function freezeRipple(p) {
    await p.evaluate(() => {
      for (const animation of document.getAnimations()) {
        if (animation.animationName === 'qrRipple') {
          animation.pause();
          animation.currentTime = 900;
        } else if (animation.animationName === 'qrHalo') {
          animation.pause();
          animation.currentTime = 2800;
        } else if (animation.animationName === 'qrShimmer') {
          animation.pause();
          animation.currentTime = 1200;
        }
      }
    });
    await delay(120);
  }

  function withBoot(query) {
    if (/(?:^|&)boot=/.test(query)) return query;
    return query ? `${query}&boot=ready` : 'boot=ready';
  }

  const shots = [
    { name: '00-loading.png', query: 'boot=loading' },
    { name: '01-scan-login.png', query: '' },
    { name: '02-password-login.png', query: 'tab=password' },
    { name: '03-one-click-bound.png', query: 'tab=oneclick' },
    { name: '04-one-click-empty.png', query: 'tab=oneclick&seats=none' },
    { name: '05-exam-query.png', query: 'tab=exam&apply=client' },
    { name: '06-exam-code.png', query: 'tab=exam&apply=client', action: nextStep },
    {
      name: '07-wechat-qr.png',
      query: '',
      action: async (p) => {
        await p.click('#miniQrButton');
        await delay(500);
      },
    },
    { name: '08-dark.png', query: 'theme=dark' },
    { name: '09-window-1024.png', query: '', viewport: { width: 1024, height: 768, deviceScaleFactor: 1 } },
    { name: '10-one-click-scroll.png', query: 'tab=oneclick&seats=many' },
    { name: '11-apply-mobile.png', query: 'tab=exam' },
    {
      name: '12-exam-notice.png',
      query: 'tab=exam&apply=client',
      action: async (p) => {
        await nextStep(p);
        await p.click('#examNotice summary');
        await delay(600);
      },
    },
  ];

  for (const shot of shots) {
    await page.setViewport(shot.viewport || { width: 1600, height: 1080, deviceScaleFactor: 1 });
    await page.goto(base + '?' + withBoot(shot.query), { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => document.fonts.ready);
    await delay(1100);
    if (shot.action) await shot.action(page);
    await delay(500);
    await freezeRipple(page);
    await page.screenshot({ path: path.join(OUT, shot.name) });
    console.log('saved', shot.name);
  }

  console.log('page errors:', errors);
  await browser.close();
  server.close();
})();
