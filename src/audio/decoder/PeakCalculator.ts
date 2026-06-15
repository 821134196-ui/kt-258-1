export class PeakCalculator {
  async calculatePeaks(
    audioBuffer: AudioBuffer,
    samplesPerPixel: number = 1000
  ): Promise<{ min: Float32Array; max: Float32Array; peakLevel: number }> {
    return new Promise((resolve) => {
      const numberOfChannels = audioBuffer.numberOfChannels;
      const totalSamples = audioBuffer.length;
      const totalPeaks = Math.ceil(totalSamples / samplesPerPixel);

      const min = new Float32Array(totalPeaks);
      const max = new Float32Array(totalPeaks);

      let peakLevel = 0;

      for (let i = 0; i < totalPeaks; i++) {
        const start = i * samplesPerPixel;
        const end = Math.min(start + samplesPerPixel, totalSamples);

        let channelMin = Infinity;
        let channelMax = -Infinity;

        for (let ch = 0; ch < numberOfChannels; ch++) {
          const channelData = audioBuffer.getChannelData(ch);
          for (let j = start; j < end; j++) {
            const sample = channelData[j];
            if (sample < channelMin) channelMin = sample;
            if (sample > channelMax) channelMax = sample;
            const absSample = Math.abs(sample);
            if (absSample > peakLevel) peakLevel = absSample;
          }
        }

        min[i] = channelMin;
        max[i] = channelMax;
      }

      resolve({ min, max, peakLevel });
    });
  }

  calculatePeaksAtLevel(
    audioBuffer: AudioBuffer,
    targetPixelsPerSecond: number,
    sampleRate: number
  ): { min: Float32Array; max: Float32Array } {
    const samplesPerPixel = Math.max(1, Math.floor(sampleRate / targetPixelsPerSecond));
    const numberOfChannels = audioBuffer.numberOfChannels;
    const totalSamples = audioBuffer.length;
    const totalPeaks = Math.ceil(totalSamples / samplesPerPixel);

    const min = new Float32Array(totalPeaks);
    const max = new Float32Array(totalPeaks);

    for (let i = 0; i < totalPeaks; i++) {
      const start = i * samplesPerPixel;
      const end = Math.min(start + samplesPerPixel, totalSamples);

      let channelMin = Infinity;
      let channelMax = -Infinity;

      for (let ch = 0; ch < numberOfChannels; ch++) {
        const channelData = audioBuffer.getChannelData(ch);
        for (let j = start; j < end; j++) {
          const sample = channelData[j];
          if (sample < channelMin) channelMin = sample;
          if (sample > channelMax) channelMax = sample;
        }
      }

      min[i] = channelMin;
      max[i] = channelMax;
    }

    return { min, max };
  }
}
