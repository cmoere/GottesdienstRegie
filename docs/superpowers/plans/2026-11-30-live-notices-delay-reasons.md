# Safer post-program flow and delay reasons — implementation plan

User scope: include pending consolidated menus and publish a normal update after completing these changes. Add thin content-side ticker borders, protect the first real ON-AIR post-program notice for at least 60 seconds on every entry, allow section music during it, keep one automatic blue/green color per presentation, prevent adjacent repeated message IDs across announcement elements, enlarge announcement type/divider, improve weather background motion, remove MAIN replacement and output-diagnostics controls, and select/persist the supplied bilingual delay reasons.

Design: all direct, automatic and remote takes converge on store.goLive; redirect entry into post to the canonical protected system slide before any content is committed. Test sessions keep their preview freedom; emergency overlays and OFF AIR remain available. The notice color derives from the random presentation ID, stays stable across sessions/restarts, and has no setting. Existing BackgroundAudioEngine section sync stays independent from notice protection. Message selection tracks the last stable message ID globally and copies it into preview forks. Weather graphics keep a shared elapsed phase and reduced-motion support. Delay reasons use a validated live catalog with bundled/last-good fallback and one atomic EventCommandService update containing strings directly under the selected event.

Tasks:
- [x] Add regression coverage for forced entry/60s protection, test mode, stable color, music independence and non-repeating messages.
- [x] Implement shared live-flow corrections and remove the two operator controls.
- [x] Adjust banner/divider/type sizes and deterministic day/night weather effects; verify actual browser layouts.
- [x] Implement reason catalog/model/picker and atomic bilingual event writes, including compatible reads and clearing stale reasons when delay is reset.
- [x] Register any new operator labels, prepare professional release metadata, run relevant/full tests and build/release gates.
- [ ] Publish normally and verify all platform packages, Latest, updater manifests and RSS.

No Firebase schema/rules changes, no automatic announcement transmission, no destructive migration of existing presentations. Existing monitor routing, audio engines, event/room services and emergency controls stay in use.
