import * as THREE from 'three';
import { PaperFinish } from '../types/dieline';

import canvasTexUrl from '../assets/images/tex_canvas_1798372788892.jpg';
import cardboardTexUrl from '../assets/images/tex_cardboard_1798372784666.jpg';
import juteTexUrl from '../assets/images/tex_jute_1798372788372.jpg';
import kraftTexUrl from '../assets/images/tex_kraft_1798372806282.jpg';
import linenTexUrl from '../assets/images/tex_linen_1798372803672.jpg';
import nylonTexUrl from '../assets/images/tex_nylon_1798372789474.jpg';
import polyesterTexUrl from '../assets/images/tex_polyester_1798372791128.jpg';
import roughPaperTexUrl from '../assets/images/tex_rough_paper_1798372789320.jpg';

export type SurfaceCategory = 'paper' | 'board' | 'fabric' | 'synthetic';

export interface SurfaceFinishSpec {
  id: PaperFinish;
  label: string;
  shortLabel: string;
  category: SurfaceCategory;
  /** Bundled seamless tileable photo albedo URL, or null for truly smooth surfaces */
  textureUrl: string | null;
  /** Representative color swatch hex */
  swatchHex: string;
  /** Calibrated base PBR roughness (0..1) */
  baseRoughness: number;
  /** Roughness variation mapped from luminance contrast */
  roughnessVar: number;
  /** Sobel tangent-space normal generation strength */
  heightStrength: number;
  /** Final Three.js Material normalScale scalar (0 = perfectly smooth) */
  normalScale: number;
  /** Strength of the tintable luminance texture mask applied to main wrapped faces (0 = pure smooth) */
  maskStrength: number;
  /** Clearcoat gloss layer (for lamination / satin / synthetic) */
  clearcoat: number;
  clearcoatRoughness: number;
  /** Diffuse grazing velvet sheen (for cloth/uncoated paper) */
  sheen: number;
  sheenRoughness: number;
  /** Physical IOR */
  ior: number;
  specularIntensity: number;
  /** Physical tile repeat dimension in mm for world-scaled boxes */
  tileMm: number;
  /** Tint applied when albedo map is shown on bare board shell */
  shellTintHex: string;
}

export const SURFACE_FINISH_SPECS: Record<PaperFinish, SurfaceFinishSpec> = {
  matte: {
    id: 'matte',
    label: 'Smooth Paper',
    shortLabel: 'Matte',
    category: 'paper',
    textureUrl: null,
    swatchHex: '#f4f0e6',
    baseRoughness: 0.78,
    roughnessVar: 0.0,
    heightStrength: 0.0,
    normalScale: 0.0,
    maskStrength: 0.0,
    clearcoat: 0.0,
    clearcoatRoughness: 0.5,
    sheen: 0.08,
    sheenRoughness: 0.76,
    ior: 1.45,
    specularIntensity: 0.14,
    tileMm: 36,
    shellTintHex: '#f6f2e9',
  },
  laminated: {
    id: 'laminated',
    label: 'Laminated Paper',
    shortLabel: 'Laminated',
    category: 'paper',
    textureUrl: null,
    swatchHex: '#f8fafc',
    baseRoughness: 0.13,
    roughnessVar: 0.0,
    heightStrength: 0.0,
    normalScale: 0.0,
    maskStrength: 0.0,
    clearcoat: 0.82,
    clearcoatRoughness: 0.06,
    sheen: 0.0,
    sheenRoughness: 0.25,
    ior: 1.54,
    specularIntensity: 0.58,
    tileMm: 36,
    shellTintHex: '#f8f8f6',
  },
  satin: {
    id: 'satin',
    label: 'Satin Coated',
    shortLabel: 'Satin',
    category: 'paper',
    textureUrl: null,
    swatchHex: '#f1eee8',
    baseRoughness: 0.34,
    roughnessVar: 0.0,
    heightStrength: 0.0,
    normalScale: 0.0,
    maskStrength: 0.0,
    clearcoat: 0.18,
    clearcoatRoughness: 0.22,
    sheen: 0.02,
    sheenRoughness: 0.52,
    ior: 1.5,
    specularIntensity: 0.32,
    tileMm: 36,
    shellTintHex: '#f4f1ea',
  },
  'rough-paper': {
    id: 'rough-paper',
    label: 'Rough Paper',
    shortLabel: 'Rough',
    category: 'paper',
    textureUrl: roughPaperTexUrl,
    swatchHex: '#ebe5d8',
    baseRoughness: 0.9,
    roughnessVar: 0.09,
    heightStrength: 2.8,
    normalScale: 0.8,
    maskStrength: 0.72,
    clearcoat: 0.0,
    clearcoatRoughness: 0.85,
    sheen: 0.12,
    sheenRoughness: 0.84,
    ior: 1.44,
    specularIntensity: 0.1,
    tileMm: 34,
    shellTintHex: '#f2ede3',
  },
  cardboard: {
    id: 'cardboard',
    label: 'Cardboard',
    shortLabel: 'Cardboard',
    category: 'board',
    textureUrl: cardboardTexUrl,
    swatchHex: '#c4a47e',
    baseRoughness: 0.88,
    roughnessVar: 0.1,
    heightStrength: 3.1,
    normalScale: 0.86,
    maskStrength: 0.95,
    clearcoat: 0.0,
    clearcoatRoughness: 0.85,
    sheen: 0.09,
    sheenRoughness: 0.84,
    ior: 1.44,
    specularIntensity: 0.12,
    tileMm: 48,
    shellTintHex: '#ffffff',
  },
  kraft: {
    id: 'kraft',
    label: 'Kraft Paper',
    shortLabel: 'Kraft',
    category: 'board',
    textureUrl: kraftTexUrl,
    swatchHex: '#b99368',
    baseRoughness: 0.86,
    roughnessVar: 0.09,
    heightStrength: 2.5,
    normalScale: 0.68,
    maskStrength: 0.84,
    clearcoat: 0.0,
    clearcoatRoughness: 0.82,
    sheen: 0.1,
    sheenRoughness: 0.8,
    ior: 1.45,
    specularIntensity: 0.12,
    tileMm: 40,
    shellTintHex: '#ffffff',
  },
  linen: {
    id: 'linen',
    label: 'Linen',
    shortLabel: 'Linen',
    category: 'fabric',
    textureUrl: linenTexUrl,
    swatchHex: '#e7e0d0',
    baseRoughness: 0.82,
    roughnessVar: 0.12,
    heightStrength: 3.3,
    normalScale: 0.92,
    maskStrength: 0.82,
    clearcoat: 0.0,
    clearcoatRoughness: 0.85,
    sheen: 0.2,
    sheenRoughness: 0.72,
    ior: 1.46,
    specularIntensity: 0.14,
    tileMm: 26,
    shellTintHex: '#f5f1e8',
  },
  canvas: {
    id: 'canvas',
    label: 'Canvas',
    shortLabel: 'Canvas',
    category: 'fabric',
    textureUrl: canvasTexUrl,
    swatchHex: '#dfd6c2',
    baseRoughness: 0.89,
    roughnessVar: 0.12,
    heightStrength: 3.8,
    normalScale: 1.1,
    maskStrength: 0.92,
    clearcoat: 0.0,
    clearcoatRoughness: 0.9,
    sheen: 0.22,
    sheenRoughness: 0.8,
    ior: 1.45,
    specularIntensity: 0.12,
    tileMm: 30,
    shellTintHex: '#f5f0e5',
  },
  jute: {
    id: 'jute',
    label: 'Jute',
    shortLabel: 'Jute',
    category: 'fabric',
    textureUrl: juteTexUrl,
    swatchHex: '#b38953',
    baseRoughness: 0.93,
    roughnessVar: 0.14,
    heightStrength: 4.8,
    normalScale: 1.38,
    maskStrength: 1.0,
    clearcoat: 0.0,
    clearcoatRoughness: 0.95,
    sheen: 0.18,
    sheenRoughness: 0.88,
    ior: 1.44,
    specularIntensity: 0.08,
    tileMm: 36,
    shellTintHex: '#ffffff',
  },
  polyester: {
    id: 'polyester',
    label: 'Polyester',
    shortLabel: 'Polyester',
    category: 'synthetic',
    textureUrl: polyesterTexUrl,
    swatchHex: '#c8ccd1',
    baseRoughness: 0.42,
    roughnessVar: 0.12,
    heightStrength: 2.7,
    normalScale: 0.62,
    maskStrength: 0.72,
    clearcoat: 0.14,
    clearcoatRoughness: 0.34,
    sheen: 0.24,
    sheenRoughness: 0.42,
    ior: 1.54,
    specularIntensity: 0.36,
    tileMm: 22,
    shellTintHex: '#eceef1',
  },
  nylon: {
    id: 'nylon',
    label: 'Nylon',
    shortLabel: 'Nylon',
    category: 'synthetic',
    textureUrl: nylonTexUrl,
    swatchHex: '#b9bfc7',
    baseRoughness: 0.34,
    roughnessVar: 0.1,
    heightStrength: 2.8,
    normalScale: 0.58,
    maskStrength: 0.74,
    clearcoat: 0.24,
    clearcoatRoughness: 0.26,
    sheen: 0.18,
    sheenRoughness: 0.36,
    ior: 1.56,
    specularIntensity: 0.44,
    tileMm: 26,
    shellTintHex: '#e6eaee',
  },
};

export const SURFACE_FINISH_LIST: SurfaceFinishSpec[] = [
  SURFACE_FINISH_SPECS.matte,
  SURFACE_FINISH_SPECS.laminated,
  SURFACE_FINISH_SPECS.satin,
  SURFACE_FINISH_SPECS['rough-paper'],
  SURFACE_FINISH_SPECS.cardboard,
  SURFACE_FINISH_SPECS.kraft,
  SURFACE_FINISH_SPECS.linen,
  SURFACE_FINISH_SPECS.canvas,
  SURFACE_FINISH_SPECS.jute,
  SURFACE_FINISH_SPECS.polyester,
  SURFACE_FINISH_SPECS.nylon,
];

export function getSurfaceFinishSpec(finish?: PaperFinish | string): SurfaceFinishSpec {
  if (finish && finish in SURFACE_FINISH_SPECS) {
    return SURFACE_FINISH_SPECS[finish as PaperFinish];
  }
  return SURFACE_FINISH_SPECS.matte;
}

/**
 * Returns 1.0 for isotropic/organic finishes (cardboard, kraft, rough-paper) so stochastic
 * sampling rotates cells freely, or 0.0 for directional woven fabrics so warp/weft stay aligned.
 */
export function getFinishStochasticRotate(finish?: PaperFinish | string): number {
  const spec = getSurfaceFinishSpec(finish);
  return spec.category === 'fabric' || spec.category === 'synthetic' ? 0.0 : 1.0;
}

/**
 * Strength of low-scale procedural macro noise tone/roughness blending to eliminate repetition
 * across broad flat box panels.
 */
export function getFinishMacroNoiseStrength(finish?: PaperFinish | string): number {
  const spec = getSurfaceFinishSpec(finish);
  if (!spec.textureUrl) return 0.0;
  if (spec.id === 'cardboard' || spec.id === 'kraft' || spec.id === 'jute') return 0.24;
  if (spec.id === 'rough-paper' || spec.id === 'canvas' || spec.id === 'linen') return 0.19;
  return 0.14;
}

/**
 * Shared GLSL ES 3.00 helper implementing Heitz & Neyret 3-tap simplex triangle stochastic
 * sampling with variance-preserving blending, tangent-space normal counter-rotation,
 * continuous-derivative textureGrad mip selection, and 2-octave low-scale macro noise.
 */
export const FC_STOCHASTIC_GLSL_COMMON = /* glsl */ `
vec2 fcHash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

float fcHash21(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float fcValueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = fcHash21(i);
  float b = fcHash21(i + vec2(1.0, 0.0));
  float c = fcHash21(i + vec2(0.0, 1.0));
  float d = fcHash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fcMacroFbm(vec2 p) {
  float n1 = fcValueNoise(p);
  float n2 = fcValueNoise(p * 2.13 + vec2(17.3, 9.2));
  return n1 * 0.64 + n2 * 0.36;
}

vec2 fcRot2(vec2 v, float ang) {
  float c = cos(ang);
  float s = sin(ang);
  return vec2(c * v.x - s * v.y, s * v.x + c * v.y);
}

struct FcStoch {
  vec2 uv1;
  vec2 uv2;
  vec2 uv3;
  vec2 ddx1;
  vec2 ddy1;
  vec2 ddx2;
  vec2 ddy2;
  vec2 ddx3;
  vec2 ddy3;
  float ang1;
  float ang2;
  float ang3;
  vec3 w;
  float invVar;
  float macro;
};

FcStoch fcBuildStoch(vec2 tileUv, vec2 ddx, vec2 ddy, float rotateAmt) {
  FcStoch st;
  // Low-frequency procedural macro noise across multiple tile lengths (-0.5 .. +0.5)
  float mBroad = fcMacroFbm(tileUv * 0.14 + vec2(3.7, 1.9));
  float mMid = fcValueNoise(tileUv * 0.35 + vec2(11.4, 5.2));
  st.macro = (mBroad * 0.68 + mMid * 0.32) - 0.5;

  // Simplex triangle lattice; isotropic textures use tighter patches + full random rotation,
  // while woven fabrics use wider patches + crisp axis-aligned phase shifts to keep threads straight.
  float latticeScale = rotateAmt > 0.5 ? 0.58 : 0.44;
  vec2 warpedLattice = tileUv * latticeScale + vec2(st.macro * 0.16, -st.macro * 0.12);
  const float K = 0.57735026919;
  vec2 skewUv = mat2(1.0, -K, 0.0, 2.0 * K) * warpedLattice;
  vec2 baseId = floor(skewUv);
  vec3 t = vec3(fract(skewUv), 0.0);
  t.z = 1.0 - t.x - t.y;

  vec2 id1;
  vec2 id2;
  vec2 id3;
  vec3 rawW;
  if (t.z > 0.0) {
    rawW = vec3(t.z, t.y, t.x);
    id1 = baseId;
    id2 = baseId + vec2(0.0, 1.0);
    id3 = baseId + vec2(1.0, 0.0);
  } else {
    rawW = vec3(-t.z, 1.0 - t.y, 1.0 - t.x);
    id1 = baseId + vec2(1.0, 1.0);
    id2 = baseId + vec2(1.0, 0.0);
    id3 = baseId + vec2(0.0, 1.0);
  }

  float p = rotateAmt > 0.5 ? 4.2 : 9.0;
  vec3 wp = pow(max(rawW, vec3(0.0001)), vec3(p));
  st.w = wp / max(0.0001, wp.x + wp.y + wp.z);
  st.invVar = min(1.75, 1.0 / max(0.1, length(st.w)));

  vec2 h1 = fcHash22(id1);
  vec2 h2 = fcHash22(id2);
  vec2 h3 = fcHash22(id3);
  vec2 o1 = fcHash22(id1 + vec2(19.7, 43.1)) * 7.31;
  vec2 o2 = fcHash22(id2 + vec2(19.7, 43.1)) * 7.31;
  vec2 o3 = fcHash22(id3 + vec2(19.7, 43.1)) * 7.31;

  st.ang1 = rotateAmt > 0.5 ? h1.x * 6.2831853 : 0.0;
  st.ang2 = rotateAmt > 0.5 ? h2.x * 6.2831853 : 0.0;
  st.ang3 = rotateAmt > 0.5 ? h3.x * 6.2831853 : 0.0;

  st.uv1 = fcRot2(tileUv, st.ang1) + o1;
  st.uv2 = fcRot2(tileUv, st.ang2) + o2;
  st.uv3 = fcRot2(tileUv, st.ang3) + o3;

  st.ddx1 = fcRot2(ddx, st.ang1);
  st.ddy1 = fcRot2(ddy, st.ang1);
  st.ddx2 = fcRot2(ddx, st.ang2);
  st.ddy2 = fcRot2(ddy, st.ang2);
  st.ddx3 = fcRot2(ddx, st.ang3);
  st.ddy3 = fcRot2(ddy, st.ang3);
  return st;
}

float fcStochScalar(sampler2D tex, FcStoch st, float center, float vpAmt) {
  float s1 = textureGrad(tex, st.uv1, st.ddx1, st.ddy1).r;
  float s2 = textureGrad(tex, st.uv2, st.ddx2, st.ddy2).r;
  float s3 = textureGrad(tex, st.uv3, st.ddx3, st.ddy3).r;
  float vp = mix(1.0, st.invVar, vpAmt);
  float d = (st.w.x * (s1 - center) + st.w.y * (s2 - center) + st.w.z * (s3 - center)) * vp;
  return clamp(center + d, 0.0, 1.0);
}

float fcStochGreen(sampler2D tex, FcStoch st, float vpAmt) {
  float s1 = textureGrad(tex, st.uv1, st.ddx1, st.ddy1).g;
  float s2 = textureGrad(tex, st.uv2, st.ddx2, st.ddy2).g;
  float s3 = textureGrad(tex, st.uv3, st.ddx3, st.ddy3).g;
  float mean = s1 * st.w.x + s2 * st.w.y + s3 * st.w.z;
  float vp = mix(1.0, st.invVar, vpAmt);
  float d = (st.w.x * (s1 - mean) + st.w.y * (s2 - mean) + st.w.z * (s3 - mean)) * vp;
  return clamp(mean + d, 0.02, 0.99);
}

vec3 fcStochColor(sampler2D tex, FcStoch st, float vpAmt) {
  vec3 c1 = textureGrad(tex, st.uv1, st.ddx1, st.ddy1).rgb;
  vec3 c2 = textureGrad(tex, st.uv2, st.ddx2, st.ddy2).rgb;
  vec3 c3 = textureGrad(tex, st.uv3, st.ddx3, st.ddy3).rgb;
  vec3 baseMean = c1 * st.w.x + c2 * st.w.y + c3 * st.w.z;
  float mLum = dot(baseMean, vec3(0.299, 0.587, 0.114));
  float l1 = dot(c1, vec3(0.299, 0.587, 0.114));
  float l2 = dot(c2, vec3(0.299, 0.587, 0.114));
  float l3 = dot(c3, vec3(0.299, 0.587, 0.114));
  float vp = mix(1.0, st.invVar, vpAmt);
  float dLum = (st.w.x * (l1 - mLum) + st.w.y * (l2 - mLum) + st.w.z * (l3 - mLum)) * (vp - 1.0);
  return max(vec3(0.0), baseMean + vec3(dLum));
}

vec2 fcStochNormalXY(sampler2D tex, FcStoch st, float vpAmt) {
  vec2 n1 = fcRot2(textureGrad(tex, st.uv1, st.ddx1, st.ddy1).xy * 2.0 - 1.0, -st.ang1);
  vec2 n2 = fcRot2(textureGrad(tex, st.uv2, st.ddx2, st.ddy2).xy * 2.0 - 1.0, -st.ang2);
  vec2 n3 = fcRot2(textureGrad(tex, st.uv3, st.ddx3, st.ddy3).xy * 2.0 - 1.0, -st.ang3);
  float vp = mix(1.0, st.invVar, vpAmt);
  return (n1 * st.w.x + n2 * st.w.y + n3 * st.w.z) * vp;
}
`;

export interface FinishPbrTextures {
  albedo: THREE.Texture | null;
  mask: THREE.Texture;
  normal: THREE.Texture;
  roughness: THREE.Texture;
  maskDataUrl: string | null;
  ready: boolean;
}

let cachedFlatNormal: THREE.DataTexture | null = null;
let cachedNeutralMask: THREE.DataTexture | null = null;
const solidRoughCache = new Map<number, THREE.DataTexture>();
const derivedCache = new Map<string, FinishPbrTextures>();
const maskDataUrlCache = new Map<PaperFinish, string>();
const loadingCallbacks = new Map<string, Set<() => void>>();

export function getFlatNormalTexture(): THREE.DataTexture {
  if (cachedFlatNormal) return cachedFlatNormal;
  const data = new Uint8Array([128, 128, 255, 255]);
  const tex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  cachedFlatNormal = tex;
  return tex;
}

export function getNeutralMaskTexture(): THREE.DataTexture {
  if (cachedNeutralMask) return cachedNeutralMask;
  const data = new Uint8Array([128, 128, 128, 255]);
  const tex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  cachedNeutralMask = tex;
  return tex;
}

function getSolidRoughnessTexture(roughness: number): THREE.DataTexture {
  const byte = Math.max(8, Math.min(255, Math.round(roughness * 255)));
  const existing = solidRoughCache.get(byte);
  if (existing) return existing;
  const data = new Uint8Array([byte, byte, byte, 255]);
  const tex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  solidRoughCache.set(byte, tex);
  return tex;
}

function configureTexture(
  tex: THREE.Texture,
  channel: 0 | 1,
  anisotropy: number,
  isColor: boolean
): THREE.Texture {
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = Math.max(1, Math.min(8, anisotropy));
  tex.channel = channel;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Derives aligned seamless Sobel tangent-space Normal + calibrated Roughness maps
 * directly from a high-resolution bundled texture image on an offscreen canvas.
 */
function buildDerivedMapsFromImage(
  img: HTMLImageElement,
  spec: SurfaceFinishSpec,
  channel: 0 | 1,
  anisotropy: number
): FinishPbrTextures {
  const size = Math.min(1024, Math.max(256, img.naturalWidth || 512));
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  const albedoTex = configureTexture(new THREE.Texture(img), channel, anisotropy, true);

  if (!ctx) {
    return {
      albedo: albedoTex,
      mask: getNeutralMaskTexture(),
      normal: getFlatNormalTexture(),
      roughness: getSolidRoughnessTexture(spec.baseRoughness),
      maskDataUrl: null,
      ready: true,
    };
  }

  ctx.drawImage(img, 0, 0, size, size);
  const src = ctx.getImageData(0, 0, size, size).data;

  // Luminance height field normalized around mean & std dev for crisp tintable masks
  const lum = new Float32Array(size * size);
  let sum = 0;
  for (let i = 0; i < size * size; i++) {
    const p = i * 4;
    const l = (src[p] * 0.299 + src[p + 1] * 0.587 + src[p + 2] * 0.114) / 255;
    lum[i] = l;
    sum += l;
  }
  const mean = sum / (size * size);
  let varSum = 0;
  for (let i = 0; i < size * size; i++) {
    const d = lum[i] - mean;
    varSum += d * d;
  }
  const std = Math.max(0.035, Math.sqrt(varSum / (size * size)));
  // Normalize contrast so faint paper tooth & coarse jute both produce rich readable texture masks centered at 0.5
  const contrastGain = 0.21 / std;

  const normalData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);
  const maskData = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const idx = y * size + x;
      const p = idx * 4;

      const dX =
        (lum[ym * size + xm] - lum[ym * size + xp]) +
        2 * (lum[y * size + xm] - lum[y * size + xp]) +
        (lum[yp * size + xm] - lum[yp * size + xp]);
      const dY =
        (lum[ym * size + xm] - lum[yp * size + xm]) +
        2 * (lum[ym * size + x] - lum[yp * size + x]) +
        (lum[ym * size + xp] - lum[yp * size + xp]);

      const nx = dX * spec.heightStrength;
      const ny = dY * spec.heightStrength;
      const nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);

      normalData[p] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
      normalData[p + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
      normalData[p + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
      normalData[p + 3] = 255;

      // Darker crevices/valleys slightly rougher; raised yarn tops slightly smoother
      const rel = mean - lum[idx];
      const rVal = Math.max(0.06, Math.min(0.99, spec.baseRoughness + rel * spec.roughnessVar));
      const rByte = Math.round(rVal * 255);
      roughData[p] = rByte;
      roughData[p + 1] = rByte;
      roughData[p + 2] = rByte;
      roughData[p + 3] = 255;

      // Normalized neutral-centered tintable mask (0.5 = flat mean, <0.5 = crevice, >0.5 = highlight crown)
      const centered = Math.max(0, Math.min(1, 0.5 + (lum[idx] - mean) * contrastGain));
      const mByte = Math.round(centered * 255);
      maskData[p] = mByte;
      maskData[p + 1] = mByte;
      maskData[p + 2] = mByte;
      maskData[p + 3] = 255;
    }
  }

  const maskTex = configureTexture(
    new THREE.DataTexture(maskData, size, size, THREE.RGBAFormat, THREE.UnsignedByteType),
    channel,
    anisotropy,
    false
  );
  const normalTex = configureTexture(
    new THREE.DataTexture(normalData, size, size, THREE.RGBAFormat, THREE.UnsignedByteType),
    channel,
    anisotropy,
    false
  );
  const roughTex = configureTexture(
    new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat, THREE.UnsignedByteType),
    channel,
    anisotropy,
    false
  );

  // Build compact tileable greyscale multiply mask data URL for Wrap Studio 2D SVG canvas
  let maskDataUrl = maskDataUrlCache.get(spec.id) ?? null;
  if (!maskDataUrl) {
    try {
      const mSize = Math.min(512, size);
      const mCanvas = document.createElement('canvas');
      mCanvas.width = size;
      mCanvas.height = size;
      const mCtx = mCanvas.getContext('2d');
      if (mCtx) {
        // Convert centered mask to a clean white-biased multiply texture so Wrap Studio color stays true
        const mulImg = mCtx.createImageData(size, size);
        for (let i = 0; i < size * size; i++) {
          const p = i * 4;
          const m = maskData[p] / 255; // 0..1 centered at 0.5
          const shade = Math.max(0.58, Math.min(1.0, 0.88 + (m - 0.5) * 0.42));
          const b = Math.round(shade * 255);
          mulImg.data[p] = b;
          mulImg.data[p + 1] = b;
          mulImg.data[p + 2] = b;
          mulImg.data[p + 3] = 255;
        }
        mCtx.putImageData(mulImg, 0, 0);
        if (mSize < size) {
          const small = document.createElement('canvas');
          small.width = mSize;
          small.height = mSize;
          const sCtx = small.getContext('2d');
          if (sCtx) {
            sCtx.drawImage(mCanvas, 0, 0, mSize, mSize);
            maskDataUrl = small.toDataURL('image/jpeg', 0.82);
          }
        } else {
          maskDataUrl = mCanvas.toDataURL('image/jpeg', 0.82);
        }
        if (maskDataUrl) maskDataUrlCache.set(spec.id, maskDataUrl);
      }
    } catch {
      maskDataUrl = null;
    }
  }

  return {
    albedo: albedoTex,
    mask: maskTex,
    normal: normalTex,
    roughness: roughTex,
    maskDataUrl,
    ready: true,
  };
}

/**
 * Returns cached high-resolution PBR textures (albedo + tintable luminance mask + derived Sobel normal + roughness)
 * for any PaperFinish on UV channel 0 (world-scaled box shell) or channel 1 (wrap artwork).
 * Triggers `onReady` asynchronously once the photographic asset finishes decoding.
 */
export function getFinishPbrTextures(
  finish: PaperFinish,
  channel: 0 | 1,
  anisotropy = 4,
  onReady?: () => void
): FinishPbrTextures {
  const spec = getSurfaceFinishSpec(finish);

  // Truly smooth surfaces (matte / laminated / satin) use clean flat normal + neutral mask + calibrated solid roughness
  if (!spec.textureUrl) {
    return {
      albedo: null,
      mask: getNeutralMaskTexture(),
      normal: getFlatNormalTexture(),
      roughness: getSolidRoughnessTexture(spec.baseRoughness),
      maskDataUrl: null,
      ready: true,
    };
  }

  const key = `${finish}-ch${channel}`;
  const existing = derivedCache.get(key);
  if (existing) return existing;

  if (onReady) {
    let set = loadingCallbacks.get(key);
    if (!set) {
      set = new Set();
      loadingCallbacks.set(key, set);
    }
    set.add(onReady);
  }

  // Trigger image load once per key
  if (!loadingCallbacks.has(`${key}:started`)) {
    loadingCallbacks.set(`${key}:started`, new Set());
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const built = buildDerivedMapsFromImage(img, spec, channel, anisotropy);
      derivedCache.set(key, built);
      const cbs = loadingCallbacks.get(key);
      if (cbs) {
        cbs.forEach((fn) => fn());
        loadingCallbacks.delete(key);
      }
      loadingCallbacks.delete(`${key}:started`);
    };
    img.onerror = () => {
      loadingCallbacks.delete(key);
      loadingCallbacks.delete(`${key}:started`);
    };
    img.src = spec.textureUrl;
  }

  // Instant clean neutral fallback while photo texture decodes (no harsh noise!)
  return {
    albedo: null,
    mask: getNeutralMaskTexture(),
    normal: getFlatNormalTexture(),
    roughness: getSolidRoughnessTexture(spec.baseRoughness),
    maskDataUrl: maskDataUrlCache.get(finish) ?? null,
    ready: false,
  };
}

/**
 * Convenience helper for Wrap Studio 2D SVG canvas to retrieve the tileable greyscale texture mask URL.
 */
export function getFinishMaskDataUrl(
  finish: PaperFinish,
  onReady?: () => void
): string | null {
  const spec = getSurfaceFinishSpec(finish);
  if (!spec.textureUrl) return null;
  const cached = maskDataUrlCache.get(finish);
  if (cached) return cached;
  const texSet = getFinishPbrTextures(finish, 1, 4, onReady);
  return texSet.maskDataUrl;
}
