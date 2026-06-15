export type ToolType = 'select' | 'cut' | 'delete';

export interface WaveformViewport {
  start: number;
  duration: number;
  pixelsPerSecond: number;
  scrollLeft: number;
}

export interface Project {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  duration: number;
  sampleRate: number;
}

export interface Track {
  id: string;
  projectId: string;
  name: string;
  volume: number;
  muted: boolean;
  solo: boolean;
  colorIndex: number;
}

export interface AudioBufferEntity {
  id: string;
  projectId: string;
  fileName: string;
  sampleRate: number;
  channels: number;
  length: number;
  duration: number;
  peakLevel: number;
}

export interface AudioClip {
  id: string;
  trackId: string;
  bufferId: string;
  sourceStart: number;
  sourceDuration: number;
  timelineStart: number;
  gain: number;
  fadeIn: number;
  fadeOut: number;
  muted: boolean;
}

export interface Chapter {
  id: string;
  projectId: string;
  time: number;
  title: string;
  description: string;
  colorIndex: number;
}

export interface CommandSnapshot {
  projectId: string;
  undoStackJson: string;
  redoStackJson: string;
  version: number;
}

export interface WaveformViewport {
  start: number;
  duration: number;
  pixelsPerSecond: number;
}
