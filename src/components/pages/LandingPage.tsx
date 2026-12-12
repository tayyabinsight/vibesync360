import React from 'react';
import {
  Play,
  Users,
  Volume2,
  Disc3,
  Sparkles,
  Hand,
  Gamepad2,
  ArrowRight,
} from 'lucide-react';
import { useVibeStore } from '../../stores/useVibeStore';
import { audioEngine } from '../../audio/engine/VibeAudioEngine';
import { VibeLogo } from '../ui/VibeLogo';
import { AudioVisualizerCanvas } from '../visualizer/AudioVisualizerCanvas';

export const LandingPage: React.FC = () => {
  const audioReady = useVibeStore((s) => s.audioReady);
  const isPlaying = useVibeStore((s) => s.isPlaying);
  const project = useVibeStore((s) => s.project);
  const reducedMotion = useVibeStore((s) => s.reducedMotion);
  const setView = useVibeStore((s) => s.setView);
  const togglePlay = useVibeStore((s) => s.togglePlay);
  const setAudioReady = useVibeStore((s) => s.setAudioReady);
  const loadPreset = useVibeStore((s) => s.loadPreset);
  const addToast = useVibeStore((s) => s.addToast);

  const handleActivateSound = async () => {
    const ok = await audioEngine.ensureStarted();
    if (ok) {
      setAudioReady(true);
      if (!isPlaying) {
        await togglePlay();
      }
      addToast('Audio engine active — playing Karachi Rooftop Desi Fusion', 'success');
    }
  };

  const handleLaunchStudio = async () => {
    const ok = await audioEngine.ensureStarted();
    if (ok) {
      setAudioReady(true);
      audioEngine.syncProject(project);
    }
    setView('studio');
  };

  const previews = [
    {
      title: 'Pro Loop Studio',
      desc: '8-track sequencer, Desi Fusion tabla/dhol & 4x4 launchpad',
      icon: <Sparkles className="w-5 h-5 text-[#8B5CF6]" />,
      action: () => void handleLaunchStudio(),
    },
    {
      title: 'Virtual DJ Arena',
      desc: 'Dual vinyl platters, 3-band EQ, filter & equal-power crossfader',
      icon: <Disc3 className="w-5 h-5 text-[#00E5FF]" />,
      action: async () => {
        await audioEngine.ensureStarted();
        setAudioReady(true);
        setView('dj');
      },
    },
    {
      title: 'Air DJ Gestures',
      desc: 'Control filter, crossfader & beat drops with hand landmarks',
      icon: <Hand className="w-5 h-5 text-[#B6FF00]" />,
      action: () => setView('air-dj'),
    },
    {
      title: 'Rhythm Battle',
      desc: 'Audio-clock synced 4-lane beat challenge with live combos',
      icon: <Gamepad2 className="w-5 h-5 text-[#FF2D95]" />,
      action: () => setView('battle'),
    },
  ];

  return (
    <div className="relative min-h-screen bg-[#080910] text-[#F8FAFC] flex flex-col overflow-hidden">
      {/* Live Audio-Reactive Ambient Canvas */}
      <div className="absolute inset-0 opacity-60 pointer-events-none">
        <AudioVisualizerCanvas
          mode="waveform-mountains"
          theme={project.visualTheme}
          intensity={isPlaying ? 1.1 : 0.45}
          reducedMotion={reducedMotion}
        />
      </div>
      <div className="absolute inset-0 bg-gradient-to-b from-[#080910]/60 via-[#080910]/45 to-[#080910] pointer-events-none" />

      {/* Top Navigation Contract (3 Zones) */}
      <header className="relative z-10 max-w-7xl w-full mx-auto px-6 py-5 flex items-center justify-between gap-8">
        <VibeLogo size="md" />
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#9495A8]">
          <button
            type="button"
            onClick={() => void handleLaunchStudio()}
            className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
          >
            Studio
          </button>
          <button
            type="button"
            onClick={() => setView('dj')}
            className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
          >
            DJ Arena
          </button>
          <button
            type="button"
            onClick={() => setView('party')}
            className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
          >
            Party Room
          </button>
          <button
            type="button"
            onClick={() => setView('visualizer')}
            className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
          >
            Visuals
          </button>
        </nav>
        <button
          type="button"
          onClick={() => void handleActivateSound()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1C1D2A] hover:bg-[#25273A] border border-white/15 text-xs font-semibold text-[#F8FAFC] whitespace-nowrap shrink-0 transition-colors"
        >
          <Volume2 className={`w-4 h-4 ${audioReady ? 'text-[#B6FF00]' : 'text-[#00E5FF]'}`} />
          {isPlaying ? 'Sound Playing' : audioReady ? 'Sound Ready' : 'Activate Sound'}
        </button>
      </header>

      {/* Main Hero */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-6 py-10 md:py-16 flex flex-col justify-between gap-12">
        <div className="max-w-3xl space-y-6">
          <div className="text-sm font-medium text-[#00E5FF] tracking-wide">
            Google DevFest Vibe Lounge · Browser Music Workstation
          </div>
          <h1
            className="font-display font-extrabold tracking-tight leading-[1.02] text-[#F8FAFC]"
            style={{ fontSize: 'clamp(2.75rem, 6.5vw, 5.25rem)', textWrap: 'balance' }}
          >
            EVERYONE IS A DJ.
          </h1>
          <p className="text-base md:text-lg text-[#9495A8] max-w-2xl leading-relaxed">
            Don&apos;t Just Feel the Vibe. Control It. Sequence Desi Fusion grooves, sculpt beats with
            Gemini AI, mix dual vinyl decks, and ignite crowd-powered Beat Drops in real time.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <button
              type="button"
              data-start="true"
              onClick={() => void handleLaunchStudio()}
              className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white font-semibold text-sm shadow-lg shadow-[#8B5CF6]/25 transition-all whitespace-nowrap shrink-0"
            >
              <Play className="w-4 h-4 fill-current" />
              Launch Studio
            </button>
            <button
              type="button"
              onClick={() => setView('party')}
              className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#141522] hover:bg-[#1C1D2A] border border-white/15 text-[#F8FAFC] font-semibold text-sm transition-colors whitespace-nowrap shrink-0"
            >
              <Users className="w-4 h-4 text-[#FF2D95]" />
              Join Party
            </button>
            <button
              type="button"
              onClick={() => {
                loadPreset('karachi-rooftop-desi');
                void handleLaunchStudio();
              }}
              className="inline-flex items-center gap-1.5 px-4 py-3 text-sm font-medium text-[#00E5FF] hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Try Desi Fusion Demo
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="text-xs text-[#9495A8]">
            Instant guest access · No sign-up required · Press Ctrl+K anytime for commands
          </div>
        </div>

        {/* Interactive Feature Previews */}
        <section aria-label="Studio capabilities" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {previews.map((item) => (
            <button
              key={item.title}
              type="button"
              onClick={() => void item.action()}
              className="group text-left p-5 rounded-xl bg-[#141522]/90 hover:bg-[#1C1D2A] border border-white/10 hover:border-[#8B5CF6]/50 transition-all"
            >
              <div className="mb-3">{item.icon}</div>
              <h2 className="font-display text-base font-semibold text-[#F8FAFC] mb-1 group-hover:text-[#00E5FF] transition-colors">
                {item.title}
              </h2>
              <p className="text-xs text-[#9495A8] leading-relaxed">{item.desc}</p>
            </button>
          ))}
        </section>
      </main>
    </div>
  );
};
