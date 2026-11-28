---
inclusion: always
---

# GhostCities — Tech Steering

## Language & Modules
- Vanilla JavaScript, ES2022+ (top-level await, `structuredClone`, `Object.hasOwn`).
- ES modules throughout (`type="module"` in HTML, `.js` extensions on all imports).
- No TypeScript, no transpiler, no bundler, no build step.

## Browser Target
- Modern evergreen browsers (Chrome 130+, Firefox 128+, Safari 17+).
- Chrome Prompt API (`window.LanguageModel`) used when available; not required.
- WebAudio API for chiptune.
- `CompressionStream` / `DecompressionStream` for URL hash encoding.

## Deployment
- GitHub Pages: push `main`, serve from repo root or `/docs`.
- All paths are relative; no server-side routing required.
- A single `index.html` is the only entry point.

## Testing
- `node --test` (Node.js built-in test runner, v22+).
- Test files: `test/*.test.js`.
- Pure logic modules only (no DOM, no browser APIs in tested code).
- Assertions via `node:assert/strict`.
- Run all tests: `node --test 'test/*.test.js'`
- Tests must pass before any PR is merged.

## Code Style
- 2-space indentation, single quotes, semicolons.
- JSDoc `@param` / `@returns` on every exported function.
- No `var`; prefer `const`, use `let` only when reassignment is needed.
- Errors thrown as `Error` subclasses with descriptive messages.

## Dependencies
- Zero runtime dependencies.
- Zero dev dependencies (node --test needs nothing extra).

## Security Defaults
- All user/AI-supplied strings run through an escape function before DOM insertion.
- URLs in generated links validated against an allow-list of schemes (`https:`, `http:`).
- `localStorage` keys namespaced with `ghostcities:`.
- No `innerHTML` with unescaped content anywhere in the codebase.

## Performance Budget
- First Contentful Paint < 2 s on a mid-range device on 4G.
- Total page weight (excluding user-picked background tile) < 100 KB uncompressed.
