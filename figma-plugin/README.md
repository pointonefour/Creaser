# Creaser for Figma (Local-First Plugin)

Powered directly by Creaser’s pure TypeScript CAD engine (`src/engine/core.ts`).

## Build

From the repository root:

```bash
node figma-plugin/build.mjs
```

This bundles `figma-plugin/code.ts` and `src/engine/core.ts` into `figma-plugin/code.js` using `esbuild`. (`code.js` is already included next to `manifest.json`; only rebuild after editing `code.ts` or the CAD engine.)

## Load in Figma Desktop

1. Open **Figma Desktop**.
2. Go to **Plugins → Development → Import plugin from manifest…**.
3. Select `figma-plugin/manifest.json`.
4. Run **Creaser — Packaging Dielines**.

## Workflow

1. **Structure**: Choose a box template (primary Phase 1: **RSC 0201** & **Telescoping Lid & Base**, plus all other Creaser templates), enter dimensions and material settings, and click **Generate Dieline**.
2. **Design**: Edit text, logos, and illustrations inside the clipped frames under **Panel Artwork**. Structural groups stay locked by default.
3. **Preview**: Click **Export `.creaser.json`** (`SVG` or `PNG`), then open that file in the Creaser web app to inspect your artwork folded in 3D. If cut or crease vectors were modified manually, Creaser flags the import for review.
