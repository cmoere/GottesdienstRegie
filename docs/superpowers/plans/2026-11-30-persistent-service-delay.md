# Persistent visitor delay notice implementation plan

> Execute inline using the existing checkout and executing-plans workflow; no programming delegation.

**Goal:** Show a permanent, quiet MAIN notice when a real ON-AIR service is delayed, keeping the normal pre-program/countdown and ticker running.
**Approved design:** User chose the persistent notice over an inserted slide. Known later time: “Unser Gottesdienst beginnt voraussichtlich um 10:45 Uhr.” Unknown later time after the original planned start: “Unser Gottesdienst beginnt etwas später. Bitte haben Sie noch einen Moment Geduld.” Show a selected public reason underneath. Hide on first actually committed service content, OFF AIR, test operation, post-program and emergency quick screens. A later manual return to pre-program must not re-arm the notice. Returning from an overdue countdown to pre-program must not immediately auto-start the service again.
**Architecture:** A validated, public-only independent output layer mirrors into MAIN and both previews without resending slides or restarting media/ticker clocks. A small controller derives original/effective time and reason from the existing event service, listens to actual committed output, and keeps an ephemeral service-session latch and explicit overdue return hold. One shared clock renders the due boundary on each display. Existing fixed-format media keep their proportions as the composition reserves space.
**Tech stack:** TypeScript, React, Zustand, existing Electron output-state IPC, Vitest and headless browser fixtures.

## Global constraints
- Preserve the Firebase schema and planned event times; no automatic event writes or spoken announcements.
- Real ON AIR only. Never guess a future start. Do not reset live media, slideshow clocks, ticker phases or output takes when the notice changes.
- MAIN only, including its mirrors. Weather warnings, section strips, bottom/top tickers and emergency overlays remain independent.
- Preserve the user-owned untracked startup diagnostic. No release version change is part of this implementation.

## Review focus
- Original versus effective time, dates crossing midnight, missing/cancelled linked events and stale event echo after an acknowledged local time change.
- Requested service take versus actually committed output; only the latter closes the notice permanently for the current session.
- An overdue warmup/countdown return stays in the pre-loop; a new start time permits normal automatic scheduling again.
- Initial replay, OFF AIR/reset, role isolation and changed-layer detection must not remount playing media.
- Notice text and optional reason remain readable alongside every reserved strip on small previews and full output.

## Tasks
- [x] Add failing domain, scheduling/session, output layer and mounted-content regressions.
- [x] Implement validated delay snapshot/time/text helpers and the persistent session controller.
- [x] Add independent IPC/output-state delivery and MAIN/preview composition with reserved space and emergency behavior.
- [x] Verify focused tests, browser day/late/boundary/small-layout scenes, TypeScript/build and regional inventory; run the complete suite and appropriate release regressions.

## Execution ledger
- Ruling: Returning to pre-program holds automatic start only when the current expected start is already due; an early return retains normal scheduling. A newly confirmed future start re-enables the schedule.
- Ruling: A countdown placed inside the service section still counts as pre-service, until actual non-countdown service content commits. Otherwise that valid authoring arrangement would hide the notice too early.
- Ruling: Standard reasons are displayed in a quiet second line. Oversized custom reasons use a single-line ellipsis with the full reason available in the title/accessibility text, keeping a persistent notice compact without covering slide content.
- Presentation pointer/selection edits do not trigger catalog cloning, event-map construction or native delay transmissions; only relevant session/time/context/data changes do.

- Ruling: An already running countdown must not start service before a confirmed postponed start. Its completion returns to pre-program and suppresses an immediate warmup re-entry until that new deadline, while an explicit manual service take remains available. An older optional countdown badge is hidden while the delay notice is visible to avoid conflicting times.

- User correction: System-authored delay notices exclusively use the formal Sie address. Reasons are displayed verbatim, without any automatically prepended “Grund:”. Existing event/catalog text is not rewritten.

## Normal release 0.99.25
The user explicitly requested publication after the implementation and formal-address correction. Publish the reviewed feature as a normal update; verify all platform artifacts, Latest, updater manifests and RSS. This supersedes the earlier implementation-only publication boundary.
