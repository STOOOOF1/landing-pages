(() => {
  'use strict';
  const dialog = document.querySelector('#share');
  const find = selector => dialog.querySelector(selector);
  const feedback = find('#share-feedback');
  const notice = find('#share-notice');
  const download = find('#share-image a');
  const sendImage = find('#send-image');
  const sendUrl = find('#send-url');
  const title = 'برنامج البناء العقدي';
  const subject = 'شرح كتاب التوحيد';
  const author = 'للإمام محمد بن عبدالوهاب رحمه الله';
  const schedule = document.querySelector('.details li span').textContent;
  const venue = document.querySelector('.details a').textContent.trim();
  const times = document.querySelector('.overview dl > div:nth-child(3) dd').textContent;
  let imageFile, active = 'share-message';

  // نبني العناوين من مسار النشر الحالي دون معاملات التتبع أو رابط القسم.
  function refresh() {
    const hosted = ['https:', 'http:'].includes(location.protocol);
    const page = new URL(location.href);
    page.search = page.hash = '';
    page.pathname = page.pathname.replace(/\/index\.html$/i, '/');
    const url = hosted ? page.href : '';
    const links = [
      ['التسجيل لشهادة الحضور', '[data-register][href]'],
      [document.querySelector('.live').textContent.trim(), '.live'],
      ['موقع الجامع على الخريطة', '#place a'],
      ['موقع الوزارة', '.channels p a']
    ];
    const message = [
      '*' + title + '*', '*' + subject + '*', author, '',
      '📅 ' + schedule, '🕒 ' + times, '📍 ' + venue,
      document.querySelector('#status span').textContent.trim()
    ];
    for (const [label, selector] of links) {
      const original = document.querySelector(selector)?.getAttribute('href');
      if (original) message.push('', '*' + label + '*', original);
    }
    const text = message.join('\n');
    find('textarea').value = text;
    find('#share-message a').href = 'https://wa.me/?text=' + encodeURIComponent(text);
    find('input').value = url;
    find('input').hidden = !url;
    find('[data-copy="input"]').hidden = !url;
    sendUrl.hidden = !url || !navigator.share;
    notice.textContent = !url ? 'يتاح رابط الصفحة عند فتحها من عنوانها المنشور.'
      : /(^localhost$|^127\.|^\[::1\]$|preview\.chatgpt\.site$)/.test(location.hostname)
        ? 'هذا عنوان معاينة. افتح الصفحة من النطاق الرسمي قبل مشاركة الرابط.' : '';
    notice.hidden = active !== 'share-url' || !notice.textContent;
  }

  // حضّر نفس ملف الإعلان للتنزيل والمشاركة عبر قائمة الجهاز.
  async function preparePoster() {
    if (imageFile || !navigator.share || !navigator.canShare || !window.File) return;
    try {
      const response = await fetch(download.href);
      if (!response.ok) return;
      const blob = await response.blob();
      if (!blob.type.startsWith('image/')) return;
      imageFile = new File([blob], download.download, {type:blob.type});
      sendImage.hidden = !navigator.canShare({files:[imageFile]});
    } catch {
      // يبقى رابط التنزيل متاحًا عند فتح الملفات المحلية.
    }
  }

  function select(id) {
    active = id;
    feedback.textContent = '';
    for (const choice of dialog.querySelectorAll('.choices button')) {
      const panel = choice.getAttribute('aria-controls');
      choice.setAttribute('aria-pressed', String(panel === id));
      find('#'+panel).hidden = panel !== id;
    }
    notice.hidden = id !== 'share-url' || !notice.textContent;
    if (id === 'share-image') preparePoster();
  }
  for (const choice of dialog.querySelectorAll('.choices button')) {
    choice.onclick = () => select(choice.getAttribute('aria-controls'));
  }
  for (const copy of dialog.querySelectorAll('[data-copy]')) {
    copy.onclick = async () => {
      const field = find(copy.dataset.copy);
      try {
        await navigator.clipboard.writeText(field.value);
      } catch {
        field.focus();
        field.select();
        if (!document.execCommand('copy')) {
          feedback.textContent = 'حدّدنا المحتوى لك. اختر نسخ من قائمة الجهاز.';
          return;
        }
      }
      feedback.textContent = field.tagName==='INPUT' ? 'تم نسخ الرابط' : 'تم نسخ نص الدعوة';
    };
  }
  async function share(payload) {
    try { await navigator.share(payload); }
    catch (error) {
      if (error.name !== 'AbortError') feedback.textContent = 'تعذّرت المشاركة المباشرة. استخدم النسخ أو التنزيل.';
    }
  }
  sendUrl.onclick = () => share({title,url:find('input').value});
  sendImage.onclick = () => share({files:[imageFile],title});
  document.querySelector('#share-open').onclick = () => {
    refresh();
    select('share-message');
    dialog.showModal();
    dialog.scrollTop = 0;
  };
  find('.dismiss').onclick = () => dialog.close();
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  new MutationObserver(() => {
    if (dialog.open) { refresh(); select(active); }
  }).observe(document.querySelector('#status span'), {childList:true});
})();
