import { useI18n } from "./i18n";

/** Shows the slide duration that plays the content exactly once, with a button to use it. */
export function RecommendedDuration({ seconds, current, canEdit, onApply }: { seconds: number; current: number; canEdit: boolean; onApply: (seconds: number) => void }) {
  const { tx } = useI18n();
  if (!Number.isFinite(seconds) || seconds <= 0) return null;
  const value = Math.ceil(seconds);
  return (
    <p className="recommended-duration">
      <span>{tx("Empfohlene Foliendauer: {value1} s", { value1: value })}</span>
      {Math.round(current) !== value && (
        <button type="button" disabled={!canEdit} onClick={() => onApply(value)}>{tx("Übernehmen")}</button>
      )}
    </p>
  );
}
