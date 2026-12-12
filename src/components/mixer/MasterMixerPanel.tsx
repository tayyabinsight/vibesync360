import React, { useEffect, useRef } from 'react';
import { Flame, Zap } from 'lucide-react';
import { useVibeStore } from '../../stores/useVibeStore';
import { RotaryKnob } from '../ui/RotaryKnob';
import { audioEngine } from '../../audio/engine/VibeAudioEngine';
import { INSTRUMENT_ORDER } from '../../types/music';

export const MasterMixerPanel: React.FC = () => {
  const project = useVibeStore((s) => s.project);
  const localEnergy = useVibeStore((s) => s.localEnergy);
  const beatDropActive = useVibeStore((s) => s.beatDropActive);
  const setEffects = useVibeStore((s) => s.setEffects);
  const setTrackMix = useVibeStore((s) => s.setTrackMix);
  const triggerLocalHype = useVibeStore((s) => s.triggerLocalHype);
  const forceBeatDrop = useVibeStore((s) => s.forceBeatDrop);
  const decayLocalEnergyTick = useVibeStore((s) => s.decayLocalEnergyTick);

  const spectrumRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      decayLocalEnergyTick();
    }, 1000);
    return () => clearInterval(timer);
  }, [decayLocalEnergyTick]);

  useEffect(() => {
    const canvas = spectrumRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = '#080910';
      ctx.fillRect(0, 0, w, h);

      const fft = audioEngine.getFftData();
      const bars = 28;
      const bw = w / bars;
      for (let i = 0; i < bars; i++) {
        const db = fft[i] ?? -95;
        const norm = Math.max(0.04, Math.min(1, (db + 95) / 75));
        const bh = norm * (h - 6);
        ctx.fillStyle = i < 8 ? '#FF2D95' : i < 18 ? '#8B5CF6' : '#00E5FF';
        ctx.fillRect(i * bw + 1.5, h - bh, Math.max(2, bw - 3), bh);
      }
      rafId = requestAnimationFrame(draw);
    };
    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="flex flex-col gap-4">
      {/* Crowd Energy Meter */}
      <section className="rounded-xl bg-[#141522] border border-white/10 p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-sm font-semibold text-[#F8FAFC] flex items-center gap-2">
            <Flame className="w-4 h-4 text-[#FF2D95]" />
            Crowd Energy
          </h2>
          <span className="font-mono tabular-nums text-xs font-bold text-[#00E5FF]">
            {Math.round(localEnergy)} / 100
          </span>
        </div>

        <div className="h-3 rounded-full bg-[#080910] border border-white/10 overflow-hidden">
          <div
            className="h-full transition-all duration-150 rounded-full"
            style={{
              width: `${Math.min(100, Math.round(localEnergy))}%`,
              background:
                localEnergy >= 80
                  ? 'linear-gradient(90deg, #FF2D95, #B6FF00)'
                  : 'linear-gradient(90deg, #8B5CF6, #00E5FF)',
            }}
          />
        </div>

        {beatDropActive && (
          <div
            role="status"
            className="py-2 px-3 rounded-lg bg-[#B6FF00] text-[#080910] text-center font-display text-xs font-extrabold tracking-wider"
          >
            BEAT DROP UNLOCKED
          </div>
        )}

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => void triggerLocalHype(15)}
            className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#FF2D95] hover:bg-[#E11D74] text-white text-xs font-semibold transition-colors"
          >
            <Flame className="w-3.5 h-3.5" />
            Hype +15
          </button>
          <button
            type="button"
            onClick={() => void forceBeatDrop()}
            className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#1C1D2A] hover:bg-[#26283B] border border-white/15 text-[#00E5FF] text-xs font-semibold transition-colors"
          >
            <Zap className="w-3.5 h-3.5" />
            Drop Now
          </button>
        </div>
      </section>

      {/* Master Audio FX Rack */}
      <section className="rounded-xl bg-[#141522] border border-white/10 p-3.5 space-y-3">
        <h2 className="font-display text-xs font-semibold uppercase tracking-wider text-[#9495A8]">
          Master FX & Limiter
        </h2>
        <div className="grid grid-cols-3 gap-3 justify-items-center">
          <RotaryKnob
            label="Reverb"
            value={project.effects.reverbWet}
            min={0}
            max={0.85}
            step={0.01}
            accentColor="#8B5CF6"
            formatValue={(v) => `${Math.round(v * 100)}%`}
            onChange={(v) => setEffects({ reverbWet: v })}
          />
          <RotaryKnob
            label="Delay"
            value={project.effects.delayWet}
            min={0}
            max={0.75}
            step={0.01}
            accentColor="#00E5FF"
            formatValue={(v) => `${Math.round(v * 100)}%`}
            onChange={(v) => setEffects({ delayWet: v })}
          />
          <RotaryKnob
            label="Drive"
            value={project.effects.distortion}
            min={0}
            max={0.65}
            step={0.01}
            accentColor="#FF2D95"
            formatValue={(v) => `${Math.round(v * 100)}%`}
            onChange={(v) => setEffects({ distortion: v })}
          />
          <RotaryKnob
            label="Low-Pass"
            value={project.effects.lowpassHz}
            min={250}
            max={20000}
            step={50}
            accentColor="#B6FF00"
            formatValue={(v) => (v >= 1000 ? `${(v / 1000).toFixed(1)}k` : `${Math.round(v)}`)}
            onChange={(v) => setEffects({ lowpassHz: v })}
          />
          <RotaryKnob
            label="High-Pass"
            value={project.effects.highpassHz}
            min={20}
            max={2200}
            step={10}
            accentColor="#38BDF8"
            formatValue={(v) => `${Math.round(v)}Hz`}
            onChange={(v) => setEffects({ highpassHz: v })}
          />
          <RotaryKnob
            label="Master"
            value={project.effects.masterVolume}
            min={0}
            max={1}
            step={0.02}
            accentColor="#F8FAFC"
            formatValue={(v) => `${Math.round(v * 100)}%`}
            onChange={(v) => setEffects({ masterVolume: v })}
          />
        </div>
      </section>

      {/* Real-time Frequency Spectrum + Channel Gains */}
      <section className="rounded-xl bg-[#141522] border border-white/10 p-3.5 space-y-3">
        <h2 className="font-display text-xs font-semibold uppercase tracking-wider text-[#9495A8]">
          Live FFT Spectrum
        </h2>
        <canvas
          ref={spectrumRef}
          width={280}
          height={72}
          className="w-full h-18 rounded-lg border border-white/10"
        />
        <div className="space-y-1.5 pt-1">
          {INSTRUMENT_ORDER.map((id) => {
            const t = project.tracks[id];
            return (
              <div key={id} className="flex items-center gap-2 text-[11px]">
                <span className="w-10 font-mono text-[#9495A8]">{t.shortName}</span>
                <input
                  type="range"
                  aria-label={`${t.name} volume`}
                  min={0}
                  max={1}
                  step={0.02}
                  value={t.volume}
                  onChange={(e) => setTrackMix(id, { volume: Number(e.target.value) })}
                  className="flex-1 vibe-slider"
                />
                <span className="w-8 text-right font-mono tabular-nums text-[#F8FAFC]">
                  {Math.round(t.volume * 100)}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
