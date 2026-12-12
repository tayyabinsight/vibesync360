import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, Upload, Repeat, Zap } from 'lucide-react';
import { audioEngine } from '../../audio/engine/VibeAudioEngine';
import { GENRE_PRESETS } from '../../audio/presets/genrePresets';
import { DjDeckState } from '../../types/music';
import { RotaryKnob } from '../ui/RotaryKnob';
import { useVibeStore } from '../../stores/useVibeStore';

function createInitialDeck(id: 'A' | 'B', presetIdx: number): DjDeckState {
  const p = GENRE_PRESETS[presetIdx];
  return {
    id,
    title: p.name,
    presetId: p.id,
    isPlaying: false,
    bpm: p.bpm,
    volume: 0.85,
    eqLow: 0,
    eqMid: 0,
    eqHigh: 0,
    filterHz: 18000,
    echoWet: 0.1,
    loopActive: true,
    loopBars: 1,
    cueStep: 0,
  };
}

export const DjArenaView: React.FC = () => {
  const addToast = useVibeStore((s) => s.addToast);
  const setBpm = useVibeStore((s) => s.setBpm);
  const projectBpm = useVibeStore((s) => s.project.bpm);

  const [deckA, setDeckA] = useState<DjDeckState>(() => createInitialDeck('A', 0));
  const [deckB, setDeckB] = useState<DjDeckState>(() => createInitialDeck('B', 2));
  const [crossfader, setCrossfader] = useState(0.5);
  const [deckSteps, setDeckSteps] = useState<{ A: number; B: number }>({ A: 0, B: 0 });

  const waveARef = useRef<HTMLCanvasElement | null>(null);
  const waveBRef = useRef<HTMLCanvasElement | null>(null);
  const fileARef = useRef<HTMLInputElement | null>(null);
  const fileBRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const unsub = audioEngine.subscribeDjStep((deckId, step) => {
      setDeckSteps((prev) => ({ ...prev, [deckId]: step }));
    });
    return unsub;
  }, []);

  useEffect(() => {
    let rafId = 0;
    const drawWave = (canvas: HTMLCanvasElement | null, deckId: 'A' | 'B', color: string) => {
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = '#080910';
      ctx.fillRect(0, 0, w, h);

      const wave = audioEngine.getDjWaveform(deckId);
      ctx.beginPath();
      for (let i = 0; i < wave.length; i++) {
        const x = (i / (wave.length - 1)) * w;
        const y = h / 2 + (wave[i] ?? 0) * (h * 0.44);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.stroke();
    };

    const tick = () => {
      drawWave(waveARef.current, 'A', '#00E5FF');
      drawWave(waveBRef.current, 'B', '#FF2D95');
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const updateDeck = (id: 'A' | 'B', patch: Partial<DjDeckState>) => {
    if (id === 'A') {
      setDeckA((prev) => ({ ...prev, ...patch }));
    } else {
      setDeckB((prev) => ({ ...prev, ...patch }));
    }
    audioEngine.updateDjDeckParams(id, patch);
  };

  const handleTogglePlay = async (id: 'A' | 'B') => {
    const target = id === 'A' ? deckA : deckB;
    const nowPlaying = await audioEngine.toggleDjDeckPlay(id, target.presetId);
    updateDeck(id, { isPlaying: nowPlaying });
  };

  const handleFileUpload = async (id: 'A' | 'B', file?: File) => {
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      addToast('Audio file exceeds 25 MB limit.', 'error');
      return;
    }
    const ok = await audioEngine.loadDjCustomFile(id, file);
    if (ok) {
      updateDeck(id, { customFileName: file.name, title: file.name.replace(/\.[^.]+$/, '') });
      addToast(`Loaded "${file.name}" onto Deck ${id}`, 'success');
    } else {
      addToast('Could not decode audio file format.', 'error');
    }
  };

  const renderDeck = (
    deck: DjDeckState,
    accent: string,
    waveRef: React.RefObject<HTMLCanvasElement | null>,
    fileRef: React.RefObject<HTMLInputElement | null>,
    stepNum: number
  ) => (
    <section className="rounded-2xl bg-[#141522] border border-white/10 p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-mono font-bold" style={{ color: accent }}>
            DECK {deck.id}
          </div>
          <h2 className="font-display text-lg font-bold text-[#F8FAFC] truncate max-w-[260px]">
            {deck.title}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label={`Deck ${deck.id} Loop Preset`}
            value={deck.presetId}
            onChange={(e) => {
              const p = GENRE_PRESETS.find((x) => x.id === e.target.value);
              if (!p) return;
              updateDeck(deck.id, { presetId: p.id, title: p.name, bpm: p.bpm });
              if (deck.isPlaying) {
                void audioEngine.toggleDjDeckPlay(deck.id, p.id).then(() =>
                  audioEngine.toggleDjDeckPlay(deck.id, p.id)
                );
              }
            }}
            className="px-2.5 py-1.5 rounded-lg bg-[#080910] border border-white/10 text-xs text-[#F8FAFC]"
          >
            {GENRE_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            title="Load local audio track (MP3/WAV)"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1C1D2A] hover:bg-[#25273A] text-xs font-medium text-[#F8FAFC]"
          >
            <Upload className="w-3.5 h-3.5" />
            Load File
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={(e) => void handleFileUpload(deck.id, e.target.files?.[0])}
          />
        </div>
      </div>

      {/* Animated Vinyl Platter & Waveform */}
      <div className="grid grid-cols-1 sm:grid-cols-[150px_1fr] gap-4 items-center">
        <div className="flex justify-center">
          <div
            className={`relative w-32 h-32 rounded-full bg-[#080910] border-2 flex items-center justify-center ${
              deck.isPlaying ? 'animate-spin' : ''
            }`}
            style={{
              borderColor: accent,
              animationDuration: `${Math.max(1.2, 60 / (deck.bpm / 4))}s`,
            }}
          >
            <div className="w-24 h-24 rounded-full border border-white/15 flex items-center justify-center">
              <div className="w-12 h-12 rounded-full bg-[#1C1D2A] border border-white/20 flex items-center justify-center">
                <span className="font-mono text-xs font-bold" style={{ color: accent }}>
                  {deck.id}
                </span>
              </div>
            </div>
            <div
              className="absolute top-2 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full"
              style={{ backgroundColor: accent }}
            />
          </div>
        </div>

        <div className="space-y-3">
          <canvas
            ref={waveRef}
            width={360}
            height={78}
            className="w-full h-20 rounded-xl border border-white/10"
          />
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => void handleTogglePlay(deck.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold text-xs text-[#080910] whitespace-nowrap transition-colors"
              style={{ backgroundColor: deck.isPlaying ? '#B6FF00' : accent }}
            >
              {deck.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
              {deck.isPlaying ? 'Pause' : 'Play Deck'}
            </button>

            <button
              type="button"
              onClick={() => updateDeck(deck.id, { cueStep: stepNum })}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1C1D2A] hover:bg-[#26283B] text-xs font-medium text-[#F8FAFC] whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Cue ({deck.cueStep + 1})
            </button>

            <button
              type="button"
              onClick={() => updateDeck(deck.id, { loopActive: !deck.loopActive })}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${
                deck.loopActive
                  ? 'bg-[#8B5CF6]/25 text-[#8B5CF6] border border-[#8B5CF6]/40'
                  : 'bg-[#1C1D2A] text-[#9495A8]'
              }`}
            >
              <Repeat className="w-3.5 h-3.5" />
              Loop {deck.loopActive ? 'On' : 'Off'}
            </button>

            <button
              type="button"
              onClick={() => {
                setBpm(deck.bpm);
                addToast(`Beat-synced transport to Deck ${deck.id} (${deck.bpm} BPM)`, 'info');
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1C1D2A] hover:bg-[#26283B] text-xs font-medium text-[#00E5FF] whitespace-nowrap"
            >
              <Zap className="w-3.5 h-3.5" />
              Sync ({deck.bpm})
            </button>
          </div>
        </div>
      </div>

      {/* 3-Band EQ, Filter, Echo & Gain */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 items-center pt-3 border-t border-white/10">
        <RotaryKnob
          label="EQ Low"
          value={deck.eqLow}
          min={-12}
          max={6}
          step={0.5}
          accentColor={accent}
          formatValue={(v) => `${v > 0 ? '+' : ''}${v.toFixed(1)}dB`}
          onChange={(v) => updateDeck(deck.id, { eqLow: v })}
        />
        <RotaryKnob
          label="EQ Mid"
          value={deck.eqMid}
          min={-12}
          max={6}
          step={0.5}
          accentColor={accent}
          formatValue={(v) => `${v > 0 ? '+' : ''}${v.toFixed(1)}dB`}
          onChange={(v) => updateDeck(deck.id, { eqMid: v })}
        />
        <RotaryKnob
          label="EQ High"
          value={deck.eqHigh}
          min={-12}
          max={6}
          step={0.5}
          accentColor={accent}
          formatValue={(v) => `${v > 0 ? '+' : ''}${v.toFixed(1)}dB`}
          onChange={(v) => updateDeck(deck.id, { eqHigh: v })}
        />
        <RotaryKnob
          label="Filter"
          value={deck.filterHz}
          min={250}
          max={20000}
          step={50}
          accentColor="#B6FF00"
          formatValue={(v) => (v >= 1000 ? `${(v / 1000).toFixed(1)}k` : `${Math.round(v)}`)}
          onChange={(v) => updateDeck(deck.id, { filterHz: v })}
        />
        <RotaryKnob
          label="Echo"
          value={deck.echoWet}
          min={0}
          max={0.7}
          step={0.02}
          accentColor="#8B5CF6"
          formatValue={(v) => `${Math.round(v * 100)}%`}
          onChange={(v) => updateDeck(deck.id, { echoWet: v })}
        />
        <RotaryKnob
          label="Gain"
          value={deck.volume}
          min={0}
          max={1}
          step={0.02}
          accentColor="#F8FAFC"
          formatValue={(v) => `${Math.round(v * 100)}%`}
          onChange={(v) => updateDeck(deck.id, { volume: v })}
        />
      </div>
    </section>
  );

  return (
    <div className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#F8FAFC]">
            Virtual Dual-Deck DJ Arena
          </h1>
          <p className="text-sm text-[#9495A8]">
            Mix original synthesized loops or local audio files with real 3-band EQ, filter, echo, and crossfader.
          </p>
        </div>
        <div className="text-xs font-mono tabular-nums px-3 py-1.5 rounded-lg bg-[#141522] border border-white/10 text-[#00E5FF]">
          Master Clock: {projectBpm} BPM
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {renderDeck(deckA, '#00E5FF', waveARef, fileARef, deckSteps.A)}
        {renderDeck(deckB, '#FF2D95', waveBRef, fileBRef, deckSteps.B)}
      </div>

      {/* Center Crossfader Console */}
      <section className="rounded-2xl bg-[#141522] border border-white/10 p-5 flex flex-col items-center gap-3">
        <div className="w-full max-w-xl flex items-center justify-between text-xs font-mono text-[#9495A8]">
          <span className="text-[#00E5FF] font-bold">DECK A ({Math.round((1 - crossfader) * 100)}%)</span>
          <span>EQUAL-POWER CROSSFADER</span>
          <span className="text-[#FF2D95] font-bold">DECK B ({Math.round(crossfader * 100)}%)</span>
        </div>
        <input
          type="range"
          aria-label="DJ Crossfader"
          min={0}
          max={1}
          step={0.01}
          value={crossfader}
          onChange={(e) => {
            const v = Number(e.target.value);
            setCrossfader(v);
            audioEngine.applyDjCrossfader(v);
          }}
          className="w-full max-w-xl vibe-slider"
        />
      </section>
    </div>
  );
};
