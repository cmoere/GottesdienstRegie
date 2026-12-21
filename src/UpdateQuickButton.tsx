import { useEffect, useState } from "react";
import { UiIcon } from "./icons/UiIcon";
import { useI18n } from "./i18n";

/** Light-blue toolbar button next to Help/Preflight. Only visible when an update can be downloaded or installed. */
export function UpdateQuickButton() {
  const { tx } = useI18n();
  const [status, setStatus] = useState<DesktopUpdateStatus | null>(null);
  useEffect(() => {
    const updates = window.desktop?.updates;
    if (!updates) return;
    let alive = true;
    void updates.status().then((value) => { if (alive) setStatus(value); }).catch(() => undefined);
    const off = updates.onStatus((value) => setStatus(value));
    return () => { alive = false; off(); };
  }, []);
  if (!status) return null;
  const { state } = status;
  if (state !== "available" && state !== "cancelled" && state !== "downloading" && state !== "downloaded") return null;
  const busy = state === "downloading";
  const ready = state === "downloaded";
  const percent = Math.max(0, Math.min(100, Math.round(status.percent ?? 0)));
  const label = ready
    ? tx("Update installieren und neu starten")
    : busy
      ? tx("Update wird geladen ({value1} %)", { value1: percent })
      : tx("Update {value1} herunterladen", { value1: status.version ?? "" });
  return (
    <button
      className="menu-icon update-quick-button"
      data-state={state}
      title={label}
      aria-label={label}
      disabled={busy}
      style={busy ? { ["--update-progress" as string]: `${percent}%` } : undefined}
      onClick={() => void (ready ? window.desktop?.updates.install() : window.desktop?.updates.download())}
    >
      <UiIcon name={ready ? "restore" : "download"} aria-hidden="true" />
    </button>
  );
}
