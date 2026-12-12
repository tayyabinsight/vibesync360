import React, { useEffect, useMemo, useState } from 'react';
import {
  Command,
  Play,
  Square,
  Sparkles,
  Disc3,
  Users,
  Hand,
  Maximize2,
  Gamepad2,
  Zap,
  Save,
  Search,
} from 'lucide-react';
import { useVibeStore } from '../../stores/useVibeStore';
import { GENRE_PRESETS } from '../../audio/presets/genrePresets';

interface PaletteAction {
  id: string;
  label: string;
  group: string;
  icon: React.ReactNode;
  run: () => void;
}

export const CommandPalette: React.FC = () => {
  const open = useVibeStore((s) => s.commandPaletteOpen);
  const setOpen = useVibeStore((s) => s.setCommandPaletteOpen);
  const togglePlay = useVibeStore((s) => s.togglePlay);
  const stopTransport = useVibeStore((s) => s.stopTransport);
  const setView = useVibeStore((s) => s.setView);
  const loadPreset = useVibeStore((s) => s.loadPreset);
  const forceBeatDrop = useVibeStore((s) => s.forceBeatDrop);
  const saveCurrentProject = useVibeStore((s) => s.saveCurrentProject);
  const generateWithAi = useVibeStore((s) => s.generateWithAi);

  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!open);
      } else if (e.key === 'Escape' && open) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, setOpen]);

  const actions: PaletteAction[] = useMemo(
    () => [
      {
        id: 'play',
        label: 'Play / Pause Studio Transport',
        group: 'Transport',
        icon: <Play className="w-4 h-4 text-[#B6FF00]" />,
        run: () => void togglePlay(),
      },
      {
        id: 'stop',
        label: 'Stop and Reset Playhead',
        group: 'Transport',
        icon: <Square className="w-4 h-4 text-[#FF2D95]" />,
        run: () => stopTransport(),
      },
      {
        id: 'beat-drop',
        label: 'Trigger Crowd Beat Drop Now',
        group: 'Performance',
        icon: <Zap className="w-4 h-4 text-[#00E5FF]" />,
        run: () => void forceBeatDrop(),
      },
      {
        id: 'save',
        label: 'Save Current Project to Browser Library',
        group: 'Project',
        icon: <Save className="w-4 h-4 text-[#8B5CF6]" />,
        run: () => void saveCurrentProject(),
      },
      {
        id: 'ai-surprise',
        label: 'AI Vibe Architect: Surprise Me Groove',
        group: 'AI Architect',
        icon: <Sparkles className="w-4 h-4 text-[#00E5FF]" />,
        run: () => {
          setView('studio');
          void generateWithAi('Surprise DevFest crowd groove', 'surprise');
        },
      },
      {
        id: 'view-studio',
        label: 'Go to Pro Loop Studio',
        group: 'Navigation',
        icon: <Command className="w-4 h-4 text-[#8B5CF6]" />,
        run: () => setView('studio'),
      },
      {
        id: 'view-dj',
        label: 'Go to Virtual DJ Arena',
        group: 'Navigation',
        icon: <Disc3 className="w-4 h-4 text-[#00E5FF]" />,
        run: () => setView('dj'),
      },
      {
        id: 'view-party',
        label: 'Go to Live Party Arena & Crowd Energy',
        group: 'Navigation',
        icon: <Users className="w-4 h-4 text-[#FF2D95]" />,
        run: () => setView('party'),
      },
      {
        id: 'view-air-dj',
        label: 'Go to Air DJ Gesture Control',
        group: 'Navigation',
        icon: <Hand className="w-4 h-4 text-[#B6FF00]" />,
        run: () => setView('air-dj'),
      },
      {
        id: 'view-viz',
        label: 'Open Full-Screen Visual Universe',
        group: 'Navigation',
        icon: <Maximize2 className="w-4 h-4 text-[#8B5CF6]" />,
        run: () => setView('visualizer'),
      },
      {
        id: 'view-battle',
        label: 'Open Rhythm Battle Mini-Game',
        group: 'Navigation',
        icon: <Gamepad2 className="w-4 h-4 text-[#00E5FF]" />,
        run: () => setView('battle'),
      },
      ...GENRE_PRESETS.map((preset) => ({
        id: `preset-${preset.id}`,
        label: `Load Preset: ${preset.name} (${preset.bpm} BPM)`,
        group: 'Presets',
        icon: <Sparkles className="w-4 h-4 text-[#9495A8]" />,
        run: () => {
          loadPreset(preset.id);
          setView('studio');
        },
      })),
    ],
    [
      togglePlay,
      stopTransport,
      forceBeatDrop,
      saveCurrentProject,
      generateWithAi,
      setView,
      loadPreset,
    ]
  );

  const filtered = actions.filter(
    (a) =>
      a.label.toLowerCase().includes(query.toLowerCase()) ||
      a.group.toLowerCase().includes(query.toLowerCase())
  );

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-start justify-center pt-20 px-4"
      onClick={() => setOpen(false)}
    >
      <div
        role="dialog"
        aria-label="Command Palette"
        className="w-full max-w-xl rounded-2xl bg-[#141522] border border-white/15 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-white/10">
          <Search className="w-4 h-4 text-[#9495A8] shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search commands, presets, or views..."
            className="w-full bg-transparent text-sm text-[#F8FAFC] placeholder-[#9495A8] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="text-xs font-mono text-[#9495A8] hover:text-white px-2 py-1 rounded bg-[#1C1D2A]"
          >
            ESC
          </button>
        </div>
        <div className="max-h-80 overflow-y-auto divide-y divide-white/5">
          {filtered.length === 0 ? (
            <div className="p-6 text-center text-sm text-[#9495A8]">
              No matching commands found.
            </div>
          ) : (
            filtered.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  item.run();
                  setOpen(false);
                  setQuery('');
                }}
                className="w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-[#1C1D2A] transition-colors"
              >
                <span className="flex items-center gap-3 text-sm text-[#F8FAFC]">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                <span className="text-xs text-[#9495A8] shrink-0">{item.group}</span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
