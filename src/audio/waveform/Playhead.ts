export class Playhead {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
  }

  renderPlayhead(x: number, height: number): void {
    const ctx = this.ctx;
    const px = Math.floor(x) + 0.5;
    ctx.strokeStyle = '#ff0000';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px, 0);
    ctx.lineTo(px, height);
    ctx.stroke();
  }

  renderSelection(startX: number, endX: number, height: number): void {
    const ctx = this.ctx;
    const left = Math.min(startX, endX);
    const right = Math.max(startX, endX);
    const width = right - left;
    if (width <= 0) return;
    ctx.fillStyle = 'rgba(255, 165, 0, 0.3)';
    ctx.fillRect(left, 0, width, height);
    ctx.strokeStyle = 'rgba(255, 165, 0, 0.8)';
    ctx.lineWidth = 1;
    const leftPx = Math.floor(left) + 0.5;
    const rightPx = Math.floor(right) + 0.5;
    ctx.beginPath();
    ctx.moveTo(leftPx, 0);
    ctx.lineTo(leftPx, height);
    ctx.moveTo(rightPx, 0);
    ctx.lineTo(rightPx, height);
    ctx.stroke();
  }

  renderChapterMark(x: number, height: number, color: string): void {
    const ctx = this.ctx;
    const px = Math.floor(x);
    const triangleSize = 8;
    ctx.fillStyle = color || '#00ff00';
    ctx.beginPath();
    ctx.moveTo(px, 0);
    ctx.lineTo(px + triangleSize, 0);
    ctx.lineTo(px, triangleSize);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = color || '#00ff00';
    ctx.lineWidth = 1;
    const lineX = px + 0.5;
    ctx.beginPath();
    ctx.moveTo(lineX, 0);
    ctx.lineTo(lineX, height);
    ctx.stroke();
  }
}
