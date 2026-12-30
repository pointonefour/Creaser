import { ArrowLeftRight, Grid3x3, RotateCcw } from 'lucide-react';

export type WrapTextureRes = 2048 | 4096;
export type StudioPresetId = 'blender-dark' | 'blender-grey' | 'studio-light' | 'soft-sage';

export interface StudioSceneSettings {
  presetId: StudioPresetId | 'custom';
  bgColor: string;
  bgColor2: string;
  showGrid: boolean;
  fogEnabled: boolean;
  keyColor: string;
  keyIntensity: number;
  keyAzimuthDeg: number;
  keyElevationDeg: number;
  fillIntensity: number;
  rimIntensity: number;
  ambientIntensity: number;
  envIntensity: number;
  shadowOpacity: number;
  shadowRadius: number;
  exposure: number;
  wrapResolution: WrapTextureRes;
  paperSheen: number;
  printGloss: number;
  printRoughness: number;
  printRelief: number;
}

export const STUDIO_SETTINGS_STORAGE_KEY = 'foldcraft.assembly3d.studioSettings.v4';

export const STUDIO_PRESETS: Record<StudioPresetId, { label: string; settings: StudioSceneSettings }> = {
  'blender-dark': {
    label: 'Blender Dark',
    settings: {
      presetId: 'blender-dark',
      bgColor: '#303236',
      bgColor2: '#141518',
      showGrid: false,
      fogEnabled: false,
      keyColor: '#fff8ef',
      keyIntensity: 2.35,
      keyAzimuthDeg: 46,
      keyElevationDeg: 38,
      fillIntensity: 0.34,
      rimIntensity: 0.58,
      ambientIntensity: 0.2,
      envIntensity: 0.28,
      shadowOpacity: 0.38,
      shadowRadius: 4.0,
      exposure: 0.96,
      wrapResolution: 4096,
      paperSheen: 0.14,
      printGloss: 0.9,
      printRoughness: 0.12,
      printRelief: 0.55,
    },
  },
  'blender-grey': {
    label: 'Blender Grey',
    settings: {
      presetId: 'blender-grey',
      bgColor: '#7c7e82',
      bgColor2: '#4d4f53',
      showGrid: false,
      fogEnabled: false,
      keyColor: '#fff8f0',
      keyIntensity: 2.25,
      keyAzimuthDeg: 44,
      keyElevationDeg: 40,
      fillIntensity: 0.36,
      rimIntensity: 0.52,
      ambientIntensity: 0.24,
      envIntensity: 0.28,
      shadowOpacity: 0.34,
      shadowRadius: 4.2,
      exposure: 0.95,
      wrapResolution: 4096,
      paperSheen: 0.14,
      printGloss: 0.9,
      printRoughness: 0.12,
      printRelief: 0.52,
    },
  },
  'studio-light': {
    label: 'Light',
    settings: {
      presetId: 'studio-light',
      bgColor: '#f3eee2',
      bgColor2: '#d5cab7',
      showGrid: true,
      fogEnabled: false,
      keyColor: '#fff6e8',
      keyIntensity: 2.1,
      keyAzimuthDeg: 44,
      keyElevationDeg: 42,
      fillIntensity: 0.4,
      rimIntensity: 0.44,
      ambientIntensity: 0.28,
      envIntensity: 0.3,
      shadowOpacity: 0.26,
      shadowRadius: 4.4,
      exposure: 0.93,
      wrapResolution: 4096,
      paperSheen: 0.12,
      printGloss: 0.88,
      printRoughness: 0.13,
      printRelief: 0.48,
    },
  },
  'soft-sage': {
    label: 'Cardboard',
    settings: {
      presetId: 'soft-sage',
      bgColor: '#63584b',
      bgColor2: '#342d24',
      showGrid: true,
      fogEnabled: true,
      keyColor: '#fff2de',
      keyIntensity: 2.25,
      keyAzimuthDeg: 48,
      keyElevationDeg: 36,
      fillIntensity: 0.34,
      rimIntensity: 0.62,
      ambientIntensity: 0.24,
      envIntensity: 0.3,
      shadowOpacity: 0.32,
      shadowRadius: 4.4,
      exposure: 0.96,
      wrapResolution: 4096,
      paperSheen: 0.16,
      printGloss: 0.9,
      printRoughness: 0.12,
      printRelief: 0.55,
    },
  },
};

export const BG_GRADIENT_SWATCHES: Array<{ label: string; c1: string; c2: string }> = [
  { label: 'Dark Studio', c1: '#353535', c2: '#171717' },
  { label: 'Neutral Grey', c1: '#828282', c2: '#525252' },
  { label: 'Warm Paper', c1: '#f6f1e6', c2: '#d8ccb8' },
  { label: 'Cardboard', c1: '#6d6253', c2: '#3f372c' },
  { label: 'Espresso Noir', c1: '#2f271e', c2: '#15110c' },
  { label: 'Soft Sage', c1: '#e6ece4', c2: '#c5d0c2' },
];

export function loadInitialStudioSettings(): StudioSceneSettings {
  try {
    const raw = window.localStorage.getItem(STUDIO_SETTINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StudioSceneSettings>;
      const merged = { ...STUDIO_PRESETS['blender-dark'].settings, ...parsed };
      if (!parsed.bgColor2) {
        merged.bgColor2 = merged.bgColor;
      }
      return merged;
    }
  } catch {
    // ignore storage errors
  }
  return { ...STUDIO_PRESETS['blender-dark'].settings };
}

export function saveStudioSettings(next: StudioSceneSettings): void {
  try {
    window.localStorage.setItem(STUDIO_SETTINGS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

export function isLightHexColor(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 0.58;
}

interface StudioSceneControlsProps {
  studio: StudioSceneSettings;
  onUpdateStudio: (patch: Partial<StudioSceneSettings>) => void;
  onApplyPreset: (id: StudioPresetId) => void;
  showWrapQuality?: boolean;
}

export function StudioSceneControls({
  studio,
  onUpdateStudio,
  onApplyPreset,
  showWrapQuality = false,
}: StudioSceneControlsProps) {
  return (
    <div className="space-y-3 text-[11px]">
      {/* Scene Presets */}
      <div className="grid grid-cols-2 gap-1.5">
        {(Object.keys(STUDIO_PRESETS) as StudioPresetId[]).map((pid) => {
          const active = studio.presetId === pid;
          return (
            <button
              key={pid}
              type="button"
              onClick={() => onApplyPreset(pid)}
              className={`px-2 py-1 rounded-md border text-[11px] font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-[#c5d1e6] dark:bg-[#3a414e] border-[#303e59]/55 dark:border-[#91a5ff]/70 text-[#182139] dark:text-white font-semibold'
                  : 'bg-[#e9eef9] dark:bg-[#1f2329] border-[#b7c3d9]/30 dark:border-[#34425d] text-[#303e59] dark:text-[#f2f0ec] hover:bg-[#cbd5e8] dark:hover:bg-[#343a44]'
              }`}
            >
              {STUDIO_PRESETS[pid].label}
            </button>
          );
        })}
      </div>

      {/* Background Gradient (Color 1 & Color 2) + Dual Swatches */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="font-medium text-[#303e59] dark:text-[#f2f0ec]">Background Gradient</span>
          <button
            type="button"
            title="Swap Color 1 & Color 2"
            onClick={() =>
              onUpdateStudio({ bgColor: studio.bgColor2, bgColor2: studio.bgColor })
            }
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-[#b7c3d9]/40 dark:border-[#383e48] bg-[#e9eef9] dark:bg-[#1f2329] hover:bg-[#cbd5e8] dark:hover:bg-[#343a44] text-[10px] text-[#303e59] dark:text-[#f2f0ec] cursor-pointer"
          >
            <ArrowLeftRight className="w-2.5 h-2.5" aria-hidden="true" />
            <span>Swap</span>
          </button>
        </div>

        <div
          className="h-2.5 w-full rounded border border-[#b7c3d9]/45 dark:border-[#3a404a]"
          style={{
            background: `linear-gradient(90deg, ${studio.bgColor} 0%, ${studio.bgColor2} 100%)`,
          }}
        />

        <div className="grid grid-cols-2 gap-1.5">
          <label className="flex items-center justify-between gap-1.5 px-2 py-1 rounded border border-[#b7c3d9]/35 dark:border-[#343a44] bg-[#e9eef9]/80 dark:bg-[#1f2329]/85 cursor-pointer">
            <div className="min-w-0">
              <span className="block text-[9px] text-[#53627b] dark:text-[#c4cee2] leading-tight">Color 1</span>
              <span className="font-mono text-[10px] text-[#182139] dark:text-white uppercase">
                {studio.bgColor}
              </span>
            </div>
            <input
              type="color"
              aria-label="3D scene background gradient Color 1"
              value={studio.bgColor}
              onChange={(e) => onUpdateStudio({ bgColor: e.target.value })}
              className="w-6 h-5 rounded border border-[#b7c3d9]/40 dark:border-[#383e48] bg-transparent cursor-pointer p-0 shrink-0"
            />
          </label>
          <label className="flex items-center justify-between gap-1.5 px-2 py-1 rounded border border-[#b7c3d9]/35 dark:border-[#343a44] bg-[#e9eef9]/80 dark:bg-[#1f2329]/85 cursor-pointer">
            <div className="min-w-0">
              <span className="block text-[9px] text-[#53627b] dark:text-[#c4cee2] leading-tight">Color 2</span>
              <span className="font-mono text-[10px] text-[#182139] dark:text-white uppercase">
                {studio.bgColor2}
              </span>
            </div>
            <input
              type="color"
              aria-label="3D scene background gradient Color 2"
              value={studio.bgColor2}
              onChange={(e) => onUpdateStudio({ bgColor2: e.target.value })}
              className="w-6 h-5 rounded border border-[#b7c3d9]/40 dark:border-[#383e48] bg-transparent cursor-pointer p-0 shrink-0"
            />
          </label>
        </div>

        <div className="flex items-center gap-1.5">
          {BG_GRADIENT_SWATCHES.map((sw) => {
            const active =
              studio.bgColor.toLowerCase() === sw.c1.toLowerCase() &&
              studio.bgColor2.toLowerCase() === sw.c2.toLowerCase();
            return (
              <button
                key={sw.label}
                type="button"
                title={`${sw.label} (${sw.c1} → ${sw.c2})`}
                onClick={() => onUpdateStudio({ bgColor: sw.c1, bgColor2: sw.c2 })}
                className={`w-6 h-5 rounded border cursor-pointer transition-transform ${
                  active
                    ? 'border-[#182139] dark:border-white ring-1 ring-[#304bb6] scale-110'
                    : 'border-[#b7c3d9]/40 dark:border-[#383e48] hover:scale-105'
                }`}
                style={{
                  background: `linear-gradient(135deg, ${sw.c1} 0%, ${sw.c2} 100%)`,
                }}
              />
            );
          })}
        </div>
      </div>

      {/* Grid, Fog & optional Wrap Texture Quality */}
      <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-[#b7c3d9]/20 dark:border-[#2a2f38]">
        <button
          type="button"
          onClick={() => onUpdateStudio({ showGrid: !studio.showGrid })}
          className={`inline-flex items-center justify-center gap-1 py-1 px-2 rounded-md border font-medium cursor-pointer ${
            studio.showGrid
              ? 'bg-[#304bb6] dark:bg-[#344ec0] border-[#26397e] dark:border-[#7189ed] text-[#f3f6fc]'
              : 'bg-[#e9eef9] dark:bg-[#1f2329] border-[#b7c3d9]/30 dark:border-[#34425d] text-[#303e59] dark:text-[#f2f0ec] hover:bg-[#cbd5e8] dark:hover:bg-[#343a44]'
          }`}
        >
          <Grid3x3 className="w-3 h-3" aria-hidden="true" />
          <span>{studio.showGrid ? 'Grid On' : 'Grid Off'}</span>
        </button>
        <button
          type="button"
          onClick={() => onUpdateStudio({ fogEnabled: !studio.fogEnabled })}
          className={`py-1 px-2 rounded-md border font-medium cursor-pointer ${
            studio.fogEnabled
              ? 'bg-[#304bb6] dark:bg-[#344ec0] border-[#26397e] dark:border-[#7189ed] text-[#f3f6fc]'
              : 'bg-[#e9eef9] dark:bg-[#1f2329] border-[#b7c3d9]/30 dark:border-[#34425d] text-[#303e59] dark:text-[#f2f0ec] hover:bg-[#cbd5e8] dark:hover:bg-[#343a44]'
          }`}
        >
          {studio.fogEnabled ? 'Fog On' : 'Fog Off'}
        </button>
      </div>

      {showWrapQuality && (
        <div className="space-y-2 pt-2 border-t border-[#b7c3d9]/20 dark:border-[#2a2f38]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#53627b] dark:text-[#c4cee2]">Wrap Quality</span>
            <div className="flex items-center gap-0.5 p-0.5 bg-[#e9eef9] dark:bg-[#1f2329] rounded border border-[#b7c3d9]/30 dark:border-[#34425d]">
              {([2048, 4096] as const).map((res) => (
                <button
                  key={res}
                  type="button"
                  onClick={() => onUpdateStudio({ wrapResolution: res })}
                  className={`px-2 py-0.5 text-[10px] font-mono rounded cursor-pointer ${
                    studio.wrapResolution === res
                      ? 'bg-[#c5d1e6] dark:bg-[#3a414e] text-[#182139] dark:text-white font-semibold'
                      : 'text-[#303e59] dark:text-[#f2f0ec] hover:text-[#182139] dark:hover:text-white'
                  }`}
                >
                  {res === 4096 ? '4K' : '2K'}
                </button>
              ))}
            </div>
          </div>

          <div className="text-[10px] font-semibold uppercase tracking-[0.05em] text-[#303e59] dark:text-[#f2f0ec] pt-1">
            Paper &amp; Print Finish
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-0.5">
              <div className="flex justify-between text-[#53627b] dark:text-[#c4cee2]">
                <span>Paper Sheen</span>
                <span className="font-mono tabular-nums">{studio.paperSheen.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={studio.paperSheen}
                onChange={(e) => onUpdateStudio({ paperSheen: Number(e.target.value) })}
                className="w-full accent-[#304bb6] dark:accent-[#91a5ff] cursor-pointer"
              />
            </div>
            <div className="space-y-0.5">
              <div className="flex justify-between text-[#53627b] dark:text-[#c4cee2]">
                <span>Print Gloss</span>
                <span className="font-mono tabular-nums">{studio.printGloss.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={studio.printGloss}
                onChange={(e) => onUpdateStudio({ printGloss: Number(e.target.value) })}
                className="w-full accent-[#304bb6] dark:accent-[#91a5ff] cursor-pointer"
              />
            </div>
            <div className="space-y-0.5">
              <div className="flex justify-between text-[#53627b] dark:text-[#c4cee2]">
                <span>Print Rough</span>
                <span className="font-mono tabular-nums">{studio.printRoughness.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.04}
                max={0.65}
                step={0.01}
                value={studio.printRoughness}
                onChange={(e) => onUpdateStudio({ printRoughness: Number(e.target.value) })}
                className="w-full accent-[#304bb6] dark:accent-[#91a5ff] cursor-pointer"
              />
            </div>
            <div className="space-y-0.5">
              <div className="flex justify-between text-[#53627b] dark:text-[#c4cee2]">
                <span>Ink Relief</span>
                <span className="font-mono tabular-nums">{studio.printRelief.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={studio.printRelief}
                onChange={(e) => onUpdateStudio({ printRelief: Number(e.target.value) })}
                className="w-full accent-[#304bb6] dark:accent-[#91a5ff] cursor-pointer"
              />
            </div>
          </div>
        </div>
      )}

      {/* Lighting Sliders */}
      <div className="space-y-2 pt-2 border-t border-[#b7c3d9]/20 dark:border-[#2a2f38]">
        <div className="flex items-center justify-between gap-2">
          <span className="font-medium text-[#303e59] dark:text-[#f2f0ec]">Key Light</span>
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-[10px] text-[#53627b] dark:text-[#c4cee2] tabular-nums">
              {studio.keyIntensity.toFixed(2)}
            </span>
            <input
              type="color"
              aria-label="Key light color"
              value={studio.keyColor}
              onChange={(e) => onUpdateStudio({ keyColor: e.target.value })}
              className="w-5 h-4 rounded border border-[#b7c3d9]/40 dark:border-[#383e48] bg-transparent cursor-pointer p-0"
            />
          </div>
        </div>
        <input
          type="range"
          min={0}
          max={4}
          step={0.05}
          value={studio.keyIntensity}
          onChange={(e) => onUpdateStudio({ keyIntensity: Number(e.target.value) })}
          className="w-full accent-[#304bb6] dark:accent-[#91a5ff] cursor-pointer"
        />

        <div className="space-y-1">
          <div className="flex justify-between text-[#53627b] dark:text-[#c4cee2]">
            <span>Key Azimuth</span>
            <span className="font-mono tabular-nums">{studio.keyAzimuthDeg}°</span>
          </div>
          <input
            type="range"
            min={-180}
            max={180}
            step={2}
            value={studio.keyAzimuthDeg}
            onChange={(e) => onUpdateStudio({ keyAzimuthDeg: Number(e.target.value) })}
            className="w-full accent-[#304bb6] dark:accent-[#91a5ff] cursor-pointer"
          />
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-[#53627b] dark:text-[#c4cee2]">
            <span>Key Elevation</span>
            <span className="font-mono tabular-nums">{studio.keyElevationDeg}°</span>
          </div>
          <input
            type="range"
            min={10}
            max={88}
            step={1}
            value={studio.keyElevationDeg}
            onChange={(e) => onUpdateStudio({ keyElevationDeg: Number(e.target.value) })}
            className="w-full accent-[#304bb6] dark:accent-[#91a5ff] cursor-pointer"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-0.5">
            <div className="flex justify-between text-[#53627b] dark:text-[#c4cee2]">
              <span>Fill</span>
              <span className="font-mono tabular-nums">{studio.fillIntensity.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={2}
              step={0.04}
              value={studio.fillIntensity}
              onChange={(e) => onUpdateStudio({ fillIntensity: Number(e.target.value) })}
              className="w-full accent-[#304bb6] dark:accent-[#91a5ff] cursor-pointer"
            />
          </div>
          <div className="space-y-0.5">
            <div className="flex justify-between text-[#53627b] dark:text-[#c4cee2]">
              <span>Rim</span>
              <span className="font-mono tabular-nums">{studio.rimIntensity.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={2}
              step={0.04}
              value={studio.rimIntensity}
              onChange={(e) => onUpdateStudio({ rimIntensity: Number(e.target.value) })}
              className="w-full accent-[#304bb6] dark:accent-[#91a5ff] cursor-pointer"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-0.5">
            <div className="flex justify-between text-[#53627b] dark:text-[#c4cee2]">
              <span>Ambient</span>
              <span className="font-mono tabular-nums">{studio.ambientIntensity.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={1.8}
              step={0.04}
              value={studio.ambientIntensity}
              onChange={(e) => onUpdateStudio({ ambientIntensity: Number(e.target.value) })}
              className="w-full accent-[#304bb6] dark:accent-[#91a5ff] cursor-pointer"
            />
          </div>
          <div className="space-y-0.5">
            <div className="flex justify-between text-[#53627b] dark:text-[#c4cee2]">
              <span>Env IBL</span>
              <span className="font-mono tabular-nums">{studio.envIntensity.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={1.5}
              step={0.02}
              value={studio.envIntensity}
              onChange={(e) => onUpdateStudio({ envIntensity: Number(e.target.value) })}
              className="w-full accent-[#304bb6] dark:accent-[#91a5ff] cursor-pointer"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-0.5">
            <div className="flex justify-between text-[#53627b] dark:text-[#c4cee2]">
              <span>Shadow</span>
              <span className="font-mono tabular-nums">{studio.shadowOpacity.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={0.85}
              step={0.02}
              value={studio.shadowOpacity}
              onChange={(e) => onUpdateStudio({ shadowOpacity: Number(e.target.value) })}
              className="w-full accent-[#304bb6] dark:accent-[#91a5ff] cursor-pointer"
            />
          </div>
          <div className="space-y-0.5">
            <div className="flex justify-between text-[#53627b] dark:text-[#c4cee2]">
              <span>Softness</span>
              <span className="font-mono tabular-nums">{studio.shadowRadius.toFixed(1)}</span>
            </div>
            <input
              type="range"
              min={0.5}
              max={6}
              step={0.1}
              value={studio.shadowRadius}
              onChange={(e) => onUpdateStudio({ shadowRadius: Number(e.target.value) })}
              className="w-full accent-[#304bb6] dark:accent-[#91a5ff] cursor-pointer"
            />
          </div>
        </div>

        <div className="space-y-0.5">
          <div className="flex justify-between text-[#53627b] dark:text-[#c4cee2]">
            <span>Exposure</span>
            <span className="font-mono tabular-nums">{studio.exposure.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={0.6}
            max={1.6}
            step={0.02}
            value={studio.exposure}
            onChange={(e) => onUpdateStudio({ exposure: Number(e.target.value) })}
            className="w-full accent-[#304bb6] dark:accent-[#91a5ff] cursor-pointer"
          />
        </div>
      </div>

      <button
        type="button"
        onClick={() => onApplyPreset('blender-dark')}
        className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 text-[11px] font-medium rounded-md border bg-[#e9eef9] dark:bg-[#1f2329] border-[#b7c3d9]/35 dark:border-[#343a44] text-[#303e59] dark:text-[#f2f0ec] hover:bg-[#cbd5e8] dark:hover:bg-[#343a44] cursor-pointer"
      >
        <RotateCcw className="w-3 h-3" aria-hidden="true" />
        <span>Reset Scene</span>
      </button>
    </div>
  );
}
