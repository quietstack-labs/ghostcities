import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { RING, getWebringSites, resolveRing } from '../src/webring.js';

const BASE = 'https://example.github.io/ghostcities/';

describe('webring.js — RING', () => {
  it('has exactly 13 entries', () => {
    assert.equal(RING.length, 13);
  });

  it('every entry has a description and neighborhood', () => {
    for (const site of RING) {
      assert.ok(typeof site.description === 'string' && site.description.length > 0,
        'missing description');
      assert.ok(typeof site.neighborhood === 'string' && site.neighborhood.length > 0,
        'missing neighborhood');
    }
  });
});

describe('webring.js — getWebringSites', () => {
  it('returns three distinct strings', () => {
    const { prev, home, next } = getWebringSites(100, BASE);
    assert.equal(typeof prev, 'string');
    assert.equal(typeof home, 'string');
    assert.equal(typeof next, 'string');
    // All three are distinct
    assert.notEqual(prev, home);
    assert.notEqual(next, home);
    assert.notEqual(prev, next);
  });

  it('home equals baseUrl', () => {
    const { home } = getWebringSites(5, BASE);
    assert.equal(home, BASE);
  });

  it('prev and next use ring index URL format', () => {
    const { prev, next } = getWebringSites(0, BASE);
    assert.ok(prev.includes('#ring/'), `prev should include #ring/: ${prev}`);
    assert.ok(next.includes('#ring/'), `next should include #ring/: ${next}`);
  });

  it('prev index = ((seed mod 13) - 1 + 13) mod 13', () => {
    const seed = 7;
    const { prev } = getWebringSites(seed, 'https://example.com/');
    const current = ((seed % 13) + 13) % 13;      // 7
    const expectedPrev = ((current - 1) + 13) % 13; // 6
    assert.ok(prev.endsWith(`#ring/${expectedPrev}`), `prev=${prev}, expected index ${expectedPrev}`);
  });

  it('next index = ((seed mod 13) + 1) mod 13', () => {
    const seed = 12;
    const { next } = getWebringSites(seed, 'https://example.com/');
    const current = ((seed % 13) + 13) % 13; // 12
    const expectedNext = (current + 1) % 13;  // 0 (wraps around)
    assert.ok(next.endsWith(`#ring/${expectedNext}`), `next=${next}, expected index ${expectedNext}`);
  });

  it('same seed → same result (deterministic)', () => {
    const a = getWebringSites(42, BASE);
    const b = getWebringSites(42, BASE);
    assert.deepEqual(a, b);
  });

  it('all three values are valid URL-like strings', () => {
    const { prev, home, next } = getWebringSites(3, BASE);
    for (const url of [prev, home, next]) {
      assert.doesNotThrow(() => new URL(url), `not a valid URL: ${url}`);
    }
  });

  it('wraps correctly for seed=0 (prev should be index 12)', () => {
    const { prev } = getWebringSites(0, 'https://example.com/');
    assert.ok(prev.endsWith('#ring/12'), `expected #ring/12 but got ${prev}`);
  });

  it('negative seed handled gracefully', () => {
    assert.doesNotThrow(() => getWebringSites(-1, BASE));
    const { prev, home, next } = getWebringSites(-1, BASE);
    assert.equal(typeof prev, 'string');
  });
});

describe('webring.js — resolveRing', () => {
  it('index 0 returns RING[0]', () => {
    assert.deepEqual(resolveRing(0), RING[0]);
  });

  it('index 12 returns RING[12]', () => {
    assert.deepEqual(resolveRing(12), RING[12]);
  });

  it('index 13 wraps to RING[0]', () => {
    assert.deepEqual(resolveRing(13), RING[0]);
  });

  it('negative index wraps correctly', () => {
    assert.deepEqual(resolveRing(-1), RING[12]);
  });
});
