# Persistent service delay notice — pre-merge review

Reviewed inline against the user's choice of a permanent visitor notice, without programming/review delegation.

- Only a real ON-AIR session can publish the public layer. Actual committed output, rather than the requested target, determines pre-program eligibility and the first service-content latch. A service-section countdown does not prematurely latch service start. OFF AIR/document replacement clears runtime flags, and no session flags are persisted into presentations.
- Original event time, effective time and public reason stay separate. Local time changes acknowledged by the existing save flow remain visible while the old event echo is in flight; later event updates become authoritative. Missing/cancelled linked records are not converted into invented delay claims.
- A known later time is displayed explicitly. Unknown delay starts at the original deadline; once the revised deadline is also past, the message becomes generic instead of continuing to promise an elapsed time. Optional older countdown badges are suppressed while the delay notice is visible.
- Returning from an overdue countdown to pre-program holds automatic re-entry. A new future time permits normal scheduling. A countdown finishing before a confirmed postponed deadline returns to pre-program and cannot start the service early. Explicit operator takes and emergency actions stay available.
- A validated, public-only, owned-main-frame IPC channel changes only the notice layer. The native state replay and both actual MAIN preview compositions receive it. No live media packet, ticker phase, quick-screen state or authored slide is replaced by a reason/time change.
- Full-width fluid content and fixed 16:9 media retain their respective layout rules. The strip reserves its own space with top/bottom tickers, weather warnings and section info. Emergency quick screens hide it; quick countdowns retain it. Existing catalog reason sentences do not receive a duplicate reason prefix.

Validation:
- Complete suite: 358 files / 1,483 tests passed before the final pure reason-prefix refinement.
- Final focused run: 8 files / 48 tests passed, including the added complete-catalog-sentence rendering case.
- V74 countdown/output and V85 navigation/emergency/announcement/RSS guards passed (17 and 48 tests respectively).
- Final TypeScript/desktop build passed; regional source/documentation coverage passed for all 31 variants.
- Actual Chromium composition screenshots verified known/unknown times, catalog reasons, top ticker + weather + top info, compact preview, long custom reason, automatic deadline, emergency hiding, quick-countdown visibility and fluid width 1920. A generated live video continued playing through layer changes with the same DOM element.

No production database write, physical ON-AIR/audio output, installer execution, version increment, merge, push or publication is part of this feature work. The published release remains 0.99.24 until a new release is requested.
