import { create } from 'zustand';
import type { Track, AudioClip, WaveformViewport } from '@/types';
import type { IEditCommand, Selection, IEditCommandHandlers } from '@/audio/commands/types';
import { CommandStack } from '@/audio/commands/CommandStack';
import { EditContext } from '@/audio/commands/EditContext';

interface EditorState {
  projectId: string | null;
  tracks: Track[];
  clips: AudioClip[];
  commandStack: CommandStack;
  editContext: EditContext;
  selection: Selection;
  viewport: WaveformViewport;
  canUndo: boolean;
  canRedo: boolean;
  init: (projectId: string, tracks: Track[], clips: AudioClip[]) => void;
  setSelection: (sel: Selection) => void;
  setViewport: (vp: Partial<WaveformViewport>) => void;
  executeCommand: (command: IEditCommand, handlers: IEditCommandHandlers) => void;
  undo: () => void;
  redo: () => void;
  zoom: (factor: number, centerTime?: number) => void;
  scroll: (deltaSeconds: number) => void;
}

const commandHandlers = new WeakMap<IEditCommand, IEditCommandHandlers>();

const defaultSelection: Selection = {
  trackId: null,
  startTime: 0,
  endTime: 0,
};

const defaultViewport: WaveformViewport = {
  start: 0,
  duration: 60,
  pixelsPerSecond: 100,
  scrollLeft: 0,
};

const initialCommandStack = new CommandStack();
const initialEditContext = new EditContext([], [], [], defaultSelection);

export const useEditorStore = create<EditorState>((set, get) => ({
  projectId: null,
  tracks: [],
  clips: [],
  commandStack: initialCommandStack,
  editContext: initialEditContext,
  selection: defaultSelection,
  viewport: defaultViewport,
  canUndo: false,
  canRedo: false,

  init: (projectId: string, tracks: Track[], clips: AudioClip[]) => {
    const commandStack = new CommandStack();
    const editContext = new EditContext(clips, tracks, [], defaultSelection);

    const updateCanUndoRedo = () => {
      set({
        canUndo: commandStack.canUndo(),
        canRedo: commandStack.canRedo(),
      });
    };

    commandStack.subscribe(updateCanUndoRedo);

    set({
      projectId,
      tracks,
      clips,
      commandStack,
      editContext,
      selection: defaultSelection,
      viewport: defaultViewport,
      canUndo: false,
      canRedo: false,
    });
  },

  setSelection: (sel: Selection) => {
    set((state) => {
      state.editContext.selection = sel;
      return { selection: sel };
    });
  },

  setViewport: (vp: Partial<WaveformViewport>) => {
    set((state) => ({
      viewport: { ...state.viewport, ...vp },
    }));
  },

  executeCommand: (command: IEditCommand, handlers: IEditCommandHandlers) => {
    const { commandStack, editContext, clips } = get();
    commandHandlers.set(command, handlers);
    const cmdWithHandlers: IEditCommand = {
      ...command,
      apply: (ctx) => handlers.apply(ctx),
      unapply: (ctx) => handlers.unapply(ctx),
    };
    commandStack.execute(cmdWithHandlers, editContext);
    set({ clips: [...editContext.clips] });
  },

  undo: () => {
    const { commandStack, editContext } = get();
    commandStack.undo(editContext);
    set({ clips: [...editContext.clips] });
  },

  redo: () => {
    const { commandStack, editContext } = get();
    commandStack.redo(editContext);
    set({ clips: [...editContext.clips] });
  },

  zoom: (factor: number, centerTime?: number) => {
    const { viewport } = get();
    const center = centerTime ?? viewport.start + viewport.duration / 2;
    const newDuration = Math.max(1, viewport.duration / factor);
    const newStart = Math.max(0, center - newDuration / 2);
    set({
      viewport: {
        ...viewport,
        start: newStart,
        duration: newDuration,
        pixelsPerSecond: viewport.pixelsPerSecond * factor,
      },
    });
  },

  scroll: (deltaSeconds: number) => {
    const { viewport } = get();
    const newStart = Math.max(0, viewport.start + deltaSeconds);
    set({
      viewport: {
        ...viewport,
        start: newStart,
      },
    });
  },
}));
