const puppeteer = require('puppeteer-core');
const http = require('http');
const fs = require('fs');
const os = require('os');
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
  const base = `http://127.0.0.1:${server.address().port}/index.html`;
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

  function withBootReady(query) {
    if (/(?:^|&)boot=/.test(query)) return query;
    return query ? `${query}&boot=ready` : 'boot=ready';
  }

  async function go(query = '', viewport) {
    await page.setViewport(viewport || { width: 1600, height: 1080, deviceScaleFactor: 1 });
    await page.goto(base + '?' + withBootReady(query), { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => document.fonts.ready);
    await delay(450);
  }

  async function clientQuery(code = '0001') {
    await page.type('#examCodeInput', code);
    await page.click('#querySubmit');
    await delay(420);
  }

  /* ---------------- Structure & external help link ---------------- */
  await go();
  const initial = await page.evaluate(() => ({
    tabs: Array.from(document.querySelectorAll('#loginTabs .segment')).map((el) => el.textContent.trim()),
    defaultTab: document.querySelector('#tab-qr').getAttribute('aria-selected'),
    help: (() => {
      const link = document.querySelector('#helpLink');
      if (!link) return null;
      return {
        tag: link.tagName,
        href: link.getAttribute('href'),
        target: link.getAttribute('target'),
        rel: link.getAttribute('rel'),
        text: link.textContent.replace(/\s+/g, ' ').trim(),
        accessible: link.innerText.replace(/\s+/g, ' ').trim(),
      };
    })(),
    helpDialog: !!document.querySelector('#helpDialog'),
    helpOpen: !!document.querySelector('#helpOpen'),
    dialogs: document.querySelectorAll('dialog').length,
    brokenIcons: Array.from(document.querySelectorAll('use')).filter((use) => {
      const id = (use.getAttribute('href') || '').replace('#', '');
      return id && !document.getElementById(id);
    }).map((use) => use.getAttribute('href')),
  }));
  check('四个登录方式标签与顺序仍正确', JSON.stringify(initial.tabs) === JSON.stringify(['扫码登录', '考号密码登录', '一键登录', '申请登录']), initial.tabs.join(' / '));
  check('默认选中扫码登录', initial.defaultTab === 'true');
  check('使用帮助为外链 A 标签', initial.help && initial.help.tag === 'A', initial.help ? JSON.stringify(initial.help) : 'missing');
  check('使用帮助链接指向 https://oms.pintia.cn/faq', initial.help && initial.help.href === 'https://oms.pintia.cn/faq', initial.help && initial.help.href);
  check('使用帮助在新窗口打开且带安全 rel', initial.help && initial.help.target === '_blank' && /noopener/.test(initial.help.rel) && /noreferrer/.test(initial.help.rel), initial.help && `${initial.help.target} / ${initial.help.rel}`);
  check('使用帮助可访问名称包含可见文字与新窗口提示', initial.help && initial.help.text.includes('使用帮助') && initial.help.text.includes('在新窗口打开'), initial.help && initial.help.text);
  check('页内帮助面板已移除', !initial.helpDialog && !initial.helpOpen && initial.dialogs === 0);
  check('所有 SVG 图标引用均存在', initial.brokenIcons.length === 0, initial.brokenIcons.join(','));

  const themeLight = await page.evaluate(() => {
    const root = getComputedStyle(document.documentElement);
    return {
      accent: root.getPropertyValue('--accent').trim(),
      accentText: root.getPropertyValue('--accent-text').trim(),
      primaryBg: root.getPropertyValue('--primary-bg').trim(),
    };
  });
  check('浅色主题强调色取自 app 图标绿色', themeLight.accent === '#18a098' && themeLight.accentText === '#0b6f66' && themeLight.primaryBg.includes('#0e8279') && themeLight.primaryBg.includes('#0a6c64'), JSON.stringify(themeLight));

  const qrMotion = await page.evaluate(() => {
    const g = (sel) => getComputedStyle(document.querySelector(sel));
    return {
      ringCount: document.querySelectorAll('.qr-ring').length,
      ringA: { name: g('.qr-ring-a').animationName, duration: g('.qr-ring-a').animationDuration, delay: g('.qr-ring-a').animationDelay, iteration: g('.qr-ring-a').animationIterationCount },
      ringB: { name: g('.qr-ring-b').animationName, duration: g('.qr-ring-b').animationDuration, delay: g('.qr-ring-b').animationDelay, iteration: g('.qr-ring-b').animationIterationCount },
      halo: { name: g('.qr-halo').animationName, duration: g('.qr-halo').animationDuration, iteration: g('.qr-halo').animationIterationCount },
    };
  });
  check('客户端二维码波纹与光晕启用循环动画', qrMotion.ringCount === 2 && qrMotion.ringA.name === 'qrRipple' && qrMotion.ringA.duration === '5.6s' && qrMotion.ringA.iteration === 'infinite' && qrMotion.ringB.name === 'qrRipple' && qrMotion.ringB.delay === '-2.8s' && qrMotion.halo.name === 'qrHalo' && qrMotion.halo.iteration === 'infinite', JSON.stringify(qrMotion));

  /* ---------------- Startup loading ---------------- */
  await go('boot=loading');
  const bootLoading = await page.evaluate(() => ({
    bootVisible: !document.querySelector('#bootView').hidden,
    bootText: document.querySelector('#bootView').textContent.replace(/\s+/g, ' ').trim(),
    tabsHidden: document.querySelector('#loginTabs').hidden,
    panelsHidden: document.querySelector('#loginPanels').hidden,
    qrHidden: document.querySelector('#qrImage').hidden,
    qrVisible: !!document.querySelector('#qrImage').offsetParent,
    placeholderHidden: document.querySelector('#qrPlaceholder').hidden,
    placeholderText: document.querySelector('#qrPlaceholder').textContent.replace(/\s+/g, ' ').trim(),
    subtitle: document.querySelector('#pageSubtitle').textContent.trim(),
    progressRole: document.querySelector('#bootProgress').getAttribute('role'),
    progressNow: document.querySelector('#bootProgress').getAttribute('aria-valuenow'),
    progressMin: document.querySelector('#bootProgress').getAttribute('aria-valuemin'),
    progressMax: document.querySelector('#bootProgress').getAttribute('aria-valuemax'),
    progressLabel: document.querySelector('#bootTitle').textContent.trim(),
    percent: document.querySelector('#bootPercent').textContent.trim(),
    fill: document.querySelector('#bootProgressFill').style.width,
  }));
  check(
    '启动加载界面：检查本地文件完整性进度条与二维码占位',
    bootLoading.bootVisible &&
      bootLoading.bootText.includes('检查本地文件完整性') &&
      bootLoading.tabsHidden &&
      bootLoading.panelsHidden &&
      bootLoading.qrHidden &&
      !bootLoading.qrVisible &&
      !bootLoading.placeholderHidden &&
      bootLoading.placeholderText.includes('二维码尚未生成') &&
      bootLoading.subtitle === '正在准备考试环境，请稍候。' &&
      bootLoading.progressRole === 'progressbar' &&
      bootLoading.progressNow === '64' &&
      bootLoading.progressMin === '0' &&
      bootLoading.progressMax === '100' &&
      bootLoading.progressLabel === '检查本地文件完整性' &&
      bootLoading.percent === '64%' &&
      bootLoading.fill === '64%',
    JSON.stringify(bootLoading)
  );

  await go('boot=ready');
  const bootReady = await page.evaluate(() => ({
    bootHidden: document.querySelector('#bootView').hidden,
    tabsVisible: !document.querySelector('#loginTabs').hidden,
    panelsVisible: !document.querySelector('#loginPanels').hidden,
    qrHidden: document.querySelector('#qrImage').hidden,
    qrVisible: !!document.querySelector('#qrImage').offsetParent && document.querySelector('#qrImage').naturalWidth > 0,
    placeholderHidden: document.querySelector('#qrPlaceholder').hidden,
    subtitle: document.querySelector('#pageSubtitle').textContent.trim(),
  }));
  check(
    'boot=ready 直接进入登录界面并生成二维码',
    bootReady.bootHidden &&
      bootReady.tabsVisible &&
      bootReady.panelsVisible &&
      !bootReady.qrHidden &&
      bootReady.qrVisible &&
      bootReady.placeholderHidden &&
      bootReady.subtitle === '请选择登录方式。',
    JSON.stringify(bootReady)
  );

  await go('boot=auto');
  const bootEarly = await page.evaluate(() => ({
    bootVisible: !document.querySelector('#bootView').hidden,
    qrHidden: document.querySelector('#qrImage').hidden,
    tabsHidden: document.querySelector('#loginTabs').hidden,
    progress: Number(document.querySelector('#bootProgress').getAttribute('aria-valuenow')),
  }));
  check(
    '默认启动先显示加载界面，进度推进且二维码尚未生成',
    bootEarly.bootVisible && bootEarly.qrHidden && bootEarly.tabsHidden && bootEarly.progress > 0 && bootEarly.progress < 100,
    JSON.stringify(bootEarly)
  );
  await page.waitForFunction(
    () =>
      document.querySelector('#bootView').hidden &&
      !document.querySelector('#qrImage').hidden &&
      !document.querySelector('#loginTabs').hidden,
    { timeout: 6000 }
  );
  await delay(150);
  const bootDone = await page.evaluate(() => ({
    bootHidden: document.querySelector('#bootView').hidden,
    tabsVisible: !document.querySelector('#loginTabs').hidden,
    panelsVisible: !document.querySelector('#loginPanels').hidden,
    qrHidden: document.querySelector('#qrImage').hidden,
    placeholderHidden: document.querySelector('#qrPlaceholder').hidden,
    subtitle: document.querySelector('#pageSubtitle').textContent.trim(),
    revealClass: document.querySelector('#qrImage').classList.contains('is-generated'),
  }));
  check(
    '本地文件检查完成后自动进入登录界面并显示二维码',
    bootDone.bootHidden &&
      bootDone.tabsVisible &&
      bootDone.panelsVisible &&
      !bootDone.qrHidden &&
      bootDone.placeholderHidden &&
      bootDone.subtitle === '请选择登录方式。' &&
      bootDone.revealClass,
    JSON.stringify(bootDone)
  );

  /* ---------------- Previous feedback still holds ---------------- */
  const scan = await page.evaluate(() => ({
    icons: document.querySelectorAll('#panel-qr svg, #panel-qr .instruction-icon').length,
  }));
  check('扫码登录说明卡仍无二维码图标', scan.icons === 0);
  await page.click('#tab-password');
  await delay(300);
  check('考号密码面板仍只有标题，无说明行', await page.evaluate(() => Array.from(document.querySelectorAll('#panel-password .panel-head')[0].children).map((el) => el.tagName).join(',') === 'H2'));
  await go('tab=oneclick');
  const one = await page.evaluate(() => {
    const rows = Array.from(document.querySelectorAll('#panel-oneclick .bound-seat'));
    const list = document.querySelector('#boundSeats');
    return {
      rows: rows.length,
      badges: document.querySelectorAll('#panel-oneclick .bound-badge').length,
      rowBadgeText: rows.some((row) => row.textContent.includes('已绑定')),
      tileRight: rows.every((row) => {
        const meta = row.querySelector('.seat-meta').getBoundingClientRect();
        const tile = row.querySelector('.seat-tile').getBoundingClientRect();
        return tile.left > meta.left;
      }),
      scrollable: list.scrollHeight > list.clientHeight + 1,
      tabIndex: list.tabIndex,
    };
  });
  check('一键登录仍无“已绑定”标签且座位号在右侧', one.badges === 0 && !one.rowBadgeText && one.tileRight);
  check('两条座位时列表不滚动、不可聚焦', !one.scrollable && one.tabIndex === -1);
  await go('tab=oneclick&seats=many');
  await delay(500);
  await page.screenshot({ path: path.join(os.tmpdir(), 'oms-login-verify-many.png') });
  await delay(500);
  const many = await page.evaluate(() => {
    const list = document.querySelector('#boundSeats');
    const wrap = document.querySelector('#boundSeatsWrap');
    return {
      rows: list.children.length,
      scrollable: list.scrollHeight > list.clientHeight + 1,
      tabIndex: list.tabIndex,
      moreBelow: wrap.dataset.moreBelow,
      fadeOpacity: getComputedStyle(wrap, '::after').opacity,
    };
  });
  check('一键登录多座位仍可滚动并显示渐隐', many.rows === 9 && many.scrollable && many.tabIndex === 0 && many.moreBelow === 'true' && Number(many.fadeOpacity) > 0.95, JSON.stringify(many));

  /* ---------------- Application login: sub tabs ---------------- */
  await go('tab=exam');
  check(
    '申请登录二级标签仍为手机申请 / 客户端申请',
    await page.evaluate(() => Array.from(document.querySelectorAll('#applyTabs .subsegment')).map((el) => el.textContent.trim()).join('/') === '手机申请/客户端申请' && !document.querySelector('#apply-panel-mobile').hidden && document.querySelector('#apply-panel-client').hidden)
  );
  await page.click('#apply-tab-client');
  await delay(350);

  /* ---------------- Client application: step 1 ---------------- */
  const step1 = await page.evaluate(() => ({
    resetButton: !!document.querySelector('#examReset'),
    resetText: document.body.textContent.includes('重置考试信息'),
    nextText: document.querySelector('#querySubmit').textContent.trim(),
    queryVisible: !document.querySelector('#examQueryCard').hidden,
    ghostVisible: !document.querySelector('#candidateGhost').hidden,
    infoHidden: document.querySelector('#examInfoCard').hidden,
    candidateHidden: document.querySelector('#candidateCard').hidden,
    ghostText: document.querySelector('#candidateGhost').textContent.replace(/\s+/g, ' ').trim(),
    nextBg: getComputedStyle(document.querySelector('#querySubmit')).backgroundImage,
    qrVisible: !!document.querySelector('.qr-frame').offsetParent,
  }));
  check('第 1 步不再有“重置考试信息”', !step1.resetButton && !step1.resetText);
  check('查询按钮改为“下一步”', step1.nextText === '下一步', step1.nextText);
  check('主按钮使用 app 图标绿色渐变', /rgb\(14, 130, 121\)/.test(step1.nextBg) && /rgb\(10, 108, 100\)/.test(step1.nextBg), step1.nextBg);
  check('第 1 步显示查询卡与第 2 步占位，考试信息/考生表单隐藏', step1.queryVisible && step1.ghostVisible && step1.infoHidden && step1.candidateHidden);
  check('第 2 步占位文案提到下一步与考试信息', step1.ghostText.includes('下一步') && step1.ghostText.includes('考试信息'), step1.ghostText);
  check('客户端申请时左侧二维码仍可见', step1.qrVisible);

  await page.click('#querySubmit');
  await delay(120);
  check('考试号为空时提示并停留在第 1 步', await page.evaluate(() => document.querySelector('#examCodeError').textContent === '请输入考试号' && !document.querySelector('#examQueryCard').hidden && document.querySelector('#examInfoCard').hidden && document.activeElement.id === 'examCodeInput'));

  await clientQuery('0001');
  const step2 = await page.evaluate(() => {
    const info = document.querySelector('#examInfoCard');
    const notice = document.querySelector('#examNotice');
    return {
      queryHidden: document.querySelector('#examQueryCard').hidden,
      ghostHidden: document.querySelector('#candidateGhost').hidden,
      infoVisible: !info.hidden,
      candidateVisible: !document.querySelector('#candidateCard').hidden,
      infoText: info.textContent.replace(/\s+/g, ' ').trim(),
      name: document.querySelector('#examInfoName').textContent.trim(),
      time: document.querySelector('.exam-info-time').textContent.replace(/\s+/g, ' ').trim(),
      hasClockIcon: !!document.querySelector('.exam-info-time use[href="#icon-clock"]'),
      backText: document.querySelector('#examBack').textContent.replace(/\s+/g, ' ').trim(),
      backLabel: document.querySelector('#examBack').innerText.trim(),
      noticeTag: notice.tagName,
      noticeSummary: notice.querySelector('summary').textContent.replace(/\s+/g, ' ').trim(),
      noticeOpen: notice.open,
      noticeItems: notice.querySelectorAll('.exam-notice-list li').length,
      noticeText: notice.querySelector('.exam-notice-list').textContent.replace(/\s+/g, ' ').trim(),
      org: document.querySelector('#orgSelect').value,
      no: document.querySelector('#candidateNo').value,
      nameValue: document.querySelector('#candidateName').value,
      applyText: document.querySelector('#applySubmit').textContent.trim(),
      focus: document.activeElement.id,
      qrVisible: !!document.querySelector('.qr-frame').offsetParent,
    };
  });
  check('点击下一步后切换到第 2 步（查询卡与占位隐藏）', step2.queryHidden && step2.ghostHidden && step2.infoVisible && step2.candidateVisible);
  check('第 2 步显示考试名称', step2.name.includes('模拟考试'), step2.name);
  check('第 2 步显示考试起止时间', step2.time.includes('2026年12月28日') && step2.time.includes('09:00') && step2.time.includes('11:00') && step2.hasClockIcon, step2.time);
  check('第 2 步考试信息可后退', step2.backLabel.includes('后退'), step2.backLabel);
  check('考试须知为 details 折叠结构，默认收起', step2.noticeTag === 'DETAILS' && step2.noticeSummary.includes('考试须知') && step2.noticeOpen === false && step2.noticeItems === 4, JSON.stringify({ tag: step2.noticeTag, open: step2.noticeOpen, items: step2.noticeItems }));
  check('考生信息字段初始为空，主按钮为申请登录', step2.org === '' && step2.no === '' && step2.nameValue === '' && step2.applyText === '申请登录');
  check('进入第 2 步后焦点移到考试名称标题', step2.focus === 'examInfoName', step2.focus);
  check('第 2 步左侧二维码仍可见', step2.qrVisible);

  // details toggle via click and keyboard
  await page.click('#examNotice summary');
  await delay(200);
  check('点击考试须知可展开', await page.evaluate(() => document.querySelector('#examNotice').open === true));
  await page.click('#examNotice summary');
  await delay(200);
  check('再次点击考试须知可收起', await page.evaluate(() => document.querySelector('#examNotice').open === false));
  await page.focus('#examNotice summary');
  await page.keyboard.press('Enter');
  await delay(200);
  const keyboardOpen = await page.evaluate(() => document.querySelector('#examNotice').open);
  check('考试须知可键盘展开', keyboardOpen === true);
  await page.keyboard.press('Space');
  await delay(200);
  check('考试须知可键盘收起', await page.evaluate(() => document.querySelector('#examNotice').open === false));

  // candidate validation (empty)
  await page.click('#applySubmit');
  await delay(120);
  const candErrors = await page.evaluate(() => ({
    org: document.querySelector('#orgError').textContent,
    no: document.querySelector('#candidateNoError').textContent,
    name: document.querySelector('#candidateNameError').textContent,
    focus: document.activeElement.id,
  }));
  check('考生字段空值校验仍生效', candErrors.org === '请选择单位' && candErrors.no === '请输入考号' && candErrors.name === '请输入姓名' && candErrors.focus === 'orgSelect', JSON.stringify(candErrors));

  // fill candidate info + open notice, then back
  await page.select('#orgSelect', 'OMS 模拟测试中心');
  await page.type('#candidateNo', 'A-001');
  await page.type('#candidateName', '张三');
  await page.click('#examNotice summary');
  await delay(200);
  await page.click('#examBack');
  await delay(350);
  const backState = await page.evaluate(() => ({
    queryVisible: !document.querySelector('#examQueryCard').hidden,
    ghostVisible: !document.querySelector('#candidateGhost').hidden,
    infoHidden: document.querySelector('#examInfoCard').hidden,
    candidateHidden: document.querySelector('#candidateCard').hidden,
    code: document.querySelector('#examCodeInput').value,
    focus: document.activeElement.id,
  }));
  check('点击后退返回第 1 步并保留考试号', backState.queryVisible && backState.ghostVisible && backState.infoHidden && backState.candidateHidden && backState.code === '0001' && backState.focus === 'examCodeInput', JSON.stringify(backState));

  // same exam code -> keep candidate fields + notice state
  await page.click('#querySubmit');
  await delay(350);
  const sameCode = await page.evaluate(() => ({
    org: document.querySelector('#orgSelect').value,
    no: document.querySelector('#candidateNo').value,
    name: document.querySelector('#candidateName').value,
    noticeOpen: document.querySelector('#examNotice').open,
    infoVisible: !document.querySelector('#examInfoCard').hidden,
  }));
  check('同一考试号返回再前进保留已填考生信息与须知状态', sameCode.org === 'OMS 模拟测试中心' && sameCode.no === 'A-001' && sameCode.name === '张三' && sameCode.noticeOpen === true && sameCode.infoVisible, JSON.stringify(sameCode));

  // different exam code -> clear candidate fields + collapse notice
  await page.click('#examBack');
  await delay(300);
  await page.click('#examCodeInput', { clickCount: 3 });
  await page.type('#examCodeInput', '0002');
  await page.click('#querySubmit');
  await delay(350);
  const changedCode = await page.evaluate(() => ({
    org: document.querySelector('#orgSelect').value,
    no: document.querySelector('#candidateNo').value,
    name: document.querySelector('#candidateName').value,
    noticeOpen: document.querySelector('#examNotice').open,
    placeholder: document.querySelector('#orgSelect').classList.contains('is-placeholder'),
    infoVisible: !document.querySelector('#examInfoCard').hidden,
  }));
  check('修改考试号后再次下一步会清空考生信息并收起须知', changedCode.org === '' && changedCode.no === '' && changedCode.name === '' && changedCode.noticeOpen === false && changedCode.placeholder && changedCode.infoVisible, JSON.stringify(changedCode));

  // deep link still works
  await go('tab=exam&apply=client');
  check('URL ?tab=exam&apply=client 仍直达客户端申请第 1 步', await page.evaluate(() => !document.querySelector('#apply-panel-client').hidden && !document.querySelector('#examQueryCard').hidden && document.querySelector('#examInfoCard').hidden && document.querySelector('#querySubmit').textContent.trim() === '下一步'));

  /* ---------------- mini QR & misc ---------------- */
  await go();
  await page.click('#miniQrButton');
  await delay(300);
  const popover = await page.evaluate(() => {
    const btn = document.querySelector('#miniQrButton');
    const pop = document.querySelector('#miniQrPopover');
    return {
      hidden: pop.hidden,
      expanded: btn.getAttribute('aria-expanded'),
      focus: document.activeElement.id,
      aboveButton: pop.getBoundingClientRect().bottom <= btn.getBoundingClientRect().top,
    };
  });
  check('底栏小程序二维码浮层仍正常', !popover.hidden && popover.expanded === 'true' && popover.focus === 'miniQrClose' && popover.aboveButton, JSON.stringify(popover));
  await page.keyboard.press('Escape');
  await delay(80);
  check('Esc 关闭浮层并归还焦点', await page.evaluate(() => document.querySelector('#miniQrPopover').hidden && document.activeElement.id === 'miniQrButton'));

  /* ---------------- Responsive ---------------- */
  const viewports = [
    [1440, 900],
    [1280, 800],
    [1024, 768],
    [900, 820],
    [768, 1024],
    [390, 844],
  ];
  const overflowFailures = [];
  for (const [w, h] of viewports) {
    const vp = { width: w, height: h, deviceScaleFactor: 1 };
    for (const [stateName, query] of [
      ['scan', ''],
      ['password', 'tab=password'],
      ['oneclick', 'tab=oneclick'],
      ['oneclick-many', 'tab=oneclick&seats=many'],
      ['apply-mobile', 'tab=exam'],
      ['client-step1', 'tab=exam&apply=client'],
      ['boot-loading', 'boot=loading'],
    ]) {
      await go(query, vp);
      const info = await page.evaluate(() => ({
        doc: document.documentElement.scrollWidth - window.innerWidth,
        body: document.body.scrollWidth - window.innerWidth,
        pane: document.querySelector('.method-pane').scrollWidth - document.querySelector('.method-pane').clientWidth,
        sub: document.querySelector('#applyTabs').getBoundingClientRect().right <= innerWidth,
      }));
      if (info.doc > 1 || info.body > 1 || info.pane > 1 || !info.sub) overflowFailures.push({ viewport: `${w}x${h}`, state: stateName, ...info });
    }
    // client step 2 (collapsed and expanded) per viewport
    for (const expanded of [false, true]) {
      await go('tab=exam&apply=client', vp);
      await clientQuery('0001');
      if (expanded) {
        await page.click('#examNotice summary');
        await delay(200);
      }
      const info = await page.evaluate(() => ({
        doc: document.documentElement.scrollWidth - window.innerWidth,
        body: document.body.scrollWidth - window.innerWidth,
        pane: document.querySelector('.method-pane').scrollWidth - document.querySelector('.method-pane').clientWidth,
      }));
      if (info.doc > 1 || info.body > 1 || info.pane > 1) overflowFailures.push({ viewport: `${w}x${h}`, state: expanded ? 'client-step2-expanded' : 'client-step2', ...info });
    }
  }
  check('六个视口 × 九个状态无横向溢出', overflowFailures.length === 0, overflowFailures.length ? JSON.stringify(overflowFailures) : '54 个组合全部通过');

  await go('tab=exam&apply=client', { width: 1024, height: 768, deviceScaleFactor: 1 });
  await clientQuery('0001');
  await delay(500);
  const fit1024 = await page.evaluate(() => {
    const pane = document.querySelector('.method-pane');
    const card = document.querySelector('#candidateCard').getBoundingClientRect();
    const apply = document.querySelector('#applySubmit').getBoundingClientRect();
    const info = document.querySelector('#examInfoCard').getBoundingClientRect();
    return {
      paneScroll: pane.scrollHeight,
      paneClient: pane.clientHeight,
      paneBottom: pane.getBoundingClientRect().bottom,
      infoTop: info.top,
      cardBottom: card.bottom,
      applyBottom: apply.bottom,
      paneScrollTop: pane.scrollTop,
    };
  });
  check('1024×768 第 2 步默认状态完整可见且无需滚动', fit1024.cardBottom <= fit1024.paneBottom && fit1024.applyBottom <= fit1024.paneBottom && fit1024.paneScroll <= fit1024.paneClient, JSON.stringify(fit1024));

  await page.click('#examNotice summary');
  await delay(300);
  const expanded1024 = await page.evaluate(() => {
    const pane = document.querySelector('.method-pane');
    const apply = document.querySelector('#applySubmit').getBoundingClientRect();
    return { paneScroll: pane.scrollHeight, paneClient: pane.clientHeight, applyBottom: apply.bottom, paneBottom: pane.getBoundingClientRect().bottom };
  });
  check('展开考试须知后内容区可滚动，按钮仍可通过滚动到达', expanded1024.paneScroll > expanded1024.paneClient && expanded1024.applyBottom > expanded1024.paneBottom, JSON.stringify(expanded1024));

  // base window layout
  await go('tab=exam&apply=client', { width: 1600, height: 1080, deviceScaleFactor: 1 });
  await clientQuery('0001');
  await delay(500);
  const fit1600 = await page.evaluate(() => {
    const pane = document.querySelector('.method-pane');
    return {
      paneScroll: pane.scrollHeight,
      paneClient: pane.clientHeight,
      infoHeight: document.querySelector('#examInfoCard').getBoundingClientRect().height,
      cardBottom: document.querySelector('#candidateCard').getBoundingClientRect().bottom,
      paneBottom: pane.getBoundingClientRect().bottom,
    };
  });
  check('1600×1080 第 2 步默认状态无需滚动', fit1600.paneScroll <= fit1600.paneClient && fit1600.cardBottom <= fit1600.paneBottom, JSON.stringify(fit1600));

  // dark theme
  await go('tab=exam&apply=client&theme=dark');
  await clientQuery('0001');
  const dark = await page.evaluate(() => {
    const root = getComputedStyle(document.documentElement);
    return {
      theme: document.documentElement.dataset.theme,
      infoBg: getComputedStyle(document.querySelector('#examInfoCard')).backgroundColor,
      noticeBg: getComputedStyle(document.querySelector('#examNotice summary')).backgroundColor,
      accent: root.getPropertyValue('--accent').trim(),
      accentText: root.getPropertyValue('--accent-text').trim(),
    };
  });
  check('深色外观下客户端申请第 2 步可用且强调色配套', dark.theme === 'dark' && dark.infoBg !== 'rgb(255, 255, 255)' && dark.accent === '#2cc4b7' && dark.accentText === '#6fe0d5', JSON.stringify(dark));

  /* ---------------- axe-core ---------------- */
  await page.evaluateOnNewDocument(fs.readFileSync(AXE, 'utf8'));
  await page.setViewport({ width: 1600, height: 1080, deviceScaleFactor: 1 });
  const axeTags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
  const axeStates = [
    ['boot-loading', 'boot=loading'],
    ['dark-boot-loading', 'boot=loading&theme=dark'],
    ['scan', ''],
    ['password', 'tab=password'],
    ['password-error', 'tab=password', async () => { await page.click('#passwordSubmit'); await delay(150); }],
    ['oneclick', 'tab=oneclick'],
    ['oneclick-many', 'tab=oneclick&seats=many'],
    ['oneclick-empty', 'tab=oneclick&seats=none'],
    ['apply-mobile', 'tab=exam'],
    ['client-step1', 'tab=exam&apply=client'],
    ['client-step2', 'tab=exam&apply=client', async () => { await clientQuery('0001'); }],
    ['client-step2-notice', 'tab=exam&apply=client', async () => { await clientQuery('0001'); await page.click('#examNotice summary'); await delay(250); }],
    ['client-step2-errors', 'tab=exam&apply=client', async () => { await clientQuery('0001'); await page.click('#applySubmit'); await delay(200); }],
    ['mini-qr-open', '', async () => { await page.click('#miniQrButton'); await delay(300); }],
    ['dark-scan', 'theme=dark'],
    ['dark-oneclick-many', 'tab=oneclick&seats=many&theme=dark'],
    ['dark-apply-mobile', 'tab=exam&theme=dark'],
    ['dark-client-step2', 'tab=exam&apply=client&theme=dark', async () => { await clientQuery('0001'); }],
  ];
  const axeFailures = [];
  for (const [label, query, action] of axeStates) {
    await go(query);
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
  check(`axe-core 无障碍检查 0 违规（${axeStates.length} 个状态）`, axeFailures.length === 0, axeFailures.length ? JSON.stringify(axeFailures).slice(0, 2000) : '0 violations');

  await go();
  const motion = await page.evaluate(() => {
    const animations = document.getAnimations().filter((a) => a.animationName === 'qrRipple');
    const ringA = animations.find((a) => a.effect.target.classList.contains('qr-ring-a'));
    if (!ringA) return null;
    ringA.pause();
    const read = () => {
      const g = getComputedStyle(ringA.effect.target);
      return { opacity: +g.opacity, transform: g.transform };
    };
    ringA.currentTime = 0;
    const start = read();
    ringA.currentTime = 900;
    const peak = read();
    ringA.currentTime = 5200;
    const end = read();
    ringA.play();
    return { start, peak, end };
  });
  check('波纹关键帧确实向外扩散并渐隐', !!motion && motion.start.opacity === 0 && motion.peak.opacity > 0.3 && motion.peak.transform !== motion.start.transform && motion.end.opacity < 0.05 && motion.end.transform !== motion.peak.transform, JSON.stringify(motion));

  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await go();
  const reduced = await page.evaluate(() => {
    const g = (sel) => getComputedStyle(document.querySelector(sel));
    return {
      ringA: { name: g('.qr-ring-a').animationName, opacity: +g('.qr-ring-a').opacity },
      ringB: { name: g('.qr-ring-b').animationName, opacity: +g('.qr-ring-b').opacity },
      halo: { name: g('.qr-halo').animationName, opacity: +g('.qr-halo').opacity },
    };
  });
  check('减少动态偏好下波纹停止并保持静态圆环', reduced.ringA.name === 'none' && reduced.ringB.name === 'none' && reduced.halo.name === 'none' && reduced.ringA.opacity === 0.36 && reduced.ringB.opacity === 0.22 && reduced.halo.opacity === 1, JSON.stringify(reduced));
  await page.emulateMediaFeatures([]);

  check('页面无 JS 运行时错误', pageErrors.length === 0, pageErrors.join(' | '));

  const failed = results.filter((r) => !r.pass);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  fs.writeFileSync(path.join(__dirname, 'verify-results.json'), JSON.stringify(results, null, 2));
  await browser.close();
  server.close();
  process.exitCode = failed.length ? 1 : 0;
})();
