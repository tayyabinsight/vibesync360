import React from 'react';
import { Play, Pause, Zap, Maximize2, ArrowLeft } from 'lucide-react';
import { useVibeStore } from '../../stores/useVibeStore';
import { VisualThemeId, VisualizerMode } from '../../types/music';
import { AudioVisualizerCanvas } from './AudioVisualizerCanvas';

const VIZ_MODES: Array<{ id: VisualizerMode; label: string }> = [
  { id: 'particle-galaxy', label: 'Particle Galaxy' },
  { id: 'neon-tunnel', label: 'Neon Tunnel' },
  { id: 'radial-spectrum', label: 'Radial Spectrum' },
  { id: 'waveform-mountains', label: 'Waveform Mountains' },
  { id: 'cyber-grid', label: 'Cyber Grid' },
  { id: 'liquid-pulse', label: 'Liquid Pulse' },
  { id: 'concert-stage', label: 'Concert Stage' },
];

const THEMES: Array<{ id: VisualThemeId; label: string }> = [
  { id: 'violet-pulse', label: 'Violet Pulse' },
  { id: 'karachi-gold', label: 'Karachi Gold' },
  { id: 'cyber-cyan', label: 'Cyber Cyan' },
  { id: 'neon-magenta', label: 'Neon Magenta' },
  { id: 'lime-acid', label: 'Lime Acid' },
];

export const VisualizerStageView: React.FC = () => {
  const project = useVibeStore((s) => s.project);
  const isPlaying = useVibeStore((s) => s.isPlaying);
  const visualizerMode = useVibeStore((s) => s.visualizerMode);
  const visualizerIntensity = useVibeStore((s) => s.visualizerIntensity);
  const visualizerQuality = useVibeStore((s) => s.visualizerQuality);
  const reducedMotion = useVibeStore((s) => s.reducedMotion);
  const beatDropActive = useVibeStore((s) => s.beatDropActive);

  const setView = useVibeStore((s) => s.setView);
  const togglePlay = useVibeStore((s) => s.togglePlay);
  const forceBeatDrop = useVibeStore((s) => s.forceBeatDrop);
  const setVisualizerMode = useVibeStore((s) => s.setVisualizerMode);
  const setVisualizerIntensity = useVibeStore((s) => s.setVisualizerIntensity);
  const setVisualizerQuality = useVibeStore((s) => s.setVisualizerQuality);
  const toggleReducedMotion = useVibeStore((s) => s.toggleReducedMotion);

  const [themeOverride, setThemeOverride] = React.useState<VisualThemeId>(project.visualTheme);

  const handleFullscreen = () => {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      void document.exitFullscreen?.().catch(() => {});
    }
  };

  return (
    <div className="relative flex-1 min-h-[calc(100vh-3.5rem)] bg-[#080910] flex flex-col">
      <div className="relative flex-1 min-h-[460px]">
        <AudioVisualizerCanvas
          mode={visualizerMode}
          theme={themeOverride}
          intensity={visualizerIntensity}
          quality={visualizerQuality}
          reducedMotion={reducedMotion}
          beatDropActive={beatDropActive}
          className="absolute inset-0"
        />

        {/* Stage Control HUD */}
        <div className="relative z-10 p-4 flex flex-wrap items-center justify-between gap-3 pointer-events-none">
          <div className="pointer-events-auto flex items-center gap-2 bg-[#141522]/90 border border-white/15 rounded-xl px-3 py-2">
            <button
              type="button"
              onClick={() => setView('studio')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F8FAFC] hover:text-[#00E5FF]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Studio
            </button>
            <div className="h-4 w-px bg-white/15" />
            <button
              type="button"
              onClick={() => void togglePlay()}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#8B5CF6] text-white text-xs font-semibold"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
              {isPlaying ? 'Pause' : 'Play'}
            </button>
            <button
              type="button"
              onClick={() => void forceBeatDrop()}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FF2D95] text-white text-xs font-semibold"
            >
              <Zap className="w-3.5 h-3.5" />
              Drop
            </button>
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center gap-2 bg-[#141522]/90 border border-white/15 rounded-xl px-3 py-2 text-xs">
            <select
              aria-label="Visual Theme"
              value={themeOverride}
              onChange={(e) => setThemeOverride(e.target.value as VisualThemeId)}
              className="px-2 py-1 rounded bg-[#080910] border border-white/10 text-[#F8FAFC]"
            >
              {THEMES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1.5">
              <span className="text-[#9495A8]">Intensity</span>
              <input
                type="range"
                aria-label="Visualizer Intensity"
                min={0.25}
                max={1.5}
                step={0.05}
                value={visualizerIntensity}
                onChange={(e) => setVisualizerIntensity(Number(e.target.value))}
                className="w-20 vibe-slider"
              />
            </div>

            <select
              aria-label="Render Quality"
              value={visualizerQuality}
              onChange={(e) =>
                setVisualizerQuality(e.target.value as 'auto' | 'high' | 'medium')
              }
              className="px-2 py-1 rounded bg-[#080910] border border-white/10 text-[#F8FAFC]"
            >
              <option value="auto">Quality: Auto</option>
              <option value="high">Quality: High</option>
              <option value="medium">Quality: Medium</option>
            </select>

            <button
              type="button"
              onClick={toggleReducedMotion}
              className={`px-2 py-1 rounded ${
                reducedMotion ? 'bg-[#B6FF00] text-[#080910] font-semibold' : 'bg-[#080910] text-[#9495A8]'
              }`}
            >
              Reduced Motion
            </button>

            <button
              type="button"
              onClick={handleFullscreen}
              aria-label="Projector Fullscreen"
              className="p-1.5 rounded bg-[#080910] text-[#00E5FF] hover:bg-[#1C1D2A]"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom 7-Mode Switcher Bar */}
      <div className="bg-[#141522] border-t border-white/10 px-4 py-3 flex items-center gap-2 overflow-x-auto">
        {VIZ_MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setVisualizerMode(m.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              visualizerMode === m.id
                ? 'bg-[#00E5FF] text-[#080910]'
                : 'bg-[#080910] text-[#9495A8] hover:text-white border border-white/10'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>
    </div>
  );
};
