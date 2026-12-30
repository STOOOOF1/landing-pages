'use strict';

// قائمة التنقل وتحديد القسم الظاهر
const header = document.querySelector('.header');
const toggle = header.querySelector('.menu-toggle');
const navigation = document.querySelector('#navigation');
const links = Array.from(navigation.querySelectorAll('a'));
const sections = links.map(link => document.querySelector(link.hash));

function setMenu(open) {
  toggle.setAttribute('aria-expanded', String(open));
}
toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('click', event => {
  if (!header.contains(event.target) || event.target.closest('a')) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    toggle.focus();
  }
});
header.addEventListener('focusout', event => {
  if (!header.contains(event.relatedTarget)) setMenu(false);
});
matchMedia('(max-width:930px)').addEventListener('change', () => setMenu(false));

function highlightSection() {
  const threshold = header.offsetHeight + 0.2 * (window.innerHeight - header.offsetHeight);
  let active = 0;
  sections.forEach((section, i) => {
    if (section.getBoundingClientRect().top <= threshold) active = i;
  });
  if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
    active = sections.length - 1;
  }
  const current = navigation.querySelector('[aria-current]');
  if (current !== links[active]) {
    current?.removeAttribute('aria-current');
    links[active].setAttribute('aria-current', 'location');
  }
}
window.addEventListener('scroll', highlightSection, { passive: true });
window.addEventListener('resize', highlightSection);
window.addEventListener('pageshow', highlightSection);

// إتاحة قراءة الإعلان بالحجم الكامل مع إبقاء رابط الصورة المباشر عند غياب دعم الحوار
const viewer = document.querySelector('#poster-view');
const viewport = viewer.querySelector('.viewer-body');
const zoomButton = viewport.querySelector('button');
const zoomControl = viewer.querySelector('.zoom-control');
const poster = zoomButton.querySelector('img');

function setZoom(large) {
  for (const control of [zoomButton, zoomControl]) {
    control.setAttribute('aria-pressed', String(large));
    control.setAttribute('aria-label', large ? 'تصغير الإعلان' : 'تكبير الإعلان');
  }
}

if (typeof viewer.showModal === 'function') {
  for (const anchor of document.querySelectorAll('[data-poster]')) {
    anchor.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      setZoom(false);
      poster.loading = 'eager';
      viewer.showModal();
    });
  }
  viewer.querySelector('.dismiss').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
  zoomControl.addEventListener('click', () => zoomButton.click());
  zoomButton.addEventListener('click', event => {
    const rect = poster.getBoundingClientRect();
    const x = event.detail ? (event.clientX - rect.left) / rect.width : 0.5;
    const y = event.detail ? (event.clientY - rect.top) / rect.height : 0;
    const enlarge = zoomButton.getAttribute('aria-pressed') === 'false';
    setZoom(enlarge);
    if (enlarge) {
      // في اتجاه الكتابة من اليمين إلى اليسار تكون إزاحة التمرير لليسار سالبة
      viewport.scrollLeft = (x - 1) * poster.width + viewport.clientWidth / 2;
      viewport.scrollTop = y * poster.height - viewport.clientHeight / 2;
    }
  });
}

// يعتمد التسجيل على أيام البرنامج في توقيت المدينة المنورة.
// لم يحدّد الإعلان ساعة انتهاء المحاضرة، لذا يتغير الزر في اليوم التالي كما في الصفحة الأصلية.
const dates = Array.from(document.querySelectorAll('#lessons time'));
const firstDay = dates[0].dateTime;
const lastDay = dates[dates.length - 1].dateTime;
const inRiyadh = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Riyadh', year: 'numeric', month: '2-digit', day: '2-digit'
});
const numbers = new Intl.NumberFormat('ar-SA-u-nu-arab', { useGrouping: false });
const message = document.querySelector('#status span');
const heading = document.querySelector('#registration-heading');
const info = document.querySelector('#registration-info');
const originalText = info.textContent;
let previousDay;

function updateProgram() {
  const today = inRiyadh.format(new Date());
  if (previousDay === today) return;
  previousDay = today;
  dates.forEach(date => {
    const item = date.closest('li');
    item.classList.toggle('today', date.dateTime === today);
    if (date.dateTime === today) item.setAttribute('aria-current', 'date');
    else item.removeAttribute('aria-current');
  });

  if (today < firstDay) {
    const count = (Date.parse(firstDay) - Date.parse(today)) / 86400000;
    const when = count === 1 ? 'غدًا' : count === 2 ? 'بعد يومين'
      : 'بعد ' + numbers.format(count) + (count <= 10 ? ' أيام' : ' يومًا');
    info.textContent = 'يبدأ البرنامج ' + when + '. ' + originalText;
  } else if (today === firstDay) {
    message.textContent = 'المحاضرة الافتتاحية اليوم بعد صلاة العصر، وبانتهائها ينتهي التسجيل.';
    info.textContent = originalText;
  } else {
    const over = today > lastDay;
    message.textContent = over ? 'انتهى البرنامج، نسأل الله أن يبارك فيه وينفع به.'
      : 'البرنامج قائم الآن. يمكنك متابعة الدروس عبر البث المباشر.';
    document.querySelectorAll('[data-register]').forEach(link => {
      link.removeAttribute('href');
      link.removeAttribute('aria-label');
      link.setAttribute('aria-disabled', 'true');
      link.textContent = 'انتهى التسجيل';
    });
    heading.textContent = over ? 'انتهى البرنامج' : 'انتهى التسجيل في البرنامج';
    info.textContent = over ? 'نسأل الله أن يبارك فيه وينفع به.' : 'يمكنك متابعة بقية الدروس عبر البث المباشر.';
    document.querySelector('#qr').hidden = true;
    document.querySelector('#register [data-register]').hidden = true;
    if (over) {
      const channel = document.querySelector('.live');
      channel.lastChild.textContent = 'قناة خزانة العلم';
    }
  }
}
updateProgram();
window.addEventListener('pageshow', updateProgram);
document.addEventListener('visibilitychange', updateProgram);
setInterval(updateProgram, 60000);
