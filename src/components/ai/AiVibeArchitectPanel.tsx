import React, { useState } from 'react';
import {
  Sparkles,
  RefreshCw,
  Shuffle,
  Flame,
  Coffee,
  Waves,
  Scissors,
  Wand2,
  AlertTriangle,
} from 'lucide-react';
import { useVibeStore } from '../../stores/useVibeStore';
import { AiActionMode } from '../../types/music';

const SAMPLE_PROMPTS = [
  'Create a futuristic cyberpunk party beat',
  'Make a Karachi rooftop Desi Fusion vibe',
  'Create a relaxing rainy-night Lo-Fi arrangement',
  'Generate an energetic festival beat with heavy bass',
];

export const AiVibeArchitectPanel: React.FC = () => {
  const [prompt, setPrompt] = useState('Make a Karachi rooftop Desi Fusion vibe');
  const aiLoading = useVibeStore((s) => s.aiLoading);
  const aiError = useVibeStore((s) => s.aiError);
  const aiSourceLabel = useVibeStore((s) => s.aiSourceLabel);
  const aiExplanation = useVibeStore((s) => s.aiExplanation);
  const generateWithAi = useVibeStore((s) => s.generateWithAi);
  const applyLocalAiFallback = useVibeStore((s) => s.applyLocalAiFallback);

  const runAction = (mode: AiActionMode) => {
    void generateWithAi(prompt, mode);
  };

  return (
    <section className="rounded-xl bg-[#141522] border border-white/10 p-3.5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-sm font-semibold text-[#F8FAFC] flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#00E5FF]" />
          AI Vibe Architect
        </h2>
        {aiSourceLabel && (
          <span
            className={`text-[10px] font-mono px-2 py-0.5 rounded ${
              aiSourceLabel === 'gemini'
                ? 'bg-[#00E5FF]/15 text-[#00E5FF]'
                : 'bg-amber-500/15 text-amber-300'
            }`}
          >
            {aiSourceLabel === 'gemini' ? 'Gemini AI' : 'Local Preset Fallback'}
          </span>
        )}
      </div>

      <div className="space-y-2">
        <label htmlFor="ai-vibe-prompt" className="sr-only">
          Describe the musical vibe
        </label>
        <textarea
          id="ai-vibe-prompt"
          rows={2}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Describe your vibe (e.g., Karachi rooftop Desi Fusion)..."
          className="w-full px-3 py-2 rounded-lg bg-[#080910] border border-white/10 text-xs text-[#F8FAFC] placeholder-[#9495A8] resize-none focus:border-[#00E5FF] focus:outline-none"
        />

        <div className="flex flex-wrap gap-1.5">
          {SAMPLE_PROMPTS.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => setPrompt(sample)}
              className="text-left text-[10px] px-2 py-1 rounded bg-[#080910] hover:bg-[#1C1D2A] border border-white/10 text-[#9495A8] hover:text-white truncate max-w-full"
            >
              {sample}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          disabled={aiLoading}
          onClick={() => runAction('generate')}
          className="col-span-2 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#8B5CF6] hover:bg-[#7C3AED] disabled:opacity-60 text-xs font-semibold text-white transition-colors"
        >
          <Wand2 className="w-3.5 h-3.5" />
          {aiLoading ? 'Composing Arrangement...' : 'Generate Vibe'}
        </button>

        <button
          type="button"
          disabled={aiLoading}
          onClick={() => runAction('regenerate')}
          className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1C1D2A] hover:bg-[#25273A] text-[11px] font-medium text-[#F8FAFC]"
        >
          <RefreshCw className="w-3 h-3 text-[#00E5FF]" />
          Regenerate
        </button>
        <button
          type="button"
          disabled={aiLoading}
          onClick={() => runAction('surprise')}
          className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1C1D2A] hover:bg-[#25273A] text-[11px] font-medium text-[#F8FAFC]"
        >
          <Shuffle className="w-3 h-3 text-[#FF2D95]" />
          Surprise Me
        </button>
        <button
          type="button"
          disabled={aiLoading}
          onClick={() => runAction('energy_up')}
          className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1C1D2A] hover:bg-[#25273A] text-[11px] font-medium text-[#F8FAFC]"
        >
          <Flame className="w-3 h-3 text-[#B6FF00]" />
          More Energy
        </button>
        <button
          type="button"
          disabled={aiLoading}
          onClick={() => runAction('chill')}
          className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1C1D2A] hover:bg-[#25273A] text-[11px] font-medium text-[#F8FAFC]"
        >
          <Coffee className="w-3 h-3 text-[#38BDF8]" />
          Make It Chill
        </button>
        <button
          type="button"
          disabled={aiLoading}
          onClick={() => runAction('add_bass')}
          className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1C1D2A] hover:bg-[#25273A] text-[11px] font-medium text-[#F8FAFC]"
        >
          <Waves className="w-3 h-3 text-[#EC4899]" />
          Add Bass
        </button>
        <button
          type="button"
          disabled={aiLoading}
          onClick={() => runAction('simplify')}
          className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1C1D2A] hover:bg-[#25273A] text-[11px] font-medium text-[#F8FAFC]"
        >
          <Scissors className="w-3 h-3 text-[#9495A8]" />
          Simplify
        </button>
        <button
          type="button"
          disabled={aiLoading}
          onClick={() => runAction('remix')}
          className="col-span-2 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1C1D2A] hover:bg-[#25273A] text-[11px] font-medium text-[#00E5FF]"
        >
          <Sparkles className="w-3 h-3" />
          AI Remix Current Groove
        </button>
      </div>

      {aiError && (
        <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 space-y-2">
          <div className="flex items-start gap-2 text-[11px] text-amber-200">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-400" />
            <span>{aiError}</span>
          </div>
          <button
            type="button"
            onClick={() => applyLocalAiFallback(prompt, 'generate')}
            className="w-full py-1.5 rounded bg-amber-400/20 hover:bg-amber-400/30 text-[11px] font-semibold text-amber-200 transition-colors"
          >
            Use Local Preset Fallback (Offline Mode)
          </button>
        </div>
      )}

      {aiExplanation && (
        <div className="p-2.5 rounded-lg bg-[#080910] border border-white/10 text-[11px] text-[#9495A8] leading-relaxed">
          <span className="text-[#F8FAFC] font-medium">Arrangement Note: </span>
          {aiExplanation}
        </div>
      )}
    </section>
  );
};
