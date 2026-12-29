(function () {
  'use strict';

  const root = document.documentElement;
  const query = new URLSearchParams(window.location.search);
  const hasExplicitTheme = query.get('theme') === 'light' || query.get('theme') === 'dark';

  /* ------------------------------------------------------------------------
     Appearance
     ------------------------------------------------------------------------ */

  const themeButtons = Array.from(document.querySelectorAll('[data-theme-toggle]'));
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  let themeChosenByHand = false;

  function syncThemeUI() {
    const theme = root.dataset.theme === 'dark' ? 'dark' : 'light';
    const targetName = theme === 'dark' ? '浅色' : '深色';
    for (const button of themeButtons) {
      button.setAttribute('aria-label', `切换到${targetName}外观`);
      button.setAttribute('title', `切换到${targetName}外观`);
    }
    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.setAttribute('content', theme === 'dark' ? '#0a110f' : '#f2f6f4');
  }

  function setTheme(theme) {
    root.dataset.theme = theme === 'dark' ? 'dark' : 'light';
    syncThemeUI();
  }

  for (const button of themeButtons) {
    button.addEventListener('click', function () {
      themeChosenByHand = true;
      setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');
    });
  }

  if (typeof systemTheme.addEventListener === 'function') {
    systemTheme.addEventListener('change', function (event) {
      if (themeChosenByHand || hasExplicitTheme) return;
      setTheme(event.matches ? 'dark' : 'light');
    });
  }

  syncThemeUI();

  /* ------------------------------------------------------------------------
     Preparation steps (tabs)
     ------------------------------------------------------------------------ */

  const stepTabs = Array.from(document.querySelectorAll('.prep-tab[role="tab"]'));
  const stepPanels = Array.from(document.querySelectorAll('.prep-panel[role="tabpanel"]'));
  const stepKeys = stepTabs.map((tab) => tab.dataset.step);

  function replaceQueryParam(key, value) {
    try {
      const url = new URL(window.location.href);
      if (value === null) url.searchParams.delete(key);
      else url.searchParams.set(key, value);
      window.history.replaceState(null, '', url);
    } catch (error) {
      /* Local history URLs can be unavailable under file://; the state still works. */
    }
  }

  function selectStep(key, options) {
    const settings = options || {};
    const selected =
      stepTabs.find((tab) => tab.dataset.step === key) ||
      stepTabs.find((tab) => tab.dataset.step === 'timeline') ||
      stepTabs[0];
    if (!selected) return;

    for (const tab of stepTabs) {
      const isSelected = tab === selected;
      tab.setAttribute('aria-selected', String(isSelected));
      tab.tabIndex = isSelected ? 0 : -1;
    }

    const panelId = selected.getAttribute('aria-controls');
    for (const panel of stepPanels) {
      panel.hidden = panel.id !== panelId;
    }

    if (settings.focus) selected.focus();
    if (settings.updateUrl !== false) replaceQueryParam('step', selected.dataset.step);
  }

  stepTabs.forEach(function (tab, index) {
    tab.addEventListener('click', function () {
      selectStep(tab.dataset.step);
    });

    tab.addEventListener('keydown', function (event) {
      let nextIndex = null;
      switch (event.key) {
        case 'ArrowRight':
        case 'ArrowDown':
          nextIndex = (index + 1) % stepTabs.length;
          break;
        case 'ArrowLeft':
        case 'ArrowUp':
          nextIndex = (index - 1 + stepTabs.length) % stepTabs.length;
          break;
        case 'Home':
          nextIndex = 0;
          break;
        case 'End':
          nextIndex = stepTabs.length - 1;
          break;
        default:
          return;
      }
      event.preventDefault();
      selectStep(stepTabs[nextIndex].dataset.step, { focus: true });
    });
  });

  const initialStep = stepKeys.includes(query.get('step')) ? query.get('step') : 'timeline';
  selectStep(initialStep, { updateUrl: false });

  /* ------------------------------------------------------------------------
     Entry links, QR dialog and copy feedback
     ------------------------------------------------------------------------ */

  const ENTRIES = {
    candidate: {
      label: '考生入口',
      title: '考生入口二维码',
      desc: '考生扫描二维码，或打开链接进入考试。请使用考号与密码登录。',
      url: 'https://oms.pintia.cn/exam/7K2M9A',
      qr: 'assets/qr-candidate.svg',
      copied: '已复制考生入口链接',
    },
    proctor: {
      label: '监考入口',
      title: '监考入口二维码',
      desc: '监考员扫描二维码，或打开链接进入本场考试的监考工作台。',
      url: 'https://oms.pintia.cn/proctor/7K2M9A',
      qr: 'assets/qr-proctor.svg',
      copied: '已复制监考入口链接',
    },
  };

  const qrDialog = document.getElementById('qrDialog');
  const processDialog = document.getElementById('processDialog');
  const qrDialogAudience = document.getElementById('qrDialogAudience');
  const qrDialogTitle = document.getElementById('qrDialogTitle');
  const qrDialogDesc = document.getElementById('qrDialogDesc');
  const qrDialogImage = document.getElementById('qrDialogImage');
  const qrDialogUrl = document.getElementById('qrDialogUrl');
  const qrDialogCopy = document.getElementById('qrDialogCopy');
  const qrDialogCopyLabel = document.getElementById('qrDialogCopyLabel');
  const qrDialogFeedback = document.getElementById('qrDialogFeedback');
  const processOpen = document.getElementById('processOpen');
  const toast = document.getElementById('toast');
  const toastText = document.getElementById('toastText');
  let toastTimer = 0;
  let feedbackTimer = 0;

  function fillQrDialog(key) {
    const entry = ENTRIES[key];
    if (!entry) return;
    qrDialogAudience.textContent = entry.label;
    qrDialogTitle.textContent = entry.title;
    qrDialogDesc.textContent = entry.desc;
    qrDialogImage.src = entry.qr;
    qrDialogImage.alt = entry.title;
    qrDialogUrl.textContent = entry.url;
    qrDialogCopy.dataset.copy = key;
    qrDialogCopyLabel.textContent = '复制链接';
    qrDialogFeedback.textContent = '';
    qrDialogFeedback.classList.remove('is-error');
  }

  function openQrDialog(key) {
    if (!ENTRIES[key]) return;
    fillQrDialog(key);
    if (!qrDialog.open) qrDialog.showModal();
  }

  for (const button of document.querySelectorAll('[data-qr]')) {
    button.addEventListener('click', function () {
      openQrDialog(button.dataset.qr);
    });
  }

  if (processOpen) {
    processOpen.addEventListener('click', function () {
      if (!processDialog.open) processDialog.showModal();
    });
  }

  for (const button of document.querySelectorAll('[data-dialog-close]')) {
    button.addEventListener('click', function () {
      const dialog = button.closest('dialog');
      if (dialog && dialog.open) dialog.close();
    });
  }

  for (const dialog of [processDialog, qrDialog]) {
    dialog.addEventListener('click', function (event) {
      if (event.target === dialog) dialog.close();
    });
  }

  function showToast(message, kind) {
    const type = kind === 'error' ? 'error' : 'success';
    toast.dataset.kind = type;
    toastText.textContent = message;
    toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.classList.remove('is-visible');
    }, 3000);
  }

  function showQrFeedback(message, isError) {
    qrDialogFeedback.textContent = message;
    qrDialogFeedback.classList.toggle('is-error', Boolean(isError));
    window.clearTimeout(feedbackTimer);
    feedbackTimer = window.setTimeout(function () {
      qrDialogFeedback.textContent = '';
      qrDialogFeedback.classList.remove('is-error');
    }, 3200);
  }

  async function copyToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (error) {
        /* Fall through to the selection-based fallback. */
      }
    }
    try {
      const helper = document.createElement('textarea');
      helper.value = text;
      helper.setAttribute('readonly', '');
      helper.setAttribute('aria-hidden', 'true');
      helper.style.position = 'fixed';
      helper.style.top = '0';
      helper.style.left = '-9999px';
      document.body.appendChild(helper);
      helper.select();
      const copied = document.execCommand('copy');
      helper.remove();
      return copied;
    } catch (error) {
      return false;
    }
  }

  async function handleCopy(key, button) {
    const entry = ENTRIES[key];
    if (!entry) return;
    const copied = await copyToClipboard(entry.url);

    if (button.id === 'qrDialogCopy') {
      if (copied) showQrFeedback('链接已复制到剪贴板');
      else showQrFeedback('复制失败，请手动选择上方链接复制。', true);
      return;
    }

    if (copied) showToast(entry.copied);
    else showToast('复制失败，请打开二维码让考生或监考员扫码。', 'error');
  }

  for (const button of document.querySelectorAll('[data-copy]')) {
    button.addEventListener('click', function () {
      handleCopy(button.dataset.copy, button);
    });
  }

  /* ------------------------------------------------------------------------
     Page navigation highlighting
     ------------------------------------------------------------------------ */

  const navLinks = Array.from(document.querySelectorAll('[data-nav-link]'));
  const navSections = Array.from(document.querySelectorAll('[data-nav-section]'));
  let navFrame = 0;

  function setActiveNav(id) {
    for (const link of navLinks) {
      const active = link.dataset.navLink === id;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }

  function updateActiveNav() {
    navFrame = 0;
    if (navSections.length === 0) return;
    const marker = window.scrollY + (window.innerWidth <= 1279 ? 150 : 120);
    let activeId = navSections[0].id;
    for (const section of navSections) {
      if (section.getBoundingClientRect().top + window.scrollY <= marker) activeId = section.id;
    }
    const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    if (atBottom) activeId = navSections[navSections.length - 1].id;
    setActiveNav(activeId);
  }

  function queueActiveNavUpdate() {
    if (navFrame) return;
    navFrame = window.requestAnimationFrame(updateActiveNav);
  }

  window.addEventListener('scroll', queueActiveNavUpdate, { passive: true });
  window.addEventListener('resize', queueActiveNavUpdate);
  updateActiveNav();

  /* ------------------------------------------------------------------------
     Shareable prototype states
     ?step=timeline|topics|rooms|login|candidates
     ?dialog=process|qr-candidate|qr-proctor
     ------------------------------------------------------------------------ */

  const initialDialog = query.get('dialog');
  window.requestAnimationFrame(function () {
    if (initialDialog === 'process') {
      if (!processDialog.open) processDialog.showModal();
    } else if (initialDialog === 'qr-candidate' || initialDialog === 'qr-proctor') {
      openQrDialog(initialDialog === 'qr-proctor' ? 'proctor' : 'candidate');
    }
  });
})();
