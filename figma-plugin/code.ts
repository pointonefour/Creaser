/**
 * Creaser for Figma — Sandbox Main (`code.ts`)
 *
 * Imports the exact pure TypeScript CAD engine from `../src/engine/core.ts`
 * (zero React, DOM, or Three.js). Generates editable, print-accurate vector
 * dielines with `pluginData` panel IDs and exports `.creaser.json` packages
 * containing embedded per-panel SVG or PNG artwork for Creaser 3D preview.
 */

import {
  DEFAULT_BOX_PARAMS,
  buildCreaserDocument,
  computeStructureSignature,
  generateRigidBoxDieline,
  getAvailableWrapTargets,
  getDefaultWrapTargetForStyle,
  getWrapTemplateLayout,
  type BoxParams,
  type BoxStyle,
  type CadEntity,
  type CreaserDocumentArtworkItem,
  type LayerName,
  type WrapTargetId,
} from '../src/engine/core';

/** Exact PostScript point / Figma pixel factor: 72 px per inch = 2.83464567 px/mm */
const MM_TO_PX = 72 / 25.4;

const PLUGIN_KEY_ROOT = 'creaserRoot';
const PLUGIN_KEY_PARAMS = 'creaserParams';
const PLUGIN_KEY_WRAP_TARGET = 'creaserWrapTarget';
const PLUGIN_KEY_SIG = 'creaserStructureSig';
const PLUGIN_KEY_STRUCT_HASH = 'creaserVectorCheck';
const PLUGIN_KEY_PANEL_ID = 'creaserPanelId';
const PLUGIN_KEY_PANEL_META = 'creaserPanelMeta';
const PLUGIN_KEY_HANDOFF = 'creaserHandoffMeta';
const STORAGE_KEY_APP_URL = 'creaserAppUrl';
const STORAGE_KEY_THEME = 'creaserTheme';
const DEFAULT_APP_URL = 'https://creaser-rigid-box.vercel.app';
const DIELINE_MASK_NAME = 'Dieline Mask (Cut Line)';

interface HandoffMeta {
  id: string;
  editToken: string;
  appUrl: string;
}

function normalizeAppUrl(raw: string): string | null {
  const trimmed = String(raw || '').trim().replace(/\/+$/, '');
  const m = trimmed.match(/^(https:\/\/[a-zA-Z0-9.-]+(?::\d+)?|http:\/\/localhost(?::\d+)?)(?:\/.*)?$/);
  return m ? m[1] : null;
}

function readHandoffMeta(root: FrameNode): HandoffMeta | null {
  try {
    const raw = root.getPluginData(PLUGIN_KEY_HANDOFF);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<HandoffMeta>;
    if (
      typeof parsed.id === 'string' &&
      typeof parsed.editToken === 'string' &&
      typeof parsed.appUrl === 'string'
    ) {
      return { id: parsed.id, editToken: parsed.editToken, appUrl: parsed.appUrl };
    }
    return null;
  } catch {
    return null;
  }
}

const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function bytesToBase64(bytes: Uint8Array): string {
  let out = '';
  const len = bytes.length;
  for (let i = 0; i < len; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < len ? bytes[i + 1] : 0;
    const b2 = i + 2 < len ? bytes[i + 2] : 0;
    out += BASE64_CHARS[b0 >> 2];
    out += BASE64_CHARS[((b0 & 3) << 4) | (b1 >> 4)];
    out += i + 1 < len ? BASE64_CHARS[((b1 & 15) << 2) | (b2 >> 6)] : '=';
    out += i + 2 < len ? BASE64_CHARS[b2 & 63] : '=';
  }
  return out;
}

function utf8ToBase64(str: string): string {
  const bytes: number[] = [];
  for (let i = 0; i < str.length; i++) {
    let code = str.charCodeAt(i);
    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code < 0xd800 || code >= 0xe000) {
      bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    } else {
      i++;
      code = 0x10000 + (((code & 0x3ff) << 10) | (str.charCodeAt(i) & 0x3ff));
      bytes.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f)
      );
    }
  }
  return bytesToBase64(new Uint8Array(bytes));
}

function fmt(n: number): string {
  return (Math.round(n * 100) / 100).toString();
}

/**
 * Converts a CAD arc into one or more cubic Bezier segments so Figma's
 * VectorPath API renders clean editable curves without requiring SVG arc commands.
 */
function arcToCubicCommands(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number,
  counterClockwise = false
): string {
  let delta = endAngle - startAngle;
  if (counterClockwise && delta > 0) delta -= Math.PI * 2;
  if (!counterClockwise && delta < 0) delta += Math.PI * 2;
  if (Math.abs(delta) < 1e-5) return '';

  const segs = Math.max(1, Math.ceil(Math.abs(delta) / (Math.PI / 2)));
  const step = delta / segs;
  let a0 = startAngle;
  let d = `M ${fmt(cx + r * Math.cos(a0))} ${fmt(cy + r * Math.sin(a0))}`;

  for (let i = 0; i < segs; i++) {
    const a1 = a0 + step;
    const k = (4 / 3) * Math.tan(step / 4);
    const cos0 = Math.cos(a0);
    const sin0 = Math.sin(a0);
    const cos1 = Math.cos(a1);
    const sin1 = Math.sin(a1);
    const x1 = cx + r * (cos0 - k * sin0);
    const y1 = cy + r * (sin0 + k * cos0);
    const x2 = cx + r * (cos1 + k * sin1);
    const y2 = cy + r * (sin1 - k * cos1);
    const ex = cx + r * cos1;
    const ey = cy + r * sin1;
    d += ` C ${fmt(x1)} ${fmt(y1)} ${fmt(x2)} ${fmt(y2)} ${fmt(ex)} ${fmt(ey)}`;
    a0 = a1;
  }
  return d;
}

function buildLayerVectorPathData(
  entities: CadEntity[],
  layers: LayerName[],
  offsetX: number,
  offsetY: number
): string {
  const parts: string[] = [];
  for (const e of entities) {
    if (!layers.includes(e.layer)) continue;
    if (e.kind === 'line') {
      const x1 = (e.x1 - offsetX) * MM_TO_PX;
      const y1 = (e.y1 - offsetY) * MM_TO_PX;
      const x2 = (e.x2 - offsetX) * MM_TO_PX;
      const y2 = (e.y2 - offsetY) * MM_TO_PX;
      parts.push(`M ${fmt(x1)} ${fmt(y1)} L ${fmt(x2)} ${fmt(y2)}`);
    } else if (e.kind === 'arc') {
      const cx = (e.cx - offsetX) * MM_TO_PX;
      const cy = (e.cy - offsetY) * MM_TO_PX;
      const r = e.r * MM_TO_PX;
      const arc = arcToCubicCommands(cx, cy, r, e.startAngle, e.endAngle, e.counterClockwise);
      if (arc) parts.push(arc);
    } else if (e.kind === 'circle') {
      const cx = (e.cx - offsetX) * MM_TO_PX;
      const cy = (e.cy - offsetY) * MM_TO_PX;
      const r = e.r * MM_TO_PX;
      parts.push(arcToCubicCommands(cx, cy, r, 0, Math.PI * 2, false) + ' Z');
    }
  }
  return parts.join(' ');
}

function hexToRgb(hex: string): RGB {
  const clean = hex.replace('#', '');
  const n = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
  return {
    r: ((n >> 16) & 255) / 255,
    g: ((n >> 8) & 255) / 255,
    b: (n & 255) / 255,
  };
}

function styleLabel(style: BoxStyle): string {
  const map: Record<BoxStyle, string> = {
    rsc: 'RSC 0201',
    telescoping: 'Telescoping Lid & Base',
    shoulder: 'Neck / Shoulder',
    magnetic: 'Magnetic Book',
    drawer: 'Drawer Sleeve',
    rte: 'Reverse Tuck End',
    ste: 'Straight Tuck End',
    crashlock: 'Crash-Lock Bottom',
    reft: 'Roll-End Front Tuck',
    bag: 'Paper Bag',
    gable: 'Gable Box',
  };
  return map[style] ?? style;
}

function buildWrapOutlinePathData(
  outline: Array<[number, number]>,
  sheetWidth: number,
  sheetHeight: number
): string {
  if (outline.length < 3) {
    const w = sheetWidth * MM_TO_PX;
    const h = sheetHeight * MM_TO_PX;
    return `M 0 0 L ${fmt(w)} 0 L ${fmt(w)} ${fmt(h)} L 0 ${fmt(h)} Z`;
  }
  const cmds: string[] = [];
  for (let i = 0; i < outline.length; i++) {
    const x = (outline[i][0] + sheetWidth / 2) * MM_TO_PX;
    const y = (outline[i][1] + sheetHeight / 2) * MM_TO_PX;
    cmds.push(`${i === 0 ? 'M' : 'L'} ${fmt(x)} ${fmt(y)}`);
  }
  cmds.push('Z');
  return cmds.join(' ');
}

function createDielineMaskVector(
  outline: Array<[number, number]>,
  sheetWidth: number,
  sheetHeight: number,
  name = DIELINE_MASK_NAME
): VectorNode {
  const mask = figma.createVector();
  mask.name = name;
  mask.vectorPaths = [
    {
      windingRule: 'NONZERO',
      data: buildWrapOutlinePathData(outline, sheetWidth, sheetHeight),
    },
  ];
  mask.fills = [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 } }];
  mask.strokes = [];
  mask.isMask = true;
  try {
    mask.maskType = 'VECTOR';
  } catch {
    // Older Figma runtimes fall back cleanly to default ALPHA mask with solid white fill.
  }
  return mask;
}

function getVisibleFills(node: SceneNode): Paint[] {
  if (!('fills' in node) || !Array.isArray(node.fills)) return [];
  return node.fills.filter((p) => p.visible !== false);
}

function clonePaints(paints: Paint[]): Paint[] {
  return paints.map((paint) => {
    const copy = JSON.parse(JSON.stringify(paint)) as Record<string, unknown>;
    delete copy.boundVariables;
    return copy as unknown as Paint;
  });
}

function cloneEffects(effects: readonly Effect[]): Effect[] {
  return effects
    .filter((ef) => ef.visible !== false)
    .map((ef) => {
      const copy = JSON.parse(JSON.stringify(ef)) as Record<string, unknown>;
      delete copy.boundVariables;
      return copy as unknown as Effect;
    });
}

function applyContainerStyle(src: FrameNode, dst: FrameNode | RectangleNode, includeStrokes = true) {
  try {
    dst.opacity = typeof src.opacity === 'number' ? src.opacity : 1;
  } catch {
    // ignore
  }
  try {
    if ('blendMode' in src && src.blendMode) {
      dst.blendMode = src.blendMode;
    }
  } catch {
    // ignore
  }
  try {
    if (Array.isArray(src.effects) && src.effects.length > 0) {
      dst.effects = cloneEffects(src.effects);
    }
  } catch {
    // ignore
  }
  if (includeStrokes) {
    try {
      if (Array.isArray(src.strokes) && src.strokes.length > 0) {
        const visibleStrokes = src.strokes.filter((s) => s.visible !== false);
        if (visibleStrokes.length > 0) {
          dst.strokes = clonePaints(visibleStrokes);
          if (typeof src.strokeWeight === 'number') dst.strokeWeight = src.strokeWeight;
          if (src.strokeAlign) dst.strokeAlign = src.strokeAlign;
          if (Array.isArray(src.dashPattern)) dst.dashPattern = [...src.dashPattern];
        }
      }
    } catch {
      // ignore
    }
  }
}

interface AbsRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

function rectsOverlap(a: AbsRect, b: AbsRect): boolean {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function getSheetTransformInfo(root: FrameNode, sheetX: number, sheetY: number, sheetW: number, sheetH: number) {
  const rt = root.absoluteTransform;
  const sheetAbsX = rt[0][2] + sheetX;
  const sheetAbsY = rt[1][2] + sheetY;
  return {
    rootAbsX: rt[0][2],
    rootAbsY: rt[1][2],
    sheetAbsRect: {
      x: sheetAbsX,
      y: sheetAbsY,
      width: sheetW,
      height: sheetH,
    } as AbsRect,
  };
}

function findOverlappingExternalLayers(
  root: FrameNode,
  sheetAbsRect: AbsRect
): { behind: SceneNode[]; front: SceneNode[] } {
  const parent = root.parent;
  if (!parent || !('children' in parent)) return { behind: [], front: [] };
  const rootIndex = parent.children.indexOf(root);
  const behind: SceneNode[] = [];
  const front: SceneNode[] = [];
  for (let i = 0; i < parent.children.length; i++) {
    if (i === rootIndex) continue;
    const node = parent.children[i];
    if (!node.visible) continue;
    if ('isMask' in node && node.isMask) continue;
    // Skip other Creaser dieline frames on the same page
    if (node.type === 'FRAME' && node.getPluginData(PLUGIN_KEY_ROOT) === '1') continue;
    const bb = node.absoluteBoundingBox;
    if (!bb || bb.width <= 0 || bb.height <= 0) continue;
    if (rectsOverlap(bb, sheetAbsRect)) {
      if (i < rootIndex) behind.push(node);
      else front.push(node);
    }
  }
  return { behind, front };
}

function isDefaultWhiteFills(fills: Paint[]): boolean {
  if (fills.length === 0) return true;
  if (fills.length !== 1) return false;
  const f = fills[0];
  if (f.type !== 'SOLID') return false;
  if ((f.opacity ?? 1) < 0.999) return false;
  return f.color.r >= 0.995 && f.color.g >= 0.995 && f.color.b >= 0.995;
}

function isDefaultPanelGuideStroke(node: FrameNode): boolean {
  if (!Array.isArray(node.strokes) || node.strokes.length !== 1) return false;
  const s = node.strokes[0];
  if (s.type !== 'SOLID') return false;
  const op = s.opacity ?? 1;
  if (Math.abs(op - 0.25) > 0.03) return false;
  if (typeof node.strokeWeight !== 'number' || node.strokeWeight > 1.05) return false;
  if (!Array.isArray(node.dashPattern) || node.dashPattern.length !== 2) return false;
  return node.dashPattern[0] === 3 && node.dashPattern[1] === 3;
}

function makeVectorNode(
  name: string,
  pathData: string,
  colorHex: string,
  strokeWeight: number,
  dashPattern?: number[]
): VectorNode | null {
  if (!pathData.trim()) return null;
  const vec = figma.createVector();
  vec.name = name;
  vec.vectorPaths = [{ windingRule: 'NONZERO', data: pathData }];
  vec.fills = [];
  vec.strokes = [{ type: 'SOLID', color: hexToRgb(colorHex) }];
  vec.strokeWeight = strokeWeight;
  vec.strokeJoin = 'ROUND';
  vec.strokeCap = 'ROUND';
  if (dashPattern && dashPattern.length > 0) {
    vec.dashPattern = dashPattern;
  }
  return vec;
}

function findActiveCreaserRoot(): FrameNode | null {
  const sel = figma.currentPage.selection;
  for (const node of sel) {
    let cur: BaseNode | null = node;
    while (cur && cur.type !== 'PAGE') {
      if (cur.type === 'FRAME' && cur.getPluginData(PLUGIN_KEY_ROOT) === '1') {
        return cur;
      }
      cur = cur.parent;
    }
  }
  const found = figma.currentPage.children.find(
    (n): n is FrameNode => n.type === 'FRAME' && n.getPluginData(PLUGIN_KEY_ROOT) === '1'
  );
  return found ?? null;
}

function computeVectorCheckString(root: FrameNode): string {
  const sigParts: string[] = [];
  for (const layerName of ['Cut Lines', 'Crease Lines']) {
    const group = root.findOne((n) => n.name === layerName && n.type === 'FRAME');
    if (!group || group.type !== 'FRAME') continue;
    for (const child of group.children) {
      if (child.type === 'VECTOR') {
        const vp = child.vectorPaths.map((p) => p.data.length).join(',');
        sigParts.push(
          `${layerName}:${Math.round(child.x)},${Math.round(child.y)},${Math.round(child.width)},${Math.round(child.height)},${vp}`
        );
      }
    }
  }
  return sigParts.join('|');
}

const RESERVED_GROUP_NAMES = new Set([
  'Bleed',
  'Safe Area',
  'Glue Areas',
  'Panel Artwork',
  'Crease Lines',
  'Cut Lines',
  'Dimensions',
  'Notes',
]);

const WRAP_BG_LAYER_NAME = 'Wrap Background (Fill / Gradient)';

function inspectRoot(root: FrameNode) {
  const rawParams = root.getPluginData(PLUGIN_KEY_PARAMS);
  const wrapTarget = (root.getPluginData(PLUGIN_KEY_WRAP_TARGET) || 'carton') as WrapTargetId;
  const origCheck = root.getPluginData(PLUGIN_KEY_STRUCT_HASH);
  const curCheck = computeVectorCheckString(root);
  const structureModified = Boolean(origCheck && curCheck && origCheck !== curCheck);

  const panels: Array<{ id: string; label: string; w: number; h: number; hasArtwork: boolean }> = [];
  const artGroup = root.findOne((n) => n.name === 'Panel Artwork' && n.type === 'FRAME');
  let hasSheetArtwork = !isDefaultWhiteFills(getVisibleFills(root));

  if (artGroup && artGroup.type === 'FRAME') {
    if (getVisibleFills(artGroup).length > 0) {
      hasSheetArtwork = true;
    }
    for (const child of artGroup.children) {
      if (!child.visible) continue;
      if ('isMask' in child && child.isMask) continue;

      if (child.type === 'FRAME') {
        const panelId = child.getPluginData(PLUGIN_KEY_PANEL_ID);
        if (panelId) {
          let meta: { label?: string; w?: number; h?: number } = {};
          try {
            meta = JSON.parse(child.getPluginData(PLUGIN_KEY_PANEL_META) || '{}');
          } catch {
            meta = {};
          }
          const panelHasArt = child.children.length > 0 || getVisibleFills(child).length > 0;
          if (panelHasArt) hasSheetArtwork = true;
          panels.push({
            id: panelId,
            label: meta.label || child.name,
            w: meta.w || Number((child.width / MM_TO_PX).toFixed(1)),
            h: meta.h || Number((child.height / MM_TO_PX).toFixed(1)),
            hasArtwork: panelHasArt,
          });
          continue;
        }
      }

      if (child.name === WRAP_BG_LAYER_NAME) {
        if (getVisibleFills(child).length > 0) hasSheetArtwork = true;
      } else {
        hasSheetArtwork = true;
      }
    }
  }

  for (const child of root.children) {
    if (!child.visible || RESERVED_GROUP_NAMES.has(child.name)) continue;
    hasSheetArtwork = true;
    break;
  }

  let params: BoxParams | null = null;
  try {
    params = rawParams ? (JSON.parse(rawParams) as BoxParams) : null;
  } catch {
    params = null;
  }

  let overlappingLayerCount = 0;
  if (params) {
    try {
      const dieline = generateRigidBoxDieline(params);
      const layout = getWrapTemplateLayout(params, wrapTarget);
      const padMm = 18;
      const minX = dieline.bounds.minX - padMm;
      const minY = dieline.bounds.minY - padMm;
      const placement =
        dieline.wrapPlacements.find((p) => p.targetId === wrapTarget) ?? dieline.wrapPlacements[0];
      const anchorX = placement ? placement.centerX : dieline.bounds.minX + dieline.bounds.width / 2;
      const anchorY = placement ? placement.centerY : dieline.bounds.minY + dieline.bounds.height / 2;
      const sheetX = (anchorX - layout.sheetWidth / 2 - minX) * MM_TO_PX;
      const sheetY = (anchorY - layout.sheetHeight / 2 - minY) * MM_TO_PX;
      const sheetW = Math.max(4, layout.sheetWidth * MM_TO_PX);
      const sheetH = Math.max(4, layout.sheetHeight * MM_TO_PX);
      const { sheetAbsRect } = getSheetTransformInfo(root, sheetX, sheetY, sheetW, sheetH);
      const ext = findOverlappingExternalLayers(root, sheetAbsRect);
      overlappingLayerCount = ext.behind.length + ext.front.length;
      if (overlappingLayerCount > 0) hasSheetArtwork = true;
    } catch {
      overlappingLayerCount = 0;
    }
  }

  const handoff = readHandoffMeta(root);
  const handoffPreviewUrl = handoff ? `${handoff.appUrl}/?import=${handoff.id}` : null;

  return {
    rootName: root.name,
    params,
    wrapTarget,
    structureModified,
    hasSheetArtwork,
    overlappingLayerCount,
    handoffPreviewUrl,
    handoffAppUrl: handoff ? handoff.appUrl : null,
    panels,
  };
}

let cachedAppUrl = DEFAULT_APP_URL;
let cachedTheme: 'light' | 'dark' = 'light';

function postSelectionStatus() {
  const root = findActiveCreaserRoot();
  if (!root) {
    figma.ui.postMessage({ type: 'status', hasRoot: false, appUrl: cachedAppUrl, theme: cachedTheme });
    return;
  }
  const info = inspectRoot(root);
  figma.ui.postMessage({
    type: 'status',
    hasRoot: true,
    appUrl: cachedAppUrl,
    theme: cachedTheme,
    ...info,
  });
}

async function generateDielineFrame(
  rawParams: Partial<BoxParams>,
  requestedTarget?: WrapTargetId,
  includeGuides = true
) {
  await figma.loadFontAsync({ family: 'Inter', style: 'Regular' });
  await figma.loadFontAsync({ family: 'Inter', style: 'Medium' });

  const params: BoxParams = {
    ...DEFAULT_BOX_PARAMS,
    ...rawParams,
  };

  const dieline = generateRigidBoxDieline(params);
  const availableTargets = getAvailableWrapTargets(params.style);
  const wrapTarget: WrapTargetId =
    requestedTarget && availableTargets.some((t) => t.id === requestedTarget)
      ? requestedTarget
      : getDefaultWrapTargetForStyle(params.style);
  const layout = getWrapTemplateLayout(params, wrapTarget);

  const padMm = 18;
  const minX = dieline.bounds.minX - padMm;
  const minY = dieline.bounds.minY - padMm;
  const totalW = Math.max(100, dieline.bounds.width + padMm * 2);
  const totalH = Math.max(100, dieline.bounds.height + padMm * 2);

  const root = figma.createFrame();
  root.name = `Creaser — ${styleLabel(params.style)} (${params.length}×${params.width}×${params.height} ${params.unit})`;
  root.resize(totalW * MM_TO_PX, totalH * MM_TO_PX);
  root.fills = [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 } }];
  root.strokes = [{ type: 'SOLID', color: hexToRgb('#cbd5e1') }];
  root.strokeWeight = 1;
  root.clipsContent = false;

  const makeGroup = (name: string) => {
    const f = figma.createFrame();
    f.name = name;
    f.resize(root.width, root.height);
    f.fills = [];
    f.clipsContent = false;
    root.appendChild(f);
    return f;
  };

  const bleedGroup = makeGroup('Bleed');
  const safeGroup = makeGroup('Safe Area');
  const glueGroup = makeGroup('Glue Areas');
  const artGroup = makeGroup('Panel Artwork');
  const creaseGroup = makeGroup('Crease Lines');
  const cutGroup = makeGroup('Cut Lines');
  const dimGroup = makeGroup('Dimensions');
  const notesGroup = makeGroup('Notes');

  const bleedVec = makeVectorNode(
    'Bleed Outline',
    buildLayerVectorPathData(dieline.entities, ['BLEED'], minX, minY),
    '#16a34a',
    1,
    [4, 4]
  );
  if (bleedVec) bleedGroup.appendChild(bleedVec);
  bleedGroup.visible = includeGuides;

  const safeVec = makeVectorNode(
    'Safe Zone Outline',
    buildLayerVectorPathData(dieline.entities, ['ADVERT_ZONE'], minX, minY),
    '#15803d',
    0.85,
    [6, 3]
  );
  if (safeVec) safeGroup.appendChild(safeVec);
  safeGroup.visible = includeGuides;

  const creaseVec = makeVectorNode(
    'Crease & Fold Lines',
    buildLayerVectorPathData(dieline.entities, ['CREASE', 'FOLD'], minX, minY),
    '#1d4ed8',
    1,
    [5, 4]
  );
  if (creaseVec) creaseGroup.appendChild(creaseVec);

  const cutVec = makeVectorNode(
    'Cut Lines',
    buildLayerVectorPathData(dieline.entities, ['CUT', 'WRAP_CUT'], minX, minY),
    '#dc2626',
    1.25
  );
  if (cutVec) cutGroup.appendChild(cutVec);

  // Compute exact wrap sheet frame aligned to the matching wrap placement
  const placement =
    dieline.wrapPlacements.find((p) => p.targetId === wrapTarget) ?? dieline.wrapPlacements[0];
  const anchorX = placement ? placement.centerX : dieline.bounds.minX + dieline.bounds.width / 2;
  const anchorY = placement ? placement.centerY : dieline.bounds.minY + dieline.bounds.height / 2;
  const sheetX = (anchorX - layout.sheetWidth / 2 - minX) * MM_TO_PX;
  const sheetY = (anchorY - layout.sheetHeight / 2 - minY) * MM_TO_PX;
  const sheetW = Math.max(4, layout.sheetWidth * MM_TO_PX);
  const sheetH = Math.max(4, layout.sheetHeight * MM_TO_PX);

  // Clip all live wrap artwork cleanly to the exact cut-line polygon
  artGroup.x = sheetX;
  artGroup.y = sheetY;
  artGroup.resize(sheetW, sheetH);
  artGroup.clipsContent = true;

  const liveMask = createDielineMaskVector(
    layout.wrapOutline,
    layout.sheetWidth,
    layout.sheetHeight
  );
  liveMask.locked = true;
  artGroup.appendChild(liveMask);

  const bgRect = figma.createRectangle();
  bgRect.name = WRAP_BG_LAYER_NAME;
  bgRect.x = 0;
  bgRect.y = 0;
  bgRect.resize(sheetW, sheetH);
  bgRect.fills = [];
  bgRect.strokes = [];
  artGroup.appendChild(bgRect);

  // Place editable unclipped Panel Artwork frames (clipped by the master dieline mask above) & glue zones
  for (const p of layout.panels) {
    const pf = figma.createFrame();
    pf.name = `${p.label} [${p.id}]`;
    pf.x = (p.x + layout.sheetWidth / 2) * MM_TO_PX;
    pf.y = (p.y + layout.sheetHeight / 2) * MM_TO_PX;
    pf.resize(Math.max(4, p.w * MM_TO_PX), Math.max(4, p.h * MM_TO_PX));
    pf.fills = [];
    pf.strokes = [{ type: 'SOLID', color: hexToRgb('#1d4ed8'), opacity: 0.25 }];
    pf.strokeWeight = 0.75;
    pf.dashPattern = [3, 3];
    pf.clipsContent = false;
    pf.setPluginData(PLUGIN_KEY_PANEL_ID, p.id);
    pf.setPluginData(
      PLUGIN_KEY_PANEL_META,
      JSON.stringify({
        id: p.id,
        targetId: wrapTarget,
        label: p.label,
        role: p.role,
        x: p.x,
        y: p.y,
        w: p.w,
        h: p.h,
      })
    );
    artGroup.appendChild(pf);

    const lbl = figma.createText();
    lbl.fontName = { family: 'Inter', style: 'Regular' };
    lbl.fontSize = Math.max(8, Math.min(11, Math.min(pf.width, pf.height) * 0.1));
    lbl.characters = `${p.label} (${Math.round(p.w)}×${Math.round(p.h)})`;
    lbl.fills = [{ type: 'SOLID', color: hexToRgb('#1e40af'), opacity: 0.65 }];
    lbl.x = sheetX + pf.x + 6;
    lbl.y = sheetY + pf.y + 6;
    dimGroup.appendChild(lbl);
  }

  for (const sz of layout.shadowZones ?? []) {
    if (sz.kind === 'glue' && sz.rect) {
      const gr = figma.createRectangle();
      gr.name = sz.label;
      gr.x = (anchorX + sz.rect.x - minX) * MM_TO_PX;
      gr.y = (anchorY + sz.rect.y - minY) * MM_TO_PX;
      gr.resize(Math.max(2, sz.rect.w * MM_TO_PX), Math.max(2, sz.rect.h * MM_TO_PX));
      gr.fills = [{ type: 'SOLID', color: hexToRgb('#304bb6'), opacity: 0.08 }];
      gr.strokes = [{ type: 'SOLID', color: hexToRgb('#304bb6'), opacity: 0.35 }];
      gr.strokeWeight = 0.75;
      glueGroup.appendChild(gr);
    }
  }

  const note = figma.createText();
  note.fontName = { family: 'Inter', style: 'Medium' };
  note.fontSize = 10;
  note.fills = [{ type: 'SOLID', color: hexToRgb('#334155') }];
  note.characters = [
    `CREASER — ${styleLabel(params.style).toUpperCase()}`,
    `L×W×H: ${params.length}×${params.width}×${params.height} ${params.unit} | Board: ${params.boardThickness} mm | Wrap: ${params.wrapThickness} mm`,
    `Artwork inside "Panel Artwork" is clipped automatically to the cut line. Bleeds, gradients, and textures export directly to 3D.`,
  ].join('\n');
  note.x = 14;
  note.y = root.height - 52;
  notesGroup.appendChild(note);

  // Lock structural groups by default so artwork edits don't accidentally warp the fold lines
  cutGroup.locked = true;
  creaseGroup.locked = true;
  bleedGroup.locked = true;
  safeGroup.locked = true;
  glueGroup.locked = true;
  dimGroup.locked = true;
  notesGroup.locked = true;

  const sig = computeStructureSignature(dieline.entities);
  root.setPluginData(PLUGIN_KEY_ROOT, '1');
  root.setPluginData(PLUGIN_KEY_PARAMS, JSON.stringify(params));
  root.setPluginData(PLUGIN_KEY_WRAP_TARGET, wrapTarget);
  root.setPluginData(PLUGIN_KEY_SIG, sig);
  root.setPluginData(PLUGIN_KEY_STRUCT_HASH, computeVectorCheckString(root));

  // Place cleanly beside existing frames
  const vp = figma.viewport.center;
  root.x = vp.x - root.width / 2;
  root.y = vp.y - root.height / 2;

  figma.currentPage.appendChild(root);
  figma.currentPage.selection = [root];
  figma.viewport.scrollAndZoomIntoView([root]);

  postSelectionStatus();
  figma.notify(`Generated ${styleLabel(params.style)} dieline (${layout.panels.length} panels).`);
}

async function exportCreaserJson(
  format: 'SVG' | 'PNG',
  mode: 'download' | 'handoff' = 'download',
  targetAppUrl = DEFAULT_APP_URL
) {
  const root = findActiveCreaserRoot();
  if (!root) {
    figma.ui.postMessage({ type: 'error', message: 'Select or generate a Creaser dieline frame first.' });
    return;
  }

  const info = inspectRoot(root);
  if (!info.params) {
    figma.ui.postMessage({ type: 'error', message: 'Missing structural metadata on this Creaser frame.' });
    return;
  }

  const dieline = generateRigidBoxDieline(info.params);
  const layout = getWrapTemplateLayout(info.params, info.wrapTarget);
  const artwork: CreaserDocumentArtworkItem[] = [];

  const padMm = 18;
  const minX = dieline.bounds.minX - padMm;
  const minY = dieline.bounds.minY - padMm;
  const placement =
    dieline.wrapPlacements.find((p) => p.targetId === info.wrapTarget) ?? dieline.wrapPlacements[0];
  const anchorX = placement ? placement.centerX : dieline.bounds.minX + dieline.bounds.width / 2;
  const anchorY = placement ? placement.centerY : dieline.bounds.minY + dieline.bounds.height / 2;
  const sheetX = (anchorX - layout.sheetWidth / 2 - minX) * MM_TO_PX;
  const sheetY = (anchorY - layout.sheetHeight / 2 - minY) * MM_TO_PX;
  const sheetW = Math.max(4, layout.sheetWidth * MM_TO_PX);
  const sheetH = Math.max(4, layout.sheetHeight * MM_TO_PX);

  const artGroup = root.findOne((n) => n.name === 'Panel Artwork' && n.type === 'FRAME');

  // Compose a temporary full-sheet frame masked strictly by the dieline cut contour
  const exportFrame = figma.createFrame();
  exportFrame.name = '__CreaserExportTemp__';
  exportFrame.resize(sheetW, sheetH);
  exportFrame.x = root.x + root.width + 200;
  exportFrame.y = root.y;
  exportFrame.fills = [];
  exportFrame.strokes = [];
  exportFrame.clipsContent = true;

  let hasExportContent = false;
  try {
    // Child 0: exact cut-line clip mask so bleeds inside the die stay intact and outside is cut cleanly
    const clipMask = createDielineMaskVector(
      layout.wrapOutline,
      layout.sheetWidth,
      layout.sheetHeight,
      '__CreaserCutMask__'
    );
    exportFrame.appendChild(clipMask);

    // Discover visible page-level sibling layers that overlap the dieline sheet
    // (preserves logos, backgrounds, textures, or text dropped over/behind a locked dieline!)
    const { rootAbsX, rootAbsY, sheetAbsRect } = getSheetTransformInfo(root, sheetX, sheetY, sheetW, sheetH);
    const externalLayers = findOverlappingExternalLayers(root, sheetAbsRect);

    // 1. Preserve root frame background fill/gradient/image, effects, blend mode & custom stroke if modified
    const rootFills = getVisibleFills(root);
    const rootHasCustomStroke =
      Array.isArray(root.strokes) &&
      root.strokes.some((s) => s.visible !== false && !(s.type === 'SOLID' && s.color.r > 0.78 && s.color.g > 0.82 && s.color.b > 0.86));
    if (!isDefaultWhiteFills(rootFills) || rootHasCustomStroke) {
      const rootBg = figma.createRectangle();
      rootBg.x = -sheetX;
      rootBg.y = -sheetY;
      rootBg.resize(root.width, root.height);
      rootBg.fills = !isDefaultWhiteFills(rootFills) ? clonePaints(rootFills) : [];
      rootBg.strokes = [];
      applyContainerStyle(root, rootBg, rootHasCustomStroke);
      exportFrame.appendChild(rootBg);
      hasExportContent = true;
    }

    // 1b. Insert overlapping page-level layers positioned behind the root frame
    for (const extNode of externalLayers.behind) {
      const clone = extNode.clone();
      clone.locked = false;
      const et = extNode.absoluteTransform;
      clone.x = et[0][2] - rootAbsX - sheetX;
      clone.y = et[1][2] - rootAbsY - sheetY;
      exportFrame.appendChild(clone);
      hasExportContent = true;
    }

    // 2. Preserve Panel Artwork inside its own sub-frame so user masks, blend modes, opacity,
    //    effects, custom strokes, and fills all stay strictly scoped exactly as seen in Figma.
    if (artGroup && artGroup.type === 'FRAME') {
      const artSubFrame = figma.createFrame();
      artSubFrame.name = '__CreaserArtLayer__';
      artSubFrame.x = artGroup.x - sheetX;
      artSubFrame.y = artGroup.y - sheetY;
      artSubFrame.resize(artGroup.width, artGroup.height);
      artSubFrame.clipsContent = false;
      const artFills = getVisibleFills(artGroup);
      artSubFrame.fills = artFills.length > 0 ? clonePaints(artFills) : [];
      artSubFrame.strokes = [];
      applyContainerStyle(artGroup, artSubFrame, true);

      let artHasContent = artFills.length > 0;
      if (Array.isArray(artSubFrame.strokes) && artSubFrame.strokes.length > 0) {
        artHasContent = true;
      }

      for (const child of artGroup.children) {
        if (!child.visible) continue;
        // Skip only our structural cut-line mask (outer exportFrame already masks the cut contour).
        // User-created masks inside Panel Artwork are preserved inside artSubFrame!
        if (child.name === DIELINE_MASK_NAME) continue;

        if (child.type === 'FRAME' && child.getPluginData(PLUGIN_KEY_PANEL_ID)) {
          const panelFills = getVisibleFills(child);
          const hasCustomStroke =
            Array.isArray(child.strokes) &&
            child.strokes.length > 0 &&
            !isDefaultPanelGuideStroke(child);
          const hasEffects = Array.isArray(child.effects) && child.effects.some((ef) => ef.visible !== false);
          if (child.children.length === 0 && panelFills.length === 0 && !hasCustomStroke && !hasEffects) {
            continue;
          }
          const clone = child.clone();
          clone.locked = false;
          clone.x = child.x;
          clone.y = child.y;
          clone.clipsContent = false;
          if (!hasCustomStroke) {
            clone.strokes = [];
          }
          artSubFrame.appendChild(clone);
          artHasContent = true;
          continue;
        }

        if (child.name === WRAP_BG_LAYER_NAME && getVisibleFills(child).length === 0) {
          continue;
        }

        const clone = child.clone();
        clone.locked = false;
        clone.x = child.x;
        clone.y = child.y;
        artSubFrame.appendChild(clone);
        artHasContent = true;
      }

      if (artHasContent) {
        exportFrame.appendChild(artSubFrame);
        hasExportContent = true;
      } else {
        artSubFrame.remove();
      }
    }

    // 3. Preserve any extra user layers dropped directly onto the root frame outside structural groups
    for (const child of root.children) {
      if (!child.visible || RESERVED_GROUP_NAMES.has(child.name)) continue;
      if (child.name === DIELINE_MASK_NAME) continue;
      const clone = child.clone();
      clone.locked = false;
      clone.x = child.x - sheetX;
      clone.y = child.y - sheetY;
      exportFrame.appendChild(clone);
      hasExportContent = true;
    }

    // 4. Preserve visible page-level sibling layers sitting on top of the dieline sheet
    for (const extNode of externalLayers.front) {
      const clone = extNode.clone();
      clone.locked = false;
      const et = extNode.absoluteTransform;
      clone.x = et[0][2] - rootAbsX - sheetX;
      clone.y = et[1][2] - rootAbsY - sheetY;
      exportFrame.appendChild(clone);
      hasExportContent = true;
    }

    if (hasExportContent) {
      let imageDataUrl = '';
      let isSvg = false;
      if (format === 'SVG') {
        const svgStr = await exportFrame.exportAsync({
          format: 'SVG_STRING',
          svgOutlineText: true,
          svgIdAttribute: false,
        });
        imageDataUrl = `data:image/svg+xml;base64,${utf8ToBase64(svgStr)}`;
        isSvg = true;
      } else {
        const maxSide = Math.max(exportFrame.width, exportFrame.height, 1);
        const capTargets = mode === 'handoff' ? [2400, 1700, 1280] : [2400];
        for (let i = 0; i < capTargets.length; i++) {
          const cap = capTargets[i];
          const scale = Math.max(0.5, Math.min(2, cap / maxSide));
          const pngBytes = await exportFrame.exportAsync({
            format: 'PNG',
            constraint: { type: 'SCALE', value: scale },
          });
          imageDataUrl = `data:image/png;base64,${bytesToBase64(pngBytes)}`;
          // Stay safely under Vercel's 4.2 MB serverless upload cap on cloud handoff
          if (mode !== 'handoff' || imageDataUrl.length < 3_900_000 || i === capTargets.length - 1) {
            break;
          }
        }
        isSvg = false;
      }

      artwork.push({
        id: `figma-sheet-${info.wrapTarget}`,
        panelId: '__sheet__',
        targetId: info.wrapTarget,
        label: `${styleLabel(info.params.style)} Wrap (Figma)`,
        x: 0,
        y: 0,
        width: Number(layout.sheetWidth.toFixed(3)),
        height: Number(layout.sheetHeight.toFixed(3)),
        rotation: 0,
        opacity: 1,
        imageDataUrl,
        isSvg,
      });
    }
  } finally {
    exportFrame.remove();
  }

  const safeBase = `${info.params.style}-${info.params.length}x${info.params.width}x${info.params.height}`.toLowerCase();
  const doc = buildCreaserDocument({
    source: 'figma-plugin',
    fileName: `${safeBase}.creaser.json`,
    params: info.params,
    wrapTarget: info.wrapTarget,
    layout,
    entities: dieline.entities,
    artwork,
    structureModified: info.structureModified,
    structureNotes: info.structureModified
      ? 'Cut Lines or Crease Lines were edited manually in Figma. Review the fold structure in Creaser before production.'
      : undefined,
  });

  const json = JSON.stringify(doc);

  if (mode === 'handoff') {
    const existing = readHandoffMeta(root);
    const reuse = existing && existing.appUrl === targetAppUrl ? existing : null;
    figma.ui.postMessage({
      type: 'handoff-payload',
      appUrl: targetAppUrl,
      fileName: doc.fileName,
      json,
      id: reuse ? reuse.id : undefined,
      editToken: reuse ? reuse.editToken : undefined,
      artworkCount: artwork.length,
      structureModified: info.structureModified,
    });
    return;
  }

  figma.ui.postMessage({
    type: 'export-ready',
    fileName: doc.fileName,
    json: JSON.stringify(doc, null, 2),
    artworkCount: artwork.length,
    structureModified: info.structureModified,
  });
}

figma.showUI(__html__, { width: 320, height: 640, title: 'Creaser' });
void (async () => {
  try {
    const storedUrl = await figma.clientStorage.getAsync(STORAGE_KEY_APP_URL);
    const valid = typeof storedUrl === 'string' ? normalizeAppUrl(storedUrl) : null;
    if (valid) cachedAppUrl = valid;
    const storedTheme = await figma.clientStorage.getAsync(STORAGE_KEY_THEME);
    if (storedTheme === 'dark' || storedTheme === 'light') {
      cachedTheme = storedTheme;
    }
  } catch {
    // Keep defaults
  }
  postSelectionStatus();
})();
figma.on('selectionchange', () => postSelectionStatus());

figma.ui.onmessage = async (msg: {
  type: string;
  params?: Partial<BoxParams>;
  wrapTarget?: WrapTargetId;
  includeGuides?: boolean;
  layerName?: string;
  locked?: boolean;
  format?: 'SVG' | 'PNG';
  appUrl?: string;
  theme?: 'light' | 'dark';
  id?: string;
  editToken?: string;
  previewUrl?: string;
  updated?: boolean;
}) => {
  try {
    if (msg.type === 'set-theme' && (msg.theme === 'light' || msg.theme === 'dark')) {
      cachedTheme = msg.theme;
      await figma.clientStorage.setAsync(STORAGE_KEY_THEME, msg.theme).catch(() => {});
      return;
    }
    if (msg.type === 'generate' && msg.params) {
      await generateDielineFrame(msg.params, msg.wrapTarget, msg.includeGuides !== false);
    } else if (msg.type === 'refresh-status') {
      postSelectionStatus();
    } else if (msg.type === 'focus-layer' && msg.layerName) {
      const root = findActiveCreaserRoot();
      if (!root) return;
      const target = root.findOne((n) => n.name === msg.layerName);
      if (target) {
        figma.currentPage.selection = [target];
        figma.viewport.scrollAndZoomIntoView([target]);
      }
    } else if (msg.type === 'toggle-structure-lock') {
      const root = findActiveCreaserRoot();
      if (!root) return;
      const lock = Boolean(msg.locked);
      for (const name of ['Cut Lines', 'Crease Lines', 'Bleed', 'Safe Area', 'Glue Areas']) {
        const node = root.findOne((n) => n.name === name && n.type === 'FRAME');
        if (node && node.type === 'FRAME') node.locked = lock;
      }
      figma.notify(lock ? 'Structural lines locked.' : 'Structural lines unlocked for editing.');
    } else if (msg.type === 'export') {
      await exportCreaserJson(msg.format === 'PNG' ? 'PNG' : 'SVG', 'download', cachedAppUrl);
    } else if (msg.type === 'handoff-prepare') {
      const cleanUrl = normalizeAppUrl(msg.appUrl || cachedAppUrl);
      if (!cleanUrl) {
        figma.ui.postMessage({
          type: 'error',
          message: 'Enter a valid https:// Creaser URL (or http://localhost:3000).',
        });
        return;
      }
      cachedAppUrl = cleanUrl;
      await figma.clientStorage.setAsync(STORAGE_KEY_APP_URL, cleanUrl).catch(() => {});
      await exportCreaserJson(msg.format === 'PNG' ? 'PNG' : 'SVG', 'handoff', cleanUrl);
    } else if (msg.type === 'handoff-saved' && msg.id && msg.editToken && msg.appUrl) {
      const root = findActiveCreaserRoot();
      const cleanUrl = normalizeAppUrl(msg.appUrl);
      if (root && cleanUrl) {
        const meta: HandoffMeta = { id: msg.id, editToken: msg.editToken, appUrl: cleanUrl };
        root.setPluginData(PLUGIN_KEY_HANDOFF, JSON.stringify(meta));
      }
      const previewUrl = cleanUrl ? `${cleanUrl}/?import=${msg.id}` : '';
      if (previewUrl) {
        figma.openExternal(previewUrl);
      }
      figma.notify(msg.updated ? 'Updated Creaser 3D preview link.' : 'Sent design to Creaser 3D preview.');
      postSelectionStatus();
    } else if (msg.type === 'open-external' && msg.previewUrl) {
      const clean = normalizeAppUrl(msg.previewUrl);
      if (clean && msg.previewUrl.startsWith(clean)) {
        figma.openExternal(msg.previewUrl);
      }
    } else if (msg.type === 'import-creaser' && msg.params) {
      await generateDielineFrame(msg.params, msg.wrapTarget);
      figma.ui.postMessage({
        type: 'imported',
        params: { ...DEFAULT_BOX_PARAMS, ...msg.params },
        wrapTarget: msg.wrapTarget,
      });
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected plugin error.';
    figma.ui.postMessage({ type: 'error', message });
    figma.notify(message, { error: true });
  }
};
