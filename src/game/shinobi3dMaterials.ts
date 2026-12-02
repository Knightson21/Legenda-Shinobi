import * as THREE from 'three';
import type { GearMaterialTier } from './gearVisualizer';
import {
  MATERIAL_FINISH_SPECS,
  type MaterialFinishType,
} from './modularEquipmentSystem';

export type NprRampCategory =
  | 'skin'
  | 'hair'
  | 'fabric'
  | 'leather'
  | 'metal'
  | 'emissive';

export type GarmentPatternStyle =
  | 'none'
  | 'kimono_brocade'
  | 'tailcoat_dragon'
  | 'obi_sayagata'
  | 'weapon_energy'
  | 'weapon_geo';

export interface CelMaterialOverlayOptions {
  color: string | number;
  accentColor?: string;
  finish?: MaterialFinishType;
  tier?: GearMaterialTier;
  rampCategory?: NprRampCategory;
  pattern?: GarmentPatternStyle;
  isHair?: boolean;
  isFemaleHair?: boolean;
  metallic?: boolean;
  emissive?: string | number;
  emissiveIntensity?: number;
  doubleSide?: boolean;
  opacity?: number;
  polygonOffset?: boolean;
  silhouetteMode?: boolean;
  hitFlash?: boolean;
  skeletonMode?: boolean;
  rimColor?: string | number;
  rimStrength?: number;
  textureRepeat?: [number, number];
  maxAnisotropy?: number;
}

export interface FaceSdfMaterialResult {
  material: THREE.Material;
  lightAzimuthUniform: { value: number };
  eyeShinePulseUniform: { value: number };
}

interface CachedOverlayTextures {
  albedoMap: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture | null;
}

const MAX_OVERLAY_CACHE = 112;
const overlayTextureCache = new Map<string, CachedOverlayTextures>();
const hairTextureCache = new Map<string, THREE.CanvasTexture>();
let sharedChromaticRampLut: THREE.DataTexture | null = null;
let sharedFaceSdfTexture: THREE.CanvasTexture | null = null;

const RAMP_ROW_INDEX: Record<NprRampCategory, number> = {
  skin: 0,
  hair: 1,
  fabric: 2,
  leather: 3,
  metal: 4,
  emissive: 5,
};

function hexToCss(color: string | number): string {
  if (typeof color === 'string') return color;
  return `#${color.toString(16).padStart(6, '0')}`;
}

function parseRgb(hex: string): [number, number, number] {
  const c = new THREE.Color(hex);
  return [Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255)];
}

function adjustRgb(
  rgb: [number, number, number],
  delta: number,
  alpha = 1
): string {
  const r = Math.max(0, Math.min(255, Math.round(rgb[0] + delta)));
  const g = Math.max(0, Math.min(255, Math.round(rgb[1] + delta)));
  const b = Math.max(0, Math.min(255, Math.round(rgb[2] + delta)));
  return alpha >= 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${alpha})`;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

function smoothstepJs(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Shared 64x6 RGB Chromatic Shadow Ramp LUT (Skowt.cc / HoYoverse NPR Style):
 * - Row 0 (skin): warm coral-peach subsurface terminator -> luminous ivory highlight
 * - Row 1 (hair): cool plum-violet shadow -> crisp satin midtone -> bright highlight
 * - Row 2 (fabric): cool slate-indigo shadow -> clean cel step -> bright silk tone
 * - Row 3 (leather): warm espresso-umber shadow -> supple leather midtone
 * - Row 4 (metal): high-contrast deep indigo-steel shadow -> crisp metallic lift
 * - Row 5 (emissive): lifted luminous shadow -> radiant energy glow
 */
export function getChromaticRampLut(): THREE.DataTexture {
  if (sharedChromaticRampLut) return sharedChromaticRampLut;

  const width = 64;
  const height = 6;
  const data = new Uint8Array(width * height * 4);

  const writePixel = (row: number, x: number, r: number, g: number, b: number) => {
    const idx = (row * width + x) * 4;
    data[idx] = Math.max(0, Math.min(255, Math.round(r * 255)));
    data[idx + 1] = Math.max(0, Math.min(255, Math.round(g * 255)));
    data[idx + 2] = Math.max(0, Math.min(255, Math.round(b * 255)));
    data[idx + 3] = 255;
  };

  for (let x = 0; x < width; x++) {
    const u = x / (width - 1);

    // Row 0: Skin — soft warm rose-peach shadow with coral subsurface band along shadow cut
    {
      const step = smoothstepJs(0.41, 0.51, u);
      const sssBand = Math.exp(-Math.pow((u - 0.46) / 0.065, 2));
      const r = lerp(0.8, 1.0, step) + sssBand * 0.085;
      const g = lerp(0.62, 0.99, step) + sssBand * 0.015;
      const b = lerp(0.61, 0.98, step) - sssBand * 0.035;
      writePixel(0, x, r, g, b);
    }

    // Row 1: Hair — cool plum-violet shadow shifting cleanly into luminous lit hair
    {
      const step = smoothstepJs(0.39, 0.48, u);
      const mid = smoothstepJs(0.18, 0.4, u);
      const r = lerp(0.58, 0.72, mid) * (1 - step) + 1.0 * step;
      const g = lerp(0.54, 0.69, mid) * (1 - step) + 0.99 * step;
      const b = lerp(0.7, 0.82, mid) * (1 - step) + 1.0 * step;
      writePixel(1, x, r, g, b);
    }

    // Row 2: Fabric — cool indigo shadow cut (matches Raiden & Zhongli cloth shading)
    {
      const step = smoothstepJs(0.42, 0.49, u);
      const r = lerp(0.58, 1.0, step);
      const g = lerp(0.6, 0.995, step);
      const b = lerp(0.74, 1.0, step);
      writePixel(2, x, r, g, b);
    }

    // Row 3: Leather — warm umber-chestnut shadow cut
    {
      const step = smoothstepJs(0.41, 0.5, u);
      const r = lerp(0.6, 1.0, step);
      const g = lerp(0.51, 0.98, step);
      const b = lerp(0.49, 0.96, step);
      writePixel(3, x, r, g, b);
    }

    // Row 4: Metal — crisp deep steel-indigo shadow & bright lit shelf
    {
      const step = smoothstepJs(0.44, 0.5, u);
      const r = lerp(0.46, 1.0, step);
      const g = lerp(0.5, 1.0, step);
      const b = lerp(0.64, 1.0, step);
      writePixel(4, x, r, g, b);
    }

    // Row 5: Emissive — gentle shadow lift so glowing chakra parts stay vibrant
    {
      const step = smoothstepJs(0.35, 0.48, u);
      const r = lerp(0.84, 1.0, step);
      const g = lerp(0.86, 1.0, step);
      const b = lerp(0.94, 1.0, step);
      writePixel(5, x, r, g, b);
    }
  }

  const lut = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  lut.colorSpace = THREE.NoColorSpace;
  lut.minFilter = THREE.LinearFilter;
  lut.magFilter = THREE.LinearFilter;
  lut.wrapS = THREE.ClampToEdgeWrapping;
  lut.wrapT = THREE.ClampToEdgeWrapping;
  lut.generateMipmaps = false;
  lut.needsUpdate = true;

  sharedChromaticRampLut = lut;
  return lut;
}

/**
 * Shared Procedural 512x512 Anime Face SDF (Signed Distance Field) Shadow Map:
 * Encodes smooth HoYoverse-style frontal face shadow progression from right-lit to left-lit,
 * keeping eyes bright and sweeping cleanly over nose ridge, cheek contour, and chin.
 */
export function getFaceSdfTexture(): THREE.CanvasTexture {
  if (sharedFaceSdfTexture) return sharedFaceSdfTexture;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const img = ctx.createImageData(size, size);
    const buf = img.data;

    for (let py = 0; py < size; py++) {
      // v=1 at top of face (forehead), v=0 at chin (Canvas Y=0 is top!)
      const v = 1 - py / (size - 1);
      for (let px = 0; px < size; px++) {
        const u = px / (size - 1);

        // Base horizontal sweep from right (u=1, bright) to left (u=0, shadows last)
        let sdf = 0.08 + u * 0.84;

        // Subtle anime nose bridge contour near center (u~0.5, v~0.35..0.52)
        const noseY = smoothstepJs(0.31, 0.4, v) * (1 - smoothstepJs(0.48, 0.56, v));
        const noseSide = Math.exp(-Math.pow((u - 0.475) / 0.045, 2));
        sdf -= noseY * noseSide * 0.14;

        // Bright protective halo around the eye sockets (keeps anime eyes luminous & clear!)
        const eyeLeftDist = Math.hypot((u - 0.35) / 0.11, (v - 0.49) / 0.08);
        const eyeRightDist = Math.hypot((u - 0.65) / 0.11, (v - 0.49) / 0.08);
        const eyeLift =
          Math.max(0, 1 - eyeLeftDist) * 0.14 + Math.max(0, 1 - eyeRightDist) * 0.14;
        sdf += eyeLift;

        // Gentle cheekbone curve & chin roundness
        const cheekCurve = Math.exp(-Math.pow((v - 0.38) / 0.18, 2)) * (u - 0.5) * 0.12;
        sdf += cheekCurve;

        // Slight brow ridge shading at upper forehead edges
        const browEdge = smoothstepJs(0.68, 0.88, v) * 0.08;
        sdf -= browEdge;

        const clamped = Math.max(0, Math.min(1, sdf));
        const byte = Math.round(clamped * 255);
        const idx = (py * size + px) * 4;
        buf[idx] = byte;
        buf[idx + 1] = byte;
        buf[idx + 2] = byte;
        buf[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;

  sharedFaceSdfTexture = tex;
  return tex;
}

/**
 * Generates an automatic darkened & saturated HoYoverse-style ink outline material
 * tinted from the surface base color (warm rose-umber on skin, deep indigo on dark cloth,
 * antique bronze on gold, rich charcoal on forged steel).
 */
export function createTintedOutlineMaterial(
  baseColorHex: string | number,
  opts?: {
    rampCategory?: NprRampCategory;
    hitFlash?: boolean;
    skeletonMode?: boolean;
  }
): THREE.MeshBasicMaterial {
  const isSkeleton = Boolean(opts?.skeletonMode);
  if (opts?.hitFlash) {
    return new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.BackSide,
      transparent: isSkeleton,
      opacity: isSkeleton ? 0.2 : 1,
    });
  }

  const col = new THREE.Color(baseColorHex);
  const hsl = { h: 0, s: 0, l: 0 };
  col.getHSL(hsl);

  if (opts?.rampCategory === 'skin') {
    // Soft warm chestnut-rose anime lineart around face, neck, and collarbone
    const skinHue = (hsl.h - 0.02 + 1) % 1;
    col.setHSL(skinHue, Math.min(0.65, Math.max(0.32, hsl.s * 1.15)), Math.max(0.24, hsl.l * 0.42));
  } else if (opts?.rampCategory === 'hair') {
    col.setHSL(
      hsl.h,
      Math.min(0.85, Math.max(0.2, hsl.s * 1.15)),
      Math.max(0.06, Math.min(0.22, hsl.l * 0.34))
    );
  } else if (opts?.rampCategory === 'metal') {
    col.setHSL(
      hsl.h,
      Math.min(0.75, Math.max(0.18, hsl.s * 1.05)),
      Math.max(0.09, Math.min(0.24, hsl.l * 0.3))
    );
  } else {
    // Rich darkened saturated ink matching HoYoverse UV garment seams
    col.setHSL(
      hsl.h,
      Math.min(0.8, Math.max(0.22, hsl.s * 1.18)),
      Math.max(0.07, Math.min(0.22, hsl.l * 0.32))
    );
  }

  return new THREE.MeshBasicMaterial({
    color: col,
    side: THREE.BackSide,
    transparent: isSkeleton,
    opacity: isSkeleton ? 0.2 : 1,
  });
}

/**
 * Generates procedural HoYoverse-style anime hair strand & ombre texture (256x256):
 * Inspired directly by Raiden Shogun Hair UV (hand-inked strand lines + violet/lavender
 * crescent highlights) & Zhongli Hair Sheet (espresso-brown roots fading into warm amber-gold tips).
 */
function getOrCreateHairTexture(
  baseHex: string,
  accentHex: string,
  isFemale: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const key = `hair|${baseHex}|${accentHex}|${isFemale ? 'F' : 'M'}`;
  const existing = hairTextureCache.get(key);
  if (existing) return existing;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const baseColor = new THREE.Color(baseHex);
    const hsl = { h: 0, s: 0, l: 0 };
    baseColor.getHSL(hsl);

    // Derive harmonious ombre tip color (warm honey-amber tips on dark brown/espresso male hair,
    // luminous periwinkle-lavender tips on indigo/violet female hair, or gently brightened accent tip)
    const tipColor = new THREE.Color(baseHex);
    if (!isFemale && hsl.l < 0.35 && (hsl.h < 0.14 || hsl.h > 0.9 || hsl.s < 0.25)) {
      // Zhongli signature warm amber-gold hair tip ombre
      tipColor.setHSL(0.095, 0.72, Math.min(0.54, hsl.l + 0.28));
    } else if (isFemale && hsl.h >= 0.62 && hsl.h <= 0.86) {
      // Raiden signature glowing periwinkle-violet strand sheen
      tipColor.setHSL(0.71, Math.min(0.85, hsl.s + 0.18), Math.min(0.68, hsl.l + 0.24));
    } else {
      const acc = new THREE.Color(accentHex);
      tipColor.lerp(acc, 0.24);
      tipColor.offsetHSL(0.015, 0.08, Math.min(0.16, 0.78 - hsl.l));
    }

    const darkInk = new THREE.Color(baseHex);
    darkInk.setHSL(hsl.h, Math.min(0.85, hsl.s * 1.15), Math.max(0.05, hsl.l * 0.36));
    const midShade = new THREE.Color(baseHex);
    midShade.setHSL(hsl.h, Math.min(0.82, hsl.s * 1.08), Math.max(0.08, hsl.l * 0.68));
    const highlightRibbon = new THREE.Color(baseHex);
    highlightRibbon.setHSL(
      isFemale ? (hsl.h + 0.97) % 1 : (hsl.h + 0.02) % 1,
      Math.min(0.88, Math.max(0.25, hsl.s * 0.9)),
      Math.min(0.86, hsl.l + 0.32)
    );

    // 1. Vertical root-to-tip ombre gradient (v=1 top = root, v=0 bottom = luminous tip)
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, `#${midShade.getHexString()}`);
    grad.addColorStop(0.24, baseHex);
    grad.addColorStop(0.7, baseHex);
    grad.addColorStop(1, `#${tipColor.getHexString()}`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // 2. Layered vertical painted hair clumping bands for silky anime volume
    for (let i = 0; i < 20; i++) {
      const x = (i / 20) * size;
      const wBand = size / 20;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.085)' : 'rgba(12,8,24,0.13)';
      ctx.fillRect(x, 0, wBand * 0.56, size);
    }

    // 3. Hand-inked fine anime hair strand contour lines (Raiden & Zhongli Hair UV style)
    ctx.strokeStyle = `#${darkInk.getHexString()}`;
    ctx.lineCap = 'round';
    for (let i = 0; i < 28; i++) {
      const baseX = (i / 28) * size + ((i * 7) % 5) - 2;
      const sway = Math.sin(i * 1.65) * 4.5;
      ctx.lineWidth = i % 3 === 0 ? 2.1 : 1.1;
      ctx.globalAlpha = i % 3 === 0 ? 0.68 : 0.36;
      ctx.beginPath();
      ctx.moveTo(baseX, 0);
      ctx.bezierCurveTo(
        baseX + sway,
        size * 0.33,
        baseX - sway * 0.75,
        size * 0.68,
        baseX + sway * 0.25,
        size
      );
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // 4. Stylized curved glossy crescent highlight streaks + fine secondary glint along strands
    ctx.strokeStyle = `#${highlightRibbon.getHexString()}`;
    ctx.lineCap = 'round';
    for (let i = 0; i < 12; i++) {
      const hx = ((i + 0.5) / 12) * size;
      const hy = size * (0.24 + ((i * 3) % 4) * 0.048);
      ctx.lineWidth = i % 2 === 0 ? 3.8 : 2.1;
      ctx.globalAlpha = i % 2 === 0 ? 0.58 : 0.36;
      ctx.beginPath();
      ctx.moveTo(hx - 2, hy);
      ctx.quadraticCurveTo(hx + 3.5, hy + size * 0.13, hx - 1, hy + size * 0.26);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = Math.max(1, Math.min(8, maxAnisotropy));
  tex.needsUpdate = true;

  if (hairTextureCache.size >= 48) {
    const oldestKey = hairTextureCache.keys().next().value;
    if (oldestKey) {
      hairTextureCache.get(oldestKey)?.dispose();
      hairTextureCache.delete(oldestKey);
    }
  }
  hairTextureCache.set(key, tex);
  return tex;
}

/**
 * Generates procedural cel-shaded material overlay textures (albedo + optional emissive map)
 * combining Modular Equipment MaterialFinishType (metallic, fabric, leather, matte, glossy, emissive),
 * GearMaterialTier (iron, chakra_infused, beast_hide), and Reference-Art Garment/Weapon Patterns
 * (kimono_brocade, tailcoat_dragon, obi_sayagata, weapon_energy, weapon_geo) with hand-inked seams.
 */
function getOrCreateOverlayTextures(
  baseHex: string,
  accentHex: string,
  finish: MaterialFinishType,
  tier: GearMaterialTier | undefined,
  pattern: GarmentPatternStyle,
  repeat: [number, number],
  maxAnisotropy: number
): CachedOverlayTextures {
  const key = `${baseHex}|${accentHex}|${finish}|${tier ?? 'none'}|${pattern}|${repeat[0]}x${repeat[1]}`;
  const existing = overlayTextureCache.get(key);
  if (existing) return existing;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const needsEmissive =
    finish === 'emissive' ||
    tier === 'chakra_infused' ||
    pattern === 'weapon_energy' ||
    pattern === 'weapon_geo';
  const emCanvas = needsEmissive ? document.createElement('canvas') : null;
  if (emCanvas) {
    emCanvas.width = size;
    emCanvas.height = size;
  }
  const emCtx = emCanvas?.getContext('2d') ?? null;

  if (ctx) {
    const baseRgb = parseRgb(baseHex);
    const accRgb = parseRgb(accentHex);

    // 1. Base cel fill
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, size, size);

    if (emCtx) {
      emCtx.fillStyle = '#000000';
      emCtx.fillRect(0, 0, size, size);
    }

    // 2. MaterialFinishType surface overlay layer
    if (finish === 'fabric') {
      // Silky woven kimono / tailored coat diagonal twill
      ctx.strokeStyle = adjustRgb(baseRgb, 18, 0.22);
      ctx.lineWidth = 1.4;
      for (let i = -size; i < size * 2; i += 10) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + size, size);
        ctx.stroke();
      }
      ctx.strokeStyle = adjustRgb(baseRgb, -22, 0.2);
      for (let i = -size; i < size * 2; i += 14) {
        ctx.beginPath();
        ctx.moveTo(i + size, 0);
        ctx.lineTo(i, size);
        ctx.stroke();
      }
      const silk = ctx.createLinearGradient(0, 0, size, size);
      silk.addColorStop(0, 'rgba(255,255,255,0)');
      silk.addColorStop(0.46, 'rgba(255,255,255,0.1)');
      silk.addColorStop(0.56, 'rgba(255,255,255,0)');
      ctx.fillStyle = silk;
      ctx.fillRect(0, 0, size, size);
    } else if (finish === 'leather') {
      for (let y = 8; y < size; y += 22) {
        for (let x = 8; x < size; x += 22) {
          const jitter = ((x * 13 + y * 7) % 11) - 5;
          ctx.fillStyle =
            (x + y) % 44 === 0
              ? adjustRgb(baseRgb, 16, 0.16)
              : adjustRgb(baseRgb, -20, 0.18);
          ctx.beginPath();
          ctx.ellipse(x + jitter, y, 8, 5, 0.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.strokeStyle = adjustRgb(accRgb, 25, 0.55);
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.moveTo(0, size * 0.25);
      ctx.lineTo(size, size * 0.25);
      ctx.moveTo(0, size * 0.75);
      ctx.lineTo(size, size * 0.75);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (finish === 'matte') {
      ctx.fillStyle = 'rgba(10, 12, 22, 0.12)';
      ctx.fillRect(0, 0, size, size);
      ctx.strokeStyle = adjustRgb(baseRgb, -18, 0.22);
      ctx.lineWidth = 1;
      for (let y = 0; y < size; y += 16) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(size, y);
        ctx.stroke();
      }
    } else if (finish === 'metallic') {
      const steelGrad = ctx.createLinearGradient(0, 0, size, size);
      steelGrad.addColorStop(0, adjustRgb(baseRgb, -26, 0.35));
      steelGrad.addColorStop(0.32, 'rgba(255,255,255,0.22)');
      steelGrad.addColorStop(0.37, 'rgba(255,255,255,0.44)');
      steelGrad.addColorStop(0.41, 'rgba(255,255,255,0.04)');
      steelGrad.addColorStop(0.76, adjustRgb(baseRgb, -18, 0.25));
      steelGrad.addColorStop(0.84, 'rgba(255,255,255,0.26)');
      steelGrad.addColorStop(1, adjustRgb(baseRgb, -24, 0.3));
      ctx.fillStyle = steelGrad;
      ctx.fillRect(0, 0, size, size);

      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1;
      for (let i = -size; i < size * 2; i += 8) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + size * 0.7, size);
        ctx.stroke();
      }
    } else if (finish === 'glossy') {
      const gloss = ctx.createLinearGradient(0, 0, size * 0.9, size);
      gloss.addColorStop(0, adjustRgb(baseRgb, -16, 0.2));
      gloss.addColorStop(0.44, 'rgba(255,255,255,0)');
      gloss.addColorStop(0.48, 'rgba(255,255,255,0.48)');
      gloss.addColorStop(0.55, 'rgba(255,255,255,0.48)');
      gloss.addColorStop(0.58, 'rgba(255,255,255,0)');
      gloss.addColorStop(1, adjustRgb(baseRgb, -20, 0.22));
      ctx.fillStyle = gloss;
      ctx.fillRect(0, 0, size, size);
    } else if (finish === 'emissive') {
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 3;
      for (let i = 0; i < size; i += 64) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + 32, size * 0.5);
        ctx.lineTo(i, size);
        ctx.stroke();
      }
      if (emCtx) {
        emCtx.strokeStyle = accentHex;
        emCtx.lineWidth = 4;
        for (let i = 0; i < size; i += 64) {
          emCtx.beginPath();
          emCtx.moveTo(i, 0);
          emCtx.lineTo(i + 32, size * 0.5);
          emCtx.lineTo(i, size);
          emCtx.stroke();
        }
      }
    }

    // 3. Reference-Art Garment & Weapon Brocade / Inked-Seam Overlays
    if (pattern === 'kimono_brocade') {
      // Inspired by Raiden Shogun Outfit UV: luminous silk ombre + flowing cloud waves + 4-petal blossoms + gold brocade hem
      const kimGrad = ctx.createLinearGradient(0, 0, 0, size);
      kimGrad.addColorStop(0, adjustRgb(baseRgb, -26, 0.42));
      kimGrad.addColorStop(0.52, 'rgba(255,255,255,0.08)');
      kimGrad.addColorStop(1, adjustRgb(accRgb, 48, 0.44));
      ctx.fillStyle = kimGrad;
      ctx.fillRect(0, 0, size, size);

      // Crisp swirling silk cloud/wave ribbons with gold thread highlight
      ctx.strokeStyle = adjustRgb(accRgb, 72, 0.48);
      ctx.lineWidth = 2.6;
      for (let row = 0; row < 3; row++) {
        const y0 = 42 + row * 82;
        ctx.beginPath();
        ctx.moveTo(0, y0);
        ctx.bezierCurveTo(size * 0.33, y0 - 24, size * 0.66, y0 + 24, size, y0);
        ctx.stroke();
      }

      // Delicate 4-petal sakura/inazuma blossoms with luminous gold cores
      const blossoms = [
        [52, 64, 12],
        [188, 96, 14],
        [108, 186, 11],
        [214, 212, 13],
      ];
      for (const [bx, by, br] of blossoms) {
        ctx.fillStyle = adjustRgb(accRgb, 82, 0.56);
        for (let p = 0; p < 4; p++) {
          const ang = (p * Math.PI) / 2 + 0.4;
          ctx.beginPath();
          ctx.ellipse(
            bx + Math.cos(ang) * br * 0.62,
            by + Math.sin(ang) * br * 0.62,
            br * 0.58,
            br * 0.34,
            ang,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
        ctx.fillStyle = 'rgba(254, 240, 138, 0.88)';
        ctx.beginPath();
        ctx.arc(bx, by, 3.0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Crisp HoYoverse hand-inked internal seam + metallic gold scalloped hem border
      ctx.strokeStyle = adjustRgb(baseRgb, -82, 0.72);
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, size - 16);
      ctx.lineTo(size, size - 16);
      ctx.moveTo(size * 0.5, 0);
      ctx.lineTo(size * 0.5, size);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
      ctx.lineWidth = 2.4;
      for (let sx = 0; sx < size; sx += 24) {
        ctx.beginPath();
        ctx.arc(sx + 12, size - 10, 10, Math.PI, 0);
        ctx.stroke();
      }
    } else if (pattern === 'tailcoat_dragon') {
      // Inspired by Zhongli Tailcoat Sheet: tailored satin + crisp gold diamond piping + embossed dragon-scale brocade
      const coatGrad = ctx.createLinearGradient(0, 0, 0, size);
      coatGrad.addColorStop(0, adjustRgb(baseRgb, -20, 0.3));
      coatGrad.addColorStop(0.68, 'rgba(255,255,255,0.05)');
      coatGrad.addColorStop(1, adjustRgb(accRgb, 28, 0.42));
      ctx.fillStyle = coatGrad;
      ctx.fillRect(0, 0, size, size);

      // Sharp golden dragon-scale brocade rows along lower half
      ctx.strokeStyle = adjustRgb(accRgb, 52, 0.54);
      ctx.lineWidth = 1.9;
      for (let r = 0; r < 4; r++) {
        const y = size * 0.58 + r * 24;
        const off = r % 2 === 0 ? 0 : 16;
        for (let x = -16; x <= size + 16; x += 32) {
          ctx.beginPath();
          ctx.arc(x + off, y, 16, 0.1 * Math.PI, 0.9 * Math.PI);
          ctx.stroke();
        }
      }

      // Vertical tailored diamond piping seam + dark hand-inked lapel contour
      ctx.strokeStyle = adjustRgb(baseRgb, -85, 0.78);
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(size * 0.5, 0);
      ctx.lineTo(size * 0.5, size);
      ctx.stroke();

      ctx.strokeStyle = adjustRgb(accRgb, 64, 0.9);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(size * 0.48, 0);
      ctx.lineTo(size * 0.48, size);
      ctx.stroke();

      // Interlocking geometric diamond embroidery along the vertical seam
      for (let dy = 24; dy < size; dy += 48) {
        ctx.strokeStyle = adjustRgb(accRgb, 72, 0.92);
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(size * 0.5, dy - 11);
        ctx.lineTo(size * 0.5 + 9, dy);
        ctx.lineTo(size * 0.5, dy + 11);
        ctx.lineTo(size * 0.5 - 9, dy);
        ctx.closePath();
        ctx.stroke();
      }
    } else if (pattern === 'obi_sayagata') {
      // Inspired by Raiden Obi UV: crisp sayagata geometric jacquard + braided silk cord trim + gold weave
      ctx.strokeStyle = adjustRgb(accRgb, 58, 0.46);
      ctx.lineWidth = 2.0;
      const step = 32;
      for (let y = 0; y < size; y += step) {
        for (let x = 0; x < size; x += step) {
          ctx.beginPath();
          ctx.moveTo(x + 4, y + 16);
          ctx.lineTo(x + 16, y + 4);
          ctx.lineTo(x + 28, y + 16);
          ctx.lineTo(x + 16, y + 28);
          ctx.closePath();
          ctx.stroke();
        }
      }
      // Horizontal braided silk cord band with hand-inked borders
      ctx.fillStyle = adjustRgb(baseRgb, -48, 0.82);
      ctx.fillRect(0, size * 0.42, size, size * 0.16);
      ctx.strokeStyle = adjustRgb(accRgb, 68, 0.94);
      ctx.lineWidth = 2.6;
      for (let x = -16; x < size + 16; x += 14) {
        ctx.beginPath();
        ctx.moveTo(x, size * 0.43);
        ctx.lineTo(x + 10, size * 0.57);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(15, 12, 28, 0.82)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, size * 0.42);
      ctx.lineTo(size, size * 0.42);
      ctx.moveTo(0, size * 0.58);
      ctx.lineTo(size, size * 0.58);
      ctx.stroke();
    } else if (pattern === 'weapon_energy') {
      // Inspired by Raiden Musou no Hitotachi Blade UV: dark fuller -> luminous white/accent plasma edge!
      const bladeGrad = ctx.createLinearGradient(0, 0, size, 0);
      bladeGrad.addColorStop(0, adjustRgb(baseRgb, -45, 0.9));
      bladeGrad.addColorStop(0.45, baseHex);
      bladeGrad.addColorStop(0.72, accentHex);
      bladeGrad.addColorStop(0.92, '#FFFFFF');
      bladeGrad.addColorStop(1, '#FFFFFF');
      ctx.fillStyle = bladeGrad;
      ctx.fillRect(0, 0, size, size);

      // Sharp stylized plasma lightning streaks along the cutting edge
      const drawPlasma = (target: CanvasRenderingContext2D, alpha: number) => {
        target.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
        target.lineWidth = 4;
        target.beginPath();
        target.moveTo(size * 0.76, 0);
        target.lineTo(size * 0.86, size * 0.25);
        target.lineTo(size * 0.72, size * 0.52);
        target.lineTo(size * 0.88, size * 0.78);
        target.lineTo(size * 0.78, size);
        target.stroke();
      };
      drawPlasma(ctx, 0.85);
      if (emCtx) {
        const emGrad = emCtx.createLinearGradient(0, 0, size, 0);
        emGrad.addColorStop(0, '#000000');
        emGrad.addColorStop(0.55, '#000000');
        emGrad.addColorStop(0.82, accentHex);
        emGrad.addColorStop(1, '#FFFFFF');
        emCtx.fillStyle = emGrad;
        emCtx.fillRect(0, 0, size, size);
        drawPlasma(emCtx, 1.0);
      }
    } else if (pattern === 'weapon_geo') {
      // Inspired by Zhongli Vortex Vanquisher: obsidian-bronze core + glowing amber-gold diamond inlays!
      const geoGrad = ctx.createLinearGradient(0, 0, size, size);
      geoGrad.addColorStop(0, adjustRgb(baseRgb, -52, 0.95));
      geoGrad.addColorStop(0.5, baseHex);
      geoGrad.addColorStop(1, adjustRgb(accRgb, 35, 0.95));
      ctx.fillStyle = geoGrad;
      ctx.fillRect(0, 0, size, size);

      const drawGeoDiamonds = (target: CanvasRenderingContext2D, bright: boolean) => {
        target.strokeStyle = bright ? '#FEF08A' : accentHex;
        target.fillStyle = bright ? '#FFFBEB' : '#FDE047';
        target.lineWidth = 3.5;
        for (let y = 32; y < size; y += 64) {
          target.beginPath();
          target.moveTo(size * 0.5, y - 20);
          target.lineTo(size * 0.5 + 16, y);
          target.lineTo(size * 0.5, y + 20);
          target.lineTo(size * 0.5 - 16, y);
          target.closePath();
          target.fill();
          target.stroke();
        }
      };
      drawGeoDiamonds(ctx, false);
      if (emCtx) {
        drawGeoDiamonds(emCtx, true);
      }
    }

    // 4. GearMaterialTier craft overlay layer (Iron / Chakra-Infused / Beast-Hide)
    if (tier === 'iron') {
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.58)';
      ctx.lineWidth = 3;
      ctx.strokeRect(4, 4, size - 8, size * 0.5 - 6);
      ctx.strokeRect(4, size * 0.5 + 2, size - 8, size * 0.5 - 6);

      ctx.strokeStyle = 'rgba(241, 245, 249, 0.36)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(7, 7);
      ctx.lineTo(size - 7, 7);
      ctx.moveTo(7, size * 0.5 + 5);
      ctx.lineTo(size - 7, size * 0.5 + 5);
      ctx.stroke();

      const rivetCoords = [
        [18, 18],
        [size - 18, 18],
        [18, size * 0.5 - 14],
        [size - 18, size * 0.5 - 14],
        [18, size * 0.5 + 18],
        [size - 18, size * 0.5 + 18],
        [18, size - 18],
        [size - 18, size - 18],
      ];
      for (const [rx, ry] of rivetCoords) {
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.arc(rx + 1.5, ry + 1.5, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#CBD5E1';
        ctx.beginPath();
        ctx.arc(rx, ry, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (tier === 'chakra_infused') {
      const drawChakraCircuits = (target: CanvasRenderingContext2D, glowWidth: number) => {
        target.strokeStyle = accentHex;
        target.lineWidth = glowWidth;
        target.beginPath();
        target.moveTo(0, size * 0.25);
        target.lineTo(size * 0.35, size * 0.25);
        target.lineTo(size * 0.5, size * 0.5);
        target.lineTo(size * 0.85, size * 0.5);
        target.lineTo(size, size * 0.25);

        target.moveTo(0, size * 0.75);
        target.lineTo(size * 0.25, size * 0.75);
        target.lineTo(size * 0.5, size * 0.5);
        target.lineTo(size * 0.65, size * 0.75);
        target.lineTo(size, size * 0.75);
        target.stroke();

        target.fillStyle = '#FFFFFF';
        target.strokeStyle = accentHex;
        target.lineWidth = glowWidth * 0.9;
        target.beginPath();
        target.moveTo(size * 0.5, size * 0.5 - 18);
        target.lineTo(size * 0.5 + 16, size * 0.5);
        target.lineTo(size * 0.5, size * 0.5 + 18);
        target.lineTo(size * 0.5 - 16, size * 0.5);
        target.closePath();
        target.fill();
        target.stroke();
      };

      drawChakraCircuits(ctx, 3.2);
      if (emCtx) {
        drawChakraCircuits(emCtx, 4.5);
      }
    } else if (tier === 'beast_hide') {
      const rows = 6;
      const cols = 5;
      const cellW = size / cols;
      const cellH = size / rows;
      for (let r = 0; r <= rows; r++) {
        const offsetX = r % 2 === 0 ? 0 : cellW * 0.5;
        for (let c = -1; c <= cols; c++) {
          const sx = c * cellW + offsetX;
          const sy = r * cellH;
          ctx.fillStyle =
            (r + c) % 2 === 0
              ? adjustRgb(baseRgb, 14, 0.38)
              : adjustRgb(baseRgb, -24, 0.42);
          ctx.strokeStyle = 'rgba(20, 14, 10, 0.56)';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(sx, sy, cellW * 0.56, 0.1 * Math.PI, 0.9 * Math.PI);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.strokeStyle = adjustRgb(accRgb, 30, 0.28);
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(sx, sy + 2, cellW * 0.36, 0.2 * Math.PI, 0.8 * Math.PI);
          ctx.stroke();
        }
      }
    }
  }

  const albedoMap = new THREE.CanvasTexture(canvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.wrapS = THREE.RepeatWrapping;
  albedoMap.wrapT = THREE.RepeatWrapping;
  albedoMap.repeat.set(repeat[0], repeat[1]);
  albedoMap.anisotropy = Math.max(1, Math.min(8, maxAnisotropy));
  albedoMap.needsUpdate = true;

  let emissiveMap: THREE.CanvasTexture | null = null;
  if (emCanvas) {
    emissiveMap = new THREE.CanvasTexture(emCanvas);
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
    emissiveMap.wrapS = THREE.RepeatWrapping;
    emissiveMap.wrapT = THREE.RepeatWrapping;
    emissiveMap.repeat.set(repeat[0], repeat[1]);
    emissiveMap.anisotropy = Math.max(1, Math.min(8, maxAnisotropy));
    emissiveMap.needsUpdate = true;
  }

  if (overlayTextureCache.size >= MAX_OVERLAY_CACHE) {
    const oldestKey = overlayTextureCache.keys().next().value;
    if (oldestKey) {
      const old = overlayTextureCache.get(oldestKey);
      old?.albedoMap.dispose();
      old?.emissiveMap?.dispose();
      overlayTextureCache.delete(oldestKey);
    }
  }

  const entry: CachedOverlayTextures = { albedoMap, emissiveMap };
  overlayTextureCache.set(key, entry);
  return entry;
}

/**
 * Enhances Three.js MeshToonMaterial with Skowt.cc / HoYoverse NPR Shader:
 * - 2D Chromatic Shadow Ramp LUT (warm subsurface peach-coral skin shadow, cool indigo cloth shadow)
 * - Optional Hair Angel Ring stylized view-angle halo highlight band
 * - Stepped view-space Fresnel rim light + material-calibrated cel specular
 */
function applyNprCelShader(
  mat: THREE.MeshToonMaterial,
  opts: {
    rampCategory: NprRampCategory;
    isHair: boolean;
    rimColorHex: string | number;
    rimStrength: number;
    specStrength: number;
    specThreshold: number;
    specColorHex: string | number;
    angelRingColorHex?: string | number;
  }
): void {
  const rimCol = new THREE.Color(opts.rimColorHex);
  const specCol = new THREE.Color(opts.specColorHex);
  const angelCol = new THREE.Color(opts.angelRingColorHex ?? '#F5F3FF');
  const rampLut = getChromaticRampLut();
  const rampRowV = (RAMP_ROW_INDEX[opts.rampCategory] + 0.5) / 6.0;

  mat.customProgramCacheKey = () =>
    opts.isHair ? 'shinobi_hair_angel_v1' : 'shinobi_cel_npr_v2';

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uRampMap = { value: rampLut };
    shader.uniforms.uRampRow = { value: rampRowV };
    shader.uniforms.uCelRimColor = { value: rimCol };
    shader.uniforms.uCelRimStrength = { value: opts.rimStrength };
    shader.uniforms.uCelSpecColor = { value: specCol };
    shader.uniforms.uCelSpecStrength = { value: opts.specStrength };
    shader.uniforms.uCelSpecThreshold = { value: opts.specThreshold };
    shader.uniforms.uAngelColor = { value: angelCol };
    shader.uniforms.uEnableAngelRing = { value: opts.isHair ? 1.0 : 0.0 };

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <common>',
      `
      #include <common>
      uniform sampler2D uRampMap;
      uniform float uRampRow;
      uniform vec3 uCelRimColor;
      uniform float uCelRimStrength;
      uniform vec3 uCelSpecColor;
      uniform float uCelSpecStrength;
      uniform float uCelSpecThreshold;
      uniform vec3 uAngelColor;
      uniform float uEnableAngelRing;
      `
    );

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 celViewDir = normalize(vViewPosition);
      vec3 celNormal = normalize(normal);
      #if NUM_DIR_LIGHTS > 0
        vec3 celKeyDir = normalize(directionalLights[0].direction);
      #else
        vec3 celKeyDir = normalize(vec3(0.36, 0.68, 0.64));
      #endif

      // 1. Chromatic 2D Shadow Ramp modulation (warm coral skin edge / cool indigo fabric shadow)
      float celHalfLambert = clamp(dot(celNormal, celKeyDir) * 0.5 + 0.5, 0.02, 0.98);
      vec3 chromaRamp = texture2D(uRampMap, vec2(celHalfLambert, uRampRow)).rgb;
      vec3 baseLitTarget = diffuseColor.rgb * chromaRamp * 1.11 + totalEmissiveRadiance;
      outgoingLight = mix(outgoingLight, baseLitTarget, 0.72);

      // 2. Crisp dual-band Genshin view-space Fresnel rim + stepped cel specular highlight
      float celNdotV = clamp(dot(celNormal, celViewDir), 0.0, 1.0);
      float rimEdge = smoothstep(0.54, 0.7, 1.0 - celNdotV);
      float rimSharp = smoothstep(0.72, 0.84, 1.0 - celNdotV);
      float rimKeyBias = smoothstep(-0.22, 0.55, dot(celNormal, celKeyDir)) * 0.62 + 0.38;
      float celRim = (rimEdge * 0.65 + rimSharp * 0.55) * uCelRimStrength;

      vec3 celHalfDir = normalize(celKeyDir + celViewDir);
      float celSpecDot = max(dot(celNormal, celHalfDir), 0.0);
      float celSpecBand = smoothstep(uCelSpecThreshold, uCelSpecThreshold + 0.026, celSpecDot) * uCelSpecStrength;

      outgoingLight += uCelRimColor * (celRim * rimKeyBias) + uCelSpecColor * celSpecBand;

      // 3. HoYoverse Hair Angel Ring stylized glossy halo ribbon (primary + delicate twin gleam)
      if (uEnableAngelRing > 0.5) {
        vec3 angelHalf = normalize(celViewDir + vec3(0.0, 0.4, 0.28));
        float angelPitch = dot(celNormal, angelHalf);
        float strandWave = 0.0;
        #ifdef USE_MAP
          strandWave = sin(vMapUv.x * 37.699) * 0.024 + sin(vMapUv.x * 75.398) * 0.012;
        #endif
        float ringCenter = 0.82 + strandWave;
        float angelMain = (1.0 - smoothstep(0.016, 0.062, abs(angelPitch - ringCenter)));
        float angelSub = (1.0 - smoothstep(0.01, 0.036, abs(angelPitch - (ringCenter - 0.11)))) * 0.45;
        float angelLit = smoothstep(0.22, 0.62, celHalfLambert);
        outgoingLight += uAngelColor * (angelMain + angelSub) * angelLit * 0.52;
      }

      #include <opaque_fragment>
      `
    );
  };
}

/**
 * Creates the dedicated HoYoverse-style Face SDF Material:
 * Uses our procedural 512x512 painted anime face albedo combined with a real-time
 * Signed Distance Field (SDF) shadow map controlled by the head bone's local light azimuth,
 * guaranteeing razor-clean anime facial shading with a warm peach-coral subsurface border
 * from every battle & studio camera angle.
 */
export function createFaceSdfMaterial(
  faceTexture: THREE.CanvasTexture,
  toonGradient: THREE.DataTexture,
  opts: {
    silhouetteMode?: boolean;
    hitFlash?: boolean;
    skeletonMode?: boolean;
  }
): FaceSdfMaterialResult {
  const lightAzimuthUniform = { value: 0.18 };
  const eyeShinePulseUniform = { value: 0.65 };
  const isSkeleton = Boolean(opts.skeletonMode);

  if (opts.silhouetteMode || opts.hitFlash) {
    return {
      material: new THREE.MeshBasicMaterial({
        color: opts.hitFlash ? 0xffffff : 0x111318,
        transparent: isSkeleton,
        opacity: isSkeleton ? 0.28 : 1,
      }),
      lightAzimuthUniform,
      eyeShinePulseUniform,
    };
  }

  const sdfTex = getFaceSdfTexture();
  const mat = new THREE.MeshToonMaterial({
    map: faceTexture,
    gradientMap: toonGradient,
    transparent: isSkeleton,
    opacity: isSkeleton ? 0.3 : 1,
  });

  mat.customProgramCacheKey = () => 'shinobi_face_sdf_v2';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uFaceSdfMap = { value: sdfTex };
    shader.uniforms.uFaceLightAzimuth = lightAzimuthUniform;
    shader.uniforms.uEyeShinePulse = eyeShinePulseUniform;

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <common>',
      `
      #include <common>
      uniform sampler2D uFaceSdfMap;
      uniform float uFaceLightAzimuth;
      uniform float uEyeShinePulse;
      `
    );

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      #ifdef USE_MAP
        // Mirror Face SDF horizontally based on whether Studio Key Light hits left or right cheek
        float azim = clamp(uFaceLightAzimuth, -1.0, 1.0);
        float absAzim = abs(azim);
        vec2 sdfUv = vec2(azim >= 0.0 ? vMapUv.x : (1.0 - vMapUv.x), vMapUv.y);
        float sdfVal = texture2D(uFaceSdfMap, sdfUv).r;

        // Clean frontal illumination when azim ~ 0; progressive artistic cheek shadow as light turns
        float threshold = absAzim * 0.72;
        float litMask = smoothstep(threshold - 0.045, threshold + 0.055, sdfVal);

        // Warm peach-coral subsurface edge right along the SDF shadow terminator
        float sssEdge = smoothstep(0.0, 0.14, litMask) * (1.0 - smoothstep(0.45, 0.98, litMask)) * smoothstep(0.06, 0.24, absAzim);

        vec3 faceShadowTint = vec3(0.87, 0.73, 0.72);
        vec3 faceLitTint = vec3(1.03, 1.01, 1.0);
        vec3 faceSssTint = vec3(0.08, 0.015, -0.01);

        // Genshin Eye-Zone Luminance Preservation & Wet Corneal Specular Boost:
        // Eyes sit symmetrically around UV (0.354, 0.490) and (0.646, 0.490) on the 512x512 face map.
        vec2 eyeDeltaL = (vMapUv - vec2(0.354, 0.49)) / vec2(0.088, 0.068);
        vec2 eyeDeltaR = (vMapUv - vec2(0.646, 0.49)) / vec2(0.088, 0.068);
        float eyeMask = clamp(
          max(1.0 - smoothstep(0.55, 1.08, length(eyeDeltaL)), 1.0 - smoothstep(0.55, 1.08, length(eyeDeltaR))),
          0.0,
          1.0
        );
        float pixLuma = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
        float catchlightMask = eyeMask * smoothstep(0.80, 0.96, pixLuma);
        float jewelIrisMask = eyeMask * (1.0 - smoothstep(0.74, 0.92, pixLuma)) * smoothstep(0.18, 0.48, pixLuma);

        // Prevent side-face SDF shadow from dulling eye catchlights & jewel iris glow
        float eyeLitMask = mix(litMask, 1.0, clamp(catchlightMask * 0.95 + jewelIrisMask * 0.48, 0.0, 1.0));
        vec3 sdfShaded = diffuseColor.rgb * mix(faceShadowTint, faceLitTint, eyeLitMask) + diffuseColor.rgb * faceSssTint * sssEdge * (1.0 - eyeMask * 0.85);

        // Subtle luminous anime Fresnel cheek rim light + living wet-cornea jewel sheen
        vec3 fViewDir = normalize(vViewPosition);
        vec3 fNormal = normalize(normal);
        float fRim = smoothstep(0.66, 0.84, 1.0 - clamp(dot(fNormal, fViewDir), 0.0, 1.0)) * 0.14;

        #if NUM_DIR_LIGHTS > 0
          vec3 eyeKeyDir = normalize(directionalLights[0].direction);
        #else
          vec3 eyeKeyDir = normalize(vec3(0.28, 0.62, 0.74));
        #endif
        vec3 eyeHalf = normalize(eyeKeyDir + fViewDir);
        float corneaSpec = pow(max(dot(fNormal, eyeHalf), 0.0), 26.0) * eyeMask * (0.14 + 0.12 * uEyeShinePulse);
        float catchlightBoost = catchlightMask * (0.12 + 0.14 * uEyeShinePulse);

        outgoingLight = sdfShaded + vec3(1.0, 0.95, 0.92) * fRim + vec3(0.98, 0.99, 1.0) * (corneaSpec + catchlightBoost);
      #endif
      #include <opaque_fragment>
      `
    );
  };

  return { material: mat, lightAzimuthUniform, eyeShinePulseUniform };
}

/**
 * Factory for Cel-Shaded 3D Character & Modular Equipment Material Overlays.
 * Supports all 6 MaterialFinishType finishes, all 3 GearMaterialTier craft overlays,
 * Reference-Art garment/weapon patterns, Hair Strand + Angel Ring shading,
 * Chromatic Shadow Ramps, RoomEnvironment metallic highlights, polygonOffset,
 * and silhouette/hitFlash/skeleton inspection modes.
 */
export function createCelMaterialOverlay(
  toonGradient: THREE.DataTexture,
  opts: CelMaterialOverlayOptions
): THREE.Material {
  const isSkeleton = Boolean(opts.skeletonMode);
  const side = opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide;
  const transparent = isSkeleton || (opts.opacity !== undefined && opts.opacity < 1);
  const opacity = isSkeleton ? 0.28 : opts.opacity ?? 1;

  if (opts.silhouetteMode || opts.hitFlash) {
    return new THREE.MeshBasicMaterial({
      color: opts.hitFlash ? 0xffffff : 0x111318,
      side,
      transparent,
      opacity,
    });
  }

  const finish: MaterialFinishType | undefined = opts.finish;
  const tier: GearMaterialTier | undefined = opts.tier;
  const pattern: GarmentPatternStyle = opts.pattern ?? 'none';
  const baseHex = hexToCss(opts.color);
  const accentHex = opts.accentColor || baseHex;
  const isHair = Boolean(opts.isHair);

  const finishSpec = finish ? MATERIAL_FINISH_SPECS[finish] : null;
  const effectiveFinish: MaterialFinishType =
    finish ?? (opts.metallic ? 'metallic' : 'fabric');

  const rampCategory: NprRampCategory =
    opts.rampCategory ??
    (isHair
      ? 'hair'
      : effectiveFinish === 'emissive' || tier === 'chakra_infused'
      ? 'emissive'
      : effectiveFinish === 'metallic' || opts.metallic
      ? 'metal'
      : effectiveFinish === 'leather'
      ? 'leather'
      : 'fabric');

  let albedoMap: THREE.CanvasTexture | null = null;
  let emissiveMap: THREE.CanvasTexture | null = null;

  if (isHair) {
    albedoMap = getOrCreateHairTexture(
      baseHex,
      accentHex,
      Boolean(opts.isFemaleHair),
      opts.maxAnisotropy ?? 4
    );
  } else if (finish || tier || pattern !== 'none') {
    const tex = getOrCreateOverlayTextures(
      baseHex,
      accentHex,
      effectiveFinish,
      tier,
      pattern,
      opts.textureRepeat ?? [2, 2],
      opts.maxAnisotropy ?? 4
    );
    albedoMap = tex.albedoMap;
    emissiveMap = tex.emissiveMap;
  }

  // Pure forged hardware (katana steel, gold ornaments, metallic finish plates without energy patterns)
  // uses PBR metallic reflections paired with procedural overlay textures so RoomEnvironment gleams crisply.
  const useMetallicPbr =
    !isHair &&
    pattern !== 'weapon_energy' &&
    (Boolean(opts.metallic && !finish && !tier) || effectiveFinish === 'metallic');

  if (useMetallicPbr) {
    const isGoldLike = /eab308|facc15|f59e0b|d97706|ca8a04/i.test(baseHex);
    const mat = new THREE.MeshStandardMaterial({
      color: albedoMap ? 0xffffff : opts.color,
      map: albedoMap,
      metalness: isGoldLike ? 0.88 : 0.8,
      roughness: isGoldLike ? 0.16 : 0.21,
      emissive:
        emissiveMap || opts.emissive
          ? new THREE.Color(opts.emissive ?? accentHex)
          : new THREE.Color(0x000000),
      emissiveMap,
      emissiveIntensity:
        opts.emissiveIntensity ??
        (emissiveMap ? 0.82 : 0),
      side,
      transparent,
      opacity,
      polygonOffset: Boolean(opts.polygonOffset),
      polygonOffsetFactor: opts.polygonOffset ? -1 : 0,
      polygonOffsetUnits: opts.polygonOffset ? -1 : 0,
    });
    return mat;
  }

  // Primary Skowt.cc / HoYoverse NPR Toon Material with Chromatic Ramp + Optional Hair Angel Ring
  const emissiveActive =
    Boolean(emissiveMap) ||
    Boolean(opts.emissive) ||
    effectiveFinish === 'emissive' ||
    tier === 'chakra_infused' ||
    pattern === 'weapon_energy' ||
    pattern === 'weapon_geo';

  const emissiveColor = opts.emissive
    ? new THREE.Color(opts.emissive)
    : emissiveActive
    ? new THREE.Color(accentHex)
    : new THREE.Color(0x000000);

  const emissiveIntensity =
    opts.emissiveIntensity ??
    (pattern === 'weapon_energy' || pattern === 'weapon_geo'
      ? 0.94
      : emissiveMap
      ? 0.88
      : effectiveFinish === 'emissive'
      ? 0.38
      : 0);

  const mat = new THREE.MeshToonMaterial({
    color: albedoMap ? 0xffffff : opts.color,
    map: albedoMap,
    gradientMap: toonGradient,
    emissive: emissiveColor,
    emissiveMap,
    emissiveIntensity,
    side,
    transparent,
    opacity,
    polygonOffset: Boolean(opts.polygonOffset),
    polygonOffsetFactor: opts.polygonOffset ? -1 : 0,
    polygonOffsetUnits: opts.polygonOffset ? -1 : 0,
  });

  const specStrength = isHair
    ? 0.18
    : rampCategory === 'skin'
    ? 0.06
    : finishSpec
    ? finishSpec.specularOpacity * (effectiveFinish === 'glossy' ? 0.64 : 0.42)
    : 0.16;
  const specThreshold =
    effectiveFinish === 'glossy'
      ? 0.94
      : effectiveFinish === 'leather'
      ? 0.895
      : 0.92;
  const rimStrength =
    opts.rimStrength ??
    (tier === 'chakra_infused' || effectiveFinish === 'emissive'
      ? 0.56
      : isHair
      ? 0.38
      : rampCategory === 'skin'
      ? 0.18
      : effectiveFinish === 'glossy'
      ? 0.36
      : effectiveFinish === 'matte'
      ? 0.14
      : 0.28);

  // Derive soft Angel Ring highlight color from hair base color (periwinkle/lilac for dark purple, warm cream-gold for brown/black)
  let angelColorHex = '#F5F3FF';
  if (isHair) {
    const hc = new THREE.Color(baseHex);
    const hsl = { h: 0, s: 0, l: 0 };
    hc.getHSL(hsl);
    hc.setHSL(
      hsl.h,
      Math.min(0.65, Math.max(0.25, hsl.s)),
      Math.min(0.92, Math.max(0.72, hsl.l + 0.45))
    );
    angelColorHex = `#${hc.getHexString()}`;
  }

  applyNprCelShader(mat, {
    rampCategory,
    isHair,
    rimColorHex:
      opts.rimColor ??
      (rampCategory === 'skin'
        ? '#FFF1EB'
        : tier === 'chakra_infused' || effectiveFinish === 'emissive'
        ? accentHex
        : finishSpec?.sheenColor ?? '#E0F2FE'),
    rimStrength,
    specStrength,
    specThreshold,
    specColorHex: finishSpec?.sheenColor ?? '#FFFFFF',
    angelRingColorHex: angelColorHex,
  });

  return mat;
}
