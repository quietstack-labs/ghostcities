# GhostCities — product brief (input to Kiro)

Kiroween 2026, category: Resurrection. Bring GeoCities (shut down 2009) back to life with modern AI.

- Static web app, no backend, no build step, deployable to GitHub Pages. Vanilla ES modules.
- User picks a "haunted neighborhood" (like GeoCities neighborhoods: Area51, Hollywood, SiliconValley...
  but spooky: CryptValley, HauntedHollywood, Area51-Graveyard, SunsetCemetery, WitchesHeartland).
- User types a one-line description ("my page about my cat who is a vampire"). A page is generated:
  title, welcome text, "about me", favorite links list, guestbook, hit counter, webring footer,
  under-construction banner, marquee, blink, starfield/tiled background, cursor trail, MIDI-like
  chiptune via WebAudio (opt-in, muted by default).
- AI: use Chrome built-in Prompt API (LanguageModel) when available to write the copy as JSON; else a
  deterministic seeded offline generator (same prompt => same page). Never a paid API.
- Visual editor: toggle widgets, pick neighborhood theme, regenerate, edit text inline.
- Export: download a single self-contained .html file that works offline (with a real <marquee> and a
  CSS-animation blink revival since <blink> is dead).
- Share: encode page model in URL hash (compressed, base64url) so anyone can view it.
- Guestbook + hit counter persist in localStorage (per page id).
- Accessibility: prefers-reduced-motion disables blink/marquee/cursor trail; contrast-safe theme option.
- Pure logic modules must be unit-tested with `node --test`: seeded RNG, offline generator, model
  validation/sanitisation of AI output, HTML renderer with escaping (no XSS from AI or user text),
  share-hash encode/decode, hit counter formatting (odometer digits), webring navigation.
