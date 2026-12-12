# VibeSync 360 — Task Checklist

## P0 — Mandatory Core Experience
- [x] Workspace inspection, dependencies installation, and architecture planning
- [x] Design system tokens, typography (`Outfit`, `Plus Jakarta Sans`, `JetBrains Mono`), and accessible dark hardware styles
- [x] TypeScript domain models & Zod validation schemas (`src/types/music.ts`, `src/schemas/music.ts`)
- [x] Pure musical math, undo/redo, crowd energy state machine, and rhythm judgment logic + `node:test` unit tests
- [x] Modular Tone.js / Web Audio engine (8 channels, Transport, 16/32 steps, swing, per-channel vol/mute/solo, FX rack, limiter, FFT/waveform analyzer, recorder)
- [x] 10 Original genre presets (including Desi Fusion, Karachi Night, Cyberpunk, Lo-Fi, EDM, House, Hip Hop, Afro, Festival, Chill Lounge)
- [x] IndexedDB project store with auto-draft recovery, rename/duplicate/delete, JSON import/export, and URL share hash
- [x] Cinematic Landing Page ("EVERYONE IS A DJ") with 1-click Launch Studio, Join Party, and Sound Activation
- [x] Pro Loop Studio: Top transport bar, Left library/tracks, Center drag-paint 16/32-step sequencer with velocity & patterns A-D, Right AI/FX/Mixer/Spectrum, Bottom 4x4 Launchpad
- [x] Live Performance 4x4 Launchpad with keyboard mapping, touch support, quantized recording, drum/melodic banks, and combo feedback
- [x] Real FFT-reactive 7-mode Visualizer Engine + Full-screen Projector Mode + Auto Quality Scaling
- [x] Signature Crowd Energy System (0–100 meter, rate limit, decay, cooldown, buildup filter sweep, BEAT DROP UNLOCKED event)
- [x] `Ctrl+K` Command Palette, custom tooltips, toast feedback, and quick-switch workspace/preset controls

## P1 — Competition Differentiators
- [x] Express + Vite + WebSocket server (`server.ts`) on port 3000
- [x] Server-side Gemini AI Vibe Architect (`/api/generate-beat`) with Zod validation and clearly labeled local preset fallback
- [x] AI actions: Generate, Regenerate, Surprise Me, Increase Energy, Make It Chill, Add Bass, Simplify Beat, AI Remix, and Arrangement Explanation
- [x] Desi Fusion & Karachi Night synthesized Tabla/Dhol percussion tuning and melodic Raga/Phrygian scales
- [x] Real-time WebSocket Multiplayer Party Arena (Host controls, QR code joining, participant moderation, mood voting, synchronized Crowd Energy) + Local Party Mode fallback + `database.rules.json`
- [x] Air DJ Gesture Control via MediaPipe Hand Landmarker (local webcam processing, landmark overlay, calibration, smoothed controls, keyboard/touch fallback)

## P2 — Advanced Enhancements
- [x] Virtual DJ Dual-Deck Arena (animated platters, waveforms, crossfader, 3-band EQ, gain, filter, loop, cue, beat sync, echo, local audio file upload)
- [x] Rhythm Battle mini-game synced to audio clock (4 lanes, Perfect/Good/Miss, combo multiplier, 3 difficulties, local high scores)
- [x] Live audio recording & downloadable audio export

## Verification & Documentation
- [x] Unit tests passing (`npx --yes tsx --test tests/unit/musicMath.test.ts`)
- [x] Zero TypeScript & build errors (`npm run lint` & `npm run build`)
- [x] Browser E2E visual & functional verification via `playwright-cli` (desktop & mobile screenshots)
- [x] Finalize `README.md`, `DEMO_SCRIPT.md`, and `FIREBASE_SETUP.md`
