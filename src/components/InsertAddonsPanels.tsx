import React, { useState } from 'react';
import { Box, Download, Eye, EyeOff, Grid2X2, Move, Plus, RotateCw, Maximize2, Scissors, Trash2 } from 'lucide-react';
import {
  BoxParams,
  FoamArrayModifier,
  PaperRectCutout,
  PaperTrayConfig,
  SubContainerConfig,
} from '../types/dieline';
import {
  buildPaperTrayDieline,
  buildSubContainerDieline,
  clampTrayRimWidth,
  createDefaultSubContainer,
  createStandaloneTrayGrid,
  createTrayFromRectCutout,
  MIN_TRAY_RIM_MM,
  resolvePaperTray,
} from '../engine/insertAddonsEngine';
import { exportToSvg } from '../engine/svgExporter';
import { saveBlobWithLocation } from '../utils/fileLocationManager';
import { CollapsiblePanel } from './ui/CollapsiblePanel';

interface InsertAddonsPanelsProps {
  params: BoxParams;
  deckY: number;
  rectCutouts: PaperRectCutout[];
  subContainers: SubContainerConfig[];
  onChangeSubContainers: (next: SubContainerConfig[]) => void;
  paperTrays: PaperTrayConfig[];
  onChangePaperTrays: (next: PaperTrayConfig[]) => void;
  selectedSubContainerId?: string | null;
  onSelectSubContainer?: (id: string | null) => void;
  gizmoMode?: 'translate' | 'rotate' | 'scale';
  onChangeGizmoMode?: (mode: 'translate' | 'rotate' | 'scale') => void;
  onCutMatchingTrayHoles?: (tray: PaperTrayConfig) => void;
  onPushHistory?: () => void;
}

const INPUT_CLS =
  'w-full px-1.5 py-0.5 rounded border border-[#b7c3d9]/50 dark:border-[#3c434f] bg-white dark:bg-[#1a1d22] text-[#182139] dark:text-white font-mono text-[11px] outline-none focus:border-indigo-500 dark:focus:border-indigo-400';

const LABEL_CLS = 'text-[10px] font-medium text-[#46546e] dark:text-[#c4cee2] block mb-0.5';

function downloadSvgDieline(
  dieline: ReturnType<typeof buildSubContainerDieline>,
  fileName: string,
  unit: BoxParams['unit']
) {
  const { content } = exportToSvg(dieline, {
    includedLayers: new Set(['CUT', 'CREASE', 'DIMENSIONS']),
    unit,
    includeTitleBlock: false,
    includeWrapArtwork: false,
  });
  const blob = new Blob([content], { type: 'image/svg+xml;charset=utf-8' });
  void saveBlobWithLocation(blob, fileName.endsWith('.svg') ? fileName : `${fileName}.svg`);
}

export function InsertAddonsPanels({
  params,
  deckY,
  rectCutouts,
  subContainers,
  onChangeSubContainers,
  paperTrays,
  onChangePaperTrays,
  selectedSubContainerId = null,
  onSelectSubContainer,
  gizmoMode = 'translate',
  onChangeGizmoMode,
  onCutMatchingTrayHoles,
  onPushHistory,
}: InsertAddonsPanelsProps) {
  const [selectedRectId, setSelectedRectId] = useState<string>('');

  const handleAddSubContainer = () => {
    onPushHistory?.();
    const next = createDefaultSubContainer(params, subContainers);
    onChangeSubContainers([...subContainers, next]);
    onSelectSubContainer?.(next.id);
  };

  const handleUpdateSub = (id: string, patch: Partial<SubContainerConfig>) => {
    onChangeSubContainers(subContainers.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const handleDeleteSub = (id: string) => {
    onPushHistory?.();
    onChangeSubContainers(subContainers.filter((s) => s.id !== id));
    if (selectedSubContainerId === id) {
      onSelectSubContainer?.(null);
    }
  };

  const handleAddStandaloneTrayGrid = (countX: number, countZ: number) => {
    onPushHistory?.();
    onChangePaperTrays([
      ...paperTrays,
      createStandaloneTrayGrid(params, deckY, paperTrays, countX, countZ),
    ]);
  };

  const handleAddTrayForRect = (rectId: string) => {
    const target = rectCutouts.find((r) => r.id === rectId);
    if (!target) return;
    onPushHistory?.();
    onChangePaperTrays([...paperTrays, createTrayFromRectCutout(target, deckY, paperTrays)]);
  };

  const handleUpdateTray = (id: string, patch: Partial<PaperTrayConfig>) => {
    onChangePaperTrays(
      paperTrays.map((t) => {
        if (t.id !== id) return t;
        const merged: PaperTrayConfig = { ...t, ...patch };
        if (patch.rimWidth !== undefined) {
          merged.rimWidth = clampTrayRimWidth(patch.rimWidth);
        }
        return merged;
      })
    );
  };

  const handleUpdateTrayArray = (
    tray: PaperTrayConfig,
    patch: Partial<FoamArrayModifier>,
    resolvedW: number,
    resolvedD: number,
    resolvedRim: number
  ) => {
    const baseArr: FoamArrayModifier = tray.arrayRepeat ?? {
      countX: 1,
      countZ: 1,
      offsetX: Number((resolvedW + resolvedRim * 2 + 4).toFixed(1)),
      offsetZ: Number((resolvedD + resolvedRim * 2 + 4).toFixed(1)),
      offsetScale: 1,
      centered: true,
    };
    handleUpdateTray(tray.id, {
      syncWithCutoutArray: false,
      arrayRepeat: { ...baseArr, ...patch },
    });
  };

  const handleDeleteTray = (id: string) => {
    onPushHistory?.();
    onChangePaperTrays(paperTrays.filter((t) => t.id !== id));
  };

  const activePickId =
    selectedRectId && rectCutouts.some((r) => r.id === selectedRectId)
      ? selectedRectId
      : rectCutouts[0]?.id ?? '';

  return (
    <>
      {/* improv1: Sub-Container (Straight Tuck End Inner Box) */}
      <CollapsiblePanel
        panelId="insert-sub-containers"
        title="Sub-Containers (STE)"
        defaultOpen={subContainers.length > 0}
        summary={`${subContainers.length}`}
        variant="section"
      >
        <div className="space-y-2 text-[11px] text-[#182139] dark:text-white">
          <p className="text-[10px] leading-snug text-[#53627b] dark:text-[#c8c4bc]">
            Straight Tuck End inner box. Click the box in 3D or press Gizmo to move, rotate, or scale it.
          </p>

          <button
            type="button"
            onClick={handleAddSubContainer}
            className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded border border-[#304bb6]/40 dark:border-[#91a5ff]/50 bg-[#e3e9f5] dark:bg-[#23272e] hover:bg-[#e5dcc9] dark:hover:bg-[#2e343e] text-[#182139] dark:text-white font-semibold text-[11px] cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Straight Tuck Box</span>
          </button>

          {subContainers.length > 0 && (
            <div className="space-y-2">
              {subContainers.map((sub) => {
                const isSelected = selectedSubContainerId === sub.id;
                return (
                  <div
                    key={sub.id}
                    onClick={() => onSelectSubContainer?.(sub.id)}
                    className={`p-2.5 rounded border space-y-2 cursor-pointer transition-colors ${
                      isSelected
                        ? 'border-cyan-500 dark:border-cyan-400 bg-cyan-50/70 dark:bg-cyan-950/55 ring-1 ring-cyan-400/40'
                        : 'border-[#b7c3d9]/55 dark:border-[#383e48] bg-[#f5f0e6] dark:bg-[#1f2329]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <Box className="w-3.5 h-3.5 shrink-0 text-[#304bb6] dark:text-[#91a5ff]" />
                      <input
                        type="text"
                        value={sub.name}
                        onClick={(e) => e.stopPropagation()}
                        onFocus={() => onPushHistory?.()}
                        onChange={(e) => handleUpdateSub(sub.id, { name: e.target.value })}
                        className="flex-1 min-w-0 px-1.5 py-0.5 rounded border border-[#b7c3d9]/45 dark:border-[#383e48] bg-white dark:bg-[#16191d] text-[#182139] dark:text-white font-semibold text-[11px] outline-none focus:border-indigo-500"
                      />
                      <button
                        type="button"
                        title={sub.visible ? 'Hide sub-container' : 'Show sub-container'}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleUpdateSub(sub.id, { visible: !sub.visible });
                        }}
                        className="p-1 rounded border border-[#b7c3d9]/40 dark:border-[#383e48] bg-[#e3e9f5] dark:bg-[#28344d] text-[#303e59] dark:text-[#e0e7f4] hover:bg-[#e3dac7] dark:hover:bg-[#343a44] cursor-pointer"
                      >
                        {sub.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      </button>
                      <button
                        type="button"
                        title="Export STE dieline SVG"
                        onClick={(e) => {
                          e.stopPropagation();
                          downloadSvgDieline(
                            buildSubContainerDieline(sub, params),
                            `${sub.name.toLowerCase().replace(/\s+/g, '-')}-ste.svg`,
                            params.unit
                          );
                        }}
                        className="p-1 rounded border border-[#b7c3d9]/40 dark:border-[#383e48] bg-[#e3e9f5] dark:bg-[#28344d] text-[#303e59] dark:text-[#e0e7f4] hover:bg-[#e3dac7] dark:hover:bg-[#343a44] cursor-pointer"
                      >
                        <Download className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        title="Remove sub-container"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteSub(sub.id);
                        }}
                        className="p-1 rounded border border-red-300/60 dark:border-red-800/70 bg-[#f6dfdf] dark:bg-[#3b1d1d] text-[#9b2c2c] dark:text-[#ffb4b4] hover:opacity-90 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>

                    {/* 3D Volume Gizmo Mode Bar */}
                    {onChangeGizmoMode && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="flex items-center justify-between gap-1.5 pt-0.5"
                      >
                        <span className="text-[10px] font-medium text-[#46546e] dark:text-[#c4cee2]">
                          3D Gizmo
                        </span>
                        <div className="inline-flex rounded border border-[#b7c3d9]/50 dark:border-[#3c434f] overflow-hidden text-[10px]">
                          {(
                            [
                              { id: 'translate', label: 'Move', Icon: Move },
                              { id: 'rotate', label: 'Rotate', Icon: RotateCw },
                              { id: 'scale', label: 'Scale', Icon: Maximize2 },
                            ] as const
                          ).map(({ id, label, Icon }) => {
                            const active = isSelected && gizmoMode === id;
                            return (
                              <button
                                key={id}
                                type="button"
                                onClick={() => {
                                  onSelectSubContainer?.(sub.id);
                                  onChangeGizmoMode(id);
                                }}
                                className={`inline-flex items-center gap-1 px-2 py-0.5 font-semibold cursor-pointer ${
                                  active
                                    ? 'bg-[#304bb6] dark:bg-[#344ec0] text-white'
                                    : 'bg-[#e3e9f5] dark:bg-[#23272e] text-[#303e59] dark:text-[#e0e7f4] hover:bg-[#e2d9c6] dark:hover:bg-[#34425d]'
                                }`}
                              >
                                <Icon className="w-2.5 h-2.5" />
                                <span>{label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Dimensions (L, W, H, Board T) */}
                    <div className="grid grid-cols-4 gap-1.5" onClick={(e) => e.stopPropagation()}>
                      <label>
                        <span className={LABEL_CLS}>L (mm)</span>
                        <input
                          type="number"
                          min={12}
                          step={1}
                          value={sub.length}
                          onFocus={() => onPushHistory?.()}
                          onChange={(e) =>
                            handleUpdateSub(sub.id, {
                              length: Math.max(12, parseFloat(e.target.value) || 12),
                            })
                          }
                          className={INPUT_CLS}
                        />
                      </label>
                      <label>
                        <span className={LABEL_CLS}>W (mm)</span>
                        <input
                          type="number"
                          min={12}
                          step={1}
                          value={sub.width}
                          onFocus={() => onPushHistory?.()}
                          onChange={(e) =>
                            handleUpdateSub(sub.id, {
                              width: Math.max(12, parseFloat(e.target.value) || 12),
                            })
                          }
                          className={INPUT_CLS}
                        />
                      </label>
                      <label>
                        <span className={LABEL_CLS}>H (mm)</span>
                        <input
                          type="number"
                          min={12}
                          step={1}
                          value={sub.height}
                          onFocus={() => onPushHistory?.()}
                          onChange={(e) =>
                            handleUpdateSub(sub.id, {
                              height: Math.max(12, parseFloat(e.target.value) || 12),
                            })
                          }
                          className={INPUT_CLS}
                        />
                      </label>
                      <label>
                        <span className={LABEL_CLS}>Board</span>
                        <input
                          type="number"
                          min={0.25}
                          max={2.5}
                          step={0.05}
                          value={sub.boardThickness}
                          onFocus={() => onPushHistory?.()}
                          onChange={(e) =>
                            handleUpdateSub(sub.id, {
                              boardThickness: Math.max(0.25, Math.min(2.5, parseFloat(e.target.value) || 0.45)),
                            })
                          }
                          className={INPUT_CLS}
                        />
                      </label>
                    </div>

                    {/* Position (X, Y, Z) */}
                    <div className="grid grid-cols-3 gap-1.5" onClick={(e) => e.stopPropagation()}>
                      <label>
                        <span className={LABEL_CLS}>Pos X</span>
                        <input
                          type="number"
                          step={1}
                          value={sub.posX}
                          onFocus={() => onPushHistory?.()}
                          onChange={(e) => handleUpdateSub(sub.id, { posX: parseFloat(e.target.value) || 0 })}
                          className={INPUT_CLS}
                        />
                      </label>
                      <label>
                        <span className={LABEL_CLS}>Pos Y</span>
                        <input
                          type="number"
                          min={0}
                          step={1}
                          value={sub.posY}
                          onFocus={() => onPushHistory?.()}
                          onChange={(e) =>
                            handleUpdateSub(sub.id, { posY: Math.max(0, parseFloat(e.target.value) || 0) })
                          }
                          className={INPUT_CLS}
                        />
                      </label>
                      <label>
                        <span className={LABEL_CLS}>Pos Z</span>
                        <input
                          type="number"
                          step={1}
                          value={sub.posZ}
                          onFocus={() => onPushHistory?.()}
                          onChange={(e) => handleUpdateSub(sub.id, { posZ: parseFloat(e.target.value) || 0 })}
                          className={INPUT_CLS}
                        />
                      </label>
                    </div>

                    {/* 3-Axis Rotation */}
                    <div className="grid grid-cols-3 gap-1.5" onClick={(e) => e.stopPropagation()}>
                      <label>
                        <span className={LABEL_CLS}>Rot X°</span>
                        <input
                          type="number"
                          step={15}
                          value={sub.rotationXDeg ?? 0}
                          onFocus={() => onPushHistory?.()}
                          onChange={(e) =>
                            handleUpdateSub(sub.id, { rotationXDeg: parseFloat(e.target.value) || 0 })
                          }
                          className={INPUT_CLS}
                        />
                      </label>
                      <label>
                        <span className={LABEL_CLS}>Rot Y°</span>
                        <input
                          type="number"
                          step={15}
                          value={sub.rotationYDeg}
                          onFocus={() => onPushHistory?.()}
                          onChange={(e) =>
                            handleUpdateSub(sub.id, { rotationYDeg: parseFloat(e.target.value) || 0 })
                          }
                          className={INPUT_CLS}
                        />
                      </label>
                      <label>
                        <span className={LABEL_CLS}>Rot Z°</span>
                        <input
                          type="number"
                          step={15}
                          value={sub.rotationZDeg ?? 0}
                          onFocus={() => onPushHistory?.()}
                          onChange={(e) =>
                            handleUpdateSub(sub.id, { rotationZDeg: parseFloat(e.target.value) || 0 })
                          }
                          className={INPUT_CLS}
                        />
                      </label>
                    </div>

                    {/* Fold / Unfold Control with Quick Buttons */}
                    <div className="space-y-1 pt-0.5" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-medium text-[#46546e] dark:text-[#c4cee2]">
                          Fold / Unfold: {Math.round(sub.foldProgress ?? 100)}%
                        </span>
                        <div className="inline-flex rounded border border-[#b7c3d9]/45 dark:border-[#3c434f] overflow-hidden text-[9px]">
                          {[
                            { label: 'Flat', v: 0 },
                            { label: '50%', v: 50 },
                            { label: 'Closed', v: 100 },
                          ].map((p) => (
                            <button
                              key={p.v}
                              type="button"
                              onClick={() => handleUpdateSub(sub.id, { foldProgress: p.v })}
                              className={`px-1.5 py-0.5 font-semibold cursor-pointer ${
                                Math.round(sub.foldProgress ?? 100) === p.v
                                  ? 'bg-[#304bb6] dark:bg-[#344ec0] text-white'
                                  : 'bg-[#e3e9f5] dark:bg-[#23272e] text-[#303e59] dark:text-[#e0e7f4] hover:bg-[#e2d9c6] dark:hover:bg-[#34425d]'
                              }`}
                            >
                              {p.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={1}
                          value={sub.foldProgress ?? 100}
                          onChange={(e) => handleUpdateSub(sub.id, { foldProgress: Number(e.target.value) })}
                          className="flex-1 accent-[#304bb6] dark:accent-[#91a5ff]"
                        />
                        <input
                          type="color"
                          value={sub.colorHex || '#d8c5a3'}
                          onChange={(e) => handleUpdateSub(sub.id, { colorHex: e.target.value })}
                          className="w-5 h-5 rounded border border-[#b7c3d9]/50 dark:border-[#383e48] cursor-pointer bg-transparent p-0"
                          title="Sub-container board color"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </CollapsiblePanel>

      {/* improv2: Paper Trays (Standalone Grid Array OR Linked to Rectangular Cutout) */}
      <CollapsiblePanel
        panelId="insert-paper-trays"
        title="Paper Trays (Rim Cups)"
        defaultOpen={paperTrays.length > 0}
        summary={`${paperTrays.length}`}
        variant="section"
      >
        <div className="space-y-2 text-[11px] text-[#182139] dark:text-white">
          <p className="text-[10px] leading-snug text-[#53627b] dark:text-[#c8c4bc]">
            Add a standalone <strong>rectangular tray grid</strong> directly or attach to an existing rectangular cutout (never circular). Mandatory rim flap ≥ {MIN_TRAY_RIM_MM} mm.
          </p>

          {/* Standalone Grid Array Quick Creation (NO rect cutout required!) */}
          <div className="p-2 rounded border border-[#b7c3d9]/55 dark:border-[#383e48] bg-[#e3e9f5]/60 dark:bg-[#1f2329] space-y-1.5">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold text-[#182139] dark:text-white">
              <Grid2X2 className="w-3.5 h-3.5 text-[#304bb6] dark:text-[#91a5ff]" />
              <span>Create Tray Grid (No Cutout Needed)</span>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {[
                { label: '1×1', cx: 1, cz: 1 },
                { label: '2×1', cx: 2, cz: 1 },
                { label: '2×2', cx: 2, cz: 2 },
                { label: '3×2', cx: 3, cz: 2 },
              ].map((g) => (
                <button
                  key={g.label}
                  type="button"
                  onClick={() => handleAddStandaloneTrayGrid(g.cx, g.cz)}
                  className="py-1 rounded border border-[#304bb6]/35 dark:border-[#91a5ff]/45 bg-white dark:bg-[#23272e] hover:bg-[#e5dcc9] dark:hover:bg-[#34425d] text-[#182139] dark:text-white font-mono font-semibold text-[10px] cursor-pointer"
                >
                  + {g.label}
                </button>
              ))}
            </div>
          </div>

          {/* Optional: Link to Existing Rectangular Cutout */}
          {rectCutouts.length > 0 && (
            <div className="flex items-center gap-1.5">
              <select
                value={activePickId}
                onChange={(e) => setSelectedRectId(e.target.value)}
                className="flex-1 min-w-0 px-1.5 py-1 rounded border border-[#b7c3d9]/50 dark:border-[#3c434f] bg-white dark:bg-[#1a1d22] text-[#182139] dark:text-white text-[11px] outline-none"
              >
                {rectCutouts.map((rc) => (
                  <option key={rc.id} value={rc.id}>
                    {rc.label || rc.id} ({rc.width.toFixed(0)}×{rc.depth.toFixed(0)} mm)
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => activePickId && handleAddTrayForRect(activePickId)}
                className="shrink-0 flex items-center gap-1 px-2 py-1 rounded border border-[#304bb6]/40 dark:border-[#91a5ff]/50 bg-[#e3e9f5] dark:bg-[#23272e] hover:bg-[#e5dcc9] dark:hover:bg-[#2e343e] text-[#182139] dark:text-white font-semibold text-[11px] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Link Rect</span>
              </button>
            </div>
          )}

          {paperTrays.length > 0 && (
            <div className="space-y-2">
              {paperTrays.map((tray) => {
                const resolved = resolvePaperTray(tray, rectCutouts, deckY);
                const effArr: FoamArrayModifier =
                  resolved.linkedCutout && tray.syncWithCutoutArray !== false
                    ? resolved.linkedCutout.arrayRepeat ?? {
                        countX: 1,
                        countZ: 1,
                        offsetX: Number((resolved.innerWidth + resolved.rimWidth * 2 + 4).toFixed(1)),
                        offsetZ: Number((resolved.innerDepth + resolved.rimWidth * 2 + 4).toFixed(1)),
                        offsetScale: 1,
                        centered: false,
                      }
                    : tray.arrayRepeat ?? {
                        countX: 1,
                        countZ: 1,
                        offsetX: Number((resolved.innerWidth + resolved.rimWidth * 2 + 4).toFixed(1)),
                        offsetZ: Number((resolved.innerDepth + resolved.rimWidth * 2 + 4).toFixed(1)),
                        offsetScale: 1,
                        centered: true,
                      };
                const totalInst = resolved.instances.length;

                return (
                  <div
                    key={tray.id}
                    className="p-2.5 rounded border border-[#b7c3d9]/55 dark:border-[#383e48] bg-[#f5f0e6] dark:bg-[#1f2329] space-y-2"
                  >
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={tray.name}
                        onFocus={() => onPushHistory?.()}
                        onChange={(e) => handleUpdateTray(tray.id, { name: e.target.value })}
                        className="flex-1 min-w-0 px-1.5 py-0.5 rounded border border-[#b7c3d9]/45 dark:border-[#383e48] bg-white dark:bg-[#16191d] text-[#182139] dark:text-white font-semibold text-[11px] outline-none focus:border-indigo-500"
                      />
                      <button
                        type="button"
                        title={tray.visible ? 'Hide paper tray' : 'Show paper tray'}
                        onClick={() => handleUpdateTray(tray.id, { visible: !tray.visible })}
                        className="p-1 rounded border border-[#b7c3d9]/40 dark:border-[#383e48] bg-[#e3e9f5] dark:bg-[#28344d] text-[#303e59] dark:text-[#e0e7f4] hover:bg-[#e3dac7] dark:hover:bg-[#343a44] cursor-pointer"
                      >
                        {tray.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      </button>
                      <button
                        type="button"
                        title="Export tray dieline SVG"
                        onClick={() =>
                          downloadSvgDieline(
                            buildPaperTrayDieline(resolved, params.unit),
                            `${tray.name.toLowerCase().replace(/\s+/g, '-')}-tray.svg`,
                            params.unit
                          )
                        }
                        className="p-1 rounded border border-[#b7c3d9]/40 dark:border-[#383e48] bg-[#e3e9f5] dark:bg-[#28344d] text-[#303e59] dark:text-[#e0e7f4] hover:bg-[#e3dac7] dark:hover:bg-[#343a44] cursor-pointer"
                      >
                        <Download className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        title="Remove paper tray"
                        onClick={() => handleDeleteTray(tray.id)}
                        className="p-1 rounded border border-red-300/60 dark:border-red-800/70 bg-[#f6dfdf] dark:bg-[#3b1d1d] text-[#9b2c2c] dark:text-[#ffb4b4] hover:opacity-90 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-1 text-[10px]">
                      <span className="text-[#46546e] dark:text-[#c4cee2] font-mono truncate">
                        {resolved.linkedCutout
                          ? `Fit: ${resolved.linkedCutout.label || resolved.linkedCutout.id} (${resolved.innerWidth.toFixed(1)}×${resolved.innerDepth.toFixed(1)})`
                          : `Standalone Grid (${resolved.innerWidth.toFixed(1)}×${resolved.innerDepth.toFixed(1)})`}
                      </span>
                      <span className="shrink-0 px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/75 text-amber-900 dark:text-amber-200 border border-amber-300/70 dark:border-amber-700/60 font-semibold text-[9px]">
                        Rim Required
                      </span>
                    </div>

                    {/* Editable Cup Opening + Center for Standalone Tray Grids */}
                    {!resolved.linkedCutout && (
                      <div className="grid grid-cols-4 gap-1.5">
                        <label>
                          <span className={LABEL_CLS}>Cup W</span>
                          <input
                            type="number"
                            min={6}
                            step={1}
                            value={tray.innerWidth}
                            onFocus={() => onPushHistory?.()}
                            onChange={(e) =>
                              handleUpdateTray(tray.id, {
                                innerWidth: Math.max(6, parseFloat(e.target.value) || 6),
                              })
                            }
                            className={INPUT_CLS}
                          />
                        </label>
                        <label>
                          <span className={LABEL_CLS}>Cup D</span>
                          <input
                            type="number"
                            min={6}
                            step={1}
                            value={tray.innerDepth}
                            onFocus={() => onPushHistory?.()}
                            onChange={(e) =>
                              handleUpdateTray(tray.id, {
                                innerDepth: Math.max(6, parseFloat(e.target.value) || 6),
                              })
                            }
                            className={INPUT_CLS}
                          />
                        </label>
                        <label>
                          <span className={LABEL_CLS}>Center X</span>
                          <input
                            type="number"
                            step={1}
                            value={tray.cx}
                            onFocus={() => onPushHistory?.()}
                            onChange={(e) =>
                              handleUpdateTray(tray.id, { cx: parseFloat(e.target.value) || 0 })
                            }
                            className={INPUT_CLS}
                          />
                        </label>
                        <label>
                          <span className={LABEL_CLS}>Center Z</span>
                          <input
                            type="number"
                            step={1}
                            value={tray.cz}
                            onFocus={() => onPushHistory?.()}
                            onChange={(e) =>
                              handleUpdateTray(tray.id, { cz: parseFloat(e.target.value) || 0 })
                            }
                            className={INPUT_CLS}
                          />
                        </label>
                      </div>
                    )}

                    {/* Cup Geometry + Mandatory Rim Flap */}
                    <div className="grid grid-cols-4 gap-1.5">
                      <label>
                        <span className={LABEL_CLS}>Rim (≥{MIN_TRAY_RIM_MM})</span>
                        <input
                          type="number"
                          min={MIN_TRAY_RIM_MM}
                          max={40}
                          step={0.5}
                          value={resolved.rimWidth}
                          onFocus={() => onPushHistory?.()}
                          onChange={(e) =>
                            handleUpdateTray(tray.id, {
                              rimWidth: clampTrayRimWidth(parseFloat(e.target.value)),
                            })
                          }
                          className={INPUT_CLS}
                        />
                      </label>
                      <label>
                        <span className={LABEL_CLS}>Depth</span>
                        <input
                          type="number"
                          min={3}
                          max={Math.max(4, deckY)}
                          step={0.5}
                          value={resolved.cupHeight}
                          onFocus={() => onPushHistory?.()}
                          onChange={(e) =>
                            handleUpdateTray(tray.id, {
                              cupHeight: Math.max(3, parseFloat(e.target.value) || 12),
                            })
                          }
                          className={INPUT_CLS}
                        />
                      </label>
                      <label>
                        <span className={LABEL_CLS}>Fit Gap</span>
                        <input
                          type="number"
                          min={0}
                          max={3}
                          step={0.1}
                          value={tray.clearanceMm ?? 0.2}
                          onFocus={() => onPushHistory?.()}
                          onChange={(e) =>
                            handleUpdateTray(tray.id, {
                              clearanceMm: Math.max(0, Math.min(3, parseFloat(e.target.value) || 0)),
                            })
                          }
                          className={INPUT_CLS}
                        />
                      </label>
                      <label>
                        <span className={LABEL_CLS}>Board</span>
                        <input
                          type="number"
                          min={0.2}
                          max={2.5}
                          step={0.05}
                          value={resolved.boardThickness}
                          onFocus={() => onPushHistory?.()}
                          onChange={(e) =>
                            handleUpdateTray(tray.id, {
                              boardThickness: Math.max(0.2, Math.min(2.5, parseFloat(e.target.value) || 0.45)),
                            })
                          }
                          className={INPUT_CLS}
                        />
                      </label>
                    </div>

                    {/* Grid / Array Controls */}
                    <div className="p-2 rounded border border-indigo-200 dark:border-indigo-700/60 bg-indigo-50/70 dark:bg-indigo-950/45 space-y-1.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-900 dark:text-indigo-200">
                          Tray Grid ({effArr.countX}×{effArr.countZ} · {totalInst})
                        </span>
                        {resolved.linkedCutout && (
                          <label className="inline-flex items-center gap-1 text-[10px] text-[#303e59] dark:text-[#e2ddd3] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={tray.syncWithCutoutArray !== false}
                              onChange={(e) =>
                                handleUpdateTray(tray.id, {
                                  syncWithCutoutArray: e.target.checked,
                                  arrayRepeat: e.target.checked
                                    ? resolved.linkedCutout?.arrayRepeat
                                    : { ...effArr },
                                })
                              }
                            />
                            <span>Sync cutout</span>
                          </label>
                        )}
                      </div>

                      <div className="grid grid-cols-5 gap-1">
                        <label>
                          <span className="text-[9px] text-[#46546e] dark:text-[#c4cee2] block">Cols X</span>
                          <input
                            type="number"
                            min={1}
                            max={24}
                            step={1}
                            value={effArr.countX}
                            onFocus={() => onPushHistory?.()}
                            onChange={(e) =>
                              handleUpdateTrayArray(
                                tray,
                                { countX: Math.max(1, Math.min(24, Math.round(parseFloat(e.target.value) || 1))) },
                                resolved.innerWidth,
                                resolved.innerDepth,
                                resolved.rimWidth
                              )
                            }
                            className={INPUT_CLS}
                          />
                        </label>
                        <label>
                          <span className="text-[9px] text-[#46546e] dark:text-[#c4cee2] block">Rows Z</span>
                          <input
                            type="number"
                            min={1}
                            max={24}
                            step={1}
                            value={effArr.countZ}
                            onFocus={() => onPushHistory?.()}
                            onChange={(e) =>
                              handleUpdateTrayArray(
                                tray,
                                { countZ: Math.max(1, Math.min(24, Math.round(parseFloat(e.target.value) || 1))) },
                                resolved.innerWidth,
                                resolved.innerDepth,
                                resolved.rimWidth
                              )
                            }
                            className={INPUT_CLS}
                          />
                        </label>
                        <label>
                          <span className="text-[9px] text-[#46546e] dark:text-[#c4cee2] block">Pitch X</span>
                          <input
                            type="number"
                            step={1}
                            value={effArr.offsetX}
                            onFocus={() => onPushHistory?.()}
                            onChange={(e) =>
                              handleUpdateTrayArray(
                                tray,
                                { offsetX: parseFloat(e.target.value) || 0 },
                                resolved.innerWidth,
                                resolved.innerDepth,
                                resolved.rimWidth
                              )
                            }
                            className={INPUT_CLS}
                          />
                        </label>
                        <label>
                          <span className="text-[9px] text-[#46546e] dark:text-[#c4cee2] block">Pitch Z</span>
                          <input
                            type="number"
                            step={1}
                            value={effArr.offsetZ}
                            onFocus={() => onPushHistory?.()}
                            onChange={(e) =>
                              handleUpdateTrayArray(
                                tray,
                                { offsetZ: parseFloat(e.target.value) || 0 },
                                resolved.innerWidth,
                                resolved.innerDepth,
                                resolved.rimWidth
                              )
                            }
                            className={INPUT_CLS}
                          />
                        </label>
                        <label>
                          <span className="text-[9px] text-[#46546e] dark:text-[#c4cee2] block">Scale</span>
                          <input
                            type="number"
                            min={0.1}
                            max={4}
                            step={0.1}
                            value={effArr.offsetScale}
                            onFocus={() => onPushHistory?.()}
                            onChange={(e) =>
                              handleUpdateTrayArray(
                                tray,
                                { offsetScale: Math.max(0.1, parseFloat(e.target.value) || 1) },
                                resolved.innerWidth,
                                resolved.innerDepth,
                                resolved.rimWidth
                              )
                            }
                            className={INPUT_CLS}
                          />
                        </label>
                      </div>

                      <div className="flex items-center justify-between pt-0.5 gap-2">
                        <label className="inline-flex items-center gap-1 text-[10px] text-[#303e59] dark:text-[#e2ddd3] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(effArr.centered)}
                            onChange={(e) =>
                              handleUpdateTrayArray(
                                tray,
                                { centered: e.target.checked },
                                resolved.innerWidth,
                                resolved.innerDepth,
                                resolved.rimWidth
                              )
                            }
                          />
                          <span>Center Grid</span>
                        </label>
                        <input
                          type="color"
                          value={tray.colorHex || '#e6dcc7'}
                          onChange={(e) => handleUpdateTray(tray.id, { colorHex: e.target.value })}
                          className="w-5 h-5 rounded border border-[#b7c3d9]/50 dark:border-[#383e48] cursor-pointer bg-transparent p-0"
                          title="Paper tray color"
                        />
                      </div>

                      {/* One-click deck hole stamper for standalone tray grids */}
                      {!resolved.linkedCutout && onCutMatchingTrayHoles && (
                        <button
                          type="button"
                          onClick={() => onCutMatchingTrayHoles(tray)}
                          className="w-full flex items-center justify-center gap-1.5 py-1 px-2 rounded border border-emerald-500/60 dark:border-emerald-600/70 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-900 dark:text-emerald-200 font-semibold text-[10px] cursor-pointer"
                        >
                          <Scissors className="w-3 h-3" />
                          <span>Cut Matching Holes in Deck</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </CollapsiblePanel>
    </>
  );
}
