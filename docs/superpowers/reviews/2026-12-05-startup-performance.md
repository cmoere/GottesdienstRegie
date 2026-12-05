# Startup performance review

## Proven cause
Cold Firebase loading rebuilt/broadcast the entire growing collection after each child_added callback. Repeated renderer start requests also recreated IPC subscribers and replayed all collections again. A read-only local catalog benchmark measured 640 records, 643 data deliveries, 647 connection notifications and 934.05 MiB of serialization for a 3.7 MB catalog. One simulated consumer spent 8417 ms in that loop before any Electron bridge copies or real UI consumers.

## Change and boundaries
Initial child updates now remain in maps until authoritative synchronization. Later bursts publish once per 16 ms frame; complete cache writes are grouped in 50 ms windows. Reconciliation uses key sets and avoids materializing complete Firebase values just to enumerate keys. Cached valid records load while the network connects; newer children/authoritative snapshots take precedence. Cache reads cannot downgrade a newly connected service. Date-only expiry includes the current day or actual event end time.

The preload keeps one native listener per community stream, replays the latest packet to late consumers in order, and shares successful startup calls per renderer instance. Reload creates a new preload instance, allowing main-process subscriptions to replay again. No authentication, Firebase schema, real event writes, auto-update behavior or live output controls were changed.

## Evidence
The exact same catalog buffer compared before/after: 643 to 3 data deliveries, 647 to 4 connection notifications, 934.05 to 3.54 MiB serialization, 8417 to 98 ms synchronous work. This is a pipeline benchmark, not a promise of total application launch time. Only aggregate values/hashes were recorded; no catalog content was copied into tracked files.

Browser fixture with real service/replay helpers, ten EventService consumers, cached 800 then fresh 1000 events: editing/clicking worked before fresh synchronization; one startup invocation; nine total data/status packets, 4098958 bytes, maximum observed frame gap 83.3 ms, late subscriber received all 1000 records, no browser errors.

Focused integration: 80 tests /9 files passed. Production build passed including all 31 regional assets. Additional full-suite and regional checks are recorded in work/startup-performance-review. The unrelated startup-diagnostic.cjs remains untouched. No installed application was restarted and no production Firebase record was modified.

The full regression initially exposed an outdated Electron test double missing ipcRenderer.on. That fixture now supplies the real API capability; source-loading isolation assertions remain unchanged and pass. Final full suite: 376 files /1618 tests passed, including the latest 17 service tests. The sandboxed production-bundled preload test additionally passed across a reload: one native startup per renderer instance, correct initial and late replay of 1000 records.

Final production build and 31-region gate passed. Native preload/reload verification was repeated against that final build and passed.
