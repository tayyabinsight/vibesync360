import { z } from 'zod';
import { INSTRUMENT_ORDER } from '../types/music';

const stepBoolArray16 = z.array(z.boolean()).length(16);
const velocityArray16 = z.array(z.number().min(0.1).max(1)).length(16);
const noteNameRegex = /^[A-G][#b]?[1-6]$/;

export const MusicalScaleSchema = z.enum([
  'minor',
  'major',
  'dorian',
  'phrygian',
  'bhairav',
  'pentatonic',
]);

export const SoundPackSchema = z.enum(['electronic', 'desi', 'lofi', 'cyber']);

export const VisualThemeSchema = z.enum([
  'violet-pulse',
  'karachi-gold',
  'cyber-cyan',
  'neon-magenta',
  'lime-acid',
]);

export const AiBeatArrangementSchema = z.object({
  projectTitle: z.string().min(2).max(60),
  genre: z.string().min(2).max(40),
  bpm: z.number().min(60).max(180),
  key: z.enum(['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']),
  scale: MusicalScaleSchema,
  soundPack: SoundPackSchema,
  swing: z.number().min(0).max(0.6),
  visualTheme: VisualThemeSchema,
  energyLevel: z.number().int().min(1).max(10),
  explanation: z.string().min(8).max(320),
  patterns: z.object({
    kick: stepBoolArray16,
    snare: stepBoolArray16,
    hihat: stepBoolArray16,
    clap: stepBoolArray16,
    perc: stepBoolArray16,
    bass: stepBoolArray16,
    piano: stepBoolArray16,
    synth: stepBoolArray16,
  }),
  velocities: z.object({
    kick: velocityArray16,
    snare: velocityArray16,
    hihat: velocityArray16,
    clap: velocityArray16,
    perc: velocityArray16,
    bass: velocityArray16,
    piano: velocityArray16,
    synth: velocityArray16,
  }),
  bassNotes: z.array(z.string().regex(noteNameRegex)).length(16),
  melodyNotes: z.array(z.string().regex(noteNameRegex)).length(16),
  effects: z.object({
    reverbWet: z.number().min(0).max(0.85),
    delayWet: z.number().min(0).max(0.75),
    distortion: z.number().min(0).max(0.65),
    lowpassHz: z.number().min(180).max(20000),
    highpassHz: z.number().min(20).max(2500),
  }),
});

export const StepCellSchema = z.object({
  active: z.boolean(),
  velocity: z.number().min(0.1).max(1),
  note: z.string().regex(noteNameRegex).optional(),
});

const TrackStepsShape = Object.fromEntries(
  INSTRUMENT_ORDER.map((id) => [id, z.array(StepCellSchema).min(16).max(32)])
) as Record<(typeof INSTRUMENT_ORDER)[number], z.ZodArray<typeof StepCellSchema>>;

export const TrackStepsSchema = z.object(TrackStepsShape);

export const TrackConfigSchema = z.object({
  id: z.enum(['kick', 'snare', 'hihat', 'clap', 'perc', 'bass', 'piano', 'synth']),
  name: z.string().min(1).max(32),
  shortName: z.string().min(1).max(8),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  volume: z.number().min(0).max(1),
  muted: z.boolean(),
  solo: z.boolean(),
  isMelodic: z.boolean(),
  defaultNote: z.string().regex(noteNameRegex),
});

export const EffectsConfigSchema = z.object({
  reverbWet: z.number().min(0).max(0.85),
  delayWet: z.number().min(0).max(0.75),
  distortion: z.number().min(0).max(0.65),
  lowpassHz: z.number().min(180).max(20000),
  highpassHz: z.number().min(20).max(2500),
  masterVolume: z.number().min(0).max(1),
});

export const ProjectConfigSchema = z.object({
  id: z.string().min(1).max(64),
  title: z.string().min(1).max(64),
  genre: z.string().min(1).max(40),
  bpm: z.number().min(60).max(180),
  key: z.string().min(1).max(4),
  scale: MusicalScaleSchema,
  swing: z.number().min(0).max(0.6),
  stepCount: z.union([z.literal(16), z.literal(32)]),
  soundPack: SoundPackSchema,
  activePatternId: z.enum(['A', 'B', 'C', 'D']),
  patterns: z.object({
    A: TrackStepsSchema,
    B: TrackStepsSchema,
    C: TrackStepsSchema,
    D: TrackStepsSchema,
  }),
  tracks: z.object({
    kick: TrackConfigSchema,
    snare: TrackConfigSchema,
    hihat: TrackConfigSchema,
    clap: TrackConfigSchema,
    perc: TrackConfigSchema,
    bass: TrackConfigSchema,
    piano: TrackConfigSchema,
    synth: TrackConfigSchema,
  }),
  effects: EffectsConfigSchema,
  visualTheme: VisualThemeSchema,
  energyLevel: z.number().min(1).max(10),
  createdAt: z.number(),
  updatedAt: z.number(),
});

export const GenerateBeatRequestSchema = z.object({
  prompt: z.string().max(280).default('Create a vibrant DevFest party groove'),
  mode: z
    .enum([
      'generate',
      'regenerate',
      'surprise',
      'energy_up',
      'chill',
      'add_bass',
      'simplify',
      'remix',
    ])
    .default('generate'),
  currentContext: z
    .object({
      title: z.string().max(64).optional(),
      genre: z.string().max(40).optional(),
      bpm: z.number().min(60).max(180).optional(),
      key: z.string().max(4).optional(),
      scale: MusicalScaleSchema.optional(),
      energyLevel: z.number().min(1).max(10).optional(),
    })
    .optional(),
});
