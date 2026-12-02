import puppetMaleShinobiUrl from '../assets/images/ragdoll_semi3d_male_shinobi_1796044924124.jpg';
import puppetFemaleKunoichiUrl from '../assets/images/ragdoll_semi3d_female_kunoichi_1796044925801.jpg';
import puppetEnemyShinobiUrl from '../assets/images/ragdoll_semi3d_enemy_shinobi_1796044927906.jpg';
import puppetEnemyKunoichiUrl from '../assets/images/ragdoll_semi3d_enemy_kunoichi_1796044929125.jpg';

export type PuppetAtlasId =
  | 'male_shinobi'
  | 'female_kunoichi'
  | 'enemy_shinobi'
  | 'enemy_kunoichi';

export type PuppetPartKey =
  | 'torso'
  | 'coatTail'
  | 'upperArm'
  | 'forearm'
  | 'thigh'
  | 'shinBoot'
  | 'backHair'
  | 'waistDrape'
  | 'pauldron'
  | 'weapon';

export interface PuppetAtlasDescriptor {
  id: PuppetAtlasId;
  url: string;
  cols: number;
  rows: number;
  /** Inset px from each cell edge to strip any faint grid divider lines */
  cellInsetPx: number;
  basePrimaryHex: string;
  baseAccentHex: string;
  baseHairHex: string;
  /** Relative Y split ratios for limb articulation (knee & elbow) */
  armSplitRatio: number;
  legSplitRatio: number;
  /** True when the coatTail cell is a neck scarf (mounts near neck) vs lower coat tail (mounts at waist) */
  coatTailIsScarf: boolean;
  /** True when the weapon blade points downward in the atlas cell */
  weaponPointsDown?: boolean;
  /** Trims outer hanging jacket sleeves on torso cell so articulated arms never double up */
  torsoSleevelessTrim?: boolean;
}

export const PUPPET_ATLAS_REGISTRY: Record<PuppetAtlasId, PuppetAtlasDescriptor> = {
  male_shinobi: {
    id: 'male_shinobi',
    url: puppetMaleShinobiUrl,
    cols: 4,
    rows: 2,
    cellInsetPx: 6,
    basePrimaryHex: '#1D2434',
    baseAccentHex: '#C8A252',
    baseHairHex: '#1E2036',
    armSplitRatio: 0.47,
    legSplitRatio: 0.49,
    coatTailIsScarf: false,
    torsoSleevelessTrim: true,
  },
  female_kunoichi: {
    id: 'female_kunoichi',
    url: puppetFemaleKunoichiUrl,
    cols: 4,
    rows: 2,
    cellInsetPx: 6,
    basePrimaryHex: '#D8CEE6',
    baseAccentHex: '#9C2840',
    baseHairHex: '#28244A',
    armSplitRatio: 0.46,
    legSplitRatio: 0.49,
    coatTailIsScarf: false,
  },
  enemy_shinobi: {
    id: 'enemy_shinobi',
    url: puppetEnemyShinobiUrl,
    cols: 4,
    rows: 2,
    cellInsetPx: 6,
    basePrimaryHex: '#353B46',
    baseAccentHex: '#9E2A32',
    baseHairHex: '#9AA0AE',
    armSplitRatio: 0.47,
    legSplitRatio: 0.49,
    coatTailIsScarf: true,
  },
  enemy_kunoichi: {
    id: 'enemy_kunoichi',
    url: puppetEnemyKunoichiUrl,
    cols: 4,
    rows: 2,
    cellInsetPx: 6,
    basePrimaryHex: '#2A2334',
    baseAccentHex: '#84609E',
    baseHairHex: '#251E38',
    armSplitRatio: 0.46,
    legSplitRatio: 0.49,
    coatTailIsScarf: true,
  },
};

export interface ExtractedPuppetPart {
  key: PuppetPartKey;
  canvas: HTMLCanvasElement;
  dataUrl: string;
  width: number;
  height: number;
  aspect: number;
}

export interface ProcessedPuppetAtlas {
  id: PuppetAtlasId;
  descriptor: PuppetAtlasDescriptor;
  parts: Record<PuppetPartKey, ExtractedPuppetPart>;
}

export interface PuppetDyeConfig {
  outfitPrimary?: string;
  outfitAccent?: string;
  hairColor?: string;
  strength?: number;
}

const atlasCache = new Map<PuppetAtlasId, ProcessedPuppetAtlas>();
const atlasPromises = new Map<PuppetAtlasId, Promise<ProcessedPuppetAtlas | null>>();
const dyedUrlCache = new Map<string, string>();
const MAX_DYED_URL_CACHE = 320;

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
  const hn = (((h % 360) + 360) % 360) / 360;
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
  return Math.abs((((a - b) % 360) + 540) % 360 - 180);
}

function colorDistanceRgb(a: [number, number, number], b: [number, number, number]): number {
  const dr = a[0] - b[0];
  const dg = a[1] - b[1];
  const db = a[2] - b[2];
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

/**
 * Removes solid white background strictly via outer-border BFS flood-fill on a cropped cell,
 * preserving 100% of interior ivory/silver/skin highlights, with anti-aliased edge feathering.
 */
function keyCellWhiteBackground(imgData: ImageData): void {
  const { width, height, data } = imgData;
  const total = width * height;
  const visited = new Uint8Array(total);
  const bgMask = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const isWhiteBg = (idx: number): boolean => {
    const o = idx * 4;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const max = r > g ? (r > b ? r : b) : g > b ? g : b;
    const min = r < g ? (r < b ? r : b) : g < b ? g : b;
    const chroma = max - min;
    const lum = (r * 77 + g * 150 + b * 29) >> 8;
    return lum >= 230 && chroma <= 26;
  };

  const enqueue = (x: number, y: number) => {
    if (x < 0 || x >= width || y < 0 || y >= height) return;
    const idx = y * width + x;
    if (visited[idx] || !isWhiteBg(idx)) return;
    visited[idx] = 1;
    bgMask[idx] = 1;
    queue[tail++] = idx;
  };

  for (let x = 0; x < width; x++) {
    enqueue(x, 0);
    enqueue(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    enqueue(0, y);
    enqueue(width - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % width;
    const y = (idx - x) / width;
    if (x > 0) enqueue(x - 1, y);
    if (x + 1 < width) enqueue(x + 1, y);
    if (y > 0) enqueue(x, y - 1);
    if (y + 1 < height) enqueue(x, y + 1);
  }

  for (let i = 0; i < total; i++) {
    if (bgMask[i]) data[i * 4 + 3] = 0;
  }

  // Pass 2: Soft edge feathering & white fringe decontamination
  const nextAlpha = new Uint8Array(total);
  nextAlpha.fill(255);
  for (let y = 1; y < height - 1; y++) {
    const rowOff = y * width;
    for (let x = 1; x < width - 1; x++) {
      const idx = rowOff + x;
      if (bgMask[idx]) continue;
      if (
        !bgMask[idx - 1] &&
        !bgMask[idx + 1] &&
        !bgMask[idx - width] &&
        !bgMask[idx + width]
      ) {
        continue;
      }
      const o = idx * 4;
      const r = data[o];
      const g = data[o + 1];
      const b = data[o + 2];
      const max = r > g ? (r > b ? r : b) : g > b ? g : b;
      const min = r < g ? (r < b ? r : b) : g < b ? g : b;
      const chroma = max - min;
      const lum = (r * 77 + g * 150 + b * 29) >> 8;
      if (lum > 186 && chroma < 38) {
        const t = Math.max(0, Math.min(1, (240 - lum) / 56));
        nextAlpha[idx] = Math.round(t * t * 255);
        const darken = 0.74 + 0.26 * t;
        data[o] = Math.round(r * darken);
        data[o + 1] = Math.round(g * darken);
        data[o + 2] = Math.round(b * darken);
      }
    }
  }
  for (let i = 0; i < total; i++) {
    if (!bgMask[i] && nextAlpha[i] < 255) {
      data[i * 4 + 3] = nextAlpha[i];
    }
  }
}

/**
 * Extracts a single grid cell from the full atlas canvas, keys white background,
 * and tight-crops to opaque content bounds.
 */
function extractCroppedCell(
  sourceImg: HTMLImageElement,
  col: number,
  row: number,
  cols: number,
  rows: number,
  insetPx: number
): HTMLCanvasElement {
  const cellW = Math.floor(sourceImg.naturalWidth / cols);
  const cellH = Math.floor(sourceImg.naturalHeight / rows);
  const sx = col * cellW + insetPx;
  const sy = row * cellH + insetPx;
  const sw = Math.max(8, cellW - insetPx * 2);
  const sh = Math.max(8, cellH - insetPx * 2);

  const raw = document.createElement('canvas');
  raw.width = sw;
  raw.height = sh;
  const rctx = raw.getContext('2d', { willReadFrequently: true });
  if (!rctx) return raw;

  rctx.drawImage(sourceImg, sx, sy, sw, sh, 0, 0, sw, sh);
  const imgData = rctx.getImageData(0, 0, sw, sh);
  keyCellWhiteBackground(imgData);
  rctx.putImageData(imgData, 0, 0);

  // Tight crop to opaque bounds
  const { data } = imgData;
  let minX = sw;
  let minY = sh;
  let maxX = 0;
  let maxY = 0;
  let found = false;

  for (let y = 0; y < sh; y++) {
    const rowOff = y * sw;
    for (let x = 0; x < sw; x++) {
      if (data[(rowOff + x) * 4 + 3] > 28) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        found = true;
      }
    }
  }

  if (!found) return raw;

  const pad = 2;
  const cx0 = Math.max(0, minX - pad);
  const cy0 = Math.max(0, minY - pad);
  const cw = Math.min(sw - cx0, maxX - cx0 + 1 + pad * 2);
  const ch = Math.min(sh - cy0, maxY - cy0 + 1 + pad * 2);

  const cropped = document.createElement('canvas');
  cropped.width = Math.max(1, cw);
  cropped.height = Math.max(1, ch);
  const cctx = cropped.getContext('2d');
  if (cctx) {
    cctx.drawImage(raw, cx0, cy0, cw, ch, 0, 0, cw, ch);
  }
  return cropped;
}

/**
 * Cleanly trims protruding left & right outer sleeves from a jacketed torso cell,
 * leaving a sleek sleeveless upright athletic haori vest (V-taper shoulder to waist)
 * with feathered edges so articulated Ragdoll arms never create double-arm overlap.
 */
function trimOuterSleevesFromTorso(src: HTMLCanvasElement): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const ctx = work.getContext('2d', { willReadFrequently: true });
  if (!ctx) return src;

  ctx.drawImage(src, 0, 0);
  const imgData = ctx.getImageData(0, 0, w, h);
  const { data } = imgData;

  let minX = w;
  let maxX = 0;
  let minY = h;
  let maxY = 0;

  for (let y = 0; y < h; y++) {
    const t = y / Math.max(1, h - 1);
    // Keep full neck at top (t < 0.24); V-taper vest edges from shoulder down to waist
    const leftBound = t < 0.24 ? w * 0.22 : w * (0.28 + Math.max(0, t - 0.24) * 0.08);
    const rightBound = t < 0.24 ? w * 0.80 : w * (0.83 - Math.max(0, t - 0.24) * 0.06);
    const feather = 6;
    const rowOff = y * w;

    for (let x = 0; x < w; x++) {
      const aIdx = (rowOff + x) * 4 + 3;
      if (data[aIdx] === 0) continue;

      let mask = 1;
      if (x < leftBound) {
        mask = Math.max(0, 1 - (leftBound - x) / feather);
      } else if (x > rightBound) {
        mask = Math.max(0, 1 - (x - rightBound) / feather);
      }

      if (mask <= 0.01) {
        data[aIdx] = 0;
      } else {
        if (mask < 1) data[aIdx] = Math.round(data[aIdx] * mask);
        if (data[aIdx] > 28) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  if (maxX <= minX || maxY <= minY) return src;

  const pad = 2;
  const cx0 = Math.max(0, minX - pad);
  const cy0 = Math.max(0, minY - pad);
  const cw = Math.min(w - cx0, maxX - cx0 + 1 + pad * 2);
  const ch = Math.min(h - cy0, maxY - cy0 + 1 + pad * 2);
  const trimmed = document.createElement('canvas');
  trimmed.width = Math.max(1, cw);
  trimmed.height = Math.max(1, ch);
  const tctx = trimmed.getContext('2d');
  if (tctx) tctx.drawImage(work, cx0, cy0, cw, ch, 0, 0, cw, ch);
  return trimmed;
}

/**
 * Splits a vertical limb canvas (arm or leg) into articulated upper & lower segments
 * with a gentle overlapping feathered seam right at the elbow/knee joint so 60fps bending
 * never shows gaps or harsh cut edges!
 */
function splitLimbVertical(
  limbCanvas: HTMLCanvasElement,
  splitRatio: number
): { upper: HTMLCanvasElement; lower: HTMLCanvasElement } {
  const w = limbCanvas.width;
  const h = limbCanvas.height;
  const overlapPx = Math.max(6, Math.round(h * 0.055));
  const splitY = Math.round(h * splitRatio);

  // Upper segment: 0 .. splitY + overlapPx with soft bottom fade
  const upperH = Math.min(h, splitY + overlapPx);
  const upper = document.createElement('canvas');
  upper.width = w;
  upper.height = Math.max(1, upperH);
  const uctx = upper.getContext('2d', { willReadFrequently: true });
  if (uctx) {
    uctx.drawImage(limbCanvas, 0, 0, w, upperH, 0, 0, w, upperH);
    const id = uctx.getImageData(0, 0, w, upperH);
    const fadeStart = Math.max(0, upperH - Math.round(overlapPx * 1.1));
    for (let y = fadeStart; y < upperH; y++) {
      const t = 1 - (y - fadeStart) / Math.max(1, upperH - fadeStart);
      const rowOff = y * w;
      for (let x = 0; x < w; x++) {
        const aIdx = (rowOff + x) * 4 + 3;
        id.data[aIdx] = Math.round(id.data[aIdx] * Math.sqrt(Math.max(0, t)));
      }
    }
    uctx.putImageData(id, 0, 0);
  }

  // Lower segment: splitY - overlapPx .. h with soft top fade
  const lowerStartY = Math.max(0, splitY - overlapPx);
  const lowerH = Math.max(1, h - lowerStartY);
  const lower = document.createElement('canvas');
  lower.width = w;
  lower.height = lowerH;
  const lctx = lower.getContext('2d', { willReadFrequently: true });
  if (lctx) {
    lctx.drawImage(limbCanvas, 0, lowerStartY, w, lowerH, 0, 0, w, lowerH);
    const id = lctx.getImageData(0, 0, w, lowerH);
    const fadeEnd = Math.min(lowerH, Math.round(overlapPx * 1.1));
    for (let y = 0; y < fadeEnd; y++) {
      const t = y / Math.max(1, fadeEnd);
      const rowOff = y * w;
      for (let x = 0; x < w; x++) {
        const aIdx = (rowOff + x) * 4 + 3;
        id.data[aIdx] = Math.round(id.data[aIdx] * Math.sqrt(Math.max(0, t)));
      }
    }
    lctx.putImageData(id, 0, 0);
  }

  return { upper, lower };
}

function wrapPart(key: PuppetPartKey, canvas: HTMLCanvasElement): ExtractedPuppetPart {
  return {
    key,
    canvas,
    dataUrl: canvas.toDataURL('image/png'),
    width: canvas.width,
    height: canvas.height,
    aspect: canvas.width / Math.max(1, canvas.height),
  };
}

export function getCachedPuppetAtlas(id: PuppetAtlasId): ProcessedPuppetAtlas | null {
  return atlasCache.get(id) ?? null;
}

export function loadPuppetAtlas(
  id: PuppetAtlasId
): Promise<ProcessedPuppetAtlas | null> {
  const existing = atlasCache.get(id);
  if (existing) return Promise.resolve(existing);

  const inflight = atlasPromises.get(id);
  if (inflight) return inflight;

  const desc = PUPPET_ATLAS_REGISTRY[id];
  const promise = new Promise<ProcessedPuppetAtlas | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        let torsoCanvas = extractCroppedCell(img, 0, 0, desc.cols, desc.rows, desc.cellInsetPx);
        if (desc.torsoSleevelessTrim) {
          torsoCanvas = trimOuterSleevesFromTorso(torsoCanvas);
        }
        const coatTailCanvas = extractCroppedCell(img, 1, 0, desc.cols, desc.rows, desc.cellInsetPx);
        const armFullCanvas = extractCroppedCell(img, 2, 0, desc.cols, desc.rows, desc.cellInsetPx);
        const legFullCanvas = extractCroppedCell(img, 3, 0, desc.cols, desc.rows, desc.cellInsetPx);
        const backHairCanvas = extractCroppedCell(img, 0, 1, desc.cols, desc.rows, desc.cellInsetPx);
        const waistCanvas = extractCroppedCell(img, 1, 1, desc.cols, desc.rows, desc.cellInsetPx);
        const pauldronCanvas = extractCroppedCell(img, 2, 1, desc.cols, desc.rows, desc.cellInsetPx);
        const weaponCanvas = extractCroppedCell(img, 3, 1, desc.cols, desc.rows, desc.cellInsetPx);

        const { upper: upperArmCanvas, lower: forearmCanvas } = splitLimbVertical(
          armFullCanvas,
          desc.armSplitRatio
        );
        const { upper: thighCanvas, lower: shinBootCanvas } = splitLimbVertical(
          legFullCanvas,
          desc.legSplitRatio
        );

        const processed: ProcessedPuppetAtlas = {
          id,
          descriptor: desc,
          parts: {
            torso: wrapPart('torso', torsoCanvas),
            coatTail: wrapPart('coatTail', coatTailCanvas),
            upperArm: wrapPart('upperArm', upperArmCanvas),
            forearm: wrapPart('forearm', forearmCanvas),
            thigh: wrapPart('thigh', thighCanvas),
            shinBoot: wrapPart('shinBoot', shinBootCanvas),
            backHair: wrapPart('backHair', backHairCanvas),
            waistDrape: wrapPart('waistDrape', waistCanvas),
            pauldron: wrapPart('pauldron', pauldronCanvas),
            weapon: wrapPart('weapon', weaponCanvas),
          },
        };
        atlasCache.set(id, processed);
        resolve(processed);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = desc.url;
  });

  atlasPromises.set(id, promise);
  return promise;
}

/**
 * Returns a live-dyed, skin-protected, ink-preserving PNG DataURL for an individual puppet part.
 * Uses an LRU cache so Rumah Dye Lab real-time editing and 60fps skeletal animation stay instant!
 */
export function getDyedPuppetPartUrl(
  atlas: ProcessedPuppetAtlas,
  partKey: PuppetPartKey,
  dye?: PuppetDyeConfig
): string {
  const part = atlas.parts[partKey];
  if (!dye || partKey === 'weapon') return part.dataUrl;

  const desc = atlas.descriptor;

  // Special hair-dyeing pass for backHair so painted ponytail/braid matches AnimeHeadSvg hairColor!
  if (partKey === 'backHair') {
    const hairRgb = dye.hairColor ? hexToRgb(dye.hairColor) : null;
    const baseHairRgb = hexToRgb(desc.baseHairHex);
    if (!hairRgb || !baseHairRgb || colorDistanceRgb(hairRgb, baseHairRgb) < 34) {
      return part.dataUrl;
    }
    const cacheKey = `${atlas.id}:backHair:${dye.hairColor}`;
    const hit = dyedUrlCache.get(cacheKey);
    if (hit) return hit;

    const targetHsl = rgbToHsl(hairRgb[0], hairRgb[1], hairRgb[2]);
    const out = document.createElement('canvas');
    out.width = part.width;
    out.height = part.height;
    const ctx = out.getContext('2d', { willReadFrequently: true });
    if (!ctx) return part.dataUrl;
    ctx.drawImage(part.canvas, 0, 0);
    const id = ctx.getImageData(0, 0, part.width, part.height);
    const d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 16) continue;
      const [, , pl] = rgbToHsl(d[i], d[i + 1], d[i + 2]);
      if (pl < 0.09 || pl > 0.94) continue;
      const newL = Math.max(0.11, Math.min(0.88, pl * 0.62 + targetHsl[2] * 0.38));
      const newS = Math.min(0.88, targetHsl[1] * 0.86);
      const [nr, ng, nb] = hslToRgb(targetHsl[0], newS, newL);
      d[i] = nr;
      d[i + 1] = ng;
      d[i + 2] = nb;
    }
    ctx.putImageData(id, 0, 0);
    const url = out.toDataURL('image/png');
    if (dyedUrlCache.size >= MAX_DYED_URL_CACHE) {
      const oldest = dyedUrlCache.keys().next().value;
      if (oldest) dyedUrlCache.delete(oldest);
    }
    dyedUrlCache.set(cacheKey, url);
    return url;
  }

  const primRgb = dye.outfitPrimary ? hexToRgb(dye.outfitPrimary) : null;
  const basePrimRgb = hexToRgb(desc.basePrimaryHex);
  const accRgb = dye.outfitAccent ? hexToRgb(dye.outfitAccent) : null;
  const baseAccRgb = hexToRgb(desc.baseAccentHex);

  const primChanged =
    primRgb && basePrimRgb ? colorDistanceRgb(primRgb, basePrimRgb) > 36 : false;
  const accChanged =
    accRgb && baseAccRgb ? colorDistanceRgb(accRgb, baseAccRgb) > 42 : false;

  if (!primChanged && !accChanged) return part.dataUrl;

  const strength = Math.max(0.25, Math.min(0.92, dye.strength ?? 0.72));
  const cacheKey = `${atlas.id}:${partKey}:${primChanged ? dye.outfitPrimary : '-'}:${accChanged ? dye.outfitAccent : '-'}:${strength}`;
  const hit = dyedUrlCache.get(cacheKey);
  if (hit) {
    dyedUrlCache.delete(cacheKey);
    dyedUrlCache.set(cacheKey, hit);
    return hit;
  }

  const out = document.createElement('canvas');
  out.width = part.width;
  out.height = part.height;
  const ctx = out.getContext('2d', { willReadFrequently: true });
  if (!ctx) return part.dataUrl;
  ctx.drawImage(part.canvas, 0, 0);

  const id = ctx.getImageData(0, 0, part.width, part.height);
  const d = id.data;
  const primHsl = primRgb ? rgbToHsl(primRgb[0], primRgb[1], primRgb[2]) : null;
  const accHsl = accRgb ? rgbToHsl(accRgb[0], accRgb[1], accRgb[2]) : null;
  const baseAccHsl = baseAccRgb
    ? rgbToHsl(baseAccRgb[0], baseAccRgb[1], baseAccRgb[2])
    : null;

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 16) continue;
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const [ph, ps, pl] = rgbToHsl(r, g, b);

    // Protect dark ink contours & pure white specular highlights
    if (pl < 0.1 || pl > 0.94) continue;

    // Protect warm peach anime skin & antique gold embroidery accents
    const isSkinOrGold =
      ph >= 8 && ph <= 46 && ps >= 0.16 && ps <= 0.68 && pl >= 0.44 && pl <= 0.92;
    if (isSkinOrGold) continue;

    // Accent parts (crimson obi, violet scarf, crimson trim)
    if (
      accChanged &&
      accHsl &&
      baseAccHsl &&
      ((partKey === 'coatTail' && desc.coatTailIsScarf) ||
        (ps > 0.24 && hueDistanceDeg(ph, baseAccHsl[0]) < 38))
    ) {
      const targetS = Math.min(0.9, ps * 0.42 + accHsl[1] * 0.58);
      const targetL = Math.max(0.14, Math.min(0.86, pl * 0.8 + accHsl[2] * 0.2));
      const [nr, ng, nb] = hslToRgb(accHsl[0], targetS, targetL);
      d[i] = Math.round(r * (1 - strength) + nr * strength);
      d[i + 1] = Math.round(g * (1 - strength) + ng * strength);
      d[i + 2] = Math.round(b * (1 - strength) + nb * strength);
      continue;
    }

    // Main clothing panels
    if (primChanged && primHsl && pl >= 0.12 && pl <= 0.88) {
      const lWeight = pl < 0.24 ? (pl - 0.1) / 0.14 : 1;
      const mix = strength * 0.72 * lWeight;
      const targetS = Math.min(0.84, Math.max(0.08, primHsl[1] * 0.78 + ps * 0.22));
      const targetL = Math.max(0.12, Math.min(0.86, pl * 0.76 + primHsl[2] * 0.24));
      const [nr, ng, nb] = hslToRgb(primHsl[0], targetS, targetL);
      d[i] = Math.round(r * (1 - mix) + nr * mix);
      d[i + 1] = Math.round(g * (1 - mix) + ng * mix);
      d[i + 2] = Math.round(b * (1 - mix) + nb * mix);
    }
  }

  ctx.putImageData(id, 0, 0);
  const url = out.toDataURL('image/png');
  if (dyedUrlCache.size >= MAX_DYED_URL_CACHE) {
    const oldest = dyedUrlCache.keys().next().value;
    if (oldest) dyedUrlCache.delete(oldest);
  }
  dyedUrlCache.set(cacheKey, url);
  return url;
}

export function prewarmPuppetAtlases(): void {
  const ids: PuppetAtlasId[] = [
    'male_shinobi',
    'female_kunoichi',
    'enemy_shinobi',
    'enemy_kunoichi',
  ];
  for (const id of ids) {
    void loadPuppetAtlas(id);
  }
}
