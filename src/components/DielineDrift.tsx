import { useEffect, useRef } from 'react';
import { generateRigidBoxDieline } from '../engine/rigidBoxGenerator';
import { BUILTIN_PRESETS } from '../engine/presets';
import type { CadEntity } from '../types/dieline';

type Drawing = {
  cut: Path2D;
  crease: Path2D;
  cx: number;
  cy: number;
  boxW: number;
  boxH: number;
  progress: number;
  lane: number;
  angle: number;
  phase: number;
  opacity: number;
};

const SHARED_DURATION_SECONDS = 54;
const random = (min: number, max: number) => min + Math.random() * (max - min);

function appendEntity(path: Path2D, entity: CadEntity) {
  if (entity.kind === 'line') {
    path.moveTo(entity.x1, entity.y1);
    path.lineTo(entity.x2, entity.y2);
  } else if (entity.kind === 'circle') {
    path.moveTo(entity.cx + entity.r, entity.cy);
    path.arc(entity.cx, entity.cy, entity.r, 0, Math.PI * 2);
  } else if (entity.kind === 'arc') {
    path.moveTo(
      entity.cx + Math.cos(entity.startAngle) * entity.r,
      entity.cy + Math.sin(entity.startAngle) * entity.r
    );
    path.arc(
      entity.cx,
      entity.cy,
      entity.r,
      entity.startAngle,
      entity.endAngle,
      entity.counterClockwise
    );
  }
}

// Every pass builds a real Creaser template with fresh proportions.
function createDrawing(progress: number, lane: number, presetIndex?: number): Drawing | null {
  for (let attempt = 0; attempt < 4; attempt++) {
    const idx =
      attempt === 0 && presetIndex !== undefined
        ? presetIndex % BUILTIN_PRESETS.length
        : Math.floor(Math.random() * BUILTIN_PRESETS.length);
    const preset = BUILTIN_PRESETS[idx];
    const params = {
      ...preset.params,
      length: random(95, 290),
      width: random(65, 200),
      height: random(28, 100),
    };
    try {
      const dieline = generateRigidBoxDieline(params);
      const cut = new Path2D();
      const crease = new Path2D();
      for (const entity of dieline.entities) {
        if (entity.layer === 'CUT') appendEntity(cut, entity);
        else if (entity.layer === 'CREASE' || entity.layer === 'FOLD') appendEntity(crease, entity);
      }
      const { minX, minY, width, height } = dieline.bounds;
      return {
        cut,
        crease,
        cx: minX + width / 2,
        cy: minY + height / 2,
        boxW: Math.max(width, 1),
        boxH: Math.max(height, 1),
        progress,
        lane,
        angle: random(-0.14, 0.14),
        phase: lane * 1.45 + progress * Math.PI * 2,
        opacity: random(0.16, 0.24),
      };
    } catch {
      // Retry with another template/dimension set.
    }
  }
  return null;
}

function getGridLayout(width: number, height: number) {
  if (width < 600) return { rows: 2, cols: 2 };
  if (width < 1100) return { rows: height < 560 ? 2 : 3, cols: 2 };
  return { rows: height < 620 ? 3 : 4, cols: 3 };
}

export function DielineDrift() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const drawings: Drawing[] = [];
    let width = 0;
    let height = 0;
    let rows = 3;
    let cols = 3;
    let frame = 0;
    let last = 0;
    let dark = false;
    let reduced = false;

    const seedGrid = () => {
      const nextGrid = getGridLayout(width, height);
      const changed = nextGrid.rows !== rows || nextGrid.cols !== cols || drawings.length === 0;
      rows = nextGrid.rows;
      cols = nextGrid.cols;
      if (!changed) return;

      drawings.length = 0;
      let presetCursor = Math.floor(Math.random() * BUILTIN_PRESETS.length);
      for (let r = 0; r < rows; r++) {
        // Stagger adjacent rows so dielines form an even, brick-spaced field.
        const rowShift = (r % 2 === 0 ? 0 : 0.5) / cols + (r > 1 ? 0.16 / cols : 0);
        for (let c = 0; c < cols; c++) {
          const progress = (c / cols + rowShift) % 1;
          const item = createDrawing(progress, r, presetCursor++);
          if (item) drawings.push(item);
        }
      }
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      seedGrid();
      paint(0);
    };

    const paint = (dt: number) => {
      ctx.clearRect(0, 0, width, height);
      if (!width || !height || drawings.length === 0) return;

      const laneH = height / rows;
      // Reserve comfortable horizontal & vertical gutters inside each slot so shapes never collide.
      const cellSpanX = (width + 260) / cols;
      const maxSlotW = Math.max(90, Math.min(250, cellSpanX * 0.56));
      const maxSlotH = Math.max(70, Math.min(180, laneH * 0.58));
      const travelSpan = width + maxSlotW * 1.35;
      const edgePad = maxSlotW * 0.675;
      const bobAmp = Math.min(12, laneH * 0.055);

      for (let i = 0; i < drawings.length; i++) {
        let d = drawings[i];
        if (!reduced) {
          d.progress += dt / SHARED_DURATION_SECONDS;
        }
        if (d.progress >= 1) {
          const wrapped = d.progress % 1;
          const next = createDrawing(wrapped, d.lane);
          if (next) {
            d = next;
            drawings[i] = d;
          } else {
            d.progress = wrapped;
          }
        }

        const x = width + edgePad - d.progress * travelSpan;
        const laneCenterY = (d.lane + 0.5) * laneH;
        const y = laneCenterY + Math.sin(d.progress * Math.PI * 2 + d.phase) * bobAmp;
        const fade = Math.min(1, d.progress * 10, (1 - d.progress) * 10);

        // Fit strictly within slot bounds accounting for rotation headroom.
        const scale = Math.min(maxSlotW / d.boxW, maxSlotH / d.boxH) * 0.92;

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(d.angle + Math.sin(d.progress * Math.PI * 2 + d.phase) * 0.045);
        ctx.scale(scale, scale);
        ctx.translate(-d.cx, -d.cy);
        ctx.strokeStyle = dark ? '#c7d6ff' : '#17347f';
        ctx.globalAlpha = d.opacity * fade * (dark ? 1.2 : 1);
        ctx.lineWidth = 1.05 / scale;
        ctx.lineJoin = 'round';
        ctx.stroke(d.cut);
        ctx.globalAlpha *= 0.78;
        ctx.setLineDash([4 / scale, 4 / scale]);
        ctx.stroke(d.crease);
        ctx.restore();
      }
    };

    const tick = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
      last = now;
      paint(dt);
      frame = requestAnimationFrame(tick);
    };

    const sync = () => {
      cancelAnimationFrame(frame);
      last = 0;
      dark = document.documentElement.classList.contains('dark');
      reduced = media.matches || document.documentElement.classList.contains('fc-reduce-motion');
      if (!reduced && !document.hidden) frame = requestAnimationFrame(tick);
      else paint(0);
    };

    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    media.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    sync();
    resize();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      resizeObserver.disconnect();
      media.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);

  return <canvas ref={ref} className="home-dieline-drift" aria-hidden="true" />;
}
