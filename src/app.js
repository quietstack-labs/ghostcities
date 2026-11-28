// src/app.js — browser orchestrator (tasks.md task 20). The only module that touches the DOM
// besides effects.js. All HTML it injects comes from render.js, which escapes every field.

import { NEIGHBORHOODS, sanitise, validate } from './model.js';
import { generate } from './generator.js';
import { generateWithAI } from './ai.js';
import { renderPage, renderGuestbook } from './render.js';
import { encode, decode } from './share.js';
import { incrementCounter } from './counter.js';
import { resolveRing } from './webring.js';
import { buildStandaloneHtml, exportFileName } from './export.js';
import { startStarfield, startCursorTrail, createChiptune } from './effects.js';

const $ = (sel) => document.querySelector(sel);

const HOODS = {
  'CryptValley': { icon: '⚰️', blurb: 'Vampires, crypts, eternal night' },
  'HauntedHollywood': { icon: '🎬', blurb: 'Dead stars, cursed premieres' },
  'Area51-Graveyard': { icon: '👽', blurb: 'Aliens, autopsies, X-files' },
  'SunsetCemetery': { icon: '🌅', blurb: 'Tombstones at golden hour' },
  'WitchesHeartland': { icon: '🧙', blurb: 'Covens, potions, full moons' },
};

const IDEAS = [
  'my page about my cat who is a vampire',
  'a fan site for haunted lighthouses',
  'my collection of cursed VHS tapes',
  'a shrine to the ghost who lives in my dial-up modem',
  'my page about my grandma the friendly witch',
  'tips for befriending the zombies next door',
  'a fan site for Bigfoot, written by Bigfoot',
  'my haunted pumpkin patch and its 13 pumpkins',
];

const LIMITS = { title: 80, welcome: 280, aboutMe: 500, marqueeText: 140 };

const state = {
  model: null,
  description: '',
  hits: 0,
  countedIds: new Set(),
  trail: () => {},
  chiptune: createChiptune(),
};

const els = {
  form: $('#build-form'),
  desc: $('#desc'),
  count: $('#desc-count'),
  error: $('#desc-error'),
  hoods: $('#hood-list'),
  summon: $('#summon'),
  surprise: $('#surprise'),
  preview: $('#preview'),
  toggles: $('#widget-toggles'),
  regen: $('#regen'),
  share: $('#share'),
  exportBtn: $('#export'),
  toast: $('#toast'),
  ai: $('#ai-status'),
  loc: $('#location'),
  title: $('#browser-title'),
  status: $('#statusbar'),
  trail: $('#fx-trail'),
  contrast: $('#fx-contrast'),
};

const baseUrl = () => `${location.origin}${location.pathname}`;

// ─── storage helpers (Req 11, design §5.4) ───────────────────────────────────

function readGuestbook(id) {
  try {
    const v = JSON.parse(localStorage.getItem(`ghostcities:${id}:guestbook`) || '[]');
    return Array.isArray(v) ? v.filter((e) => e && typeof e.name === 'string' && typeof e.message === 'string') : [];
  } catch {
    return [];
  }
}

function writeGuestbook(id, entries) {
  try {
    localStorage.setItem(`ghostcities:${id}:guestbook`, JSON.stringify(entries.slice(0, 50)));
    return true;
  } catch {
    return false;
  }
}

// ─── UI bits ─────────────────────────────────────────────────────────────────

let toastTimer = 0;
function toast(msg) {
  els.toast.textContent = msg;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { els.toast.textContent = ''; }, 4200);
}

function selectedHood() {
  return els.form.querySelector('input[name="hood"]:checked')?.value || 'CryptValley';
}

function buildHoodPicker() {
  for (const id of NEIGHBORHOODS) {
    const label = document.createElement('label');
    label.className = 'hood';
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'hood';
    input.value = id;
    input.checked = id === 'CryptValley'; // Req 1.3
    const ico = document.createElement('span');
    ico.className = 'hood-ico';
    ico.setAttribute('aria-hidden', 'true');
    ico.textContent = HOODS[id].icon;
    const text = document.createElement('span');
    text.textContent = id;
    const small = document.createElement('small');
    small.textContent = HOODS[id].blurb;
    text.appendChild(small);
    label.append(input, ico, text);
    els.hoods.appendChild(label);
  }
  // Req 1.2 / 7.6: re-theme instantly, keep the copy
  els.hoods.addEventListener('change', () => {
    const hood = selectedHood();
    els.preview.dataset.neighborhood = hood;
    if (state.model) {
      state.model = { ...state.model, neighborhood: hood };
      show({ count: false });
    }
  });
}

function setHood(hood) {
  const input = els.form.querySelector(`input[name="hood"][value="${CSS.escape(hood)}"]`);
  if (input) input.checked = true;
  els.preview.dataset.neighborhood = hood;
}

function updateCount() {
  els.count.textContent = String(els.desc.value.trim().length);
}

// ─── AI status (Req 3) ───────────────────────────────────────────────────────

async function refreshAIStatus() {
  const LM = globalThis.LanguageModel;
  const chip = els.ai;
  if (!LM?.availability) {
    chip.dataset.state = 'off';
    chip.textContent = '🕯 Offline spirits: seeded generator (no on-device AI in this browser)';
    return;
  }
  let a = 'unavailable';
  try { a = await LM.availability(); } catch { /* fall through */ }
  if (a === 'available' || a === 'readily') {
    chip.dataset.state = 'ready';
    chip.textContent = '🔮 On-device AI ready: Gemini Nano writes your page';
  } else if (a === 'downloadable' || a === 'downloading' || a === 'after-download') {
    chip.dataset.state = 'download';
    chip.textContent = '🔮 Click to summon on-device AI (one-time model download)';
    chip.tabIndex = 0;
    chip.setAttribute('role', 'button');
  } else {
    chip.dataset.state = 'off';
    chip.textContent = '🕯 Offline spirits: seeded generator';
  }
}

async function summonModel() {
  const LM = globalThis.LanguageModel;
  if (!LM || els.ai.dataset.state !== 'download') return;
  els.ai.textContent = '🔮 Summoning… 0%';
  try {
    const s = await LM.create({
      monitor(m) {
        m.addEventListener('downloadprogress', (e) => {
          els.ai.textContent = `🔮 Summoning… ${Math.round(e.loaded * 100)}%`;
        });
      },
    });
    s.destroy?.();
  } catch { /* status refresh below reports the result */ }
  els.ai.removeAttribute('role');
  refreshAIStatus();
}

// ─── generation pipeline (Req 2, 3, 4, 7.7) ──────────────────────────────────

async function raise(variant = 0) {
  const description = els.desc.value.trim();
  if (description.length < 1 || description.length > 280) { // Req 2.2, 2.3
    els.error.hidden = false;
    els.error.textContent = description.length < 1
      ? 'Your page needs a description. Even ghosts have a theme.'
      : 'Keep it under 280 characters. Webmasters in 1999 were busy people.';
    els.desc.focus();
    return;
  }
  els.error.hidden = true;
  const hood = selectedHood();
  els.summon.setAttribute('aria-busy', 'true');
  els.summon.disabled = true;
  els.status.textContent = 'Connecting to host www.ghostcities.com…';

  // Regenerate (Req 7.7) varies the seed with trailing '!'s, which extractSubject strips.
  const seedText = description + '!'.repeat(variant);
  let model = null;
  let usedAI = false;
  const aiWanted = els.ai.dataset.state === 'ready';
  if (aiWanted) {
    els.status.textContent = 'Gemini Nano is channeling your page…';
    try {
      model = await withTimeout(generateWithAI(seedText, hood), 45000);
      usedAI = !!model;
    } catch { model = null; } // Req 3.4: never surface raw errors
  }
  if (!model) model = generate(seedText, hood); // Req 4.1
  if (aiWanted && !usedAI) toast('The AI spirit mumbled. The offline generator wrote this one.'); // Req 3.3

  state.model = model;
  state.description = description;
  els.summon.removeAttribute('aria-busy');
  els.summon.disabled = false;
  show({ count: true, raise: true });
  els.status.textContent = usedAI ? 'Document: Done (written on-device by Gemini Nano)' : 'Document: Done (offline generator)';
  history.replaceState(null, '', `#hood/${encodeURIComponent(hood)}`);
}

function withTimeout(p, ms) {
  return Promise.race([p, new Promise((resolve) => setTimeout(() => resolve(null), ms))]);
}

// ─── rendering (Req 5, 7, 10) ────────────────────────────────────────────────

function show({ count = false, raise: animate = false } = {}) {
  const m = state.model;
  if (!m) return;
  if (count && !state.countedIds.has(m.id)) {
    state.hits = incrementCounter(m.id); // Req 10.1
    state.countedIds.add(m.id);
  } else if (count) {
    state.hits = Math.max(state.hits, 1);
  }
  const html = renderPage(m, { baseUrl: baseUrl(), hits: state.hits || 1, entries: readGuestbook(m.id) });
  els.preview.dataset.neighborhood = m.neighborhood;
  els.preview.innerHTML = html; // escaped by render.js (Req 14.1)
  for (const el of els.preview.querySelectorAll('[data-field]')) {
    el.tabIndex = 0;
    el.title = 'Click to edit';
    el.setAttribute('role', 'textbox');
    el.setAttribute('aria-label', `Edit ${el.dataset.field}`);
  }
  for (const a of els.preview.querySelectorAll('.gc-links a')) {
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  }
  const btn = els.preview.querySelector('.gc-chiptune-btn');
  if (btn) {
    btn.setAttribute('aria-pressed', String(state.chiptune.playing));
    btn.textContent = state.chiptune.playing ? '🔇 Stop the spooky tune' : '🎵 Play spooky chiptune';
  }
  if (!m.widgets.chiptune) state.chiptune.mute();

  const street = 1000 + (m.webringSeed % 9000);
  els.loc.textContent = `http://www.ghostcities.com/${m.neighborhood}/${street}/`;
  els.title.textContent = `Netscape Navigator: ${m.title}`;
  document.title = `${m.title} · GhostCities`;
  els.toggles.disabled = false;
  for (const b of [els.regen, els.share, els.exportBtn]) b.disabled = false;
  for (const cb of els.toggles.querySelectorAll('input[data-widget]')) cb.checked = !!m.widgets[cb.dataset.widget];

  if (animate) {
    els.preview.classList.remove('raising');
    void els.preview.offsetWidth;
    els.preview.classList.add('raising');
    els.preview.scrollTop = 0;
  }
}

function showError(message) {
  els.preview.textContent = '';
  const card = document.createElement('div');
  card.className = 'error-card';
  const h = document.createElement('h3');
  h.textContent = '💀 This page could not be raised';
  const p = document.createElement('p');
  p.textContent = message;
  card.append(h, p);
  els.preview.appendChild(card);
}

// ─── inline editing (Req 7.4, 7.5, design §5.5) ──────────────────────────────

function startEdit(el) {
  if (el.isContentEditable) return;
  try { el.contentEditable = 'plaintext-only'; } catch { el.contentEditable = 'true'; }
  if (el.contentEditable !== 'plaintext-only') el.contentEditable = 'true';
  el.focus();
  const sel = getSelection();
  sel.selectAllChildren(el);
  sel.collapseToEnd();
  const finish = () => {
    el.removeEventListener('blur', finish);
    const field = el.dataset.field;
    const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (text && state.model && field in LIMITS) {
      if (text.length > LIMITS[field]) toast(`Trimmed to ${LIMITS[field]} characters.`);
      state.model = sanitise({ ...state.model, [field]: text.slice(0, LIMITS[field]) });
    }
    show();
  };
  el.addEventListener('blur', finish);
}

// ─── share / export / routes (Req 8, 9, 12) ──────────────────────────────────

async function share() {
  if (!state.model) return;
  if (typeof CompressionStream === 'undefined') {
    toast('Share links need a modern browser. Export still works!');
    return;
  }
  const code = await encode(state.model);
  history.replaceState(null, '', `#p=${code}`); // Req 8.1
  try {
    await navigator.clipboard.writeText(location.href); // Req 8.4
    toast('🔗 Link copied! Anyone with it sees your page.');
  } catch {
    toast('Link is in the address bar. Copy it from there.');
  }
}

async function exportHtml() {
  if (!state.model) return;
  const files = ['styles/base.css', 'styles/neighborhoods.css', 'styles/widgets.css'];
  let css = '';
  try {
    const texts = await Promise.all(files.map((f) => fetch(f).then((r) => (r.ok ? r.text() : ''))));
    css = texts.join('\n');
  } catch { /* export without styles rather than fail */ }
  const html = buildStandaloneHtml(state.model, css, { baseUrl: baseUrl() });
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  const a = document.createElement('a'); // Req 9.4
  a.href = url;
  a.download = exportFileName(state.model);
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  toast(`💾 Saved ${a.download}. It works offline, forever.`);
}

async function route() {
  const h = location.hash.slice(1);
  if (h.startsWith('p=')) { // Req 8.2, 8.3, 14.3
    try {
      state.model = await decode(h.slice(2));
      state.description = '';
      setHood(state.model.neighborhood);
      show({ count: true, raise: true });
      els.status.textContent = 'Document: Done (shared page)';
    } catch {
      showError('The share link is damaged or was tampered with. Raise a fresh page instead.');
    }
    return;
  }
  const ring = h.match(/^ring\/(\d+)$/);
  if (ring) { // Req 12.2
    const site = resolveRing(Number(ring[1]));
    els.desc.value = site.description;
    updateCount();
    setHood(site.neighborhood);
    state.model = generate(site.description, site.neighborhood);
    state.description = site.description;
    show({ count: true, raise: true });
    els.status.textContent = `Document: Done (webring stop ${Number(ring[1]) + 1} of 13)`;
  }
}

// ─── wiring ──────────────────────────────────────────────────────────────────

function wire() {
  els.form.addEventListener('submit', (e) => { e.preventDefault(); state.variant = 0; raise(); });
  els.desc.addEventListener('input', updateCount);
  els.surprise.addEventListener('click', () => {
    const pool = IDEAS.filter((i) => i !== els.desc.value);
    els.desc.value = pool[Math.floor(Math.random() * pool.length)];
    const hood = NEIGHBORHOODS[Math.floor(Math.random() * NEIGHBORHOODS.length)];
    setHood(hood);
    updateCount();
    raise();
  });
  els.regen.addEventListener('click', () => { // Req 7.7
    if (!els.desc.value.trim() && state.model) els.desc.value = state.model.title.slice(0, 280);
    state.variant = (state.variant || 0) + 1;
    raise(state.variant);
  });
  els.share.addEventListener('click', share);
  els.exportBtn.addEventListener('click', exportHtml);
  els.ai.addEventListener('click', summonModel);
  els.ai.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') summonModel(); });

  els.toggles.addEventListener('change', (e) => { // Req 7.1-7.3
    const key = e.target.dataset.widget;
    if (!key || !state.model) return;
    state.model = { ...state.model, widgets: { ...state.model.widgets, [key]: e.target.checked } };
    if (key === 'chiptune' && !e.target.checked) state.chiptune.mute();
    show();
  });
  els.trail.addEventListener('change', () => {
    state.trail();
    state.trail = els.trail.checked ? startCursorTrail(els.preview) : () => {};
  });
  els.contrast.addEventListener('change', () => {
    els.preview.classList.toggle('gc-contrast', els.contrast.checked); // Req 13.2
  });

  els.preview.addEventListener('click', (e) => {
    const field = e.target.closest('[data-field]');
    if (field) { startEdit(field); return; }
    const btn = e.target.closest('.gc-chiptune-btn');
    if (btn) { // Req 6.3: sound only after an explicit click
      if (state.chiptune.playing) state.chiptune.mute(); else state.chiptune.unmute();
      show();
    }
  });
  els.preview.addEventListener('keydown', (e) => {
    const field = e.target.closest?.('[data-field]');
    if (!field) return;
    if (!field.isContentEditable && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); startEdit(field); return; }
    if (field.isContentEditable && (e.key === 'Enter' || e.key === 'Escape')) { e.preventDefault(); field.blur(); }
  });
  els.preview.addEventListener('submit', (e) => { // Req 11
    const form = e.target.closest('.gc-guestbook-form');
    if (!form || !state.model) return;
    e.preventDefault();
    const name = form.elements.name.value.trim();
    const message = form.elements.message.value.trim();
    if (!name || !message) { toast('A ghost needs a name and a message to sign.'); return; } // Req 11.2
    const entries = [{ name: name.slice(0, 80), message: message.slice(0, 280), ts: Date.now() }, ...readGuestbook(state.model.id)];
    if (!writeGuestbook(state.model.id, entries)) toast('Your browser refused to store the entry (storage full or blocked).');
    form.reset();
    const box = els.preview.querySelector('.gc-guestbook-entries');
    if (box) box.innerHTML = renderGuestbook(readGuestbook(state.model.id)); // escaped (Req 11.4)
    toast('✍ Signed in blood. Thanks for visiting!');
  });

  addEventListener('hashchange', route);
}

function init() {
  buildHoodPicker();
  updateCount();
  wire();
  startStarfield($('#sky'));
  state.trail = startCursorTrail(els.preview);
  refreshAIStatus();
  route();
}

init();

// Exposed for the demo recorder and debugging; not used by the app itself.
globalThis.ghostcities = { get model() { return state.model; }, validate };
