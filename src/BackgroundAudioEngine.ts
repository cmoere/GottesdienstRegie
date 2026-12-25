import {emergencySilenceActive} from './emergencySilence';
import type {
  BackgroundAudioConfig,
  BackgroundAudioTrack,
  ServiceItem,
  ServiceSection,
} from "./store";
import {
  defaultAudioRouting,
  routeDeviceId,
  type AudioRouting,
} from "./audioRouting";
import { usePreferences } from "./preferences";
import { setNowPlayingState } from "./nowPlayingModel";
import { audioLevelProvider } from "./audio/AudioLevelProvider";
import {BackgroundAudioRoute} from './audio/BackgroundAudioRoute';
import {backgroundAudioStatus,type BackgroundAudioHealth} from './audio/backgroundAudioHealth';
import {DuckingClaims} from './announcements/DuckingClaims';
import {radioTrackIdentity} from './radioNowPlaying';

export interface BackgroundAudioState {
  active: boolean;
  paused: boolean;
  muted: boolean;
  track?: BackgroundAudioTrack;
  currentTime: number;
  duration: number;
  volume: number;
  configuredVolume?: number;
  sourceKey: string;
  error?: string;
  health?: BackgroundAudioHealth;
}

const emptyState: BackgroundAudioState = {
  active: false,
  paused: false,
  muted: false,
  currentTime: 0,
  duration: 0,
  volume: 100,
  sourceKey: "",
};

export class BackgroundAudioEngine {
  getState() {
    return { ...this.state };
  }
  private audio = new Audio();
  private route = new BackgroundAudioRoute(this.audio);
  private waiting=false;
  private lastTime=0;
  private lastProgress=0;
  private silentSince=0;
  private fadeGeneration=0;
  private config?: BackgroundAudioConfig;
  private index = -1;
  private sourceKey = "";
  private sourceSectionId = "";
  private state = { ...emptyState };
  private outputDevice = "default";
  private routeVolume = 0.8;
  private routeMuted = false;
  private routingInitialized = false;
  private ducked = false;
  private readonly duckingClaims = new DuckingClaims();
  /** Source that an announcement paused; resumed only if it is still the current one afterwards. */
  private announcementHeld:string|null = null;
  private radioMetadataOff?: () => void;
  private radioSessionId?: string;
  private durationTimer?: number;
  constructor() {
    this.audio.preload = "auto";
    this.applyRouting(usePreferences.getState().audioRouting);
    usePreferences.subscribe((state) => this.applyRouting(state.audioRouting));
    navigator.mediaDevices?.addEventListener('devicechange',()=>{void this.route.apply(this.outputDevice).then(()=>this.publish())});
    this.audio.addEventListener('waiting',()=>{this.waiting=true;this.publish()});
    this.audio.addEventListener('playing',()=>{this.waiting=false;void audioLevelProvider.connect(this.audio);this.publish()});
    this.audio.addEventListener("ended", () => void this.advance());
    this.audio.addEventListener("play", () => this.publish());
    this.audio.addEventListener("pause", () => this.publish());
    this.audio.addEventListener("error", () => {
      this.state.error =
        "Der aktuelle Background-Audio-Titel konnte nicht wiedergegeben werden.";
      this.publish();
    });
    window.setInterval(() => this.publish(), 500);
  }
  snapshot() {
    return this.state;
  }
  private publish() {
    const now=Date.now();if(this.audio.currentTime>this.lastTime){this.lastProgress=now;this.waiting=false}this.lastTime=this.audio.currentTime;
    const signal=audioLevelProvider.getSignalState();if(signal!=='silent')this.silentSince=0;else if(!this.silentSince)this.silentSince=now;
    const health:BackgroundAudioHealth={status:backgroundAudioStatus({hasSource:Boolean(this.audio.src),paused:this.audio.paused,progressing:this.lastProgress>0&&now-this.lastProgress<3000,waiting:this.waiting,routeReady:this.route.ready,muted:this.audio.muted,volume:this.audio.volume,error:Boolean(this.state.error),signal,silentMs:this.silentSince?now-this.silentSince:0}),signal,route:'background',deviceId:this.route.deviceId,deviceName:this.route.name,volume:Math.round(this.audio.volume*100),muted:this.audio.muted,contextState:audioLevelProvider.getContextState(),fallback:false};
    health.level=signal==='unavailable'||signal==='idle'?undefined:Math.max(...audioLevelProvider.levels());
    this.state = {
      ...this.state,
      active: Boolean(this.audio.src) && !this.audio.ended,
      paused: this.audio.paused,
      muted: this.audio.muted,
      track: this.config?.tracks[this.index],
      currentTime: Number.isFinite(this.audio.currentTime)
        ? this.audio.currentTime
        : 0,
      duration: Number.isFinite(this.audio.duration)
        ? this.audio.duration
        : (this.config?.tracks[this.index]?.durationSeconds ?? 0),
      volume: Math.round(
        (this.config?.volume ?? 100) *
          this.duckingFactor(),
      ),
      configuredVolume: this.config?.volume,
      sourceKey: this.sourceKey,
      health,
    };
    setNowPlayingState(this.state);
    window.dispatchEvent(
      new CustomEvent("gottesdienstregie:background-audio", {
        detail: this.state,
      }),
    );
    window.dispatchEvent(
      new CustomEvent("gottesdienstregie:audio-level", {
        detail: {
          mode: audioLevelProvider.mode,
          levels: audioLevelProvider.levels(),
        },
      }),
    );
  }
  getHealth(){return this.state.health}
  private applyRouting(value?: AudioRouting) {
    const routing = {
      ...defaultAudioRouting,
      ...value,
      background: { ...defaultAudioRouting.background, ...value?.background },
    };
    const nextDevice=routeDeviceId(routing, "background") || "default",changed=nextDevice!==this.outputDevice;
    if (this.routingInitialized && !changed
        && this.routeVolume === routing.background.volume / 100
        && this.routeMuted === routing.background.muted) {
      if (!this.route.ready) void this.route.apply(this.outputDevice);
      return;
    }
    this.routingInitialized = true;
    this.outputDevice = nextDevice;
    this.routeVolume = routing.background.volume / 100;
    this.routeMuted = routing.background.muted;
    this.audio.muted = Boolean(this.config?.muted) || this.routeMuted;
    this.fadeGeneration++;
    this.audio.volume = this.targetVolume();
    if(changed||!this.route.ready)void this.route.apply(this.outputDevice);
  }
  async setOutputDevice(deviceId: string) {
    this.outputDevice = deviceId;
    await this.route.apply(deviceId);this.publish();
  }
  private targetVolume() {
    return Math.max(
      0,
      Math.min(
        1,
        ((this.config?.volume ?? 100) / 100) *
          this.routeVolume *
          this.duckingFactor(),
      ),
    );
  }
  private duckingFactor() {
    if (this.ducked && this.config?.ducking.enabled) {
      const level = this.config.ducking.level;
      this.duckingClaims.set('video', Number.isFinite(level) ? Math.max(0, Math.min(1, level / 100)) : .25);
    }
    else this.duckingClaims.delete('video');
    return this.duckingClaims.factor();
  }
  private fade(to: number, seconds: number) {
    const generation=++this.fadeGeneration;
    const from = this.audio.volume,
      start = performance.now(),
      duration = Math.max(0, seconds) * 1000;
    if (!duration) {
      this.audio.volume = to;
      return Promise.resolve();
    }
    return new Promise<void>((resolve) => {
      const step = (now: number) => {
        if(generation!==this.fadeGeneration){resolve();return}
        const progress = Math.min(1, (now - start) / duration);
        this.audio.volume = from + (to - from) * progress;
        if (progress < 1) requestAnimationFrame(step);
        else resolve();
      };
      requestAnimationFrame(step);
    });
  }
  private async playIndex(index: number, crossfade = false) {
    if (!this.config?.tracks.length) return;
    this.stopRadioMetadata();
    this.index = index;
    const track = this.config.tracks[index];
    if (!track?.url) {
      this.state.error = `„${track?.name ?? "Audio"}“ ist nicht vorbereitet.`;
      this.publish();
      return;
    }
    this.startRadioMetadata(track, index);
    const fadeSeconds = crossfade
      ? this.config.crossfadeSeconds
      : this.config.fadeInSeconds;
    if (crossfade && this.audio.src)
      await this.fade(0, Math.min(this.config.crossfadeSeconds / 2, 1));
    this.audio.src = track.url;
    this.state.error=undefined;this.lastTime=0;this.lastProgress=0;this.silentSince=0;this.waiting=false;
    audioLevelProvider.disconnect();
    this.audio.muted = this.config.muted || this.routeMuted;
    this.audio.volume = fadeSeconds ? 0 : this.targetVolume();
    await this.route.apply(this.outputDevice);
    try {
      await this.audio.play();
      if (this.durationTimer) window.clearTimeout(this.durationTimer);
      if ((this.config.maxPlaybackSeconds ?? 0) > 0)
        this.durationTimer = window.setTimeout(
          () => void this.stop(this.config?.fadeOutSeconds),
          this.config.maxPlaybackSeconds! * 1000,
        );
      if (fadeSeconds) await this.fade(this.targetVolume(), fadeSeconds);
    } catch {
      this.state.error = `„${track.name}“ konnte nicht gestartet werden.`;
    }
    this.publish();
  }
  private startRadioMetadata(track: BackgroundAudioTrack, index: number) {
    if (!track.assetId.startsWith("radio:")) return;
    const radio = (window.desktop as any)?.radio;
    if (!radio) return;
    const stationId = track.assetId.slice("radio:".length),
      stationName = track.name, sessionId=crypto.randomUUID();
    this.radioSessionId=sessionId;let previousKey='';
    const stationImage=String((track as {imageUrl?:string}).imageUrl??'');
    this.radioMetadataOff = radio.onMetadata?.(
      (value: {
        stationId: string;
        title?: string;
        artist?: string;
        album?: string;
        imageUrl?: string;
        sessionId?:string;
      }) => {
        if (value.stationId !== stationId || value.sessionId!==sessionId || this.radioSessionId!==sessionId || this.index!==index || this.config?.tracks[index]?.assetId!==track.assetId)
          return;
        const tracks = [...this.config.tracks];
        const key=radioTrackIdentity(value.title??'',value.artist??''),changed=key!==previousKey;previousKey=key;
        tracks[index] = {
          ...tracks[index],
          name: value.title || stationName,
          artist: value.artist || "Online-Radio",
          album: value.album || (changed?'':tracks[index].album) || '',
          // Until the song cover is found, the station logo stays visible instead of an empty placeholder.
          imageUrl: value.imageUrl || (changed?stationImage:tracks[index].imageUrl) || stationImage || '',
        };
        this.config = { ...this.config, tracks };
        this.publish();
      },
    );
    void radio.startMetadata?.(stationId, track.url,sessionId,'background');
  }
  private stopRadioMetadata() {
    const sessionId=this.radioSessionId;this.radioSessionId=undefined;
    this.radioMetadataOff?.();
    this.radioMetadataOff = undefined;
    if(sessionId)void (window.desktop as any)?.radio?.stopMetadata?.(sessionId,'background');
  }
  async start(
    sourceKey: string,
    config: BackgroundAudioConfig,
    sectionId = "",
  ) {
    if (!config.tracks.length) return;
    if (emergencySilenceActive()) { await this.stop(0); return; }
    if (this.sourceKey === sourceKey && this.audio.src) return;
    await this.stop(0);
    this.sourceKey = sourceKey;
    this.sourceSectionId = sectionId;
    // The live volume control in the bottom bar always starts at full volume; ducking and routing still apply.
    this.config = { ...config, volume: 100 };
    this.index =
      config.shuffle && config.tracks.length > 1
        ? Math.floor(Math.random() * config.tracks.length)
        : 0;
    await this.playIndex(this.index);
  }
  async sync(
    item: ServiceItem | undefined,
    section: ServiceSection | undefined,
  ) {
    // A fire or threat alarm on MAIN keeps the music off until the alarm is taken down.
    if (emergencySilenceActive()) { await this.stop(0); return; }
    if (!item || !section) {
      await this.stop();
      return;
    }
    if (item.audioStopCue) {
      await this.stop(item.audioStopCue.fadeOutSeconds);
      return;
    }
    if (item.backgroundAudio?.tracks.length) {
      if (item.backgroundAudio.autoPlay === false) {
        if (this.sourceKey !== `item:${item.id}`) await this.stop();
        return;
      }
      await this.start(`item:${item.id}`, item.backgroundAudio, section.id);
      return;
    }
    if (this.sourceKey.startsWith("item:")) {
      const previous = this.config,
        until = previous?.continueUntil,
        sectionEnded = Boolean(
          this.sourceSectionId && this.sourceSectionId !== section.id,
        );
      if (until === "itemEnd" || (until === "sectionEnd" && sectionEnded))
        await this.stop(previous?.fadeOutSeconds);
      if (
        !this.sourceKey &&
        previous?.resumeSectionAfterItem &&
        section.backgroundAudio &&
        section.backgroundAudio.autoPlay !== false
      )
        await this.start(
          `section:${section.id}`,
          section.backgroundAudio,
          section.id,
        );
      return;
    }
    if (section.backgroundAudio?.tracks.length) {
      if (section.backgroundAudio.autoPlay === false) {
        if (this.sourceKey !== `section:${section.id}`) await this.stop();
        return;
      }
      if (
        !section.backgroundAudio.startItemId ||
        section.backgroundAudio.startItemId === item.id
      )
        await this.start(
          `section:${section.id}`,
          section.backgroundAudio,
          section.id,
        );
      return;
    }
    if (
      this.sourceKey.startsWith("section:") &&
      this.sourceKey !== `section:${section.id}` &&
      !["offAir", "stopCue", "nextSection"].includes(
        this.config?.continueUntil ?? "",
      )
    )
      await this.stop(this.config?.fadeOutSeconds);
  }
  private async advance() {
    if (!this.config?.tracks.length) return;
    let next = this.index + 1;
    if (this.config.shuffle && this.config.tracks.length > 1) {
      do next = Math.floor(Math.random() * this.config.tracks.length);
      while (next === this.index);
    } else if (next >= this.config.tracks.length) {
      if (!this.config.repeat || this.config.continueUntil === "playlistEnd") {
        await this.stop(this.config.fadeOutSeconds);
        return;
      }
      next = 0;
    }
    await this.playIndex(next, true);
  }
  async next() {
    if (this.config?.tracks.length) await this.advance();
  }
  /** Reconnects the current stream (radio stations drop or lag behind). Same track, same routing. */
  async reload() {
    if (!this.config?.tracks.length) return;
    const index=Math.max(0,Math.min(this.index,this.config.tracks.length-1));
    this.audio.removeAttribute('src');this.audio.load();
    await this.playIndex(index);
  }
  pause() {
    this.audio.pause();
    this.publish();
  }
  async resume() {
    if (emergencySilenceActive()) return;
    this.state.error=undefined;await this.route.apply(this.outputDevice);
    await this.audio.play().catch(() => {this.state.error='Audio konnte nicht fortgesetzt werden.'});
    this.publish();
  }
  async stop(fadeSeconds = this.config?.fadeOutSeconds ?? 0) {
    this.fadeGeneration++;
    if (this.durationTimer) window.clearTimeout(this.durationTimer);
    this.durationTimer = undefined;
    if (this.audio.src && fadeSeconds) await this.fade(0, fadeSeconds);
    this.stopRadioMetadata();
    audioLevelProvider.disconnect();
    this.audio.pause();
    this.audio.removeAttribute("src");
    this.audio.load();
    this.config = undefined;
    this.index = -1;
    this.sourceKey = "";
    this.sourceSectionId = "";
    this.ducked = false;
    this.announcementHeld = null;
    this.state = { ...emptyState };
    this.publish();
  }
  setVolume(value: number) {
    if (!this.config) return;
    this.config = { ...this.config, volume: Math.max(0, Math.min(100, value)) };
    this.fadeGeneration++;
    this.audio.volume = this.targetVolume();
    this.publish();
  }
  setMuted(value: boolean) {
    if (!this.config) return;
    this.config = { ...this.config, muted: value };
    this.audio.muted = value || this.routeMuted;
    this.publish();
  }
  async setDucked(value: boolean) {
    if (!this.config?.ducking.enabled || this.ducked === value) return;
    this.ducked = value;
    const seconds =
      (value ? this.config.ducking.attackMs : this.config.ducking.releaseMs) /
      1000;
    await this.fade(this.targetVolume(), seconds);
    this.publish();
  }
  /** Caller owns this claim until it explicitly releases it, even across tracks. */
  async setAnnouncementDucking(percent: number | null): Promise<void> {
    if (percent !== null && (!Number.isFinite(percent) || percent < 0 || percent > 100))
      throw new RangeError('Bitte einen Musikpegel von 0 bis 100 Prozent wählen.');
    if (percent === null) this.duckingClaims.delete('announcement');
    else this.duckingClaims.set('announcement', percent / 100);
    await this.fade(this.targetVolume(), percent === null ? .9 : .35);
    this.publish();
  }
  /** Announcement with "pause music": fade out, pause, and later continue at the same position with a fade-in.
   *  Music that was already paused, stopped or replaced in the meantime is left alone. */
  async setAnnouncementPause(active: boolean): Promise<void> {
    if (active) {
      if (this.announcementHeld !== null || this.audio.paused || !this.audio.src) return;
      this.announcementHeld = this.audio.src;
      this.duckingClaims.set('announcement-pause', 0);
      await this.fade(0, .35);
      if (this.announcementHeld === this.audio.src) this.audio.pause();
      this.publish();
      return;
    }
    const held = this.announcementHeld;
    this.announcementHeld = null;
    this.duckingClaims.delete('announcement-pause');
    if (held === null) return;
    if (held !== this.audio.src || !this.config || emergencySilenceActive()) { this.audio.volume = this.targetVolume(); this.publish(); return; }
    this.audio.volume = 0;
    await this.audio.play().catch(() => {this.state.error = 'Audio konnte nicht fortgesetzt werden.'});
    await this.fade(this.targetVolume(), .9);
    this.publish();
  }
}

export const backgroundAudioEngine = new BackgroundAudioEngine();
