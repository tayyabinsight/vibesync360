import type { InstrumentId, PartyRoomState } from '../types/music';

type RoomStateListener = (state: PartyRoomState | null, mode: 'live' | 'local', notice?: string) => void;

export class PartySyncClient {
  private ws: WebSocket | null = null;
  private mode: 'live' | 'local' = 'local';
  private clientId: string;
  private listeners = new Set<RoomStateListener>();
  private currentState: PartyRoomState | null = null;
  private lastHypeAt = 0;

  constructor() {
    this.clientId = `vs_${Math.random().toString(36).slice(2, 10)}`;
  }

  public getClientId(): string {
    return this.clientId;
  }

  public getMode(): 'live' | 'local' {
    return this.mode;
  }

  public subscribe(listener: RoomStateListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(notice?: string): void {
    this.listeners.forEach((cb) => cb(this.currentState, this.mode, notice));
  }

  private connectSocket(): Promise<WebSocket> {
    return new Promise((resolve, reject) => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        resolve(this.ws);
        return;
      }
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${proto}//${window.location.host}/ws/party`;
      const socket = new WebSocket(url);

      const timeout = setTimeout(() => {
        socket.close();
        reject(new Error('Party server connection timeout'));
      }, 3000);

      socket.onopen = () => {
        clearTimeout(timeout);
        this.ws = socket;
        this.mode = 'live';
        resolve(socket);
      };

      socket.onmessage = (evt) => {
        try {
          const data = JSON.parse(evt.data as string);
          if (data.type === 'room_state') {
            this.currentState = data.state as PartyRoomState;
            this.emit();
          } else if (data.type === 'session_ended' || data.type === 'kicked') {
            this.currentState = null;
            this.emit(data.message);
          } else if (data.type === 'error') {
            this.emit(data.message);
          }
        } catch {
          // Ignore invalid messages
        }
      };

      socket.onerror = () => {
        clearTimeout(timeout);
        reject(new Error('WebSocket unavailable'));
      };

      socket.onclose = () => {
        if (this.ws === socket) {
          this.ws = null;
        }
      };
    });
  }

  public async createRoom(name: string, avatar: string, bpm: number): Promise<void> {
    try {
      const ws = await this.connectSocket();
      ws.send(
        JSON.stringify({
          type: 'create_room',
          clientId: this.clientId,
          name,
          avatar,
          bpm,
        })
      );
    } catch {
      // Explicit Local Party Mode fallback (never fakes external guests)
      this.mode = 'local';
      const code = 'LOCAL1';
      this.currentState = {
        code,
        hostId: this.clientId,
        version: 1,
        bpm,
        isPlaying: true,
        crowdEnabled: true,
        energy: 25,
        dropCount: 0,
        dropCooldownUntil: 0,
        activeDropAtBar: null,
        pendingMoodVote: true,
        moodVotes: { 'Desi Fusion': 0, Cyberpunk: 0, 'Lo-Fi': 0, EDM: 0 },
        participants: [
          {
            id: this.clientId,
            name,
            avatar,
            role: 'host',
            assignedInstrument: null,
            lastActiveAt: Date.now(),
          },
        ],
        reactions: [],
        sharedPatternHits: [],
        updatedAt: Date.now(),
      };
      this.emit('Local Party Mode active (multiplayer server unreachable).');
    }
  }

  public async joinRoom(code: string, name: string, avatar: string): Promise<void> {
    try {
      const ws = await this.connectSocket();
      ws.send(
        JSON.stringify({
          type: 'join_room',
          code: code.trim().toUpperCase(),
          clientId: this.clientId,
          name,
          avatar,
        })
      );
    } catch {
      this.emit('Multiplayer server unreachable. Start a Local Party Room instead.');
    }
  }

  public sendHostControl(
    action:
      | 'toggle_play'
      | 'set_bpm'
      | 'toggle_crowd'
      | 'assign_instrument'
      | 'kick_participant'
      | 'force_drop'
      | 'end_session',
    payload?: {
      bpm?: number;
      targetClientId?: string;
      instrument?: InstrumentId | null;
    }
  ): void {
    if (!this.currentState) return;
    if (this.mode === 'live' && this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(
        JSON.stringify({
          type: 'host_control',
          code: this.currentState.code,
          clientId: this.clientId,
          action,
          ...payload,
        })
      );
      return;
    }

    // Local mode handling
    const now = Date.now();
    if (action === 'end_session') {
      this.currentState = null;
      this.emit('Local party session ended.');
      return;
    }
    if (action === 'toggle_play') {
      this.currentState.isPlaying = !this.currentState.isPlaying;
    } else if (action === 'set_bpm' && payload?.bpm) {
      this.currentState.bpm = payload.bpm;
    } else if (action === 'toggle_crowd') {
      this.currentState.crowdEnabled = !this.currentState.crowdEnabled;
    } else if (action === 'force_drop') {
      this.currentState.energy = 100;
      this.currentState.dropCount += 1;
      this.currentState.activeDropAtBar = now;
      setTimeout(() => {
        if (this.currentState) {
          this.currentState = { ...this.currentState, energy: 0, activeDropAtBar: null };
          this.emit();
        }
      }, 2000);
    }
    this.currentState = { ...this.currentState, version: this.currentState.version + 1 };
    this.emit();
  }

  public sendHype(amount = 10): void {
    if (!this.currentState) return;
    const now = Date.now();
    if (now - this.lastHypeAt < 400) return;
    this.lastHypeAt = now;

    if (this.mode === 'live' && this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(
        JSON.stringify({
          type: 'guest_hype',
          code: this.currentState.code,
          clientId: this.clientId,
          amount,
        })
      );
      return;
    }

    if (now < this.currentState.dropCooldownUntil) return;
    const nextEnergy = Math.min(100, this.currentState.energy + amount);
    const triggered = nextEnergy >= 100;
    this.currentState = {
      ...this.currentState,
      energy: nextEnergy,
      dropCount: triggered ? this.currentState.dropCount + 1 : this.currentState.dropCount,
      dropCooldownUntil: triggered ? now + 10000 : this.currentState.dropCooldownUntil,
      activeDropAtBar: triggered ? now : null,
      version: this.currentState.version + 1,
    };
    this.emit();
    if (triggered) {
      setTimeout(() => {
        if (this.currentState) {
          this.currentState = { ...this.currentState, energy: 0, activeDropAtBar: null };
          this.emit();
        }
      }, 2000);
    }
  }

  public sendMoodVote(mood: 'Desi Fusion' | 'Cyberpunk' | 'Lo-Fi' | 'EDM'): void {
    if (!this.currentState) return;
    if (this.mode === 'live' && this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(
        JSON.stringify({
          type: 'guest_vote_mood',
          code: this.currentState.code,
          clientId: this.clientId,
          mood,
        })
      );
      return;
    }
    this.currentState = {
      ...this.currentState,
      moodVotes: {
        ...this.currentState.moodVotes,
        [mood]: (this.currentState.moodVotes[mood] ?? 0) + 1,
      },
      version: this.currentState.version + 1,
    };
    this.emit();
  }

  public sendReaction(emoji: '🔥' | '⚡' | '🎧' | '💥' | '🥁' | '✨'): void {
    if (!this.currentState) return;
    if (this.mode === 'live' && this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(
        JSON.stringify({
          type: 'guest_reaction',
          code: this.currentState.code,
          clientId: this.clientId,
          emoji,
        })
      );
      return;
    }
    this.currentState = {
      ...this.currentState,
      reactions: [
        ...this.currentState.reactions.slice(-9),
        { id: `rx_${Date.now()}`, senderName: 'Host', emoji, createdAt: Date.now() },
      ],
    };
    this.emit();
  }

  public sendPatternHit(instrument: InstrumentId, step: number): void {
    if (!this.currentState) return;
    if (this.mode === 'live' && this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(
        JSON.stringify({
          type: 'guest_pattern_hit',
          code: this.currentState.code,
          clientId: this.clientId,
          instrument,
          step,
        })
      );
    }
  }

  public disconnect(): void {
    this.ws?.close();
    this.ws = null;
    this.currentState = null;
    this.emit();
  }
}

export const partyClient = new PartySyncClient();
