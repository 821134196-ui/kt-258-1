import type { Project, Track, AudioClip, Chapter, AudioBufferEntity } from '@/types';

interface ExportData {
  project: Project;
  tracks: Track[];
  clips: AudioClip[];
  chapters: Chapter[];
  buffers: AudioBufferEntity[];
  version: number;
}

export class ProjectExporter {
  private static readonly VERSION = 1;

  exportToJSON(
    project: Project,
    tracks: Track[],
    clips: AudioClip[],
    chapters: Chapter[],
    buffers: AudioBufferEntity[]
  ): string {
    const data: ExportData = {
      project,
      tracks,
      clips,
      chapters,
      buffers,
      version: ProjectExporter.VERSION,
    };
    return JSON.stringify(data, null, 2);
  }

  importFromJSON(json: string): {
    project: Project;
    tracks: Track[];
    clips: AudioClip[];
    chapters: Chapter[];
    buffers: AudioBufferEntity[];
  } {
    const data = JSON.parse(json) as ExportData;

    if (!data || typeof data !== 'object') {
      throw new Error('Invalid JSON data');
    }

    if (!data.project || typeof data.project !== 'object') {
      throw new Error('Missing or invalid project field');
    }
    if (!Array.isArray(data.tracks)) {
      throw new Error('Missing or invalid tracks field');
    }
    if (!Array.isArray(data.clips)) {
      throw new Error('Missing or invalid clips field');
    }
    if (!Array.isArray(data.chapters)) {
      throw new Error('Missing or invalid chapters field');
    }
    if (!Array.isArray(data.buffers)) {
      throw new Error('Missing or invalid buffers field');
    }

    const requiredProjectFields: (keyof Project)[] = ['id', 'name', 'createdAt', 'updatedAt', 'duration', 'sampleRate'];
    for (const field of requiredProjectFields) {
      if (!(field in data.project)) {
        throw new Error(`Project missing required field: ${field}`);
      }
    }

    const requiredTrackFields: (keyof Track)[] = ['id', 'projectId', 'name', 'volume', 'muted', 'solo', 'colorIndex'];
    for (const track of data.tracks) {
      for (const field of requiredTrackFields) {
        if (!(field in track)) {
          throw new Error(`Track missing required field: ${field}`);
        }
      }
    }

    const requiredClipFields: (keyof AudioClip)[] = [
      'id', 'trackId', 'bufferId', 'sourceStart', 'sourceDuration',
      'timelineStart', 'gain', 'fadeIn', 'fadeOut', 'muted',
    ];
    for (const clip of data.clips) {
      for (const field of requiredClipFields) {
        if (!(field in clip)) {
          throw new Error(`Clip missing required field: ${field}`);
        }
      }
    }

    const requiredChapterFields: (keyof Chapter)[] = ['id', 'projectId', 'time', 'title', 'description', 'colorIndex'];
    for (const chapter of data.chapters) {
      for (const field of requiredChapterFields) {
        if (!(field in chapter)) {
          throw new Error(`Chapter missing required field: ${field}`);
        }
      }
    }

    const requiredBufferFields: (keyof AudioBufferEntity)[] = [
      'id', 'projectId', 'fileName', 'sampleRate', 'channels', 'length', 'duration', 'peakLevel',
    ];
    for (const buffer of data.buffers) {
      for (const field of requiredBufferFields) {
        if (!(field in buffer)) {
          throw new Error(`Buffer missing required field: ${field}`);
        }
      }
    }

    return {
      project: data.project,
      tracks: data.tracks,
      clips: data.clips,
      chapters: data.chapters,
      buffers: data.buffers,
    };
  }
}
