import type { WaveformViewport } from '@/types';

const SCALE_STEPS = [
  0.001, 0.005, 0.01, 0.05, 0.1, 0.5,
  1, 5, 10, 30,
  60, 5 * 60, 10 * 60, 30 * 60,
  60 * 60
];

export class TimeRuler {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
  }

  private formatTime(seconds: number): string {
    const absSeconds = Math.abs(seconds);
    const h = Math.floor(absSeconds / 3600);
    const m = Math.floor((absSeconds % 3600) / 60);
    const s = Math.floor(absSeconds % 60);
    const ms = Math.floor((absSeconds - Math.floor(absSeconds)) * 1000);
    const sign = seconds < 0 ? '-' : '';

    if (h > 0) {
      return `${sign}${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    }
    if (absSeconds >= 60) {
      return `${sign}${m}:${s.toString().padStart(2, '0')}`;
    }
    if (absSeconds >= 1) {
      return `${sign}${s}.${ms.toString().padStart(3, '0').slice(0, 1)}`;
    }
    return `${sign}${ms}ms`;
  }

  private chooseScale(minPixelsPerLabel: number, pixelsPerSecond: number): number {
    for (let i = SCALE_STEPS.length - 1; i >= 0; i--) {
      const step = SCALE_STEPS[i];
      const pixelsPerStep = step * pixelsPerSecond;
      if (pixelsPerStep >= minPixelsPerLabel) {
        return step;
      }
    }
    return SCALE_STEPS[0];
  }

  render(viewport: WaveformViewport, totalDuration: number): void {
    const ctx = this.ctx;
    const { width, height } = this.canvas;

    ctx.clearRect(0, 0, width, height);

    const { start, duration, pixelsPerSecond } = viewport;
    const end = start + duration;

    const majorStep = this.chooseScale(80, pixelsPerSecond);
    const minorSteps = [majorStep / 10, majorStep / 5, majorStep / 2];
    let minorStep = majorStep / 10;
    for (const step of minorSteps) {
      if (step * pixelsPerSecond >= 5) {
        minorStep = step;
        break;
      }
    }

    ctx.font = '11px system-ui, sans-serif';
    ctx.textBaseline = 'top';

    const minorStart = Math.ceil(start / minorStep) * minorStep;
    for (let t = minorStart; t <= end; t += minorStep) {
      if (t < 0 || t > totalDuration) continue;
      const x = Math.floor((t - start) * pixelsPerSecond) + 0.5;
      ctx.strokeStyle = 'rgba(128, 128, 128, 0.3)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, height * 0.6);
      ctx.lineTo(x, height - 1);
      ctx.stroke();
    }

    const majorStart = Math.ceil(start / majorStep) * majorStep;
    for (let t = majorStart; t <= end; t += majorStep) {
      if (t < 0 || t > totalDuration) continue;
      const x = Math.floor((t - start) * pixelsPerSecond) + 0.5;
      ctx.strokeStyle = 'rgba(128, 128, 128, 0.8)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, height * 0.3);
      ctx.lineTo(x, height - 1);
      ctx.stroke();

      const label = this.formatTime(t);
      const metrics = ctx.measureText(label);
      const labelX = x + 4;
      if (labelX + metrics.width < width) {
        ctx.fillStyle = 'rgba(200, 200, 200, 0.9)';
        ctx.fillText(label, labelX, 2);
      }
    }
  }
}
