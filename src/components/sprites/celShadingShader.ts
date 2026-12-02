import {
  getSheetPart,
  type SlicedCutoutSheet,
} from './animeCutoutRigEngine';
import type {
  ModularRigBlueprint,
  SolvedBoneTransform,
} from '../../game/modularRigSystem';

export interface CelShaderUniforms {
  celEnabled: boolean;
  lightAngleDeg: number;
  celBands: number;
  rimStrength: number;
  outlineWidth: number;
  shadowTint: [number, number, number];
  rimTint: [number, number, number];
  inkColor: [number, number, number];
  hitFlash?: number;
  rageAmount?: number;
}

export function hexToRgb01(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [0.06, 0.08, 0.13];
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return [
    Number.isFinite(r) ? r : 0.06,
    Number.isFinite(g) ? g : 0.08,
    Number.isFinite(b) ? b : 0.13,
  ];
}

export interface DrawModularRigOptions {
  scale: number;
  offsetX: number;
  offsetY: number;
  drawGroundShadow?: boolean;
  drawJointBridges?: boolean;
  drawBreakCracks?: boolean;
}

/**
 * Draws a sculpted species-tailored anatomical neck bridge onto a 2D canvas
 * directly in the `neck` bone's zIndex slot so WebGL2/Canvas2D cel-shading
 * matches `MonsterVectorRig.tsx` identically across all 9 monsters.
 */
function drawAnatomicalNeckBridge2D(
  ctx: CanvasRenderingContext2D,
  neckBone: SolvedBoneTransform,
  headBone: SolvedBoneTransform | undefined,
  inkColor: string
) {
  const style = neckBone.def.neckStyle;
  if (!style || neckBone.detached || headBone?.detached) return;

  const baseX = neckBone.worldX;
  const baseY = neckBone.worldY;
  const targetX = headBone ? headBone.worldX : neckBone.tipX;
  const targetY = headBone ? headBone.worldY : neckBone.tipY;

  const dx = targetX - baseX;
  const dy = targetY - baseY;
  const dist = Math.max(10, Math.hypot(dx, dy));
  const midX = (baseX + targetX) * 0.5;
  const midY = (baseY + targetY) * 0.5;
  const bridgeAngle = Math.atan2(dy, dx) + Math.PI / 2;

  const halfLen = dist * 0.5;
  const botY = halfLen + 9;
  const topY = -halfLen - 11;
  const bw = style.baseWidth * 0.54;
  const tw = style.topWidth * 0.52;
  const mw = (bw + tw) * 0.52;

  ctx.save();
  ctx.translate(midX, midY);
  ctx.rotate(bridgeAngle);

  // Main sculpted neck column
  ctx.fillStyle = style.baseColor;
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = 2.2;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-bw, botY);
  ctx.bezierCurveTo(-mw * 1.12, botY * 0.25, -tw * 1.12, topY * 0.45, -tw, topY);
  ctx.lineTo(tw, topY);
  ctx.bezierCurveTo(tw * 1.16, topY * 0.4, mw * 1.16, botY * 0.28, bw, botY);
  ctx.quadraticCurveTo(0, botY + 5, -bw, botY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Rear nape cel shadow
  ctx.fillStyle = style.shadowColor;
  ctx.globalAlpha = 0.92;
  ctx.beginPath();
  ctx.moveTo(tw * 0.18, topY);
  ctx.bezierCurveTo(tw * 0.85, topY * 0.2, mw * 0.92, botY * 0.3, bw * 0.55, botY);
  ctx.lineTo(bw, botY);
  ctx.bezierCurveTo(mw * 1.16, botY * 0.28, tw * 1.16, topY * 0.4, tw, topY);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  if (style.texture === 'fur') {
    ctx.strokeStyle = style.highlightColor;
    ctx.lineWidth = 2.3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-tw * 0.88, topY * 0.65);
    ctx.lineTo(-mw * 1.24, topY * 0.15);
    ctx.lineTo(-mw * 0.86, botY * 0.12);
    ctx.lineTo(-bw * 1.18, botY * 0.58);
    ctx.lineTo(-bw * 0.65, botY * 0.88);
    ctx.stroke();

    if (style.ruffColor) {
      ctx.fillStyle = style.ruffColor;
      ctx.strokeStyle = inkColor;
      ctx.lineWidth = 1.75;
      ctx.beginPath();
      ctx.moveTo(-bw * 0.78, botY * 0.25);
      ctx.bezierCurveTo(-bw * 0.22, botY * 0.56, bw * 0.28, botY * 0.56, bw * 0.66, botY * 0.28);
      ctx.lineTo(bw * 0.42, botY + 3);
      ctx.lineTo(-bw * 0.08, botY - 2);
      ctx.lineTo(-bw * 0.48, botY + 4);
      ctx.lineTo(-bw * 0.82, botY * 0.68);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (style.texture === 'scales') {
    ctx.strokeStyle = style.ruffColor ?? style.highlightColor;
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';
    for (const step of [-0.45, -0.05, 0.35, 0.72]) {
      const sy = topY + (botY - topY) * ((step + 0.65) / 1.55);
      const w = tw + (bw - tw) * ((step + 0.65) / 1.55);
      ctx.beginPath();
      ctx.moveTo(-w * 0.92, sy);
      ctx.quadraticCurveTo(-w * 0.15, sy + 3.6, w * 0.45, sy + 0.8);
      ctx.stroke();
    }
  } else if (style.texture === 'feathers') {
    ctx.strokeStyle = style.highlightColor;
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-tw * 0.86, topY * 0.45);
    ctx.lineTo(-mw * 0.55, botY * 0.15);
    ctx.lineTo(-mw * 0.15, topY * 0.15);
    ctx.lineTo(mw * 0.15, botY * 0.22);
    ctx.lineTo(mw * 0.55, topY * 0.12);
    ctx.stroke();

    if (style.ruffColor) {
      ctx.fillStyle = style.ruffColor;
      ctx.strokeStyle = inkColor;
      ctx.lineWidth = 1.65;
      ctx.beginPath();
      ctx.moveTo(-bw * 0.96, botY * 0.34);
      ctx.lineTo(-bw * 0.52, botY + 3.5);
      ctx.lineTo(-bw * 0.12, botY * 0.62);
      ctx.lineTo(bw * 0.25, botY + 3.5);
      ctx.lineTo(bw * 0.68, botY * 0.58);
      ctx.lineTo(bw * 0.95, botY * 0.34);
      ctx.quadraticCurveTo(0, botY * 0.12, -bw * 0.96, botY * 0.34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (style.texture === 'crystal') {
    ctx.strokeStyle = style.highlightColor;
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-tw * 0.72, topY * 0.72);
    ctx.lineTo(-mw * 0.95, botY * 0.35);
    ctx.stroke();

    ctx.fillStyle = style.ruffColor ?? '#E0F2FE';
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-bw * 0.85, botY * 0.35);
    ctx.lineTo(-bw * 0.42, botY + 4);
    ctx.lineTo(-bw * 0.05, botY * 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = style.ruffHighlight ?? '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(-bw * 0.08, botY * 0.38);
    ctx.lineTo(bw * 0.35, botY + 4.5);
    ctx.lineTo(bw * 0.82, botY * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (style.texture === 'magma') {
    ctx.lineCap = 'round';
    for (const step of [-0.3, 0.18, 0.62]) {
      const sy = topY + (botY - topY) * ((step + 0.55) / 1.4);
      const w = tw + (bw - tw) * ((step + 0.55) / 1.4);
      ctx.strokeStyle = style.ruffColor ?? '#F97316';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(-w * 0.92, sy);
      ctx.quadraticCurveTo(0, sy + 4.2, w * 0.88, sy);
      ctx.stroke();

      ctx.strokeStyle = style.ruffHighlight ?? '#FDE047';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-w * 0.55, sy + 1.2);
      ctx.quadraticCurveTo(0, sy + 3.8, w * 0.48, sy + 1.1);
      ctx.stroke();
    }
  }

  ctx.restore();
}

/**
 * Draws a solved modular rig (FK animation or live Ragdoll) onto a 2D canvas
 * with anatomical neck bridges, tapered organic joint sleeves, and contact AO
 * so limbs never show detached seam gaps even under extreme ragdoll rotations.
 */
export function drawModularRigToCanvas2D(
  ctx: CanvasRenderingContext2D,
  blueprint: ModularRigBlueprint,
  sheet: SlicedCutoutSheet,
  solvedBones: SolvedBoneTransform[],
  opts: DrawModularRigOptions
) {
  const {
    scale,
    offsetX,
    offsetY,
    drawGroundShadow = true,
    drawJointBridges = true,
    drawBreakCracks = true,
  } = opts;

  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.save();
  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);

  const headBone = solvedBones.find((b) => b.def.id === 'head');

  // 1. Soft grounded contact shadow beneath torso / detached parts
  if (drawGroundShadow) {
    const torso = solvedBones.find((b) => b.def.id === 'torso');
    const sx = torso ? torso.worldX : blueprint.rootX;
    const heightAboveFloor = torso ? Math.max(0, blueprint.floorY - torso.worldY) : 60;
    const spread = Math.max(36, 72 - heightAboveFloor * 0.16);

    const grad = ctx.createRadialGradient(
      sx,
      blueprint.floorY,
      4,
      sx,
      blueprint.floorY,
      spread
    );
    grad.addColorStop(0, 'rgba(6, 10, 18, 0.56)');
    grad.addColorStop(0.68, 'rgba(6, 10, 18, 0.22)');
    grad.addColorStop(1, 'rgba(6, 10, 18, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(sx, blueprint.floorY, spread, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Shadows for detached part-break debris
    for (const s of solvedBones) {
      if (!s.detached) continue;
      const dh = Math.max(0, blueprint.floorY - s.worldY);
      const r = Math.max(12, 26 - dh * 0.08);
      ctx.fillStyle = 'rgba(6, 10, 18, 0.32)';
      ctx.beginPath();
      ctx.ellipse(s.worldX, blueprint.floorY, r, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 2. Render each bone in calibrated zIndex order
  for (const s of solvedBones) {
    const { def } = s;

    if (def.partKey === 'neckBridge') {
      if (drawJointBridges) {
        drawAnatomicalNeckBridge2D(ctx, s, headBone, blueprint.inkColor);
      }
      continue;
    }

    const part = getSheetPart(sheet, def.partKey);
    const source = part.canvas;
    if (!source) continue;

    ctx.save();
    ctx.translate(s.worldX, s.worldY);
    ctx.rotate((s.worldAngle * Math.PI) / 180);

    // Tapered organic joint sleeve + subtle contact AO for non-detached child limbs
    if (drawJointBridges && !s.detached && def.parentId && def.jointFillColor && def.jointRadius) {
      const r = def.jointRadius;
      const isHinge =
        def.jointKind === 'elbow' ||
        def.jointKind === 'knee' ||
        def.jointKind === 'wing_wrist' ||
        def.jointKind === 'tail_mid';
      const rx = isHinge ? r * 1.04 : r * 1.18;
      const ry = isHinge ? r * 0.84 : r * 0.94;

      ctx.save();
      ctx.rotate((def.boneDirDeg * Math.PI) / 180);
      ctx.fillStyle = def.jointFillColor;
      ctx.beginPath();
      ctx.ellipse(r * 0.14, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      const ao = ctx.createRadialGradient(0, 0, r * 0.15, 0, 0, rx * 1.12);
      ao.addColorStop(0, isHinge ? 'rgba(8, 12, 22, 0.24)' : 'rgba(8, 12, 22, 0.34)');
      ao.addColorStop(1, 'rgba(8, 12, 22, 0)');
      ctx.fillStyle = ao;
      ctx.beginPath();
      ctx.ellipse(r * 0.06, 0, rx * 1.08, ry * 1.08, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const bx = -def.anchorU * def.width;
    const by = -def.anchorV * def.height;

    const shade = def.depthShade ?? 1;
    if (shade < 0.99 && 'filter' in ctx) {
      ctx.filter = `brightness(${shade.toFixed(2)}) saturate(${(0.88 + shade * 0.12).toFixed(2)})`;
    }

    if (def.flipX) {
      ctx.save();
      ctx.translate(bx + def.width / 2, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(source, -def.width / 2, by, def.width, def.height);
      ctx.restore();
    } else {
      ctx.drawImage(source, bx, by, def.width, def.height);
    }

    if ('filter' in ctx) {
      ctx.filter = 'none';
    }

    // Visual fracture bolt on broken/detached parts
    if (drawBreakCracks && s.broken) {
      const cx = bx + def.width * 0.52;
      const cy = by + def.height * 0.48;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = blueprint.inkColor;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(-10, -10);
      ctx.lineTo(-2, -1);
      ctx.lineTo(-7, 4);
      ctx.lineTo(5, 12);
      ctx.stroke();

      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-10, -10);
      ctx.lineTo(-2, -1);
      ctx.lineTo(-7, 4);
      ctx.lineTo(5, 12);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  ctx.restore();
}

/**
 * Draws crisp Visual Rig Debug Overlay onto the Lab Canvas:
 * - Sprite bounding boxes aligned to local (anchorU, anchorV)
 * - Parent-to-child dashed socket tethers + amber socket diamonds
 * - Tapered bone vectors from pivot to tip
 * - Pivot rotation protractor rings (rest tick, live sweep arc, min..max limit wedge)
 * - High-contrast anchor crosshairs & tabular degree/anchor readouts
 */
export function drawBoneGizmosOverlay(
  ctx: CanvasRenderingContext2D,
  blueprint: ModularRigBlueprint,
  solvedBones: SolvedBoneTransform[],
  scale: number,
  offsetX: number,
  offsetY: number,
  hoveredBoneId: string | null,
  draggedBoneId: string | null,
  selectedBoneId: string | null = null
) {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.save();
  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);

  const deg2rad = (d: number) => (d * Math.PI) / 180;

  // Floor reference line
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.38)';
  ctx.lineWidth = 1 / scale;
  ctx.setLineDash([4 / scale, 4 / scale]);
  ctx.beginPath();
  ctx.moveTo(8, blueprint.floorY);
  ctx.lineTo(blueprint.stageWidth - 8, blueprint.floorY);
  ctx.stroke();
  ctx.setLineDash([]);

  // 1. Sprite Bounding Boxes
  for (const s of solvedBones) {
    const isFocused =
      selectedBoneId === s.def.id ||
      draggedBoneId === s.def.id ||
      hoveredBoneId === s.def.id;
    ctx.save();
    ctx.translate(s.worldX, s.worldY);
    ctx.rotate(deg2rad(s.worldAngle));
    ctx.strokeStyle = isFocused
      ? 'rgba(250, 204, 21, 0.88)'
      : 'rgba(56, 189, 248, 0.28)';
    ctx.lineWidth = (isFocused ? 1.5 : 0.85) / scale;
    ctx.setLineDash([4 / scale, 3 / scale]);
    ctx.strokeRect(s.boxX, s.boxY, s.def.width, s.def.height);
    ctx.setLineDash([]);
    ctx.restore();
  }

  // 2. Parent-to-child hierarchy links & parent socket diamonds
  for (const s of solvedBones) {
    if (s.detached || s.parentWorldX === null || s.parentWorldY === null) continue;
    const isFocused = selectedBoneId === s.def.id || draggedBoneId === s.def.id;

    ctx.strokeStyle = isFocused
      ? 'rgba(250, 204, 21, 0.9)'
      : 'rgba(56, 189, 248, 0.68)';
    ctx.lineWidth = (isFocused ? 1.8 : 1.3) / scale;
    ctx.setLineDash([3.5 / scale, 3 / scale]);
    ctx.beginPath();
    ctx.moveTo(s.parentWorldX, s.parentWorldY);
    ctx.lineTo(s.worldX, s.worldY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Amber diamond socket marker
    const d = 5.6 / scale;
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 1.4 / scale;
    ctx.beginPath();
    ctx.moveTo(s.worldX, s.worldY - d);
    ctx.lineTo(s.worldX + d, s.worldY);
    ctx.lineTo(s.worldX, s.worldY + d);
    ctx.lineTo(s.worldX - d, s.worldY);
    ctx.closePath();
    ctx.stroke();
  }

  // 3. Tapered bone wedges, pivot rotation protractors, and anchor crosshairs
  for (const s of solvedBones) {
    const { def } = s;
    const isDragged = draggedBoneId === def.id;
    const isSelected = selectedBoneId === def.id;
    const isHovered = hoveredBoneId === def.id;
    const isRoot = !def.parentId;
    const color =
      isDragged || isSelected
        ? '#FACC15'
        : s.detached
        ? '#F87171'
        : isHovered
        ? '#38BDF8'
        : isRoot
        ? '#F59E0B'
        : '#2DD4BF';

    // Pivot rotation protractor ring + limit wedge + active rotation sweep
    const restWorldDir = s.parentWorldAngle + def.restAngle + def.boneDirDeg;
    const curWorldDir = s.worldAngle + def.boneDirDeg;
    const minWorldDir = restWorldDir + def.minAngle;
    const maxWorldDir = restWorldDir + def.maxAngle;
    const ringR = (isSelected || isDragged ? 22 : isRoot ? 18 : 14) / scale;

    // Physical limit wedge
    ctx.fillStyle =
      isSelected || isDragged
        ? 'rgba(250, 204, 21, 0.18)'
        : 'rgba(56, 189, 248, 0.09)';
    ctx.beginPath();
    ctx.moveTo(s.worldX, s.worldY);
    ctx.arc(s.worldX, s.worldY, ringR, deg2rad(minWorldDir), deg2rad(maxWorldDir), false);
    ctx.closePath();
    ctx.fill();

    // Protractor outer ring
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.52)';
    ctx.lineWidth = 0.8 / scale;
    ctx.beginPath();
    ctx.arc(s.worldX, s.worldY, ringR, 0, Math.PI * 2);
    ctx.stroke();

    // Rest-angle tick mark
    const restRad = deg2rad(restWorldDir);
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1.4 / scale;
    ctx.beginPath();
    ctx.moveTo(
      s.worldX + Math.cos(restRad) * (ringR - 3.5 / scale),
      s.worldY + Math.sin(restRad) * (ringR - 3.5 / scale)
    );
    ctx.lineTo(
      s.worldX + Math.cos(restRad) * (ringR + 4 / scale),
      s.worldY + Math.sin(restRad) * (ringR + 4 / scale)
    );
    ctx.stroke();

    // Active rotation sweep arc from rest to current angle
    const delta = curWorldDir - restWorldDir;
    if (Math.abs(delta) > 0.6) {
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 2.4 / scale;
      ctx.beginPath();
      ctx.arc(
        s.worldX,
        s.worldY,
        ringR,
        deg2rad(restWorldDir),
        deg2rad(curWorldDir),
        delta < 0
      );
      ctx.stroke();
    }

    // Current angle pointer needle
    const curRad = deg2rad(curWorldDir);
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 1.4 / scale;
    ctx.beginPath();
    ctx.moveTo(s.worldX, s.worldY);
    ctx.lineTo(
      s.worldX + Math.cos(curRad) * (ringR + 3 / scale),
      s.worldY + Math.sin(curRad) * (ringR + 3 / scale)
    );
    ctx.stroke();

    // Tapered bone connection wedge (pivot -> tip)
    const dx = s.tipX - s.worldX;
    const dy = s.tipY - s.worldY;
    const len = Math.max(1, Math.hypot(dx, dy));
    const nx = -dy / len;
    const ny = dx / len;
    const baseHalf = (isRoot ? 5.2 : 3.8) / scale;
    const midX = s.worldX + dx * 0.22;
    const midY = s.worldY + dy * 0.22;

    ctx.fillStyle = color;
    ctx.globalAlpha = 0.22;
    ctx.beginPath();
    ctx.moveTo(s.worldX, s.worldY);
    ctx.lineTo(midX + nx * baseHalf, midY + ny * baseHalf);
    ctx.lineTo(s.tipX, s.tipY);
    ctx.lineTo(midX - nx * baseHalf, midY - ny * baseHalf);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.strokeStyle = color;
    ctx.lineWidth = (isDragged || isSelected || isHovered ? 2.2 : 1.5) / scale;
    ctx.stroke();

    // Tip dot
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(s.tipX, s.tipY, 2.6 / scale, 0, Math.PI * 2);
    ctx.fill();

    // Anchor point crosshair ring
    const pivotR = (isRoot ? 5.2 : isDragged || isSelected ? 5.0 : 4.0) / scale;
    ctx.fillStyle = '#090D16';
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.8 / scale;
    ctx.beginPath();
    ctx.arc(s.worldX, s.worldY, pivotR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const ch = 7.5 / scale;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.1 / scale;
    ctx.beginPath();
    ctx.moveTo(s.worldX - ch, s.worldY);
    ctx.lineTo(s.worldX + ch, s.worldY);
    ctx.moveTo(s.worldX, s.worldY - ch);
    ctx.lineTo(s.worldX, s.worldY + ch);
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(s.worldX, s.worldY, 1.5 / scale, 0, Math.PI * 2);
    ctx.fill();

    // Crisp tabular badge for every bone (extra coordinate readout on selected/hovered)
    const labelText =
      isSelected || isDragged || isHovered
        ? `${def.id} ${s.localAngle >= 0 ? '+' : ''}${Math.round(s.localAngle)}° · u${def.anchorU.toFixed(2)} v${def.anchorV.toFixed(2)}`
        : `${def.id} ${s.localAngle >= 0 ? '+' : ''}${Math.round(s.localAngle)}°`;

    ctx.font = `700 ${(isSelected || isDragged ? 10.5 : 9) / scale}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    const metrics = ctx.measureText(labelText);
    const padX = 4 / scale;
    const padY = 2.5 / scale;
    const boxW = metrics.width + padX * 2;
    const boxH = (isSelected || isDragged ? 13 : 11) / scale + padY;
    const lx = s.worldX + 9 / scale;
    const ly = s.worldY - 12 / scale;

    ctx.fillStyle = 'rgba(9, 13, 22, 0.88)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 0.9 / scale;
    ctx.fillRect(lx, ly - boxH + padY, boxW, boxH);
    ctx.strokeRect(lx, ly - boxH + padY, boxW, boxH);

    ctx.fillStyle = isSelected || isDragged ? '#FEF08A' : '#F8FAFC';
    ctx.fillText(labelText, lx + padX, ly);
  }

  ctx.restore();
}

const VERTEX_SHADER_SRC = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5);
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

/**
 * Simple, crisp Anime Cel-Shading Post-Process Fragment Shader:
 * 1. Unifies overlapping modular body parts with a shared outer dark-ink silhouette contour
 *    (8-tap + 4-tap radial alpha dilation) so attached limbs fuse naturally while detached
 *    part-break objects still receive their own crisp silhouette.
 * 2. Computes a soft 2D directional normal from local alpha & luminance gradients,
 *    applies shared directional cel-shading bands (quantized toon ramp) across all parts,
 *    and adds a crisp directional anime rim highlight along the lit silhouette edge.
 */
const FRAGMENT_SHADER_SRC = `#version 300 es
precision highp float;

uniform sampler2D u_tex;
uniform vec2 u_texel;
uniform float u_celEnabled;
uniform vec2 u_lightDir;
uniform float u_celBands;
uniform float u_rimStrength;
uniform float u_outlineWidth;
uniform vec3 u_shadowTint;
uniform vec3 u_rimTint;
uniform vec3 u_inkColor;
uniform float u_hitFlash;
uniform float u_rageAmount;

in vec2 v_uv;
out vec4 outColor;

float sampleAlpha(vec2 uv) {
  return texture(u_tex, uv).a;
}

float luma(vec3 c) {
  return dot(c, vec3(0.299, 0.587, 0.114));
}

void main() {
  vec4 base = texture(u_tex, v_uv);

  if (u_celEnabled < 0.5) {
    outColor = base;
    return;
  }

  // 1. Unified outer ink silhouette contour via radial alpha dilation
  float r = max(0.0, u_outlineWidth);
  float maxA = base.a;
  if (r > 0.05 && base.a < 0.92) {
    vec2 d1 = u_texel * r;
    vec2 d2 = u_texel * (r * 0.7071);
    maxA = max(maxA, sampleAlpha(v_uv + vec2(d1.x, 0.0)));
    maxA = max(maxA, sampleAlpha(v_uv - vec2(d1.x, 0.0)));
    maxA = max(maxA, sampleAlpha(v_uv + vec2(0.0, d1.y)));
    maxA = max(maxA, sampleAlpha(v_uv - vec2(0.0, d1.y)));
    maxA = max(maxA, sampleAlpha(v_uv + vec2(d2.x, d2.y)));
    maxA = max(maxA, sampleAlpha(v_uv + vec2(-d2.x, d2.y)));
    maxA = max(maxA, sampleAlpha(v_uv + vec2(d2.x, -d2.y)));
    maxA = max(maxA, sampleAlpha(v_uv + vec2(-d2.x, -d2.y)));
  }

  // Pure outer contour pixel outside the sprite body
  if (base.a < 0.18) {
    if (maxA > 0.35) {
      float edgeAlpha = smoothstep(0.32, 0.65, maxA);
      outColor = vec4(u_inkColor, edgeAlpha);
      return;
    }
    outColor = vec4(0.0);
    return;
  }

  // Un-premultiply color safely for shading math
  vec3 col = base.rgb;

  // 2. Estimate smooth 2D silhouette + tone normal for shared directional cel lighting
  vec2 stepN = u_texel * 3.0;
  float aL = sampleAlpha(v_uv - vec2(stepN.x, 0.0));
  float aR = sampleAlpha(v_uv + vec2(stepN.x, 0.0));
  float aU = sampleAlpha(v_uv - vec2(0.0, stepN.y));
  float aD = sampleAlpha(v_uv + vec2(0.0, stepN.y));

  // Silhouette outward normal (points toward transparent boundary)
  vec2 silGrad = vec2(aL - aR, aU - aD);

  // Local luminance gradient for subtle internal cel-volume bevel
  vec2 stepL = u_texel * 2.0;
  float lL = luma(texture(u_tex, v_uv - vec2(stepL.x, 0.0)).rgb);
  float lR = luma(texture(u_tex, v_uv + vec2(stepL.x, 0.0)).rgb);
  float lU = luma(texture(u_tex, v_uv - vec2(0.0, stepL.y)).rgb);
  float lD = luma(texture(u_tex, v_uv + vec2(0.0, stepL.y)).rgb);
  vec2 lumGrad = vec2(lR - lL, lD - lU);

  vec2 n2 = silGrad * 1.45 + lumGrad * 0.75;
  float nLen = length(n2);
  vec3 normal = nLen > 0.01 ? normalize(vec3(n2, 0.85)) : vec3(0.0, 0.0, 1.0);
  vec3 lightVec = normalize(vec3(u_lightDir, 0.72));

  float ndotl = clamp(dot(normal, lightVec), 0.0, 1.0);
  float baseLum = luma(col);

  // Combine pixel tone with directional light and quantize into clean anime cel bands
  float combined = clamp(baseLum * 0.72 + ndotl * 0.42, 0.0, 1.0);
  float bands = max(2.0, u_celBands);
  float stepped = floor(combined * bands + 0.32) / bands;
  float shadeDelta = stepped - combined;

  // Keep original ink lines crisp dark without washing them out
  float inkProtect = smoothstep(0.10, 0.24, baseLum);

  // Apply unified cool/warm shadow tint in shadow band and subtle cel lift in lit band
  float shadowMask = (1.0 - smoothstep(0.28, 0.56, stepped)) * inkProtect;
  float litMask = smoothstep(0.58, 0.86, stepped) * inkProtect;

  vec3 celCol = col + vec3(shadeDelta * 0.22 * inkProtect);
  celCol = mix(celCol, celCol * (0.76 + u_shadowTint * 0.42), shadowMask * 0.42);
  celCol = mix(celCol, celCol * 1.07 + u_rimTint * 0.04, litMask * 0.45);

  // 3. Crisp directional Anime Rim Light along lit silhouette edge
  vec2 rimOffset = u_lightDir * u_texel * (2.6 + r * 0.55);
  float rimAlphaSample = sampleAlpha(v_uv + rimOffset);
  float rimEdge = clamp(base.a - rimAlphaSample, 0.0, 1.0);
  float rimBand = smoothstep(0.25, 0.65, rimEdge) * inkProtect;
  celCol = mix(celCol, mix(celCol, u_rimTint, 0.72), rimBand * u_rimStrength);

  // 4. Optional Rage heat & Hit-Flash
  if (u_rageAmount > 0.01) {
    vec3 rageTint = vec3(celCol.r * 1.25 + 0.06, celCol.g * 0.88, celCol.b * 0.84);
    celCol = mix(celCol, rageTint, clamp(u_rageAmount, 0.0, 1.0));
  }
  if (u_hitFlash > 0.01) {
    celCol = mix(celCol, vec3(1.0), clamp(u_hitFlash, 0.0, 1.0));
  }

  // Blend inner anti-aliased edge smoothly onto unified outer ink contour
  float innerBlend = smoothstep(0.18, 0.72, base.a);
  vec3 finalRgb = mix(u_inkColor, celCol, innerBlend);
  float finalAlpha = max(base.a, maxA > 0.35 ? smoothstep(0.32, 0.65, maxA) : 0.0);

  outColor = vec4(clamp(finalRgb, 0.0, 1.0), finalAlpha);
}
`;

/**
 * Hardware-accelerated WebGL2 Cel-Shading Shader renderer with automatic Canvas2D fallback.
 * Takes any 2D offscreen canvas containing an assembled modular rig and applies
 * real-time GLSL cel-shading, directional rim lighting, and unified outer ink outlines.
 */
export class CelShadingCanvasRenderer {
  private outputCanvas: HTMLCanvasElement;
  private gl: WebGL2RenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private texture: WebGLTexture | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private fallbackCtx: CanvasRenderingContext2D | null = null;
  private uniforms: Record<string, WebGLUniformLocation | null> = {};
  public readonly backend: 'webgl2' | 'canvas2d';

  constructor(outputCanvas: HTMLCanvasElement) {
    this.outputCanvas = outputCanvas;
    const gl = outputCanvas.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: false,
      antialias: true,
    });

    if (gl && this.initWebGL2(gl)) {
      this.gl = gl;
      this.backend = 'webgl2';
    } else {
      this.fallbackCtx = outputCanvas.getContext('2d');
      this.backend = 'canvas2d';
    }
  }

  private compileShader(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader | null {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  private initWebGL2(gl: WebGL2RenderingContext): boolean {
    const vs = this.compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
    const fs = this.compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
    if (!vs || !fs) return false;

    const prog = gl.createProgram();
    if (!prog) return false;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      return false;
    }

    const vao = gl.createVertexArray();
    const buf = gl.createBuffer();
    if (!vao || !buf) return false;

    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    const tex = gl.createTexture();
    if (!tex) return false;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    this.program = prog;
    this.vao = vao;
    this.texture = tex;

    const names = [
      'u_tex',
      'u_texel',
      'u_celEnabled',
      'u_lightDir',
      'u_celBands',
      'u_rimStrength',
      'u_outlineWidth',
      'u_shadowTint',
      'u_rimTint',
      'u_inkColor',
      'u_hitFlash',
      'u_rageAmount',
    ];
    for (const n of names) {
      this.uniforms[n] = gl.getUniformLocation(prog, n);
    }

    return true;
  }

  public render(sourceCanvas: HTMLCanvasElement, params: CelShaderUniforms) {
    const w = this.outputCanvas.width;
    const h = this.outputCanvas.height;

    if (this.gl && this.program && this.vao && this.texture) {
      const gl = this.gl;
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      gl.useProgram(this.program);
      gl.bindVertexArray(this.vao);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.texture);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        sourceCanvas
      );

      const rad = (params.lightAngleDeg * Math.PI) / 180;
      const lx = Math.cos(rad);
      const ly = Math.sin(rad);

      gl.uniform1i(this.uniforms.u_tex, 0);
      gl.uniform2f(this.uniforms.u_texel, 1 / Math.max(1, w), 1 / Math.max(1, h));
      gl.uniform1f(this.uniforms.u_celEnabled, params.celEnabled ? 1.0 : 0.0);
      gl.uniform2f(this.uniforms.u_lightDir, lx, ly);
      gl.uniform1f(this.uniforms.u_celBands, params.celBands);
      gl.uniform1f(this.uniforms.u_rimStrength, params.rimStrength);
      gl.uniform1f(this.uniforms.u_outlineWidth, params.outlineWidth);
      gl.uniform3fv(this.uniforms.u_shadowTint, params.shadowTint);
      gl.uniform3fv(this.uniforms.u_rimTint, params.rimTint);
      gl.uniform3fv(this.uniforms.u_inkColor, params.inkColor);
      gl.uniform1f(this.uniforms.u_hitFlash, params.hitFlash ?? 0);
      gl.uniform1f(this.uniforms.u_rageAmount, params.rageAmount ?? 0);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
      gl.bindVertexArray(null);
      return;
    }

    // Canvas2D fallback (draws crisp drop-shadow contour + source)
    if (this.fallbackCtx) {
      const ctx = this.fallbackCtx;
      ctx.clearRect(0, 0, w, h);
      if (params.celEnabled && params.outlineWidth > 0.2) {
        ctx.save();
        const r = Math.min(3, params.outlineWidth);
        ctx.filter = `drop-shadow(${r}px 0 0 #0e1320) drop-shadow(-${r}px 0 0 #0e1320) drop-shadow(0 ${r}px 0 #0e1320) drop-shadow(0 -${r}px 0 #0e1320)`;
        ctx.drawImage(sourceCanvas, 0, 0, w, h);
        ctx.restore();
      } else {
        ctx.drawImage(sourceCanvas, 0, 0, w, h);
      }
    }
  }

  public dispose() {
    if (this.gl) {
      if (this.texture) this.gl.deleteTexture(this.texture);
      if (this.program) this.gl.deleteProgram(this.program);
      if (this.vao) this.gl.deleteVertexArray(this.vao);
    }
    this.gl = null;
    this.program = null;
    this.texture = null;
    this.vao = null;
  }
}
