# Startup performance correction

Execute inline in the existing checkout. User reports 1–3 minutes of unusable UI after reopening. Do not touch the unrelated startup-diagnostic.cjs. Do not restart the user's application or change production Firebase data.

Evidence: the existing 3.7 MB cached catalog produces 643 array deliveries, 647 connection notifications and 934 MiB of serialized data in a simulated initial subscription (8.5 seconds for one consumer alone). Every child callback rebuilds and broadcasts the complete collection, and repeated renderer starts replay the full catalogs again.

- [x] Reproduce initial-load fan-out, burst updates, cached startup and stale reconnect races in tests.
- [x] Hold initial child notifications until authoritative synchronization; batch later changes within one frame and persist only complete snapshots in bounded batches. Preserve canonical IDs, revocations, empty collections and accurate freshness metadata.
- [x] Restore valid cache independently of network readiness, never let an old cache read downgrade a newer connection.
- [x] Use per-renderer single-flight community startup and replay latest data to late listeners without stale replay races.
- [x] Compare the same read-only catalog benchmark before/after, run renderer responsiveness with synthetic catalogs, focused integration tests, full suite and build.
