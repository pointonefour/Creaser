import {
  BoxParams,
  CadEntity,
  FoamArrayModifier,
  GeneratedDieline,
  PaperRectCutout,
  PaperTrayConfig,
  SubContainerConfig,
} from '../types/dieline';
import { getCavityInteriorBounds } from './compartmentMeshEngine';
import { generateRigidBoxDieline } from './rigidBoxGenerator';

export const MIN_TRAY_RIM_MM = 4;

export const DEFAULT_SUB_CONTAINER_COLORS = ['#d8c5a3', '#c8d6c3', '#c9d2e0', '#dfcac2'];
export const DEFAULT_TRAY_COLORS = ['#e6dcc7', '#d9dfd6', '#d8dce3', '#e8d7d0'];

export function cloneSubContainers(list?: SubContainerConfig[]): SubContainerConfig[] {
  if (!Array.isArray(list)) return [];
  return list.map((s) => ({ ...s }));
}

export function clonePaperTrays(list?: PaperTrayConfig[]): PaperTrayConfig[] {
  if (!Array.isArray(list)) return [];
  return list.map((t) => ({
    ...t,
    arrayRepeat: t.arrayRepeat ? { ...t.arrayRepeat } : undefined,
  }));
}

export function clampTrayRimWidth(rimMm: number): number {
  if (!Number.isFinite(rimMm)) return MIN_TRAY_RIM_MM;
  return Math.max(MIN_TRAY_RIM_MM, Math.min(40, Number(rimMm.toFixed(2))));
}

export function createDefaultSubContainer(
  params: BoxParams,
  existing: SubContainerConfig[]
): SubContainerConfig {
  const { innerL, innerW, innerH } = getCavityInteriorBounds(params);
  const length = Math.max(20, Math.min(80, Math.round(innerL * 0.42)));
  const width = Math.max(16, Math.min(55, Math.round(innerW * 0.55)));
  const height = Math.max(14, Math.min(Math.max(14, innerH - 3), Math.round(innerH * 0.78)));
  const idx = existing.length;
  const offsetX = Math.max(-innerL * 0.3, Math.min(innerL * 0.3, (idx - 0.5) * (length * 0.25)));
  return {
    id: `sub-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name: `Sub-Box ${idx + 1} (STE)`,
    visible: true,
    colorHex: DEFAULT_SUB_CONTAINER_COLORS[idx % DEFAULT_SUB_CONTAINER_COLORS.length],
    length,
    width,
    height,
    boardThickness: Math.max(0.25, Math.min(1.5, Number((params.boardThickness * 0.65).toFixed(2)) || 0.45)),
    posX: idx === 0 ? 0 : Number(offsetX.toFixed(1)),
    posY: 0,
    posZ: 0,
    rotationYDeg: 0,
    rotationXDeg: 0,
    rotationZDeg: 0,
    foldProgress: 100,
  };
}

export function createStandaloneTrayGrid(
  params: BoxParams,
  deckY: number,
  existing: PaperTrayConfig[],
  countX = 2,
  countZ = 2
): PaperTrayConfig {
  const { innerL, innerW } = getCavityInteriorBounds(params);
  const idx = existing.length;
  const rimWidth = Math.max(MIN_TRAY_RIM_MM, 5);
  const cols = Math.max(1, countX);
  const rows = Math.max(1, countZ);
  const gap = 4;
  const rawW = (innerL - gap * (cols + 1)) / cols - rimWidth * 2;
  const rawD = (innerW - gap * (rows + 1)) / rows - rimWidth * 2;
  const innerWidth = Math.max(10, Math.min(60, Number(rawW.toFixed(1))));
  const innerDepth = Math.max(10, Math.min(60, Number(rawD.toFixed(1))));
  const cupHeight = Math.max(8, Math.min(Math.max(10, deckY - 1.5), 22));
  const offsetX = Number((innerWidth + rimWidth * 2 + gap).toFixed(1));
  const offsetZ = Number((innerDepth + rimWidth * 2 + gap).toFixed(1));

  return {
    id: `tray-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name: `Tray Grid ${idx + 1} (${cols}×${rows})`,
    visible: true,
    colorHex: DEFAULT_TRAY_COLORS[idx % DEFAULT_TRAY_COLORS.length],
    syncWithCutoutArray: false,
    innerWidth,
    innerDepth,
    cupHeight: Number(cupHeight.toFixed(1)),
    rimWidth,
    clearanceMm: 0.2,
    boardThickness: 0.45,
    cx: 0,
    cz: 0,
    arrayRepeat: {
      countX: cols,
      countZ: rows,
      offsetX,
      offsetZ,
      offsetScale: 1,
      centered: true,
    },
  };
}

export function createTrayFromRectCutout(
  rc: PaperRectCutout,
  deckY: number,
  existing: PaperTrayConfig[]
): PaperTrayConfig {
  const idx = existing.length;
  const clearance = 0.2;
  const innerW = Math.max(4, Number((rc.width - clearance * 2).toFixed(2)));
  const innerD = Math.max(4, Number((rc.depth - clearance * 2).toFixed(2)));
  const cupHeight = Math.max(6, Math.min(Math.max(8, deckY - 1.5), 24));
  const rimWidth = Math.max(MIN_TRAY_RIM_MM, 6);
  const arr: FoamArrayModifier = rc.arrayRepeat
    ? { ...rc.arrayRepeat }
    : {
        countX: 1,
        countZ: 1,
        offsetX: Number((rc.width + rimWidth * 2 + 4).toFixed(1)),
        offsetZ: Number((rc.depth + rimWidth * 2 + 4).toFixed(1)),
        offsetScale: 1,
        centered: false,
      };
  return {
    id: `tray-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name: rc.label ? `${rc.label} Tray` : `Paper Tray ${idx + 1}`,
    visible: true,
    colorHex: DEFAULT_TRAY_COLORS[idx % DEFAULT_TRAY_COLORS.length],
    sourceRectCutoutId: rc.id,
    syncWithCutoutArray: true,
    innerWidth: innerW,
    innerDepth: innerD,
    cupHeight: Number(cupHeight.toFixed(1)),
    rimWidth,
    clearanceMm: clearance,
    boardThickness: 0.45,
    cx: rc.cx,
    cz: rc.cz,
    arrayRepeat: arr,
  };
}

export function expandInsertArrayInstances(
  arr?: FoamArrayModifier
): Array<{ dx: number; dz: number; ix: number; iz: number }> {
  if (!arr) return [{ dx: 0, dz: 0, ix: 0, iz: 0 }];
  const countX = Math.max(1, Math.min(24, Math.round(arr.countX || 1)));
  const countZ = Math.max(1, Math.min(24, Math.round(arr.countZ || 1)));
  if (countX === 1 && countZ === 1) return [{ dx: 0, dz: 0, ix: 0, iz: 0 }];

  const scale = Math.max(0.05, Number.isFinite(arr.offsetScale) ? arr.offsetScale : 1);
  const stepX = (Number.isFinite(arr.offsetX) ? arr.offsetX : 0) * scale;
  const stepZ = (Number.isFinite(arr.offsetZ) ? arr.offsetZ : 0) * scale;
  const startX = arr.centered ? -((countX - 1) * stepX) * 0.5 : 0;
  const startZ = arr.centered ? -((countZ - 1) * stepZ) * 0.5 : 0;

  const out: Array<{ dx: number; dz: number; ix: number; iz: number }> = [];
  for (let ix = 0; ix < countX; ix++) {
    const dx = Number((startX + ix * stepX).toFixed(4));
    for (let iz = 0; iz < countZ; iz++) {
      const dz = Number((startZ + iz * stepZ).toFixed(4));
      out.push({ dx, dz, ix, iz });
    }
  }
  return out;
}

export interface ResolvedPaperTray {
  tray: PaperTrayConfig;
  innerWidth: number;
  innerDepth: number;
  cupHeight: number;
  rimWidth: number;
  boardThickness: number;
  cx: number;
  cz: number;
  instances: Array<{ dx: number; dz: number; ix: number; iz: number }>;
  linkedCutout: PaperRectCutout | null;
}

/**
 * Resolves a paper tray against its linked rectangular cutout (if present).
 * Enforces mandatory rim flap (>= MIN_TRAY_RIM_MM) and strictly rectangular geometry.
 */
export function resolvePaperTray(
  tray: PaperTrayConfig,
  rectCutouts: PaperRectCutout[] | undefined,
  deckY: number
): ResolvedPaperTray {
  const linked = tray.sourceRectCutoutId
    ? (rectCutouts ?? []).find((r) => r.id === tray.sourceRectCutoutId) ?? null
    : null;
  const clearance = Math.max(0, Math.min(3, Number.isFinite(tray.clearanceMm) ? tray.clearanceMm : 0.2));
  const innerWidth = linked
    ? Math.max(4, Number((linked.width - clearance * 2).toFixed(2)))
    : Math.max(4, tray.innerWidth);
  const innerDepth = linked
    ? Math.max(4, Number((linked.depth - clearance * 2).toFixed(2)))
    : Math.max(4, tray.innerDepth);
  const maxDrop = Math.max(3, deckY);
  const cupHeight = Math.max(3, Math.min(maxDrop, Number.isFinite(tray.cupHeight) ? tray.cupHeight : 18));
  const rimWidth = clampTrayRimWidth(tray.rimWidth);
  const boardThickness = Math.max(0.2, Math.min(2.5, Number.isFinite(tray.boardThickness) ? tray.boardThickness : 0.45));
  const cx = linked ? linked.cx : tray.cx;
  const cz = linked ? linked.cz : tray.cz;
  const effectiveArray =
    linked && tray.syncWithCutoutArray !== false ? linked.arrayRepeat : tray.arrayRepeat;
  const instances = expandInsertArrayInstances(effectiveArray);

  return {
    tray,
    innerWidth,
    innerDepth,
    cupHeight,
    rimWidth,
    boardThickness,
    cx,
    cz,
    instances,
    linkedCutout: linked,
  };
}

/**
 * Builds a real Straight Tuck End (STE) 2D dieline for a sub-container
 * by reusing the core STE generator engine.
 */
export function buildSubContainerDieline(
  sub: SubContainerConfig,
  baseParams: BoxParams
): GeneratedDieline {
  const subParams: BoxParams = {
    ...baseParams,
    style: 'ste',
    length: Math.max(12, sub.length),
    width: Math.max(12, sub.width),
    height: Math.max(12, sub.height),
    boardThickness: Math.max(0.2, sub.boardThickness),
    includeGlueFlaps: true,
    glueFlapLength: Math.max(8, Math.min(14, sub.width * 0.4)),
    thumbNotchRadius: Math.min(6, Math.max(3, sub.length * 0.08)),
    windowEnabled: false,
    drawerCount: 1,
    crashlockHangTab: false,
  };
  return generateRigidBoxDieline(subParams, 'all');
}

/**
 * Builds a true 2D unfolded dieline for a rectangular hanging paper tray:
 * - Central bottom floor (innerWidth x innerDepth)
 * - 4 vertical cup walls (cupHeight)
 * - 4 mandatory extended outer rim flaps (rimWidth >= MIN_TRAY_RIM_MM)
 * - 4 corner glue tabs on the Left/Right walls
 */
export function buildPaperTrayDieline(
  resolved: ResolvedPaperTray,
  _unit: BoxParams['unit']
): GeneratedDieline {
  const W = resolved.innerWidth;
  const D = resolved.innerDepth;
  const H = resolved.cupHeight;
  const R = clampTrayRimWidth(resolved.rimWidth);
  const glue = Math.max(4, Math.min(10, H * 0.45));
  const taper = Math.min(2.5, glue * 0.3);

  const hw = W / 2;
  const hd = D / 2;
  const entities: CadEntity[] = [];
  let cutLen = 0;
  let creaseLen = 0;

  const addLine = (
    layer: 'CUT' | 'CREASE',
    x1: number,
    y1: number,
    x2: number,
    y2: number
  ) => {
    const segLen = Math.hypot(x2 - x1, y2 - y1);
    if (layer === 'CUT') cutLen += segLen;
    else creaseLen += segLen;
    entities.push({
      kind: 'line',
      layer,
      x1,
      y1,
      x2,
      y2,
    });
  };

  const addPoly = (layer: 'CUT' | 'CREASE', pts: Array<[number, number]>, closed = false) => {
    for (let i = 0; i < pts.length - 1; i++) {
      addLine(layer, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
    }
    if (closed && pts.length > 2) {
      addLine(layer, pts[pts.length - 1][0], pts[pts.length - 1][1], pts[0][0], pts[0][1]);
    }
  };

  // Floor crease rectangle
  addPoly(
    'CREASE',
    [
      [-hw, -hd],
      [hw, -hd],
      [hw, hd],
      [-hw, hd],
    ],
    true
  );

  // Wall-to-rim crease lines (4 mandatory top rim folds)
  addLine('CREASE', -hw, -hd - H, hw, -hd - H); // top
  addLine('CREASE', -hw, hd + H, hw, hd + H); // bottom
  addLine('CREASE', -hw - H, -hd, -hw - H, hd); // left
  addLine('CREASE', hw + H, -hd, hw + H, hd); // right

  const rimMiter = Math.min(R * 0.65, R);

  // Top wall + mandatory extended rim flap (sits on top of deck edge so cup hangs by rim)
  addPoly('CUT', [
    [-hw, -hd],
    [-hw, -hd - H],
    [-hw - rimMiter, -hd - H - R],
    [hw + rimMiter, -hd - H - R],
    [hw, -hd - H],
    [hw, -hd],
  ]);

  // Bottom wall + mandatory extended rim flap
  addPoly('CUT', [
    [-hw, hd],
    [-hw, hd + H],
    [-hw - rimMiter, hd + H + R],
    [hw + rimMiter, hd + H + R],
    [hw, hd + H],
    [hw, hd],
  ]);

  // Left wall + mandatory extended rim flap + top/bottom corner glue tabs
  addLine('CREASE', -hw - H, -hd, -hw, -hd);
  addLine('CREASE', -hw - H, hd, -hw, hd);
  addPoly('CUT', [
    [-hw, -hd],
    [-hw - H, -hd],
    [-hw - H - R, -hd - rimMiter],
    [-hw - H - R, hd + rimMiter],
    [-hw - H, hd],
    [-hw, hd],
  ]);
  addPoly('CUT', [
    [-hw - H, -hd],
    [-hw - H + taper, -hd - glue],
    [-hw - taper, -hd - glue],
    [-hw, -hd],
  ]);
  addPoly('CUT', [
    [-hw - H, hd],
    [-hw - H + taper, hd + glue],
    [-hw - taper, hd + glue],
    [-hw, hd],
  ]);

  // Right wall + mandatory extended rim flap + top/bottom corner glue tabs
  addLine('CREASE', hw, -hd, hw + H, -hd);
  addLine('CREASE', hw, hd, hw + H, hd);
  addPoly('CUT', [
    [hw, -hd],
    [hw + H, -hd],
    [hw + H + R, -hd - rimMiter],
    [hw + H + R, hd + rimMiter],
    [hw + H, hd],
    [hw, hd],
  ]);
  addPoly('CUT', [
    [hw, -hd],
    [hw + taper, -hd - glue],
    [hw + H - taper, -hd - glue],
    [hw + H, -hd],
  ]);
  addPoly('CUT', [
    [hw, hd],
    [hw + taper, hd + glue],
    [hw + H - taper, hd + glue],
    [hw + H, hd],
  ]);

  const totalW = W + 2 * (H + R);
  const totalH = D + 2 * (H + R);
  const pad = 12;

  return {
    entities,
    bounds: {
      minX: -totalW / 2,
      minY: -totalH / 2,
      maxX: totalW / 2,
      maxY: totalH / 2,
      width: totalW,
      height: totalH,
    },
    sheetBounds: {
      minX: -totalW / 2 - pad,
      minY: -totalH / 2 - pad,
      maxX: totalW / 2 + pad,
      maxY: totalH / 2 + pad,
      width: totalW + pad * 2,
      height: totalH + pad * 2,
    },
    components: [
      {
        id: resolved.tray.id,
        code: 'TRAY',
        name: `${resolved.tray.name} (Rim ${R.toFixed(1)}mm)`,
        innerDimensions: { l: W, w: D, h: H },
        outerDimensions: {
          l: W + 2 * R,
          w: D + 2 * R,
          h: H + resolved.boardThickness,
        },
        flatBlankWidth: totalW,
        flatBlankHeight: totalH,
        creaseOffset: resolved.boardThickness,
        vGrooveKerf: 0,
        cutLengthMm: cutLen,
        creaseLengthMm: creaseLen,
        areaSqM: (totalW * totalH) / 1_000_000,
        notes: `Hanging rectangular cup tray (${resolved.instances.length} inst.) with mandatory ${R.toFixed(1)} mm top rim flange.`,
      },
    ],
    wrapPlacements: [],
    compensationSummary: {
      method: 'double-crease',
      boardThickness: resolved.boardThickness,
      vGrooveDepth: 0,
      vGrooveKerf: 0,
      bendAllowance: resolved.boardThickness * 0.4,
      doubleCreaseGap: 0,
      hingeGutter: 0,
      lidInnerOffset: 0,
    },
  };
}
