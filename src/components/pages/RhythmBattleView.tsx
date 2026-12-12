import React, { useEffect, useRef, useState } from 'react';
import * as Tone from 'tone';
import { Trophy, Play, Square, Gamepad2 } from 'lucide-react';
import { audioEngine } from '../../audio/engine/VibeAudioEngine';
import { calculateComboMultiplier, judgeHitTiming } from '../../utils/musicMath';
import { loadRhythmHighScores, saveRhythmHighScore } from '../../services/projectStorage';
import { RhythmHighScore, RhythmJudgment } from '../../types/music';
import { useVibeStore } from '../../stores/useVibeStore';

interface BeatNote {
  id: number;
  lane: number; // 0..3
  targetAudioTime: number;
  hit: boolean;
  missed: boolean;
}

const LANE_KEYS = ['D', 'F', 'J', 'K'];
const LANE_COLORS = ['#FF2D95', '#8B5CF6', '#00E5FF', '#B6FF00'];
const LANE_INSTRUMENTS = ['kick', 'snare', 'hihat', 'synth'] as const;

export const RhythmBattleView: React.FC = () => {
  const project = useVibeStore((s) => s.project);
  const [difficulty, setDifficulty] = useState<'chill' | 'groove' | 'hyper'>('groove');
  const [gameState, setGameState] = useState<'idle' | 'playing' | 'finished'>('idle');
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [lastJudgment, setLastJudgment] = useState<{ label: RhythmJudgment; id: number } | null>(
    null
  );
  const [highScores, setHighScores] = useState<RhythmHighScore[]>(() => loadRhythmHighScores());
  const [hitsTotal, setHitsTotal] = useState({ perfect: 0, good: 0, miss: 0 });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const notesRef = useRef<BeatNote[]>([]);
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const maxComboRef = useRef(0);
  const hitsRef = useRef({ perfect: 0, good: 0, miss: 0 });
  const endAudioTimeRef = useRef(0);

  const startBattle = async () => {
    const ok = await audioEngine.ensureStarted();
    if (!ok) return;
    audioEngine.syncProject(project);
    await audioEngine.startTransport();

    const nowAudio = Tone.getContext().currentTime;
    const stepSec = 60 / project.bpm / (difficulty === 'hyper' ? 2 : 1);
    const totalNotes = difficulty === 'chill' ? 24 : difficulty === 'groove' ? 36 : 48;

    const chart: BeatNote[] = Array.from({ length: totalNotes }, (_, idx) => ({
      id: idx + 1,
      lane: (idx * 3 + (idx % 2)) % 4,
      targetAudioTime: nowAudio + 1.6 + idx * stepSec,
      hit: false,
      missed: false,
    }));

    notesRef.current = chart;
    endAudioTimeRef.current = chart[chart.length - 1].targetAudioTime + 1.2;
    scoreRef.current = 0;
    comboRef.current = 0;
    maxComboRef.current = 0;
    hitsRef.current = { perfect: 0, good: 0, miss: 0 };

    setScore(0);
    setCombo(0);
    setMaxCombo(0);
    setHitsTotal({ perfect: 0, good: 0, miss: 0 });
    setLastJudgment(null);
    setGameState('playing');
  };

  const stopBattle = () => {
    audioEngine.stopTransport();
    setGameState('idle');
  };

  const triggerLane = (lane: number) => {
    if (gameState !== 'playing') return;
    void audioEngine.triggerInstrumentOneShot(LANE_INSTRUMENTS[lane], 0.9);
    const nowAudio = Tone.getContext().currentTime;

    // Find closest unhit note in this lane
    let bestNote: BeatNote | null = null;
    let bestDeltaMs = Infinity;
    for (const note of notesRef.current) {
      if (note.lane !== lane || note.hit || note.missed) continue;
      const deltaMs = Math.abs(note.targetAudioTime - nowAudio) * 1000;
      if (deltaMs < bestDeltaMs) {
        bestDeltaMs = deltaMs;
        bestNote = note;
      }
    }

    if (!bestNote || bestDeltaMs > 220) {
      return;
    }

    const { judgment, points } = judgeHitTiming(bestDeltaMs);
    if (judgment === 'miss') {
      bestNote.missed = true;
      comboRef.current = 0;
      hitsRef.current.miss += 1;
    } else {
      bestNote.hit = true;
      comboRef.current += 1;
      maxComboRef.current = Math.max(maxComboRef.current, comboRef.current);
      const mult = calculateComboMultiplier(comboRef.current);
      scoreRef.current += points * mult;
      hitsRef.current[judgment] += 1;
    }

    setScore(scoreRef.current);
    setCombo(comboRef.current);
    setMaxCombo(maxComboRef.current);
    setHitsTotal({ ...hitsRef.current });
    setLastJudgment({ label: judgment, id: Date.now() });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const idx = LANE_KEYS.indexOf(e.key.toUpperCase());
      if (idx !== -1 && !e.repeat) {
        triggerLane(idx);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  useEffect(() => {
    if (gameState !== 'playing') return;
    let rafId = 0;

    const renderLoop = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const w = canvas.width;
      const h = canvas.height;
      const hitLineY = h - 64;
      const laneW = w / 4;
      const nowAudio = Tone.getContext().currentTime;

      ctx.fillStyle = '#080910';
      ctx.fillRect(0, 0, w, h);

      // Lane dividers
      for (let i = 0; i < 4; i++) {
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.strokeRect(i * laneW, 0, laneW, h);
      }

      // Target receptor line
      ctx.fillStyle = 'rgba(0, 229, 255, 0.25)';
      ctx.fillRect(0, hitLineY - 4, w, 8);

      // Draw & update notes relative to Tone audio clock
      const travelSec = difficulty === 'hyper' ? 1.15 : difficulty === 'groove' ? 1.55 : 2.0;
      for (const note of notesRef.current) {
        if (note.hit) continue;
        const timeLeft = note.targetAudioTime - nowAudio;
        if (timeLeft < -0.18 && !note.missed) {
          note.missed = true;
          comboRef.current = 0;
          hitsRef.current.miss += 1;
          setCombo(0);
          setHitsTotal({ ...hitsRef.current });
        }
        if (note.missed) continue;

        const progress = 1 - timeLeft / travelSec;
        if (progress < -0.1 || progress > 1.2) continue;
        const y = progress * hitLineY;
        const x = note.lane * laneW + 14;
        ctx.fillStyle = LANE_COLORS[note.lane];
        ctx.fillRect(x, y - 10, laneW - 28, 20);
      }

      if (nowAudio >= endAudioTimeRef.current) {
        const total =
          hitsRef.current.perfect + hitsRef.current.good + hitsRef.current.miss || 1;
        const accuracy = Math.round(
          ((hitsRef.current.perfect + hitsRef.current.good * 0.6) / total) * 100
        );
        const updatedScores = saveRhythmHighScore({
          difficulty,
          score: scoreRef.current,
          maxCombo: maxComboRef.current,
          accuracy,
          achievedAt: Date.now(),
        });
        setHighScores(updatedScores);
        setGameState('finished');
        return;
      }

      rafId = requestAnimationFrame(renderLoop);
    };

    rafId = requestAnimationFrame(renderLoop);
    return () => cancelAnimationFrame(rafId);
  }, [gameState, difficulty]);

  return (
    <div className="flex-1 max-w-5xl w-full mx-auto p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#F8FAFC] flex items-center gap-2">
            <Gamepad2 className="w-6 h-6 text-[#FF2D95]" />
            Rhythm Battle Arena
          </h1>
          <p className="text-sm text-[#9495A8]">
            Hit notes as they cross the neon receptor line using keys D, F, J, K or tap the lanes directly.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-[#141522] p-1 rounded-xl border border-white/10">
            {(['chill', 'groove', 'hyper'] as const).map((diff) => (
              <button
                key={diff}
                type="button"
                disabled={gameState === 'playing'}
                onClick={() => setDifficulty(diff)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                  difficulty === diff
                    ? 'bg-[#8B5CF6] text-white'
                    : 'text-[#9495A8] hover:text-white'
                }`}
              >
                {diff}
              </button>
            ))}
          </div>

          {gameState === 'playing' ? (
            <button
              type="button"
              onClick={stopBattle}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF2D95] text-white text-xs font-semibold"
            >
              <Square className="w-3.5 h-3.5" />
              Stop
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void startBattle()}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#B6FF00] text-[#080910] text-xs font-bold"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              {gameState === 'finished' ? 'Play Again' : 'Start Battle'}
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-5 items-start">
        <div className="rounded-2xl bg-[#141522] border border-white/10 p-4 space-y-3">
          {/* HUD Bar */}
          <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#080910] border border-white/10 text-xs">
            <div>
              <span className="text-[#9495A8]">Score: </span>
              <span className="font-mono tabular-nums font-bold text-[#F8FAFC] text-sm">
                {score}
              </span>
            </div>
            <div>
              {lastJudgment && (
                <span
                  className={`font-display font-extrabold uppercase tracking-wider ${
                    lastJudgment.label === 'perfect'
                      ? 'text-[#B6FF00]'
                      : lastJudgment.label === 'good'
                      ? 'text-[#00E5FF]'
                      : 'text-[#FF2D95]'
                  }`}
                >
                  {lastJudgment.label}!
                </span>
              )}
            </div>
            <div>
              <span className="text-[#9495A8]">Combo: </span>
              <span className="font-mono tabular-nums font-bold text-[#00E5FF] text-sm">
                {combo}x ({calculateComboMultiplier(combo)}x Mult)
              </span>
            </div>
          </div>

          <canvas
            ref={canvasRef}
            width={560}
            height={380}
            className="w-full h-[360px] rounded-xl border border-white/10"
          />

          {/* Interactive Touch/Click Lane Pads */}
          <div className="grid grid-cols-4 gap-2">
            {LANE_KEYS.map((key, idx) => (
              <button
                key={key}
                type="button"
                onPointerDown={() => triggerLane(idx)}
                className="py-3 rounded-xl bg-[#080910] hover:bg-[#1C1D2A] active:scale-95 border border-white/15 font-mono text-sm font-bold transition-transform"
                style={{ color: LANE_COLORS[idx] }}
              >
                {key}
              </button>
            ))}
          </div>

          {gameState === 'finished' && (
            <div className="p-4 rounded-xl bg-[#080910] border border-[#B6FF00]/40 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <div className="font-display text-base font-bold text-[#B6FF00]">
                  Round Complete!
                </div>
                <div className="text-[#9495A8] tabular-nums">
                  Perfect: {hitsTotal.perfect} · Good: {hitsTotal.good} · Miss: {hitsTotal.miss} · Max Combo: {maxCombo}
                </div>
              </div>
              <div className="font-mono text-xl font-extrabold text-[#F8FAFC] tabular-nums">
                {score} pts
              </div>
            </div>
          )}
        </div>

        {/* High Scores */}
        <aside className="rounded-2xl bg-[#141522] border border-white/10 p-4 space-y-3">
          <h2 className="font-display text-sm font-semibold text-[#F8FAFC] flex items-center gap-2">
            <Trophy className="w-4 h-4 text-[#F59E0B]" />
            Local High Scores
          </h2>
          {highScores.length === 0 ? (
            <p className="text-xs text-[#9495A8]">
              Complete a round to record your personal best score.
            </p>
          ) : (
            <div className="space-y-2">
              {highScores.map((entry, idx) => (
                <div
                  key={`${entry.achievedAt}-${idx}`}
                  className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#080910] border border-white/10 text-xs"
                >
                  <div>
                    <div className="font-mono font-bold text-[#F8FAFC] tabular-nums">
                      #{idx + 1} · {entry.score}
                    </div>
                    <div className="text-[10px] text-[#9495A8] capitalize">
                      {entry.difficulty} · {entry.accuracy}% acc
                    </div>
                  </div>
                  <span className="font-mono text-[11px] text-[#00E5FF]">
                    {entry.maxCombo}x
                  </span>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
