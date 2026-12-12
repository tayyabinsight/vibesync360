import React, { useState } from 'react';
import { Star, Play, Check, Music2 } from 'lucide-react';
import { useVibeStore } from '../../stores/useVibeStore';
import { GENRE_PRESETS } from '../../audio/presets/genrePresets';
import { SoundPackId } from '../../types/music';
import { audioEngine } from '../../audio/engine/VibeAudioEngine';

const SOUND_PACKS: Array<{ id: SoundPackId; name: string; desc: string }> = [
  { id: 'desi', name: 'Desi Fusion', desc: 'Tabla & Dhol punch' },
  { id: 'electronic', name: 'Club 909', desc: 'Crisp festival drums' },
  { id: 'cyber', name: 'Cyber FM', desc: 'Gritty industrial edge' },
  { id: 'lofi', name: 'Tape Lo-Fi', desc: 'Warm dusty chill' },
];

export const LibrarySidebar: React.FC = () => {
  const project = useVibeStore((s) => s.project);
  const favoritePresetIds = useVibeStore((s) => s.favoritePresetIds);
  const setSoundPack = useVibeStore((s) => s.setSoundPack);
  const loadPreset = useVibeStore((s) => s.loadPreset);
  const toggleFavoritePreset = useVibeStore((s) => s.toggleFavoritePreset);
  const togglePlay = useVibeStore((s) => s.togglePlay);
  const isPlaying = useVibeStore((s) => s.isPlaying);

  const [filterMode, setFilterMode] = useState<'all' | 'desi' | 'favorites'>('all');

  const filteredPresets = GENRE_PRESETS.filter((p) => {
    if (filterMode === 'desi') return Boolean(p.isDesiFusion);
    if (filterMode === 'favorites') return favoritePresetIds.includes(p.id);
    return true;
  });

  const handlePreviewPreset = async (presetId: string) => {
    loadPreset(presetId);
    await audioEngine.ensureStarted();
    if (!isPlaying) {
      await togglePlay();
    }
  };

  return (
    <aside className="flex flex-col gap-4 h-full overflow-y-auto pr-1">
      {/* Sound Pack Switcher */}
      <section className="rounded-xl bg-[#141522] border border-white/10 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xs font-semibold uppercase tracking-wider text-[#9495A8]">
            Sound Pack
          </h2>
          <Music2 className="w-3.5 h-3.5 text-[#8B5CF6]" />
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {SOUND_PACKS.map((pack) => {
            const active = project.soundPack === pack.id;
            return (
              <button
                key={pack.id}
                type="button"
                onClick={() => setSoundPack(pack.id)}
                className={`text-left p-2 rounded-lg border transition-colors ${
                  active
                    ? 'bg-[#8B5CF6]/20 border-[#8B5CF6] text-[#F8FAFC]'
                    : 'bg-[#080910] border-white/10 text-[#9495A8] hover:text-white'
                }`}
              >
                <div className="text-xs font-semibold truncate">{pack.name}</div>
                <div className="text-[10px] opacity-75 truncate">{pack.desc}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Genre & Desi Fusion Presets */}
      <section className="flex-1 rounded-xl bg-[#141522] border border-white/10 p-3.5 flex flex-col gap-3 min-h-[260px]">
        <div className="space-y-2">
          <h2 className="font-display text-xs font-semibold uppercase tracking-wider text-[#9495A8] whitespace-nowrap">
            Genre Presets
          </h2>
          <div className="grid grid-cols-3 gap-1 bg-[#080910] p-0.5 rounded-lg border border-white/10">
            {(['all', 'desi', 'favorites'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilterMode(tab)}
                className={`px-2 py-1 rounded text-[11px] font-medium capitalize text-center ${
                  filterMode === tab
                    ? 'bg-[#1C1D2A] text-white'
                    : 'text-[#9495A8] hover:text-white'
                }`}
              >
                {tab === 'desi' ? 'Desi' : tab}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2 overflow-y-auto flex-1">
          {filteredPresets.map((preset) => {
            const isFav = favoritePresetIds.includes(preset.id);
            const isActive = project.title === preset.name;
            return (
              <div
                key={preset.id}
                className={`p-2.5 rounded-lg border transition-colors ${
                  isActive
                    ? 'bg-[#1C1D2A] border-[#00E5FF]/50'
                    : 'bg-[#080910] border-white/5 hover:border-white/15'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#F8FAFC] truncate">
                      {preset.name}
                    </div>
                    <div className="text-[11px] text-[#9495A8] tabular-nums">
                      {preset.genre} · {preset.bpm} BPM · {preset.key} {preset.scale}
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label={`Favorite ${preset.name}`}
                    onClick={() => toggleFavoritePreset(preset.id)}
                    className={`p-1 rounded ${
                      isFav ? 'text-[#F59E0B]' : 'text-[#9495A8] hover:text-white'
                    }`}
                  >
                    <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
                  </button>
                </div>
                <p className="text-[11px] text-[#9495A8] mt-1 line-clamp-2">
                  {preset.description}
                </p>
                <div className="flex items-center gap-1.5 mt-2">
                  <button
                    type="button"
                    onClick={() => void handlePreviewPreset(preset.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#1C1D2A] hover:bg-[#8B5CF6] text-[11px] font-medium text-white transition-colors"
                  >
                    <Play className="w-3 h-3" />
                    Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => loadPreset(preset.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#141522] hover:bg-[#25273A] border border-white/10 text-[11px] font-medium text-[#F8FAFC]"
                  >
                    {isActive && <Check className="w-3 h-3 text-[#B6FF00]" />}
                    Load
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </aside>
  );
};
