/* ==========================================================================
   OMS 考试客户端 · 考生登录界面原型
   Lightweight interactions for design review only: switch methods, open the
   mini-program QR popover, validate the ID/password form, and preview the
   unbound-seat state with ?seats=none. No login request is sent to a server.
   ========================================================================== */

(function () {
  'use strict';

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

  const appWindow = $('#appWindow');
  const initialParams = new URLSearchParams(window.location.search);

  /* ------------------------------------------------------------------------
     Tabs — the QR pane is persistent; these are the three login methods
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
     One-click login: bound seats vs. unbound empty state.
     The client receives this state from the server; the prototype previews
     the empty state with ?seats=none.
     ------------------------------------------------------------------------ */

  const oneClickBound = $('#oneClickBound');
  const oneClickEmpty = $('#oneClickEmpty');
  const noBoundSeats = initialParams.get('seats') === 'none';

  oneClickBound.hidden = noBoundSeats;
  oneClickEmpty.hidden = !noBoundSeats;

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
     Exam code: query first, then let the candidate fill in their information
     ------------------------------------------------------------------------ */

  const examQueryForm = $('#examQueryForm');
  const examCodeInput = $('#examCodeInput');
  const examCodeError = $('#examCodeError');
  const querySubmit = $('#querySubmit');
  const examReset = $('#examReset');
  const examDateText = $('#examDateText');
  const examResultText = $('#examResultText');
  const candidateGhost = $('#candidateGhost');
  const candidateCard = $('#candidateCard');
  const candidateForm = $('#candidateForm');
  const orgSelect = $('#orgSelect');
  const orgError = $('#orgError');
  const candidateNo = $('#candidateNo');
  const candidateNoError = $('#candidateNoError');
  const candidateName = $('#candidateName');
  const candidateNameError = $('#candidateNameError');

  let examFound = false;

  function syncQueryButton() {
    querySubmit.classList.toggle('btn-primary', !examFound);
    querySubmit.classList.toggle('btn-tinted', examFound);
    querySubmit.textContent = examFound ? '重新查询' : '查询考试';
  }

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

  function showCandidateCard() {
    candidateGhost.hidden = true;
    candidateCard.hidden = false;
    candidateCard.classList.remove('is-entering');
    void candidateCard.offsetWidth;
    candidateCard.classList.add('is-entering');
  }

  function hideCandidateCard() {
    candidateCard.hidden = true;
    candidateCard.classList.remove('is-entering');
    candidateGhost.hidden = false;
  }

  function invalidateExamResult() {
    if (!examFound) return;
    examFound = false;
    hideCandidateCard();
    syncQueryButton();
  }

  examQueryForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const code = examCodeInput.value.trim();
    setError(examCodeInput, examCodeError, code ? '' : '请输入考试号');
    if (!code) {
      examCodeInput.focus();
      return;
    }

    // A newly queried exam starts with an empty candidate form.
    clearCandidateFields();
    examResultText.textContent = `${examDateText.textContent.trim()} · 考试号 ${code}`;
    examFound = true;
    showCandidateCard();
    syncQueryButton();
  });

  examCodeInput.addEventListener('input', () => {
    setError(examCodeInput, examCodeError, '');
    invalidateExamResult();
  });

  orgSelect.addEventListener('change', () => {
    orgSelect.classList.toggle('is-placeholder', !orgSelect.value);
    setError(orgSelect, orgError, '');
  });

  candidateNo.addEventListener('input', () => setError(candidateNo, candidateNoError, ''));
  candidateName.addEventListener('input', () => setError(candidateName, candidateNameError, ''));

  candidateForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!examFound) return;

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

  examReset.addEventListener('click', () => {
    examCodeInput.value = '';
    setError(examCodeInput, examCodeError, '');
    clearCandidateFields();
    examFound = false;
    hideCandidateCard();
    syncQueryButton();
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
     Help sheet
     ------------------------------------------------------------------------ */

  const helpDialog = $('#helpDialog');
  const helpOpen = $('#helpOpen');
  const helpClose = $('#helpClose');
  const helpDone = $('#helpDone');
  let helpReturnFocus = null;

  function openHelp() {
    helpReturnFocus = document.activeElement;
    const rect = appWindow.getBoundingClientRect();
    helpDialog.style.setProperty('--sheet-top', `${Math.max(8, Math.round(rect.top))}px`);
    helpDialog.showModal();
    helpClose.focus({ preventScroll: true });
  }

  helpOpen.addEventListener('click', openHelp);
  helpClose.addEventListener('click', () => helpDialog.close());
  helpDone.addEventListener('click', () => helpDialog.close());

  helpDialog.addEventListener('click', (event) => {
    if (event.target !== helpDialog) return;
    const rect = helpDialog.getBoundingClientRect();
    const inside =
      event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
    if (!inside) helpDialog.close();
  });

  helpDialog.addEventListener('close', () => {
    if (helpReturnFocus && typeof helpReturnFocus.focus === 'function') {
      helpReturnFocus.focus({ preventScroll: true });
    }
    helpReturnFocus = null;
  });

  /* ------------------------------------------------------------------------
     Initial state
     ------------------------------------------------------------------------ */

  syncQueryButton();
  activateTab(initialParams.get('tab') || TAB_NAMES[0], { updateURL: false });
})();
