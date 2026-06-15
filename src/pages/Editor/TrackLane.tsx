import { useState, useRef, useEffect } from 'react';
import type { Track } from '@/types';
import { cn } from '@/lib/utils';

interface TrackLaneProps {
  track: Track;
  onRenderCanvas?: (canvas: HTMLCanvasElement) => void;
}

const TRACK_COLORS = [
  '#58a6ff',
  '#f78166',
  '#3fb950',
  '#d2a8ff',
  '#ffa657',
  '#ff7b72',
  '#a5d6ff',
  '#7ee787',
];

const TrackLane = ({ track, onRenderCanvas }: TrackLaneProps) => {
  const [isEditingName, setIsEditingName] = useState(false);
  const [trackName, setTrackName] = useState(track.name);
  const [isMuted, setIsMuted] = useState(track.muted);
  const [isSolo, setIsSolo] = useState(track.solo);
  const [volume, setVolume] = useState(track.volume);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const trackColor = TRACK_COLORS[track.colorIndex % TRACK_COLORS.length];

  useEffect(() => {
    if (canvasRef.current && onRenderCanvas) {
      onRenderCanvas(canvasRef.current);
    }
  }, [onRenderCanvas]);

  const handleNameDoubleClick = () => {
    setIsEditingName(true);
  };

  const handleNameBlur = () => {
    setIsEditingName(false);
  };

  const handleNameKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      setIsEditingName(false);
    }
    if (e.key === 'Escape') {
      setTrackName(track.name);
      setIsEditingName(false);
    }
  };

  return (
    <div className="flex h-track border-b border-default">
      <div className="w-48 bg-panel border-r border-default flex flex-col p-2 gap-2">
        <div className="flex items-center gap-1.5">
          <div
            className="w-2 h-2 rounded-full flex-shrink-0"
            style={{ backgroundColor: trackColor }}
          />
          {isEditingName ? (
            <input
              type="text"
              value={trackName}
              onChange={(e) => setTrackName(e.target.value)}
              onBlur={handleNameBlur}
              onKeyDown={handleNameKeyDown}
              autoFocus
              className="flex-1 px-1.5 py-0.5 text-sm bg-sub border border-border-focus rounded text-text-primary outline-none min-w-0"
            />
          ) : (
            <span
              onDoubleClick={handleNameDoubleClick}
              className="text-sm text-text-primary truncate cursor-text flex-1"
              title="双击重命名"
            >
              {trackName}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setIsMuted(!isMuted)}
            className={cn(
              'w-7 h-6 text-xs font-bold rounded transition-colors',
              isMuted
                ? 'bg-accent-select text-white'
                : 'bg-sub text-text-secondary hover:text-text-primary hover:bg-hover'
            )}
            title="静音 (M)"
          >
            M
          </button>
          <button
            onClick={() => setIsSolo(!isSolo)}
            className={cn(
              'w-7 h-6 text-xs font-bold rounded transition-colors',
              isSolo
                ? 'bg-accent-chapter text-white'
                : 'bg-sub text-text-secondary hover:text-text-primary hover:bg-hover'
            )}
            title="独奏 (S)"
          >
            S
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-text-muted w-5">Vol</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            className="flex-1"
          />
          <span className="text-xs text-text-muted w-8 text-right font-mono">
            {Math.round(volume * 100)}
          </span>
        </div>
      </div>

      <div className="flex-1 relative bg-base overflow-hidden">
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full"
        />
      </div>
    </div>
  );
};

export default TrackLane;
