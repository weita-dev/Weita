// Sponsor and exhibitor pages: one form, saved straight to the website's
// Supabase (api.cloudburst_interest), the same save point as the home page pop-ups.
// No email app opens. The portal copies every sign-up in within 5 minutes.
(() => {
  const C = window.CLOUDBURST_CONFIG || {};
  const KIND = document.body.dataset.kind; // 'sponsor' or 'exhibit'
  const MAIL = 'sales@weita.in';
  const $ = (s, r = document) => r.querySelector(s);
  const qs = new URLSearchParams(location.search);
  const SRC = (() => {
    const clean = v => (v || '').trim().toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40) || null;
    let v = clean(qs.get('src'));
    try { if (v) sessionStorage.setItem('cb-src', v); else v = clean(sessionStorage.getItem('cb-src')); } catch (e) { /* private mode */ }
    return v;
  })();
  const FREE = /@(gmail|googlemail|yahoo|ymail|rocketmail|outlook|hotmail|live|msn|icloud|me|mac|aol|proton|protonmail|pm|zoho|zohomail|rediffmail|rediff|gmx|mail|yandex|tutanota|tuta|hey|fastmail|inbox)\.[a-z.]+$/i;
  const workEmail = e => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(e) && !FREE.test(e);

  const F = $('#cbJoin'), bad = $('.cb-err', F), b = $('button[type=submit]', F);
  const say = m => { bad.textContent = m; bad.hidden = false; };
  F.addEventListener('submit', async e => {
    e.preventDefault();
    const email = F.email.value.trim();
    bad.hidden = true;
    if (F.website.value) return done(); // a bot filled the hidden field
    if (!F.name.value.trim()) { F.name.focus(); return say('Please add your name.'); }
    if (!workEmail(email)) { F.email.focus(); return say('Please use your work email, not a personal one.'); }
    b.disabled = true; b.textContent = 'Submitting…';
    try {
      const r = await fetch(`${C.supabaseUrl}/rest/v1/rpc/cloudburst_interest`, {
        method: 'POST',
        headers: { apikey: C.supabaseKey, authorization: `Bearer ${C.supabaseKey}`, 'content-type': 'application/json', 'content-profile': 'api' },
        body: JSON.stringify({ p: { kind: KIND, name: F.name.value.trim(), role: F.role.value.trim(), email, message: F.msg.value.trim(), context: 'page' }, p_source: SRC })
      });
      if (!r.ok) { let m = ''; try { m = (await r.json()).message || ''; } catch (x) { /* not json */ } throw new Error(m || String(r.status)); }
      done();
    } catch (err) {
      say(/work email/i.test(err.message) ? 'Please use your work email, not a personal one.'
        : /too many/i.test(err.message) ? 'Too many sign-ups just now. Please try again later.'
        : `That did not go through. Please try again, or write to ${MAIL}.`);
    }
    b.disabled = false; b.textContent = 'Submit';
  });
  function done() {
    F.hidden = true; const d = $('#cbDone'); d.hidden = false; $('h2', d).focus();
    try { scrollTo({ top: d.getBoundingClientRect().top + scrollY - 80, behavior: 'smooth' }); } catch (e) { /* old browser */ }
  }
})();
