# Bilingual announcements and MAIN selection

User-approved scope: retain revised escape-route text; expose manual special announcements in MAIN quick actions; always speak German followed by English for every announcement path. Implement inline in the existing isolated worktree; retain prior startup/flow commits; publication is now explicitly authorized by the subsequent user request as normal update0.99.29.

- [x] Add failing lifecycle tests for DE then EN with one gong, continuous ducking, cancellation between languages, missing translation and source invalidation. Test a MAIN selector popup that does not alter MAIN output or autoplay.
- [x] Add explicit English speech content to presets, probe and delay rows; support optional local authored English text and local worker translation for missing English. Never mutate the Firebase schema, send announcement text to remote translators, or silently fall back to German-only playback.
- [x] Route native EN synthesis to packaged English male/female models using the existing persisted gender choice. Validate language at the trusted native boundary, skip German text preparation for English, pin resource hashes and retain upstream model notices.
- [x] Add popup selection/preview/play/stop beside MAIN quick screens, preserve underlying slide, focus/escape/close behavior and active manual speech. Make settings previews show DE/EN order and retain custom text editing.
- [x] Run focused integration and actual offline synthesis/worker checks, browser modal checks, localization inventory/31-pack gate, typecheck/build and relevant regression suite. Review/commit locally, leaving unrelated startup-diagnostic.cjs untouched.

- [ ] Publish normal update0.99.29, observe the cross-platform workflows and verify public release assets, updater manifests and release notes/RSS.
