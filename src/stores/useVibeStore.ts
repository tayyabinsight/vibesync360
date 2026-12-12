import { create } from 'zustand';
import {
  AiActionMode,
  AiBeatArrangement,
  AppView,
  EffectsConfig,
  InstrumentId,
  MusicalScale,
  PartyRoomState,
  PatternSlotId,
  ProjectConfig,
  SoundPackId,
  VisualizerMode,
} from '../types/music';
import { createProjectFromPreset, GENRE_PRESETS } from '../audio/presets/genrePresets';
import {
  applyHypeContribution,
  arrangementToTrackSteps,
  cloneTrackSteps,
  createEmptySteps,
  decodeProjectFromShareToken,
  randomizeTrackSteps,
  resizeTrackSteps,
} from '../utils/musicMath';
import { audioEngine } from '../audio/engine/VibeAudioEngine';
import {
  deleteProjectFromDb,
  listSavedProjects,
  loadDraftSnapshot,
  loadFavoritePresetIds,
  saveDraftSnapshot,
  saveFavoritePresetIds,
  saveProjectToDb,
} from '../services/projectStorage';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'warning' | 'error';
}

interface VibeStoreState {
  activeView: AppView;
  audioReady: boolean;
  isPlaying: boolean;
  currentStep: number;
  metronomeEnabled: boolean;
  isRecording: boolean;
  lastRecordingUrl: string | null;

  project: ProjectConfig;
  undoStack: ProjectConfig[];
  redoStack: ProjectConfig[];
  savedProjects: ProjectConfig[];
  favoritePresetIds: string[];

  // Launchpad state
  selectedPadInstrument: InstrumentId;
  launchpadMode: 'drums' | 'melodic';
  launchpadRecording: boolean;
  launchpadCombo: number;

  // Crowd Energy (local solo studio + synced with party room when connected)
  localEnergy: number;
  localDropCooldownUntil: number;
  lastHypeAt: number;
  beatDropActive: boolean;

  // Visualizer & Accessibility
  visualizerMode: VisualizerMode;
  visualizerIntensity: number;
  visualizerQuality: 'auto' | 'high' | 'medium';
  reducedMotion: boolean;
  commandPaletteOpen: boolean;

  // AI Architect
  aiLoading: boolean;
  aiError: string | null;
  aiSourceLabel: 'gemini' | 'local-fallback' | null;
  aiExplanation: string | null;

  // Party
  partyRoom: PartyRoomState | null;
  partyMode: 'live' | 'local';

  // Toasts
  toasts: ToastMessage[];

  // Actions
  setView: (view: AppView) => void;
  setAudioReady: (ready: boolean) => void;
  setCurrentStep: (step: number) => void;
  togglePlay: () => Promise<void>;
  stopTransport: () => void;
  toggleMetronome: () => void;
  toggleRecording: () => Promise<void>;

  pushUndoSnapshot: () => void;
  undo: () => void;
  redo: () => void;

  setProjectTitle: (title: string) => void;
  setBpm: (bpm: number) => void;
  setSwing: (swing: number) => void;
  setStepCount: (count: 16 | 32) => void;
  setKeyAndScale: (key: string, scale: MusicalScale) => void;
  setSoundPack: (pack: SoundPackId) => void;
  switchPatternSlot: (slot: PatternSlotId) => void;
  duplicateActivePatternTo: (target: PatternSlotId) => void;
  clearActivePattern: () => void;
  randomizeActivePattern: () => void;

  setStepCell: (
    instrument: InstrumentId,
    step: number,
    active: boolean,
    velocity?: number,
    note?: string
  ) => void;
  setTrackMix: (
    instrument: InstrumentId,
    patch: Partial<{ volume: number; muted: boolean; solo: boolean }>
  ) => void;
  setEffects: (patch: Partial<EffectsConfig>) => void;

  loadPreset: (presetId: string) => void;
  toggleFavoritePreset: (presetId: string) => void;

  setSelectedPadInstrument: (id: InstrumentId) => void;
  setLaunchpadMode: (mode: 'drums' | 'melodic') => void;
  toggleLaunchpadRecording: () => void;
  triggerLaunchpadHit: (instrument: InstrumentId, note?: string, velocity?: number) => Promise<void>;

  triggerLocalHype: (amount?: number) => Promise<void>;
  forceBeatDrop: () => Promise<void>;
  decayLocalEnergyTick: () => void;

  setVisualizerMode: (mode: VisualizerMode) => void;
  setVisualizerIntensity: (val: number) => void;
  setVisualizerQuality: (q: 'auto' | 'high' | 'medium') => void;
  toggleReducedMotion: () => void;
  setCommandPaletteOpen: (open: boolean) => void;

  generateWithAi: (prompt: string, mode: AiActionMode) => Promise<void>;
  applyLocalAiFallback: (prompt: string, mode: AiActionMode) => void;
  applyAiArrangement: (arrangement: AiBeatArrangement, source: 'gemini' | 'local-fallback') => void;

  setPartyState: (state: PartyRoomState | null, mode: 'live' | 'local') => void;

  refreshSavedProjects: () => Promise<void>;
  saveCurrentProject: () => Promise<void>;
  loadSavedProject: (proj: ProjectConfig) => void;
  duplicateCurrentProject: () => Promise<void>;
  deleteSavedProject: (id: string) => Promise<void>;
  importProjectObject: (proj: ProjectConfig) => void;
  hydrateInitialState: () => Promise<void>;

  addToast: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
}

function getInitialProject(): ProjectConfig {
  const hash = typeof window !== 'undefined' ? window.location.hash : '';
  if (hash.startsWith('#beat=')) {
    const decoded = decodeProjectFromShareToken(hash.slice(6));
    if (decoded) return decoded;
  }
  const draft = typeof window !== 'undefined' ? loadDraftSnapshot() : null;
  if (draft) return draft;
  return createProjectFromPreset(GENRE_PRESETS[0]);
}

function getInitialView(): AppView {
  if (typeof window === 'undefined') return 'landing';
  const params = new URLSearchParams(window.location.search);
  if (params.get('party')) return 'party';
  if (params.get('autostart') === '1') return 'studio';
  return 'landing';
}

export const useVibeStore = create<VibeStoreState>((set, get) => ({
  activeView: getInitialView(),
  audioReady: false,
  isPlaying: false,
  currentStep: 0,
  metronomeEnabled: false,
  isRecording: false,
  lastRecordingUrl: null,

  project: getInitialProject(),
  undoStack: [],
  redoStack: [],
  savedProjects: [],
  favoritePresetIds: typeof window !== 'undefined' ? loadFavoritePresetIds() : ['karachi-rooftop-desi'],

  selectedPadInstrument: 'perc',
  launchpadMode: 'drums',
  launchpadRecording: false,
  launchpadCombo: 0,

  localEnergy: 22,
  localDropCooldownUntil: 0,
  lastHypeAt: 0,
  beatDropActive: false,

  visualizerMode: 'particle-galaxy',
  visualizerIntensity: 0.85,
  visualizerQuality: 'auto',
  reducedMotion: false,
  commandPaletteOpen: false,

  aiLoading: false,
  aiError: null,
  aiSourceLabel: null,
  aiExplanation: null,

  partyRoom: null,
  partyMode: 'local',

  toasts: [],

  setView: (view) => set({ activeView: view }),
  setAudioReady: (ready) => set({ audioReady: ready }),
  setCurrentStep: (step) => set({ currentStep: step }),

  togglePlay: async () => {
    const { isPlaying, project } = get();
    if (isPlaying) {
      audioEngine.pauseTransport();
      set({ isPlaying: false });
    } else {
      audioEngine.syncProject(project);
      const started = await audioEngine.startTransport();
      if (started) {
        set({ isPlaying: true, audioReady: true });
      } else {
        get().addToast('Tap again to activate browser audio context.', 'warning');
      }
    }
  },

  stopTransport: () => {
    audioEngine.stopTransport();
    set({ isPlaying: false, currentStep: 0 });
  },

  toggleMetronome: () => {
    const next = !get().metronomeEnabled;
    audioEngine.setMetronome(next);
    set({ metronomeEnabled: next });
  },

  toggleRecording: async () => {
    const { isRecording, lastRecordingUrl } = get();
    if (!isRecording) {
      const ok = await audioEngine.startRecording();
      if (ok) {
        set({ isRecording: true, audioReady: true });
        get().addToast('Recording master audio output...', 'info');
      }
    } else {
      const blob = await audioEngine.stopRecording();
      if (lastRecordingUrl) {
        URL.revokeObjectURL(lastRecordingUrl);
      }
      if (blob) {
        const url = URL.createObjectURL(blob);
        set({ isRecording: false, lastRecordingUrl: url });
        get().addToast('Audio recording ready for download.', 'success');
      } else {
        set({ isRecording: false });
      }
    }
  },

  pushUndoSnapshot: () => {
    const { project, undoStack } = get();
    const snapshot = structuredClone(project);
    set({
      undoStack: [...undoStack.slice(-29), snapshot],
      redoStack: [],
    });
  },

  undo: () => {
    const { undoStack, redoStack, project } = get();
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    audioEngine.syncProject(prev);
    saveDraftSnapshot(prev);
    set({
      project: prev,
      undoStack: undoStack.slice(0, -1),
      redoStack: [...redoStack, structuredClone(project)],
    });
    get().addToast('Undid last change', 'info');
  },

  redo: () => {
    const { undoStack, redoStack, project } = get();
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    audioEngine.syncProject(next);
    saveDraftSnapshot(next);
    set({
      project: next,
      redoStack: redoStack.slice(0, -1),
      undoStack: [...undoStack, structuredClone(project)],
    });
    get().addToast('Redid change', 'info');
  },

  setProjectTitle: (title) => {
    const clean = title.slice(0, 64);
    set((s) => {
      const updated = { ...s.project, title: clean, updatedAt: Date.now() };
      saveDraftSnapshot(updated);
      return { project: updated };
    });
  },

  setBpm: (bpm) => {
    const safe = Math.max(60, Math.min(180, Math.round(bpm)));
    audioEngine.setBpm(safe);
    set((s) => {
      const updated = { ...s.project, bpm: safe, updatedAt: Date.now() };
      saveDraftSnapshot(updated);
      return { project: updated };
    });
  },

  setSwing: (swing) => {
    const safe = Math.max(0, Math.min(0.6, Number(swing.toFixed(2))));
    audioEngine.setSwing(safe);
    set((s) => {
      const updated = { ...s.project, swing: safe, updatedAt: Date.now() };
      saveDraftSnapshot(updated);
      return { project: updated };
    });
  },

  setStepCount: (count) => {
    get().pushUndoSnapshot();
    set((s) => {
      const nextPatterns = {
        A: resizeTrackSteps(s.project.patterns.A, count),
        B: resizeTrackSteps(s.project.patterns.B, count),
        C: resizeTrackSteps(s.project.patterns.C, count),
        D: resizeTrackSteps(s.project.patterns.D, count),
      };
      const updated: ProjectConfig = {
        ...s.project,
        stepCount: count,
        patterns: nextPatterns,
        updatedAt: Date.now(),
      };
      audioEngine.syncProject(updated);
      saveDraftSnapshot(updated);
      return { project: updated };
    });
  },

  setKeyAndScale: (key, scale) => {
    get().pushUndoSnapshot();
    set((s) => {
      const updated = { ...s.project, key, scale, updatedAt: Date.now() };
      saveDraftSnapshot(updated);
      return { project: updated };
    });
  },

  setSoundPack: (pack) => {
    set((s) => {
      const updated = { ...s.project, soundPack: pack, updatedAt: Date.now() };
      audioEngine.syncProject(updated);
      saveDraftSnapshot(updated);
      return { project: updated };
    });
  },

  switchPatternSlot: (slot) => {
    set((s) => {
      const updated = { ...s.project, activePatternId: slot, updatedAt: Date.now() };
      audioEngine.updatePatterns(updated.patterns[slot], updated.stepCount);
      saveDraftSnapshot(updated);
      return { project: updated };
    });
  },

  duplicateActivePatternTo: (target) => {
    get().pushUndoSnapshot();
    set((s) => {
      const activeSteps = cloneTrackSteps(s.project.patterns[s.project.activePatternId]);
      const updated: ProjectConfig = {
        ...s.project,
        activePatternId: target,
        patterns: {
          ...s.project.patterns,
          [target]: activeSteps,
        },
        updatedAt: Date.now(),
      };
      audioEngine.updatePatterns(updated.patterns[target], updated.stepCount);
      saveDraftSnapshot(updated);
      return { project: updated };
    });
    get().addToast(`Duplicated pattern into Slot ${target}`, 'success');
  },

  clearActivePattern: () => {
    get().pushUndoSnapshot();
    set((s) => {
      const slot = s.project.activePatternId;
      const updated: ProjectConfig = {
        ...s.project,
        patterns: {
          ...s.project.patterns,
          [slot]: createEmptySteps(s.project.stepCount),
        },
        updatedAt: Date.now(),
      };
      audioEngine.updatePatterns(updated.patterns[slot], updated.stepCount);
      saveDraftSnapshot(updated);
      return { project: updated };
    });
    get().addToast('Cleared active pattern', 'info');
  },

  randomizeActivePattern: () => {
    get().pushUndoSnapshot();
    set((s) => {
      const slot = s.project.activePatternId;
      const randomSteps = randomizeTrackSteps(
        s.project.stepCount,
        s.project.key,
        s.project.scale
      );
      const updated: ProjectConfig = {
        ...s.project,
        patterns: {
          ...s.project.patterns,
          [slot]: randomSteps,
        },
        updatedAt: Date.now(),
      };
      audioEngine.updatePatterns(randomSteps, updated.stepCount);
      saveDraftSnapshot(updated);
      return { project: updated };
    });
    get().addToast('Generated scale-aware random groove', 'success');
  },

  setStepCell: (instrument, step, active, velocity, note) => {
    set((s) => {
      const slot = s.project.activePatternId;
      const currentSteps = s.project.patterns[slot];
      const nextTrack = currentSteps[instrument].map((cell, idx) =>
        idx === step
          ? {
              active,
              velocity: velocity ?? cell.velocity,
              note: note ?? cell.note,
            }
          : cell
      );
      const nextPatterns = {
        ...s.project.patterns,
        [slot]: {
          ...currentSteps,
          [instrument]: nextTrack,
        },
      };
      const updated: ProjectConfig = {
        ...s.project,
        patterns: nextPatterns,
        updatedAt: Date.now(),
      };
      audioEngine.updatePatterns(updated.patterns[slot], updated.stepCount);
      saveDraftSnapshot(updated);
      return { project: updated };
    });
  },

  setTrackMix: (instrument, patch) => {
    set((s) => {
      const nextTracks = {
        ...s.project.tracks,
        [instrument]: {
          ...s.project.tracks[instrument],
          ...patch,
        },
      };
      const updated = { ...s.project, tracks: nextTracks, updatedAt: Date.now() };
      audioEngine.applyTrackMix(nextTracks);
      saveDraftSnapshot(updated);
      return { project: updated };
    });
  },

  setEffects: (patch) => {
    set((s) => {
      const nextFx = { ...s.project.effects, ...patch };
      const updated = { ...s.project, effects: nextFx, updatedAt: Date.now() };
      audioEngine.applyEffects(nextFx);
      saveDraftSnapshot(updated);
      return { project: updated };
    });
  },

  loadPreset: (presetId) => {
    const preset = GENRE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    get().pushUndoSnapshot();
    const nextProject = createProjectFromPreset(preset, get().project.id);
    audioEngine.syncProject(nextProject);
    saveDraftSnapshot(nextProject);
    set({ project: nextProject });
    get().addToast(`Loaded "${preset.name}"`, 'success');
  },

  toggleFavoritePreset: (presetId) => {
    const current = get().favoritePresetIds;
    const next = current.includes(presetId)
      ? current.filter((id) => id !== presetId)
      : [...current, presetId];
    saveFavoritePresetIds(next);
    set({ favoritePresetIds: next });
  },

  setSelectedPadInstrument: (id) => set({ selectedPadInstrument: id }),
  setLaunchpadMode: (mode) => set({ launchpadMode: mode }),
  toggleLaunchpadRecording: () =>
    set((s) => ({ launchpadRecording: !s.launchpadRecording })),

  triggerLaunchpadHit: async (instrument, note, velocity = 0.92) => {
    await audioEngine.triggerInstrumentOneShot(instrument, velocity, note);
    set((s) => ({ audioReady: true, launchpadCombo: s.launchpadCombo + 1 }));

    const { launchpadRecording, isPlaying, currentStep } = get();
    if (launchpadRecording && isPlaying) {
      get().setStepCell(instrument, currentStep, true, velocity, note);
    }
  },

  triggerLocalHype: async (amount = 12) => {
    const now = Date.now();
    const { localEnergy, lastHypeAt, localDropCooldownUntil } = get();
    const res = applyHypeContribution(
      localEnergy,
      amount,
      now,
      lastHypeAt,
      localDropCooldownUntil
    );
    if (!res.accepted) return;

    set({
      localEnergy: res.energy,
      lastHypeAt: now,
      localDropCooldownUntil: res.nextCooldownUntilMs,
    });

    if (res.triggeredDrop) {
      await get().forceBeatDrop();
    }
  },

  forceBeatDrop: async () => {
    set({ localEnergy: 100, beatDropActive: true });
    await audioEngine.triggerBeatDropSequence();
    get().addToast('BEAT DROP UNLOCKED!', 'success');
    setTimeout(() => {
      set({ localEnergy: 0, beatDropActive: false });
    }, 2400);
  },

  decayLocalEnergyTick: () => {
    const now = Date.now();
    const { localEnergy, localDropCooldownUntil, beatDropActive } = get();
    if (beatDropActive || now < localDropCooldownUntil || localEnergy <= 0) return;
    set({ localEnergy: Math.max(0, Number((localEnergy - 1.5).toFixed(1))) });
  },

  setVisualizerMode: (mode) => set({ visualizerMode: mode }),
  setVisualizerIntensity: (val) => set({ visualizerIntensity: Math.max(0.2, Math.min(1.5, val)) }),
  setVisualizerQuality: (q) => set({ visualizerQuality: q }),
  toggleReducedMotion: () => set((s) => ({ reducedMotion: !s.reducedMotion })),
  setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),

  generateWithAi: async (prompt, mode) => {
    const { project } = get();
    set({ aiLoading: true, aiError: null });
    try {
      const resp = await fetch('/api/generate-beat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          mode,
          currentContext: {
            title: project.title,
            genre: project.genre,
            bpm: project.bpm,
            key: project.key,
            scale: project.scale,
            energyLevel: project.energyLevel,
          },
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        set({
          aiLoading: false,
          aiError: data.error || 'AI service could not complete this generation.',
        });
        return;
      }
      get().applyAiArrangement(data.arrangement as AiBeatArrangement, 'gemini');
      set({ aiLoading: false, aiError: null });
      get().addToast('AI Vibe Architect updated your arrangement.', 'success');
    } catch {
      set({
        aiLoading: false,
        aiError: 'Network error reaching /api/generate-beat. You can use Local Preset Fallback below.',
      });
    }
  },

  applyLocalAiFallback: (prompt, mode) => {
    const lower = prompt.toLowerCase();
    let chosen = GENRE_PRESETS[0];
    if (lower.includes('cyber')) chosen = GENRE_PRESETS[2];
    else if (lower.includes('lofi') || lower.includes('lo-fi') || lower.includes('rain') || mode === 'chill')
      chosen = GENRE_PRESETS[5];
    else if (lower.includes('karachi') || lower.includes('desi') || lower.includes('tabla'))
      chosen = GENRE_PRESETS[0];
    else if (lower.includes('festival') || lower.includes('edm') || mode === 'energy_up')
      chosen = GENRE_PRESETS[8];
    else if (mode === 'surprise')
      chosen = GENRE_PRESETS[Math.floor(Math.random() * GENRE_PRESETS.length)];
    else chosen = GENRE_PRESETS[1];

    get().pushUndoSnapshot();
    const nextProject = createProjectFromPreset(chosen, get().project.id);
    if (mode === 'simplify') {
      nextProject.patterns.A.perc = nextProject.patterns.A.perc.map((c) => ({ ...c, active: false }));
    }
    audioEngine.syncProject(nextProject);
    saveDraftSnapshot(nextProject);
    set({
      project: nextProject,
      aiSourceLabel: 'local-fallback',
      aiError: null,
      aiExplanation: `Local Preset Fallback applied "${chosen.name}": ${chosen.description}`,
    });
    get().addToast(`Applied Local Preset Fallback: ${chosen.name}`, 'warning');
  },

  applyAiArrangement: (arr, source) => {
    get().pushUndoSnapshot();
    set((s) => {
      const slot = s.project.activePatternId;
      const steps = arrangementToTrackSteps(arr, s.project.stepCount);
      const updated: ProjectConfig = {
        ...s.project,
        title: arr.projectTitle,
        genre: arr.genre,
        bpm: Math.round(arr.bpm),
        key: arr.key,
        scale: arr.scale,
        soundPack: arr.soundPack,
        swing: arr.swing,
        visualTheme: arr.visualTheme,
        energyLevel: arr.energyLevel,
        patterns: {
          ...s.project.patterns,
          [slot]: steps,
        },
        effects: {
          ...s.project.effects,
          ...arr.effects,
        },
        updatedAt: Date.now(),
      };
      audioEngine.syncProject(updated);
      saveDraftSnapshot(updated);
      return {
        project: updated,
        aiSourceLabel: source,
        aiExplanation: arr.explanation,
      };
    });
  },

  setPartyState: (state, mode) => set({ partyRoom: state, partyMode: mode }),

  refreshSavedProjects: async () => {
    const list = await listSavedProjects();
    set({ savedProjects: list });
  },

  saveCurrentProject: async () => {
    const { project } = get();
    const ok = await saveProjectToDb(project);
    if (ok) {
      await get().refreshSavedProjects();
      get().addToast(`Saved "${project.title}" to browser library`, 'success');
    } else {
      get().addToast('IndexedDB unavailable in this browser context', 'error');
    }
  },

  loadSavedProject: (proj) => {
    get().pushUndoSnapshot();
    const cloned = structuredClone(proj);
    audioEngine.syncProject(cloned);
    saveDraftSnapshot(cloned);
    set({ project: cloned });
    get().addToast(`Opened "${cloned.title}"`, 'success');
  },

  duplicateCurrentProject: async () => {
    const { project } = get();
    const copy: ProjectConfig = {
      ...structuredClone(project),
      id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: `${project.title} (Copy)`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    await saveProjectToDb(copy);
    await get().refreshSavedProjects();
    set({ project: copy });
    get().addToast(`Duplicated as "${copy.title}"`, 'success');
  },

  deleteSavedProject: async (id) => {
    await deleteProjectFromDb(id);
    await get().refreshSavedProjects();
    get().addToast('Deleted project from library', 'info');
  },

  importProjectObject: (proj) => {
    get().pushUndoSnapshot();
    audioEngine.syncProject(proj);
    saveDraftSnapshot(proj);
    set({ project: proj });
    get().addToast(`Imported "${proj.title}"`, 'success');
  },

  hydrateInitialState: async () => {
    await get().refreshSavedProjects();
  },

  addToast: (text, tone = 'info') => {
    const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    set((s) => ({ toasts: [...s.toasts.slice(-3), { id, text, tone }] }));
    setTimeout(() => {
      get().dismissToast(id);
    }, 3400);
  },

  dismissToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
