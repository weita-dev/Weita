// "Ask the leaders" (/ask/?src=<channel>): Cloudburst Security Conclave asks
// strong cloud security talent what the leaders should answer on stage in March.
//
// Six short steps. Nothing personal is asked unless the person would like an
// invitation (Yes or Maybe), and then only on the last screen, with consent.
// The form is not a booking: seats are by invitation, after the team calls.
// The page is the talent's: Cloudburst's look, "Curated by WeiTA" at the foot only.

import { configured, api } from './db.js';

const params = new URLSearchParams(location.search);
const SOURCE = (params.get('src') || '').trim().toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40) || null;
const DRAFT = 'cloudburst-ask';
const TOTAL = 6;

const AREAS = [
  ['cloud_security', 'Cloud security'], ['devsecops', 'DevSecOps'], ['iam', 'Identity and access (IAM)'],
  ['pam', 'Privileged access (PAM)'], ['security_architecture', 'Security architecture'],
  ['appsec', 'Application security'], ['other', 'Other']
];
const YEARS = [['5_8', '5 to 8'], ['8_12', '8 to 12'], ['12_15', '12 to 15'], ['15_plus', '15+']];
const CHANGING = [
  'AI agents and machine identities', 'Cloud sprawl across AWS, Azure and GCP', 'Zero trust moving from slides to practice',
  'Security moving into platform teams', 'Fewer tools, one console', 'Regulation and DPDP', 'Smaller teams, bigger scope'
];
const GAPS = [
  'Pay not keeping pace with the market', 'Little exposure to modern tech (cloud-native, AI)', 'No budget or time for learning and certifications',
  'Unclear path to architect or leadership', 'Too little flexible or remote work', 'Security not taken seriously by leadership',
  'Little say in security decisions', 'Other'
];
const TOPICS = [
  'Who owns identity when AI agents act for us?',
  'What will a cloud security leader hire for in 2027?',
  'Is DevSecOps working, or was it just renamed?',
  'Where did zero trust actually break?',
  'Which skills will be worth more in two years?',
  'How does an engineer grow into a security architect?'
];
const SHIFTS = [
  ['Identity is the new perimeter', 'Knowing who, and what, can reach a system now counts as much as knowing the network.'],
  ['Machines outnumber people', 'Service accounts, keys and AI agents hold access too. People who can secure them stand out.'],
  ['Security moves into the platform', 'Working inside pipelines and code is becoming part of the security job.'],
  ['Depth over more tools', 'Teams use fewer consoles and value people who understand the whole picture.'],
  ['A clearer path to architecture', 'Designing for risk, not only running tools, is what moves careers forward.']
];
const CONSENT = 'Cloudburst Security Conclave (curated by WeiTA) may keep these details and contact me about the room.';
const WHATSAPP = 'Send me updates about the room on WhatsApp.';

const S = {
  step: 0, sending: false, errors: {}, preview: !configured,
  a: { area: '', area_other: '', years: '', changing: [], changing_note: '', gap: '', gap_other: '', topic: '', question: '', coming: '' },
  p: { full_name: '', email: '', company: '', designation: '', linkedin_url: '', phone: '' }, consent: false, whatsapp: false
};

const $ = (s) => document.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function save() { try { localStorage.setItem(DRAFT, JSON.stringify({ step: S.step, a: S.a, p: S.p })); } catch (e) { /* private mode */ } }
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(DRAFT) || 'null');
    if (d && d.step > 0 && d.step <= TOTAL) { S.step = d.step; Object.assign(S.a, d.a); Object.assign(S.p, d.p); }
  } catch (e) { /* ignore */ }
}

// Pieces ----------------------------------------------------------------------------

const brand = (big) => big
  ? `<span class="cb-brand-big"><span class="cb-word">Cloudburst<b>Security Conclave</b></span><img src="img/mark-roles.svg" width="1350" height="840" alt="The Cloudburst cloud, split by a red line and filled with the 26 roles invited to the room"></span>`
  : `<span class="cb-brand"><img class="cb-mark" src="img/mark-roles.svg" alt=""><span><b>Cloudburst</b> Security Conclave</span></span>`;
const foot = () => `<footer class="cb-foot"><span>Bengaluru · First week of March</span><span>Curated by WeiTA</span></footer>`;
const err = (k) => (S.errors[k] ? `<p class="cb-err" id="e-${k}">${esc(S.errors[k])}</p>` : '');

function chips(name, list, { multi = false, max = 1 } = {}) {
  const cur = S.a[name];
  return `<div class="cb-chips" role="group" aria-labelledby="l-${name}">${list.map((o) => {
    const [v, label] = Array.isArray(o) ? o : [o, o];
    const on = multi ? cur.includes(v) : cur === v;
    const full = multi && !on && cur.length >= max;
    return `<button type="button" class="cb-chip${on ? ' on' : ''}" aria-pressed="${on}" data-act="chip" data-name="${name}" data-v="${esc(v)}"${full ? ' aria-disabled="true"' : ''}>${esc(label)}</button>`;
  }).join('')}</div>`;
}

function head() {
  const bars = Array.from({ length: TOTAL }, (_, i) => `<i class="${i < S.step ? 'on' : ''}"></i>`).join('');
  return `<header class="cb-bar">${brand()}<span class="cb-step">Step ${S.step} of ${TOTAL}</span></header>
    <div class="cb-progress" aria-hidden="true">${bars}</div>`;
}

function nav(label = 'Continue') {
  return `<div class="cb-nav"><button type="button" class="cb-back" data-act="back">Back</button>
    <button type="submit" class="cb-go"${S.sending ? ' disabled' : ''}>${S.sending ? 'Submitting…' : label}</button></div>`;
}

// Screens ---------------------------------------------------------------------------

function intro() {
  return `<section class="cb-hero">
    <div class="cb-hero-in">
      ${brand(true)}
      <p class="cb-eyebrow">Bengaluru · First week of March</p>
      <h1>What should we ask the leaders of <em>cloud security</em>?</h1>
      <p class="cb-lede">In March, the people who lead cloud security in Bengaluru take the stage. The questions come from you, the people doing the work. Tell us what they should answer.</p>
      <button type="button" class="cb-go cb-go-big" data-act="start">Ask your question</button>
      <p class="cb-note">Two minutes · No sign-up · Only your email is needed</p>
    </div>
  </section>
  <main class="cb-wrap">
    <ol class="cb-how">
      <li><b>Tell us what is changing</b><span>In your work, not in the headlines</span></li>
      <li><b>Pick what the leaders must answer</b><span>The top picks become the March panels</span></li>
      <li><b>Get five shifts in cloud security work</b><span>Right after you finish</span></li>
    </ol>
  </main>${foot()}`;
}

function step1() {
  return `${head()}<main class="cb-wrap cb-form"><form id="f" novalidate>
    <h1 tabindex="-1">Where do you work in security?</h1>
    <h2 id="l-area">Your area</h2>${chips('area', AREAS)}${S.a.area === 'other' ? `<label class="cb-field"><span>Which area? A few words</span>
      <input id="area_other" data-a="area_other" maxlength="60" placeholder="For example: OT security, GRC, threat intelligence" value="${esc(S.a.area_other)}"${S.errors.area ? ` aria-invalid="true"` : ''}></label>` : ''}${err('area')}
    <h2 id="l-years">Years in the field <span class="cb-opt">5 or more</span></h2>${chips('years', YEARS)}${err('years')}
    ${nav()}</form></main>${foot()}`;
}

function step2() {
  return `${head()}<main class="cb-wrap cb-form"><form id="f" novalidate>
    <h1 tabindex="-1">What is really changing in your work?</h1>
    <h2 id="l-changing">Pick up to two</h2>${chips('changing', CHANGING, { multi: true, max: 2 })}${err('changing')}
    <label class="cb-field"><span>Anything else, in one line <span class="cb-opt">optional</span></span>
      <input id="changing_note" data-a="changing_note" maxlength="300" value="${esc(S.a.changing_note)}" placeholder="What you see that others are missing"></label>
    ${nav()}</form></main>${foot()}`;
}

function stepYou() {
  const other = (k) => S.a[k] === 'Other' ? `<label class="cb-field"><span>Tell us in a few words</span>
      <input id="${k}_other" data-a="${k}_other" maxlength="60" value="${esc(S.a[k + '_other'])}"${S.errors[k] ? ` aria-invalid="true"` : ''}></label>` : '';
  return `${head()}<main class="cb-wrap cb-form"><form id="f" novalidate>
    <h1 tabindex="-1">Your employer</h1>
    <h2 id="l-gap">Where does your current employer fall shortest?</h2>${chips('gap', GAPS)}${other('gap')}${err('gap')}
    <p class="cb-note">Never shown with your name. Leaders see only the totals.</p>
    ${nav()}</form></main>${foot()}`;
}

function step3() {
  return `${head()}<main class="cb-wrap cb-form"><form id="f" novalidate>
    <h1 tabindex="-1">Which question must the leaders answer on stage?</h1>
    <h2 id="l-topic">Pick one</h2>${chips('topic', TOPICS)}${err('topic')}
    ${nav()}</form></main>${foot()}`;
}

function step4() {
  return `${head()}<main class="cb-wrap cb-form"><form id="f" novalidate>
    <h1 tabindex="-1">Your own question for the leaders</h1>
    <p class="cb-sub">The one thing you would ask a CISO or a head of cloud security if you had them for two minutes.</p>
    <label class="cb-field"><span class="cb-sr">Your question</span>
      <textarea id="question" data-a="question" rows="2" maxlength="500" placeholder="For example: when you hire for cloud security, what do you check that a CV never shows?">${esc(S.a.question)}</textarea></label>
    <p class="cb-note">Optional. The best questions are asked on stage, without your name.</p>
    ${nav()}</form></main>${foot()}`;
}

function step5() {
  const seat = S.a.coming === 'yes' || S.a.coming === 'maybe';
  const f = (k, label, attrs = '', note = '') => `<label class="cb-field"><span>${label}</span>
    <input id="${k}" data-p="${k}" value="${esc(S.p[k])}" ${attrs}${S.errors[k] ? ` aria-invalid="true" aria-describedby="e-${k}"` : ''}>${note}</label>${err(k)}`;
  return `${head()}<main class="cb-wrap cb-form"><form id="f" novalidate>
    <h1 tabindex="-1">Would you like an invitation to the room?</h1>
    <p class="cb-sub">First week of March in Bengaluru. Seats are by invitation only.</p>
    ${chips('coming', [['yes', 'Yes, please consider me'], ['maybe', 'Maybe'], ['no', 'Not this time']])}${err('coming')}
    ${S.a.coming === 'no' ? `<div class="cb-seat">
      ${f('email', 'Email', 'type="email" autocomplete="email" maxlength="200"', '<span class="cb-note">Only to share what the leaders answered. Nothing else.</span>')}
    </div>` : ''}
    ${seat ? `<div class="cb-seat">
      <p class="cb-sub">So we can reach you. Only the curation team sees this.</p>
      ${f('full_name', 'Your name', 'autocomplete="name" maxlength="120"')}
      ${f('email', 'Email', 'type="email" autocomplete="email" maxlength="200"')}
      ${S.a.coming === 'yes' ? f('phone', 'Mobile', 'type="tel" inputmode="tel" autocomplete="tel" maxlength="20" placeholder="+91"') : ''}
      ${f('linkedin_url', 'LinkedIn', 'inputmode="url" autocapitalize="off" spellcheck="false" maxlength="300" placeholder="linkedin.com/in/your-name"')}
      <button type="button" role="checkbox" class="cb-consent" aria-checked="${S.consent}" data-act="consent"><span class="box" aria-hidden="true"></span><span>${esc(CONSENT)}</span></button>
      ${err('consent')}
      ${S.a.coming === 'yes' ? `<button type="button" role="checkbox" class="cb-consent" aria-checked="${S.whatsapp}" data-act="whatsapp"><span class="box" aria-hidden="true"></span><span>${esc(WHATSAPP)} <span class="cb-opt">optional</span></span></button>` : ''}
    </div>` : ''}
    ${nav('Submit my question')}</form></main>${foot()}`;
}

function thanks() {
  const url = location.origin + location.pathname + '?src=share';
  const text = 'Cloudburst Security Conclave is asking cloud security people what the leaders should answer on stage in March. Add your question:';
  const seat = S.a.coming === 'yes' || S.a.coming === 'maybe';
  return `<section class="cb-hero cb-hero-thanks"><div class="cb-hero-in">${brand(true)}
      <h1>Thank you. Your question is in.</h1>
      <p class="cb-lede">The questions most people pick become the March panels.${seat ? ' Seats are by invitation only. If your profile fits, our team will reach out.' : ''}</p>
      ${S.preview ? '<p class="cb-preview">Preview only: this answer was not saved.</p>' : ''}
    </div></section>
    <main class="cb-wrap">
      <h2 class="cb-h2">Five shifts in cloud security work for 2027</h2>
      <ol class="cb-shifts">${SHIFTS.map(([h, t]) => `<li><b>${esc(h)}</b><span>${esc(t)}</span></li>`).join('')}</ol>
      <h2 class="cb-h2">Know someone who should ask too?</h2>
      <div class="cb-share">
        <a class="cb-go" target="_blank" rel="noopener" href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}">Share on LinkedIn</a>
        <a class="cb-go" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(text + ' ' + url)}">Share on WhatsApp</a>
        <button type="button" class="cb-go" data-act="copy" data-url="${esc(url)}">Copy link</button>
      </div>
    </main>${foot()}`;
}

// Drawing and actions -------------------------------------------------------------------

const SCREENS = [intro, step1, step2, stepYou, step3, step4, step5, thanks];

function draw(focus = false) {
  $('#app').innerHTML = SCREENS[S.step]();
  document.body.classList.toggle('cb-dark', S.step === 0 || S.step === 7);
  if (focus) {
    window.scrollTo(0, 0);
    const h = $('#app h1');
    if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
  }
}

function read() {
  document.querySelectorAll('[data-a]').forEach((el) => { S.a[el.dataset.a] = el.value; });
  document.querySelectorAll('[data-p]').forEach((el) => { S.p[el.dataset.p] = el.value; });
  save();
}

function check() {
  const e = {};
  if (S.step === 1) {
    if (!S.a.area) e.area = 'Please pick your area';
    else if (S.a.area === 'other' && !S.a.area_other.trim()) e.area = 'Please tell us your area in a few words';
    if (!S.a.years) e.years = 'Please pick your years';
  }
  if (S.step === 2 && !S.a.changing.length && !S.a.changing_note.trim()) e.changing = 'Pick one, or write a line below';
  if (S.step === 3) {
    if (!S.a.gap) e.gap = 'Please pick one';
    else if (S.a.gap === 'Other' && !S.a.gap_other.trim()) e.gap = 'Please add a few words';
  }
  if (S.step === 4 && !S.a.topic) e.topic = 'Please pick one';
  if (S.step === 6) {
    if (!S.a.coming) e.coming = 'Please pick one';
    if (S.a.coming && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(S.p.email.trim())) e.email = 'Please check your email';
    if (S.a.coming === 'yes' || S.a.coming === 'maybe') {
      if (!S.p.full_name.trim()) e.full_name = 'Please add your name';
      if (!S.p.linkedin_url.trim()) e.linkedin_url = 'Please add your LinkedIn';
      if (S.a.coming === 'yes' && S.p.phone.replace(/[^0-9]/g, '').length < 10) e.phone = 'Please add your mobile number';
      if (!S.consent) e.consent = 'Please tick the box so we can keep your details';
    }
  }
  return e;
}

// LinkedIn: people type their profile name or paste the whole link; keep only the name.
function liHandle(v) {
  const s = (v || '').trim();
  const m = s.match(/linkedin\.com\/in\/([^/?#\s]+)/i);
  const h = decodeURIComponent(m ? m[1] : s.replace(/^@/, '')).replace(/\/+$/, '');
  return /^[\p{L}\p{N}_%-]{3,100}$/u.test(h) ? h : '';
}
function linkedin(v) {
  const h = liHandle(v);
  return h ? 'https://www.linkedin.com/in/' + encodeURIComponent(h) + '/' : v.trim().slice(0, 300);
}

function pick(k) { return S.a[k] === 'Other' ? 'Other: ' + S.a[k + '_other'].trim().slice(0, 60) : S.a[k]; }

// cloudburst_ask saves the answer and keeps a copy for the portal. Until that
// function is set up on the website's Supabase, the answer goes to ask_leaders as before.
async function askCopy(args) {
  try { return await api('cloudburst_ask', args); }
  catch (e) { if (e && (e.code === 'PGRST202' || e.code === '42883')) return api('ask_leaders', args); throw e; }
}

async function send() {
  S.sending = true;
  draw();
  const seat = S.a.coming === 'yes' || S.a.coming === 'maybe';
  try {
    if (S.preview) throw new Error('not-open');
    {
      await askCopy({
        p: {
          area: S.a.area === 'other' ? 'Other: ' + S.a.area_other.trim().slice(0, 60) : S.a.area,
          years: S.a.years, changing: S.a.changing.slice(0, 2), changing_note: S.a.changing_note, gap: pick('gap'),
          topic: S.a.topic, question: S.a.question, coming: S.a.coming,
          email: S.p.email.trim(),
          full_name: seat ? S.p.full_name.trim() : '',
          phone: S.a.coming === 'yes' ? S.p.phone.trim() : '',
          linkedin_url: seat ? linkedin(S.p.linkedin_url) : '',
          whatsapp: S.a.coming === 'yes' && S.whatsapp,
          consent_text: seat ? CONSENT + (S.a.coming === 'yes' && S.whatsapp ? ' ' + WHATSAPP : '') : 'Email kept only to share the answers.'
        },
        p_source: SOURCE
      });
    }
    S.sending = false;
    try { localStorage.removeItem(DRAFT); } catch (e) { /* ignore */ }
    S.step = 7;
    draw(true);
  } catch (e) {
    console.error(e);
    S.sending = false;
    S.errors = { coming: (e && e.message === 'not-open') ? 'Answers open soon. Please write to sales@weita.in for now.' : (e && e.message && e.message.includes('email')) ? 'Please check your email' : 'That did not send. Please check your connection and try again.' };
    draw();
  }
}

function go(step) { S.step = step; S.errors = {}; save(); draw(true); }

document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-act]');
  if (!t) return;
  const act = t.dataset.act;
  if (act === 'start') go(1);
  if (act === 'back') { read(); go(S.step - 1); }
  if (act === 'consent') { read(); S.consent = !S.consent; delete S.errors.consent; draw(); }
  if (act === 'whatsapp') { read(); S.whatsapp = !S.whatsapp; draw(); }
  if (act === 'copy') {
    navigator.clipboard?.writeText(t.dataset.url).then(() => { t.textContent = 'Link copied'; }, () => { t.textContent = t.dataset.url; });
  }
  if (act === 'chip') {
    if (t.getAttribute('aria-disabled') === 'true') return;
    read();
    const { name, v } = t.dataset;
    if (Array.isArray(S.a[name])) {
      S.a[name] = S.a[name].includes(v) ? S.a[name].filter((x) => x !== v) : [...S.a[name], v].slice(0, 2);
    } else {
      S.a[name] = v;
    }
    delete S.errors[name];
    save();
    draw();
    const again = document.querySelector(`[data-act="chip"][data-name="${name}"][data-v="${CSS.escape(v)}"]`);
    if (again) again.focus();
  }
});

document.addEventListener('submit', (e) => {
  if (e.target.id !== 'f') return;
  e.preventDefault();
  read();
  S.errors = check();
  if (Object.keys(S.errors).length) {
    draw();
    const first = document.querySelector('.cb-err');
    if (first) first.scrollIntoView({ block: 'center' });
    return;
  }
  if (S.step < TOTAL) go(S.step + 1); else send();
});

document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.matches('[data-a], [data-p]')) read();
});

load();
draw();
