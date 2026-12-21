import {UiIcon} from './icons/UiIcon';
import {useI18n} from './i18n';
import { useEffect, useRef, useState } from "react";
import type {
  AudioContinueUntil,
  BackgroundAudioConfig,
  BackgroundAudioTrack,
} from "./store";
import { backgroundAudioEngine } from "./BackgroundAudioEngine";
import { RadioStationBrowser } from "./RadioStationBrowser";
import {isRadioOnly,isRadioTrack,replaceRadioTrack} from './backgroundAudioSelection';

const Icon = ({ name }: { name: string }) => (
  <UiIcon name={name} aria-hidden="true" />
);
export const defaultBackgroundAudio = (
  tracks: BackgroundAudioTrack[] = [],
): BackgroundAudioConfig => ({
  tracks,
  autoPlay: true,
  shuffle: false,
  repeat: true,
  continueUntil: "sectionEnd",
  volume: 100,
  fadeInSeconds: 1.5,
  fadeOutSeconds: 2.5,
  crossfadeSeconds: 2,
  muted: false,
  maxPlaybackSeconds: 0,
  resumeSectionAfterItem: true,
  ducking: { enabled: true, level: 25, attackMs: 350, releaseMs: 900 },
  restartMode: "resume",
});

export function BackgroundAudioPanel({
  title,
  targetType,
  targetId,
  value,
  onChange,
  onClose,
  initialRadio = false,
}: {
  title: string;
  targetType: "section" | "serviceItem";
  targetId: string;
  value?: BackgroundAudioConfig;
  onChange: (value?: BackgroundAudioConfig) => void;
  onClose: () => void;
  initialRadio?: boolean;
}) {
  const {tx}=useI18n();
  const config = value ?? defaultBackgroundAudio(),
    [dragIndex, setDragIndex] = useState(-1),
    [radioOpen, setRadioOpen] = useState(initialRadio),
    previewKey = useRef(""),radioSelectionTaken=useRef(false);
  useEffect(
    () => () => {
      if (backgroundAudioEngine.snapshot().sourceKey === previewKey.current)
        void backgroundAudioEngine.stop(0);
    },
    [],
  );
  const update = (patch: Partial<BackgroundAudioConfig>) =>
    onChange({ ...config, ...patch });
  const addRadio=(track:BackgroundAudioTrack)=>{
    if(radioSelectionTaken.current)return;
    radioSelectionTaken.current=true;
    try{update({tracks:replaceRadioTrack(config.tracks,track)})}
    catch(error){radioSelectionTaken.current=false;throw error}
    if(initialRadio)onClose();else setRadioOpen(false);
  };
  const reorder = (to: number) => {
    if (dragIndex < 0 || dragIndex === to) return;
    const tracks = [...config.tracks],
      [moved] = tracks.splice(dragIndex, 1);
    tracks.splice(to, 0, moved);
    update({ tracks });
    setDragIndex(-1);
  };
  const duration = (seconds?: number) =>
    seconds
      ? `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`
      : "—:—";
  const preview = (track: BackgroundAudioTrack) => {
    const root = document.querySelector(".production-app");
    if (
      !root?.classList.contains("mode-preview") &&
      !root?.classList.contains("is-on-air")
    ) {
      alert(
        tx("Audio kann nur in der Vorschau oder während ON AIR wiedergegeben werden."),
      );
      return;
    }
    previewKey.current = `preview:${targetType}:${targetId}`;
    void backgroundAudioEngine.start(previewKey.current, {
      ...config,
      autoPlay: true,
      repeat: false,
      continueUntil: "playlistEnd",
      tracks: [track],
    });
  };
  if (initialRadio)
    return (
      <div
        className="background-audio-panel radio-only-panel"
        role="dialog"
        aria-label={tx("Radiosender")}
        onClick={(event) => event.stopPropagation()}
      >
        <header>
          <div>
            <Icon name="radio" />
            <span>
              <b>{tx("Radiosender")}</b>
              <small>{title}</small>
            </span>
          </div>
          <button title={tx("Schließen")} onClick={onClose}>
            <Icon name="close" />
          </button>
        </header>
        <RadioStationBrowser add={addRadio}/>
      </div>
    );
  return (
    <div
      className="background-audio-panel"
      role="dialog"
      aria-label={tx('Hintergrund-Audio')}
      onClick={(event) => event.stopPropagation()}
    >
      <header>
        <div>
          <Icon name="volume_up" />
          <span>
            <b>{tx("Hintergrund-Audio")}</b>
            <small>{title}</small>
          </span>
        </div>
        <button title={tx("Schließen")} onClick={onClose}>
          <Icon name="close" />
        </button>
      </header>
      <div className="background-audio-actions">
        <button
          className="primary"
          onClick={() =>
            void (window.desktop as any)?.mediaWindow?.open(
              "select",
              "audio",
              targetType,
              targetId,
            )
          }
        >
          <Icon name="library_music" /> {" "}{tx("Medienbrowser")}</button>
        <button
          onClick={() =>
            void (window.desktop as any)?.mediaWindow?.open(
              "select",
              "audio",
              targetType,
              targetId,
              "recent",
            )
          }
        >
          <Icon name="schedule" /> {" "}{tx("Gerade verwendet")}</button>
        <button
          onClick={() =>
            void (window.desktop as any)?.mediaWindow?.open(
              "select",
              "audio",
              targetType,
              targetId,
              "import",
            )
          }
        >
          <Icon name="upload_file" /> {" "}{tx("Importieren")}</button>
        <button onClick={() => {if(!radioOpen)radioSelectionTaken.current=false;setRadioOpen((value) => !value)}}>
          <Icon name="radio" /> {" "}{tx("Radio")}</button>
      </div>
      {radioOpen && (
        <RadioStationBrowser add={addRadio}/>
      )}
      {config.tracks.length ? (
        <div className="background-audio-tracks">
          {config.tracks.map((track, index) => (
            <div
              key={`${track.assetId}-${index}`}
              data-radio={isRadioTrack(track)}
              draggable
              onDragStart={() => setDragIndex(index)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={() => reorder(index)}
            >
              <Icon name="drag_indicator" />
              <button
                className="audio-track-preview"
                title={tx("In Vorschau anhören")}
                onClick={() => preview(track)}
              >
                <Icon
                  name={track.status === "missing" ? "warning" : "play_circle"}
                />
              </button>
              <span>
                <b>{track.name}</b>
                <small>{((track.artist||track.format)||tx("Cloud-Audio"))}</small>
              </span>
              {!isRadioTrack(track)&&<small className="audio-track-duration">
                {duration(track.durationSeconds)}
              </small>}
              <button
                title={tx("Entfernen")}
                onClick={() =>
                  update({
                    tracks: config.tracks.filter(
                      (_, current) => current !== index,
                    ),
                  })
                }
              >
                <Icon name="close" />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="background-audio-empty">
          <Icon name="volume_off" />
          <span>{tx("Noch keine Musik ausgewählt.")}</span>
        </div>
      )}
      <div className="background-audio-options">
        <label>
          <input
            type="checkbox"
            checked={config.autoPlay !== false}
            onChange={(event) => update({ autoPlay: event.target.checked })}
          />{" "}
          {tx("Automatisch abspielen")}</label>
        {!isRadioOnly(config.tracks)&&<label>
          <input
            type="checkbox"
            checked={config.shuffle}
            onChange={(event) => update({ shuffle: event.target.checked })}
          />{" "}
          {tx("Zufällige Reihenfolge")}</label>}
        <label>
          <input
            type="checkbox"
            checked={config.repeat}
            onChange={(event) => update({ repeat: event.target.checked })}
          />{" "}
          {tx("Playlist wiederholen")}</label>
        <label>
          <input
            type="checkbox"
            checked={config.muted}
            onChange={(event) => update({ muted: event.target.checked })}
          />{" "}
          {tx("Stumm")}</label>
        <label>
          {tx("Weiterlaufen / wiederholen bis")}<select
            value={config.continueUntil}
            onChange={(event) =>
              update({
                continueUntil: event.target.value as AudioContinueUntil,
              })
            }
          >
            <option value="playlistEnd">{tx("Ende der Playlist (einmal)")}</option>
            <option value="sectionEnd">{tx("Ende der Section")}</option>
            <option value="stopCue">{tx("Gestoppt")}</option>
            <option value="itemEnd">{tx("Ende des Elements")}</option>
            <option value="nextSection">{tx("In nächste Section weiterlaufen")}</option>
            <option value="offAir">OFF AIR</option>
          </select>
        </label>
        <label>
          {tx("Lautstärke")}{" "}<output>{config.volume}%</output>
          <input
            type="range"
            min="0"
            max="100"
            value={config.volume}
            onChange={(event) => update({ volume: Number(event.target.value) })}
          />
        </label>
        <div className="audio-number-row">
          <label>
            {tx("Einblenden")}<input
              type="number"
              min="0"
              max="10"
              step="0.5"
              value={config.fadeInSeconds}
              onChange={(event) =>
                update({ fadeInSeconds: Number(event.target.value) })
              }
            />
            <small>{tx("Sek.")}</small>
          </label>
          <label>
            {tx("Ausblenden")}<input
              type="number"
              min="0"
              max="15"
              step="0.5"
              value={config.fadeOutSeconds}
              onChange={(event) =>
                update({ fadeOutSeconds: Number(event.target.value) })
              }
            />
            <small>{tx("Sek.")}</small>
          </label>
          <label>
            {tx("Crossfade")}<input
              type="number"
              min="0"
              max="10"
              step="0.5"
              value={config.crossfadeSeconds}
              onChange={(event) =>
                update({ crossfadeSeconds: Number(event.target.value) })
              }
            />
            <small>{tx("Sek.")}</small>
          </label>
        </div>
        <label>
          <input
            type="checkbox"
            checked={config.ducking.enabled}
            onChange={(event) =>
              update({
                ducking: { ...config.ducking, enabled: event.target.checked },
              })
            }
          />{" "}
          {tx("Bei Video-Audio automatisch absenken")}</label>
        {config.ducking.enabled && (
          <label>
            {tx("Absenkung")}{" "}<output>{config.ducking.level}%</output>
            <input
              type="range"
              min="0"
              max="100"
              value={config.ducking.level}
              onChange={(event) =>
                update({
                  ducking: {
                    ...config.ducking,
                    level: Number(event.target.value),
                  },
                })
              }
            />
          </label>
        )}
      </div>
      <label className="background-audio-max-duration">
        {tx("Maximale Wiedergabedauer")}<input
          type="number"
          min="0"
          step="1"
          value={config.maxPlaybackSeconds ?? 0}
          onChange={(event) =>
            update({
              maxPlaybackSeconds: Math.max(0, Number(event.target.value) || 0),
            })
          }
        />
        <small>{tx("0 = bis zum gewählten Ende")}</small>
      </label>
      <footer>
        <button
          className="danger"
          disabled={!value}
          onClick={() => onChange(undefined)}
        >
          {tx("Alles entfernen")}</button>
        <button className="primary" onClick={onClose}>
          {tx("Fertig")}</button>
      </footer>
    </div>
  );
}
