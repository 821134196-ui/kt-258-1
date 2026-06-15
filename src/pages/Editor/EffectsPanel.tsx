import { useState } from 'react';
import { Mic, Volume2, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

const Toggle = ({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) => (
  <button
    onClick={() => onChange(!checked)}
    className={cn(
      'relative w-10 h-5 rounded-full transition-colors',
      checked ? 'bg-accent-button' : 'bg-bg-active'
    )}
  >
    <span
      className={cn(
        'absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform',
        checked ? 'translate-x-5' : 'translate-x-0.5'
      )}
    />
  </button>
);

const Slider = ({
  value,
  onChange,
  min,
  max,
  step = 1,
}: {
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
}) => (
  <input
    type="range"
    min={min}
    max={max}
    step={step}
    value={value}
    onChange={(e) => onChange(Number(e.target.value))}
    className="w-full"
  />
);

const EffectsPanel = () => {
  const [denoiseEnabled, setDenoiseEnabled] = useState(false);
  const [denoiseThreshold, setDenoiseThreshold] = useState(-40);

  const [loudnessEnabled, setLoudnessEnabled] = useState(false);
  const [loudnessTarget, setLoudnessTarget] = useState(-18);

  const [clickEnabled, setClickEnabled] = useState(false);
  const [clickSensitivity, setClickSensitivity] = useState(50);

  const handleSampleNoise = () => {
    console.log('Sample noise floor');
  };

  const handleApply = () => {
    console.log('Apply effects to selection');
  };

  return (
    <div className="w-sidebar bg-panel border-r border-default flex flex-col h-full">
      <div className="p-4 border-b border-default">
        <h2 className="text-sm font-semibold text-text-primary">音频处理</h2>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        <div className="bg-sub rounded p-3 hover:bg-hover transition-colors">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Mic size={16} className="text-text-secondary" />
              <span className="text-sm font-medium text-text-primary">底噪降噪</span>
            </div>
            <Toggle checked={denoiseEnabled} onChange={setDenoiseEnabled} />
          </div>
          <div className={cn('space-y-3', !denoiseEnabled && 'opacity-50')}>
            <div>
              <div className="flex justify-between text-xs text-text-secondary mb-1">
                <span>阈值</span>
                <span>{denoiseThreshold} dB</span>
              </div>
              <Slider
                value={denoiseThreshold}
                onChange={setDenoiseThreshold}
                min={-60}
                max={-20}
                step={1}
              />
            </div>
            <button
              onClick={handleSampleNoise}
              disabled={!denoiseEnabled}
              className={cn(
                'w-full py-1.5 text-xs rounded border border-default text-text-secondary hover:text-text-primary hover:bg-active transition-colors',
                !denoiseEnabled && 'cursor-not-allowed'
              )}
            >
              采样底噪
            </button>
          </div>
        </div>

        <div className="bg-sub rounded p-3 hover:bg-hover transition-colors">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Volume2 size={16} className="text-text-secondary" />
              <span className="text-sm font-medium text-text-primary">响度归一化</span>
            </div>
            <Toggle checked={loudnessEnabled} onChange={setLoudnessEnabled} />
          </div>
          <div className={cn('space-y-2', !loudnessEnabled && 'opacity-50')}>
            <div>
              <div className="flex justify-between text-xs text-text-secondary mb-1">
                <span>目标响度</span>
                <span>{loudnessTarget} LUFS</span>
              </div>
              <Slider
                value={loudnessTarget}
                onChange={setLoudnessTarget}
                min={-24}
                max={-12}
                step={0.5}
              />
            </div>
          </div>
        </div>

        <div className="bg-sub rounded p-3 hover:bg-hover transition-colors">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Sparkles size={16} className="text-text-secondary" />
              <span className="text-sm font-medium text-text-primary">咔哒声去除</span>
            </div>
            <Toggle checked={clickEnabled} onChange={setClickEnabled} />
          </div>
          <div className={cn('space-y-2', !clickEnabled && 'opacity-50')}>
            <div>
              <div className="flex justify-between text-xs text-text-secondary mb-1">
                <span>灵敏度</span>
                <span>{clickSensitivity}%</span>
              </div>
              <Slider
                value={clickSensitivity}
                onChange={setClickSensitivity}
                min={0}
                max={100}
                step={1}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="p-3 border-t border-default">
        <button
          onClick={handleApply}
          className="w-full py-2 text-sm rounded bg-accent-button text-white hover:opacity-90 transition-opacity font-medium"
        >
          应用到选区
        </button>
      </div>
    </div>
  );
};

export default EffectsPanel;
