/**
 * src/model.js — PageModel schema, validation, and sanitisation.
 * No imports, no DOM.
 */

/** @type {string[]} */
export const NEIGHBORHOODS = [
  'CryptValley',
  'HauntedHollywood',
  'Area51-Graveyard',
  'SunsetCemetery',
  'WitchesHeartland',
];

// ─── Internal helpers ─────────────────────────────────────────────────────────

/**
 * FNV-1a 32-bit hash (inlined; model.js must not import from rng.js).
 * @param {string} str
 * @returns {number} 32-bit unsigned integer
 */
function fnv1a(str) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

/**
 * Check whether a URL has an allowed scheme (http: or https:).
 * @param {string} url
 * @returns {boolean}
 */
function isAllowedUrl(url) {
  try {
    const { protocol } = new URL(url);
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Clamp a string to at most `max` characters.
 * @param {string} s
 * @param {number} max
 * @returns {string}
 */
function clamp(s, max) {
  return typeof s === 'string' ? s.slice(0, max) : s;
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Derive an 8-character page ID from description and neighborhood.
 * Uses FNV-1a hash pairs to produce exactly 8 base-36 alphanumeric characters.
 * @param {string} description
 * @param {string} neighborhood
 * @returns {string}  8-char alphanumeric [a-z0-9]
 */
export function deriveId(description, neighborhood) {
  const hi = fnv1a(description + neighborhood + 'hi');
  const lo = fnv1a(description + neighborhood + 'lo');
  const part1 = (hi >>> 0).toString(36).padStart(4, '0').slice(0, 4);
  const part2 = (lo >>> 0).toString(36).padStart(4, '0').slice(0, 4);
  return (part1 + part2).toLowerCase().replace(/[^a-z0-9]/g, '0');
}

/**
 * Validate a plain object against the PageModel schema.
 * @param {unknown} raw
 * @returns {{ ok: true, model: object } | { ok: false, errors: string[] }}
 */
export function validate(raw) {
  const errors = [];

  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, errors: ['root must be a plain object'] };
  }

  const r = /** @type {Record<string, unknown>} */ (raw);

  // id
  if (typeof r.id !== 'string' || !/^[a-z0-9]{8}$/.test(r.id)) {
    errors.push('id must match /^[a-z0-9]{8}$/');
  }

  // neighborhood
  if (!NEIGHBORHOODS.includes(/** @type {string} */ (r.neighborhood))) {
    errors.push(`neighborhood must be one of: ${NEIGHBORHOODS.join(', ')}`);
  }

  // title
  if (typeof r.title !== 'string' || r.title.length < 1 || r.title.length > 80) {
    errors.push('title must be a string of 1–80 chars');
  }

  // welcome
  if (typeof r.welcome !== 'string' || r.welcome.length < 1 || r.welcome.length > 280) {
    errors.push('welcome must be a string of 1–280 chars');
  }

  // aboutMe
  if (typeof r.aboutMe !== 'string' || r.aboutMe.length < 1 || r.aboutMe.length > 500) {
    errors.push('aboutMe must be a string of 1–500 chars');
  }

  // links
  if (!Array.isArray(r.links) || r.links.length < 3 || r.links.length > 8) {
    errors.push('links must be an array of 3–8 items');
  } else {
    r.links.forEach((link, i) => {
      if (link === null || typeof link !== 'object' || Array.isArray(link)) {
        errors.push(`links[${i}] must be an object`);
        return;
      }
      const l = /** @type {Record<string, unknown>} */ (link);
      if (typeof l.label !== 'string' || l.label.length < 1 || l.label.length > 80) {
        errors.push(`links[${i}].label must be a string of 1–80 chars`);
      }
      if (typeof l.url !== 'string' || !isAllowedUrl(l.url)) {
        errors.push(`links[${i}].url must be an http: or https: URL`);
      }
    });
  }

  // marqueeText
  if (typeof r.marqueeText !== 'string' || r.marqueeText.length < 1 || r.marqueeText.length > 140) {
    errors.push('marqueeText must be a string of 1–140 chars');
  }

  // webringSeed
  if (typeof r.webringSeed !== 'number' || !Number.isInteger(r.webringSeed)) {
    errors.push('webringSeed must be an integer');
  }

  // widgets
  if (r.widgets === null || typeof r.widgets !== 'object' || Array.isArray(r.widgets)) {
    errors.push('widgets must be a plain object');
  } else {
    const w = /** @type {Record<string, unknown>} */ (r.widgets);
    const required = ['guestbook', 'hitCounter', 'webring', 'marquee', 'blink', 'chiptune'];
    for (const key of required) {
      if (typeof w[key] !== 'boolean') {
        errors.push(`widgets.${key} must be a boolean`);
      }
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return { ok: true, model: raw };
}

/**
 * Sanitise all string fields in a PageModel:
 * - trim whitespace
 * - clamp to field length limits
 * - strip URLs with disallowed schemes (replace with '#blocked')
 * Returns a new object; input is not mutated.
 * @param {object} model
 * @returns {object}
 */
export function sanitise(model) {
  const m = /** @type {Record<string, unknown>} */ (model);

  const sanitiseString = (s, max) =>
    typeof s === 'string' ? clamp(s.trim(), max) : s;

  const sanitisedLinks = Array.isArray(m.links)
    ? m.links.map((link) => {
        if (link === null || typeof link !== 'object') return link;
        const l = /** @type {Record<string, unknown>} */ (link);
        return {
          label: sanitiseString(l.label, 80),
          url: typeof l.url === 'string' && isAllowedUrl(l.url) ? l.url : '#blocked',
        };
      })
    : m.links;

  const sanitisedWidgets =
    m.widgets !== null && typeof m.widgets === 'object' && !Array.isArray(m.widgets)
      ? { .../** @type {object} */ (m.widgets) }
      : m.widgets;

  return {
    ...m,
    id: typeof m.id === 'string' ? m.id.slice(0, 8).toLowerCase() : m.id,
    title: sanitiseString(m.title, 80),
    welcome: sanitiseString(m.welcome, 280),
    aboutMe: sanitiseString(m.aboutMe, 500),
    marqueeText: sanitiseString(m.marqueeText, 140),
    links: sanitisedLinks,
    widgets: sanitisedWidgets,
  };
}
