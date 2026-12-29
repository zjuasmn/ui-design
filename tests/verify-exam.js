const puppeteer = require('puppeteer-core');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { findChrome } = require('./browser');

const CHROME = findChrome();
const ROOT = path.resolve(__dirname, '..');
const AXE = require.resolve('axe-core/axe.min.js');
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

const results = [];
function check(name, pass, detail = '') {
  results.push({ name, pass: Boolean(pass), detail });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
}

(async () => {
  const server = await serve();
  const base = `http://127.0.0.1:${server.address().port}/exam.html`;
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--no-sandbox', '--disable-gpu', '--force-color-profile=srgb'],
    defaultViewport: { width: 1600, height: 1080, deviceScaleFactor: 1 },
  });
  const page = await browser.newPage();
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') pageErrors.push(message.text());
  });
  await page.evaluateOnNewDocument(fs.readFileSync(AXE, 'utf8'));

  const DESKTOP = { width: 1600, height: 1080, deviceScaleFactor: 1 };

  async function go(query = '', viewport = DESKTOP) {
    await page.setViewport(viewport);
    const url = base + (query ? `?${query}` : '');
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => document.fonts.ready);
    await delay(350);
  }

  async function view() {
    return page.evaluate(() => {
      const $ = (selector) => document.querySelector(selector);
      const active = document.activeElement;
      const proctorCard = $('#proctorCard');
      return {
        active: active ? active.id || active.tagName : '',
        title: document.title,
        appTitle: $('.app-title').textContent.trim(),
        stateText: $('#examStateText').textContent.trim(),
        windowActions: document.querySelectorAll('.window-actions .window-action').length,
        browser: {
          backDisabled: $('#navBack').disabled,
          forwardDisabled: $('#navForward').disabled,
          reloadDisabled: $('#reloadButton').disabled,
          backLabel: $('#navBack').getAttribute('aria-label'),
          refreshLabel: $('#reloadButton').getAttribute('aria-label'),
          address: $('.address-value').textContent.trim(),
          zoomLabel: $('#zoomValue').textContent.trim(),
          zoom: getComputedStyle($('#webPage')).zoom,
          endText: $('#endExamButton').textContent.trim(),
          endRole: $('#endExamButton').getAttribute('aria-haspopup'),
        },
        examContext: {
          inTitlebar: $('.titlebar').contains($('.exam-context')),
          label: $('.exam-context').getAttribute('aria-label'),
          title: $('.exam-context-title').textContent.trim(),
          account: $('.exam-context-account').textContent.replace(/\s+/g, ' ').trim(),
          seat: $('.exam-seat').textContent.replace(/\s+/g, ' ').trim(),
        },
        proctor: {
          previewLabel: $('.proctor-preview').getAttribute('aria-label'),
          seat: $('.proctor-seat').textContent.trim(),
          name: $('.proctor-name').textContent.trim(),
          cardText: proctorCard.textContent.replace(/\s+/g, ''),
          buttons: proctorCard.querySelectorAll('button').length,
          hasToggle: !!$('#proctorToggle'),
          hasPill: !!$('#proctorPill'),
          hasStatusText: proctorCard.textContent.includes('摄像头已开启'),
          hasResolution: /1280/.test(proctorCard.textContent),
          insideWebPage: $('#webPage').contains(proctorCard),
          insideStage: $('#browserStage').contains(proctorCard),
          rect: proctorCard.getBoundingClientRect().toJSON(),
        },
        pta: {
          word: $('.pta-word').textContent.trim(),
          tagline: $('.pta-tagline').textContent.trim(),
          account: $('.pta-account-copy strong').textContent.trim(),
          heading: $('.pta-heading h1').textContent.trim(),
          sub: $('.pta-heading p').textContent.trim(),
          cardTitle: $('.exam-set-body h2').textContent.trim(),
          cardTime: $('.exam-set-time').textContent.trim(),
          cardTag: $('.exam-set-card').tagName,
          cardRole: $('.exam-set-card').getAttribute('role'),
        },
        web: {
          role: $('#webViewport').getAttribute('role'),
          label: $('#webViewport').getAttribute('aria-label'),
          tabIndex: $('#webViewport').tabIndex,
          insideExamWindow: $('#examWindow').contains($('#webViewport')),
        },
        footer: {
          server: $('.server-status').textContent.replace(/\s+/g, ' ').trim(),
          hasCameraStatus: !!$('#cameraStatus'),
          bodyHasCameraOn: document.body.textContent.includes('摄像头已开启'),
          helpHref: $('#helpLink').getAttribute('href'),
          helpTarget: $('#helpLink').getAttribute('target'),
          helpRel: $('#helpLink').getAttribute('rel'),
          helpText: $('#helpLink').textContent.replace(/\s+/g, ' ').trim(),
          language: $('#languageSelect') ? $('#languageSelect').value : '',
          hasLoginMiniQr: !!$('#miniQrButton'),
          qrButton: {
            exists: !!$('#clientQrButton'),
            lastInActions: document.querySelector('.status-actions').lastElementChild === $('#examQr'),
            label: $('#clientQrButton') ? $('#clientQrButton').getAttribute('aria-label') : '',
          },
        },
        dialog: {
          open: $('#endDialog').open,
          title: $('#endDialogTitle').textContent.trim(),
          desc: $('#endDialogDesc').textContent.trim(),
          labelledby: $('#endDialog').getAttribute('aria-labelledby'),
          describedby: $('#endDialog').getAttribute('aria-describedby'),
        },
        ended: {
          visible: !$('#endedView').hidden,
          chromeHidden: $('#browserChrome').hidden,
          stageHidden: $('#browserStage').hidden,
          heading: $('#endedTitle').textContent.trim(),
          link: $('.ended-link').getAttribute('href'),
          returned: $('.ended-link').textContent.trim(),
        },
        windowLabel: $('#examWindow').getAttribute('aria-label'),
        url: window.location.search,
        theme: document.documentElement.dataset.theme,
        iconRefsMissing: Array.from(document.querySelectorAll('use'))
          .map((use) => (use.getAttribute('href') || '').replace('#', ''))
          .filter((id) => id && !document.getElementById(id)),
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        heading: $('.pta-heading h1').getBoundingClientRect().toJSON(),
        hasLoginTabs: !!$('#loginTabs'),
      };
    });
  }

  /* ---------------- Structure & content ---------------- */
  await go();
  const initial = await view();
  check(
    '考试窗口沿用标题栏与窗口按钮，显示“考试中”状态',
    initial.appTitle === 'OMS 考试客户端' && initial.stateText === '考试中' && initial.windowActions === 3 && initial.title === 'OMS 考试客户端 · 考试中',
    JSON.stringify({ appTitle: initial.appTitle, stateText: initial.stateText, title: initial.title, actions: initial.windowActions })
  );
  check(
    '浏览器工具栏包含后退/前进/刷新、地址栏、缩放与结束考试',
    initial.browser.backDisabled &&
      initial.browser.forwardDisabled &&
      !initial.browser.reloadDisabled &&
      initial.browser.address === 'https://pta-oms.pintia.cn/exam' &&
      initial.browser.zoomLabel === '100%' &&
      initial.browser.endText === '结束考试' &&
      initial.browser.endRole === 'dialog',
    JSON.stringify(initial.browser)
  );
  check(
    '考试名、账号与座位并入标题栏展示',
    initial.examContext.inTitlebar &&
      initial.examContext.label === '当前考试信息' &&
      initial.examContext.title === '监考系统普通用户流程测试题目集' &&
      initial.examContext.account.includes('online-test-0003') &&
      initial.examContext.seat.replace(/\s+/g, '') === '座位3',
    JSON.stringify(initial.examContext)
  );
  const chromeRows = await page.evaluate(() => {
    const bar = document.querySelector('.browser-toolbar').getBoundingClientRect();
    const chrome = document.querySelector('#browserChrome').getBoundingClientRect();
    return {
      examBarExists: !!document.querySelector('.exam-bar'),
      toolbarHeight: Math.round(bar.height),
      chromeHeight: Math.round(chrome.height),
      stageTop: Math.round(document.querySelector('#browserStage').getBoundingClientRect().top),
      toolbarTop: Math.round(bar.top),
      stageHeight: Math.round(document.querySelector('#browserStage').getBoundingClientRect().height),
    };
  });
  check(
    '浏览器框架只保留一行工具栏，网页区域多出 34px',
    !chromeRows.examBarExists && chromeRows.toolbarHeight === 44 && chromeRows.chromeHeight === 44 && chromeRows.stageTop === chromeRows.toolbarTop + 44,
    JSON.stringify(chromeRows)
  );
  check(
    '摄像头浮窗始终展示，只保留预览、座位号与姓名',
    initial.proctor.buttons === 0 &&
      !initial.proctor.hasToggle &&
      !initial.proctor.hasPill &&
      initial.proctor.cardText === '3测试账号' &&
      !initial.proctor.hasStatusText &&
      !initial.proctor.hasResolution &&
      initial.proctor.previewLabel.includes('测试账号') &&
      initial.proctor.previewLabel.includes('座位号 3') &&
      initial.proctor.seat === '3' &&
      initial.proctor.name === '测试账号',
    JSON.stringify(initial.proctor)
  );
  check(
    '摄像头浮窗位于浏览器舞台层、不在内嵌网页内部',
    initial.proctor.insideStage && !initial.proctor.insideWebPage,
    JSON.stringify({ insideStage: initial.proctor.insideStage, insideWebPage: initial.proctor.insideWebPage })
  );
  check(
    '内嵌 PTA 页面展示品牌、1 场考试与示例题目集卡片',
    initial.pta.word === 'PTA' &&
      initial.pta.heading === '1 场考试' &&
      initial.pta.sub === '点击下方题目集卡片准备答题' &&
      initial.pta.cardTitle === '监考系统普通用户流程测试题目集' &&
      initial.pta.cardTime === '2026-12-28 09:00 – 11:00' &&
      initial.pta.cardTag === 'ARTICLE',
    JSON.stringify(initial.pta)
  );
  check(
    '内嵌 PTA 页面位于可聚焦的浏览器内容区域中',
    initial.web.role === 'region' && initial.web.label.includes('PTA 考试页面') && initial.web.tabIndex === 0 && initial.web.insideExamWindow,
    JSON.stringify(initial.web)
  );
  check(
    '状态栏保留服务器、帮助、语言与右下角客户端二维码入口，不再显示摄像头状态',
    initial.footer.server === '已连接到服务器' &&
      !initial.footer.hasCameraStatus &&
      !initial.footer.bodyHasCameraOn &&
      initial.footer.helpHref === 'https://oms.pintia.cn/faq' &&
      initial.footer.helpTarget === '_blank' &&
      /noopener/.test(initial.footer.helpRel) &&
      /noreferrer/.test(initial.footer.helpRel) &&
      initial.footer.helpText.includes('使用帮助') &&
      initial.footer.helpText.includes('在新窗口打开') &&
      initial.footer.language === 'zh-CN' &&
      !initial.footer.hasLoginMiniQr &&
      initial.footer.qrButton.exists &&
      initial.footer.qrButton.lastInActions &&
      initial.footer.qrButton.label === '客户端二维码' &&
      !initial.hasLoginTabs,
    JSON.stringify(initial.footer)
  );
  check('所有 SVG 图标引用均存在', initial.iconRefsMissing.length === 0, initial.iconRefsMissing.join(','));

  /* ---------------- Zoom ---------------- */
  await page.click('#zoomIn');
  await delay(120);
  const zoomedIn = await page.evaluate(() => ({
    zoom: getComputedStyle(document.querySelector('#webPage')).zoom,
    label: document.querySelector('#zoomValue').textContent.trim(),
    card: document.querySelector('#proctorCard').getBoundingClientRect().toJSON(),
  }));
  check('放大页面到 110% 并同步缩放读数', zoomedIn.zoom === '1.1' && zoomedIn.label === '110%', JSON.stringify({ zoom: zoomedIn.zoom, label: zoomedIn.label }));
  check(
    '页面缩放不改变摄像头浮窗尺寸',
    Math.abs(zoomedIn.card.width - initial.proctor.rect.width) < 0.5 && Math.abs(zoomedIn.card.height - initial.proctor.rect.height) < 0.5,
    JSON.stringify({ before: initial.proctor.rect, after: zoomedIn.card })
  );
  for (let i = 0; i < 5; i += 1) await page.click('#zoomIn');
  await delay(120);
  const zoomMax = await page.evaluate(() => ({
    label: document.querySelector('#zoomValue').textContent.trim(),
    zoom: getComputedStyle(document.querySelector('#webPage')).zoom,
    inDisabled: document.querySelector('#zoomIn').disabled,
    outDisabled: document.querySelector('#zoomOut').disabled,
  }));
  check('放大到 125% 上限后禁用放大按钮', zoomMax.label === '125%' && zoomMax.zoom === '1.25' && zoomMax.inDisabled && !zoomMax.outDisabled, JSON.stringify(zoomMax));
  for (let i = 0; i < 6; i += 1) await page.click('#zoomOut');
  await delay(120);
  const zoomMin = await page.evaluate(() => ({
    label: document.querySelector('#zoomValue').textContent.trim(),
    zoom: getComputedStyle(document.querySelector('#webPage')).zoom,
    inDisabled: document.querySelector('#zoomIn').disabled,
    outDisabled: document.querySelector('#zoomOut').disabled,
  }));
  check('缩小到 80% 下限后禁用缩小按钮', zoomMin.label === '80%' && zoomMin.zoom === '0.8' && zoomMin.outDisabled && !zoomMin.inDisabled, JSON.stringify(zoomMin));
  await page.keyboard.down('Control');
  await page.keyboard.press('0');
  await page.keyboard.up('Control');
  await delay(120);
  const zoomReset = await page.evaluate(() => ({
    label: document.querySelector('#zoomValue').textContent.trim(),
    inDisabled: document.querySelector('#zoomIn').disabled,
    outDisabled: document.querySelector('#zoomOut').disabled,
  }));
  check('Ctrl+0 将缩放恢复到 100%', zoomReset.label === '100%' && !zoomReset.inDisabled && !zoomReset.outDisabled, JSON.stringify(zoomReset));

  /* ---------------- Reload ---------------- */
  await page.click('#reloadButton');
  await delay(120);
  const reloading = await page.evaluate(() => ({
    busy: document.querySelector('#webViewport').getAttribute('aria-busy'),
    spinning: document.querySelector('#reloadButton').classList.contains('is-reloading'),
    progressHidden: document.querySelector('#webProgress').hidden,
    progressClass: document.querySelector('#webProgress').className,
    live: document.querySelector('#browserStatus').textContent.trim(),
  }));
  check(
    '刷新页面时显示加载进度、忙碌状态与屏幕阅读器提示',
    reloading.busy === 'true' && reloading.spinning && !reloading.progressHidden && /is-running/.test(reloading.progressClass) && reloading.live === '正在刷新页面…',
    JSON.stringify(reloading)
  );
  await delay(750);
  const reloaded = await page.evaluate(() => ({
    busy: document.querySelector('#webViewport').getAttribute('aria-busy'),
    spinning: document.querySelector('#reloadButton').classList.contains('is-reloading'),
    progressHidden: document.querySelector('#webProgress').hidden,
    live: document.querySelector('#browserStatus').textContent.trim(),
  }));
  check(
    '刷新完成后收起进度并播报已刷新',
    reloaded.busy === null && !reloaded.spinning && reloaded.progressHidden && reloaded.live === '页面已刷新',
    JSON.stringify(reloaded)
  );

  /* ---------------- Client QR (bottom-right, hover / keyboard) ---------------- */
  await go();
  await page.hover('#clientQrButton');
  await delay(260);
  const qrHover = await page.evaluate(() => {
    const button = document.querySelector('#clientQrButton');
    const popover = document.querySelector('#clientQrPopover');
    const image = popover.querySelector('img');
    const buttonRect = button.getBoundingClientRect();
    const popoverRect = popover.getBoundingClientRect();
    const statusbarRect = document.querySelector('.statusbar').getBoundingClientRect();
    return {
      hidden: popover.hidden,
      expanded: button.getAttribute('aria-expanded'),
      buttonLabel: button.getAttribute('aria-label'),
      popoverRole: popover.getAttribute('role'),
      popoverLabel: popover.getAttribute('aria-label'),
      title: popover.querySelector('.mini-qr-title').textContent.trim(),
      caption: popover.querySelector('.mini-qr-caption').textContent.trim(),
      closeLabel: popover.querySelector('.mini-qr-close').getAttribute('aria-label'),
      imageSrc: image.getAttribute('src'),
      imageAlt: image.getAttribute('alt'),
      imageLoaded: image.complete && image.naturalWidth > 0,
      opensAbove: popoverRect.bottom <= buttonRect.top,
      lastInActions: document.querySelector('.status-actions').lastElementChild === document.querySelector('#examQr'),
      nearRight: buttonRect.right >= statusbarRect.right - 40,
    };
  });
  check(
    '右下角客户端二维码悬停展开：浮层向上显示且二维码图片已加载',
    !qrHover.hidden &&
      qrHover.expanded === 'true' &&
      qrHover.buttonLabel === '客户端二维码' &&
      qrHover.popoverRole === 'dialog' &&
      qrHover.popoverLabel === '客户端二维码' &&
      qrHover.title === '客户端二维码' &&
      qrHover.caption.includes('监考员') &&
      qrHover.closeLabel === '关闭客户端二维码' &&
      qrHover.imageSrc.includes('qr-login-a.svg') &&
      qrHover.imageAlt === '客户端二维码' &&
      qrHover.imageLoaded &&
      qrHover.opensAbove &&
      qrHover.lastInActions &&
      qrHover.nearRight,
    JSON.stringify(qrHover)
  );
  await page.mouse.move(20, 20);
  await delay(450);
  const qrLeave = await page.evaluate(() => ({
    hidden: document.querySelector('#clientQrPopover').hidden,
    expanded: document.querySelector('#clientQrButton').getAttribute('aria-expanded'),
  }));
  check('指针移出后二维码浮层自动收起', qrLeave.hidden && qrLeave.expanded === 'false', JSON.stringify(qrLeave));
  await page.focus('#clientQrButton');
  await page.keyboard.press('Enter');
  await delay(200);
  const qrKeyboardOpen = await page.evaluate(() => ({
    hidden: document.querySelector('#clientQrPopover').hidden,
    expanded: document.querySelector('#clientQrButton').getAttribute('aria-expanded'),
  }));
  await page.keyboard.press('Escape');
  await delay(150);
  const qrKeyboardClosed = await page.evaluate(() => ({
    hidden: document.querySelector('#clientQrPopover').hidden,
    expanded: document.querySelector('#clientQrButton').getAttribute('aria-expanded'),
    active: document.activeElement.id,
  }));
  check(
    '键盘 Enter 打开二维码，Esc 收起并保留焦点',
    !qrKeyboardOpen.hidden && qrKeyboardOpen.expanded === 'true' && qrKeyboardClosed.hidden && qrKeyboardClosed.expanded === 'false' && qrKeyboardClosed.active === 'clientQrButton',
    JSON.stringify({ open: qrKeyboardOpen, closed: qrKeyboardClosed })
  );

  /* ---------------- End-exam dialog ---------------- */
  await go();
  await page.click('#endExamButton');
  await delay(220);
  const dialogOpen = await view();
  check(
    '结束考试前弹出确认框，默认焦点在“继续考试”',
    dialogOpen.dialog.open &&
      dialogOpen.dialog.title === '结束考试？' &&
      dialogOpen.dialog.desc.includes('无法继续作答') &&
      dialogOpen.dialog.labelledby === 'endDialogTitle' &&
      dialogOpen.dialog.describedby === 'endDialogDesc' &&
      dialogOpen.active === 'endCancel',
    JSON.stringify({ open: dialogOpen.dialog.open, active: dialogOpen.active, dialog: dialogOpen.dialog })
  );
  await page.keyboard.press('Escape');
  await delay(180);
  const dialogEsc = await view();
  check(
    'Esc 关闭确认框并将焦点还给“结束考试”',
    !dialogEsc.dialog.open && dialogEsc.active === 'endExamButton' && !dialogEsc.ended.visible,
    JSON.stringify({ open: dialogEsc.dialog.open, active: dialogEsc.active })
  );
  await page.click('#endExamButton');
  await delay(150);
  await page.click('#endCancel');
  await delay(180);
  const dialogCancel = await view();
  check(
    '点击“继续考试”关闭确认框并留在考试中',
    !dialogCancel.dialog.open && dialogCancel.active === 'endExamButton' && !dialogCancel.ended.visible && dialogCancel.ended.chromeHidden === false,
    JSON.stringify({ open: dialogCancel.dialog.open, active: dialogCancel.active })
  );

  /* ---------------- Ended state ---------------- */
  await page.click('#endExamButton');
  await delay(150);
  await page.click('#endConfirm');
  await delay(260);
  const ended = await view();
  check(
    '确认结束考试后进入结束态并隐藏浏览器与摄像头',
    ended.ended.visible &&
      ended.dialog.open === false &&
      ended.ended.chromeHidden &&
      ended.ended.stageHidden &&
      ended.stateText === '已结束' &&
      !ended.footer.hasCameraStatus &&
      ended.active === 'endedTitle' &&
      ended.url === '?state=ended' &&
      ended.title === 'OMS 考试客户端 · 考试已结束' &&
      ended.windowLabel.includes('考试已结束'),
    JSON.stringify({ ended: ended.ended, active: ended.active, stateText: ended.stateText, url: ended.url, title: ended.title })
  );
  check(
    '结束态提供“返回登录”入口',
    ended.ended.heading === '考试已结束' && ended.ended.link === 'index.html' && ended.ended.returned === '返回登录',
    JSON.stringify(ended.ended)
  );
  await go('state=ended');
  const directEnded = await view();
  check(
    '直接以 ?state=ended 预览结束态时浏览器与摄像头界面隐藏',
    directEnded.ended.visible && directEnded.ended.chromeHidden && directEnded.ended.stageHidden && directEnded.stateText === '已结束' && !directEnded.footer.hasCameraStatus,
    JSON.stringify({ visible: directEnded.ended.visible, chromeHidden: directEnded.ended.chromeHidden, stateText: directEnded.stateText })
  );

  /* ---------------- Always-on camera on small viewports ---------------- */
  async function layoutProbe() {
    return page.evaluate(() => {
      const rect = (selector) => document.querySelector(selector).getBoundingClientRect().toJSON();
      return {
        camera: rect('#proctorCard'),
        heading: rect('.pta-heading h1'),
        card: rect('.exam-set-card'),
        contextDisplay: getComputedStyle(document.querySelector('.exam-context')).display,
        overflow: document.documentElement.scrollWidth - window.innerWidth,
      };
    });
  }
  const intersects = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  await go('', { width: 768, height: 1024, deviceScaleFactor: 1 });
  const tabletLayout = await layoutProbe();
  await go('', { width: 390, height: 844, deviceScaleFactor: 1 });
  const mobileLayout = await layoutProbe();
  check(
    '窄窗口摄像头仍常驻且不遮挡页面标题与题目集卡片，窄窗标题栏考试信息隐藏',
    !intersects(tabletLayout.camera, tabletLayout.heading) &&
      !intersects(tabletLayout.camera, tabletLayout.card) &&
      !intersects(mobileLayout.camera, mobileLayout.heading) &&
      !intersects(mobileLayout.camera, mobileLayout.card) &&
      mobileLayout.contextDisplay === 'none' &&
      mobileLayout.overflow <= 0 &&
      tabletLayout.overflow <= 0,
    JSON.stringify({ tablet: tabletLayout, mobile: mobileLayout })
  );

  /* ---------------- Dark appearance ---------------- */
  await go('theme=dark');
  const dark = await page.evaluate(() => {
    const root = getComputedStyle(document.documentElement);
    return {
      theme: document.documentElement.dataset.theme,
      accent: root.getPropertyValue('--accent').trim(),
      accentText: root.getPropertyValue('--accent-text').trim(),
      chromeBg: getComputedStyle(document.querySelector('.browser-toolbar')).backgroundColor,
      webBg: getComputedStyle(document.querySelector('#webPage')).backgroundColor,
      ptaHeaderBg: getComputedStyle(document.querySelector('.pta-header')).backgroundColor,
      cardBg: getComputedStyle(document.querySelector('#proctorCard')).backgroundColor,
      endedLinkBg: getComputedStyle(document.querySelector('.ended-link')).backgroundImage,
    };
  });
  check(
    '深色外观适配客户端外壳，内嵌 PTA 页面保持自己的浅色外观',
    dark.theme === 'dark' &&
      dark.accent === '#2cc4b7' &&
      dark.accentText === '#6fe0d5' &&
      dark.chromeBg !== 'rgb(245, 245, 247)' &&
      dark.webBg === 'rgb(245, 249, 255)' &&
      dark.ptaHeaderBg === 'rgb(255, 255, 255)' &&
      dark.cardBg !== 'rgb(255, 255, 255)',
    JSON.stringify(dark)
  );

  /* ---------------- Responsive ---------------- */
  const viewports = [
    { width: 1440, height: 900, deviceScaleFactor: 1 },
    { width: 1280, height: 800, deviceScaleFactor: 1 },
    { width: 1024, height: 768, deviceScaleFactor: 1 },
    { width: 768, height: 1024, deviceScaleFactor: 1 },
    { width: 390, height: 844, deviceScaleFactor: 1 },
  ];
  const overflow = [];
  for (const viewport of viewports) {
    await go('', viewport);
    const measured = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      windowVisible: document.querySelector('#examWindow').offsetWidth > 0 && document.querySelector('#examWindow').offsetHeight > 0,
    }));
    if (measured.overflow > 0 || !measured.windowVisible) overflow.push({ viewport, ...measured });
  }
  check('五个响应式窗口下无横向溢出且考试窗口可见', overflow.length === 0, JSON.stringify(overflow));

  await go('', { width: 1024, height: 768, deviceScaleFactor: 1 });
  const fit1024 = await page.evaluate(() => {
    const viewport = document.querySelector('#webViewport');
    const stage = document.querySelector('#browserStage').getBoundingClientRect();
    const card = document.querySelector('.exam-set-card').getBoundingClientRect();
    const proctor = document.querySelector('#proctorCard').getBoundingClientRect();
    return {
      scrollHeight: viewport.scrollHeight,
      clientHeight: viewport.clientHeight,
      cardBottom: card.bottom,
      stageBottom: stage.bottom,
      proctorRight: proctor.right,
      cardLeft: card.left,
    };
  });
  check(
    '1024×768 下考试页默认状态完整可见，摄像头浮窗不遮挡题目集卡片',
    fit1024.scrollHeight <= fit1024.clientHeight + 1 && fit1024.cardBottom <= fit1024.stageBottom && fit1024.proctorRight < fit1024.cardLeft,
    JSON.stringify(fit1024)
  );

  /* ---------------- axe-core ---------------- */
  const axeTags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
  const axeStates = [
    ['exam-default', '', null, DESKTOP],
    ['exam-dark', 'theme=dark', null, DESKTOP],
    ['exam-client-qr-open', '', async () => { await page.hover('#clientQrButton'); await delay(250); }, DESKTOP],
    ['exam-end-dialog', '', async () => { await page.click('#endExamButton'); await delay(250); }, DESKTOP],
    ['exam-ended', 'state=ended', null, DESKTOP],
    ['exam-zoom-125', '', async () => { for (let i = 0; i < 5; i += 1) await page.click('#zoomIn'); await delay(150); }, DESKTOP],
    ['exam-mobile-390', '', null, { width: 390, height: 844, deviceScaleFactor: 1 }],
  ];
  const axeFailures = [];
  for (const [label, query, action, viewport] of axeStates) {
    await go(query, viewport);
    if (action) await action();
    const run = await page.evaluate(async (tags) => {
      const result = await axe.run(document, { runOnly: { type: 'tag', values: tags } });
      return result.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        help: v.help,
        nodes: v.nodes.slice(0, 3).map((n) => n.target.join(' ')),
      }));
    }, axeTags);
    if (run.length) axeFailures.push({ label, violations: run });
    console.log(`axe ${label}: ${run.length} violation(s)`);
  }
  check(`axe-core 无障碍检查 0 违规（${axeStates.length} 个考试界面状态）`, axeFailures.length === 0, axeFailures.length ? JSON.stringify(axeFailures).slice(0, 2000) : '0 violations');

  check('考试界面无 JS 运行时错误', pageErrors.length === 0, pageErrors.join(' | '));

  const failed = results.filter((r) => !r.pass);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  fs.writeFileSync(path.join(__dirname, 'verify-exam-results.json'), JSON.stringify(results, null, 2));
  await browser.close();
  server.close();
  process.exitCode = failed.length ? 1 : 0;
})();
