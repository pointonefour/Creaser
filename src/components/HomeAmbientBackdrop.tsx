import { memo, useMemo } from 'react';
import { generateRigidBoxDieline } from '../engine/rigidBoxGenerator';
import { BUILTIN_PRESETS } from '../engine/presets';
import { BoxParams, CadEntity } from '../types/dieline';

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

/**
 * Pure single-stroke CUT outline computed from a real FormaCAD packaging preset.
 * Zero creases, ticks, fills, dashes, or annotations.
 */
function buildPresetCutOutline(params: BoxParams): { d: string; viewBox: string } {
  const dl = generateRigidBoxDieline(params);
  const parts: string[] = [];
  for (const e of dl.entities) {
    if (e.layer !== 'CUT') continue;
    const seg = entityToSvgPath(e);
    if (seg) parts.push(seg);
  }
  const { minX, minY, width, height } = dl.bounds;
  const pad = Math.max(width, height) * 0.08 + 6;
  return {
    d: parts.join(' '),
    viewBox: `${(minX - pad).toFixed(1)} ${(minY - pad).toFixed(1)} ${(width + pad * 2).toFixed(1)} ${(height + pad * 2).toFixed(1)}`,
  };
}

interface OutlineSpec {
  id: string;
  viewBox: string;
  d: string;
}

/**
 * Hand-drafted pure single-stroke packaging outline silhouettes spanning diverse structural
 * families: pillow boxes, hexagons, octagons, carriers, pouches, wedge cartons, blisters,
 * gable packs, mailers, tubes, favor boxes, dividers, sleeves, and tapered cartons.
 * Every entry contains ONLY outer packaging silhouette path data (no fills, ticks, or text).
 */
const PACKAGING_SILHOUETTES: OutlineSpec[] = [
  // Pillow boxes (varied proportions)
  {
    id: 'pillow-classic',
    viewBox: '0 0 160 90',
    d: 'M24,18 C56,4 104,4 136,18 C154,32 154,58 136,72 C104,86 56,86 24,72 C6,58 6,32 24,18 Z',
  },
  {
    id: 'pillow-slim',
    viewBox: '0 0 200 66',
    d: 'M20,16 C64,2 136,2 180,16 C196,26 196,40 180,50 C136,64 64,64 20,50 C4,40 4,26 20,16 Z',
  },
  {
    id: 'pillow-tall',
    viewBox: '0 0 110 130',
    d: 'M22,20 C40,4 70,4 88,20 C104,48 104,82 88,110 C70,126 40,126 22,110 C6,82 6,48 22,20 Z',
  },
  {
    id: 'pillow-mini',
    viewBox: '0 0 100 64',
    d: 'M18,14 C38,4 62,4 82,14 C96,24 96,40 82,50 C62,60 38,60 18,50 C4,40 4,24 18,14 Z',
  },

  // Hexagonal, octagonal, pentagonal & triangular packaging blanks
  {
    id: 'hex-blank',
    viewBox: '0 0 150 130',
    d: 'M46,16 L104,16 L136,65 L104,114 L46,114 L14,65 Z',
  },
  {
    id: 'hex-flat-star',
    viewBox: '0 0 160 150',
    d: 'M58,14 L102,14 L112,38 L140,34 L152,66 L132,88 L144,114 L112,126 L98,142 L62,142 L48,126 L16,114 L28,88 L8,66 L20,34 L48,38 Z',
  },
  {
    id: 'octagon-tray',
    viewBox: '0 0 140 140',
    d: 'M46,10 L94,10 L130,46 L130,94 L94,130 L46,130 L10,94 L10,46 Z',
  },
  {
    id: 'octagon-cross',
    viewBox: '0 0 160 160',
    d: 'M56,8 L104,8 L108,34 L126,34 L152,56 L152,104 L126,126 L108,126 L104,152 L56,152 L52,126 L34,126 L8,104 L8,56 L34,34 L52,34 Z',
  },
  {
    id: 'pentagon-box',
    viewBox: '0 0 130 124',
    d: 'M65,10 L120,48 L99,114 L31,114 L10,48 Z',
  },
  {
    id: 'triangle-wedge',
    viewBox: '0 0 160 112',
    d: 'M14,98 L80,14 L146,98 Z',
  },
  {
    id: 'triangle-prism-net',
    viewBox: '0 0 180 116',
    d: 'M18,28 L66,28 L90,8 L114,28 L162,28 L172,56 L162,88 L114,88 L90,108 L66,88 L18,88 Z',
  },
  {
    id: 'pyramid-blank',
    viewBox: '0 0 148 148',
    d: 'M74,8 L96,52 L140,74 L96,96 L74,140 L52,96 L8,74 L52,52 Z',
  },
  {
    id: 'diamond-favor',
    viewBox: '0 0 150 110',
    d: 'M75,8 L142,55 L75,102 L8,55 Z',
  },

  // Folding cartons & tuck silhouettes (different aspect ratios)
  {
    id: 'tuck-tall-perfume',
    viewBox: '0 0 120 168',
    d: 'M30,10 L90,10 L94,30 L108,30 L108,42 L108,130 L96,130 L96,144 L88,158 L32,158 L24,144 L24,130 L12,130 L12,30 L26,30 Z',
  },
  {
    id: 'tuck-squat-jar',
    viewBox: '0 0 180 112',
    d: 'M14,34 L46,34 L50,12 L102,12 L106,34 L166,34 L166,78 L138,78 L134,100 L82,100 L78,78 L14,78 Z',
  },
  {
    id: 'tuck-strip-tube',
    viewBox: '0 0 220 96',
    d: 'M10,30 L42,30 L46,12 L74,12 L78,30 L178,30 L182,14 L210,14 L210,82 L182,82 L178,66 L78,66 L74,84 L46,84 L42,66 L10,66 Z',
  },
  {
    id: 'tuck-wide-flat',
    viewBox: '0 0 210 120',
    d: 'M14,28 L52,28 L56,10 L154,10 L158,28 L196,28 L196,92 L158,92 L154,110 L56,110 L52,92 L14,92 Z',
  },
  {
    id: 'tuck-mini-drop',
    viewBox: '0 0 112 96',
    d: 'M12,30 L32,30 L36,12 L76,12 L80,30 L100,30 L100,66 L80,66 L76,84 L36,84 L32,66 L12,66 Z',
  },
  {
    id: 'tuck-arched-top',
    viewBox: '0 0 124 148',
    d: 'M24,44 C24,14 100,14 100,44 L112,44 L112,118 L92,118 L86,138 L38,138 L32,118 L12,118 L12,44 Z',
  },
  {
    id: 'tuck-wing-blank',
    viewBox: '0 0 200 130',
    d: 'M10,48 L36,36 L58,36 L62,14 L138,14 L142,36 L164,36 L190,48 L190,82 L164,94 L142,94 L138,116 L62,116 L58,94 L36,94 L10,82 Z',
  },
  {
    id: 'auto-lock-base',
    viewBox: '0 0 180 128',
    d: 'M14,30 L42,30 L46,12 L78,12 L82,30 L118,30 L122,12 L154,12 L158,30 L168,30 L168,86 L152,116 L122,116 L112,96 L94,116 L62,116 L46,96 L28,116 L14,86 Z',
  },
  {
    id: 'display-header-box',
    viewBox: '0 0 144 156',
    d: 'M20,42 C20,16 124,16 124,42 L124,62 L136,68 L136,136 L108,136 L104,148 L40,148 L36,136 L8,136 L8,68 L20,62 Z',
  },
  {
    id: 'double-wing-sleeve',
    viewBox: '0 0 216 90',
    d: 'M10,20 L38,10 L178,10 L206,20 L206,70 L178,80 L38,80 L10,70 Z',
  },

  // Rigid & drawer cross-style blanks
  {
    id: 'cross-shallow',
    viewBox: '0 0 160 126',
    d: 'M40,12 L120,12 L120,38 L148,38 L148,88 L120,88 L120,114 L40,114 L40,88 L12,88 L12,38 L40,38 Z',
  },
  {
    id: 'cross-deep-cube',
    viewBox: '0 0 144 144',
    d: 'M48,10 L96,10 L96,48 L134,48 L134,96 L96,96 L96,134 L48,134 L48,96 L10,96 L10,48 L48,48 Z',
  },
  {
    id: 'cross-notched-corners',
    viewBox: '0 0 164 134',
    d: 'M42,10 L122,10 L126,28 L136,38 L154,42 L154,92 L136,96 L126,106 L122,124 L42,124 L38,106 L28,96 L10,92 L10,42 L28,38 L38,28 Z',
  },
  {
    id: 'cross-bevel-tray',
    viewBox: '0 0 176 112',
    d: 'M36,12 L140,12 L146,32 L166,38 L166,74 L146,80 L140,100 L36,100 L30,80 L10,74 L10,38 L30,32 Z',
  },
  {
    id: 'cross-long-shirt',
    viewBox: '0 0 210 116',
    d: 'M34,10 L176,10 L176,34 L200,34 L200,82 L176,82 L176,106 L34,106 L34,82 L10,82 L10,34 L34,34 Z',
  },
  {
    id: 'matchbox-tray-notch',
    viewBox: '0 0 156 106',
    d: 'M24,10 L132,10 L132,30 L146,30 L146,76 L132,76 L132,96 L24,96 L24,76 L10,76 L10,60 A8,8 0 0,0 10,46 L10,30 L24,30 Z',
  },
  {
    id: 'book-wrap-hinged',
    viewBox: '0 0 220 110',
    d: 'M12,18 L196,18 L208,32 L208,78 L196,92 L12,92 L12,72 L24,62 L24,48 L12,38 Z',
  },
  {
    id: 'magnetic-clamshell-outline',
    viewBox: '0 0 208 134',
    d: 'M14,28 L166,28 L174,40 L196,46 L196,88 L174,94 L166,106 L14,106 L14,88 L30,82 L30,52 L14,46 Z',
  },
  {
    id: 'slipcase-thumb-cut',
    viewBox: '0 0 118 148',
    d: 'M16,12 L102,12 L102,136 L16,136 L16,90 A16,16 0 0,0 16,58 Z',
  },
  {
    id: 'shoulder-collar',
    viewBox: '0 0 172 96',
    d: 'M12,16 L160,16 L160,80 L12,80 Z M36,34 L136,34 L136,62 L36,62 Z',
  },
  {
    id: 'lid-skirt-frame',
    viewBox: '0 0 154 114',
    d: 'M12,12 L142,12 L142,102 L12,102 Z M32,32 L122,32 L122,82 L32,82 Z',
  },

  // Carriers, bags, pouches & handles
  {
    id: 'bag-portrait',
    viewBox: '0 0 112 152',
    d: 'M18,46 L94,46 L102,140 L10,140 Z M40,46 C40,12 72,12 72,46',
  },
  {
    id: 'bag-wide-tote',
    viewBox: '0 0 168 124',
    d: 'M18,42 L150,42 L158,114 L10,114 Z M60,42 C60,10 108,10 108,42',
  },
  {
    id: 'bag-luxury-square',
    viewBox: '0 0 132 138',
    d: 'M18,44 L114,44 L120,128 L12,128 Z M46,44 C46,14 86,14 86,44',
  },
  {
    id: 'bag-narrow-bottle',
    viewBox: '0 0 82 162',
    d: 'M14,44 L68,44 L72,150 L10,150 Z M28,44 C28,12 54,12 54,44',
  },
  {
    id: 'gable-carrier-outline',
    viewBox: '0 0 124 148',
    d: 'M16,58 L38,16 L86,16 L108,58 L108,136 L16,136 Z M46,32 L78,32 L78,42 L46,42 Z',
  },
  {
    id: 'wine-carrier-dual',
    viewBox: '0 0 136 164',
    d: 'M46,10 L90,10 L102,38 L120,68 L120,152 L16,152 L16,68 L34,38 Z M54,28 L82,28 L82,40 L54,40 Z',
  },
  {
    id: 'cup-carrier-tray',
    viewBox: '0 0 184 96',
    d: 'M24,22 L160,22 L174,80 L10,80 Z M48,51 A14,14 0 1,0 76,51 A14,14 0 1,0 48,51 M108,51 A14,14 0 1,0 136,51 A14,14 0 1,0 108,51',
  },
  {
    id: 'pouch-standup',
    viewBox: '0 0 118 156',
    d: 'M18,16 L100,16 L108,132 L88,144 L30,144 L10,132 Z M44,28 L74,28',
  },
  {
    id: 'pouch-gusset-tall',
    viewBox: '0 0 100 162',
    d: 'M14,12 L86,12 L86,136 L68,150 L32,150 L14,136 Z',
  },
  {
    id: 'pouch-flat-sachet',
    viewBox: '0 0 120 138',
    d: 'M14,14 L106,14 L106,124 L14,124 Z M100,32 L106,38 L100,44',
  },
  {
    id: 'takeaway-noodle-blank',
    viewBox: '0 0 156 124',
    d: 'M26,48 L52,16 L104,16 L130,48 L142,108 L14,108 Z',
  },
  {
    id: 'fries-scoop-outline',
    viewBox: '0 0 124 140',
    d: 'M16,36 C38,56 86,56 108,36 L98,128 L26,128 Z M26,36 C44,10 80,10 98,36',
  },
  {
    id: 'flower-taper-carrier',
    viewBox: '0 0 132 152',
    d: 'M12,26 L120,26 L94,140 L38,140 Z M46,26 C46,8 86,8 86,26',
  },
  {
    id: 'cone-sleeve-wrap',
    viewBox: '0 0 140 120',
    d: 'M14,26 C52,4 88,4 126,26 L92,108 C78,116 62,116 48,108 Z',
  },

  // Mailers, envelopes, folders & clamshells
  {
    id: 'envelope-mailer-open',
    viewBox: '0 0 166 138',
    d: 'M14,44 L83,10 L152,44 L152,124 L14,124 Z',
  },
  {
    id: 'envelope-pointed-flap',
    viewBox: '0 0 190 112',
    d: 'M12,38 L95,10 L178,38 L178,100 L12,100 Z',
  },
  {
    id: 'book-mailer-cross',
    viewBox: '0 0 212 132',
    d: 'M14,28 L64,28 L72,12 L140,12 L148,28 L198,28 L198,104 L148,104 L140,120 L72,120 L64,104 L14,104 Z',
  },
  {
    id: 'roll-end-mailer-wings',
    viewBox: '0 0 206 146',
    d: 'M24,14 L182,14 L182,36 L196,42 L196,104 L182,110 L182,132 L148,132 L144,120 L62,120 L58,132 L24,132 L24,110 L10,104 L10,42 L24,36 Z',
  },
  {
    id: 'pizza-blank-ears',
    viewBox: '0 0 184 148',
    d: 'M30,12 L154,12 L160,30 L174,34 L174,114 L160,118 L154,136 L30,136 L24,118 L10,114 L10,34 L24,30 Z',
  },
  {
    id: 'document-folder-tab',
    viewBox: '0 0 198 118',
    d: 'M12,24 L68,24 L76,12 L122,12 L130,24 L186,24 L186,106 L12,106 Z',
  },
  {
    id: 'bubble-mailer-seal',
    viewBox: '0 0 144 166',
    d: 'M18,16 L126,16 L126,150 L18,150 Z M18,38 L126,38',
  },
  {
    id: 'clamshell-burger',
    viewBox: '0 0 186 104',
    d: 'M16,24 C20,10 166,10 170,24 L174,52 L170,80 C166,94 20,94 16,80 L12,52 Z',
  },
  {
    id: 'sandwich-wedge-hinge',
    viewBox: '0 0 182 96',
    d: 'M16,78 L86,18 L166,78 Z M16,78 L16,86 L166,86 L166,78',
  },

  // Blister cards, hang tags, tubes & inserts
  {
    id: 'blister-euro-hole',
    viewBox: '0 0 106 164',
    d: 'M18,14 L88,14 A8,8 0 0,1 96,22 L96,144 A8,8 0 0,1 88,152 L18,152 A8,8 0 0,1 10,144 L10,22 A8,8 0 0,1 18,14 Z M38,32 C38,24 68,24 68,32 C68,36 62,38 58,38 L48,38 C44,38 38,36 38,32 Z',
  },
  {
    id: 'hang-tag-chamfer',
    viewBox: '0 0 90 146',
    d: 'M28,12 L62,12 L80,32 L80,134 L10,134 L10,32 Z M45,28 A6,6 0 1,0 45,40 A6,6 0 1,0 45,28',
  },
  {
    id: 'scalloped-favor-tag',
    viewBox: '0 0 130 130',
    d: 'M65,12 C80,12 88,22 98,28 C108,34 118,46 118,65 C118,84 108,96 98,102 C88,108 80,118 65,118 C50,118 42,108 32,102 C22,96 12,84 12,65 C12,46 22,34 32,28 C42,22 50,12 65,12 Z',
  },
  {
    id: 'round-tube-cap',
    viewBox: '0 0 112 152',
    d: 'M14,24 A42,12 0 1,0 98,24 A42,12 0 1,0 14,24 M14,24 L14,128 A42,12 0 0,0 98,128 L98,24 M14,50 A42,12 0 0,0 98,50',
  },
  {
    id: 'cylinder-tin-squat',
    viewBox: '0 0 144 96',
    d: 'M14,24 A58,14 0 1,0 130,24 A58,14 0 1,0 14,24 M14,24 L14,72 A58,14 0 0,0 130,72 L130,24',
  },
  {
    id: 'divider-grid-6cell',
    viewBox: '0 0 174 106',
    d: 'M12,14 L162,14 L162,92 L12,92 Z M62,14 L62,92 M112,14 L112,92 M12,53 L162,53',
  },
  {
    id: 'divider-slot-comb',
    viewBox: '0 0 198 68',
    d: 'M10,12 L48,12 L48,40 L56,40 L56,12 L96,12 L96,40 L104,40 L104,12 L144,12 L144,40 L152,40 L152,12 L188,12 L188,56 L10,56 Z',
  },
  {
    id: 'bottle-collar-arc',
    viewBox: '0 0 162 112',
    d: 'M12,98 C12,38 150,38 150,98 L114,98 C114,68 48,68 48,98 Z',
  },
  {
    id: 'tray-6-cupcake',
    viewBox: '0 0 184 122',
    d: 'M12,12 L172,12 L172,110 L12,110 Z M44,38 A16,16 0 1,0 44,70 A16,16 0 1,0 44,38 M92,38 A16,16 0 1,0 92,70 A16,16 0 1,0 92,38 M140,38 A16,16 0 1,0 140,70 A16,16 0 1,0 140,38',
  },
  {
    id: 'oval-hat-box',
    viewBox: '0 0 156 108',
    d: 'M14,54 A64,38 0 1,0 142,54 A64,38 0 1,0 14,54 M24,54 A54,29 0 1,0 132,54 A54,29 0 1,0 24,54',
  },
  {
    id: 'heart-gift-box',
    viewBox: '0 0 140 128',
    d: 'M70,114 C28,86 12,62 12,40 C12,20 28,10 46,10 C58,10 66,18 70,26 C74,18 82,10 94,10 C112,10 128,20 128,40 C128,62 112,86 70,114 Z',
  },
  {
    id: 'lantern-favor-blank',
    viewBox: '0 0 164 134',
    d: 'M38,14 L126,14 L152,67 L126,120 L38,120 L12,67 Z M54,32 L110,32 L126,67 L110,102 L54,102 L38,67 Z',
  },
  {
    id: 'corner-lock-bakery',
    viewBox: '0 0 190 122',
    d: 'M36,12 L154,12 L162,32 L180,38 L180,84 L162,90 L154,110 L36,110 L28,90 L10,84 L10,38 L28,32 Z',
  },
  {
    id: 'stepped-platform-insert',
    viewBox: '0 0 176 92',
    d: 'M12,78 L12,48 L52,48 L52,20 L124,20 L124,48 L164,48 L164,78 Z',
  },
  {
    id: 'tapered-sleeve-band',
    viewBox: '0 0 192 86',
    d: 'M24,14 L168,14 L182,72 L10,72 Z',
  },
  {
    id: 'boat-sushi-tray',
    viewBox: '0 0 186 78',
    d: 'M10,20 L176,20 L152,66 L34,66 Z',
  },
  {
    id: 'bottle-box-window-cut',
    viewBox: '0 0 112 168',
    d: 'M18,12 L94,12 L94,156 L18,156 Z M34,46 L78,46 L78,122 L34,122 Z',
  },
  {
    id: 'crate-slotted-blank',
    viewBox: '0 0 182 110',
    d: 'M14,18 L168,18 L168,96 L14,96 Z M66,34 L116,34 A7,7 0 0,1 116,48 L66,48 A7,7 0 0,1 66,34 Z',
  },
  {
    id: 'gift-pocket-arch',
    viewBox: '0 0 144 120',
    d: 'M14,22 C44,44 100,44 130,22 L130,108 L14,108 Z',
  },
  {
    id: 'hexagon-sleeve-wrap',
    viewBox: '0 0 212 88',
    d: 'M12,18 L42,10 L76,18 L110,10 L144,18 L178,10 L200,18 L200,70 L178,78 L144,70 L110,78 L76,70 L42,78 L12,70 Z',
  },
  {
    id: 'double-tuck-oval-window',
    viewBox: '0 0 140 132',
    d: 'M18,16 L122,16 L122,116 L18,116 Z M40,66 A30,22 0 1,0 100,66 A30,22 0 1,0 40,66',
  },
  {
    id: 'scalloped-cake-box',
    viewBox: '0 0 188 124',
    d: 'M24,20 L164,20 L178,44 L178,96 L164,110 L24,110 L10,96 L10,44 Z M64,20 C72,6 116,6 124,20',
  },
];

interface BandPlacement {
  ref: string; // 'preset:<idx>' or silhouette id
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
 * 5 long horizontal bands with 15–17 UNIQUE packaging outlines per band (zero repeats inside any band).
 * Durations are 112–154 seconds, guaranteeing zero repetition well past a 50-second viewing window.
 */
const OUTLINE_BANDS: MarqueeBandSpec[] = [
  {
    id: 'ob-1',
    direction: 'right',
    durationSec: 118,
    bandHeight: 138,
    gapPx: 46,
    baseOpacity: 0.22,
    items: [
      { ref: 'preset:0', w: 168, h: 112, rotate: -2 },
      { ref: 'pillow-classic', w: 132, h: 74, rotate: 4, opacity: 0.85 },
      { ref: 'hex-blank', w: 96, h: 84, rotate: -6 },
      { ref: 'tuck-tall-perfume', w: 86, h: 120, rotate: 2 },
      { ref: 'preset:8', w: 184, h: 108, rotate: -1, opacity: 0.9 },
      { ref: 'bag-portrait', w: 78, h: 106, rotate: -4 },
      { ref: 'oval-hat-box', w: 134, h: 92, rotate: 3, opacity: 0.8 },
      { ref: 'gable-carrier-outline', w: 92, h: 110, rotate: -2 },
      { ref: 'book-mailer-cross', w: 166, h: 104, rotate: 1.5 },
      { ref: 'round-tube-cap', w: 74, h: 102, rotate: 5, opacity: 0.85 },
      { ref: 'preset:4', w: 174, h: 112, rotate: -1.5 },
      { ref: 'blister-euro-hole', w: 76, h: 116, rotate: -3 },
      { ref: 'cross-shallow', w: 144, h: 108, rotate: 2 },
      { ref: 'scalloped-favor-tag', w: 96, h: 96, rotate: -7, opacity: 0.78 },
      { ref: 'envelope-mailer-open', w: 134, h: 110, rotate: 2.5 },
      { ref: 'divider-grid-6cell', w: 148, h: 88, rotate: -2, opacity: 0.82 },
    ],
  },
  {
    id: 'ob-2',
    direction: 'left',
    durationSec: 136,
    bandHeight: 150,
    gapPx: 54,
    baseOpacity: 0.16,
    items: [
      { ref: 'preset:2', w: 190, h: 124, rotate: 1.5 },
      { ref: 'octagon-tray', w: 108, h: 108, rotate: 7 },
      { ref: 'wine-carrier-dual', w: 94, h: 116, rotate: -3, opacity: 0.9 },
      { ref: 'pillow-slim', w: 172, h: 58, rotate: -2 },
      { ref: 'auto-lock-base', w: 148, h: 104, rotate: 1 },
      { ref: 'preset:6', w: 198, h: 116, rotate: -1.5, opacity: 0.88 },
      { ref: 'cylinder-tin-squat', w: 118, h: 78, rotate: 3 },
      { ref: 'tuck-wide-flat', w: 170, h: 98, rotate: -2 },
      { ref: 'triangle-wedge', w: 118, h: 84, rotate: 5, opacity: 0.82 },
      { ref: 'bag-wide-tote', w: 134, h: 100, rotate: -2.5 },
      { ref: 'matchbox-tray-notch', w: 138, h: 94, rotate: 2 },
      { ref: 'preset:9', w: 182, h: 112, rotate: -1 },
      { ref: 'hang-tag-chamfer', w: 66, h: 108, rotate: 6, opacity: 0.78 },
      { ref: 'shoulder-collar', w: 146, h: 82, rotate: -2 },
      { ref: 'pyramid-blank', w: 114, h: 114, rotate: 4 },
      { ref: 'roll-end-mailer-wings', w: 168, h: 118, rotate: -1.5 },
    ],
  },
  {
    id: 'ob-3',
    direction: 'right',
    durationSec: 124,
    bandHeight: 136,
    gapPx: 48,
    baseOpacity: 0.19,
    items: [
      { ref: 'cup-carrier-tray', w: 156, h: 82, rotate: -2 },
      { ref: 'preset:5', w: 188, h: 114, rotate: 1.2 },
      { ref: 'pouch-standup', w: 86, h: 114, rotate: -4, opacity: 0.86 },
      { ref: 'cross-deep-cube', w: 118, h: 118, rotate: 2.5 },
      { ref: 'tuck-squat-jar', w: 152, h: 96, rotate: -1.5 },
      { ref: 'flower-taper-carrier', w: 96, h: 112, rotate: 3 },
      { ref: 'preset:1', w: 174, h: 112, rotate: -2, opacity: 0.9 },
      { ref: 'hexagon-sleeve-wrap', w: 176, h: 74, rotate: 1 },
      { ref: 'clamshell-burger', w: 150, h: 84, rotate: -3 },
      { ref: 'pentagon-box', w: 102, h: 96, rotate: 5, opacity: 0.8 },
      { ref: 'display-header-box', w: 104, h: 116, rotate: -2 },
      { ref: 'preset:10', w: 182, h: 110, rotate: 1.5 },
      { ref: 'boat-sushi-tray', w: 152, h: 64, rotate: -3 },
      { ref: 'slipcase-thumb-cut', w: 88, h: 112, rotate: 4, opacity: 0.86 },
      { ref: 'tray-6-cupcake', w: 154, h: 102, rotate: -1 },
      { ref: 'diamond-favor', w: 118, h: 86, rotate: 6 },
    ],
  },
  {
    id: 'ob-4',
    direction: 'left',
    durationSec: 148,
    bandHeight: 144,
    gapPx: 52,
    baseOpacity: 0.145,
    items: [
      { ref: 'preset:3', w: 184, h: 116, rotate: -1.5 },
      { ref: 'tuck-strip-tube', w: 186, h: 80, rotate: 2 },
      { ref: 'heart-gift-box', w: 106, h: 96, rotate: -5, opacity: 0.8 },
      { ref: 'cross-notched-corners', w: 142, h: 116, rotate: 1.5 },
      { ref: 'takeaway-noodle-blank', w: 128, h: 102, rotate: -3 },
      { ref: 'preset:7', w: 182, h: 118, rotate: 2, opacity: 0.9 },
      { ref: 'book-wrap-hinged', w: 182, h: 90, rotate: -1 },
      { ref: 'pillow-tall', w: 88, h: 104, rotate: 4 },
      { ref: 'divider-slot-comb', w: 170, h: 58, rotate: -2, opacity: 0.82 },
      { ref: 'lantern-favor-blank', w: 132, h: 108, rotate: 3 },
      { ref: 'bubble-mailer-seal', w: 96, h: 112, rotate: -3 },
      { ref: 'tuck-arched-top', w: 94, h: 114, rotate: 2.5 },
      { ref: 'pizza-blank-ears', w: 158, h: 124, rotate: -1.5, opacity: 0.88 },
      { ref: 'fries-scoop-outline', w: 90, h: 104, rotate: -4 },
      { ref: 'lid-skirt-frame', w: 132, h: 96, rotate: 2 },
      { ref: 'bag-narrow-bottle', w: 62, h: 120, rotate: 3.5 },
    ],
  },
  {
    id: 'ob-5',
    direction: 'right',
    durationSec: 128,
    bandHeight: 132,
    gapPx: 44,
    baseOpacity: 0.2,
    items: [
      { ref: 'cross-long-shirt', w: 180, h: 98, rotate: 1.5 },
      { ref: 'tuck-mini-drop', w: 96, h: 82, rotate: -5, opacity: 0.82 },
      { ref: 'bottle-collar-arc', w: 136, h: 94, rotate: 2 },
      { ref: 'octagon-cross', w: 118, h: 118, rotate: -4 },
      { ref: 'sandwich-wedge-hinge', w: 150, h: 78, rotate: 2 },
      { ref: 'crate-slotted-blank', w: 152, h: 92, rotate: -1.5 },
      { ref: 'bag-luxury-square', w: 102, h: 106, rotate: 3, opacity: 0.88 },
      { ref: 'scalloped-cake-box', w: 158, h: 104, rotate: -2 },
      { ref: 'pouch-gusset-tall', w: 72, h: 116, rotate: -3 },
      { ref: 'double-wing-sleeve', w: 178, h: 74, rotate: 1 },
      { ref: 'magnetic-clamshell-outline', w: 174, h: 112, rotate: -1.5 },
      { ref: 'cone-sleeve-wrap', w: 114, h: 96, rotate: 4, opacity: 0.8 },
      { ref: 'bottle-box-window-cut', w: 80, h: 118, rotate: -2 },
      { ref: 'corner-lock-bakery', w: 156, h: 100, rotate: 1.5 },
      { ref: 'hex-flat-star', w: 116, h: 108, rotate: -6 },
      { ref: 'envelope-pointed-flap', w: 156, h: 92, rotate: 2.5 },
      { ref: 'document-folder-tab', w: 162, h: 96, rotate: -1 },
    ],
  },
];

/**
 * Pure single-stroke packaging outlines scrolling across 5 alternating parallax bands.
 * Zero fills, creases, ticks, text, or non-packaging shapes; long loops avoid repeats well past 50s.
 */
export const HomeAmbientBackdrop = memo(function HomeAmbientBackdrop() {
  const { presetOutlines, silhouetteMap, resolvedBands } = useMemo(() => {
    const pOutlines = BUILTIN_PRESETS.map((preset) => buildPresetCutOutline(preset.params));
    const sMap = new Map<string, OutlineSpec>();
    for (const s of PACKAGING_SILHOUETTES) {
      sMap.set(s.id, s);
    }
    const bands = OUTLINE_BANDS.map((band) => ({
      ...band,
      // Two identical halves enable seamless -50% → 0% infinite looping;
      // the loop period equals band.durationSec (118–148s per band).
      sequence: [...band.items, ...band.items],
    }));
    return { presetOutlines: pOutlines, silhouetteMap: sMap, resolvedBands: bands };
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
              let viewBox: string;
              let d: string;
              if (item.ref.startsWith('preset:')) {
                const presetIdx = Number(item.ref.slice(7));
                const outline = presetOutlines[presetIdx % presetOutlines.length];
                viewBox = outline.viewBox;
                d = outline.d;
              } else {
                const spec = silhouetteMap.get(item.ref);
                if (!spec) return null;
                viewBox = spec.viewBox;
                d = spec.d;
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
                  <svg
                    viewBox={viewBox}
                    preserveAspectRatio="xMidYMid meet"
                    className="w-full h-full"
                    aria-hidden="true"
                  >
                    <path
                      d={d}
                      fill="none"
                      className="stroke-[#5d4d38] dark:stroke-[#d4b07e]"
                      strokeWidth="0.7"
                      strokeLinejoin="miter"
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                    />
                  </svg>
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
