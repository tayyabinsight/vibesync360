export type InstrumentId =
  | 'kick'
  | 'snare'
  | 'hihat'
  | 'clap'
  | 'perc'
  | 'bass'
  | 'piano'
  | 'synth';

export const INSTRUMENT_ORDER: InstrumentId[] = [
  'kick',
  'snare',
  'hihat',
  'clap',
  'perc',
  'bass',
  'piano',
  'synth',
];

export type MusicalScale =
  | 'minor'
  | 'major'
  | 'dorian'
  | 'phrygian'
  | 'bhairav'
  | 'pentatonic';

export type SoundPackId = 'electronic' | 'desi' | 'lofi' | 'cyber';

export type VisualThemeId =
  | 'violet-pulse'
  | 'karachi-gold'
  | 'cyber-cyan'
  | 'neon-magenta'
  | 'lime-acid';

export type VisualizerMode =
  | 'particle-galaxy'
  | 'neon-tunnel'
  | 'radial-spectrum'
  | 'waveform-mountains'
  | 'cyber-grid'
  | 'liquid-pulse'
  | 'concert-stage';

export type PatternSlotId = 'A' | 'B' | 'C' | 'D';

export interface StepCell {
  active: boolean;
  velocity: number; // 0.1 to 1.0
  note?: string; // e.g. 'C2', 'G3' for melodic/perc pitch
}

export type TrackSteps = Record<InstrumentId, StepCell[]>;

export interface TrackConfig {
  id: InstrumentId;
  name: string;
  shortName: string;
  color: string;
  volume: number; // 0 to 1
  muted: boolean;
  solo: boolean;
  isMelodic: boolean;
  defaultNote: string;
}

export interface EffectsConfig {
  reverbWet: number; // 0 to 0.85
  delayWet: number; // 0 to 0.75
  distortion: number; // 0 to 0.65
  lowpassHz: number; // 180 to 20000
  highpassHz: number; // 20 to 2500
  masterVolume: number; // 0 to 1 (safe max)
}

export interface PatternBank {
  A: TrackSteps;
  B: TrackSteps;
  C: TrackSteps;
  D: TrackSteps;
}

export interface ProjectConfig {
  id: string;
  title: string;
  genre: string;
  bpm: number;
  key: string;
  scale: MusicalScale;
  swing: number; // 0 to 0.6
  stepCount: 16 | 32;
  soundPack: SoundPackId;
  activePatternId: PatternSlotId;
  patterns: PatternBank;
  tracks: Record<InstrumentId, TrackConfig>;
  effects: EffectsConfig;
  visualTheme: VisualThemeId;
  energyLevel: number; // 1 to 10
  createdAt: number;
  updatedAt: number;
}

export interface GenrePreset {
  id: string;
  name: string;
  genre: string;
  description: string;
  bpm: number;
  key: string;
  scale: MusicalScale;
  swing: number;
  soundPack: SoundPackId;
  visualTheme: VisualThemeId;
  energyLevel: number;
  steps: TrackSteps;
  effects: Partial<EffectsConfig>;
  isDesiFusion?: boolean;
}

export interface AiBeatArrangement {
  projectTitle: string;
  genre: string;
  bpm: number;
  key: string;
  scale: MusicalScale;
  soundPack: SoundPackId;
  swing: number;
  visualTheme: VisualThemeId;
  energyLevel: number;
  explanation: string;
  patterns: Record<InstrumentId, boolean[]>;
  velocities: Record<InstrumentId, number[]>;
  bassNotes: string[];
  melodyNotes: string[];
  effects: {
    reverbWet: number;
    delayWet: number;
    distortion: number;
    lowpassHz: number;
    highpassHz: number;
  };
}

export type AiActionMode =
  | 'generate'
  | 'regenerate'
  | 'surprise'
  | 'energy_up'
  | 'chill'
  | 'add_bass'
  | 'simplify'
  | 'remix';

export interface DjDeckState {
  id: 'A' | 'B';
  title: string;
  presetId: string;
  isPlaying: boolean;
  bpm: number;
  volume: number; // 0 to 1
  eqLow: number; // -12 to +6 dB
  eqMid: number; // -12 to +6 dB
  eqHigh: number; // -12 to +6 dB
  filterHz: number; // 150 to 20000
  echoWet: number; // 0 to 0.7
  loopActive: boolean;
  loopBars: 1 | 2 | 4;
  cueStep: number;
  customFileName?: string;
}

export interface PartyParticipant {
  id: string;
  name: string;
  avatar: string;
  role: 'host' | 'guest';
  assignedInstrument?: InstrumentId | null;
  lastActiveAt: number;
}

export interface PartyReaction {
  id: string;
  senderName: string;
  emoji: string;
  createdAt: number;
}

export interface PartyRoomState {
  code: string;
  hostId: string;
  version: number;
  bpm: number;
  isPlaying: boolean;
  crowdEnabled: boolean;
  energy: number; // 0 to 100
  dropCount: number;
  dropCooldownUntil: number;
  activeDropAtBar: number | null;
  pendingMoodVote: boolean;
  moodVotes: Record<string, number>;
  participants: PartyParticipant[];
  reactions: PartyReaction[];
  sharedPatternHits: Array<{
    instrument: InstrumentId;
    step: number;
    by: string;
  }>;
  updatedAt: number;
}

export type AppView =
  | 'landing'
  | 'studio'
  | 'dj'
  | 'party'
  | 'air-dj'
  | 'visualizer'
  | 'battle';

export type RhythmJudgment = 'perfect' | 'good' | 'miss';

export interface RhythmHighScore {
  difficulty: 'chill' | 'groove' | 'hyper';
  score: number;
  maxCombo: number;
  accuracy: number;
  achievedAt: number;
}
