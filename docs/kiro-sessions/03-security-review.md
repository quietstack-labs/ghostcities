# Security Review — XSS Audit

**Date:** 2026-11-28  
**Scope:** `src/app.js`, `src/render.js`, `src/export.js`  
**Against:** Req 14.1–14.3, Req 11.4, Design §5.1–5.5

---

## Findings

| File | Line / Snippet | Risk | Verdict |
|---|---|---|---|
| `render.js` | 78–79: `const url = escHtml(String(l.url ?? '#'))` → `href="${url}"` | `escHtml` neutralises HTML metacharacters but passes `javascript:` unchanged. A `javascript:alert(1)` URL contains no characters that escaping touches; the `href` executes as JS. The sole guard is `model.sanitise()` upstream — `renderPage` has no independent scheme check, violating Req 14.2 and Design §5.2's requirement that renderPage itself must reject disallowed schemes. | **FIX** |
| `render.js` | 14–19: `escHtml` implementation | Escapes all five mandated characters (`& < > " '`) in the correct order (ampersand first). | OK |
| `render.js` | 48–50: `renderGuestbook` name/message/date | All three fields passed through `escHtml` before interpolation. Satisfies Req 11.4. | OK |
| `render.js` | 32: `renderCounter` digit spans | Digits are single characters from `formatCounter`; still passed through `escHtml`. | OK |
| `app.js` | 248: `els.preview.innerHTML = html` | `html` comes from `renderPage()`, which escapes every field. No raw user data reaches this assignment. | OK |
| `app.js` | 446: `box.innerHTML = renderGuestbook(readGuestbook(state.model.id))` | `renderGuestbook` escapes `name`, `message`, and `date`. Storage values are plain strings; `readGuestbook` already filters to `{name, message}` strings only. Satisfies Req 11.4. | OK |
| `app.js` | `startEdit` / `finish` callback | Reads editable content via `.textContent`, never `.innerHTML`. Written back through `sanitise()`. Satisfies Design §5.5. | OK |
| `app.js` | `showError` (h, p elements) | Both heading and paragraph set via `.textContent`. No HTML injection path. | OK |
| `app.js` | `toast`, `buildHoodPicker` | All DOM text written with `.textContent` or `createElement` + `.textContent`. | OK |
| `export.js` | 78: `<script>${RUNTIME}</script>` | `RUNTIME` is a hardcoded module-level string literal. It contains no user data and no `</script` substring (verified by grep). No script-injection risk. | OK |
| `export.js` | 64: `css.replace(/<\/style/gi, '<\\/style')` | Breaks any `</style>` sequence that could close the `<style>` block early. User CSS cannot escape the element. | OK |
| `export.js` | 72: `escHtml(String(model.title ?? ...))` in `<title>` | Title is escaped before insertion into the `<title>` element. | OK |
| `export.js` | 65: `escHtml(String(model.neighborhood ?? ''))` in `data-neighborhood` | Attribute value properly escaped. | OK |
| `export.js` | RUNTIME lines 10–54: counter and guestbook DOM writes | All writes use `document.createElement` + `.textContent` or `.appendChild`. No `innerHTML` with user data. Satisfies Req 11.4 for the exported file. | OK |

---

## FIX — `render.js` line 78: href scheme not validated

**Requirement:** 14.2 — render must reject URLs whose scheme is not `http:` or `https:`.  
**Design:** §5.2 — `isAllowedUrl` check must precede any `href` emission.

**Current code (render.js, line 76–79):**
```js
m.links.map((link) => {
  const l = /** @type {Record<string, unknown>} */ (link);
  const label = escHtml(String(l.label ?? ''));
  const url = escHtml(String(l.url ?? '#'));
  return `<li><a href="${url}">${label}</a></li>`;
})
```

`escHtml` has no effect on `javascript:alert(1)` — none of those characters need escaping, so the href is emitted verbatim.

**Patch:**

Add a local scheme guard directly in `renderPage`, making the renderer self-defending regardless of whether the caller ran `model.sanitise()`:

```js
// render.js — add above renderPage, or inline where used
function safeUrl(raw) {
  const s = String(raw ?? '#');
  try {
    const { protocol } = new URL(s);
    return protocol === 'http:' || protocol === 'https:' ? s : '#blocked';
  } catch {
    return '#blocked';
  }
}

// Inside renderPage, replace line 78:
// Before:
const url = escHtml(String(l.url ?? '#'));
// After:
const url = escHtml(safeUrl(l.url));
```

This matches the identical logic already in `model.js:36–40` (`isAllowedUrl`). Alternatively, import and re-use that helper if the module boundary permits — but `render.js` currently only imports from `counter.js` and `webring.js`, so a local copy keeps the dependency graph clean.

---

## Summary

One issue requires a fix. All other `innerHTML` assignments are safe because they consume output from `renderPage` or `renderGuestbook`, both of which apply `escHtml` to every interpolated value. The exported file's runtime script is entirely DOM-API-based and handles guestbook entries safely. The URL scheme gap in `render.js` is currently mitigated by `model.sanitise()` in every caller, but `renderPage` must not rely on its caller for security properties it is responsible for (Req 14.2, Design §5.2).

---

**Resolution:** patch applied as suggested (`safeUrl` in `src/render.js`), with regression tests in `test/render.test.js`.
