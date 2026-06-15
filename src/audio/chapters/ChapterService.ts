import { uuid } from '@/utils/uuid';
import type { Chapter } from '@/types';

export class ChapterService {
  private chapters: Chapter[];

  constructor(chapters: Chapter[] = []) {
    this.chapters = [...chapters];
    this.sort();
  }

  getAll(): Chapter[] {
    return [...this.chapters];
  }

  getAt(time: number, tolerance = 0.1): Chapter | undefined {
    return this.chapters.find((c) => Math.abs(c.time - time) <= tolerance);
  }

  add(time: number, title: string, description = '', colorIndex = 0): Chapter {
    const chapter: Chapter = {
      id: uuid(),
      projectId: '',
      time,
      title,
      description,
      colorIndex,
    };
    this.chapters.push(chapter);
    this.sort();
    return chapter;
  }

  update(id: string, updates: Partial<Chapter>): Chapter | undefined {
    const index = this.chapters.findIndex((c) => c.id === id);
    if (index === -1) return undefined;
    this.chapters[index] = { ...this.chapters[index], ...updates };
    this.sort();
    return this.chapters[index];
  }

  remove(id: string): boolean {
    const index = this.chapters.findIndex((c) => c.id === id);
    if (index === -1) return false;
    this.chapters.splice(index, 1);
    return true;
  }

  sort(): void {
    this.chapters.sort((a, b) => a.time - b.time);
  }

  getPrevious(currentTime: number): Chapter | undefined {
    let result: Chapter | undefined;
    for (const chapter of this.chapters) {
      if (chapter.time < currentTime) {
        result = chapter;
      } else {
        break;
      }
    }
    return result;
  }

  getNext(currentTime: number): Chapter | undefined {
    return this.chapters.find((c) => c.time > currentTime);
  }
}
