import type { WaveformViewport } from '@/types';

export class WaveformRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
  }

  resize(width: number, height: number): void {
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = Math.floor(width * dpr);
    this.canvas.height = Math.floor(height * dpr);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  renderWaveform(
    data: { min: Float32Array; max: Float32Array },
    viewport: WaveformViewport,
    clipStart: number,
    clipDuration: number,
    color: string,
    yOffset: number,
    trackHeight: number
  ): void {
    const ctx = this.ctx;
    const { pixelsPerSecond, start: vpStart, duration: vpDuration } = viewport;

    const clipEnd = clipStart + clipDuration;
    const vpEnd = vpStart + vpDuration;

    const visibleStart = Math.max(clipStart, vpStart);
    const visibleEnd = Math.min(clipEnd, vpEnd);

    if (visibleEnd <= visibleStart) return;

    const dataLength = data.min.length;
    const samplesPerDataPoint = clipDuration / dataLength;

    const centerY = yOffset + trackHeight / 2;
    const halfHeight = trackHeight / 2;

    const startPixel = Math.floor((visibleStart - vpStart) * pixelsPerSecond);
    const endPixel = Math.ceil((visibleEnd - vpStart) * pixelsPerSecond);

    ctx.fillStyle = color;

    for (let px = startPixel; px < endPixel; px++) {
      const timeAtPx = vpStart + px / pixelsPerSecond;
      const relTime = timeAtPx - clipStart;
      const dataIndex = Math.floor(relTime / samplesPerDataPoint);

      if (dataIndex < 0 || dataIndex >= dataLength) continue;

      const minVal = data.min[dataIndex];
      const maxVal = data.max[dataIndex];

      const yMin = centerY - Math.max(0, maxVal) * halfHeight;
      const yMax = centerY - Math.min(0, minVal) * halfHeight;

      ctx.fillRect(px, yMin, 1, yMax - yMin + 1);
    }

    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, centerY + 0.5);
    ctx.lineTo(this.canvas.width / (window.devicePixelRatio || 1), centerY + 0.5);
    ctx.stroke();
  }

  clear(): void {
    const { width, height } = this.canvas;
    this.ctx.clearRect(0, 0, width, height);
  }
}
