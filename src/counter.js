/**
 * src/counter.js — Hit counter formatting (odometer digit strings) + localStorage increment.
 * No imports. Pure formatting logic; incrementCounter uses localStorage when available.
 */

/**
 * Format a non-negative integer as an array of digit characters,
 * zero-padded to `width` digits. If the number has more digits than
 * width, all digits are still returned (no truncation).
 * @param {number} count - non-negative integer
 * @param {number} [width=7]
 * @returns {string[]}  e.g. count=42, width=7 → ['0','0','0','0','0','4','2']
 */
export function formatCounter(count, width = 7) {
  const digits = String(Math.max(0, Math.floor(count))).split('');
  while (digits.length < width) {
    digits.unshift('0');
  }
  return digits;
}

/**
 * Read the hit count for a page from localStorage, increment by one,
 * write back, and return the new value. Initialises to 1 if absent.
 * Key pattern: `ghostcities:<pageId>:hits`
 * Wraps all storage access in try/catch; returns 1 on any error.
 * @param {string} pageId
 * @returns {number}
 */
export function incrementCounter(pageId) {
  const key = `ghostcities:${pageId}:hits`;
  try {
    const raw = localStorage.getItem(key);
    const prev = raw !== null ? parseInt(raw, 10) : 0;
    const next = (Number.isFinite(prev) ? prev : 0) + 1;
    localStorage.setItem(key, String(next));
    return next;
  } catch {
    return 1;
  }
}
