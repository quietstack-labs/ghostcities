# Design — GhostCities Builder

## 1. Architecture

The app is a single-page static application with no server communication after the initial load. All logic runs in the browser. The generation pipeline runs top-to-bottom; the editor mutates the PageModel in place and the renderer re-renders from it.

```
index.html
 └─ app.js  (orchestrator)
      ├─ reads URL hash → share.js → PageModel
      ├─ or reads form input → ai.js or generator.js → PageModel
      ├─ model.js (validates / sanitises)
      ├─ render.js (PageModel → HTML string)
      ├─ injects HTML into #preview
      └─ effects.js (starfield / cursor trail / chiptune — no PageModel access)
```

### Data flow

```
User input
  │
  ▼
[ai.js]  ──(fail/unavailable)──▶  [generator.js]
  │                                      │
  └──────────────┬───────────────────────┘
                 ▼
           [model.js] validate + sanitise
                 │
                 ▼
           PageModel (plain JS object)
                 │
         ┌───────┴────────┐
         ▼                ▼
    [render.js]       [share.js]
  HTML string        URL hash string
         │
         ▼
   #preview iframe / div
```

---

## 2. PageModel — JSON Schema

The canonical data object for a generated page. All modules exchange this shape.

```jsonc
{
  "$schema": "ghostcities/page-model/v1",
  "id": "string",           // 8-char alphanumeric, derived from hash of description+neighborhood
  "neighborhood": "string", // one of the 5 neighborhood IDs
  "title": "string",        // 1–80 chars
  "welcome": "string",      // 1–280 chars
  "aboutMe": "string",      // 1–500 chars
  "links": [                // 3–8 entries
    {
      "label": "string",    // 1–80 chars
      "url": "string"       // must be http: or https:
    }
  ],
  "marqueeText": "string",  // 1–140 chars
  "webringSeed": "integer", // used by webring.js to derive prev/next pages
  "widgets": {
    "guestbook":   "boolean",
    "hitCounter":  "boolean",
    "webring":     "boolean",
    "marquee":     "boolean",
    "blink":       "boolean",
    "chiptune":    "boolean"
  }
}
```

### Validation rules (enforced by `model.js`)
- `id`: matches `/^[a-z0-9]{8}$/`
- `neighborhood`: one of `["CryptValley","HauntedHollywood","Area51-Graveyard","SunsetCemetery","WitchesHeartland"]`
- `title`, `welcome`, `aboutMe`, `marqueeText`: non-empty strings within stated length limits
- `links`: array of 3–8 objects; each `url` passes URL allow-list check
- `widgets`: all keys present, all values boolean

---

## 3. Module Interfaces

### 3.1 `rng.js` — Seeded PRNG

Implements mulberry32, a fast 32-bit PRNG suitable for deterministic generation.

```js
/**
 * Create a seeded PRNG from a 32-bit integer seed.
 * @param {number} seed - 32-bit unsigned integer
 * @returns {{ next(): number, nextInt(min: number, max: number): number, pick<T>(arr: T[]): T }}
 */
export function createRng(seed) { … }

/**
 * Hash an arbitrary string to a 32-bit unsigned integer.
 * Uses FNV-1a algorithm.
 * @param {string} str
 * @returns {number}
 */
export function hashString(str) { … }
```

### 3.2 `generator.js` — Deterministic Offline Generator

```js
/**
 * Generate a PageModel offline using only the description and neighborhood.
 * Always produces the same output for the same inputs.
 * @param {string} description - 1–280 chars
 * @param {string} neighborhood - one of the 5 neighborhood IDs
 * @returns {PageModel}
 */
export function generate(description, neighborhood) { … }
```

Internally calls `createRng(hashString(description + neighborhood))` and picks phrases from embedded word-lists to construct all PageModel fields.

### 3.3 `model.js` — PageModel Validation & Sanitisation

```js
/**
 * Validate a plain object against the PageModel schema.
 * @param {unknown} raw
 * @returns {{ ok: true, model: PageModel } | { ok: false, errors: string[] }}
 */
export function validate(raw) { … }

/**
 * Sanitise all string fields in a PageModel:
 * - trim whitespace
 * - clamp to field length limits
 * - strip URLs with disallowed schemes
 * @param {PageModel} model
 * @returns {PageModel}  // new object, input not mutated
 */
export function sanitise(model) { … }

/**
 * Derive an 8-char page ID from description and neighborhood.
 * @param {string} description
 * @param {string} neighborhood
 * @returns {string}
 */
export function deriveId(description, neighborhood) { … }

/** @type {string[]} */
export const NEIGHBORHOODS = [
  'CryptValley', 'HauntedHollywood', 'Area51-Graveyard',
  'SunsetCemetery', 'WitchesHeartland'
];
```

### 3.4 `render.js` — HTML String Builder

Returns escaped HTML strings. Never touches the DOM.

```js
/**
 * Escape a string for safe insertion into HTML text content or attribute values.
 * Escapes: & < > " '
 * @param {string} str
 * @returns {string}
 */
export function escHtml(str) { … }

/**
 * Render a full PageModel to an HTML string (the preview body content).
 * @param {PageModel} model
 * @returns {string}
 */
export function renderPage(model) { … }

/**
 * Render the hit counter section only.
 * @param {number} count
 * @returns {string}  // sequence of <span class="gc-digit">N</span>
 */
export function renderCounter(count) { … }

/**
 * Render the guestbook entry list from an array of saved entries.
 * @param {Array<{name: string, message: string, ts: number}>} entries
 * @returns {string}
 */
export function renderGuestbook(entries) { … }
```

### 3.5 `share.js` — URL Hash Encode/Decode

```js
/**
 * Encode a PageModel to a compressed, base64url string suitable for a URL hash.
 * Uses CompressionStream('deflate-raw').
 * @param {PageModel} model
 * @returns {Promise<string>}
 */
export async function encode(model) { … }

/**
 * Decode a base64url string from a URL hash back to a PageModel.
 * @param {string} hash
 * @returns {Promise<PageModel>}
 * @throws {Error} if decompression or schema validation fails
 */
export async function decode(hash) { … }
```

### 3.6 `counter.js` — Hit Counter Formatting

```js
/**
 * Format a non-negative integer as an array of digit characters,
 * zero-padded to `width` digits.
 * @param {number} count
 * @param {number} [width=7]
 * @returns {string[]}  // e.g. count=42, width=7 → ['0','0','0','0','0','4','2']
 */
export function formatCounter(count, width = 7) { … }

/**
 * Read the hit count for a page from localStorage, increment, write back, return new value.
 * Key pattern: `ghostcities:<pageId>:hits`
 * @param {string} pageId
 * @returns {number}
 */
export function incrementCounter(pageId) { … }
```

### 3.7 `webring.js` — Webring Navigation

```js
/**
 * Given a webringSeed integer, derive URL hashes for the previous and next
 * pages in the ring, and the webring home page URL.
 * @param {number} seed
 * @param {string} baseUrl - e.g. 'https://user.github.io/ghostcities/'
 * @returns {{ prev: string, home: string, next: string }}
 */
export function getWebringSites(seed, baseUrl) { … }
```

Determinism: `prev` is derived from `seed - 1`, `next` from `seed + 1`, each re-encoded as a minimal PageModel stub hash.

### 3.8 `ai.js` — Chrome Prompt API Wrapper

```js
/**
 * Attempt to generate a PageModel using the Chrome built-in Prompt API.
 * Returns null if the API is unavailable; throws on internal API errors
 * so the caller can decide to fall back.
 * @param {string} description
 * @param {string} neighborhood
 * @returns {Promise<PageModel | null>}
 */
export async function generateWithAI(description, neighborhood) { … }

/** True if window.LanguageModel exists and reports 'readily' availability. */
export async function isAIAvailable() { … }
```

---

## 4. AI Prompt & JSON Schema (Chrome Prompt API)

### System prompt
```
You are a 1990s GeoCities page author. You write in an enthusiastic, campy,
era-authentic style. Reply ONLY with valid JSON matching the schema below.
Do not include markdown fences, comments, or any text outside the JSON object.
```

### User prompt template
```
Neighborhood: {{neighborhood}}
Page description: {{description}}

Generate the following fields as a JSON object:
{
  "title":       string (max 80 chars, spooky GeoCities title),
  "welcome":     string (max 280 chars, enthusiastic welcome message),
  "aboutMe":     string (max 500 chars, first-person about-me section),
  "links":       array of 3–5 objects { "label": string, "url": "https://..." },
  "marqueeText": string (max 140 chars, scrolling marquee message)
}
```

### JSON Schema for AI response (used by `model.js` to validate)
```jsonc
{
  "type": "object",
  "required": ["title","welcome","aboutMe","links","marqueeText"],
  "additionalProperties": false,
  "properties": {
    "title":       { "type": "string", "minLength": 1, "maxLength": 80 },
    "welcome":     { "type": "string", "minLength": 1, "maxLength": 280 },
    "aboutMe":     { "type": "string", "minLength": 1, "maxLength": 500 },
    "marqueeText": { "type": "string", "minLength": 1, "maxLength": 140 },
    "links": {
      "type": "array", "minItems": 3, "maxItems": 8,
      "items": {
        "type": "object",
        "required": ["label","url"],
        "properties": {
          "label": { "type": "string", "minLength": 1, "maxLength": 80 },
          "url":   { "type": "string", "pattern": "^https?://" }
        }
      }
    }
  }
}
```

### Fallback logic in `ai.js`
1. Call `window.LanguageModel.availability()`.
2. If result is not `'readily'`, return `null` immediately.
3. Create session, call `prompt()` with the template above.
4. Parse the response as JSON; on `SyntaxError`, return `null`.
5. Pass through `model.validate()`; if invalid, return `null`.
6. Pass through `model.sanitise()`; return the clean PageModel.

---

## 5. Security

### 5.1 HTML Escaping
`escHtml(str)` in `render.js` escapes the five characters `& < > " '` using the standard HTML entity replacements. It is called on every string field before interpolation into an HTML template literal.

No `innerHTML` assignment with unescaped content is permitted anywhere. Lint rule (comment-enforced): all `innerHTML` assignments must use `escHtml` or `renderPage` output.

### 5.2 URL Allow-List
Before any `href` attribute is emitted, `model.sanitise()` calls `isAllowedUrl(url)`:

```js
function isAllowedUrl(url) {
  try {
    const { protocol } = new URL(url);
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}
```

Disallowed URLs are replaced with `#blocked`.

### 5.3 PageModel Deserialization (URL hash)
`share.decode()` pipeline:
1. base64url → `Uint8Array`
2. `DecompressionStream('deflate-raw')` → UTF-8 string
3. `JSON.parse()` — on `SyntaxError` throw `DecodeError`
4. `model.validate()` — on failure throw `DecodeError` with field list
5. `model.sanitise()` — returns clean PageModel

No field from the hash is used before step 4 completes.

### 5.4 localStorage
Keys are namespaced: `ghostcities:<pageId>:hits`, `ghostcities:<pageId>:guestbook`.
Values are always read with a try/catch around `JSON.parse`. Corrupt values are silently reset to defaults.

### 5.5 Inline Edit
User edits in `contenteditable` fields are read as `.textContent`, not `.innerHTML`, before being written to the PageModel, eliminating markup injection from inline editing.

---

## 6. Error Handling

| Scenario | Behaviour |
|---|---|
| AI unavailable or slow | Fall back to offline generator; show dismissable notice banner |
| AI returns bad JSON | Fall back to offline generator; show notice |
| URL hash decode fails | Show error card in `#preview`; builder form remains usable |
| localStorage full/unavailable | Catch `QuotaExceededError`; skip persistence; show inline warning |
| `CompressionStream` unavailable (old browser) | Show "Share requires a modern browser" message; Export still works |
| Inline edit produces oversized string | Clamp to field limit on blur; show character-count hint |

All user-facing errors are plain-language strings, not raw exception messages.

---

## 7. Testing Strategy

### Scope
Only pure modules are tested with `node --test` (they import nothing browser-specific):
`rng`, `generator`, `model`, `render`, `share`, `counter`, `webring`.

`app.js` and `effects.js` are excluded from unit tests (DOM/WebAudio dependency).

### Test file per module

| Test file | Key cases |
|---|---|
| `rng.test.js` | Fixed seed → fixed sequence; different seeds → different sequences; `pick` uniform distribution over 10k samples |
| `generator.test.js` | Same inputs → identical PageModel; output passes `model.validate()`; all 5 neighborhoods produce distinct output |
| `model.test.js` | Valid object passes; missing required field fails with field name; oversized strings clamped by sanitise; disallowed URL replaced |
| `render.test.js` | `escHtml` escapes all 5 characters; `<script>` in title does not appear unescaped in output; `renderCounter(42, 7)` produces 7 digit spans |
| `share.test.js` | encode then decode round-trips to deep-equal PageModel; corrupted base64 throws `DecodeError`; tampered JSON field throws `DecodeError` |
| `counter.test.js` | `formatCounter(0, 7)` → 7 zeros; `formatCounter(1234567, 7)` → `['1','2','3','4','5','6','7']`; count > width digits still renders all digits |
| `webring.test.js` | `getWebringSites(seed, base)` returns three distinct URLs; prev/next differ from each other and from the source; deterministic across calls |

### Running tests
```sh
node --test 'test/*.test.js'
```

### Coverage expectation
All exported functions in pure modules have at least one happy-path and one error/edge-path test.

---

## 8. Implementation notes (added during build)

Deviations and additions discovered while implementing, recorded here so the spec stays the source of truth:

- **Prompt API availability values.** Current Chrome returns `'available'` (older builds: `'readily'`); both are
  accepted. `'downloadable'`/`'downloading'` show a "summon" chip that calls `LanguageModel.create()` with a
  download-progress monitor after a user click. Generation calls `session.prompt(text, { responseConstraint })`.
- **Webring (§3.7).** Instead of encoding stub models, the ring is a fixed list of 13 preset haunted sites
  (`RING`, `resolveRing`). Links are `#ring/<index>`; the app regenerates that preset offline, so every ring stop
  is deterministic and works without AI.
- **Renderer options.** `renderPage(model, { baseUrl, hits, entries })` takes optional runtime values so the
  hit counter, guestbook and webring render server-free in both the app and the export. Editable text carries
  `data-field="title|welcome|aboutMe|marqueeText"`.
- **New pure module `export.js`.** `buildStandaloneHtml(model, cssText)` produces the single offline file
  (Req 9) and is unit-tested: no `<link>`/external `<script>`, escaped `<title>`, `</style>` break-out
  neutralised, runtime script uses `textContent` only. `exportFileName(model)` slugifies the title.
- **Generator subject.** `extractSubject(description)` pulls the topic out of the one-liner ("my page about my
  cat who is a vampire" → "my cat who is a vampire") so offline pages are about what the user typed.
  Regenerate appends `!` characters to the seed text, which `extractSubject` strips, giving a new
  variant about the same subject while keeping Req 4.2 determinism.
- **Share hash prefix.** Shared pages use `#p=<base64url>`; neighborhood-only state uses `#hood/<id>`.
