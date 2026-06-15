import type { AudioClip, Track } from '@/types';
import { AudioGraph } from './AudioGraph';
import { ABLoopController } from './ABLoopController';

export class PlaybackEngine {
  private context: AudioContext;
  private graph: AudioGraph;
  private abLoop: ABLoopController;
  private currentTime = 0;
  private isPlaying = false;
  private playbackRate = 1;
  private activeSources: AudioBufferSourceNode[] = [];
  private listeners: Map<string, Set<Function>>;
  private rafId: number | null = null;
  private totalDuration = 0;
  private startTime = 0;
  private scheduledClips: AudioClip[] = [];
  private scheduledBuffers: Map<string, AudioBuffer> = new Map();
  private scheduledTracks: Track[] = [];

  constructor() {
    this.context = {} as AudioContext;
    this.graph = {} as AudioGraph;
    this.abLoop = new ABLoopController();
    this.listeners = new Map();
  }

  on(event: 'timeupdate' | 'statechange' | 'loop', cb: Function): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(cb);
    return () => this.off(event, cb);
  }

  off(event: string, cb: Function): void {
    this.listeners.get(event)?.delete(cb);
  }

  private emit(event: string, ...args: any[]): void {
    this.listeners.get(event)?.forEach((cb) => cb(...args));
  }

  async init(): Promise<void> {
    const AudioContextClass: typeof AudioContext =
      (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    this.context = new AudioContextClass();
    this.graph = new AudioGraph(this.context);
    this.graph.init();
  }

  play(): void {
    if (!this.context) return;
    if (this.context.state === 'suspended') {
      this.context.resume();
    }
    this.isPlaying = true;
    this.startTime = this.context.currentTime - this.currentTime / this.playbackRate;
    this.scheduleClips(this.scheduledClips, this.scheduledBuffers, this.scheduledTracks);
    this.emit('statechange', this.isPlaying);
    this.startRAF();
  }

  pause(): void {
    this.isPlaying = false;
    this.stopSources();
    this.stopRAF();
    this.emit('statechange', this.isPlaying);
  }

  seek(time: number): void {
    this.currentTime = Math.max(0, Math.min(this.totalDuration, time));
    if (this.abLoop.isEnabled()) {
      this.currentTime = this.abLoop.clampTime(this.currentTime);
    }
    this.emit('timeupdate', this.currentTime);
    if (this.isPlaying) {
      this.stopSources();
      this.startTime = this.context.currentTime - this.currentTime / this.playbackRate;
      this.scheduleClips(this.scheduledClips, this.scheduledBuffers, this.scheduledTracks);
    }
  }

  setVolume(v: number): void {
    this.graph.setMasterVolume(v);
  }

  setPlaybackRate(rate: number): void {
    this.playbackRate = rate;
    if (this.isPlaying) {
      this.stopSources();
      this.startTime = this.context.currentTime - this.currentTime / this.playbackRate;
      this.scheduleClips(this.scheduledClips, this.scheduledBuffers, this.scheduledTracks);
    }
  }

  getABLoop(): ABLoopController {
    return this.abLoop;
  }

  getCurrentTime(): number {
    return this.currentTime;
  }

  getDuration(): number {
    return this.totalDuration;
  }

  setTotalDuration(d: number): void {
    this.totalDuration = d;
  }

  private stopSources(): void {
    this.activeSources.forEach((source) => {
      try {
        source.onended = null;
        source.stop();
        source.disconnect();
      } catch {
        // ignore
      }
    });
    this.activeSources = [];
  }

  private scheduleClips(clips: AudioClip[], buffers: Map<string, AudioBuffer>, tracks: Track[]): void {
    this.scheduledClips = clips;
    this.scheduledBuffers = buffers;
    this.scheduledTracks = tracks;

    if (!this.context) return;

    this.stopSources();

    const now = this.context.currentTime;
    const audioCurrentTime = this.currentTime;

    clips.forEach((clip) => {
      if (clip.muted) return;

      const buffer = buffers.get(clip.bufferId);
      if (!buffer) return;

      const track = tracks.find((t) => t.id === clip.trackId);
      if (!track) return;

      const clipEnd = clip.timelineStart + clip.sourceDuration;
      if (clipEnd < audioCurrentTime) return;

      const clipGain = this.context.createGain();
      clipGain.gain.value = clip.gain * track.volume;

      const offsetInClip = Math.max(0, audioCurrentTime - clip.timelineStart);
      const remainingDuration = clip.sourceDuration - offsetInClip;
      if (remainingDuration <= 0) return;

      const source = this.context.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = this.playbackRate;

      const ctxStartTime = clip.timelineStart >= audioCurrentTime
        ? now + (clip.timelineStart - audioCurrentTime) / this.playbackRate
        : now;

      const actualSourceStart = clip.sourceStart + offsetInClip;
      const actualDuration = Math.min(remainingDuration, this.totalDuration - audioCurrentTime);

      const fadeInStart = clip.timelineStart;
      const fadeInEnd = clip.timelineStart + clip.fadeIn;
      const fadeOutStart = clipEnd - clip.fadeOut;
      const fadeOutEnd = clipEnd;

      if (clip.fadeIn > 0 && audioCurrentTime < fadeInEnd) {
        const fadeInRemaining = Math.max(0, fadeInEnd - audioCurrentTime);
        const fadeInCurrentGain = audioCurrentTime <= fadeInStart
          ? 0
          : (audioCurrentTime - fadeInStart) / clip.fadeIn;
        clipGain.gain.setValueAtTime(
          clip.gain * track.volume * fadeInCurrentGain,
          now
        );
        clipGain.gain.linearRampToValueAtTime(
          clip.gain * track.volume,
          now + fadeInRemaining / this.playbackRate
        );
      } else {
        clipGain.gain.setValueAtTime(clip.gain * track.volume, now);
      }

      if (clip.fadeOut > 0 && audioCurrentTime < fadeOutEnd) {
        const fadeOutDelay = Math.max(0, (fadeOutStart - audioCurrentTime) / this.playbackRate);
        const fadeOutDuration = Math.min(clip.fadeOut, clipEnd - audioCurrentTime) / this.playbackRate;
        clipGain.gain.setValueAtTime(
          clip.gain * track.volume,
          now + fadeOutDelay
        );
        clipGain.gain.linearRampToValueAtTime(
          0,
          now + fadeOutDelay + fadeOutDuration
        );
      }

      source.connect(clipGain);
      this.graph.connectSourceToTrack(clipGain, clip.trackId);

      try {
        source.start(ctxStartTime, actualSourceStart, actualDuration);
      } catch {
        // ignore
      }

      this.activeSources.push(source);
    });
  }

  private startRAF(): void {
    this.stopRAF();
    const tick = () => {
      if (!this.isPlaying || !this.context) return;

      const elapsed = (this.context.currentTime - this.startTime) * this.playbackRate;
      this.currentTime = elapsed;

      if (this.abLoop.shouldLoop(this.currentTime)) {
        const range = this.abLoop.getRange();
        if (range) {
          this.currentTime = range.a;
          this.startTime = this.context.currentTime - this.currentTime / this.playbackRate;
          this.stopSources();
          this.scheduleClips(this.scheduledClips, this.scheduledBuffers, this.scheduledTracks);
          this.emit('loop');
        }
      }

      if (this.currentTime >= this.totalDuration) {
        this.currentTime = this.totalDuration;
        this.pause();
      }

      this.emit('timeupdate', this.currentTime);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private stopRAF(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  async dispose(): Promise<void> {
    this.pause();
    await this.graph.close();
    if (this.context && this.context.state !== 'closed') {
      await this.context.close();
    }
    this.listeners.clear();
  }
}
