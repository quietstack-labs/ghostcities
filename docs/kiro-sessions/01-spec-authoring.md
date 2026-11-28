# Session 01: spec + steering authoring (Kiro CLI 3.6.2)

Command (run from the repo root, signed in with a free-tier Builder ID):

```
kiro-cli chat --no-interactive --trust-tools=fs_read,fs_write --trust-workspace "<prompt>"
```

Prompt summary: "Read BRIEF.md. Acting as Kiro in spec-driven mode, create .kiro/steering/{product,tech,structure}.md
(inclusion: always), .kiro/specs/ghostcities-builder/requirements.md (EARS acceptance criteria covering every
bullet of the brief), design.md (architecture, PageModel schema, module signatures, AI prompt + JSON schema,
security, error handling, testing strategy) and tasks.md (checklist with _Requirements_ references)."

Kiro's closing summary (verbatim excerpt):

> 15 requirement groups, 56 acceptance criteria in strict EARS format (WHEN/IF/WHILE … THE SYSTEM SHALL …),
> covering every brief bullet · 26 `- [ ]` tasks across 7 phases (scaffold → pure modules+tests → AI → styles →
> browser/editor → accessibility → deployment); every task has sub-bullets; tests are co-located with each module.

The files Kiro wrote are committed unchanged, except for the checkbox ticks in tasks.md and the
"Implementation notes" section appended to design.md.
