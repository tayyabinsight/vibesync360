import React from 'react';
import {
  Play,
  Pause,
  Square,
  Undo2,
  Redo2,
  FolderKanban,
  Maximize2,
  Users,
  Disc3,
  Hand,
  Gamepad2,
  Radio,
  Command,
  Sparkles,
  Sliders,
} from 'lucide-react';
import { useVibeStore } from '../../stores/useVibeStore';
import { VibeLogo } from '../ui/VibeLogo';
import { AppView } from '../../types/music';

interface TopToolbarProps {
  onOpenProjects: () => void;
}

export const TopToolbar: React.FC<TopToolbarProps> = ({ onOpenProjects }) => {
  const activeView = useVibeStore((s) => s.activeView);
  const project = useVibeStore((s) => s.project);
  const isPlaying = useVibeStore((s) => s.isPlaying);
  const metronomeEnabled = useVibeStore((s) => s.metronomeEnabled);
  const isRecording = useVibeStore((s) => s.isRecording);
  const undoStack = useVibeStore((s) => s.undoStack);
  const redoStack = useVibeStore((s) => s.redoStack);
  const partyRoom = useVibeStore((s) => s.partyRoom);

  const setView = useVibeStore((s) => s.setView);
  const togglePlay = useVibeStore((s) => s.togglePlay);
  const stopTransport = useVibeStore((s) => s.stopTransport);
  const toggleMetronome = useVibeStore((s) => s.toggleMetronome);
  const toggleRecording = useVibeStore((s) => s.toggleRecording);
  const setBpm = useVibeStore((s) => s.setBpm);
  const setProjectTitle = useVibeStore((s) => s.setProjectTitle);
  const undo = useVibeStore((s) => s.undo);
  const redo = useVibeStore((s) => s.redo);
  const setCommandPaletteOpen = useVibeStore((s) => s.setCommandPaletteOpen);

  const navItems: Array<{ id: AppView; label: string; icon: React.ReactNode }> = [
    { id: 'studio', label: 'Studio', icon: <Sliders className="w-3.5 h-3.5" /> },
    { id: 'dj', label: 'DJ Arena', icon: <Disc3 className="w-3.5 h-3.5" /> },
    { id: 'party', label: 'Party', icon: <Users className="w-3.5 h-3.5" /> },
    { id: 'air-dj', label: 'Air DJ', icon: <Hand className="w-3.5 h-3.5" /> },
    { id: 'visualizer', label: 'Visuals', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'battle', label: 'Battle', icon: <Gamepad2 className="w-3.5 h-3.5" /> },
  ];

  const handleFullscreen = () => {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      void document.exitFullscreen?.().catch(() => {});
    }
  };

  return (
    <header className="w-full bg-[#141522] border-b border-white/10 px-3 xl:px-4 py-2 flex flex-wrap xl:flex-nowrap items-center justify-between gap-2 xl:gap-3">
      {/* Left: Brand & Project Title */}
      <div className="flex items-center gap-2.5 min-w-0 shrink-0">
        <button
          type="button"
          onClick={() => setView('landing')}
          title="Back to Landing"
          className="hover:opacity-90 transition-opacity shrink-0"
        >
          <VibeLogo size="sm" />
        </button>
        <input
          type="text"
          aria-label="Project Name"
          value={project.title}
          onChange={(e) => setProjectTitle(e.target.value)}
          className="hidden xl:block w-36 2xl:w-48 px-2.5 py-1 rounded-md bg-[#080910] border border-white/10 text-xs font-medium text-[#F8FAFC] truncate focus:border-[#8B5CF6] focus:outline-none"
        />
      </div>

      {/* Center: Transport & BPM */}
      <div className="flex items-center gap-1.5 bg-[#080910] border border-white/10 rounded-xl px-2 py-1 shrink-0">
        <button
          type="button"
          onClick={() => void togglePlay()}
          aria-label={isPlaying ? 'Pause Transport' : 'Play Transport'}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
            isPlaying
              ? 'bg-[#B6FF00] text-[#080910]'
              : 'bg-[#8B5CF6] hover:bg-[#7C3AED] text-white'
          }`}
        >
          {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
          {isPlaying ? 'Pause' : 'Play'}
        </button>

        <button
          type="button"
          onClick={stopTransport}
          aria-label="Stop Transport"
          className="p-1.5 rounded-lg bg-[#1C1D2A] hover:bg-[#26283B] text-[#F8FAFC]"
        >
          <Square className="w-3.5 h-3.5" />
        </button>

        <div className="h-4 w-px bg-white/10 mx-0.5" />

        <div className="flex items-center gap-1.5">
          <label htmlFor="bpm-input" className="text-[11px] font-medium text-[#9495A8] hidden sm:inline">
            BPM
          </label>
          <input
            id="bpm-input"
            type="number"
            min={60}
            max={180}
            value={project.bpm}
            onChange={(e) => setBpm(Number(e.target.value))}
            className="w-12 px-1 py-0.5 rounded bg-[#141522] border border-white/10 font-mono tabular-nums text-xs text-center text-[#00E5FF]"
          />
          <input
            type="range"
            aria-label="BPM Slider"
            min={60}
            max={180}
            value={project.bpm}
            onChange={(e) => setBpm(Number(e.target.value))}
            className="hidden 2xl:block w-20 vibe-slider"
          />
        </div>

        <button
          type="button"
          onClick={toggleMetronome}
          aria-pressed={metronomeEnabled}
          title="Toggle Metronome"
          className={`hidden sm:inline-flex px-2 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap ${
            metronomeEnabled
              ? 'bg-[#00E5FF]/20 text-[#00E5FF] border border-[#00E5FF]/40'
              : 'text-[#9495A8] hover:text-white'
          }`}
        >
          Click
        </button>

        <button
          type="button"
          onClick={() => void toggleRecording()}
          aria-pressed={isRecording}
          title="Record Master Audio"
          className={`hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap ${
            isRecording
              ? 'bg-[#FF2D95] text-white'
              : 'text-[#9495A8] hover:text-white'
          }`}
        >
          <Radio className="w-3 h-3" />
          Rec
        </button>
      </div>

      {/* Mode Switcher */}
      <nav aria-label="Workspace modes" className="order-last xl:order-none w-full xl:w-auto flex items-center gap-1 bg-[#080910] p-1 rounded-xl border border-white/10 overflow-x-auto">
        {navItems.map((item) => {
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setView(item.id)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#1C1D2A] text-[#F8FAFC] border border-white/15'
                  : 'text-[#9495A8] hover:text-[#F8FAFC]'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.id === 'party' && partyRoom && (
                <span className="font-mono text-[10px] text-[#B6FF00]">
                  {partyRoom.code}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Right Utility Actions */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={undo}
          disabled={undoStack.length === 0}
          aria-label="Undo"
          title="Undo (Ctrl+Z)"
          className="p-1.5 rounded-lg bg-[#1C1D2A] hover:bg-[#25273A] disabled:opacity-40 text-[#F8FAFC]"
        >
          <Undo2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={redo}
          disabled={redoStack.length === 0}
          aria-label="Redo"
          title="Redo (Ctrl+Y)"
          className="p-1.5 rounded-lg bg-[#1C1D2A] hover:bg-[#25273A] disabled:opacity-40 text-[#F8FAFC]"
        >
          <Redo2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onOpenProjects}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1C1D2A] hover:bg-[#25273A] border border-white/10 text-xs font-medium text-[#F8FAFC] whitespace-nowrap"
        >
          <FolderKanban className="w-3.5 h-3.5 text-[#00E5FF]" />
          <span className="hidden sm:inline">Projects</span>
        </button>
        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          aria-label="Open Command Palette"
          title="Command Palette (Ctrl+K)"
          className="p-1.5 rounded-lg bg-[#1C1D2A] hover:bg-[#25273A] text-[#9495A8] hover:text-white"
        >
          <Command className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={handleFullscreen}
          aria-label="Toggle Fullscreen"
          title="Fullscreen Mode"
          className="hidden sm:inline-flex p-1.5 rounded-lg bg-[#1C1D2A] hover:bg-[#25273A] text-[#9495A8] hover:text-white"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
};
