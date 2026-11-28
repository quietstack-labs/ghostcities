---
inclusion: always
---

# GhostCities — Structure Steering

## Repository Layout

```
ghostcities/
├── index.html              # Single HTML entry point
├── styles/
│   ├── base.css            # Reset, typography, CSS custom properties
│   ├── neighborhoods.css   # Per-neighborhood theme overrides
│   └── widgets.css         # Hit counter, guestbook, webring, marquee, blink
├── src/
│   │
│   │   # Pure modules — no DOM, no browser-only APIs, fully unit-testable
│   ├── rng.js              # Seeded PRNG (mulberry32)
│   ├── generator.js        # Deterministic offline page-copy generator
│   ├── model.js            # PageModel schema, validation, sanitisation
│   ├── render.js           # HTML string builder with escaping (no DOM writes)
│   ├── share.js            # URL hash encode/decode (compress → base64url)
│   ├── counter.js          # Hit counter formatting (odometer digit strings)
│   ├── webring.js          # Webring prev/home/next logic
│   └── ai.js               # Chrome Prompt API wrapper + JSON parsing/validation
│   │
│   │   # Browser-only modules — import pure modules, touch DOM/APIs
│   ├── app.js              # Entry point: wires up UI, orchestrates generation
│   └── effects.js          # Starfield, cursor trail, chiptune (WebAudio)
│
└── test/
    ├── rng.test.js
    ├── generator.test.js
    ├── model.test.js
    ├── render.test.js
    ├── share.test.js
    ├── counter.test.js
    └── webring.test.js
```

## Module Responsibility Boundaries

| Module | May import | Must NOT import |
|---|---|---|
| `rng.js` | nothing | anything |
| `generator.js` | `rng.js` | DOM, `ai.js` |
| `model.js` | nothing | DOM |
| `render.js` | `model.js` | DOM (returns strings only) |
| `share.js` | `model.js` | DOM |
| `counter.js` | nothing | DOM |
| `webring.js` | nothing | DOM |
| `ai.js` | `model.js` | DOM |
| `app.js` | all of the above | — |
| `effects.js` | nothing | pure modules (self-contained) |

## Naming Conventions
- Files: `kebab-case.js` (all current names already comply).
- Exported functions: `camelCase`.
- Constants: `UPPER_SNAKE_CASE`.
- CSS custom properties: `--gc-*` prefix (e.g. `--gc-bg`, `--gc-accent`).
- `localStorage` keys: `ghostcities:<pageId>:<dataType>` (e.g. `ghostcities:abc123:hits`).

## index.html Structure
```html
<body>
  <section id="builder">   <!-- input form: description, neighborhood picker -->
  <section id="preview">   <!-- live-rendered GeoCities page preview -->
  <aside id="editor">      <!-- widget toggles, theme picker, inline edit controls -->
  <footer id="actions">    <!-- Share button, Export button -->
</body>
```
