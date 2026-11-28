import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildStandaloneHtml, exportFileName } from '../src/export.js';
import { generate } from '../src/generator.js';

const model = generate('my page about my cat who is a vampire', 'CryptValley');

describe('export.js — buildStandaloneHtml', () => {
  it('produces one document with inlined CSS and no external resources', () => {
    const html = buildStandaloneHtml(model, '.gc-page{color:red}');
    assert.match(html, /^<!doctype html>/);
    assert.ok(html.includes('.gc-page{color:red}'));
    assert.ok(!/<link\b/i.test(html), 'no <link> tags');
    assert.ok(!/<script[^>]+src=/i.test(html), 'no external scripts');
    assert.ok(html.includes('class="gc-page"'));
  });

  it('escapes the title in <title>', () => {
    const evil = { ...model, title: '</title><script>alert(1)</script>' };
    const html = buildStandaloneHtml(evil, '');
    assert.ok(!html.includes('<script>alert(1)</script>'));
    assert.ok(html.includes('&lt;/title&gt;'));
  });

  it('cannot be broken out of by CSS containing </style>', () => {
    const html = buildStandaloneHtml(model, 'a{} </style><script>x()</script>');
    assert.equal(html.match(/<\/style>/g).length, 1);
  });

  it('runtime script writes user text with textContent only', () => {
    const html = buildStandaloneHtml(model, '');
    const script = html.slice(html.lastIndexOf('<script>'));
    assert.ok(!script.includes('innerHTML'));
  });
});

describe('export.js — exportFileName', () => {
  it('slugifies the title', () => {
    assert.equal(exportFileName({ title: 'Cursed Coffin of Doom: My Cat!' }), 'cursed-coffin-of-doom-my-cat.html');
  });
  it('falls back for empty or symbol-only titles', () => {
    assert.equal(exportFileName({ title: '☠☠☠' }), 'ghostcity.html');
  });
});
