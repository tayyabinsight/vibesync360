import React, { useState } from 'react';
import { LibrarySidebar } from './LibrarySidebar';
import { StepSequencer } from '../sequencer/StepSequencer';
import { PerformanceLaunchpad } from '../launchpad/PerformanceLaunchpad';
import { AiVibeArchitectPanel } from '../ai/AiVibeArchitectPanel';
import { MasterMixerPanel } from '../mixer/MasterMixerPanel';

type MobileStudioTab = 'sequencer' | 'launchpad' | 'ai-mixer' | 'library';

export const StudioWorkspace: React.FC = () => {
  const [mobileTab, setMobileTab] = useState<MobileStudioTab>('sequencer');

  return (
    <div className="flex-1 flex flex-col gap-3 p-3 sm:p-4 max-w-[1600px] w-full mx-auto">
      {/* Mobile / Tablet Panel Tabs (<lg) */}
      <div className="flex lg:hidden items-center gap-1 p-1 rounded-xl bg-[#141522] border border-white/10 overflow-x-auto">
        {(
          [
            { id: 'sequencer', label: 'Sequencer' },
            { id: 'launchpad', label: 'Launchpad' },
            { id: 'ai-mixer', label: 'AI & Mixer' },
            { id: 'library', label: 'Presets' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setMobileTab(tab.id)}
            className={`flex-1 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap ${
              mobileTab === tab.id
                ? 'bg-[#8B5CF6] text-white'
                : 'text-[#9495A8] hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Desktop 3-Column Workstation Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr_300px] gap-4 items-start">
        {/* Left: Sound Packs & Genre Presets */}
        <div className={`${mobileTab === 'library' ? 'block' : 'hidden'} lg:block lg:sticky lg:top-4 lg:max-h-[calc(100vh-5.5rem)]`}>
          <LibrarySidebar />
        </div>

        {/* Center: Step Sequencer + 4x4 Launchpad */}
        <div className="flex flex-col gap-4 min-w-0">
          <div className={`${mobileTab === 'sequencer' ? 'block' : 'hidden'} lg:block`}>
            <StepSequencer />
          </div>
          <div className={`${mobileTab === 'launchpad' ? 'block' : 'hidden'} lg:block`}>
            <PerformanceLaunchpad />
          </div>
        </div>

        {/* Right: AI Vibe Architect + Crowd Energy + Master Mixer */}
        <div className={`${mobileTab === 'ai-mixer' ? 'flex' : 'hidden'} lg:flex flex-col gap-4`}>
          <AiVibeArchitectPanel />
          <MasterMixerPanel />
        </div>
      </div>
    </div>
  );
};
