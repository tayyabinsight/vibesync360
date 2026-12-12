import 'dotenv/config';
import http from 'http';
import path from 'path';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import { z } from 'zod';
import { handleGenerateBeat } from './api/generate-beat.ts';
import type { InstrumentId, PartyRoomState } from './src/types/music.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '64kb' }));

app.get('/api/health', (_req, res) => {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  res.json({
    ok: true,
    aiConfigured: Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY'),
    wsReady: true,
    timestamp: Date.now(),
  });
});

app.post('/api/generate-beat', handleGenerateBeat);

// --- WebSocket Party Room Engine ---
interface RoomRuntime {
  state: PartyRoomState;
  clients: Map<string, WebSocket>;
  lastHypeByClient: Map<string, number>;
  lastReactionByClient: Map<string, number>;
}

const rooms = new Map<string, RoomRuntime>();
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function createRoomCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return rooms.has(code) ? createRoomCode() : code;
}

function broadcastRoom(runtime: RoomRuntime): void {
  const payload = JSON.stringify({
    type: 'room_state',
    state: runtime.state,
  });
  for (const ws of runtime.clients.values()) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(payload);
    }
  }
}

const WsInboundSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('create_room'),
    clientId: z.string().min(4).max(48),
    name: z.string().min(1).max(24),
    avatar: z.string().min(1).max(8),
    bpm: z.number().min(60).max(180).default(118),
  }),
  z.object({
    type: z.literal('join_room'),
    code: z.string().min(4).max(8),
    clientId: z.string().min(4).max(48),
    name: z.string().min(1).max(24),
    avatar: z.string().min(1).max(8),
  }),
  z.object({
    type: z.literal('host_control'),
    code: z.string().min(4).max(8),
    clientId: z.string().min(4).max(48),
    action: z.enum([
      'toggle_play',
      'set_bpm',
      'toggle_crowd',
      'assign_instrument',
      'kick_participant',
      'force_drop',
      'end_session',
    ]),
    bpm: z.number().min(60).max(180).optional(),
    targetClientId: z.string().max(48).optional(),
    instrument: z
      .enum(['kick', 'snare', 'hihat', 'clap', 'perc', 'bass', 'piano', 'synth'])
      .nullable()
      .optional(),
  }),
  z.object({
    type: z.literal('guest_hype'),
    code: z.string().min(4).max(8),
    clientId: z.string().min(4).max(48),
    amount: z.number().min(1).max(20).default(8),
  }),
  z.object({
    type: z.literal('guest_vote_mood'),
    code: z.string().min(4).max(8),
    clientId: z.string().min(4).max(48),
    mood: z.enum(['Desi Fusion', 'Cyberpunk', 'Lo-Fi', 'EDM']),
  }),
  z.object({
    type: z.literal('guest_reaction'),
    code: z.string().min(4).max(8),
    clientId: z.string().min(4).max(48),
    emoji: z.enum(['🔥', '⚡', '🎧', '💥', '🥁', '✨']),
  }),
  z.object({
    type: z.literal('guest_pattern_hit'),
    code: z.string().min(4).max(8),
    clientId: z.string().min(4).max(48),
    instrument: z.enum(['kick', 'snare', 'hihat', 'clap', 'perc', 'bass', 'piano', 'synth']),
    step: z.number().int().min(0).max(15),
  }),
]);

// Periodic energy decay + stale room pruning
setInterval(() => {
  const now = Date.now();
  for (const [code, runtime] of rooms.entries()) {
    if (runtime.clients.size === 0 && now - runtime.state.updatedAt > 3600_000) {
      rooms.delete(code);
      continue;
    }
    if (runtime.state.energy > 0 && now > runtime.state.dropCooldownUntil) {
      const nextEnergy = Math.max(0, Number((runtime.state.energy - 2.5).toFixed(1)));
      if (nextEnergy !== runtime.state.energy) {
        runtime.state.energy = nextEnergy;
        runtime.state.version += 1;
        runtime.state.updatedAt = now;
        broadcastRoom(runtime);
      }
    }
  }
}, 2000);

async function startServer(): Promise<void> {
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws/party' });

  wss.on('connection', (ws) => {
    let attachedRoomCode: string | null = null;
    let attachedClientId: string | null = null;

    ws.on('message', (raw) => {
      let parsedJson: unknown;
      try {
        parsedJson = JSON.parse(raw.toString());
      } catch {
        ws.send(JSON.stringify({ type: 'error', message: 'Malformed JSON' }));
        return;
      }

      const parsed = WsInboundSchema.safeParse(parsedJson);
      if (!parsed.success) {
        ws.send(JSON.stringify({ type: 'error', message: 'Invalid command payload' }));
        return;
      }

      const msg = parsed.data;
      const now = Date.now();

      if (msg.type === 'create_room') {
        const code = createRoomCode();
        const initialState: PartyRoomState = {
          code,
          hostId: msg.clientId,
          version: 1,
          bpm: msg.bpm,
          isPlaying: true,
          crowdEnabled: true,
          energy: 18,
          dropCount: 0,
          dropCooldownUntil: 0,
          activeDropAtBar: null,
          pendingMoodVote: true,
          moodVotes: { 'Desi Fusion': 0, Cyberpunk: 0, 'Lo-Fi': 0, EDM: 0 },
          participants: [
            {
              id: msg.clientId,
              name: msg.name.trim(),
              avatar: msg.avatar,
              role: 'host',
              assignedInstrument: null,
              lastActiveAt: now,
            },
          ],
          reactions: [],
          sharedPatternHits: [],
          updatedAt: now,
        };
        const runtime: RoomRuntime = {
          state: initialState,
          clients: new Map([[msg.clientId, ws]]),
          lastHypeByClient: new Map(),
          lastReactionByClient: new Map(),
        };
        rooms.set(code, runtime);
        attachedRoomCode = code;
        attachedClientId = msg.clientId;
        broadcastRoom(runtime);
        return;
      }

      const code = msg.code.toUpperCase();
      const runtime = rooms.get(code);
      if (!runtime) {
        ws.send(JSON.stringify({ type: 'error', message: `Room ${code} not found` }));
        return;
      }

      if (msg.type === 'join_room') {
        attachedRoomCode = code;
        attachedClientId = msg.clientId;
        runtime.clients.set(msg.clientId, ws);
        const existing = runtime.state.participants.find((p) => p.id === msg.clientId);
        if (existing) {
          existing.name = msg.name.trim();
          existing.avatar = msg.avatar;
          existing.lastActiveAt = now;
        } else if (runtime.state.participants.length < 40) {
          runtime.state.participants.push({
            id: msg.clientId,
            name: msg.name.trim(),
            avatar: msg.avatar,
            role: 'guest',
            assignedInstrument: null,
            lastActiveAt: now,
          });
        }
        runtime.state.version += 1;
        runtime.state.updatedAt = now;
        broadcastRoom(runtime);
        return;
      }

      if (msg.type === 'host_control') {
        if (msg.clientId !== runtime.state.hostId) {
          ws.send(JSON.stringify({ type: 'error', message: 'Host permissions required' }));
          return;
        }
        switch (msg.action) {
          case 'toggle_play':
            runtime.state.isPlaying = !runtime.state.isPlaying;
            break;
          case 'set_bpm':
            if (typeof msg.bpm === 'number') {
              runtime.state.bpm = Math.max(60, Math.min(180, Math.round(msg.bpm)));
            }
            break;
          case 'toggle_crowd':
            runtime.state.crowdEnabled = !runtime.state.crowdEnabled;
            break;
          case 'assign_instrument':
            if (msg.targetClientId) {
              const target = runtime.state.participants.find((p) => p.id === msg.targetClientId);
              if (target) {
                target.assignedInstrument = (msg.instrument as InstrumentId | null) ?? null;
              }
            }
            break;
          case 'kick_participant':
            if (msg.targetClientId && msg.targetClientId !== runtime.state.hostId) {
              runtime.state.participants = runtime.state.participants.filter(
                (p) => p.id !== msg.targetClientId
              );
              const kickedWs = runtime.clients.get(msg.targetClientId);
              kickedWs?.send(JSON.stringify({ type: 'kicked', message: 'Removed by room host' }));
              kickedWs?.close();
              runtime.clients.delete(msg.targetClientId);
            }
            break;
          case 'force_drop':
            runtime.state.energy = 100;
            runtime.state.dropCount += 1;
            runtime.state.dropCooldownUntil = now + 10000;
            runtime.state.activeDropAtBar = now;
            setTimeout(() => {
              if (rooms.has(code)) {
                runtime.state.energy = 0;
                runtime.state.activeDropAtBar = null;
                runtime.state.version += 1;
                broadcastRoom(runtime);
              }
            }, 1800);
            break;
          case 'end_session':
            for (const clientWs of runtime.clients.values()) {
              clientWs.send(JSON.stringify({ type: 'session_ended', message: 'Host ended the party' }));
            }
            rooms.delete(code);
            return;
        }
        runtime.state.version += 1;
        runtime.state.updatedAt = now;
        broadcastRoom(runtime);
        return;
      }

      if (msg.type === 'guest_hype') {
        if (!runtime.state.crowdEnabled) return;
        const last = runtime.lastHypeByClient.get(msg.clientId) ?? 0;
        if (now - last < 400 || now < runtime.state.dropCooldownUntil) return;
        runtime.lastHypeByClient.set(msg.clientId, now);

        const nextEnergy = Math.min(100, runtime.state.energy + msg.amount);
        runtime.state.energy = nextEnergy;
        if (nextEnergy >= 100) {
          runtime.state.dropCount += 1;
          runtime.state.dropCooldownUntil = now + 12000;
          runtime.state.activeDropAtBar = now;
          setTimeout(() => {
            if (rooms.has(code)) {
              runtime.state.energy = 0;
              runtime.state.activeDropAtBar = null;
              runtime.state.version += 1;
              broadcastRoom(runtime);
            }
          }, 2200);
        }
        runtime.state.version += 1;
        runtime.state.updatedAt = now;
        broadcastRoom(runtime);
        return;
      }

      if (msg.type === 'guest_vote_mood') {
        runtime.state.moodVotes[msg.mood] = (runtime.state.moodVotes[msg.mood] ?? 0) + 1;
        runtime.state.version += 1;
        runtime.state.updatedAt = now;
        broadcastRoom(runtime);
        return;
      }

      if (msg.type === 'guest_reaction') {
        const last = runtime.lastReactionByClient.get(msg.clientId) ?? 0;
        if (now - last < 600) return;
        runtime.lastReactionByClient.set(msg.clientId, now);
        const sender =
          runtime.state.participants.find((p) => p.id === msg.clientId)?.name ?? 'Guest';
        runtime.state.reactions = [
          ...runtime.state.reactions.slice(-11),
          {
            id: `rx_${now}_${Math.random().toString(36).slice(2, 6)}`,
            senderName: sender,
            emoji: msg.emoji,
            createdAt: now,
          },
        ];
        runtime.state.version += 1;
        runtime.state.updatedAt = now;
        broadcastRoom(runtime);
        return;
      }

      if (msg.type === 'guest_pattern_hit') {
        if (!runtime.state.crowdEnabled) return;
        const sender = runtime.state.participants.find((p) => p.id === msg.clientId);
        if (!sender) return;
        if (
          sender.role !== 'host' &&
          sender.assignedInstrument &&
          sender.assignedInstrument !== msg.instrument
        ) {
          return;
        }
        runtime.state.sharedPatternHits = [
          ...runtime.state.sharedPatternHits.slice(-15),
          { instrument: msg.instrument, step: msg.step, by: sender.name },
        ];
        runtime.state.version += 1;
        runtime.state.updatedAt = now;
        broadcastRoom(runtime);
      }
    });

    ws.on('close', () => {
      if (!attachedRoomCode || !attachedClientId) return;
      const runtime = rooms.get(attachedRoomCode);
      if (!runtime) return;
      runtime.clients.delete(attachedClientId);
      runtime.state.participants = runtime.state.participants.filter(
        (p) => p.id !== attachedClientId
      );
      runtime.state.version += 1;
      runtime.state.updatedAt = Date.now();
      broadcastRoom(runtime);
    });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.use(async (req, res, next) => {
      if (req.originalUrl.startsWith('/api') || req.originalUrl.startsWith('/ws')) {
        next();
        return;
      }
      try {
        const fs = await import('fs');
        const indexPath = path.resolve(process.cwd(), 'index.html');
        let html = fs.readFileSync(indexPath, 'utf-8');
        html = await vite.transformIndexHtml(req.originalUrl, html);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (e) {
        next(e);
      }
    });
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`VibeSync 360 server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start VibeSync 360 server:', err);
  process.exit(1);
});
