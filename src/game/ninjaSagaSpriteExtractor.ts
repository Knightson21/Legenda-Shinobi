import { useEffect, useState } from 'react';
import type { Gender } from './types';
import {
  NINJA_SAGA_ANIM_HEAD_GRID,
  NINJA_SAGA_COSTUME_BY_ID,
  NINJA_SAGA_HAIR_BY_ID,
  NINJA_SAGA_HAIR_GRID,
  NINJA_SAGA_PARTS_GRID,
  NINJA_SAGA_PART_COLUMNS,
  NINJA_SAGA_PREVIEW_GRID,
  NINJA_SAGA_SHEET_URLS,
  type NinjaSagaBodyPartKey,
  type NinjaSagaCostumeId,
  type NinjaSagaHairDef,
  type NinjaSagaSheetKey,
} from './ninjaSagaAssetCatalog';

/**
 * ============================================================================
 * NINJA SAGA ORIGINAL PNG SPRITE SLICER & TRANSPARENT ATLAS EXTRACTOR
 * ============================================================================
 * Directly slices the uploaded Ninja Saga reference PNG sheets on demand using
 * offscreen HTML5 Canvas + Border Flood-Fill background removal:
 * - Removes outer dark slate (50,52,62) / (52,54,64) and rare golden gradient boxes
 * - Never pierces closed black (#000000) Flash outlines, keeping dark armor/hair opaque
 * - Auto-flips horizontally into canonical right-facing rig coordinate space
 * - Auto-detects face skin bounds inside hair cells so original facial features
 *   (extracted by diffing face_01_0/7_face vs blank face_01_0/2) align pixel-perfectly!
 */

export interface ExtractedSpriteSlice {
  dataUrl: string;
  width: number;
  height: number;
  /** Offset of tight crop from original cell top-left */
  cropX: number;
  cropY: number;
}

export interface ExtractedHairSlice extends ExtractedSpriteSlice {
  /** Detected center X of face inside the cropped hair image (right-facing) */
  faceCenterX: number;
  /** Detected chin bottom Y inside the cropped hair image */
  chinY: number;
  /** Detected face width in cropped hair image pixels */
  faceWidth: number;
  /** Whether a blank face skin region was reliably detected */
  hasSkinAnchor: boolean;
}

export interface ExtractedFaceBundle {
  gender: Gender;
  /** Full original 3/4 face (flipped right-facing) */
  fullFace: ExtractedSpriteSlice;
  /** Pure transparent overlay of original eyes, brows, nose & mouth only */
  featuresFull: ExtractedSpriteSlice;
  /** Eyes & eyebrows only (for half-masks like 150_0, 168_0, 392_0) */
  featuresEyesOnly: ExtractedSpriteSlice;
  /** Normalized position of features relative to fullFace chin & center */
  eyeBandYRatio: number;
}

export type ExtractedCostumeParts = Partial<Record<NinjaSagaBodyPartKey, ExtractedSpriteSlice>>;

export interface ExtractedHeadBundle {
  hairDef: NinjaSagaHairDef;
  frames: ExtractedHairSlice[];
  faceBundle: ExtractedFaceBundle;
}

const sheetImageCache = new Map<NinjaSagaSheetKey, Promise<HTMLImageElement>>();
const costumeBundleCache = new Map<NinjaSagaCostumeId, Promise<ExtractedCostumeParts>>();
const costumePreviewCache = new Map<NinjaSagaCostumeId, Promise<string>>();
const faceBundleCache = new Map<Gender, Promise<ExtractedFaceBundle>>();
const hairFramesCache = new Map<string, Promise<ExtractedHairSlice[]>>();
const hairPreviewCache = new Map<string, Promise<string>>();

function loadSheetImage(key: NinjaSagaSheetKey): Promise<HTMLImageElement> {
  const existing = sheetImageCache.get(key);
  if (existing) return existing;

  const url = NINJA_SAGA_SHEET_URLS[key];
  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    if (typeof Image === 'undefined') {
      reject(new Error('Image API unavailable'));
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = url;
  });

  sheetImageCache.set(key, promise);
  return promise;
}

function isGoldBackdropPixel(r: number, g: number, b: number): boolean {
  // Golden/amber radial glow box behind rare Ninja Saga icons
  return r >= 155 && g >= 110 && b <= 115 && r - b >= 75 && g - b >= 45;
}

function isDarkSheetBgPixel(
  r: number,
  g: number,
  b: number,
  bgR: number,
  bgG: number,
  bgB: number,
  tol = 22
): boolean {
  return (
    Math.abs(r - bgR) <= tol &&
    Math.abs(g - bgG) <= tol &&
    Math.abs(b - bgB) <= tol
  );
}

/**
 * Border BFS Flood-Fill Background Remover.
 * Walks inward strictly from cell borders, clearing contiguous sheet backdrop
 * (dark slate OR golden rare icon square) and stopping dead at the solid black
 * Ninja Saga ink outline so interior black clothes/hair/boots remain 100% solid.
 */
function stripCellBackgroundBorderBFS(
  imageData: ImageData,
  bgR: number,
  bgG: number,
  bgB: number,
  allowGoldBoxStrip: boolean
): void {
  const { width, height, data } = imageData;
  const total = width * height;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const matchesBg = (idx: number): boolean => {
    const o = idx * 4;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    if (data[o + 3] === 0) return true;
    if (isDarkSheetBgPixel(r, g, b, bgR, bgG, bgB, 22)) return true;
    if (allowGoldBoxStrip && isGoldBackdropPixel(r, g, b)) return true;
    return false;
  };

  const enqueueIfBg = (x: number, y: number) => {
    const idx = y * width + x;
    if (visited[idx]) return;
    if (!matchesBg(idx)) return;
    visited[idx] = 1;
    queue[tail++] = idx;
  };

  // Seed all 4 border edges of the cell
  for (let x = 0; x < width; x++) {
    enqueueIfBg(x, 0);
    enqueueIfBg(x, height - 1);
  }
  for (let y = 1; y < height - 1; y++) {
    enqueueIfBg(0, y);
    enqueueIfBg(width - 1, y);
  }

  // Also seed golden-box corners inset by 2px if rare box sits inside dark margin
  if (allowGoldBoxStrip && width > 12 && height > 12) {
    for (let y = 0; y < height; y += 3) {
      for (let x = 0; x < width; x += 3) {
        if (x < 12 || x > width - 12 || y < 12 || y > height - 12) {
          const idx = y * width + x;
          const o = idx * 4;
          if (!visited[idx] && isGoldBackdropPixel(data[o], data[o + 1], data[o + 2])) {
            visited[idx] = 1;
            queue[tail++] = idx;
          }
        }
      }
    }
  }

  while (head < tail) {
    const idx = queue[head++];
    const o = idx * 4;
    data[o + 3] = 0;

    const x = idx % width;
    const y = (idx - x) / width;

    if (x > 0) {
      const n = idx - 1;
      if (!visited[n] && matchesBg(n)) {
        visited[n] = 1;
        queue[tail++] = n;
      }
    }
    if (x + 1 < width) {
      const n = idx + 1;
      if (!visited[n] && matchesBg(n)) {
        visited[n] = 1;
        queue[tail++] = n;
      }
    }
    if (y > 0) {
      const n = idx - width;
      if (!visited[n] && matchesBg(n)) {
        visited[n] = 1;
        queue[tail++] = n;
      }
    }
    if (y + 1 < height) {
      const n = idx + width;
      if (!visited[n] && matchesBg(n)) {
        visited[n] = 1;
        queue[tail++] = n;
      }
    }
  }

  // 1-pass anti-halo edge feathering for pixels directly touching cleared background
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x;
      const o = idx * 4;
      if (data[o + 3] === 0) continue;
      const r = data[o];
      const g = data[o + 1];
      const b = data[o + 2];
      // Skip solid black outlines (luma < 42) — always preserve crisp ink!
      if (r < 42 && g < 42 && b < 42) continue;

      const touchesCleared =
        data[(idx - 1) * 4 + 3] === 0 ||
        data[(idx + 1) * 4 + 3] === 0 ||
        data[(idx - width) * 4 + 3] === 0 ||
        data[(idx + width) * 4 + 3] === 0;
      if (!touchesCleared) continue;

      if (isDarkSheetBgPixel(r, g, b, bgR, bgG, bgB, 34)) {
        data[o + 3] = 0;
      } else if (allowGoldBoxStrip && r >= 135 && g >= 95 && b <= 100 && r - b >= 55) {
        data[o + 3] = 0;
      }
    }
  }
}

function cropTransparentCanvas(
  sourceCanvas: HTMLCanvasElement,
  flipHorizontal: boolean
): ExtractedSpriteSlice | null {
  const ctx = sourceCanvas.getContext('2d');
  if (!ctx) return null;
  const { width, height } = sourceCanvas;
  const imgData = ctx.getImageData(0, 0, width, height);
  const { data } = imgData;

  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) return null;

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;
  const out = document.createElement('canvas');
  out.width = cropW;
  out.height = cropH;
  const outCtx = out.getContext('2d');
  if (!outCtx) return null;

  if (flipHorizontal) {
    outCtx.translate(cropW, 0);
    outCtx.scale(-1, 1);
  }
  outCtx.drawImage(sourceCanvas, minX, minY, cropW, cropH, 0, 0, cropW, cropH);

  return {
    dataUrl: out.toDataURL('image/png'),
    width: cropW,
    height: cropH,
    cropX: minX,
    cropY: minY,
  };
}

function sliceCellFromImage(
  img: HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  options: {
    bgRgb: [number, number, number];
    allowGoldBoxStrip?: boolean;
    flipHorizontal?: boolean;
  }
): { canvas: HTMLCanvasElement; slice: ExtractedSpriteSlice | null } {
  const cellCanvas = document.createElement('canvas');
  cellCanvas.width = sw;
  cellCanvas.height = sh;
  const ctx = cellCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { canvas: cellCanvas, slice: null };

  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
  const imgData = ctx.getImageData(0, 0, sw, sh);
  stripCellBackgroundBorderBFS(
    imgData,
    options.bgRgb[0],
    options.bgRgb[1],
    options.bgRgb[2],
    Boolean(options.allowGoldBoxStrip)
  );
  ctx.putImageData(imgData, 0, 0);

  const slice = cropTransparentCanvas(cellCanvas, Boolean(options.flipHorizontal));
  return { canvas: cellCanvas, slice };
}

/**
 * Extracts all 15–16 articulated PNG body parts for a given Ninja Saga costume set.
 * All parts are returned transparent and flipped to canonical right-facing rig space.
 */
export function extractNinjaSagaCostumeParts(
  costumeId: NinjaSagaCostumeId
): Promise<ExtractedCostumeParts> {
  const cached = costumeBundleCache.get(costumeId);
  if (cached) return cached;

  const def = NINJA_SAGA_COSTUME_BY_ID[costumeId];
  const promise = loadSheetImage(def.partsSheet).then((img) => {
    const parts: ExtractedCostumeParts = {};
    const rowY = NINJA_SAGA_PARTS_GRID.headerHeight + def.partsRow * NINJA_SAGA_PARTS_GRID.rowHeight;
    const rowH = Math.min(NINJA_SAGA_PARTS_GRID.rowHeight, img.height - rowY);

    (Object.keys(NINJA_SAGA_PART_COLUMNS) as NinjaSagaBodyPartKey[]).forEach((partKey) => {
      const col = NINJA_SAGA_PART_COLUMNS[partKey];
      const cellX = NINJA_SAGA_PARTS_GRID.labelMarginLeft + col * NINJA_SAGA_PARTS_GRID.colWidth;
      const cellW = Math.min(NINJA_SAGA_PARTS_GRID.colWidth, img.width - cellX);
      if (cellW <= 2 || rowH <= 2) return;

      const { slice } = sliceCellFromImage(img, cellX, rowY, cellW, rowH, {
        bgRgb: [50, 52, 62],
        allowGoldBoxStrip: false,
        flipHorizontal: true,
      });

      // Filter tiny specks (< 5x5) in empty columns like 'skirt' or missing 'back'
      if (slice && slice.width >= 6 && slice.height >= 6) {
        parts[partKey] = slice;
      }
    });

    return parts;
  });

  costumeBundleCache.set(costumeId, promise);
  return promise;
}

/** Extracts the crisp preview thumbnail for one of the 18 Ninja Saga costume sets */
export function extractNinjaSagaCostumePreview(costumeId: NinjaSagaCostumeId): Promise<string> {
  const cached = costumePreviewCache.get(costumeId);
  if (cached) return cached;

  const def = NINJA_SAGA_COSTUME_BY_ID[costumeId];
  const promise = loadSheetImage('costumePreview').then((img) => {
    const sx = def.previewCol * NINJA_SAGA_PREVIEW_GRID.cellWidth + NINJA_SAGA_PREVIEW_GRID.padX;
    const sy = def.previewRow * NINJA_SAGA_PREVIEW_GRID.cellHeight + NINJA_SAGA_PREVIEW_GRID.padTop;
    const { slice } = sliceCellFromImage(
      img,
      sx,
      sy,
      NINJA_SAGA_PREVIEW_GRID.cropWidth,
      NINJA_SAGA_PREVIEW_GRID.cropHeight,
      {
        bgRgb: [50, 52, 62],
        allowGoldBoxStrip: true,
        flipHorizontal: true,
      }
    );
    return slice?.dataUrl ?? '';
  });

  costumePreviewCache.set(costumeId, promise);
  return promise;
}

/**
 * Extracts original Ninja Saga Male (face_01_0) or Female (face_01_1) face AND
 * automatically separates the crisp eyes/eyebrows/nose/mouth feature overlay by
 * pixel-diffing `7_face` against the blank base head `face_01_0/2`.
 */
export function extractNinjaSagaFaceBundle(gender: Gender): Promise<ExtractedFaceBundle> {
  const cached = faceBundleCache.get(gender);
  if (cached) return cached;

  const promise = loadSheetImage('faces').then((img) => {
    const baseCol = gender === 'wanita' ? 3 : 0;
    const finalCol = gender === 'wanita' ? 5 : 2;
    const cellW = 200;
    const cellH = 190;

    // Draw base blank face and final lined face side by side
    const baseCanvas = document.createElement('canvas');
    baseCanvas.width = cellW;
    baseCanvas.height = cellH;
    const baseCtx = baseCanvas.getContext('2d', { willReadFrequently: true })!;
    baseCtx.drawImage(img, baseCol * cellW, 0, cellW, cellH, 0, 0, cellW, cellH);
    const baseData = baseCtx.getImageData(0, 0, cellW, cellH);
    stripCellBackgroundBorderBFS(baseData, 52, 54, 64, false);

    const finalCanvas = document.createElement('canvas');
    finalCanvas.width = cellW;
    finalCanvas.height = cellH;
    const finalCtx = finalCanvas.getContext('2d', { willReadFrequently: true })!;
    finalCtx.drawImage(img, finalCol * cellW, 0, cellW, cellH, 0, 0, cellW, cellH);
    const finalData = finalCtx.getImageData(0, 0, cellW, cellH);
    stripCellBackgroundBorderBFS(finalData, 52, 54, 64, false);
    finalCtx.putImageData(finalData, 0, 0);

    // Find tight bounding box of the final face
    let minX = cellW;
    let minY = cellH;
    let maxX = -1;
    let maxY = -1;
    for (let y = 0; y < cellH; y++) {
      for (let x = 0; x < cellW; x++) {
        if (finalData.data[(y * cellW + x) * 4 + 3] > 20) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    const faceW = Math.max(1, maxX - minX + 1);
    const faceH = Math.max(1, maxY - minY + 1);

    // Build facial features overlay (eyes, brows, nose, mouth) inside the interior face box
    // Exclude outer head contour border so hair bangs & jawlines stay crisp!
    const featCanvas = document.createElement('canvas');
    featCanvas.width = faceW;
    featCanvas.height = faceH;
    const featCtx = featCanvas.getContext('2d')!;
    const featImg = featCtx.createImageData(faceW, faceH);

    const eyesOnlyCanvas = document.createElement('canvas');
    eyesOnlyCanvas.width = faceW;
    eyesOnlyCanvas.height = faceH;
    const eyesCtx = eyesOnlyCanvas.getContext('2d')!;
    const eyesImg = eyesCtx.createImageData(faceW, faceH);

    // Interior mask: eyes/brows/nose/mouth sit inside x=[0.04..0.72] (in left-facing source!) and y=[0.34..0.88]
    const relMinX = Math.floor(faceW * 0.03);
    const relMaxX = Math.ceil(faceW * 0.72);
    const relMinY = Math.floor(faceH * 0.34);
    const relMaxY = Math.ceil(faceH * 0.87);
    const eyesMaxY = Math.ceil(faceH * 0.68);

    for (let ry = relMinY; ry < relMaxY; ry++) {
      for (let rx = relMinX; rx < relMaxX; rx++) {
        const sx = minX + rx;
        const sy = minY + ry;
        const srcO = (sy * cellW + sx) * 4;
        if (finalData.data[srcO + 3] < 30) continue;

        const fr = finalData.data[srcO];
        const fg = finalData.data[srcO + 1];
        const fb = finalData.data[srcO + 2];

        const br = baseData.data[srcO];
        const bg = baseData.data[srcO + 1];
        const bb = baseData.data[srcO + 2];

        const diff = Math.abs(fr - br) + Math.abs(fg - bg) + Math.abs(fb - bb);
        const isDarkFeature = fr < 155 && fg < 130 && fb < 125;
        const isEyeWhite = fr > 225 && fg > 225 && fb > 220 && ry < eyesMaxY && diff > 28;

        // Avoid copying the outermost black silhouette border along the cheek edge
        const nearLeftEdge = rx < faceW * 0.09 && ry > faceH * 0.56;
        if (nearLeftEdge) continue;

        if (diff > 36 || isDarkFeature || isEyeWhite) {
          const dstO = (ry * faceW + rx) * 4;
          featImg.data[dstO] = fr;
          featImg.data[dstO + 1] = fg;
          featImg.data[dstO + 2] = fb;
          featImg.data[dstO + 3] = 255;

          if (ry < eyesMaxY) {
            eyesImg.data[dstO] = fr;
            eyesImg.data[dstO + 1] = fg;
            eyesImg.data[dstO + 2] = fb;
            eyesImg.data[dstO + 3] = 255;
          }
        }
      }
    }

    featCtx.putImageData(featImg, 0, 0);
    eyesCtx.putImageData(eyesImg, 0, 0);

    // Flip all 3 outputs horizontally into canonical right-facing rig coordinate space
    const flipCanvas = (src: HTMLCanvasElement, sx = 0, sy = 0, sw = src.width, sh = src.height): ExtractedSpriteSlice => {
      const out = document.createElement('canvas');
      out.width = sw;
      out.height = sh;
      const octx = out.getContext('2d')!;
      octx.translate(sw, 0);
      octx.scale(-1, 1);
      octx.drawImage(src, sx, sy, sw, sh, 0, 0, sw, sh);
      return {
        dataUrl: out.toDataURL('image/png'),
        width: sw,
        height: sh,
        cropX: sx,
        cropY: sy,
      };
    };

    return {
      gender,
      fullFace: flipCanvas(finalCanvas, minX, minY, faceW, faceH),
      featuresFull: flipCanvas(featCanvas),
      featuresEyesOnly: flipCanvas(eyesOnlyCanvas),
      eyeBandYRatio: gender === 'wanita' ? 0.54 : 0.51,
    };
  });

  faceBundleCache.set(gender, promise);
  return promise;
}

function measureFlippedHairSkinAnchor(
  dataUrlCanvas: HTMLCanvasElement
): { faceCenterX: number; chinY: number; faceWidth: number; hasSkinAnchor: boolean } {
  const ctx = dataUrlCanvas.getContext('2d', { willReadFrequently: true });
  const w = dataUrlCanvas.width;
  const h = dataUrlCanvas.height;
  if (!ctx) {
    return { faceCenterX: w * 0.5, chinY: h * 0.9, faceWidth: 48, hasSkinAnchor: false };
  }
  const { data } = ctx.getImageData(0, 0, w, h);

  let skinCount = 0;
  let minSkinX = w;
  let maxSkinX = 0;
  let maxSkinY = 0;
  let lowerSumX = 0;
  let lowerCount = 0;

  // Scan for Ninja Saga warm peach blank-face pixels
  for (let y = Math.floor(h * 0.25); y < h; y++) {
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      if (data[o + 3] < 180) continue;
      const r = data[o];
      const g = data[o + 1];
      const b = data[o + 2];
      if (r >= 205 && g >= 158 && g <= 226 && b >= 120 && b <= 205 && r - b >= 18) {
        skinCount++;
        if (x < minSkinX) minSkinX = x;
        if (x > maxSkinX) maxSkinX = x;
        if (y > maxSkinY) maxSkinY = y;
      }
    }
  }

  if (skinCount < 90 || maxSkinX - minSkinX < 18) {
    return {
      faceCenterX: w * 0.5,
      chinY: h - 4,
      faceWidth: Math.min(48, w * 0.65),
      hasSkinAnchor: false,
    };
  }

  // Compute robust horizontal center using lower half of face (cheek/jaw avoids side bangs skew)
  const jawTopY = Math.max(0, maxSkinY - 26);
  for (let y = jawTopY; y <= maxSkinY; y++) {
    for (let x = minSkinX; x <= maxSkinX; x++) {
      const o = (y * w + x) * 4;
      if (data[o + 3] < 180) continue;
      const r = data[o];
      const g = data[o + 1];
      const b = data[o + 2];
      if (r >= 205 && g >= 158 && g <= 226 && b >= 120 && b <= 205 && r - b >= 18) {
        lowerSumX += x;
        lowerCount++;
      }
    }
  }

  const faceCenterX = lowerCount > 20 ? lowerSumX / lowerCount : (minSkinX + maxSkinX) * 0.5;
  const faceWidth = Math.max(38, Math.min(54, maxSkinX - minSkinX + 4));
  return {
    faceCenterX,
    chinY: Math.min(h, maxSkinY + 2),
    faceWidth,
    hasSkinAnchor: true,
  };
}

function buildHairSliceWithAnchor(
  img: HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  allowGoldBoxStrip: boolean
): ExtractedHairSlice | null {
  const { slice } = sliceCellFromImage(img, sx, sy, sw, sh, {
    bgRgb: [52, 54, 64],
    allowGoldBoxStrip,
    flipHorizontal: true,
  });
  if (!slice) return null;

  // Measure face skin anchor on the flipped cropped canvas
  const measureCanvas = document.createElement('canvas');
  measureCanvas.width = slice.width;
  measureCanvas.height = slice.height;
  const ctx = measureCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return {
      ...slice,
      faceCenterX: slice.width * 0.5,
      chinY: slice.height - 4,
      faceWidth: 46,
      hasSkinAnchor: false,
    };
  }

  // Re-draw from source directly with flip to measure synchronously without async img decode
  const tmpCell = document.createElement('canvas');
  tmpCell.width = sw;
  tmpCell.height = sh;
  const tmpCtx = tmpCell.getContext('2d', { willReadFrequently: true })!;
  tmpCtx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
  const tmpData = tmpCtx.getImageData(0, 0, sw, sh);
  stripCellBackgroundBorderBFS(tmpData, 52, 54, 64, allowGoldBoxStrip);
  tmpCtx.putImageData(tmpData, 0, 0);

  ctx.translate(slice.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(
    tmpCell,
    slice.cropX,
    slice.cropY,
    slice.width,
    slice.height,
    0,
    0,
    slice.width,
    slice.height
  );

  const anchor = measureFlippedHairSkinAnchor(measureCanvas);
  return {
    ...slice,
    ...anchor,
  };
}

/** Extracts 1 frame (static hair/mask) or all 6 frames (animated headgear) */
export function extractNinjaSagaHairFrames(hairId: string): Promise<ExtractedHairSlice[]> {
  const cached = hairFramesCache.get(hairId);
  if (cached) return cached;

  const def = NINJA_SAGA_HAIR_BY_ID[hairId] ?? NINJA_SAGA_HAIR_BY_ID['01_0'];

  const promise: Promise<ExtractedHairSlice[]> =
    typeof def.animatedRow === 'number'
      ? loadSheetImage('animHead').then((img) => {
          const frames: ExtractedHairSlice[] = [];
          const sy = def.animatedRow! * NINJA_SAGA_ANIM_HEAD_GRID.rowHeight;
          const sh = Math.min(NINJA_SAGA_ANIM_HEAD_GRID.rowHeight, img.height - sy);
          for (let f = 0; f < NINJA_SAGA_ANIM_HEAD_GRID.frameCount; f++) {
            const sx =
              NINJA_SAGA_ANIM_HEAD_GRID.labelMarginLeft +
              f * NINJA_SAGA_ANIM_HEAD_GRID.frameWidth;
            const sw = Math.min(NINJA_SAGA_ANIM_HEAD_GRID.frameWidth, img.width - sx);
            const slice = buildHairSliceWithAnchor(img, sx, sy, sw, sh, false);
            if (slice) frames.push(slice);
          }
          return frames;
        })
      : loadSheetImage(def.staticSheet ?? 'hair1').then((img) => {
          const sx = (def.col ?? 0) * NINJA_SAGA_HAIR_GRID.cellWidth;
          const sy = (def.row ?? 0) * NINJA_SAGA_HAIR_GRID.cellHeight;
          const sw = Math.min(NINJA_SAGA_HAIR_GRID.cellWidth, img.width - sx);
          const sh = Math.min(NINJA_SAGA_HAIR_GRID.cropHeight, img.height - sy);
          const slice = buildHairSliceWithAnchor(img, sx, sy, sw, sh, true);
          return slice ? [slice] : [];
        });

  hairFramesCache.set(hairId, promise);
  return promise;
}

export function extractNinjaSagaHairPreview(hairId: string): Promise<string> {
  const cached = hairPreviewCache.get(hairId);
  if (cached) return cached;

  const promise = extractNinjaSagaHairFrames(hairId).then((frames) => frames[0]?.dataUrl ?? '');
  hairPreviewCache.set(hairId, promise);
  return promise;
}

/** React hook: returns extracted transparent PNG parts for a Ninja Saga costume set */
export function useNinjaSagaCostumeBundle(
  costumeId: NinjaSagaCostumeId,
  enabled = true
): ExtractedCostumeParts | null {
  const [parts, setParts] = useState<ExtractedCostumeParts | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    extractNinjaSagaCostumeParts(costumeId)
      .then((res) => {
        if (alive) setParts(res);
      })
      .catch(() => {
        if (alive) setParts(null);
      });
    return () => {
      alive = false;
    };
  }, [costumeId, enabled]);

  return parts;
}

/** React hook: returns extracted transparent hair/animated headgear + original gender face */
export function useNinjaSagaHeadBundle(
  hairId: string,
  gender: Gender,
  enabled = true
): ExtractedHeadBundle | null {
  const [bundle, setBundle] = useState<ExtractedHeadBundle | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    const hairDef = NINJA_SAGA_HAIR_BY_ID[hairId] ?? NINJA_SAGA_HAIR_BY_ID['01_0'];
    Promise.all([
      extractNinjaSagaHairFrames(hairDef.id),
      extractNinjaSagaFaceBundle(gender),
    ])
      .then(([frames, faceBundle]) => {
        if (alive) {
          setBundle({ hairDef, frames, faceBundle });
        }
      })
      .catch(() => {
        if (alive) setBundle(null);
      });
    return () => {
      alive = false;
    };
  }, [hairId, gender, enabled]);

  return bundle;
}

/** React hook: returns cropped preview thumbnail for Studio costume cards */
export function useNinjaSagaCostumePreview(costumeId: NinjaSagaCostumeId): string {
  const [url, setUrl] = useState('');
  useEffect(() => {
    let alive = true;
    extractNinjaSagaCostumePreview(costumeId)
      .then((u) => {
        if (alive) setUrl(u);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [costumeId]);
  return url;
}

/** React hook: returns cropped preview thumbnail for Studio hair/headgear cards */
export function useNinjaSagaHairPreview(hairId: string): string {
  const [url, setUrl] = useState('');
  useEffect(() => {
    let alive = true;
    extractNinjaSagaHairPreview(hairId)
      .then((u) => {
        if (alive) setUrl(u);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [hairId]);
  return url;
}
