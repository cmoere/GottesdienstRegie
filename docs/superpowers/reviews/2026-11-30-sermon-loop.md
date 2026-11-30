# Predigten loop review

Base: 994ac2b988dd8c913b167c378a1e227fe6e14734. Implementation reviewed in place; programming/review delegation remains outside the user's authorized delegation scope.

## Requirements and findings

- Optional `sermons` item appears in the shared add-element catalog and native menu; placement guard rejects service/warmup even if generic loop support is enabled.
- Individual items save layout, 1–12 expected dates and duration. Generic duration editing also synchronizes the rendered page clock; linked item/slide ownership is preserved by the existing store path.
- Native source subscriptions start lazily, once per app; renderer thumbnails share a subscription and do not run rotation clocks. Raw sermon/series records remain behind the native public projection. The web editor fallback projects its existing community Firebase reads before rendering.
- Publication/type/access/withheld/title/time checks fail closed. Snapshots expose only allowed display fields; unavailable expected dates contain only date and null sermon. Errors remain distinct from unavailable records, including a partial source update after denial.
- Berlin calendar covers Sundays, Christmas Eve, the 13:30 boundary and DST independently of host timezone. Scheduled publication/expiry refresh automatically. Newest public date alone receives the up-to-14-day badge.
- Legacy title/date aliases, zero timestamp sentinels found in the live database, structured/free Bible references, multiple speakers, HTTP(S)/raster base64 photos and multiple series are supported. Invalid photo URLs never render; failed images use the locally bundled vendor speech icon.
- No schema changes, data writes, automatic insertion, announcement speech or additional visitor ticker.

## Evidence

- `work/sermon-full-verified.log`: 362 test files, 1,512 tests passed, exit 0.
- `work/sermon-build-verified.log`: TypeScript, Vite, native desktop compilation/bundle and 31 regional asset copies passed, exit 0. Existing large-chunk advisory remains.
- `work/sermon-browser-final.log`, `work/sermon-review/report.json`: real Chromium, both layouts, no horizontal overflow/clipping in representative four-card content at 1920 and 1280 widths, live rotation, unavailable placeholders, explicit error state, no browser exceptions. Screenshots reviewed visually; speech fallback mapping corrected.
- `work/sermon-live-read.json`: read-only HTTP 200 for 369 sermons / 13 series; twelve expected slots, six public sermons, five with Bible passages. Only aggregate live verification data saved.
- `work/sermon-diff-check.log`: no whitespace errors.

This feature is implemented locally. Version metadata and public release 0.99.25 remain unchanged; no installer was run.
