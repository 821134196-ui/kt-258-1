export class ABLoopController {
  private a: number | null = null;
  private b: number | null = null;
  private enabled = false;

  setA(time: number): void {
    this.a = time;
    if (this.b !== null && this.a > this.b) {
      [this.a, this.b] = [this.b, this.a];
    }
  }

  setB(time: number): void {
    this.b = time;
    if (this.a !== null && this.a > this.b) {
      [this.a, this.b] = [this.b, this.a];
    }
  }

  clear(): void {
    this.a = null;
    this.b = null;
    this.enabled = false;
  }

  toggle(): boolean {
    if (this.a !== null && this.b !== null) {
      this.enabled = !this.enabled;
    }
    return this.enabled;
  }

  isEnabled(): boolean {
    return this.enabled && this.a !== null && this.b !== null;
  }

  getRange(): { a: number; b: number } | null {
    if (this.a === null || this.b === null) return null;
    return { a: this.a, b: this.b };
  }

  shouldLoop(currentTime: number): boolean {
    if (!this.isEnabled() || this.b === null) return false;
    return currentTime >= this.b;
  }

  clampTime(time: number): number {
    if (this.a === null || this.b === null) return time;
    return Math.max(this.a, Math.min(this.b, time));
  }
}
