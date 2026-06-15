import { useState } from 'react';
import { X, FileJson, FileText, Rss, Music } from 'lucide-react';
import { useUIStore } from '@/stores/useUIStore';
import { useEditorStore } from '@/stores/useEditorStore';
import { useProjectStore } from '@/stores/useProjectStore';
import { useChapterStore } from '@/stores/useChapterStore';
import { ChapterExporter } from '@/audio/chapters/ChapterExporter';
import { ProjectExporter } from '@/audio/export/ProjectExporter';
import { OfflineRenderer } from '@/audio/export/OfflineRenderer';
import { AudioEncoder } from '@/audio/export/AudioEncoder';
import { cn } from '@/lib/utils';

type ExportTab = 'project' | 'chapters' | 'audio';
type AudioFormat = 'wav' | 'mp3';

const ExportDialog = () => {
  const { showExportModal, toggleExportModal } = useUIStore();
  const { tracks, clips } = useEditorStore();
  const { projects, currentProjectId } = useProjectStore();
  const { chapters } = useChapterStore();

  const [activeTab, setActiveTab] = useState<ExportTab>('project');
  const [audioFormat, setAudioFormat] = useState<AudioFormat>('wav');
  const [exportProgress, setExportProgress] = useState(0);
  const [isExporting, setIsExporting] = useState(false);

  const currentProject = projects.find((p) => p.id === currentProjectId);

  const projectExporter = new ProjectExporter();
  const audioEncoder = new AudioEncoder();
  const offlineRenderer = new OfflineRenderer();

  const handleExportProject = () => {
    if (!currentProject) return;
    const json = projectExporter.exportToJSON(
      currentProject,
      tracks,
      clips,
      chapters,
      []
    );
    const blob = new Blob([json], { type: 'application/json' });
    audioEncoder.downloadBlob(blob, `${currentProject.name || 'project'}.json`);
  };

  const handleExportChaptersJSON = () => {
    const json = ChapterExporter.toJSON(chapters);
    const blob = new Blob([json], { type: 'application/json' });
    audioEncoder.downloadBlob(blob, 'chapters.json');
  };

  const handleExportChaptersMarkdown = () => {
    const md = ChapterExporter.toMarkdown(chapters);
    const blob = new Blob([md], { type: 'text/markdown' });
    audioEncoder.downloadBlob(blob, 'chapters.md');
  };

  const handleExportChaptersRSS = () => {
    const rss = ChapterExporter.toPodcastNamespace(chapters);
    const blob = new Blob([rss], { type: 'application/xml' });
    audioEncoder.downloadBlob(blob, 'chapters-rss.xml');
  };

  const handleExportAudio = async () => {
    if (!currentProject || isExporting) return;

    setIsExporting(true);
    setExportProgress(0);

    try {
      const bufferGetter = (id: string) => undefined;

      const audioBuffer = await offlineRenderer.render(
        {
          clips,
          tracks,
          sampleRate: currentProject.sampleRate,
          duration: currentProject.duration,
        },
        bufferGetter
      );

      setExportProgress(0.5);

      let blob: Blob;
      if (audioFormat === 'mp3') {
        blob = await audioEncoder.encodeMP3(audioBuffer);
      } else {
        blob = await audioEncoder.encodeWAV(audioBuffer);
      }

      setExportProgress(1);

      const ext = audioFormat === 'mp3' ? 'mp3' : 'wav';
      audioEncoder.downloadBlob(blob, `${currentProject.name || 'audio'}.${ext}`);
    } catch (error) {
      console.error('Export failed:', error);
    } finally {
      setTimeout(() => {
        setIsExporting(false);
        setExportProgress(0);
      }, 500);
    }
  };

  if (!showExportModal) return null;

  const tabs: { id: ExportTab; label: string; icon: typeof FileJson }[] = [
    { id: 'project', label: '工程', icon: FileJson },
    { id: 'chapters', label: '章节', icon: FileText },
    { id: 'audio', label: '音频', icon: Music },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div
        className="absolute inset-0 bg-black/60"
        onClick={toggleExportModal}
      />
      <div className="relative w-full max-w-lg bg-panel border border-default rounded-lg shadow-2xl animate-fade-in">
        <div className="flex items-center justify-between px-4 py-3 border-b border-default">
          <h2 className="text-sm font-semibold text-text-primary">导出</h2>
          <button
            onClick={toggleExportModal}
            className="p-1 rounded text-text-secondary hover:text-text-primary hover:bg-hover transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex border-b border-default">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm transition-colors border-b-2',
                activeTab === tab.id
                  ? 'text-text-primary border-accent-wave bg-sub/50'
                  : 'text-text-secondary border-transparent hover:text-text-primary hover:bg-hover'
              )}
            >
              <tab.icon size={16} />
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-4 min-h-[240px]">
          {activeTab === 'project' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-medium text-text-primary mb-2">导出工程文件</h3>
                <p className="text-xs text-text-muted mb-4">
                  将当前工程导出为 JSON 格式，包含所有轨道、剪辑、章节信息。
                </p>
              </div>
              <button
                onClick={handleExportProject}
                disabled={!currentProject}
                className={cn(
                  'w-full py-2.5 text-sm rounded bg-accent-button text-white hover:opacity-90 transition-opacity font-medium flex items-center justify-center gap-2',
                  !currentProject && 'opacity-50 cursor-not-allowed'
                )}
              >
                <FileJson size={16} />
                导出工程 JSON
              </button>
            </div>
          )}

          {activeTab === 'chapters' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-medium text-text-primary mb-2">导出章节</h3>
                <p className="text-xs text-text-muted mb-4">
                  支持多种格式导出章节数据。
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={handleExportChaptersJSON}
                  disabled={chapters.length === 0}
                  className={cn(
                    'flex flex-col items-center gap-1.5 p-3 rounded border border-default text-text-secondary hover:text-text-primary hover:bg-hover transition-colors',
                    chapters.length === 0 && 'opacity-50 cursor-not-allowed'
                  )}
                >
                  <FileJson size={20} />
                  <span className="text-xs">JSON</span>
                </button>
                <button
                  onClick={handleExportChaptersMarkdown}
                  disabled={chapters.length === 0}
                  className={cn(
                    'flex flex-col items-center gap-1.5 p-3 rounded border border-default text-text-secondary hover:text-text-primary hover:bg-hover transition-colors',
                    chapters.length === 0 && 'opacity-50 cursor-not-allowed'
                  )}
                >
                  <FileText size={20} />
                  <span className="text-xs">Markdown</span>
                </button>
                <button
                  onClick={handleExportChaptersRSS}
                  disabled={chapters.length === 0}
                  className={cn(
                    'flex flex-col items-center gap-1.5 p-3 rounded border border-default text-text-secondary hover:text-text-primary hover:bg-hover transition-colors',
                    chapters.length === 0 && 'opacity-50 cursor-not-allowed'
                  )}
                >
                  <Rss size={20} />
                  <span className="text-xs">Podcast RSS</span>
                </button>
              </div>
            </div>
          )}

          {activeTab === 'audio' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-medium text-text-primary mb-2">导出音频</h3>
              </div>
              <div className="space-y-3">
                <div>
                  <label className="text-xs text-text-secondary mb-1.5 block">格式</label>
                  <div className="flex gap-2">
                    {(['wav', 'mp3'] as AudioFormat[]).map((fmt) => (
                      <button
                        key={fmt}
                        onClick={() => setAudioFormat(fmt)}
                        className={cn(
                          'flex-1 py-2 text-sm rounded border transition-colors uppercase font-mono',
                          audioFormat === fmt
                            ? 'border-accent-wave bg-sub text-text-primary'
                            : 'border-default text-text-secondary hover:text-text-primary hover:bg-hover'
                        )}
                      >
                        {fmt}
                      </button>
                    ))}
                  </div>
                </div>
                <p className="text-xs text-text-muted">
                  MP3 为占位实现，实际输出 WAV 格式。建议使用 WAV。
                </p>
                {isExporting && (
                  <div className="space-y-1.5">
                    <div className="h-2 bg-sub rounded-full overflow-hidden">
                      <div
                        className="h-full bg-accent-button transition-all duration-300"
                        style={{ width: `${exportProgress * 100}%` }}
                      />
                    </div>
                    <p className="text-xs text-text-muted text-center">
                      导出中... {Math.round(exportProgress * 100)}%
                    </p>
                  </div>
                )}
                <button
                  onClick={handleExportAudio}
                  disabled={isExporting || !currentProject}
                  className={cn(
                    'w-full py-2.5 text-sm rounded bg-accent-button text-white hover:opacity-90 transition-opacity font-medium',
                    (isExporting || !currentProject) && 'opacity-50 cursor-not-allowed'
                  )}
                >
                  {isExporting ? '导出中...' : '开始导出'}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="px-4 py-3 border-t border-default flex justify-end">
          <button
            onClick={toggleExportModal}
            className="px-4 py-1.5 text-sm rounded border border-default text-text-secondary hover:text-text-primary hover:bg-hover transition-colors"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  );
};

export default ExportDialog;
