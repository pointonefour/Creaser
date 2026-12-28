import { memo, useMemo } from 'react';
import { generateRigidBoxDieline } from '../engine/rigidBoxGenerator';
import { BUILTIN_PRESETS } from '../engine/presets';
import { BoxParams, CadEntity } from '../types/dieline';
import { computeOrthoLineDrawing, ProjectedLineDrawing } from './TemplateLineArt';

function entityToSvgPath(e: CadEntity): string | null {
  if (e.kind === 'line') {
    return `M${e.x1.toFixed(1)},${e.y1.toFixed(1)}L${e.x2.toFixed(1)},${e.y2.toFixed(1)}`;
  }
  if (e.kind === 'arc') {
    const x1 = e.cx + Math.cos(e.startAngle) * e.r;
    const y1 = e.cy + Math.sin(e.startAngle) * e.r;
    const x2 = e.cx + Math.cos(e.endAngle) * e.r;
    const y2 = e.cy + Math.sin(e.endAngle) * e.r;
    let delta = e.endAngle - e.startAngle;
    while (delta < 0) delta += Math.PI * 2;
    while (delta >= Math.PI * 2) delta -= Math.PI * 2;
    const sweep = e.counterClockwise ? 0 : 1;
    const effDelta = e.counterClockwise ? (Math.PI * 2 - delta) % (Math.PI * 2) : delta;
    const largeArc = effDelta > Math.PI ? 1 : 0;
    return `M${x1.toFixed(1)},${y1.toFixed(1)}A${e.r.toFixed(1)},${e.r.toFixed(1)} 0 ${largeArc},${sweep} ${x2.toFixed(1)},${y2.toFixed(1)}`;
  }
  if (e.kind === 'circle') {
    const r = e.r;
    return `M${(e.cx - r).toFixed(1)},${e.cy.toFixed(1)}a${r.toFixed(1)},${r.toFixed(1)} 0 1,0 ${(r * 2).toFixed(1)},0a${r.toFixed(1)},${r.toFixed(1)} 0 1,0 ${(-r * 2).toFixed(1)},0`;
  }
  return null;
}

interface PresetTemplateData {
  cutD: string;
  creaseD: string;
  viewBox: string;
}

/**
 * Real FormaCAD packaging template paths separated into primary CUT outlines and subtle CREASE lines.
 */
function buildPresetTemplate(params: BoxParams): PresetTemplateData {
  const dl = generateRigidBoxDieline(params);
  const cutParts: string[] = [];
  const creaseParts: string[] = [];
  for (const e of dl.entities) {
    const seg = entityToSvgPath(e);
    if (!seg) continue;
    if (e.layer === 'CUT') cutParts.push(seg);
    else if (e.layer === 'CREASE' || e.layer === 'FOLD') creaseParts.push(seg);
  }
  const { minX, minY, width, height } = dl.bounds;
  const pad = Math.max(width, height) * 0.08 + 6;
  return {
    cutD: cutParts.join(' '),
    creaseD: creaseParts.join(' '),
    viewBox: `${(minX - pad).toFixed(1)} ${(minY - pad).toFixed(1)} ${(width + pad * 2).toFixed(1)} ${(height + pad * 2).toFixed(1)}`,
  };
}

interface LineArtSpec {
  id: string;
  viewBox: string;
  /** Primary crisp outline path (fill="none") */
  d: string;
  /** Optional lighter secondary/crease/back-edge path (fill="none") */
  sub?: string;
}

/**
 * Hand-drafted 3D isometric / perspective packaging boxes of varied shapes & sizes.
 * Pure hairline line art (zero fills, zero text, zero dimension clutter).
 */
const BOX_3D_LINE_ART: LineArtSpec[] = [
  {
    id: 'iso-rsc-open-handles',
    viewBox: '0 0 176 146',
    // Open FEFCO 0201 shipping carton with side hand-hold & bottom corner grip slots
    d: 'M32,58 L88,88 L144,62 L144,114 L88,140 L32,110 Z M32,58 L88,34 L144,62 M88,88 L88,140 M32,58 L12,38 L66,14 L88,34 M88,88 L68,110 L12,80 M88,88 L112,72 L166,46 L144,62 M88,34 L108,12 L162,38 L144,62 M54,84 L68,91 C71,92 71,98 68,97 L54,90 C51,89 51,83 54,84 Z M124,110 L136,104 C138,103 138,109 136,110 L124,116 C122,117 122,111 124,110 Z',
    sub: 'M88,34 L88,86 M32,110 L88,86 L144,114 M118,28 L130,34',
  },
  {
    id: 'iso-tall-perfume',
    viewBox: '0 0 112 164',
    d: 'M32,36 L68,20 L88,34 L88,136 L52,152 L32,138 Z M32,36 L52,50 L88,34 M52,50 L52,152',
    sub: 'M68,20 L68,122 M32,138 L68,122 L88,136 M32,36 L32,20 L68,4 L68,20',
  },
  {
    id: 'iso-wide-pizza',
    viewBox: '0 0 198 112',
    d: 'M14,62 L92,30 L184,60 L106,96 Z M14,62 L14,76 L106,106 L184,74 L184,60 M106,96 L106,106',
    sub: 'M92,30 L92,42 M26,64 L92,38 L170,62 M92,30 L74,10 L166,38 L184,60',
  },
  {
    id: 'iso-cube-mailer',
    viewBox: '0 0 144 140',
    d: 'M24,46 L72,22 L120,46 L120,104 L72,128 L24,104 Z M24,46 L72,70 L120,46 M72,70 L72,128',
    sub: 'M72,22 L72,80 M24,104 L72,80 L120,104 M44,36 L92,60',
  },
  {
    id: 'iso-drawer-open',
    viewBox: '0 0 186 128',
    d: 'M54,48 L120,20 L170,42 L170,82 L104,110 L54,88 Z M54,48 L104,70 L170,42 M104,70 L104,110 M54,58 L16,74 L66,98 L100,82 M16,74 L16,96 L66,120 L104,102 M66,98 L66,120',
    sub: 'M54,84 L26,74 M26,74 L26,90 M40,94 A6,4 0 0,0 50,90',
  },
  {
    id: 'iso-clamshell-open',
    viewBox: '0 0 178 134',
    d: 'M22,66 L86,38 L162,72 L98,100 Z M22,66 L22,94 L98,128 L162,100 L162,72 M98,100 L98,128 M22,66 L44,12 L120,46 L98,100',
    sub: 'M32,68 L86,44 L152,74 M36,78 L86,56 L140,80 M98,100 L118,84 L120,46',
  },
  {
    id: 'iso-rigid-stacked',
    viewBox: '0 0 164 150',
    d: 'M20,90 L82,62 L144,90 L144,118 L82,144 L20,118 Z M20,90 L82,118 L144,90 M82,118 L82,144 M46,42 L82,26 L118,42 L118,74 L82,90 L46,74 Z M46,42 L82,58 L118,42 M82,58 L82,90',
    sub: 'M46,52 L82,68 L118,52 M20,100 L82,128 L144,100',
  },
  {
    id: 'iso-gable-carrier',
    viewBox: '0 0 140 156',
    d: 'M26,76 L70,56 L114,76 L114,132 L70,150 L26,132 Z M70,56 L70,30 L114,76 M26,76 L46,24 L70,30 M46,24 L46,8 L90,26 L90,42 L114,76 M70,96 L70,150',
    sub: 'M26,76 L70,96 L114,76 M58,22 L78,30 L78,37 L58,29 Z',
  },
  {
    id: 'iso-hex-prism',
    viewBox: '0 0 136 148',
    d: 'M36,36 L68,20 L100,36 L114,58 L100,74 L68,90 L36,74 L22,58 Z M22,58 L22,112 L36,128 L68,142 L100,128 L114,112 L114,58 M36,74 L36,128 M68,90 L68,142 M100,74 L100,128',
    sub: 'M36,36 L36,52 M68,20 L68,60 M100,36 L100,52 M22,68 L36,84 L68,100 L100,84 L114,68',
  },
  {
    id: 'iso-cylinder-lifted',
    viewBox: '0 0 124 166',
    d: 'M24,68 A38,14 0 1,0 100,68 A38,14 0 1,0 24,68 M24,68 L24,138 A38,14 0 0,0 100,138 L100,68 M20,24 A42,15 0 1,0 104,24 A42,15 0 1,0 20,24 M20,24 L20,44 A42,15 0 0,0 104,44 L104,24',
    sub: 'M24,104 A38,14 0 0,0 100,104 M24,68 A38,14 0 0,1 100,68',
  },
  {
    id: 'iso-luxury-tote',
    viewBox: '0 0 144 164',
    d: 'M28,58 L98,42 L120,56 L114,142 L44,158 L22,140 Z M28,58 L48,72 L120,56 M48,72 L44,158 M58,64 C58,24 94,20 96,56',
    sub: 'M48,54 C48,18 82,14 84,48 M28,58 L36,120 M120,56 L100,88 L98,42',
  },
  {
    id: 'iso-pillow-curved',
    viewBox: '0 0 176 112',
    d: 'M18,74 C52,22 108,16 156,36 C166,54 160,74 146,84 C112,106 56,108 18,74 Z M18,74 C44,58 76,56 100,72 M156,36 C132,52 110,72 100,72',
    sub: 'M18,74 C42,84 72,84 100,72 M62,36 C96,38 128,48 146,84',
  },
  {
    id: 'iso-triangle-tube',
    viewBox: '0 0 186 114',
    d: 'M18,90 L52,32 L78,76 Z M52,32 L144,16 L170,60 L78,76 M170,60 L110,74 L18,90',
    sub: 'M144,16 L110,74 M42,68 L134,52',
  },
  {
    id: 'iso-exploded-lid-neck-base',
    viewBox: '0 0 140 168',
    // Three separated vertical levels showing lid, inner shoulder neck, and base
    d: 'M24,28 L70,10 L116,28 L116,44 L70,62 L24,44 Z M24,28 L70,46 L116,28 M70,46 L70,62 M32,74 L70,58 L108,74 L108,92 L70,108 L32,92 Z M32,74 L70,90 L108,74 M24,114 L70,96 L116,114 L116,144 L70,160 L24,144 Z M24,114 L70,132 L116,114 M70,132 L70,160',
    sub: 'M70,62 L70,74 M70,108 L70,118 M70,90 L70,108',
  },
  {
    id: 'iso-octagon-hatbox',
    viewBox: '0 0 148 126',
    d: 'M46,16 L102,16 L130,36 L130,60 L102,80 L46,80 L18,60 L18,36 Z M18,60 L18,92 L46,112 L102,112 L130,92 L130,60 M46,80 L46,112 M102,80 L102,112',
    sub: 'M18,46 L46,66 L102,66 L130,46 M46,66 L46,80 M102,66 L102,80',
  },
  {
    id: 'iso-wine-carrier',
    viewBox: '0 0 132 162',
    d: 'M24,62 L66,42 L108,62 L108,136 L66,154 L24,136 Z M24,62 L66,82 L108,62 M66,82 L66,154 M44,52 L44,16 L88,36 L88,72',
    sub: 'M56,30 L76,39 L76,48 L56,39 Z M44,52 L66,62 L88,52',
  },
  {
    id: 'iso-tapered-takeaway',
    viewBox: '0 0 134 140',
    d: 'M20,46 L68,26 L114,46 L100,118 L68,132 L34,118 Z M20,46 L68,66 L114,46 M68,66 L68,132 M20,46 L12,26 L56,12 L68,26 M68,26 L88,12 L124,30 L114,46',
    sub: 'M34,58 L68,72 L102,58 M42,100 L68,112 L94,100',
  },
  {
    id: 'iso-pyramid-carton',
    viewBox: '0 0 144 134',
    d: 'M72,14 L18,96 L72,122 L126,96 Z M72,14 L72,122',
    sub: 'M72,14 L72,72 M18,96 L72,72 L126,96',
  },
  {
    id: 'iso-stepped-display',
    viewBox: '0 0 176 144',
    d: 'M22,86 L74,62 L126,86 L126,118 L74,140 L22,118 Z M22,86 L74,110 L126,86 M74,110 L74,140 M74,62 L74,26 L154,60 L154,102 L126,114 M74,26 L102,14 L154,36 L154,60',
    sub: 'M34,90 L74,72 L114,90 M102,14 L102,48 L154,70',
  },
  {
    id: 'iso-shipping-trio',
    viewBox: '0 0 198 136',
    // Three stacked/clustered cartons of varied sizes
    d: 'M14,76 L58,56 L102,76 L102,116 L58,134 L14,116 Z M14,76 L58,96 L102,76 M58,96 L58,134 M88,42 L134,20 L182,42 L182,98 L134,120 L102,106 M88,42 L134,64 L182,42 M134,64 L134,120 M102,76 L134,64 M34,42 L68,26 L102,42 L102,68 M34,42 L68,58 L102,42 M68,58 L68,72 M34,42 L34,68',
    sub: 'M102,68 L134,82 L182,60 M28,84 L48,93 L48,100 L28,91 Z',
  },
  {
    id: 'iso-flip-tuck-open',
    viewBox: '0 0 132 160',
    d: 'M30,58 L72,40 L102,56 L102,136 L60,154 L30,138 Z M30,58 L60,74 L102,56 M60,74 L60,154 M30,58 L36,24 L78,8 L72,40 M36,24 L66,14 L106,32 L102,56',
    sub: 'M72,40 L72,56 M30,138 L72,120 L102,136 M48,18 C58,12 68,14 74,22',
  },
  {
    id: 'iso-bottle-sleeve-duo',
    viewBox: '0 0 156 154',
    d: 'M20,46 L58,28 L88,44 L88,136 L50,152 L20,136 Z M20,46 L50,62 L88,44 M50,62 L50,152 M88,78 L112,68 L142,84 L142,124 L112,138 L88,126 M88,78 L112,92 L142,84 M112,92 L112,138',
    sub: 'M28,64 L42,71 L42,118 L28,111 Z M100,98 L124,108',
  },
  {
    id: 'iso-bookwrap-ajar',
    viewBox: '0 0 184 114',
    d: 'M14,68 L98,28 L170,62 L86,102 Z M14,68 L14,82 L86,110 L170,74 L170,62 M86,102 L86,110 M98,28 L76,8 L148,42 L170,62',
    sub: 'M26,70 L98,36 L158,64 M76,8 L60,28 L126,60',
  },
  {
    id: 'iso-flat-to-3d-cross',
    viewBox: '0 0 218 118',
    // Hand-drafted 2D cross blank morphing into a 3D isometric cube
    d: 'M30,18 L62,18 L62,40 L84,40 L84,74 L62,74 L62,96 L30,96 L30,74 L8,74 L8,40 L30,40 Z M132,42 L170,22 L208,42 L208,86 L170,106 L132,86 Z M132,42 L170,62 L208,42 M170,62 L170,106',
    sub: 'M30,40 L62,40 L62,74 L30,74 Z M94,57 L122,57 M116,52 L122,57 L116,62 M170,22 L170,66 M132,86 L170,66 L208,86',
  },
  {
    id: 'iso-flat-to-3d-pillow',
    viewBox: '0 0 222 104',
    d: 'M10,32 C34,14 68,14 92,32 C104,44 104,60 92,72 C68,90 34,90 10,72 Z M128,68 C154,28 190,22 214,38 C220,52 214,70 202,78 C176,94 146,92 128,68 Z M128,68 C150,56 172,56 186,68',
    sub: 'M10,32 C30,44 72,44 92,32 M10,72 C30,60 72,60 92,72 M104,52 L122,52 M117,47 L122,52 L117,57',
  },
  {
    id: 'iso-flat-to-3d-hex',
    viewBox: '0 0 220 116',
    d: 'M32,16 L66,16 L84,48 L66,80 L32,80 L14,48 Z M136,42 L162,24 L192,24 L210,42 L192,60 L162,60 Z M136,42 L136,80 L162,98 L192,98 L210,80 L210,42 M162,60 L162,98 M192,60 L192,98',
    sub: 'M32,16 L66,80 M14,48 L84,48 M94,54 L126,54 M120,49 L126,54 L120,59',
  },
];

/**
 * Pure 2D packaging silhouettes (plus subtle crease lines where structural) to pair with 3D boxes.
 */
const PACKAGING_2D_TEMPLATES: LineArtSpec[] = [
  {
    id: 'pillow-classic',
    viewBox: '0 0 160 90',
    d: 'M24,18 C56,4 104,4 136,18 C154,32 154,58 136,72 C104,86 56,86 24,72 C6,58 6,32 24,18 Z',
    sub: 'M24,18 C48,34 112,34 136,18 M24,72 C48,56 112,56 136,72',
  },
  {
    id: 'hex-flat-star',
    viewBox: '0 0 160 150',
    d: 'M58,14 L102,14 L112,38 L140,34 L152,66 L132,88 L144,114 L112,126 L98,142 L62,142 L48,126 L16,114 L28,88 L8,66 L20,34 L48,38 Z',
    sub: 'M48,38 L112,38 L132,88 L98,126 L62,126 L28,88 Z',
  },
  {
    id: 'octagon-cross',
    viewBox: '0 0 160 160',
    d: 'M56,8 L104,8 L108,34 L126,34 L152,56 L152,104 L126,126 L108,126 L104,152 L56,152 L52,126 L34,126 L8,104 L8,56 L34,34 L52,34 Z',
    sub: 'M52,34 L108,34 L126,52 L126,108 L108,126 L52,126 L34,108 L34,52 Z',
  },
  {
    id: 'triangle-prism-net',
    viewBox: '0 0 180 116',
    d: 'M18,28 L66,28 L90,8 L114,28 L162,28 L172,56 L162,88 L114,88 L90,108 L66,88 L18,88 Z',
    sub: 'M66,28 L66,88 M114,28 L114,88 M66,28 L114,28 M66,88 L114,88',
  },
  {
    id: 'tuck-tall-perfume',
    viewBox: '0 0 120 168',
    d: 'M30,10 L90,10 L94,30 L108,30 L108,130 L96,130 L96,144 L88,158 L32,158 L24,144 L24,130 L12,130 L12,30 L26,30 Z',
    sub: 'M26,30 L94,30 M24,130 L96,130 M50,30 L50,130 M70,30 L70,130',
  },
  {
    id: 'tuck-wide-flat',
    viewBox: '0 0 210 120',
    d: 'M14,28 L52,28 L56,10 L154,10 L158,28 L196,28 L196,92 L158,92 L154,110 L56,110 L52,92 L14,92 Z',
    sub: 'M52,28 L52,92 M158,28 L158,92 M52,28 L158,28 M52,92 L158,92',
  },
  {
    id: 'auto-lock-base',
    viewBox: '0 0 180 128',
    d: 'M14,30 L42,30 L46,12 L78,12 L82,30 L118,30 L122,12 L154,12 L158,30 L168,30 L168,86 L152,116 L122,116 L112,96 L94,116 L62,116 L46,96 L28,116 L14,86 Z',
    sub: 'M42,30 L42,86 M82,30 L82,86 M122,30 L122,86 M14,86 L168,86',
  },
  {
    id: 'bag-wide-tote',
    viewBox: '0 0 168 124',
    d: 'M18,42 L150,42 L158,114 L10,114 Z M60,42 C60,10 108,10 108,42',
    sub: 'M18,96 L150,96 M44,42 L44,114 M124,42 L124,114',
  },
  {
    id: 'wine-carrier-dual',
    viewBox: '0 0 136 164',
    d: 'M46,10 L90,10 L102,38 L120,68 L120,152 L16,152 L16,68 L34,38 Z M54,28 L82,28 L82,40 L54,40 Z',
    sub: 'M16,68 L120,68 M68,68 L68,152',
  },
  {
    id: 'cup-carrier-tray',
    viewBox: '0 0 184 96',
    d: 'M24,22 L160,22 L174,80 L10,80 Z M48,51 A14,14 0 1,0 76,51 A14,14 0 1,0 48,51 M108,51 A14,14 0 1,0 136,51 A14,14 0 1,0 108,51',
    sub: 'M24,62 L160,62',
  },
  {
    id: 'divider-grid-6cell',
    viewBox: '0 0 174 106',
    d: 'M12,14 L162,14 L162,92 L12,92 Z',
    sub: 'M62,14 L62,92 M112,14 L112,92 M12,53 L162,53',
  },
  {
    id: 'book-mailer-cross',
    viewBox: '0 0 212 132',
    d: 'M14,28 L64,28 L72,12 L140,12 L148,28 L198,28 L198,104 L148,104 L140,120 L72,120 L64,104 L14,104 Z',
    sub: 'M64,28 L64,104 M148,28 L148,104 M64,28 L148,28 M64,104 L148,104',
  },
  {
    id: 'roll-end-mailer-wings',
    viewBox: '0 0 206 146',
    d: 'M24,14 L182,14 L182,36 L196,42 L196,104 L182,110 L182,132 L148,132 L144,120 L62,120 L58,132 L24,132 L24,110 L10,104 L10,42 L24,36 Z',
    sub: 'M24,36 L182,36 M24,110 L182,110 M46,36 L46,110 M160,36 L160,110',
  },
  {
    id: 'blister-euro-hole',
    viewBox: '0 0 106 164',
    d: 'M18,14 L88,14 A8,8 0 0,1 96,22 L96,144 A8,8 0 0,1 88,152 L18,152 A8,8 0 0,1 10,144 L10,22 A8,8 0 0,1 18,14 Z M38,32 C38,24 68,24 68,32 C68,36 62,38 58,38 L48,38 C44,38 38,36 38,32 Z',
  },
  {
    id: 'cross-notched-corners',
    viewBox: '0 0 164 134',
    d: 'M42,10 L122,10 L126,28 L136,38 L154,42 L154,92 L136,96 L126,106 L122,124 L42,124 L38,106 L28,96 L10,92 L10,42 L28,38 L38,28 Z',
    sub: 'M42,42 L122,42 L122,92 L42,92 Z',
  },
  {
    id: 'gable-carrier-outline',
    viewBox: '0 0 124 148',
    d: 'M16,58 L38,16 L86,16 L108,58 L108,136 L16,136 Z M46,32 L78,32 L78,42 L46,42 Z',
    sub: 'M16,58 L108,58',
  },
  {
    id: 'pizza-blank-ears',
    viewBox: '0 0 184 148',
    d: 'M30,12 L154,12 L160,30 L174,34 L174,114 L160,118 L154,136 L30,136 L24,118 L10,114 L10,34 L24,30 Z',
    sub: 'M30,30 L154,30 L154,118 L30,118 Z M30,74 L154,74',
  },
  {
    id: 'scalloped-cake-box',
    viewBox: '0 0 188 124',
    d: 'M24,20 L164,20 L178,44 L178,96 L164,110 L24,110 L10,96 L10,44 Z M64,20 C72,6 116,6 124,20',
    sub: 'M24,44 L164,44 L164,96 L24,96 Z',
  },
  {
    id: 'pouch-standup',
    viewBox: '0 0 118 156',
    d: 'M18,16 L100,16 L108,132 L88,144 L30,144 L10,132 Z M44,28 L74,28',
    sub: 'M18,118 L100,118',
  },
  {
    id: 'pyramid-blank',
    viewBox: '0 0 148 148',
    d: 'M74,8 L96,52 L140,74 L96,96 L74,140 L52,96 L8,74 L52,52 Z',
    sub: 'M52,52 L96,52 L96,96 L52,96 Z',
  },
  {
    id: 'crate-slotted-blank',
    viewBox: '0 0 182 110',
    d: 'M14,18 L168,18 L168,96 L14,96 Z M66,34 L116,34 A7,7 0 0,1 116,48 L66,48 A7,7 0 0,1 66,34 Z',
  },
  {
    id: 'magnetic-clamshell-outline',
    viewBox: '0 0 208 134',
    d: 'M14,28 L166,28 L174,40 L196,46 L196,88 L174,94 L166,106 L14,106 L14,88 L30,82 L30,52 L14,46 Z',
    sub: 'M62,28 L62,106 M114,28 L114,106 M166,28 L166,106',
  },
  {
    id: 'divider-slot-comb',
    viewBox: '0 0 198 68',
    d: 'M10,12 L48,12 L48,40 L56,40 L56,12 L96,12 L96,40 L104,40 L104,12 L144,12 L144,40 L152,40 L152,12 L188,12 L188,56 L10,56 Z',
  },
  {
    id: 'tray-6-cupcake',
    viewBox: '0 0 184 122',
    d: 'M12,12 L172,12 L172,110 L12,110 Z M44,38 A16,16 0 1,0 44,70 A16,16 0 1,0 44,38 M92,38 A16,16 0 1,0 92,70 A16,16 0 1,0 92,38 M140,38 A16,16 0 1,0 140,70 A16,16 0 1,0 140,38',
  },
  {
    id: 'hexagon-sleeve-wrap',
    viewBox: '0 0 212 88',
    d: 'M12,18 L42,10 L76,18 L110,10 L144,18 L178,10 L200,18 L200,70 L178,78 L144,70 L110,78 L76,70 L42,78 L12,70 Z',
    sub: 'M42,10 L42,78 M76,18 L76,70 M110,10 L110,78 M144,18 L144,70 M178,10 L178,78',
  },
  {
    id: 'book-wrap-hinged',
    viewBox: '0 0 220 110',
    d: 'M12,18 L196,18 L208,32 L208,78 L196,92 L12,92 L12,72 L24,62 L24,48 L12,38 Z',
    sub: 'M86,18 L86,92 M108,18 L108,92 M186,18 L186,92',
  },
];

interface BandPlacement {
  /**
   * 'p3d:<idx>@<progress>' -> live projected 3D box wireframe from BUILTIN_PRESETS[idx]
   * 'p2d:<idx>'            -> real 2D template from BUILTIN_PRESETS[idx]
   * 'combo:<idx>@<prog>'   -> flat 2D template + 3D box wireframe side-by-side combination
   * '<id>'                 -> hand-drafted 3D isometric box or 2D template silhouette
   */
  ref: string;
  w: number;
  h: number;
  rotate?: number;
  opacity?: number;
}

interface MarqueeBandSpec {
  id: string;
  direction: 'left' | 'right';
  durationSec: number;
  bandHeight: number;
  gapPx: number;
  baseOpacity: number;
  items: BandPlacement[];
}

/**
 * 5 alternating parallax bands mixing:
 *  - Live-projected 3D box wireframes (all 11 presets at varied fold angles)
 *  - Hand-drafted 3D isometric boxes of diverse shapes & sizes
 *  - 2D flat packaging templates (outer cuts + light creases)
 *  - Flat-to-3D template + folded box combinations
 * Durations (120–152s) ensure zero repetition well beyond 50 seconds.
 */
const BACKDROP_BANDS: MarqueeBandSpec[] = [
  {
    id: 'ab-1',
    direction: 'right',
    durationSec: 120,
    bandHeight: 146,
    gapPx: 48,
    baseOpacity: 0.24,
    items: [
      { ref: 'p3d:4@68', w: 152, h: 122, rotate: -2 },
      { ref: 'iso-rsc-open-handles', w: 148, h: 122, rotate: 2 },
      { ref: 'combo:0@88', w: 224, h: 108, rotate: -1, opacity: 0.94 },
      { ref: 'p2d:2', w: 162, h: 104, rotate: 1.5, opacity: 0.85 },
      { ref: 'iso-tall-perfume', w: 86, h: 126, rotate: -4 },
      { ref: 'p3d:9@100', w: 140, h: 118, rotate: 2 },
      { ref: 'pillow-classic', w: 128, h: 72, rotate: 5, opacity: 0.82 },
      { ref: 'iso-drawer-open', w: 156, h: 106, rotate: -2 },
      { ref: 'p2d:7', w: 168, h: 106, rotate: 1.2 },
      { ref: 'iso-exploded-lid-neck-base', w: 110, h: 132, rotate: 3, opacity: 0.92 },
      { ref: 'p3d:10@76', w: 146, h: 122, rotate: -1.5 },
      { ref: 'tuck-wide-flat', w: 164, h: 94, rotate: -2, opacity: 0.84 },
      { ref: 'iso-hex-prism', w: 108, h: 118, rotate: 4 },
      { ref: 'combo:6@92', w: 230, h: 104, rotate: -1, opacity: 0.9 },
      { ref: 'auto-lock-base', w: 144, h: 102, rotate: 2 },
    ],
  },
  {
    id: 'ab-2',
    direction: 'left',
    durationSec: 140,
    bandHeight: 152,
    gapPx: 54,
    baseOpacity: 0.175,
    items: [
      { ref: 'iso-shipping-trio', w: 168, h: 116, rotate: 1.5 },
      { ref: 'combo:4@80', w: 236, h: 110, rotate: -1 },
      { ref: 'p3d:1@86', w: 148, h: 118, rotate: 2, opacity: 0.9 },
      { ref: 'iso-wide-pizza', w: 164, h: 92, rotate: -2 },
      { ref: 'hex-flat-star', w: 114, h: 106, rotate: 6, opacity: 0.82 },
      { ref: 'p3d:5@100', w: 136, h: 118, rotate: -2 },
      { ref: 'iso-clamshell-open', w: 150, h: 112, rotate: 2.5 },
      { ref: 'p2d:3', w: 170, h: 106, rotate: -1.5, opacity: 0.86 },
      { ref: 'iso-cylinder-lifted', w: 96, h: 128, rotate: -3 },
      { ref: 'iso-flat-to-3d-cross', w: 196, h: 106, rotate: 1 },
      { ref: 'p3d:8@72', w: 154, h: 118, rotate: 1.5 },
      { ref: 'wine-carrier-dual', w: 92, h: 114, rotate: -3, opacity: 0.82 },
      { ref: 'iso-rigid-stacked', w: 136, h: 124, rotate: -1.5 },
      { ref: 'roll-end-mailer-wings', w: 166, h: 116, rotate: 2 },
      { ref: 'p3d:3@56', w: 158, h: 118, rotate: -1 },
    ],
  },
  {
    id: 'ab-3',
    direction: 'right',
    durationSec: 128,
    bandHeight: 142,
    gapPx: 48,
    baseOpacity: 0.21,
    items: [
      { ref: 'iso-gable-carrier', w: 112, h: 124, rotate: -2 },
      { ref: 'p3d:2@74', w: 154, h: 116, rotate: 1.5 },
      { ref: 'book-mailer-cross', w: 168, h: 104, rotate: -1.5, opacity: 0.84 },
      { ref: 'combo:10@84', w: 226, h: 106, rotate: 1 },
      { ref: 'iso-cube-mailer', w: 118, h: 116, rotate: -4 },
      { ref: 'iso-tapered-takeaway', w: 110, h: 116, rotate: 3, opacity: 0.9 },
      { ref: 'p2d:8', w: 172, h: 100, rotate: -1 },
      { ref: 'iso-luxury-tote', w: 114, h: 128, rotate: -2.5 },
      { ref: 'p3d:7@94', w: 148, h: 116, rotate: 2 },
      { ref: 'iso-flat-to-3d-pillow', w: 196, h: 92, rotate: -1.5, opacity: 0.9 },
      { ref: 'cup-carrier-tray', w: 150, h: 78, rotate: 2.5 },
      { ref: 'iso-octagon-hatbox', w: 126, h: 108, rotate: -2 },
      { ref: 'divider-grid-6cell', w: 146, h: 88, rotate: 1.5, opacity: 0.8 },
      { ref: 'p3d:0@100', w: 146, h: 116, rotate: -1.5 },
      { ref: 'tuck-tall-perfume', w: 82, h: 116, rotate: 4 },
    ],
  },
  {
    id: 'ab-4',
    direction: 'left',
    durationSec: 152,
    bandHeight: 148,
    gapPx: 52,
    baseOpacity: 0.16,
    items: [
      { ref: 'p3d:6@62', w: 158, h: 116, rotate: -1.5 },
      { ref: 'iso-stepped-display', w: 150, h: 122, rotate: 2 },
      { ref: 'combo:2@76', w: 232, h: 108, rotate: -1 },
      { ref: 'iso-triangle-tube', w: 160, h: 98, rotate: 3, opacity: 0.9 },
      { ref: 'p2d:1', w: 160, h: 102, rotate: -2 },
      { ref: 'iso-wine-carrier', w: 104, h: 128, rotate: 2.5 },
      { ref: 'iso-bookwrap-ajar', w: 160, h: 98, rotate: -1.5 },
      { ref: 'octagon-cross', w: 114, h: 114, rotate: 5, opacity: 0.8 },
      { ref: 'p3d:4@100', w: 146, h: 118, rotate: 1.5 },
      { ref: 'iso-bottle-sleeve-duo', w: 126, h: 124, rotate: -2 },
      { ref: 'triangle-prism-net', w: 158, h: 102, rotate: 1, opacity: 0.84 },
      { ref: 'iso-pyramid-carton', w: 122, h: 114, rotate: 3 },
      { ref: 'combo:5@90', w: 218, h: 106, rotate: -1.5 },
      { ref: 'bag-wide-tote', w: 132, h: 98, rotate: 2 },
      { ref: 'iso-pillow-curved', w: 156, h: 98, rotate: -2.5 },
    ],
  },
  {
    id: 'ab-5',
    direction: 'right',
    durationSec: 134,
    bandHeight: 140,
    gapPx: 46,
    baseOpacity: 0.22,
    items: [
      { ref: 'iso-flip-tuck-open', w: 104, h: 126, rotate: -2 },
      { ref: 'iso-flat-to-3d-hex', w: 196, h: 104, rotate: 1 },
      { ref: 'p3d:9@64', w: 144, h: 116, rotate: -1.5 },
      { ref: 'pizza-blank-ears', w: 154, h: 120, rotate: 1.5, opacity: 0.85 },
      { ref: 'combo:8@82', w: 226, h: 104, rotate: -1 },
      { ref: 'iso-drawer-open', w: 152, h: 104, rotate: 2 },
      { ref: 'cross-notched-corners', w: 138, h: 112, rotate: -2.5, opacity: 0.82 },
      { ref: 'p3d:3@96', w: 148, h: 114, rotate: 1.5 },
      { ref: 'scalloped-cake-box', w: 156, h: 102, rotate: -1.5 },
      { ref: 'p2d:4', w: 168, h: 106, rotate: 1 },
      { ref: 'tray-6-cupcake', w: 148, h: 98, rotate: -2, opacity: 0.82 },
      { ref: 'magnetic-clamshell-outline', w: 168, h: 108, rotate: 1.5 },
      { ref: 'pyramid-blank', w: 108, h: 108, rotate: 5, opacity: 0.8 },
      { ref: 'p3d:10@100', w: 138, h: 116, rotate: -2 },
      { ref: 'book-wrap-hinged', w: 174, h: 88, rotate: 1 },
    ],
  },
];

function OrthoWireframeSvg({
  drawing,
  className = 'w-full h-full',
}: {
  drawing: ProjectedLineDrawing;
  className?: string;
}) {
  return (
    <svg
      viewBox={drawing.viewBox}
      preserveAspectRatio="xMidYMid meet"
      className={className}
      aria-hidden="true"
    >
      {drawing.faces.map((f, i) => (
        <polygon
          key={i}
          points={f.points}
          fill="none"
          className="stroke-[#5d4d38] dark:stroke-[#d4b07e]"
          strokeWidth={f.isSubtle ? 0.5 : 0.72}
          strokeOpacity={f.isSubtle ? 0.52 : 0.95}
          strokeLinejoin="miter"
          vectorEffect="non-scaling-stroke"
        />
      ))}
      {drawing.handlePolylines.map((h, i) => (
        <polyline
          key={`h-${i}`}
          points={h.points}
          fill="none"
          className="stroke-[#5d4d38] dark:stroke-[#d4b07e]"
          strokeWidth={0.68}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  );
}

/**
 * Pure hairline packaging line art scrolling across 5 alternating parallax bands:
 * live-projected 3D boxes of varied shapes & sizes, hand-drafted 3D isometric cartons,
 * 2D packaging templates, and flat-to-3D combinations. Zero fills or text; >50s non-repeating loops.
 */
export const HomeAmbientBackdrop = memo(function HomeAmbientBackdrop() {
  const { presetTemplates, lineArtMap, orthoCache, resolvedBands } = useMemo(() => {
    const pTemplates = BUILTIN_PRESETS.map((preset) => buildPresetTemplate(preset.params));
    const map = new Map<string, LineArtSpec>();
    for (const s of [...BOX_3D_LINE_ART, ...PACKAGING_2D_TEMPLATES]) {
      map.set(s.id, s);
    }

    const cache = new Map<string, ProjectedLineDrawing>();
    const ensureOrtho = (key: string) => {
      if (cache.has(key)) return;
      const [idxStr, progStr] = key.split('@');
      const preset = BUILTIN_PRESETS[Number(idxStr) % BUILTIN_PRESETS.length];
      const prog = Math.max(0, Math.min(100, Number(progStr) || 100));
      cache.set(key, computeOrthoLineDrawing(preset.params, prog));
    };

    for (const band of BACKDROP_BANDS) {
      for (const item of band.items) {
        if (item.ref.startsWith('p3d:')) ensureOrtho(item.ref.slice(4));
        else if (item.ref.startsWith('combo:')) ensureOrtho(item.ref.slice(6));
      }
    }

    const bands = BACKDROP_BANDS.map((band) => ({
      ...band,
      sequence: [...band.items, ...band.items],
    }));

    return { presetTemplates: pTemplates, lineArtMap: map, orthoCache: cache, resolvedBands: bands };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 overflow-hidden pointer-events-none select-none flex flex-col justify-between py-2"
    >
      {resolvedBands.map((band) => (
        <div
          key={band.id}
          className="relative w-full overflow-hidden shrink-0"
          style={{ height: band.bandHeight, opacity: band.baseOpacity }}
        >
          <div
            className={`flex items-center w-max ${
              band.direction === 'left' ? 'fc-marquee-track-left' : 'fc-marquee-track-right'
            }`}
            style={
              {
                gap: `${band.gapPx}px`,
                '--fc-marquee-duration': `${band.durationSec}s`,
              } as React.CSSProperties
            }
          >
            {band.sequence.map((item, idx) => {
              let content: React.ReactNode = null;

              if (item.ref.startsWith('p3d:')) {
                const drawing = orthoCache.get(item.ref.slice(4));
                if (!drawing) return null;
                content = <OrthoWireframeSvg drawing={drawing} />;
              } else if (item.ref.startsWith('p2d:')) {
                const tpl = presetTemplates[Number(item.ref.slice(4)) % presetTemplates.length];
                content = (
                  <svg
                    viewBox={tpl.viewBox}
                    preserveAspectRatio="xMidYMid meet"
                    className="w-full h-full"
                    aria-hidden="true"
                  >
                    {tpl.creaseD && (
                      <path
                        d={tpl.creaseD}
                        fill="none"
                        className="stroke-[#5d4d38] dark:stroke-[#d4b07e]"
                        strokeWidth="0.45"
                        strokeOpacity="0.44"
                        strokeLinejoin="miter"
                        vectorEffect="non-scaling-stroke"
                      />
                    )}
                    <path
                      d={tpl.cutD}
                      fill="none"
                      className="stroke-[#5d4d38] dark:stroke-[#d4b07e]"
                      strokeWidth="0.72"
                      strokeLinejoin="miter"
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                    />
                  </svg>
                );
              } else if (item.ref.startsWith('combo:')) {
                const key = item.ref.slice(6);
                const [idxStr] = key.split('@');
                const tpl = presetTemplates[Number(idxStr) % presetTemplates.length];
                const drawing = orthoCache.get(key);
                if (!drawing) return null;
                content = (
                  <div className="w-full h-full flex items-center justify-center gap-1.5">
                    <svg
                      viewBox={tpl.viewBox}
                      preserveAspectRatio="xMidYMid meet"
                      className="w-[46%] h-full"
                      aria-hidden="true"
                    >
                      {tpl.creaseD && (
                        <path
                          d={tpl.creaseD}
                          fill="none"
                          className="stroke-[#5d4d38] dark:stroke-[#d4b07e]"
                          strokeWidth="0.4"
                          strokeOpacity="0.4"
                          vectorEffect="non-scaling-stroke"
                        />
                      )}
                      <path
                        d={tpl.cutD}
                        fill="none"
                        className="stroke-[#5d4d38] dark:stroke-[#d4b07e]"
                        strokeWidth="0.68"
                        strokeLinejoin="miter"
                        vectorEffect="non-scaling-stroke"
                      />
                    </svg>
                    <svg
                      viewBox="0 0 24 12"
                      className="w-4 h-2.5 shrink-0"
                      aria-hidden="true"
                    >
                      <path
                        d="M1,6 H21 M16,2 L21,6 L16,10"
                        fill="none"
                        className="stroke-[#5d4d38] dark:stroke-[#d4b07e]"
                        strokeWidth="0.65"
                        strokeOpacity="0.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        vectorEffect="non-scaling-stroke"
                      />
                    </svg>
                    <div className="w-[44%] h-full">
                      <OrthoWireframeSvg drawing={drawing} />
                    </div>
                  </div>
                );
              } else {
                const spec = lineArtMap.get(item.ref);
                if (!spec) return null;
                content = (
                  <svg
                    viewBox={spec.viewBox}
                    preserveAspectRatio="xMidYMid meet"
                    className="w-full h-full"
                    aria-hidden="true"
                  >
                    {spec.sub && (
                      <path
                        d={spec.sub}
                        fill="none"
                        className="stroke-[#5d4d38] dark:stroke-[#d4b07e]"
                        strokeWidth="0.46"
                        strokeOpacity="0.46"
                        strokeLinejoin="round"
                        strokeLinecap="round"
                        vectorEffect="non-scaling-stroke"
                      />
                    )}
                    <path
                      d={spec.d}
                      fill="none"
                      className="stroke-[#5d4d38] dark:stroke-[#d4b07e]"
                      strokeWidth="0.72"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                    />
                  </svg>
                );
              }

              return (
                <div
                  key={`${band.id}-${item.ref}-${idx}`}
                  className="shrink-0 flex items-center justify-center"
                  style={{
                    width: item.w,
                    height: item.h,
                    opacity: item.opacity ?? 1,
                    transform: item.rotate ? `rotate(${item.rotate}deg)` : undefined,
                  }}
                >
                  {content}
                </div>
              );
            })}
          </div>
        </div>
      ))}

      {/* Soft paper vignette keeps center welcome typography crisp and legible */}
      <div
        className="absolute inset-0 dark:hidden"
        style={{
          background:
            'radial-gradient(ellipse 64% 58% at 50% 42%, rgba(243,238,227,0.44) 0%, rgba(243,238,227,0.08) 60%, rgba(243,238,227,0.56) 100%)',
        }}
      />
      <div
        className="absolute inset-0 hidden dark:block"
        style={{
          background:
            'radial-gradient(ellipse 64% 58% at 50% 42%, rgba(20,22,25,0.5) 0%, rgba(20,22,25,0.14) 60%, rgba(20,22,25,0.72) 100%)',
        }}
      />
    </div>
  );
});
