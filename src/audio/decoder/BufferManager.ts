export class BufferManager {
  private buffers: Map<string, { buffer: AudioBuffer; refCount: number }> = new Map();

  register(id: string, buffer: AudioBuffer): void {
    if (this.buffers.has(id)) {
      const entry = this.buffers.get(id)!;
      entry.buffer = buffer;
      return;
    }
    this.buffers.set(id, { buffer, refCount: 1 });
  }

  get(id: string): AudioBuffer | undefined {
    return this.buffers.get(id)?.buffer;
  }

  retain(id: string): void {
    const entry = this.buffers.get(id);
    if (entry) {
      entry.refCount++;
    }
  }

  release(id: string): void {
    const entry = this.buffers.get(id);
    if (!entry) {
      return;
    }
    entry.refCount--;
    if (entry.refCount <= 0) {
      this.buffers.delete(id);
    }
  }

  releaseAll(): void {
    this.buffers.clear();
  }
}
