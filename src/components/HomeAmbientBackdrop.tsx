import { memo, useMemo } from 'react';
import { generateRigidBoxDieline } from '../engine/rigidBoxGenerator';
import { BUILTIN_PRESETS } from '../engine/presets';
import { BoxParams, CadEntity } from '../types/dieline';
import { computeOrthoLineDrawing } from './TemplateLineArt';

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
 * Detailed flat CAD blueprint generated from the real geometry engine with crop ticks,
 * registration crosshairs, wrap-cut halo, and dual-tone architectural ink.
 */
const AnnotatedBlueprintSvg = memo(function AnnotatedBlueprintSvg({
  params,
  showTicks = true,
  accentVariant = 'primary',
}: {
  params: BoxParams;
  showTicks?: boolean;
  accentVariant?: 'primary' | 'warm' | 'cool';
}) {
  const geo = useMemo(() => {
    const dl = generateRigidBoxDieline(params);
    const cuts: string[] = [];
    const creases: string[] = [];
    const wraps: string[] = [];

    for (const e of dl.entities) {
      const d = entityToSvgPath(e);
      if (!d) continue;
      if (e.layer === 'CUT') {
        cuts.push(d);
      } else if (e.layer === 'V_GROOVE' || e.layer === 'CREASE' || e.layer === 'FOLD') {
        creases.push(d);
      } else if (e.layer === 'WRAP_CUT' || e.layer === 'BLEED') {
        wraps.push(d);
      }
    }

    const { minX, minY, width, height } = dl.bounds;
    const pad = Math.max(width, height) * 0.14 + 10;
    const vbX = minX - pad;
    const vbY = minY - pad;
    const vbW = width + pad * 2;
    const vbH = height + pad * 2;
    const tick = Math.max(6, Math.min(width, height) * 0.08);
    const cx = minX + width * 0.5;
    const cy = minY + height * 0.5;

    return {
      cutPath: cuts.join(' '),
      creasePath: creases.join(' '),
      wrapPath: wraps.join(' '),
      vb: `${vbX.toFixed(1)} ${vbY.toFixed(1)} ${vbW.toFixed(1)} ${vbH.toFixed(1)}`,
      minX,
      minY,
      maxX: minX + width,
      maxY: minY + height,
      cx,
      cy,
      tick,
      crossR: tick * 0.55,
    };
  }, [params]);

  const cutClass =
    accentVariant === 'warm'
      ? 'stroke-[#7c5329] dark:stroke-[#e0b272]'
      : accentVariant === 'cool'
        ? 'stroke-[#4c5b50] dark:stroke-[#9eb5a8]'
        : 'stroke-[#5d4d38] dark:stroke-[#d4b07e]';
  const accentClass =
    accentVariant === 'warm'
      ? 'stroke-[#b45309] dark:stroke-[#f0bd73]'
      : accentVariant === 'cool'
        ? 'stroke-[#6b7b70] dark:stroke-[#a6c2b4]'
        : 'stroke-[#8a765c] dark:stroke-[#c7a16b]';

  return (
    <svg
      viewBox={geo.vb}
      preserveAspectRatio="xMidYMid meet"
      className="w-full h-full"
      aria-hidden="true"
    >
      {geo.wrapPath && (
        <path
          d={geo.wrapPath}
          fill="none"
          className={accentClass}
          strokeOpacity="0.48"
          strokeWidth="0.65"
          strokeDasharray="6 4"
          vectorEffect="non-scaling-stroke"
        />
      )}
      {geo.cutPath && (
        <path
          d={geo.cutPath}
          fill="none"
          className={cutClass}
          strokeWidth="0.95"
          strokeLinejoin="miter"
          strokeLinecap="square"
          vectorEffect="non-scaling-stroke"
        />
      )}
      {geo.creasePath && (
        <path
          d={geo.creasePath}
          fill="none"
          className={accentClass}
          strokeOpacity="0.82"
          strokeWidth="0.65"
          strokeDasharray="3.2 2.4"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      )}
      {showTicks && (
        <g className={accentClass} strokeOpacity="0.58" strokeWidth="0.6" vectorEffect="non-scaling-stroke">
          {/* Corner drafting crop marks */}
          <path
            d={`M${geo.minX - geo.tick * 0.6},${geo.minY}H${geo.minX - geo.tick * 1.4} M${geo.minX},${geo.minY - geo.tick * 0.6}V${geo.minY - geo.tick * 1.4}`}
            fill="none"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={`M${geo.maxX + geo.tick * 0.6},${geo.minY}H${geo.maxX + geo.tick * 1.4} M${geo.maxX},${geo.minY - geo.tick * 0.6}V${geo.minY - geo.tick * 1.4}`}
            fill="none"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={`M${geo.minX - geo.tick * 0.6},${geo.maxY}H${geo.minX - geo.tick * 1.4} M${geo.minX},${geo.maxY + geo.tick * 0.6}V${geo.maxY + geo.tick * 1.4}`}
            fill="none"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={`M${geo.maxX + geo.tick * 0.6},${geo.maxY}H${geo.maxX + geo.tick * 1.4} M${geo.maxX},${geo.maxY + geo.tick * 0.6}V${geo.maxY + geo.tick * 1.4}`}
            fill="none"
            vectorEffect="non-scaling-stroke"
          />
          {/* Subtle center registration bullseye */}
          <circle
            cx={geo.cx}
            cy={geo.cy}
            r={geo.crossR}
            fill="none"
            strokeOpacity="0.45"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={`M${geo.cx - geo.crossR * 1.6},${geo.cy}H${geo.cx + geo.crossR * 1.6} M${geo.cx},${geo.cy - geo.crossR * 1.6}V${geo.cy + geo.crossR * 1.6}`}
            fill="none"
            strokeOpacity="0.35"
            vectorEffect="non-scaling-stroke"
          />
        </g>
      )}
    </svg>
  );
});

/**
 * Static isometric / axonometric 3D fold study frozen at an evocative opening angle.
 */
const IsometricFoldStudySvg = memo(function IsometricFoldStudySvg({
  params,
  progress,
  accentVariant = 'primary',
}: {
  params: BoxParams;
  progress: number;
  accentVariant?: 'primary' | 'warm' | 'cool';
}) {
  const drawing = useMemo(() => computeOrthoLineDrawing(params, progress), [params, progress]);
  const strokeClass =
    accentVariant === 'warm'
      ? 'stroke-[#7c5329] dark:stroke-[#e0b272]'
      : accentVariant === 'cool'
        ? 'stroke-[#4c5b50] dark:stroke-[#9eb5a8]'
        : 'stroke-[#5d4d38] dark:stroke-[#d4b07e]';
  const fillClass =
    accentVariant === 'cool'
      ? 'fill-[#eae6da]/45 dark:fill-[#1d2220]/50'
      : 'fill-[#f6f1e6]/55 dark:fill-[#1e1f22]/55';

  return (
    <svg
      viewBox={drawing.viewBox}
      preserveAspectRatio="xMidYMid meet"
      className="w-full h-full"
      aria-hidden="true"
    >
      {drawing.faces.map((f, i) => (
        <polygon
          key={i}
          points={f.points}
          className={`${fillClass} ${strokeClass}`}
          strokeOpacity={f.isSubtle ? 0.55 : 0.9}
          strokeWidth={f.isSubtle ? 0.55 : 0.85}
          strokeLinejoin="miter"
          strokeDasharray={f.isSubtle ? '3 2.2' : undefined}
          vectorEffect="non-scaling-stroke"
        />
      ))}
      {drawing.handlePolylines.map((hp, i) => (
        <polyline
          key={`h-${i}`}
          points={hp.points}
          fill="none"
          className={strokeClass}
          strokeWidth={0.95}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  );
});

type MotifVariant =
  | 'fold-fan'
  | 'corrugated-wave'
  | 'compass-dial'
  | 'stacked-cascade'
  | 'neck-section'
  | 'ribbon-flap'
  | 'golden-grid'
  | 'origami-star';

/**
 * Artistic packaging-craft geometric motif SVGs that give the backdrop editorial rhythm.
 */
const ArtisticDraftingMotif = memo(function ArtisticDraftingMotif({
  variant,
}: {
  variant: MotifVariant;
}) {
  if (variant === 'fold-fan') {
    return (
      <svg viewBox="0 0 220 140" className="w-full h-full" aria-hidden="true">
        <g fill="none" className="stroke-[#5d4d38] dark:stroke-[#d4b07e]" strokeWidth="0.7" vectorEffect="non-scaling-stroke">
          <path d="M 30 116 L 190 116" strokeDasharray="3 3" strokeOpacity="0.6" />
          {[0, 18, 36, 54, 72, 90, 112, 134, 156].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const x2 = 46 + Math.cos(rad) * 92;
            const y2 = 116 - Math.sin(rad) * 92;
            return (
              <line
                key={deg}
                x1="46"
                y1="116"
                x2={x2.toFixed(1)}
                y2={y2.toFixed(1)}
                strokeOpacity={deg % 36 === 0 ? 0.9 : 0.45}
                strokeDasharray={deg % 36 === 0 ? undefined : '2.5 2.5'}
                vectorEffect="non-scaling-stroke"
              />
            );
          })}
          <path d="M 138 116 A 92 92 0 0 0 46 24" strokeOpacity="0.8" />
          <path d="M 118 116 A 72 72 0 0 0 46 44" strokeDasharray="4 3" strokeOpacity="0.6" />
          <path d="M 94 116 A 48 48 0 0 0 46 68" strokeOpacity="0.5" />
          <circle cx="46" cy="116" r="4" strokeWidth="0.85" />
          <circle cx="46" cy="116" r="10" strokeOpacity="0.4" strokeDasharray="2 2" />
          <path d="M 148 36 L 188 36 L 188 76 L 148 76 Z" strokeOpacity="0.7" />
          <path d="M 148 36 L 188 76 M 188 36 L 148 76" strokeOpacity="0.35" strokeDasharray="2 2" />
        </g>
      </svg>
    );
  }

  if (variant === 'corrugated-wave') {
    const waveA = Array.from({ length: 13 }, (_, i) => {
      const x = 16 + i * 16;
      const y = i % 2 === 0 ? 52 : 84;
      return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
    }).join(' ');
    const waveSmooth =
      'M 16 68 C 24 44, 32 44, 40 68 S 56 92, 64 68 S 80 44, 88 68 S 104 92, 112 68 S 128 44, 136 68 S 152 92, 160 68 S 176 44, 184 68 S 200 92, 208 68';
    return (
      <svg viewBox="0 0 224 136" className="w-full h-full" aria-hidden="true">
        <g fill="none" className="stroke-[#6e5638] dark:stroke-[#d9b47c]" strokeWidth="0.75" vectorEffect="non-scaling-stroke">
          <line x1="12" y1="46" x2="212" y2="46" strokeOpacity="0.9" />
          <line x1="12" y1="50" x2="212" y2="50" strokeOpacity="0.4" />
          <path d={waveSmooth} strokeWidth="0.9" className="stroke-[#b45309] dark:stroke-[#f0bd73]" strokeOpacity="0.82" />
          <path d={waveA} strokeOpacity="0.28" strokeDasharray="2 2.5" />
          <line x1="12" y1="86" x2="212" y2="86" strokeOpacity="0.4" />
          <line x1="12" y1="90" x2="212" y2="90" strokeOpacity="0.9" />
          {/* Caliper dimension arrows */}
          <path d="M 32 24 V 42 M 32 94 V 112 M 26 42 H 38 M 26 94 H 38" strokeOpacity="0.5" />
          <path d="M 12 106 H 212" strokeDasharray="4 4" strokeOpacity="0.32" />
          <circle cx="112" cy="68" r="26" strokeDasharray="2.5 3" strokeOpacity="0.35" />
        </g>
      </svg>
    );
  }

  if (variant === 'compass-dial') {
    return (
      <svg viewBox="0 0 180 140" className="w-full h-full" aria-hidden="true">
        <g fill="none" className="stroke-[#5d4d38] dark:stroke-[#d4b07e]" strokeWidth="0.7" vectorEffect="non-scaling-stroke">
          <circle cx="90" cy="70" r="52" strokeOpacity="0.75" />
          <circle cx="90" cy="70" r="44" strokeDasharray="2 3" strokeOpacity="0.5" />
          <circle cx="90" cy="70" r="28" strokeOpacity="0.6" />
          <circle cx="90" cy="70" r="8" className="stroke-[#b45309] dark:stroke-[#f0bd73]" strokeOpacity="0.85" />
          {Array.from({ length: 24 }, (_, i) => {
            const a = (i / 24) * Math.PI * 2;
            const r1 = i % 6 === 0 ? 38 : i % 2 === 0 ? 46 : 49;
            const r2 = 54;
            return (
              <line
                key={i}
                x1={(90 + Math.cos(a) * r1).toFixed(1)}
                y1={(70 + Math.sin(a) * r1).toFixed(1)}
                x2={(90 + Math.cos(a) * r2).toFixed(1)}
                y2={(70 + Math.sin(a) * r2).toFixed(1)}
                strokeOpacity={i % 6 === 0 ? 0.9 : 0.45}
                vectorEffect="non-scaling-stroke"
              />
            );
          })}
          <path d="M 16 70 H 164 M 90 8 V 132" strokeDasharray="5 3.5" strokeOpacity="0.4" />
          <path d="M 54 34 L 126 106 M 126 34 L 54 106" strokeOpacity="0.28" />
          <polygon points="90,26 128,70 90,114 52,70" strokeOpacity="0.5" />
        </g>
      </svg>
    );
  }

  if (variant === 'stacked-cascade') {
    return (
      <svg viewBox="0 0 220 140" className="w-full h-full" aria-hidden="true">
        <g fill="none" className="stroke-[#5d4d38] dark:stroke-[#d4b07e]" strokeWidth="0.8" strokeLinejoin="miter" vectorEffect="non-scaling-stroke">
          {[
            { dx: 0, dy: 28, op: 0.45 },
            { dx: 24, dy: 14, op: 0.65 },
            { dx: 48, dy: 0, op: 0.95 },
          ].map((b, idx) => (
            <g key={idx} transform={`translate(${b.dx} ${b.dy})`} opacity={b.op}>
              <polygon points="44,44 96,22 148,44 96,66" className="fill-[#f8f3e8]/35 dark:fill-[#1d2024]/45" />
              <polygon points="44,44 96,66 96,98 44,76" className="fill-[#efe8da]/25 dark:fill-[#191c20]/40" />
              <polygon points="96,66 148,44 148,76 96,98" className="fill-[#e6dcc8]/25 dark:fill-[#15181c]/40" />
            </g>
          ))}
          <path d="M 24 108 L 194 28" strokeDasharray="3 3" strokeOpacity="0.35" className="stroke-[#b45309] dark:stroke-[#f0bd73]" />
        </g>
      </svg>
    );
  }

  if (variant === 'neck-section') {
    return (
      <svg viewBox="0 0 220 140" className="w-full h-full" aria-hidden="true">
        <g fill="none" className="stroke-[#4c5b50] dark:stroke-[#9eb5a8]" strokeWidth="0.75" vectorEffect="non-scaling-stroke">
          {/* Outer base & lid cross-section elevation */}
          <path d="M 32 108 V 68 H 52 V 42 H 168 V 68 H 188 V 108 Z" strokeOpacity="0.85" />
          <path d="M 56 104 V 52 H 164 V 104" strokeDasharray="3.5 2.5" strokeOpacity="0.7" />
          <path d="M 22 60 V 26 H 198 V 60" className="stroke-[#7c5329] dark:stroke-[#e0b272]" strokeOpacity="0.85" />
          {/* Cavity shoulder hatch lines */}
          <path d="M 68 88 H 152 M 68 78 H 152" strokeOpacity="0.32" />
          {/* Dimension callout hairlines */}
          <path d="M 10 26 V 108 M 5 26 H 16 M 5 108 H 16" strokeOpacity="0.45" />
          <path d="M 32 122 H 188 M 32 116 V 126 M 188 116 V 126" strokeOpacity="0.45" />
          <circle cx="110" cy="68" r="2.5" />
        </g>
      </svg>
    );
  }

  if (variant === 'ribbon-flap') {
    return (
      <svg viewBox="0 0 220 140" className="w-full h-full" aria-hidden="true">
        <g fill="none" className="stroke-[#5d4d38] dark:stroke-[#d4b07e]" strokeWidth="0.75" vectorEffect="non-scaling-stroke">
          <rect x="28" y="34" width="164" height="72" rx="2" strokeOpacity="0.8" />
          <line x1="28" y1="70" x2="192" y2="70" strokeDasharray="4 3" strokeOpacity="0.6" />
          <path
            d="M 28 34 C 76 16, 144 16, 192 34"
            className="stroke-[#b45309] dark:stroke-[#f0bd73]"
            strokeOpacity="0.85"
          />
          <path
            d="M 28 106 C 76 124, 144 124, 192 106"
            className="stroke-[#b45309] dark:stroke-[#f0bd73]"
            strokeOpacity="0.55"
            strokeDasharray="3 2.5"
          />
          {/* Ribbon pull tab & magnet circles */}
          <path d="M 94 70 C 98 50, 122 50, 126 70 C 122 90, 98 90, 94 70 Z" strokeOpacity="0.75" />
          <circle cx="66" cy="52" r="5" strokeOpacity="0.65" />
          <circle cx="154" cy="52" r="5" strokeOpacity="0.65" />
          <circle cx="66" cy="52" r="9" strokeDasharray="1.8 2" strokeOpacity="0.38" />
          <circle cx="154" cy="52" r="9" strokeDasharray="1.8 2" strokeOpacity="0.38" />
        </g>
      </svg>
    );
  }

  if (variant === 'golden-grid') {
    return (
      <svg viewBox="0 0 210 130" className="w-full h-full" aria-hidden="true">
        <g fill="none" className="stroke-[#6e5638] dark:stroke-[#d4b07e]" strokeWidth="0.65" vectorEffect="non-scaling-stroke">
          <rect x="20" y="16" width="170" height="98" strokeOpacity="0.75" />
          <line x1="125" y1="16" x2="125" y2="114" strokeOpacity="0.7" />
          <line x1="125" y1="76" x2="190" y2="76" strokeOpacity="0.6" />
          <line x1="150" y1="76" x2="150" y2="114" strokeOpacity="0.5" />
          <line x1="125" y1="91" x2="150" y2="91" strokeOpacity="0.45" />
          <path
            d="M 20 114 A 105 98 0 0 1 125 16 A 65 60 0 0 1 190 76 A 40 38 0 0 1 150 114"
            className="stroke-[#b45309] dark:stroke-[#f0bd73]"
            strokeWidth="0.8"
            strokeOpacity="0.82"
          />
          <path d="M 20 16 L 190 114 M 20 114 L 190 16" strokeDasharray="3 4" strokeOpacity="0.28" />
        </g>
      </svg>
    );
  }

  // origami-star
  return (
    <svg viewBox="0 0 180 140" className="w-full h-full" aria-hidden="true">
      <g fill="none" className="stroke-[#5d4d38] dark:stroke-[#d4b07e]" strokeWidth="0.7" vectorEffect="non-scaling-stroke">
        <polygon points="90,14 146,46 146,94 90,126 34,94 34,46" strokeOpacity="0.85" />
        <polygon points="90,14 146,94 34,94" strokeDasharray="3.5 2.5" strokeOpacity="0.6" />
        <polygon points="90,126 146,46 34,46" strokeDasharray="3.5 2.5" strokeOpacity="0.6" />
        <line x1="90" y1="14" x2="90" y2="126" strokeOpacity="0.4" />
        <line x1="34" y1="46" x2="146" y2="94" strokeOpacity="0.4" />
        <line x1="146" y1="46" x2="34" y2="94" strokeOpacity="0.4" />
        <circle cx="90" cy="70" r="18" className="stroke-[#b45309] dark:stroke-[#f0bd73]" strokeOpacity="0.75" />
        <circle cx="90" cy="70" r="3" fill="currentColor" className="text-[#5d4d38] dark:text-[#d4b07e]" />
      </g>
    </svg>
  );
});

type BackdropItem =
  | {
      kind: 'blueprint';
      id: string;
      presetIdx: number;
      accent?: 'primary' | 'warm' | 'cool';
      showTicks?: boolean;
      tiltDeg?: number;
      scale?: number;
    }
  | {
      kind: 'ortho';
      id: string;
      presetIdx: number;
      progress: number;
      accent?: 'primary' | 'warm' | 'cool';
      tiltDeg?: number;
      scale?: number;
    }
  | {
      kind: 'motif';
      id: string;
      variant: MotifVariant;
      tiltDeg?: number;
      scale?: number;
    };

interface BackdropBand {
  id: string;
  direction: 'left' | 'right';
  durationSec: number;
  opacity: number;
  itemHeight: number;
  itemWidth: number;
  gapPx: number;
  items: BackdropItem[];
}

const BACKDROP_BANDS: BackdropBand[] = [
  {
    id: 'band-1',
    direction: 'right',
    durationSec: 64,
    opacity: 0.2,
    itemHeight: 132,
    itemWidth: 212,
    gapPx: 54,
    items: [
      { kind: 'blueprint', id: 'b1-0', presetIdx: 0, accent: 'primary', showTicks: true, tiltDeg: -1.5 },
      { kind: 'ortho', id: 'b1-1', presetIdx: 1, progress: 54, accent: 'warm', scale: 0.94, tiltDeg: 2 },
      { kind: 'motif', id: 'b1-2', variant: 'compass-dial', scale: 0.9 },
      { kind: 'blueprint', id: 'b1-3', presetIdx: 8, accent: 'cool', showTicks: true, tiltDeg: 1.5 },
      { kind: 'ortho', id: 'b1-4', presetIdx: 5, progress: 84, accent: 'primary', scale: 0.9, tiltDeg: -2 },
      { kind: 'motif', id: 'b1-5', variant: 'golden-grid', scale: 0.96 },
    ],
  },
  {
    id: 'band-2',
    direction: 'left',
    durationSec: 86,
    opacity: 0.14,
    itemHeight: 152,
    itemWidth: 242,
    gapPx: 64,
    items: [
      { kind: 'ortho', id: 'b2-0', presetIdx: 2, progress: 38, accent: 'primary', scale: 1.02, tiltDeg: -2 },
      { kind: 'motif', id: 'b2-1', variant: 'corrugated-wave', scale: 0.98 },
      { kind: 'blueprint', id: 'b2-2', presetIdx: 4, accent: 'warm', showTicks: true, tiltDeg: 1.2 },
      { kind: 'motif', id: 'b2-3', variant: 'stacked-cascade', scale: 0.96, tiltDeg: -1 },
      { kind: 'blueprint', id: 'b2-4', presetIdx: 9, accent: 'cool', showTicks: false, tiltDeg: 2 },
      { kind: 'ortho', id: 'b2-5', presetIdx: 7, progress: 68, accent: 'warm', scale: 0.94, tiltDeg: -1.5 },
    ],
  },
  {
    id: 'band-3',
    direction: 'right',
    durationSec: 74,
    opacity: 0.17,
    itemHeight: 140,
    itemWidth: 224,
    gapPx: 58,
    items: [
      { kind: 'motif', id: 'b3-0', variant: 'fold-fan', scale: 0.96 },
      { kind: 'blueprint', id: 'b3-1', presetIdx: 3, accent: 'warm', showTicks: true, tiltDeg: -1.5 },
      { kind: 'ortho', id: 'b3-2', presetIdx: 6, progress: 46, accent: 'cool', scale: 0.98, tiltDeg: 1.8 },
      { kind: 'motif', id: 'b3-3', variant: 'ribbon-flap', scale: 0.95 },
      { kind: 'blueprint', id: 'b3-4', presetIdx: 10, accent: 'primary', showTicks: true, tiltDeg: -2 },
      { kind: 'ortho', id: 'b3-5', presetIdx: 0, progress: 92, accent: 'warm', scale: 0.92, tiltDeg: 1.4 },
    ],
  },
  {
    id: 'band-4',
    direction: 'left',
    durationSec: 94,
    opacity: 0.13,
    itemHeight: 144,
    itemWidth: 228,
    gapPx: 62,
    items: [
      { kind: 'blueprint', id: 'b4-0', presetIdx: 6, accent: 'primary', showTicks: true, tiltDeg: 1.6 },
      { kind: 'motif', id: 'b4-1', variant: 'neck-section', scale: 0.98 },
      { kind: 'ortho', id: 'b4-2', presetIdx: 3, progress: 62, accent: 'warm', scale: 0.96, tiltDeg: -1.8 },
      { kind: 'motif', id: 'b4-3', variant: 'origami-star', scale: 0.92 },
      { kind: 'blueprint', id: 'b4-4', presetIdx: 1, accent: 'cool', showTicks: true, tiltDeg: -1.2 },
      { kind: 'ortho', id: 'b4-5', presetIdx: 10, progress: 34, accent: 'primary', scale: 0.95, tiltDeg: 2.2 },
    ],
  },
  {
    id: 'band-5',
    direction: 'right',
    durationSec: 80,
    opacity: 0.18,
    itemHeight: 130,
    itemWidth: 210,
    gapPx: 54,
    items: [
      { kind: 'ortho', id: 'b5-0', presetIdx: 4, progress: 76, accent: 'cool', scale: 0.95, tiltDeg: -1.2 },
      { kind: 'blueprint', id: 'b5-1', presetIdx: 7, accent: 'primary', showTicks: true, tiltDeg: 1.8 },
      { kind: 'motif', id: 'b5-2', variant: 'golden-grid', scale: 0.94, tiltDeg: -1 },
      { kind: 'blueprint', id: 'b5-3', presetIdx: 2, accent: 'warm', showTicks: true, tiltDeg: -1.6 },
      { kind: 'motif', id: 'b5-4', variant: 'corrugated-wave', scale: 0.96 },
      { kind: 'ortho', id: 'b5-5', presetIdx: 8, progress: 52, accent: 'primary', scale: 0.92, tiltDeg: 1.5 },
    ],
  },
];

/**
 * Memoized artistic ambient drafting backdrop for the Home screen combining all 11 real packaging
 * dielines, frozen 3D isometric fold studies, and architectural packaging craft motifs.
 */
export const HomeAmbientBackdrop = memo(function HomeAmbientBackdrop() {
  const safePresets = BUILTIN_PRESETS;
  const bandRows = useMemo(
    () =>
      BACKDROP_BANDS.map((band) => ({
        ...band,
        sequence: [...band.items, ...band.items],
      })),
    []
  );

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 overflow-hidden pointer-events-none select-none flex flex-col justify-between py-2"
    >
      {bandRows.map((band, bandIdx) => (
        <div
          key={band.id}
          className="relative w-full overflow-hidden shrink-0"
          style={{ height: band.itemHeight, opacity: band.opacity }}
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
              const preset =
                item.kind === 'motif'
                  ? null
                  : safePresets[item.presetIdx % safePresets.length];
              const driftDur = 12 + ((idx + bandIdx * 3) % 7) * 1.8;
              const driftDelay = -((idx * 2.1 + bandIdx * 1.7) % 10);
              const tilt = item.tiltDeg ?? 0;
              const scale = item.scale ?? 1;

              return (
                <div
                  key={`${band.id}-${item.id}-${idx}`}
                  className="shrink-0 flex items-center justify-center fc-ambient-drift"
                  style={
                    {
                      width: band.itemWidth,
                      height: band.itemHeight,
                      '--fc-drift-duration': `${driftDur.toFixed(1)}s`,
                      '--fc-drift-delay': `${driftDelay.toFixed(1)}s`,
                    } as React.CSSProperties
                  }
                >
                  <div
                    className="w-full h-full flex items-center justify-center"
                    style={{
                      transform: `rotate(${tilt}deg) scale(${scale})`,
                    }}
                  >
                    {item.kind === 'blueprint' && preset ? (
                      <AnnotatedBlueprintSvg
                        params={preset.params}
                        showTicks={item.showTicks}
                        accentVariant={item.accent}
                      />
                    ) : item.kind === 'ortho' && preset ? (
                      <IsometricFoldStudySvg
                        params={preset.params}
                        progress={item.progress}
                        accentVariant={item.accent}
                      />
                    ) : item.kind === 'motif' ? (
                      <ArtisticDraftingMotif variant={item.variant} />
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}

      {/* Soft architectural paper vignette keeps center welcome copy sharp & calm */}
      <div
        className="absolute inset-0 dark:hidden"
        style={{
          background:
            'radial-gradient(ellipse 64% 58% at 50% 42%, rgba(243,238,227,0.44) 0%, rgba(243,238,227,0.1) 58%, rgba(243,238,227,0.58) 100%)',
        }}
      />
      <div
        className="absolute inset-0 hidden dark:block"
        style={{
          background:
            'radial-gradient(ellipse 64% 58% at 50% 42%, rgba(20,22,25,0.52) 0%, rgba(20,22,25,0.16) 58%, rgba(20,22,25,0.74) 100%)',
        }}
      />
    </div>
  );
});
