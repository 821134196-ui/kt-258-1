import { create } from 'zustand';
import type { Chapter } from '@/types';
import { uuid } from '@/utils/uuid';
import { ChapterService } from '@/audio/chapters/ChapterService';
import { useEditorStore } from './useEditorStore';
import { cmdAddChapter, cmdUpdateChapter, cmdDeleteChapter } from '@/audio/commands/EditCommands';
import { createCommand } from '@/audio/commands/types';

interface ChapterState {
  service: ChapterService;
  chapters: Chapter[];
  init: (chapters: Chapter[]) => void;
  addChapter: (time: number, title: string, description?: string) => void;
  updateChapter: (id: string, updates: Partial<Chapter>) => void;
  deleteChapter: (id: string) => void;
  jumpToChapter: (id: string) => number | null;
}

export const useChapterStore = create<ChapterState>((set, get) => ({
  service: new ChapterService(),
  chapters: [],

  init: (chapters: Chapter[]) => {
    const service = new ChapterService(chapters);
    set({ service, chapters: service.getAll() });
  },

  addChapter: (time: number, title: string, description = '') => {
    const { service } = get();
    const editorState = useEditorStore.getState();
    const projectId = editorState.projectId;

    const chapter: Chapter = {
      id: uuid(),
      projectId: projectId ?? '',
      time,
      title,
      description,
      colorIndex: 0,
    };

    const handlers = cmdAddChapter(chapter);
    const command = createCommand('addChapter', { chapter }, {}, handlers);

    editorState.executeCommand(command, handlers);
    service.add(time, title, description);
    service.update(chapter.id, { id: chapter.id, projectId: projectId ?? '' });

    set({ chapters: service.getAll() });
  },

  updateChapter: (id: string, updates: Partial<Chapter>) => {
    const { service } = get();
    const editorState = useEditorStore.getState();

    const handlers = cmdUpdateChapter(id, updates);
    const command = createCommand('updateChapter', { id, updates }, {}, handlers);

    editorState.executeCommand(command, handlers);
    service.update(id, updates);

    set({ chapters: service.getAll() });
  },

  deleteChapter: (id: string) => {
    const { service } = get();
    const editorState = useEditorStore.getState();

    const handlers = cmdDeleteChapter(id);
    const command = createCommand('deleteChapter', { id }, {}, handlers);

    editorState.executeCommand(command, handlers);
    service.remove(id);

    set({ chapters: service.getAll() });
  },

  jumpToChapter: (id: string) => {
    const { chapters } = get();
    const chapter = chapters.find((c) => c.id === id);
    return chapter ? chapter.time : null;
  },
}));
