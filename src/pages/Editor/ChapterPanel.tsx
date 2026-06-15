import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { useChapterStore } from '@/stores/useChapterStore';
import { usePlaybackStore } from '@/stores/usePlaybackStore';
import { formatTime } from '@/utils/time';
import { ChapterExporter } from '@/audio/chapters/ChapterExporter';
import { AudioEncoder } from '@/audio/export/AudioEncoder';
import { cn } from '@/lib/utils';

const CHAPTER_COLORS = [
  '#f78166',
  '#58a6ff',
  '#3fb950',
  '#d2a8ff',
  '#ffa657',
  '#ff7b72',
  '#a5d6ff',
  '#7ee787',
];

const ChapterPanel = () => {
  const { chapters, addChapter, updateChapter, deleteChapter } = useChapterStore();
  const { currentTime, seek } = usePlaybackStore();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');

  const encoder = new AudioEncoder();

  const handleAddChapter = () => {
    const time = currentTime || 0;
    addChapter(time, `章节 ${chapters.length + 1}`, '');
  };

  const handleSeek = (time: number) => {
    seek(time);
  };

  const handleStartEdit = (id: string, title: string, description: string) => {
    setEditingId(id);
    setEditTitle(title);
    setEditDesc(description);
  };

  const handleSaveEdit = (id: string) => {
    updateChapter(id, { title: editTitle, description: editDesc });
    setEditingId(null);
  };

  const handleExportJSON = () => {
    const json = ChapterExporter.toJSON(chapters);
    const blob = new Blob([json], { type: 'application/json' });
    encoder.downloadBlob(blob, 'chapters.json');
  };

  const handleExportMarkdown = () => {
    const md = ChapterExporter.toMarkdown(chapters);
    const blob = new Blob([md], { type: 'text/markdown' });
    encoder.downloadBlob(blob, 'chapters.md');
  };

  const handleExportRSS = () => {
    const rss = ChapterExporter.toPodcastNamespace(chapters);
    const blob = new Blob([rss], { type: 'application/xml' });
    encoder.downloadBlob(blob, 'chapters-rss.xml');
  };

  return (
    <div className="w-sidebar bg-panel border-l border-default flex flex-col h-full">
      <div className="p-4 border-b border-default flex items-center justify-between">
        <h2 className="text-sm font-semibold text-text-primary">章节</h2>
        <button
          onClick={handleAddChapter}
          className="p-1.5 rounded text-text-secondary hover:text-text-primary hover:bg-hover transition-colors"
          title="添加章节 (I)"
        >
          <Plus size={16} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {chapters.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full px-4 text-center">
            <p className="text-sm text-text-muted">暂无章节</p>
            <p className="text-xs text-text-muted mt-1">按 I 键在播放头位置添加</p>
          </div>
        ) : (
          <div className="divide-y divide-border-subtle">
            {chapters
              .sort((a, b) => a.time - b.time)
              .map((chapter) => (
                <div
                  key={chapter.id}
                  className="p-3 hover:bg-hover transition-colors group"
                >
                  <div className="flex items-start gap-2">
                    <div
                      className="w-2.5 h-2.5 rounded-full mt-1.5 flex-shrink-0"
                      style={{
                        backgroundColor: CHAPTER_COLORS[chapter.colorIndex % CHAPTER_COLORS.length],
                      }}
                    />
                    <div className="flex-1 min-w-0">
                      <button
                        onClick={() => handleSeek(chapter.time)}
                        className="text-xs font-mono text-accent-wave hover:underline mb-1"
                      >
                        {formatTime(chapter.time)}
                      </button>
                      {editingId === chapter.id ? (
                        <div className="space-y-1.5">
                          <input
                            type="text"
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            onBlur={() => handleSaveEdit(chapter.id)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleSaveEdit(chapter.id);
                              if (e.key === 'Escape') setEditingId(null);
                            }}
                            autoFocus
                            className="w-full px-2 py-1 text-sm bg-sub border border-border-focus rounded text-text-primary outline-none"
                          />
                          <input
                            type="text"
                            value={editDesc}
                            onChange={(e) => setEditDesc(e.target.value)}
                            onBlur={() => handleSaveEdit(chapter.id)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleSaveEdit(chapter.id);
                              if (e.key === 'Escape') setEditingId(null);
                            }}
                            placeholder="描述"
                            className="w-full px-2 py-1 text-xs bg-sub border border-default rounded text-text-secondary outline-none focus:border-border-focus"
                          />
                        </div>
                      ) : (
                        <div
                          onDoubleClick={() =>
                            handleStartEdit(chapter.id, chapter.title, chapter.description)
                          }
                        >
                          <div className="text-sm text-text-primary truncate">
                            {chapter.title}
                          </div>
                          {chapter.description && (
                            <div className="text-xs text-text-muted mt-0.5 truncate">
                              {chapter.description}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => deleteChapter(chapter.id)}
                      className={cn(
                        'p-1 rounded text-text-muted hover:text-text-primary hover:bg-active transition-colors opacity-0 group-hover:opacity-100',
                      )}
                      title="删除章节"
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>

      <div className="border-t border-default">
        <div className="p-3 flex gap-2">
          <button
            onClick={handleExportJSON}
            disabled={chapters.length === 0}
            className={cn(
              'flex-1 py-1.5 text-xs rounded border border-default text-text-secondary hover:text-text-primary hover:bg-active transition-colors',
              chapters.length === 0 && 'opacity-50 cursor-not-allowed'
            )}
          >
            JSON
          </button>
          <button
            onClick={handleExportMarkdown}
            disabled={chapters.length === 0}
            className={cn(
              'flex-1 py-1.5 text-xs rounded border border-default text-text-secondary hover:text-text-primary hover:bg-active transition-colors',
              chapters.length === 0 && 'opacity-50 cursor-not-allowed'
            )}
          >
            Markdown
          </button>
          <button
            onClick={handleExportRSS}
            disabled={chapters.length === 0}
            className={cn(
              'flex-1 py-1.5 text-xs rounded border border-default text-text-secondary hover:text-text-primary hover:bg-active transition-colors',
              chapters.length === 0 && 'opacity-50 cursor-not-allowed'
            )}
          >
            Podcast RSS
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChapterPanel;
