/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { useVibeStore } from './stores/useVibeStore';
import { audioEngine } from './audio/engine/VibeAudioEngine';
import { LandingPage } from './components/pages/LandingPage';
import { TopToolbar } from './components/studio/TopToolbar';
import { StudioWorkspace } from './components/studio/StudioWorkspace';
import { DjArenaView } from './components/pages/DjArenaView';
import { PartyArenaView } from './components/pages/PartyArenaView';
import { AirDjView } from './components/pages/AirDjView';
import { VisualizerStageView } from './components/visualizer/VisualizerStageView';
import { RhythmBattleView } from './components/pages/RhythmBattleView';
import { CommandPalette } from './components/ui/CommandPalette';
import { ProjectManagerModal } from './components/ui/ProjectManagerModal';
import { ToastContainer } from './components/ui/ToastContainer';

export default function App() {
  const activeView = useVibeStore((s) => s.activeView);
  const project = useVibeStore((s) => s.project);
  const reducedMotion = useVibeStore((s) => s.reducedMotion);
  const setCurrentStep = useVibeStore((s) => s.setCurrentStep);
  const togglePlay = useVibeStore((s) => s.togglePlay);
  const undo = useVibeStore((s) => s.undo);
  const redo = useVibeStore((s) => s.redo);
  const hydrateInitialState = useVibeStore((s) => s.hydrateInitialState);

  const [projectsOpen, setProjectsOpen] = useState(false);

  useEffect(() => {
    void hydrateInitialState();
    audioEngine.syncProject(project);
    const unsubStep = audioEngine.subscribeStep((step) => {
      setCurrentStep(step);
    });
    return () => {
      unsubStep();
    };
  }, []);

  useEffect(() => {
    document.body.dataset.state = activeView;
  }, [activeView]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if (
        (e.ctrlKey || e.metaKey) &&
        (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))
      ) {
        e.preventDefault();
        redo();
      } else if (e.code === 'Space' && activeView === 'studio') {
        e.preventDefault();
        void togglePlay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeView, togglePlay, undo, redo]);

  return (
    <MotionConfig reducedMotion={reducedMotion ? 'always' : 'user'}>
      <div
        className={`min-h-screen bg-[#080910] text-[#F8FAFC] flex flex-col ${
          reducedMotion ? 'reduced-motion' : ''
        }`}
      >
        {activeView === 'landing' ? (
          <LandingPage />
        ) : (
          <>
            <TopToolbar onOpenProjects={() => setProjectsOpen(true)} />
            <main className="flex-1 flex flex-col">
              {activeView === 'studio' && <StudioWorkspace />}
              {activeView === 'dj' && <DjArenaView />}
              {activeView === 'party' && <PartyArenaView />}
              {activeView === 'air-dj' && <AirDjView />}
              {activeView === 'visualizer' && <VisualizerStageView />}
              {activeView === 'battle' && <RhythmBattleView />}
            </main>
          </>
        )}

        <CommandPalette />
        <ProjectManagerModal open={projectsOpen} onClose={() => setProjectsOpen(false)} />
        <ToastContainer />
      </div>
    </MotionConfig>
  );
}
