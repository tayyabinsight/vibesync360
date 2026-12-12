import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Save,
  Copy,
  Trash2,
  Download,
  Upload,
  Share2,
  FolderOpen,
  FileAudio,
} from 'lucide-react';
import { useVibeStore } from '../../stores/useVibeStore';
import {
  encodeProjectToShareToken,
  sanitizeImportedProject,
} from '../../utils/musicMath';

interface ProjectManagerModalProps {
  open: boolean;
  onClose: () => void;
}

export const ProjectManagerModal: React.FC<ProjectManagerModalProps> = ({ open, onClose }) => {
  const project = useVibeStore((s) => s.project);
  const savedProjects = useVibeStore((s) => s.savedProjects);
  const lastRecordingUrl = useVibeStore((s) => s.lastRecordingUrl);
  const setProjectTitle = useVibeStore((s) => s.setProjectTitle);
  const saveCurrentProject = useVibeStore((s) => s.saveCurrentProject);
  const duplicateCurrentProject = useVibeStore((s) => s.duplicateCurrentProject);
  const loadSavedProject = useVibeStore((s) => s.loadSavedProject);
  const deleteSavedProject = useVibeStore((s) => s.deleteSavedProject);
  const importProjectObject = useVibeStore((s) => s.importProjectObject);
  const refreshSavedProjects = useVibeStore((s) => s.refreshSavedProjects);
  const addToast = useVibeStore((s) => s.addToast);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      void refreshSavedProjects();
    }
  }, [open, refreshSavedProjects]);

  if (!open) return null;

  const handleExportJson = () => {
    const json = JSON.stringify(project, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.vibesync.json`;
    a.click();
    URL.revokeObjectURL(url);
    addToast('Exported project JSON arrangement', 'success');
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 500_000) {
      addToast('File exceeds 500 KB import limit.', 'error');
      return;
    }
    const text = await file.text();
    const res = sanitizeImportedProject(text);
    if (!res.ok) {
      addToast(res.error, 'error');
      return;
    }
    importProjectObject(res.project);
    onClose();
  };

  const handleCopyShareLink = async () => {
    const token = encodeProjectToShareToken(project);
    const url = `${window.location.origin}/?autostart=1#beat=${token}`;
    try {
      await navigator.clipboard.writeText(url);
      addToast('Copied shareable beat link to clipboard', 'success');
    } catch {
      window.location.hash = `beat=${token}`;
      addToast('Updated URL hash for sharing', 'info');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label="Project Manager and Export"
        className="w-full max-w-2xl rounded-2xl bg-[#141522] border border-white/15 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">
            Projects & Export
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Project Manager"
            className="p-1.5 rounded-lg text-[#9495A8] hover:text-white hover:bg-[#1C1D2A]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[78vh] overflow-y-auto">
          <div className="space-y-3">
            <label
              htmlFor="project-rename-input"
              className="block text-xs font-medium text-[#9495A8]"
            >
              Active Project Title
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                id="project-rename-input"
                type="text"
                value={project.title}
                onChange={(e) => setProjectTitle(e.target.value)}
                className="flex-1 min-w-[200px] px-3.5 py-2 rounded-lg bg-[#080910] border border-white/10 text-sm text-[#F8FAFC] focus:border-[#8B5CF6] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => void saveCurrentProject()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-xs font-semibold whitespace-nowrap shrink-0"
              >
                <Save className="w-3.5 h-3.5" />
                Save
              </button>
              <button
                type="button"
                onClick={() => void duplicateCurrentProject()}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#1C1D2A] hover:bg-[#26283B] border border-white/10 text-[#F8FAFC] text-xs font-medium whitespace-nowrap shrink-0"
              >
                <Copy className="w-3.5 h-3.5" />
                Duplicate
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#1C1D2A] hover:bg-[#26283B] border border-white/10 text-xs font-medium text-[#F8FAFC]"
            >
              <Download className="w-3.5 h-3.5 text-[#00E5FF]" />
              Export JSON
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#1C1D2A] hover:bg-[#26283B] border border-white/10 text-xs font-medium text-[#F8FAFC]"
            >
              <Upload className="w-3.5 h-3.5 text-[#B6FF00]" />
              Import JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => void handleImportJson(e)}
            />
            <button
              type="button"
              onClick={() => void handleCopyShareLink()}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#1C1D2A] hover:bg-[#26283B] border border-white/10 text-xs font-medium text-[#F8FAFC]"
            >
              <Share2 className="w-3.5 h-3.5 text-[#FF2D95]" />
              Copy Share Link
            </button>
            {lastRecordingUrl && (
              <a
                href={lastRecordingUrl}
                download={`${project.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.webm`}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#B6FF00]/15 border border-[#B6FF00]/40 text-xs font-semibold text-[#B6FF00]"
              >
                <FileAudio className="w-3.5 h-3.5" />
                Download Recording
              </a>
            )}
          </div>

          <div className="space-y-2.5 pt-2 border-t border-white/10">
            <h3 className="text-xs font-medium text-[#9495A8]">
              Saved Browser Library ({savedProjects.length})
            </h3>
            {savedProjects.length === 0 ? (
              <div className="p-6 rounded-xl bg-[#080910] border border-white/10 text-center text-sm text-[#9495A8]">
                No saved projects yet. Click Save to store your arrangement in IndexedDB.
              </div>
            ) : (
              <div className="divide-y divide-white/10 rounded-xl bg-[#080910] border border-white/10 overflow-hidden">
                {savedProjects.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-[#1C1D2A]/60"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[#F8FAFC] truncate">
                        {item.title}
                      </div>
                      <div className="text-xs text-[#9495A8] tabular-nums">
                        {item.genre} · {item.bpm} BPM · {item.key} {item.scale}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          loadSavedProject(item);
                          onClose();
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#1C1D2A] hover:bg-[#8B5CF6] text-xs font-medium text-white transition-colors"
                      >
                        <FolderOpen className="w-3.5 h-3.5" />
                        Open
                      </button>
                      {confirmDeleteId === item.id ? (
                        <button
                          type="button"
                          onClick={() => {
                            void deleteSavedProject(item.id);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2.5 py-1.5 rounded-md bg-[#FF2D95] text-white text-xs font-semibold"
                        >
                          Confirm
                        </button>
                      ) : (
                        <button
                          type="button"
                          aria-label={`Delete ${item.title}`}
                          onClick={() => setConfirmDeleteId(item.id)}
                          className="p-1.5 rounded-md text-[#9495A8] hover:text-[#FF2D95] hover:bg-white/5"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
