/* ============================================================
   1. SHEETS-STYLE TABS — switch active cell + scroll tabs
   ============================================================ */
(function initSheetTabs() {
  const tabs = document.querySelectorAll('.sheet-tab');
  const cells = document.querySelectorAll('.sheet-cell');
  const tabsBar = document.getElementById('sheetTabs');
  const navBtns = document.querySelectorAll('.sheet-tab-nav');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.getAttribute('data-tab');
      tabs.forEach(t => t.classList.remove('active'));
      cells.forEach(c => c.classList.remove('active'));
      tab.classList.add('active');
      const cell = document.querySelector(`.sheet-cell[data-cell="${target}"]`);
      if (cell) cell.classList.add('active');
    });
  });

  // Horizontal scroll arrows for overflowing tabs (mobile/small)
  navBtns.forEach((btn, i) => {
    btn.addEventListener('click', () => {
      tabsBar.scrollBy({ left: i === 0 ? -200 : 200, behavior: 'smooth' });
    });
  });

  // Keyboard arrows: ← → switch tabs when focus is on a tab
  tabsBar.addEventListener('keydown', (e) => {
    const focused = document.activeElement;
    if (!focused.classList.contains('sheet-tab')) return;
    const list = Array.from(tabs);
    const idx = list.indexOf(focused);
    if (e.key === 'ArrowRight' && idx < list.length - 1) {
      list[idx + 1].focus(); list[idx + 1].click();
    }
    if (e.key === 'ArrowLeft' && idx > 0) {
      list[idx - 1].focus(); list[idx - 1].click();
    }
  });
})();

/* ============================================================
   2. LANGUAGE DROPDOWN + INSTANT TRANSLATION
   ============================================================ */
const langBtn = document.getElementById('langBtn');
const langDropdown = document.getElementById('langDropdown');

langBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  langDropdown.classList.toggle('open');
});
document.addEventListener('click', () => langDropdown.classList.remove('open'));

/* Each language has its own page: / (EN), /et/, /ru/. The choice is shared with the calculator,
   research and DT Signals pages through localStorage (siteLang). */
const pageLang = document.documentElement.lang;
const langPath = { en: '', et: 'et/', ru: 'ru/' };
const rootPath = pageLang === 'en' ? '' : '../';
try {
  const saved = localStorage.getItem('siteLang');
  if (pageLang === 'en' && (saved === 'et' || saved === 'ru')) location.replace(langPath[saved] + location.hash);
  else localStorage.setItem('siteLang', pageLang);
} catch (e) {}
document.querySelectorAll('.lang-option').forEach(opt => {
  opt.addEventListener('click', () => {
    try { localStorage.setItem('siteLang', opt.getAttribute('data-lang')); } catch (e) {}
  });
});

/* ============================================================
   4. ACTIVE NAV LINK ON SCROLL
   ============================================================ */
const sections = document.querySelectorAll('section[id], footer[id]');
const navLinks = document.querySelectorAll('.nav-links a');
function updateActiveNav() {
  const scrollPos = window.scrollY + 120;
  sections.forEach(sec => {
    const top = sec.offsetTop;
    const bottom = top + sec.offsetHeight;
    const id = sec.getAttribute('id');
    const link = document.querySelector(`.nav-links a[href="#${id}"]`);
    if (link && scrollPos >= top && scrollPos < bottom) {
      navLinks.forEach(l => l.classList.remove('active'));
      link.classList.add('active');
    }
  });
}
window.addEventListener('scroll', updateActiveNav, { passive: true });
  

(function () {
  var wins = document.querySelectorAll('.card .cockpit');
  if (!wins.length || !window.matchMedia || !window.matchMedia('(hover: none)').matches || !('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { var c = e.target.closest('.card'); if (c) c.classList.toggle('is-open', e.intersectionRatio >= 0.6); });
  }, { threshold: [0, 0.6, 1] });
  wins.forEach(function (w) { io.observe(w); });
})();
  

(function () {
  var box = document.querySelector('.aboutme-card');
  if (!box) return;
  var card = box.querySelector('.gold-card');
  var logo = document.querySelector('.logo-star'), em = box.querySelector('.gc-emblem');
  if (logo && em) em.src = logo.src;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var media = box.querySelector('.aboutme-media') || box;
  if (!reduce && 'IntersectionObserver' in window) {
    box.classList.add('pre');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { box.classList.add('is-in'); io.disconnect(); } });
    }, { threshold: 0.35 });
    io.observe(media);
  }
  if (!card || reduce) return;
  var tilt = card.querySelector('.gc-tilt');
  card.addEventListener('pointermove', function (ev) {
    var r = card.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
    tilt.style.setProperty('--ry', ((x - 0.5) * 16).toFixed(2) + 'deg');
    tilt.style.setProperty('--rx', ((0.5 - y) * 12).toFixed(2) + 'deg');
    tilt.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
    tilt.style.setProperty('--my', (y * 100).toFixed(1) + '%');
  });
  card.addEventListener('pointerleave', function () { tilt.style.setProperty('--rx', '0deg'); tilt.style.setProperty('--ry', '0deg'); });
  card.addEventListener('pointerdown', function () { card.classList.remove('flash'); void card.offsetWidth; card.classList.add('flash'); });
})();
  