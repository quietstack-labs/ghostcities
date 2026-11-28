/**
 * src/share.js — URL hash encode/decode using CompressionStream (deflate-raw) + base64url.
 * Works in modern browsers (Chrome 80+, Firefox 113+, Safari 16.4+) and Node.js 24+.
 */

import { validate, sanitise } from './model.js';

/**
 * Custom error thrown when decoding or validation fails.
 */
export class DecodeError extends Error {
  /**
   * @param {string} message
   */
  constructor(message) {
    super(message);
    this.name = 'DecodeError';
  }
}

// ─── Base64url helpers ────────────────────────────────────────────────────────

/**
 * Convert a Uint8Array to a base64url string.
 * @param {Uint8Array} bytes
 * @returns {string}
 */
function toBase64url(bytes) {
  // Convert bytes to a binary string, then btoa
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

/**
 * Convert a base64url string to a Uint8Array.
 * @param {string} b64url
 * @returns {Uint8Array}
 */
function fromBase64url(b64url) {
  // Re-pad and convert back to standard base64
  const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const padded = b64 + '=='.slice(0, (4 - (b64.length % 4)) % 4);
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

// ─── Compression helpers ──────────────────────────────────────────────────────

/**
 * Compress a Uint8Array using CompressionStream('deflate-raw').
 * @param {Uint8Array} input
 * @returns {Promise<Uint8Array>}
 */
async function compress(input) {
  const cs = new CompressionStream('deflate-raw');
  const writer = cs.writable.getWriter();
  writer.write(input);
  writer.close();
  const chunks = [];
  const reader = cs.readable.getReader();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
  }
  const totalLength = chunks.reduce((n, c) => n + c.length, 0);
  const result = new Uint8Array(totalLength);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.length;
  }
  return result;
}

/**
 * Decompress a Uint8Array using DecompressionStream('deflate-raw').
 * @param {Uint8Array} input
 * @returns {Promise<Uint8Array>}
 */
async function decompress(input) {
  const ds = new DecompressionStream('deflate-raw');
  const writer = ds.writable.getWriter();
  writer.write(input);
  writer.close();
  const chunks = [];
  const reader = ds.readable.getReader();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
  }
  const totalLength = chunks.reduce((n, c) => n + c.length, 0);
  const result = new Uint8Array(totalLength);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.length;
  }
  return result;
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Encode a PageModel to a compressed, base64url string suitable for a URL hash.
 * @param {object} model - validated PageModel
 * @returns {Promise<string>}
 */
export async function encode(model) {
  const json = JSON.stringify(model);
  const encoder = new TextEncoder();
  const bytes = encoder.encode(json);
  const compressed = await compress(bytes);
  return toBase64url(compressed);
}

/**
 * Decode a base64url string from a URL hash back to a PageModel.
 * @param {string} hash
 * @returns {Promise<object>}  validated, sanitised PageModel
 * @throws {DecodeError} if decompression, JSON parse, or schema validation fails
 */
export async function decode(hash) {
  let compressed;
  try {
    compressed = fromBase64url(hash);
  } catch (err) {
    throw new DecodeError(`Invalid base64url: ${err.message}`);
  }

  let bytes;
  try {
    bytes = await decompress(compressed);
  } catch (err) {
    throw new DecodeError(`Decompression failed: ${err.message}`);
  }

  const decoder = new TextDecoder();
  const json = decoder.decode(bytes);

  let raw;
  try {
    raw = JSON.parse(json);
  } catch (err) {
    throw new DecodeError(`JSON parse error: ${err.message}`);
  }

  const result = validate(raw);
  if (!result.ok) {
    throw new DecodeError(`Schema validation failed: ${result.errors.join('; ')}`);
  }

  return sanitise(result.model);
}
