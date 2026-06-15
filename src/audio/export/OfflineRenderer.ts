import type { AudioClip, Track } from '@/types';

export class OfflineRenderer {
  private progress: number = 0;

  async render(
    project: {
      clips: AudioClip[];
      tracks: Track[];
      sampleRate: number;
      duration: number;
    },
    bufferGetter: (id: string) => AudioBuffer | undefined
  ): Promise<AudioBuffer> {
    this.progress = 0;

    return new Promise((resolve) => {
      const { clips, sampleRate, duration } = project;
      const length = Math.floor(duration * sampleRate);

      const channels = 2;
      const audioContext = new window.OfflineAudioContext(channels, length, sampleRate);

      const outputBuffer = audioContext.createBuffer(channels, length, sampleRate);

      for (let ch = 0; ch < channels; ch++) {
        const channelData = outputBuffer.getChannelData(ch);
        channelData.fill(0);
      }

      for (let i = 0; i < clips.length; i++) {
        const clip = clips[i];
        const sourceBuffer = bufferGetter(clip.bufferId);
        if (!sourceBuffer) continue;

        const track = project.tracks.find((t) => t.id === clip.trackId);
        if (!track || track.muted) continue;

        const sourceChannelCount = Math.min(channels, sourceBuffer.numberOfChannels);

        const timelineStartSample = Math.floor(clip.timelineStart * sampleRate);
        const sourceStartSample = Math.floor(clip.sourceStart * sampleRate);
        const sourceLengthSamples = Math.floor(clip.sourceDuration * sampleRate);

        for (let ch = 0; ch < sourceChannelCount; ch++) {
          const sourceData = sourceBuffer.getChannelData(ch);
          const destData = outputBuffer.getChannelData(ch);

          for (let s = 0; s < sourceLengthSamples; s++) {
            const destIdx = timelineStartSample + s;
            const sourceIdx = sourceStartSample + s;

            if (destIdx >= 0 && destIdx < length && sourceIdx >= 0 && sourceIdx < sourceBuffer.length) {
              destData[destIdx] += sourceData[sourceIdx] * clip.gain * track.volume;
            }
          }
        }

        this.progress = (i + 1) / clips.length;
      }

      this.progress = 1;
      resolve(outputBuffer);
    });
  }

  getProgress(): number {
    return this.progress;
  }
}
