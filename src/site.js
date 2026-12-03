(() => {
  function initializeSite() {
    const root = document.getElementById('neman-root');
    if (!root || root.dataset.initialized) return;
    root.dataset.initialized = 'true';
    const dialogs = new Map([...root.querySelectorAll('dialog[id]')].map(dialog => [dialog.id, dialog]));
    const usesOriginalDomain = /^(?:www\.)?neman96\.ru$/i.test(location.hostname);
    const callbackProvider = root.querySelector('[data-envybox]');
    if (callbackProvider && usesOriginalDomain) callbackProvider.hidden = false;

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
      if (provider && usesOriginalDomain) {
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

    const callbackForm = root.querySelector('[data-callback-form]');
    if (callbackForm) initializeCallbackForm(callbackForm);
    const photoDialog = dialogs.get('nm-photo-estimate');
    if (photoDialog) initializePhotoEstimate(root.querySelectorAll('[data-estimate-photo]'), photoDialog);
    const comparison = root.querySelector('#nm-comparison');
    if (comparison) initializeComparison(comparison);
  }

  function showMessage(element, message) {
    element.textContent = message;
    element.hidden = !message;
  }

  function isPhoneNumber(number) {
    return /^\+?[0-9]{7,15}$/.test(number.replace(/[\s().-]/g,''));
  }

  function initializeCallbackForm(form) {
    const phone = form.elements.namedItem('phone');
    const submit = form.querySelector('[type=submit]');
    const status = form.querySelector('[data-callback-form-status]');
    const whatsapp = form.dataset.callbackWhatsapp;
    const failureMessage = 'Не удалось отправить заявку. Попробуйте ещё раз.';
    submit.disabled = false;

    phone.addEventListener('input', () => showMessage(status,''));
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (submit.disabled) return;
      const number = phone.value.trim();
      if (!isPhoneNumber(number)) {
        showMessage(status,'Укажите номер телефона, например +7 900 000-00-00.');
        phone.focus();
        return;
      }

      if (whatsapp) {
        const chat = new URL(whatsapp);
        chat.searchParams.set('text',`Здравствуйте! Перезвоните, пожалуйста, на номер ${number}.`);
        window.location.assign(chat.href);
        return;
      }

      const body = new FormData(form);
      submit.disabled = true;
      phone.readOnly = true;
      showMessage(status,'Отправляем заявку…');
      try {
        const result = await fetch(form.action,{method:'POST',body,signal:AbortSignal.timeout(10000)});
        const response = await result.json();
        if (result.status!==201 || !response.id) {
          showMessage(status,response.message || failureMessage);
          return;
        }
        form.reset();
        showMessage(status,'Заявка на обратный звонок принята.');
      } catch {
        showMessage(status,failureMessage);
      } finally {
        phone.readOnly = false;
        submit.disabled = false;
      }
    });
  }

  function isMobileDevice() {
    return navigator.userAgentData?.mobile === true ||
      /Android|iPhone|iPad|iPod|Windows Phone/i.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }

  function initializePhotoEstimate(inputs, dialog) {
    const limit = Number(dialog.dataset.photoLimit);
    const list = dialog.querySelector('[data-photo-list]');
    const item = dialog.querySelector('[data-photo-item]');
    const count = dialog.querySelector('[data-photo-count]');
    const status = dialog.querySelector('[data-photo-status]');
    const more = dialog.querySelector('[data-more-photos]');
    const share = dialog.querySelector('[data-share-photo]');
    const phone = dialog.querySelector('[data-photo-phone]');
    const copy = dialog.querySelector('[data-copy-estimate-message]');
    const form = dialog.querySelector('[data-photo-request]');
    const submit = form?.querySelector('[type=submit]');
    const requestStatus = form?.querySelector('[data-photo-request-status]');
    const photos = [];
    const mobile = isMobileDevice();
    let activeRequest;

    function messageWithPhone() {
      const number = phone.value.trim();
      if (!isPhoneNumber(number)) {
        showMessage(status,'Укажите номер телефона для связи.');
        phone.focus();
        return null;
      }
      return `Здравствуйте! Нужна оценка ремонта по фото. Мой номер ${number}.`;
    }

    function updateControls() {
      const files = photos.map(photo => photo.file);
      const sending = Boolean(activeRequest);
      count.textContent = `Добавлено ${files.length} из ${limit} фото`;
      list.hidden = !files.length;
      more.disabled = sending || files.length>=limit;
      share.disabled = sending;
      share.hidden = !files.length || typeof navigator.share!=='function' || !navigator.canShare?.({files});
      if (copy) copy.hidden = !share.hidden || !navigator.clipboard?.writeText;
      if (submit) submit.disabled = sending || !files.length;
      for (const [index, photo] of photos.entries()) {
        photo.remove.disabled = sending;
        photo.remove.setAttribute('aria-label',`Удалить фото ${index+1}`);
      }
    }

    function addPhoto(file) {
      const node = item.content.firstElementChild.cloneNode(true);
      const preview = node.querySelector('img');
      const remove = node.querySelector('[data-remove-photo]');
      const photo = {file,url:URL.createObjectURL(file),remove};
      preview.alt = file.name;
      preview.addEventListener('error', () => {
        preview.hidden = true;
        node.querySelector('span').hidden = false;
      }, {once:true});
      preview.src = photo.url;
      remove.addEventListener('click', () => {
        const index = photos.indexOf(photo);
        photos.splice(index,1);
        URL.revokeObjectURL(photo.url);
        node.remove();
        showMessage(status,'');
        updateControls();
        (photos[index]?.remove || photos[index-1]?.remove || more).focus();
      });
      photos.push(photo);
      list.append(node);
    }

    function clearPhotos() {
      for (const photo of photos) URL.revokeObjectURL(photo.url);
      photos.length = 0;
      list.replaceChildren();
      updateControls();
    }

    for (const input of [...inputs,more]) {
      if (mobile) input.setAttribute('capture','environment');
      else input.multiple = true;
      input.addEventListener('change', () => {
        const files = [...input.files];
        input.value = '';
        if (!files.length || activeRequest) return;
        const images = files.filter(file => file.size && (file.type.startsWith('image/') ||
          (!file.type && /\.(avif|bmp|gif|heic|heif|jpe?g|png|tiff?|webp)$/i.test(file.name))));
        const available = limit-photos.length;
        for (const image of images.slice(0,available)) addPhoto(image);
        const message = images.length>available?`Можно добавить не более ${limit} фото.`:
          images.length===files.length?'':images.length?'Добавлены только непустые изображения.':'Выберите непустые файлы с изображениями.';
        showMessage(status,message);
        if (requestStatus) showMessage(requestStatus,'');
        updateControls();
        if (!dialog.open) dialog.showModal();
      });
    }

    share.addEventListener('click', async () => {
      if (!photos.length || activeRequest) return;
      const text = phone.value.trim()?messageWithPhone():'';
      if (text===null) return;
      try {
        await navigator.share({files:photos.map(photo => photo.file),...(text?{text}:{})});
      } catch (error) {
        if (error.name !== 'AbortError' && dialog.open) {
          if (copy && navigator.clipboard?.writeText) copy.hidden = false;
          showMessage(status,'Откройте нужный чат и прикрепите фотографии вручную.');
        }
      }
    });

    copy?.addEventListener('click', async () => {
      const message = messageWithPhone();
      if (!message) return;
      try {
        await navigator.clipboard.writeText(message);
        if (dialog.open) showMessage(status,'Вставьте сообщение в чат и прикрепите фотографии.');
      } catch {
        if (dialog.open) showMessage(status,'Укажите номер вручную в выбранном чате.');
      }
    });

    form?.addEventListener('submit', async event => {
      event.preventDefault();
      if (activeRequest || !photos.length) return;
      const body = new FormData(form);
      for (const {file} of photos) body.append('photos',file);
      const request = new AbortController();
      activeRequest = request;
      const timeout = setTimeout(() => request.abort(),60000);
      showMessage(requestStatus,'Отправляем фотографии…');
      updateControls();
      try {
        const result = await fetch(form.action,{method:'POST',body,signal:request.signal});
        const response = await result.json();
        if (activeRequest!==request) return;
        if (!result.ok || !response.id) {
          showMessage(requestStatus,response.message || 'Не удалось отправить заявку. Попробуйте ещё раз.');
          return;
        }
        clearPhotos();
        form.reset();
        showMessage(status,'');
        showMessage(requestStatus,'Заявка с фотографиями принята.');
        form.dispatchEvent(new CustomEvent('neman:photo-request-sent',{bubbles:true}));
      } catch {
        if (activeRequest===request) showMessage(requestStatus,'Не удалось отправить заявку. Попробуйте ещё раз.');
      } finally {
        clearTimeout(timeout);
        if (activeRequest===request) {
          activeRequest = undefined;
          updateControls();
        }
      }
    });

    dialog.addEventListener('close', () => {
      activeRequest?.abort();
      activeRequest = undefined;
      clearPhotos();
      showMessage(status,'');
      if (form) {
        form.reset();
        showMessage(requestStatus,'');
      } else phone.value = '';
    });
    updateControls();
  }

  function initializeComparison(panel) {
    const range = panel.querySelector('input');
    const before = panel.querySelector('.nm-car-before');
    const coarsePointer = matchMedia('(any-pointer: coarse) and (not (any-pointer: fine))');
    const mobileDevice = isMobileDevice();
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
