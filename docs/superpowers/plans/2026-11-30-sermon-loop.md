# Predigten im Vor- und Nachprogramm

**Goal:** Add an optional Predigten loop element using the supplied Firebase contract.

**Design approved:** User chose per-element selection of single-sermon and date-overview layouts and approved the proposed scope in chat. Reuse the native loop renderer and existing community Firebase app. No database writes or schema changes. No automatic insertion or countdown support.

**Architecture:** Shared pure public projection and Berlin calendar; native cached read-only subscription strips private details before IPC. A shared renderer subscription supplies previews/output. Per-element settings select layout, recent expected dates and duration. Public rows may contain title, speakers/photos, passage and multiple series progress labels. Missing/private dates expose only the generic notice. Missing optional fields produce no empty labels.

**Tasks:**
- [x] Tests first: publication gates, malformed dates, Berlin 13:30/Sundays/Christmas, duplicate dates, newest badge, series progress and privacy.
- [x] Implement shared projection and boundary calculation; cached native subscriptions and renderer bridge with explicit error/loading states.
- [x] Integrate loop placement/catalog/store/snapshots and per-element designer; two responsive layouts, predictable live/preview rotation, no added ticker.
- [x] Verify unit/integration tests, TypeScript/build and browser layouts; review privacy and resource cleanup. Publication is not requested in this turn.

**Verification:** 362 files / 1,512 unit tests passed; full desktop build passed; real Chromium verified both layouts, shortened output, rotation, privacy placeholders and errors. Read-only live checks returned HTTP 200 for both paths and six public entries among the last twelve expected dates. Live compatibility includes zero expiry/publication sentinels and structured bibleData references. No Firebase writes.

**Review focus:** Expiry and future publication while displayed; DST/host timezone independence; invalid/restricted records; multiple speakers/series and long text; independently saved per-element settings and synchronized previews.
