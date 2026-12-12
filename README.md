# VibeSync 360

**Don't Just Feel the Vibe. Control It.**

VibeSync 360 is an interactive browser-based music workstation, AI Vibe Architect, dual-deck virtual DJ console, audio-reactive visual stage, and live multiplayer party lounge crafted for Google DevFest Vibe Lounge.

## Key Capabilities

- **Pro Loop Studio**: 8 independent synthesized channels (Kick, Snare, Hi-Hat, Clap, Tabla/Dhol Percussion, Bass, Keys, Lead Synth) running on a clock-accurate Tone.js Transport (`16` or `32` steps, `60–180 BPM`, Swing, Patterns `A–D`, Mute/Solo, Velocity, Scale-aware notes, Undo/Redo).
- **Desi Fusion & 10 Genre Presets**: Instant presets including *Karachi Rooftop Desi Fusion*, *Desi Bass Drop* (Raag Bhairav & Phrygian scales with Tabla/Dhol synthesis), *Cyberpunk Overdrive*, *DevFest Mainstage EDM*, *Rainy Night Lo-Fi*, and *Afro Percussion Pulse*.
- **Gemini AI Vibe Architect**: Server-side `/api/generate-beat` endpoint powered by `@google/genai` (`gemini-4-hydrogen`) returning Zod-validated structured arrangements (`Generate`, `Regenerate`, `Surprise Me`, `More Energy`, `Make It Chill`, `Add Bass`, `Simplify`, `AI Remix`) with explicit Local Preset Fallback when offline or unconfigured.
- **4x4 Live Performance Launchpad**: Drum and Melodic Scale banks mapped to `1–4 / Q–R / A–F / Z–V`, touch support, velocity control, and live quantized overdub recording into the sequencer.
- **Virtual Dual-Deck DJ Arena**: Animated vinyl platters, real-time waveforms, equal-power crossfader, 3-band EQ, filter, echo, cue, loop, beat sync, and local MP3/WAV file loading.
- **Live Multiplayer Party & Crowd Energy**: WebSocket party rooms (`ws://host/ws/party`) with QR invite codes, host moderation, instrument assignment, mood voting, visual reactions, and a rate-limited `0–100` Crowd Energy meter that triggers a synchronized **BEAT DROP UNLOCKED** sequence. Includes a clearly labeled Local Party Mode fallback.
- **Air DJ Gesture Control**: Local browser-side MediaPipe Hand Landmarker control for filter, crossfader, echo toggle, and beat drops, plus an interactive XY touch/mouse fallback.
- **Immersive 7-Mode Visual Universe**: Real FFT & waveform-driven Canvas visualizer (`Particle Galaxy`, `Neon Tunnel`, `Radial Spectrum`, `Waveform Mountains`, `Cyber Grid`, `Liquid Pulse`, `Concert Stage`) with full-screen projector mode and automatic quality scaling.
- **Rhythm Battle & Project Persistence**: Audio-clock synchronized 4-lane rhythm game + IndexedDB saved project library, auto-draft recovery, JSON import/export, shareable beat URLs, and live audio recording download.

## Quick Start

```bash
npm install
cp .env.example .env
# Add GEMINI_API_KEY in .env (optional: local preset fallback works without it)
npm run dev
```

Visit `http://localhost:3000`.

## Scripts

- `npm run dev` — Run Express + Vite + WebSocket development server on port 3000
- `npm run lint` — TypeScript type check (`tsc --noEmit`)
- `npm run build` — Production frontend build into `dist/`
- `npx --yes tsx --test tests/unit/musicMath.test.ts` — Run unit tests
