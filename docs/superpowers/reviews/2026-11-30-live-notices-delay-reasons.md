# 0.99.24 pre-publication review

Reviewed the final diff against the user-approved scope. No programming/review delegation was used.

- Real ON-AIR post-program entry converges on the canonical notice, including a notice as the first physical start packet. Requested targets resume after protection. Test sessions remain navigable; OFF AIR clears deferred targets and the session epoch. Actual longer notice minima extend protection.
- Background music remains independent from notice protection. Stable random presentation identifiers determine a persistent blue/green header without a user setting.
- Announcement rotation compares stable IDs across elements; preview forks cannot consume the live sequence. Neutral full-width dividers, larger typography, day/night weather effects and both ticker edges were reviewed in rendered output.
- Delay catalogs use a fixed, bounded native HTTPS loader and a validated bundled/last-good fallback. Effective dates/times and six bilingual reason strings use one event patch. Explicit clearing also removes existing legacy reason members; unknown event fields and planned times are preserved.
- Related element entries are consolidated without removing persisted item types, changing saved timing or taking an edited slide live.
- MAIN replacement controls and output diagnostics are absent from the workspace. Existing output routing, emergency actions, backend compatibility and telemetry remain available.

Validation: 354 test files / 1,464 tests passed with two workers; final TypeScript/desktop build passed; legacy Windows release guards through v74 and v75/v83/v84/v85/v86 passed; 31-region inventory and documentation gates passed. Browser fixtures verified full-width mixed output, retained media, day/night/rain/snow, the combined insertion form, and a delay form fitting 1000×1000 and 500×600 windows. The actual public reason catalog returned 114 active entries.

No production Firebase writes, physical ON-AIR output, audible playback or installer execution were used in verification. Normal publication and public asset verification follow in GitHub Actions; build-time chunk-size advisories remain unchanged.
