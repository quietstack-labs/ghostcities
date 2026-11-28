import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { formatCounter } from '../src/counter.js';

// Note: incrementCounter uses localStorage which is a browser API and is not
// tested here (no DOM in Node). Only the pure formatCounter is tested.

describe('counter.js — formatCounter', () => {
  it('formatCounter(0, 7) → 7 zeros', () => {
    assert.deepEqual(formatCounter(0, 7), ['0', '0', '0', '0', '0', '0', '0']);
  });

  it('formatCounter(42, 7) → zero-padded to 7 digits', () => {
    assert.deepEqual(formatCounter(42, 7), ['0', '0', '0', '0', '0', '4', '2']);
  });

  it('formatCounter(1234567, 7) → all 7 digits', () => {
    assert.deepEqual(formatCounter(1234567, 7), ['1', '2', '3', '4', '5', '6', '7']);
  });

  it('count with more digits than width still renders all digits (no truncation)', () => {
    // 8 digits, width 7 → should return 8 elements
    const result = formatCounter(12345678, 7);
    assert.equal(result.length, 8);
    assert.deepEqual(result, ['1', '2', '3', '4', '5', '6', '7', '8']);
  });

  it('default width is 7', () => {
    assert.deepEqual(formatCounter(1), ['0', '0', '0', '0', '0', '0', '1']);
  });

  it('formatCounter(0, 1) → [\'0\']', () => {
    assert.deepEqual(formatCounter(0, 1), ['0']);
  });

  it('negative count treated as 0', () => {
    assert.deepEqual(formatCounter(-5, 3), ['0', '0', '0']);
  });

  it('each element is a single digit character string', () => {
    const result = formatCounter(999, 5);
    assert.equal(result.length, 5);
    for (const d of result) {
      assert.match(d, /^[0-9]$/, `element "${d}" is not a single digit`);
    }
  });
});
