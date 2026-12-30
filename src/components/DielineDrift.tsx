import { useEffect, useRef } from 'react';
import { generateRigidBoxDieline } from '../engine/rigidBoxGenerator';
import { BUILTIN_PRESETS } from '../engine/presets';
import type { CadEntity } from '../types/dieline';

type Drawing = {
  cut: Path2D;
  crease: Path2D;
  cx: number;
  cy: number;
  extent: number;
  progress: number;
  duration: number;
  y: number;
  size: number;
  angle: number;
  phase: number;
  opacity: number;
};

const random = (min: number, max: number) => min + Math.random() * (max - min);

function appendEntity(path: Path2D, entity: CadEntity) {
  if (entity.kind === 'line') {
    path.moveTo(entity.x1, entity.y1);
    path.lineTo(entity.x2, entity.y2);
  } else if (entity.kind === 'circle') {
    path.moveTo(entity.cx + entity.r, entity.cy);
    path.arc(entity.cx, entity.cy, entity.r, 0, Math.PI * 2);
  } else if (entity.kind === 'arc') {
    path.moveTo(entity.cx + Math.cos(entity.startAngle) * entity.r, entity.cy + Math.sin(entity.startAngle) * entity.r);
    path.arc(entity.cx, entity.cy, entity.r, entity.startAngle, entity.endAngle, entity.counterClockwise);
  }
}

// Every new pass uses a fresh set of dimensions and a real Creaser template.
function createDrawing(progress: number): Drawing | null {
  for (let attempt = 0; attempt < 3; attempt++) {
    const preset = BUILTIN_PRESETS[Math.floor(Math.random() * BUILTIN_PRESETS.length)];
    const params = {
      ...preset.params,
      length: random(95, 310),
      width: random(65, 210),
      height: random(28, 105),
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
        cut, crease,
        cx: minX + width / 2, cy: minY + height / 2,
        extent: Math.max(width, height, 1),
        progress, duration: random(36, 64),
        y: random(0.08, 0.94), size: random(0.75, 1.3),
        angle: random(-0.35, 0.35), phase: random(0, Math.PI * 2),
        opacity: random(0.16, 0.27),
      };
    } catch {
      // Retry with a different random template/dimension set.
    }
  }
  return null;
}

export function DielineDrift() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const drawings: Drawing[] = [];
    let width = 0, height = 0, frame = 0, last = 0;
    let dark = false, reduced = false;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = width < 600 ? 4 : 10;
      while (drawings.length < count) {
        const next = createDrawing(Math.random());
        if (!next) break;
        drawings.push(next);
      }
      drawings.length = Math.min(drawings.length, count);
      paint(0);
    };
    const paint = (dt: number) => {
      ctx.clearRect(0, 0, width, height);
      if (!width || !height) return;
      for (let i = 0; i < drawings.length; i++) {
        let d = drawings[i];
        if (!reduced) d.progress += dt / d.duration;
        if (d.progress >= 1) {
          const next = createDrawing(0);
          if (next) {
            d = next;
            drawings[i] = d;
          } else {
            d.progress = 0;
          }
        }
        const size = Math.min(260, Math.max(105, width * 0.17)) * d.size;
        const margin = size * 0.85;
        const x = width + margin - d.progress * (width + 2 * margin);
        const y = height * d.y + Math.sin(d.progress * Math.PI * 2 + d.phase) * height * 0.065;
        const fade = Math.min(1, d.progress * 9, (1 - d.progress) * 9);
        const scale = size / d.extent;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(d.angle + Math.sin(d.progress * Math.PI * 2 + d.phase) * 0.09);
        ctx.scale(scale, scale);
        ctx.translate(-d.cx, -d.cy);
        ctx.strokeStyle = dark ? '#c7d6ff' : '#17347f';
        ctx.globalAlpha = d.opacity * fade * (dark ? 1.25 : 1);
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
