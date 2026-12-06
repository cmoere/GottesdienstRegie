# Live media, delay reasons and native quiz review

## Changes and causes

The media window previously ran the primary App startup effect before returning its own component. This invoked shared-device authentication restoration and presentation/session startup. A shared-device initial auth restore deletes the stored session; the control window's next active-session check consequently logged out. Media windows now bypass primary startup, and auxiliary auth-restore senders cannot enter the destructive shared-device branch. Only the control window's main frame may stop presentation output. Countdown selection additionally requires the media main frame, forwards the complete reused-window context, resets obsolete picker state, reports failures and refuses a missing explicit target. Insertion preserves the current live item, slide, transition revision and ON AIR.

The ON-AIR reminder uses a sandboxed modal Electron child window without frame/close controls, Escape dismissal, arbitrary navigation or renderer privileges. Two escaped/localized explicit form actions resolve to dismiss or the existing regular ON-AIR action; the latter retains preflight. Cancellation closes stale windows when eligibility changes. StrictMode cleanup does not consume an unacknowledged reminder. A browser fallback retains two choices when the desktop bridge is unavailable.

Reason-only saving now writes canonical flat delay-reason fields and clears only existing legacy reason members. It never writes effective dates/times, calls the parent scheduling callback or marks unrelated presentation edits saved. Explicit time edits remain separate. Positive delays are rounded upward to five-minute increments relative to the unchanged planned start, with the original duration preserved. Firebase echoes preserve a deliberate deferred pre-program state. A manual overdue return uses the original planned deadline; an automatic return after an early/postponed countdown preserves the intended later start. The latter is explicitly identified by the internal navigation call.

The visitor event projection now carries cancellation, effective/planned times, delay reason and location change into every event-slide design. Cancelled upcoming/current public appointments remain visible with a cancellation label while the event-link selector still excludes them. Hidden/trashed/invalid appointments remain excluded. Table status text has its own legible line and horizontal scrolling; minimum duration includes long status text.

Screenquiz is a native slide, with no iframe, remote quiz page or injected Firebase scripts. A fixed read-only quiz endpoint supplies bounded plain-text records. The operator polls once per catalogue, captures an immutable deck and shared start clock for each take, and sends those same values to MAIN and preview. Mid-round catalogue updates do not replace the live question; a new take gets the current deck. Countdown quick views also receive one shared take. Question/highlight/answer timing remains 17 seconds plus 13 seconds. Other slide takes do not serialize the quiz catalogue.

Social slides default to “Folge uns”; only the exact old default is migrated, preserving custom headings. A per-element icon checkbox defaults on and preserves explicit false through save/import and rendering. QR destinations, placement restrictions and authored overlays remain unchanged.

## Verification

- Regression-first runs reproduced missing reason-only persistence, exact-minute writes and lost event-status projection. The existing native countdown insertion already preserved live store state; the media startup/session path was isolated separately.
- Full suite: 393 files / 1684 tests; 1678 passed and six assertions failed during the intermediate run. Two involved the repaired countdown scheduling path and reminder StrictMode fixture. Three regional assertions saw new JSON keys alongside modules cached before the resource update. One older arrival-countdown fixture depended on the actual time of day; it now explicitly runs at the intended service deadline. Assertions/timeouts were not weakened.
- Final stable targeted run: **22 files / 109 tests passed**, including all six previously failing assertions, the additional immutable quiz-delivery tests, reason-only saving, five-minute bridge synchronization, manual/automatic returns, PowerPoint live regression, countdown browser selection and regional resources.
- Production TypeScript/Vite/Electron/runtime build succeeds; 31 regional assets copied. Existing large-chunk warnings are advisory. Complete 31-region gate passes with no source entries awaiting review.
- Actual root-App media-window browser smoke: zero authentication restores, presentation loads or OFF-AIR calls; countdown request received, a rejected request reported, and context reuse reset the picker; no page errors.
- Native quiz/event/social browser smoke: eight scenes at 1920/960 widths, no iframe or page errors. Images inspected. Separate social layout checks cover 1/6/12 links, long labels and ticker containment in six scenes, with no page errors.
- Toolbar delay smoke: two widths and two real command-path writes, 10:35/12:05 then 10:40/12:10, preserving the planned fields; no page errors.
- Actual Electron reminder smoke, using a separate test profile and keeping every window hidden: both HTML form actions resolve correctly, and the window is not closable. The installed operator app was not restarted.
- Read-only live quiz schema check: HTTP 200, three sampled records, all three valid; only field names/counts recorded, no question content logged. No production event record was written and no physical sound/output was exercised.
- Evidence: ignored `work/live-media-delay-review/`; reproducible browser/native scripts under `tests/smoke/`. `git diff --check` passes.

## Delivery state

This is a local implementation atop the unpublished social/toolbar commit. Package version and public update metadata remain 0.99.30. No release, installer publication, tag or push was requested in this task. The pre-existing untracked `tests/smoke/startup-diagnostic.cjs` remains untouched and excluded.
