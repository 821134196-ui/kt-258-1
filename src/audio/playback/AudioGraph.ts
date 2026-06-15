export class AudioGraph {
  private audioContext: AudioContext;
  private masterGain: GainNode;
  private trackGains: Map<string, GainNode>;

  constructor(audioContext: AudioContext) {
    this.audioContext = audioContext;
    this.masterGain = {} as GainNode;
    this.trackGains = new Map();
  }

  init(): void {
    this.masterGain = this.audioContext.createGain();
    this.masterGain.connect(this.audioContext.destination);
  }

  setMasterVolume(value: number): void {
    this.masterGain.gain.setTargetAtTime(value, this.audioContext.currentTime, 0.01);
  }

  createTrackGain(trackId: string): GainNode {
    if (this.trackGains.has(trackId)) {
      return this.trackGains.get(trackId)!;
    }
    const gainNode = this.audioContext.createGain();
    gainNode.connect(this.masterGain);
    this.trackGains.set(trackId, gainNode);
    return gainNode;
  }

  setTrackVolume(trackId: string, value: number): void {
    const gainNode = this.trackGains.get(trackId);
    if (gainNode) {
      gainNode.gain.setTargetAtTime(value, this.audioContext.currentTime, 0.01);
    }
  }

  setTrackMuted(trackId: string, muted: boolean): void {
    const gainNode = this.trackGains.get(trackId);
    if (gainNode) {
      gainNode.gain.setTargetAtTime(muted ? 0 : 1, this.audioContext.currentTime, 0.01);
    }
  }

  connectSourceToTrack(source: AudioBufferSourceNode | AudioNode, trackId: string): void {
    const trackGain = this.createTrackGain(trackId);
    source.connect(trackGain);
  }

  async close(): Promise<void> {
    this.trackGains.forEach((gain) => {
      try {
        gain.disconnect();
      } catch {
        // ignore
      }
    });
    this.trackGains.clear();
    try {
      this.masterGain.disconnect();
    } catch {
      // ignore
    }
  }
}
