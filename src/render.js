/**
 * src/render.js — HTML string builder. Returns escaped HTML strings, never touches the DOM.
 */

import { formatCounter } from './counter.js';
import { getWebringSites } from './webring.js';

/**
 * Escape a string for safe insertion into HTML text content or attribute values.
 * Escapes: & < > " '
 * @param {string} str
 * @returns {string}
 */
export function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Renderer-side scheme guard (Req 14.2). model.sanitise() already blocks bad schemes;
 * this keeps renderPage safe even if a caller skips sanitisation (Kiro review, session 03).
 * @param {unknown} raw
 * @returns {string}
 */
export function safeUrl(raw) {
  const s = String(raw ?? '#');
  try {
    const { protocol } = new URL(s);
    return protocol === 'http:' || protocol === 'https:' ? s : '#blocked';
  } catch {
    return '#blocked';
  }
}

/**
 * Render the hit counter section only.
 * Returns a sequence of <span class="gc-digit">N</span> elements.
 * @param {number} count
 * @param {number} [width=7]
 * @returns {string}
 */
export function renderCounter(count, width = 7) {
  return formatCounter(count, width)
    .map((d) => `<span class="gc-digit">${escHtml(d)}</span>`)
    .join('');
}

/**
 * Render the guestbook entry list from an array of saved entries.
 * @param {Array<{name: string, message: string, ts: number}>} entries
 * @returns {string}
 */
export function renderGuestbook(entries) {
  if (!Array.isArray(entries) || entries.length === 0) {
    return '<p class="gc-guestbook-empty">No entries yet. Be the first to sign!</p>';
  }
  const items = entries.map(({ name, message, ts }) => {
    const date = ts ? new Date(ts).toLocaleDateString() : '';
    return `<li class="gc-guestbook-entry">
  <span class="gc-guestbook-name">${escHtml(name)}</span>
  <span class="gc-guestbook-date">${escHtml(date)}</span>
  <p class="gc-guestbook-message">${escHtml(message)}</p>
</li>`;
  });
  return `<ul class="gc-guestbook-list">\n${items.join('\n')}\n</ul>`;
}

/**
 * Render a full PageModel to an HTML string (the preview body content).
 * Every field is escaped through escHtml before insertion.
 * @param {object} model - validated PageModel
 * @param {{ baseUrl?: string, hits?: number, entries?: Array<{name: string, message: string, ts: number}> }} [opts]
 * @returns {string}
 */
export function renderPage(model, opts = {}) {
  const m = /** @type {Record<string, unknown>} */ (model);
  const widgets = /** @type {Record<string, boolean>} */ (m.widgets ?? {});

  const neighborhood = escHtml(String(m.neighborhood ?? ''));
  const title = escHtml(String(m.title ?? ''));
  const welcome = escHtml(String(m.welcome ?? ''));
  const aboutMe = escHtml(String(m.aboutMe ?? ''));
  const marqueeText = escHtml(String(m.marqueeText ?? ''));

  // Links
  const linksHtml = Array.isArray(m.links)
    ? m.links.map((link) => {
        const l = /** @type {Record<string, unknown>} */ (link);
        const label = escHtml(String(l.label ?? ''));
        const url = escHtml(safeUrl(l.url));
        return `<li><a href="${url}">${label}</a></li>`;
      }).join('\n')
    : '';

  const seed = Number.isInteger(m.webringSeed) ? m.webringSeed : 0;
  const rawRing = getWebringSites(seed, opts.baseUrl || './');
  const ring = { prev: escHtml(rawRing.prev), home: escHtml(rawRing.home), next: escHtml(rawRing.next) };

  // Widget sections — hidden attribute toggled by app.js
  const marqueeSection = `<div class="gc-marquee${widgets.marquee ? '' : ' hidden'}" aria-hidden="${widgets.marquee ? 'false' : 'true'}">
  <p class="gc-marquee-text" data-field="marqueeText">${marqueeText}</p>
</div>`;

  const counterSection = `<div class="gc-counter-wrap${widgets.hitCounter ? '' : ' hidden'}">
  <p class="gc-counter-label">You are visitor #</p>
  <div class="gc-counter" data-page-id="${escHtml(String(m.id ?? ''))}">
    ${renderCounter(opts.hits ?? 0)}
  </div>
</div>`;

  const guestbookSection = `<div class="gc-guestbook${widgets.guestbook ? '' : ' hidden'}">
  <h3>✉ Guestbook</h3>
  <form class="gc-guestbook-form" data-page-id="${escHtml(String(m.id ?? ''))}">
    <label>Name: <input type="text" name="name" maxlength="80" required /></label>
    <label>Message: <textarea name="message" maxlength="280" required></textarea></label>
    <button type="submit">Sign Guestbook</button>
  </form>
  <div class="gc-guestbook-entries">${renderGuestbook(opts.entries ?? [])}</div>
</div>`;

  const webringSection = `<div class="gc-webring${widgets.webring ? '' : ' hidden'}">
  <nav class="gc-webring-nav" aria-label="Webring navigation">
    <a class="gc-webring-prev" href="${ring.prev}">← Previous</a>
    <a class="gc-webring-home" href="${ring.home}">GhostCities Ring</a>
    <a class="gc-webring-next" href="${ring.next}">Next →</a>
  </nav>
</div>`;

  const blinkSection = `<span class="gc-blink${widgets.blink ? '' : ' hidden'}">★ Welcome to the Haunted Web ★</span>`;

  const chiptune = widgets.chiptune
    ? `<div class="gc-chiptune">
  <button class="gc-chiptune-btn" aria-label="Toggle chiptune music">🎵 Play Chiptune</button>
</div>`
    : '';

  return `<article class="gc-page" data-neighborhood="${neighborhood}">
  <header class="gc-header">
    <h1 class="gc-title" data-field="title">${title}</h1>
    ${blinkSection}
    <div class="gc-welcome">
      <p data-field="welcome">${welcome}</p>
    </div>
  </header>

  <div class="gc-construction" aria-label="Under construction">
    <span class="gc-construction-icon">🚧</span>
    <span class="gc-construction-text">Under Construction!</span>
    <span class="gc-construction-icon">🚧</span>
  </div>

  ${marqueeSection}

  <section class="gc-about" aria-labelledby="gc-about-heading">
    <h2 id="gc-about-heading">About Me</h2>
    <p data-field="aboutMe">${aboutMe}</p>
  </section>

  <section class="gc-links" aria-labelledby="gc-links-heading">
    <h2 id="gc-links-heading">★ Favourite Links ★</h2>
    <ul>${linksHtml}</ul>
  </section>

  ${counterSection}

  ${guestbookSection}

  ${chiptune}

  <footer class="gc-footer">
    ${webringSection}
    <p class="gc-footer-credit">Made with 💀 on GhostCities</p>
  </footer>
</article>`;
}
