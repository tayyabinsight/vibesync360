import {
  AiBeatArrangement,
  INSTRUMENT_ORDER,
  InstrumentId,
  MusicalScale,
  ProjectConfig,
  RhythmJudgment,
  StepCell,
  TrackConfig,
  TrackSteps,
} from '../types/music';
import { ProjectConfigSchema } from '../schemas/music';

const CHROMATIC_NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

const SCALE_INTERVALS: Record<MusicalScale, number[]> = {
  minor: [0, 2, 3, 5, 7, 8, 10],
  major: [0, 2, 4, 5, 7, 9, 11],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  bhairav: [0, 1, 4, 5, 7, 8, 11], // Hindustani Raag Bhairav — signature Desi Fusion scale
  pentatonic: [0, 3, 5, 7, 10],
};

export function getScaleNotes(
  rootKey: string,
  scale: MusicalScale,
  octave = 3,
  count = 8
): string[] {
  const rootIndex = Math.max(0, CHROMATIC_NOTES.indexOf(rootKey));
  const intervals = SCALE_INTERVALS[scale] ?? SCALE_INTERVALS.minor;
  const notes: string[] = [];
  for (let i = 0; i < count; i++) {
    const degree = intervals[i % intervals.length];
    const octOffset = Math.floor(i / intervals.length);
    const totalSemitones = rootIndex + degree;
    const noteName = CHROMATIC_NOTES[totalSemitones % 12];
    const finalOct = Math.min(6, Math.max(1, octave + octOffset + Math.floor(totalSemitones / 12)));
    notes.push(`${noteName}${finalOct}`);
  }
  return notes;
}

export function createDefaultTracks(): Record<InstrumentId, TrackConfig> {
  return {
    kick: {
      id: 'kick',
      name: 'Kick Drum',
      shortName: 'KICK',
      color: '#FF2D95',
      volume: 0.9,
      muted: false,
      solo: false,
      isMelodic: false,
      defaultNote: 'C1',
    },
    snare: {
      id: 'snare',
      name: 'Snare / Rim',
      shortName: 'SNR',
      color: '#8B5CF6',
      volume: 0.82,
      muted: false,
      solo: false,
      isMelodic: false,
      defaultNote: 'D2',
    },
    hihat: {
      id: 'hihat',
      name: 'Hi-Hat',
      shortName: 'HAT',
      color: '#00E5FF',
      volume: 0.68,
      muted: false,
      solo: false,
      isMelodic: false,
      defaultNote: 'F#3',
    },
    clap: {
      id: 'clap',
      name: 'Crowd Clap',
      shortName: 'CLP',
      color: '#F59E0B',
      volume: 0.76,
      muted: false,
      solo: false,
      isMelodic: false,
      defaultNote: 'E2',
    },
    perc: {
      id: 'perc',
      name: 'Tabla / Dhol Perc',
      shortName: 'PRC',
      color: '#B6FF00',
      volume: 0.8,
      muted: false,
      solo: false,
      isMelodic: true,
      defaultNote: 'C3',
    },
    bass: {
      id: 'bass',
      name: 'Sub Bass',
      shortName: 'BASS',
      color: '#EC4899',
      volume: 0.85,
      muted: false,
      solo: false,
      isMelodic: true,
      defaultNote: 'C2',
    },
    piano: {
      id: 'piano',
      name: 'Keys / Rhodes',
      shortName: 'KEYS',
      color: '#38BDF8',
      volume: 0.74,
      muted: false,
      solo: false,
      isMelodic: true,
      defaultNote: 'C4',
    },
    synth: {
      id: 'synth',
      name: 'Lead Synth',
      shortName: 'LEAD',
      color: '#A78BFA',
      volume: 0.72,
      muted: false,
      solo: false,
      isMelodic: true,
      defaultNote: 'G4',
    },
  };
}

export function createEmptySteps(stepCount: 16 | 32 = 16): TrackSteps {
  const result = {} as TrackSteps;
  for (const id of INSTRUMENT_ORDER) {
    result[id] = Array.from({ length: stepCount }, () => ({
      active: false,
      velocity: 0.85,
    }));
  }
  return result;
}

export function resizeTrackSteps(steps: TrackSteps, targetCount: 16 | 32): TrackSteps {
  const next = {} as TrackSteps;
  for (const id of INSTRUMENT_ORDER) {
    const arr = steps[id] ?? [];
    if (targetCount === 32 && arr.length < 32) {
      const doubled = [...arr, ...arr].slice(0, 32).map((c) => ({ ...c }));
      next[id] = doubled;
    } else {
      next[id] = arr.slice(0, targetCount).map((c) => ({ ...c }));
    }
  }
  return next;
}

export function cloneTrackSteps(steps: TrackSteps): TrackSteps {
  const cloned = {} as TrackSteps;
  for (const id of INSTRUMENT_ORDER) {
    cloned[id] = (steps[id] ?? []).map((cell) => ({ ...cell }));
  }
  return cloned;
}

export function generateEuclideanPattern(pulses: number, steps: number): boolean[] {
  if (pulses <= 0) return Array(steps).fill(false);
  if (pulses >= steps) return Array(steps).fill(true);
  const pattern: boolean[] = [];
  let bucket = steps - pulses;
  for (let i = 0; i < steps; i++) {
    bucket += pulses;
    if (bucket >= steps) {
      bucket -= steps;
      pattern.push(true);
    } else {
      pattern.push(false);
    }
  }
  return pattern;
}

export function randomizeTrackSteps(
  stepCount: 16 | 32,
  key: string,
  scale: MusicalScale,
  seedFn: () => number = Math.random
): TrackSteps {
  const bassNotes = getScaleNotes(key, scale, 2, 6);
  const leadNotes = getScaleNotes(key, scale, 4, 8);
  const percNotes = getScaleNotes(key, scale, 3, 4);

  const probs: Record<InstrumentId, number> = {
    kick: 0.28,
    snare: 0.2,
    hihat: 0.55,
    clap: 0.16,
    perc: 0.32,
    bass: 0.35,
    piano: 0.25,
    synth: 0.28,
  };

  const result = {} as TrackSteps;
  for (const id of INSTRUMENT_ORDER) {
    result[id] = Array.from({ length: stepCount }, (_, idx) => {
      let active = seedFn() < probs[id];
      // Musical anchor bias
      if (id === 'kick' && (idx % 4 === 0)) active = seedFn() < 0.8;
      if (id === 'snare' && (idx % 8 === 4)) active = true;
      const velocity = Number((0.6 + seedFn() * 0.35).toFixed(2));
      let note: string | undefined;
      if (id === 'bass') note = bassNotes[Math.floor(seedFn() * bassNotes.length)];
      if (id === 'piano' || id === 'synth') note = leadNotes[Math.floor(seedFn() * leadNotes.length)];
      if (id === 'perc') note = percNotes[Math.floor(seedFn() * percNotes.length)];
      return { active, velocity, note };
    });
  }
  return result;
}

export function arrangementToTrackSteps(
  arrangement: AiBeatArrangement,
  stepCount: 16 | 32
): TrackSteps {
  const base = {} as TrackSteps;
  for (const id of INSTRUMENT_ORDER) {
    const pattern = arrangement.patterns[id] ?? Array(16).fill(false);
    const velocities = arrangement.velocities[id] ?? Array(16).fill(0.85);
    const percNotes = getScaleNotes(arrangement.key, arrangement.scale, 3, 4);

    const cells16: StepCell[] = Array.from({ length: 16 }, (_, idx) => {
      let note: string | undefined;
      if (id === 'bass') note = arrangement.bassNotes[idx];
      if (id === 'piano' || id === 'synth') note = arrangement.melodyNotes[idx];
      if (id === 'perc') note = percNotes[idx % percNotes.length];
      return {
        active: Boolean(pattern[idx]),
        velocity: Math.min(1, Math.max(0.1, velocities[idx] ?? 0.85)),
        note,
      };
    });

    base[id] =
      stepCount === 32
        ? [...cells16, ...cells16.map((c) => ({ ...c }))]
        : cells16;
  }
  return base;
}

// Crowd Energy Physics
export const ENERGY_MAX = 100;
export const HYPE_COOLDOWN_MS = 450;
export const DROP_COOLDOWN_MS = 12000;

export function applyHypeContribution(
  currentEnergy: number,
  amount: number,
  nowMs: number,
  lastHypeMs: number,
  dropCooldownUntilMs: number
): {
  energy: number;
  accepted: boolean;
  triggeredDrop: boolean;
  nextCooldownUntilMs: number;
} {
  if (nowMs < dropCooldownUntilMs) {
    return {
      energy: currentEnergy,
      accepted: false,
      triggeredDrop: false,
      nextCooldownUntilMs: dropCooldownUntilMs,
    };
  }
  if (nowMs - lastHypeMs < HYPE_COOLDOWN_MS) {
    return {
      energy: currentEnergy,
      accepted: false,
      triggeredDrop: false,
      nextCooldownUntilMs: dropCooldownUntilMs,
    };
  }
  const clampedAmount = Math.max(1, Math.min(25, amount));
  const nextEnergy = Math.min(ENERGY_MAX, currentEnergy + clampedAmount);
  const triggeredDrop = nextEnergy >= ENERGY_MAX;
  return {
    energy: nextEnergy,
    accepted: true,
    triggeredDrop,
    nextCooldownUntilMs: triggeredDrop ? nowMs + DROP_COOLDOWN_MS : dropCooldownUntilMs,
  };
}

export function decayEnergy(currentEnergy: number, deltaSeconds: number, ratePerSec = 2.2): number {
  if (currentEnergy <= 0 || deltaSeconds <= 0) return currentEnergy;
  return Math.max(0, Number((currentEnergy - ratePerSec * deltaSeconds).toFixed(2)));
}

// Rhythm Battle Timing Judgment (in milliseconds delta from ideal audio-clock beat)
export function judgeHitTiming(absDeltaMs: number): {
  judgment: RhythmJudgment;
  points: number;
} {
  if (absDeltaMs <= 65) {
    return { judgment: 'perfect', points: 300 };
  }
  if (absDeltaMs <= 145) {
    return { judgment: 'good', points: 150 };
  }
  return { judgment: 'miss', points: 0 };
}

export function calculateComboMultiplier(combo: number): number {
  if (combo >= 30) return 4;
  if (combo >= 15) return 3;
  if (combo >= 6) return 2;
  return 1;
}

// Shareable URL Encoding & Validation
export function encodeProjectToShareToken(project: ProjectConfig): string {
  const json = JSON.stringify(project);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeProjectFromShareToken(token: string): ProjectConfig | null {
  try {
    const padded = token.replace(/-/g, '+').replace(/_/g, '/');
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const jsonStr = new TextDecoder().decode(bytes);
    const parsedJson = JSON.parse(jsonStr);
    const validated = ProjectConfigSchema.safeParse(parsedJson);
    return validated.success ? (validated.data as ProjectConfig) : null;
  } catch {
    return null;
  }
}

export function sanitizeImportedProject(rawJsonText: string): {
  ok: true;
  project: ProjectConfig;
} | {
  ok: false;
  error: string;
} {
  try {
    if (rawJsonText.length > 500_000) {
      return { ok: false, error: 'Project file exceeds 500 KB limit.' };
    }
    const parsed = JSON.parse(rawJsonText);
    const validated = ProjectConfigSchema.safeParse(parsed);
    if (!validated.success) {
      return {
        ok: false,
        error: `Invalid project structure: ${validated.error.issues[0]?.message ?? 'validation failed'}`,
      };
    }
    return { ok: true, project: validated.data as ProjectConfig };
  } catch {
    return { ok: false, error: 'File is not valid JSON.' };
  }
}
