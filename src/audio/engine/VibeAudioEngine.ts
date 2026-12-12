import * as Tone from 'tone';
import {
  DjDeckState,
  EffectsConfig,
  INSTRUMENT_ORDER,
  InstrumentId,
  ProjectConfig,
  SoundPackId,
  TrackConfig,
  TrackSteps,
} from '../../types/music';
import { GENRE_PRESETS } from '../presets/genrePresets';

type StepListener = (step: number, time: number, barCount: number) => void;
type DjStepListener = (deckId: 'A' | 'B', step: number) => void;

interface ChannelNodeSet {
  channel: Tone.Channel;
  trigger: (time: number, velocity: number, note?: string, pack?: SoundPackId) => void;
  dispose: () => void;
}

interface DjDeckNodes {
  player: Tone.Player | null;
  eq: Tone.EQ3;
  filter: Tone.Filter;
  echo: Tone.PingPongDelay;
  gain: Tone.Gain;
  kick: Tone.MembraneSynth;
  hat: Tone.MetalSynth;
  bass: Tone.MonoSynth;
  lead: Tone.PolySynth;
  sequence: Tone.Sequence<number> | null;
  analyser: Tone.Analyser;
}

class VibeAudioEngine {
  private initialized = false;
  private isInitializing = false;
  private soundPack: SoundPackId = 'desi';
  private stepCount: 16 | 32 = 16;
  private currentStep = 0;
  private barCounter = 0;
  private metronomeEnabled = false;

  private projectSteps: TrackSteps | null = null;
  private trackConfigs: Record<InstrumentId, TrackConfig> | null = null;
  private pendingProject: ProjectConfig | null = null;

  private channels = new Map<InstrumentId, ChannelNodeSet>();
  private metroSynth: Tone.Synth | null = null;

  private masterBus: Tone.Channel | null = null;
  private hpf: Tone.Filter | null = null;
  private lpf: Tone.Filter | null = null;
  private distortion: Tone.Distortion | null = null;
  private reverb: Tone.Reverb | null = null;
  private delay: Tone.PingPongDelay | null = null;
  private limiter: Tone.Limiter | null = null;
  private fftAnalyser: Tone.Analyser | null = null;
  private waveAnalyser: Tone.Analyser | null = null;
  private recorder: Tone.Recorder | null = null;
  private dropSnare: Tone.NoiseSynth | null = null;
  private dropKick: Tone.MembraneSynth | null = null;
  private dropClap: Tone.NoiseSynth | null = null;
  private lastDropEnd = 0;
  private lastMetroEnd = 0;

  private sequence: Tone.Sequence<number> | null = null;
  private stepListeners = new Set<StepListener>();
  private djStepListeners = new Set<DjStepListener>();

  // DJ Decks
  private djCrossfader = 0.5; // 0 = A, 1 = B
  private djDecks: Record<'A' | 'B', DjDeckNodes | null> = { A: null, B: null };
  private djDeckLastEnd: Record<'A' | 'B', { kick: number; hat: number; bass: number }> = {
    A: { kick: 0, hat: 0, bass: 0 },
    B: { kick: 0, hat: 0, bass: 0 },
  };
  private djDeckStates: Record<'A' | 'B', DjDeckState> = {
    A: {
      id: 'A',
      title: GENRE_PRESETS[0].name,
      presetId: GENRE_PRESETS[0].id,
      isPlaying: false,
      bpm: GENRE_PRESETS[0].bpm,
      volume: 0.85,
      eqLow: 0,
      eqMid: 0,
      eqHigh: 0,
      filterHz: 18000,
      echoWet: 0.1,
      loopActive: true,
      loopBars: 1,
      cueStep: 0,
    },
    B: {
      id: 'B',
      title: GENRE_PRESETS[2].name,
      presetId: GENRE_PRESETS[2].id,
      isPlaying: false,
      bpm: GENRE_PRESETS[2].bpm,
      volume: 0.85,
      eqLow: 0,
      eqMid: 0,
      eqHigh: 0,
      filterHz: 18000,
      echoWet: 0.1,
      loopActive: true,
      loopBars: 1,
      cueStep: 0,
    },
  };

  public isReady(): boolean {
    return this.initialized;
  }

  public async ensureStarted(): Promise<boolean> {
    if (this.initialized) {
      if (Tone.getContext().state !== 'running') {
        await Tone.start();
      }
      return true;
    }
    if (this.isInitializing) return false;
    this.isInitializing = true;

    try {
      await Tone.start();
      this.buildMasterBus();
      this.buildInstruments();
      this.buildDjDecks();
      this.initialized = true;
      if (this.pendingProject) {
        this.syncProject(this.pendingProject);
      }
      return true;
    } catch (err) {
      console.error('Audio initialization failed:', err);
      return false;
    } finally {
      this.isInitializing = false;
    }
  }

  private buildMasterBus(): void {
    this.hpf = new Tone.Filter(30, 'highpass');
    this.lpf = new Tone.Filter(16000, 'lowpass');
    this.distortion = new Tone.Distortion(0.08);
    this.reverb = new Tone.Reverb({ decay: 2.2, wet: 0.25 });
    this.delay = new Tone.PingPongDelay({ delayTime: '8n.', feedback: 0.3, wet: 0.2 });
    this.limiter = new Tone.Limiter(-1);
    this.masterBus = new Tone.Channel({ volume: -2 });
    this.fftAnalyser = new Tone.Analyser('fft', 64);
    this.waveAnalyser = new Tone.Analyser('waveform', 128);
    this.recorder = new Tone.Recorder();

    this.masterBus.chain(
      this.hpf,
      this.lpf,
      this.distortion,
      this.reverb,
      this.delay,
      this.limiter,
      Tone.getDestination()
    );

    // Parallel analysis and recording taps (Recorder has 0 outputs)
    this.limiter.connect(this.fftAnalyser);
    this.limiter.connect(this.waveAnalyser);
    this.limiter.connect(this.recorder);

    this.metroSynth = new Tone.Synth({
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.002, decay: 0.05, sustain: 0, release: 0.03 },
      volume: -10,
    }).connect(this.limiter);

    // Dedicated beat-drop synths isolated from step-sequencer voices
    this.dropSnare = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.002, decay: 0.14, sustain: 0, release: 0.05 },
      volume: -3,
    }).connect(this.masterBus);

    this.dropKick = new Tone.MembraneSynth({
      pitchDecay: 0.07,
      octaves: 6,
      oscillator: { type: 'sine' },
      envelope: { attack: 0.001, decay: 0.38, sustain: 0.01, release: 0.28 },
      volume: 1,
    }).connect(this.masterBus);

    this.dropClap = new Tone.NoiseSynth({
      noise: { type: 'pink' },
      envelope: { attack: 0.003, decay: 0.2, sustain: 0, release: 0.08 },
      volume: -2,
    }).connect(this.masterBus);
  }

  private safeScheduleTime(requested: number, gateSeconds: number, lastEnd: number): { t: number; nextEnd: number } {
    const t = Math.max(requested, lastEnd + 0.004);
    return { t, nextEnd: t + gateSeconds };
  }

  private buildInstruments(): void {
    if (!this.masterBus) return;

    // 1. Kick (2-voice round-robin prevents overlapping Tone StateTimeline errors)
    const kickChan = new Tone.Channel({ volume: 0 }).connect(this.masterBus);
    const kickVoices = [0, 1].map(() => ({
      synth: new Tone.MembraneSynth({
        pitchDecay: 0.05,
        octaves: 6,
        oscillator: { type: 'sine' },
        envelope: { attack: 0.001, decay: 0.32, sustain: 0.01, release: 0.25 },
      }).connect(kickChan),
      lastEnd: 0,
    }));
    this.channels.set('kick', {
      channel: kickChan,
      trigger: (time, vel, _note, pack) => {
        const pitch = pack === 'desi' ? 'D1' : pack === 'lofi' ? 'C#1' : 'C1';
        const voice = kickVoices[0].lastEnd <= kickVoices[1].lastEnd ? kickVoices[0] : kickVoices[1];
        const { t, nextEnd } = this.safeScheduleTime(time, 0.04, voice.lastEnd);
        voice.lastEnd = nextEnd;
        voice.synth.pitchDecay = pack === 'desi' ? 0.08 : 0.05;
        voice.synth.triggerAttackRelease(pitch, 0.04, t, vel);
      },
      dispose: () => {
        kickVoices.forEach((v) => v.synth.dispose());
        kickChan.dispose();
      },
    });

    // 2. Snare / Rim (2-voice round-robin)
    const snareChan = new Tone.Channel({ volume: -2 }).connect(this.masterBus);
    const snareVoices = [0, 1].map(() => ({
      noise: new Tone.NoiseSynth({
        noise: { type: 'white' },
        envelope: { attack: 0.002, decay: 0.16, sustain: 0, release: 0.06 },
      }).connect(snareChan),
      tone: new Tone.MembraneSynth({
        pitchDecay: 0.02,
        octaves: 2.5,
        envelope: { attack: 0.001, decay: 0.1, sustain: 0, release: 0.05 },
      }).connect(snareChan),
      lastEnd: 0,
    }));
    this.channels.set('snare', {
      channel: snareChan,
      trigger: (time, vel, _note, pack) => {
        const voice = snareVoices[0].lastEnd <= snareVoices[1].lastEnd ? snareVoices[0] : snareVoices[1];
        const { t, nextEnd } = this.safeScheduleTime(time, 0.035, voice.lastEnd);
        voice.lastEnd = nextEnd;
        voice.noise.envelope.decay = pack === 'lofi' ? 0.11 : 0.17;
        voice.noise.triggerAttackRelease(0.035, t, vel * 0.75);
        voice.tone.triggerAttackRelease(pack === 'desi' ? 'E2' : 'D2', 0.035, t, vel * 0.6);
      },
      dispose: () => {
        snareVoices.forEach((v) => {
          v.noise.dispose();
          v.tone.dispose();
        });
        snareChan.dispose();
      },
    });

    // 3. Hi-Hat (2-voice round-robin)
    const hatChan = new Tone.Channel({ volume: -6 }).connect(this.masterBus);
    const hatFilter = new Tone.Filter(7000, 'highpass').connect(hatChan);
    const hatVoices = [0, 1].map(() => ({
      synth: new Tone.MetalSynth({
        envelope: { attack: 0.001, decay: 0.06, release: 0.02 },
        harmonicity: 5.1,
        modulationIndex: 32,
        resonance: 4000,
        octaves: 1.5,
      }).connect(hatFilter),
      lastEnd: 0,
    }));
    this.channels.set('hihat', {
      channel: hatChan,
      trigger: (time, vel, _note, pack) => {
        const voice = hatVoices[0].lastEnd <= hatVoices[1].lastEnd ? hatVoices[0] : hatVoices[1];
        const { t, nextEnd } = this.safeScheduleTime(time, 0.025, voice.lastEnd);
        voice.lastEnd = nextEnd;
        voice.synth.envelope.decay = pack === 'lofi' ? 0.04 : 0.07;
        voice.synth.triggerAttackRelease(0.025, t, vel * 0.55);
      },
      dispose: () => {
        hatVoices.forEach((v) => v.synth.dispose());
        hatFilter.dispose();
        hatChan.dispose();
      },
    });

    // 4. Clap (2-voice round-robin)
    const clapChan = new Tone.Channel({ volume: -3 }).connect(this.masterBus);
    const clapFilter = new Tone.Filter(1400, 'bandpass').connect(clapChan);
    const clapVoices = [0, 1].map(() => ({
      synth: new Tone.NoiseSynth({
        noise: { type: 'pink' },
        envelope: { attack: 0.003, decay: 0.19, sustain: 0, release: 0.09 },
      }).connect(clapFilter),
      lastEnd: 0,
    }));
    this.channels.set('clap', {
      channel: clapChan,
      trigger: (time, vel) => {
        const voice = clapVoices[0].lastEnd <= clapVoices[1].lastEnd ? clapVoices[0] : clapVoices[1];
        const { t, nextEnd } = this.safeScheduleTime(time, 0.035, voice.lastEnd);
        voice.lastEnd = nextEnd;
        voice.synth.triggerAttackRelease(0.035, t, vel * 0.85);
      },
      dispose: () => {
        clapVoices.forEach((v) => v.synth.dispose());
        clapFilter.dispose();
        clapChan.dispose();
      },
    });

    // 5. Percussion (Tabla / Dhol / Woodblock, 2-voice round-robin)
    const percChan = new Tone.Channel({ volume: -2 }).connect(this.masterBus);
    const percVoices = [0, 1].map(() => ({
      tabla: new Tone.MembraneSynth({
        pitchDecay: 0.09,
        octaves: 3.2,
        oscillator: { type: 'sine' },
        envelope: { attack: 0.002, decay: 0.22, sustain: 0.02, release: 0.14 },
      }).connect(percChan),
      tap: new Tone.FMSynth({
        harmonicity: 2.5,
        modulationIndex: 6,
        envelope: { attack: 0.001, decay: 0.11, sustain: 0, release: 0.08 },
        volume: -6,
      }).connect(percChan),
      lastEnd: 0,
    }));
    this.channels.set('perc', {
      channel: percChan,
      trigger: (time, vel, note = 'C3', pack) => {
        const voice = percVoices[0].lastEnd <= percVoices[1].lastEnd ? percVoices[0] : percVoices[1];
        const { t, nextEnd } = this.safeScheduleTime(time, 0.035, voice.lastEnd);
        voice.lastEnd = nextEnd;
        if (pack === 'desi') {
          voice.tabla.triggerAttackRelease(note, 0.035, t, vel * 0.85);
          voice.tap.triggerAttackRelease(note, 0.025, t, vel * 0.5);
        } else {
          voice.tap.triggerAttackRelease(note, 0.035, t, vel * 0.75);
        }
      },
      dispose: () => {
        percVoices.forEach((v) => {
          v.tabla.dispose();
          v.tap.dispose();
        });
        percChan.dispose();
      },
    });

    // 6. Bass (2-voice round-robin MonoSynth for fast syncopated lines + swing)
    const bassChan = new Tone.Channel({ volume: -1 }).connect(this.masterBus);
    const bassVoices = [0, 1].map(() => ({
      synth: new Tone.MonoSynth({
        oscillator: { type: 'sawtooth' },
        filter: { Q: 2.5, type: 'lowpass', rolloff: -24 },
        envelope: { attack: 0.008, decay: 0.25, sustain: 0.45, release: 0.18 },
        filterEnvelope: {
          attack: 0.01,
          decay: 0.2,
          sustain: 0.3,
          release: 0.2,
          baseFrequency: 110,
          octaves: 3,
        },
      }).connect(bassChan),
      lastEnd: 0,
    }));
    this.channels.set('bass', {
      channel: bassChan,
      trigger: (time, vel, note = 'C2', pack) => {
        const voice = bassVoices[0].lastEnd <= bassVoices[1].lastEnd ? bassVoices[0] : bassVoices[1];
        const { t, nextEnd } = this.safeScheduleTime(time, 0.075, voice.lastEnd);
        voice.lastEnd = nextEnd;
        voice.synth.oscillator.type = pack === 'cyber' ? 'sawtooth' : pack === 'lofi' ? 'triangle' : 'fatsawtooth';
        voice.synth.triggerAttackRelease(note, 0.075, t, vel * 0.85);
      },
      dispose: () => {
        bassVoices.forEach((v) => v.synth.dispose());
        bassChan.dispose();
      },
    });

    // 7. Piano / Warm Rhodes Keys (PolySynth)
    const pianoChan = new Tone.Channel({ volume: -4 }).connect(this.masterBus);
    const pianoSynth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.012, decay: 0.4, sustain: 0.35, release: 0.55 },
    }).connect(pianoChan);
    pianoSynth.maxPolyphony = 8;
    let pianoLast = 0;
    this.channels.set('piano', {
      channel: pianoChan,
      trigger: (time, vel, note = 'C4') => {
        const t = Math.max(time, pianoLast + 0.001);
        pianoLast = t;
        pianoSynth.triggerAttackRelease(note, 0.14, t, vel * 0.65);
      },
      dispose: () => {
        pianoSynth.dispose();
        pianoChan.dispose();
      },
    });

    // 8. Lead Synth (PolySynth)
    const synthChan = new Tone.Channel({ volume: -5 }).connect(this.masterBus);
    const leadSynth = new Tone.PolySynth(Tone.FMSynth, {
      harmonicity: 1.5,
      modulationIndex: 4,
      envelope: { attack: 0.015, decay: 0.22, sustain: 0.4, release: 0.35 },
    }).connect(synthChan);
    leadSynth.maxPolyphony = 6;
    let leadLast = 0;
    this.channels.set('synth', {
      channel: synthChan,
      trigger: (time, vel, note = 'G4', pack) => {
        const t = Math.max(time, leadLast + 0.001);
        leadLast = t;
        if (pack === 'desi') {
          leadSynth.set({ harmonicity: 2, modulationIndex: 6 });
        } else {
          leadSynth.set({ harmonicity: 1.5, modulationIndex: 3.5 });
        }
        leadSynth.triggerAttackRelease(note, 0.09, t, vel * 0.62);
      },
      dispose: () => {
        leadSynth.dispose();
        synthChan.dispose();
      },
    });
  }

  private buildDjDecks(): void {
    if (!this.limiter) return;
    (['A', 'B'] as const).forEach((deckId) => {
      const gain = new Tone.Gain(0.7).connect(this.limiter!);
      const echo = new Tone.PingPongDelay({ delayTime: '8n', feedback: 0.35, wet: 0.1 }).connect(gain);
      const filter = new Tone.Filter(18000, 'lowpass').connect(echo);
      const eq = new Tone.EQ3(0, 0, 0).connect(filter);
      const analyser = new Tone.Analyser('waveform', 64);
      gain.connect(analyser);

      const kick = new Tone.MembraneSynth({ volume: -3 }).connect(eq);
      const hat = new Tone.MetalSynth({
        envelope: { attack: 0.001, decay: 0.05, release: 0.02 },
        volume: -12,
      }).connect(eq);
      const bass = new Tone.MonoSynth({
        oscillator: { type: 'sawtooth' },
        envelope: { attack: 0.01, decay: 0.2, sustain: 0.3, release: 0.1 },
        volume: -5,
      }).connect(eq);
      const lead = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'triangle' },
        envelope: { attack: 0.01, decay: 0.2, sustain: 0.3, release: 0.25 },
        volume: -8,
      }).connect(eq);

      this.djDecks[deckId] = {
        player: null,
        eq,
        filter,
        echo,
        gain,
        kick,
        hat,
        bass,
        lead,
        sequence: null,
        analyser,
      };
    });
    this.applyDjCrossfader(this.djCrossfader);
  }

  public syncProject(project: ProjectConfig): void {
    this.pendingProject = project;
    this.soundPack = project.soundPack;
    this.stepCount = project.stepCount;
    this.projectSteps = project.patterns[project.activePatternId];
    this.trackConfigs = project.tracks;

    if (!this.initialized) return;

    Tone.getTransport().bpm.value = project.bpm;
    Tone.getTransport().swing = project.swing;
    Tone.getTransport().swingSubdivision = '16n';

    this.applyEffects(project.effects);
    this.applyTrackMix(project.tracks);
    this.ensureSequenceLength(project.stepCount);
  }

  public updatePatterns(steps: TrackSteps, stepCount: 16 | 32): void {
    this.projectSteps = steps;
    if (this.stepCount !== stepCount) {
      this.stepCount = stepCount;
      if (this.initialized) {
        this.ensureSequenceLength(stepCount);
      }
    }
  }

  public applyTrackMix(tracks: Record<InstrumentId, TrackConfig>): void {
    this.trackConfigs = tracks;
    if (!this.initialized) return;

    const anySolo = INSTRUMENT_ORDER.some((id) => tracks[id].solo);
    for (const id of INSTRUMENT_ORDER) {
      const cfg = tracks[id];
      const node = this.channels.get(id);
      if (!node) continue;
      const effectiveMute = cfg.muted || (anySolo && !cfg.solo);
      node.channel.mute = effectiveMute;
      const db = cfg.volume <= 0.01 ? -60 : 20 * Math.log10(cfg.volume) - 1;
      node.channel.volume.rampTo(db, 0.04);
    }
  }

  public applyEffects(effects: EffectsConfig): void {
    if (!this.initialized) return;
    if (this.reverb) this.reverb.wet.rampTo(effects.reverbWet, 0.08);
    if (this.delay) this.delay.wet.rampTo(effects.delayWet, 0.08);
    if (this.distortion) this.distortion.distortion = effects.distortion;
    if (this.lpf) this.lpf.frequency.rampTo(effects.lowpassHz, 0.06);
    if (this.hpf) this.hpf.frequency.rampTo(effects.highpassHz, 0.06);
    if (this.masterBus) {
      const db = effects.masterVolume <= 0.01 ? -60 : 20 * Math.log10(effects.masterVolume);
      this.masterBus.volume.rampTo(Math.min(0, db), 0.05);
    }
  }

  public setBpm(bpm: number): void {
    if (!this.initialized) return;
    const safeBpm = Math.max(60, Math.min(180, bpm));
    Tone.getTransport().bpm.rampTo(safeBpm, 0.08);
  }

  public setSwing(swing: number): void {
    if (!this.initialized) return;
    Tone.getTransport().swing = Math.max(0, Math.min(0.6, swing));
  }

  public setMetronome(enabled: boolean): void {
    this.metronomeEnabled = enabled;
  }

  private ensureSequenceLength(stepCount: 16 | 32): void {
    if (this.sequence) {
      this.sequence.dispose();
      this.sequence = null;
    }
    const indices = Array.from({ length: stepCount }, (_, i) => i);
    this.sequence = new Tone.Sequence(
      (time, stepIdx) => {
        this.currentStep = stepIdx;
        if (stepIdx === 0) {
          this.barCounter += 1;
        }

        if (this.metronomeEnabled && stepIdx % 4 === 0 && this.metroSynth) {
          const { t, nextEnd } = this.safeScheduleTime(time, 0.03, this.lastMetroEnd);
          this.lastMetroEnd = nextEnd;
          this.metroSynth.triggerAttackRelease(stepIdx === 0 ? 'A5' : 'E5', 0.03, t, 0.5);
        }

        if (this.projectSteps && this.trackConfigs) {
          for (const id of INSTRUMENT_ORDER) {
            const cell = this.projectSteps[id]?.[stepIdx];
            if (cell?.active) {
              const node = this.channels.get(id);
              const note = cell.note ?? this.trackConfigs[id].defaultNote;
              node?.trigger(time, cell.velocity, note, this.soundPack);
            }
          }
        }

        Tone.getDraw().schedule(() => {
          this.stepListeners.forEach((cb) => cb(stepIdx, time, this.barCounter));
        }, time);
      },
      indices,
      '16n'
    );
    this.sequence.start(0);
  }

  public async startTransport(): Promise<boolean> {
    const ok = await this.ensureStarted();
    if (!ok) return false;
    if (!this.sequence) {
      this.ensureSequenceLength(this.stepCount);
    }
    if (Tone.getTransport().state !== 'started') {
      Tone.getTransport().start('+0.04');
    }
    return true;
  }

  public pauseTransport(): void {
    if (Tone.getTransport().state === 'started') {
      Tone.getTransport().pause();
    }
  }

  public stopTransport(): void {
    if (!this.initialized) return;
    Tone.getTransport().stop();
    Tone.getTransport().position = 0;
    this.currentStep = 0;
    this.barCounter = 0;
    this.stepListeners.forEach((cb) => cb(0, 0, 0));
  }

  public async triggerInstrumentOneShot(
    id: InstrumentId,
    velocity = 0.9,
    note?: string
  ): Promise<void> {
    const ok = await this.ensureStarted();
    if (!ok) return;
    const node = this.channels.get(id);
    const fallbackNote = this.trackConfigs?.[id]?.defaultNote ?? 'C3';
    node?.trigger(Tone.now() + 0.015, velocity, note ?? fallbackNote, this.soundPack);
  }

  public async triggerBeatDropSequence(): Promise<void> {
    const ok = await this.ensureStarted();
    if (!ok || !this.hpf || !this.lpf) return;
    const base = Math.max(Tone.now() + 0.02, this.lastDropEnd + 0.05);
    this.lastDropEnd = base + 1.15;

    this.hpf.frequency.cancelScheduledValues(base);
    this.hpf.frequency.setValueAtTime(30, base);
    this.hpf.frequency.exponentialRampToValueAtTime(950, base + 0.9);
    this.hpf.frequency.setValueAtTime(30, base + 1.05);

    for (let i = 0; i < 6; i++) {
      this.dropSnare?.triggerAttackRelease(0.035, base + i * 0.15, 0.4 + i * 0.09);
    }
    this.dropKick?.triggerAttackRelease('C1', 0.04, base + 1.05, 1.0);
    this.dropClap?.triggerAttackRelease(0.04, base + 1.05, 0.95);
  }

  // DJ Deck Controls
  public async toggleDjDeckPlay(deckId: 'A' | 'B', presetId?: string): Promise<boolean> {
    const ok = await this.ensureStarted();
    if (!ok) return false;
    const deck = this.djDecks[deckId];
    if (!deck) return false;

    const state = this.djDeckStates[deckId];
    if (presetId) {
      state.presetId = presetId;
      const preset = GENRE_PRESETS.find((p) => p.id === presetId) ?? GENRE_PRESETS[0];
      state.title = preset.name;
      state.bpm = preset.bpm;
    }

    if (state.isPlaying) {
      deck.sequence?.stop();
      deck.player?.stop();
      state.isPlaying = false;
      return false;
    }

    if (Tone.getTransport().state !== 'started') {
      Tone.getTransport().start('+0.03');
    }

    if (deck.player && deck.player.loaded) {
      deck.player.loop = state.loopActive;
      deck.player.start();
      state.isPlaying = true;
      return true;
    }

    if (deck.sequence) {
      deck.sequence.dispose();
    }

    const preset = GENRE_PRESETS.find((p) => p.id === state.presetId) ?? GENRE_PRESETS[0];
    const indices = Array.from({ length: 16 }, (_, i) => i);
    const lastEnds = this.djDeckLastEnd[deckId];
    deck.sequence = new Tone.Sequence(
      (time, stepIdx) => {
        const step = (stepIdx + state.cueStep) % 16;
        if (preset.steps.kick[step]?.active) {
          const { t, nextEnd } = this.safeScheduleTime(time, 0.04, lastEnds.kick);
          lastEnds.kick = nextEnd;
          deck.kick.triggerAttackRelease('C1', 0.04, t, 0.85);
        }
        if (preset.steps.hihat[step]?.active) {
          const { t, nextEnd } = this.safeScheduleTime(time, 0.025, lastEnds.hat);
          lastEnds.hat = nextEnd;
          deck.hat.triggerAttackRelease(0.025, t, 0.45);
        }
        if (preset.steps.bass[step]?.active) {
          const { t, nextEnd } = this.safeScheduleTime(time, 0.075, lastEnds.bass);
          lastEnds.bass = nextEnd;
          deck.bass.triggerAttackRelease(preset.steps.bass[step].note ?? 'C2', 0.075, t, 0.7);
        }
        if (preset.steps.synth[step]?.active) {
          deck.lead.triggerAttackRelease(preset.steps.synth[step].note ?? 'G4', 0.09, time, 0.55);
        }
        Tone.getDraw().schedule(() => {
          this.djStepListeners.forEach((cb) => cb(deckId, step));
        }, time);
      },
      indices,
      '16n'
    );
    deck.sequence.start(0);
    state.isPlaying = true;
    return true;
  }

  public updateDjDeckParams(deckId: 'A' | 'B', patch: Partial<DjDeckState>): void {
    const state = { ...this.djDeckStates[deckId], ...patch };
    this.djDeckStates[deckId] = state;
    const deck = this.djDecks[deckId];
    if (!deck || !this.initialized) return;

    deck.eq.low.value = state.eqLow;
    deck.eq.mid.value = state.eqMid;
    deck.eq.high.value = state.eqHigh;
    deck.filter.frequency.rampTo(state.filterHz, 0.05);
    deck.echo.wet.rampTo(state.echoWet, 0.05);
    this.applyDjCrossfader(this.djCrossfader);
  }

  public applyDjCrossfader(value: number): void {
    this.djCrossfader = Math.max(0, Math.min(1, value));
    const deckA = this.djDecks.A;
    const deckB = this.djDecks.B;
    if (!deckA || !deckB) return;
    // Equal-power crossfade curve
    const gainA = Math.cos(this.djCrossfader * Math.PI * 0.5) * this.djDeckStates.A.volume;
    const gainB = Math.sin(this.djCrossfader * Math.PI * 0.5) * this.djDeckStates.B.volume;
    deckA.gain.gain.rampTo(gainA, 0.03);
    deckB.gain.gain.rampTo(gainB, 0.03);
  }

  public async loadDjCustomFile(deckId: 'A' | 'B', file: File): Promise<boolean> {
    const ok = await this.ensureStarted();
    if (!ok) return false;
    const deck = this.djDecks[deckId];
    if (!deck) return false;

    const url = URL.createObjectURL(file);
    try {
      deck.player?.dispose();
      const player = new Tone.Player({
        url,
        loop: true,
        onload: () => {
          URL.revokeObjectURL(url);
        },
      }).connect(deck.eq);
      await Tone.loaded();
      deck.player = player;
      this.djDeckStates[deckId].customFileName = file.name;
      this.djDeckStates[deckId].title = file.name.replace(/\.[^.]+$/, '');
      return true;
    } catch {
      URL.revokeObjectURL(url);
      return false;
    }
  }

  public getDjWaveform(deckId: 'A' | 'B'): Float32Array {
    const deck = this.djDecks[deckId];
    if (!deck) return new Float32Array(64);
    return deck.analyser.getValue() as Float32Array;
  }

  public getFftData(): Float32Array {
    if (!this.fftAnalyser) return new Float32Array(64).fill(-100);
    return this.fftAnalyser.getValue() as Float32Array;
  }

  public getWaveformData(): Float32Array {
    if (!this.waveAnalyser) return new Float32Array(128).fill(0);
    return this.waveAnalyser.getValue() as Float32Array;
  }

  public getFrequencyBands(): { bass: number; mid: number; high: number; level: number } {
    if (!this.fftAnalyser) {
      return { bass: 0, mid: 0, high: 0, level: 0 };
    }
    const fft = this.fftAnalyser.getValue() as Float32Array;
    const norm = (db: number) => Math.max(0, Math.min(1, (db + 90) / 70));
    let bassSum = 0;
    let midSum = 0;
    let highSum = 0;
    for (let i = 0; i < 8; i++) bassSum += norm(fft[i] ?? -90);
    for (let i = 8; i < 28; i++) midSum += norm(fft[i] ?? -90);
    for (let i = 28; i < 64; i++) highSum += norm(fft[i] ?? -90);
    const bass = bassSum / 8;
    const mid = midSum / 20;
    const high = highSum / 36;
    const level = bass * 0.45 + mid * 0.35 + high * 0.2;
    return { bass, mid, high, level };
  }

  public async startRecording(): Promise<boolean> {
    const ok = await this.ensureStarted();
    if (!ok || !this.recorder) return false;
    if (this.recorder.state === 'started') return true;
    this.recorder.start();
    return true;
  }

  public async stopRecording(): Promise<Blob | null> {
    if (!this.recorder || this.recorder.state !== 'started') return null;
    return await this.recorder.stop();
  }

  public subscribeStep(listener: StepListener): () => void {
    this.stepListeners.add(listener);
    return () => this.stepListeners.delete(listener);
  }

  public subscribeDjStep(listener: DjStepListener): () => void {
    this.djStepListeners.add(listener);
    return () => this.djStepListeners.delete(listener);
  }

  public getCurrentStep(): number {
    return this.currentStep;
  }

  public dispose(): void {
    this.stopTransport();
    this.sequence?.dispose();
    this.sequence = null;
    this.channels.forEach((node) => node.dispose());
    this.channels.clear();
    (['A', 'B'] as const).forEach((id) => {
      const d = this.djDecks[id];
      if (!d) return;
      d.sequence?.dispose();
      d.player?.dispose();
      d.eq.dispose();
      d.filter.dispose();
      d.echo.dispose();
      d.gain.dispose();
      d.kick.dispose();
      d.hat.dispose();
      d.bass.dispose();
      d.lead.dispose();
      d.analyser.dispose();
      this.djDecks[id] = null;
    });
    this.metroSynth?.dispose();
    this.dropSnare?.dispose();
    this.dropKick?.dispose();
    this.dropClap?.dispose();
    this.hpf?.dispose();
    this.lpf?.dispose();
    this.distortion?.dispose();
    this.reverb?.dispose();
    this.delay?.dispose();
    this.limiter?.dispose();
    this.masterBus?.dispose();
    this.fftAnalyser?.dispose();
    this.waveAnalyser?.dispose();
    this.recorder?.dispose();
    this.initialized = false;
  }
}

export const audioEngine = new VibeAudioEngine();
