# PGB Losungs-API loop element

**Goal:** Add the approved optional Losung element for pre/post loops, using the fixed PGB Worker and no Firebase.

**Approved design:** Per-element daily, monthly, annual, random or all-current mode; duration; optional explicit annual year; random exclude-day option. Actual content type determines the visitor heading. Optional translation and daily teaching text are shown without empty rows. No source, source URL, cache/status/error text on visitor slides. Invalid/expired entries are skipped; no stale daily fallback. Normal source updates must not replace a currently committed random verse in just one output.

**Architecture:** Extend the existing external-loop request/snapshot/adapter pipeline to inherit native bounded fetching, availability filtering, minimum duration, atomic takes and identical MAIN/mirror snapshots. A shared module projects the API into a strict visitor-only contract and checks Berlin period boundaries. One native request per settings key is shared; native snapshots refresh regularly and at midnight. Renderer also hides expired entries at the date boundary. No database or Worker edits and no new dependencies.

**Tasks:**
- [x] Tests first: API shapes, actual type inference, optional teaching/translation, period validation including DST/manual year/random/all-current, strict request/snapshot boundaries.
- [x] Native fixed-host adapter, cancellation/deduplication/failed-fetch skip; external controller/model integration and boundary handling.
- [x] Optional catalog/placement and per-element designer; responsive verse/teaching view, no public diagnostics or source footer.
- [x] Freeze implementation, run full unit suite/build/real browser and read-only API checks, review/commit locally.

**Live API observations:** daily includes `datum`; monthly includes `jahr`/`monat`; annual may omit `typ`; all-current wraps `tageslosung`/`monatsspruch`/`jahreslosung`. Source fields are discarded from visitor payloads. Worker data is not edited.

**Publication authorization, 2026-12-04:** User explicitly requested continuation and publication. This supersedes the earlier implementation-only boundary. Release 0.99.26 includes this element and the already committed sermon element. On the fresh live check the daily endpoint returned HTTP 503; the intended unavailable/skip behavior is retained. The API's upstream monthly text/reference split is documented in release limitations; no remote Worker or verse was silently edited.
