# Tasks — GhostCities Builder

Implementation checklist ordered so each module's tests are written alongside the module code.
Sub-bullets reference requirements as _Requirements: §x.y_.

---

## Phase 1 — Project Scaffold

- [x] 1. Create repository skeleton
  - Create `index.html` with `<section id="builder">`, `<section id="preview">`, `<aside id="editor">`, `<footer id="actions">`; link `src/app.js` as `type="module"`
  - Create empty files: `src/rng.js`, `src/generator.js`, `src/model.js`, `src/render.js`, `src/share.js`, `src/counter.js`, `src/webring.js`, `src/ai.js`, `src/app.js`, `src/effects.js`
  - Create `styles/base.css`, `styles/neighborhoods.css`, `styles/widgets.css`
  - Create `test/` directory
  - Add a root `package.json` with `"type": "module"` and a `"test"` script: `node --test 'test/*.test.js'`
  - _Requirements: §15.1_

---

## Phase 2 — Pure Modules + Tests (no DOM)

- [x] 2. `src/rng.js` — Seeded PRNG
  - Implement `createRng(seed)` using mulberry32 algorithm; expose `next()`, `nextInt(min, max)`, `pick(arr)`
  - Implement `hashString(str)` using FNV-1a
  - _Requirements: §4.2, §4.3_

- [x] 3. `test/rng.test.js`
  - Test: same seed → same 10-element sequence
  - Test: different seeds → different sequences
  - Test: `nextInt(0, 1)` returns only 0 or 1 over 1000 calls
  - Test: `pick(['a','b','c'])` returns only array members
  - _Requirements: §15.1_

- [x] 4. `src/model.js` — PageModel schema & validation
  - Implement `NEIGHBORHOODS` constant array
  - Implement `deriveId(description, neighborhood)` → 8-char alphanumeric
  - Implement `validate(raw)` → `{ ok, model | errors }`; check all required fields, types, lengths, URL scheme, neighborhood enum
  - Implement `sanitise(model)` → clamp strings, strip disallowed URLs, return new object
  - _Requirements: §14.1, §14.2, §14.3_

- [x] 5. `test/model.test.js`
  - Test: valid PageModel object passes validate
  - Test: missing `title` field → `ok: false` with 'title' in errors
  - Test: `neighborhood` not in enum → `ok: false`
  - Test: `sanitise` clamps `title` > 80 chars to 80 chars
  - Test: `sanitise` replaces `javascript:` URL with `#blocked`
  - Test: `sanitise` replaces `data:` URL with `#blocked`
  - Test: `deriveId` returns 8-char alphanumeric string; same inputs → same id
  - _Requirements: §14.2, §14.3, §15.1_

- [x] 6. `src/counter.js` — Hit counter
  - Implement `formatCounter(count, width = 7)` → array of digit chars, zero-padded
  - Implement `incrementCounter(pageId)` → reads `ghostcities:<pageId>:hits` from localStorage, increments, writes back, returns new value; initialises to 1 if absent; wraps read/write in try/catch
  - _Requirements: §10.1, §10.2, §10.3_

- [x] 7. `test/counter.test.js`
  - Test: `formatCounter(0, 7)` → `['0','0','0','0','0','0','0']`
  - Test: `formatCounter(42, 7)` → `['0','0','0','0','0','4','2']`
  - Test: `formatCounter(1234567, 7)` → `['1','2','3','4','5','6','7']`
  - Test: count with more digits than width still renders all digits (no truncation)
  - _Requirements: §10.2, §15.1_

- [x] 8. `src/webring.js` — Webring navigation
  - Implement `getWebringSites(seed, baseUrl)` → `{ prev, home, next }` URLs; prev uses `seed - 1`, next uses `seed + 1`, each encoded as a URL hash stub; home is `baseUrl`
  - _Requirements: §12.1, §12.2_

- [x] 9. `test/webring.test.js`
  - Test: `getWebringSites(100, base)` returns three distinct strings
  - Test: prev and next differ from each other and from home
  - Test: same seed → same result (deterministic)
  - Test: all three values are valid URL strings
  - _Requirements: §12.1, §15.1_

- [x] 10. `src/render.js` — HTML string builder
  - Implement `escHtml(str)` escaping `& < > " '`
  - Implement `renderPage(model)` → full HTML string using `escHtml` on every field; include all section placeholders (title, welcome, about, links, marquee, hit counter slot, guestbook slot, webring slot, blink span, under-construction banner)
  - Implement `renderCounter(count)` → digit `<span>` sequence via `formatCounter`
  - Implement `renderGuestbook(entries)` → escaped `<li>` elements
  - _Requirements: §5.1–§5.11, §14.1_

- [x] 11. `test/render.test.js`
  - Test: `escHtml('<script>')` → `&lt;script&gt;`
  - Test: `escHtml('"')` → `&quot;`; `escHtml("'")` → `&#39;`
  - Test: `renderPage(model)` with `title = '<img onerror=alert(1)>'` does not contain unescaped `<img`
  - Test: `renderCounter(42, 7)` output contains 7 elements matching `gc-digit`
  - Test: `renderGuestbook([{name:'<b>X</b>', message:'hi', ts:0}])` does not contain unescaped `<b>`
  - _Requirements: §14.1, §15.1_

- [x] 12. `src/generator.js` — Deterministic offline generator
  - Implement `generate(description, neighborhood)` using `createRng(hashString(description + neighborhood))`
  - Build embedded word-lists for: title adjectives, title nouns (per neighborhood), welcome phrases, about-me templates, link labels, URLs (use safe placeholder `https://` URLs), marquee phrases
  - Assemble and return a valid PageModel; pass through `model.sanitise()`
  - _Requirements: §4.1, §4.2, §4.3_

- [x] 13. `test/generator.test.js`
  - Test: `generate(d, n)` called twice → deep-equal output
  - Test: different description → different title
  - Test: all 5 neighborhoods produce distinct marquee text
  - Test: output passes `model.validate()` for all 5 neighborhoods
  - _Requirements: §4.2, §4.3, §15.1_

- [x] 14. `src/share.js` — URL hash encode/decode
  - Implement `encode(model)` → base64url string using `CompressionStream('deflate-raw')`
  - Implement `decode(hash)` → PageModel; throw `DecodeError` on bad base64, decompression failure, JSON syntax error, or schema validation failure
  - Export `class DecodeError extends Error {}`
  - _Requirements: §8.1, §8.2, §8.3, §14.3_

- [x] 15. `test/share.test.js`
  - Test: `encode` then `decode` round-trips to deep-equal PageModel
  - Test: corrupted base64 string throws `DecodeError`
  - Test: valid base64 of invalid JSON throws `DecodeError`
  - Test: valid base64 of valid JSON but wrong schema throws `DecodeError`
  - _Requirements: §8.2, §8.3, §15.1_

---

## Phase 3 — AI Module

- [x] 16. `src/ai.js` — Chrome Prompt API wrapper
  - Implement `isAIAvailable()` → checks `window.LanguageModel?.availability() === 'readily'`
  - Implement `generateWithAI(description, neighborhood)` → returns PageModel or `null`
  - Follow the fallback sequence from design §4: availability check → prompt → JSON.parse → validate → sanitise → return; return `null` at any failure point
  - _Requirements: §3.1, §3.2, §3.3, §3.4_

---

## Phase 4 — Styles & Themes

- [x] 17. `styles/base.css` — Foundation styles
  - Define CSS custom properties `--gc-bg`, `--gc-fg`, `--gc-accent`, `--gc-link`, `--gc-font-body`, `--gc-font-heading` on `:root`
  - Add `@media (prefers-reduced-motion: reduce)` block that sets `animation: none !important; transition: none !important`
  - _Requirements: §6.4, §13.1_

- [x] 18. `styles/neighborhoods.css` — Theme overrides
  - Add one `[data-neighborhood="X"]` selector block per neighborhood (5 total), each overriding the custom properties with era-appropriate spooky colours
  - _Requirements: §1.2, §6.1 (starfield/bg variation)_

- [x] 19. `styles/widgets.css` — Widget styles
  - Hit counter: `.gc-counter` with `.gc-digit` as inline-block segments styled as odometer cells
  - Marquee revival: `.gc-marquee` with `@keyframes gc-scroll` horizontal translation; suppressed by `prefers-reduced-motion`
  - Blink revival: `.gc-blink` with `@keyframes gc-blink` opacity 0/1 at 1 Hz; suppressed by `prefers-reduced-motion`
  - Under-construction banner: `.gc-construction` with animated gif-style CSS border
  - Guestbook: `.gc-guestbook` form + entry list styling
  - Webring footer: `.gc-webring` with prev/home/next link styling
  - Contrast-safe modifier class `.gc-contrast` overriding colours to meet WCAG 2.1 AA
  - _Requirements: §5.3, §5.7, §5.9, §5.10, §13.2_

---

## Phase 5 — Browser Entry Point & Editor

- [x] 20. `src/app.js` — Orchestrator
  - On load: check URL hash → if present call `share.decode()` → render; on `DecodeError` show error card
  - Builder form submit: validate description length; call `ai.generateWithAI()` → on `null` call `generator.generate()`; call `model.validate()` + `model.sanitise()`; set `window.location.hash` stub; call `render.renderPage()`; inject into `#preview`; call `counter.incrementCounter()`; re-render counter
  - Editor toggles: for each widget toggle, add/remove a `hidden` attribute on the corresponding element in `#preview`; update `model.widgets` field
  - Neighborhood picker: change `data-neighborhood` attribute on `#preview`; update `model.neighborhood`
  - Regenerate button: re-run generation pipeline with current description + neighborhood
  - Inline edit: set `contenteditable="true"` on click; on blur read `.textContent`, update PageModel field, re-render affected section
  - Share button: call `share.encode(model)` → `window.location.hash`; `navigator.clipboard.writeText(location.href)`; show confirmation toast
  - Export button: build standalone HTML string (inline all CSS); create `<a download="ghostcity.html">`; trigger click; revoke object URL
  - _Requirements: §1.1–§1.3, §2.1–§2.3, §7.1–§7.7, §8.1–§8.4, §9.1–§9.4, §10.1_

- [x] 21. `src/effects.js` — Visual effects
  - Starfield: `<canvas>` overlay, `requestAnimationFrame` loop, density driven by `--gc-star-density` CSS var; skip if `prefers-reduced-motion`
  - Cursor trail: `mousemove` listener on `#preview`; spawn `<span>` elements that fade and self-remove; skip if `prefers-reduced-motion`
  - Chiptune: `AudioContext` synthesiser; build a looping sequence of square-wave notes; default gain 0 (muted); expose `unmute()` / `mute()` tied to the chiptune toggle in the editor
  - _Requirements: §5.11, §6.1, §6.2, §6.3, §6.4, §13.1_

---

## Phase 6 — Accessibility & Polish

- [x] 22. Keyboard navigation audit
  - Verify all interactive controls in `#builder`, `#editor`, `#actions` are reachable by Tab key
  - Add `aria-label` to icon-only buttons (Share, Export, widget toggles)
  - Add `role="status"` live region for the AI-unavailable notice and Share confirmation toast
  - _Requirements: §13.3_

- [x] 23. Contrast-safe theme
  - Add a "High Contrast" toggle in `#editor` that adds `.gc-contrast` to `#preview`
  - Verify each neighborhood's contrast-safe palette meets 4.5:1 against the background
  - _Requirements: §13.2_

---

## Phase 7 — Integration & Deployment

- [ ] 24. End-to-end smoke test (manual)
  - Load `index.html` from `file://` and from a local HTTP server
  - Generate a page for each of the 5 neighborhoods using the offline generator
  - Encode to URL hash, reload, verify same page renders
  - Export HTML, open the file offline, verify all enabled widgets render
  - Toggle each widget on and off, verify preview updates
  - _Requirements: §1.2, §4.2, §8.2, §9.2, §7.2, §7.3_

- [ ] 25. `node --test` CI check
  - Confirm `npm test` exits 0 with all 7 test files passing
  - _Requirements: §15.1, §15.2, §15.3_

- [ ] 26. GitHub Pages deployment
  - Confirm `index.html` and all assets are at repo root (or `/docs`)
  - Enable GitHub Pages in repo settings; verify live URL loads and generates a page
  - _Requirements: implicit from product brief (static, GitHub Pages deployable)_
