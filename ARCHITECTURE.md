# VibeSync 360 — System Architecture

## 1. High-Level Topology

```
┌─────────────────────────────────────────────────────────────────────────┐
│ Browser Client (React 19 + Vite + Tailwind CSS v4 + Zustand + Motion)   │
│                                                                         │
│  ┌──────────────┐  ┌────────────────┐  ┌──────────────┐  ┌───────────┐ │
│  │ Studio &     │  │ Dual-Deck DJ   │  │ 7-Mode FFT   │  │ Rhythm    │ │
│  │ Launchpad UI │  │ Arena UI       │  │ Visualizer   │  │ Battle    │ │
│  └──────┬───────┘  └───────┬────────┘  └──────▲───────┘  └─────┬─────┘ │
│         │                  │                  │                │       │
│  ┌──────▼──────────────────▼──────────────────┴────────────────▼─────┐ │
│  │ Zustand Global Store + Undo/Redo History + IndexedDB Persistence  │ │
│  └──────┬──────────────────────────┬───────────────────────────┬─────┘ │
│         │                          │                           │       │
│  ┌──────▼───────────┐   ┌──────────▼──────────┐   ┌────────────▼─────┐ │
│  │ VibeAudioEngine  │   │ AirDJGestureEngine  │   │ PartySyncClient  │ │
│  │ (Tone.js + WAAPI)│   │ (MediaPipe Local)   │   │ (WS + Local Mode)│ │
│  └──────────────────┘   └─────────────────────┘   └────────────┬─────┘ │
└─────────────────────────────────────────────────────────────────┼───────┘
                                                                  │ HTTP/WS
┌─────────────────────────────────────────────────────────────────▼───────┐
│ Express + WebSocket Server (`server.ts`, Port 3000)                     │
│                                                                         │
│  ├── Vite Middleware (dev) / Static `dist/` (prod)                      │
│  ├── POST /api/generate-beat ──► @google/genai (`gemini-4-hydrogen`)    │
│  │                               + Zod Schema Validation                │
│  └── WebSocket `/ws/party` ────► Authoritative Room State, Rate Limits, │
│                                  Crowd Energy & Bar-Synced Beat Drops   │
└─────────────────────────────────────────────────────────────────────────┘
```

## 2. Routes & Views
Client-side single-page workspace with shareable query parameters:
- `/` — Cinematic Landing Page (`?autostart=1` jumps straight to Studio; `?party=CODE` opens Party join flow; `?beat=...` imports shared arrangement)
- `studio` — Pro Loop Studio (Sequencer, Library, AI Vibe Architect, FX/Mixer, Spectrum, 4x4 Launchpad)
- `dj` — Dual-Deck Virtual DJ Arena
- `party` — Live Party Arena & Crowd Energy Console
- `air-dj` — Air DJ Webcam Hand Gesture Console (with Touch/Key fallback)
- `visualizer` — Full-Screen Audio-Reactive Visual Universe
- `battle` — Rhythm Battle Mini-Game

## 3. Data Models (`src/types/music.ts`)
- `InstrumentId`: `'kick' | 'snare' | 'hihat' | 'clap' | 'perc' | 'bass' | 'piano' | 'synth'`
- `PatternData`: 16 or 32 steps per track with active boolean, velocity (`0.1–1.0`), and scale-aware MIDI/note pitch for melodic tracks (`bass`, `piano`, `synth`, `perc`).
- `EffectsConfig`: `{ reverbWet, delayWet, distortion, lowpassHz, highpassHz, masterVolume }`
- `ProjectConfig`: `{ id, title, genre, bpm, key, scale, swing, stepCount, activePatternId, patterns, tracks, effects, visualTheme, energyLevel, createdAt, updatedAt }`
- `PartyRoomState`: `{ code, hostId, version, bpm, isPlaying, crowdEnabled, energy, dropCooldownUntil, activeDropAtBar, pendingMoodVote, participants, moodVotes, reactions, assignedInstruments, updatedAt }`

## 4. Audio Engine Lifecycle
- Lazy initialization exclusively on user gesture (`await Tone.start()`).
- Single global `Tone.Transport` clock drives a precision `Tone.Sequence` at 16th-note resolution (`16n`), advancing `currentStep` and invoking lightweight listener callbacks decoupled from React reconciliation where possible.
- All synth and effect nodes are connected to a master `Tone.Channel` -> `Tone.Filter` (HPF) -> `Tone.Filter` (LPF) -> `Tone.Distortion` -> `Tone.Reverb` -> `Tone.PingPongDelay` -> `Tone.Limiter(-1)` -> `Tone.Analyser` (`fft` + `waveform`) + `Tone.Recorder` -> `Tone.Destination`.
- Cleanup method `dispose()` tears down sequences and Tone nodes on unmount/reset.
