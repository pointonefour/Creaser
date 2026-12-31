/**
 * Creaser Native Round-Trip Document Format (`.creaser.json`, v1)
 *
 * Strictly pure TypeScript (zero DOM / React / Three.js imports) so both
 * the Creaser web app and the Creaser for Figma plugin share the exact
 * same structural schema, panel mapping, and cut/crease fingerprint.
 */

import type {
  BoxParams,
  BoxStyle,
  CadEntity,
  WrapTargetId,
} from '../types/dieline';
import type { WrapTemplateLayout, WrapUvPanel } from './wrapUvLayout';

export const CREASER_DOCUMENT_FORMAT = 'creaser-document' as const;
export const CREASER_SCHEMA_VERSION = 1 as const;

export interface CreaserDocumentPanel {
  id: string;
  targetId: WrapTargetId;
  label: string;
  role: WrapUvPanel['role'];
  /** Top-left X in mm relative to wrap sheet center (0, 0) */
  x: number;
  /** Top-left Y in mm relative to wrap sheet center (0, 0) */
  y: number;
  w: number;
  h: number;
  advertInset: number;
  uprightRotation: number;
}

export interface CreaserDocumentArtworkItem {
  id: string;
  panelId: string;
  targetId: WrapTargetId;
  label: string;
  /** Center X in mm relative to wrap sheet center (0, 0) */
  x: number;
  /** Center Y in mm relative to wrap sheet center (0, 0) */
  y: number;
  width: number;
  height: number;
  rotation?: number;
  opacity?: number;
  /** Embedded data URL (`data:image/svg+xml;base64,...` or `data:image/png;base64,...`) */
  imageDataUrl: string;
  isSvg?: boolean;
}

export interface CreaserDocumentGeometryMeta {
  sheetWidth: number;
  sheetHeight: number;
  bleed: number;
  turnIn: number;
  cutCount: number;
  creaseCount: number;
  /** Lightweight deterministic fingerprint of structural cut & crease geometry */
  structureSignature: string;
}

export interface CreaserDocument {
  format: typeof CREASER_DOCUMENT_FORMAT;
  schemaVersion: typeof CREASER_SCHEMA_VERSION;
  app: 'Creaser';
  source: 'figma-plugin' | 'web';
  fileName: string;
  savedAt: string;
  template: BoxStyle;
  dimensions: {
    length: number;
    width: number;
    height: number;
    unit: BoxParams['unit'];
  };
  params: BoxParams;
  wrapTarget: WrapTargetId;
  panels: CreaserDocumentPanel[];
  geometry: CreaserDocumentGeometryMeta;
  /** Set when cut or crease vectors were edited directly in Figma */
  structureModified?: boolean;
  structureNotes?: string;
  artwork: CreaserDocumentArtworkItem[];
}

/**
 * Computes a fast, deterministic FNV-1a hex fingerprint over CUT, WRAP_CUT,
 * CREASE, and FOLD geometry so Figma round-trips can detect arbitrary edits.
 */
export function computeStructureSignature(entities: CadEntity[]): string {
  let hash = 0x811c9dc5;
  const feed = (s: string) => {
    for (let i = 0; i < s.length; i++) {
      hash ^= s.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193) >>> 0;
    }
  };

  let structuralCount = 0;
  for (const e of entities) {
    if (e.layer !== 'CUT' && e.layer !== 'WRAP_CUT' && e.layer !== 'CREASE' && e.layer !== 'FOLD') {
      continue;
    }
    structuralCount++;
    if (e.kind === 'line') {
      feed(`L|${e.layer}|${e.x1.toFixed(1)},${e.y1.toFixed(1)},${e.x2.toFixed(1)},${e.y2.toFixed(1)};`);
    } else if (e.kind === 'arc') {
      feed(
        `A|${e.layer}|${e.cx.toFixed(1)},${e.cy.toFixed(1)},${e.r.toFixed(1)},${e.startAngle.toFixed(2)},${e.endAngle.toFixed(2)};`
      );
    } else if (e.kind === 'circle') {
      feed(`C|${e.layer}|${e.cx.toFixed(1)},${e.cy.toFixed(1)},${e.r.toFixed(1)};`);
    }
  }
  return `${structuralCount}-${hash.toString(16).padStart(8, '0')}`;
}

export function buildCreaserDocument(input: {
  source: 'figma-plugin' | 'web';
  fileName: string;
  params: BoxParams;
  wrapTarget: WrapTargetId;
  layout: WrapTemplateLayout;
  entities: CadEntity[];
  artwork?: CreaserDocumentArtworkItem[];
  structureModified?: boolean;
  structureNotes?: string;
}): CreaserDocument {
  const {
    source,
    fileName,
    params,
    wrapTarget,
    layout,
    entities,
    artwork = [],
    structureModified,
    structureNotes,
  } = input;

  let cutCount = 0;
  let creaseCount = 0;
  for (const e of entities) {
    if (e.layer === 'CUT' || e.layer === 'WRAP_CUT') cutCount++;
    else if (e.layer === 'CREASE' || e.layer === 'FOLD') creaseCount++;
  }

  const panels: CreaserDocumentPanel[] = layout.panels.map((p) => ({
    id: p.id,
    targetId: wrapTarget,
    label: p.label,
    role: p.role,
    x: Number(p.x.toFixed(3)),
    y: Number(p.y.toFixed(3)),
    w: Number(p.w.toFixed(3)),
    h: Number(p.h.toFixed(3)),
    advertInset: Number(p.advertInset.toFixed(3)),
    uprightRotation: p.uprightRotation,
  }));

  return {
    format: CREASER_DOCUMENT_FORMAT,
    schemaVersion: CREASER_SCHEMA_VERSION,
    app: 'Creaser',
    source,
    fileName,
    savedAt: new Date().toISOString(),
    template: params.style,
    dimensions: {
      length: params.length,
      width: params.width,
      height: params.height,
      unit: params.unit,
    },
    params,
    wrapTarget,
    panels,
    geometry: {
      sheetWidth: Number(layout.sheetWidth.toFixed(3)),
      sheetHeight: Number(layout.sheetHeight.toFixed(3)),
      bleed: Number(layout.bleed.toFixed(3)),
      turnIn: Number(layout.turnIn.toFixed(3)),
      cutCount,
      creaseCount,
      structureSignature: computeStructureSignature(entities),
    },
    ...(structureModified ? { structureModified: true } : {}),
    ...(structureNotes ? { structureNotes } : {}),
    artwork,
  };
}
