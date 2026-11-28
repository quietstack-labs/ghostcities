# 👻 GhostCities

**GeoCities died in 2009. We dug it up.**

GhostCities is a haunted homepage builder that brings the 1999 personal web back to life. Pick a
haunted neighborhood, type one line ("my page about my cat who is a vampire"), and get a working
GeoCities-style homepage: scrolling marquee, a CSS-revived `<blink>`, an odometer hit counter, a
guestbook, a webring, an under-construction banner, a bat cursor trail and a chiptune you can unmute.

- **Live:** https://quietstack-labs.github.io/ghostcities/
- **Demo video (2:13):** https://youtu.be/QKblfsDCUII
- **Kiroween 2026 category:** Resurrection
- **License:** MIT

## Why

GeoCities hosted tens of millions of hand-made pages before Yahoo! shut it down in 2009. Most of that
web is gone. The craft that made it, people making strange personal pages for fun, is worth
resurrecting with today's tools: an AI model that runs inside the browser, no server, no account.

## What it does

| | |
|---|---|
| 5 haunted neighborhoods | CryptValley, HauntedHollywood, Area51-Graveyard, SunsetCemetery, WitchesHeartland, each with its own palette, fonts and tiled starfield |
| AI copywriter | Chrome's built-in Prompt API (Gemini Nano, on-device) writes the title, welcome, about-me, links and marquee as schema-constrained JSON |
| Offline spirits | Without on-device AI, a seeded generator (mulberry32 + FNV-1a) writes the page; same input gives the same page |
| Revived widgets | CSS marquee and blink, odometer hit counter, localStorage guestbook, 13-site webring, WebAudio chiptune (muted until you click) |
| Edit in place | Click any text on the page to rewrite it; widget toggles and theme switches apply instantly |
| Share | The whole page is deflate-compressed into the URL hash; nothing is uploaded anywhere |
| Export | Download one self-contained `.html` file that works offline, forever |
| Safety | Every AI/user string is escaped; links are restricted to http(s); shared links are schema-validated before use; reduced-motion and high-contrast modes |

## Run it

No build step. Serve the folder with any static server:

```sh
npx serve .            # or: python -m http.server
npm test               # node --test, zero dependencies
```

For on-device AI, use desktop Chrome with the Prompt API available (Chrome's built-in AI / Gemini Nano).
Everything else works in any modern browser.

## How Kiro was used

This project was built spec-first with **Kiro CLI** (free tier, Builder ID). Everything Kiro produced is in
[`/.kiro`](.kiro) and the session logs are in [`docs/kiro-sessions`](docs/kiro-sessions).

1. **Brief → steering + spec.** A one-page [`BRIEF.md`](BRIEF.md) went to Kiro, which wrote
   [`steering/`](.kiro/steering) (product, tech, structure; `inclusion: always`) and the
   [`ghostcities-builder` spec](.kiro/specs/ghostcities-builder): 56 EARS acceptance criteria, a design with
   the PageModel schema, module signatures and the Prompt-API JSON schema, and a 26-task plan.
2. **Spec → code.** A custom Kiro agent ([`.kiro/agents/ghostcities.json`](.kiro/agents/ghostcities.json))
   loads the steering and spec as resources and implemented tasks 1–16: the scaffold, all pure modules
   (`rng`, `model`, `generator`, `render`, `share`, `counter`, `webring`, `ai`) and 100 unit tests. Its
   `postToolUse` hook re-runs `npm test` after every file write, so the suite stayed green the whole time.
3. **Hooks for the IDE.** [`.kiro/hooks`](.kiro/hooks) holds three agent hooks: run tests on save, an XSS
   guard for the renderer (Requirement 14), and a spec-sync hook that ticks `tasks.md` when tests land.
4. **Review.** Kiro ran the XSS-guard review across the finished app
   ([`03-security-review.md`](docs/kiro-sessions/03-security-review.md)).
5. **Spec stays the truth.** Deviations found while building the UI (Prompt API availability values, the
   webring design, the new `export.js` module) were written back into
   [`design.md` §8](.kiro/specs/ghostcities-builder/design.md) instead of drifting silently.

The browser layer (`app.js`, `effects.js`, `export.js`, the CSS) was written against Kiro's tasks 17–23
with another AI coding assistant, and the extra tests for it live next to Kiro's.

## Project layout

```
.kiro/            steering, spec (requirements / design / tasks), hooks, agent
src/              pure modules (unit-tested) + app.js / effects.js (browser only)
styles/           base, neighborhoods, widgets (inlined into exports) + app shell
test/             node --test suites
docs/             Kiro session logs
```

Made with 💀 by QuietStack Labs for Kiroween 2026.
