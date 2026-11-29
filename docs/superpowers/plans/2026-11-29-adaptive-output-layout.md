# Adaptive output above reserved bands

Goal: use the entire remaining output width for reflowable text/information slides, with no stretched text or media. Remove the redundant Quelle/Datenstand captions and fetched-at timestamps from visible slides and the external-element editor.

Design: keep the output compositor and all existing services. Render-aware content occupies the full remaining area, while each fixed-format slide independently fits its 16:9 authored canvas. This also preserves both sides of mixed-media transitions without remounting media. Reflowable slides keep the same logical size for typography and vertical measurements as the previous contain layout; horizontal text boxes and flexible columns can use the additional width. A scoped CSS logical unit applies only inside reflowable outputs and leaves editors, thumbnails and fixed-format content unchanged. Large/user media, documents, original PowerPoint, the unchanged original Screenquiz and aspect-sensitive artwork stay format-bound. Full-bleed cover backgrounds may crop naturally; they are never stretched. Known system logos and QR codes keep their own contain sizing.

Reserved ticker, warning and section-info bands remain independent. Test watermark, audio and playback anchors are not changed. News logos, image credits and compact provider attribution remain; fetched-at labels disappear, while publication/event dates and warning validity remain meaningful content.

- [x] Add regression tests for layout classification and attribution cleanup.
- [x] Implement independent fluid/fixed content layout and scoped logical units.
- [x] Remove redundant source/data rows and update their tests.
- [x] Verify banner/no-banner, warning/section-strip combinations, media continuity and actual dimensions in a browser.
- [x] Run appropriate tests and desktop build; report publication status accurately.

Verification: 346 test files / 1431 tests passed, plus the added logo-fit regression and external-editor tests (4 tests). Browser measurements confirm 1920px fluid width with banner, warning and section strip; fixed photos retain 16:9, mixed transitions fit both layers independently, transformed preview keeps its logical font size and the video DOM survives reservation changes. The visual fixture imports the real transition final-state CSS. Reviewed weather, announcement, transit and room-notice captures; system images now honor explicit contain fit. Regional source inventory has no pending entries and all 31 variants pass coverage. Desktop production build passed; a final build verifies the last image-fit/CSS corrections. No new version, publication or installer execution was requested/performed.

Final image check: logo honors contain; system header art and label share the same logical horizontal scale, preventing the original SVG from centering under or clipping its label. All 12 focused layout/media/compositor/transition tests pass after the final change.
