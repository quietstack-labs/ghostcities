---
inclusion: always
---

# GhostCities — Product Steering

## Purpose
GhostCities is a static web app that resurrects the aesthetic of GeoCities (shut down 2009) using modern AI. Built for Kiroween 2026, category: Resurrection. Users describe a webpage in one sentence and get a fully-formed, era-authentic GeoCities-style page generated for them.

## Target Users
Anyone nostalgic for the late-1990s personal web, or curious what their idea would have looked like as a GeoCities page. No sign-up, no account, no backend.

## Core User Value
1. **Generate** — type one sentence, get an entire themed GeoCities page with AI-written copy.
2. **Customise** — toggle widgets (guestbook, hit counter, webring, marquee, blink, chiptune), pick a neighborhood theme, edit text inline.
3. **Share** — encoded URL hash lets anyone view the same page without a server.
4. **Export** — download a single self-contained `.html` file that works offline forever.

## Neighborhoods (Themes)
- CryptValley
- HauntedHollywood
- Area51-Graveyard
- SunsetCemetery
- WitchesHeartland

## Page Sections (Generated)
- Title and welcome banner
- Under-construction animated banner
- About Me
- Favourite Links (list of URLs)
- Guestbook (localStorage, per page ID)
- Hit counter (odometer-style digits, localStorage)
- Webring footer (prev / home / next navigation)
- Marquee text
- Blink revival (CSS animation, since `<blink>` is dead)
- Starfield or tiled background
- Cursor trail
- MIDI-like chiptune (WebAudio, muted by default, opt-in)

## AI Strategy
Use Chrome built-in Prompt API (`window.LanguageModel`) when available to generate copy as structured JSON. Fall back to a deterministic seeded offline generator so the same prompt always produces the same page. No paid API, no network calls for generation.

## Constraints
- No backend, no build step, no bundler.
- Deployable to GitHub Pages as-is.
- All persistent state in `localStorage` (guestbook entries, hit counts).
- Accessibility: `prefers-reduced-motion` disables blink, marquee, and cursor trail; a contrast-safe theme variant is available.
- No XSS: all AI output and user text must be escaped before insertion into the DOM.
