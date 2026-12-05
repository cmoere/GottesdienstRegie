# Special-announcement gong and unexpected countdown targets

Implement inline in the existing worktree. The user supplied a one-tone WAV specifically for special announcements. Keep general/automatic/probe/delay chimes unchanged and preserve DE→EN playback. No live application output or user presentation is modified during investigation.

- [x] Reproduce stale automatic candidate lists selecting a deleted countdown, invalid goLive targets, and orphaned arrival content outside visible sections; all three fail before correction.
- [x] Add a failing audio integration check distinguishing the special and general gong paths.
- [x] Copy the supplied WAV byte-for-byte; route only manual special announcements to it.
- [x] Reconcile automatic candidates with current document state and placement rules, validate live targets centrally, and make arrival planning respect section eligibility. Preserve explicit MAIN quick screens.
- [x] Check shortcuts/modal interactions if evidence supports a further entry route. Run appropriate regression, build and localization checks; record remaining uncertainty about the exact reported screen.
