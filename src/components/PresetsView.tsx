import { useState } from 'react';
import { BookmarkPlus, Trash2, ArrowUpRight } from 'lucide-react';
import { BoxParams, SavedPreset } from '../types/dieline';
import { formatDim } from '../engine/presets';
import { CollapsiblePanel } from './ui/CollapsiblePanel';

interface PresetsViewProps {
  currentParams: BoxParams;
  customPresets: SavedPreset[];
  builtinPresets: SavedPreset[];
  onLoadPreset: (params: BoxParams) => void;
  onSavePreset: (name: string, description: string) => void;
  onDeletePreset: (id: string) => void;
}

export function PresetsView({
  currentParams,
  customPresets,
  builtinPresets,
  onLoadPreset,
  onSavePreset,
  onDeletePreset,
}: PresetsViewProps) {
  const [name, setName] = useState(currentParams.partName);
  const [notes, setNotes] = useState('');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    const desc =
      notes.trim() ||
      `${formatDim(currentParams.length, currentParams.unit, 0)} × ${formatDim(
        currentParams.width,
        currentParams.unit,
        0
      )} × ${formatDim(currentParams.height, currentParams.unit, 0)} ${currentParams.unit} · T=${formatDim(
        currentParams.boardThickness,
        currentParams.unit,
        2
      )}${currentParams.unit}`;
    onSavePreset(trimmed, desc);
    setNotes('');
  };

  return (
    <div
      data-silhouette-region="sheet"
      className="flex-1 bg-transparent min-h-0 lg:h-full overflow-y-auto p-6 lg:p-8 pb-24 lg:pb-24"
    >
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="pb-4 border-b border-[#b7c3d9]/38 dark:border-[#303d56]">
          <h1 className="font-display text-2xl font-bold text-[#182139] dark:text-white tracking-tight">
            Packaging Specification Library
          </h1>
          <p className="text-sm text-[#303e59] dark:text-[#e8eef9] mt-1">
            Load industry-standard rigid box and folding carton templates or save your active dimensions locally.
          </p>
        </div>

        {/* Save Active Configuration (Low Priority Collapsible) */}
        <CollapsiblePanel
          panelId="presets.save"
          title="Save Active Configuration"
          priority="low"
          variant="card"
          summary={currentParams.partNumber}
        >
          <form onSubmit={handleSave} className="flex flex-wrap items-end gap-3">
            <label className="flex-1 min-w-[200px]">
              <span className="text-xs font-medium text-[#303e59] dark:text-[#e8eef9] block mb-1">Specification Name</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Custom Serum Shoulder Box"
                className="w-full h-9 px-3 text-sm text-[#182139] dark:text-white placeholder:text-[#596982] dark:placeholder:text-[#7c7468] bg-[#e9eef9]/92 dark:bg-[#202a40] border border-[#b7c3d9]/42 dark:border-[#383d46] rounded-lg focus:outline-none focus:bg-[#f9f5ed] dark:focus:bg-[#23272e] focus:border-[#304bb6] dark:focus:border-[#a5b5ff]"
              />
            </label>
            <label className="flex-1 min-w-[200px]">
              <span className="text-xs font-medium text-[#303e59] dark:text-[#e8eef9] block mb-1">Notes (Optional)</span>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Board grade, finish, client reference..."
                className="w-full h-9 px-3 text-sm text-[#182139] dark:text-white placeholder:text-[#596982] dark:placeholder:text-[#7c7468] bg-[#e9eef9]/92 dark:bg-[#202a40] border border-[#b7c3d9]/42 dark:border-[#383d46] rounded-lg focus:outline-none focus:bg-[#f9f5ed] dark:focus:bg-[#23272e] focus:border-[#304bb6] dark:focus:border-[#a5b5ff]"
              />
            </label>
            <button
              type="submit"
              className="inline-flex items-center gap-2 h-9 px-4 text-xs font-semibold text-white bg-[#304bb6] hover:bg-[#263b94] dark:bg-[#7189ed] dark:hover:bg-[#a5b5ff] dark:text-[#0e1424] rounded-lg transition-colors cursor-pointer whitespace-nowrap shadow-xs"
            >
              <BookmarkPlus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Save Current Spec</span>
            </button>
          </form>
        </CollapsiblePanel>

        {/* Custom Saved Specs */}
        <CollapsiblePanel
          panelId="presets.custom"
          title="Saved Custom Specifications"
          priority="high"
          variant="card"
          summary={`${customPresets.length}`}
        >
          {customPresets.length === 0 ? (
            <div className="bg-[#e9eef9]/88 dark:bg-[#202a40] border border-[#b7c3d9]/38 dark:border-[#303d56] rounded-lg p-5 text-sm text-[#53627b] dark:text-[#c4cee2]">
              No custom specifications saved yet. Expand "Save Active Configuration" above to archive your active dimensions.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {customPresets.map((preset) => (
                <div
                  key={preset.id}
                  className="bg-[#e9eef9]/92 dark:bg-[#202a40] border border-[#b7c3d9]/38 dark:border-[#303d56] rounded-lg p-4 flex items-center justify-between gap-4 hover:border-[#b7c3d9]/75 dark:hover:border-[#4b515e] transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#182139] dark:text-white truncate">{preset.name}</div>
                    <div className="text-xs text-[#53627b] dark:text-[#c4cee2] font-mono mt-0.5 truncate">{preset.description}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onLoadPreset(preset.params)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#182139] dark:text-white bg-[#e3e9f5] dark:bg-[#23272e] hover:bg-[#cbc0a9] dark:hover:bg-[#2c313a] rounded-lg border border-[#303e59]/40 dark:border-[#383d46] cursor-pointer"
                    >
                      <span>Load</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeletePreset(preset.id)}
                      className="p-1.5 text-[#53627b] dark:text-[#c4cee2] hover:text-red-600 dark:hover:text-[#fca5a5] rounded-lg border border-[#b7c3d9]/38 dark:border-[#383d46] hover:border-red-200 dark:hover:border-[#7f1d1d] cursor-pointer"
                      aria-label={`Delete ${preset.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CollapsiblePanel>

        {/* Standard Reference Templates */}
        <CollapsiblePanel
          panelId="presets.builtin"
          title="Reference Box & Carton Templates"
          priority="high"
          variant="card"
          summary={`${builtinPresets.length}`}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {builtinPresets.map((preset) => (
              <div
                key={preset.id}
                className="bg-[#e9eef9]/92 dark:bg-[#202a40] border border-[#b7c3d9]/38 dark:border-[#303d56] rounded-lg p-4 flex items-center justify-between gap-4 hover:border-[#b7c3d9]/75 dark:hover:border-[#4b515e] transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#182139] dark:text-white truncate">{preset.name}</div>
                  <div className="text-xs text-[#53627b] dark:text-[#c4cee2] font-mono mt-0.5 truncate">{preset.description}</div>
                </div>
                <button
                  type="button"
                  onClick={() => onLoadPreset(preset.params)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#222d49] dark:text-white bg-[#c7d2e8] dark:bg-[#23272e] hover:bg-[#cbd5e8] dark:hover:bg-[#2c313a] rounded-lg border border-[#b7c3d9]/38 dark:border-[#383d46] shrink-0 cursor-pointer"
                >
                  <span>Load Template</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </CollapsiblePanel>
      </div>
    </div>
  );
}
