import * as THREE from 'three';
import { getReincarnationAura } from './reincarnationSystem';
import type { GearMaterialTier } from './gearVisualizer';
import type { MaterialFinishType } from './modularEquipmentSystem';
import {
  createCelMaterialOverlay,
  createFaceSdfMaterial,
  createTintedOutlineMaterial,
  type GarmentPatternStyle,
  type NprRampCategory,
} from './shinobi3dMaterials';
import {
  getShinobi3DMetrics,
  type Shinobi3DBones,
  type Shinobi3DEyeState,
  type Shinobi3DRigInstance,
  type Shinobi3DVisualSpec,
} from './shinobi3dTypes';
import type { ElementType, FaceAccessoryType, HeadgearType } from './types';
import type { AnimeExpression } from '../components/sprites/animeFaceSystem';

const INK_COLOR = 0x1b1d2e;
const _tmpHeadQuat = new THREE.Quaternion();
const _tmpHeadForward = new THREE.Vector3();
const _tmpHeadRight = new THREE.Vector3();

const ELEMENT_COLORS: Record<ElementType, { primary: string; bright: string; hex: number }> = {
  angin: { primary: '#10B981', bright: '#5EEAD4', hex: 0x34d399 },
  api: { primary: '#EA580C', bright: '#FDBA74', hex: 0xfb923c },
  petir: { primary: '#8B5CF6', bright: '#DDD6FE', hex: 0xa78bfa },
  air: { primary: '#0284C7', bright: '#7DD3FC', hex: 0x38bdf8 },
  tanah: { primary: '#D97706', bright: '#FDE68A', hex: 0xf59e0b },
};

interface LoftSlice {
  y: number;
  rx: number;
  rz: number;
  cx?: number;
  cz?: number;
  frontPeak?: number;
  backPinch?: number;
  pecSplit?: number;
}

/**
 * Smooth high-segment parametric anatomical lofter (32 radial segments for silky Genshin-style NPR silhouettes).
 */
function createLoftedGeometry(slices: LoftSlice[], radialSegs = 32): THREE.BufferGeometry {
  const ringCount = slices.length;
  const cols = radialSegs + 1;
  const descending = ringCount > 1 && slices[ringCount - 1].y < slices[0].y;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < ringCount; i++) {
    const s = slices[i];
    // Preserve v=1 at top/root and v=0 at bottom/tip regardless of slice traversal direction
    const v = descending
      ? 1 - i / Math.max(1, ringCount - 1)
      : i / Math.max(1, ringCount - 1);
    const cx = s.cx ?? 0;
    const cz = s.cz ?? 0;
    const fPeak = s.frontPeak ?? 0;
    const bPinch = s.backPinch ?? 0;
    const pecSplit = s.pecSplit ?? 0;

    for (let j = 0; j < cols; j++) {
      const u = j / radialSegs;
      const theta = u * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const x = cosT * s.rx;
      let z = sinT * s.rz;

      if (sinT > 0 && fPeak !== 0) {
        z += Math.pow(sinT, 1.75) * fPeak;
      }
      if (sinT < 0 && bPinch !== 0) {
        z -= Math.pow(-sinT, 1.75) * bPinch;
      }
      if (sinT > 0.2 && pecSplit !== 0) {
        const mound = Math.sin(Math.min(1, Math.abs(cosT) * 1.48) * Math.PI);
        z += mound * Math.pow(sinT, 1.35) * pecSplit;
      }

      positions.push(cx + x, s.y, cz + z);
      uvs.push(u, v);
    }
  }

  for (let i = 0; i < ringCount - 1; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * cols + j;
      const b = a + 1;
      const c = (i + 1) * cols + j;
      const d = c + 1;
      if (descending) {
        // Flip triangle winding for top-to-bottom slices (hair locks & ribbons) so normals always point OUTWARD
        indices.push(a, b, c);
        indices.push(b, d, c);
      } else {
        indices.push(a, c, b);
        indices.push(b, c, d);
      }
    }
  }

  const firstCenterIdx = positions.length / 3;
  positions.push(slices[0].cx ?? 0, slices[0].y, slices[0].cz ?? 0);
  uvs.push(0.5, descending ? 1 : 0);
  for (let j = 0; j < radialSegs; j++) {
    if (descending) {
      indices.push(firstCenterIdx, j + 1, j);
    } else {
      indices.push(firstCenterIdx, j, j + 1);
    }
  }

  const lastCenterIdx = positions.length / 3;
  const last = slices[ringCount - 1];
  const lastStart = (ringCount - 1) * cols;
  positions.push(last.cx ?? 0, last.y, last.cz ?? 0);
  uvs.push(0.5, descending ? 0 : 1);
  for (let j = 0; j < radialSegs; j++) {
    if (descending) {
      indices.push(lastCenterIdx, lastStart + j, lastStart + j + 1);
    } else {
      indices.push(lastCenterIdx, lastStart + j + 1, lastStart + j);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Curved tapered 3D anime hair strand/ribbon extending downward along -Y.
 */
function createCurvedHairLock(
  length: number,
  width: number,
  thickness: number,
  curveZ = 0.025,
  curveX = 0
): THREE.BufferGeometry {
  const steps = 8;
  const slices: LoftSlice[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const profile =
      t < 0.22 ? 0.66 + (t / 0.22) * 0.34 : Math.pow(1 - (t - 0.22) / 0.78, 0.85);
    const rx = Math.max(0.0018, width * 0.5 * profile);
    const rz = Math.max(0.0015, thickness * 0.5 * profile);
    const y = -t * length;
    const cz = Math.sin(t * Math.PI * 0.88) * curveZ;
    const cx = t * t * curveX;
    slices.push({ y, rx, rz, cx, cz });
  }
  return createLoftedGeometry(slices, 12);
}

/**
 * Smooth tapered flowing cloth panel (kimono skirt wraps, Zhongli-style tailored long coat-tails, obi sashes, capes).
 */
function createTaperedRibbonGeo(
  topW: number,
  botW: number,
  height: number,
  thick: number,
  curveZ = 0.022
): THREE.BufferGeometry {
  const steps = 7;
  const slices: LoftSlice[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const w = topW + (botW - topW) * t;
    const cz = Math.sin(t * Math.PI * 0.85) * curveZ;
    slices.push({ y: -t * height, rx: w * 0.5, rz: thick * 0.5, cz });
  }
  return createLoftedGeometry(slices, 14);
}

/**
 * Ergonomic Tall-Anime Footwear:
 * - Female: sleek slightly heeled kunoichi tabi sandal/boot (Raiden-archetype poised instep!)
 * - Male: sleek tailored tall warrior boot with tapered dress-boot toe (Zhongli-archetype!)
 */
function createShinobiBootGeo(isFemale: boolean): THREE.BufferGeometry {
  if (isFemale) {
    const w = 0.033;
    const len = 0.195;
    const geo = createLoftedGeometry(
      [
        { y: -len * 0.22, rx: w * 0.68, rz: 0.025, cz: 0.012 }, // Slim heel lift
        { y: 0.02, rx: w * 0.88, rz: 0.032, cz: 0.004 }, // Graceful high instep arch
        { y: len * 0.36, rx: w * 0.96, rz: 0.026, cz: -0.008 }, // Forefoot
        { y: len * 0.68, rx: w * 0.82, rz: 0.019, cz: -0.014 }, // Slim toe
        { y: len * 0.8, rx: w * 0.42, rz: 0.012, cz: -0.016 }, // Pointed elegant tip
      ],
      20
    );
    geo.rotateX(Math.PI / 2);
    geo.translate(0, -0.08, 0.024);
    return geo;
  }

  const w = 0.042;
  const len = 0.225;
  const geo = createLoftedGeometry(
    [
      { y: -len * 0.22, rx: w * 0.78, rz: 0.028, cz: 0.005 },
      { y: 0.0, rx: w * 0.92, rz: 0.034, cz: 0.007 },
      { y: len * 0.36, rx: w * 0.98, rz: 0.029, cz: 0.001 },
      { y: len * 0.68, rx: w * 0.82, rz: 0.021, cz: -0.007 },
      { y: len * 0.82, rx: w * 0.42, rz: 0.013, cz: -0.011 },
    ],
    20
  );
  geo.rotateX(Math.PI / 2);
  geo.translate(0, -0.068, 0.022);
  return geo;
}

/**
 * Refined Genshin-style Tall Anime 3D Head (40x32 segments):
 * - Female: delicate oval-V anime chin, gentle cheeks, crisp upturned anime nose
 * - Male: chiseled tall aristocratic jawline, defined nose bridge, poised profile
 */
function createAnimeHeadGeometry(isFemale: boolean): THREE.BufferGeometry {
  const segsU = 40;
  const segsV = 32;
  const geo = new THREE.SphereGeometry(1, segsU, segsV);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;

  const rx = isFemale ? 0.082 : 0.087;
  const ry = isFemale ? 0.112 : 0.118;
  const rz = isFemale ? 0.094 : 0.1;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    if (y < 0) {
      const low = Math.min(1, -y);
      // Signature delicate Genshin V-taper chin
      const jawTaper = isFemale
        ? 1 - 0.48 * Math.pow(low, 1.28)
        : 1 - 0.39 * Math.pow(low, 1.35);
      x *= jawTaper;

      if (z > 0) {
        z *= 1 - 0.14 * Math.pow(low, 1.55);
        z += 0.072 * Math.sin(low * Math.PI) * Math.max(0, 1 - Math.abs(x) * 1.45);
      } else {
        z *= 1 - 0.3 * Math.pow(low, 1.15);
      }
      if (z > 0.35 && low < 0.62) {
        z -= 0.026 * (1 - Math.abs(x));
      }
    } else if (z < 0) {
      z *= 1.07;
    }

    // Refined anime nose profile (delicate upturned tip on female, straight aristocratic ridge on male)
    if (z > 0.68 && y > -0.34 && y < 0.08 && Math.abs(x) < 0.16) {
      const noseX = Math.pow(Math.max(0, 1 - Math.abs(x) / 0.16), 1.55);
      const noseProfile =
        y > -0.22
          ? Math.max(0, 1 - Math.abs(y + 0.12) / 0.2)
          : Math.max(0, 1 - (-0.22 - y) / 0.12) * 0.72;
      z += (isFemale ? 0.105 : 0.13) * noseX * noseProfile;
    }

    if (z > 0.72 && y > -0.58 && y < -0.36 && Math.abs(x) < 0.24) {
      const lipX = Math.max(0, 1 - Math.abs(x) / 0.24);
      const lipY = Math.sin(((y + 0.58) / 0.22) * Math.PI);
      z += 0.028 * lipX * lipY;
    }

    pos.setXYZ(i, x * rx, y * ry, z * rz);

    if (z > 0.04) {
      const u = 0.5 + x * 0.53;
      const v = 0.5 + y * 0.53;
      uv.setXY(i, Math.max(0.01, Math.min(0.99, u)), Math.max(0.01, Math.min(0.99, v)));
    } else {
      uv.setXY(i, 0.04, 0.96);
    }
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Contoured Full-Coverage Genshin-Style Anime Hair Volume Dome (40x28):
 * Wraps seamlessly +1.2..1.7cm outside the exact cranium ellipsoid across crown, temples,
 * occiput, and nape while tucking cleanly behind the face window so ZERO bald skin can ever
 * poke through from front, 3/4 portrait, battle side-profile, or back angles.
 */
function createAnimeHairVolumeGeo(isFemale: boolean): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, 40, 28);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;

  const rx = isFemale ? 0.082 : 0.087;
  const ry = isFemale ? 0.112 : 0.118;
  const rz = isFemale ? 0.094 : 0.1;

  const smoothstep = (e0: number, e1: number, x: number): number => {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };
  const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i);
    const uy = pos.getY(i);
    const uz = pos.getZ(i);

    // Smooth face window cutout (leaves forehead below hairline, eyes, nose, cheeks & chin clear)
    const frontT = smoothstep(0.04, 0.24, uz);
    const belowHairline = 1 - smoothstep(0.36, 0.56, uy);
    const faceHalfW = 0.78 - smoothstep(0.08, 0.5, uy) * 0.12;
    const insideCheeks = 1 - smoothstep(faceHalfW - 0.14, faceHalfW + 0.08, Math.abs(ux));
    const faceMask = frontT * belowHairline * insideCheeks;

    // Tuck under front jaw & throat while keeping full nape coverage behind the ears
    const frontJawTuck = smoothstep(-0.34, -0.58, uy) * smoothstep(-0.28, 0.05, uz);
    const deepBottomTuck = smoothstep(-0.74, -0.92, uy);
    const tuck = Math.max(faceMask, frontJawTuck, deepBottomTuck);

    // Outer hair silhouette scales (generous crown lift + sleek temple/occiput wrap)
    let sx = isFemale ? 1.16 : 1.15;
    let sy = isFemale ? 1.14 : 1.145;
    let sz = uz < 0 ? 1.23 : 1.13;

    // Subtle tapered hug toward the back nape so hair frames the neck neatly
    if (uz < -0.15 && uy < -0.18) {
      const nape = smoothstep(-0.18, -0.72, uy);
      sx *= 1 - 0.14 * nape;
      sz *= 1 - 0.15 * nape;
    }

    // Gentle anime crown peak softness
    const crownLift = uy > 0.55 ? (uy - 0.55) * 0.008 : 0;

    const finalSx = lerp(sx, 0.79, tuck);
    const finalSy = lerp(sy, 0.81, tuck);
    const finalSz = lerp(sz, 0.79, tuck);

    pos.setXYZ(
      i,
      ux * rx * finalSx,
      uy * ry * finalSy + crownLift * (1 - tuck),
      uz * rz * finalSz
    );

    // Wrap strand UV cleanly around head (3x horizontal repeat for crisp painted hair strands)
    const uCoord = (Math.atan2(ux, uz) / (Math.PI * 2) + 0.5) * 3.0;
    const vCoord = Math.max(0.05, Math.min(0.98, 0.14 + (uy + 1) * 0.43));
    uv.setXY(i, uCoord, vCoord);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a fine, crisp inverted-hull anime ink outline shell pushed smoothly along normals.
 */
function createOutlineGeometry(source: THREE.BufferGeometry, thickness: number): THREE.BufferGeometry {
  const clone = source.clone();
  clone.computeVertexNormals();
  const pos = clone.attributes.position as THREE.BufferAttribute;
  const norm = clone.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    pos.setXYZ(
      i,
      pos.getX(i) + norm.getX(i) * thickness,
      pos.getY(i) + norm.getY(i) * thickness,
      pos.getZ(i) + norm.getZ(i) * thickness
    );
  }
  pos.needsUpdate = true;
  return clone;
}

interface EyePaletteCache {
  irisHex: string;
  brightHex: string;
  deepHex: string;
  causticHex: string;
  haloRgba: string;
}

const DEFAULT_EYE_STATE: Shinobi3DEyeState = {
  blinkAmount: 0,
  gazeX: 0,
  gazeY: 0,
  pupilDilation: 1,
  shineShiftX: 0.12,
  shineShiftY: -0.06,
  shinePulse: 0.72,
  shineJitterX: 0,
  shineJitterY: 0,
};

function buildEyePaletteCache(spec: Shinobi3DVisualSpec): EyePaletteCache {
  const isFemale = spec.appearance.gender === 'wanita';
  const defaultEye = isFemale
    ? spec.element
      ? ELEMENT_COLORS[spec.element].primary
      : '#7C3AED'
    : spec.element
    ? ELEMENT_COLORS[spec.element].primary
    : '#D97706';
  const irisHex = spec.appearance.eyeColor || defaultEye;
  const base = new THREE.Color(irisHex);
  const bright = base.clone().offsetHSL(0.02, 0.14, 0.28);
  const deep = base.clone().offsetHSL(-0.015, 0.16, -0.23);
  const caustic = base.clone().offsetHSL(0.035, 0.18, 0.36);
  const r = Math.round(bright.r * 255);
  const g = Math.round(bright.g * 255);
  const b = Math.round(bright.b * 255);
  return {
    irisHex,
    brightHex: `#${bright.getHexString()}`,
    deepHex: `#${deep.getHexString()}`,
    causticHex: `#${caustic.getHexString()}`,
    haloRgba: `rgba(${r}, ${g}, ${b}, 0.62)`,
  };
}

function drawFourPointStarGlint(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rotRad: number,
  alpha: number
): void {
  if (radius < 0.8 || alpha <= 0.02) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotRad);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  const inner = radius * 0.28;
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? radius : inner;
    const ang = (i * Math.PI) / 4;
    const px = Math.cos(ang) * r;
    const py = Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * High-Res 512x512 Genshin-Style Luminous Anime Face Texture:
 * 3-depth optical parallax pupil movement (iris -> concave pupil -> floating corneal catchlights),
 * light-refractive lower jewel crescent caustics, twinkling 4-point star glint, watery lower tear-line
 * sheen, tapered colored lash tips, all 16 gender-specific face styles (P1-P8, W1-W8), live blinking & expressions.
 */
function drawAnimeFaceCanvas(
  canvas: HTMLCanvasElement,
  spec: Shinobi3DVisualSpec,
  eyeState: Shinobi3DEyeState,
  expression: AnimeExpression,
  eyePalette: EyePaletteCache
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const app = spec.appearance;
  const isFemale = app.gender === 'wanita';
  const faceStyle = (app.faceStyle ?? 0) % 8;
  const blinkAmount = eyeState.blinkAmount;

  ctx.fillStyle = spec.silhouetteMode
    ? '#111318'
    : spec.hitFlash
    ? '#FFFFFF'
    : app.skinColor;
  ctx.fillRect(0, 0, w, h);

  if (spec.silhouetteMode || spec.hitFlash) return;

  // Soft translucent hair bangs forehead warmth + subtle airbrushed perimeter blush (Raiden Face UV style)
  const topShadow = ctx.createLinearGradient(0, 0, 0, h * 0.34);
  topShadow.addColorStop(
    0,
    faceStyle === 7 && !isFemale
      ? 'rgba(52, 38, 68, 0.28)'
      : 'rgba(208, 128, 124, 0.18)'
  );
  topShadow.addColorStop(1, 'rgba(208, 128, 124, 0)');
  ctx.fillStyle = topShadow;
  ctx.fillRect(0, 0, w, h * 0.34);

  // Airbrushed HoYoverse warm coral-rose cheek & outer temple blush (zero muddy grey!)
  const blushAlpha = isFemale
    ? faceStyle === 3 || faceStyle === 0 || faceStyle === 7
      ? 0.28
      : 0.21
    : faceStyle === 2
    ? 0.14
    : 0.085;
  for (const cx of [w * 0.29, w * 0.71]) {
    const g = ctx.createRadialGradient(cx, h * 0.605, 6, cx, h * 0.605, w * 0.115);
    g.addColorStop(0, `rgba(238, 122, 126, ${blushAlpha})`);
    g.addColorStop(0.65, `rgba(242, 148, 142, ${blushAlpha * 0.45})`);
    g.addColorStop(1, 'rgba(242, 148, 142, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, h * 0.605, w * 0.115, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft warm chin glow & delicate vertical specular highlight dab on nose bridge (seen on Raiden Face UV!)
  const chinBlush = ctx.createRadialGradient(w * 0.5, h * 0.84, 8, w * 0.5, h * 0.84, w * 0.18);
  chinBlush.addColorStop(0, `rgba(235, 134, 128, ${isFemale ? 0.16 : 0.08})`);
  chinBlush.addColorStop(1, 'rgba(235, 134, 128, 0)');
  ctx.fillStyle = chinBlush;
  ctx.fillRect(w * 0.28, h * 0.68, w * 0.44, h * 0.28);

  const noseHighlight = ctx.createLinearGradient(w * 0.5, h * 0.54, w * 0.5, h * 0.62);
  noseHighlight.addColorStop(0, 'rgba(255, 252, 248, 0)');
  noseHighlight.addColorStop(0.5, isFemale ? 'rgba(255, 252, 248, 0.55)' : 'rgba(255, 252, 248, 0.36)');
  noseHighlight.addColorStop(1, 'rgba(255, 252, 248, 0)');
  ctx.strokeStyle = noseHighlight;
  ctx.lineWidth = isFemale ? 4.5 : 3.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h * 0.545);
  ctx.lineTo(w * 0.5, h * 0.618);
  ctx.stroke();

  const irisColor = eyePalette.irisHex;

  let eyeWScale = 1.0;
  let eyeHScale = 1.0;
  let outerTilt = isFemale ? -8 : -10;
  let upperLidDrop = 0;
  let starryIris = isFemale; // Luminous jewel highlights like Genshin characters
  let beautyMark = false;
  let hasFang = false;
  let winkRight = false;
  let veteranLines = false;

  if (isFemale) {
    switch (faceStyle) {
      case 0: // W1 Ceria Berbinar
        eyeWScale = 1.06;
        eyeHScale = 1.14;
        outerTilt = -7;
        starryIris = true;
        break;
      case 1: // W2 Anggun Elegan (Raiden-like serene beauty)
        eyeWScale = 1.08;
        eyeHScale = 0.94;
        outerTilt = -10;
        beautyMark = true;
        break;
      case 2: // W3 Tajam Tsundere
        eyeWScale = 1.08;
        eyeHScale = 0.8;
        outerTilt = -16;
        break;
      case 3: // W4 Lembut Teduh
        eyeWScale = 1.02;
        eyeHScale = 1.04;
        outerTilt = 4;
        break;
      case 4: // W5 Kunoichi Misterius
        eyeWScale = 1.08;
        eyeHScale = 0.84;
        outerTilt = -13;
        upperLidDrop = 0.12;
        beautyMark = true;
        break;
      case 5: // W6 Genit Menggoda
        eyeWScale = 1.04;
        eyeHScale = 0.98;
        outerTilt = -10;
        winkRight = expression === 'netral' || expression === 'senang';
        break;
      case 6: // W7 Fokus Elit
        eyeWScale = 1.06;
        eyeHScale = 0.78;
        outerTilt = -14;
        break;
      case 7: // W8 Semangat Sakura
        eyeWScale = 1.08;
        eyeHScale = 1.12;
        outerTilt = -8;
        starryIris = true;
        hasFang = true;
        break;
    }
  } else {
    switch (faceStyle) {
      case 0: // P1 Tajam Shonen / Aristocrat (Zhongli-like piercing gaze)
        eyeWScale = 1.06;
        eyeHScale = 0.92;
        outerTilt = -12;
        break;
      case 1: // P2 Dingin Stoik
        eyeWScale = 1.08;
        eyeHScale = 0.72;
        outerTilt = -14;
        upperLidDrop = 0.16;
        break;
      case 2: // P3 Ceria Semangat
        eyeWScale = 1.04;
        eyeHScale = 1.15;
        outerTilt = -5;
        break;
      case 3: // P4 Garang Liar
        eyeWScale = 1.06;
        eyeHScale = 0.84;
        outerTilt = -18;
        hasFang = true;
        break;
      case 4: // P5 Tegas Veteran
        eyeWScale = 1.02;
        eyeHScale = 0.78;
        outerTilt = -10;
        veteranLines = true;
        break;
      case 5: // P6 Senyum Licik
        eyeWScale = 1.06;
        eyeHScale = 0.74;
        outerTilt = -8;
        upperLidDrop = 0.2;
        break;
      case 6: // P7 Tatapan Tenang
        eyeWScale = 1.02;
        eyeHScale = 0.88;
        outerTilt = -4;
        break;
      case 7: // P8 Misterius Bayangan
        eyeWScale = 1.1;
        eyeHScale = 0.68;
        outerTilt = -15;
        upperLidDrop = 0.22;
        break;
    }
  }

  const eyeY = h * 0.51;
  const eyeSpacing = isFemale ? w * 0.145 : w * 0.147;
  const eyeW = (isFemale ? w * 0.118 : w * 0.108) * eyeWScale;
  const eyeHBase = (isFemale ? h * 0.088 : h * 0.068) * eyeHScale;
  const openFactorBase =
    expression === 'terluka' || spec.isDead
      ? 0.08
      : Math.max(0.05, 1 - blinkAmount * 0.94) *
        (expression === 'terkejut' ? 1.18 : expression === 'lelah' ? 0.68 : 1.0);

  const drawEye = (side: -1 | 1) => {
    const cx = w * 0.5 + side * eyeSpacing;
    const isWinking = winkRight && side === 1;
    const openFactor = isWinking ? 0.08 : openFactorBase;
    const eyeH = eyeHBase * openFactor;

    ctx.save();
    ctx.translate(cx, eyeY);

    if (openFactor < 0.18) {
      ctx.strokeStyle = '#181A2A';
      ctx.lineWidth = isFemale ? 8.2 : 7.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (expression === 'terluka') {
        ctx.moveTo(-eyeW * 0.48, -6 * side);
        ctx.lineTo(0, 6);
        ctx.lineTo(eyeW * 0.48, -6 * side);
      } else if (isWinking) {
        ctx.moveTo(-eyeW * 0.46, 4);
        ctx.quadraticCurveTo(0, -10, eyeW * 0.48, 2);
      } else {
        ctx.moveTo(-eyeW * 0.52, 2);
        ctx.quadraticCurveTo(0, 10, eyeW * 0.52, 0);
      }
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Sclera clip path
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-eyeW * 0.54 * side, eyeH * 0.14);
    ctx.quadraticCurveTo(0, -eyeH * (0.76 - upperLidDrop), eyeW * 0.58 * side, outerTilt);
    ctx.quadraticCurveTo(eyeW * 0.44 * side, eyeH * 0.56, 0, eyeH * 0.56);
    ctx.quadraticCurveTo(-eyeW * 0.38 * side, eyeH * 0.54, -eyeW * 0.54 * side, eyeH * 0.14);
    ctx.closePath();
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.clip();

    // Soft cool periwinkle-lavender upper sclera shadow (deepens smoothly as upper lid lowers during blink)
    const lidShadeH = eyeH * (0.56 + blinkAmount * 0.28);
    ctx.fillStyle = `rgba(148, 144, 188, ${(0.38 + blinkAmount * 0.16).toFixed(2)})`;
    ctx.fillRect(-eyeW, -eyeH, eyeW * 2, lidShadeH);

    // 3-Depth Optical Eye Parallax (Genshin Impact curved-cornea realism):
    // 1) Iris shifts with gazeX/gazeY (clamped smoothly inside the sclera)
    // 2) Deep concave pupil shifts 1.14x gaze + scales with pupilDilation
    // 3) Corneal specular catchlights shift 0.38x gaze + real-time light azimuth parallax + micro-shimmer
    const irisR = isFemale ? eyeW * 0.368 : eyeW * 0.324;
    const maxShiftX = eyeW * 0.185;
    const maxShiftY = eyeHBase * 0.165;
    const irisOffX = eyeState.gazeX * maxShiftX;
    const irisOffY = eyeH * 0.05 + eyeState.gazeY * maxShiftY;

    // Multi-layered Genshin Jewel Iris (deep top lid shadow -> vivid iris -> radiant lower crescent)
    const irisGrad = ctx.createLinearGradient(
      irisOffX,
      irisOffY - irisR,
      irisOffX,
      irisOffY + irisR
    );
    irisGrad.addColorStop(0, '#0F1022');
    irisGrad.addColorStop(0.24, eyePalette.deepHex);
    irisGrad.addColorStop(0.55, irisColor);
    irisGrad.addColorStop(0.84, eyePalette.brightHex);
    irisGrad.addColorStop(1, '#FFFDF9');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.ellipse(irisOffX, irisOffY, irisR * 0.9, irisR * 1.08, 0, 0, Math.PI * 2);
    ctx.fill();

    // Fine radial jewel iris light-fibers subtly dancing with living shinePulse
    const fiberSpin = (eyeState.shinePulse - 0.5) * 0.065;
    ctx.save();
    ctx.strokeStyle = `rgba(255, 255, 255, ${(0.26 + eyeState.shinePulse * 0.16).toFixed(2)})`;
    ctx.lineWidth = 1.45;
    for (let k = 0; k < 16; k++) {
      const ang = (k / 16) * Math.PI * 2 + fiberSpin;
      ctx.beginPath();
      ctx.moveTo(
        irisOffX + Math.cos(ang) * irisR * 0.34,
        irisOffY + Math.sin(ang) * irisR * 0.4
      );
      ctx.lineTo(
        irisOffX + Math.cos(ang) * irisR * 0.8,
        irisOffY + Math.sin(ang) * irisR * 0.94
      );
      ctx.stroke();
    }
    ctx.restore();

    // Light-Refractive Lower Caustic Crescent Glow (shifts gently opposite corneal light direction like a real lens!)
    const causticShiftX = irisOffX - eyeState.shineShiftX * irisR * 0.18;
    const causticY = irisOffY + irisR * 0.52;
    const causticAlpha = expression === 'lelah' ? 0.48 : 0.78 + eyeState.shinePulse * 0.2;
    const lowerGlow = ctx.createRadialGradient(
      causticShiftX,
      causticY + irisR * 0.04,
      1,
      causticShiftX,
      causticY,
      irisR * 0.68
    );
    lowerGlow.addColorStop(0, `rgba(255, 255, 255, ${Math.min(0.98, causticAlpha).toFixed(2)})`);
    lowerGlow.addColorStop(0.5, eyePalette.causticHex);
    lowerGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = lowerGlow;
    ctx.beginPath();
    ctx.ellipse(
      causticShiftX,
      irisOffY + irisR * 0.47,
      irisR * 0.64,
      irisR * 0.32,
      -eyeState.shineShiftX * 0.16,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // Crisp outer iris limbal rim
    ctx.strokeStyle = '#18162C';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(irisOffX, irisOffY, irisR * 0.9, irisR * 1.08, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Layer 2: Concave Depth-Parallax Jewel Pupil + Luminous Inner Ring (scales with pupilDilation)
    const pupilOffX = irisOffX * 1.14;
    const pupilOffY = irisOffY + 1 + eyeState.gazeY * maxShiftY * 0.14;
    const pScale = eyeState.pupilDilation;

    ctx.strokeStyle = eyePalette.haloRgba;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.ellipse(pupilOffX, pupilOffY, irisR * 0.43 * pScale, irisR * 0.5 * pScale, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#0B0C18';
    ctx.beginPath();
    ctx.ellipse(pupilOffX, pupilOffY, irisR * 0.32 * pScale, irisR * 0.39 * pScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Delicate inner-top jewel reflection arc hugging the pupil rim
    if (expression !== 'lelah') {
      ctx.strokeStyle = `rgba(255, 255, 255, ${(0.34 + eyeState.shinePulse * 0.24).toFixed(2)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(pupilOffX, pupilOffY, irisR * 0.35 * pScale, Math.PI * 0.18, Math.PI * 0.82);
      ctx.stroke();
    }

    // Layer 3: Dynamic Corneal Specular Eye Shine (Light Parallax + Living Wet-Jewel Shimmer)
    if (expression !== 'lelah' || eyeState.shinePulse > 0.35) {
      const shineBaseX = irisOffX * 0.38 + eyeState.shineShiftX * irisR * 0.28;
      const shineBaseY = irisOffY * 0.42 + eyeState.shineShiftY * irisR * 0.22;
      const jitterX = eyeState.shineJitterX * 1.45;
      const jitterY = eyeState.shineJitterY * 1.25;
      const shineScale = 0.92 + eyeState.shinePulse * 0.16;
      const shineAlpha = expression === 'lelah' ? 0.55 : 0.92 + eyeState.shinePulse * 0.08;

      // Primary slanted window catchlight with soft luminous corneal bloom halo
      const mainX = shineBaseX - irisR * 0.34 + jitterX * 0.45;
      const mainY = shineBaseY - irisR * 0.32 + jitterY * 0.45;
      const mainRx = irisR * (starryIris ? 0.28 : 0.24) * shineScale;
      const mainRy = irisR * (starryIris ? 0.215 : 0.185) * shineScale;

      const bloomGrad = ctx.createRadialGradient(mainX, mainY, 1, mainX, mainY, mainRx * 2.05);
      bloomGrad.addColorStop(0, `rgba(255, 255, 255, ${(0.38 * eyeState.shinePulse).toFixed(2)})`);
      bloomGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = bloomGrad;
      ctx.beginPath();
      ctx.arc(mainX, mainY, mainRx * 2.05, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.globalAlpha = Math.min(1, shineAlpha);
      ctx.fillStyle = '#FFFFFF';
      ctx.translate(mainX, mainY);
      ctx.rotate(-0.35 + eyeState.shineShiftX * 0.18);
      ctx.beginPath();
      ctx.ellipse(0, 0, mainRx, mainRy, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Secondary opposite rim liquid droplet glint
      const secX = irisOffX * 0.58 + irisR * 0.33 - eyeState.shineShiftX * irisR * 0.14 - jitterX * 0.65;
      const secY = irisOffY * 0.62 + irisR * 0.29 - eyeState.shineShiftY * irisR * 0.1 + jitterY * 0.65;
      ctx.fillStyle = `rgba(255, 255, 255, ${(0.82 + eyeState.shinePulse * 0.16).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(secX, secY, irisR * (0.12 + eyeState.shinePulse * 0.03), 0, Math.PI * 2);
      ctx.fill();

      // Micro crystalline 4-point star sparkle (Raiden / Genshin luminous jewel star glint)
      const showStar =
        starryIris ||
        expression === 'senang' ||
        expression === 'terkejut' ||
        eyeState.shinePulse > 0.78;
      if (showStar) {
        const starX = shineBaseX + irisR * 0.3 + jitterX * 0.85;
        const starY = shineBaseY - irisR * 0.28 + jitterY * 0.85;
        const starRad = irisR * (starryIris ? 0.19 : 0.15) * (0.78 + eyeState.shinePulse * 0.36);
        drawFourPointStarGlint(
          ctx,
          starX,
          starY,
          starRad,
          eyeState.shineShiftX * 0.4 + eyeState.shinePulse * 0.35,
          0.74 + eyeState.shinePulse * 0.24
        );
      }

      // Delicate watery lower tear-line specular gleam hugging the bottom eyelid rim
      ctx.strokeStyle = `rgba(255, 255, 255, ${(0.34 + eyeState.shinePulse * 0.26).toFixed(2)})`;
      ctx.lineWidth = isFemale ? 2.8 : 2.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-eyeW * 0.22 * side + eyeState.shineShiftX * 4, eyeH * 0.47);
      ctx.quadraticCurveTo(
        eyeState.shineShiftX * 5,
        eyeH * 0.53,
        eyeW * 0.24 * side + eyeState.shineShiftX * 4,
        eyeH * 0.45
      );
      ctx.stroke();
    }

    ctx.restore();

    // Warm rose-umber upper eyelid eyeshadow wash (Raiden / Zhongli HoYoverse Face UV style)
    ctx.strokeStyle = isFemale ? 'rgba(156, 62, 78, 0.5)' : 'rgba(142, 68, 44, 0.38)';
    ctx.lineWidth = isFemale ? 12.0 : 8.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-eyeW * 0.5 * side, eyeH * 0.08);
    ctx.quadraticCurveTo(0, -eyeH * (0.82 - upperLidDrop), eyeW * 0.65 * side, outerTilt - 2);
    ctx.stroke();

    // Crisp tinted-tip Genshin upper eyeliner (subtle rose-plum / warm crimson-amber outer wing!)
    ctx.strokeStyle = isFemale ? '#7A2752' : '#8F361A';
    ctx.lineWidth = isFemale ? 6.2 : 5.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(eyeW * 0.34 * side, outerTilt + 6);
    ctx.lineTo(eyeW * 0.76 * side, outerTilt - 9);
    ctx.stroke();

    // Main sharp warm-charcoal upper eyelash stroke
    ctx.strokeStyle = '#201422';
    ctx.lineWidth = isFemale ? 9.2 : 8.0;
    ctx.beginPath();
    ctx.moveTo(-eyeW * 0.56 * side, eyeH * 0.12);
    ctx.quadraticCurveTo(0, -eyeH * (0.78 - upperLidDrop), eyeW * 0.63 * side, outerTilt);
    ctx.stroke();

    // Delicate fine upper-outer lash spikes on female faces (from Raiden Face UV!)
    if (isFemale) {
      ctx.strokeStyle = '#3B1E2B';
      ctx.lineWidth = 2.5;
      for (let sp = 0; sp < 3; sp++) {
        const sx = eyeW * (0.12 + sp * 0.18) * side;
        const sy = -eyeH * (0.58 - sp * 0.12);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + side * 5.0, sy - 8.2);
        ctx.stroke();
      }
    }

    // Delicate lower lash
    ctx.strokeStyle = '#4A2630';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-eyeW * 0.34 * side, eyeH * 0.54);
    ctx.quadraticCurveTo(0, eyeH * 0.62, eyeW * 0.38 * side, eyeH * 0.46);
    ctx.stroke();

    // Double eyelid crease
    ctx.strokeStyle = 'rgba(84, 42, 52, 0.5)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-eyeW * 0.42 * side, -eyeH * 0.54);
    ctx.quadraticCurveTo(0, -eyeH * 0.94, eyeW * 0.42 * side, -eyeH * 0.58);
    ctx.stroke();

    ctx.restore();
  };

  drawEye(-1);
  drawEye(1);

  if (veteranLines) {
    ctx.strokeStyle = 'rgba(92, 56, 46, 0.42)';
    ctx.lineWidth = 2.8;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + side * w * 0.14, h * 0.59);
      ctx.lineTo(w * 0.5 + side * w * 0.19, h * 0.61);
      ctx.stroke();
    }
  }
  if (beautyMark) {
    // Classic Raiden-style delicate beauty mark beneath the right eye!
    ctx.fillStyle = '#2A1B28';
    ctx.beginPath();
    ctx.arc(w * 0.665, h * 0.615, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Refined tapered anime eyebrows matching hair color
  const browColor = app.hairColor || '#1E293B';
  ctx.strokeStyle = browColor;
  ctx.lineWidth = isFemale ? 4.8 : faceStyle === 3 || faceStyle === 4 ? 8.0 : 6.6;
  ctx.lineCap = 'round';
  for (const side of [-1, 1] as const) {
    const cx = w * 0.5 + side * eyeSpacing;
    const innerX = cx - side * eyeW * 0.52;
    const outerX = cx + side * eyeW * 0.56;
    let innerY = eyeY - eyeHBase * 1.08;
    let outerY = eyeY - eyeHBase * 1.2;

    if (faceStyle === 3 && !isFemale) {
      innerY += 9;
      outerY -= 10;
    } else if (faceStyle === 3 && isFemale) {
      innerY -= 4;
      outerY += 6;
    }

    if (expression === 'marah' || expression === 'serius' || expression === 'fokus') {
      innerY += 12;
      outerY -= 9;
    } else if (expression === 'terkejut') {
      innerY -= 14;
      outerY -= 16;
    } else if (expression === 'terluka' || expression === 'lelah') {
      innerY -= 8;
      outerY += 10;
    } else if (expression === 'senang') {
      innerY -= 5;
      outerY -= 9;
    }

    ctx.beginPath();
    ctx.moveTo(innerX, innerY);
    ctx.quadraticCurveTo(cx, Math.min(innerY, outerY) - 6, outerX, outerY);
    ctx.stroke();
  }

  // Delicate Genshin nose shadow wedge + warm subtle nose-tip blush
  ctx.fillStyle = 'rgba(232, 134, 132, 0.18)';
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.625, 11, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(135, 82, 74, 0.34)';
  ctx.beginPath();
  ctx.moveTo(w * 0.494, h * 0.592);
  ctx.lineTo(w * 0.486, h * 0.632);
  ctx.lineTo(w * 0.506, h * 0.634);
  ctx.closePath();
  ctx.fill();

  // Refined anime mouth
  const mouthY = h * 0.728;
  ctx.strokeStyle = '#522930';
  ctx.lineWidth = isFemale ? 3.8 : 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (expression === 'marah') {
    ctx.fillStyle = '#7F1D1D';
    ctx.moveTo(w * 0.425, mouthY + 4);
    ctx.quadraticCurveTo(w * 0.5, mouthY - 9, w * 0.575, mouthY + 4);
    ctx.quadraticCurveTo(w * 0.5, mouthY + 22, w * 0.425, mouthY + 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(w * 0.448, mouthY - 1, w * 0.104, 6.5);
  } else if (
    expression === 'senang' ||
    (!isFemale && (faceStyle === 5 || faceStyle === 2)) ||
    (isFemale && faceStyle === 5)
  ) {
    ctx.moveTo(w * 0.435, mouthY + 3);
    ctx.quadraticCurveTo(w * 0.51, mouthY + 12, w * 0.58, mouthY - 5);
    ctx.stroke();
  } else if (expression === 'terkejut') {
    ctx.fillStyle = '#7F1D1D';
    ctx.ellipse(w * 0.5, mouthY + 5, 14, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expression === 'terluka' || expression === 'lelah') {
    ctx.moveTo(w * 0.44, mouthY + 8);
    ctx.quadraticCurveTo(w * 0.5, mouthY - 4, w * 0.56, mouthY + 8);
    ctx.stroke();
  } else if (
    expression === 'serius' ||
    expression === 'fokus' ||
    (!isFemale && (faceStyle === 1 || faceStyle === 4 || faceStyle === 7)) ||
    (isFemale && (faceStyle === 2 || faceStyle === 6))
  ) {
    ctx.moveTo(w * 0.445, mouthY + 2);
    ctx.lineTo(w * 0.555, mouthY);
    ctx.stroke();
  } else {
    ctx.moveTo(w * 0.445, mouthY);
    ctx.quadraticCurveTo(w * 0.5, mouthY + (isFemale ? 8 : 5), w * 0.555, mouthY - 1);
    ctx.stroke();
  }

  if (hasFang && expression !== 'terluka') {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(w * 0.534, mouthY + 2);
    ctx.lineTo(w * 0.55, mouthY + 10);
    ctx.lineTo(w * 0.562, mouthY + 1);
    ctx.closePath();
    ctx.fill();
  }

  if (isFemale && expression !== 'marah' && expression !== 'terkejut') {
    ctx.fillStyle = 'rgba(236, 126, 142, 0.42)';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, mouthY + 7.5, 15, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const acc: FaceAccessoryType = app.faceAccessory ?? 'tidak_ada';
  if (acc === 'luka_mata') {
    ctx.strokeStyle = '#991B1B';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(w * 0.62, h * 0.35);
    ctx.lineTo(w * 0.69, h * 0.67);
    ctx.stroke();
  } else if (acc === 'luka_pipi') {
    ctx.strokeStyle = '#991B1B';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(w * 0.24, h * 0.59);
    ctx.lineTo(w * 0.37, h * 0.66);
    ctx.moveTo(w * 0.35, h * 0.58);
    ctx.lineTo(w * 0.26, h * 0.67);
    ctx.stroke();
  } else if (acc === 'tanda_klan') {
    ctx.strokeStyle = spec.outfitAccent || '#DC2626';
    ctx.lineWidth = 4.8;
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      for (const dy of [-0.02, 0.015, 0.05]) {
        ctx.beginPath();
        ctx.moveTo(w * 0.5 + side * w * 0.18, h * (0.59 + dy));
        ctx.lineTo(w * 0.5 + side * w * 0.28, h * (0.61 + dy));
        ctx.stroke();
      }
    }
  } else if (acc === 'perban_hidung') {
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2.8;
    ctx.fillRect(w * 0.4, h * 0.56, w * 0.2, h * 0.046);
    ctx.strokeRect(w * 0.4, h * 0.56, w * 0.2, h * 0.046);
  }
}

/**
 * Builds the Tall-Anime 3D Character Rig:
 * - Female Base (7.3H Raiden-archetype: long graceful legs, exposed collarbone kimono V-neck,
 *   cinched waist + wide obi bow, flared asymmetric kimono skirt & thigh-high stockings + heeled tabi)
 * - Male Base (7.4H Zhongli-archetype: tall lean-muscular heroic build, broad tailored shoulders,
 *   structured high collar, gold-trimmed lapel, flowing split long coat-tails & sleek tall boots)
 */
export function buildShinobi3DRig(
  spec: Shinobi3DVisualSpec,
  toonGradient: THREE.DataTexture,
  specKey: string,
  maxAnisotropy = 4
): Shinobi3DRigInstance {
  const disposables: { dispose: () => void }[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };

  const app = spec.appearance;
  const isFemale = app.gender === 'wanita';
  const m = getShinobi3DMetrics(isFemale);
  const isSkeletonMode = spec.viewMode === 'skeleton';
  const mod = spec.modularVisuals;

  const defaultOutlineMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: spec.hitFlash ? 0xffffff : INK_COLOR,
      side: THREE.BackSide,
      transparent: isSkeletonMode,
      opacity: isSkeletonMode ? 0.22 : 1,
    })
  );
  const materialOutlineMap = new WeakMap<THREE.Material, THREE.MeshBasicMaterial>();
  const tintedOutlineCache = new Map<string, THREE.MeshBasicMaterial>();

  const getTintedOutline = (
    colorHex: string | number,
    rampCategory?: NprRampCategory
  ): THREE.MeshBasicMaterial => {
    const key = `${String(colorHex)}|${rampCategory ?? 'fabric'}`;
    const existing = tintedOutlineCache.get(key);
    if (existing) return existing;
    const mat = trackMat(
      createTintedOutlineMaterial(colorHex, {
        rampCategory,
        hitFlash: spec.hitFlash,
        skeletonMode: isSkeletonMode,
      })
    );
    tintedOutlineCache.set(key, mat);
    return mat;
  };

  const makeToonMat = (
    colorHex: string | number,
    opts?: {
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
      rimColor?: string | number;
      rimStrength?: number;
      textureRepeat?: [number, number];
    }
  ): THREE.Material => {
    const mat = trackMat(
      createCelMaterialOverlay(toonGradient, {
        color: colorHex,
        accentColor: opts?.accentColor,
        finish: opts?.finish,
        tier: opts?.tier,
        rampCategory: opts?.rampCategory,
        pattern: opts?.pattern,
        isHair: opts?.isHair,
        isFemaleHair: opts?.isFemaleHair,
        metallic: opts?.metallic,
        emissive: opts?.emissive,
        emissiveIntensity: opts?.emissiveIntensity,
        doubleSide: opts?.doubleSide,
        opacity: opts?.opacity,
        polygonOffset: opts?.polygonOffset,
        rimColor: opts?.rimColor,
        rimStrength: opts?.rimStrength,
        textureRepeat: opts?.textureRepeat,
        silhouetteMode: spec.silhouetteMode,
        hitFlash: spec.hitFlash,
        skeletonMode: isSkeletonMode,
        maxAnisotropy,
      })
    );
    const inferredRamp: NprRampCategory =
      opts?.rampCategory ??
      (opts?.isHair
        ? 'hair'
        : opts?.metallic || opts?.finish === 'metallic'
        ? 'metal'
        : opts?.finish === 'leather'
        ? 'leather'
        : 'fabric');
    materialOutlineMap.set(mat, getTintedOutline(colorHex, inferredRamp));
    return mat;
  };

  const addOutlinedMesh = (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    outlineThickness = 0.0026,
    customOutlineMat?: THREE.MeshBasicMaterial
  ): THREE.Mesh => {
    trackGeo(geo);
    const mesh = new THREE.Mesh(geo, mat);
    parent.add(mesh);
    if (!spec.silhouetteMode && outlineThickness > 0) {
      // Scale fine HoYoverse ink lines cleanly without heavy dark clumping
      const calibratedThickness = Math.min(outlineThickness, 0.0029);
      const outGeo = trackGeo(createOutlineGeometry(geo, calibratedThickness));
      const outMat = customOutlineMat ?? materialOutlineMap.get(mat) ?? defaultOutlineMat;
      const outMesh = new THREE.Mesh(outGeo, outMat);
      mesh.add(outMesh);
    }
    return mesh;
  };

  // --- Modular Per-Slot Material Overlays (HoYoverse Chromatic Ramp + Reference-Art Patterns) ---
  const chestPrimary = spec.outfitPrimary || (isFemale ? '#4C1D95' : '#292524');
  const chestAccent = spec.outfitAccent || (isFemale ? '#A855F7' : '#D97706');
  const chestFinish: MaterialFinishType = mod?.chestFinish ?? 'fabric';

  const skinMat = makeToonMat(app.skinColor, {
    rampCategory: 'skin',
    rimStrength: 0.18,
  });
  const skinOutlineMat = getTintedOutline(app.skinColor, 'skin');

  const hairMat = makeToonMat(app.hairColor || '#1E293B', {
    accentColor: chestAccent,
    isHair: true,
    isFemaleHair: isFemale,
    rampCategory: 'hair',
    rimStrength: 0.36,
  });

  const outfitPrimMat = makeToonMat(chestPrimary, {
    accentColor: chestAccent,
    finish: chestFinish,
    tier: spec.bodyTier,
    pattern: isFemale ? 'kimono_brocade' : 'tailcoat_dragon',
    doubleSide: true,
    textureRepeat: [2, 2],
  });
  const outfitAccMat = makeToonMat(chestAccent, {
    accentColor: chestPrimary,
    finish: chestFinish === 'matte' ? 'fabric' : chestFinish,
    doubleSide: true,
    polygonOffset: true,
  });
  const darkUnderMat = makeToonMat('#171826', { finish: 'matte' });
  const ivorySilkMat = makeToonMat('#F8F5EE', { finish: 'fabric', doubleSide: true });
  const warmGoldLiningMat = makeToonMat('#CA8A04', {
    accentColor: '#FEF08A',
    finish: 'glossy',
    doubleSide: true,
    polygonOffset: true,
  });
  const metalMat = makeToonMat('#CBD5E1', { metallic: true, rampCategory: 'metal' });
  const goldMat = makeToonMat('#EAB308', { metallic: true, rampCategory: 'metal' });
  const headbandMat = makeToonMat(app.headbandColor || '#1D4ED8', { finish: 'fabric' });

  const armsFinish: MaterialFinishType =
    mod?.armsFinish ??
    (spec.vambraceStyle === 'balut_kain'
      ? 'fabric'
      : spec.vambraceStyle === 'cakar_wyvern'
      ? 'leather'
      : spec.vambraceStyle === 'lengan_tenno'
      ? 'emissive'
      : 'metallic');
  const vambPrimMat = makeToonMat(spec.vambracePrimary || '#1F2937', {
    accentColor: spec.vambraceAccent || chestAccent,
    finish: armsFinish,
    tier: spec.vambraceTier,
    polygonOffset: true,
    textureRepeat: [2, 2],
  });
  const vambAccMat = makeToonMat(spec.vambraceAccent || chestAccent, {
    finish: armsFinish === 'emissive' ? 'emissive' : 'metallic',
    polygonOffset: true,
  });

  const legsFinish: MaterialFinishType =
    mod?.legsFinish ??
    (spec.greavesStyle === 'sandal_shinobi'
      ? 'leather'
      : spec.greavesStyle === 'kaki_tenno'
      ? 'emissive'
      : spec.greavesStyle === 'greaves_samurai'
      ? 'metallic'
      : 'fabric');
  const greavePrimMat = makeToonMat(spec.greavesPrimary || '#181A28', {
    accentColor: spec.greavesAccent || chestAccent,
    finish: legsFinish,
    tier: spec.greavesTier,
    pattern: !isFemale && legsFinish === 'fabric' ? 'tailcoat_dragon' : 'none',
    textureRepeat: [2, 3],
  });
  const greaveAccMat = makeToonMat(spec.greavesAccent || chestAccent, {
    finish: legsFinish === 'emissive' ? 'emissive' : 'metallic',
    polygonOffset: true,
  });

  const shoulderFinish: MaterialFinishType = mod?.shoulderFinish ?? 'metallic';
  const shoulderPrimMat = makeToonMat(mod?.shoulderPrimary || chestPrimary, {
    accentColor: mod?.shoulderAccent || chestAccent,
    finish: shoulderFinish,
    tier: spec.bodyTier,
    doubleSide: true,
    polygonOffset: true,
  });
  const shoulderSecMat = makeToonMat(mod?.shoulderSecondary || chestAccent, {
    accentColor: mod?.shoulderAccent || '#EAB308',
    finish: shoulderFinish,
    doubleSide: true,
    polygonOffset: true,
  });
  const shoulderAccMat = makeToonMat(mod?.shoulderAccent || chestAccent || '#EAB308', {
    finish: shoulderFinish === 'emissive' ? 'emissive' : 'metallic',
    doubleSide: true,
  });

  const waistFinish: MaterialFinishType = mod?.waistFinish ?? 'fabric';
  const waistPrimMat = makeToonMat(mod?.waistPrimary || chestAccent || '#DC2626', {
    accentColor: mod?.waistAccent || chestPrimary,
    finish: waistFinish,
    tier: spec.bodyTier,
    pattern: isFemale ? 'obi_sayagata' : 'tailcoat_dragon',
    doubleSide: true,
    polygonOffset: true,
  });
  const waistSecMat = makeToonMat(mod?.waistSecondary || chestPrimary || '#1E293B', {
    accentColor: mod?.waistAccent || '#EAB308',
    finish: waistFinish,
    pattern: isFemale ? 'kimono_brocade' : 'none',
    doubleSide: true,
    polygonOffset: true,
  });
  const waistAccMat = makeToonMat(mod?.waistAccent || chestPrimary || '#1E293B', {
    finish: waistFinish === 'emissive' ? 'emissive' : 'metallic',
    doubleSide: true,
  });

  const headFinish: MaterialFinishType = mod?.headFinish ?? 'metallic';
  const headgearPrimMat = makeToonMat(spec.headgearPrimary || chestPrimary || '#334155', {
    accentColor: spec.headgearAccent || chestAccent,
    finish: headFinish,
    tier: spec.headgearTier,
    doubleSide: true,
    polygonOffset: true,
  });
  const headgearAccMat = makeToonMat(spec.headgearAccent || chestAccent || '#EAB308', {
    finish: headFinish === 'emissive' ? 'emissive' : 'metallic',
    doubleSide: true,
  });

  const backFinish: MaterialFinishType = mod?.backFinish ?? 'fabric';
  const backPrimMat = makeToonMat(spec.backPrimary || chestPrimary || '#1E293B', {
    accentColor: spec.backAccent || chestAccent,
    finish: backFinish,
    doubleSide: true,
    textureRepeat: [2, 3],
  });
  const backAccMat = makeToonMat(spec.backAccent || chestAccent || '#EAB308', {
    finish: backFinish === 'emissive' ? 'emissive' : 'metallic',
    doubleSide: true,
  });

  // =========================================================================
  // 1. TALL-ANIME BONE HIERARCHY (Female 7.3H Raiden Base / Male 7.4H Zhongli Base)
  // =========================================================================
  const root = new THREE.Group();
  const pelvis = new THREE.Group();
  pelvis.position.set(0, m.pelvisY, 0);
  root.add(pelvis);

  const spine = new THREE.Group();
  spine.position.set(0, m.waistY - m.pelvisY, 0);
  pelvis.add(spine);

  const chest = new THREE.Group();
  chest.position.set(0, m.chestY - m.waistY, 0);
  spine.add(chest);

  const neck = new THREE.Group();
  neck.position.set(0, m.neckY - m.chestY, 0);
  chest.add(neck);

  const head = new THREE.Group();
  head.position.set(0, m.headPivotY - m.neckY, 0);
  neck.add(head);

  const shoulderRelY = m.shoulderY - m.chestY;
  const clavX = isFemale ? 0.042 : 0.056;

  const clavicleL = new THREE.Group();
  clavicleL.position.set(clavX, shoulderRelY + 0.008, 0.004);
  chest.add(clavicleL);
  const shoulderL = new THREE.Group();
  shoulderL.position.set(m.shoulderX - clavX, -0.008, -0.004);
  clavicleL.add(shoulderL);
  const upperArmL = new THREE.Group();
  shoulderL.add(upperArmL);
  const forearmL = new THREE.Group();
  forearmL.position.set(0, -m.upperArmLen, 0);
  upperArmL.add(forearmL);
  const handL = new THREE.Group();
  handL.position.set(0, -m.forearmLen, 0);
  forearmL.add(handL);
  const thumbL = new THREE.Group();
  thumbL.position.set(-0.017, -0.028, 0.014);
  handL.add(thumbL);
  const fingersL = new THREE.Group();
  fingersL.position.set(0, -0.058, 0.004);
  handL.add(fingersL);
  const weaponSocketL = new THREE.Group();
  weaponSocketL.position.set(0, -0.052, 0.02);
  handL.add(weaponSocketL);

  const clavicleR = new THREE.Group();
  clavicleR.position.set(-clavX, shoulderRelY + 0.008, 0.004);
  chest.add(clavicleR);
  const shoulderR = new THREE.Group();
  shoulderR.position.set(-(m.shoulderX - clavX), -0.008, -0.004);
  clavicleR.add(shoulderR);
  const upperArmR = new THREE.Group();
  shoulderR.add(upperArmR);
  const forearmR = new THREE.Group();
  forearmR.position.set(0, -m.upperArmLen, 0);
  upperArmR.add(forearmR);
  const handR = new THREE.Group();
  handR.position.set(0, -m.forearmLen, 0);
  forearmR.add(handR);
  const thumbR = new THREE.Group();
  thumbR.position.set(0.017, -0.028, 0.014);
  handR.add(thumbR);
  const fingersR = new THREE.Group();
  fingersR.position.set(0, -0.058, 0.004);
  handR.add(fingersR);
  const weaponSocketR = new THREE.Group();
  weaponSocketR.position.set(0, -0.052, 0.02);
  handR.add(weaponSocketR);

  const hipRelY = m.hipY - m.pelvisY;
  const hipL = new THREE.Group();
  hipL.position.set(m.hipX, hipRelY, 0);
  pelvis.add(hipL);
  const thighL = new THREE.Group();
  hipL.add(thighL);
  const shinL = new THREE.Group();
  shinL.position.set(0, -m.thighLen, 0);
  thighL.add(shinL);
  const footL = new THREE.Group();
  footL.position.set(0, -m.shinLen, 0);
  shinL.add(footL);

  const hipR = new THREE.Group();
  hipR.position.set(-m.hipX, hipRelY, 0);
  pelvis.add(hipR);
  const thighR = new THREE.Group();
  hipR.add(thighR);
  const shinR = new THREE.Group();
  shinR.position.set(0, -m.thighLen, 0);
  thighR.add(shinR);
  const footR = new THREE.Group();
  footR.position.set(0, -m.shinLen, 0);
  shinR.add(footR);

  const hairBack1 = new THREE.Group();
  hairBack1.position.set(0, 0.105, -0.078);
  head.add(hairBack1);
  const hairBack2 = new THREE.Group();
  hairBack2.position.set(0, -0.22, -0.02);
  hairBack1.add(hairBack2);

  const cape1 = new THREE.Group();
  cape1.position.set(0, 0.1, -0.108);
  chest.add(cape1);
  const cape2 = new THREE.Group();
  cape2.position.set(0, -0.44, -0.02);
  cape1.add(cape2);

  const scarf1 = new THREE.Group();
  scarf1.position.set(0, 0.115, -0.09);
  chest.add(scarf1);
  const scarf2 = new THREE.Group();
  scarf2.position.set(0, -0.24, -0.02);
  scarf1.add(scarf2);

  const armorStyle = app.armorStyle ?? 'standar';

  // =========================================================================
  // 2. TALL-ANIME SCULPTED TORSO & BASE SILHOUETTE (RAIDEN & ZHONGLI ARCHETYPES)
  // =========================================================================
  if (isFemale) {
    // --- FEMALE TALL BASE (7.3H Raiden-Archetype) ---
    // Smooth sculpted feminine pelvis & hips
    const femPelvisGeo = createLoftedGeometry([
      { y: -0.095, rx: 0.132, rz: 0.098, cz: -0.008, backPinch: -0.022 },
      { y: -0.032, rx: 0.148, rz: 0.106, cz: -0.006, backPinch: -0.026 },
      { y: 0.038, rx: 0.132, rz: 0.094, cz: -0.002 },
      { y: 0.112, rx: 0.098, rz: 0.078, cz: 0.004 },
    ]);
    addOutlinedMesh(pelvis, femPelvisGeo, darkUnderMat, 0.0034);

    // Ultra-clean slender hourglass waist -> ribcage
    const femWaistGeo = createLoftedGeometry([
      { y: -0.055, rx: 0.098, rz: 0.078 },
      { y: 0.018, rx: 0.088, rz: 0.072, cz: 0.005 },
      { y: 0.095, rx: 0.102, rz: 0.08, cz: 0.006 },
      { y: 0.185, rx: 0.124, rz: 0.092, cz: 0.004 },
    ]);
    addOutlinedMesh(spine, femWaistGeo, outfitPrimMat, 0.0036);

    // Sculpted feminine bust & graceful clavicle/collarbone skin yoke (signature kimono V-neck!)
    const femChestGeo = createLoftedGeometry([
      { y: -0.042, rx: 0.122, rz: 0.09 },
      { y: 0.015, rx: 0.138, rz: 0.102, frontPeak: 0.026, pecSplit: 0.032 },
      { y: 0.062, rx: 0.142, rz: 0.098, frontPeak: 0.02, pecSplit: 0.022 },
      { y: 0.105, rx: 0.138, rz: 0.084, frontPeak: 0.006 },
    ]);
    addOutlinedMesh(chest, femChestGeo, outfitPrimMat, 0.0036);

    // Exposed refined collarbone & upper chest skin transitioning seamlessly to slender neck
    const clavicleGeo = createLoftedGeometry([
      { y: 0.085, rx: 0.128, rz: 0.078 },
      { y: 0.122, rx: 0.112, rz: 0.068 },
      { y: 0.155, rx: 0.058, rz: 0.052 },
    ]);
    addOutlinedMesh(chest, clavicleGeo, skinMat, 0.003);

    // Crossed silk kimono wrap lapels with ivory under-collar & gold edge accent (Raiden Outfit UV)
    for (const side of [-1, 1]) {
      const innerCollar = addOutlinedMesh(
        chest,
        createTaperedRibbonGeo(0.038, 0.02, 0.175, 0.011, 0.022),
        ivorySilkMat,
        0.0022
      );
      innerCollar.position.set(side * 0.044, 0.114, 0.082);
      innerCollar.rotation.z = -side * 0.34;

      const lapel = addOutlinedMesh(
        chest,
        createTaperedRibbonGeo(0.034, 0.018, 0.19, 0.012, 0.024),
        outfitAccMat,
        0.0024
      );
      lapel.position.set(side * 0.052, 0.106, 0.09);
      lapel.rotation.z = -side * 0.34;
    }

    // Signature Raiden-style asymmetric flared kimono skirt hem + round gold medallion + rear silk obi bow!
    const frontApron = addOutlinedMesh(
      pelvis,
      createTaperedRibbonGeo(0.16, 0.125, 0.29, 0.014, 0.022),
      outfitPrimMat,
      0.0032
    );
    frontApron.position.set(0, 0.035, 0.102);
    frontApron.rotation.x = -0.1;

    const frontTrim = addOutlinedMesh(
      pelvis,
      createTaperedRibbonGeo(0.112, 0.078, 0.27, 0.012, 0.024),
      goldMat,
      0.0022
    );
    frontTrim.position.set(0, 0.03, 0.108);
    frontTrim.rotation.x = -0.1;

    // Sculpted gold circular medallion with dark starry emblem at hip obi
    const hipMedallion = addOutlinedMesh(
      pelvis,
      new THREE.CylinderGeometry(0.028, 0.028, 0.012, 18),
      goldMat,
      0.002
    );
    hipMedallion.rotation.x = Math.PI / 2;
    hipMedallion.position.set(-0.072, 0.068, 0.112);

    const hipMedallionCore = addOutlinedMesh(
      hipMedallion,
      new THREE.CylinderGeometry(0.02, 0.02, 0.014, 16),
      outfitAccMat,
      0
    );
    hipMedallionCore.position.set(0, 0.001, 0);

    // Sweeping back kimono tail panels (graceful flowing silhouette from side view!)
    for (const side of [-1, 1]) {
      const sideFlap = addOutlinedMesh(
        pelvis,
        createTaperedRibbonGeo(0.115, 0.175, 0.45, 0.014, -0.028),
        outfitPrimMat,
        0.0032
      );
      sideFlap.position.set(side * 0.118, 0.03, -0.055);
      sideFlap.rotation.set(0.18, side * 0.25, side * 0.16);
    }

    // Sculpted rear crimson/accent obi ribbon bow + braided tassels (iconic Raiden silhouette!)
    const obiKnot = addOutlinedMesh(pelvis, new THREE.SphereGeometry(0.042, 14, 12), waistPrimMat, 0.0028);
    obiKnot.position.set(0, 0.058, -0.118);
    for (const side of [-1, 1]) {
      const bowLoop = addOutlinedMesh(
        pelvis,
        createTaperedRibbonGeo(0.052, 0.088, 0.175, 0.022, -0.024),
        waistPrimMat,
        0.0028
      );
      bowLoop.position.set(side * 0.038, 0.068, -0.126);
      bowLoop.rotation.set(0.32, side * 0.25, side * 0.72);

      const bowTail = addOutlinedMesh(
        pelvis,
        createTaperedRibbonGeo(0.032, 0.044, 0.26, 0.011, -0.026),
        goldMat,
        0.002
      );
      bowTail.position.set(side * 0.048, 0.032, -0.132);
      bowTail.rotation.set(0.22, side * 0.18, side * 0.14);
    }
  } else {
    // --- MALE TALL BASE (7.4H Zhongli-Archetype) ---
    // Tall lean-muscular warrior pelvis
    const malePelvisGeo = createLoftedGeometry([
      { y: -0.1, rx: 0.132, rz: 0.096 },
      { y: -0.02, rx: 0.14, rz: 0.102, backPinch: -0.01 },
      { y: 0.055, rx: 0.134, rz: 0.098 },
      { y: 0.125, rx: 0.124, rz: 0.092 },
    ]);
    addOutlinedMesh(pelvis, malePelvisGeo, darkUnderMat, 0.0034);

    // Tall sleek V-taper athletic waist & tailored double-breasted coat torso
    const maleWaistGeo = createLoftedGeometry([
      { y: -0.06, rx: 0.124, rz: 0.092 },
      { y: 0.025, rx: 0.118, rz: 0.09, frontPeak: 0.012 },
      { y: 0.12, rx: 0.148, rz: 0.106, frontPeak: 0.018 },
      { y: 0.21, rx: 0.184, rz: 0.118, frontPeak: 0.022, pecSplit: 0.014 },
    ]);
    addOutlinedMesh(spine, maleWaistGeo, outfitPrimMat, 0.0034);

    // Broad crisp tailored shoulders & sculpted muscular pectoral chest
    const maleChestGeo = createLoftedGeometry([
      { y: -0.048, rx: 0.18, rz: 0.116, frontPeak: 0.016, pecSplit: 0.014 },
      { y: 0.038, rx: 0.208, rz: 0.128, frontPeak: 0.024, pecSplit: 0.024 },
      { y: 0.098, rx: 0.214, rz: 0.118, frontPeak: 0.016, pecSplit: 0.016 },
      { y: 0.14, rx: 0.174, rz: 0.098, frontPeak: 0.006 },
      { y: 0.178, rx: 0.092, rz: 0.076 },
    ]);
    addOutlinedMesh(chest, maleChestGeo, outfitPrimMat, 0.0034);

    // Structured tall aristocratic mandarin collar + ivory inner shirt trim (Zhongli sheet!)
    const collarGeo = createLoftedGeometry([
      { y: 0.12, rx: 0.088, rz: 0.082 },
      { y: 0.178, rx: 0.096, rz: 0.088 },
    ]);
    addOutlinedMesh(chest, collarGeo, outfitAccMat, 0.0028);

    const innerShirt = addOutlinedMesh(
      chest,
      createTaperedRibbonGeo(0.048, 0.024, 0.14, 0.012, 0.018),
      ivorySilkMat,
      0.002
    );
    innerShirt.position.set(0, 0.145, 0.112);

    for (const side of [-1, 1]) {
      const lapel = addOutlinedMesh(
        chest,
        createTaperedRibbonGeo(0.034, 0.016, 0.25, 0.013, 0.024),
        outfitAccMat,
        0.0024
      );
      lapel.position.set(side * 0.052, 0.135, 0.124);
      lapel.rotation.z = -side * 0.22;
    }

    // Triple aligned golden diamond frog clasps down the sternum (Zhongli coat signature!)
    for (let c = 0; c < 3; c++) {
      const clasp = addOutlinedMesh(chest, new THREE.OctahedronGeometry(0.019 - c * 0.0015, 0), goldMat, 0.002);
      clasp.scale.set(0.85, 1.35, 0.42);
      clasp.position.set(0, 0.112 - c * 0.046, 0.138 - c * 0.004);
    }

    // Signature Zhongli-style tailored split long coat-tails with golden inner lining & ivory silk tassels!
    for (const side of [-1, 1]) {
      const coatTail = addOutlinedMesh(
        pelvis,
        createTaperedRibbonGeo(0.115, 0.168, 0.68, 0.016, -0.034),
        outfitPrimMat,
        0.0034
      );
      coatTail.position.set(side * 0.095, 0.035, -0.098);
      coatTail.rotation.set(0.15, side * 0.18, side * 0.1);

      // Luminous burnished gold inner coat lining visible during stride & side-profile view
      const innerLining = addOutlinedMesh(
        coatTail,
        createTaperedRibbonGeo(0.104, 0.154, 0.65, 0.008, -0.03),
        warmGoldLiningMat,
        0
      );
      innerLining.position.set(0, -0.012, 0.009);

      // Gold coat-tail hem stripe
      const hemTrim = addOutlinedMesh(
        coatTail,
        createTaperedRibbonGeo(0.16, 0.17, 0.046, 0.018, 0),
        goldMat,
        0.002
      );
      hemTrim.position.set(0, -0.635, -0.004);

      // Hanging brass diamond clasp + ivory silk tassel at coat-tail tip (from Zhongli sheet!)
      const tipBead = addOutlinedMesh(coatTail, new THREE.OctahedronGeometry(0.014, 0), goldMat, 0.0018);
      tipBead.position.set(side * 0.038, -0.675, -0.006);
      const silkTassel = addOutlinedMesh(
        coatTail,
        new THREE.ConeGeometry(0.022, 0.082, 10),
        ivorySilkMat,
        0.002
      );
      silkTassel.position.set(side * 0.038, -0.725, -0.006);
    }
  }

  // Optional Armor Style Overlays (Jounin Vest, Samurai Cuirass, Tenno Chakra Armor, ANBU Plate, Kage Mantle)
  if (armorStyle === 'rompi_jounin') {
    const vestGeo = createLoftedGeometry([
      { y: -0.055, rx: isFemale ? 0.132 : 0.188, rz: isFemale ? 0.108 : 0.132 },
      { y: 0.055, rx: isFemale ? 0.148 : 0.214, rz: isFemale ? 0.116 : 0.142, pecSplit: 0.016 },
      { y: 0.13, rx: isFemale ? 0.144 : 0.212, rz: isFemale ? 0.1 : 0.122 },
    ]);
    addOutlinedMesh(chest, vestGeo, outfitPrimMat, 0.0038);
    for (const side of [-1, 1]) {
      const pouchGeo = createLoftedGeometry([
        { y: -0.038, rx: 0.03, rz: 0.016 },
        { y: 0.038, rx: 0.032, rz: 0.018 },
      ], 14);
      const pouch = addOutlinedMesh(chest, pouchGeo, outfitAccMat, 0.0028);
      pouch.position.set(side * (isFemale ? 0.062 : 0.088), 0.025, isFemale ? 0.116 : 0.142);
    }
  } else if (armorStyle === 'zirah_samurai') {
    const plateMat = makeToonMat(chestPrimary, {
      accentColor: chestAccent,
      finish: mod?.chestFinish ?? 'metallic',
      tier: spec.bodyTier ?? 'iron',
      polygonOffset: true,
    });
    for (let row = 0; row < 3; row++) {
      const y = -0.03 + row * 0.062;
      const plateGeo = createLoftedGeometry([
        { y: y - 0.026, rx: (isFemale ? 0.136 : 0.194) + row * 0.008, rz: isFemale ? 0.112 : 0.138 },
        { y: y + 0.026, rx: (isFemale ? 0.142 : 0.204) + row * 0.008, rz: isFemale ? 0.116 : 0.142 },
      ]);
      addOutlinedMesh(chest, plateGeo, row === 2 ? outfitAccMat : plateMat, 0.0034);
    }
  } else if (armorStyle === 'zirah_tenno') {
    const tennoMat = makeToonMat(chestPrimary, {
      accentColor: chestAccent,
      finish: mod?.chestFinish ?? 'emissive',
      tier: spec.bodyTier ?? 'chakra_infused',
      polygonOffset: true,
    });
    const coreMat = makeToonMat(chestAccent, {
      emissive: chestAccent,
      emissiveIntensity: 0.95,
    });
    const cuirassGeo = createLoftedGeometry([
      { y: -0.048, rx: isFemale ? 0.132 : 0.186, rz: isFemale ? 0.108 : 0.132 },
      { y: 0.045, rx: isFemale ? 0.148 : 0.214, rz: isFemale ? 0.118 : 0.144, pecSplit: 0.022 },
      { y: 0.125, rx: isFemale ? 0.144 : 0.206, rz: isFemale ? 0.104 : 0.124 },
    ]);
    addOutlinedMesh(chest, cuirassGeo, tennoMat, 0.0034);
    const chestCore = addOutlinedMesh(chest, new THREE.OctahedronGeometry(0.03, 0), coreMat, 0.0022);
    chestCore.scale.set(0.9, 1.35, 0.45);
    chestCore.position.set(0, 0.055, isFemale ? 0.124 : 0.152);
  } else if (armorStyle === 'jubah_anbu') {
    const plateMat = makeToonMat(chestPrimary, {
      accentColor: chestAccent,
      finish: mod?.chestFinish ?? 'matte',
      tier: spec.bodyTier,
      polygonOffset: true,
    });
    const plateGeo = createLoftedGeometry([
      { y: -0.04, rx: isFemale ? 0.134 : 0.188, rz: isFemale ? 0.106 : 0.128 },
      { y: 0.058, rx: isFemale ? 0.148 : 0.21, rz: isFemale ? 0.116 : 0.138, pecSplit: 0.014 },
      { y: 0.125, rx: isFemale ? 0.134 : 0.184, rz: isFemale ? 0.098 : 0.116 },
    ]);
    addOutlinedMesh(chest, plateGeo, plateMat, 0.0036);
  } else if (armorStyle === 'jubah_kage') {
    const mantleGeo = createLoftedGeometry([
      { y: -0.035, rx: isFemale ? 0.146 : 0.208, rz: isFemale ? 0.114 : 0.138 },
      { y: 0.085, rx: isFemale ? 0.162 : 0.226, rz: isFemale ? 0.122 : 0.146 },
      { y: 0.145, rx: isFemale ? 0.132 : 0.175, rz: isFemale ? 0.102 : 0.122 },
    ]);
    addOutlinedMesh(chest, mantleGeo, outfitPrimMat, 0.0036);
    const kageTrim = addOutlinedMesh(
      chest,
      new THREE.TorusGeometry(isFemale ? 0.115 : 0.145, 0.012, 8, 22),
      goldMat,
      0.0024
    );
    kageTrim.rotation.x = Math.PI / 2;
    kageTrim.position.set(0, 0.132, 0.005);
  }

  // Flowing rear scarf ribbon
  addOutlinedMesh(scarf1, createTaperedRibbonGeo(0.072, 0.052, 0.24, 0.012, 0.018), outfitAccMat, 0.003);
  addOutlinedMesh(scarf2, createTaperedRibbonGeo(0.05, 0.018, 0.21, 0.01, 0.014), outfitAccMat, 0.0028);

  // =========================================================================
  // 3. GRACEFUL NECK, HEADBAND & REFINED TALL-ANIME HEAD
  // =========================================================================
  const neckGeo = createLoftedGeometry([
    { y: -0.028, rx: isFemale ? 0.042 : 0.054, rz: isFemale ? 0.042 : 0.052 },
    { y: 0.036, rx: isFemale ? 0.036 : 0.048, rz: isFemale ? 0.037 : 0.048 },
    { y: 0.088, rx: isFemale ? 0.034 : 0.045, rz: isFemale ? 0.035 : 0.046 },
  ]);
  addOutlinedMesh(neck, neckGeo, skinMat, 0.0028);

  const hbStyle = app.headbandStyle ?? 'dahi';
  if (hbStyle === 'leher') {
    const neckBandGeo = createLoftedGeometry([
      { y: -0.006, rx: isFemale ? 0.052 : 0.066, rz: isFemale ? 0.052 : 0.064 },
      { y: 0.042, rx: isFemale ? 0.048 : 0.062, rz: isFemale ? 0.048 : 0.06 },
    ]);
    addOutlinedMesh(neck, neckBandGeo, headbandMat, 0.003);
    const neckPlate = addOutlinedMesh(
      neck,
      createLoftedGeometry([
        { y: 0.004, rx: 0.036, rz: 0.009 },
        { y: 0.034, rx: 0.036, rz: 0.009 },
      ], 12),
      metalMat,
      0.0025
    );
    neckPlate.position.set(0, 0, isFemale ? 0.052 : 0.064);
  }

  const eyePalette = buildEyePaletteCache(spec);
  const faceCanvas = document.createElement('canvas');
  faceCanvas.width = 512;
  faceCanvas.height = 512;
  drawAnimeFaceCanvas(faceCanvas, spec, DEFAULT_EYE_STATE, spec.expression, eyePalette);

  const faceTexture = new THREE.CanvasTexture(faceCanvas);
  faceTexture.colorSpace = THREE.SRGBColorSpace;
  faceTexture.anisotropy = Math.max(1, Math.min(8, maxAnisotropy));
  faceTexture.needsUpdate = true;
  disposables.push(faceTexture);

  const faceSdf = createFaceSdfMaterial(faceTexture, toonGradient, {
    silhouetteMode: spec.silhouetteMode,
    hitFlash: spec.hitFlash,
    skeletonMode: isSkeletonMode,
  });
  const faceMat = trackMat(faceSdf.material);

  const headGeo = createAnimeHeadGeometry(isFemale);
  // Thin 0.0022 warm chestnut-umber tinted outline around the anime face for ultra-clean HoYoverse close-ups
  const headMesh = addOutlinedMesh(head, headGeo, faceMat, 0.0022, skinOutlineMat);
  headMesh.position.set(0, 0.102, 0.005);

  const earGeo = trackGeo(new THREE.SphereGeometry(0.019, 12, 10));
  earGeo.scale(0.36, 1.02, 0.65);
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.position.set(side * (isFemale ? 0.082 : 0.088), 0.098, -0.004);
    head.add(ear);
  }

  // Sculpted 3D Face Accessories (Masker, Menpo Besi, Penutup Mata)
  const faceAcc: FaceAccessoryType = app.faceAccessory ?? 'tidak_ada';
  if (faceAcc === 'masker' || faceAcc === 'menpo_besi') {
    const maskMat =
      faceAcc === 'menpo_besi'
        ? makeToonMat('#334155', {
            accentColor: chestAccent,
            finish: 'metallic',
            tier: 'iron',
            polygonOffset: true,
          })
        : makeToonMat(chestPrimary || '#1E293B', {
            accentColor: chestAccent,
            finish: 'fabric',
            polygonOffset: true,
          });
    const jawMaskGeo = createLoftedGeometry([
      { y: -0.01, rx: isFemale ? 0.06 : 0.068, rz: isFemale ? 0.08 : 0.086, cz: 0.014 },
      { y: 0.042, rx: isFemale ? 0.082 : 0.088, rz: isFemale ? 0.096 : 0.104, cz: 0.014, frontPeak: 0.01 },
      { y: 0.09, rx: isFemale ? 0.086 : 0.092, rz: isFemale ? 0.098 : 0.106, cz: 0.01, frontPeak: 0.014 },
    ]);
    addOutlinedMesh(head, jawMaskGeo, maskMat, 0.003);
  } else if (faceAcc === 'pelindung_mata') {
    const patch = addOutlinedMesh(head, new THREE.SphereGeometry(0.025, 12, 10), darkUnderMat, 0.0025);
    patch.scale.set(1.15, 0.85, 0.45);
    patch.position.set(0.032, 0.11, 0.092);
    const strap = addOutlinedMesh(
      head,
      new THREE.TorusGeometry(isFemale ? 0.088 : 0.094, 0.006, 6, 20),
      darkUnderMat,
      0.0022
    );
    strap.position.set(0, 0.12, 0.004);
    strap.rotation.set(Math.PI / 2 - 0.18, 0, -0.22);
  }

  // Forehead Headband (dahi / miring)
  if (hbStyle === 'dahi' || hbStyle === 'miring') {
    const bandGroup = new THREE.Group();
    bandGroup.position.set(0, 0.154, 0.005);
    if (hbStyle === 'miring') bandGroup.rotation.z = 0.16;
    head.add(bandGroup);

    const clothBandGeo = createLoftedGeometry([
      { y: -0.018, rx: isFemale ? 0.085 : 0.091, rz: isFemale ? 0.098 : 0.104 },
      { y: 0.018, rx: isFemale ? 0.084 : 0.09, rz: isFemale ? 0.097 : 0.103 },
    ]);
    addOutlinedMesh(bandGroup, clothBandGeo, headbandMat, 0.003);

    const metalPlate = addOutlinedMesh(
      bandGroup,
      createLoftedGeometry([
        { y: -0.015, rx: 0.04, rz: 0.009 },
        { y: 0.015, rx: 0.04, rz: 0.009 },
      ], 14),
      metalMat,
      0.0026
    );
    metalPlate.position.set(0, 0, isFemale ? 0.097 : 0.103);
  }

  // =========================================================================
  // 4. ALL 20 PROPORTIONAL LAYERED 3D ANIME HAIRSTYLES (RAIDEN & ZHONGLI POLISH)
  // =========================================================================
  const hairStyle = (app.hairStyle ?? 0) % 10;
  // Contoured full-coverage anime hair volume dome matching headMesh center (zero skull poke-through!)
  const hairDomeGeo = createAnimeHairVolumeGeo(isFemale);
  const hairCap = addOutlinedMesh(head, hairDomeGeo, hairMat, 0.0024);
  hairCap.position.set(0, 0.102, 0.005);

  const addLock = (
    parent: THREE.Object3D,
    len: number,
    width: number,
    thick: number,
    pos: [number, number, number],
    rot: [number, number, number],
    curveZ = 0.024,
    curveX = 0
  ) => {
    const geo = createCurvedHairLock(len, width, thick, curveZ, curveX);
    const lock = addOutlinedMesh(parent, geo, hairMat, 0.0018);
    lock.position.set(pos[0], pos[1], pos[2]);
    lock.rotation.set(rot[0], rot[1], rot[2]);
    return lock;
  };

  // Sculpted nape layering behind the ears so every style looks finished from side-profile & back views
  const addOccipitalLayer = (length: number, spreadZ = -0.02) => {
    const count = 5;
    for (let k = 0; k < count; k++) {
      const frac = (k / (count - 1)) * 2 - 1; // -1..+1
      const ang = frac * 1.05;
      const radX = isFemale ? 0.088 : 0.094;
      const radZ = isFemale ? 0.096 : 0.102;
      addLock(
        head,
        length * (1 - Math.abs(frac) * 0.14),
        isFemale ? 0.048 : 0.052,
        0.026,
        [Math.sin(ang) * radX, isFemale ? 0.145 : 0.15, -Math.cos(ang) * radZ],
        [0.12, 0, Math.sin(ang) * 0.12],
        spreadZ
      );
    }
  };

  const bangY = isFemale ? 0.214 : 0.22;
  const bangZ = isFemale ? 0.092 : 0.098;
  const templeX = isFemale ? 0.088 : 0.094;

  if (isFemale) {
    // Neat layered Raiden-proportioned front bangs + cheek-framing locks (always clear of forehead!)
    if (hairStyle === 0) {
      // Classic smooth Raiden-inspired parted bangs with central tapered wisp + graceful long side locks
      addLock(head, 0.096, 0.032, 0.02, [0, bangY, bangZ + 0.004], [-0.16, 0, 0.04], 0.024, 0.006);
      for (const side of [-1, 1]) {
        addLock(head, 0.104, 0.042, 0.022, [side * 0.032, bangY - 0.002, bangZ - 0.002], [-0.15, 0, side * 0.14], 0.025, side * 0.008);
        addLock(head, 0.112, 0.04, 0.022, [side * 0.062, bangY - 0.01, bangZ - 0.018], [-0.1, 0, side * 0.18], 0.024, side * 0.01);
        addLock(head, 0.25, 0.04, 0.024, [side * templeX, 0.188, 0.044], [0.04, 0, side * 0.06], 0.022, -side * 0.01);
      }
    } else if (hairStyle === 7) {
      // Center-parted curtain bangs + sleek framing cheek locks
      for (const side of [-1, 1]) {
        addLock(head, 0.135, 0.044, 0.024, [side * 0.026, bangY, bangZ], [-0.14, 0, side * 0.3], 0.026, side * 0.018);
        addLock(head, 0.125, 0.04, 0.022, [side * 0.056, bangY - 0.008, bangZ - 0.014], [-0.1, 0, side * 0.22], 0.024, side * 0.012);
        addLock(head, 0.2, 0.038, 0.022, [side * templeX, 0.185, 0.044], [0.05, 0, side * 0.12], 0.02);
      }
    } else {
      // Proportional arched anime bangs + delicate side framing locks
      for (let i = -2; i <= 2; i++) {
        const len = 0.094 + (2 - Math.abs(i)) * 0.012;
        addLock(
          head,
          len,
          0.036,
          0.02,
          [i * 0.028, bangY - Math.abs(i) * 0.003, bangZ - Math.abs(i) * 0.01],
          [-0.17, 0, i * 0.13],
          0.026
        );
      }
      for (const side of [-1, 1]) {
        addLock(head, 0.21, 0.038, 0.022, [side * templeX, 0.186, 0.042], [0.04, 0, side * 0.08], 0.02, -side * 0.008);
      }
    }

    // Back hair silhouettes for all 10 female styles
    if (hairStyle === 1) {
      addOccipitalLayer(0.14, -0.018);
      const tie = addOutlinedMesh(hairBack1, new THREE.TorusGeometry(0.03, 0.01, 8, 16), outfitAccMat, 0.002);
      tie.position.set(0, 0.068, -0.022);
      addLock(hairBack1, 0.36, 0.094, 0.062, [0, 0.068, -0.03], [0.2, 0, 0], -0.032);
      addLock(hairBack2, 0.34, 0.074, 0.048, [0, 0.02, -0.022], [0.1, 0, 0], -0.024);
    } else if (hairStyle === 3) {
      // Iconic Raiden-style long thick sculpted royal braid + golden fan-hairpin & crimson cord!
      addOccipitalLayer(0.15, -0.018);
      const fanPin = addOutlinedMesh(
        head,
        new THREE.CylinderGeometry(0.056, 0.01, 0.008, 12, 1, false, -0.85, 1.7),
        goldMat,
        0.0018
      );
      fanPin.rotation.set(Math.PI * 0.5, 0.35, -0.42);
      fanPin.position.set(0.082, 0.184, -0.038);

      const hairCord = addOutlinedMesh(hairBack1, new THREE.TorusGeometry(0.036, 0.0085, 8, 16), waistPrimMat, 0.0018);
      hairCord.rotation.x = Math.PI / 2;
      hairCord.position.set(0, 0.044, -0.028);

      for (let b = 0; b < 7; b++) {
        const seg = addOutlinedMesh(
          b < 4 ? hairBack1 : hairBack2,
          new THREE.SphereGeometry(0.038 - b * 0.0032, 14, 10),
          hairMat,
          0.0022
        );
        seg.scale.set(1.04, 1.38, 0.88);
        seg.position.set(0, b < 4 ? 0.026 - b * 0.072 : -0.02 - (b - 4) * 0.072, -0.028);
      }
      const braidCuff = addOutlinedMesh(hairBack2, new THREE.CylinderGeometry(0.018, 0.016, 0.032, 10), goldMat, 0.0016);
      braidCuff.position.set(0, -0.22, -0.028);
    } else if (hairStyle === 4) {
      // Clean chin-length kunoichi bob
      addOccipitalLayer(0.175, -0.022);
    } else if (hairStyle === 5) {
      addOccipitalLayer(0.135, -0.016);
      for (const side of [-1, 1]) {
        const tie = addOutlinedMesh(head, new THREE.TorusGeometry(0.025, 0.009, 8, 14), outfitAccMat, 0.002);
        tie.position.set(side * 0.098, 0.185, -0.032);
        addLock(hairBack1, 0.38, 0.07, 0.052, [side * 0.098, 0.068, 0.032], [0.18, 0, side * 0.22], -0.028, side * 0.032);
      }
    } else if (hairStyle === 6) {
      addOccipitalLayer(0.13, -0.016);
      for (const side of [-1, 1]) {
        const bun = addOutlinedMesh(head, new THREE.SphereGeometry(0.054, 16, 14), hairMat, 0.0024);
        bun.position.set(side * 0.096, 0.208, -0.034);
        const ribbon = addOutlinedMesh(head, new THREE.TorusGeometry(0.04, 0.009, 8, 16), outfitAccMat, 0.002);
        ribbon.position.set(side * 0.084, 0.2, -0.03);
        ribbon.rotation.y = side * 0.7;
      }
    } else if (hairStyle === 8) {
      addOccipitalLayer(0.16, -0.02);
      for (let a = -3; a <= 3; a++) {
        const ang = a * 0.42;
        addLock(
          hairBack1,
          0.24 + (a % 2 === 0 ? 0.05 : 0),
          0.052,
          0.028,
          [Math.sin(ang) * 0.072, 0.055, -0.016 - Math.cos(ang) * 0.022],
          [0.24, 0, Math.sin(ang) * 0.24],
          -0.028
        );
      }
    } else if (hairStyle === 9) {
      addOccipitalLayer(0.135, -0.016);
      const chignon = addOutlinedMesh(head, new THREE.SphereGeometry(0.064, 16, 14), hairMat, 0.0024);
      chignon.position.set(-0.074, 0.155, -0.082);
      const pin = addOutlinedMesh(head, new THREE.CylinderGeometry(0.005, 0.0035, 0.22, 8), goldMat, 0.0016);
      pin.position.set(-0.074, 0.18, -0.082);
      pin.rotation.z = 0.65;
      const flower = addOutlinedMesh(head, new THREE.OctahedronGeometry(0.024, 0), outfitAccMat, 0.0018);
      flower.position.set(-0.128, 0.226, -0.076);
    } else {
      // Long flowing royal kunoichi hair cascading past waist (Styles 0, 2, 7)
      addOccipitalLayer(0.17, -0.018);
      const spread = hairStyle === 2 ? 0.038 : 0.024;
      for (const sx of [-0.062, 0, 0.062]) {
        addLock(hairBack1, 0.35, 0.092, 0.05, [sx, 0.058, -0.022], [0.15, 0, sx * 0.75], -spread);
        addLock(hairBack2, 0.34, 0.076, 0.042, [sx * 1.1, 0.02, -0.022], [0.1, 0, sx * 0.55], -spread * 0.7);
      }
    }
  } else {
    // ALL 10 MALE HAIRSTYLES (Tailored Zhongli-proportioned parted bangs, layered nape & sleek tail!)
    addOccipitalLayer(hairStyle === 5 ? 0.115 : 0.15, -0.018);

    if (hairStyle === 1) {
      // Samurai top-knot + neat framing bangs
      for (const side of [-1, 1]) {
        addLock(head, 0.105, 0.038, 0.02, [side * 0.036, bangY - 0.004, bangZ - 0.004], [-0.14, 0, side * 0.22], 0.024);
        addLock(head, 0.135, 0.034, 0.02, [side * templeX, 0.184, 0.044], [-0.04, 0, side * 0.1], 0.018);
      }
      const knotTie = addOutlinedMesh(head, new THREE.TorusGeometry(0.026, 0.0085, 8, 14), outfitAccMat, 0.002);
      knotTie.position.set(0, 0.214, -0.066);
      addLock(hairBack1, 0.3, 0.072, 0.054, [0, 0.105, -0.018], [0.46, 0, 0], -0.028);
    } else if (hairStyle === 3) {
      // Signature Zhongli aristocratic parted bangs + sleek low nape ponytail with amber ombre tips
      addLock(head, 0.112, 0.036, 0.022, [-0.014, bangY, bangZ + 0.004], [-0.16, 0, 0.12], 0.028, 0.01);
      for (const side of [-1, 1]) {
        addLock(head, 0.116, 0.044, 0.022, [side * 0.036, bangY - 0.002, bangZ - 0.004], [-0.14, 0, side * 0.2], 0.026, side * 0.012);
        addLock(head, 0.125, 0.04, 0.022, [side * 0.068, bangY - 0.01, bangZ - 0.018], [-0.08, 0, side * 0.16], 0.024);
        addLock(head, 0.185, 0.04, 0.024, [side * templeX, 0.182, 0.042], [0.05, 0, side * 0.1], 0.02);
      }
      const tie = addOutlinedMesh(hairBack1, new THREE.TorusGeometry(0.022, 0.007, 8, 14), goldMat, 0.0016);
      tie.rotation.x = Math.PI / 2;
      tie.position.set(0, 0.022, -0.024);
      addLock(hairBack1, 0.36, 0.062, 0.044, [0, 0.025, -0.024], [0.16, 0, 0], -0.028);
      addLock(hairBack2, 0.28, 0.046, 0.032, [0, 0.02, -0.024], [0.12, 0, 0], -0.022);
    } else if (hairStyle === 4) {
      // Sleek asymmetrical eye-swept bangs + layered nape
      addLock(head, 0.145, 0.056, 0.026, [-0.02, bangY + 0.002, bangZ + 0.004], [-0.16, 0, 0.38], 0.028, 0.028);
      addLock(head, 0.135, 0.048, 0.024, [0.038, bangY - 0.004, bangZ - 0.002], [-0.14, 0, 0.22], 0.026, 0.02);
      addLock(head, 0.155, 0.04, 0.022, [templeX, 0.184, 0.042], [0.04, 0, 0.08], 0.02);
      addLock(head, 0.13, 0.036, 0.022, [-templeX, 0.184, 0.042], [0.04, 0, -0.08], 0.02);
      addLock(hairBack1, 0.25, 0.076, 0.044, [0, 0.035, -0.02], [0.22, 0, 0], -0.022);
    } else if (hairStyle === 5) {
      // Crisp short layered tactical cut
      for (let i = -2; i <= 2; i++) {
        addLock(
          head,
          0.078,
          0.04,
          0.022,
          [i * 0.03, bangY - Math.abs(i) * 0.003, bangZ - Math.abs(i) * 0.01],
          [-0.2, 0, i * 0.09],
          0.024
        );
      }
      for (const side of [-1, 1]) {
        addLock(head, 0.105, 0.034, 0.02, [side * templeX, 0.182, 0.042], [0.02, 0, side * 0.08], 0.018);
      }
    } else if (hairStyle === 6) {
      // Dynamic layered anime spikes (cleanly proportional, zero chaos)
      for (let i = -2; i <= 2; i++) {
        addLock(
          head,
          0.112,
          0.04,
          0.024,
          [i * 0.03, bangY, bangZ - Math.abs(i) * 0.01],
          [-0.18, 0, i * 0.18],
          0.026
        );
      }
      addLock(head, 0.165, 0.062, 0.044, [0, 0.222, -0.008], [Math.PI - 0.35, 0, 0], 0.024);
      for (const side of [-1, 1]) {
        addLock(head, 0.145, 0.052, 0.04, [side * 0.066, 0.205, -0.018], [Math.PI - 0.45, 0, -side * 0.46], 0.022);
        addLock(head, 0.14, 0.048, 0.036, [side * 0.084, 0.168, -0.052], [Math.PI - 0.85, 0, -side * 0.68], 0.02);
      }
    } else if (hairStyle === 7) {
      // Refined center-parted scholar/strategist cut
      for (const side of [-1, 1]) {
        addLock(head, 0.126, 0.046, 0.024, [side * 0.03, bangY, bangZ], [-0.14, 0, side * 0.28], 0.026, side * 0.016);
        addLock(head, 0.145, 0.04, 0.022, [side * templeX, 0.184, 0.042], [0.04, 0, side * 0.1], 0.02);
      }
      addLock(hairBack1, 0.23, 0.09, 0.044, [0, 0.035, -0.02], [0.2, 0, 0], -0.02);
    } else if (hairStyle === 8) {
      // Swept warrior crest + framed temple bangs
      for (const side of [-1, 1]) {
        addLock(head, 0.1, 0.038, 0.022, [side * 0.038, bangY - 0.004, bangZ - 0.006], [-0.16, 0, side * 0.2], 0.024);
      }
      for (let k = 0; k < 4; k++) {
        addLock(head, 0.135, 0.046, 0.046, [0, 0.22 - k * 0.014, 0.042 - k * 0.048], [Math.PI - 0.28 - k * 0.36, 0, 0], 0.022);
      }
    } else if (hairStyle === 9) {
      // Swept-back nobleman cut + long sleek tail
      for (const sx of [-0.052, 0, 0.052]) {
        addLock(head, 0.15, 0.052, 0.032, [sx, 0.222, 0.034], [Math.PI - 1.18, 0, sx * 1.4], 0.024);
      }
      for (const side of [-1, 1]) {
        addLock(head, 0.12, 0.036, 0.02, [side * templeX, 0.184, 0.042], [0.04, 0, side * 0.1], 0.018);
      }
      addLock(hairBack1, 0.31, 0.06, 0.04, [0, 0.032, -0.02], [0.26, 0, 0], -0.024);
    } else {
      // Default Styles 0 & 2: Zhongli-proportioned layered parted bangs, framed temples & refined low nape tail!
      const messy = hairStyle === 2 ? 0.12 : 0;
      for (let i = -2; i <= 2; i++) {
        addLock(
          head,
          0.104 + (2 - Math.abs(i)) * 0.014,
          0.04,
          0.024,
          [i * 0.03, bangY - Math.abs(i) * 0.003, bangZ - Math.abs(i) * 0.01],
          [-0.19, 0, i * (0.2 + messy)],
          0.028
        );
      }
      for (const side of [-1, 1]) {
        addLock(head, 0.148, 0.038, 0.022, [side * templeX, 0.184, 0.044], [0.02, 0, side * 0.1], 0.02);
        addLock(head, 0.13, 0.05, 0.034, [side * 0.072, 0.195, -0.034], [Math.PI - 0.62, 0, -side * 0.58], 0.02);
      }
      addLock(head, 0.135, 0.056, 0.038, [0, 0.214, -0.024], [Math.PI - 0.52, 0, messy], 0.02);
      // Zhongli-inspired sleek low nape tail accent
      addLock(hairBack1, 0.27, 0.054, 0.036, [0, 0.026, -0.02], [0.22, 0, 0], -0.022);
    }
  }

  // =========================================================================
  // 5. ALL 8 3D HEADGEAR TYPES
  // =========================================================================
  const headgear: HeadgearType = spec.hideHeadgear ? 'tidak_ada' : app.headgear ?? 'tidak_ada';
  if (headgear === 'topi_ronin' || headgear === 'topi_kage') {
    const brimR = headgear === 'topi_kage' ? 0.23 : 0.26;
    const hatGeo = new THREE.ConeGeometry(brimR, 0.125, headgear === 'topi_kage' ? 6 : 28);
    const hat = addOutlinedMesh(head, hatGeo, headgearPrimMat, 0.0038);
    hat.position.set(0, 0.238, 0);
    const rimRing = addOutlinedMesh(
      head,
      new THREE.TorusGeometry(brimR * 0.96, 0.009, 10, headgear === 'topi_kage' ? 6 : 28),
      headgearAccMat,
      0.0028
    );
    rimRing.rotation.x = Math.PI / 2;
    rimRing.position.set(0, 0.176, 0);
  } else if (headgear === 'topeng_anbu') {
    const maskGeo = new THREE.SphereGeometry(
      0.094,
      24,
      18,
      -Math.PI * 0.4,
      Math.PI * 0.8,
      Math.PI * 0.18,
      Math.PI * 0.65
    );
    const mask = addOutlinedMesh(head, maskGeo, makeToonMat('#F8FAFC'), 0.0034);
    mask.position.set(0, 0.102, 0.022);
    for (const side of [-1, 1]) {
      const ear = addOutlinedMesh(head, new THREE.ConeGeometry(0.025, 0.066, 6), headgearAccMat, 0.0028);
      ear.position.set(side * 0.06, 0.2, 0.072);
      ear.rotation.z = -side * 0.24;
    }
  } else if (headgear === 'helm_samurai') {
    const domeGeo = new THREE.SphereGeometry(0.112, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.56);
    const dome = addOutlinedMesh(head, domeGeo, headgearPrimMat, 0.0038);
    dome.position.set(0, 0.126, -0.005);
    for (const side of [-1, 1]) {
      const horn = addOutlinedMesh(head, createCurvedHairLock(0.135, 0.024, 0.012, 0.018), headgearAccMat, 0.0028);
      horn.position.set(side * 0.02, 0.198, 0.09);
      horn.rotation.set(Math.PI, 0, -side * 0.52);
    }
    const shikoro = addOutlinedMesh(
      head,
      new THREE.CylinderGeometry(0.106, 0.136, 0.082, 20, 1, true, Math.PI * 0.6, Math.PI * 1.8),
      headgearPrimMat,
      0.003
    );
    shikoro.position.set(0, 0.074, -0.02);
  } else if (headgear === 'helm_tenno') {
    const domeGeo = new THREE.SphereGeometry(0.114, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.58);
    const dome = addOutlinedMesh(head, domeGeo, headgearPrimMat, 0.0036);
    dome.position.set(0, 0.126, -0.004);
    const visorMat = makeToonMat(spec.headgearAccent || chestAccent || '#E879F9', {
      emissive: spec.headgearAccent || chestAccent || '#E879F9',
      emissiveIntensity: 0.9,
      polygonOffset: true,
    });
    const visorGeo = new THREE.CylinderGeometry(
      isFemale ? 0.092 : 0.098,
      isFemale ? 0.094 : 0.1,
      0.026,
      20,
      1,
      true,
      -Math.PI * 0.36,
      Math.PI * 0.72
    );
    const visor = addOutlinedMesh(head, visorGeo, visorMat, 0.0022);
    visor.position.set(0, 0.145, 0.008);
    const crest = addOutlinedMesh(head, new THREE.OctahedronGeometry(0.028, 0), visorMat, 0.0022);
    crest.scale.set(0.65, 1.5, 0.45);
    crest.position.set(0, 0.215, 0.088);
  } else if (headgear === 'tanduk_oni') {
    for (const side of [-1, 1]) {
      const horn = addOutlinedMesh(head, createCurvedHairLock(0.125, 0.032, 0.032, -0.022), headgearAccMat, 0.003);
      horn.position.set(side * 0.052, 0.185, 0.045);
      horn.rotation.set(Math.PI - 0.35, 0, -side * 0.34);
    }
  } else if (headgear === 'tudung_bayangan') {
    const hoodGeo = new THREE.SphereGeometry(0.122, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.72);
    const hood = addOutlinedMesh(head, hoodGeo, headgearPrimMat, 0.004);
    hood.position.set(0, 0.12, -0.014);
  }

  // =========================================================================
  // 6. TALL-ANIME ARMS, SLEEVES, SCULPTED HANDS & MODULAR PAULDRONS
  // =========================================================================
  const buildArm = (
    clavicleBone: THREE.Group,
    shoulderBone: THREE.Group,
    upperBone: THREE.Group,
    foreBone: THREE.Group,
    handBone: THREE.Group,
    thumbBone: THREE.Group,
    fingersBone: THREE.Group,
    side: -1 | 1
  ) => {
    // Smooth tapered anatomical clavicle-to-deltoid shoulder slope (eliminates blunt joint steps)
    const clavSpan = m.shoulderX - clavX;
    const clavBridgeGeo = createLoftedGeometry([
      { y: 0, rx: isFemale ? 0.028 : 0.044, rz: isFemale ? 0.032 : 0.046 },
      { y: clavSpan * 0.55, rx: isFemale ? 0.03 : 0.046, rz: isFemale ? 0.034 : 0.048 },
      { y: clavSpan * 1.02, rx: isFemale ? 0.034 : 0.052, rz: isFemale ? 0.036 : 0.054 },
    ], 16);
    clavBridgeGeo.rotateZ(-side * Math.PI * 0.5);
    const clavBridge = addOutlinedMesh(
      clavicleBone,
      clavBridgeGeo,
      isFemale && armorStyle === 'standar' ? skinMat : outfitPrimMat,
      0.0018
    );
    clavBridge.position.set(0, -0.008, -0.004);

    const deltR = isFemale ? 0.04 : 0.06;
    const deltGeo = new THREE.SphereGeometry(deltR, 20, 16);
    deltGeo.scale(1.04, 1.1, 0.96);
    const delt = addOutlinedMesh(upperBone, deltGeo, outfitPrimMat, 0.0024);
    delt.position.set(side * 0.004, -0.014, 0);

    const armLen = m.upperArmLen;
    const uRx = isFemale ? 0.035 : 0.054;
    const upperArmGeo = createLoftedGeometry([
      { y: -armLen, rx: uRx * 0.78, rz: uRx * 0.78 },
      { y: -armLen * 0.56, rx: uRx * 1.04, rz: uRx * 1.06, frontPeak: isFemale ? 0.003 : 0.01 },
      { y: -armLen * 0.18, rx: uRx * 1.0, rz: uRx * 0.98 },
      { y: 0, rx: uRx * 0.86, rz: uRx * 0.86 },
    ]);
    // Zhongli wears tailored long coat sleeves; Raiden wears elegant kimono sleeves
    addOutlinedMesh(upperBone, upperArmGeo, outfitPrimMat, 0.0034);

    // Smooth elbow joint cap
    const elbowCap = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(uRx * 0.8, 14, 12)),
      isFemale ? skinMat : outfitPrimMat
    );
    foreBone.add(elbowCap);

    const fLen = m.forearmLen;
    const fRx = isFemale ? 0.031 : 0.047;
    const forearmGeo = createLoftedGeometry([
      { y: -fLen, rx: fRx * 0.62, rz: fRx * 0.6 },
      { y: -fLen * 0.48, rx: fRx * 0.9, rz: fRx * 0.88 },
      { y: -fLen * 0.18, rx: fRx * 1.02, rz: fRx * 1.0 },
      { y: 0, rx: fRx * 0.84, rz: fRx * 0.84 },
    ]);
    addOutlinedMesh(foreBone, forearmGeo, isFemale ? skinMat : outfitPrimMat, 0.0032);

    // Raiden-archetype flared kimono hanging sleeve drape on upper forearm!
    if (isFemale && armorStyle === 'standar') {
      const sleeveDrape = addOutlinedMesh(
        foreBone,
        createTaperedRibbonGeo(0.065, 0.115, 0.24, 0.022, -0.025),
        outfitPrimMat,
        0.003
      );
      sleeveDrape.position.set(0, -0.02, -0.028);
      sleeveDrape.rotation.x = 0.18;
    }

    // Modular Vambrace / Forearm Armor Overlays (all 6 VambraceVisualStyle variants!)
    const vStyle = spec.vambraceStyle;
    const vambGeo = createLoftedGeometry([
      { y: -fLen * 0.96, rx: fRx * 0.78, rz: fRx * 0.76 },
      { y: -fLen * 0.54, rx: fRx * 1.06, rz: fRx * 1.04 },
      { y: -fLen * 0.24, rx: fRx * 1.12, rz: fRx * 1.08 },
    ]);
    addOutlinedMesh(foreBone, vambGeo, vambPrimMat, 0.0032);

    if (vStyle === 'pelat_shinobi' || vStyle === 'sarung_samurai') {
      // Forged outer forearm plate + kote elbow/wrist guard
      const outerPlate = addOutlinedMesh(
        foreBone,
        createTaperedRibbonGeo(fRx * 1.35, fRx * 1.05, fLen * 0.66, 0.016, 0.012),
        vStyle === 'sarung_samurai' ? vambAccMat : vambPrimMat,
        0.0026
      );
      outerPlate.position.set(side * fRx * 0.68, -fLen * 0.24, 0.012);
      outerPlate.rotation.y = side * 0.95;
    } else if (vStyle === 'cakar_wyvern') {
      // Monster-hunt twin forearm talons / beast spikes
      for (let sp = 0; sp < 2; sp++) {
        const talon = addOutlinedMesh(
          foreBone,
          createCurvedHairLock(0.095, 0.024, 0.018, -0.018),
          vambAccMat,
          0.0026
        );
        talon.position.set(side * (fRx * 0.92), -fLen * (0.42 + sp * 0.24), -0.012);
        talon.rotation.set(Math.PI * 0.78, 0, -side * 0.68);
      }
    } else if (vStyle === 'lengan_tenno') {
      // Floating glowing chakra wrist & forearm conduit rings
      const glowMat = makeToonMat(spec.vambraceAccent || chestAccent, {
        emissive: spec.vambraceAccent || chestAccent,
        emissiveIntensity: 0.9,
      });
      for (const frac of [0.35, 0.72]) {
        const ring = addOutlinedMesh(
          foreBone,
          new THREE.TorusGeometry(fRx * 1.24, 0.007, 8, 18),
          glowMat,
          0.0022
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.set(0, -fLen * frac, 0);
      }
    } else if (vStyle === 'bracer_kage') {
      // Ornate Kage double gold cuff trim
      for (const frac of [0.28, 0.84]) {
        const cuff = addOutlinedMesh(
          foreBone,
          new THREE.TorusGeometry(fRx * 1.08, 0.008, 8, 18),
          goldMat,
          0.0024
        );
        cuff.rotation.x = Math.PI / 2;
        cuff.position.set(0, -fLen * frac, 0);
      }
    } else {
      // Classic shinobi wrap cuff accent
      const vambTrim = addOutlinedMesh(
        foreBone,
        new THREE.TorusGeometry(fRx * 0.98, 0.0065, 8, 18),
        isFemale ? goldMat : vambAccMat,
        0.0024
      );
      vambTrim.rotation.x = Math.PI / 2;
      vambTrim.position.set(0, -fLen * 0.34, 0);
    }

    // Slender sculpted organic gloved hand with articulated Skowt.cc thumb + 4-finger cascade
    const palmGeo = createLoftedGeometry([
      { y: -0.062, rx: isFemale ? 0.022 : 0.029, rz: isFemale ? 0.014 : 0.019, cz: 0.005 },
      { y: -0.032, rx: isFemale ? 0.025 : 0.033, rz: isFemale ? 0.019 : 0.024, cz: 0.003 },
      { y: 0, rx: isFemale ? 0.019 : 0.026, rz: isFemale ? 0.018 : 0.023 },
    ], 16);
    addOutlinedMesh(handBone, palmGeo, darkUnderMat, 0.0026);

    // Articulated 3D thumb attached to thumbBone
    const thumbR = isFemale ? 0.0064 : 0.0084;
    const thumbLen = isFemale ? 0.026 : 0.032;
    const thumbGeo = new THREE.CapsuleGeometry(thumbR, thumbLen, 6, 8);
    const thumbMesh = addOutlinedMesh(thumbBone, thumbGeo, darkUnderMat, 0.0018);
    thumbMesh.position.set(-side * 0.004, -thumbLen * 0.55, 0.008);
    thumbMesh.rotation.set(-0.32, 0, side * 0.38);

    // Articulated 4 slender 3D fingers (index, middle, ring, pinky) with natural length & curve cascade
    const fingerSpecs = [
      { x: -side * (isFemale ? 0.0135 : 0.0175), z: 0.0045, len: isFemale ? 0.036 : 0.044, r: isFemale ? 0.0046 : 0.0059, baseCurl: -0.14 },
      { x: -side * (isFemale ? 0.0045 : 0.0058), z: 0.0055, len: isFemale ? 0.04 : 0.049, r: isFemale ? 0.0047 : 0.006, baseCurl: -0.2 },
      { x: side * (isFemale ? 0.0048 : 0.006), z: 0.0038, len: isFemale ? 0.037 : 0.045, r: isFemale ? 0.0044 : 0.0057, baseCurl: -0.28 },
      { x: side * (isFemale ? 0.0132 : 0.0168), z: 0.001, len: isFemale ? 0.029 : 0.036, r: isFemale ? 0.004 : 0.0052, baseCurl: -0.35 },
    ];
    for (const fs of fingerSpecs) {
      const fMesh = addOutlinedMesh(
        fingersBone,
        new THREE.CapsuleGeometry(fs.r, fs.len * 0.72, 5, 8),
        darkUnderMat,
        0.0014
      );
      fMesh.position.set(fs.x, -fs.len * 0.48, fs.z);
      fMesh.rotation.x = fs.baseCurl;
    }

    if (side === -1 && spec.ringColor) {
      const gem = new THREE.Mesh(
        trackGeo(new THREE.OctahedronGeometry(0.013, 0)),
        makeToonMat(spec.ringColor, { emissive: spec.ringColor, emissiveIntensity: 0.65 })
      );
      gem.position.set(-0.018, -0.046, 0.024);
      handBone.add(gem);
    }

    // Modular Shoulder Pauldrons (all 6 ShoulderVisualStyle variants!)
    const shStyle = mod?.shoulderStyle ?? 'tidak_ada';
    if (shStyle !== 'tidak_ada') {
      const pScale = isFemale ? 0.82 : 1.04;
      if (shStyle === 'pelat_shinobi') {
        // Sleek tapered low-drag shinobi shoulder guard
        const plateGeo = createLoftedGeometry([
          { y: -0.065 * pScale, rx: 0.056 * pScale, rz: 0.066 * pScale },
          { y: 0.0, rx: 0.052 * pScale, rz: 0.062 * pScale },
          { y: 0.046 * pScale, rx: 0.038 * pScale, rz: 0.046 * pScale },
        ], 16);
        const plate = addOutlinedMesh(shoulderBone, plateGeo, shoulderPrimMat, 0.003);
        plate.position.set(side * 0.036, 0.016, 0);
        plate.rotation.z = -side * 0.34;
        const accentStripe = addOutlinedMesh(
          plate,
          new THREE.TorusGeometry(0.055 * pScale, 0.006 * pScale, 8, 16),
          shoulderAccMat,
          0.0022
        );
        accentStripe.rotation.x = Math.PI / 2;
        accentStripe.position.set(0, -0.05 * pScale, 0);
      } else if (shStyle === 'bahu_samurai') {
        // Classic 3-tier layered samurai sode plates with lacing trim
        for (let tierIdx = 0; tierIdx < 3; tierIdx++) {
          const sodeTier = addOutlinedMesh(
            shoulderBone,
            createTaperedRibbonGeo(
              (0.115 + tierIdx * 0.012) * pScale,
              (0.125 + tierIdx * 0.014) * pScale,
              0.052 * pScale,
              0.016 * pScale,
              0.014
            ),
            tierIdx === 1 ? shoulderSecMat : shoulderPrimMat,
            0.0028
          );
          sodeTier.position.set(
            side * (0.048 + tierIdx * 0.008) * pScale,
            (0.045 - tierIdx * 0.044) * pScale,
            0
          );
          sodeTier.rotation.set(0, side * Math.PI * 0.5, -side * 0.22);
        }
        const capTrim = addOutlinedMesh(
          shoulderBone,
          new THREE.TorusGeometry(0.056 * pScale, 0.008 * pScale, 8, 16),
          shoulderAccMat,
          0.0024
        );
        capTrim.rotation.x = Math.PI / 2;
        capTrim.position.set(side * 0.036 * pScale, 0.048 * pScale, 0);
      } else if (shStyle === 'sirip_angin') {
        // Aerodynamic swept twin wind-guardian fins
        for (let f = 0; f < 2; f++) {
          const fin = addOutlinedMesh(
            shoulderBone,
            createCurvedHairLock((0.17 - f * 0.035) * pScale, 0.068 * pScale, 0.022 * pScale, 0.026),
            f === 0 ? shoulderPrimMat : shoulderSecMat,
            0.0028
          );
          fin.position.set(side * (0.032 + f * 0.014), (0.026 - f * 0.02) * pScale, -0.014 * f);
          fin.rotation.set(Math.PI - 0.14 * f, 0, -side * (0.86 + f * 0.22));
        }
      } else if (shStyle === 'tanduk_naga') {
        // Fierce curved obsidian dragon-slayer shoulder horn + base scale cap
        const baseCap = addOutlinedMesh(
          shoulderBone,
          new THREE.SphereGeometry(0.066 * pScale, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6),
          shoulderPrimMat,
          0.0032
        );
        baseCap.position.set(side * 0.026, 0.01, 0);
        const horn = addOutlinedMesh(
          shoulderBone,
          createCurvedHairLock(0.19 * pScale, 0.046 * pScale, 0.038 * pScale, -0.038),
          shoulderAccMat,
          0.003
        );
        horn.position.set(side * 0.042, 0.035, 0.008);
        horn.rotation.set(Math.PI - 0.22, 0, -side * 0.56);
      } else if (shStyle === 'mantel_bulu') {
        // Layered beast-hunter fur mantle tufts
        const fur = addOutlinedMesh(
          shoulderBone,
          new THREE.SphereGeometry(0.08 * pScale, 16, 12),
          shoulderPrimMat,
          0.0036
        );
        fur.scale.set(1.18, 0.78, 1.12);
        fur.position.set(side * 0.022, 0.03, 0);
        const furCollar = addOutlinedMesh(
          shoulderBone,
          new THREE.SphereGeometry(0.064 * pScale, 14, 10),
          shoulderSecMat,
          0.003
        );
        furCollar.scale.set(1.1, 0.72, 1.05);
        furCollar.position.set(side * 0.004, 0.056, -0.02);
      } else if (shStyle === 'segel_kuno') {
        // Ancient heirloom pauldron + engraved floating gold seal ring
        const dome = addOutlinedMesh(
          shoulderBone,
          new THREE.SphereGeometry(0.06 * pScale, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
          shoulderPrimMat,
          0.003
        );
        dome.position.set(side * 0.026, 0.018, 0);
        const ring = addOutlinedMesh(
          shoulderBone,
          new THREE.TorusGeometry(0.072 * pScale, 0.01, 10, 22),
          shoulderAccMat,
          0.0026
        );
        ring.position.set(side * 0.042, 0.04, 0);
        ring.rotation.y = Math.PI / 2;
      }
    }
  };

  buildArm(clavicleL, shoulderL, upperArmL, forearmL, handL, thumbL, fingersL, 1);
  buildArm(clavicleR, shoulderR, upperArmR, forearmR, handR, thumbR, fingersR, -1);

  // =========================================================================
  // 7. LONG GRACEFUL TALL-ANIME LEGS (RAIDEN STOCKINGS / ZHONGLI TAILORED BOOTS)
  // =========================================================================
  const buildLeg = (thighBone: THREE.Group, shinBone: THREE.Group, footBone: THREE.Group) => {
    const tLen = m.thighLen;
    const tRx = isFemale ? 0.064 : 0.075;

    if (isFemale) {
      // Raiden-archetype graceful upper thigh skin + sleek dark thigh-high stockings!
      const upperThighSkin = createLoftedGeometry([
        { y: -tLen * 0.36, rx: tRx * 0.96, rz: tRx * 1.0 },
        { y: -tLen * 0.14, rx: tRx * 1.04, rz: tRx * 1.06 },
        { y: 0.02, rx: tRx * 0.96, rz: tRx * 0.96 },
      ]);
      addOutlinedMesh(thighBone, upperThighSkin, skinMat, 0.0034);

      const lowerThighStocking = createLoftedGeometry([
        { y: -tLen, rx: tRx * 0.62, rz: tRx * 0.64 },
        { y: -tLen * 0.65, rx: tRx * 0.84, rz: tRx * 0.88, frontPeak: 0.008 },
        { y: -tLen * 0.34, rx: tRx * 0.97, rz: tRx * 1.01 },
      ]);
      addOutlinedMesh(thighBone, lowerThighStocking, darkUnderMat, 0.0034);

      // Gold stocking garter accent ring
      const garter = addOutlinedMesh(
        thighBone,
        new THREE.TorusGeometry(tRx * 0.97, 0.006, 8, 22),
        goldMat,
        0.0022
      );
      garter.rotation.x = Math.PI / 2;
      garter.position.set(0, -tLen * 0.35, 0);
    } else {
      // Zhongli-archetype sleek long tailored warrior trousers
      const thighGeo = createLoftedGeometry([
        { y: -tLen, rx: tRx * 0.66, rz: tRx * 0.68 },
        { y: -tLen * 0.46, rx: tRx * 0.96, rz: tRx * 1.02, frontPeak: 0.012 },
        { y: -tLen * 0.14, rx: tRx * 1.04, rz: tRx * 1.06 },
        { y: 0.02, rx: tRx * 0.96, rz: tRx * 0.96 },
      ]);
      addOutlinedMesh(thighBone, thighGeo, darkUnderMat, 0.0036);

      const strap = addOutlinedMesh(
        thighBone,
        new THREE.TorusGeometry(tRx * 0.96, 0.007, 8, 20),
        goldMat,
        0.0022
      );
      strap.rotation.x = Math.PI / 2;
      strap.position.set(0, -tLen * 0.42, 0);
    }

    const kneeCap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(tRx * 0.62, 16, 12)), darkUnderMat);
    shinBone.add(kneeCap);

    const sLen = m.shinLen;
    const sRx = isFemale ? 0.044 : 0.056;
    const shinGeo = createLoftedGeometry([
      { y: -sLen, rx: sRx * 0.56, rz: sRx * 0.6 },
      { y: -sLen * 0.64, rx: sRx * 0.84, rz: sRx * 0.94, backPinch: -0.012 },
      { y: -sLen * 0.28, rx: sRx * 1.02, rz: sRx * 1.06, backPinch: -0.016 },
      { y: 0, rx: sRx * 0.84, rz: sRx * 0.86 },
    ]);
    addOutlinedMesh(shinBone, shinGeo, greavePrimMat, 0.0034);

    // Modular Greaves & Shin Guard Overlays (all 6 GreavesVisualStyle variants!)
    const gStyle = spec.greavesStyle;
    const guardGeo = createTaperedRibbonGeo(sRx * 1.24, sRx * 0.88, sLen * 0.68, 0.018, 0.014);
    const guard = addOutlinedMesh(shinBone, guardGeo, greaveAccMat, 0.0026);
    guard.position.set(0, -sLen * 0.16, sRx * 0.84);

    if (gStyle === 'greaves_samurai') {
      // Sculpted hexagonal samurai knee guard (tateage)
      const kneePlate = addOutlinedMesh(
        shinBone,
        new THREE.CylinderGeometry(sRx * 0.82, sRx * 0.94, 0.085, 6),
        greaveAccMat,
        0.0028
      );
      kneePlate.scale.set(1, 1, 0.55);
      kneePlate.position.set(0, -0.02, sRx * 0.76);
    } else if (gStyle === 'sepatu_cakar') {
      // Monster-hunt beast claw knee fang + boot toe talon
      const kneeFang = addOutlinedMesh(
        shinBone,
        createCurvedHairLock(0.085, 0.028, 0.022, 0.02),
        greaveAccMat,
        0.0026
      );
      kneeFang.position.set(0, -0.03, sRx * 0.9);
      kneeFang.rotation.set(Math.PI + 0.25, 0, 0);
      const toeClaw = addOutlinedMesh(
        footBone,
        new THREE.ConeGeometry(0.016, 0.068, 5),
        greaveAccMat,
        0.0024
      );
      toeClaw.rotation.x = Math.PI * 0.46;
      toeClaw.position.set(0, isFemale ? -0.082 : -0.072, 0.185);
    } else if (gStyle === 'kaki_tenno') {
      // Glowing chakra-infused shin/ankle conduit rings
      const glowMat = makeToonMat(spec.greavesAccent || chestAccent, {
        emissive: spec.greavesAccent || chestAccent,
        emissiveIntensity: 0.9,
      });
      for (const frac of [0.22, 0.82]) {
        const ring = addOutlinedMesh(
          shinBone,
          new THREE.TorusGeometry(sRx * 1.12, 0.0075, 8, 20),
          glowMat,
          0.0022
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.set(0, -sLen * frac, 0);
      }
    } else if (gStyle === 'sepatu_kage') {
      // Ornate Kage double gold cuff bands
      const cuff = addOutlinedMesh(
        shinBone,
        new THREE.TorusGeometry(sRx * 1.06, 0.009, 8, 20),
        goldMat,
        0.0024
      );
      cuff.rotation.x = Math.PI / 2;
      cuff.position.set(0, -sLen * 0.16, 0);
    }

    const bootGeo = createShinobiBootGeo(isFemale);
    addOutlinedMesh(footBone, bootGeo, greavePrimMat, 0.0032);
  };

  buildLeg(thighL, shinL, footL);
  buildLeg(thighR, shinR, footR);

  // =========================================================================
  // 8. MODULAR WAIST OBI / TASSETS / BATTLE SASH (ALL 6 WAIST STYLES)
  // =========================================================================
  const waistStyle = mod?.waistStyle ?? 'standar';
  const obiGeo = createLoftedGeometry([
    { y: 0.025, rx: isFemale ? 0.138 : 0.146, rz: isFemale ? 0.106 : 0.11 },
    { y: 0.115, rx: isFemale ? 0.106 : 0.132, rz: isFemale ? 0.088 : 0.1 },
  ]);
  addOutlinedMesh(pelvis, obiGeo, waistPrimMat, 0.0034);

  if (waistStyle === 'tasset_baja') {
    // Multi-layered steel hip tassets (kusazuri) on left & right hips
    for (const side of [-1, 1]) {
      for (let row = 0; row < 2; row++) {
        const plate = addOutlinedMesh(
          pelvis,
          createTaperedRibbonGeo(0.105, 0.125, 0.13, 0.016, 0.01),
          row === 0 ? waistPrimMat : waistSecMat,
          0.0028
        );
        plate.position.set(side * (isFemale ? 0.128 : 0.142), 0.045 - row * 0.11, 0.015);
        plate.rotation.z = side * (0.18 + row * 0.05);
      }
    }
  } else if (waistStyle === 'jubah_belah') {
    // Sweeping split coattails with accent border
    for (const side of [-1, 1]) {
      const panel = addOutlinedMesh(
        pelvis,
        createTaperedRibbonGeo(0.1, 0.148, 0.46, 0.014, -0.02),
        waistPrimMat,
        0.0032
      );
      panel.position.set(side * (isFemale ? 0.122 : 0.136), 0.04, -0.02);
      panel.rotation.set(0.12, side * 0.18, side * 0.16);
      const border = addOutlinedMesh(
        panel,
        createTaperedRibbonGeo(0.142, 0.15, 0.036, 0.016, 0),
        waistAccMat,
        0.0022
      );
      border.position.set(0, -0.43, 0);
    }
  } else if (waistStyle === 'rumbai_petir') {
    // Segmented hip plates + golden lightning tassels
    for (const side of [-1, 1]) {
      const panel = addOutlinedMesh(
        pelvis,
        createTaperedRibbonGeo(0.088, 0.118, 0.25, 0.016, 0.014),
        waistSecMat,
        0.003
      );
      panel.position.set(side * (isFemale ? 0.126 : 0.138), 0.04, 0.015);
      panel.rotation.z = side * 0.2;
      const tassel = addOutlinedMesh(
        pelvis,
        createCurvedHairLock(0.24, 0.024, 0.02, 0.016),
        waistAccMat,
        0.0024
      );
      tassel.position.set(side * (isFemale ? 0.136 : 0.148), 0.03, 0.068);
      tassel.rotation.z = side * 0.12;
    }
  } else if (waistStyle === 'obi_ekor') {
    const sashTail = addOutlinedMesh(
      pelvis,
      createTaperedRibbonGeo(0.085, 0.052, 0.38, 0.014, 0.024),
      waistSecMat,
      0.003
    );
    sashTail.position.set(0.055, 0.04, 0.108);
    sashTail.rotation.x = -0.14;
    const obiKnotFront = addOutlinedMesh(pelvis, new THREE.SphereGeometry(0.03, 12, 10), waistAccMat, 0.0024);
    obiKnotFront.position.set(0.052, 0.052, 0.114);
  } else if (waistStyle === 'sabuk_pemburu') {
    const buckle = addOutlinedMesh(pelvis, new THREE.BoxGeometry(0.056, 0.044, 0.022), waistAccMat, 0.0024);
    buckle.position.set(0, 0.064, isFemale ? 0.112 : 0.116);
    for (const side of [-1, 1]) {
      const pouch = addOutlinedMesh(
        pelvis,
        createLoftedGeometry([
          { y: -0.038, rx: 0.032, rz: 0.022 },
          { y: 0.038, rx: 0.034, rz: 0.024 },
        ], 14),
        waistSecMat,
        0.0028
      );
      pouch.position.set(side * 0.138, 0.048, 0.052);
    }
  }

  // =========================================================================
  // 9. 3D BACK GEAR
  // =========================================================================
  if (spec.backStyle === 'jubah_angin') {
    addOutlinedMesh(cape1, createTaperedRibbonGeo(0.34, 0.42, 0.46, 0.016, -0.024), backPrimMat, 0.0034);
    addOutlinedMesh(cape2, createTaperedRibbonGeo(0.42, 0.5, 0.44, 0.014, -0.028), backPrimMat, 0.0034);
  } else if (spec.backStyle === 'gulungan') {
    const scrollGroup = new THREE.Group();
    scrollGroup.position.set(0, 0.05, -0.148);
    scrollGroup.rotation.z = 0.52;
    chest.add(scrollGroup);
    addOutlinedMesh(scrollGroup, new THREE.CylinderGeometry(0.06, 0.06, 0.54, 20), backPrimMat, 0.0036);
    for (const dy of [-0.29, 0.29]) {
      const cap = addOutlinedMesh(scrollGroup, new THREE.CylinderGeometry(0.068, 0.068, 0.055, 20), goldMat, 0.0028);
      cap.position.y = dy;
    }
  } else if (spec.backStyle === 'pedang_punggung') {
    for (const side of [-1, 1]) {
      const sheath = addOutlinedMesh(chest, new THREE.CylinderGeometry(0.02, 0.017, 0.74, 12), backPrimMat, 0.003);
      sheath.scale.set(0.65, 1, 1.1);
      sheath.position.set(0, 0.04, -0.14);
      sheath.rotation.z = side * 0.56;
    }
  } else if (spec.backStyle === 'sayap_api') {
    const wingMat = makeToonMat(spec.backAccent || '#F97316', {
      emissive: spec.backAccent || '#EA580C',
      emissiveIntensity: 0.45,
      doubleSide: true,
    });
    for (const side of [-1, 1]) {
      for (let f = 0; f < 3; f++) {
        const feather = addOutlinedMesh(
          cape1,
          createCurvedHairLock(0.42 - f * 0.06, 0.076, 0.024, -0.04),
          wingMat,
          0.0028
        );
        feather.position.set(side * (0.12 + f * 0.06), 0.04 - f * 0.05, -0.04);
        feather.rotation.set(Math.PI, 0, -side * (0.72 + f * 0.34));
      }
    }
  } else if (spec.backStyle === 'cincin_petir') {
    // Raiden-inspired electro chakra ring halo behind the shoulders!
    const halo = addOutlinedMesh(chest, new THREE.TorusGeometry(0.32, 0.014, 10, 32), goldMat, 0.0028);
    halo.position.set(0, 0.14, -0.155);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const drum = addOutlinedMesh(chest, new THREE.CylinderGeometry(0.038, 0.038, 0.022, 16), backAccMat, 0.0024);
      drum.rotation.x = Math.PI / 2;
      drum.position.set(Math.cos(a) * 0.32, 0.14 + Math.sin(a) * 0.32, -0.155);
    }
  }

  // =========================================================================
  // 10. SLEEK 3D WEAPONS (ALL 8 STYLES + WEAPON FINISH & CRAFT TIER OVERLAY)
  // =========================================================================
  const weaponFinish: MaterialFinishType = mod?.weaponFinish ?? 'metallic';
  const wGlowColor = spec.weaponAura || (spec.element ? ELEMENT_COLORS[spec.element].bright : '#38BDF8');
  const wPrimMat = makeToonMat(spec.weaponPrimary || '#E2E8F0', {
    accentColor: spec.weaponAccent || wGlowColor,
    finish: weaponFinish,
    tier: spec.weaponTier,
    emissive: weaponFinish === 'emissive' ? wGlowColor : undefined,
    emissiveIntensity: weaponFinish === 'emissive' ? 0.62 : 0,
  });
  const wAccMat = makeToonMat(spec.weaponAccent || chestAccent || '#D97706', {
    finish: weaponFinish === 'emissive' ? 'emissive' : 'metallic',
  });

  const attachWeapon = (socket: THREE.Group, style: Shinobi3DVisualSpec['weaponStyle']) => {
    const wg = new THREE.Group();
    wg.rotation.x = Math.PI * 0.48;
    socket.add(wg);

    if (style === 'kunai' || style === 'belati_ganda') {
      const handle = addOutlinedMesh(wg, new THREE.CylinderGeometry(0.011, 0.011, 0.14, 12), darkUnderMat, 0.0024);
      handle.position.y = 0.01;
      const ring = addOutlinedMesh(wg, new THREE.TorusGeometry(0.02, 0.005, 8, 16), metalMat, 0.002);
      ring.position.y = -0.076;
      const blade = addOutlinedMesh(wg, new THREE.ConeGeometry(0.028, 0.24, 4), wPrimMat, 0.0028);
      blade.scale.set(1, 1, 0.32);
      blade.position.y = 0.19;
    } else if (style === 'katana' || style === 'pedang_petir' || style === 'pedang_api') {
      // Inspired by Raiden Musou no Hitotachi UV: crimson braided tsuka wrap + diamond gold tsuba + glowing plasma edge!
      const hiltWrapMat = makeToonMat('#7F1D1D', { finish: 'fabric', accentColor: '#EAB308' });
      const hilt = addOutlinedMesh(wg, new THREE.CylinderGeometry(0.013, 0.013, 0.25, 12), hiltWrapMat, 0.0022);
      hilt.position.y = -0.04;
      const tsuba = addOutlinedMesh(wg, new THREE.OctahedronGeometry(0.044, 0), goldMat, 0.0022);
      tsuba.scale.set(1.0, 0.24, 1.15);
      tsuba.position.y = 0.086;
      const bladeMat =
        style === 'pedang_petir'
          ? makeToonMat('#4C1D95', {
              accentColor: '#C084FC',
              finish: 'emissive',
              tier: spec.weaponTier,
              pattern: 'weapon_energy',
              emissive: '#A855F7',
              emissiveIntensity: 0.92,
              textureRepeat: [1, 2],
            })
          : style === 'pedang_api'
          ? makeToonMat('#9A3412', {
              accentColor: '#FDBA74',
              finish: 'emissive',
              tier: spec.weaponTier,
              pattern: 'weapon_energy',
              emissive: '#EA580C',
              emissiveIntensity: 0.92,
              textureRepeat: [1, 2],
            })
          : makeToonMat(spec.weaponPrimary || '#CBD5E1', {
              accentColor: spec.weaponAccent || wGlowColor,
              finish: weaponFinish,
              tier: spec.weaponTier,
              pattern: weaponFinish === 'emissive' ? 'weapon_energy' : 'none',
            });
      const bladeGeo = createCurvedHairLock(0.94, 0.016, 0.044, 0.032);
      const blade = addOutlinedMesh(wg, bladeGeo, bladeMat, 0.0026);
      blade.rotation.x = Math.PI;
      blade.position.y = 0.088;
    } else if (style === 'kipas_raksasa') {
      const pole = addOutlinedMesh(wg, new THREE.CylinderGeometry(0.014, 0.014, 0.56, 12), darkUnderMat, 0.0026);
      pole.position.y = 0.18;
      const fanGeo = new THREE.CylinderGeometry(0.38, 0.06, 0.02, 18, 1, false, -0.9, 1.8);
      const fan = addOutlinedMesh(wg, fanGeo, wPrimMat, 0.0032);
      fan.rotation.x = Math.PI / 2;
      fan.position.set(0, 0.62, 0);
    } else if (style === 'sabit_gelap') {
      const shaft = addOutlinedMesh(wg, new THREE.CylinderGeometry(0.015, 0.014, 1.28, 12), darkUnderMat, 0.0026);
      shaft.position.y = 0.35;
      const scythe = addOutlinedMesh(wg, new THREE.TorusGeometry(0.24, 0.022, 10, 20, Math.PI * 0.82), wAccMat, 0.003);
      scythe.position.set(0, 0.94, 0.18);
      scythe.rotation.y = Math.PI / 2;
      scythe.rotation.z = -0.35;
    } else if (style === 'tombak_naga') {
      // Inspired by Zhongli Vortex Vanquisher signature polearm: bronze-obsidian shaft, glowing double-rhombus gold guard & spearhead!
      const geoSpearMat = makeToonMat(spec.weaponPrimary || '#78350F', {
        accentColor: spec.weaponAccent || '#FACC15',
        finish: weaponFinish === 'emissive' ? 'emissive' : 'glossy',
        tier: spec.weaponTier,
        pattern: 'weapon_geo',
        emissive: spec.weaponAccent || '#F59E0B',
        emissiveIntensity: 0.82,
        textureRepeat: [1, 2],
      });
      const shaft = addOutlinedMesh(wg, new THREE.CylinderGeometry(0.014, 0.013, 1.54, 12), wAccMat, 0.0024);
      shaft.position.y = 0.42;
      // Pommel diamond cap
      const pommel = addOutlinedMesh(wg, new THREE.OctahedronGeometry(0.026, 0), goldMat, 0.002);
      pommel.scale.set(0.65, 1.55, 0.5);
      pommel.position.y = -0.36;
      // Iconic double-rhombus Vortex Vanquisher guard wings
      for (const side of [-1, 1]) {
        const wing = addOutlinedMesh(wg, new THREE.BoxGeometry(0.044, 0.044, 0.014), goldMat, 0.002);
        wing.position.set(side * 0.032, 1.14, 0);
        wing.rotation.z = Math.PI * 0.25;
      }
      const guardCore = addOutlinedMesh(wg, new THREE.OctahedronGeometry(0.034, 0), geoSpearMat, 0.002);
      guardCore.scale.set(0.75, 1.4, 0.45);
      guardCore.position.y = 1.16;
      // Elongated diamond spear blade with luminous core
      const spearHead = addOutlinedMesh(wg, new THREE.ConeGeometry(0.046, 0.38, 4), geoSpearMat, 0.0028);
      spearHead.scale.set(0.5, 1, 1.05);
      spearHead.position.y = 1.38;
    }
  };

  attachWeapon(weaponSocketR, spec.weaponStyle);
  if (spec.weaponStyle === 'belati_ganda') {
    attachWeapon(weaponSocketL, 'belati_ganda');
  }

  // =========================================================================
  // 11. 3D SLASH ARC, GROUND CONTACT SHADOW & MODULAR COSMETIC / CHAKRA AURA
  // =========================================================================
  const slashGeo = trackGeo(new THREE.RingGeometry(0.55, 0.88, 32, 1, -0.95, 1.9));
  const slashMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: wGlowColor,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );
  const slashArc = new THREE.Mesh(slashGeo, slashMat);
  slashArc.position.set(0, 1.1, 0.35);
  slashArc.visible = false;
  root.add(slashArc);

  const shadowGeo = trackGeo(new THREE.CircleGeometry(isFemale ? 0.3 : 0.34, 28));
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x090d16,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    })
  );
  const groundShadow = new THREE.Mesh(shadowGeo, shadowMat);
  groundShadow.position.set(0, 0.004, 0);
  root.add(groundShadow);

  const chakraRing = new THREE.Group();
  chakraRing.position.set(0, 0.016, 0);
  root.add(chakraRing);

  const reincAura = spec.reincarnationCount > 0 ? getReincarnationAura(spec.reincarnationCount) : null;
  const auraStyle = mod?.auraStyle ?? 'tidak_ada';
  const ringHex =
    mod?.auraPrimary ||
    reincAura?.secondary ||
    spec.bloodlineColor ||
    (spec.element && (spec.chakraRatio ?? 0) > 0.45 ? ELEMENT_COLORS[spec.element].bright : undefined);
  const ringAccHex = mod?.auraAccent || reincAura?.primary || ringHex || '#FACC15';

  if (ringHex && !spec.silhouetteMode && !spec.isDead) {
    const outerRingGeo = trackGeo(new THREE.RingGeometry(0.41, 0.465, 36));
    outerRingGeo.rotateX(-Math.PI / 2);
    const outerRingMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: ringHex,
        transparent: true,
        opacity: 0.62,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    chakraRing.add(new THREE.Mesh(outerRingGeo, outerRingMat));

    // Distinct 3D modular cosmetic aura accents rising cleanly around the ground seal
    if (auraStyle !== 'tidak_ada' || reincAura) {
      const innerGeo = trackGeo(new THREE.RingGeometry(0.28, 0.31, 6));
      innerGeo.rotateX(-Math.PI / 2);
      const innerMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: ringAccHex,
          transparent: true,
          opacity: 0.55,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      const innerSeal = new THREE.Mesh(innerGeo, innerMat);
      innerSeal.position.y = 0.006;
      chakraRing.add(innerSeal);

      const moteMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: ringAccHex,
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      const moteCount = auraStyle === 'segel_kuno' || auraStyle === 'kilat_ronin' ? 6 : 5;
      const moteGeo =
        auraStyle === 'api_naga' || auraStyle === 'bara_merah' || auraStyle === 'kilat_ronin'
          ? trackGeo(new THREE.ConeGeometry(0.032, 0.16, 4))
          : auraStyle === 'angin_halus' || auraStyle === 'daun_rimba'
          ? trackGeo(new THREE.PlaneGeometry(0.06, 0.034))
          : auraStyle === 'segel_kuno'
          ? trackGeo(new THREE.BoxGeometry(0.048, 0.048, 0.048))
          : trackGeo(new THREE.OctahedronGeometry(0.03, 0));

      for (let i = 0; i < moteCount; i++) {
        const ang = (i / moteCount) * Math.PI * 2;
        const r = 0.43;
        const mote = new THREE.Mesh(moteGeo, moteMat);
        mote.position.set(
          Math.cos(ang) * r,
          0.16 + (i % 3) * 0.28,
          Math.sin(ang) * r
        );
        mote.rotation.y = -ang;
        if (auraStyle === 'angin_halus' || auraStyle === 'daun_rimba') {
          mote.rotation.x = 0.45;
        } else if (auraStyle === 'segel_kuno') {
          // Floating Zhongli-inspired geometric Geo crystal cubes tilted in orbit
          mote.rotation.set(0.55, ang, 0.65);
        }
        chakraRing.add(mote);
      }
    }
  }

  // =========================================================================
  // 12. 3D SKELETON OVERLAY (Rumah Studio 'Kerangka 3D' Inspection Mode)
  // =========================================================================
  const skeletonOverlay = new THREE.Group();
  skeletonOverlay.visible = isSkeletonMode;
  if (isSkeletonMode) {
    const jointMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfacc15, depthTest: false }));
    const boneMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8, depthTest: false }));
    const jointGeo = trackGeo(new THREE.SphereGeometry(0.024, 12, 10));

    const attachJointMarker = (bone: THREE.Object3D, childOffset?: [number, number, number]) => {
      const jm = new THREE.Mesh(jointGeo, jointMat);
      jm.renderOrder = 999;
      bone.add(jm);
      if (childOffset) {
        const len = Math.hypot(childOffset[0], childOffset[1], childOffset[2]);
        if (len > 0.01) {
          const rodGeo = trackGeo(new THREE.CylinderGeometry(0.0085, 0.0085, len, 8));
          const rod = new THREE.Mesh(rodGeo, boneMat);
          rod.position.set(childOffset[0] * 0.5, childOffset[1] * 0.5, childOffset[2] * 0.5);
          rod.quaternion.setFromUnitVectors(
            new THREE.Vector3(0, 1, 0),
            new THREE.Vector3(childOffset[0], childOffset[1], childOffset[2]).normalize()
          );
          rod.renderOrder = 998;
          bone.add(rod);
        }
      }
    };

    attachJointMarker(pelvis, [0, spine.position.y, 0]);
    attachJointMarker(spine, [0, chest.position.y, 0]);
    attachJointMarker(chest, [0, neck.position.y, 0]);
    attachJointMarker(neck, [0, head.position.y, 0]);
    attachJointMarker(head, [0, 0.21, 0]);
    attachJointMarker(clavicleL, [shoulderL.position.x, shoulderL.position.y, shoulderL.position.z]);
    attachJointMarker(shoulderL, [0, -m.upperArmLen, 0]);
    attachJointMarker(forearmL, [0, -m.forearmLen, 0]);
    attachJointMarker(handL, [0, fingersL.position.y, fingersL.position.z]);
    attachJointMarker(fingersL);
    attachJointMarker(clavicleR, [shoulderR.position.x, shoulderR.position.y, shoulderR.position.z]);
    attachJointMarker(shoulderR, [0, -m.upperArmLen, 0]);
    attachJointMarker(forearmR, [0, -m.forearmLen, 0]);
    attachJointMarker(handR, [0, fingersR.position.y, fingersR.position.z]);
    attachJointMarker(fingersR);
    attachJointMarker(thighL, [0, -m.thighLen, 0]);
    attachJointMarker(shinL, [0, -m.shinLen, 0]);
    attachJointMarker(footL);
    attachJointMarker(thighR, [0, -m.thighLen, 0]);
    attachJointMarker(shinR, [0, -m.shinLen, 0]);
    attachJointMarker(footR);
  }
  root.add(skeletonOverlay);

  const bones: Shinobi3DBones = {
    root,
    pelvis,
    spine,
    chest,
    neck,
    head,
    clavicleL,
    shoulderL,
    upperArmL,
    forearmL,
    handL,
    thumbL,
    fingersL,
    weaponSocketL,
    clavicleR,
    shoulderR,
    upperArmR,
    forearmR,
    handR,
    thumbR,
    fingersR,
    weaponSocketR,
    hipL,
    thighL,
    shinL,
    footL,
    hipR,
    thighR,
    shinR,
    footR,
    hairBack1,
    hairBack2,
    cape1,
    cape2,
    scarf1,
    scarf2,
    slashArc,
    chakraRing,
    groundShadow,
    skeletonOverlay,
  };

  let lastEyeKey = '';

  const updateFaceAnimation = (eyeState: Shinobi3DEyeState, expression: AnimeExpression) => {
    // Keep GPU Face SDF corneal sheen uniform synced every frame (zero CPU canvas cost)
    faceSdf.eyeShinePulseUniform.value = eyeState.shinePulse;

    // Smart quantization so animated pupil gaze, blinks, and eye shine glide smoothly without redundant redraws
    const bQ = Math.round(eyeState.blinkAmount * 12);
    const gxQ = Math.round(eyeState.gazeX * 16);
    const gyQ = Math.round(eyeState.gazeY * 16);
    const dQ = Math.round(eyeState.pupilDilation * 12);
    const sxQ = Math.round(eyeState.shineShiftX * 12);
    const syQ = Math.round(eyeState.shineShiftY * 12);
    const spQ = Math.round(eyeState.shinePulse * 10);
    const jxQ = Math.round(eyeState.shineJitterX * 6);
    const jyQ = Math.round(eyeState.shineJitterY * 6);
    const eyeKey = `${expression}|${bQ}|${gxQ}|${gyQ}|${dQ}|${sxQ}|${syQ}|${spQ}|${jxQ}|${jyQ}`;
    if (eyeKey === lastEyeKey) return;
    lastEyeKey = eyeKey;

    drawAnimeFaceCanvas(faceCanvas, spec, eyeState, expression, eyePalette);
    faceTexture.needsUpdate = true;
  };

  const updateFaceLightAzimuth = (lightWorldDir: THREE.Vector3): number => {
    head.getWorldQuaternion(_tmpHeadQuat);
    _tmpHeadForward.set(0, 0, 1).applyQuaternion(_tmpHeadQuat);
    _tmpHeadRight.set(1, 0, 0).applyQuaternion(_tmpHeadQuat);
    const dotRight = lightWorldDir.dot(_tmpHeadRight);
    const dotForward = lightWorldDir.dot(_tmpHeadForward);
    // Smooth horizontal azimuth in [-1..+1]: 0 = frontal key light, +1 = strong right side light, -1 = strong left side light
    const denom = Math.max(0.45, Math.abs(dotForward) + Math.abs(dotRight));
    const azim = THREE.MathUtils.clamp((dotRight / denom) * 0.92, -1, 1);
    faceSdf.lightAzimuthUniform.value = azim;
    return azim;
  };

  return {
    root,
    bones,
    specKey,
    isFemale,
    faceCanvas,
    faceTexture,
    updateFaceAnimation,
    updateFaceLightAzimuth,
    dispose: () => {
      for (const d of disposables) {
        d.dispose();
      }
    },
  };
}
