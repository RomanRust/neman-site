(() => {
  function initializeSite() {
    const root = document.getElementById('neman-root');
    if (!root || root.dataset.initialized) return;
    root.dataset.initialized = 'true';
    const dialogs = new Map([...root.querySelectorAll('dialog[id]')].map(dialog => [dialog.id, dialog]));

    root.addEventListener('click', event => {
      const target = event.target;
      const open = target.closest('[data-open]');
      if (open) dialogs.get(open.dataset.open)?.showModal();
      const close = target.closest('[data-close]');
      if (close) close.closest('dialog')?.close();
      if (target instanceof HTMLDialogElement && event.target === target) target.close();
      const embed = target.closest('[data-embed]');
      if (embed) openEmbed(embed);
      const provider = target.closest('[data-envybox]');
      if (provider && /^(?:www\.)?neman96\.ru$/i.test(location.hostname)) {
        event.preventDefault();
        openCallbackProvider(provider);
      }
    });

    function openEmbed(button) {
      const target = document.getElementById(button.dataset.embed);
      if (!target || target.querySelector('iframe')) return;
      const frame = document.createElement('iframe');
      frame.title = button.dataset.title;
      frame.src = button.dataset.src;
      frame.referrerPolicy = 'no-referrer-when-downgrade';
      target.append(frame);
      button.hidden = true;
    }

    let callbackLoad;
    async function openCallbackProvider(link) {
      const state = root.querySelector('[data-callback-status]');
      state.hidden = false;
      state.textContent = 'Открываем форму обратного звонка…';
      try {
        callbackLoad ??= prepareCallback();
        const trigger = await callbackLoad;
        dialogs.get('nm-callback')?.close();
        trigger.click();
      } catch {
        callbackLoad = undefined;
        state.textContent = 'Сервис обратного звонка сейчас недоступен. Позвоните нам по указанному номеру.';
        link.hidden = true;
      }
    }

    async function prepareCallback() {
      const find = () => document.querySelector('.callbackkiller');
      const existing = find();
      if (existing) return existing;
      if (!document.querySelector('[data-nm-envybox-style]')) {
        const style = document.createElement('link');
        style.rel = 'stylesheet';
        style.href = 'https://cdn.envybox.io/widget/cbk.css';
        style.dataset.nmEnvyboxStyle = '';
        document.head.append(style);
      }
      return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.async = true;
        script.src = 'https://cdn.envybox.io/widget/cbk.js?wcb_code=ffad841b92f6c964c47c61ff22fba8fe';
        const listen = new MutationObserver(() => {
          const button = find();
          if (button) finish(() => resolve(button));
        });
        const timer = setTimeout(() => finish(reject), 6500);
        function finish(action) {
          clearTimeout(timer);
          listen.disconnect();
          action();
        }
        script.addEventListener('error', () => finish(reject), { once: true });
        listen.observe(document.body, { childList: true, subtree: true });
        document.head.append(script);
      });
    }

    const comparison = root.querySelector('#nm-comparison');
    if (comparison) initializeComparison(comparison);
  }

  function initializeComparison(panel) {
    const range = panel.querySelector('input');
    const before = panel.querySelector('.nm-car-before');
    const coarsePointer = matchMedia('(any-pointer: coarse) and (not (any-pointer: fine))');
    const mobileDevice = navigator.userAgentData?.mobile === true ||
      /Android|iPhone|iPad|iPod|Windows Phone/i.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const allowComparison = () => !mobileDevice && !(navigator.maxTouchPoints > 0 && coarsePointer.matches);
    let beforeImage;
    let activePointer = null;

    function setSplit() {
      const value = range.valueAsNumber;
      panel.style.setProperty('--split', value + '%');
      panel.toggleAttribute('data-hide-before', value < 44);
      panel.toggleAttribute('data-hide-after', value > 79);
      range.setAttribute('aria-valuetext', value === 0 ? 'Только после ремонта'
        : value === 100 ? 'Только до ремонта'
        : 'До ремонта: ' + value + ' %. После ремонта: ' + (100 - value) + ' %.');
    }

    async function sync() {
      panel.removeAttribute('data-ready');
      before.replaceChildren();
      if (!allowComparison()) return;
      if (!beforeImage) {
        beforeImage = new Image(1536, 1024);
        beforeImage.alt = '';
        beforeImage.draggable = false;
        beforeImage.src = panel.dataset.before;
      }
      const image = beforeImage;
      try {
        await image.decode();
        if (!allowComparison() || beforeImage !== image) return;
        before.replaceChildren(image);
        setSplit();
        panel.setAttribute('data-ready', '');
      } catch {
        if (beforeImage === image) beforeImage = undefined;
      }
    }

    function moveSplit(event) {
      const bounds = panel.getBoundingClientRect();
      const percentage = (event.clientX - bounds.left) * 100 / bounds.width;
      range.value = Math.round(Math.max(0, Math.min(100, percentage)));
      setSplit();
    }
    panel.addEventListener('pointerdown', event => {
      if (!panel.hasAttribute('data-ready') || event.pointerType !== 'mouse' ||
          event.button !== 0 || activePointer !== null) return;
      event.preventDefault();
      activePointer = event.pointerId;
      panel.setPointerCapture(activePointer);
      range.focus({ preventScroll: true });
      moveSplit(event);
    });
    panel.addEventListener('pointermove', event => {
      if (event.pointerId === activePointer) moveSplit(event);
    });
    panel.addEventListener('lostpointercapture', event => {
      if (event.pointerId === activePointer) activePointer = null;
    });
    range.addEventListener('input', setSplit);
    coarsePointer.addEventListener('change', sync);
    sync();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeSite, { once: true });
  } else {
    initializeSite();
  }
})();
