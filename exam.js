/* ==========================================================================
   OMS 考试客户端 · 登录后的考试界面原型
   Lightweight interactions for design review only: browser zoom, a simulated
   page reload, the bottom-right client QR hover card, and the end-exam
   confirmation. The proctoring camera overlay is always shown — students
   cannot collapse it. The embedded PTA page, camera stream, and exam
   submission are owned by the real client; nothing is sent to a server.
   Preview states: ?theme=light|dark, ?state=ended.
   ========================================================================== */

(function () {
  'use strict';

  const $ = (selector, scope = document) => scope.querySelector(selector);

  const initialParams = new URLSearchParams(window.location.search);

  const examWindow = $('#examWindow');
  const examStatePill = $('#examStatePill');
  const examStateText = $('#examStateText');
  const browserChrome = $('#browserChrome');
  const browserStage = $('#browserStage');
  const browserStatus = $('#browserStatus');
  const webViewport = $('#webViewport');
  const webPage = $('#webPage');
  const webProgress = $('#webProgress');
  const reloadButton = $('#reloadButton');
  const zoomOut = $('#zoomOut');
  const zoomIn = $('#zoomIn');
  const zoomValue = $('#zoomValue');
  const endExamButton = $('#endExamButton');
  const endDialog = $('#endDialog');
  const endCancel = $('#endCancel');
  const endConfirm = $('#endConfirm');
  const endedView = $('#endedView');
  const endedTitle = $('#endedTitle');
  const examQr = $('#examQr');
  const clientQrButton = $('#clientQrButton');
  const clientQrPopover = $('#clientQrPopover');
  const clientQrClose = $('#clientQrClose');

  const ZOOM_LEVELS = [80, 90, 100, 110, 125];
  const DEFAULT_ZOOM_INDEX = 2;
  const RELOAD_DURATION = 650;

  let zoomIndex = DEFAULT_ZOOM_INDEX;
  let reloadTimer = null;
  let qrCloseTimer = null;
  let ended = false;
  let ending = false;

  function rememberParam(name, value) {
    try {
      const url = new URL(window.location.href);
      if (value === null) url.searchParams.delete(name);
      else url.searchParams.set(name, value);
      window.history.replaceState(null, '', url.toString());
    } catch (error) {
      /* Local file URLs can reject history updates; the UI still works. */
    }
  }

  /* ------------------------------------------------------------------------
     Browser zoom
     ------------------------------------------------------------------------ */

  function applyZoom(nextIndex, options = {}) {
    const { announce = true } = options;
    const bounded = Math.max(0, Math.min(ZOOM_LEVELS.length - 1, nextIndex));
    zoomIndex = bounded;

    const level = ZOOM_LEVELS[zoomIndex];
    webPage.style.zoom = `${level}%`;
    zoomValue.textContent = `${level}%`;
    zoomOut.disabled = zoomIndex === 0;
    zoomIn.disabled = zoomIndex === ZOOM_LEVELS.length - 1;

    if (announce) browserStatus.textContent = `页面缩放 ${level}%`;
  }

  zoomOut.addEventListener('click', () => applyZoom(zoomIndex - 1));
  zoomIn.addEventListener('click', () => applyZoom(zoomIndex + 1));

  /* ------------------------------------------------------------------------
     Simulated page reload
     ------------------------------------------------------------------------ */

  function resetReloadVisuals() {
    reloadButton.classList.remove('is-reloading');
    webProgress.hidden = true;
    webProgress.classList.remove('is-running');
    webViewport.removeAttribute('aria-busy');
  }

  function reloadPage() {
    if (ended) return;

    if (reloadTimer) window.clearTimeout(reloadTimer);
    resetReloadVisuals();

    reloadButton.classList.add('is-reloading');
    webProgress.hidden = false;
    // Restart the progress bar animation from the beginning.
    void webProgress.offsetWidth;
    webProgress.classList.add('is-running');
    webViewport.setAttribute('aria-busy', 'true');
    browserStatus.textContent = '正在刷新页面…';

    reloadTimer = window.setTimeout(() => {
      reloadTimer = null;
      resetReloadVisuals();
      browserStatus.textContent = '页面已刷新';
    }, RELOAD_DURATION);
  }

  reloadButton.addEventListener('click', reloadPage);

  /* ------------------------------------------------------------------------
     Client QR entry (bottom-right)
     Hovering the button shows the client QR above it; activating the button
     and using the keyboard works too. The pointer can move into the popover
     without closing it.
     ------------------------------------------------------------------------ */

  function clearQrTimer() {
    if (qrCloseTimer) {
      window.clearTimeout(qrCloseTimer);
      qrCloseTimer = null;
    }
  }

  function openQr() {
    clearQrTimer();
    if (!clientQrPopover.hidden) return;
    clientQrPopover.hidden = false;
    clientQrButton.setAttribute('aria-expanded', 'true');
  }

  function closeQr(options = {}) {
    const { restoreFocus = false } = options;
    clearQrTimer();
    if (clientQrPopover.hidden) return;
    clientQrPopover.hidden = true;
    clientQrButton.setAttribute('aria-expanded', 'false');
    if (restoreFocus) clientQrButton.focus({ preventScroll: true });
  }

  function scheduleQrClose() {
    clearQrTimer();
    qrCloseTimer = window.setTimeout(() => {
      qrCloseTimer = null;
      if (examQr.matches(':hover') || examQr.contains(document.activeElement)) return;
      closeQr();
    }, 140);
  }

  examQr.addEventListener('pointerenter', openQr);
  examQr.addEventListener('pointerleave', scheduleQrClose);
  clientQrButton.addEventListener('click', openQr);
  clientQrClose.addEventListener('click', () => closeQr({ restoreFocus: true }));
  examQr.addEventListener('focusout', () => {
    window.setTimeout(() => {
      if (!examQr.contains(document.activeElement) && !examQr.matches(':hover')) closeQr();
    }, 0);
  });
  document.addEventListener('pointerdown', (event) => {
    if (!clientQrPopover.hidden && !examQr.contains(event.target)) closeQr();
  });

  /* ------------------------------------------------------------------------
     End exam: confirmation dialog → ended state
     Ending the exam is destructive, so it always asks first and defaults the
     focus to "继续考试". Esc and a backdrop click both return to the exam.
     ------------------------------------------------------------------------ */

  function openEndDialog() {
    if (ended || endDialog.open) return;
    closeQr();
    if (typeof endDialog.showModal === 'function') endDialog.showModal();
    else endDialog.setAttribute('open', '');
    endCancel.focus({ preventScroll: true });
  }

  function closeEndDialog() {
    if (endDialog.open) endDialog.close('cancel');
    else endDialog.removeAttribute('open');
  }

  function finishExam(options = {}) {
    const { focus = true } = options;
    if (ended) return;

    ended = true;
    closeQr();
    if (reloadTimer) {
      window.clearTimeout(reloadTimer);
      reloadTimer = null;
    }
    resetReloadVisuals();

    browserChrome.hidden = true;
    browserStage.hidden = true;
    endedView.hidden = false;

    examStatePill.classList.add('is-ended');
    examStateText.textContent = '已结束';
    examWindow.setAttribute('aria-label', 'OMS 考试客户端 · 考试已结束');
    document.title = 'OMS 考试客户端 · 考试已结束';
    rememberParam('state', 'ended');

    if (focus) endedTitle.focus({ preventScroll: true });
  }

  endExamButton.addEventListener('click', openEndDialog);

  endCancel.addEventListener('click', () => closeEndDialog());

  endConfirm.addEventListener('click', () => {
    if (ended) return;
    ending = true;
    closeQr();
    if (endDialog.open) endDialog.close('confirm');
    else endDialog.removeAttribute('open');
    finishExam();
  });

  endDialog.addEventListener('close', () => {
    // Esc / "继续考试" / backdrop: give focus back to the opener.
    if (!ending) endExamButton.focus({ preventScroll: true });
  });

  endDialog.addEventListener('click', (event) => {
    // Clicks on the ::backdrop are dispatched with the dialog as the target.
    if (event.target === endDialog) closeEndDialog();
  });

  /* ------------------------------------------------------------------------
     Browser keyboard shortcuts (zooming and reload) while the exam is live
     ------------------------------------------------------------------------ */

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !endDialog.open && !clientQrPopover.hidden) {
      event.preventDefault();
      event.stopPropagation();
      closeQr({ restoreFocus: examQr.contains(document.activeElement) });
      return;
    }

    if (ended || endDialog.open || event.altKey) return;

    const mod = event.ctrlKey || event.metaKey;
    const key = event.key.toLowerCase();

    if (event.key === 'F5' || (mod && key === 'r')) {
      event.preventDefault();
      reloadPage();
      return;
    }

    if (!mod) return;

    if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      applyZoom(zoomIndex + 1);
    } else if (event.key === '-' || event.key === '_') {
      event.preventDefault();
      applyZoom(zoomIndex - 1);
    } else if (event.key === '0') {
      event.preventDefault();
      applyZoom(DEFAULT_ZOOM_INDEX);
    }
  });

  /* ------------------------------------------------------------------------
     Initial state
     ------------------------------------------------------------------------ */

  applyZoom(DEFAULT_ZOOM_INDEX, { announce: false });

  if (initialParams.get('state') === 'ended') {
    finishExam({ focus: false });
  }
})();
