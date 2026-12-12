import React, { useMemo, useRef, useState } from 'react';
import { Copy, Shuffle, Trash2, Volume2, VolumeX } from 'lucide-react';
import { useVibeStore } from '../../stores/useVibeStore';
import {
  INSTRUMENT_ORDER,
  InstrumentId,
  MusicalScale,
  PatternSlotId,
} from '../../types/music';
import { getScaleNotes } from '../../utils/musicMath';
import { audioEngine } from '../../audio/engine/VibeAudioEngine';

const KEYS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const SCALES: MusicalScale[] = ['minor', 'major', 'dorian', 'phrygian', 'bhairav', 'pentatonic'];
const PATTERN_SLOTS: PatternSlotId[] = ['A', 'B', 'C', 'D'];

export const StepSequencer: React.FC = () => {
  const project = useVibeStore((s) => s.project);
  const currentStep = useVibeStore((s) => s.currentStep);
  const isPlaying = useVibeStore((s) => s.isPlaying);

  const switchPatternSlot = useVibeStore((s) => s.switchPatternSlot);
  const duplicateActivePatternTo = useVibeStore((s) => s.duplicateActivePatternTo);
  const clearActivePattern = useVibeStore((s) => s.clearActivePattern);
  const randomizeActivePattern = useVibeStore((s) => s.randomizeActivePattern);
  const setStepCount = useVibeStore((s) => s.setStepCount);
  const setKeyAndScale = useVibeStore((s) => s.setKeyAndScale);
  const setSwing = useVibeStore((s) => s.setSwing);
  const setStepCell = useVibeStore((s) => s.setStepCell);
  const setTrackMix = useVibeStore((s) => s.setTrackMix);
  const pushUndoSnapshot = useVibeStore((s) => s.pushUndoSnapshot);

  const [paintMode, setPaintMode] = useState<boolean | null>(null);
  const [selectedVelocity, setSelectedVelocity] = useState(0.85);
  const [selectedCell, setSelectedCell] = useState<{
    instrument: InstrumentId;
    step: number;
  } | null>(null);
  const dragSnapshotPushed = useRef(false);

  const activeSteps = project.patterns[project.activePatternId];

  const scaleNotesByInstrument = useMemo(() => {
    return {
      perc: getScaleNotes(project.key, project.scale, 3, 6),
      bass: getScaleNotes(project.key, project.scale, 1, 10),
      piano: getScaleNotes(project.key, project.scale, 3, 10),
      synth: getScaleNotes(project.key, project.scale, 4, 10),
    };
  }, [project.key, project.scale]);

  const handleCellPointerDown = (instrument: InstrumentId, step: number) => {
    const cell = activeSteps[instrument][step];
    const nextActive = !cell.active;
    if (!dragSnapshotPushed.current) {
      pushUndoSnapshot();
      dragSnapshotPushed.current = true;
    }
    setPaintMode(nextActive);
    setSelectedCell({ instrument, step });
    setStepCell(instrument, step, nextActive, selectedVelocity);
    if (nextActive) {
      void audioEngine.triggerInstrumentOneShot(instrument, selectedVelocity, cell.note);
    }
  };

  const handleCellPointerEnter = (instrument: InstrumentId, step: number) => {
    if (paintMode === null) return;
    setStepCell(instrument, step, paintMode, selectedVelocity);
  };

  const handlePointerUpGlobal = () => {
    setPaintMode(null);
    dragSnapshotPushed.current = false;
  };

  const nextDupSlot: PatternSlotId =
    PATTERN_SLOTS[(PATTERN_SLOTS.indexOf(project.activePatternId) + 1) % PATTERN_SLOTS.length];

  const selectedCellData = selectedCell
    ? activeSteps[selectedCell.instrument]?.[selectedCell.step]
    : null;

  return (
    <section
      onPointerUp={handlePointerUpGlobal}
      onPointerLeave={handlePointerUpGlobal}
      className="rounded-xl bg-[#141522] border border-white/10 p-3.5 sm:p-4 flex flex-col gap-3.5"
    >
      {/* Sequencer Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pb-2.5 border-b border-white/10">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-[#080910] p-1 rounded-lg border border-white/10">
            {PATTERN_SLOTS.map((slot) => (
              <button
                key={slot}
                type="button"
                onClick={() => switchPatternSlot(slot)}
                aria-label={`Pattern ${slot}`}
                className={`w-7 h-7 rounded text-xs font-mono font-bold transition-colors ${
                  project.activePatternId === slot
                    ? 'bg-[#8B5CF6] text-white'
                    : 'text-[#9495A8] hover:text-white'
                }`}
              >
                {slot}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => duplicateActivePatternTo(nextDupSlot)}
            title={`Copy Pattern ${project.activePatternId} to ${nextDupSlot}`}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1C1D2A] hover:bg-[#25273A] text-xs font-medium text-[#F8FAFC]"
          >
            <Copy className="w-3.5 h-3.5 text-[#00E5FF]" />
            <span>Dup to {nextDupSlot}</span>
          </button>

          <div className="flex items-center gap-1 bg-[#080910] p-1 rounded-lg border border-white/10">
            {([16, 32] as const).map((cnt) => (
              <button
                key={cnt}
                type="button"
                onClick={() => setStepCount(cnt)}
                className={`px-2.5 py-1 rounded text-xs font-mono transition-colors ${
                  project.stepCount === cnt
                    ? 'bg-[#1C1D2A] text-[#00E5FF]'
                    : 'text-[#9495A8] hover:text-white'
                }`}
              >
                {cnt} Steps
              </button>
            ))}
          </div>
        </div>

        {/* Scale, Swing, Velocity & Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Musical Key"
            value={project.key}
            onChange={(e) => setKeyAndScale(e.target.value, project.scale)}
            className="px-2 py-1.5 rounded-lg bg-[#080910] border border-white/10 text-xs font-mono text-[#F8FAFC]"
          >
            {KEYS.map((k) => (
              <option key={k} value={k}>
                Key: {k}
              </option>
            ))}
          </select>

          <select
            aria-label="Musical Scale"
            value={project.scale}
            onChange={(e) => setKeyAndScale(project.key, e.target.value as MusicalScale)}
            className="px-2 py-1.5 rounded-lg bg-[#080910] border border-white/10 text-xs text-[#F8FAFC] capitalize"
          >
            {SCALES.map((sc) => (
              <option key={sc} value={sc}>
                {sc}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#080910] border border-white/10">
            <span className="text-[11px] text-[#9495A8]">Swing</span>
            <input
              type="range"
              aria-label="Swing Amount"
              min={0}
              max={0.6}
              step={0.02}
              value={project.swing}
              onChange={(e) => setSwing(Number(e.target.value))}
              className="w-16 vibe-slider"
            />
            <span className="text-[11px] font-mono tabular-nums text-[#00E5FF]">
              {Math.round(project.swing * 100)}%
            </span>
          </div>

          <button
            type="button"
            onClick={randomizeActivePattern}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1C1D2A] hover:bg-[#25273A] text-xs font-medium text-[#B6FF00]"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>Randomize</span>
          </button>

          <button
            type="button"
            onClick={clearActivePattern}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1C1D2A] hover:bg-[#FF2D95]/20 text-xs font-medium text-[#FF2D95]"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* Step Velocity & Note Inspector */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-2 rounded-lg bg-[#080910] border border-white/10 text-xs">
        <div className="flex items-center gap-2.5">
          <span className="text-[#9495A8]">Paint Velocity</span>
          <input
            type="range"
            aria-label="Paint Velocity"
            min={0.2}
            max={1}
            step={0.05}
            value={selectedVelocity}
            onChange={(e) => {
              const v = Number(e.target.value);
              setSelectedVelocity(v);
              if (selectedCell && activeSteps[selectedCell.instrument][selectedCell.step]?.active) {
                setStepCell(selectedCell.instrument, selectedCell.step, true, v);
              }
            }}
            className="w-24 vibe-slider"
          />
          <span className="font-mono tabular-nums text-[#F8FAFC]">
            {Math.round(selectedVelocity * 100)}%
          </span>
        </div>

        {selectedCell && selectedCellData ? (
          <div className="flex items-center gap-2">
            <span className="text-[#9495A8]">
              Selected: <strong className="text-[#F8FAFC]">{project.tracks[selectedCell.instrument].name}</strong> · Step{' '}
              <span className="font-mono text-[#00E5FF]">{selectedCell.step + 1}</span>
            </span>
            {project.tracks[selectedCell.instrument].isMelodic && (
              <select
                aria-label="Step Note Pitch"
                value={
                  selectedCellData.note ?? project.tracks[selectedCell.instrument].defaultNote
                }
                onChange={(e) =>
                  setStepCell(
                    selectedCell.instrument,
                    selectedCell.step,
                    true,
                    selectedCellData.velocity,
                    e.target.value
                  )
                }
                className="px-2 py-0.5 rounded bg-[#141522] border border-white/15 font-mono text-xs text-[#B6FF00]"
              >
                {(
                  scaleNotesByInstrument[
                    selectedCell.instrument as keyof typeof scaleNotesByInstrument
                  ] ?? ['C3', 'D3', 'E3', 'G3']
                ).map((note) => (
                  <option key={note} value={note}>
                    {note}
                  </option>
                ))}
              </select>
            )}
          </div>
        ) : (
          <span className="text-[#9495A8]">Click or drag across steps to paint rhythms</span>
        )}
      </div>

      {/* 8-Track Sequencer Grid */}
      <div className="overflow-x-auto pb-1">
        <div className="min-w-[680px] space-y-1.5">
          {/* Step Numbers Header */}
          <div className="grid grid-cols-[175px_1fr] gap-2 items-center">
            <div className="text-[11px] font-medium text-[#9495A8] px-1">
              8 Instrument Channels
            </div>
            <div
              className="grid gap-1"
              style={{
                gridTemplateColumns: `repeat(${project.stepCount}, minmax(0, 1fr))`,
              }}
            >
              {Array.from({ length: project.stepCount }, (_, idx) => {
                const isPlayhead = isPlaying && currentStep === idx;
                return (
                  <div
                    key={idx}
                    className={`text-center text-[10px] font-mono tabular-nums py-0.5 rounded ${
                      isPlayhead
                        ? 'bg-[#00E5FF] text-[#080910] font-bold'
                        : idx % 4 === 0
                        ? 'text-[#F8FAFC]'
                        : 'text-[#9495A8]/60'
                    }`}
                  >
                    {idx + 1}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Channel Rows */}
          {INSTRUMENT_ORDER.map((id) => {
            const track = project.tracks[id];
            const steps = activeSteps[id];
            return (
              <div key={id} className="grid grid-cols-[175px_1fr] gap-2 items-center">
                {/* Track Header */}
                <div className="flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg bg-[#080910] border border-white/10">
                  <button
                    type="button"
                    onClick={() => void audioEngine.triggerInstrumentOneShot(id, 0.9)}
                    title={`Audition ${track.name}`}
                    className="flex items-center gap-2 min-w-0 text-left group"
                  >
                    <span
                      className="w-2.5 h-6 rounded-sm shrink-0"
                      style={{ backgroundColor: track.color }}
                    />
                    <span className="text-xs font-medium text-[#F8FAFC] truncate group-hover:text-[#00E5FF]">
                      {track.name}
                    </span>
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      aria-label={`Mute ${track.name}`}
                      aria-pressed={track.muted}
                      onClick={() => setTrackMix(id, { muted: !track.muted })}
                      className={`w-5 h-5 rounded text-[10px] font-bold flex items-center justify-center ${
                        track.muted
                          ? 'bg-[#FF2D95] text-white'
                          : 'bg-[#1C1D2A] text-[#9495A8] hover:text-white'
                      }`}
                    >
                      {track.muted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                    </button>
                    <button
                      type="button"
                      aria-label={`Solo ${track.name}`}
                      aria-pressed={track.solo}
                      onClick={() => setTrackMix(id, { solo: !track.solo })}
                      className={`w-5 h-5 rounded text-[10px] font-mono font-bold ${
                        track.solo
                          ? 'bg-[#B6FF00] text-[#080910]'
                          : 'bg-[#1C1D2A] text-[#9495A8] hover:text-white'
                      }`}
                    >
                      S
                    </button>
                  </div>
                </div>

                {/* Step Cells */}
                <div
                  className="grid gap-1"
                  style={{
                    gridTemplateColumns: `repeat(${project.stepCount}, minmax(0, 1fr))`,
                  }}
                >
                  {steps.map((cell, stepIdx) => {
                    const beatGroup = Math.floor(stepIdx / 4) % 2 === 0;
                    const isPlayhead = isPlaying && currentStep === stepIdx;
                    const isSelected =
                      selectedCell?.instrument === id && selectedCell?.step === stepIdx;
                    return (
                      <button
                        key={stepIdx}
                        type="button"
                        aria-label={`${track.name} step ${stepIdx + 1} ${cell.active ? 'active' : 'inactive'}`}
                        onPointerDown={() => handleCellPointerDown(id, stepIdx)}
                        onPointerEnter={() => handleCellPointerEnter(id, stepIdx)}
                        className={`relative h-9 rounded-md border transition-transform select-none overflow-hidden ${
                          isPlayhead
                            ? 'ring-2 ring-[#00E5FF] border-[#00E5FF]'
                            : isSelected
                            ? 'border-white'
                            : beatGroup
                            ? 'border-white/10'
                            : 'border-white/5'
                        } ${
                          cell.active
                            ? 'bg-[#1C1D2A]'
                            : beatGroup
                            ? 'bg-[#0F101B] hover:bg-[#181A2A]'
                            : 'bg-[#0B0C14] hover:bg-[#151725]'
                        }`}
                      >
                        {cell.active && (
                          <span
                            className="absolute inset-x-0 bottom-0 transition-all rounded-b-sm"
                            style={{
                              height: `${Math.round(cell.velocity * 100)}%`,
                              backgroundColor: track.color,
                              opacity: track.muted ? 0.3 : 0.88,
                            }}
                          />
                        )}
                        {cell.active && track.isMelodic && cell.note && project.stepCount === 16 && (
                          <span className="relative z-10 text-[9px] font-mono font-bold text-[#080910] drop-shadow-sm">
                            {cell.note}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
