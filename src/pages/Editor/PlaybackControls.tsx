import { Play, Pause, SkipBack, SkipForward, Volume2, Repeat, X } from 'lucide-react';
import { usePlaybackStore } from '@/stores/usePlaybackStore';
import { useChapterStore } from '@/stores/useChapterStore';
import { formatTime } from '@/utils/time';
import { cn } from '@/lib/utils';

const PLAYBACK_RATES = [0.5, 0.75, 1, 1.25, 1.5, 2];

const PlaybackControls = () => {
  const {
    isPlaying,
    currentTime,
    duration,
    volume,
    playbackRate,
    loopA,
    loopB,
    isLooping,
    togglePlay,
    seek,
    setVolume,
    setPlaybackRate,
    setLoopA,
    setLoopB,
    toggleLoop,
    clearLoop,
  } = usePlaybackStore();

  const { chapters } = useChapterStore();

  const handlePrevChapter = () => {
    const sortedChapters = [...chapters].sort((a, b) => a.time - b.time);
    const prev = sortedChapters.filter((c) => c.time < currentTime - 0.5).pop();
    if (prev) {
      seek(prev.time);
    } else {
      seek(0);
    }
  };

  const handleNextChapter = () => {
    const sortedChapters = [...chapters].sort((a, b) => a.time - b.time);
    const next = sortedChapters.find((c) => c.time > currentTime + 0.5);
    if (next) {
      seek(next.time);
    }
  };

  const handleSetLoopA = () => {
    setLoopA(currentTime);
  };

  const handleSetLoopB = () => {
    setLoopB(currentTime);
  };

  return (
    <div className="h-control bg-panel border-t border-default flex items-center px-4 gap-4">
      <div className="flex items-center gap-1">
        <button
          onClick={handlePrevChapter}
          className="p-2 rounded text-text-secondary hover:text-text-primary hover:bg-hover transition-colors"
          title="上一章节"
        >
          <SkipBack size={18} />
        </button>
        <button
          onClick={handleNextChapter}
          className="p-2 rounded text-text-secondary hover:text-text-primary hover:bg-hover transition-colors"
          title="下一章节"
        >
          <SkipForward size={18} />
        </button>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center">
        <div className="flex items-center gap-4">
          <button
            onClick={togglePlay}
            className={cn(
              'w-12 h-12 rounded-full bg-accent-button text-white flex items-center justify-center hover:opacity-90 transition-opacity shadow-lg'
            )}
          >
            {isPlaying ? <Pause size={22} /> : <Play size={22} className="ml-0.5" />}
          </button>
        </div>
        <div className="font-mono text-sm text-text-primary mt-1">
          <span>{formatTime(currentTime, true)}</span>
          <span className="text-text-muted mx-1">/</span>
          <span className="text-text-secondary">{formatTime(duration, true)}</span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1 bg-sub rounded p-0.5">
          <button
            onClick={handleSetLoopA}
            className={cn(
              'px-2 py-1 text-xs rounded transition-colors font-mono',
              loopA !== null
                ? 'bg-active text-text-primary'
                : 'text-text-secondary hover:text-text-primary hover:bg-hover'
            )}
            title="设置循环起点 A"
          >
            A
          </button>
          <button
            onClick={handleSetLoopB}
            className={cn(
              'px-2 py-1 text-xs rounded transition-colors font-mono',
              loopB !== null
                ? 'bg-active text-text-primary'
                : 'text-text-secondary hover:text-text-primary hover:bg-hover'
            )}
            title="设置循环终点 B"
          >
            B
          </button>
          <button
            onClick={clearLoop}
            className="p-1 rounded text-text-secondary hover:text-text-primary hover:bg-hover transition-colors"
            title="清除循环"
          >
            <X size={14} />
          </button>
          <div className="w-px h-4 bg-border-default mx-0.5" />
          <button
            onClick={toggleLoop}
            className={cn(
              'p-1 rounded transition-colors',
              isLooping
                ? 'bg-active text-accent-button'
                : 'text-text-secondary hover:text-text-primary hover:bg-hover'
            )}
            title="循环开关"
          >
            <Repeat size={14} />
          </button>
        </div>

        <div className="flex items-center gap-0.5 bg-sub rounded p-0.5">
          {PLAYBACK_RATES.map((rate) => (
            <button
              key={rate}
              onClick={() => setPlaybackRate(rate)}
              className={cn(
                'px-1.5 py-1 text-xs rounded font-mono transition-colors',
                playbackRate === rate
                  ? 'bg-active text-text-primary'
                  : 'text-text-secondary hover:text-text-primary hover:bg-hover'
              )}
            >
              {rate}x
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 w-32">
          <Volume2 size={16} className="text-text-secondary flex-shrink-0" />
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            className="flex-1"
          />
        </div>
      </div>
    </div>
  );
};

export default PlaybackControls;
