export class WaveformCache {
  private caches: Map<string, Map<number, { min: Float32Array; max: Float32Array }>> = new Map();

  get(bufferId: string, pixelsPerSecond: number): { min: Float32Array; max: Float32Array } | undefined {
    const bufferCache = this.caches.get(bufferId);
    if (!bufferCache) return undefined;
    return bufferCache.get(pixelsPerSecond);
  }

  set(bufferId: string, pixelsPerSecond: number, data: { min: Float32Array; max: Float32Array }): void {
    let bufferCache = this.caches.get(bufferId);
    if (!bufferCache) {
      bufferCache = new Map();
      this.caches.set(bufferId, bufferCache);
    }
    bufferCache.set(pixelsPerSecond, data);
  }

  clear(bufferId?: string): void {
    if (bufferId) {
      this.caches.delete(bufferId);
    } else {
      this.caches.clear();
    }
  }

  downsample(source: { min: Float32Array; max: Float32Array }, ratio: number): { min: Float32Array; max: Float32Array } {
    const integerRatio = Math.max(1, Math.floor(ratio));
    const sourceLength = source.min.length;
    const targetLength = Math.ceil(sourceLength / integerRatio);

    const min = new Float32Array(targetLength);
    const max = new Float32Array(targetLength);

    for (let i = 0; i < targetLength; i++) {
      const start = i * integerRatio;
      const end = Math.min(start + integerRatio, sourceLength);

      let minVal = Infinity;
      let maxVal = -Infinity;

      for (let j = start; j < end; j++) {
        if (source.min[j] < minVal) minVal = source.min[j];
        if (source.max[j] > maxVal) maxVal = source.max[j];
      }

      min[i] = minVal;
      max[i] = maxVal;
    }

    return { min, max };
  }
}
