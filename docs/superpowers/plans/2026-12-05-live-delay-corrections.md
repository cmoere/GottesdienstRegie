# Live delay corrections

Execute inline in the existing checkout. User specification: detect overdue service and countdown returns, show a red operator notice and real elapsed minutes, larger inline visitor text/reason, synchronized 60s German /25s English cycle, persist real linked-event delay using existing fields.

- [x] Reproduce clock-only deadline, quick countdown and misleading minute display with regressions.
- [x] Use a one-second controller clock; preserve planned time and confirmed service latch; quick countdown is not actual service. Show an operator-only red notice independently of visitor output.
- [x] Add serialized, minute-deduplicated effective-time writes, original duration preserved, never in tests/local mode/OFF AIR, retry failures with visible status, cancel stale event/session requests. Do not invent a future start.
- [x] Extend validated public output with optional English reason/cycle epoch; inline larger reason and 60/25 phase shared between outputs without remounting media.
- [x] Correct elapsed-minute summary, run domain/controller/navigation/output/persistence tests and production browser layout checks; build and refresh regional inventory.
