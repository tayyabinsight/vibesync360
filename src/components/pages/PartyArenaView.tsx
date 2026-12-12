import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Users,
  Crown,
  Flame,
  Zap,
  Shield,
  Copy,
  Power,
  Play,
  Pause,
  Sparkles,
} from 'lucide-react';
import { partyClient } from '../../services/partyClient';
import { useVibeStore } from '../../stores/useVibeStore';
import { audioEngine } from '../../audio/engine/VibeAudioEngine';
import { INSTRUMENT_ORDER, InstrumentId } from '../../types/music';

const AVATARS = ['🎧', '🎹', '🥁', '⚡', '🌟', '🔥'];
const REACTIONS: Array<'🔥' | '⚡' | '🎧' | '💥' | '🥁' | '✨'> = [
  '🔥',
  '⚡',
  '🎧',
  '💥',
  '🥁',
  '✨',
];
const MOODS: Array<'Desi Fusion' | 'Cyberpunk' | 'Lo-Fi' | 'EDM'> = [
  'Desi Fusion',
  'Cyberpunk',
  'Lo-Fi',
  'EDM',
];

export const PartyArenaView: React.FC = () => {
  const project = useVibeStore((s) => s.project);
  const partyRoom = useVibeStore((s) => s.partyRoom);
  const partyMode = useVibeStore((s) => s.partyMode);
  const setPartyState = useVibeStore((s) => s.setPartyState);
  const setBpm = useVibeStore((s) => s.setBpm);
  const addToast = useVibeStore((s) => s.addToast);

  const [displayName, setDisplayName] = useState('DevFest Guest');
  const [avatar, setAvatar] = useState('🎧');
  const [joinCodeInput, setJoinCodeInput] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return (params.get('party') ?? '').toUpperCase();
  });

  useEffect(() => {
    const unsub = partyClient.subscribe((state, mode, notice) => {
      setPartyState(state, mode);
      if (state) {
        setBpm(state.bpm);
        if (state.activeDropAtBar) {
          void audioEngine.triggerBeatDropSequence();
        }
      }
      if (notice) {
        addToast(notice, 'info');
      }
    });
    return unsub;
  }, [setPartyState, setBpm, addToast]);

  const myClientId = partyClient.getClientId();
  const isHost = partyRoom ? partyRoom.hostId === myClientId : false;
  const shareUrl = partyRoom
    ? `${window.location.origin}/?party=${partyRoom.code}`
    : '';

  const handleCopyInvite = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      addToast(`Copied room invite link (${partyRoom?.code})`, 'success');
    } catch {
      addToast(`Room Code: ${partyRoom?.code}`, 'info');
    }
  };

  if (!partyRoom) {
    return (
      <div className="flex-1 max-w-4xl w-full mx-auto p-4 sm:p-8 flex flex-col justify-center gap-6">
        <div className="space-y-2">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F8FAFC]">
            Live Party Arena
          </h1>
          <p className="text-sm text-[#9495A8]">
            Host a synchronized lounge session with QR joining and crowd-powered Beat Drops, or jump into an existing room.
          </p>
        </div>

        <div className="rounded-2xl bg-[#141522] border border-white/10 p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="party-name" className="block text-xs font-medium text-[#9495A8]">
                Display Name
              </label>
              <input
                id="party-name"
                type="text"
                maxLength={24}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080910] border border-white/10 text-sm text-[#F8FAFC]"
              />
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-[#9495A8]">Avatar</span>
              <div className="flex items-center gap-2">
                {AVATARS.map((av) => (
                  <button
                    key={av}
                    type="button"
                    onClick={() => setAvatar(av)}
                    className={`w-10 h-10 rounded-xl text-lg flex items-center justify-center border transition-colors ${
                      avatar === av
                        ? 'bg-[#8B5CF6]/25 border-[#8B5CF6]'
                        : 'bg-[#080910] border-white/10 hover:border-white/25'
                    }`}
                  >
                    {av}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-white/10">
            <div className="p-4 rounded-xl bg-[#080910] border border-white/10 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#F8FAFC]">
                <Crown className="w-4 h-4 text-[#B6FF00]" />
                Host a Party Room
              </div>
              <p className="text-xs text-[#9495A8]">
                Generates a unique 6-character code & scannable QR invite. Audio runs on the host rig while guests control energy & votes.
              </p>
              <button
                type="button"
                onClick={() =>
                  void partyClient.createRoom(displayName.trim() || 'Host DJ', avatar, project.bpm)
                }
                className="w-full py-2.5 px-4 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-xs font-semibold transition-colors"
              >
                Create Party Room
              </button>
            </div>

            <div className="p-4 rounded-xl bg-[#080910] border border-white/10 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#F8FAFC]">
                <Users className="w-4 h-4 text-[#00E5FF]" />
                Join Existing Room
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  aria-label="Room Code"
                  maxLength={8}
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                  placeholder="Enter 6-char code"
                  className="flex-1 px-3 py-2 rounded-xl bg-[#141522] border border-white/10 font-mono text-sm uppercase tracking-widest text-[#00E5FF]"
                />
                <button
                  type="button"
                  disabled={!joinCodeInput.trim()}
                  onClick={() =>
                    void partyClient.joinRoom(
                      joinCodeInput,
                      displayName.trim() || 'Guest',
                      avatar
                    )
                  }
                  className="px-4 py-2 rounded-xl bg-[#00E5FF] hover:bg-[#00C4DB] disabled:opacity-40 text-[#080910] text-xs font-bold"
                >
                  Join
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 space-y-5">
      {/* Room Header */}
      <div className="rounded-2xl bg-[#141522] border border-white/10 p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5 text-xs">
            <span className="font-mono font-bold text-[#00E5FF]">
              ROOM {partyRoom.code}
            </span>
            <span className="text-[#9495A8]">·</span>
            <span className={partyMode === 'live' ? 'text-[#B6FF00]' : 'text-amber-300'}>
              {partyMode === 'live' ? 'Live WebSocket Sync' : 'Local Party Mode (Offline Fallback)'}
            </span>
            <span className="text-[#9495A8]">·</span>
            <span className="text-[#9495A8] tabular-nums">
              {partyRoom.participants.length} connected
            </span>
          </div>
          <h1 className="font-display text-xl font-bold text-[#F8FAFC]">
            {isHost ? 'Host Control Deck' : 'Guest Lounge Controller'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleCopyInvite()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1C1D2A] hover:bg-[#25273A] text-xs font-medium text-[#F8FAFC]"
          >
            <Copy className="w-3.5 h-3.5 text-[#00E5FF]" />
            Copy Invite Link
          </button>
          {isHost ? (
            <button
              type="button"
              onClick={() => partyClient.sendHostControl('end_session')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#FF2D95] hover:bg-[#E11D74] text-xs font-semibold text-white"
            >
              <Power className="w-3.5 h-3.5" />
              End Session
            </button>
          ) : (
            <button
              type="button"
              onClick={() => partyClient.disconnect()}
              className="px-3 py-2 rounded-lg bg-[#1C1D2A] text-xs font-medium text-[#9495A8] hover:text-white"
            >
              Leave Room
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left: QR Code & Host Moderation */}
        <section className="rounded-2xl bg-[#141522] border border-white/10 p-5 space-y-5">
          <div className="flex flex-col items-center gap-3 p-4 rounded-xl bg-white text-[#080910]">
            <QRCodeSVG value={shareUrl} size={148} />
            <div className="text-center">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                Scan to Join VibeSync Party
              </div>
              <div className="font-mono text-lg font-extrabold tracking-widest">
                {partyRoom.code}
              </div>
            </div>
          </div>

          {isHost && (
            <div className="space-y-3 pt-2 border-t border-white/10">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#F8FAFC]">
                <Shield className="w-4 h-4 text-[#8B5CF6]" />
                Host Controls
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => partyClient.sendHostControl('toggle_play')}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#1C1D2A] hover:bg-[#26283B] text-xs font-medium text-[#F8FAFC]"
                >
                  {partyRoom.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {partyRoom.isPlaying ? 'Pause' : 'Resume'}
                </button>
                <button
                  type="button"
                  onClick={() => partyClient.sendHostControl('toggle_crowd')}
                  className={`flex-1 py-2 rounded-lg text-xs font-medium ${
                    partyRoom.crowdEnabled
                      ? 'bg-[#B6FF00]/20 text-[#B6FF00] border border-[#B6FF00]/40'
                      : 'bg-[#1C1D2A] text-[#9495A8]'
                  }`}
                >
                  Crowd: {partyRoom.crowdEnabled ? 'Enabled' : 'Locked'}
                </button>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-[#9495A8]">Room BPM</span>
                <input
                  type="range"
                  aria-label="Party Room BPM"
                  min={60}
                  max={180}
                  value={partyRoom.bpm}
                  onChange={(e) =>
                    partyClient.sendHostControl('set_bpm', { bpm: Number(e.target.value) })
                  }
                  className="flex-1 vibe-slider"
                />
                <span className="font-mono tabular-nums text-[#00E5FF]">{partyRoom.bpm}</span>
              </div>
            </div>
          )}

          {/* Participants List */}
          <div className="space-y-2 pt-2 border-t border-white/10">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#9495A8]">
              Live Participants ({partyRoom.participants.length})
            </h2>
            <div className="space-y-2 max-h-56 overflow-y-auto">
              {partyRoom.participants.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[#080910] border border-white/10 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-base">{p.avatar}</span>
                    <span className="font-medium text-[#F8FAFC] truncate">{p.name}</span>
                    {p.role === 'host' && (
                      <span className="text-[10px] font-mono text-[#B6FF00]">HOST</span>
                    )}
                  </div>
                  {isHost && p.role !== 'host' && (
                    <div className="flex items-center gap-1.5">
                      <select
                        aria-label={`Assign instrument to ${p.name}`}
                        value={p.assignedInstrument ?? ''}
                        onChange={(e) =>
                          partyClient.sendHostControl('assign_instrument', {
                            targetClientId: p.id,
                            instrument: (e.target.value || null) as InstrumentId | null,
                          })
                        }
                        className="px-1.5 py-0.5 rounded bg-[#141522] border border-white/10 text-[10px] text-[#F8FAFC]"
                      >
                        <option value="">All</option>
                        {INSTRUMENT_ORDER.map((inst) => (
                          <option key={inst} value={inst}>
                            {inst}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          partyClient.sendHostControl('kick_participant', {
                            targetClientId: p.id,
                          })
                        }
                        className="text-[10px] text-[#FF2D95] hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Center: Signature Shared Crowd Energy System */}
        <section className="rounded-2xl bg-[#141522] border border-white/10 p-5 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#F8FAFC] flex items-center gap-2">
                <Flame className="w-5 h-5 text-[#FF2D95]" />
                Shared Crowd Energy
              </h2>
              <span className="font-mono tabular-nums text-lg font-extrabold text-[#00E5FF]">
                {Math.round(partyRoom.energy)}%
              </span>
            </div>

            <div className="h-6 rounded-full bg-[#080910] border border-white/15 overflow-hidden p-1">
              <div
                className="h-full rounded-full transition-all duration-150"
                style={{
                  width: `${Math.min(100, Math.round(partyRoom.energy))}%`,
                  background: 'linear-gradient(90deg, #8B5CF6, #FF2D95, #B6FF00)',
                }}
              />
            </div>

            {partyRoom.activeDropAtBar && (
              <div
                role="status"
                className="p-3 rounded-xl bg-[#B6FF00] text-[#080910] text-center font-display text-sm font-extrabold tracking-wider"
              >
                BEAT DROP UNLOCKED!
              </div>
            )}

            <div className="text-xs text-[#9495A8] tabular-nums">
              Drops Triggered This Session: <strong className="text-[#F8FAFC]">{partyRoom.dropCount}</strong>
            </div>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              disabled={!partyRoom.crowdEnabled}
              onClick={() => partyClient.sendHype(12)}
              className="w-full py-4 px-5 rounded-xl bg-[#FF2D95] hover:bg-[#E11D74] disabled:opacity-40 text-white font-display text-base font-bold shadow-lg shadow-[#FF2D95]/25 transition-transform active:scale-95 flex items-center justify-center gap-2"
            >
              <Flame className="w-5 h-5" />
              SEND HYPE (+12 ENERGY)
            </button>

            {isHost && (
              <button
                type="button"
                onClick={() => partyClient.sendHostControl('force_drop')}
                className="w-full py-2.5 px-4 rounded-xl bg-[#1C1D2A] hover:bg-[#26283B] border border-white/15 text-[#00E5FF] text-xs font-semibold flex items-center justify-center gap-2"
              >
                <Zap className="w-4 h-4" />
                Host Override: Trigger Drop Now
              </button>
            )}
          </div>

          {/* Visual Reactions */}
          <div className="space-y-2 pt-3 border-t border-white/10">
            <div className="text-xs font-medium text-[#9495A8]">Crowd Reactions</div>
            <div className="flex flex-wrap gap-2">
              {REACTIONS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => partyClient.sendReaction(emoji)}
                  className="px-3 py-1.5 rounded-lg bg-[#080910] hover:bg-[#1C1D2A] border border-white/10 text-base transition-transform active:scale-90"
                >
                  {emoji}
                </button>
              ))}
            </div>
            <div className="min-h-[34px] flex flex-wrap gap-2 pt-1">
              {partyRoom.reactions.slice(-6).map((rx) => (
                <span
                  key={rx.id}
                  className="text-xs text-[#F8FAFC] bg-[#080910] px-2 py-1 rounded border border-white/10"
                >
                  {rx.emoji} {rx.senderName}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Right: Mood Voting & Guest Pad Contribution */}
        <section className="rounded-2xl bg-[#141522] border border-white/10 p-5 space-y-5">
          <div className="space-y-3">
            <h2 className="font-display text-sm font-semibold text-[#F8FAFC] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#00E5FF]" />
              Vote Next Musical Mood
            </h2>
            <div className="space-y-2">
              {MOODS.map((mood) => {
                const votes = partyRoom.moodVotes[mood] ?? 0;
                const total = Object.values(partyRoom.moodVotes).reduce((a, b) => a + b, 0) || 1;
                const pct = Math.round((votes / total) * 100);
                return (
                  <button
                    key={mood}
                    type="button"
                    onClick={() => partyClient.sendMoodVote(mood)}
                    className="w-full text-left p-3 rounded-xl bg-[#080910] hover:bg-[#1C1D2A] border border-white/10 space-y-1.5 transition-colors"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#F8FAFC]">{mood}</span>
                      <span className="font-mono tabular-nums text-[#00E5FF]">
                        {votes} votes ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#141522] overflow-hidden">
                      <div
                        className="h-full bg-[#8B5CF6] rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-white/10">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9495A8]">
              Trigger Crowd Instrument Hit
            </h3>
            <div className="grid grid-cols-4 gap-1.5">
              {(['kick', 'clap', 'perc', 'synth'] as InstrumentId[]).map((inst) => (
                <button
                  key={inst}
                  type="button"
                  disabled={!partyRoom.crowdEnabled}
                  onClick={() => {
                    void audioEngine.triggerInstrumentOneShot(inst, 0.9);
                    partyClient.sendPatternHit(inst, 0);
                  }}
                  className="py-2.5 rounded-lg bg-[#080910] hover:bg-[#8B5CF6] disabled:opacity-40 border border-white/10 text-xs font-semibold text-[#F8FAFC] capitalize transition-colors"
                >
                  {inst}
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
