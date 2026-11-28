import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { NEIGHBORHOODS, deriveId, validate, sanitise } from '../src/model.js';

// A minimal valid PageModel fixture
function makeValid(overrides = {}) {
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
    marqueeText: '★ Welcome to the Haunted Web ★',
    webringSeed: 42,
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

describe('model.js — NEIGHBORHOODS', () => {
  it('contains exactly 5 entries', () => {
    assert.equal(NEIGHBORHOODS.length, 5);
  });

  it('contains all expected neighborhood IDs', () => {
    const expected = ['CryptValley', 'HauntedHollywood', 'Area51-Graveyard', 'SunsetCemetery', 'WitchesHeartland'];
    for (const n of expected) {
      assert.ok(NEIGHBORHOODS.includes(n), `missing: ${n}`);
    }
  });
});

describe('model.js — deriveId', () => {
  it('returns an 8-char alphanumeric string', () => {
    const id = deriveId('my haunted page', 'CryptValley');
    assert.match(id, /^[a-z0-9]{8}$/, `id="${id}" does not match /^[a-z0-9]{8}$/`);
  });

  it('same inputs → same id', () => {
    const a = deriveId('ghost', 'CryptValley');
    const b = deriveId('ghost', 'CryptValley');
    assert.equal(a, b);
  });

  it('different descriptions → different ids', () => {
    const a = deriveId('alpha', 'CryptValley');
    const b = deriveId('beta', 'CryptValley');
    assert.notEqual(a, b);
  });

  it('different neighborhoods → different ids', () => {
    const a = deriveId('ghost', 'CryptValley');
    const b = deriveId('ghost', 'SunsetCemetery');
    assert.notEqual(a, b);
  });
});

describe('model.js — validate', () => {
  it('valid PageModel passes → ok: true', () => {
    const result = validate(makeValid());
    assert.equal(result.ok, true);
  });

  it('missing title → ok: false with "title" in errors', () => {
    const raw = makeValid();
    delete raw.title;
    const result = validate(raw);
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((e) => e.includes('title')), `errors: ${JSON.stringify(result.errors)}`);
  });

  it('missing welcome → ok: false with "welcome" in errors', () => {
    const raw = makeValid();
    delete raw.welcome;
    const result = validate(raw);
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((e) => e.includes('welcome')));
  });

  it('neighborhood not in enum → ok: false', () => {
    const result = validate(makeValid({ neighborhood: 'UnknownBurbs' }));
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((e) => e.includes('neighborhood')));
  });

  it('invalid id format → ok: false', () => {
    const result = validate(makeValid({ id: 'BAD-ID!!' }));
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((e) => e.includes('id')));
  });

  it('links with 2 items (< 3) → ok: false', () => {
    const result = validate(makeValid({
      links: [
        { label: 'A', url: 'https://a.com' },
        { label: 'B', url: 'https://b.com' },
      ],
    }));
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((e) => e.includes('links')));
  });

  it('link with javascript: url → ok: false', () => {
    const result = validate(makeValid({
      links: [
        { label: 'XSS', url: 'javascript:alert(1)' },
        { label: 'B', url: 'https://b.com' },
        { label: 'C', url: 'https://c.com' },
      ],
    }));
    assert.equal(result.ok, false);
  });

  it('missing widgets → ok: false', () => {
    const raw = makeValid();
    delete raw.widgets;
    const result = validate(raw);
    assert.equal(result.ok, false);
  });

  it('non-object root → ok: false', () => {
    assert.equal(validate(null).ok, false);
    assert.equal(validate([]).ok, false);
    assert.equal(validate('string').ok, false);
  });

  it('webringSeed as float → ok: false', () => {
    const result = validate(makeValid({ webringSeed: 3.14 }));
    assert.equal(result.ok, false);
  });
});

describe('model.js — sanitise', () => {
  it('does not mutate the original object', () => {
    const original = makeValid({ title: '  spooky  ' });
    const copy = JSON.parse(JSON.stringify(original));
    sanitise(original);
    assert.deepEqual(original, copy);
  });

  it('trims whitespace from title', () => {
    const result = sanitise(makeValid({ title: '  Ghost Town  ' }));
    assert.equal(result.title, 'Ghost Town');
  });

  it('clamps title > 80 chars to 80 chars', () => {
    const longTitle = 'A'.repeat(100);
    const result = sanitise(makeValid({ title: longTitle }));
    assert.equal(result.title.length, 80);
  });

  it('clamps welcome > 280 chars to 280 chars', () => {
    const result = sanitise(makeValid({ welcome: 'W'.repeat(300) }));
    assert.equal(result.welcome.length, 280);
  });

  it('clamps aboutMe > 500 chars to 500 chars', () => {
    const result = sanitise(makeValid({ aboutMe: 'A'.repeat(600) }));
    assert.equal(result.aboutMe.length, 500);
  });

  it('clamps marqueeText > 140 chars to 140 chars', () => {
    const result = sanitise(makeValid({ marqueeText: 'M'.repeat(200) }));
    assert.equal(result.marqueeText.length, 140);
  });

  it('replaces javascript: URL with #blocked', () => {
    const result = sanitise(makeValid({
      links: [
        { label: 'XSS', url: 'javascript:alert(1)' },
        { label: 'B', url: 'https://b.com' },
        { label: 'C', url: 'https://c.com' },
      ],
    }));
    assert.equal(result.links[0].url, '#blocked');
    assert.equal(result.links[1].url, 'https://b.com');
  });

  it('replaces data: URL with #blocked', () => {
    const result = sanitise(makeValid({
      links: [
        { label: 'Data', url: 'data:text/html,<h1>XSS</h1>' },
        { label: 'B', url: 'https://b.com' },
        { label: 'C', url: 'https://c.com' },
      ],
    }));
    assert.equal(result.links[0].url, '#blocked');
  });

  it('keeps valid https: URLs untouched', () => {
    const result = sanitise(makeValid());
    assert.equal(result.links[0].url, 'https://example.com/ghosts');
  });
});
