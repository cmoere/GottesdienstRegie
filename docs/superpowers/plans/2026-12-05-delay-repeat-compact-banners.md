# Delay repeat, event selection and compact banners

Implement inline in the existing isolated worktree. The user's explicit specification is sufficient: repeat the current bilingual delayed-service announcement every180 seconds while eligible, keep live event delay synchronization, show only current/future events, replace “Please bear with us”, and reserve only needed banner height with a slightly larger delay info icon.

- [x] Reproduce repeat suppression and past-event selection with tests. Exercise real controller→event command→bridge minute updates, failure/retry and live-return guards without production database writes.
- [x] Update DelayAnnouncementGate with a180-second repeat deadline; changes still settle for2 seconds, minute echoes do not trigger immediate repeats, busy playback is not interrupted, OFF AIR/service start stop repeats.
- [x] Filter event selection by effective end/start using the existing EventService, including overnight/current and delayed events; refresh while picker is open. Retain linked past event details separately.
- [x] Use “Thank you for your patience.” for the English waiting notice and special technical preset. Measure the live delay text's natural height with a bounded long-text scroll area; compact the single-line ribbon and update all offsets together.
- [x] Run focused tests, browser layout smoke, production build and31-region gate. Review actual Firebase adapter path/field patch without altering live records. Commit locally; publication not requested in this turn.
