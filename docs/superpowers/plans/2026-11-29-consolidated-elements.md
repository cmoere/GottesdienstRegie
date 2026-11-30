# Consolidated Elements Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans; implement directly without delegation.

**Goal:** Remove duplicate event/time choices while keeping all existing documents usable.

**Architecture:** Filter catalog and real add popup together; keep search aliases. Add a focused TimeElementDialog and insertion helper using existing store/renderers. Extend the shared EventSlideDesigner with a day scope forwarded to element metadata, and filter shared event data before layout preparation.

**Tech Stack:** React, TypeScript, Zustand, Vitest, existing CSS.

**Spec:** docs/superpowers/plans/2026-11-29-consolidated-elements-design.md

## Global Constraints

No automatic document migration, backend-type removal or live takeover. The subsequent explicit user request authorizes normal publication as 0.99.24. Preserve old timers/countdowns and event IDs. Date scope follows Europe/Berlin and the prepared take time. Disabled controls must not mutate data.

## Review Focus

- Search for removed labels still finds the unified entry.
- Cancelling time creation leaves the presentation untouched.
- Timer duration uses milliseconds for plannedDuration and seconds for timing metadata.
- Today filtering handles a UTC/Berlin midnight boundary and is stable across outputs.
- Existing nextEvents/today items expose the same settings without changing authored content or live state.

## Tasks

- [x] Add failing catalog, time insertion, popup and event scope regressions.
- [x] Implement shared entries/search aliases, compact time form and context-aware insertion.
- [x] Add event scope setting and shared rendering/hydration support for old today items.
- [x] Verify focused behavior, browser layout, type/build and regional coverage; include in the authorized 0.99.24 release.
