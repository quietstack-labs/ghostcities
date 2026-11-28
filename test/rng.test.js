import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createRng, hashString } from '../src/rng.js';

describe('rng.js — createRng (mulberry32)', () => {
  it('same seed produces same 10-element sequence', () => {
    const a = createRng(42);
    const b = createRng(42);
    for (let i = 0; i < 10; i++) {
      assert.equal(a.next(), b.next());
    }
  });

  it('different seeds produce different sequences', () => {
    const a = createRng(1);
    const b = createRng(2);
    const seqA = Array.from({ length: 10 }, () => a.next());
    const seqB = Array.from({ length: 10 }, () => b.next());
    assert.notDeepEqual(seqA, seqB);
  });

  it('next() returns values in [0, 1)', () => {
    const rng = createRng(99);
    for (let i = 0; i < 100; i++) {
      const v = rng.next();
      assert.ok(v >= 0 && v < 1, `expected [0,1) but got ${v}`);
    }
  });

  it('nextInt(0, 1) returns only 0 or 1 over 1000 calls', () => {
    const rng = createRng(7);
    for (let i = 0; i < 1000; i++) {
      const v = rng.nextInt(0, 1);
      assert.ok(v === 0 || v === 1, `unexpected value ${v}`);
    }
  });

  it('nextInt(min, max) stays within inclusive range', () => {
    const rng = createRng(123);
    for (let i = 0; i < 500; i++) {
      const v = rng.nextInt(5, 10);
      assert.ok(v >= 5 && v <= 10, `out of range: ${v}`);
    }
  });

  it('pick() returns only array members', () => {
    const rng = createRng(55);
    const arr = ['a', 'b', 'c'];
    for (let i = 0; i < 100; i++) {
      const v = rng.pick(arr);
      assert.ok(arr.includes(v), `unexpected pick: ${v}`);
    }
  });

  it('pick() eventually hits all members (uniform coverage over 10k samples)', () => {
    const rng = createRng(0);
    const arr = ['x', 'y', 'z'];
    const counts = { x: 0, y: 0, z: 0 };
    for (let i = 0; i < 10000; i++) {
      counts[rng.pick(arr)]++;
    }
    // Each should appear at least 1000 times in 10k draws (expected ~3333 each)
    for (const key of arr) {
      assert.ok(counts[key] > 1000, `'${key}' appeared only ${counts[key]} times`);
    }
  });
});

describe('rng.js — hashString (FNV-1a)', () => {
  it('returns a number', () => {
    assert.equal(typeof hashString('hello'), 'number');
  });

  it('same string → same hash', () => {
    assert.equal(hashString('ghost'), hashString('ghost'));
  });

  it('different strings → different hashes (no trivial collision)', () => {
    assert.notEqual(hashString('abc'), hashString('xyz'));
    assert.notEqual(hashString(''), hashString(' '));
  });

  it('returns a 32-bit unsigned integer (0 ≤ result < 2^32)', () => {
    const h = hashString('kiroween');
    assert.ok(h >= 0 && h <= 0xffffffff, `out of 32-bit range: ${h}`);
  });

  it('empty string does not throw', () => {
    assert.doesNotThrow(() => hashString(''));
  });
});
