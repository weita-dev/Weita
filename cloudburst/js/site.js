/* Shared behaviour: weighted scroll, reveals, the disc, and the forms. */
window.CB = (() => {
  const C = window.CONTENT, root = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  root.classList.add('js');

  /* ---------- Weighted scroll ----------
     The wheel sets a target and the page glides to it. Lower weight = heavier.
     Touch, keyboard, scrollbar and reduced motion keep the browser's own scrolling. */
  const S = { weight: 9, cur: scrollY, to: scrollY, on: false, tween: null };
  const max = () => root.scrollHeight - innerHeight;
  const put = y => scrollTo({ top: y, behavior: 'instant' });
  const stop = () => { S.on = false; S.tween = null; };
  const nested = el => { for (; el && el !== document.body; el = el.parentElement) { if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY)) return true; } return false; };
  if (!reduce) addEventListener('wheel', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    if ($('dialog[open]')) { if (!nested(e.target)) e.preventDefault(); return; }
    if (nested(e.target)) return;
    e.preventDefault();
    const d = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
    if (!S.on || S.tween) { S.cur = S.to = scrollY; S.tween = null; }
    S.to = clamp(S.to + d, 0, max()); S.on = true;
  }, { passive: false });
  addEventListener('keydown', e => { if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ', 'Tab'].includes(e.key)) stop(); });
  addEventListener('pointerdown', stop); addEventListener('touchstart', stop, { passive: true });

  function go(target, focus) {
    const y = clamp(typeof target === 'number' ? target : target.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(target).scrollMarginTop) || 0), 0, max());
    if (reduce) put(y);
    else { S.on = true; S.tween = { a: scrollY, b: y, t: 0, dur: clamp(Math.abs(y - scrollY) / 2200, .6, 1.5) }; }
    if (focus && target.focus) { target.tabIndex = -1; target.focus({ preventScroll: true }); target.style.outline = 'none'; }
  }

  /* One frame loop. onScroll callbacks only run when the page has moved or resized. */
  const fns = []; let last = 0, py = -1, dirty = true;
  const onScroll = f => { fns.push(f); dirty = true; };
  const touch = () => { dirty = true; };
  addEventListener('resize', touch); addEventListener('load', touch);
  (function frame(t) {
    const dt = Math.min(.05, (t - last) / 1000 || .016); last = t;
    if (S.on) {
      if (S.tween) { const w = S.tween; w.t += dt / w.dur; S.cur = lerp(w.a, w.b, ease(clamp(w.t))); if (w.t >= 1) stop(); }
      else { S.cur += (S.to - S.cur) * (1 - Math.exp(-dt * S.weight)); if (Math.abs(S.to - S.cur) < .4) { S.cur = S.to; S.on = false; } }
      put(S.cur);
    }
    const y = scrollY;
    if (dirty || y !== py) { const dir = Math.sign(y - py); py = y; dirty = false; const vh = innerHeight; fns.forEach(f => f(y, vh, dir)); }
    requestAnimationFrame(frame);
  })(0);
  /* 0 when a tall pinned section starts to stick, 1 when it lets go */
  const pinned = el => { const r = el.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); };
  /* 0 when an element enters at the bottom, 1 when it leaves at the top */
  const through = el => { const r = el.getBoundingClientRect(); return clamp((innerHeight - r.top) / (innerHeight + r.height)); };

  /* ---------- Reveals: play once, then stay ---------- */
  function reveal() {
    $$('[data-rv=words]').forEach(el => {
      let k = 0;
      const walk = n => [...n.childNodes].forEach(c => {
        if (c.nodeType === 3) {
          const f = document.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach(w => {
            if (!w) return; if (!w.trim()) { f.append(' '); return; }
            const o = document.createElement('span'), i = document.createElement('span'); o.className = 'w'; o.style.setProperty('--k', k++); i.textContent = w; o.append(i); f.append(o);
          }); c.replaceWith(f);
        } else if (c.nodeType === 1) walk(c);
      }); walk(el);
    });
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting && e.boundingClientRect.top > 0) return;
      e.target.classList.add('in'); io.unobserve(e.target); if (e.target.dataset.count) count(e.target);
    }), { threshold: .15, rootMargin: '0px 0px -7% 0px' });
    $$('[data-rv],[data-count]').forEach(el => io.observe(el));
  }
  function count(el) {
    const n = +el.dataset.count, pre = el.dataset.pre || ''; if (reduce) return; let t0;
    requestAnimationFrame(function f(t) { t0 ??= t; const p = clamp((t - t0) / 1300); el.textContent = pre + Math.round(n * (1 - Math.pow(1 - p, 4))); if (p < 1) requestAnimationFrame(f); });
  }

  /* ---------- Swap text with a short stagger ---------- */
  function swap(el, html) { el.innerHTML = html; [...el.children].forEach((c, i) => c.style.setProperty('--i', i)); el.classList.remove('go'); void el.offsetWidth; el.classList.add('go', 'swap'); }

  /* ---------- The disc ---------- */
  function dial(el, { at = 0, onPick, onDrag } = {}) {
    const A = C.areas, seats = A.map(a => a.bands.reduce((x, y) => x + y)), total = seats.reduce((x, y) => x + y);
    let s = 0; const mid = seats.map(n => { const m = (s + n / 2) / total * 360; s += n; return m; });
    let marks = '', k = 0;
    seats.forEach((n, i) => { for (let j = 0; j < n; j++, k++) { const a = ((k + .5) / total * 360 - 90) * Math.PI / 180, c = Math.cos(a), q = Math.sin(a); marks += `<line data-a="${i}" x1="${50 + c * 46.4}" y1="${50 + q * 46.4}" x2="${50 + c * 49}" y2="${50 + q * 49}"/>`; } });
    el.innerHTML = `<div class="ptr" aria-hidden="true"></div><div class="disc" role="listbox" tabindex="0" aria-label="Areas. Use the arrow keys to turn the disc"><svg viewBox="0 0 100 100" aria-hidden="true">${marks}</svg>${A.map((a, i) => { const t = (mid[i] - 90) * Math.PI / 180; return `<div class="spoke" style="transform:translate(${Math.cos(t) * 37}cqw,${Math.sin(t) * 37}cqw)"><button type="button" role="option" tabindex="-1" data-i="${i}">${a.short}</button></div>`; }).join('')}</div><div class="hub"><b></b><span></span></div>`;
    const disc = $('.disc', el), btn = $$('.spoke button', el), lines = $$('line', el), num = $('.hub b', el), sub = $('.hub span', el);
    const api = { rot: at, sel: -1, at, mid, seats };
    const near = r => { let b = 0, bd = 999; mid.forEach((m, i) => { const d = Math.abs((((api.at - r - m) % 360) + 540) % 360 - 180); if (d < bd) { bd = d; b = i; } }); return b; };
    api.turn = r => { api.rot = r; disc.style.transform = `rotate(${r}deg)`; disc.style.setProperty('--un', -r + 'deg'); };
    api.mark = i => {
      if (i === api.sel) return; api.sel = i;
      btn.forEach((b, j) => b.setAttribute('aria-selected', j === i)); lines.forEach(l => l.classList.toggle('on', +l.dataset.a === i));
      num.textContent = seats[i]; sub.innerHTML = 'seats,<br>all open'; onPick && onPick(A[i], i, seats[i]);
    };
    api.pick = i => { i = (i + A.length) % A.length; let t = api.at - mid[i]; while (t - api.rot > 180) t -= 360; while (t - api.rot < -180) t += 360; disc.classList.remove('now'); api.turn(t); api.mark(i); };
    let drag = false, moved = false, prev = 0, v = 0, lt = 0;
    const ang = e => { const r = disc.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / Math.PI; };
    disc.addEventListener('pointerdown', e => { if (e.button) return; drag = true; moved = false; prev = ang(e); v = 0; lt = e.timeStamp; api.tot = 0; });
    addEventListener('pointermove', e => {
      if (!drag) return; let d = ang(e) - prev; if (d > 180) d -= 360; if (d < -180) d += 360; prev = ang(e); api.tot += d;
      if (!moved && Math.abs(api.tot) < 3) return;
      if (!moved) { moved = true; disc.classList.add('now', 'drag'); }
      const dt = Math.max(1, e.timeStamp - lt); lt = e.timeStamp; v = lerp(v, d / dt, .4);
      if (onDrag) onDrag(d); else { api.turn(api.rot + d); api.mark(near(api.rot)); }
    });
    const end = () => { if (!drag) return; drag = false; disc.classList.remove('now', 'drag'); if (moved) { if (onDrag) onDrag(0, true); else api.pick(near(api.rot + clamp(v * 220, -150, 150))); setTimeout(() => moved = false); } };
    addEventListener('pointerup', end); addEventListener('pointercancel', end);
    api.choose = api.pick;
    disc.addEventListener('click', e => { const b = e.target.closest('button'); if (b && !moved) api.choose(+b.dataset.i); });
    disc.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); api.choose((api.sel + d + A.length) % A.length); } });
    api.disc = disc; return api;
  }
  const bands = a => { const m = Math.max(...C.areas.flatMap(x => x.bands)); return `<ul class="bands">${C.bandNames.map(([n, y], i) => `<li><span>${n}<small>${y}</small></span><i><u style="transform:scaleX(${a.bands[i] / m})"></u></i><b>${a.bands[i]}</b></li>`).join('')}</ul>`; };
  const roles = a => `<ul class="roles">${a.roles.map(r => `<li>${r}</li>`).join('')}</ul>`;

  /* ---------- Forms: post to CONTENT.formEndpoint, or open an email while that is empty ---------- */
  const T = {
    talent: ['Join as talent', 'Put your question to the leaders'], sponsor: ['Become our sponsor', 'Be visible in the room. Meet your talent.'], exhibit: ['Become an exhibitor', 'Be visible. Launch your product there.'],
    speak: ['Speak', 'Take a seat on the panel'], moderate: ['Moderate', 'Run the panel'], nominate: ['Nominate', 'Know the right leader?']
  };
  document.body.insertAdjacentHTML('beforeend', `
  <dialog class="ask" aria-labelledby="askT"><form method="dialog">
    <div class="top"><span class="lbl" id="askW"></span><button type="button" class="x" aria-label="Close">×</button></div>
    <h2 id="askT"></h2><p class="note" id="askC"></p>
    <div class="two"><label>Name<input name="name" autocomplete="name" required></label><label>Role and company<input name="role" autocomplete="organization-title" required></label></div>
    <div class="two" data-t><label>Area<select name="area">${C.areas.map(a => `<option>${a.name}</option>`).join('')}</select></label><label>Experience<select name="yrs">${C.bandNames.map(b => `<option>${b[1].replace('yrs', 'years')}</option>`).join('')}</select></label></div>
    <label><span id="askL"></span><textarea name="msg" required></textarea></label>
    <p class="bad" role="alert" hidden></p>
    <button class="btn send" style="align-self:flex-start">${C.formEndpoint ? 'Send' : 'Write the email'}</button>
    ${C.formEndpoint ? '' : `<p class="note">Opens a ready-to-send email to ${C.mail} in your mail app. Nothing goes out until you send it.</p>`}
  </form><div class="done" hidden><div class="top"><span></span><button type="button" class="x" aria-label="Close">×</button></div><h2 tabindex="-1">Thank you. We have your details.</h2></div></dialog>
  <dialog class="mob" aria-label="Menu"><nav><button type="button" class="x" aria-label="Close menu">×</button>${$$('.nl a').map(a => `<a href="${a.getAttribute('href')}">${a.textContent}</a>`).join('')}<button type="button" class="btn" data-ask="talent">Join as talent</button></nav></dialog>`);
  const ask = $('.ask'), mob = $('.mob'), F = $('form', ask); let intent = 'talent', ctx = '';
  const lock = () => { root.style.overflow = $('dialog[open]') ? 'hidden' : ''; };
  function openAsk(i, c = '', area) {
    intent = i; ctx = c; if (mob.open) mob.close(); $('#askW').textContent = T[i][0]; $('#askT').textContent = T[i][1]; $('#askC').textContent = c; $('#askC').hidden = !c;
    const tal = i === 'talent'; $('[data-t]', ask).hidden = !tal; $('#askL').textContent = tal ? 'Your question' : i === 'nominate' ? 'Who should we invite, and why?' : 'Your message';
    F.hidden = false; $('.done', ask).hidden = true; $('.bad', ask).hidden = true;
    if (area != null) F.area.selectedIndex = area; hint(); stop(); ask.showModal(); lock(); F.name.focus();
  }
  const hint = () => { F.msg.placeholder = intent === 'talent' ? 'For example: ' + C.areas[F.area.selectedIndex].q : ''; };
  F.area.addEventListener('change', hint);
  F.addEventListener('submit', async e => {
    e.preventDefault(); const tal = intent === 'talent';
    const data = { type: intent, name: F.name.value.trim(), role: F.role.value.trim(), message: F.msg.value.trim(), ...(tal && { area: F.area.value, experience: F.yrs.value }), ...(ctx && { context: ctx }) };
    if (!C.formEndpoint) {
      const body = [`Name: ${data.name}`, `Role and company: ${data.role}`, ...(tal ? [`Area: ${data.area}`, `Experience: ${data.experience}`] : []), ...(ctx ? [ctx] : []), '', data.message].join('\r\n');
      location.href = `mailto:${C.mail}?subject=${encodeURIComponent('Cloudburst: ' + T[intent][0])}&body=${encodeURIComponent(body)}`; return;
    }
    const b = $('.send', ask), bad = $('.bad', ask); b.disabled = true; b.textContent = 'Sending'; bad.hidden = true;
    try {
      const r = await fetch(C.formEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      if (!r.ok) throw new Error(r.status);
      F.reset(); F.hidden = true; $('.done', ask).hidden = false; $('.done h2', ask).focus();
    } catch (err) { bad.textContent = `That did not send. Please try again, or write to ${C.mail}.`; bad.hidden = false; }
    b.disabled = false; b.textContent = 'Send';
  });
  [ask, mob].forEach(d => { d.addEventListener('close', lock); d.addEventListener('click', e => { if (e.target === d || e.target.closest('.x')) d.close(); }); });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-ask]');
    if (b && b.dataset.ask === 'survey') { e.preventDefault(); window.open(C.surveyUrl, '_blank', 'noopener'); return; }
    if (b) { e.preventDefault(); openAsk(b.dataset.ask, b.dataset.ctx, b.dataset.area); return; }
    const m = e.target.closest('.menu-b'); if (m) { mob.showModal(); lock(); return; }
    const a = e.target.closest('a[href^="#"]'); if (!a) return;
    const t = a.hash.length > 1 && $(a.hash); if (!t) return; e.preventDefault(); if (mob.open) mob.close(); history.pushState(null, '', a.hash); go(a.hash === '#top' ? 0 : t, true);
  });

  /* ---------- Nav: solid after the top, marks the section you are in ---------- */
  const nav = $('.nav'), links = $$('.nl a'), secs = links.map(a => $(a.hash));
  onScroll((y, vh) => {
    nav.classList.toggle('solid', y > 60); let on = -1; secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top < vh * .45) on = i; });
    links.forEach((l, i) => i === on ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current'));
  });

  return { C, $, $$, S, reduce, clamp, lerp, seg, ease, go, put, onScroll, touch, pinned, through, reveal, swap, dial, bands, roles };
})();

/* ==================== Page ==================== */
{
const { C, $, $$, S, reduce, clamp, lerp, seg, ease, go, put, onScroll, touch, pinned, through, swap, reveal, dial, bands, roles } = CB;
S.weight = 6.5; // scroll weight: lower is heavier
const root = document.documentElement, LEAN = -.262; // the slope of the logo's red line

// ---------- Opening ----------
const P = C.photos;
$('#mos').innerHTML = `<div class="slot"></div>` + [2, 0, 3, 1, 4].map(i => `<figure class="tile t${i}${i === 2 ? ' main' : ''}"><img src="${P[i].src}" alt="${P[i].alt}" style="object-position:${P[i].x}% 50%">${i === 2 ? `<figcaption class="big"><b>From the door to the stage.</b><span>A real Bengaluru talent room</span></figcaption>` : `<figcaption class="cap">${P[i].label}</figcaption>`}</figure>`).join('');
// Phones: the same photos as slanted cuts
const cuts = $('#cuts');
cuts.innerHTML = P.map((p, i) => `<button type="button" class="cut${i === 2 ? ' on' : ''}" style="--d:${i};--x:${p.x}" aria-pressed="${i === 2}" aria-label="${p.label}: ${p.alt}"><img src="${p.src}" alt="" loading="lazy"><span class="edge"></span><span class="cap">${p.label}</span></button>`).join('');
$$('.cut', cuts).forEach((c, i, all) => c.addEventListener('click', () => all.forEach(o => { o.classList.toggle('on', o === c); o.setAttribute('aria-pressed', o === c); })));
const open = $('.open'), stage = $('.stage0'), main = $('.main'), mos = $('#mos'), slot = $('.slot'), jamb = $$('.jamb'), hero = $('#hero'), tx = $('#heroTx'), facts = $('#facts'), big = $('.big'), door = $('#door');
const cl = $('#cloud .cl'), cr = $('#cloud .cr'), cs = $('#cloud .cs'), side = [['.t0', -1, -1], ['.t1', -1, 1], ['.t3', 1, -1], ['.t4', 1, 1]].map(([s, x, y]) => [$(s), x, y]);
let pin = false, box = null;
function measure() {
  pin = !reduce && innerWidth > 860 && innerHeight >= 640;
  root.classList.toggle('pin', pin);
  if (!pin) { main.removeAttribute('style'); [cl, cr, cs, tx, facts, big, ...side.map(s => s[0])].forEach(e => { e.style.transform = e.style.opacity = e.style.visibility = ''; }); hero.inert = false; return; }
  const s = stage.getBoundingClientRect(), c = $('#cloud').getBoundingClientRect(), m = slot.getBoundingClientRect(), g = mos.getBoundingClientRect();
  box = { W: s.width, H: s.height, cx: c.left - s.left + c.width * .5335, cy: c.top - s.top + c.height / 2, ch: c.height * .97, sw: c.width * .0176, ox: g.left - s.left, oy: g.top - s.top, m: { x: m.left - s.left, y: m.top - s.top, w: m.width, h: m.height } };
}
function opening() {
  if (!pin) return; const p = pinned(open), { W, H, cy, m, ox, oy } = box;
  const a = ease(seg(p, .015, .36)), q = seg(p, .015, .1), b = ease(seg(p, .48, .82)), started = p > .015;
  // the red line widens into a doorway, at the same angle, from where it sits in the logo
  const full = W / 2 + -LEAN * H / 2 + 20, w = lerp(box.sw / 2, full, a), cx = lerp(box.cx, W / 2, a);
  const y0 = lerp(cy - box.ch / 2, 0, q), y1 = lerp(cy + box.ch / 2, H, q), x = y => cx + LEAN * (y - cy * (1 - a) - H / 2 * a);
  main.style.visibility = started ? 'visible' : 'hidden';
  main.style.clipPath = a < 1 ? `polygon(${x(y0) - w}px ${y0}px,${x(y0) + w}px ${y0}px,${x(y1) + w}px ${y1}px,${x(y1) - w}px ${y1}px)` : 'none';
  jamb.forEach((j, i) => { const sgn = i ? 1 : -1; j.style.visibility = started && a < 1 ? 'visible' : 'hidden'; j.style.transform = `translate(${x((y0 + y1) / 2) + sgn * w}px,${(y0 + y1 - H) / 2}px) skewX(-14.7deg) scale(${lerp(box.sw / 24, 1, Math.min(1, a * 5))},${(y1 - y0) / H})`; });
  cs.style.opacity = started ? 0 : 1;
  const push = w - box.sw / 2; cl.style.transform = `translateX(${-push + (cx - box.cx)}px)`; cr.style.transform = `translateX(${push + (cx - box.cx)}px)`;
  const f = 1 - seg(p, .06, .2); tx.style.opacity = f; tx.style.transform = `translateX(${-(1 - f) * 90}px)`; facts.style.opacity = f; facts.style.transform = `translateY(${(1 - f) * 40}px)`;
  hero.inert = p > .14; hero.style.visibility = a >= 1 ? 'hidden' : 'visible'; door.classList.toggle('live', b > .6);
  big.style.opacity = seg(p, .3, .4);
  // the photo settles into its place in the grid and the others arrive around it
  main.style.left = lerp(0, m.x, b) - ox + 'px'; main.style.top = lerp(0, m.y, b) - oy + 'px'; main.style.width = lerp(W, m.w, b) + 'px'; main.style.height = lerp(H, m.h, b) + 'px'; main.style.borderRadius = 14 * b + 'px';
  side.forEach(([t, sx, sy], i) => { const k = ease(seg(p, .56 + i * .035, .8 + i * .035)); t.style.opacity = k > 0 ? 1 : 0; t.style.transform = `translate(${sx * (1 - k) * 70}%,${sy * (1 - k) * 34}%)`; });
}

// ---------- Ways to join ----------
$('#stack').innerHTML = C.ways.map((w, i) => `<article class="way hov" style="--i:${i}"><div class="in"><div class="tx"><span class="who">${w.who}</span><h3>${w.h}</h3><p>${w.p}</p><button type="button" class="btn${i ? ' line' : ''}" data-ask="${w.survey ? 'survey' : w.intent}">${w.a}</button></div><div class="ph"><img src="${w.photo}" alt="" loading="lazy" style="object-position:${w.x}% 50%"></div><i class="sl"></i></div></article>`).join('');
const ways = $$('.way');
function stacking(y, vh) {
  ways.forEach((w, i) => {
    const r = w.getBoundingClientRect(), ph = $('.ph', w), inn = $('.in', w); if (r.bottom < -200 || r.top > vh + 200) return;
    w.classList.toggle('in-v', r.top < vh * .72); $('.sl', w).style.left = ph.offsetLeft + ph.offsetHeight * .131 - 3 + 'px';
    if (reduce) return; $('img', ph).style.setProperty('--py', ((r.top / vh) * 5).toFixed(2) + '%');
    const n = ways[i + 1]; const c = n && innerWidth > 860 ? clamp(1 - (n.getBoundingClientRect().top - r.top - 16) / r.height) : 0;
    inn.style.transform = c ? `scale(${1 - c * .045})` : ''; inn.style.filter = c ? `brightness(${1 - c * .35})` : '';
  });
}

// ---------- Talent ----------
const tal = $('#talent'), N = C.areas.length; let wheel = false, near = 0;
const d = dial($('#dial'), {
  onPick: (a, i) => { swap($('#area'), `<h3>${a.cap}</h3><div><span class="lbl">Seats by experience</span>${bands(a)}</div><div><span class="lbl">Roles we invite</span>${roles(a)}</div><div><span class="lbl">What they own</span><p>${a.own}</p></div><div><span class="lbl">A question they want answered</span><p class="q">“${a.q}”</p></div>`); $('#dAsk').dataset.area = i; },
  onDrag: (dd, end) => { if (wheel) { if (end) d.choose(d.sel); else put(scrollY - dd / 320 * span()); } else if (end) d.pick(d.sel); else { d.turn(d.rot + dd); let b = 0, bd = 999; d.mid.forEach((m, i) => { const k = Math.abs((((d.at - d.rot - m) % 360) + 540) % 360 - 180); if (k < bd) { bd = k; b = i; } }); d.mark(b); } }
});
const span = () => tal.offsetHeight - innerHeight, topOf = () => tal.getBoundingClientRect().top + scrollY;
d.choose = i => wheel ? go(topOf() + (i + .5) / N * span()) : d.pick(i);
function setWheel() { wheel = !reduce && innerWidth >= 1000 && innerHeight >= 660; tal.classList.toggle('turn', wheel); $('.hold .wrap').classList.toggle('dz', !wheel); d.at = wheel ? 90 : 0; d.disc.classList.toggle('now', wheel); if (!wheel) d.pick(Math.max(0, d.sel)); }
function turning() {
  if (!wheel) return; const f = pinned(tal) * N, i = Math.min(N - 1, Math.floor(f)), t = clamp(f - i);
  // each area rests in the middle of its stretch, and the disc turns between them
  const from = t < .5 ? Math.max(0, i - 1) : i, to = t < .5 ? i : Math.min(N - 1, i + 1), k = t < .5 ? .5 + .5 * ease2(t / .3) : .5 * (1 - ease2((1 - t) / .3));
  d.turn(d.at - lerp(d.mid[from], d.mid[to], k)); d.mark(i);
}
const ease2 = t => { t = clamp(t); return 1 - (1 - t) * (1 - t); };

// ---------- On stage ----------
$('#tabs').innerHTML = C.panels.map((p, i) => `<button type="button" role="tab" id="tab${i}" aria-controls="pan"><small>Panel ${i + 1}</small>${p.h}</button>`).join('');
const tabs = $$('#tabs button');
function panel(i, focus) {
  const p = C.panels[i], c = `Panel ${i + 1}: ${p.h}`; tabs.forEach((t, j) => { t.setAttribute('aria-selected', i === j); t.tabIndex = i === j ? 0 : -1; }); if (focus) { tabs[i].focus(); }
  $('#pan').setAttribute('aria-labelledby', 'tab' + i);
  swap($('#pan'), `<blockquote>“${p.q}”</blockquote><p class="w">${p.w}</p><div class="seats">${p.seats.map(([r, k], j) => `<div class="seat"><img src="logo/Cloudburst_Mark_Solid_Paper.svg" alt=""><em>${j ? 'Speaker' : 'Moderator'}</em><b>${r}</b><span>${j ? k : 'Runs the panel'}, to be announced</span><button type="button" class="btn line sm" data-ask="${j ? 'speak' : 'moderate'}" data-ctx="${c}. Seat: ${j ? r : 'Moderator'}">${j ? 'Speak' : 'Moderate'}</button></div>`).join('')}</div><div class="nom"><span>Know the right leader?</span><button type="button" class="btn line sm" data-ask="nominate" data-ctx="${c}">Nominate someone</button></div>`);
}
tabs.forEach((t, i) => { t.addEventListener('click', () => panel(i)); t.addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); panel((i + k + 4) % 4, true); } }); });
panel(0);
// a stage light that follows the pointer
const floor = $('#floor'); let lx = 0, ly = 0, tx2 = 0, ty2 = 0, lit = 0;
const light = () => { lx += (tx2 - lx) * .09; ly += (ty2 - ly) * .09; floor.style.setProperty('--mx', lx + 'px'); floor.style.setProperty('--my', ly + 'px'); lit = Math.abs(tx2 - lx) + Math.abs(ty2 - ly) > .5 ? requestAnimationFrame(light) : 0; };
floor.addEventListener('pointermove', e => { if (reduce || e.pointerType !== 'mouse') return; const r = floor.getBoundingClientRect(); tx2 = e.clientX - r.left; ty2 = e.clientY - r.top; if (!lit) { if (!lx) { lx = r.width / 2; } lit = requestAnimationFrame(light); } });

// ---------- Then / Now, and the cloud closing ----------
const th = $$('.then li'), nw = $$('.now li'), c2 = $('#cloud2');
function late(y, vh) {
  if (reduce) return; const r = $('.tn').getBoundingClientRect(), p = clamp((vh * .86 - r.top) / (vh * .5));
  th.forEach((l, i) => l.style.setProperty('--s', seg(p, i * .16, i * .16 + .3))); nw.forEach((l, i) => l.style.setProperty('--s', seg(p, .25 + i * .16, .5 + i * .16)));
  const q = c2.getBoundingClientRect(), k = 1 - ease(clamp((vh * 1.02 - q.top) / (vh * .72))); $('.cl', c2).style.transform = `translate(${-38 * k}%,${10 * k}%)`; $('.cr', c2).style.transform = `translate(${38 * k}%,${-10 * k}%)`;
}
// the bar steps aside going down and returns going up
const nav = $('.nav'); let acc = 0, ly0 = scrollY;
function navHide(y, vh) { const dy = y - ly0; ly0 = y; acc = Math.sign(dy) === Math.sign(acc) ? acc + dy : dy; if (y < vh * .5) nav.classList.remove('away'); else if (acc > 90) nav.classList.add('away'); else if (acc < -40) nav.classList.remove('away'); }
nav.addEventListener('focusin', () => nav.classList.remove('away'));

const layout = () => { measure(); setWheel(); touch(); };
layout(); addEventListener('resize', layout); addEventListener('load', layout); document.fonts && document.fonts.ready.then(layout);
onScroll(opening); onScroll(stacking); onScroll(turning); onScroll(late); onScroll(navHide);
reveal();
}
