# Quiz duration and transit matrix update

User explicitly requests continuation and normal publication, including pending adaptive-output improvements. Original hosted Screenquiz stays unmodified. The reviewed live JS schedules showAnswer after 17s and the next question 13s later: one complete round is 30s. Use that shared duration for newly inserted elements and invalid/missing defaults; preserve stored durations, offer a 30s suggestion action. Update timing explanation in all existing language/region resources without changing original quiz.

Matrix design uses amber circular LED glyphs on a near-black panel, restrained cyan printed column captions, no route badges, aligned line/destination/departure columns and matching traffic messages. Existing schedules, paging, platform switches, realtime distinctions, cancellations, accessibility and six other designs remain intact. Native SVG paths render real 5x7 round-dot glyphs instead of masking ordinary fonts; unknown Unicode characters remain legible via a safe text fallback. No worker modifications.

- [x] Regression tests and implementation for quiz defaults/suggestion.
- [x] Dot glyph component and matrix styling; behavioral and visual checks.
- [x] Professional 0.99.23 release notes, resources and regional review.
- [ ] Full tests/build/release gates, normal release, public updater verification.

Local verification: 348 test files / 1434 tests passed; desktop production build passed; original duration verified against the current hosted screenquiz.js (17s + 13s). Existing Windows guards through v74 and v75/v83/v84/v85 passed. Final v86 and publication checks remain to be recorded after completion. No physical output device or installer was exercised.
