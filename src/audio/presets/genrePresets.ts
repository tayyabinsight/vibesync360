import {
  GenrePreset,
  INSTRUMENT_ORDER,
  InstrumentId,
  ProjectConfig,
  StepCell,
  TrackSteps,
} from '../../types/music';
import {
  cloneTrackSteps,
  createDefaultTracks,
  getScaleNotes,
} from '../../utils/musicMath';

function buildSteps(
  hits: Record<InstrumentId, number[]>,
  notes?: Partial<Record<InstrumentId, Record<number, string>>>,
  velocities?: Partial<Record<InstrumentId, Record<number, number>>>
): TrackSteps {
  const result = {} as TrackSteps;
  for (const id of INSTRUMENT_ORDER) {
    const activeSet = new Set(hits[id] ?? []);
    result[id] = Array.from({ length: 16 }, (_, step): StepCell => ({
      active: activeSet.has(step),
      velocity: velocities?.[id]?.[step] ?? (step % 4 === 0 ? 0.94 : 0.78),
      note: notes?.[id]?.[step],
    }));
  }
  return result;
}

export const GENRE_PRESETS: GenrePreset[] = [
  {
    id: 'karachi-rooftop-desi',
    name: 'Karachi Rooftop Desi Fusion',
    genre: 'Desi Fusion',
    description: 'Dhol-inspired sub bounce, tabla groove, and Raag Bhairav lead synth.',
    bpm: 112,
    key: 'C',
    scale: 'bhairav',
    swing: 0.18,
    soundPack: 'desi',
    visualTheme: 'karachi-gold',
    energyLevel: 8,
    isDesiFusion: true,
    effects: { reverbWet: 0.28, delayWet: 0.24, distortion: 0.1, lowpassHz: 16000 },
    steps: buildSteps(
      {
        kick: [0, 3, 6, 8, 10, 14],
        snare: [4, 12],
        hihat: [0, 2, 4, 6, 8, 10, 12, 14, 15],
        clap: [4, 12, 15],
        perc: [0, 2, 3, 5, 7, 8, 10, 11, 13, 15],
        bass: [0, 3, 6, 8, 10, 14],
        piano: [0, 4, 8, 12],
        synth: [0, 2, 3, 6, 8, 10, 12, 14],
      },
      {
        perc: { 0: 'C3', 2: 'G3', 3: 'C#3', 5: 'E3', 7: 'G3', 8: 'C3', 10: 'G#3', 11: 'E3', 13: 'C#3', 15: 'B3' },
        bass: { 0: 'C2', 3: 'C2', 6: 'G1', 8: 'C2', 10: 'G#1', 14: 'C#2' },
        piano: { 0: 'C4', 4: 'E4', 8: 'G#4', 12: 'G4' },
        synth: { 0: 'C5', 2: 'C#5', 3: 'E5', 6: 'G5', 8: 'G#5', 10: 'G5', 12: 'E5', 14: 'C#5' },
      }
    ),
  },
  {
    id: 'desi-fusion-dhol',
    name: 'Desi Bass Drop',
    genre: 'Desi Fusion',
    description: 'Heavy 808 dhol cadence with syncopated tabla rolls and hypnotic synth hooks.',
    bpm: 126,
    key: 'D',
    scale: 'phrygian',
    swing: 0.14,
    soundPack: 'desi',
    visualTheme: 'neon-magenta',
    energyLevel: 9,
    isDesiFusion: true,
    effects: { reverbWet: 0.24, delayWet: 0.28, distortion: 0.18, lowpassHz: 18000 },
    steps: buildSteps(
      {
        kick: [0, 4, 6, 8, 12, 14],
        snare: [4, 12],
        hihat: [1, 2, 3, 5, 6, 7, 9, 10, 11, 13, 14, 15],
        clap: [4, 12],
        perc: [0, 1, 3, 4, 6, 8, 9, 11, 12, 14, 15],
        bass: [0, 3, 6, 8, 11, 14],
        piano: [0, 6, 12],
        synth: [0, 3, 4, 7, 8, 11, 12, 15],
      },
      {
        perc: { 0: 'D3', 1: 'A3', 3: 'D#3', 4: 'D3', 6: 'F3', 8: 'D3', 9: 'A3', 11: 'F3', 12: 'D#3', 14: 'A3', 15: 'C4' },
        bass: { 0: 'D2', 3: 'D#2', 6: 'D2', 8: 'D2', 11: 'A1', 14: 'C2' },
        piano: { 0: 'D4', 6: 'D#4', 12: 'A3' },
        synth: { 0: 'D5', 3: 'D#5', 4: 'F5', 7: 'A5', 8: 'A#5', 11: 'A5', 12: 'F5', 15: 'D#5' },
      }
    ),
  },
  {
    id: 'cyberpunk-overdrive',
    name: 'Cyberpunk Overdrive',
    genre: 'Cyberpunk',
    description: 'Gritty industrial bassline, razor hi-hats, and neon arpeggios at 132 BPM.',
    bpm: 132,
    key: 'F',
    scale: 'minor',
    swing: 0.04,
    soundPack: 'cyber',
    visualTheme: 'cyber-cyan',
    energyLevel: 9,
    effects: { reverbWet: 0.3, delayWet: 0.25, distortion: 0.32, lowpassHz: 15500 },
    steps: buildSteps(
      {
        kick: [0, 4, 8, 12],
        snare: [4, 12],
        hihat: [2, 6, 10, 14, 15],
        clap: [4, 12],
        perc: [1, 7, 9, 13],
        bass: [0, 2, 3, 4, 6, 8, 10, 11, 12, 14],
        piano: [0, 8],
        synth: [0, 2, 4, 6, 8, 10, 12, 14],
      },
      {
        bass: { 0: 'F1', 2: 'F1', 3: 'G#1', 4: 'F1', 6: 'C2', 8: 'F1', 10: 'F1', 11: 'D#2', 12: 'C2', 14: 'G#1' },
        piano: { 0: 'F3', 8: 'C4' },
        synth: { 0: 'F4', 2: 'G#4', 4: 'C5', 6: 'D#5', 8: 'F5', 10: 'D#5', 12: 'C5', 14: 'G#4' },
      }
    ),
  },
  {
    id: 'devfest-edm-anthem',
    name: 'DevFest Mainstage EDM',
    genre: 'EDM',
    description: 'Four-on-the-floor festival punch with euphoric synth chords and driving hats.',
    bpm: 128,
    key: 'A',
    scale: 'minor',
    swing: 0.02,
    soundPack: 'electronic',
    visualTheme: 'violet-pulse',
    energyLevel: 10,
    effects: { reverbWet: 0.35, delayWet: 0.22, distortion: 0.14, lowpassHz: 19000 },
    steps: buildSteps(
      {
        kick: [0, 4, 8, 12],
        snare: [4, 12],
        hihat: [2, 6, 10, 14],
        clap: [4, 12, 14],
        perc: [3, 7, 11, 15],
        bass: [0, 2, 4, 6, 8, 10, 12, 14],
        piano: [0, 3, 6, 8, 11, 14],
        synth: [0, 3, 6, 8, 11, 14],
      },
      {
        bass: { 0: 'A1', 2: 'A1', 4: 'F1', 6: 'F1', 8: 'C2', 10: 'C2', 12: 'G1', 14: 'G1' },
        piano: { 0: 'A3', 3: 'C4', 6: 'E4', 8: 'G4', 11: 'E4', 14: 'D4' },
        synth: { 0: 'A4', 3: 'C5', 6: 'E5', 8: 'G5', 11: 'E5', 14: 'D5' },
      }
    ),
  },
  {
    id: 'deep-house-lounge',
    name: 'Sunset Deep House',
    genre: 'House',
    description: 'Warm Rhodes chords, bouncy organ bass, and crisp swung 909 hats.',
    bpm: 122,
    key: 'G',
    scale: 'dorian',
    swing: 0.2,
    soundPack: 'electronic',
    visualTheme: 'violet-pulse',
    energyLevel: 6,
    effects: { reverbWet: 0.32, delayWet: 0.28, distortion: 0.04, lowpassHz: 12000 },
    steps: buildSteps(
      {
        kick: [0, 4, 8, 12],
        snare: [4, 12],
        hihat: [2, 3, 6, 7, 10, 11, 14, 15],
        clap: [4, 12],
        perc: [1, 6, 9, 14],
        bass: [0, 3, 6, 8, 11, 14],
        piano: [0, 3, 7, 10, 14],
        synth: [2, 10],
      },
      {
        bass: { 0: 'G1', 3: 'A#1', 6: 'C2', 8: 'D2', 11: 'C2', 14: 'F1' },
        piano: { 0: 'G4', 3: 'A#4', 7: 'D4', 10: 'F4', 14: 'C4' },
        synth: { 2: 'D5', 10: 'F5' },
      }
    ),
  },
  {
    id: 'rainy-lofi-chill',
    name: 'Rainy Night Lo-Fi',
    genre: 'Lo-Fi',
    description: 'Dusty mellow Rhodes voicings, lazy swung boom-bap, and warm low-pass filter.',
    bpm: 82,
    key: 'E',
    scale: 'minor',
    swing: 0.34,
    soundPack: 'lofi',
    visualTheme: 'violet-pulse',
    energyLevel: 3,
    effects: { reverbWet: 0.42, delayWet: 0.18, distortion: 0.08, lowpassHz: 4200 },
    steps: buildSteps(
      {
        kick: [0, 7, 10],
        snare: [4, 12],
        hihat: [0, 2, 4, 6, 8, 10, 12, 14],
        clap: [],
        perc: [3, 11],
        bass: [0, 7, 8, 10],
        piano: [0, 6, 8, 14],
        synth: [4, 12],
      },
      {
        bass: { 0: 'E2', 7: 'G2', 8: 'B1', 10: 'D2' },
        piano: { 0: 'E4', 6: 'G4', 8: 'B4', 14: 'D4' },
        synth: { 4: 'B4', 12: 'G4' },
      }
    ),
  },
  {
    id: 'hiphop-boom-trap',
    name: 'Neon 808 Hip Hop',
    genre: 'Hip Hop',
    description: 'Hard-hitting 808 sub slides, rapid hi-hat triplets, and dark minor keys.',
    bpm: 94,
    key: 'C',
    scale: 'minor',
    swing: 0.12,
    soundPack: 'electronic',
    visualTheme: 'neon-magenta',
    energyLevel: 7,
    effects: { reverbWet: 0.22, delayWet: 0.16, distortion: 0.16, lowpassHz: 15000 },
    steps: buildSteps(
      {
        kick: [0, 3, 10, 11],
        snare: [4, 12],
        hihat: [0, 1, 2, 4, 5, 6, 8, 9, 10, 11, 12, 14, 15],
        clap: [4, 12],
        perc: [6, 14],
        bass: [0, 3, 10, 14],
        piano: [0, 4, 8, 12],
        synth: [2, 10],
      },
      {
        bass: { 0: 'C2', 3: 'C2', 10: 'G#1', 14: 'G1' },
        piano: { 0: 'C4', 4: 'D#4', 8: 'G4', 12: 'G#4' },
        synth: { 2: 'G5', 10: 'D#5' },
      }
    ),
  },
  {
    id: 'afro-percussion-pulse',
    name: 'Afro Percussion Pulse',
    genre: 'Afro',
    description: 'Polyrhythmic log drums, shakers, and uplifting pentatonic marimba chords.',
    bpm: 118,
    key: 'G',
    scale: 'pentatonic',
    swing: 0.22,
    soundPack: 'desi',
    visualTheme: 'lime-acid',
    energyLevel: 8,
    effects: { reverbWet: 0.26, delayWet: 0.3, distortion: 0.06, lowpassHz: 17000 },
    steps: buildSteps(
      {
        kick: [0, 4, 8, 12],
        snare: [3, 6, 11, 14],
        hihat: [0, 2, 3, 4, 6, 8, 10, 11, 12, 14],
        clap: [4, 12],
        perc: [0, 2, 3, 5, 6, 8, 10, 12, 13, 15],
        bass: [0, 3, 6, 8, 11, 14],
        piano: [0, 3, 6, 10, 12],
        synth: [2, 7, 10, 14],
      },
      {
        perc: { 0: 'G3', 2: 'A#3', 3: 'C4', 5: 'D4', 6: 'G3', 8: 'F3', 10: 'G3', 12: 'C4', 13: 'D4', 15: 'G3' },
        bass: { 0: 'G2', 3: 'A#2', 6: 'C2', 8: 'D2', 11: 'F2', 14: 'G2' },
        piano: { 0: 'G4', 3: 'A#4', 6: 'C5', 10: 'D5', 12: 'G4' },
        synth: { 2: 'D5', 7: 'F5', 10: 'G5', 14: 'A#4' },
      }
    ),
  },
  {
    id: 'festival-energy-rave',
    name: 'Festival Energy Surge',
    genre: 'Festival Energy',
    description: 'Peak-hour big-room kick, driving offbeat bass, and anthemic lead.',
    bpm: 138,
    key: 'F#',
    scale: 'minor',
    swing: 0,
    soundPack: 'electronic',
    visualTheme: 'lime-acid',
    energyLevel: 10,
    effects: { reverbWet: 0.38, delayWet: 0.28, distortion: 0.24, lowpassHz: 19500 },
    steps: buildSteps(
      {
        kick: [0, 4, 8, 12],
        snare: [4, 12, 14, 15],
        hihat: [2, 6, 10, 14],
        clap: [4, 12],
        perc: [1, 5, 9, 13],
        bass: [2, 6, 10, 14],
        piano: [0, 4, 8, 12],
        synth: [0, 2, 4, 6, 8, 10, 12, 14],
      },
      {
        bass: { 2: 'F#1', 6: 'F#1', 10: 'D2', 14: 'E2' },
        piano: { 0: 'F#4', 4: 'A4', 8: 'D4', 12: 'E4' },
        synth: { 0: 'F#5', 2: 'A5', 4: 'C#5', 6: 'F#5', 8: 'D5', 10: 'A5', 12: 'E5', 14: 'B4' },
      }
    ),
  },
  {
    id: 'chill-lounge-ambient',
    name: 'Midnight Chill Lounge',
    genre: 'Chill Lounge',
    description: 'Silky downtempo pulse, spacious delay chords, and gentle sub movement.',
    bpm: 98,
    key: 'A',
    scale: 'dorian',
    swing: 0.16,
    soundPack: 'lofi',
    visualTheme: 'cyber-cyan',
    energyLevel: 4,
    effects: { reverbWet: 0.5, delayWet: 0.36, distortion: 0.02, lowpassHz: 8500 },
    steps: buildSteps(
      {
        kick: [0, 6, 10],
        snare: [4, 12],
        hihat: [0, 2, 4, 6, 8, 10, 12, 14],
        clap: [12],
        perc: [3, 9, 15],
        bass: [0, 6, 10],
        piano: [0, 4, 8, 12],
        synth: [2, 8, 14],
      },
      {
        bass: { 0: 'A1', 6: 'C2', 10: 'D2' },
        piano: { 0: 'A3', 4: 'C4', 8: 'E4', 12: 'F#4' },
        synth: { 2: 'E5', 8: 'G5', 14: 'F#5' },
      }
    ),
  },
];

export function createProjectFromPreset(
  preset: GenrePreset = GENRE_PRESETS[0],
  customId?: string
): ProjectConfig {
  const now = Date.now();
  const baseSteps = cloneTrackSteps(preset.steps);
  const variationB = cloneTrackSteps(preset.steps);
  // Subtle variation for Pattern B so switching patterns is immediately musical
  if (variationB.hihat[1]) variationB.hihat[1].active = !variationB.hihat[1].active;
  if (variationB.hihat[5]) variationB.hihat[5].active = !variationB.hihat[5].active;
  if (variationB.kick[15]) variationB.kick[15].active = true;

  const variationC = cloneTrackSteps(preset.steps);
  // Breakdown pattern C (drops kick for crowd buildup)
  variationC.kick = variationC.kick.map((c) => ({ ...c, active: false }));
  variationC.clap = variationC.clap.map((c, idx) => ({
    ...c,
    active: idx % 2 === 0,
  }));

  const scaleNotes = getScaleNotes(preset.key, preset.scale, 4, 8);
  const variationD = cloneTrackSteps(preset.steps);
  variationD.synth = variationD.synth.map((c, idx) => ({
    ...c,
    active: idx % 2 === 0,
    note: scaleNotes[idx % scaleNotes.length],
  }));

  return {
    id: customId ?? `proj_${now}_${Math.random().toString(36).slice(2, 7)}`,
    title: preset.name,
    genre: preset.genre,
    bpm: preset.bpm,
    key: preset.key,
    scale: preset.scale,
    swing: preset.swing,
    stepCount: 16,
    soundPack: preset.soundPack,
    activePatternId: 'A',
    patterns: {
      A: baseSteps,
      B: variationB,
      C: variationC,
      D: variationD,
    },
    tracks: createDefaultTracks(),
    effects: {
      reverbWet: preset.effects.reverbWet ?? 0.25,
      delayWet: preset.effects.delayWet ?? 0.2,
      distortion: preset.effects.distortion ?? 0.08,
      lowpassHz: preset.effects.lowpassHz ?? 16000,
      highpassHz: preset.effects.highpassHz ?? 30,
      masterVolume: 0.8,
    },
    visualTheme: preset.visualTheme,
    energyLevel: preset.energyLevel,
    createdAt: now,
    updatedAt: now,
  };
}
