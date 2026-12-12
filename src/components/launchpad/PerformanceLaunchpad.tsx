import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CircleDot, Keyboard } from 'lucide-react';
import { useVibeStore } from '../../stores/useVibeStore';
import { INSTRUMENT_ORDER, InstrumentId } from '../../types/music';
import { getScaleNotes } from '../../utils/musicMath';
import { audioEngine } from '../../audio/engine/VibeAudioEngine';

const PAD_KEYS = [
  '1', '2', '3', '4',
  'Q', 'W', 'E', 'R',
  'A', 'S', 'D', 'F',
  'Z', 'X', 'C', 'V',
];

const DRUM_PAD_DEFS: Array<{ label: string; instrument: InstrumentId; note?: string; color: string }> = [
  { label: 'Kick Punch', instrument: 'kick', note: 'C1', color: '#FF2D95' },
  { label: 'Kick Sub', instrument: 'kick', note: 'D1', color: '#FF2D95' },
  { label: 'Snare Snap', instrument: 'snare', note: 'D2', color: '#8B5CF6' },
  { label: 'Rim Shot', instrument: 'snare', note: 'E2', color: '#8B5CF6' },
  { label: 'Closed Hat', instrument: 'hihat', note: 'F#3', color: '#00E5FF' },
  { label: 'Open Hat', instrument: 'hihat', note: 'A#3', color: '#00E5FF' },
  { label: 'Crowd Clap', instrument: 'clap', note: 'E2', color: '#F59E0B' },
  { label: 'Snap Clap', instrument: 'clap', note: 'G2', color: '#F59E0B' },
  { label: 'Tabla Bayan', instrument: 'perc', note: 'C3', color: '#B6FF00' },
  { label: 'Tabla Dayan', instrument: 'perc', note: 'G3', color: '#B6FF00' },
  { label: 'Dhol Low', instrument: 'perc', note: 'D3', color: '#B6FF00' },
  { label: 'Dhol High', instrument: 'perc', note: 'A3', color: '#B6FF00' },
  { label: 'Bass Root', instrument: 'bass', note: 'C2', color: '#EC4899' },
  { label: 'Bass Fifth', instrument: 'bass', note: 'G1', color: '#EC4899' },
  { label: 'Chord Stab', instrument: 'piano', note: 'C4', color: '#38BDF8' },
  { label: 'Lead Hook', instrument: 'synth', note: 'G4', color: '#A78BFA' },
];

export const PerformanceLaunchpad: React.FC = () => {
  const project = useVibeStore((s) => s.project);
  const launchpadMode = useVibeStore((s) => s.launchpadMode);
  const selectedPadInstrument = useVibeStore((s) => s.selectedPadInstrument);
  const launchpadRecording = useVibeStore((s) => s.launchpadRecording);
  const launchpadCombo = useVibeStore((s) => s.launchpadCombo);

  const setLaunchpadMode = useVibeStore((s) => s.setLaunchpadMode);
  const setSelectedPadInstrument = useVibeStore((s) => s.setSelectedPadInstrument);
  const toggleLaunchpadRecording = useVibeStore((s) => s.toggleLaunchpadRecording);
  const triggerLaunchpadHit = useVibeStore((s) => s.triggerLaunchpadHit);

  const [padVelocity, setPadVelocity] = useState(0.92);
  const [activePadIdx, setActivePadIdx] = useState<number | null>(null);
  const waveCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const melodicNotes = useMemo(
    () => getScaleNotes(project.key, project.scale, selectedPadInstrument === 'bass' ? 2 : 4, 16),
    [project.key, project.scale, selectedPadInstrument]
  );

  const pads = useMemo(() => {
    if (launchpadMode === 'drums') {
      return DRUM_PAD_DEFS.map((d, idx) => ({
        ...d,
        keyHint: PAD_KEYS[idx],
      }));
    }
    const instColor = project.tracks[selectedPadInstrument].color;
    return melodicNotes.map((note, idx) => ({
      label: note,
      instrument: selectedPadInstrument,
      note,
      color: instColor,
      keyHint: PAD_KEYS[idx],
    }));
  }, [launchpadMode, melodicNotes, project.tracks, selectedPadInstrument]);

  const firePad = (idx: number) => {
    const pad = pads[idx];
    if (!pad) return;
    setActivePadIdx(idx);
    void triggerLaunchpadHit(pad.instrument, pad.note, padVelocity);
    setTimeout(() => {
      setActivePadIdx((curr) => (curr === idx ? null : curr));
    }, 140);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const idx = PAD_KEYS.indexOf(e.key.toUpperCase());
      if (idx !== -1 && !e.repeat) {
        firePad(idx);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // Live Oscilloscope Waveform Canvas
  useEffect(() => {
    const canvas = waveCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let rafId = 0;

    const render = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = '#080910';
      ctx.fillRect(0, 0, w, h);

      const wave = audioEngine.getWaveformData();
      ctx.beginPath();
      for (let i = 0; i < wave.length; i++) {
        const x = (i / (wave.length - 1)) * w;
        const y = h / 2 + (wave[i] ?? 0) * (h * 0.42);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = '#00E5FF';
      ctx.lineWidth = 2;
      ctx.stroke();
      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <section className="rounded-xl bg-[#141522] border border-white/10 p-3.5 sm:p-4 grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-4 items-stretch">
      {/* 4x4 Launchpad */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-sm font-semibold text-[#F8FAFC]">
              4x4 Performance Launchpad
            </h2>
            {launchpadCombo > 0 && (
              <span className="text-xs font-mono font-bold text-[#B6FF00] tabular-nums">
                {launchpadCombo} Hits
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 bg-[#080910] p-0.5 rounded-lg border border-white/10">
              <button
                type="button"
                onClick={() => setLaunchpadMode('drums')}
                className={`px-2.5 py-1 rounded text-xs font-medium ${
                  launchpadMode === 'drums'
                    ? 'bg-[#8B5CF6] text-white'
                    : 'text-[#9495A8] hover:text-white'
                }`}
              >
                Drum Bank
              </button>
              <button
                type="button"
                onClick={() => setLaunchpadMode('melodic')}
                className={`px-2.5 py-1 rounded text-xs font-medium ${
                  launchpadMode === 'melodic'
                    ? 'bg-[#00E5FF] text-[#080910] font-semibold'
                    : 'text-[#9495A8] hover:text-white'
                }`}
              >
                Melodic Scale
              </button>
            </div>

            {launchpadMode === 'melodic' && (
              <select
                aria-label="Melodic Pad Instrument"
                value={selectedPadInstrument}
                onChange={(e) => setSelectedPadInstrument(e.target.value as InstrumentId)}
                className="px-2 py-1 rounded-lg bg-[#080910] border border-white/10 text-xs text-[#F8FAFC]"
              >
                {INSTRUMENT_ORDER.filter((id) => project.tracks[id].isMelodic).map((id) => (
                  <option key={id} value={id}>
                    {project.tracks[id].name}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={toggleLaunchpadRecording}
              aria-pressed={launchpadRecording}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                launchpadRecording
                  ? 'bg-[#FF2D95] text-white'
                  : 'bg-[#1C1D2A] text-[#9495A8] hover:text-white'
              }`}
            >
              <CircleDot className="w-3.5 h-3.5" />
              {launchpadRecording ? 'Overdub On' : 'Quantize Rec'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {pads.map((pad, idx) => {
            const pressed = activePadIdx === idx;
            return (
              <button
                key={`${pad.label}-${idx}`}
                type="button"
                onPointerDown={() => firePad(idx)}
                className={`relative h-14 sm:h-16 rounded-xl border text-left p-2.5 transition-transform select-none ${
                  pressed
                    ? 'scale-95 border-white shadow-lg'
                    : 'bg-[#080910] hover:bg-[#1C1D2A] border-white/10'
                }`}
                style={{
                  backgroundColor: pressed ? pad.color : undefined,
                  color: pressed ? '#080910' : '#F8FAFC',
                }}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-white/10"
                    style={{ color: pressed ? '#080910' : pad.color }}
                  >
                    {pad.keyHint}
                  </span>
                </div>
                <div className="mt-1 text-xs font-semibold truncate">{pad.label}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Master Waveform & Pad Velocity */}
      <div className="flex flex-col justify-between gap-3 bg-[#080910] border border-white/10 rounded-xl p-3.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[#9495A8]">Live Oscilloscope</span>
          <span className="inline-flex items-center gap-1 text-[11px] text-[#9495A8]">
            <Keyboard className="w-3.5 h-3.5" />
            Keys 1-4 / Q-R / A-F / Z-V
          </span>
        </div>

        <canvas
          ref={waveCanvasRef}
          width={360}
          height={120}
          className="w-full flex-1 min-h-[110px] rounded-lg border border-white/10"
        />

        <div className="flex items-center justify-between gap-3 text-xs pt-1">
          <span className="text-[#9495A8] whitespace-nowrap">Pad Velocity</span>
          <input
            type="range"
            aria-label="Launchpad Velocity"
            min={0.3}
            max={1}
            step={0.05}
            value={padVelocity}
            onChange={(e) => setPadVelocity(Number(e.target.value))}
            className="flex-1 vibe-slider"
          />
          <span className="font-mono tabular-nums text-[#00E5FF]">
            {Math.round(padVelocity * 100)}%
          </span>
        </div>
      </div>
    </section>
  );
};
