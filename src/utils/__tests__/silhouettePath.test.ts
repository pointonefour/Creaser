import { describe, expect, it } from 'vitest';
import {
  buildUnifiedSilhouettePath,
  ringToConvexFilletPath,
  snapSilhouetteRects,
} from '../silhouettePath';

describe('silhouettePath', () => {
  it('welds a wider top nav and narrower panel below into one path rounding both outer corners and 90deg concave junctions', () => {
    const d = buildUnifiedSilhouettePath(
      [
        { x: 0, y: 0, width: 200, height: 48 }, // top nav
        { x: 20, y: 48, width: 160, height: 300 }, // panel body below
      ],
      { filletRadius: 6, concaveRadius: 6, snapTolerance: 2 }
    );

    expect(d).toContain('M ');
    expect(d.trim().endsWith('Z')).toBe(true);

    // Only one closed outer silhouette subpath
    const moveCount = (d.match(/M /g) ?? []).length;
    expect(moveCount).toBe(1);

    // All 8 corners get circular arc fillets (6 convex + 2 concave 90deg junctions)
    const arcCount = (d.match(/ A /g) ?? []).length;
    expect(arcCount).toBe(8);

    // Inner concave 90deg junctions curve counter-clockwise (sweep-flag 0)
    expect(d).toContain('A 6 6 0 0 0 180 54');
    expect(d).toContain('A 6 6 0 0 0 14 48');
  });

  it('keeps concave notches sharp when concaveRadius is explicitly set to 0', () => {
    const d = buildUnifiedSilhouettePath(
      [
        { x: 0, y: 0, width: 200, height: 48 },
        { x: 20, y: 48, width: 160, height: 300 },
      ],
      { filletRadius: 6, concaveRadius: 0, snapTolerance: 2 }
    );

    expect((d.match(/ A /g) ?? []).length).toBe(6);
    expect(d).toContain('L 180 48');
    expect(d).toContain('L 20 48');
  });

  it('snaps sub-pixel seams so adjacent sidebars and canvas merge into a single outline', () => {
    const snapped = snapSilhouetteRects(
      [
        { x: 0, y: 0, width: 300, height: 48 },
        { x: 16.4, y: 48.8, width: 80.2, height: 250 },
        { x: 97.4, y: 48.2, width: 186.2, height: 250 },
      ],
      2
    );

    expect(snapped).toHaveLength(3);
    // Sidebar right edge and canvas left edge snapped to identical coordinate
    expect(snapped[1].x + snapped[1].width).toBeCloseTo(snapped[2].x, 5);
    // Both top edges snapped flush to header bottom
    expect(snapped[1].y).toBeCloseTo(snapped[0].y + snapped[0].height, 5);
    expect(snapped[2].y).toBeCloseTo(snapped[0].y + snapped[0].height, 5);

    const d = buildUnifiedSilhouettePath(snapped, { filletRadius: 6, snapTolerance: 2 });
    expect((d.match(/M /g) ?? []).length).toBe(1);
    expect((d.match(/ A /g) ?? []).length).toBe(8);
  });

  it('clamps fillet radius safely on narrow rectangles so arcs never overshoot', () => {
    const d = ringToConvexFilletPath(
      [
        [0, 0],
        [10, 0],
        [10, 100],
        [0, 100],
        [0, 0],
      ],
      40,
      true
    );

    expect((d.match(/ A /g) ?? []).length).toBe(4);
    expect(d).toContain('A 4.5 4.5');
  });

  it('returns empty string for empty or degenerate input', () => {
    expect(buildUnifiedSilhouettePath([])).toBe('');
    expect(buildUnifiedSilhouettePath([{ x: 0, y: 0, width: 0, height: 50 }])).toBe('');
  });
});
