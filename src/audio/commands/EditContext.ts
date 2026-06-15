import type { AudioClip, Track, Chapter } from '@/types';
import type { Selection } from './types';

export class EditContext {
  clips: AudioClip[];
  tracks: Track[];
  chapters: Chapter[];
  selection: Selection;

  constructor(
    clips: AudioClip[],
    tracks: Track[],
    chapters: Chapter[],
    selection: Selection,
  ) {
    this.clips = clips;
    this.tracks = tracks;
    this.chapters = chapters;
    this.selection = selection;
  }

  findClip(id: string): AudioClip | undefined {
    return this.clips.find((clip) => clip.id === id);
  }

  findTrack(id: string): Track | undefined {
    return this.tracks.find((track) => track.id === id);
  }

  findChapter(id: string): Chapter | undefined {
    return this.chapters.find((chapter) => chapter.id === id);
  }

  getClipsForTrack(trackId: string): AudioClip[] {
    return this.clips.filter((clip) => clip.trackId === trackId);
  }

  sortClipsByTimeline(): void {
    this.clips.sort((a, b) => a.timelineStart - b.timelineStart);
  }
}
