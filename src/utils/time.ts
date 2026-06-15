export function formatTime(seconds: number, withMs = false): string {
  const totalSeconds = Math.max(0, seconds);
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  if (withMs) {
    const ms = Math.floor((totalSeconds - Math.floor(totalSeconds)) * 1000);
    const mmm = String(ms).padStart(3, '0');
    return `${mm}:${ss}.${mmm}`;
  }
  return `${mm}:${ss}`;
}

export function formatTimeLong(seconds: number): string {
  const totalSeconds = Math.max(0, seconds);
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = Math.floor(totalSeconds % 60);
  const hh = String(hrs).padStart(2, '0');
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export function parseTime(str: string): number {
  const parts = str.split(':').map(Number);
  if (parts.some(isNaN)) return 0;
  if (parts.length === 3) {
    const [h, m, s] = parts;
    return h * 3600 + m * 60 + s;
  }
  if (parts.length === 2) {
    const [m, s] = parts;
    return m * 60 + s;
  }
  return parts[0] || 0;
}
