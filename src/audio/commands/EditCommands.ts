import type { AudioClip, Chapter } from '@/types';
import { uuid } from '@/utils/uuid';
import type { Selection } from './types';
import type { EditContext } from './EditContext';

function dbToGain(db: number): number {
  return Math.pow(10, db / 20);
}

function cloneClip(clip: AudioClip): AudioClip {
  return { ...clip };
}

function cloneChapter(chapter: Chapter): Chapter {
  return { ...chapter };
}

export function cmdCut(clipId: string, cutTime: number) {
  let originalClip: AudioClip | undefined;
  let newClip1Id: string;
  let newClip2Id: string;

  return {
    apply(ctx: EditContext): void {
      originalClip = ctx.findClip(clipId);
      if (!originalClip) return;

      const relativeCut = cutTime - originalClip.sourceStart;
      if (relativeCut <= 0 || relativeCut >= originalClip.sourceDuration) return;

      newClip1Id = uuid();
      newClip2Id = uuid();

      const clip1: AudioClip = {
        ...cloneClip(originalClip),
        id: newClip1Id,
        sourceDuration: relativeCut,
        fadeOut: 0,
      };

      const clip2: AudioClip = {
        ...cloneClip(originalClip),
        id: newClip2Id,
        sourceStart: cutTime,
        sourceDuration: originalClip.sourceDuration - relativeCut,
        timelineStart: originalClip.timelineStart + relativeCut,
        fadeIn: 0,
      };

      const idx = ctx.clips.findIndex((c) => c.id === clipId);
      if (idx !== -1) {
        ctx.clips.splice(idx, 1, clip1, clip2);
      }
    },
    unapply(ctx: EditContext): void {
      if (!originalClip) return;

      ctx.clips = ctx.clips.filter((c) => c.id !== newClip1Id && c.id !== newClip2Id);
      ctx.clips.push(cloneClip(originalClip));
    },
  };
}

export function cmdDeleteSelection(selection: Selection) {
  const removedClips: AudioClip[] = [];
  const modifiedOriginals: AudioClip[] = [];

  return {
    apply(ctx: EditContext): void {
      removedClips.length = 0;
      modifiedOriginals.length = 0;

      const clipsToProcess = selection.trackId
        ? ctx.getClipsForTrack(selection.trackId)
        : [...ctx.clips];

      for (const clip of clipsToProcess) {
        const clipEnd = clip.timelineStart + clip.sourceDuration;

        if (clip.timelineStart >= selection.startTime && clipEnd <= selection.endTime) {
          removedClips.push(cloneClip(clip));
          const idx = ctx.clips.findIndex((c) => c.id === clip.id);
          if (idx !== -1) ctx.clips.splice(idx, 1);
        } else if (clip.timelineStart < selection.startTime && clipEnd > selection.endTime) {
          modifiedOriginals.push(cloneClip(clip));
          const leftDuration = selection.startTime - clip.timelineStart;
          const rightStart = selection.endTime;
          const rightDuration = clipEnd - selection.endTime;

          const leftClip: AudioClip = {
            ...cloneClip(clip),
            sourceDuration: leftDuration,
          };

          const rightClip: AudioClip = {
            ...cloneClip(clip),
            id: uuid(),
            sourceStart: clip.sourceStart + leftDuration,
            sourceDuration: rightDuration,
            timelineStart: rightStart,
          };

          const idx = ctx.clips.findIndex((c) => c.id === clip.id);
          if (idx !== -1) {
            ctx.clips.splice(idx, 1, leftClip, rightClip);
          }
        } else if (clip.timelineStart < selection.startTime && clipEnd > selection.startTime && clipEnd <= selection.endTime) {
          modifiedOriginals.push(cloneClip(clip));
          const newDuration = selection.startTime - clip.timelineStart;
          const idx = ctx.clips.findIndex((c) => c.id === clip.id);
          if (idx !== -1) {
            ctx.clips[idx] = {
              ...ctx.clips[idx],
              sourceDuration: newDuration,
            };
          }
        } else if (clip.timelineStart >= selection.startTime && clip.timelineStart < selection.endTime && clipEnd > selection.endTime) {
          modifiedOriginals.push(cloneClip(clip));
          const offset = selection.endTime - clip.timelineStart;
          const idx = ctx.clips.findIndex((c) => c.id === clip.id);
          if (idx !== -1) {
            ctx.clips[idx] = {
              ...ctx.clips[idx],
              sourceStart: clip.sourceStart + offset,
              sourceDuration: clip.sourceDuration - offset,
              timelineStart: selection.endTime,
            };
          }
        }
      }
    },
    unapply(ctx: EditContext): void {
      for (const clip of removedClips) {
        ctx.clips.push(cloneClip(clip));
      }
      for (const original of modifiedOriginals) {
        const idx = ctx.clips.findIndex((c) => c.id === original.id);
        if (idx !== -1) {
          ctx.clips[idx] = cloneClip(original);
        } else {
          ctx.clips.push(cloneClip(original));
        }
      }
    },
  };
}

export function cmdSplitAtPlayhead(time: number) {
  const splitPairs: { originalId: string; leftId: string; rightId: string; original: AudioClip }[] = [];

  return {
    apply(ctx: EditContext): void {
      splitPairs.length = 0;

      for (const clip of [...ctx.clips]) {
        const clipEnd = clip.timelineStart + clip.sourceDuration;
        if (time > clip.timelineStart && time < clipEnd) {
          const relativeCut = time - clip.timelineStart;
          const leftId = uuid();
          const rightId = uuid();

          splitPairs.push({ originalId: clip.id, leftId, rightId, original: cloneClip(clip) });

          const leftClip: AudioClip = {
            ...cloneClip(clip),
            id: leftId,
            sourceDuration: relativeCut,
            fadeOut: 0,
          };

          const rightClip: AudioClip = {
            ...cloneClip(clip),
            id: rightId,
            sourceStart: clip.sourceStart + relativeCut,
            sourceDuration: clip.sourceDuration - relativeCut,
            timelineStart: time,
            fadeIn: 0,
          };

          const idx = ctx.clips.findIndex((c) => c.id === clip.id);
          if (idx !== -1) {
            ctx.clips.splice(idx, 1, leftClip, rightClip);
          }
        }
      }
    },
    unapply(ctx: EditContext): void {
      for (const pair of splitPairs) {
        ctx.clips = ctx.clips.filter((c) => c.id !== pair.leftId && c.id !== pair.rightId);
        ctx.clips.push(cloneClip(pair.original));
      }
    },
  };
}

export function cmdMerge(clips: AudioClip[]) {
  let mergedClip: AudioClip | undefined;
  const originalClips: AudioClip[] = [];

  return {
    apply(ctx: EditContext): void {
      if (clips.length < 2) return;
      originalClips.length = 0;

      const sorted = [...clips].sort((a, b) => a.timelineStart - b.timelineStart);
      const first = sorted[0];
      const last = sorted[sorted.length - 1];

      mergedClip = {
        ...cloneClip(first),
        id: uuid(),
        sourceDuration: last.timelineStart + last.sourceDuration - first.timelineStart,
        fadeIn: first.fadeIn,
        fadeOut: last.fadeOut,
      };

      for (const clip of sorted) {
        originalClips.push(cloneClip(clip));
        const idx = ctx.clips.findIndex((c) => c.id === clip.id);
        if (idx !== -1) ctx.clips.splice(idx, 1);
      }

      ctx.clips.push(cloneClip(mergedClip));
    },
    unapply(ctx: EditContext): void {
      if (!mergedClip) return;

      const idx = ctx.clips.findIndex((c) => c.id === mergedClip!.id);
      if (idx !== -1) ctx.clips.splice(idx, 1);

      for (const clip of originalClips) {
        ctx.clips.push(cloneClip(clip));
      }
    },
  };
}

export function cmdFadeIn(clipId: string, duration: number) {
  let originalFadeIn: number | undefined;

  return {
    apply(ctx: EditContext): void {
      const clip = ctx.findClip(clipId);
      if (!clip) return;
      originalFadeIn = clip.fadeIn;
      clip.fadeIn = duration;
    },
    unapply(ctx: EditContext): void {
      const clip = ctx.findClip(clipId);
      if (!clip || originalFadeIn === undefined) return;
      clip.fadeIn = originalFadeIn;
    },
  };
}

export function cmdFadeOut(clipId: string, duration: number) {
  let originalFadeOut: number | undefined;

  return {
    apply(ctx: EditContext): void {
      const clip = ctx.findClip(clipId);
      if (!clip) return;
      originalFadeOut = clip.fadeOut;
      clip.fadeOut = duration;
    },
    unapply(ctx: EditContext): void {
      const clip = ctx.findClip(clipId);
      if (!clip || originalFadeOut === undefined) return;
      clip.fadeOut = originalFadeOut;
    },
  };
}

export function cmdGain(clipId: string, gainDb: number) {
  let originalGain: number | undefined;

  return {
    apply(ctx: EditContext): void {
      const clip = ctx.findClip(clipId);
      if (!clip) return;
      originalGain = clip.gain;
      clip.gain = dbToGain(gainDb);
    },
    unapply(ctx: EditContext): void {
      const clip = ctx.findClip(clipId);
      if (!clip || originalGain === undefined) return;
      clip.gain = originalGain;
    },
  };
}

export function cmdAddClip(clip: AudioClip) {
  return {
    apply(ctx: EditContext): void {
      ctx.clips.push(cloneClip(clip));
    },
    unapply(ctx: EditContext): void {
      const idx = ctx.clips.findIndex((c) => c.id === clip.id);
      if (idx !== -1) ctx.clips.splice(idx, 1);
    },
  };
}

export function cmdRemoveClip(clipId: string) {
  let removedClip: AudioClip | undefined;

  return {
    apply(ctx: EditContext): void {
      const idx = ctx.clips.findIndex((c) => c.id === clipId);
      if (idx !== -1) {
        removedClip = cloneClip(ctx.clips[idx]);
        ctx.clips.splice(idx, 1);
      }
    },
    unapply(ctx: EditContext): void {
      if (removedClip) {
        ctx.clips.push(cloneClip(removedClip));
      }
    },
  };
}

export function cmdMoveClip(clipId: string, newTimelineStart: number) {
  let originalTimelineStart: number | undefined;

  return {
    apply(ctx: EditContext): void {
      const clip = ctx.findClip(clipId);
      if (!clip) return;
      originalTimelineStart = clip.timelineStart;
      clip.timelineStart = newTimelineStart;
    },
    unapply(ctx: EditContext): void {
      const clip = ctx.findClip(clipId);
      if (!clip || originalTimelineStart === undefined) return;
      clip.timelineStart = originalTimelineStart;
    },
  };
}

export function cmdAddChapter(chapter: Chapter) {
  return {
    apply(ctx: EditContext): void {
      ctx.chapters.push(cloneChapter(chapter));
    },
    unapply(ctx: EditContext): void {
      const idx = ctx.chapters.findIndex((c) => c.id === chapter.id);
      if (idx !== -1) ctx.chapters.splice(idx, 1);
    },
  };
}

export function cmdUpdateChapter(chapterId: string, updates: Partial<Chapter>) {
  let originalChapter: Chapter | undefined;

  return {
    apply(ctx: EditContext): void {
      const chapter = ctx.findChapter(chapterId);
      if (!chapter) return;
      originalChapter = cloneChapter(chapter);
      Object.assign(chapter, updates);
    },
    unapply(ctx: EditContext): void {
      if (!originalChapter) return;
      const chapter = ctx.findChapter(chapterId);
      if (!chapter) return;
      Object.assign(chapter, originalChapter);
    },
  };
}

export function cmdDeleteChapter(chapterId: string) {
  let removedChapter: Chapter | undefined;

  return {
    apply(ctx: EditContext): void {
      const idx = ctx.chapters.findIndex((c) => c.id === chapterId);
      if (idx !== -1) {
        removedChapter = cloneChapter(ctx.chapters[idx]);
        ctx.chapters.splice(idx, 1);
      }
    },
    unapply(ctx: EditContext): void {
      if (removedChapter) {
        ctx.chapters.push(cloneChapter(removedChapter));
      }
    },
  };
}
