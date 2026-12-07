import {isRadioTrack} from './backgroundAudioSelection';
import {useEffect,useState} from 'react';
import {UiIcon} from './icons/UiIcon';
import {useI18n} from './i18n';
import {backgroundAudioEngine,type BackgroundAudioState} from './BackgroundAudioEngine';
import {usePresentation} from './store';
import {AudioDiagnostics} from './AudioDiagnostics';
const Icon=({name}:{name:string})=><UiIcon name={name} aria-hidden="true"/>;

export function BackgroundAudioController() {
  const {tx}=useI18n();
  const [audio, setAudio] = useState<BackgroundAudioState>(() =>
    backgroundAudioEngine.snapshot(),
  );
  useEffect(() => {
    const update = (event: Event) =>
      setAudio((event as CustomEvent<BackgroundAudioState>).detail);
    addEventListener("gottesdienstregie:background-audio", update);
    return () =>
      removeEventListener("gottesdienstregie:background-audio", update);
  }, []);
  if (!audio.active && !audio.track) return null;
  const saveVolume=()=>{
    const {sourceKey,configuredVolume}=backgroundAudioEngine.snapshot();
    if(configuredVolume===undefined)return;
    const [kind,id]=sourceKey.split(":");
    const state=usePresentation.getState();
    const config=(kind==="item"?state.items.find(item=>item.id===id):kind==="section"?state.sections.find(section=>section.id===id):undefined)?.backgroundAudio;
    if(!config||config.volume===configuredVolume)return;
    const updated={...config,volume:configuredVolume};
    if(kind==="item")state.updateItemAudio(id,updated);
    else state.updateSectionAudio(id,updated);
  };
  const time = (value: number) =>
    `${Math.floor(value / 60)}:${String(Math.floor(value % 60)).padStart(2, "0")}`;
  return (
    <div className="background-audio-controller">
      <Icon name="volume_up" />
      <span>
        <b>{audio.track?.name ?? tx("Hintergrund-Audio")}</b>
        {!isRadioTrack(audio.track)&&<small>
          {time(audio.currentTime)} / {time(audio.duration)}
        </small>}
      </span>
      <button
        title={audio.paused ? tx("Fortsetzen") : tx("Pause")}
        onClick={() =>
          audio.paused
            ? void backgroundAudioEngine.resume()
            : backgroundAudioEngine.pause()
        }
      >
        <Icon name={audio.paused ? "play_arrow" : "pause"} />
      </button>
      {!isRadioTrack(audio.track)&&<button
        title={tx("Nächster Titel")}
        onClick={() => void backgroundAudioEngine.next()}
      >
        <Icon name="skip_next" />
      </button>}
      {isRadioTrack(audio.track)?<button title={tx("Sender neu laden")} aria-label={tx("Sender neu laden")} onClick={() => void backgroundAudioEngine.reload()}>
        <Icon name="refresh" />
      </button>:<button title={tx("Stoppen")} onClick={() => void backgroundAudioEngine.stop()}>
        <Icon name="stop" />
      </button>}
      <button
        title={tx("Stumm")}
        onClick={() => backgroundAudioEngine.setMuted(!audio.muted)}
      >
        <Icon name={audio.muted ? "volume_off" : "volume_up"} />
      </button>
      <input
        aria-label={tx("Background-Audio-Lautstärke")}
        type="range"
        min="0"
        max="100"
        value={audio.configuredVolume??audio.volume}
        onChange={(event) =>
          backgroundAudioEngine.setVolume(Number(event.target.value))
        }
      />
      {audio.sourceKey&&<button type="button" onClick={saveVolume}>{tx("Speichern")}</button>}
      {audio.error && <small>{tx(audio.error)}</small>}
      <AudioDiagnostics health={audio.health}/>
    </div>
  );
}

