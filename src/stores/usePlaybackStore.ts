import { create } from 'zustand';
import { PlaybackEngine } from '@/audio/playback/PlaybackEngine';

interface PlaybackState {
  engine: PlaybackEngine | null;
  isPlaying: boolean;
  currentTime: number;
  volume: number;
  playbackRate: number;
  loopA: number | null;
  loopB: number | null;
  isLooping: boolean;
  duration: number;
  init: (bufferGetter: (id: string) => AudioBuffer | undefined) => Promise<void>;
  togglePlay: () => void;
  seek: (time: number) => void;
  setVolume: (v: number) => void;
  setPlaybackRate: (r: number) => void;
  setLoopA: (t: number) => void;
  setLoopB: (t: number) => void;
  toggleLoop: () => void;
  clearLoop: () => void;
  dispose: () => Promise<void>;
}

export const usePlaybackStore = create<PlaybackState>((set, get) => ({
  engine: null,
  isPlaying: false,
  currentTime: 0,
  volume: 1,
  playbackRate: 1,
  loopA: null,
  loopB: null,
  isLooping: false,
  duration: 0,

  init: async () => {
    const engine = new PlaybackEngine();
    await engine.init();

    engine.on('timeupdate', (time: number) => {
      set({ currentTime: time });
    });

    engine.on('statechange', (playing: boolean) => {
      set({ isPlaying: playing });
    });

    set({ engine });
  },

  togglePlay: () => {
    const { engine, isPlaying } = get();
    if (!engine) return;
    if (isPlaying) {
      engine.pause();
    } else {
      engine.play();
    }
  },

  seek: (time: number) => {
    const { engine } = get();
    if (!engine) return;
    engine.seek(time);
  },

  setVolume: (v: number) => {
    const { engine } = get();
    engine?.setVolume(v);
    set({ volume: v });
  },

  setPlaybackRate: (r: number) => {
    const { engine } = get();
    engine?.setPlaybackRate(r);
    set({ playbackRate: r });
  },

  setLoopA: (t: number) => {
    const { engine } = get();
    engine?.getABLoop().setA(t);
    set({ loopA: t });
  },

  setLoopB: (t: number) => {
    const { engine } = get();
    engine?.getABLoop().setB(t);
    set({ loopB: t });
  },

  toggleLoop: () => {
    const { engine } = get();
    if (!engine) return;
    const enabled = engine.getABLoop().toggle();
    set({ isLooping: enabled });
  },

  clearLoop: () => {
    const { engine } = get();
    engine?.getABLoop().clear();
    set({ loopA: null, loopB: null, isLooping: false });
  },

  dispose: async () => {
    const { engine } = get();
    if (engine) {
      await engine.dispose();
    }
    set({ engine: null, isPlaying: false, currentTime: 0 });
  },
}));
