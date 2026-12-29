const puppeteer = require('puppeteer-core');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { findChrome } = require('./browser');

const CHROME = findChrome();
const ROOT = path.resolve(__dirname, '..');
const PAGE = '/oms-dashboard/index.html';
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
const DESKTOP = { width: 1600, height: 1080, deviceScaleFactor: 1 };
const TABLET = { width: 1024, height: 768, deviceScaleFactor: 1 };
const MOBILE = { width: 390, height: 844, deviceScaleFactor: 1 };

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

const results = [];
function check(name, pass, detail = '') {
  results.push({ name, pass: Boolean(pass), detail });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
}

(async () => {
  const server = await serve();
  const base = `http://127.0.0.1:${server.address().port}${PAGE}`;
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--no-sandbox', '--disable-gpu', '--force-color-profile=srgb'],
    defaultViewport: DESKTOP,
  });
  const page = await browser.newPage();
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') pageErrors.push(message.text());
  });

  await page.evaluateOnNewDocument(() => {
    window.__clipboardWrites = [];
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (text) => {
          window.__clipboardWrites.push(text);
        },
      },
    });
  });

  async function go(query = '', viewport = DESKTOP) {
    await page.setViewport(viewport);
    await page.goto(base + query, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => document.fonts.ready);
    await delay(350);
  }

  async function readDialogState(id) {
    return page.evaluate((dialogId) => {
      const dialog = document.getElementById(dialogId);
      return {
        open: dialog.open,
        activeLabel: document.activeElement ? document.activeElement.getAttribute('aria-label') : null,
        bodyOverflow: getComputedStyle(document.body).overflow,
      };
    }, id);
  }

  /* ---------------- Structure & content ---------------- */
  await go();
  const initial = await page.evaluate(() => {
    const text = (selector) => (document.querySelector(selector)?.textContent || '').replace(/\s+/g, ' ').trim();
    const iconRefs = Array.from(document.querySelectorAll('use')).map((use) =>
      (use.getAttribute('href') || '').replace('#', '')
    );
    return {
      lang: document.documentElement.lang,
      title: document.title,
      theme: document.documentElement.dataset.theme,
      h1: text('#exam-title'),
      status: text('.hero .status-badge'),
      stepLabels: Array.from(document.querySelectorAll('.prep-tab-title')).map((el) => el.textContent.trim()),
      selectedStep: document.querySelector('.prep-tab[aria-selected="true"]')?.dataset.step,
      selectedCount: document.querySelectorAll('.prep-tab[aria-selected="true"]').length,
      visiblePanels: Array.from(document.querySelectorAll('.prep-panel')).filter((el) => !el.hidden).map((el) => el.id),
      hiddenPanels: Array.from(document.querySelectorAll('.prep-panel')).filter((el) => el.hidden).length,
      stepChecks: document.querySelectorAll('.prep-tab .prep-check').length,
      stepDoneLabels: document.querySelectorAll('.prep-tab .sr-only').length,
      completion: text('#prep .section-heading > .status-badge'),
      tabsRole: document.querySelector('.prep-tabs')?.getAttribute('role'),
      stats: Array.from(document.querySelectorAll('.hero-stats .stat')).map((el) => ({
        label: el.querySelector('dt')?.textContent.trim(),
        value: el.querySelector('.stat-value')?.textContent.replace(/\s+/g, ' ').trim(),
        note: el.querySelector('.stat-note')?.textContent.replace(/\s+/g, ' ').trim(),
      })),
      timeline: Array.from(document.querySelectorAll('.timeline-node')).map((el) => ({
        time: el.querySelector('.timeline-time')?.textContent.trim(),
        label: el.querySelector('.timeline-label')?.textContent.trim(),
        state: el.querySelector('.timeline-state')?.textContent.trim(),
      })),
      capabilities: Array.from(document.querySelectorAll('.capability h4')).map((el) => el.textContent.trim()),
      capabilityStates: Array.from(document.querySelectorAll('.capability .cap-state')).map((el) =>
        el.textContent.replace(/\s+/g, ' ').trim()
      ),
      processGroups: Array.from(document.querySelectorAll('.process-group-name')).map((el) =>
        el.textContent.replace(/\s+/g, ' ').trim()
      ),
      processOpenText: text('#processOpen'),
      processCount: document.querySelectorAll('.process-detail li').length,
      processCodes: Array.from(document.querySelectorAll('.process-detail code')).map((el) => el.textContent.trim()),
      entries: Array.from(document.querySelectorAll('.entry')).map((el) => ({
        title: el.querySelector('h3')?.textContent.trim(),
        audience: el.querySelector('.entry-audience')?.textContent.trim(),
        copyKey: el.querySelector('[data-copy]')?.dataset.copy,
        qrKey: el.querySelector('[data-qr]')?.dataset.qr,
        qrAlt: el.querySelector('[data-qr] img')?.getAttribute('alt'),
        qrCaption: el.querySelector('[data-qr] .qr-tile-caption')?.textContent.trim(),
      })),
      entryCode: text('.entry-candidate .entry-code'),
      entryUrls: Array.from(document.querySelectorAll('.entry-url')).map((el) => el.getAttribute('title')),
      navLinks: Array.from(document.querySelectorAll('nav [data-nav-link]')).map((link) => ({
        target: link.dataset.navLink,
        current: link.getAttribute('aria-current'),
      })),
      sectionIds: Array.from(document.querySelectorAll('[data-nav-section]')).map((el) => el.id),
      dialogs: Array.from(document.querySelectorAll('dialog')).map((dialog) => ({
        id: dialog.id,
        labelledby: dialog.getAttribute('aria-labelledby'),
        describedby: dialog.getAttribute('aria-describedby'),
      })),
      brokenIcons: Array.from(new Set(iconRefs)).filter((id) => !document.getElementById(id)),
      images: Array.from(document.images).map((img) => ({
        src: img.getAttribute('src'),
        loaded: img.complete && img.naturalWidth > 0,
        alt: img.getAttribute('alt'),
      })),
      externalLinks: Array.from(document.querySelectorAll('a[target="_blank"]')).map((link) => ({
        href: link.getAttribute('href'),
        rel: link.getAttribute('rel'),
        text: link.textContent.replace(/\s+/g, ' ').trim(),
      })),
      shareNote: text('.share-note'),
      skipLink: document.querySelector('.skip-link')?.getAttribute('href'),
      mainTabindex: document.querySelector('main')?.getAttribute('tabindex'),
      checkboxes: document.querySelectorAll('input[type="checkbox"]').length,
    };
  });

  check('页面语言、标题与默认浅色主题正确', initial.lang === 'zh-CN' && initial.title === '考试概览 · OMS 监考' && initial.theme === 'light', `${initial.lang} / ${initial.title} / ${initial.theme}`);
  check('考试名称与“考试进行中”状态位于首屏 Hero', initial.h1 === '2026 年 OMS 模拟考试（一）' && initial.status === '考试进行中', `${initial.h1} / ${initial.status}`);
  check('五个考前准备步骤按需求顺序排列', JSON.stringify(initial.stepLabels) === JSON.stringify(['管理题目集', '安排考位', '设置登录', '编辑考生信息', '时间线设置']), initial.stepLabels.join(' → '));
  check('默认选中“时间线设置”，且只显示一个步骤面板', initial.selectedStep === 'timeline' && initial.selectedCount === 1 && initial.visiblePanels.length === 1 && initial.visiblePanels[0] === 'prep-panel-timeline' && initial.hiddenPanels === 4, `${initial.selectedStep} / visible=${initial.visiblePanels.join(',')} / hidden=${initial.hiddenPanels}`);
  check('五步均标记为已完成，步骤条具备 tablist 语义', initial.stepChecks === 5 && initial.stepDoneLabels === 5 && initial.tabsRole === 'tablist' && initial.completion === '5 / 5 已完成', `${initial.stepChecks}/${initial.stepDoneLabels} / ${initial.completion}`);
  check(
    'Hero 展示 2 间考场、86 位考生、86 台在线客户端与 4 项监考能力',
    JSON.stringify(initial.stats) ===
      JSON.stringify([
        { label: '考场', value: '2间', note: 'A101 · A102' },
        { label: '考生', value: '86位', note: '已全部分配考位' },
        { label: '在线客户端', value: '86台', note: '全部在线' },
        { label: '监考能力', value: '4项', note: '全部已启动' },
      ]),
    JSON.stringify(initial.stats)
  );
  check(
    '时间线包含入场、开考、禁止入场与结束四个节点',
    JSON.stringify(initial.timeline) ===
      JSON.stringify([
        { time: '13:40', label: '考生入场', state: '已完成' },
        { time: '14:00', label: '开始考试', state: '已完成' },
        { time: '14:15', label: '禁止入场', state: '已完成' },
        { time: '16:00', label: '考试结束', state: '待开始' },
      ]),
    JSON.stringify(initial.timeline)
  );
  check('客户端监考能力包含视频、音频、屏幕与进程监控且均已启动', JSON.stringify(initial.capabilities) === JSON.stringify(['视频监考', '音频监考', '屏幕监考', '进程监控']) && initial.capabilityStates.every((state) => state === '已启动'), `${initial.capabilities.join(' / ')} / ${initial.capabilityStates.join(' / ')}`);
  check('进程监控概览按四个类别展示并给出 10 个进程的详情入口', JSON.stringify(initial.processGroups) === JSON.stringify(['即时通讯', '远程控制', '录屏直播', '虚拟机']) && initial.processCount === 10 && /10 个进程/.test(initial.processOpenText), `${initial.processGroups.join(' / ')} / ${initial.processOpenText}`);
  check('进程详情列出 10 个可执行进程名', initial.processCodes.length === 10 && initial.processCodes.includes('WeChat.exe') && initial.processCodes.includes('VirtualBoxVM.exe') && initial.processCodes.includes('obs64.exe'), initial.processCodes.join(', '));
  check(
    '考试入口同时展示考生入口与监考入口',
    JSON.stringify(initial.entries) ===
      JSON.stringify([
        { title: '考生入口', audience: '给考生', copyKey: 'candidate', qrKey: 'candidate', qrAlt: '考生入口二维码', qrCaption: '点击放大' },
        { title: '监考入口', audience: '给监考员', copyKey: 'proctor', qrKey: 'proctor', qrAlt: '监考入口二维码', qrCaption: '点击放大' },
      ]),
    JSON.stringify(initial.entries)
  );
  check(
    '入口显示考试码与两条示例链接',
    initial.entryCode === '7K2M9A' &&
      JSON.stringify(initial.entryUrls) ===
        JSON.stringify(['https://oms.pintia.cn/exam/7K2M9A', 'https://oms.pintia.cn/proctor/7K2M9A']),
    `${initial.entryCode} / ${initial.entryUrls.join(' , ')}`
  );
  check('入口区说明访问权限与分享范围', initial.shareNote.includes('仅分享给本场人员'), initial.shareNote);
  check('页面内存在四个导航目标且与分区一一对应', JSON.stringify(initial.sectionIds) === JSON.stringify(['overview', 'prep', 'capabilities', 'entries']) && initial.navLinks.length === 8 && initial.navLinks.every((link) => link.current === 'location') === false && initial.navLinks.filter((link) => link.current === 'location').length === 2, `${initial.sectionIds.join(',')} / nav=${initial.navLinks.length}`);
  check('两个原生 dialog 均有可访问名称与描述', initial.dialogs.length === 2 && initial.dialogs.every((dialog) => dialog.labelledby && dialog.describedby), JSON.stringify(initial.dialogs));
  check('所有 SVG 图标引用均存在', initial.brokenIcons.length === 0, initial.brokenIcons.join(', '));
  check('页面本地图片全部加载成功', initial.images.length >= 4 && initial.images.every((img) => img.loaded), initial.images.map((img) => `${img.src}:${img.loaded}`).join(' | '));
  check(
    '帮助中心与外链在新窗口打开且带安全 rel',
    initial.externalLinks.length === 3 &&
      JSON.stringify(initial.externalLinks.map((link) => link.href)) ===
        JSON.stringify([
          'https://oms.pintia.cn/faq',
          'https://oms.pintia.cn/proctor/7K2M9A',
          'https://oms.pintia.cn/faq',
        ]) &&
      initial.externalLinks.every((link) => /noopener/.test(link.rel) && /noreferrer/.test(link.rel) && /在新窗口打开/.test(link.text)),
    JSON.stringify(initial.externalLinks)
  );
  check('提供跳到主内容的键盘入口，且主区域可接收焦点', initial.skipLink === '#main' && initial.mainTabindex === '-1');

  /* ---------------- Preparation tabs & URL state ---------------- */
  await page.click('#prep-tab-topics');
  await delay(120);
  const afterClick = await page.evaluate(() => ({
    step: document.querySelector('.prep-tab[aria-selected="true"]')?.dataset.step,
    panel: Array.from(document.querySelectorAll('.prep-panel')).find((el) => !el.hidden)?.id,
    url: location.search,
    focused: document.activeElement?.id,
    selectedCount: document.querySelectorAll('.prep-tab[aria-selected="true"]').length,
  }));
  check('点击步骤可切换对应详情并同步 URL', afterClick.step === 'topics' && afterClick.panel === 'prep-panel-topics' && afterClick.url === '?step=topics' && afterClick.focused === 'prep-tab-topics' && afterClick.selectedCount === 1, JSON.stringify(afterClick));

  await page.keyboard.press('ArrowRight');
  const afterArrow = await page.evaluate(() => ({
    step: document.querySelector('.prep-tab[aria-selected="true"]')?.dataset.step,
    focused: document.activeElement?.id,
    panel: Array.from(document.querySelectorAll('.prep-panel')).find((el) => !el.hidden)?.id,
  }));
  check('方向键可在步骤间移动焦点并同步面板', afterArrow.step === 'rooms' && afterArrow.focused === 'prep-tab-rooms' && afterArrow.panel === 'prep-panel-rooms', JSON.stringify(afterArrow));

  await page.keyboard.press('End');
  const afterEnd = await page.$eval('.prep-tab[aria-selected="true"]', (el) => el.dataset.step);
  await page.keyboard.press('Home');
  const afterHome = await page.$eval('.prep-tab[aria-selected="true"]', (el) => el.dataset.step);
  check('Home / End 可跳到首尾步骤', afterEnd === 'timeline' && afterHome === 'topics', `${afterEnd} / ${afterHome}`);

  /* ---------------- Theme toggle ---------------- */
  await go();
  const themeBefore = await page.evaluate(() => ({
    theme: document.documentElement.dataset.theme,
    labels: Array.from(document.querySelectorAll('[data-theme-toggle]')).map((button) => button.getAttribute('aria-label')),
    meta: document.querySelector('meta[name="theme-color"]')?.getAttribute('content'),
  }));
  await page.click('.side-theme');
  const themeAfter = await page.evaluate(() => ({
    theme: document.documentElement.dataset.theme,
    labels: Array.from(document.querySelectorAll('[data-theme-toggle]')).map((button) => button.getAttribute('aria-label')),
    meta: document.querySelector('meta[name="theme-color"]')?.getAttribute('content'),
    sun: getComputedStyle(document.querySelector('.theme-icon-sun')).display,
    moon: getComputedStyle(document.querySelector('.theme-icon-moon')).display,
  }));
  check(
    '深浅色切换同时更新主题、图标与按钮可访问名称',
    themeBefore.theme === 'light' &&
      themeAfter.theme === 'dark' &&
      themeBefore.labels.every((label) => label === '切换到深色外观') &&
      themeAfter.labels.every((label) => label === '切换到浅色外观') &&
      themeAfter.meta === '#0a110f' &&
      themeAfter.sun === 'block' &&
      themeAfter.moon === 'none',
    `${themeBefore.theme} → ${themeAfter.theme} / ${themeAfter.labels.join(' | ')}`
  );

  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }]);
  await go();
  const systemTheme = await page.evaluate(() => document.documentElement.dataset.theme);
  check('未指定主题时跟随系统深色外观', systemTheme === 'dark', systemTheme);
  await page.emulateMediaFeatures([]);

  /* ---------------- Dialogs ---------------- */
  await go();
  await page.click('#processOpen');
  await delay(300);
  const processOpenState = await readDialogState('processDialog');
  const processFocusInDialog = await page.evaluate(() => {
    const dialog = document.getElementById('processDialog');
    return dialog.contains(document.activeElement);
  });
  check(
    '“查看全部 10 个进程”打开原生模态框并把焦点移入',
    processOpenState.open && processOpenState.bodyOverflow === 'hidden' && processFocusInDialog && /关闭进程监控详情/.test(processOpenState.activeLabel || ''),
    JSON.stringify(processOpenState)
  );
  await page.keyboard.press('Escape');
  await delay(150);
  const processClosedState = await readDialogState('processDialog');
  check(
    'Esc 关闭进程详情并把焦点还给触发按钮',
    !processClosedState.open && processClosedState.bodyOverflow !== 'hidden' && (await page.evaluate(() => document.activeElement?.id)) === 'processOpen',
    JSON.stringify(processClosedState)
  );

  await page.click('.entry-candidate [data-qr]');
  await delay(300);
  const qrCandidate = await page.evaluate(() => ({
    open: document.getElementById('qrDialog').open,
    audience: document.getElementById('qrDialogAudience').textContent.trim(),
    title: document.getElementById('qrDialogTitle').textContent.trim(),
    desc: document.getElementById('qrDialogDesc').textContent.trim(),
    image: document.getElementById('qrDialogImage').getAttribute('src'),
    alt: document.getElementById('qrDialogImage').getAttribute('alt'),
    url: document.getElementById('qrDialogUrl').textContent.trim(),
    focusInDialog: document.getElementById('qrDialog').contains(document.activeElement),
  }));
  check(
    '点击考生二维码打开放大弹窗并显示正确入口信息',
    qrCandidate.open && qrCandidate.audience === '考生入口' && qrCandidate.title === '考生入口二维码' && qrCandidate.image === 'assets/qr-candidate.svg' && qrCandidate.url === 'https://oms.pintia.cn/exam/7K2M9A' && qrCandidate.focusInDialog,
    JSON.stringify(qrCandidate)
  );
  await page.keyboard.press('Escape');
  await delay(150);
  await page.click('.entry-proctor [data-qr]');
  await delay(300);
  const qrProctor = await page.evaluate(() => ({
    open: document.getElementById('qrDialog').open,
    audience: document.getElementById('qrDialogAudience').textContent.trim(),
    title: document.getElementById('qrDialogTitle').textContent.trim(),
    image: document.getElementById('qrDialogImage').getAttribute('src'),
    url: document.getElementById('qrDialogUrl').textContent.trim(),
  }));
  check(
    '监考二维码弹窗可复用同一 dialog 并切换内容',
    qrProctor.open && qrProctor.audience === '监考入口' && qrProctor.title === '监考入口二维码' && qrProctor.image === 'assets/qr-proctor.svg' && qrProctor.url === 'https://oms.pintia.cn/proctor/7K2M9A',
    JSON.stringify(qrProctor)
  );
  await page.keyboard.press('Escape');
  await delay(150);

  /* ---------------- Copy feedback ---------------- */
  await go();
  await page.click('.entry-candidate [data-copy]');
  await delay(120);
  const copyCandidate = await page.evaluate(() => ({
    copied: window.__clipboardWrites.slice(),
    toast: document.getElementById('toastText').textContent,
    kind: document.getElementById('toast').dataset.kind,
    visible: document.getElementById('toast').classList.contains('is-visible'),
    role: document.getElementById('toast').getAttribute('role'),
  }));
  check(
    '复制考生链接后写入剪贴板并出现状态提示',
    JSON.stringify(copyCandidate.copied) === JSON.stringify(['https://oms.pintia.cn/exam/7K2M9A']) && copyCandidate.toast === '已复制考生入口链接' && copyCandidate.kind === 'success' && copyCandidate.visible && copyCandidate.role === 'status',
    JSON.stringify(copyCandidate)
  );
  await page.click('.entry-proctor [data-copy]');
  await delay(120);
  const copyProctor = await page.evaluate(() => ({
    copied: window.__clipboardWrites.slice(),
    toast: document.getElementById('toastText').textContent,
    visible: document.getElementById('toast').classList.contains('is-visible'),
  }));
  check(
    '复制监考链接后给出对应的独立文案',
    JSON.stringify(copyProctor.copied) === JSON.stringify(['https://oms.pintia.cn/exam/7K2M9A', 'https://oms.pintia.cn/proctor/7K2M9A']) && copyProctor.toast === '已复制监考入口链接' && copyProctor.visible,
    JSON.stringify(copyProctor)
  );

  await page.click('.entry-candidate [data-qr]');
  await delay(250);
  await page.click('#qrDialogCopy');
  await delay(120);
  const copyDialog = await page.evaluate(() => ({
    copied: window.__clipboardWrites.slice(),
    feedback: document.getElementById('qrDialogFeedback').textContent,
    feedbackRole: document.getElementById('qrDialogFeedback').getAttribute('role'),
  }));
  check(
    '二维码弹窗内复制链接并就地显示反馈',
    copyDialog.copied.length === 3 && copyDialog.copied[2] === 'https://oms.pintia.cn/exam/7K2M9A' && copyDialog.feedback === '链接已复制到剪贴板' && copyDialog.feedbackRole === 'status',
    JSON.stringify(copyDialog)
  );
  await page.keyboard.press('Escape');
  await delay(150);

  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async () => {
          throw new Error('denied');
        },
      },
    });
    document.execCommand = () => false;
  });
  await page.click('.entry-candidate [data-copy]');
  await delay(120);
  const copyFailed = await page.evaluate(() => ({
    toast: document.getElementById('toastText').textContent,
    kind: document.getElementById('toast').dataset.kind,
    visible: document.getElementById('toast').classList.contains('is-visible'),
  }));
  check(
    '剪贴板不可用时会诚实提示失败而不是假装成功',
    copyFailed.kind === 'error' && copyFailed.visible && /复制失败/.test(copyFailed.toast),
    JSON.stringify(copyFailed)
  );

  /* ---------------- Shareable URL states ---------------- */
  await go('?step=rooms');
  const stepParam = await page.evaluate(() => ({
    step: document.querySelector('.prep-tab[aria-selected="true"]')?.dataset.step,
    panel: Array.from(document.querySelectorAll('.prep-panel')).find((el) => !el.hidden)?.id,
  }));
  check('?step=rooms 可直接还原指定准备步骤', stepParam.step === 'rooms' && stepParam.panel === 'prep-panel-rooms', JSON.stringify(stepParam));

  await go('?dialog=process');
  await delay(300);
  check('?dialog=process 可直接打开进程详情', (await readDialogState('processDialog')).open);

  await go('?dialog=qr-proctor');
  await delay(300);
  const qrParam = await page.evaluate(() => ({
    open: document.getElementById('qrDialog').open,
    title: document.getElementById('qrDialogTitle').textContent.trim(),
    url: document.getElementById('qrDialogUrl').textContent.trim(),
  }));
  check('?dialog=qr-proctor 可直接打开监考二维码', qrParam.open && qrParam.title === '监考入口二维码' && qrParam.url === 'https://oms.pintia.cn/proctor/7K2M9A', JSON.stringify(qrParam));

  await go('?theme=dark&step=timeline');
  const queryTheme = await page.evaluate(() => ({
    theme: document.documentElement.dataset.theme,
    step: document.querySelector('.prep-tab[aria-selected="true"]')?.dataset.step,
  }));
  check('?theme=dark 可直接预览深色外观', queryTheme.theme === 'dark' && queryTheme.step === 'timeline', JSON.stringify(queryTheme));

  /* ---------------- Navigation highlighting ---------------- */
  await go();
  await page.evaluate(() => {
    const target = document.getElementById('prep');
    window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - 20, behavior: 'instant' });
  });
  await delay(250);
  const activePrep = await page.evaluate(() => ({
    active: Array.from(document.querySelectorAll('.side-nav .nav-link.is-active')).map((link) => link.dataset.navLink),
    current: Array.from(document.querySelectorAll('.side-nav .nav-link[aria-current="location"]')).map((link) => link.dataset.navLink),
  }));
  check('滚动到考前准备时侧边导航同步高亮', JSON.stringify(activePrep.active) === JSON.stringify(['prep']) && JSON.stringify(activePrep.current) === JSON.stringify(['prep']), JSON.stringify(activePrep));

  /* ---------------- Responsive layout ---------------- */
  const responsiveChecks = [];
  const viewports = [
    { width: 1600, height: 1080, label: '1600' },
    { width: 1280, height: 900, label: '1280' },
    { width: 1024, height: 768, label: '1024' },
    { width: 900, height: 900, label: '900' },
    { width: 768, height: 1024, label: '768' },
    { width: 600, height: 900, label: '600' },
    { width: 390, height: 844, label: '390' },
    { width: 320, height: 700, label: '320' },
  ];
  for (const viewport of viewports) {
    await go('', { width: viewport.width, height: viewport.height, deviceScaleFactor: 1 });
    const layout = await page.evaluate(() => {
      const sidebar = getComputedStyle(document.querySelector('.sidebar')).display;
      const mobileChrome = getComputedStyle(document.querySelector('.mobile-chrome')).display;
      const tabColumns = getComputedStyle(document.querySelector('.prep-tabs')).gridTemplateColumns.split(' ').length;
      const statColumns = getComputedStyle(document.querySelector('.hero-stats')).gridTemplateColumns.split(' ').length;
      const liveColumns = getComputedStyle(document.querySelector('.live-grid')).gridTemplateColumns.split(' ').length;
      const capabilityColumns = getComputedStyle(document.querySelector('.capability-grid')).gridTemplateColumns.split(' ').length;
      const entryDirection = getComputedStyle(document.querySelector('.entry')).flexDirection;
      return {
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        sidebar,
        mobileChrome,
        tabColumns,
        statColumns,
        liveColumns,
        capabilityColumns,
        entryDirection,
        navVisible: document.querySelector('.mobile-nav').getBoundingClientRect().height > 0 || document.querySelector('.side-nav').getBoundingClientRect().height > 0,
        mainWidth: document.getElementById('main').getBoundingClientRect().width,
      };
    });
    responsiveChecks.push({ viewport: viewport.label, ...layout });
  }
  const overflowFailures = responsiveChecks.filter((entry) => entry.overflow > 0);
  check('8 个视口下均无横向溢出', overflowFailures.length === 0, JSON.stringify(overflowFailures));

  const desktopLayout = responsiveChecks.find((entry) => entry.viewport === '1600');
  check('桌面端显示固定侧边栏，隐藏移动端顶栏', desktopLayout.sidebar !== 'none' && desktopLayout.mobileChrome === 'none' && desktopLayout.tabColumns === 5, JSON.stringify(desktopLayout));
  const tabletLayout = responsiveChecks.find((entry) => entry.viewport === '1024');
  check('1024 宽度切换为顶栏导航并保留五列步骤条', tabletLayout.sidebar === 'none' && tabletLayout.mobileChrome !== 'none' && tabletLayout.tabColumns === 5, JSON.stringify(tabletLayout));
  const smallTabletLayout = responsiveChecks.find((entry) => entry.viewport === '768');
  check('768 宽度下步骤条改为纵向列表、数据改为两列、监考卡片改为单列堆叠', smallTabletLayout.tabColumns === 1 && smallTabletLayout.statColumns === 2 && smallTabletLayout.liveColumns === 1, JSON.stringify(smallTabletLayout));
  const mobileLayout = responsiveChecks.find((entry) => entry.viewport === '390');
  check('390 宽度下入口票券与能力卡片单列排布', mobileLayout.entryDirection === 'column' && mobileLayout.capabilityColumns === 1 && mobileLayout.statColumns === 2, JSON.stringify(mobileLayout));
  const narrowLayout = responsiveChecks.find((entry) => entry.viewport === '320');
  check('320 宽度仍可完整访问页面与导航', narrowLayout.overflow <= 0 && narrowLayout.navVisible, JSON.stringify(narrowLayout));

  /* ---------------- Reduced motion ---------------- */
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await go();
  const reduced = await page.evaluate(() => ({
    scroll: getComputedStyle(document.documentElement).scrollBehavior,
    pulse: getComputedStyle(document.querySelector('.live-dot'), '::after').animationName,
    liveDotAfter: getComputedStyle(document.querySelector('.live-dot'), '::after').animationDuration,
  }));
  check('减少动态偏好下关闭平滑滚动与状态脉冲', reduced.scroll === 'auto' && reduced.pulse === 'none', JSON.stringify(reduced));
  await page.emulateMediaFeatures([]);

  /* ---------------- axe-core ---------------- */
  const axeTags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
  const axeStates = [
    ['overview-light', '', DESKTOP],
    ['overview-dark', '?theme=dark', DESKTOP],
    ['prep-topics', '?step=topics', DESKTOP],
    ['process-dialog', '?dialog=process', DESKTOP],
    ['qr-dialog', '?dialog=qr-candidate', DESKTOP],
    ['mobile-390', '', MOBILE],
  ];
  const axeFailures = [];
  for (const [label, query, viewport] of axeStates) {
    await go(query, viewport);
    if (/dialog=/.test(query)) await delay(250);
    await page.addScriptTag({ path: AXE });
    const run = await page.evaluate(async (tags) => {
      const result = await window.axe.run(document, { runOnly: { type: 'tag', values: tags } });
      return result.violations.map((violation) => ({
        id: violation.id,
        impact: violation.impact,
        help: violation.help,
        nodes: violation.nodes.slice(0, 3).map((node) => node.target.join(' ')),
      }));
    }, axeTags);
    if (run.length) axeFailures.push({ label, violations: run });
    console.log(`axe ${label}: ${run.length} violation(s)`);
  }
  check(`axe-core 无障碍检查 0 违规（${axeStates.length} 个界面状态）`, axeFailures.length === 0, axeFailures.length ? JSON.stringify(axeFailures).slice(0, 2000) : '0 violations');

  check('考试概览页无 JS 运行时错误', pageErrors.length === 0, pageErrors.join(' | '));

  const failed = results.filter((result) => !result.pass);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  fs.writeFileSync(path.join(__dirname, 'verify-dashboard-results.json'), JSON.stringify(results, null, 2));
  await browser.close();
  server.close();
  process.exitCode = failed.length ? 1 : 0;
})();
