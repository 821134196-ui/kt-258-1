import { ArrowLeft, Undo2, Redo2, MousePointer2, Scissors, ZoomIn, Save, Upload } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useEditorStore } from '@/stores/useEditorStore';
import { useUIStore } from '@/stores/useUIStore';
import { useProjectStore } from '@/stores/useProjectStore';
import { cn } from '@/lib/utils';
import type { ToolType } from '@/types';

type ToolbarTool = ToolType | 'zoom';

const Toolbar = () => {
  const navigate = useNavigate();
  const { canUndo, canRedo, undo, redo, zoom } = useEditorStore();
  const { activeTool, setActiveTool, toggleExportModal } = useUIStore();
  const { projects, currentProjectId } = useProjectStore();

  const currentProject = projects.find((p) => p.id === currentProjectId);

  const handleSave = () => {
    console.log('Save project');
  };

  const tools: { id: ToolbarTool; icon: typeof MousePointer2; label: string }[] = [
    { id: 'select', icon: MousePointer2, label: '选择' },
    { id: 'cut', icon: Scissors, label: '切割' },
    { id: 'zoom', icon: ZoomIn, label: '缩放' },
  ];

  const handleToolClick = (toolId: ToolbarTool) => {
    if (toolId === 'zoom') {
      zoom(1.2);
    } else {
      setActiveTool(toolId);
    }
  };

  const isToolActive = (toolId: ToolbarTool) => {
    if (toolId === 'zoom') return false;
    return activeTool === toolId;
  };

  return (
    <div className="h-12 bg-panel border-b border-default flex items-center px-3 gap-3">
      <div className="flex items-center gap-2">
        <button
          onClick={() => navigate('/')}
          className="p-2 rounded hover:bg-hover text-text-secondary hover:text-text-primary transition-colors"
        >
          <ArrowLeft size={18} />
        </button>
        <div className="h-6 w-px bg-border-default" />
        <span className="text-sm font-medium text-text-primary">
          {currentProject?.name || '未命名工程'}
        </span>
      </div>

      <div className="flex-1 flex items-center justify-center gap-1">
        <div className="flex items-center gap-0.5 bg-sub rounded p-0.5">
          <button
            onClick={undo}
            disabled={!canUndo}
            className={cn(
              'p-2 rounded transition-colors',
              canUndo
                ? 'hover:bg-hover text-text-secondary hover:text-text-primary'
                : 'text-text-muted cursor-not-allowed'
            )}
          >
            <Undo2 size={18} />
          </button>
          <button
            onClick={redo}
            disabled={!canRedo}
            className={cn(
              'p-2 rounded transition-colors',
              canRedo
                ? 'hover:bg-hover text-text-secondary hover:text-text-primary'
                : 'text-text-muted cursor-not-allowed'
            )}
          >
            <Redo2 size={18} />
          </button>
        </div>

        <div className="w-4" />

        <div className="flex items-center gap-0.5 bg-sub rounded p-0.5">
          {tools.map((tool) => (
            <button
              key={tool.id}
              onClick={() => handleToolClick(tool.id)}
              className={cn(
                'p-2 rounded transition-colors',
                isToolActive(tool.id)
                  ? 'bg-active text-text-primary'
                  : 'text-text-secondary hover:text-text-primary hover:bg-hover'
              )}
              title={tool.label}
            >
              <tool.icon size={18} />
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={handleSave}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded text-sm text-text-secondary hover:text-text-primary hover:bg-hover transition-colors"
        >
          <Save size={16} />
          保存
        </button>
        <button
          onClick={toggleExportModal}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded text-sm bg-accent-button text-white hover:opacity-90 transition-opacity"
        >
          <Upload size={16} />
          导出
        </button>
      </div>
    </div>
  );
};

export default Toolbar;
