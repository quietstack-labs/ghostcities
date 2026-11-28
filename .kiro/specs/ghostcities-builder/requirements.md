# Requirements — GhostCities Builder

## Overview
User stories covering every feature in the product brief. Acceptance criteria use strict EARS notation: **WHEN** (event-driven), **IF** (optional feature), or **WHILE** (continuous) followed by **THE SYSTEM SHALL**.

---

## 1. Neighborhood Selection

**As a user, I want to pick a haunted neighborhood theme so my page has a distinct visual identity.**

### Acceptance Criteria

1.1. WHEN the app loads, THE SYSTEM SHALL display a neighborhood picker offering exactly these options: CryptValley, HauntedHollywood, Area51-Graveyard, SunsetCemetery, WitchesHeartland.

1.2. WHEN the user selects a neighborhood, THE SYSTEM SHALL apply the corresponding CSS theme to the preview immediately without a page reload.

1.3. WHEN no neighborhood has been selected, THE SYSTEM SHALL default to CryptValley.

---

## 2. Page Description Input

**As a user, I want to type a one-line description so the AI knows what my page is about.**

### Acceptance Criteria

2.1. WHEN the user submits a description of 1–280 characters, THE SYSTEM SHALL accept it and proceed to generation.

2.2. WHEN the user submits an empty description, THE SYSTEM SHALL display a validation error and SHALL NOT begin generation.

2.3. WHEN the user submits a description longer than 280 characters, THE SYSTEM SHALL display a validation error and SHALL NOT begin generation.

---

## 3. AI-Powered Page Generation (Chrome Prompt API)

**As a user, I want AI to write authentic GeoCities-era copy for my page.**

### Acceptance Criteria

3.1. WHEN the user triggers generation and `window.LanguageModel` is available, THE SYSTEM SHALL call the Chrome Prompt API with a structured prompt requesting JSON output matching the PageModel schema.

3.2. WHEN the Chrome Prompt API returns a response, THE SYSTEM SHALL validate and sanitise the JSON before using it to render the page.

3.3. WHEN the Chrome Prompt API returns malformed JSON or a schema-invalid response, THE SYSTEM SHALL fall back to the deterministic offline generator and SHALL display a non-blocking notice that AI was unavailable.

3.4. WHEN the Chrome Prompt API throws or rejects, THE SYSTEM SHALL fall back to the deterministic offline generator without surfacing a raw error to the user.

---

## 4. Deterministic Offline Generation

**As a user, I want the same description to always produce the same page when AI is unavailable, so sharing a link is predictable.**

### Acceptance Criteria

4.1. WHEN the Chrome Prompt API is unavailable and the user triggers generation, THE SYSTEM SHALL use the seeded offline generator.

4.2. WHEN the offline generator is called with the same description and neighborhood, THE SYSTEM SHALL produce byte-for-byte identical PageModel output on every invocation.

4.3. WHEN the offline generator derives its seed, THE SYSTEM SHALL derive it solely from the description string and neighborhood name, using no external entropy.

---

## 5. Generated Page Sections

**As a user, I want a complete GeoCities-style page with all canonical sections.**

### Acceptance Criteria

5.1. WHEN a page is generated, THE SYSTEM SHALL include a page title.

5.2. WHEN a page is generated, THE SYSTEM SHALL include a welcome banner with greeting text.

5.3. WHEN a page is generated, THE SYSTEM SHALL include an under-construction animated banner.

5.4. WHEN a page is generated, THE SYSTEM SHALL include an "About Me" section with body text.

5.5. WHEN a page is generated, THE SYSTEM SHALL include a Favourite Links list containing at least three entries, each with a label and a URL.

5.6. WHEN a page is generated, THE SYSTEM SHALL include a Guestbook section backed by localStorage.

5.7. WHEN a page is generated, THE SYSTEM SHALL include a hit counter displaying the visit count in odometer-digit style.

5.8. WHEN a page is generated, THE SYSTEM SHALL include a Webring footer with prev, home, and next navigation links.

5.9. WHEN a page is generated, THE SYSTEM SHALL include a marquee element displaying scrolling text.

5.10. WHEN a page is generated, THE SYSTEM SHALL include a blink-revival effect implemented as a CSS animation (not the deprecated `<blink>` element).

5.11. WHEN a page is generated, THE SYSTEM SHALL apply a starfield or tiled background appropriate to the selected neighborhood.

---

## 6. Visual Effects

**As a user, I want immersive 1990s visual effects so the page feels authentic.**

### Acceptance Criteria

6.1. WHEN the page preview is active, THE SYSTEM SHALL render a cursor trail that follows the pointer within the preview area.

6.2. WHEN the user opts in to the chiptune, THE SYSTEM SHALL play a MIDI-like melody synthesised via the WebAudio API.

6.3. WHEN the chiptune player initialises, THE SYSTEM SHALL start in a muted state and SHALL require an explicit user action to unmute.

6.4. IF the user's device reports `prefers-reduced-motion: reduce`, THE SYSTEM SHALL disable blink, marquee animation, and cursor trail without requiring any user action.

---

## 7. Visual Editor

**As a user, I want to toggle widgets and edit copy inline so I can personalise the generated page.**

### Acceptance Criteria

7.1. WHEN the editor panel is open, THE SYSTEM SHALL provide a toggle for each widget: guestbook, hit counter, webring, marquee, blink, chiptune.

7.2. WHEN the user toggles a widget off, THE SYSTEM SHALL hide that widget in the preview immediately.

7.3. WHEN the user toggles a widget on after it was off, THE SYSTEM SHALL show that widget in the preview immediately.

7.4. WHEN the user clicks on any text section in the preview, THE SYSTEM SHALL make that text editable in place.

7.5. WHEN the user finishes inline editing a text field, THE SYSTEM SHALL update the PageModel to reflect the change.

7.6. WHEN the user changes the neighborhood picker while a page is loaded, THE SYSTEM SHALL re-apply the new theme without regenerating copy.

7.7. WHEN the user clicks Regenerate, THE SYSTEM SHALL run the generation pipeline again with the current description and neighborhood, replacing the existing PageModel.

---

## 8. Share via URL Hash

**As a user, I want to share my page via a URL so others can view it without a backend.**

### Acceptance Criteria

8.1. WHEN the user clicks Share, THE SYSTEM SHALL encode the current PageModel as a compressed, base64url-encoded string and write it to the URL hash (`window.location.hash`).

8.2. WHEN the app loads with a non-empty URL hash, THE SYSTEM SHALL decode and decompress the hash, validate it as a PageModel, and render the page directly, skipping the builder step.

8.3. WHEN the URL hash contains data that fails PageModel validation, THE SYSTEM SHALL display an error message and fall back to the empty builder state.

8.4. WHEN the user clicks Share, THE SYSTEM SHALL copy the full URL to the clipboard and display a confirmation message.

---

## 9. Export to Self-Contained HTML

**As a user, I want to download a single HTML file so my page works offline forever.**

### Acceptance Criteria

9.1. WHEN the user clicks Export, THE SYSTEM SHALL generate a single `.html` file with all CSS inlined and no external dependencies.

9.2. WHEN the exported file is opened in a browser with no network connection, THE SYSTEM SHALL render the page correctly, including all enabled widgets.

9.3. WHEN the exported file includes a marquee, THE SYSTEM SHALL implement it without the deprecated `<marquee>` element, using CSS animation instead (or use the `<marquee>` element only as a compatibility opt-in with a CSS fallback).

9.4. WHEN the user triggers Export, THE SYSTEM SHALL offer the file for download using a dynamically created `<a download>` link.

---

## 10. Hit Counter

**As a user, I want a hit counter that increments on each visit so my page feels lived-in.**

### Acceptance Criteria

10.1. WHEN the page preview loads, THE SYSTEM SHALL read the hit count from `localStorage` keyed by page ID, increment it by one, write it back, and display it.

10.2. WHEN the hit count is displayed, THE SYSTEM SHALL format each digit as a separate odometer-style element.

10.3. WHEN no prior count exists in `localStorage`, THE SYSTEM SHALL initialise the count to 1.

---

## 11. Guestbook

**As a user, I want a guestbook where visitors can leave messages.**

### Acceptance Criteria

11.1. WHEN the guestbook widget is enabled and a visitor submits an entry with a non-empty name and message, THE SYSTEM SHALL save the entry to `localStorage` and display it in the guestbook list.

11.2. WHEN the guestbook widget is enabled and a visitor submits an empty name or empty message, THE SYSTEM SHALL display a validation error and SHALL NOT save the entry.

11.3. WHEN the page loads with an existing guestbook in `localStorage`, THE SYSTEM SHALL display all previously saved entries.

11.4. WHEN a guestbook entry is saved, THE SYSTEM SHALL escape all user-supplied text before inserting it into the DOM.

---

## 12. Webring Navigation

**As a user, I want a webring footer so my page feels connected to a community.**

### Acceptance Criteria

12.1. WHEN a page is generated, THE SYSTEM SHALL include webring prev, home, and next links derived deterministically from the page ID.

12.2. WHEN the user clicks a webring link, THE SYSTEM SHALL navigate to the corresponding encoded URL hash representing another GhostCities page.

---

## 13. Accessibility

**As a user with accessibility needs, I want the app to respect my system preferences.**

### Acceptance Criteria

13.1. IF `prefers-reduced-motion: reduce` is active, THE SYSTEM SHALL suppress all CSS animations, marquee scroll, blink effect, and cursor trail on initial load.

13.2. WHEN a contrast-safe theme option is selected, THE SYSTEM SHALL apply colours that meet WCAG 2.1 AA contrast ratio (4.5:1 for normal text) in the preview.

13.3. WHEN any interactive control is rendered, THE SYSTEM SHALL ensure it is reachable by keyboard navigation and has an accessible label.

---

## 14. Security

**As a developer, I want all user and AI input sanitised so the app is free of XSS.**

### Acceptance Criteria

14.1. WHEN any user-supplied or AI-supplied string is inserted into the DOM, THE SYSTEM SHALL escape `&`, `<`, `>`, `"`, and `'` characters.

14.2. WHEN a URL in the Favourite Links list is rendered, THE SYSTEM SHALL reject any URL whose scheme is not `http:` or `https:`, replacing it with a safe placeholder.

14.3. WHEN the PageModel is deserialized from the URL hash, THE SYSTEM SHALL validate every field against the schema before use and reject the entire model if any field is invalid.

---

## 15. Unit Tests

**As a developer, I want pure logic fully covered by `node --test` so regressions are caught automatically.**

### Acceptance Criteria

15.1. WHEN `node --test 'test/*.test.js'` is run, THE SYSTEM SHALL execute tests for: seeded RNG, offline generator determinism, model validation/sanitisation, HTML renderer escaping, share hash encode/decode, hit counter formatting, and webring navigation logic.

15.2. WHEN any test fails, THE SYSTEM SHALL exit with a non-zero code and print a human-readable failure description.

15.3. WHEN all tests pass, THE SYSTEM SHALL exit with code 0.
