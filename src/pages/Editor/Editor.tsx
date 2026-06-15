import { useEffect, useRef } from 'react';
import { useParams, Navigate } from 'react-router-dom';
import Toolbar from './Toolbar';
import EffectsPanel from './EffectsPanel';
import ChapterPanel from './ChapterPanel';
import PlaybackControls from './PlaybackControls';
import WaveformArea from './WaveformArea';
import ExportDialog from './ExportDialog';
import { useProjectStore } from '@/stores/useProjectStore';
import { useEditorStore } from '@/stores/useEditorStore';
import { usePlaybackStore } from '@/stores/usePlaybackStore';
import { useChapterStore } from '@/stores/useChapterStore';
import { useUIStore } from '@/stores/useUIStore';
import { HotkeyManager } from '@/services/hotkeys/HotkeyManager';
import { BufferManager } from '@/audio/decoder/BufferManager';
import { ProjectRepository } from '@/services/storage/ProjectRepository';
import { cmdDeleteSelection } from '@/audio/commands/EditCommands';
import { createCommand } from '@/audio/commands/types';
import { cn } from '@/lib/utils';

const Editor = () => {
  const { projectId } = useParams<{ projectId: string }>();

  const { isLoading, error, loadProject, currentProjectId, projects } = useProjectStore();
  const { init: initEditor, undo, redo, selection, executeCommand, commandStack, clips, tracks } = useEditorStore();
  const { init: initPlayback, togglePlay, seek, dispose: disposePlayback, setLoopA, setLoopB, currentTime } = usePlaybackStore();
  const { init: initChapters, addChapter, chapters } = useChapterStore();
  const { sidebarLeftOpen, sidebarRightOpen, setActiveTool, toggleExportModal } = useUIStore();

  const bufferManagerRef = useRef<BufferManager | null>(null);
  const hotkeyManagerRef = useRef<HotkeyManager | null>(null);
  const detachHotkeysRef = useRef<(() => void) | null>(null);
  const initializedRef = useRef(false);

  useEffect(() => {
    if (!projectId) return;

    const init = async () => {
      await loadProject(projectId);

      const result = await ProjectRepository.getProject(projectId);
      if (!result) return;

      const { tracks, clips, chapters, buffers, project } = result;

      initEditor(projectId, tracks, clips);
      initChapters(chapters);

      const bufferManager = new BufferManager();
      bufferManagerRef.current = bufferManager;

      const bufferMap = new Map<string, AudioBuffer>();
      buffers.forEach((b) => {
        const buf = bufferManager.get(b.id);
        if (buf) {
          bufferMap.set(b.id, buf);
        }
      });

      const bufferGetter = (id: string): AudioBuffer | undefined => {
        const fromMap = bufferMap.get(id);
        if (fromMap) return fromMap;
        return bufferManager.get(id);
      };

      await initPlayback(bufferGetter);

      const engine = usePlaybackStore.getState().engine;
      if (engine) {
        engine.setTotalDuration(project.duration);
      }

      initializedRef.current = true;
    };

    init();

    return () => {
      initializedRef.current = false;
    };
  }, [projectId, loadProject, initEditor, initChapters, initPlayback]);

  useEffect(() => {
    if (!initializedRef.current) return;

    const hotkeyManager = new HotkeyManager();
    hotkeyManagerRef.current = hotkeyManager;

    const handleSeekBackward = () => {
      const t = usePlaybackStore.getState().currentTime;
      seek(Math.max(0, t - 5));
    };

    const handleSeekForward = () => {
      const t = usePlaybackStore.getState().currentTime;
      const d = usePlaybackStore.getState().duration;
      seek(Math.min(d, t + 5));
    };

    const handleAddChapter = () => {
      const t = usePlaybackStore.getState().currentTime;
      addChapter(t, '新章节', '');
    };

    const handleDeleteSelection = () => {
      const editorState = useEditorStore.getState();
      const sel = editorState.selection;
      if (sel.startTime === sel.endTime) return;

      const handlers = cmdDeleteSelection(sel);
      const command = createCommand('deleteSelection', { selection: sel }, {}, handlers);
      editorState.executeCommand(command, handlers);
    };

    const handleSave = async () => {
      const editorState = useEditorStore.getState();
      const chapterState = useChapterStore.getState();
      const projId = editorState.projectId;
      if (!projId) return;

      await ProjectRepository.updateProject({ id: projId, updatedAt: Date.now() });
      await ProjectRepository.saveClips(editorState.clips);
      await ProjectRepository.saveChapters(chapterState.chapters);

      const snapshot = editorState.commandStack.serialize();
      await ProjectRepository.saveCommandSnapshot(projId, { ...snapshot, version: 1 });
    };

    const handleSetLoopA = () => {
      const t = usePlaybackStore.getState().currentTime;
      setLoopA(t);
    };

    const handleSetLoopB = () => {
      const t = usePlaybackStore.getState().currentTime;
      setLoopB(t);
    };

    hotkeyManager.bind('togglePlay', togglePlay);
    hotkeyManager.bind('undo', undo);
    hotkeyManager.bind('redo', redo);
    hotkeyManager.bind('seekBackward', handleSeekBackward);
    hotkeyManager.bind('seekForward', handleSeekForward);
    hotkeyManager.bind('toolSelect', () => setActiveTool('select'));
    hotkeyManager.bind('toolCut', () => setActiveTool('cut'));
    hotkeyManager.bind('toolZoom', () => setActiveTool('select'));
    hotkeyManager.bind('addChapter', handleAddChapter);
    hotkeyManager.bind('deleteSelection', handleDeleteSelection);
    hotkeyManager.bind('save', handleSave);
    hotkeyManager.bind('export', toggleExportModal);
    hotkeyManager.bind('setLoopA', handleSetLoopA);
    hotkeyManager.bind('setLoopB', handleSetLoopB);

    detachHotkeysRef.current = hotkeyManager.attach(window);

    return () => {
      if (detachHotkeysRef.current) {
        detachHotkeysRef.current();
        detachHotkeysRef.current = null;
      }
      hotkeyManagerRef.current = null;
    };
  }, [initializedRef.current, togglePlay, undo, redo, seek, setActiveTool, addChapter, setLoopA, setLoopB, toggleExportModal]);

  useEffect(() => {
    return () => {
      const cleanup = async () => {
        if (initializedRef.current) {
          const editorState = useEditorStore.getState();
          const chapterState = useChapterStore.getState();
          const projId = editorState.projectId;
          if (projId) {
            try {
              await ProjectRepository.updateProject({ id: projId, updatedAt: Date.now() });
              await ProjectRepository.saveClips(editorState.clips);
              await ProjectRepository.saveChapters(chapterState.chapters);
              const snapshot = editorState.commandStack.serialize();
              await ProjectRepository.saveCommandSnapshot(projId, { ...snapshot, version: 1 });
            } catch {
              // ignore
            }
          }
          await disposePlayback();
          if (bufferManagerRef.current) {
            bufferManagerRef.current.releaseAll();
            bufferManagerRef.current = null;
          }
        }
      };
      cleanup();
    };
  }, []);

  if (!projectId) {
    return <Navigate to="/" replace />;
  }

  if (error) {
    return <Navigate to="/" replace />;
  }

  if (isLoading || !initializedRef.current) {
    return (
      <div className="h-screen w-screen flex flex-col overflow-hidden bg-base">
        <div className="h-12 bg-panel border-b border-default animate-pulse" />
        <div className="flex-1 flex overflow-hidden">
          <div className={cn(
            'bg-panel border-r border-default animate-pulse transition-all duration-200',
            sidebarLeftOpen ? 'w-sidebar' : 'w-12'
          )} />
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="h-ruler bg-panel border-b border-default animate-pulse" />
            <div className="flex-1 bg-base animate-pulse" />
          </div>
          <div className={cn(
            'bg-panel border-l border-default animate-pulse transition-all duration-200',
            sidebarRightOpen ? 'w-sidebar' : 'w-12'
          )} />
        </div>
        <div className="h-control bg-panel border-t border-default animate-pulse" />
      </div>
    );
  }

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-base">
      <Toolbar />
      <div className="flex-1 overflow-hidden flex">
        <div className={cn(
          'transition-all duration-200 flex-shrink-0',
          sidebarLeftOpen ? 'w-sidebar' : 'w-12'
        )}>
          {sidebarLeftOpen && <EffectsPanel />}
        </div>
        <div className="flex-1 overflow-auto">
          <WaveformArea />
        </div>
        <div className={cn(
          'transition-all duration-200 flex-shrink-0',
          sidebarRightOpen ? 'w-sidebar' : 'w-12'
        )}>
          {sidebarRightOpen && <ChapterPanel />}
        </div>
      </div>
      <PlaybackControls />
      <ExportDialog />
    </div>
  );
};

export default Editor;
