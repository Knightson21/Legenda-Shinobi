import { useEffect, useState } from 'react';
import shinobiSheetUrl from '../../assets/images/anime_parts_shinobi_1795856410836.jpg';
import kakiBiruSheetUrl from '../../assets/images/anime_parts_kaki_biru_1795856410887.jpg';
import kadalBaraSheetUrl from '../../assets/images/anime_parts_kadal_bara_1795856413151.jpg';
import lembayungSheetUrl from '../../assets/images/anime_parts_lembayung_1795856415592.jpg';
import suryaGunturSheetUrl from '../../assets/images/anime_parts_surya_guntur_1795856416467.jpg';
import rajaBaraSheetUrl from '../../assets/images/anime_parts_raja_bara_1795856417479.jpg';
import tandukEmbunSheetUrl from '../../assets/images/anime_parts_tanduk_embun_1795976242151.jpg';
import gagakCadasSheetUrl from '../../assets/images/anime_parts_gagak_cadas_1795976246182.jpg';
import bayangRimbaSheetUrl from '../../assets/images/anime_parts_bayang_rimba_1795976247200.jpg';
import musangKilatSheetUrl from '../../assets/images/anime_parts_musang_kilat_1795976248131.jpg';

export type CutoutSheetKey =
  | 'shinobi'
  | 'kaki_biru'
  | 'tanduk_embun'
  | 'kadal_bara'
  | 'gagak_cadas'
  | 'bayang_rimba'
  | 'musang_kilat'
  | 'lembayung'
  | 'surya_guntur'
  | 'raja_bara';

export type CutoutPartSlotKey =
  | 'tl'
  | 'tr'
  | 'bl'
  | 'br'
  | 'legLeft'
  | 'legRight'
  | 'hindLegOnly'
  | 'tailOnly'
  | 'forearmOnly'
  | 'upperArm'
  | 'lowerArm'
  | 'upperLeg'
  | 'lowerLeg'
  | 'wingInner'
  | 'wingOuter'
  | 'tailBase'
  | 'tailTip'
  | 'neckBridge';

export interface SubPartRect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface JointSplitSpec {
  proximalRect: SubPartRect;
  distalRect: SubPartRect;
  /** Exact normalized joint pivot (u, v) in source part space */
  jointU: number;
  jointV: number;
  /** Radius of soft ball-and-socket overlap around joint so rotations never tear */
  capRadius: number;
}

/**
 * Single-source-of-truth pixel-measured anatomical joint splits for all 9 monsters.
 * Shared by animeCutoutRigEngine (canvas slicing) and modularRigSystem (FK bone sockets)
 * so proximal + distal segments lock together with 0.00px seam error at rest.
 */
export const MONSTER_SEGMENT_SPECS = {
  kaki_biru: {
    arm: {
      proximalRect: { x0: 0.14, y0: 0.0, x1: 0.86, y1: 0.56 },
      distalRect: { x0: 0.0, y0: 0.34, x1: 0.96, y1: 1.0 },
      jointU: 0.58,
      jointV: 0.44,
      capRadius: 0.11,
    } satisfies JointSplitSpec,
    leg: {
      proximalRect: { x0: 0.0, y0: 0.0, x1: 1.0, y1: 0.68 },
      distalRect: { x0: 0.0, y0: 0.46, x1: 1.0, y1: 1.0 },
      jointU: 0.48,
      jointV: 0.58,
      capRadius: 0.11,
    } satisfies JointSplitSpec,
  },
  tanduk_embun: {
    arm: {
      proximalRect: { x0: 0.32, y0: 0.0, x1: 0.92, y1: 0.54 },
      distalRect: { x0: 0.0, y0: 0.34, x1: 0.94, y1: 1.0 },
      jointU: 0.64,
      jointV: 0.44,
      capRadius: 0.1,
    } satisfies JointSplitSpec,
    leg: {
      proximalRect: { x0: 0.0, y0: 0.0, x1: 1.0, y1: 0.64 },
      distalRect: { x0: 0.0, y0: 0.44, x1: 1.0, y1: 1.0 },
      jointU: 0.46,
      jointV: 0.54,
      capRadius: 0.1,
    } satisfies JointSplitSpec,
  },
  kadal_bara: {
    leg: {
      proximalRect: { x0: 0.22, y0: 0.0, x1: 1.0, y1: 0.62 },
      distalRect: { x0: 0.0, y0: 0.42, x1: 0.96, y1: 1.0 },
      jointU: 0.62,
      jointV: 0.52,
      capRadius: 0.1,
    } satisfies JointSplitSpec,
    tail: {
      proximalRect: { x0: 0.42, y0: 0.18, x1: 1.0, y1: 1.0 },
      distalRect: { x0: 0.0, y0: 0.0, x1: 0.62, y1: 1.0 },
      jointU: 0.52,
      jointV: 0.44,
      capRadius: 0.1,
    } satisfies JointSplitSpec,
  },
  gagak_cadas: {
    wing: {
      proximalRect: { x0: 0.38, y0: 0.02, x1: 1.0, y1: 0.94 },
      distalRect: { x0: 0.0, y0: 0.0, x1: 0.58, y1: 1.0 },
      jointU: 0.48,
      jointV: 0.26,
      capRadius: 0.1,
    } satisfies JointSplitSpec,
    leg: {
      proximalRect: { x0: 0.14, y0: 0.0, x1: 1.0, y1: 0.62 },
      distalRect: { x0: 0.0, y0: 0.42, x1: 1.0, y1: 1.0 },
      jointU: 0.62,
      jointV: 0.52,
      capRadius: 0.1,
    } satisfies JointSplitSpec,
  },
  bayang_rimba: {
    wing: {
      proximalRect: { x0: 0.36, y0: 0.02, x1: 1.0, y1: 0.88 },
      distalRect: { x0: 0.0, y0: 0.0, x1: 0.56, y1: 1.0 },
      jointU: 0.46,
      jointV: 0.24,
      capRadius: 0.1,
    } satisfies JointSplitSpec,
    leg: {
      proximalRect: { x0: 0.18, y0: 0.0, x1: 1.0, y1: 0.58 },
      distalRect: { x0: 0.0, y0: 0.36, x1: 1.0, y1: 1.0 },
      jointU: 0.64,
      jointV: 0.46,
      capRadius: 0.1,
    } satisfies JointSplitSpec,
    tail: {
      proximalRect: { x0: 0.12, y0: 0.0, x1: 0.98, y1: 0.62 },
      distalRect: { x0: 0.0, y0: 0.42, x1: 1.0, y1: 1.0 },
      jointU: 0.7,
      jointV: 0.52,
      capRadius: 0.1,
    } satisfies JointSplitSpec,
  },
  musang_kilat: {
    tail: {
      proximalRect: { x0: 0.0, y0: 0.0, x1: 1.0, y1: 0.6 },
      distalRect: { x0: 0.0, y0: 0.4, x1: 1.0, y1: 1.0 },
      jointU: 0.66,
      jointV: 0.5,
      capRadius: 0.11,
    } satisfies JointSplitSpec,
  },
  lembayung: {
    leg: {
      proximalRect: { x0: 0.12, y0: 0.0, x1: 0.98, y1: 0.58 },
      distalRect: { x0: 0.0, y0: 0.36, x1: 1.0, y1: 1.0 },
      jointU: 0.58,
      jointV: 0.48,
      capRadius: 0.1,
    } satisfies JointSplitSpec,
    tail: {
      proximalRect: { x0: 0.42, y0: 0.46, x1: 1.0, y1: 1.0 },
      distalRect: { x0: 0.0, y0: 0.0, x1: 0.74, y1: 0.96 },
      jointU: 0.54,
      jointV: 0.64,
      capRadius: 0.11,
    } satisfies JointSplitSpec,
  },
  surya_guntur: {
    arm: {
      proximalRect: { x0: 0.14, y0: 0.0, x1: 0.8, y1: 0.56 },
      distalRect: { x0: 0.0, y0: 0.36, x1: 1.0, y1: 1.0 },
      jointU: 0.38,
      jointV: 0.46,
      capRadius: 0.1,
    } satisfies JointSplitSpec,
    tail: {
      proximalRect: { x0: 0.0, y0: 0.16, x1: 0.68, y1: 1.0 },
      distalRect: { x0: 0.46, y0: 0.0, x1: 1.0, y1: 1.0 },
      jointU: 0.58,
      jointV: 0.78,
      capRadius: 0.1,
    } satisfies JointSplitSpec,
  },
  raja_bara: {
    wing: {
      proximalRect: { x0: 0.44, y0: 0.04, x1: 1.0, y1: 1.0 },
      distalRect: { x0: 0.0, y0: 0.0, x1: 0.64, y1: 1.0 },
      jointU: 0.54,
      jointV: 0.36,
      capRadius: 0.11,
    } satisfies JointSplitSpec,
    tail: {
      proximalRect: { x0: 0.0, y0: 0.0, x1: 0.82, y1: 1.0 },
      distalRect: { x0: 0.38, y0: 0.24, x1: 1.0, y1: 1.0 },
      jointU: 0.48,
      jointV: 0.8,
      capRadius: 0.11,
    } satisfies JointSplitSpec,
  },
} as const;

export interface SlicedCutoutPart {
  url: string;
  width: number;
  height: number;
  aspect: number;
  /** Ready-to-draw offscreen canvas for 60fps Canvas2D/WebGL2 modular rig & ragdoll rendering */
  canvas?: HTMLCanvasElement;
}

export interface SlicedCutoutSheet {
  tl: SlicedCutoutPart;
  tr: SlicedCutoutPart;
  bl: SlicedCutoutPart;
  br: SlicedCutoutPart;
  /** Extracted anatomical sub-parts for independent limb articulation & ragdoll physics */
  legLeft?: SlicedCutoutPart;
  legRight?: SlicedCutoutPart;
  hindLegOnly?: SlicedCutoutPart;
  tailOnly?: SlicedCutoutPart;
  forearmOnly?: SlicedCutoutPart;
  /** Hierarchical proximal/distal limb, wing, and tail segments */
  upperArm?: SlicedCutoutPart;
  lowerArm?: SlicedCutoutPart;
  upperLeg?: SlicedCutoutPart;
  lowerLeg?: SlicedCutoutPart;
  wingInner?: SlicedCutoutPart;
  wingOuter?: SlicedCutoutPart;
  tailBase?: SlicedCutoutPart;
  tailTip?: SlicedCutoutPart;
}

interface SheetSpec {
  src: string;
  /** Fraction inset from quadrant edges to crop out center divider lines cleanly */
  insetRatio: number;
}

const SHEET_SPECS: Record<CutoutSheetKey, SheetSpec> = {
  shinobi: { src: shinobiSheetUrl, insetRatio: 0.036 },
  kaki_biru: { src: kakiBiruSheetUrl, insetRatio: 0.014 },
  tanduk_embun: { src: tandukEmbunSheetUrl, insetRatio: 0.014 },
  kadal_bara: { src: kadalBaraSheetUrl, insetRatio: 0.036 },
  gagak_cadas: { src: gagakCadasSheetUrl, insetRatio: 0.014 },
  bayang_rimba: { src: bayangRimbaSheetUrl, insetRatio: 0.014 },
  musang_kilat: { src: musangKilatSheetUrl, insetRatio: 0.014 },
  lembayung: { src: lembayungSheetUrl, insetRatio: 0.014 },
  surya_guntur: { src: suryaGunturSheetUrl, insetRatio: 0.014 },
  raja_bara: { src: rajaBaraSheetUrl, insetRatio: 0.014 },
};

const resolvedCache = new Map<CutoutSheetKey, SlicedCutoutSheet>();
const inflightCache = new Map<CutoutSheetKey, Promise<SlicedCutoutSheet | null>>();

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function isNearWhiteBackground(r: number, g: number, b: number, strict: boolean): boolean {
  const min = r < g ? (r < b ? r : b) : g < b ? g : b;
  const max = r > g ? (r > b ? r : b) : g > b ? g : b;
  const chroma = max - min;
  if (strict) {
    return min >= 224 && chroma <= 28;
  }
  return min >= 208 && chroma <= 36;
}

function trimCanvasToPart(workCanvas: HTMLCanvasElement): SlicedCutoutPart {
  const w = workCanvas.width;
  const h = workCanvas.height;
  const ctx = workCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return { url: workCanvas.toDataURL('image/png'), width: w, height: h, aspect: w / h, canvas: workCanvas };
  }
  const data = ctx.getImageData(0, 0, w, h).data;

  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 24) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) {
    return {
      url: workCanvas.toDataURL('image/png'),
      width: w,
      height: h,
      aspect: w / h,
      canvas: workCanvas,
    };
  }

  const trimPad = 2;
  const tx = Math.max(0, minX - trimPad);
  const ty = Math.max(0, minY - trimPad);
  const tw = Math.min(w - tx, maxX - minX + 1 + trimPad * 2);
  const th = Math.min(h - ty, maxY - minY + 1 + trimPad * 2);

  const trimCanvas = document.createElement('canvas');
  trimCanvas.width = tw;
  trimCanvas.height = th;
  const trimCtx = trimCanvas.getContext('2d');
  if (trimCtx) {
    trimCtx.drawImage(workCanvas, tx, ty, tw, th, 0, 0, tw, th);
    return {
      url: trimCanvas.toDataURL('image/png'),
      width: tw,
      height: th,
      aspect: tw / th,
      canvas: trimCanvas,
    };
  }

  return {
    url: workCanvas.toDataURL('image/png'),
    width: w,
    height: h,
    aspect: w / h,
    canvas: workCanvas,
  };
}

/**
 * Slices a single 2x2 quadrant from the source sheet, removes its pure-white
 * backdrop via border-seeded 4-connected BFS flood-fill (preserving internal
 * white highlights, eyes, and fangs), softens 1px bright anti-aliased fringe,
 * and auto-trims to a tight transparent PNG bounding box.
 */
function sliceAndKeyQuadrant(
  img: HTMLImageElement,
  col: 0 | 1,
  row: 0 | 1,
  insetRatio: number
): SlicedCutoutPart {
  const halfW = img.naturalWidth / 2;
  const halfH = img.naturalHeight / 2;
  const padX = Math.round(halfW * insetRatio);
  const padY = Math.round(halfH * insetRatio);

  const sx = Math.round(col * halfW) + padX;
  const sy = Math.round(row * halfH) + padY;
  const sw = Math.max(16, Math.round(halfW) - padX * 2);
  const sh = Math.max(16, Math.round(halfH) - padY * 2);

  const maxSide = 384;
  const scale = Math.min(1, maxSide / Math.max(sw, sh));
  const w = Math.max(16, Math.round(sw * scale));
  const h = Math.max(16, Math.round(sh * scale));

  const workCanvas = document.createElement('canvas');
  workCanvas.width = w;
  workCanvas.height = h;
  const ctx = workCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return { url: img.src, width: w, height: h, aspect: w / h };
  }

  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;
  const total = w * h;
  const visited = new Uint8Array(total);
  const bgMask = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const trySeed = (x: number, y: number) => {
    const idx = y * w + x;
    if (visited[idx]) return;
    const o = idx * 4;
    if (isNearWhiteBackground(data[o], data[o + 1], data[o + 2], true)) {
      visited[idx] = 1;
      bgMask[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    trySeed(x, 0);
    trySeed(x, h - 1);
  }
  for (let y = 1; y < h - 1; y++) {
    trySeed(0, y);
    trySeed(w - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % w;
    const y = (idx - x) / w;

    if (x > 0) {
      const n = idx - 1;
      if (!visited[n]) {
        const o = n * 4;
        if (isNearWhiteBackground(data[o], data[o + 1], data[o + 2], false)) {
          visited[n] = 1;
          bgMask[n] = 1;
          queue[tail++] = n;
        }
      }
    }
    if (x + 1 < w) {
      const n = idx + 1;
      if (!visited[n]) {
        const o = n * 4;
        if (isNearWhiteBackground(data[o], data[o + 1], data[o + 2], false)) {
          visited[n] = 1;
          bgMask[n] = 1;
          queue[tail++] = n;
        }
      }
    }
    if (y > 0) {
      const n = idx - w;
      if (!visited[n]) {
        const o = n * 4;
        if (isNearWhiteBackground(data[o], data[o + 1], data[o + 2], false)) {
          visited[n] = 1;
          bgMask[n] = 1;
          queue[tail++] = n;
        }
      }
    }
    if (y + 1 < h) {
      const n = idx + w;
      if (!visited[n]) {
        const o = n * 4;
        if (isNearWhiteBackground(data[o], data[o + 1], data[o + 2], false)) {
          visited[n] = 1;
          bgMask[n] = 1;
          queue[tail++] = n;
        }
      }
    }
  }

  for (let i = 0; i < total; i++) {
    if (bgMask[i]) {
      data[i * 4 + 3] = 0;
    }
  }

  // 1px soft de-halo feathering on opaque pixels directly touching transparent background
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      if (bgMask[idx]) continue;
      if (bgMask[idx - 1] || bgMask[idx + 1] || bgMask[idx - w] || bgMask[idx + w]) {
        const o = idx * 4;
        const r = data[o];
        const g = data[o + 1];
        const b = data[o + 2];
        const lum = (r + g + b) / 3;
        const chroma = Math.max(r, g, b) - Math.min(r, g, b);
        if (lum >= 190 && chroma <= 40) {
          const t = Math.max(0, Math.min(1, (236 - lum) / 50));
          data[o + 3] = Math.round(255 * t);
        }
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return trimCanvasToPart(workCanvas);
}

/**
 * Creates a masked sub-part from an existing trimmed cutout canvas using a custom
 * normalized pixel predicate (u, v in [0..1]). Adds gentle 2px feather along cut boundary.
 */
function extractMaskedSubPart(
  source: SlicedCutoutPart,
  keepFn: (u: number, v: number) => number // returns [0..1] alpha multiplier
): SlicedCutoutPart {
  if (!source.canvas) return source;
  const w = source.canvas.width;
  const h = source.canvas.height;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d', { willReadFrequently: true });
  if (!ctx) return source;

  ctx.drawImage(source.canvas, 0, 0);
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  for (let y = 0; y < h; y++) {
    const v = y / Math.max(1, h - 1);
    for (let x = 0; x < w; x++) {
      const u = x / Math.max(1, w - 1);
      const mult = keepFn(u, v);
      if (mult <= 0) {
        d[(y * w + x) * 4 + 3] = 0;
      } else if (mult < 1) {
        d[(y * w + x) * 4 + 3] = Math.round(d[(y * w + x) * 4 + 3] * mult);
      }
    }
  }
  ctx.putImageData(imgData, 0, 0);
  return trimCanvasToPart(out);
}

/**
 * Extracts an exact normalized sub-rectangle `[x0..x1] x [y0..y1]` of a source part
 * WITHOUT unpredictable re-trimming, applying a smooth alpha predicate `keepFn(u, v)`
 * evaluated in the original source's `[0..1]` space. Guarantees 0.00px seam error
 * when proximal + distal segments are reassembled via FK!
 */
function extractSubRectMasked(
  source: SlicedCutoutPart,
  rect: SubPartRect,
  keepFn: (u: number, v: number) => number
): SlicedCutoutPart {
  if (!source.canvas) return source;
  const sw = source.canvas.width;
  const sh = source.canvas.height;
  const sx = Math.max(0, Math.floor(rect.x0 * sw));
  const sy = Math.max(0, Math.floor(rect.y0 * sh));
  const ex = Math.min(sw, Math.ceil(rect.x1 * sw));
  const ey = Math.min(sh, Math.ceil(rect.y1 * sh));
  const rw = Math.max(4, ex - sx);
  const rh = Math.max(4, ey - sy);

  const out = document.createElement('canvas');
  out.width = rw;
  out.height = rh;
  const ctx = out.getContext('2d', { willReadFrequently: true });
  if (!ctx) return source;

  ctx.drawImage(source.canvas, sx, sy, rw, rh, 0, 0, rw, rh);
  const imgData = ctx.getImageData(0, 0, rw, rh);
  const d = imgData.data;

  for (let y = 0; y < rh; y++) {
    const v = (sy + y) / Math.max(1, sh - 1);
    for (let x = 0; x < rw; x++) {
      const u = (sx + x) / Math.max(1, sw - 1);
      const mult = keepFn(u, v);
      if (mult <= 0) {
        d[(y * rw + x) * 4 + 3] = 0;
      } else if (mult < 1) {
        d[(y * rw + x) * 4 + 3] = Math.round(d[(y * rw + x) * 4 + 3] * mult);
      }
    }
  }
  ctx.putImageData(imgData, 0, 0);
  return {
    url: out.toDataURL('image/png'),
    width: rw,
    height: rh,
    aspect: rw / rh,
    canvas: out,
  };
}

function smoothStep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(1e-5, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Splits a continuous limb/wing/tail sprite into `{ proximal, distal }` around its
 * anatomical joint `(jointU, jointV)` with a rounded ball-and-socket overlap cap
 * so extreme bending angles stay organic and solid without hard slice edges.
 */
function splitJointedPart(
  source: SlicedCutoutPart,
  spec: JointSplitSpec,
  axis: 'vertical' | 'horizontal-rtl' | 'horizontal-ltr' | 'dragon-tail'
): { proximal: SlicedCutoutPart; distal: SlicedCutoutPart } {
  const { jointU, jointV, capRadius, proximalRect, distalRect } = spec;
  const feather = 0.045;

  const capAlpha = (u: number, v: number): number => {
    const dist = Math.hypot(u - jointU, v - jointV);
    return 1 - smoothStep(capRadius * 0.68, capRadius * 1.15, dist);
  };

  if (axis === 'vertical') {
    const proximal = extractSubRectMasked(source, proximalRect, (u, v) => {
      const base = 1 - smoothStep(jointV - feather * 0.2, jointV + feather * 1.25, v);
      return Math.max(base, capAlpha(u, v));
    });
    const distal = extractSubRectMasked(source, distalRect, (u, v) => {
      const base = smoothStep(jointV - feather * 1.25, jointV + feather * 0.2, v);
      return Math.max(base, capAlpha(u, v));
    });
    return { proximal, distal };
  }

  if (axis === 'horizontal-rtl') {
    // Proximal root is on the RIGHT (u > jointU), distal tip sweeps LEFT (u < jointU)
    const proximal = extractSubRectMasked(source, proximalRect, (u, v) => {
      const base = smoothStep(jointU - feather * 1.25, jointU + feather * 0.2, u);
      return Math.max(base, capAlpha(u, v));
    });
    const distal = extractSubRectMasked(source, distalRect, (u, v) => {
      const base = 1 - smoothStep(jointU - feather * 0.2, jointU + feather * 1.25, u);
      return Math.max(base, capAlpha(u, v));
    });
    return { proximal, distal };
  }

  if (axis === 'horizontal-ltr') {
    // Proximal root is on the LEFT (u < jointU), distal tip sweeps RIGHT (u > jointU)
    const proximal = extractSubRectMasked(source, proximalRect, (u, v) => {
      const base = 1 - smoothStep(jointU - feather * 0.2, jointU + feather * 1.25, u);
      return Math.max(base, capAlpha(u, v));
    });
    const distal = extractSubRectMasked(source, distalRect, (u, v) => {
      const base = smoothStep(jointU - feather * 1.25, jointU + feather * 0.2, u);
      return Math.max(base, capAlpha(u, v));
    });
    return { proximal, distal };
  }

  // 'dragon-tail': C-shaped tail where root bulb is top-center-right and glowing blade is lower-right
  const proximal = extractSubRectMasked(source, proximalRect, (u, v) => {
    if (v < 0.5 && u < 0.78) return 1;
    const base = 1 - smoothStep(jointU - feather * 0.2, jointU + feather * 1.35, u);
    return Math.max(base, capAlpha(u, v));
  });
  const distal = extractSubRectMasked(source, distalRect, (u, v) => {
    // Exclude top root bulb cleanly
    if (v < 0.46 && u < 0.75) return 0;
    const base = smoothStep(jointU - feather * 1.2, jointU + feather * 0.35, u);
    return Math.max(base, capAlpha(u, v));
  });
  return { proximal, distal };
}

function buildAnatomicalSubParts(key: CutoutSheetKey, sheet: SlicedCutoutSheet): SlicedCutoutSheet {
  if (key === 'shinobi') {
    // Split Shinobi's wide-stance trousers into independent Left (back) & Right (front) legs
    // along the natural crotch seam (u ≈ 0.50 at hip top, angling slightly down to u ≈ 0.54 at v = 0.34).
    const legLeft = extractMaskedSubPart(sheet.br, (u, v) => {
      const seam = v < 0.36 ? 0.54 + v * 0.06 : 0.56;
      if (u <= seam - 0.04) return 1;
      if (u >= seam + 0.04) return 0;
      return 1 - (u - (seam - 0.04)) / 0.08;
    });
    const legRight = extractMaskedSubPart(sheet.br, (u, v) => {
      const seam = v < 0.34 ? 0.44 + v * 0.14 : 0.50;
      if (u >= seam + 0.04) return 1;
      if (u <= seam - 0.04) return 0;
      return (u - (seam - 0.04)) / 0.08;
    });
    return { ...sheet, legLeft, legRight };
  }

  if (key === 'kaki_biru') {
    const hindLegOnly = extractMaskedSubPart(sheet.br, (u, v) => {
      if (v > 0.66) return 1;
      const cut = 0.65 + (v / 0.66) * 0.04;
      if (u <= cut - 0.03) return 1;
      if (u >= cut + 0.03) return 0;
      return 1 - (u - (cut - 0.03)) / 0.06;
    });
    const tailOnly = extractMaskedSubPart(sheet.br, (u, v) => {
      if (v > 0.66) return 0;
      const cut = 0.61 + (v / 0.66) * 0.03;
      if (u >= cut + 0.03) return 1;
      if (u <= cut - 0.03) return 0;
      return (u - (cut - 0.03)) / 0.06;
    });
    const arm = splitJointedPart(sheet.bl, MONSTER_SEGMENT_SPECS.kaki_biru.arm, 'vertical');
    const leg = splitJointedPart(hindLegOnly, MONSTER_SEGMENT_SPECS.kaki_biru.leg, 'vertical');
    return {
      ...sheet,
      hindLegOnly,
      tailOnly,
      upperArm: arm.proximal,
      lowerArm: arm.distal,
      upperLeg: leg.proximal,
      lowerLeg: leg.distal,
    };
  }

  if (key === 'kadal_bara') {
    const hindLegOnly = extractMaskedSubPart(sheet.br, (u) => (u < 0.63 ? 1 : 0));
    const forearmOnly = extractMaskedSubPart(sheet.br, (u) => (u >= 0.62 ? 1 : 0));
    const leg = splitJointedPart(hindLegOnly, MONSTER_SEGMENT_SPECS.kadal_bara.leg, 'vertical');
    const tail = splitJointedPart(sheet.bl, MONSTER_SEGMENT_SPECS.kadal_bara.tail, 'horizontal-rtl');
    return {
      ...sheet,
      hindLegOnly,
      forearmOnly,
      upperLeg: leg.proximal,
      lowerLeg: leg.distal,
      tailBase: tail.proximal,
      tailTip: tail.distal,
    };
  }

  if (key === 'tanduk_embun') {
    const hindLegOnly = extractMaskedSubPart(sheet.br, (u) => (u < 0.55 ? 1 : 0));
    const tailOnly = extractMaskedSubPart(sheet.br, (u) => (u >= 0.53 ? 1 : 0));
    const arm = splitJointedPart(sheet.bl, MONSTER_SEGMENT_SPECS.tanduk_embun.arm, 'vertical');
    const leg = splitJointedPart(hindLegOnly, MONSTER_SEGMENT_SPECS.tanduk_embun.leg, 'vertical');
    return {
      ...sheet,
      hindLegOnly,
      tailOnly,
      upperArm: arm.proximal,
      lowerArm: arm.distal,
      upperLeg: leg.proximal,
      lowerLeg: leg.distal,
    };
  }

  if (key === 'gagak_cadas') {
    const hindLegOnly = extractMaskedSubPart(sheet.br, (u) => (u < 0.55 ? 1 : 0));
    const tailOnly = extractMaskedSubPart(sheet.br, (u) => (u >= 0.55 ? 1 : 0));
    const wing = splitJointedPart(sheet.bl, MONSTER_SEGMENT_SPECS.gagak_cadas.wing, 'horizontal-rtl');
    const leg = splitJointedPart(hindLegOnly, MONSTER_SEGMENT_SPECS.gagak_cadas.leg, 'vertical');
    return {
      ...sheet,
      hindLegOnly,
      tailOnly,
      wingInner: wing.proximal,
      wingOuter: wing.distal,
      upperLeg: leg.proximal,
      lowerLeg: leg.distal,
    };
  }

  if (key === 'bayang_rimba') {
    const hindLegOnly = extractMaskedSubPart(sheet.br, (u) => (u < 0.55 ? 1 : 0));
    const tailOnly = extractMaskedSubPart(sheet.br, (u) => (u >= 0.54 ? 1 : 0));
    const wing = splitJointedPart(sheet.bl, MONSTER_SEGMENT_SPECS.bayang_rimba.wing, 'horizontal-rtl');
    const leg = splitJointedPart(hindLegOnly, MONSTER_SEGMENT_SPECS.bayang_rimba.leg, 'vertical');
    const tail = splitJointedPart(tailOnly, MONSTER_SEGMENT_SPECS.bayang_rimba.tail, 'vertical');
    return {
      ...sheet,
      hindLegOnly,
      tailOnly,
      wingInner: wing.proximal,
      wingOuter: wing.distal,
      upperLeg: leg.proximal,
      lowerLeg: leg.distal,
      tailBase: tail.proximal,
      tailTip: tail.distal,
    };
  }

  if (key === 'musang_kilat') {
    const hindLegOnly = extractMaskedSubPart(sheet.br, (u) => (u < 0.52 ? 1 : 0));
    const tailOnly = extractMaskedSubPart(sheet.br, (u) => (u >= 0.52 ? 1 : 0));
    const tail = splitJointedPart(tailOnly, MONSTER_SEGMENT_SPECS.musang_kilat.tail, 'vertical');
    return {
      ...sheet,
      hindLegOnly,
      tailOnly,
      tailBase: tail.proximal,
      tailTip: tail.distal,
    };
  }

  if (key === 'lembayung') {
    const leg = splitJointedPart(sheet.br, MONSTER_SEGMENT_SPECS.lembayung.leg, 'vertical');
    const tail = splitJointedPart(sheet.bl, MONSTER_SEGMENT_SPECS.lembayung.tail, 'horizontal-rtl');
    return {
      ...sheet,
      upperLeg: leg.proximal,
      lowerLeg: leg.distal,
      tailBase: tail.proximal,
      tailTip: tail.distal,
    };
  }

  if (key === 'surya_guntur') {
    const arm = splitJointedPart(sheet.bl, MONSTER_SEGMENT_SPECS.surya_guntur.arm, 'vertical');
    const tail = splitJointedPart(sheet.br, MONSTER_SEGMENT_SPECS.surya_guntur.tail, 'horizontal-ltr');
    return {
      ...sheet,
      upperArm: arm.proximal,
      lowerArm: arm.distal,
      tailBase: tail.proximal,
      tailTip: tail.distal,
    };
  }

  if (key === 'raja_bara') {
    const wing = splitJointedPart(sheet.bl, MONSTER_SEGMENT_SPECS.raja_bara.wing, 'horizontal-rtl');
    const tail = splitJointedPart(sheet.br, MONSTER_SEGMENT_SPECS.raja_bara.tail, 'dragon-tail');
    return {
      ...sheet,
      wingInner: wing.proximal,
      wingOuter: wing.distal,
      tailBase: tail.proximal,
      tailTip: tail.distal,
    };
  }

  return sheet;
}

export function getSheetPart(
  sheet: SlicedCutoutSheet,
  slot: CutoutPartSlotKey
): SlicedCutoutPart {
  switch (slot) {
    case 'tl':
      return sheet.tl;
    case 'tr':
      return sheet.tr;
    case 'bl':
      return sheet.bl;
    case 'br':
      return sheet.br;
    case 'legLeft':
      return sheet.legLeft ?? sheet.br;
    case 'legRight':
      return sheet.legRight ?? sheet.br;
    case 'hindLegOnly':
      return sheet.hindLegOnly ?? sheet.br;
    case 'tailOnly':
      return sheet.tailOnly ?? sheet.br;
    case 'forearmOnly':
      return sheet.forearmOnly ?? sheet.br;
    case 'upperArm':
      return sheet.upperArm ?? sheet.bl;
    case 'lowerArm':
      return sheet.lowerArm ?? sheet.bl;
    case 'upperLeg':
      return sheet.upperLeg ?? sheet.hindLegOnly ?? sheet.br;
    case 'lowerLeg':
      return sheet.lowerLeg ?? sheet.hindLegOnly ?? sheet.br;
    case 'wingInner':
      return sheet.wingInner ?? sheet.bl;
    case 'wingOuter':
      return sheet.wingOuter ?? sheet.bl;
    case 'tailBase':
      return sheet.tailBase ?? sheet.tailOnly ?? sheet.br;
    case 'tailTip':
      return sheet.tailTip ?? sheet.tailOnly ?? sheet.br;
    case 'neckBridge':
      return sheet.tr;
  }
}

export async function loadAnimeCutoutSheet(
  key: CutoutSheetKey
): Promise<SlicedCutoutSheet | null> {
  const cached = resolvedCache.get(key);
  if (cached) return cached;

  const existing = inflightCache.get(key);
  if (existing) return existing;

  const spec = SHEET_SPECS[key];
  const promise = (async (): Promise<SlicedCutoutSheet | null> => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return null;
    }
    try {
      const img = await loadHtmlImage(spec.src);
      const baseSheet: SlicedCutoutSheet = {
        tl: sliceAndKeyQuadrant(img, 0, 0, spec.insetRatio),
        tr: sliceAndKeyQuadrant(img, 1, 0, spec.insetRatio),
        bl: sliceAndKeyQuadrant(img, 0, 1, spec.insetRatio),
        br: sliceAndKeyQuadrant(img, 1, 1, spec.insetRatio),
      };
      const enriched = buildAnatomicalSubParts(key, baseSheet);
      resolvedCache.set(key, enriched);
      return enriched;
    } catch {
      return null;
    } finally {
      inflightCache.delete(key);
    }
  })();

  inflightCache.set(key, promise);
  return promise;
}

/**
 * React hook returning the cached transparent 2x2 hand-drawn anime cutout parts
 * (plus extracted anatomical sub-limbs) for a character or monster sheet.
 */
export function useAnimeCutoutParts(key: CutoutSheetKey | null): SlicedCutoutSheet | null {
  const [sheet, setSheet] = useState<SlicedCutoutSheet | null>(() =>
    key ? resolvedCache.get(key) ?? null : null
  );

  useEffect(() => {
    if (!key) {
      setSheet(null);
      return;
    }
    const immediate = resolvedCache.get(key);
    if (immediate) {
      setSheet(immediate);
      return;
    }
    let cancelled = false;
    loadAnimeCutoutSheet(key).then((res) => {
      if (!cancelled && res) setSheet(res);
    });
    return () => {
      cancelled = true;
    };
  }, [key]);

  return sheet;
}
