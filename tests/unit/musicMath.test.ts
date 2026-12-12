import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyHypeContribution,
  arrangementToTrackSteps,
  calculateComboMultiplier,
  decodeProjectFromShareToken,
  decayEnergy,
  encodeProjectToShareToken,
  generateEuclideanPattern,
  getScaleNotes,
  judgeHitTiming,
  resizeTrackSteps,
  sanitizeImportedProject,
} from '../../src/utils/musicMath';
import { AiBeatArrangementSchema } from '../../src/schemas/music';
import { createProjectFromPreset, GENRE_PRESETS } from '../../src/audio/presets/genrePresets';

test('getScaleNotes produces valid Bhairav and Minor scale notes', () => {
  const bhairav = getScaleNotes('C', 'bhairav', 3, 7);
  assert.deepEqual(bhairav, ['C3', 'C#3', 'E3', 'F3', 'G3', 'G#3', 'B3']);

  const minor = getScaleNotes('A', 'minor', 4, 4);
  assert.deepEqual(minor, ['A4', 'B4', 'C5', 'D5']);
});

test('generateEuclideanPattern distributes pulses evenly across steps', () => {
  const p = generateEuclideanPattern(4, 16);
  assert.equal(p.filter(Boolean).length, 4);
  assert.equal(p[0], true);
  assert.equal(p[4], true);
  assert.equal(p[8], true);
  assert.equal(p[12], true);
});

test('resizeTrackSteps expands 16 steps to 32 and shrinks cleanly', () => {
  const project = createProjectFromPreset(GENRE_PRESETS[0]);
  const expanded = resizeTrackSteps(project.patterns.A, 32);
  assert.equal(expanded.kick.length, 32);
  assert.equal(expanded.kick[0].active, expanded.kick[16].active);

  const shrunk = resizeTrackSteps(expanded, 16);
  assert.equal(shrunk.kick.length, 16);
});

test('Crowd Energy hype contribution respects rate limiting, triggers Beat Drop at 100, and enforces cooldown', () => {
  const now = 10000;
  // Normal hype
  const r1 = applyHypeContribution(80, 15, now, 0, 0);
  assert.equal(r1.accepted, true);
  assert.equal(r1.energy, 95);
  assert.equal(r1.triggeredDrop, false);

  // Rate limited within 450ms
  const rSpam = applyHypeContribution(r1.energy, 10, now + 100, now, 0);
  assert.equal(rSpam.accepted, false);

  // Hits 100 and unlocks drop
  const rDrop = applyHypeContribution(r1.energy, 15, now + 600, now, 0);
  assert.equal(rDrop.accepted, true);
  assert.equal(rDrop.energy, 100);
  assert.equal(rDrop.triggeredDrop, true);
  assert.ok(rDrop.nextCooldownUntilMs > now + 600);

  // Blocked during cooldown
  const rDuringCooldown = applyHypeContribution(0, 20, now + 1200, now + 600, rDrop.nextCooldownUntilMs);
  assert.equal(rDuringCooldown.accepted, false);

  // Decay lowers energy without going below 0
  assert.equal(decayEnergy(10, 2, 3), 4);
  assert.equal(decayEnergy(2, 5, 3), 0);
});

test('Rhythm Battle timing judgment and combo multiplier', () => {
  assert.equal(judgeHitTiming(25).judgment, 'perfect');
  assert.equal(judgeHitTiming(110).judgment, 'good');
  assert.equal(judgeHitTiming(220).judgment, 'miss');
  assert.equal(calculateComboMultiplier(0), 1);
  assert.equal(calculateComboMultiplier(8), 2);
  assert.equal(calculateComboMultiplier(16), 3);
  assert.equal(calculateComboMultiplier(35), 4);
});

test('Project share token encoding and JSON import sanitization work end-to-end', () => {
  const project = createProjectFromPreset(GENRE_PRESETS[0], 'test_proj_1');
  const token = encodeProjectToShareToken(project);
  const decoded = decodeProjectFromShareToken(token);
  assert.ok(decoded !== null);
  assert.equal(decoded.id, 'test_proj_1');
  assert.equal(decoded.bpm, project.bpm);

  const invalidImport = sanitizeImportedProject('{"bad": true}');
  assert.equal(invalidImport.ok, false);

  const validImport = sanitizeImportedProject(JSON.stringify(project));
  assert.equal(validImport.ok, true);
});

test('AiBeatArrangementSchema validates structured AI arrangement and maps to TrackSteps', () => {
  const bool16 = Array.from({ length: 16 }, (_, i) => i % 4 === 0);
  const vel16 = Array.from({ length: 16 }, () => 0.85);
  const notes16 = Array.from({ length: 16 }, () => 'C2');
  const melody16 = Array.from({ length: 16 }, () => 'G4');

  const sample = {
    projectTitle: 'Karachi Neon',
    genre: 'Desi Fusion',
    bpm: 118,
    key: 'C',
    scale: 'bhairav',
    soundPack: 'desi',
    swing: 0.15,
    visualTheme: 'karachi-gold',
    energyLevel: 8,
    explanation: 'Syncopated dhol groove paired with Raag Bhairav lead synth.',
    patterns: {
      kick: bool16,
      snare: bool16,
      hihat: bool16,
      clap: bool16,
      perc: bool16,
      bass: bool16,
      piano: bool16,
      synth: bool16,
    },
    velocities: {
      kick: vel16,
      snare: vel16,
      hihat: vel16,
      clap: vel16,
      perc: vel16,
      bass: vel16,
      piano: vel16,
      synth: vel16,
    },
    bassNotes: notes16,
    melodyNotes: melody16,
    effects: {
      reverbWet: 0.25,
      delayWet: 0.2,
      distortion: 0.1,
      lowpassHz: 14000,
      highpassHz: 30,
    },
  };

  const parsed = AiBeatArrangementSchema.safeParse(sample);
  assert.equal(parsed.success, true);
  if (parsed.success) {
    const trackSteps = arrangementToTrackSteps(parsed.data, 16);
    assert.equal(trackSteps.kick[0].active, true);
    assert.equal(trackSteps.bass[0].note, 'C2');
    assert.equal(trackSteps.synth[0].note, 'G4');
  }
});
