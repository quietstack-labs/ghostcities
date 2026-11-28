/**
 * src/rng.js — Seeded PRNG (mulberry32) + FNV-1a string hash.
 * No imports. Pure, deterministic, no DOM.
 */

/**
 * Create a seeded PRNG from a 32-bit integer seed using the mulberry32 algorithm.
 * @param {number} seed - 32-bit unsigned integer
 * @returns {{ next(): number, nextInt(min: number, max: number): number, pick<T>(arr: T[]): T }}
 */
export function createRng(seed) {
  let s = seed >>> 0; // ensure 32-bit unsigned

  /**
   * Return the next float in [0, 1).
   * @returns {number}
   */
  function next() {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) >>> 0;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /**
   * Return a random integer in the inclusive range [min, max].
   * @param {number} min
   * @param {number} max
   * @returns {number}
   */
  function nextInt(min, max) {
    return Math.floor(next() * (max - min + 1)) + min;
  }

  /**
   * Pick a random element from an array.
   * @template T
   * @param {T[]} arr
   * @returns {T}
   */
  function pick(arr) {
    return arr[nextInt(0, arr.length - 1)];
  }

  return { next, nextInt, pick };
}

/**
 * Hash an arbitrary string to a 32-bit unsigned integer using FNV-1a.
 * @param {string} str
 * @returns {number}
 */
export function hashString(str) {
  let hash = 0x811c9dc5; // FNV offset basis (32-bit)
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    // Multiply by FNV prime 0x01000193, keeping 32 bits
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}
