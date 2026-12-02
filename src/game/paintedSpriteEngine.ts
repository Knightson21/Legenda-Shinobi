import type { ElementType } from './types';
import type { MaterialFinishType } from './modularEquipmentSystem';

import shinobiMaleMoveUrl from '../assets/images/shinobi_male_move_sheet_1796041461761.jpg';
import shinobiMaleAttackUrl from '../assets/images/shinobi_male_attack_sheet_1796041463013.jpg';
import kunoichiFemaleMoveUrl from '../assets/images/kunoichi_female_move_sheet_1796041467494.jpg';
import kunoichiFemaleAttackUrl from '../assets/images/kunoichi_female_attack_sheet_1796041468432.jpg';
import enemyShinobiUrl from '../assets/images/enemy_shinobi_sheet_1796041470132.jpg';
import enemyKunoichiUrl from '../assets/images/enemy_kunoichi_sheet_1796041471983.jpg';

export type PaintedSheetId =
  | 'male_move'
  | 'male_attack'
  | 'female_move'
  | 'female_attack'
  | 'enemy_shinobi'
  | 'enemy_kunoichi';

export interface PaintedSheetDescriptor {
  id: PaintedSheetId;
  url: string;
  cols: number;
  rows: number;
  /** Default base outfit primary hex of the painted sheet (used to skip unnecessary dye shifts) */
  basePrimaryHex: string;
  /** Default base accent hex of the painted sheet */
  baseAccentHex: string;
  /** Default slash VFX hue in degrees (for re-tinting glowing energy trails to active element/aura) */
  baseSlashHueDeg: number;
}

export const PAINTED_SHEET_REGISTRY: Record<PaintedSheetId, PaintedSheetDescriptor> = {
  male_move: {
    id: 'male_move',
    url: shinobiMaleMoveUrl,
    cols: 4,
    rows: 2,
    basePrimaryHex: '#1E2536',
    baseAccentHex: '#C5A059',
    baseSlashHueDeg: 174,
  },
  male_attack: {
    id: 'male_attack',
    url: shinobiMaleAttackUrl,
    cols: 3,
    rows: 2,
    basePrimaryHex: '#1E2536',
    baseAccentHex: '#C5A059',
    baseSlashHueDeg: 174,
  },
  female_move: {
    id: 'female_move',
    url: kunoichiFemaleMoveUrl,
    cols: 4,
    rows: 2,
    basePrimaryHex: '#C5C0DE',
    baseAccentHex: '#9F2B3B',
    baseSlashHueDeg: 274,
  },
  female_attack: {
    id: 'female_attack',
    url: kunoichiFemaleAttackUrl,
    cols: 3,
    rows: 2,
    basePrimaryHex: '#C5C0DE',
    baseAccentHex: '#9F2B3B',
    baseSlashHueDeg: 274,
  },
  enemy_shinobi: {
    id: 'enemy_shinobi',
    url: enemyShinobiUrl,
    cols: 3,
    rows: 2,
    basePrimaryHex: '#2A2C35',
    baseAccentHex: '#B91C1C',
    baseSlashHueDeg: 356,
  },
  enemy_kunoichi: {
    id: 'enemy_kunoichi',
    url: enemyKunoichiUrl,
    cols: 3,
    rows: 2,
    basePrimaryHex: '#251F33',
    baseAccentHex: '#8B5CF6',
    baseSlashHueDeg: 272,
  },
};

export interface FrameCellBounds {
  /** Cell coordinates in sheet pixel space */
  cellX: number;
  cellY: number;
  cellW: number;
  cellH: number;
  /** Tight opaque content bounds in sheet pixel space */
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  contentW: number;
  contentH: number;
  /** X centroid of the character body/feet inside the cell */
  anchorX: number;
  /** Bottom foot baseline Y inside the cell */
  footY: number;
  /** Estimated head center X (top 22% of opaque pixels) for crisp portrait crops */
  headCenterX: number;
}

export interface ProcessedSpriteSheet {
  id: PaintedSheetId;
  cols: number;
  rows: number;
  width: number;
  height: number;
  canvas: HTMLCanvasElement;
  frames: FrameCellBounds[];
  /** Median standing body height across frames so every pose stays proportion-locked */
  referenceBodyH: number;
}

export interface PaintedDyeSpec {
  outfitPrimary?: string;
  outfitAccent?: string;
  hairColor?: string;
  weaponAuraColor?: string;
  element?: ElementType;
  materialFinish?: MaterialFinishType;
  /** Optional strength multiplier (0..1, defaults to 0.72) */
  strength?: number;
}

export const ELEMENT_SLASH_HEX: Record<ElementType, string> = {
  api: '#F97316',
  air: '#38BDF8',
  petir: '#FACC15',
  angin: '#34D399',
  tanah: '#D97706',
};

const processedCache = new Map<PaintedSheetId, ProcessedSpriteSheet>();
const loadingPromises = new Map<PaintedSheetId, Promise<ProcessedSpriteSheet | null>>();
const tintedFrameCache = new Map<string, HTMLCanvasElement>();
const MAX_TINTED_CACHE = 180;

// ---- Color math helpers ----

function hexToRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
    return [r, g, b];
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
    return [r, g, b];
  }
  return null;
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return [h * 60, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const hn = ((h % 360) + 360) % 360 / 360;
  if (s <= 0.0001) {
    const v = Math.round(Math.max(0, Math.min(1, l)) * 255);
    return [v, v, v];
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue2rgb = (t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  return [
    Math.round(Math.max(0, Math.min(1, hue2rgb(hn + 1 / 3))) * 255),
    Math.round(Math.max(0, Math.min(1, hue2rgb(hn))) * 255),
    Math.round(Math.max(0, Math.min(1, hue2rgb(hn - 1 / 3))) * 255),
  ];
}

function hueDistanceDeg(a: number, b: number): number {
  const diff = Math.abs((((a - b) % 360) + 540) % 360 - 180);
  return diff;
}

function colorDistanceRgb(a: [number, number, number], b: [number, number, number]): number {
  const dr = a[0] - b[0];
  const dg = a[1] - b[1];
  const db = a[2] - b[2];
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

/**
 * Removes pure solid white/off-white background strictly via border + cell-margin BFS flood fill,
 * preserving 100% of interior white clothing, sclera, and highlights.
 * Applies a 2-pass soft edge feather & white-fringe decontamination so edges look crisp on dark stages.
 */
function keyWhiteBackground(
  imgData: ImageData,
  cols: number,
  rows: number
): void {
  const { width, height, data } = imgData;
  const total = width * height;
  const visited = new Uint8Array(total);
  const bgMask = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const isBackgroundCandidate = (idx: number): boolean => {
    const o = idx * 4;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const max = r > g ? (r > b ? r : b) : g > b ? g : b;
    const min = r < g ? (r < b ? r : b) : g < b ? g : b;
    const chroma = max - min;
    const lum = (r * 77 + g * 150 + b * 29) >> 8;
    // Allow slight JPEG compression noise around pure white
    return lum >= 232 && chroma <= 26;
  };

  const enqueue = (x: number, y: number) => {
    if (x < 0 || x >= width || y < 0 || y >= height) return;
    const idx = y * width + x;
    if (visited[idx]) return;
    if (!isBackgroundCandidate(idx)) return;
    visited[idx] = 1;
    bgMask[idx] = 1;
    queue[tail++] = idx;
  };

  // Seed outer perimeter of the entire sheet
  for (let x = 0; x < width; x++) {
    enqueue(x, 0);
    enqueue(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    enqueue(0, y);
    enqueue(width - 1, y);
  }

  // Also seed grid cell dividing lines (in case an enclosed area touches a cell boundary)
  for (let c = 1; c < cols; c++) {
    const gx = Math.round((c * width) / cols);
    for (let y = 0; y < height; y += 2) enqueue(gx, y);
  }
  for (let r = 1; r < rows; r++) {
    const gy = Math.round((r * height) / rows);
    for (let x = 0; x < width; x += 2) enqueue(x, gy);
  }

  // Fast 4-connected flood fill
  while (head < tail) {
    const idx = queue[head++];
    const x = idx % width;
    const y = (idx - x) / width;

    if (x > 0) enqueue(x - 1, y);
    if (x + 1 < width) enqueue(x + 1, y);
    if (y > 0) enqueue(x, y - 1);
    if (y + 1 < height) enqueue(x, y + 1);
  }

  // Apply hard transparency to flood-filled exterior background
  for (let i = 0; i < total; i++) {
    if (bgMask[i]) {
      data[i * 4 + 3] = 0;
    }
  }

  // Pass 2: Soft anti-aliased edge feathering & white-fringe decontamination
  // Only inspects foreground pixels directly adjacent (8-neighbors) to background pixels.
  const fringeAlpha = new Uint8Array(total);
  fringeAlpha.fill(255);

  for (let y = 1; y < height - 1; y++) {
    const rowOff = y * width;
    for (let x = 1; x < width - 1; x++) {
      const idx = rowOff + x;
      if (bgMask[idx]) continue;

      let bgNeighbors = 0;
      if (bgMask[idx - 1]) bgNeighbors++;
      if (bgMask[idx + 1]) bgNeighbors++;
      if (bgMask[idx - width]) bgNeighbors++;
      if (bgMask[idx + width]) bgNeighbors++;
      if (bgMask[idx - width - 1]) bgNeighbors++;
      if (bgMask[idx - width + 1]) bgNeighbors++;
      if (bgMask[idx + width - 1]) bgNeighbors++;
      if (bgMask[idx + width + 1]) bgNeighbors++;

      if (bgNeighbors === 0) continue;

      const o = idx * 4;
      const r = data[o];
      const g = data[o + 1];
      const b = data[o + 2];
      const max = r > g ? (r > b ? r : b) : g > b ? g : b;
      const min = r < g ? (r < b ? r : b) : g < b ? g : b;
      const chroma = max - min;
      const lum = (r * 77 + g * 150 + b * 29) >> 8;

      // Softly feather near-white JPEG halo pixels along the silhouette edge
      if (lum > 188 && chroma < 38) {
        const t = Math.max(0, Math.min(1, (242 - lum) / 56));
        const a = Math.round(t * t * 255);
        fringeAlpha[idx] = a;
        // Decontaminate white halo by pulling RGB slightly darker toward ink tone
        const pull = 1 - t * 0.28;
        data[o] = Math.round(r * (0.72 + 0.28 * t) * pull + r * (1 - pull));
        data[o + 1] = Math.round(g * (0.72 + 0.28 * t) * pull + g * (1 - pull));
        data[o + 2] = Math.round(b * (0.72 + 0.28 * t) * pull + b * (1 - pull));
      } else if (lum > 224 && chroma < 70 && bgNeighbors >= 3) {
        // Softly feather luminous energy slash glow edges so they blend smoothly
        const t = Math.max(0, Math.min(1, (250 - lum) / 30));
        fringeAlpha[idx] = Math.round(Math.max(40, t * 255));
      }
    }
  }

  for (let i = 0; i < total; i++) {
    if (!bgMask[i] && fringeAlpha[i] < 255) {
      data[i * 4 + 3] = fringeAlpha[i];
    }
  }
}

/**
 * Computes tight per-cell bounding boxes, foot baseline Y, body horizontal anchor,
 * and head center X so animations play with rock-steady alignment.
 */
function computeCellBounds(
  imgData: ImageData,
  cols: number,
  rows: number
): { frames: FrameCellBounds[]; referenceBodyH: number } {
  const { width, height, data } = imgData;
  const cellW = width / cols;
  const cellH = height / rows;
  const frames: FrameCellBounds[] = [];
  const heights: number[] = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx0 = Math.floor(c * cellW);
      const cy0 = Math.floor(r * cellH);
      const cx1 = Math.min(width - 1, Math.floor((c + 1) * cellW) - 1);
      const cy1 = Math.min(height - 1, Math.floor((r + 1) * cellH) - 1);

      let minX = cx1;
      let minY = cy1;
      let maxX = cx0;
      let maxY = cy0;
      let found = false;

      // Scan opaque content (alpha > 42 ignores faint glow halo when computing structural bounds)
      for (let y = cy0; y <= cy1; y++) {
        const rowOff = y * width;
        for (let x = cx0; x <= cx1; x++) {
          const a = data[(rowOff + x) * 4 + 3];
          if (a > 24) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
            found = true;
          }
        }
      }

      if (!found) {
        frames.push({
          cellX: cx0,
          cellY: cy0,
          cellW: cx1 - cx0 + 1,
          cellH: cy1 - cy0 + 1,
          minX: cx0,
          minY: cy0,
          maxX: cx1,
          maxY: cy1,
          contentW: cx1 - cx0 + 1,
          contentH: cy1 - cy0 + 1,
          anchorX: (cx0 + cx1) * 0.5,
          footY: cy1,
          headCenterX: (cx0 + cx1) * 0.5,
        });
        continue;
      }

      const contentW = Math.max(1, maxX - minX + 1);
      const contentH = Math.max(1, maxY - minY + 1);
      heights.push(contentH);

      // Compute weighted horizontal centroid of the lower-middle torso/legs (ignoring wide sword arcs)
      let bodySumX = 0;
      let bodyCount = 0;
      const bodyTop = minY + Math.floor(contentH * 0.25);
      const bodyBot = maxY;
      for (let y = bodyTop; y <= bodyBot; y += 2) {
        const rowOff = y * width;
        for (let x = minX; x <= maxX; x += 2) {
          const o = (rowOff + x) * 4;
          const a = data[o + 3];
          if (a > 200) {
            // Down-weight bright cyan/violet energy slash smear pixels
            const lum = (data[o] * 77 + data[o + 1] * 150 + data[o + 2] * 29) >> 8;
            if (lum < 218) {
              bodySumX += x;
              bodyCount++;
            }
          }
        }
      }

      // Compute head X centroid from top 22% of opaque character pixels
      let headSumX = 0;
      let headCount = 0;
      const headBot = minY + Math.floor(contentH * 0.24);
      for (let y = minY; y <= headBot; y += 2) {
        const rowOff = y * width;
        for (let x = minX; x <= maxX; x += 2) {
          const o = (rowOff + x) * 4;
          if (data[o + 3] > 210) {
            const lum = (data[o] * 77 + data[o + 1] * 150 + data[o + 2] * 29) >> 8;
            if (lum < 215) {
              headSumX += x;
              headCount++;
            }
          }
        }
      }

      const anchorX = bodyCount > 20 ? bodySumX / bodyCount : (minX + maxX) * 0.5;
      const headCenterX = headCount > 12 ? headSumX / headCount : anchorX;

      frames.push({
        cellX: cx0,
        cellY: cy0,
        cellW: cx1 - cx0 + 1,
        cellH: cy1 - cy0 + 1,
        minX,
        minY,
        maxX,
        maxY,
        contentW,
        contentH,
        anchorX,
        footY: maxY,
        headCenterX,
      });
    }
  }

  heights.sort((a, b) => a - b);
  const referenceBodyH =
    heights.length > 0
      ? heights[Math.floor(heights.length * 0.6)]
      : Math.floor(cellH * 0.85);

  return { frames, referenceBodyH };
}

export function getCachedProcessedSheet(id: PaintedSheetId): ProcessedSpriteSheet | null {
  return processedCache.get(id) ?? null;
}

export function loadProcessedSpriteSheet(
  id: PaintedSheetId
): Promise<ProcessedSpriteSheet | null> {
  const existing = processedCache.get(id);
  if (existing) return Promise.resolve(existing);

  const inflight = loadingPromises.get(id);
  if (inflight) return inflight;

  const desc = PAINTED_SHEET_REGISTRY[id];
  const promise = new Promise<ProcessedSpriteSheet | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0);
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        keyWhiteBackground(imgData, desc.cols, desc.rows);
        ctx.putImageData(imgData, 0, 0);

        const { frames, referenceBodyH } = computeCellBounds(
          imgData,
          desc.cols,
          desc.rows
        );
        const processed: ProcessedSpriteSheet = {
          id,
          cols: desc.cols,
          rows: desc.rows,
          width: canvas.width,
          height: canvas.height,
          canvas,
          frames,
          referenceBodyH,
        };
        processedCache.set(id, processed);
        resolve(processed);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => {
      resolve(null);
    };
    img.src = desc.url;
  });

  loadingPromises.set(id, promise);
  return promise;
}

/**
 * Builds a deterministic cache key for a live-dyed frame.
 */
function buildDyeKey(
  sheetId: PaintedSheetId,
  frameIdx: number,
  dye?: PaintedDyeSpec
): string | null {
  if (!dye) return null;
  const desc = PAINTED_SHEET_REGISTRY[sheetId];
  const primRgb = dye.outfitPrimary ? hexToRgb(dye.outfitPrimary) : null;
  const basePrimRgb = hexToRgb(desc.basePrimaryHex);
  const accRgb = dye.outfitAccent ? hexToRgb(dye.outfitAccent) : null;
  const baseAccRgb = hexToRgb(desc.baseAccentHex);

  const primChanged =
    primRgb && basePrimRgb ? colorDistanceRgb(primRgb, basePrimRgb) > 36 : false;
  const accChanged =
    accRgb && baseAccRgb ? colorDistanceRgb(accRgb, baseAccRgb) > 42 : false;
  const slashHex =
    dye.weaponAuraColor ?? (dye.element ? ELEMENT_SLASH_HEX[dye.element] : undefined);
  const slashRgb = slashHex ? hexToRgb(slashHex) : null;
  const slashChanged = slashRgb
    ? hueDistanceDeg(rgbToHsl(slashRgb[0], slashRgb[1], slashRgb[2])[0], desc.baseSlashHueDeg) > 18
    : false;

  if (!primChanged && !accChanged && !slashChanged) {
    return null;
  }

  return `${sheetId}:${frameIdx}:${primChanged ? dye.outfitPrimary : '-'}:${accChanged ? dye.outfitAccent : '-'}:${slashChanged ? slashHex : '-'}:${dye.strength ?? 0.72}`;
}

/**
 * Returns a live-dyed, skin-protected, luminance-preserving canvas for a single frame.
 * Returns null if no recoloring is needed (caller draws directly from processed.canvas).
 */
export function getTintedFrameCanvas(
  processed: ProcessedSpriteSheet,
  frameIdx: number,
  dye?: PaintedDyeSpec
): HTMLCanvasElement | null {
  const cacheKey = buildDyeKey(processed.id, frameIdx, dye);
  if (!cacheKey || !dye) return null;

  const cached = tintedFrameCache.get(cacheKey);
  if (cached) {
    // Refresh LRU order
    tintedFrameCache.delete(cacheKey);
    tintedFrameCache.set(cacheKey, cached);
    return cached;
  }

  const bounds = processed.frames[frameIdx];
  if (!bounds) return null;

  const desc = PAINTED_SHEET_REGISTRY[processed.id];
  const w = bounds.contentW;
  const h = bounds.contentH;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.drawImage(
    processed.canvas,
    bounds.minX,
    bounds.minY,
    w,
    h,
    0,
    0,
    w,
    h
  );

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  const primRgb = dye.outfitPrimary ? hexToRgb(dye.outfitPrimary) : null;
  const primHsl = primRgb ? rgbToHsl(primRgb[0], primRgb[1], primRgb[2]) : null;
  const basePrimRgb = hexToRgb(desc.basePrimaryHex);
  const primActive =
    primRgb && basePrimRgb ? colorDistanceRgb(primRgb, basePrimRgb) > 36 : false;

  const accRgb = dye.outfitAccent ? hexToRgb(dye.outfitAccent) : null;
  const accHsl = accRgb ? rgbToHsl(accRgb[0], accRgb[1], accRgb[2]) : null;
  const baseAccRgb = hexToRgb(desc.baseAccentHex);
  const baseAccHsl = baseAccRgb ? rgbToHsl(baseAccRgb[0], baseAccRgb[1], baseAccRgb[2]) : null;
  const accActive =
    accRgb && baseAccRgb ? colorDistanceRgb(accRgb, baseAccRgb) > 42 : false;

  const slashHex =
    dye.weaponAuraColor ?? (dye.element ? ELEMENT_SLASH_HEX[dye.element] : undefined);
  const slashRgb = slashHex ? hexToRgb(slashHex) : null;
  const slashHsl = slashRgb ? rgbToHsl(slashRgb[0], slashRgb[1], slashRgb[2]) : null;
  const slashActive = slashHsl
    ? hueDistanceDeg(slashHsl[0], desc.baseSlashHueDeg) > 18
    : false;

  const strength = Math.max(0.25, Math.min(0.95, dye.strength ?? 0.72));

  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3];
    if (a < 16) continue;

    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const [ph, ps, pl] = rgbToHsl(r, g, b);

    // 1. Protect crisp dark ink lineart and pure specular white highlights
    if (pl < 0.11 || pl > 0.94) continue;

    // 2. Protect natural anime skin tones (warm peach/tan range)
    const isSkin =
      ph >= 8 &&
      ph <= 44 &&
      ps >= 0.14 &&
      ps <= 0.68 &&
      pl >= 0.44 &&
      pl <= 0.92;
    if (isSkin) continue;

    // 3. Re-tint luminous energy slash arcs to match active Element / Weapon Aura
    if (
      slashActive &&
      slashHsl &&
      ps > 0.36 &&
      pl > 0.45 &&
      hueDistanceDeg(ph, desc.baseSlashHueDeg) < 38
    ) {
      const [nr, ng, nb] = hslToRgb(
        slashHsl[0],
        Math.min(0.98, Math.max(ps, slashHsl[1] * 0.92)),
        pl
      );
      d[i] = nr;
      d[i + 1] = ng;
      d[i + 2] = nb;
      continue;
    }

    // 4. Re-tint accent zones (obi sash, crimson scarf, gold/violet trim)
    if (
      accActive &&
      accHsl &&
      baseAccHsl &&
      ps > 0.24 &&
      hueDistanceDeg(ph, baseAccHsl[0]) < 36
    ) {
      const targetS = Math.min(0.92, ps * 0.45 + accHsl[1] * 0.55);
      const targetL = Math.max(0.14, Math.min(0.86, pl * 0.84 + accHsl[2] * 0.16));
      const [nr, ng, nb] = hslToRgb(accHsl[0], targetS, targetL);
      d[i] = Math.round(r * (1 - strength) + nr * strength);
      d[i + 1] = Math.round(g * (1 - strength) + ng * strength);
      d[i + 2] = Math.round(b * (1 - strength) + nb * strength);
      continue;
    }

    // 5. Re-tint main garment/coat/armor panels while preserving cel-shading contrast
    if (primActive && primHsl && pl >= 0.13 && pl <= 0.88) {
      // Slightly gentler tint on near-black shadows so deep folds stay crisp
      const lWeight = pl < 0.24 ? (pl - 0.11) / 0.13 : 1;
      const mix = strength * 0.72 * lWeight;
      const targetS = Math.min(0.85, Math.max(0.08, primHsl[1] * 0.78 + ps * 0.22));
      const targetL = Math.max(0.12, Math.min(0.86, pl * 0.78 + primHsl[2] * 0.22));
      const [nr, ng, nb] = hslToRgb(primHsl[0], targetS, targetL);
      d[i] = Math.round(r * (1 - mix) + nr * mix);
      d[i + 1] = Math.round(g * (1 - mix) + ng * mix);
      d[i + 2] = Math.round(b * (1 - mix) + nb * mix);
    }
  }

  ctx.putImageData(imgData, 0, 0);

  if (tintedFrameCache.size >= MAX_TINTED_CACHE) {
    const oldestKey = tintedFrameCache.keys().next().value;
    if (oldestKey) tintedFrameCache.delete(oldestKey);
  }
  tintedFrameCache.set(cacheKey, out);
  return out;
}

/** Pre-warms player sheets early in idle browser time so first render is instant */
export function prewarmPaintedSheets(): void {
  const ids: PaintedSheetId[] = [
    'male_move',
    'male_attack',
    'female_move',
    'female_attack',
    'enemy_shinobi',
    'enemy_kunoichi',
  ];
  for (const id of ids) {
    void loadProcessedSpriteSheet(id);
  }
}
