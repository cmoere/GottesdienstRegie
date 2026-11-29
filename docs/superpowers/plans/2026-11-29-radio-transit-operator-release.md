# Radio, operator typography and live timing — implementation plan

> Execute inline; programming is not delegated.

Goal: release 0.99.22 with the pending Screenquiz/bug fixes plus the requested radio controls, responsive audio editor, seventh transit design, live progress ring and normal operator capitalization.

Design: reuse the existing audio engine, transit payload and live scheduler. Radio-only assignments hide shuffle; active radio playback hides duration and track navigation. Mixed/file playlists retain their useful controls. The audio editor wraps action buttons and uses bounded, responsive input rows. A selectable amber dot-matrix transit design uses locally rendered pixel glyphs, with identical departure data, messages and timing. A compact progress ring subscribes to the deadline actually scheduled by the existing live engine; paused/manual/off-air states do not invent an advancing countdown. Operator text casing is applied to registered templates before inserting values, across desktop, native dialogs and web monitor controls. MAIN/ON AIR/PDF and other technical abbreviations remain recognizable; authored visitor content and original Screenquiz code are preserved.

- [x] Add failing radio-control, typography, scheduler/ring and transit selection tests.
- [x] Implement radio-aware controls and remove audio-editor horizontal overflow.
- [x] Add dot-matrix transit display and designer option without changing the worker.
- [x] Publish actual scheduled live deadlines to the small MAIN progress ring.
- [x] Apply operator-only casing to shared UI/native resolvers and built-in section labels; remove forced uppercase operator styles.
- [x] Verify narrow/wide light/dark layouts, pixel output and timers in a browser.
- [x] Prepare normal 0.99.22 release notes, RSS and all regional documentation additions.
- [ ] Run full unit tests, build and release/regional checks; commit and publish through the existing pipeline.
- [ ] Confirm public Latest release, update manifests, release assets and website/RSS.

Pre-publication verification: 345 test files / 1,426 tests pass; desktop build passes; v84/85/86 gates pass; browser checks at 320/768/1920 pixels in light/dark modes show no audio-editor horizontal overflow. LED dot-matrix, normal control captions and the small scheduled progress ring were checked visually. Release publication and public availability are tracked by the existing CI workflow and an independent public metadata/download probe.
