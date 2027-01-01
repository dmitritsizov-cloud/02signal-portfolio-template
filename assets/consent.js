/* Visit statistics (Google Analytics 4) start only after the visitor agrees.
   Until then nothing is requested from Google Analytics and no _ga cookies are set.
   The choice is kept in localStorage (analyticsConsent) for a year and can be changed
   at any time with the "Cookie settings" link that this script adds at the bottom of each page. */
(function () {
  var GA_ID = 'G-Z7P75B79S3';
  var KEY = 'analyticsConsent';
  var YEAR = 365 * 24 * 60 * 60 * 1000;
  var isLive = /(^|\.)dmitritsizov\.eu$/.test(location.hostname);

  var T = {
    en: {
      text: 'I would like to use Google Analytics to see how many people visit this site and which pages they read. It starts only if you agree. You can change your mind at any time with the “Cookie settings” link at the bottom of the page.',
      yes: 'Allow', no: 'Decline', more: 'Privacy', settings: 'Cookie settings', label: 'Visit statistics'
    },
    ru: {
      text: 'Я хотел бы с помощью Google Analytics видеть, сколько людей заходит на сайт и какие страницы они читают. Статистика включится, только если вы согласитесь. Передумать можно в любой момент: ссылка «Настройки cookie» внизу страницы.',
      yes: 'Разрешить', no: 'Отказаться', more: 'Конфиденциальность', settings: 'Настройки cookie', label: 'Статистика посещений'
    },
    et: {
      text: 'Soovin Google Analyticsi abil näha, kui palju inimesi seda lehte külastab ja milliseid lehti nad loevad. Statistika käivitub ainult siis, kui nõustud. Otsust saad igal ajal muuta lehe allosas oleva lingi „Küpsiste seaded“ kaudu.',
      yes: 'Nõustun', no: 'Keeldun', more: 'Privaatsus', settings: 'Küpsiste seaded', label: 'Külastusstatistika'
    }
  };
  function t() { return T[document.documentElement.lang] || T.en; }

  var sessionChoice = null; // used when localStorage is blocked
  function readChoice() {
    try {
      var saved = JSON.parse(localStorage.getItem(KEY));
      if (saved && (saved.v === 'yes' || saved.v === 'no') && Date.now() - saved.at < YEAR) return saved.v;
    } catch (e) {}
    return sessionChoice;
  }
  function saveChoice(v) {
    sessionChoice = v;
    try { localStorage.setItem(KEY, JSON.stringify({ v: v, at: Date.now() })); } catch (e) {}
  }

  var started = false;
  function startAnalytics() {
    window['ga-disable-' + GA_ID] = false;
    if (started || !isLive) return;
    started = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', {
      analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied'
    });
    window.gtag('js', new Date());
    window.gtag('config', GA_ID, { allow_google_signals: false });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
  }
  function stopAnalytics() {
    window['ga-disable-' + GA_ID] = true;
    var host = location.hostname, root = host.split('.').slice(-2).join('.');
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (!/^_ga/.test(name)) return;
      ['', '; domain=' + host, '; domain=.' + host, '; domain=.' + root].forEach(function (d) {
        document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d;
      });
    });
  }

  if (readChoice() === 'yes') startAnalytics(); else stopAnalytics();

  var CSS =
    '.dtc{position:fixed;left:16px;right:16px;bottom:16px;z-index:10000;max-width:640px;margin:0 auto;padding:18px 20px;' +
    'background:#1E2124;color:#F1ECE3;border:1px solid #946A1C;border-radius:14px;box-shadow:0 12px 40px rgba(0,0,0,.35);' +
    'font-size:14px;line-height:1.5;text-align:left}' +
    '.dtc[hidden]{display:none}.dtc p{margin:0 0 14px;color:inherit;font-size:14px}' +
    '.dtc-row{display:flex;flex-wrap:wrap;align-items:center;gap:10px}' +
    '.dtc button{flex:0 1 auto;min-height:44px;min-width:130px;padding:10px 18px;border:1px solid #E2B95A;border-radius:10px;' +
    'background:#E2B95A;color:#1E2124;font:inherit;font-weight:600;cursor:pointer}' +
    '.dtc button:focus-visible,.dtc a:focus-visible,.dtc-links :focus-visible{outline:3px solid #fff;outline-offset:2px}' +
    '.dtc a{color:#E2B95A;text-decoration:underline;padding:10px 4px}' +
    '.dtc-links{display:flex;flex-wrap:wrap;justify-content:center;gap:6px 20px;margin-top:18px;padding:0 20px;font-size:13px}' +
    '.dtc-links a,.dtc-links button{background:none;border:0;padding:6px 0;font:inherit;color:inherit;text-decoration:underline;cursor:pointer}' +
    '@media(max-width:480px){.dtc button{flex:1 1 0;min-width:0}.dtc a{flex-basis:100%;padding:4px 0}}';

  function build() {
    var style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);

    var box = document.createElement('div');
    box.className = 'dtc';
    box.hidden = true;
    box.setAttribute('role', 'region');
    box.innerHTML = '<p></p><div class="dtc-row"><button type="button"></button><button type="button"></button><a href="/privacy.html"></a></div>';
    var buttons = box.querySelectorAll('button');
    document.body.appendChild(box);

    var links = document.createElement('div');
    links.className = 'dtc-links';
    links.innerHTML = '<a href="/privacy.html"></a><button type="button"></button>';
    (document.querySelector('footer') || document.querySelector('.wrap') || document.body).appendChild(links);
    var settings = links.querySelector('button');

    function setTexts() {
      var s = t();
      box.setAttribute('aria-label', s.label);
      box.querySelector('p').textContent = s.text;
      buttons[0].textContent = s.no;
      buttons[1].textContent = s.yes;
      box.querySelector('a').textContent = s.more;
      links.querySelector('a').textContent = s.more;
      settings.textContent = s.settings;
    }
    function choose(v) {
      saveChoice(v);
      box.hidden = true;
      if (v === 'yes') startAnalytics(); else stopAnalytics();
    }
    buttons[0].addEventListener('click', function () { choose('no'); });
    buttons[1].addEventListener('click', function () { choose('yes'); });
    settings.addEventListener('click', function () { box.hidden = false; buttons[0].focus(); });

    setTexts();
    // Some pages switch language without reloading.
    new MutationObserver(setTexts).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    if (!readChoice()) box.hidden = false;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
