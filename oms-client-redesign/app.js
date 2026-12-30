/* ==========================================================================
   OMS 考试客户端 · 考生登录界面原型
   Lightweight interactions for design review only: switch methods, switch
   the mobile/client application flow, preview bound-seat scrolling, open the
   mini-program QR popover, validate the ID/password form, and preview the
   unbound-seat state with ?seats=none. No login request is sent to a server.
   ========================================================================== */

(function () {
  'use strict';

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

  const initialParams = new URLSearchParams(window.location.search);

  /* ------------------------------------------------------------------------
     Tabs — the QR pane is persistent; these are the four login methods
     ------------------------------------------------------------------------ */

  const tabList = $('#loginTabs');
  const tabs = $$('.segment', tabList);
  const panels = $$('.panel');
  const TAB_NAMES = tabs.map((tab) => tab.dataset.tab);
  let activeTab = TAB_NAMES[0];

  function rememberTab(name) {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', name);
      window.history.replaceState(null, '', url.toString());
    } catch (error) {
      /* Local file URLs can reject history updates; the UI still works. */
    }
  }

  function activateTab(name, options = {}) {
    const { focus = false, updateURL = true } = options;
    const nextName = TAB_NAMES.includes(name) ? name : TAB_NAMES[0];
    const index = TAB_NAMES.indexOf(nextName);

    activeTab = nextName;
    tabList.style.setProperty('--seg-index', String(index));

    tabs.forEach((tab, tabIndex) => {
      const selected = tabIndex === index;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      if (selected && focus) tab.focus({ preventScroll: true });
    });

    panels.forEach((panel) => {
      const selected = panel.dataset.panel === nextName;
      if (selected) {
        panel.classList.remove('is-active');
        panel.hidden = false;
        // Restart the entry animation when a panel is shown again.
        void panel.offsetWidth;
        panel.classList.add('is-active');
      } else {
        panel.hidden = true;
        panel.classList.remove('is-active');
      }
    });

    syncBoundSeatsScroll();

    if (updateURL) rememberTab(nextName);
  }

  tabList.addEventListener('click', (event) => {
    const tab = event.target.closest('.segment');
    if (tab) activateTab(tab.dataset.tab);
  });

  tabList.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();

    let index = TAB_NAMES.indexOf(activeTab);
    if (event.key === 'ArrowLeft') index = (index - 1 + TAB_NAMES.length) % TAB_NAMES.length;
    else if (event.key === 'ArrowRight') index = (index + 1) % TAB_NAMES.length;
    else if (event.key === 'Home') index = 0;
    else index = TAB_NAMES.length - 1;

    activateTab(TAB_NAMES[index], { focus: true });
  });

  /* ------------------------------------------------------------------------
     Application login — mobile application / client application
     ------------------------------------------------------------------------ */

  const applyTabList = $('#applyTabs');
  const applyTabButtons = $$('.subsegment', applyTabList);
  const applyPanels = $$('.apply-panel');
  const APPLY_NAMES = applyTabButtons.map((tab) => tab.dataset.applyTab);
  let activeApply = APPLY_NAMES[0];

  function rememberApply(name) {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('apply', name);
      window.history.replaceState(null, '', url.toString());
    } catch (error) {
      /* Local file URLs can reject history updates; the UI still works. */
    }
  }

  function activateApply(name, options = {}) {
    const { focus = false, updateURL = true } = options;
    const nextName = APPLY_NAMES.includes(name) ? name : APPLY_NAMES[0];
    const index = APPLY_NAMES.indexOf(nextName);

    activeApply = nextName;
    applyTabList.style.setProperty('--sub-index', String(index));

    applyTabButtons.forEach((tab, tabIndex) => {
      const selected = tabIndex === index;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      if (selected && focus) tab.focus({ preventScroll: true });
    });

    applyPanels.forEach((applyPanel) => {
      const selected = applyPanel.dataset.applyPanel === nextName;
      if (selected) {
        applyPanel.hidden = false;
        applyPanel.classList.remove('is-active');
        void applyPanel.offsetWidth;
        applyPanel.classList.add('is-active');
      } else {
        applyPanel.hidden = true;
        applyPanel.classList.remove('is-active');
      }
    });

    if (updateURL) rememberApply(nextName);
  }

  applyTabList.addEventListener('click', (event) => {
    const tab = event.target.closest('.subsegment');
    if (tab) activateApply(tab.dataset.applyTab);
  });

  applyTabList.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();

    let index = APPLY_NAMES.indexOf(activeApply);
    if (event.key === 'ArrowLeft') index = (index - 1 + APPLY_NAMES.length) % APPLY_NAMES.length;
    else if (event.key === 'ArrowRight') index = (index + 1) % APPLY_NAMES.length;
    else if (event.key === 'Home') index = 0;
    else index = APPLY_NAMES.length - 1;

    activateApply(APPLY_NAMES[index], { focus: true });
  });

  /* ------------------------------------------------------------------------
     One-click login: bound seats vs. unbound empty state.
     The client receives this state from the server; the prototype previews
     the empty state with ?seats=none and a longer list with ?seats=many.
     ------------------------------------------------------------------------ */

  const oneClickBound = $('#oneClickBound');
  const oneClickEmpty = $('#oneClickEmpty');
  const boundSeats = $('#boundSeats');
  const boundSeatsWrap = $('#boundSeatsWrap');
  const seatsMode = initialParams.get('seats');
  const noBoundSeats = seatsMode === 'none';

  const EXTRA_BOUND_SEATS = [
    { exam: '2026 年冬季模拟考试 · 第二考场', seat: '2' },
    { exam: '2026 年冬季模拟考试 · 第三考场', seat: '8' },
    { exam: '2026 年冬季模拟考试 · 第四考场', seat: '15' },
    { exam: '2026 年冬季模拟考试 · 第五考场', seat: '21' },
    { exam: '2026 年冬季模拟考试 · 第六考场', seat: '33' },
    { exam: '2026 年冬季模拟考试 · 第七考场', seat: '6' },
    { exam: '2026 年冬季模拟考试 · 第八考场', seat: '18' },
  ];

  function renderExtraBoundSeats() {
    EXTRA_BOUND_SEATS.forEach(({ exam, seat }) => {
      const item = document.createElement('li');
      item.className = 'bound-seat';

      const meta = document.createElement('span');
      meta.className = 'seat-meta';
      const label = document.createElement('span');
      label.className = 'seat-label';
      label.textContent = '考场';
      const name = document.createElement('strong');
      name.className = 'seat-name';
      name.textContent = exam;
      meta.append(label, name);

      const tile = document.createElement('span');
      tile.className = 'seat-tile';
      const tileLabel = document.createElement('span');
      tileLabel.textContent = '座位号';
      const tileNumber = document.createElement('strong');
      tileNumber.textContent = seat;
      tile.append(tileLabel, tileNumber);

      item.append(meta, tile);
      boundSeats.append(item);
    });
  }

  if (seatsMode === 'many') renderExtraBoundSeats();

  oneClickBound.hidden = noBoundSeats;
  oneClickEmpty.hidden = !noBoundSeats;

  /**
   * The bound-seat list is read-only. When it overflows, make the list itself
   * focusable so keyboard users can scroll it, and show a bottom fade while
   * more rows remain below.
   */
  function syncBoundSeatsScroll() {
    if (noBoundSeats || oneClickBound.hidden) return;
    const scrollable = boundSeats.scrollHeight > boundSeats.clientHeight + 1;
    boundSeats.tabIndex = scrollable ? 0 : -1;
    boundSeatsWrap.dataset.moreBelow = String(
      scrollable && boundSeats.scrollTop + boundSeats.clientHeight < boundSeats.scrollHeight - 1
    );
  }

  boundSeats.addEventListener('scroll', syncBoundSeatsScroll, { passive: true });
  window.addEventListener('resize', syncBoundSeatsScroll);

  /* ------------------------------------------------------------------------
     Candidate ID + password
     ------------------------------------------------------------------------ */

  const passwordForm = $('#passwordForm');
  const candidateIdInput = $('#candidateId');
  const candidateIdError = $('#candidateIdError');
  const passwordInput = $('#password');
  const passwordError = $('#passwordError');
  const passwordToggle = $('#passwordToggle');

  function setError(control, errorElement, message) {
    if (message) {
      control.setAttribute('aria-invalid', 'true');
      errorElement.textContent = message;
      errorElement.hidden = false;
    } else {
      control.removeAttribute('aria-invalid');
      errorElement.textContent = '';
      errorElement.hidden = true;
    }
  }

  candidateIdInput.addEventListener('input', () => setError(candidateIdInput, candidateIdError, ''));
  passwordInput.addEventListener('input', () => setError(passwordInput, passwordError, ''));

  passwordToggle.addEventListener('click', () => {
    const showPassword = passwordInput.type === 'password';
    passwordInput.type = showPassword ? 'text' : 'password';
    passwordToggle.classList.toggle('is-visible', showPassword);
    passwordToggle.setAttribute('aria-label', showPassword ? '隐藏密码' : '显示密码');
    passwordToggle.setAttribute('aria-pressed', String(showPassword));
    passwordInput.focus({ preventScroll: true });
  });

  passwordForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const candidateId = candidateIdInput.value.trim();
    const password = passwordInput.value;

    setError(candidateIdInput, candidateIdError, candidateId ? '' : '请输入考号');
    setError(passwordInput, passwordError, password ? '' : '请输入密码');

    if (!candidateId) {
      candidateIdInput.focus();
      return;
    }
    if (!password) {
      passwordInput.focus();
    }
    // The actual login request belongs to the Qt implementation.
  });

  /* ------------------------------------------------------------------------
     Client application: step 1 queries the exam, step 2 shows the exam info
     (with a back control and a collapsible notice) and the candidate form.
     ------------------------------------------------------------------------ */

  const examQueryForm = $('#examQueryForm');
  const examCodeInput = $('#examCodeInput');
  const examCodeError = $('#examCodeError');
  const examQueryCard = $('#examQueryCard');
  const candidateGhost = $('#candidateGhost');
  const examInfoCard = $('#examInfoCard');
  const examInfoName = $('#examInfoName');
  const examNotice = $('#examNotice');
  const examBack = $('#examBack');
  const candidateCard = $('#candidateCard');
  const candidateForm = $('#candidateForm');
  const orgSelect = $('#orgSelect');
  const orgError = $('#orgError');
  const candidateNo = $('#candidateNo');
  const candidateNoError = $('#candidateNoError');
  const candidateName = $('#candidateName');
  const candidateNameError = $('#candidateNameError');

  let examCodeForStepTwo = '';

  function clearCandidateErrors() {
    setError(orgSelect, orgError, '');
    setError(candidateNo, candidateNoError, '');
    setError(candidateName, candidateNameError, '');
  }

  function clearCandidateFields() {
    orgSelect.value = '';
    orgSelect.classList.add('is-placeholder');
    candidateNo.value = '';
    candidateName.value = '';
    clearCandidateErrors();
  }

  function playCardEntry(card) {
    card.classList.remove('is-entering');
    void card.offsetWidth;
    card.classList.add('is-entering');
  }

  function showExamStep() {
    examQueryCard.hidden = true;
    candidateGhost.hidden = true;
    examInfoCard.hidden = false;
    candidateCard.hidden = false;
    playCardEntry(examInfoCard);
    playCardEntry(candidateCard);
    examInfoName.focus({ preventScroll: true });
  }

  function showQueryStep() {
    examInfoCard.hidden = true;
    candidateCard.hidden = true;
    examInfoCard.classList.remove('is-entering');
    candidateCard.classList.remove('is-entering');
    examQueryCard.hidden = false;
    candidateGhost.hidden = false;
    examCodeInput.focus({ preventScroll: true });
  }

  examQueryForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const code = examCodeInput.value.trim();
    setError(examCodeInput, examCodeError, code ? '' : '请输入考试号');
    if (!code) {
      examCodeInput.focus();
      return;
    }

    // Returning to the same exam keeps the candidate fields; switching to
    // another exam starts with a clean form and a collapsed notice.
    if (code !== examCodeForStepTwo) {
      examCodeForStepTwo = code;
      clearCandidateFields();
      examNotice.open = false;
    }

    showExamStep();
  });

  examCodeInput.addEventListener('input', () => setError(examCodeInput, examCodeError, ''));

  examBack.addEventListener('click', showQueryStep);

  orgSelect.addEventListener('change', () => {
    orgSelect.classList.toggle('is-placeholder', !orgSelect.value);
    setError(orgSelect, orgError, '');
  });

  candidateNo.addEventListener('input', () => setError(candidateNo, candidateNoError, ''));
  candidateName.addEventListener('input', () => setError(candidateName, candidateNameError, ''));

  candidateForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (candidateCard.hidden) return;

    const org = orgSelect.value;
    const no = candidateNo.value.trim();
    const name = candidateName.value.trim();

    setError(orgSelect, orgError, org ? '' : '请选择单位');
    setError(candidateNo, candidateNoError, no ? '' : '请输入考号');
    setError(candidateName, candidateNameError, name ? '' : '请输入姓名');

    if (!org) {
      orgSelect.focus();
      return;
    }
    if (!no) {
      candidateNo.focus();
      return;
    }
    if (!name) {
      candidateName.focus();
    }
    // Submission to the server belongs to the Qt implementation.
  });

  /* ------------------------------------------------------------------------
     WeChat mini-program QR popover (bottom bar)
     ------------------------------------------------------------------------ */

  const miniQr = $('#miniQr');
  const miniQrButton = $('#miniQrButton');
  const miniQrPopover = $('#miniQrPopover');
  const miniQrClose = $('#miniQrClose');

  function openMiniQr() {
    miniQrPopover.hidden = false;
    miniQrButton.setAttribute('aria-expanded', 'true');
    miniQrClose.focus({ preventScroll: true });
  }

  function closeMiniQr(options = {}) {
    const { restoreFocus = false } = options;
    if (miniQrPopover.hidden) return;
    miniQrPopover.hidden = true;
    miniQrButton.setAttribute('aria-expanded', 'false');
    if (restoreFocus) miniQrButton.focus({ preventScroll: true });
  }

  miniQrButton.addEventListener('click', () => {
    if (miniQrPopover.hidden) openMiniQr();
    else closeMiniQr({ restoreFocus: true });
  });

  miniQrClose.addEventListener('click', () => closeMiniQr({ restoreFocus: true }));

  document.addEventListener('pointerdown', (event) => {
    if (!miniQrPopover.hidden && !miniQr.contains(event.target)) closeMiniQr();
  });

  miniQr.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !miniQrPopover.hidden) {
      event.preventDefault();
      event.stopPropagation();
      closeMiniQr({ restoreFocus: true });
    }
  });

  miniQr.addEventListener('focusout', () => {
    window.setTimeout(() => {
      if (!miniQrPopover.hidden && !miniQr.contains(document.activeElement)) closeMiniQr();
    }, 0);
  });

  /* ------------------------------------------------------------------------
     Startup: show a loading screen while the local file integrity check runs.
     The client QR code is only revealed after the check completes.
     Preview states: ?boot=loading (frozen) / ?boot=ready (skip) / default auto.
     ------------------------------------------------------------------------ */

  const bootView = $('#bootView');
  const bootProgress = $('#bootProgress');
  const bootProgressFill = $('#bootProgressFill');
  const bootPercent = $('#bootPercent');
  const bootStatus = $('#bootStatus');
  const loginPanels = $('#loginPanels');
  const pageSubtitle = $('#pageSubtitle');
  const qrImage = $('#qrImage');
  const qrPlaceholder = $('#qrPlaceholder');
  const bootMode = initialParams.get('boot');
  const BOOT_DURATION = 2400;
  let bootTicker = null;
  let bootFinishTimer = null;

  function paintBootProgress(percent) {
    const value = Math.max(0, Math.min(100, Math.round(percent)));
    bootProgressFill.style.width = `${value}%`;
    bootProgress.setAttribute('aria-valuenow', String(value));
    bootProgress.setAttribute('aria-valuetext', `${value}%`);
    bootPercent.textContent = `${value}%`;
  }

  function setBootLoading() {
    bootView.hidden = false;
    tabList.hidden = true;
    loginPanels.hidden = true;
    pageSubtitle.textContent = '正在准备考试环境，请稍候。';
    qrImage.hidden = true;
    qrImage.classList.remove('is-generated');
    qrPlaceholder.hidden = false;
  }

  function setBootReady() {
    bootView.hidden = true;
    tabList.hidden = false;
    loginPanels.hidden = false;
    pageSubtitle.textContent = '请选择登录方式。';
    qrPlaceholder.hidden = true;
    qrImage.hidden = false;
    qrImage.classList.remove('is-generated');
    void qrImage.offsetWidth;
    qrImage.classList.add('is-generated');
    syncBoundSeatsScroll();
  }

  function finishBoot() {
    if (bootTicker) {
      window.clearInterval(bootTicker);
      bootTicker = null;
    }
    if (bootFinishTimer) {
      window.clearTimeout(bootFinishTimer);
      bootFinishTimer = null;
    }
    setBootReady();
  }

  function startBoot() {
    setBootLoading();

    if (bootMode === 'loading') {
      bootStatus.textContent = '正在校验客户端文件…';
      paintBootProgress(64);
      return;
    }

    if (bootMode === 'ready') {
      bootStatus.textContent = '检查完成';
      paintBootProgress(100);
      finishBoot();
      return;
    }

    // Default (or ?boot=auto): simulate the local integrity check, then enter login.
    const startedAt = performance.now();
    bootStatus.textContent = '正在校验客户端文件…';
    paintBootProgress(0);
    bootTicker = window.setInterval(() => {
      const elapsed = performance.now() - startedAt;
      paintBootProgress((elapsed / BOOT_DURATION) * 100);
      if (elapsed >= BOOT_DURATION) {
        window.clearInterval(bootTicker);
        bootTicker = null;
        bootStatus.textContent = '检查完成';
        paintBootProgress(100);
        bootFinishTimer = window.setTimeout(finishBoot, 200);
      }
    }, 40);
  }

  /* ------------------------------------------------------------------------
     Initial state
     ------------------------------------------------------------------------ */

  activateApply(initialParams.get('apply') || APPLY_NAMES[0], { updateURL: false });
  activateTab(initialParams.get('tab') || TAB_NAMES[0], { updateURL: false });
  syncBoundSeatsScroll();
  startBoot();
})();
