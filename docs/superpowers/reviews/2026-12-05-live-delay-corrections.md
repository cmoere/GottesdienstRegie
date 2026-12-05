# Live delay corrections review

## Cause and changes
The controller originally reacted only to source/output changes and did not publish operator warnings or observed elapsed minutes. Quick countdown overlays could leave underlying service output incorrectly latched as started. Event writes previously existed only in the manual time form.

A one-second clock observes deadlines independently of takes. The operator gets a reserved red strip; countdown/pending-service returns hold automatic scheduling. The visitor overlay is larger, uses an inline reason without a generated prefix, and uses one mirrored epoch for 60s German /25s English. Long reasons scroll inside their reserved strip. Normal real ON AIR with editing rights writes minute-level observed lower bounds, retains original planned time/duration/reasons, serializes writes, retries after 15s on failure and surfaces errors. Final actual start freezes subsequent automatic writes. Test mode, local mode and OFF AIR do not write. The form loads existing effective times and displays real elapsed delay.

## Verification
Red/green regressions reproduced missed deadlines, quick-countdown start latch, zero minutes, UTC-independent duration persistence, synchronized language phases, save errors/retry, and repeated spoken messages caused by minute updates. Final focused run: 67 tests across 8 files passed. Output browser checks passed 5 scenes plus small viewport, running video retained, deadline transition and emergency/quick priority. Operator browser checks passed at 1280 and 960px; two simulated event writes showed 10:31/12:01 then 10:32/12:02 while preserving planned fields.

Final production build, TypeScript and all 31 regional publication checks passed. Full regression suite: 375 files /1605 tests passed; the subsequent additional effective-start form regression and final targeted rerun passed (67 tests /8 files). Logs: work/live-delay-* . No real Firebase event was modified by these tests, and live database write permissions were not probed. Existing user-owned startup-diagnostic.cjs remains untouched.
