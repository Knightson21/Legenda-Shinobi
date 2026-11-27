import {
  ENEMY_SPRITE_BY_ID,
  SKILL_ASSET_BY_ID,
  type EnemySpriteId,
  type SkillAssetId,
} from './assetRegistry';

export interface ProcessedEnemySheet {
  id: EnemySpriteId;
  frames: HTMLCanvasElement[];
  /** Unified content bounding box across idle frames for grounded display scaling */
  contentBox: { x: number; y: number; w: number; h: number };
  /** Cell dimensions */
  cellW: number;
  cellH: number;
}

export interface ProcessedSkillVfx {
  id: SkillAssetId;
  frames: HTMLCanvasElement[];
  width: number;
  height: number;
}

const imageCache = new Map<string, Promise<HTMLImageElement>>();
const enemySheetCache = new Map<EnemySpriteId, Promise<ProcessedEnemySheet>>();
const skillIconCache = new Map<SkillAssetId, Promise<string>>();
const skillVfxCache = new Map<SkillAssetId, Promise<ProcessedSkillVfx>>();

function loadImage(url: string): Promise<HTMLImageElement> {
  const existing = imageCache.get(url);
  if (existing) return existing;
  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = url;
  });
  imageCache.set(url, promise);
  return promise;
}

/**
 * Border flood-fill background removal with smooth 1-pixel anti-fringe edge feathering.
 * Keeps all interior dark pixels of the character/VFX intact.
 */
function stripBackgroundFloodFill(
  imgData: ImageData,
  bgR: number,
  bgG: number,
  bgB: number,
  tolerance = 22
): void {
  const { width, height, data } = imgData;
  const total = width * height;
  const visited = new Uint8Array(total);
  const removed = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const tolSq = tolerance * tolerance;

  const isBgLike = (idx: number): boolean => {
    const o = idx * 4;
    const dr = data[o] - bgR;
    const dg = data[o + 1] - bgG;
    const db = data[o + 2] - bgB;
    return dr * dr + dg * dg + db * db <= tolSq;
  };

  const enqueueIfBg = (x: number, y: number) => {
    const idx = y * width + x;
    if (visited[idx]) return;
    if (isBgLike(idx)) {
      visited[idx] = 1;
      removed[idx] = 1;
      queue[tail++] = idx;
    }
  };

  // Seed flood-fill from all 4 outer edges of the cropped cell
  for (let x = 0; x < width; x++) {
    enqueueIfBg(x, 0);
    enqueueIfBg(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    enqueueIfBg(0, y);
    enqueueIfBg(width - 1, y);
  }

  while (head < tail) {
    const curr = queue[head++];
    const cx = curr % width;
    const cy = (curr - cx) / width;

    if (cx > 0) enqueueIfBg(cx - 1, cy);
    if (cx < width - 1) enqueueIfBg(cx + 1, cy);
    if (cy > 0) enqueueIfBg(cx, cy - 1);
    if (cy < height - 1) enqueueIfBg(cx, cy + 1);
  }

  // Clear all exterior flood-filled pixels
  for (let i = 0; i < total; i++) {
    if (removed[i]) {
      data[i * 4 + 3] = 0;
    }
  }

  // Soft 1px edge defringe for anti-aliased boundary pixels blending into slate gray
  const fringeTolSq = (tolerance + 18) * (tolerance + 18);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x;
      if (removed[idx]) continue;
      if (
        removed[idx - 1] ||
        removed[idx + 1] ||
        removed[idx - width] ||
        removed[idx + width]
      ) {
        const o = idx * 4;
        const dr = data[o] - bgR;
        const dg = data[o + 1] - bgG;
        const db = data[o + 2] - bgB;
        const distSq = dr * dr + dg * dg + db * db;
        if (distSq < fringeTolSq) {
          const factor = Math.max(0, Math.min(1, (Math.sqrt(distSq) - tolerance * 0.7) / 22));
          data[o + 3] = Math.round(data[o + 3] * factor);
        }
      }
    }
  }
}

/**
 * Strips the flat Flash blue placeholder stickman (#6699FF, RGB ~102,153,255)
 * and its immediate dark outline from skill VFX frames without touching bright
 * elemental effects (flames, cyan/white water, lightning arcs, wind, earth).
 */
function stripBlueStickman(imgData: ImageData): void {
  const { width, height, data } = imgData;
  const total = width * height;
  const stickMask = new Uint8Array(total);

  // Pass 1: Flag exact Flash stickman blue pixels (#6699FF +/- small anti-alias margin)
  for (let i = 0; i < total; i++) {
    const o = i * 4;
    if (data[o + 3] < 20) continue;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    // Core stickman fill: [102, 153, 255] or shaded [76..126, 128..178, 225..255]
    // Distinct from cyan water (high G ~200+) and white-core lightning (high R ~180+)
    const isStickBlue =
      r >= 68 &&
      r <= 132 &&
      g >= 122 &&
      g <= 182 &&
      b >= 218 &&
      b - r >= 112 &&
      b - g >= 68 &&
      g - r >= 32;
    if (isStickBlue) {
      stickMask[i] = 1;
    }
  }

  // Pass 2: Dilate stickman mask by 2px strictly into dark/blue-gray outline pixels
  const outlineMask = new Uint8Array(total);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x;
      if (stickMask[idx]) continue;
      const o = idx * 4;
      if (data[o + 3] < 20) continue;
      let nearStick = false;
      for (let dy = -2; dy <= 2 && !nearStick; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= height) continue;
        for (let dx = -2; dx <= 2; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= width) continue;
          if (stickMask[ny * width + nx]) {
            nearStick = true;
            break;
          }
        }
      }
      if (nearStick) {
        const r = data[o];
        const g = data[o + 1];
        const b = data[o + 2];
        const luma = 0.299 * r + 0.587 * g + 0.114 * b;
        // Remove dark stickman stroke or blueish anti-alias edge
        if (luma < 105 || (b > r + 45 && b > g + 25 && r < 145)) {
          outlineMask[idx] = 1;
        }
      }
    }
  }

  for (let i = 0; i < total; i++) {
    if (stickMask[i] || outlineMask[i]) {
      data[i * 4 + 3] = 0;
    }
  }
}

function measureNonTransparentBounds(canvas: HTMLCanvasElement): {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  count: number;
} {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { minX: 0, minY: 0, maxX: canvas.width - 1, maxY: canvas.height - 1, count: 0 };
  const { width, height } = canvas;
  const data = ctx.getImageData(0, 0, width, height).data;
  let minX = width;
  let minY = height;
  let maxX = 0;
  let maxY = 0;
  let count = 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const a = data[(y * width + x) * 4 + 3];
      if (a > 36) {
        count++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (count === 0) {
    return { minX: 0, minY: 0, maxX: width - 1, maxY: height - 1, count: 0 };
  }
  return { minX, minY, maxX, maxY, count };
}

/**
 * Loads and processes a 900x600 enemy animation contact sheet (6x4 = 24 frames):
 * - Crops each 150x150 cell to 150x133 to cleanly eliminate bottom filename labels ("1.png", etc.)
 * - Removes the dark slate-gray background via border flood-fill + anti-fringe
 * - Measures idle-frame bounding box so small/large enemy sheets render at balanced RPG scale
 */
export function loadEnemySpriteFrames(enemySpriteId: EnemySpriteId): Promise<ProcessedEnemySheet> {
  const cached = enemySheetCache.get(enemySpriteId);
  if (cached) return cached;

  const meta = ENEMY_SPRITE_BY_ID[enemySpriteId];
  const promise = loadImage(meta.sheetUrl).then((img) => {
    const cols = 6;
    const rows = 4;
    const rawCellW = Math.floor(img.width / cols); // 150
    const rawCellH = Math.floor(img.height / rows); // 150
    // Text labels live at y=138..147 inside each 150px cell -> crop at 133px
    const cropH = Math.max(80, rawCellH - 17);

    // Sample exact background RGB from top-left pixel of the sheet
    const sampleCanvas = document.createElement('canvas');
    sampleCanvas.width = 2;
    sampleCanvas.height = 2;
    const sCtx = sampleCanvas.getContext('2d', { willReadFrequently: true })!;
    sCtx.drawImage(img, 0, 0, 2, 2, 0, 0, 2, 2);
    const bgPx = sCtx.getImageData(0, 0, 1, 1).data;
    const bgR = bgPx[0];
    const bgG = bgPx[1];
    const bgB = bgPx[2];

    const frames: HTMLCanvasElement[] = [];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cellCanvas = document.createElement('canvas');
        cellCanvas.width = rawCellW;
        cellCanvas.height = cropH;
        const ctx = cellCanvas.getContext('2d', { willReadFrequently: true })!;
        ctx.drawImage(
          img,
          c * rawCellW,
          r * rawCellH,
          rawCellW,
          cropH,
          0,
          0,
          rawCellW,
          cropH
        );
        const imgData = ctx.getImageData(0, 0, rawCellW, cropH);
        stripBackgroundFloodFill(imgData, bgR, bgG, bgB, 22);
        ctx.putImageData(imgData, 0, 0);
        frames.push(cellCanvas);
      }
    }

    // Measure unified idle-pose bounding box (frames 0..3) so we can center & normalize height cleanly
    let uMinX = rawCellW;
    let uMinY = cropH;
    let uMaxX = 0;
    let uMaxY = 0;
    for (let i = 0; i < Math.min(4, frames.length); i++) {
      const b = measureNonTransparentBounds(frames[i]);
      if (b.count > 10) {
        if (b.minX < uMinX) uMinX = b.minX;
        if (b.minY < uMinY) uMinY = b.minY;
        if (b.maxX > uMaxX) uMaxX = b.maxX;
        if (b.maxY > uMaxY) uMaxY = b.maxY;
      }
    }

    const contentBox =
      uMaxX > uMinX && uMaxY > uMinY
        ? {
            x: uMinX,
            y: uMinY,
            w: uMaxX - uMinX + 1,
            h: uMaxY - uMinY + 1,
          }
        : { x: 20, y: 15, w: rawCellW - 40, h: cropH - 30 };

    return {
      id: enemySpriteId,
      frames,
      contentBox,
      cellW: rawCellW,
      cellH: cropH,
    };
  });

  enemySheetCache.set(enemySpriteId, promise);
  return promise;
}

/**
 * Extracts the crisp 40x40 square jutsu icon for any of the 40 skills (skill_01 .. skill_40).
 */
export function loadSkillIconDataUrl(skillId: SkillAssetId): Promise<string> {
  const cached = skillIconCache.get(skillId);
  if (cached) return cached;

  const meta = SKILL_ASSET_BY_ID[skillId];
  const promise = loadImage(meta.sheetUrl).then((img) => {
    const rowHeight = Math.round(img.height / 20); // 110
    const sx = 105;
    const sy = meta.row * rowHeight + 35;
    const sw = 40;
    const sh = 40;

    const canvas = document.createElement('canvas');
    canvas.width = sw;
    canvas.height = sh;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

    // Light corner cleanup against the sheet background [50, 52, 62]
    const imgData = ctx.getImageData(0, 0, sw, sh);
    stripBackgroundFloodFill(imgData, 50, 52, 62, 16);
    ctx.putImageData(imgData, 0, 0);

    return canvas.toDataURL('image/png');
  });

  skillIconCache.set(skillId, promise);
  return promise;
}

/**
 * Extracts the transparent VFX flipbook frames for any of the 40 skills:
 * - Cuts active VFX columns (x = 180 + col * 110, y = row * 110 + 3, 110x104)
 * - Strips the dark slate-gray background via border flood-fill
 * - Optionally strips the blue dummy stickman (#6699FF + outline)
 * - Auto-crops all frames to a shared VFX bounding box so the effect renders large & crisp
 */
export function loadSkillVfxFrames(skillId: SkillAssetId): Promise<ProcessedSkillVfx> {
  const cached = skillVfxCache.get(skillId);
  if (cached) return cached;

  const meta = SKILL_ASSET_BY_ID[skillId];
  const promise = loadImage(meta.sheetUrl).then((img) => {
    const rowHeight = Math.round(img.height / 20); // 110
    const cellW = 110;
    const cellH = rowHeight - 6; // 104 (avoids top/bottom divider lines)
    const startX = 180;

    const sampleCanvas = document.createElement('canvas');
    sampleCanvas.width = 2;
    sampleCanvas.height = 2;
    const sCtx = sampleCanvas.getContext('2d', { willReadFrequently: true })!;
    sCtx.drawImage(img, 0, 0, 2, 2, 0, 0, 2, 2);
    const bgPx = sCtx.getImageData(0, 0, 1, 1).data;
    const bgR = bgPx[0];
    const bgG = bgPx[1];
    const bgB = bgPx[2];

    const rawFrames: HTMLCanvasElement[] = [];
    let uMinX = cellW;
    let uMinY = cellH;
    let uMaxX = 0;
    let uMaxY = 0;

    for (const col of meta.vfxCols) {
      const cCanvas = document.createElement('canvas');
      cCanvas.width = cellW;
      cCanvas.height = cellH;
      const ctx = cCanvas.getContext('2d', { willReadFrequently: true })!;
      ctx.drawImage(
        img,
        startX + col * cellW,
        meta.row * rowHeight + 3,
        cellW,
        cellH,
        0,
        0,
        cellW,
        cellH
      );

      const imgData = ctx.getImageData(0, 0, cellW, cellH);
      stripBackgroundFloodFill(imgData, bgR, bgG, bgB, 22);
      if (meta.stripStickman) {
        stripBlueStickman(imgData);
      }
      ctx.putImageData(imgData, 0, 0);

      const b = measureNonTransparentBounds(cCanvas);
      if (b.count > 16) {
        if (b.minX < uMinX) uMinX = b.minX;
        if (b.minY < uMinY) uMinY = b.minY;
        if (b.maxX > uMaxX) uMaxX = b.maxX;
        if (b.maxY > uMaxY) uMaxY = b.maxY;
      }
      rawFrames.push(cCanvas);
    }

    // Pad and crop all frames to the unified VFX bounding box
    const pad = 4;
    const cropX = uMaxX > uMinX ? Math.max(0, uMinX - pad) : 0;
    const cropY = uMaxY > uMinY ? Math.max(0, uMinY - pad) : 0;
    const cropW = uMaxX > uMinX ? Math.min(cellW - cropX, uMaxX - cropX + pad + 1) : cellW;
    const cropH = uMaxY > uMinY ? Math.min(cellH - cropY, uMaxY - cropY + pad + 1) : cellH;

    const croppedFrames = rawFrames.map((rf) => {
      const out = document.createElement('canvas');
      out.width = Math.max(16, cropW);
      out.height = Math.max(16, cropH);
      const oCtx = out.getContext('2d')!;
      oCtx.drawImage(rf, cropX, cropY, cropW, cropH, 0, 0, out.width, out.height);
      return out;
    });

    return {
      id: skillId,
      frames: croppedFrames,
      width: Math.max(16, cropW),
      height: Math.max(16, cropH),
    };
  });

  skillVfxCache.set(skillId, promise);
  return promise;
}
