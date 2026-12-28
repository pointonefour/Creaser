import { RefObject, useCallback, useEffect, useId, useRef, useState } from 'react';
import { buildUnifiedSilhouettePath, SilhouetteRect } from '../utils/silhouettePath';

interface UnifiedSurfaceSilhouetteProps {
  containerRef: RefObject<HTMLElement | null>;
  /** Triggers re-measurement on view switches, drawer toggles, or layout shifts. */
  layoutKey: string;
  filletRadius?: number;
  concaveRadius?: number;
  /** When true, masks opaque 2D/3D canvas corners outside the union outline using evenodd fill. */
  useMask?: boolean;
}

interface SilhouetteState {
  width: number;
  height: number;
  path: string;
  headerHeight: number;
  headerTop: number;
}

export function UnifiedSurfaceSilhouette({
  containerRef,
  layoutKey,
  filletRadius = 3,
  concaveRadius = 3,
  useMask = true,
}: UnifiedSurfaceSilhouetteProps) {
  const rawId = useId();
  const clipId = `fc-silhouette-clip-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const [state, setState] = useState<SilhouetteState>({
    width: 0,
    height: 0,
    path: '',
    headerHeight: 0,
    headerTop: 0,
  });

  const rafRef = useRef<number | null>(null);
  const pollUntilRef = useRef<number>(0);

  const measureNow = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    const cRect = container.getBoundingClientRect();
    if (cRect.width < 10 || cRect.height < 10) return;

    const nodes = container.querySelectorAll<HTMLElement>('[data-silhouette-region]');
    const rects: SilhouetteRect[] = [];
    let headerHeight = 0;
    let headerTop = 0;

    nodes.forEach((el) => {
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') return;
      if (style.position === 'fixed') return;
      if (parseFloat(style.opacity || '1') <= 0.02) return;
      if (el.getAttribute('aria-hidden') === 'true') return;

      const r = el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) return;

      const x0 = Math.max(0, r.left - cRect.left);
      const y0 = Math.max(0, r.top - cRect.top);
      const x1 = Math.min(cRect.width, r.right - cRect.left);
      const y1 = Math.min(cRect.height, r.bottom - cRect.top);
      if (x1 - x0 < 4 || y1 - y0 < 4) return;

      rects.push({ x: x0, y: y0, width: x1 - x0, height: y1 - y0 });

      if (el.dataset.silhouetteRegion === 'nav') {
        headerTop = y0;
        headerHeight = y1 - y0;
      }
    });

    const path = buildUnifiedSilhouettePath(rects, {
      filletRadius,
      concaveRadius,
      snapTolerance: 4,
    });

    setState((prev) => {
      if (
        prev.width === Math.round(cRect.width) &&
        prev.height === Math.round(cRect.height) &&
        prev.path === path &&
        Math.abs(prev.headerHeight - headerHeight) < 0.5 &&
        Math.abs(prev.headerTop - headerTop) < 0.5
      ) {
        return prev;
      }
      return {
        width: Math.round(cRect.width),
        height: Math.round(cRect.height),
        path,
        headerHeight,
        headerTop,
      };
    });
  }, [containerRef, filletRadius, concaveRadius]);

  const scheduleMeasure = useCallback(
    (animateMs = 0) => {
      if (animateMs > 0) {
        pollUntilRef.current = Math.max(pollUntilRef.current, performance.now() + animateMs);
      }
      if (rafRef.current !== null) return;
      const tick = () => {
        rafRef.current = null;
        measureNow();
        if (performance.now() < pollUntilRef.current) {
          rafRef.current = window.requestAnimationFrame(tick);
        }
      };
      rafRef.current = window.requestAnimationFrame(tick);
    },
    [measureNow]
  );

  useEffect(() => {
    scheduleMeasure(380);
  }, [layoutKey, scheduleMeasure]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const ro = new ResizeObserver(() => {
      scheduleMeasure(0);
    });
    ro.observe(container);

    const observeRegions = () => {
      container.querySelectorAll<HTMLElement>('[data-silhouette-region]').forEach((el) => {
        ro.observe(el);
      });
    };
    observeRegions();

    const mo = new MutationObserver(() => {
      observeRegions();
      scheduleMeasure(360);
    });
    mo.observe(container, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['data-silhouette-region', 'aria-hidden', 'style', 'class'],
    });

    const onResize = () => scheduleMeasure(120);
    const onTransition = (e: TransitionEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (
        target.matches?.('[data-silhouette-region]') ||
        target.querySelector?.('[data-silhouette-region]')
      ) {
        scheduleMeasure(380);
      }
    };

    window.addEventListener('resize', onResize);
    container.addEventListener('transitionrun', onTransition, true);
    container.addEventListener('transitionend', onTransition, true);

    scheduleMeasure(60);

    return () => {
      ro.disconnect();
      mo.disconnect();
      window.removeEventListener('resize', onResize);
      container.removeEventListener('transitionrun', onTransition, true);
      container.removeEventListener('transitionend', onTransition, true);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [containerRef, scheduleMeasure]);

  if (!state.path || state.width <= 0 || state.height <= 0) {
    return null;
  }

  return (
    <>
      {/* Background unified continuous surface + clip definition */}
      <svg
        aria-hidden="true"
        width={state.width}
        height={state.height}
        viewBox={`0 0 ${state.width} ${state.height}`}
        className="pointer-events-none absolute inset-0 z-0 fc-silhouette-svg"
      >
        <defs>
          <clipPath id={clipId}>
            <path d={state.path} />
          </clipPath>
        </defs>
        <path d={state.path} fill="var(--fc-surface)" />
      </svg>

      {/* Clipped shifting window-band fill strictly conforming to the merged silhouette */}
      {state.headerHeight > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0"
          style={{
            clipPath: `url(#${clipId})`,
          }}
        >
          <div
            className="fc-window-band absolute left-0 right-0"
            style={{
              top: state.headerTop,
              height: state.headerHeight,
            }}
          />
        </div>
      )}

      {/* Even-odd outer mask trims square canvas corners flush to the rounded convex silhouette */}
      {useMask && (
        <svg
          aria-hidden="true"
          width={state.width}
          height={state.height}
          viewBox={`0 0 ${state.width} ${state.height}`}
          className="pointer-events-none absolute inset-0 z-[14] fc-silhouette-mask"
        >
          <path
            d={`M 0 0 H ${state.width} V ${state.height} H 0 Z ${state.path}`}
            fillRule="evenodd"
            fill="var(--fc-canvas)"
          />
        </svg>
      )}

      {/* Crisp continuous outer perimeter stroke (above masked canvas edges, below floating UI) */}
      <svg
        aria-hidden="true"
        width={state.width}
        height={state.height}
        viewBox={`0 0 ${state.width} ${state.height}`}
        className="pointer-events-none absolute inset-0 z-[15] fc-silhouette-stroke"
      >
        <path
          d={state.path}
          fill="none"
          stroke="var(--fc-border-strong)"
          strokeOpacity={0.86}
          strokeWidth={0.75}
          strokeLinecap="square"
          strokeLinejoin="miter"
          shapeRendering="geometricPrecision"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </>
  );
}
