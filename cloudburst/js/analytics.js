/* Cloudburst analytics: same tools as the main weita.in pages.
   - Cloudflare Web Analytics (no cookies) always.
   - Google Analytics only after the visitor chooses Accept (same choice as weita.in, key weita_cookies).
   - Every visit and every form submit carries the link's ?src= tag (tad, linkedin, naukri, ...),
     sent to Google Analytics as the campaign source, so each post link gets its own count. */
(function () {
  var GA = 'G-8PVL0BQ29D', CF = '1d31aba92cdc4266b7986dde7c4c9e94';
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function clean(v) { return (v || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40); }
  var src = clean(new URLSearchParams(location.search).get('src'));
  try { if (src) sessionStorage.setItem('cb-src', src); else src = clean(sessionStorage.getItem('cb-src')); } catch (e) { /* private mode */ }
  src = src || 'direct';

  var cf = document.createElement('script'); cf.defer = true; cf.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  cf.setAttribute('data-cf-beacon', JSON.stringify({ token: CF })); document.head.appendChild(cf);

  function loadGA() {
    if (window.__ga) return; window.__ga = 1;
    var s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA; document.head.appendChild(s);
    window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); };
    gtag('js', new Date());
    gtag('config', GA, { anonymize_ip: true, campaign_source: src, campaign_medium: 'cloudburst_link', campaign_name: 'cloudburst' });
    gtag('event', 'cloudburst_visit', { cb_src: src, cb_page: location.pathname });
  }
  document.addEventListener('submit', function (e) {
    if (window.gtag) gtag('event', 'cloudburst_submit', { cb_src: src, cb_page: location.pathname, cb_form: (e.target && (e.target.id || e.target.getAttribute('name'))) || '' });
  }, true);

  var choice = store('weita_cookies');
  if (choice === 'accept') { loadGA(); return; }
  if (choice) return;
  function bar() {
    var b = document.createElement('div');
    b.setAttribute('role', 'region'); b.setAttribute('aria-label', 'Cookie notice');
    b.style.cssText = 'position:fixed;left:16px;right:16px;bottom:calc(env(safe-area-inset-bottom,0px) + 16px);z-index:9999;max-width:460px;margin-left:auto;background:rgba(18,15,46,.94);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);color:#F4F2FF;border:1px solid rgba(255,255,255,.18);border-radius:16px;padding:16px 18px;font:14px/1.5 Inter,Arial,sans-serif;box-shadow:0 18px 50px -20px #000';
    b.innerHTML = '<p style="margin:0 0 12px">We would like to use Google Analytics cookies to see which links bring people here. They run only if you choose Accept. <a href="/privacy/" style="color:#fff;text-decoration:underline">Privacy Notice</a></p>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap"><button type="button" data-c="accept">Accept</button><button type="button" data-c="decline">Decline</button></div>';
    [].forEach.call(b.querySelectorAll('button'), function (x) {
      x.style.cssText = 'font:600 14px Inter,Arial,sans-serif;border:0;border-radius:999px;padding:10px 18px;cursor:pointer;background:#FF4D5E;color:#120F2E';
      x.addEventListener('click', function () { var v = x.getAttribute('data-c'); store('weita_cookies', v); b.remove(); if (v === 'accept') loadGA(); });
    });
    document.body.appendChild(b);
  }
  if (document.body) bar(); else document.addEventListener('DOMContentLoaded', bar);
})();
