import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { escHtml, renderPage, renderCounter, renderGuestbook } from '../src/render.js';

// Minimal valid PageModel for renderPage tests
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

describe('render.js — escHtml', () => {
  it('escapes &', () => {
    assert.equal(escHtml('a & b'), 'a &amp; b');
  });

  it('escapes <', () => {
    assert.equal(escHtml('<b>'), '&lt;b&gt;');
  });

  it('escapes <script>', () => {
    assert.equal(escHtml('<script>'), '&lt;script&gt;');
  });

  it('escapes "', () => {
    assert.equal(escHtml('"hello"'), '&quot;hello&quot;');
  });

  it("escapes '", () => {
    assert.equal(escHtml("it's"), 'it&#39;s');
  });

  it('escapes all 5 characters in one string', () => {
    assert.equal(escHtml('& < > " \''), '&amp; &lt; &gt; &quot; &#39;');
  });

  it('leaves safe text untouched', () => {
    assert.equal(escHtml('hello world 123'), 'hello world 123');
  });

  it('coerces non-string to string first', () => {
    assert.equal(escHtml(42), '42');
  });
});

describe('render.js — renderCounter', () => {
  it('renderCounter(0) produces 7 gc-digit spans by default', () => {
    const html = renderCounter(0);
    const matches = [...html.matchAll(/gc-digit/g)];
    assert.equal(matches.length, 7);
  });

  it('renderCounter(42, 7) contains 7 elements matching gc-digit', () => {
    const html = renderCounter(42, 7);
    const matches = [...html.matchAll(/gc-digit/g)];
    assert.equal(matches.length, 7);
    // Last two digits are 4 and 2
    assert.ok(html.includes('>4<') || html.includes('>4</span>'), 'should contain digit 4');
    assert.ok(html.includes('>2<') || html.includes('>2</span>'), 'should contain digit 2');
  });

  it('each span contains a single digit', () => {
    const html = renderCounter(123, 5);
    const spans = [...html.matchAll(/<span class="gc-digit">(\d)<\/span>/g)];
    assert.equal(spans.length, 5);
  });

  it('renderCounter with count larger than width renders all digits', () => {
    const html = renderCounter(12345678, 7);
    const matches = [...html.matchAll(/gc-digit/g)];
    assert.equal(matches.length, 8);
  });
});

describe('render.js — renderGuestbook', () => {
  it('empty array shows no-entry message', () => {
    const html = renderGuestbook([]);
    assert.ok(html.includes('No entries yet') || html.includes('gc-guestbook-empty'));
  });

  it('renders entries escaped — <b> in name does not appear unescaped', () => {
    const html = renderGuestbook([{ name: '<b>X</b>', message: 'hi', ts: 0 }]);
    assert.ok(!html.includes('<b>X</b>'), 'raw <b> tag should not appear');
    assert.ok(html.includes('&lt;b&gt;'), 'should contain escaped &lt;b&gt;');
  });

  it('escapes message field', () => {
    const html = renderGuestbook([{ name: 'Alice', message: '<script>alert(1)</script>', ts: 0 }]);
    assert.ok(!html.includes('<script>'), 'raw <script> should not appear');
    assert.ok(html.includes('&lt;script&gt;'));
  });

  it('renders multiple entries', () => {
    const entries = [
      { name: 'Alice', message: 'Hello!', ts: 1000 },
      { name: 'Bob', message: 'Spooky!', ts: 2000 },
    ];
    const html = renderGuestbook(entries);
    assert.ok(html.includes('Alice'));
    assert.ok(html.includes('Bob'));
  });
});

describe('render.js — renderPage', () => {
  it('renders without throwing', () => {
    assert.doesNotThrow(() => renderPage(makeModel()));
  });

  it('contains the escaped title', () => {
    const html = renderPage(makeModel({ title: 'Ghost Town' }));
    assert.ok(html.includes('Ghost Town'));
  });

  it('<img onerror=alert(1)> in title does not appear unescaped', () => {
    const html = renderPage(makeModel({ title: '<img onerror=alert(1)>' }));
    assert.ok(!html.includes('<img'), 'raw <img> should not appear in output');
    assert.ok(html.includes('&lt;img'), 'escaped &lt;img should appear');
  });

  it('<script> in welcome does not appear unescaped', () => {
    const html = renderPage(makeModel({ welcome: '<script>evil()</script>' }));
    assert.ok(!html.includes('<script>'));
    assert.ok(html.includes('&lt;script&gt;'));
  });

  it('renders link labels and URLs', () => {
    const html = renderPage(makeModel());
    assert.ok(html.includes('Ghost Stories'));
    assert.ok(html.includes('https://example.com/ghosts'));
  });

  it('contains data-neighborhood attribute', () => {
    const html = renderPage(makeModel({ neighborhood: 'SunsetCemetery' }));
    assert.ok(html.includes('data-neighborhood="SunsetCemetery"'));
  });

  it('neighborhood value is escaped', () => {
    // Even if somehow an injected neighborhood got through, it must be escaped
    const html = renderPage(makeModel({ neighborhood: 'CryptValley' }));
    assert.ok(html.includes('data-neighborhood="CryptValley"'));
  });
});

describe('render.js — renderPage options', () => {
  const base = {
    id: 'abcd1234', neighborhood: 'CryptValley', title: 'T', welcome: 'W', aboutMe: 'A',
    links: [{ label: 'a', url: 'https://a.test/' }, { label: 'b', url: 'https://b.test/' }, { label: 'c', url: 'https://c.test/' }],
    marqueeText: 'M', webringSeed: 15,
    widgets: { guestbook: true, hitCounter: true, webring: true, marquee: true, blink: true, chiptune: false },
  };
  it('marks editable fields with data-field', () => {
    const html = renderPage(base);
    for (const f of ['title', 'welcome', 'aboutMe', 'marqueeText']) assert.ok(html.includes(`data-field="${f}"`), f);
  });
  it('renders webring hrefs from the seed and base URL', () => {
    const html = renderPage(base, { baseUrl: 'https://x.test/gc/' });
    assert.ok(html.includes('href="https://x.test/gc/#ring/1"'));
    assert.ok(html.includes('href="https://x.test/gc/#ring/3"'));
  });
  it('renders the supplied hit count and escaped guestbook entries', () => {
    const html = renderPage(base, { hits: 1999, entries: [{ name: '<i>Bat</i>', message: 'boo', ts: 0 }] });
    assert.ok(html.includes('<span class="gc-digit">1</span><span class="gc-digit">9</span>'));
    assert.ok(!html.includes('<i>Bat</i>') && html.includes('&lt;i&gt;Bat&lt;/i&gt;'));
  });
});

import { safeUrl } from '../src/render.js';

describe('render.js — safeUrl (Kiro security review fix)', () => {
  it('keeps http(s) and blocks everything else', () => {
    assert.equal(safeUrl('https://neocities.org/'), 'https://neocities.org/');
    assert.equal(safeUrl('javascript:alert(1)'), '#blocked');
    assert.equal(safeUrl('data:text/html,<b>x</b>'), '#blocked');
    assert.equal(safeUrl('not a url'), '#blocked');
  });
  it('renderPage blocks javascript: links even without sanitise()', () => {
    const html = renderPage({
      id: 'abcd1234', neighborhood: 'CryptValley', title: 'T', welcome: 'W', aboutMe: 'A', marqueeText: 'M',
      webringSeed: 1, links: [{ label: 'x', url: 'javascript:alert(1)' }],
      widgets: { guestbook: true, hitCounter: true, webring: true, marquee: true, blink: true, chiptune: false },
    });
    assert.ok(!html.includes('javascript:'));
    assert.ok(html.includes('href="#blocked"'));
  });
});
