import { describe, expect, it } from 'vitest';
import {
  BUILTIN_PRESETS,
  buildBox3DScene,
  buildPaperTrayDieline,
  buildSubContainerDieline,
  clampTrayRimWidth,
  computeCrashLockMetrics,
  computeDrawerMetrics,
  computeGableMetrics,
  computeReftMetrics,
  computeRscMetrics,
  computeRscSlotSpecs,
  computeRteMetrics,
  computeSteMetrics,
  createDefaultSubContainer,
  createStandaloneTrayGrid,
  DEFAULT_BOX_PARAMS,
  expandInsertArrayInstances,
  exportToDxf,
  exportToPdf,
  generateRigidBoxDieline,
  MIN_TRAY_RIM_MM,
  resolvePaperTray,
  validateDieline,
  type BoxParams,
  type LayerName,
} from '../core';

describe('FormaCAD pure core (zero DOM / React)', () => {
  it('runs without browser globals', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('generates valid, error-free dielines for every builtin preset', () => {
    expect(BUILTIN_PRESETS.length).toBeGreaterThan(0);

    for (const preset of BUILTIN_PRESETS) {
      const dieline = generateRigidBoxDieline(preset.params);
      expect(dieline.entities.length, preset.id).toBeGreaterThan(0);
      expect(Number.isFinite(dieline.bounds.width), preset.id).toBe(true);
      expect(Number.isFinite(dieline.bounds.height), preset.id).toBe(true);
      expect(dieline.bounds.width, preset.id).toBeGreaterThan(0);
      expect(dieline.bounds.height, preset.id).toBeGreaterThan(0);

      for (const e of dieline.entities) {
        if (e.kind === 'line') {
          expect(Number.isFinite(e.x1), `${preset.id} line x1`).toBe(true);
          expect(Number.isFinite(e.y1), `${preset.id} line y1`).toBe(true);
          expect(Number.isFinite(e.x2), `${preset.id} line x2`).toBe(true);
          expect(Number.isFinite(e.y2), `${preset.id} line y2`).toBe(true);
        } else if (e.kind === 'arc') {
          expect(Number.isFinite(e.cx), `${preset.id} arc cx`).toBe(true);
          expect(Number.isFinite(e.cy), `${preset.id} arc cy`).toBe(true);
          expect(Number.isFinite(e.r), `${preset.id} arc r`).toBe(true);
        }
      }

      const validation = validateDieline(preset.params, dieline);
      const errors = validation.issues.filter((i) => i.severity === 'error');
      expect(errors, `${preset.id} validation errors: ${JSON.stringify(errors)}`).toEqual([]);
    }
  });
});

describe('Crease compensation & board thickness scaling', () => {
  it('grows blank dimensions monotonically with board thickness on telescoping rigid boxes', () => {
    const thin = generateRigidBoxDieline({ ...DEFAULT_BOX_PARAMS, style: 'telescoping', boardThickness: 1.0 });
    const mid = generateRigidBoxDieline({ ...DEFAULT_BOX_PARAMS, style: 'telescoping', boardThickness: 2.0 });
    const thick = generateRigidBoxDieline({ ...DEFAULT_BOX_PARAMS, style: 'telescoping', boardThickness: 3.0 });

    expect(mid.bounds.width).toBeGreaterThan(thin.bounds.width);
    expect(thick.bounds.width).toBeGreaterThan(mid.bounds.width);
    expect(mid.bounds.height).toBeGreaterThan(thin.bounds.height);
    expect(thick.bounds.height).toBeGreaterThan(mid.bounds.height);
  });

  it('scales crease-compensated metrics properly across carton and rigid styles', () => {
    const base: BoxParams = {
      ...DEFAULT_BOX_PARAMS,
      length: 140,
      width: 90,
      height: 110,
      boardThickness: 0.5,
      creaseMethod: 'double-crease',
    };
    const thick: BoxParams = { ...base, boardThickness: 2.5 };

    expect(computeRteMetrics(thick).pMain).toBeGreaterThan(computeRteMetrics(base).pMain);
    expect(computeRscMetrics(thick).pMain).toBeGreaterThan(computeRscMetrics(base).pMain);
    expect(computeSteMetrics(thick).pMain).toBeGreaterThan(computeSteMetrics(base).pMain);
    expect(computeCrashLockMetrics(thick).pMain).toBeGreaterThan(computeCrashLockMetrics(base).pMain);
    expect(computeDrawerMetrics(thick).sleeveInnerL).toBeGreaterThan(computeDrawerMetrics(base).sleeveInnerL);
    expect(computeReftMetrics(thick).rollBridge).toBeGreaterThan(computeReftMetrics(base).rollBridge);
    expect(computeGableMetrics(thick).pMain).toBeGreaterThan(computeGableMetrics(base).pMain);
  });

  it('matches FEFCO 0201 (RSC) panel sum and glue flap geometry', () => {
    const params: BoxParams = {
      ...DEFAULT_BOX_PARAMS,
      style: 'rsc',
      length: 300,
      width: 200,
      height: 180,
      boardThickness: 3.0,
      glueFlapLength: 35,
      includeGlueFlaps: true,
    };
    const m = computeRscMetrics(params);
    expect(m.pMain).toBeGreaterThanOrEqual(params.length);
    expect(m.pSide).toBeGreaterThanOrEqual(params.width);
    expect(m.totalW).toBeCloseTo(m.glueLap + 2 * m.pMain + 2 * m.pSide, 4);
    expect(m.flapH).toBeGreaterThan(0);
    expect(m.slotW).toBeGreaterThan(0);
  });

  it('adds FEFCO 0201 hand-hold, top minor-flap, and bottom corner slots in 2D and 3D with gizmos', () => {
    const base: BoxParams = {
      ...DEFAULT_BOX_PARAMS,
      style: 'rsc',
      length: 300,
      width: 200,
      height: 180,
      boardThickness: 3.0,
      rscHandHoldsEnabled: true,
      rscFlapHandlesEnabled: true,
      rscCornerSlotsEnabled: true,
    };
    const disabled: BoxParams = {
      ...base,
      rscHandHoldsEnabled: false,
      rscFlapHandlesEnabled: false,
      rscCornerSlotsEnabled: false,
    };

    const specs = computeRscSlotSpecs(base);
    expect(specs.flapHandleFits).toBe(true);
    expect(specs.handleOffsetY).toBeLessThan(0);

    const dOn = generateRigidBoxDieline(base);
    const dOff = generateRigidBoxDieline(disabled);
    const cutOn = dOn.entities.filter((e) => e.layer === 'CUT').length;
    const cutOff = dOff.entities.filter((e) => e.layer === 'CUT').length;
    // 8 rounded-rect slots × 8 entities (4 lines + 4 arcs) = 64 extra CUT entities
    expect(cutOn - cutOff).toBe(64);
    expect(dOn.gizmos?.rscHandles).toBeDefined();
    expect(dOn.gizmos?.rscCornerSlots).toBeDefined();
    expect(dOff.gizmos?.rscHandles).toBeUndefined();
    expect(dOff.gizmos?.rscCornerSlots).toBeUndefined();

    const scene = buildBox3DScene(base, 85, false);
    const totalHoles = scene.slabs.reduce((sum, s) => sum + (s.rectHoles?.length ?? 0), 0);
    expect(totalHoles).toBe(8);
    expect(scene.slabs.some((s) => s.windowFilm)).toBe(false);
    expect(validateDieline(base, dOn).issues.filter((i) => i.severity === 'error')).toEqual([]);
  });

  it('accounts for crash-lock hanging slot flap option cleanly', () => {
    const base: BoxParams = {
      ...DEFAULT_BOX_PARAMS,
      style: 'crashlock',
      length: 100,
      width: 60,
      height: 140,
      boardThickness: 0.4,
      crashlockHangTab: false,
    };
    const withTab: BoxParams = {
      ...base,
      crashlockHangTab: true,
      crashlockHangTabHeight: 28,
      crashlockHangSlotShape: 'round',
    };

    const mBase = computeCrashLockMetrics(base);
    const mTab = computeCrashLockMetrics(withTab);
    expect(mTab.hangTabH).toBe(28);
    expect(mBase.hangTabH).toBe(0);

    const dBase = generateRigidBoxDieline(base);
    const dTab = generateRigidBoxDieline(withTab);

    expect(dTab.entities.length).toBeGreaterThan(dBase.entities.length);
    expect(validateDieline(withTab, dTab).issues.filter((i) => i.severity === 'error')).toEqual([]);
  });
});

describe('Insert add-ons (sub-container & paper tray arrays)', () => {
  it('enforces minimum mandatory rim width on paper trays', () => {
    expect(clampTrayRimWidth(0)).toBe(MIN_TRAY_RIM_MM);
    expect(clampTrayRimWidth(-5)).toBe(MIN_TRAY_RIM_MM);
    expect(clampTrayRimWidth(12)).toBe(12);
  });

  it('builds valid straight-tuck sub-container and tray grid dielines', () => {
    const sub = createDefaultSubContainer(DEFAULT_BOX_PARAMS, []);
    const subDieline = buildSubContainerDieline(sub, DEFAULT_BOX_PARAMS);
    expect(subDieline.entities.length).toBeGreaterThan(0);
    expect(subDieline.bounds.width).toBeGreaterThan(0);
    expect(subDieline.bounds.height).toBeGreaterThan(0);

    const tray = createStandaloneTrayGrid(DEFAULT_BOX_PARAMS, 24, [], 3, 2);
    const instances = expandInsertArrayInstances(tray.arrayRepeat);
    expect(instances).toHaveLength(6);

    const resolved = resolvePaperTray(tray, undefined, 24);
    expect(resolved.rimWidth).toBeGreaterThanOrEqual(MIN_TRAY_RIM_MM);
    expect(resolved.instances).toHaveLength(6);

    const trayDieline = buildPaperTrayDieline(resolved, 'mm');
    expect(trayDieline.entities.length).toBeGreaterThan(0);
    expect(trayDieline.bounds.width).toBeGreaterThan(0);
    expect(trayDieline.bounds.height).toBeGreaterThan(0);
  });
});

describe('Pure vector exporters (DXF & PDF)', () => {
  it('exports valid DXF and PDF outputs without browser APIs', () => {
    const dieline = generateRigidBoxDieline(DEFAULT_BOX_PARAMS);
    const includedLayers = new Set<LayerName>(['CUT', 'CREASE', 'V_GROOVE', 'FOLD', 'DIMENSIONS']);
    const exportOpts = {
      includedLayers,
      unit: 'mm' as const,
      includeTitleBlock: true,
    };

    const dxf = exportToDxf(dieline, exportOpts);
    expect(dxf.content).toContain('SECTION');
    expect(dxf.content).toContain('EOF');
    expect(dxf.content.length).toBeGreaterThan(500);

    const pdf = exportToPdf(dieline, exportOpts);
    const pdfText = new TextDecoder('latin1').decode(pdf.buffer);
    expect(pdfText.startsWith('%PDF-')).toBe(true);
    expect(pdfText).toContain('%%EOF');
    expect(pdf.byteLength).toBeGreaterThan(500);
  });
});
