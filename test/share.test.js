import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { encode, decode, DecodeError } from '../src/share.js';
import { generate } from '../src/generator.js';

// Minimal valid PageModel
function makeModel(overrides = {}) {
  return {
    id: 'ab12cd34',
    neighborhood: 'CryptValley',
    title: 'The Haunted Crypt',
    welcome: 'Welcome to my page!',
    aboutMe: 'I love everything spooky.',
    links: [
      { label: 'Ghost Stories', url: 'https://example.com/ghosts' },
      { label: 'Horror Movies', url: 'https://example.com/horror' },
      { label: 'Dark Poetry', url: 'https://example.com/poetry' },
    ],
    marqueeText: '★ Welcome ★',
    webringSeed: 7,
    widgets: {
      guestbook: true,
      hitCounter: true,
      webring: true,
      marquee: true,
      blink: true,
      chiptune: false,
    },
    ...overrides,
  };
}

describe('share.js — encode + decode round-trip', () => {
  it('encode then decode returns deep-equal PageModel', async () => {
    const model = makeModel();
    const hash = await encode(model);
    assert.equal(typeof hash, 'string', 'encode should return a string');
    assert.ok(hash.length > 0, 'hash should not be empty');
    const decoded = await decode(hash);
    assert.deepEqual(decoded, model);
  });

  it('round-trips a generator-produced model', async () => {
    const model = generate('the haunted mansion tour guide', 'HauntedHollywood');
    const hash = await encode(model);
    const decoded = await decode(hash);
    assert.deepEqual(decoded, model);
  });

  it('encoded hash contains only base64url characters', async () => {
    const hash = await encode(makeModel());
    assert.match(hash, /^[A-Za-z0-9\-_]+$/, `non-base64url chars in hash: ${hash}`);
  });
});

describe('share.js — decode error cases', () => {
  it('corrupted base64 string throws DecodeError', async () => {
    await assert.rejects(
      () => decode('!!!not-valid-base64!!!'),
      (err) => {
        assert.ok(err instanceof DecodeError, `expected DecodeError, got ${err.constructor.name}`);
        return true;
      }
    );
  });

  it('valid base64url of invalid JSON throws DecodeError', async () => {
    // Compress and encode "this is not json"
    const corrupt = 'dGhpcyBpcyBub3QganNvbg'; // base64url of "this is not json" (uncompressed)
    // Build a properly compressed but non-JSON payload
    const badJson = new TextEncoder().encode('{ definitely not json !!!');
    const cs = new CompressionStream('deflate-raw');
    const writer = cs.writable.getWriter();
    writer.write(badJson);
    writer.close();
    const chunks = [];
    const reader = cs.readable.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
    }
    const totalLen = chunks.reduce((n, c) => n + c.length, 0);
    const compressed = new Uint8Array(totalLen);
    let off = 0;
    for (const c of chunks) { compressed.set(c, off); off += c.length; }

    let bin = '';
    for (const b of compressed) bin += String.fromCharCode(b);
    const hash = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

    await assert.rejects(
      () => decode(hash),
      (err) => {
        assert.ok(err instanceof DecodeError);
        return true;
      }
    );
  });

  it('valid base64url of valid JSON but wrong schema throws DecodeError', async () => {
    const badModel = { foo: 'bar', baz: 42 };
    const json = JSON.stringify(badModel);
    const bytes = new TextEncoder().encode(json);
    const cs = new CompressionStream('deflate-raw');
    const writer = cs.writable.getWriter();
    writer.write(bytes);
    writer.close();
    const chunks = [];
    const reader = cs.readable.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
    }
    const totalLen = chunks.reduce((n, c) => n + c.length, 0);
    const compressed = new Uint8Array(totalLen);
    let off = 0;
    for (const c of chunks) { compressed.set(c, off); off += c.length; }

    let bin = '';
    for (const b of compressed) bin += String.fromCharCode(b);
    const hash = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

    await assert.rejects(
      () => decode(hash),
      (err) => {
        assert.ok(err instanceof DecodeError, `expected DecodeError, got ${err.constructor.name}: ${err.message}`);
        return true;
      }
    );
  });

  it('DecodeError is an instance of Error', async () => {
    const err = new DecodeError('test');
    assert.ok(err instanceof Error);
    assert.ok(err instanceof DecodeError);
    assert.equal(err.name, 'DecodeError');
  });
});
