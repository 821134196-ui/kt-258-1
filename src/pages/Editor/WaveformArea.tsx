import { useRef, useEffect, useState, useCallback } from 'react';
import { useEditorStore } from '@/stores/useEditorStore';
import { usePlaybackStore } from '@/stores/usePlaybackStore';
import { useChapterStore } from '@/stores/useChapterStore';
import { useUIStore } from '@/stores/useUIStore';
import { WaveformRenderer } from '@/audio/waveform/WaveformRenderer';
import { TimeRuler } from '@/audio/waveform/TimeRuler';
import { Playhead } from '@/audio/waveform/Playhead';
import { PeakBlobStorage } from '@/services/storage/PeakBlobStorage';
import TrackLane from './TrackLane';
import { cn } from '@/lib/utils';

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

interface WaveformAreaProps {
  onRender?: () => void;
}

const WaveformArea = ({ onRender }: WaveformAreaProps) => {
  const { viewport, selection, setSelection, tracks, clips, zoom, scroll } = useEditorStore();
  const { currentTime, seek, duration } = usePlaybackStore();
  const { chapters } = useChapterStore();
  const { activeTool } = useUIStore();

  const rulerCanvasRef = useRef<HTMLCanvasElement>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const trackCanvasRefs = useRef<Map<string, HTMLCanvasElement>>(new Map());
  const trackRenderers = useRef<Map<string, WaveformRenderer>>(new Map());

  const timeRulerRef = useRef<TimeRuler | null>(null);
  const playheadRef = useRef<Playhead | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState<number | null>(null);

  const peaksCache = useRef<Map<string, { min: Float32Array; max: Float32Array }>>(new Map());

  const timeToPixel = useCallback(
    (time: number) => {
      return (time - viewport.start) * viewport.pixelsPerSecond;
    },
    [viewport.start, viewport.pixelsPerSecond]
  );

  const pixelToTime = useCallback(
    (pixel: number) => {
      return viewport.start + pixel / viewport.pixelsPerSecond;
    },
    [viewport.start, viewport.pixelsPerSecond]
  );

  const loadPeaks = useCallback(async (bufferId: string) => {
    if (peaksCache.current.has(bufferId)) {
      return peaksCache.current.get(bufferId)!;
    }
    try {
      const peaks = await PeakBlobStorage.loadPeaks(bufferId);
      if (peaks) {
        peaksCache.current.set(bufferId, peaks);
        return peaks;
      }
    } catch (e) {
      console.error('Failed to load peaks:', e);
    }
    return null;
  }, []);

  const renderTrack = useCallback(
    async (trackId: string, canvas: HTMLCanvasElement) => {
      const track = tracks.find((t) => t.id === trackId);
      if (!track) return;

      let renderer = trackRenderers.current.get(trackId);
      if (!renderer) {
        renderer = new WaveformRenderer(canvas);
        trackRenderers.current.set(trackId, renderer);
      }

      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      renderer.resize(rect.width, rect.height);

      const trackClips = clips.filter((c) => c.trackId === trackId);
      const trackHeight = rect.height;
      const trackColor = TRACK_COLORS[track.colorIndex % TRACK_COLORS.length];

      for (const clip of trackClips) {
        const peaks = await loadPeaks(clip.bufferId);
        if (peaks) {
          renderer.renderWaveform(
            peaks,
            viewport,
            clip.timelineStart,
            clip.sourceDuration,
            clip.muted ? '#6e7681' : trackColor,
            0,
            trackHeight
          );
        }
      }

      const ctx = renderer['ctx'];
      const dprScaledWidth = rect.width * dpr;
      ctx.clearRect(0, 0, dprScaledWidth, rect.height * dpr);

      for (const clip of trackClips) {
        const peaks = await loadPeaks(clip.bufferId);
        if (peaks) {
          renderer.renderWaveform(
            peaks,
            viewport,
            clip.timelineStart,
            clip.sourceDuration,
            clip.muted ? '#6e7681' : trackColor,
            0,
            trackHeight
          );
        }
      }
    },
    [tracks, clips, viewport, loadPeaks]
  );

  const handleTrackCanvasReady = useCallback(
    (trackId: string) => (canvas: HTMLCanvasElement) => {
      trackCanvasRefs.current.set(trackId, canvas);
      renderTrack(trackId, canvas);
    },
    [renderTrack]
  );

  useEffect(() => {
    if (!rulerCanvasRef.current) return;

    if (!timeRulerRef.current) {
      timeRulerRef.current = new TimeRuler(rulerCanvasRef.current);
    }

    const canvas = rulerCanvasRef.current;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.floor(rect.width * dpr);
    canvas.height = Math.floor(rect.height * dpr);
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    timeRulerRef.current.render(viewport, duration || 60);
  }, [viewport, duration]);

  useEffect(() => {
    if (!overlayCanvasRef.current) return;

    if (!playheadRef.current) {
      playheadRef.current = new Playhead(overlayCanvasRef.current);
    }

    const canvas = overlayCanvasRef.current;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.floor(rect.width * dpr);
    canvas.height = Math.floor(rect.height * dpr);
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, rect.width, rect.height);
    }

    if (selection.startTime !== selection.endTime) {
      const startX = timeToPixel(selection.startTime);
      const endX = timeToPixel(selection.endTime);
      playheadRef.current.renderSelection(startX, endX, rect.height);
    }

    for (const chapter of chapters) {
      const x = timeToPixel(chapter.time);
      if (x >= 0 && x <= rect.width) {
        const color = CHAPTER_COLORS[chapter.colorIndex % CHAPTER_COLORS.length];
        playheadRef.current.renderChapterMark(x, rect.height, color);
      }
    }

    const playheadX = timeToPixel(currentTime);
    if (playheadX >= 0 && playheadX <= rect.width) {
      playheadRef.current.renderPlayhead(playheadX, rect.height);
    }

    onRender?.();
  }, [viewport, currentTime, selection, chapters, timeToPixel, onRender]);

  useEffect(() => {
    tracks.forEach((track) => {
      const canvas = trackCanvasRefs.current.get(track.id);
      if (canvas) {
        renderTrack(track.id, canvas);
      }
    });
  }, [tracks, clips, viewport, renderTrack]);

  const handleMouseDown = (e: React.MouseEvent) => {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const x = e.clientX - rect.left;
    const time = pixelToTime(x);

    if (activeTool === 'select') {
      setIsDragging(true);
      setDragStart(time);
      setSelection({
        trackId: null,
        startTime: time,
        endTime: time,
      });
    } else {
      seek(Math.max(0, time));
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || dragStart === null) return;

    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const x = e.clientX - rect.left;
    const time = pixelToTime(x);

    setSelection({
      trackId: null,
      startTime: Math.min(dragStart, time),
      endTime: Math.max(dragStart, time),
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    setDragStart(null);
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();

    if (e.ctrlKey || e.metaKey) {
      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
      const x = e.clientX - rect.left;
      const centerTime = pixelToTime(x);
      const factor = e.deltaY < 0 ? 1.1 : 0.9;
      zoom(factor, centerTime);
    } else if (e.shiftKey) {
      const deltaSeconds = (e.deltaX || e.deltaY) * 0.01;
      scroll(deltaSeconds);
    } else {
      const deltaSeconds = e.deltaY * 0.02;
      scroll(deltaSeconds);
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-base overflow-hidden">
      <div className="h-ruler bg-panel border-b border-default flex-shrink-0 relative">
        <div className="w-48 bg-panel border-r border-default h-full absolute left-0 top-0 z-10" />
        <canvas
          ref={rulerCanvasRef}
          className="absolute inset-0 w-full h-full"
        />
      </div>

      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-auto relative"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
      >
        <div className="relative min-w-full">
          {tracks.map((track) => (
            <TrackLane
              key={track.id}
              track={track}
              onRenderCanvas={handleTrackCanvasReady(track.id)}
            />
          ))}

          <canvas
            ref={overlayCanvasRef}
            className={cn(
              'absolute top-0 left-0 w-full pointer-events-none',
              'ml-48'
            )}
            style={{
              height: tracks.length * 120,
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default WaveformArea;
