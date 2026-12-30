import { useEffect, useState } from 'react';
import {
  Accessibility,
  ArrowLeftRight,
  Check,
  Cpu,
  FolderOpen,
  HardDrive,
  Monitor,
  Moon,
  Palette,
  RotateCcw,
  Sliders,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import {
  AutoSaveIntervalOption,
  CacheLimitMbOption,
  clearAppTransientCaches,
  estimateAppStorageBytes,
  FontScaleOption,
  HandednessMode,
  NavCapsulePosition,
  PixelRatioCap,
  StorageBreakdown,
  ThemePreference,
  UndoStepsOption,
  useAppSettings,
  VisibilityThemeOption,
  VSyncMode,
} from '../utils/appSettings';
import {
  clearActiveDirectoryHandle,
  getActiveDirectoryName,
  getDirectoryPickerSupport,
  pickSaveDirectory,
} from '../utils/fileLocationManager';
import { AA_MODE_OPTIONS } from '../utils/threeAaComposer';
import {
  applyWindowBandGradientToDom,
  useWindowBandGradient,
  WINDOW_BAND_PRESETS,
} from '../utils/windowBandGradient';

type SettingsSectionId = 'appearance' | 'accessibility' | 'graphics' | 'memory' | 'files' | 'general';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNotify?: (msg: string) => void;
}

const SECTIONS: Array<{ id: SettingsSectionId; label: string; icon: typeof Palette }> = [
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'accessibility', label: 'Accessibility', icon: Accessibility },
  { id: 'graphics', label: 'Graphics & 3D', icon: Monitor },
  { id: 'memory', label: 'History & Cache', icon: Cpu },
  { id: 'files', label: 'Files & Storage', icon: HardDrive },
  { id: 'general', label: 'General', icon: Sliders },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label className="flex items-start justify-between gap-4 py-3 border-b border-[#cbd4e5]/70 dark:border-[#303d56] last:border-b-0 cursor-pointer">
      <div className="min-w-0">
        <div className="text-xs font-semibold text-[#182139] dark:text-white">{label}</div>
        <div className="text-[11px] text-[#596982] dark:text-[#c4cee2] mt-0.5 leading-snug">
          {description}
        </div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-5 w-9 shrink-0 rounded-full border transition-colors cursor-pointer mt-0.5 ${
          checked
            ? 'bg-[#304bb6] dark:bg-[#7189ed] border-[#263b94] dark:border-[#a5b5ff]'
            : 'bg-[#cbd6eb] dark:bg-[#293650] border-[#a8b6d0] dark:border-[#40506d]'
        }`}
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform my-0.5 ${
            checked ? 'translate-x-4.5' : 'translate-x-0.5'
          }`}
        />
      </button>
    </label>
  );
}

export function SettingsModal({ isOpen, onClose, onNotify }: SettingsModalProps) {
  const [section, setSection] = useState<SettingsSectionId>('appearance');
  const { settings, effectiveTheme, isDark, updateSettings, resetSettings } = useAppSettings();
  const { gradient: bandGrad, setGradient: setBandGrad, resetGradient: resetBandGrad } =
    useWindowBandGradient();
  const [storage, setStorage] = useState<StorageBreakdown>(() => estimateAppStorageBytes());
  const [folderMsg, setFolderMsg] = useState<string | null>(null);
  const [cacheClearedMsg, setCacheClearedMsg] = useState<string | null>(null);

  const dirSupport = getDirectoryPickerSupport();
  const linkedFolder = getActiveDirectoryName();

  useEffect(() => {
    if (!isOpen) return;
    setStorage(estimateAppStorageBytes());
    setFolderMsg(null);
    setCacheClearedMsg(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    applyWindowBandGradientToDom(bandGrad, isDark);
  }, [bandGrad, isDark]);

  if (!isOpen) return null;

  const handleChooseFolder = async () => {
    setFolderMsg(null);
    const res = await pickSaveDirectory();
    if (res.ok && res.folderName) {
      updateSettings({ saveFolderName: res.folderName });
      setFolderMsg(`Connected local folder "${res.folderName}" for exports and saves.`);
      onNotify?.(`Save folder set to ${res.folderName}`);
    } else if (res.error) {
      setFolderMsg(res.error);
    }
  };

  const handleResetFolder = () => {
    clearActiveDirectoryHandle();
    updateSettings({ saveFolderName: 'Downloads (Browser Default)' });
    setFolderMsg('Reverted to browser default Downloads folder.');
  };

  const handleClearCache = () => {
    const removed = clearAppTransientCaches();
    setStorage(estimateAppStorageBytes());
    setCacheClearedMsg(
      removed > 0
        ? `Cleared ${removed} transient UI caches & decoded image textures.`
        : 'Cleared decoded runtime image & 3D texture caches.'
    );
    onNotify?.('Transient cache cleared');
  };

  const handleResetAll = () => {
    resetSettings();
    resetBandGrad();
    clearActiveDirectoryHandle();
    setFolderMsg(null);
    setCacheClearedMsg(null);
    onNotify?.('Settings restored to defaults');
  };

  const maxBudgetBytes = settings.cacheLimitMb * 1024 * 1024;
  const localQuotaRefBytes = 5 * 1024 * 1024; // 5 MB reference browser localStorage capacity
  const storagePct = Math.min(100, Math.round((storage.totalBytes / localQuotaRefBytes) * 100));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-6 bg-[#182139]/35 dark:bg-black/65 backdrop-blur-[2px] animate-fade-up"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-3xl max-h-[94dvh] sm:max-h-[88dvh] flex flex-col rounded-xl sm:rounded-2xl border-[0.5px] border-[#cbd4e5] dark:border-[#303d56] bg-[#f5f7fc] dark:bg-[#192136] text-[#182139] dark:text-white shadow-[0_24px_60px_-18px_rgba(20,18,15,0.45)] overflow-hidden">
        {/* Top Modal Header */}
        <div className="px-4 sm:px-5 py-2.5 sm:py-3.5 border-b-[0.5px] border-[#cbd4e5] dark:border-[#303d56] fc-window-band flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 id="settings-modal-title" className="text-sm sm:text-base font-semibold tracking-tight truncate">
              Application Settings
            </h2>
            <p className="hidden sm:block text-[11px] text-[#596982] dark:text-[#c4cee2] mt-0.5 truncate">
              Theme, 3D graphics pipeline, history limits, cache memory, and save preferences
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="p-1.5 rounded-lg text-[#43516a] dark:text-[#e8eef9] hover:text-[#182139] dark:hover:text-white hover:bg-[#dce4f2] dark:hover:bg-[#293650] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Two-Column Body */}
        <div className="flex-1 min-h-0 flex flex-col sm:flex-row overflow-hidden">
          {/* Left Category Sidebar */}
          <nav
            aria-label="Settings categories"
            className="sm:w-44 md:w-52 shrink-0 border-b-[0.5px] sm:border-b-0 sm:border-r-[0.5px] border-[#cbd4e5] dark:border-[#303d56] bg-[#e9eef7]/75 dark:bg-[#131518] p-1.5 sm:p-3 flex sm:flex-col gap-1 overflow-x-auto sm:overflow-x-hidden sm:overflow-y-auto no-scrollbar"
          >
            {SECTIONS.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`flex items-center gap-2 sm:gap-2.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer text-left ${
                    active
                      ? 'bg-[#304bb6] dark:bg-[#7189ed] text-white dark:text-[#0e1424] font-semibold shadow-2xs'
                      : 'text-[#43516a] dark:text-[#e8eef9] hover:bg-[#dce4f2] dark:hover:bg-[#22262c] hover:text-[#182139] dark:hover:text-[#f0ece3]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Settings Content */}
          <div className="flex-1 min-h-0 overflow-y-auto p-3.5 sm:p-5 space-y-5 sm:space-y-6">
            {section === 'appearance' && (
              <div className="space-y-5 sm:space-y-6">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#596982] dark:text-[#c4cee2] mb-3">
                    Theme Mode
                  </h3>
                  <div className="grid grid-cols-1 min-[420px]:grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'light' as ThemePreference, label: 'Light', desc: 'Cardboard Parchment', icon: Sun },
                        { id: 'dark' as ThemePreference, label: 'Dark', desc: 'Obsidian Slate', icon: Moon },
                        { id: 'system' as ThemePreference, label: 'System', desc: `Match OS (${effectiveTheme})`, icon: Monitor },
                      ] as const
                    ).map((opt) => {
                      const Icon = opt.icon;
                      const active = settings.theme === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => updateSettings({ theme: opt.id })}
                          className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                            active
                              ? 'border-[#304bb6] dark:border-[#a5b5ff] bg-[#e2e9fa] dark:bg-[#23272e] ring-1 ring-[#304bb6]/30 dark:ring-[#a5b5ff]/40'
                              : 'border-[#cbd4e5] dark:border-[#303d56] bg-[#fbfcff] dark:bg-[#202a40] hover:border-[#a8b6d0] dark:hover:border-[#404650]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <Icon
                              className={`w-4 h-4 ${
                                active
                                  ? 'text-[#304bb6] dark:text-[#a5b5ff]'
                                  : 'text-[#596982] dark:text-[#c4cee2]'
                              }`}
                            />
                            {active && (
                              <Check className="w-3.5 h-3.5 text-[#304bb6] dark:text-[#a5b5ff]" />
                            )}
                          </div>
                          <div className="mt-2 text-xs font-semibold text-[#182139] dark:text-white">
                            {opt.label}
                          </div>
                          <div className="text-[10px] text-[#596982] dark:text-[#c4cee2] mt-0.5 truncate">
                            {opt.desc}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Window Band Gradient Control */}
                <div className="p-3.5 sm:p-4 rounded-xl border-[0.5px] border-[#cbd4e5] dark:border-[#303d56] bg-[#e9eef7]/70 dark:bg-[#131518] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold">Window Band Accent Gradient</div>
                      <div className="text-[11px] text-[#596982] dark:text-[#c4cee2]">
                        Slowly shifting color blend across header chrome and HUD pills
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setBandGrad({ color1: bandGrad.color2, color2: bandGrad.color1 })
                        }
                        title="Swap Color 1 & Color 2"
                        aria-label="Swap gradient colors"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border border-[#cbd4e5] dark:border-[#303d56] bg-[#f5f7fc] dark:bg-[#202a40] hover:bg-[#dce4f2] dark:hover:bg-[#293650] cursor-pointer"
                      >
                        <ArrowLeftRight className="w-3 h-3" />
                        <span>Swap</span>
                      </button>
                      <button
                        type="button"
                        onClick={resetBandGrad}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border border-[#cbd4e5] dark:border-[#303d56] bg-[#f5f7fc] dark:bg-[#202a40] hover:bg-[#dce4f2] dark:hover:bg-[#293650] cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Reset
                      </button>
                    </div>
                  </div>
                  <div
                    className="h-3.5 w-full rounded-md border border-[#cbd4e5] dark:border-[#303d56]"
                    style={{
                      background: `linear-gradient(90deg, ${bandGrad.color1} 0%, ${bandGrad.color2} 100%)`,
                    }}
                  />
                  <div className="grid grid-cols-1 min-[400px]:grid-cols-2 gap-2.5">
                    <label className="flex items-center justify-between gap-2 p-2 rounded-lg border border-[#cbd4e5] dark:border-[#303d56] bg-[#fbfcff] dark:bg-[#202a40] cursor-pointer">
                      <div>
                        <span className="block text-[10px] text-[#596982] dark:text-[#c4cee2]">Color 1</span>
                        <span className="font-mono text-[11px] uppercase">{bandGrad.color1}</span>
                      </div>
                      <input
                        type="color"
                        aria-label="Window band gradient Color 1"
                        value={bandGrad.color1}
                        onChange={(e) => setBandGrad({ ...bandGrad, color1: e.target.value })}
                        className="w-7 h-5 rounded border border-[#a8b6d0] dark:border-[#40506d] bg-transparent cursor-pointer p-0"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-2 p-2 rounded-lg border border-[#cbd4e5] dark:border-[#303d56] bg-[#fbfcff] dark:bg-[#202a40] cursor-pointer">
                      <div>
                        <span className="block text-[10px] text-[#596982] dark:text-[#c4cee2]">Color 2</span>
                        <span className="font-mono text-[11px] uppercase">{bandGrad.color2}</span>
                      </div>
                      <input
                        type="color"
                        aria-label="Window band gradient Color 2"
                        value={bandGrad.color2}
                        onChange={(e) => setBandGrad({ ...bandGrad, color2: e.target.value })}
                        className="w-7 h-5 rounded border border-[#a8b6d0] dark:border-[#40506d] bg-transparent cursor-pointer p-0"
                      />
                    </label>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {WINDOW_BAND_PRESETS.map((p) => {
                      const active =
                        p.color1.toLowerCase() === bandGrad.color1.toLowerCase() &&
                        p.color2.toLowerCase() === bandGrad.color2.toLowerCase();
                      return (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() => setBandGrad({ color1: p.color1, color2: p.color2 })}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] cursor-pointer transition-colors ${
                            active
                              ? 'border-[#304bb6] dark:border-[#a5b5ff] bg-[#e2e9fa] dark:bg-[#23272e] ring-1 ring-[#304bb6]/30 dark:ring-[#a5b5ff]/40 font-semibold'
                              : 'border-[#cbd4e5] dark:border-[#303d56] bg-[#fbfcff] dark:bg-[#202a40] hover:border-[#304bb6] dark:hover:border-[#a5b5ff]'
                          }`}
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-sm border border-black/15"
                            style={{ background: `linear-gradient(135deg, ${p.color1}, ${p.color2})` }}
                          />
                          <span>{p.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#596982] dark:text-[#c4cee2] mb-1">
                    Visibility & Accessibility
                  </h3>
                  <ToggleRow
                    label="High-contrast borders & ink"
                    description="Strengthens hairline dividers and secondary text clarity across workspaces"
                    checked={settings.highContrastMode}
                    onChange={(v) =>
                      updateSettings({
                        highContrastMode: v,
                        visibilityTheme: v ? 'high-contrast' : 'default',
                      })
                    }
                  />
                  <ToggleRow
                    label="Reduce motion"
                    description="Minimizes panel slide animations, shimmering bands, and ambient backdrop motion"
                    checked={settings.reducedMotion}
                    onChange={(v) => updateSettings({ reducedMotion: v })}
                  />
                  <ToggleRow
                    label="Compact interface density"
                    description="Tightens toolbar spacing for dense multi-panel editing on smaller laptops"
                    checked={settings.compactInterface}
                    onChange={(v) => updateSettings({ compactInterface: v })}
                  />
                </div>
              </div>
            )}

            {section === 'accessibility' && (
              <div className="space-y-6">
                {/* Handedness Quick Preset */}
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#596982] dark:text-[#c4cee2] mb-1.5">
                    Handedness & Reach Preset
                  </h3>
                  <p className="text-[11px] text-[#596982] dark:text-[#c4cee2] mb-3">
                    Quickly aligns navigation and status banners to your dominant hand. You can fine-tune capsule placement below.
                  </p>
                  <div className="grid grid-cols-1 min-[420px]:grid-cols-3 gap-2">
                    {(
                      [
                        {
                          id: 'default' as HandednessMode,
                          label: 'Default',
                          desc: 'Centered capsule',
                          nav: 'bottom-center' as NavCapsulePosition,
                        },
                        {
                          id: 'left' as HandednessMode,
                          label: 'Left-Handed',
                          desc: 'Left rail & alerts',
                          nav: 'left-rail' as NavCapsulePosition,
                        },
                        {
                          id: 'right' as HandednessMode,
                          label: 'Right-Handed',
                          desc: 'Right rail & alerts',
                          nav: 'right-rail' as NavCapsulePosition,
                        },
                      ] as const
                    ).map((opt) => {
                      const active = settings.handedness === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            updateSettings({
                              handedness: opt.id,
                              navCapsulePosition: opt.nav,
                            })
                          }
                          className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                            active
                              ? 'border-[#304bb6] dark:border-[#a5b5ff] bg-[#e2e9fa] dark:bg-[#23272e] ring-1 ring-[#304bb6]/35 dark:ring-[#a5b5ff]/45'
                              : 'border-[#cbd4e5] dark:border-[#303d56] bg-[#fbfcff] dark:bg-[#202a40] hover:border-[#a8b6d0] dark:hover:border-[#404650]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#182139] dark:text-white">
                              {opt.label}
                            </span>
                            {active && (
                              <Check className="w-3.5 h-3.5 text-[#304bb6] dark:text-[#a5b5ff] shrink-0" />
                            )}
                          </div>
                          <div className="text-[10px] text-[#596982] dark:text-[#c4cee2] mt-1">
                            {opt.desc}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Workbench Capsule Position */}
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#596982] dark:text-[#c4cee2] mb-1.5">
                    Workbench Capsule Position
                  </h3>
                  <p className="text-[11px] text-[#596982] dark:text-[#c4cee2] mb-3">
                    Canvas margins automatically adjust for vertical rails so tools, canvases, and sliders never hide behind the menu.
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {(
                      [
                        {
                          id: 'bottom-center' as NavCapsulePosition,
                          label: 'Bottom Center',
                          pillClass: 'bottom-1.5 left-1/2 -translate-x-1/2 w-8 h-2',
                        },
                        {
                          id: 'bottom-left' as NavCapsulePosition,
                          label: 'Bottom Left',
                          pillClass: 'bottom-1.5 left-1.5 w-7 h-2',
                        },
                        {
                          id: 'bottom-right' as NavCapsulePosition,
                          label: 'Bottom Right',
                          pillClass: 'bottom-1.5 right-1.5 w-7 h-2',
                        },
                        {
                          id: 'left-rail' as NavCapsulePosition,
                          label: 'Left Margin',
                          pillClass: 'left-1.5 top-1/2 -translate-y-1/2 w-2 h-8',
                        },
                        {
                          id: 'right-rail' as NavCapsulePosition,
                          label: 'Right Margin',
                          pillClass: 'right-1.5 top-1/2 -translate-y-1/2 w-2 h-8',
                        },
                      ] as const
                    ).map((opt) => {
                      const active = settings.navCapsulePosition === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => updateSettings({ navCapsulePosition: opt.id })}
                          className={`p-2.5 rounded-xl border flex flex-col items-center gap-2 transition-all cursor-pointer ${
                            active
                              ? 'border-[#304bb6] dark:border-[#a5b5ff] bg-[#e2e9fa] dark:bg-[#23272e] ring-1 ring-[#304bb6]/35 dark:ring-[#a5b5ff]/45'
                              : 'border-[#cbd4e5] dark:border-[#303d56] bg-[#fbfcff] dark:bg-[#202a40] hover:border-[#a8b6d0] dark:hover:border-[#404650]'
                          }`}
                        >
                          <div
                            aria-hidden="true"
                            className="relative w-14 h-11 rounded-md border border-[#a8b6d0] dark:border-[#445471] bg-[#e9eef7] dark:bg-[#131518]"
                          >
                            <span
                              className={`absolute rounded-full ${
                                active
                                  ? 'bg-[#b45309] dark:bg-[#fbbf24]'
                                  : 'bg-[#304bb6]/75 dark:bg-[#c4cee2]/70'
                              } ${opt.pillClass}`}
                            />
                          </div>
                          <span className="text-[11px] font-semibold text-[#182139] dark:text-white text-center leading-tight">
                            {opt.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Font Size / Readability */}
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#596982] dark:text-[#c4cee2] mb-2">
                    Font Size
                  </h3>
                  <div className="grid grid-cols-1 min-[400px]:grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'default' as FontScaleOption, label: 'Default', scale: '100%' },
                        { id: 'large' as FontScaleOption, label: 'Large', scale: '112%' },
                        { id: 'xl' as FontScaleOption, label: 'Extra Large', scale: '125%' },
                      ] as const
                    ).map((opt) => {
                      const active = settings.fontScale === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => updateSettings({ fontScale: opt.id })}
                          className={`py-2.5 px-3 rounded-xl border text-center transition-colors cursor-pointer ${
                            active
                              ? 'border-[#304bb6] dark:border-[#a5b5ff] bg-[#304bb6] dark:bg-[#7189ed] text-white dark:text-[#0e1424] font-semibold'
                              : 'border-[#cbd4e5] dark:border-[#303d56] bg-[#fbfcff] dark:bg-[#202a40] text-[#182139] dark:text-white hover:border-[#a8b6d0]'
                          }`}
                        >
                          <div className="text-xs font-semibold">{opt.label}</div>
                          <div
                            className={`text-[10px] font-mono mt-0.5 ${
                              active ? 'text-white/85 dark:text-[#0e1424]/80' : 'text-[#596982] dark:text-[#c4cee2]'
                            }`}
                          >
                            {opt.scale}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Color & Visibility Themes */}
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#596982] dark:text-[#c4cee2] mb-2">
                    Color & Visibility Accent
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(
                      [
                        {
                          id: 'default' as VisibilityThemeOption,
                          label: 'Default',
                          desc: 'Studio neutral',
                          swatch: '#304bb6',
                        },
                        {
                          id: 'high-contrast' as VisibilityThemeOption,
                          label: 'High Contrast',
                          desc: 'Strong ink & lines',
                          swatch: '#120f0b',
                        },
                        {
                          id: 'amber-focus' as VisibilityThemeOption,
                          label: 'Amber Focus',
                          desc: 'Vivid gold accents',
                          swatch: '#d97706',
                        },
                        {
                          id: 'blue-focus' as VisibilityThemeOption,
                          label: 'Cobalt Focus',
                          desc: 'Colorblind-safe blue',
                          swatch: '#1d4ed8',
                        },
                      ] as const
                    ).map((opt) => {
                      const active = settings.visibilityTheme === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            updateSettings({
                              visibilityTheme: opt.id,
                              highContrastMode: opt.id === 'high-contrast',
                            })
                          }
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                            active
                              ? 'border-[#304bb6] dark:border-[#a5b5ff] bg-[#e2e9fa] dark:bg-[#23272e] ring-1 ring-[#304bb6]/35 dark:ring-[#a5b5ff]/45'
                              : 'border-[#cbd4e5] dark:border-[#303d56] bg-[#fbfcff] dark:bg-[#202a40] hover:border-[#a8b6d0] dark:hover:border-[#404650]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="w-4 h-4 rounded-full border border-black/20 dark:border-white/25 shrink-0"
                              style={{ backgroundColor: opt.swatch }}
                            />
                            {active && (
                              <Check className="w-3.5 h-3.5 text-[#304bb6] dark:text-[#a5b5ff]" />
                            )}
                          </div>
                          <div className="text-xs font-semibold text-[#182139] dark:text-white mt-2">
                            {opt.label}
                          </div>
                          <div className="text-[10px] text-[#596982] dark:text-[#c4cee2] mt-0.5 leading-tight">
                            {opt.desc}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Focused Interaction Toggles */}
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#596982] dark:text-[#c4cee2] mb-1">
                    Controls & Focus
                  </h3>
                  <ToggleRow
                    label="Enhanced fold / unfold slider"
                    description="Enlarges the slider track and grab thumb with a high-contrast progress fill and bright focus border in 3D viewports"
                    checked={settings.enhancedFoldSlider}
                    onChange={(v) => updateSettings({ enhancedFoldSlider: v })}
                  />
                  <ToggleRow
                    label="High-contrast borders & ink"
                    description="Strengthens hairline dividers and secondary text clarity across workspaces"
                    checked={settings.highContrastMode}
                    onChange={(v) =>
                      updateSettings({
                        highContrastMode: v,
                        visibilityTheme: v ? 'high-contrast' : 'default',
                      })
                    }
                  />
                  <ToggleRow
                    label="Reduce motion"
                    description="Minimizes panel slide animations, shimmering bands, and ambient backdrop motion"
                    checked={settings.reducedMotion}
                    onChange={(v) => updateSettings({ reducedMotion: v })}
                  />
                </div>
              </div>
            )}

            {section === 'graphics' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#596982] dark:text-[#c4cee2] mb-2">
                    Anti-Aliasing (3D Assembly & Insert Studio)
                  </h3>
                  <p className="text-[11px] text-[#596982] dark:text-[#c4cee2] mb-3">
                    Smooths diagonal creases, bevels, and paper edges in both 3D viewports.
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {AA_MODE_OPTIONS.map((opt) => {
                      const active = settings.antiAliasing === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          title={opt.title}
                          onClick={() => updateSettings({ antiAliasing: opt.id })}
                          className={`px-2.5 py-2.5 rounded-xl border text-center transition-colors cursor-pointer ${
                            active
                              ? 'border-[#304bb6] dark:border-[#a5b5ff] bg-[#304bb6] dark:bg-[#7189ed] text-white dark:text-[#0e1424] font-semibold'
                              : 'border-[#cbd4e5] dark:border-[#303d56] bg-[#fbfcff] dark:bg-[#202a40] text-[#182139] dark:text-white hover:border-[#a8b6d0] dark:hover:border-[#404650]'
                          }`}
                        >
                          <div className="text-xs font-mono font-semibold">{opt.shortLabel}</div>
                          <div
                            className={`text-[10px] mt-0.5 truncate ${
                              active ? 'text-white/80 dark:text-[#0e1424]/80' : 'text-[#596982] dark:text-[#c4cee2]'
                            }`}
                          >
                            {opt.id === 'off' ? 'Fastest' : opt.id === 'fxaa' ? 'Post' : 'Hardware'}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#596982] dark:text-[#c4cee2] mb-2">
                    V-Sync & Frame Pacing
                  </h3>
                  <p className="text-[11px] text-[#596982] dark:text-[#c4cee2] mb-3">
                    Controls how camera orbits and folding animations sync to your display refresh cycle.
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(
                      [
                        { id: 'vsync' as VSyncMode, label: 'Display V-Sync', detail: 'Native rAF sync' },
                        { id: '60fps' as VSyncMode, label: '60 FPS Cap', detail: 'Balanced 16.7 ms' },
                        { id: '30fps' as VSyncMode, label: '30 FPS Eco', detail: 'Battery saver' },
                        { id: 'uncapped' as VSyncMode, label: 'Uncapped', detail: 'Minimum latency' },
                      ] as const
                    ).map((opt) => {
                      const active = settings.vsyncMode === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => updateSettings({ vsyncMode: opt.id })}
                          className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                            active
                              ? 'border-[#304bb6] dark:border-[#a5b5ff] bg-[#e2e9fa] dark:bg-[#23272e]'
                              : 'border-[#cbd4e5] dark:border-[#303d56] bg-[#fbfcff] dark:bg-[#202a40] hover:border-[#a8b6d0] dark:hover:border-[#404650]'
                          }`}
                        >
                          <div className="text-xs font-semibold">{opt.label}</div>
                          <div className="text-[10px] text-[#596982] dark:text-[#c4cee2] mt-0.5">
                            {opt.detail}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#596982] dark:text-[#c4cee2] mb-2">
                    Render Scale (Pixel Ratio Cap)
                  </h3>
                  <div className="grid grid-cols-1 min-[420px]:grid-cols-3 gap-2">
                    {([1, 1.5, 2] as PixelRatioCap[]).map((dpr) => {
                      const active = settings.pixelRatioCap === dpr;
                      return (
                        <button
                          key={dpr}
                          type="button"
                          onClick={() => updateSettings({ pixelRatioCap: dpr })}
                          className={`py-2 px-3 rounded-lg border text-xs font-mono font-semibold cursor-pointer transition-colors ${
                            active
                              ? 'border-[#304bb6] dark:border-[#a5b5ff] bg-[#304bb6] dark:bg-[#7189ed] text-white dark:text-[#0e1424]'
                              : 'border-[#cbd4e5] dark:border-[#303d56] bg-[#fbfcff] dark:bg-[#202a40] hover:border-[#a8b6d0]'
                          }`}
                        >
                          {dpr.toFixed(1)}× {dpr === 1 ? 'Standard' : dpr === 1.5 ? 'Sharp' : 'Retina'}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <ToggleRow
                    label="Dynamic 3D directional shadows"
                    description="Renders real-time floor and cavity shadows inside 3D Assembly & Insert Studio"
                    checked={settings.shadowsEnabled}
                    onChange={(v) => updateSettings({ shadowsEnabled: v })}
                  />
                </div>
              </div>
            )}

            {section === 'memory' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#596982] dark:text-[#c4cee2] mb-2">
                    Undo History Steps
                  </h3>
                  <p className="text-[11px] text-[#596982] dark:text-[#c4cee2] mb-3">
                    Maximum snapshots retained across Parameter edits, Wrap Studio, and Insert Studio.
                  </p>
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                    {([20, 50, 80, 150, 300] as UndoStepsOption[]).map((steps) => {
                      const active = settings.maxUndoSteps === steps;
                      return (
                        <button
                          key={steps}
                          type="button"
                          onClick={() => updateSettings({ maxUndoSteps: steps })}
                          className={`py-2 rounded-xl border text-xs font-mono font-semibold cursor-pointer transition-colors ${
                            active
                              ? 'border-[#304bb6] dark:border-[#a5b5ff] bg-[#304bb6] dark:bg-[#7189ed] text-white dark:text-[#0e1424]'
                              : 'border-[#cbd4e5] dark:border-[#303d56] bg-[#fbfcff] dark:bg-[#202a40] hover:border-[#a8b6d0]'
                          }`}
                        >
                          {steps}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#596982] dark:text-[#c4cee2] mb-2">
                    Cache Memory Limit
                  </h3>
                  <p className="text-[11px] text-[#596982] dark:text-[#c4cee2] mb-3">
                    Memory budget allocated for decoded wrap artwork images, filtered previews, and baked 3D textures ({formatBytes(maxBudgetBytes)} cap).
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {([64, 128, 256, 512] as CacheLimitMbOption[]).map((mb) => {
                      const active = settings.cacheLimitMb === mb;
                      return (
                        <button
                          key={mb}
                          type="button"
                          onClick={() => updateSettings({ cacheLimitMb: mb })}
                          className={`py-2 rounded-xl border text-xs font-mono font-semibold cursor-pointer transition-colors ${
                            active
                              ? 'border-[#304bb6] dark:border-[#a5b5ff] bg-[#304bb6] dark:bg-[#7189ed] text-white dark:text-[#0e1424]'
                              : 'border-[#cbd4e5] dark:border-[#303d56] bg-[#fbfcff] dark:bg-[#202a40] hover:border-[#a8b6d0]'
                          }`}
                        >
                          {mb} MB
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Live Browser Storage & Cache Panel */}
                <div className="p-4 rounded-xl border border-[#cbd4e5] dark:border-[#303d56] bg-[#e9eef7]/70 dark:bg-[#131518] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold">Workspace Storage & Transient Cache</span>
                    <span className="text-xs font-mono tabular-nums text-[#304bb6] dark:text-[#a5b5ff] font-semibold">
                      {formatBytes(storage.totalBytes)} used
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#cbd6eb] dark:bg-[#262a31] overflow-hidden">
                    <div
                      className="h-full bg-[#304bb6] dark:bg-[#7189ed] transition-all"
                      style={{ width: `${Math.max(2, storagePct)}%` }}
                    />
                  </div>
                  <div className="grid grid-cols-1 min-[400px]:grid-cols-3 gap-2 text-[11px] text-[#43516a] dark:text-[#e8eef9]">
                    <div>
                      <span className="block text-[#596982] dark:text-[#c4cee2]">Projects</span>
                      <span className="font-mono font-medium">{formatBytes(storage.projectsBytes)}</span>
                    </div>
                    <div>
                      <span className="block text-[#596982] dark:text-[#c4cee2]">Custom Presets</span>
                      <span className="font-mono font-medium">{formatBytes(storage.presetsBytes)}</span>
                    </div>
                    <div>
                      <span className="block text-[#596982] dark:text-[#c4cee2]">UI & Cache</span>
                      <span className="font-mono font-medium">{formatBytes(storage.transientBytes)}</span>
                    </div>
                  </div>
                  <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={handleClearCache}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#cbd4e5] dark:border-[#303d56] bg-[#fbfcff] dark:bg-[#202a40] hover:bg-[#dce4f2] dark:hover:bg-[#293650] text-xs font-semibold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-[#b45309] dark:text-[#f59e0b]" />
                      Clear Transient Cache
                    </button>
                    {cacheClearedMsg && (
                      <span className="text-[11px] text-[#4a6144] dark:text-[#86efac] font-medium">
                        {cacheClearedMsg}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {section === 'files' && (
              <div className="space-y-6">
                <div className="p-4 rounded-xl border border-[#cbd4e5] dark:border-[#303d56] bg-[#e9eef7]/70 dark:bg-[#131518] space-y-3">
                  <div>
                    <div className="text-xs font-semibold">Default Save & Export File Location</div>
                    <div className="text-[11px] text-[#596982] dark:text-[#c4cee2] mt-0.5">
                      Choose a local folder for `.json` project saves and exported files, or use your browser’s default Downloads directory.
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex-1 min-w-[180px] h-9 px-3 rounded-lg border border-[#cbd4e5] dark:border-[#303d56] bg-[#fbfcff] dark:bg-[#202a40] flex items-center gap-2 text-xs font-mono truncate">
                      <FolderOpen className="w-3.5 h-3.5 shrink-0 text-[#304bb6] dark:text-[#a5b5ff]" />
                      <span className="truncate">
                        {linkedFolder ? `${linkedFolder} (Connected)` : settings.saveFolderName}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleChooseFolder}
                      className="h-9 px-3 rounded-lg bg-[#304bb6] dark:bg-[#7189ed] hover:bg-[#263b94] dark:hover:bg-[#8aa0ff] text-white dark:text-[#0e1424] text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      Choose Folder...
                    </button>
                    {(linkedFolder || settings.saveFolderName !== 'Downloads (Browser Default)') && (
                      <button
                        type="button"
                        onClick={handleResetFolder}
                        className="h-9 px-2.5 rounded-lg border border-[#cbd4e5] dark:border-[#303d56] bg-[#fbfcff] dark:bg-[#202a40] text-xs font-medium cursor-pointer"
                      >
                        Reset
                      </button>
                    )}
                  </div>

                  {(folderMsg || dirSupport.reason) && (
                    <p className="text-[11px] text-[#596982] dark:text-[#c4cee2] leading-snug">
                      {folderMsg ?? dirSupport.reason}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold">Default File Name Prefix</span>
                    <input
                      type="text"
                      value={settings.fileNamePrefix}
                      onChange={(e) => updateSettings({ fileNamePrefix: e.target.value })}
                      placeholder="e.g. Client-Studio"
                      className="w-full h-9 px-3 text-xs font-mono rounded-lg border border-[#cbd4e5] dark:border-[#303d56] bg-[#fbfcff] dark:bg-[#202a40] focus:outline-none focus:border-[#304bb6] dark:focus:border-[#a5b5ff]"
                    />
                    <span className="block text-[10px] text-[#596982] dark:text-[#c4cee2]">
                      Prepended to `.json` saves and exports when non-empty
                    </span>
                  </label>

                  <div className="space-y-1.5">
                    <span className="text-xs font-semibold block">Auto-Save Workspace Interval</span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {([0, 15, 30, 60] as AutoSaveIntervalOption[]).map((sec) => {
                        const active = settings.autoSaveIntervalSec === sec;
                        return (
                          <button
                            key={sec}
                            type="button"
                            onClick={() => updateSettings({ autoSaveIntervalSec: sec })}
                            className={`h-9 rounded-lg border text-xs font-mono font-semibold cursor-pointer transition-colors ${
                              active
                                ? 'border-[#304bb6] dark:border-[#a5b5ff] bg-[#304bb6] dark:bg-[#7189ed] text-white dark:text-[#0e1424]'
                                : 'border-[#cbd4e5] dark:border-[#303d56] bg-[#fbfcff] dark:bg-[#202a40]'
                            }`}
                          >
                            {sec === 0 ? 'Off' : `${sec}s`}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <ToggleRow
                  label="Append dimensions to export filenames"
                  description="Automatically appends L×W×H dimensions to default SVG, DXF, PDF, and 3D export names"
                  checked={settings.exportNamingIncludeDims}
                  onChange={(v) => updateSettings({ exportNamingIncludeDims: v })}
                />
              </div>
            )}

            {section === 'general' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#596982] dark:text-[#c4cee2] mb-2">
                    New Project Defaults
                  </h3>
                  <div className="grid grid-cols-2 gap-2">
                    {(['mm', 'in'] as const).map((u) => {
                      const active = settings.defaultUnit === u;
                      return (
                        <button
                          key={u}
                          type="button"
                          onClick={() => updateSettings({ defaultUnit: u })}
                          className={`py-2 px-3 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                            active
                              ? 'border-[#304bb6] dark:border-[#a5b5ff] bg-[#304bb6] dark:bg-[#7189ed] text-white dark:text-[#0e1424]'
                              : 'border-[#cbd4e5] dark:border-[#303d56] bg-[#fbfcff] dark:bg-[#202a40]'
                          }`}
                        >
                          {u === 'mm' ? 'Millimeters (mm)' : 'Inches (in)'}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#596982] dark:text-[#c4cee2] mb-1">
                    Workspace Behavior
                  </h3>
                  <ToggleRow
                    label="Show 2D canvas grid by default"
                    description="Displays the orthographic alignment grid when starting a session"
                    checked={settings.showGridByDefault}
                    onChange={(v) => updateSettings({ showGridByDefault: v })}
                  />
                  <ToggleRow
                    label="Adaptive contrast pointer cursor"
                    description="Automatically inverts crosshair & pointer color against dark or vibrant surfaces"
                    checked={settings.adaptiveCursor}
                    onChange={(v) => updateSettings({ adaptiveCursor: v })}
                  />
                  <ToggleRow
                    label="Confirm before deleting a project"
                    description="Prompts before permanently removing a project from recent workspaces"
                    checked={settings.confirmBeforeDelete}
                    onChange={(v) => updateSettings({ confirmBeforeDelete: v })}
                  />
                  <ToggleRow
                    label="Enable global keyboard shortcuts"
                    description="Enables ⌘K, ⌘S, ⌘E, ⌘Z undo/redo, 1–6 view hotkeys, and M/F/G viewport shortcuts"
                    checked={settings.keyboardShortcuts}
                    onChange={(v) => updateSettings({ keyboardShortcuts: v })}
                  />
                  <ToggleRow
                    label="Show status & save toast notifications"
                    description="Displays subtle confirmation banners after saving, importing, or reverting changes"
                    checked={settings.toastNotifications}
                    onChange={(v) => updateSettings({ toastNotifications: v })}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-2.5 sm:py-3 border-t-[0.5px] border-[#cbd4e5] dark:border-[#303d56] bg-[#e9eef7]/85 dark:bg-[#131518] flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={handleResetAll}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#596982] dark:text-[#c4cee2] hover:text-[#182139] dark:hover:text-[#f0ece3] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset all defaults</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="h-8 px-4 rounded-lg bg-[#304bb6] dark:bg-[#7189ed] hover:bg-[#263b94] dark:hover:bg-[#8aa0ff] text-white dark:text-[#0e1424] text-xs font-semibold transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
