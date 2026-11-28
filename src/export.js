/**
 * src/export.js — Build a single self-contained .html file for a PageModel (Req 9).
 * Pure: takes the CSS text as an argument, never touches the DOM or network.
 */

import { escHtml, renderPage } from './render.js';

// Runs inside the exported file. Kept tiny and dependency-free; every value it
// writes into the DOM goes through textContent, never innerHTML.
const RUNTIME = `(() => {
  const page = document.querySelector('.gc-page');
  if (!page) return;
  const id = (page.querySelector('[data-page-id]') || {}).dataset?.pageId || 'export';
  const store = {
    get(k, d) { try { const v = localStorage.getItem('ghostcities:' + id + ':' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('ghostcities:' + id + ':' + k, JSON.stringify(v)); } catch {} },
  };
  const counter = page.querySelector('.gc-counter');
  if (counter) {
    const hits = (Number(store.get('hits', 0)) || 0) + 1;
    store.set('hits', hits);
    counter.textContent = '';
    for (const d of String(hits).padStart(7, '0')) {
      const s = document.createElement('span'); s.className = 'gc-digit'; s.textContent = d; counter.appendChild(s);
    }
  }
  const box = page.querySelector('.gc-guestbook-entries');
  const draw = () => {
    if (!box) return;
    const list = store.get('guestbook', []);
    box.textContent = '';
    if (!Array.isArray(list) || !list.length) { const p = document.createElement('p'); p.textContent = 'No entries yet. Be the first to sign!'; box.appendChild(p); return; }
    const ul = document.createElement('ul'); ul.className = 'gc-guestbook-list';
    for (const e of list) {
      const li = document.createElement('li'); li.className = 'gc-guestbook-entry';
      const n = document.createElement('span'); n.className = 'gc-guestbook-name'; n.textContent = String(e.name);
      const m = document.createElement('p'); m.className = 'gc-guestbook-message'; m.textContent = String(e.message);
      li.append(n, m); ul.appendChild(li);
    }
    box.appendChild(ul);
  };
  draw();
  const form = page.querySelector('.gc-guestbook-form');
  if (form) form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const name = form.elements.name.value.trim(), message = form.elements.message.value.trim();
    if (!name || !message) return;
    const list = store.get('guestbook', []);
    list.unshift({ name: name.slice(0, 80), message: message.slice(0, 280), ts: Date.now() });
    store.set('guestbook', list.slice(0, 50)); form.reset(); draw();
  });
})();`;

/**
 * Build a standalone HTML document for the given model.
 * @param {object} model - validated, sanitised PageModel
 * @param {string} cssText - all stylesheet text to inline
 * @param {{ baseUrl?: string }} [opts]
 * @returns {string}
 */
export function buildStandaloneHtml(model, cssText, opts = {}) {
  const body = renderPage(model, { baseUrl: opts.baseUrl || './' });
  // A literal "</style" inside CSS would close the element early; neutralise it.
  const css = String(cssText ?? '').replace(/<\/style/gi, '<\\/style');
  const nh = escHtml(String(model.neighborhood ?? ''));
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="GhostCities (Kiroween 2026)">
<title>${escHtml(String(model.title ?? 'My GhostCities page'))}</title>
<style>
${css}
</style>
</head>
<body class="gc-export" data-neighborhood="${nh}">
${body}
<script>${RUNTIME}</script>
</body>
</html>
`;
}

/**
 * File name for the download: slug of the title, ASCII only.
 * @param {object} model
 * @returns {string}
 */
export function exportFileName(model) {
  const slug = String(model.title ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return `${slug || 'ghostcity'}.html`;
}
