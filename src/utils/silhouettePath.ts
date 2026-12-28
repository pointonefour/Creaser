import polygonClipping, { type MultiPolygon, type Polygon, type Ring } from 'polygon-clipping';

export interface SilhouetteRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Pt {
  x: number;
  y: number;
}

function clusterValues(values: number[], tolerance: number): Map<number, number> {
  const sorted = [...values].sort((a, b) => a - b);
  const clusters: number[][] = [];

  for (const v of sorted) {
    const last = clusters[clusters.length - 1];
    if (last && Math.abs(v - last[last.length - 1]) <= tolerance) {
      last.push(v);
    } else {
      clusters.push([v]);
    }
  }

  const map = new Map<number, number>();
  for (const cluster of clusters) {
    const avg = Math.round((cluster.reduce((s, n) => s + n, 0) / cluster.length) * 2) / 2;
    for (const v of cluster) {
      map.set(v, avg);
    }
  }
  return map;
}

/**
 * Snap nearly-aligned rectangle edges so touching layout regions with
 * sub-pixel DPR offsets or 1px seams weld into one continuous polygon.
 */
export function snapSilhouetteRects(rects: SilhouetteRect[], tolerance = 2.5): SilhouetteRect[] {
  const valid = rects.filter(
    (r) =>
      Number.isFinite(r.x) &&
      Number.isFinite(r.y) &&
      Number.isFinite(r.width) &&
      Number.isFinite(r.height) &&
      r.width >= 1 &&
      r.height >= 1
  );
  if (valid.length === 0) return [];

  const xs: number[] = [];
  const ys: number[] = [];
  for (const r of valid) {
    xs.push(r.x, r.x + r.width);
    ys.push(r.y, r.y + r.height);
  }

  const xMap = clusterValues(xs, tolerance);
  const yMap = clusterValues(ys, tolerance);

  return valid
    .map((r) => {
      const x0 = xMap.get(r.x) ?? r.x;
      const x1 = xMap.get(r.x + r.width) ?? r.x + r.width;
      const y0 = yMap.get(r.y) ?? r.y;
      const y1 = yMap.get(r.y + r.height) ?? r.y + r.height;
      return {
        x: Math.min(x0, x1),
        y: Math.min(y0, y1),
        width: Math.abs(x1 - x0),
        height: Math.abs(y1 - y0),
      };
    })
    .filter((r) => r.width >= 1 && r.height >= 1);
}

function cleanRing(ring: Ring): Pt[] {
  if (ring.length < 3) return [];
  // Strip closing duplicate vertex if present
  const raw: Pt[] = ring.map(([x, y]) => ({ x, y }));
  if (
    raw.length > 1 &&
    Math.hypot(raw[0].x - raw[raw.length - 1].x, raw[0].y - raw[raw.length - 1].y) < 1e-3
  ) {
    raw.pop();
  }

  // Deduplicate adjacent identical vertices
  const dedup: Pt[] = [];
  for (const p of raw) {
    const prev = dedup[dedup.length - 1];
    if (!prev || Math.hypot(p.x - prev.x, p.y - prev.y) > 0.05) {
      dedup.push(p);
    }
  }
  if (
    dedup.length > 1 &&
    Math.hypot(dedup[0].x - dedup[dedup.length - 1].x, dedup[0].y - dedup[dedup.length - 1].y) <=
      0.05
  ) {
    dedup.pop();
  }
  if (dedup.length < 3) return [];

  // Remove collinear intermediate points so straight edges merge cleanly
  const simplified: Pt[] = [];
  const n = dedup.length;
  for (let i = 0; i < n; i++) {
    const prev = dedup[(i - 1 + n) % n];
    const curr = dedup[i];
    const next = dedup[(i + 1) % n];
    const v1x = curr.x - prev.x;
    const v1y = curr.y - prev.y;
    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;
    const len1 = Math.hypot(v1x, v1y);
    const len2 = Math.hypot(v2x, v2y);
    if (len1 < 0.05 || len2 < 0.05) continue;
    const sinTheta = Math.abs(v1x * v2y - v1y * v2x) / (len1 * len2);
    if (sinTheta > 1e-3) {
      simplified.push(curr);
    }
  }

  return simplified.length >= 3 ? simplified : [];
}

function signedArea(pts: Pt[]): number {
  let sum = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    sum += a.x * b.y - b.x * a.y;
  }
  return sum * 0.5;
}

function fmt(n: number): string {
  return Number(n.toFixed(2)).toString();
}

/**
 * Convert a single polygon ring to an SVG path string, applying circular arc
 * fillets to convex corners (`filletRadius`) and concave 90°/interior junctions
 * (`concaveRadius`, defaulting to `filletRadius`). Pass `concaveRadius = 0` to keep
 * concave notches sharp.
 */
export function ringToConvexFilletPath(
  ring: Ring,
  filletRadius: number,
  isOuterRing = true,
  concaveRadius = filletRadius
): string {
  const pts = cleanRing(ring);
  const n = pts.length;
  if (n < 3) return '';

  const area = signedArea(pts);
  if (Math.abs(area) < 1e-2) return '';

  // In SVG screen coordinates (+Y downward):
  // - Outer ring: CW has area > 0, and convex turns have cross > 0.
  // - Hole ring: concave notches of the filled shape correspond to convex turns of the hole,
  //   so we invert the sign test for holes.
  const areaSign = area >= 0 ? 1 : -1;
  const convexSign = isOuterRing ? areaSign : -areaSign;

  const commands: string[] = [];

  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n];
    const curr = pts[i];
    const next = pts[(i + 1) % n];

    const v1x = curr.x - prev.x;
    const v1y = curr.y - prev.y;
    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;

    const len1 = Math.hypot(v1x, v1y);
    const len2 = Math.hypot(v2x, v2y);

    const u1x = v1x / len1;
    const u1y = v1y / len1;
    const u2x = v2x / len2;
    const u2y = v2y / len2;

    const cross = u1x * u2y - u1y * u2x;
    const isConvex = cross * convexSign > 1e-4;
    const cornerRadius = isConvex ? filletRadius : concaveRadius;

    if (cornerRadius <= 0.1) {
      commands.push(`${i === 0 ? 'M' : 'L'} ${fmt(curr.x)} ${fmt(curr.y)}`);
      continue;
    }

    // Clamp fillet tangent length so adjacent arcs never collide
    const dot = Math.max(-1, Math.min(1, -(u1x * u2x + u1y * u2y)));
    const interiorAngle = Math.acos(dot);
    const tanHalf = Math.tan(interiorAngle * 0.5);
    if (!Number.isFinite(tanHalf) || tanHalf <= 1e-3) {
      commands.push(`${i === 0 ? 'M' : 'L'} ${fmt(curr.x)} ${fmt(curr.y)}`);
      continue;
    }

    const maxTrim = Math.min(len1, len2) * 0.45;
    const desiredTrim = cornerRadius / tanHalf;
    const trim = Math.min(desiredTrim, maxTrim);
    const rEff = trim * tanHalf;

    if (rEff <= 0.25) {
      commands.push(`${i === 0 ? 'M' : 'L'} ${fmt(curr.x)} ${fmt(curr.y)}`);
      continue;
    }

    const sx = curr.x - u1x * trim;
    const sy = curr.y - u1y * trim;
    const ex = curr.x + u2x * trim;
    const ey = curr.y + u2y * trim;

    // SVG sweep-flag: 1 turns clockwise in +Y-down coordinates, 0 turns counter-clockwise.
    // Works identically for both convex outer fillets and concave inner junction fillets.
    const sweepFlag = cross > 0 ? 1 : 0;

    commands.push(`${i === 0 ? 'M' : 'L'} ${fmt(sx)} ${fmt(sy)}`);
    commands.push(`A ${fmt(rEff)} ${fmt(rEff)} 0 0 ${sweepFlag} ${fmt(ex)} ${fmt(ey)}`);
  }

  commands.push('Z');
  return commands.join(' ');
}

/**
 * Union a set of layout rectangles using `polygon-clipping` and emit a single
 * continuous SVG path with circular arc fillets on outer corners and inner junctions.
 */
export function buildUnifiedSilhouettePath(
  rects: SilhouetteRect[],
  options: { filletRadius?: number; concaveRadius?: number; snapTolerance?: number } = {}
): string {
  const filletRadius = options.filletRadius ?? 6;
  const concaveRadius = options.concaveRadius ?? filletRadius;
  const snapTolerance = options.snapTolerance ?? 2.5;

  const snapped = snapSilhouetteRects(rects, snapTolerance);
  if (snapped.length === 0) return '';

  const polygons: Polygon[] = snapped.map((r) => [
    [
      [r.x, r.y],
      [r.x + r.width, r.y],
      [r.x + r.width, r.y + r.height],
      [r.x, r.y + r.height],
      [r.x, r.y],
    ],
  ]);

  let merged: MultiPolygon;
  try {
    merged = polygonClipping.union(polygons[0], ...polygons.slice(1));
  } catch {
    return snapped
      .map((r) =>
        ringToConvexFilletPath(
          [
            [r.x, r.y],
            [r.x + r.width, r.y],
            [r.x + r.width, r.y + r.height],
            [r.x, r.y + r.height],
            [r.x, r.y],
          ],
          filletRadius,
          true,
          concaveRadius
        )
      )
      .filter(Boolean)
      .join(' ');
  }

  const subpaths: string[] = [];
  for (const poly of merged) {
    for (let ringIdx = 0; ringIdx < poly.length; ringIdx++) {
      const d = ringToConvexFilletPath(
        poly[ringIdx],
        filletRadius,
        ringIdx === 0,
        concaveRadius
      );
      if (d) subpaths.push(d);
    }
  }

  return subpaths.join(' ');
}
