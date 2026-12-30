/* ==========================================================================
   OMS 考试客户端 · 设计稿站交互
   Lightweight, dependency-free interactions for the design documents: page
   state switching, the non-admin banner, the final-form dialogs, the photo
   capture states, the WebView popup states, and the hub previews. Nothing is
   sent to a server; the camera image and exam page are static illustrations.
   Preview parameters:
     ?embed=1                 hide the design-doc chrome (used inside iframes)
     ?admin=0                 show the non-admin banner (login / exam)
     login.html?tab=…         qr | password | oneclick | exam  (+ apply, seats, boot, theme)
     exam.html?qr=1|tip=1|menu=1|menu=avatar|photo=ready|end=1|state=ended
     photo-capture.html?state=ready|captured|capturing|failed|no-camera|error|starting
     end-confirm.html?state=default|mismatch|match|copied|after
     message-dialogs.html?kind=info|warning|danger|success&variant=single|confirm&text=short|long
     webview-popup.html?state=ready|loading|menu
   ========================================================================== */

(function () {
  'use strict';

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const initialParams = new URLSearchParams(window.location.search);

  if (initialParams.has('embed')) {
    document.documentElement.classList.add('embed');
  }

  /* ------------------------------------------------------------------------
     URLs, tabs and toast
     ------------------------------------------------------------------------ */

  function updateParams(updates) {
    try {
      const url = new URL(window.location.href);
      Object.keys(updates).forEach((name) => {
        const value = updates[name];
        if (value === null || value === undefined) url.searchParams.delete(name);
        else url.searchParams.set(name, value);
      });
      window.history.replaceState(null, '', url.toString());
    } catch (error) {
      /* Local file URLs can reject history updates; the UI still works. */
    }
  }

  let toastElement = null;
  let toastTimer = null;

  function toast(message, duration = 2400) {
    if (!message) return;
    if (!toastElement) {
      toastElement = document.createElement('div');
      toastElement.className = 'doc-toast';
      toastElement.setAttribute('role', 'status');
      toastElement.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastElement);
    }
    toastElement.textContent = message;
    toastElement.classList.add('is-visible');
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastElement.classList.remove('is-visible');
    }, duration);
  }

  /* State tabs: roving tabindex + arrow keys, click, Home/End. */
  function markTabs(tablist, attribute, activeValue) {
    if (!tablist) return;
    $$('[role="tab"]', tablist).forEach((tab) => {
      const active = tab.getAttribute(attribute) === activeValue;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    });
  }

  function bindTablist(tablist, handler) {
    if (!tablist) return;
    tablist.addEventListener('click', (event) => {
      const tab = event.target.closest('[role="tab"]');
      if (tab && tablist.contains(tab)) handler(tab, false);
    });
    tablist.addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      const tabs = $$('[role="tab"]', tablist);
      if (!tabs.length) return;
      let index = tabs.findIndex((tab) => tab.getAttribute('aria-selected') === 'true');
      if (index < 0) index = 0;
      if (event.key === 'ArrowLeft') index = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === 'ArrowRight') index = (index + 1) % tabs.length;
      else if (event.key === 'Home') index = 0;
      else index = tabs.length - 1;
      event.preventDefault();
      handler(tabs[index], true);
    });
  }

  /* ------------------------------------------------------------------------
     Shared demo actions
     ------------------------------------------------------------------------ */

  document.addEventListener('click', (event) => {
    const help = event.target.closest('[data-doc-action="help"]');
    if (help) {
      event.preventDefault();
      toast('设计稿中不打开外部链接；真实客户端会在浏览器中打开「使用帮助」。');
      return;
    }
    const demo = event.target.closest('[data-doc-demo]');
    if (demo) {
      if (demo.tagName === 'A') event.preventDefault();
      toast(demo.getAttribute('data-doc-demo') || '设计稿演示');
    }
  });

  /* ------------------------------------------------------------------------
     Non-admin banner (login + exam, ?admin=0)
     ------------------------------------------------------------------------ */

  function initAdmin() {
    const toggle = $('#adminToggle');
    const banner = $('#adminBanner');
    if (!banner) return;

    function show(visible, updateUrl = true) {
      banner.hidden = !visible;
      if (toggle) toggle.checked = visible;
      if (updateUrl) updateParams({ admin: visible ? '0' : null });
    }

    show(initialParams.get('admin') === '0', false);
    if (toggle) {
      toggle.addEventListener('change', () => show(toggle.checked));
    }
  }

  /* ------------------------------------------------------------------------
     Login prototype — nothing else to wire: app.js handles tabs / boot / QR
     ------------------------------------------------------------------------ */

  /* ------------------------------------------------------------------------
     Exam prototype extras
     ------------------------------------------------------------------------ */

  function initExamExtras() {
    const browserStage = $('#browserStage');
    const webViewport = $('#webViewport');
    const reloadButton = $('#reloadButton');
    const proctorCard = $('#proctorCard');
    const examineeFigure = $('#examineeFigure');
    const examineeEmpty = $('#examineeEmpty');
    const webviewMenu = $('#webviewMenu');
    const avatarMenu = $('#avatarMenu');
    const clientQrButton = $('#clientQrButton');
    const endExamButton = $('#endExamButton');

    /* Examinee photo: default "无照片"; ?photo=ready shows the illustration. */
    function setPhoto(ready) {
      if (!examineeFigure || !examineeEmpty) return;
      examineeFigure.hidden = !ready;
      examineeEmpty.hidden = ready;
      const photo = $('#examineePhoto');
      if (photo) photo.dataset.photoState = ready ? 'ready' : 'none';
      if (proctorCard) {
        proctorCard.setAttribute(
          'aria-label',
          ready
            ? '考生照片：测试账号，考号 online-test-0001，座位 3；按住可拖动'
            : '考生头像：测试账号，考号 online-test-0001，座位 3；当前无照片；按住可拖动'
        );
      }
    }
    setPhoto(initialParams.get('photo') === 'ready');

    /* Candidate information tooltip: hover / keyboard focus / ?tip=1 */
    if (proctorCard && initialParams.get('tip') === '1') {
      proctorCard.classList.add('is-tip-open');
    }

    /* Drag the examinee photo card within the exam page. */
    if (proctorCard && browserStage) {
      let drag = null;

      proctorCard.addEventListener('pointerdown', (event) => {
        if (event.button !== 0) return;
        drag = {
          pointerId: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          left: proctorCard.offsetLeft,
          top: proctorCard.offsetTop,
          moved: false,
        };
        try {
          proctorCard.setPointerCapture(event.pointerId);
        } catch (error) {
          /* Pointer capture is an enhancement only. */
        }
      });

      proctorCard.addEventListener('pointermove', (event) => {
        if (!drag || event.pointerId !== drag.pointerId) return;
        const dx = event.clientX - drag.startX;
        const dy = event.clientY - drag.startY;
        if (!drag.moved && Math.hypot(dx, dy) < 4) return;
        drag.moved = true;
        proctorCard.classList.add('is-dragging');
        proctorCard.classList.remove('is-tip-open');

        const maxLeft = Math.max(0, browserStage.clientWidth - proctorCard.offsetWidth);
        const maxTop = Math.max(0, browserStage.clientHeight - proctorCard.offsetHeight);
        const nextLeft = Math.min(Math.max(0, drag.left + dx), maxLeft);
        const nextTop = Math.min(Math.max(0, drag.top + dy), maxTop);
        proctorCard.style.left = `${nextLeft}px`;
        proctorCard.style.top = `${nextTop}px`;
      });

      const endDrag = (event) => {
        if (!drag) return;
        try {
          if (proctorCard.hasPointerCapture(drag.pointerId)) {
            proctorCard.releasePointerCapture(drag.pointerId);
          }
        } catch (error) {
          /* ignore */
        }
        drag = null;
        proctorCard.classList.remove('is-dragging');
        if (event && event.type === 'pointercancel') {
          proctorCard.classList.remove('is-tip-open');
        }
      };
      proctorCard.addEventListener('pointerup', endDrag);
      proctorCard.addEventListener('pointercancel', endDrag);
    }

    /* Context menus ------------------------------------------------------- */

    let openMenuElement = null;
    let menuReturnFocus = null;

    function hideMenus(restoreFocus = false) {
      if (webviewMenu && !webviewMenu.hidden) webviewMenu.hidden = true;
      if (avatarMenu && !avatarMenu.hidden) avatarMenu.hidden = true;
      openMenuElement = null;
      if (restoreFocus && menuReturnFocus && menuReturnFocus.focus) {
        menuReturnFocus.focus({ preventScroll: true });
      }
      menuReturnFocus = null;
    }

    function placeMenu(menu, stage, x, y) {
      if (!menu || !stage) return;
      menu.hidden = false;
      const margin = 8;
      const width = menu.offsetWidth;
      const height = menu.offsetHeight;
      const maxX = Math.max(margin, stage.clientWidth - width - margin);
      const maxY = Math.max(margin, stage.clientHeight - height - margin);
      menu.style.left = `${Math.min(Math.max(margin, x), maxX)}px`;
      menu.style.top = `${Math.min(Math.max(margin, y), maxY)}px`;
    }

    function showMenu(menu, stage, x, y, focusMenu = true) {
      if (!menu || !stage) return;
      hideMenus();
      openMenuElement = menu;
      menuReturnFocus = document.activeElement;
      placeMenu(menu, stage, x, y);
      if (focusMenu) {
        const first = $('.context-menu-item', menu);
        if (first) first.focus({ preventScroll: true });
      }
    }

    function menuAction(label) {
      hideMenus();
      if (label === '重新加载') {
        if (reloadButton) reloadButton.click();
        return;
      }
      if (label === '复制') {
        toast('已复制当前选中的内容（设计稿演示）');
        return;
      }
      if (label === '粘贴' || label === '粘贴为纯文本 (Ctrl+Shift+V)') {
        toast('设计稿中不支持粘贴；真实客户端会粘贴剪贴板内容。');
        return;
      }
      toast(`设计稿演示：${label}`);
    }

    if (webviewMenu) {
      webviewMenu.addEventListener('click', (event) => {
        const item = event.target.closest('.context-menu-item');
        if (item) menuAction(item.textContent.trim());
      });
    }
    if (avatarMenu) {
      avatarMenu.addEventListener('click', (event) => {
        const item = event.target.closest('.context-menu-item');
        if (!item) return;
        hideMenus();
        toast('已重新加载考生照片（设计稿演示）');
      });
    }

    if (webViewport && webviewMenu && browserStage) {
      webViewport.addEventListener('contextmenu', (event) => {
        event.preventDefault();
        const rect = browserStage.getBoundingClientRect();
        showMenu(webviewMenu, browserStage, event.clientX - rect.left, event.clientY - rect.top);
      });
    }
    if (proctorCard && avatarMenu && browserStage) {
      proctorCard.addEventListener('contextmenu', (event) => {
        event.preventDefault();
        event.stopPropagation();
        proctorCard.classList.remove('is-tip-open');
        const rect = browserStage.getBoundingClientRect();
        showMenu(avatarMenu, browserStage, event.clientX - rect.left, event.clientY - rect.top);
      });
    }

    document.addEventListener('pointerdown', (event) => {
      if (openMenuElement && !openMenuElement.contains(event.target)) {
        hideMenus();
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      if (openMenuElement) {
        event.stopPropagation();
        hideMenus(true);
        return;
      }
      if (proctorCard && proctorCard.classList.contains('is-tip-open')) {
        proctorCard.classList.remove('is-tip-open');
      }
    });

    window.addEventListener('resize', () => hideMenus());

    /* --- Preview deep-link states ------------------------------------- */

    if (initialParams.get('menu') && browserStage) {
      window.requestAnimationFrame(() => {
        const name = initialParams.get('menu');
        if (name === 'avatar' && avatarMenu && proctorCard) {
          showMenu(
            avatarMenu,
            browserStage,
            proctorCard.offsetLeft + proctorCard.offsetWidth - 8,
            proctorCard.offsetTop + 16,
            false
          );
        } else if (webviewMenu) {
          showMenu(
            webviewMenu,
            browserStage,
            browserStage.clientWidth * 0.58,
            browserStage.clientHeight * 0.34,
            false
          );
        }
      });
    }

    if (initialParams.get('qr') === '1' && clientQrButton) {
      window.requestAnimationFrame(() => clientQrButton.click());
    }

    if (initialParams.get('end') === '1' && endExamButton) {
      window.requestAnimationFrame(() => endExamButton.click());
    }

    /* Status bar extras: language / input method selects are display-only
       in the design draft; keep the QR popover available on top of them. */
    const inputMethodSelect = $('#inputMethodSelect');
    if (inputMethodSelect) {
      inputMethodSelect.addEventListener('change', () => {
        // Display-only: the selected option is enough for the draft.
      });
    }
  }

  /* ------------------------------------------------------------------------
     Photo capture page
     ------------------------------------------------------------------------ */

  const PHOTO_STATES = {
    ready: {
      live: true,
      status: '尚未拍摄',
      dot: 'idle',
      captured: false,
      captureLabel: '拍摄',
      captureDisabled: false,
      error: '',
    },
    captured: {
      live: true,
      status: '已拍摄，请确认使用',
      dot: 'captured',
      captured: true,
      error: '',
    },
    capturing: {
      live: true,
      status: '正在保存…',
      dot: 'capturing',
      captured: false,
      captureLabel: '正在保存…',
      captureDisabled: true,
      error: '',
    },
    failed: {
      live: true,
      status: '拍摄失败，请重试',
      dot: 'error',
      captured: false,
      captureLabel: '拍摄',
      captureDisabled: false,
      error: '拍摄失败：未能保存照片，请重试。',
    },
    'no-camera': {
      live: false,
      placeholderTitle: '摄像头不可用',
      placeholderDetail: '未检测到摄像头，请连接摄像头后重新打开此窗口。',
      status: '尚未拍摄',
      dot: 'idle',
      captured: false,
      captureLabel: '拍摄',
      captureDisabled: true,
      error: '',
    },
    error: {
      live: false,
      placeholderTitle: '摄像头不可用',
      placeholderDetail: '请检查摄像头连接及系统权限。',
      status: '尚未拍摄',
      dot: 'idle',
      captured: false,
      captureLabel: '拍摄',
      captureDisabled: true,
      error: '',
    },
    'no-frame': {
      live: false,
      placeholderTitle: '摄像头不可用',
      placeholderDetail: '未检测到摄像头画面，请检查摄像头是否被其他程序占用。',
      status: '尚未拍摄',
      dot: 'idle',
      captured: false,
      captureLabel: '拍摄',
      captureDisabled: true,
      error: '',
    },
    starting: {
      live: false,
      placeholderTitle: '正在启动摄像头…',
      placeholderDetail: '如系统弹出授权提示，请允许使用摄像头。',
      status: '尚未拍摄',
      dot: 'idle',
      captured: false,
      captureLabel: '拍摄',
      captureDisabled: true,
      error: '',
    },
  };

  function initPhotoPage() {
    const dialog = $('#photoDialog');
    if (!dialog) return;

    const tablist = $('#photoStateBar');
    const cameraLive = $('#cameraLive');
    const cameraPlaceholder = $('#cameraPlaceholder');
    const placeholderTitle = $('#cameraPlaceholderTitle');
    const placeholderDetail = $('#cameraPlaceholderDetail');
    const previewImage = $('#previewImage');
    const previewEmpty = $('#previewEmpty');
    const captureStatus = $('#captureStatus');
    const captureStatusText = $('#captureStatusText');
    const captureButton = $('#captureButton');
    const retakeButton = $('#retakeButton');
    const useButton = $('#useButton');
    const errorLabel = $('#captureError');

    let state = PHOTO_STATES[initialParams.get('state')] ? initialParams.get('state') : 'ready';
    let autoTimer = null;

    function clearAuto() {
      if (autoTimer) {
        window.clearTimeout(autoTimer);
        autoTimer = null;
      }
    }

    function apply(nextName, options = {}) {
      const { updateUrl = true, focusTab = false } = options;
      const name = PHOTO_STATES[nextName] ? nextName : 'ready';
      const config = PHOTO_STATES[name];
      state = name;
      clearAuto();

      markTabs(tablist, 'data-photo-state', name);
      dialog.dataset.state = name;

      if (cameraLive && cameraPlaceholder) {
        cameraLive.hidden = !config.live;
        cameraPlaceholder.hidden = config.live;
      }
      if (placeholderTitle) placeholderTitle.textContent = config.placeholderTitle || '';
      if (placeholderDetail) placeholderDetail.textContent = config.placeholderDetail || '';

      if (previewImage && previewEmpty) {
        previewImage.hidden = !config.captured;
        previewEmpty.hidden = config.captured;
      }
      if (captureStatus && captureStatusText) {
        captureStatus.dataset.state = config.dot;
        captureStatusText.textContent = config.status;
      }
      if (errorLabel) {
        errorLabel.hidden = !config.error;
        errorLabel.textContent = config.error || '';
      }

      if (captureButton) {
        captureButton.hidden = config.captured;
        captureButton.disabled = Boolean(config.captureDisabled);
        captureButton.textContent = config.captureLabel || '拍摄';
      }
      if (retakeButton) retakeButton.hidden = !config.captured;
      if (useButton) useButton.hidden = !config.captured;

      if (updateUrl) updateParams({ state: name });
      if (focusTab) {
        const tab = $(`[role="tab"][data-photo-state="${name}"]`, tablist);
        if (tab) tab.focus({ preventScroll: true });
      }
    }

    bindTablist(tablist, (tab, keyboard) => {
      apply(tab.dataset.photoState, { focusTab: keyboard });
    });

    if (captureButton) {
      captureButton.addEventListener('click', () => {
        if (captureButton.disabled) return;
        apply('capturing');
        autoTimer = window.setTimeout(() => {
          autoTimer = null;
          apply('captured');
        }, 900);
      });
    }
    if (retakeButton) {
      retakeButton.addEventListener('click', () => apply('ready'));
    }
    if (useButton) {
      useButton.addEventListener('click', () => toast('已使用这张照片（设计稿演示）'));
    }

    apply(state, { updateUrl: false });
  }

  /* ------------------------------------------------------------------------
     Message dialogs page
     ------------------------------------------------------------------------ */

  const EXAM_NOTICE = [
    '考试须知',
    '1. 请提前 15 分钟到达考场，按座位号入座。',
    '2. 考试期间请保持摄像头开启，不得离开座位。',
    '3. 严禁携带手机、电子手表等通信设备进入考场。',
    '4. 考试开始 30 分钟后不得入场，考试结束前 30 分钟方可交卷离场。',
    '5. 如遇设备故障，请立即举手示意监考员。',
    '6. 请勿在考试期间切换窗口或访问与考试无关的页面。',
    '7. 交卷前请确认所有题目均已提交。',
    '8. 考试结束后请听从监考员指引有序离场。',
    '9. 本次考试全程录像，请自觉遵守考场纪律。',
    '10. 如遇网络中断，请保持客户端开启并等待自动重连。',
    '11. 考试期间如需上洗手间，请先举手示意监考员。',
    '12. 交卷后请勿立即关闭客户端，待监考员确认后再离开。',
    '13. 请勿在考试过程中拍摄、抄录或传播试题内容。',
    '14. 违反考场纪律的，将按考试管理规定处理。',
    '15. 祝考试顺利。',
  ].join('\n');

  const MESSAGE_CONTENT = {
    info: {
      single: {
        title: '在线测试',
        text: 'OMS 监考客户端在线测试，5 分钟后程序将自动关闭。',
        confirm: '确定',
      },
      confirm: {
        title: '检测到新版本',
        text: '是否现在下载并安装新版本？安装期间客户端会短暂重启。',
        confirm: '立即更新',
        cancel: '稍后',
      },
    },
    warning: {
      single: {
        title: '监考提醒',
        text: '请保持专注，不要切换窗口；如有问题请举手示意监考员。',
        confirm: '确定',
      },
      confirm: {
        title: '重新连接？',
        text: '当前与服务器的连接已断开。是否立即重新连接？',
        confirm: '重新连接',
        cancel: '取消',
      },
    },
    danger: {
      single: {
        title: '无法启动',
        text: '系统检查失败，客户端无法启动。请检查系统权限后重试。',
        confirm: '确定',
      },
      confirm: {
        title: '退出客户端？',
        text: '退出后将停止监考服务，考试可能中断。',
        confirm: '退出客户端',
        cancel: '取消',
      },
    },
    success: {
      single: {
        title: '更新完成',
        text: '客户端已更新到最新版本。',
        confirm: '确定',
      },
      confirm: {
        title: '更新完成',
        text: '客户端已更新到最新版本，是否立即重启？',
        confirm: '立即重启',
        cancel: '稍后',
      },
    },
  };

  const MESSAGE_KINDS = ['info', 'warning', 'danger', 'success'];
  const MESSAGE_VARIANTS = ['single', 'confirm'];
  const MESSAGE_ICONS = {
    info: '#icon-info',
    warning: '#icon-alert',
    danger: '#icon-alert',
    success: '#icon-check-circle',
  };

  function initMessagePage() {
    const dialog = $('#demoMessageDialog');
    if (!dialog) return;

    const kindBar = $('#messageKindBar');
    const variantBar = $('#messageVariantBar');
    const textBar = $('#messageTextBar');
    const badge = $('#demoBadge');
    const badgeIcon = $('#demoBadgeIcon');
    const title = $('#demoMessageTitle');
    const chromeTitle = $('#demoChromeTitle');
    const body = $('#demoMessageBody');
    const scroll = $('#demoMessageScroll');
    const scrollBody = $('#demoScrollBody');
    const cancelButton = $('#demoCancelButton');
    const confirmButton = $('#demoConfirmButton');
    const focusHint = $('#messageFocusHint');

    let state = {
      kind: MESSAGE_KINDS.includes(initialParams.get('kind')) ? initialParams.get('kind') : 'info',
      variant: MESSAGE_VARIANTS.includes(initialParams.get('variant'))
        ? initialParams.get('variant')
        : 'single',
      text: initialParams.get('text') === 'long' ? 'long' : 'short',
    };
    if (state.text === 'long') {
      state.kind = 'info';
      state.variant = 'single';
    }

    function apply(options = {}) {
      const { updateUrl = true, focusTab = null } = options;
      const long = state.text === 'long';
      const kind = long ? 'info' : state.kind;
      const variant = long ? 'single' : state.variant;
      const content = long
        ? { title: '考试须知', text: EXAM_NOTICE, confirm: '确定', cancel: null }
        : MESSAGE_CONTENT[kind][variant];

      markTabs(kindBar, 'data-value', kind);
      markTabs(variantBar, 'data-value', variant);
      markTabs(textBar, 'data-value', state.text);

      dialog.dataset.kind = kind;
      dialog.dataset.variant = variant;
      badge.dataset.kind = kind;
      badgeIcon.setAttribute('href', MESSAGE_ICONS[kind]);
      title.textContent = content.title;
      chromeTitle.textContent = content.title;

      if (long) {
        body.hidden = true;
        scroll.hidden = false;
        scrollBody.textContent = content.text;
        scroll.scrollTop = 0;
      } else {
        scroll.hidden = true;
        body.hidden = false;
        body.textContent = content.text;
      }

      cancelButton.hidden = !content.cancel;
      cancelButton.textContent = content.cancel || '取消';
      confirmButton.textContent = content.confirm;
      const isDanger = kind === 'danger' && variant === 'confirm';
      confirmButton.className = isDanger ? 'danger-button' : 'primary-button';

      cancelButton.classList.toggle('is-kbd-focus', isDanger);
      if (focusHint) {
        focusHint.innerHTML = isDanger
          ? '<strong>危险确认：</strong>默认焦点在「取消」，按 Enter 不会触发危险操作。'
          : variant === 'confirm'
            ? '<strong>确认弹窗：</strong>「确认」为默认按钮，Esc 等同于取消。'
            : '<strong>单按钮：</strong>按 Enter 或 Esc 都会关闭弹窗。';
      }

      if (updateUrl) {
        updateParams({ kind, variant, text: state.text });
      }
      if (focusTab) focusTab.focus({ preventScroll: true });
    }

    bindTablist(kindBar, (tab, keyboard) => {
      const nextKind = tab.dataset.value;
      if (state.text === 'long') {
        state.text = 'short';
        state.variant = 'single';
      }
      state.kind = nextKind;
      apply();
      if (keyboard) tab.focus({ preventScroll: true });
    });
    bindTablist(variantBar, (tab, keyboard) => {
      if (state.text === 'long') state.text = 'short';
      state.variant = tab.dataset.value;
      apply();
      if (keyboard) tab.focus({ preventScroll: true });
    });
    bindTablist(textBar, (tab, keyboard) => {
      const next = tab.dataset.value;
      if (next === 'long') {
        state.kind = 'info';
        state.variant = 'single';
      }
      state.text = next;
      apply();
      if (keyboard) tab.focus({ preventScroll: true });
    });

    apply({ updateUrl: false });
  }

  /* ------------------------------------------------------------------------
     End exam confirmation page
     ------------------------------------------------------------------------ */

  function initEndConfirmPage() {
    const dialog = $('#designEndDialog');
    if (!dialog) return;

    const afterDialog = $('#designAfterDialog');
    const backdropExam = $('#endBackdropExam');
    const backdropEnded = $('#endBackdropEnded');
    const tablist = $('#endStateBar');
    const input = $('#designConfirmInput');
    const error = $('#designConfirmError');
    const submit = $('#designConfirmSubmit');
    const copyButton = $('#designCopyButton');
    const copyLabel = $('#designCopyLabel');
    const target = $('#designConfirmText') ? $('#designConfirmText').textContent : '';
    const states = ['default', 'mismatch', 'match', 'copied', 'after'];

    let copyTimer = null;
    let state = states.includes(initialParams.get('state')) ? initialParams.get('state') : 'default';

    function showBackdrop(which) {
      const ended = which === 'ended';
      if (backdropExam) backdropExam.hidden = ended;
      if (backdropEnded) backdropEnded.hidden = !ended;
    }

    function clearCopyTimer() {
      if (copyTimer) {
        window.clearTimeout(copyTimer);
        copyTimer = null;
      }
    }

    function setCopyFeedback(active) {
      copyButton.classList.toggle('is-copied', active);
      copyLabel.textContent = active ? '已复制' : '复制';
    }

    function showView(name) {
      dialog.hidden = name === 'after';
      afterDialog.hidden = name !== 'after';
    }

    function syncConfirm(options = {}) {
      const { forceError = false } = options;
      const value = input.value;
      const matched = value.length > 0 && value === target;
      const showError = value.length > 0 && !matched;
      submit.disabled = !matched;
      error.hidden = !showError && !forceError;
      input.classList.toggle('is-invalid', showError);
      input.setAttribute('aria-invalid', showError ? 'true' : 'false');
      return { value, matched, showError };
    }

    function selectTabForValue() {
      if (state === 'after') return;
      let active = 'default';
      if (input.value === target) active = 'match';
      else if (input.value.length > 0) active = 'mismatch';
      else if (copyButton.classList.contains('is-copied')) active = 'copied';
      state = active;
      markTabs(tablist, 'data-end-state', state);
    }

    function apply(nextState, options = {}) {
      const { updateUrl = true, focusTab = false } = options;
      const name = states.includes(nextState) ? nextState : 'default';
      clearCopyTimer();
      state = name;

      if (name === 'after') {
        showView('after');
        showBackdrop('ended');
        markTabs(tablist, 'data-end-state', state);
        if (updateUrl) updateParams({ state });
        if (focusTab) {
          const tab = $(`[data-end-state="${state}"]`, tablist);
          if (tab) tab.focus({ preventScroll: true });
        }
        return;
      }

      showView('confirm');
      showBackdrop('exam');

      const values = {
        default: '',
        mismatch: 'online-test-001',
        match: target,
        copied: '',
      };
      input.value = values[name] || '';
      input.classList.remove('is-invalid');
      error.hidden = true;
      syncConfirm();
      setCopyFeedback(name === 'copied');
      markTabs(tablist, 'data-end-state', state);

      if (updateUrl) updateParams({ state });
      if (name !== 'after' && !focusTab) {
        window.requestAnimationFrame(() => input.focus({ preventScroll: true }));
      }
      if (focusTab) {
        const tab = $(`[data-end-state="${state}"]`, tablist);
        if (tab) tab.focus({ preventScroll: true });
      }
    }

    bindTablist(tablist, (tab, keyboard) => {
      apply(tab.dataset.endState, { focusTab: keyboard });
    });

    input.addEventListener('input', () => {
      clearCopyTimer();
      if (input.value.length === 0) setCopyFeedback(false);
      syncConfirm();
      selectTabForValue();
    });

    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !submit.disabled) {
        event.preventDefault();
        submit.click();
      }
    });

    function markCopied(hold) {
      setCopyFeedback(true);
      clearCopyTimer();
      if (hold) return;
      copyTimer = window.setTimeout(() => {
        copyTimer = null;
        setCopyFeedback(false);
        selectTabForValue();
      }, 1600);
    }

    function copyTarget() {
      if (!target) return;
      const done = () => markCopied(false);
      const fallback = () => {
        try {
          const helper = document.createElement('textarea');
          helper.value = target;
          helper.setAttribute('readonly', '');
          helper.style.position = 'fixed';
          helper.style.opacity = '0';
          document.body.appendChild(helper);
          helper.select();
          document.execCommand('copy');
          helper.remove();
        } catch (error) {
          /* file:// may reject clipboard access; the feedback still shows. */
        }
        done();
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(target).then(done, fallback);
      } else {
        fallback();
      }
    }

    copyButton.addEventListener('click', () => {
      copyTarget();
      if (input.value.length === 0) {
        state = 'copied';
        markTabs(tablist, 'data-end-state', state);
      }
    });

    submit.addEventListener('click', () => {
      if (submit.disabled) return;
      apply('after');
    });

    apply(state, { updateUrl: false });
  }

  /* ------------------------------------------------------------------------
     WebView popup page
     ------------------------------------------------------------------------ */

  function initWebviewPage() {
    const popup = $('#popupWindow');
    if (!popup) return;

    const tablist = $('#popupStateBar');
    const reloadButton = $('#popupReloadButton');
    const progress = $('#popupProgress');
    const content = $('#popupContent');
    const menu = $('#popupMenu');
    const closeButton = $('#popupCloseButton');
    const states = ['ready', 'loading', 'menu'];

    let state = states.includes(initialParams.get('state')) ? initialParams.get('state') : 'ready';
    let loadTimer = null;
    let menuOpen = false;

    function clearLoadTimer() {
      if (loadTimer) {
        window.clearTimeout(loadTimer);
        loadTimer = null;
      }
    }

    function hideMenu() {
      if (!menu) return;
      menu.hidden = true;
      menuOpen = false;
    }

    function showMenu(x, y, focusMenu = true) {
      if (!menu || !content) return;
      menu.hidden = false;
      menuOpen = true;
      const width = menu.offsetWidth;
      const height = menu.offsetHeight;
      const maxX = Math.max(8, content.clientWidth - width - 8);
      const maxY = Math.max(8, content.clientHeight - height - 8);
      menu.style.left = `${Math.min(Math.max(8, x), maxX)}px`;
      menu.style.top = `${Math.min(Math.max(8, y), maxY)}px`;
      if (focusMenu) {
        const first = $('.context-menu-item', menu);
        if (first) first.focus({ preventScroll: true });
      }
    }

    function apply(next, options = {}) {
      const { updateUrl = true, autoReady = false, at = null, focusMenu = false } = options;
      const name = states.includes(next) ? next : 'ready';
      state = name;
      clearLoadTimer();
      hideMenu();

      const loading = name === 'loading';
      popup.classList.toggle('is-loading', loading);
      if (progress) progress.hidden = !loading;
      if (reloadButton) reloadButton.classList.toggle('is-reloading', loading);
      markTabs(tablist, 'data-popup-state', name);

      if (name === 'menu' && content) {
        const x = at ? at.x : content.clientWidth * 0.58;
        const y = at ? at.y : content.clientHeight * 0.34;
        showMenu(x, y, focusMenu);
      }
      if (loading && autoReady) {
        loadTimer = window.setTimeout(() => {
          loadTimer = null;
          apply('ready');
        }, 1200);
      }
      if (updateUrl) updateParams({ state: name });
    }

    bindTablist(tablist, (tab, keyboard) => {
      apply(tab.dataset.popupState);
      if (keyboard) tab.focus({ preventScroll: true });
    });

    if (reloadButton) {
      reloadButton.addEventListener('click', () => {
        apply('loading', { autoReady: true });
      });
    }

    if (content && menu) {
      content.addEventListener('contextmenu', (event) => {
        event.preventDefault();
        const rect = content.getBoundingClientRect();
        apply('menu', {
          at: { x: event.clientX - rect.left, y: event.clientY - rect.top },
          focusMenu: true,
        });
      });
    }

    if (menu) {
      menu.addEventListener('click', (event) => {
        const item = event.target.closest('.context-menu-item');
        if (!item) return;
        const label = item.textContent.trim();
        hideMenu();
        if (label === '重新加载') {
          apply('loading', { autoReady: true });
        } else if (label === '复制') {
          apply('ready');
          toast('已复制当前选中的内容（设计稿演示）');
        } else {
          apply('ready');
          toast(`设计稿演示：${label}`);
        }
      });
    }

    if (closeButton) {
      closeButton.addEventListener('click', () => {
        toast('设计稿演示：关闭 WebView 弹窗');
      });
    }

    document.addEventListener('pointerdown', (event) => {
      if (menuOpen && menu && !menu.contains(event.target)) hideMenu();
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menuOpen) {
        hideMenu();
        const selected = $('[data-popup-state][aria-selected="true"]', tablist);
        if (selected) selected.focus({ preventScroll: true });
      }
    });

    apply(state, { updateUrl: false });
  }

  /* ------------------------------------------------------------------------
     Hub previews (scale 1120 × 700 page embeds into the card width)
     ------------------------------------------------------------------------ */

  function initHub() {
    const previews = $$('.page-preview');
    if (!previews.length) return;

    function fit() {
      previews.forEach((wrapper) => {
        const iframe = $('iframe', wrapper);
        if (!iframe) return;
        const scale = wrapper.clientWidth / 1120;
        iframe.style.transform = `scale(${scale})`;
      });
    }

    if ('ResizeObserver' in window) {
      const observer = new ResizeObserver(fit);
      previews.forEach((wrapper) => observer.observe(wrapper));
    } else {
      window.addEventListener('resize', fit);
    }
    fit();
    window.addEventListener('load', fit);
  }

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */

  initAdmin();
  initExamExtras();
  initPhotoPage();
  initMessagePage();
  initEndConfirmPage();
  initWebviewPage();
  initHub();
})();
