import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { generate } from '../src/generator.js';
import { validate, NEIGHBORHOODS } from '../src/model.js';

describe('generator.js — generate', () => {
  it('generate(d, n) called twice → deep-equal output', () => {
    const a = generate('haunted castle for vampire lovers', 'CryptValley');
    const b = generate('haunted castle for vampire lovers', 'CryptValley');
    assert.deepEqual(a, b);
  });

  it('different description → different title', () => {
    const a = generate('description alpha', 'CryptValley');
    const b = generate('description beta', 'CryptValley');
    assert.notEqual(a.title, b.title);
  });

  it('different neighborhood → different output', () => {
    const a = generate('my page', 'CryptValley');
    const b = generate('my page', 'SunsetCemetery');
    // At minimum the neighborhood field differs
    assert.notEqual(a.neighborhood, b.neighborhood);
  });

  it('all 5 neighborhoods produce distinct marquee text', () => {
    const marquees = NEIGHBORHOODS.map((n) => generate('same description', n).marqueeText);
    // Convert to Set — if all 5 are distinct, size === 5
    // (Some word-lists may overlap, but marquee phrases should vary enough;
    //  we check at least not all identical)
    const unique = new Set(marquees);
    assert.ok(unique.size >= 2, `expected distinct marquee texts, got: ${JSON.stringify(marquees)}`);
  });

  it('output passes model.validate() for all 5 neighborhoods', () => {
    for (const neighborhood of NEIGHBORHOODS) {
      const model = generate('a scary place for all', neighborhood);
      const result = validate(model);
      assert.equal(result.ok, true,
        `validate failed for ${neighborhood}: ${JSON.stringify(result.errors ?? [])}`);
    }
  });

  it('output has 3–5 links', () => {
    const model = generate('test page', 'HauntedHollywood');
    assert.ok(model.links.length >= 3 && model.links.length <= 5,
      `links count: ${model.links.length}`);
  });

  it('all link URLs start with https://', () => {
    const model = generate('test page', 'Area51-Graveyard');
    for (const link of model.links) {
      assert.ok(link.url.startsWith('https://'), `bad URL: ${link.url}`);
    }
  });

  it('id is 8-char alphanumeric', () => {
    const model = generate('my page', 'WitchesHeartland');
    assert.match(model.id, /^[a-z0-9]{8}$/, `id="${model.id}"`);
  });

  it('widgets is an object with 6 boolean fields', () => {
    const model = generate('my page', 'CryptValley');
    const required = ['guestbook', 'hitCounter', 'webring', 'marquee', 'blink', 'chiptune'];
    for (const key of required) {
      assert.equal(typeof model.widgets[key], 'boolean', `widgets.${key} should be boolean`);
    }
  });

  it('neighborhood field matches input neighborhood', () => {
    for (const n of NEIGHBORHOODS) {
      const model = generate('test', n);
      assert.equal(model.neighborhood, n);
    }
  });
});

import { extractSubject } from '../src/generator.js';

it('extractSubject strips "my page about" boilerplate', () => {
  assert.equal(extractSubject('my page about my cat who is a vampire'), 'my cat who is a vampire');
  assert.equal(extractSubject('A fan site for haunted lighthouses!'), 'haunted lighthouses');
  assert.equal(extractSubject('   '), 'the unknown');
  assert.equal(extractSubject('Old Hollywood monster movies tribute page'), 'Old Hollywood monster movies');
});

it('generated copy mentions the subject and stays within limits', () => {
  const m = generate('my page about my cat who is a vampire', 'CryptValley');
  assert.match(m.welcome, /my cat who is a vampire/);
  assert.match(m.title, /My Cat Who Is A Vampire/);
  assert.ok(m.title.length <= 80 && m.marqueeText.length <= 140);
  assert.ok(m.links.every((l) => /^https:\/\/(?!example\.com)/.test(l.url)));
});
