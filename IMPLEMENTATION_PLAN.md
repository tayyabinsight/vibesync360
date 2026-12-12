# VibeSync 360 — Implementation Plan

## Vision & Product Scope
VibeSync 360 is a browser-based interactive music workstation, AI beat architect, dual-deck virtual DJ console, audio-reactive visual stage, and live multiplayer party lounge built for Google DevFest Vibe Lounge.

## Phased Build Strategy

### Phase 0: Architecture & Design System
- Configure Tailwind v4 design tokens (`#080910` void, `#141522` surface, `#1C1D2A` elevated, `#8B5CF6` primary, `#00E5FF` cyan, `#FF2D95` pink, `#B6FF00` lime).
- Configure `Outfit`, `Plus Jakarta Sans`, and `JetBrains Mono` typography.
- Define strong TypeScript domain models (`src/types/music.ts`) and Zod validation schemas (`src/schemas/music.ts`).

### Phase 1: Core Audio Engine (P0)
- Build centralized singleton audio engine (`src/audio/engine/VibeAudioEngine.ts`) backed by Tone.js and Web Audio API.
- Explicit user-gesture initialization (`start()`), shared AudioContext, Transport scheduling with `Tone.Sequence` (16/32 steps, swing, 60–180 BPM).
- 8 distinct synthesized channels: Kick, Snare, Hi-Hat, Clap, Percussion (including synthesized Tabla/Dhol mode for Desi Fusion), Bass, Piano, and Synth Lead.
- Master bus with Limiter (`-1dB`), Reverb, PingPongDelay, Distortion, Low-Pass & High-Pass Filters, Master Analyser (`fft` + `waveform` extraction), and WAV/WebM live recorder (`Tone.Recorder`).
- Dual-deck DJ synth loop engine (`src/audio/engine/DjDeckEngine.ts`) with independent playback rate/BPM sync, 3-band EQ, filter, cue points, loop toggles, echo send, and crossfader.

### Phase 2: Genre Presets, Desi Fusion & Pure Logic (P0/P1)
- Curate 10 original musical presets (`src/audio/presets/genrePresets.ts`): EDM, House, Hip Hop, Lo-Fi, Cyberpunk, Afro Percussion, Desi Fusion, Karachi Night, Festival Energy, Chill Lounge.
- Implement pure decoupled utilities (`src/utils/musicMath.ts`) for scale-aware note quantization, Euclidean/pattern transformations, undo/redo history stack, energy meter physics/decay/cooldowns, and Rhythm Battle timing judgment (`Perfect`, `Good`, `Miss`).
- Unit test all pure musical, energy, and validation logic with `node:test` (`tests/unit/*.test.ts`).

### Phase 3: Server-Side Gemini AI & Live WebSocket Party Backend (P1)
- Express server (`server.ts`) mounting Vite middlewares in dev and static `dist` in production on port 3000.
- `POST /api/generate-beat` endpoint using `@google/genai` (`gemini-4-hydrogen`) with strict `responseSchema` + Zod validation, supporting prompt generation and transformation modes (`generate`, `regenerate`, `surprise`, `energy_up`, `chill`, `add_bass`, `simplify`, `remix`).
- Real WebSocket multiplayer server (`ws`) attached to the HTTP server: room creation, unique 6-char codes, host transport/tempo authority, instrument assignment, guest pattern contributions, mood voting, rate-limited Crowd Energy hype, bar-boundary Beat Drop scheduling, and automatic disconnect cleanup.
- Clearly labeled Local Party Mode fallback when offline or server WebSocket is unavailable, plus Firebase Realtime Database rules (`database.rules.json`) for external RTDB deployments.

### Phase 4: Pro Studio, Launchpad, DJ Arena, Air DJ, Visualizer & Rhythm Battle (P0/P1/P2)
- **Landing Hero**: Animated real-time waveform canvas, VibeSync 360 SVG emblem, "EVERYONE IS A DJ" typography, Launch Studio / Join Party / Activate Sound CTAs.
- **Pro Loop Studio**: Responsive 4-zone hardware workspace (Toolbar, Library/Tracks sidebar, 16/32-step Sequencer with click-and-drag + per-step velocity + pattern A/B/C/D, Right panel for AI Vibe Architect / FX / Master Mixer / Live FFT Spectrum, Bottom 4x4 Launchpad with keyboard mapping + quantized live recording + waveform).
- **Virtual DJ Arena**: Dual animated vinyl platters, dual waveforms, 3-band EQ, gain, filter, loop, cue, beat sync, echo, crossfader, and local audio file drop/load.
- **Party Arena & Crowd Energy**: Host/Guest tabs, QR code join URL, instrument locks, mood polls, live 0–100 Crowd Energy meter with rate limiting, decay, cooldown, buildup sweep, and "BEAT DROP UNLOCKED" celebration.
- **Air DJ Gesture Control**: MediaPipe Hand Landmarker webcam pipeline (local frame processing only) + live landmark overlay + calibration + smoothed gestures + full keyboard/touch gesture pad fallback.
- **Immersive Visual Universe**: 7 real FFT-reactive Canvas modes (Particle Galaxy, Neon Tunnel, Radial Spectrum, Waveform Mountains, Cyber Grid, Liquid Pulse, Concert Stage) with fullscreen projector mode, intensity slider, quality auto-scaling, and reduced-motion mode.
- **Rhythm Battle**: Audio-clock synchronized 4-lane beat matching game with Perfect/Good/Miss feedback, combo multipliers, difficulty levels, and local high scores.
- **Project Manager & Command Palette**: IndexedDB persistence, auto-draft recovery, rename/duplicate/delete confirmation, validated JSON import/export, shareable beat URL hash, WAV/audio recording export, and `Ctrl+K` Command Palette.

### Phase 5: Verification & Polish
- Unit tests via `npx --yes tsx --test`.
- Type check (`npm run lint`) and production build (`npm run build`).
- Playwright browser verification across desktop (`1440x900`) and mobile (`390x844`), screenshot inspection, console audit, and defect fixing.
