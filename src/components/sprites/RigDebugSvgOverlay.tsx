import React from 'react';
import type {
  ModularRigBlueprint,
  SolvedBoneTransform,
  SolvedLimbArcPoint,
} from '../../game/modularRigSystem';

export interface RigDebugSvgOverlayProps {
  blueprint: ModularRigBlueprint;
  solvedBones: SolvedBoneTransform[];
  /** Optional independent AnatomicMovement limb IK arc points */
  solvedLimbs?: SolvedLimbArcPoint[];
  /** Compact mode hides verbose text labels on tiny cards (<110px) */
  compact?: boolean;
  /** Optional selected bone ID to emphasize */
  selectedBoneId?: string | null;
}

function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function describeArcPath(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number
): string {
  const delta = endDeg - startDeg;
  if (Math.abs(delta) < 0.5) return '';
  const sRad = degToRad(startDeg);
  const eRad = degToRad(endDeg);
  const sx = cx + Math.cos(sRad) * r;
  const sy = cy + Math.sin(sRad) * r;
  const ex = cx + Math.cos(eRad) * r;
  const ey = cy + Math.sin(eRad) * r;
  const largeArc = Math.abs(delta) > 180 ? 1 : 0;
  const sweep = delta >= 0 ? 1 : 0;
  return `M ${sx.toFixed(2)} ${sy.toFixed(2)} A ${r} ${r} 0 ${largeArc} ${sweep} ${ex.toFixed(2)} ${ey.toFixed(2)}`;
}

function describeSectorPath(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number
): string {
  const arc = describeArcPath(cx, cy, r, startDeg, endDeg);
  if (!arc) return '';
  return `M ${cx.toFixed(2)} ${cy.toFixed(2)} L ${arc.slice(2)} Z`;
}

/**
 * Shared SVG Visual Rig Debug Overlay rendered inside ShinobiSprite and MonsterVectorRig
 * whenever global Rig Debug Mode is active. Visualizes:
 * - Sprite bounding boxes aligned to local (anchorU, anchorV)
 * - Parent-to-child dashed socket tethers + amber socket diamonds
 * - Tapered bone vectors from pivot to tip
 * - Circular pivot rotation markers (rest tick, active angle sweep arc, limit wedge)
 * - High-contrast anchor point crosshairs & live tabular angle readouts
 */
export const RigDebugSvgOverlay: React.FC<RigDebugSvgOverlayProps> = ({
  blueprint,
  solvedBones,
  solvedLimbs,
  compact = false,
  selectedBoneId = null,
}) => {
  return (
    <g style={{ pointerEvents: 'none' }} aria-hidden="true">
      {/* Ground floor baseline */}
      <line
        x1={8}
        y1={blueprint.floorY}
        x2={blueprint.stageWidth - 8}
        y2={blueprint.floorY}
        stroke="#94A3B8"
        strokeWidth="0.9"
        strokeDasharray="4 4"
        opacity="0.55"
      />

      {/* 1. Subtle Sprite Bounding Boxes (exposes offset between artwork and anchor) */}
      {solvedBones.map((s) => {
        const isSel = selectedBoneId === s.def.id;
        return (
          <g
            key={`bbox_${s.def.id}`}
            transform={`translate(${s.worldX.toFixed(2)} ${s.worldY.toFixed(2)}) rotate(${s.worldAngle.toFixed(2)})`}
          >
            <rect
              x={s.boxX}
              y={s.boxY}
              width={s.def.width}
              height={s.def.height}
              fill="none"
              stroke={isSel ? '#FACC15' : '#38BDF8'}
              strokeWidth={isSel ? '1.1' : '0.65'}
              strokeDasharray="3 3"
              opacity={isSel ? 0.85 : 0.34}
            />
          </g>
        );
      })}

      {/* 2. Dashed Parent-to-Child Bone Connections & Parent Socket Diamonds */}
      {solvedBones.map((s) => {
        if (s.detached || s.parentWorldX === null || s.parentWorldY === null) return null;
        return (
          <g key={`link_${s.def.id}`}>
            <line
              x1={s.parentWorldX}
              y1={s.parentWorldY}
              x2={s.worldX}
              y2={s.worldY}
              stroke="#38BDF8"
              strokeWidth="1.25"
              strokeDasharray="3 2.5"
              opacity="0.78"
            />
            {/* Parent socket diamond marker directly at child attachment point */}
            <polygon
              points={`${s.worldX},${s.worldY - 5.2} ${s.worldX + 5.2},${s.worldY} ${s.worldX},${s.worldY + 5.2} ${s.worldX - 5.2},${s.worldY}`}
              fill="none"
              stroke="#F59E0B"
              strokeWidth="1.2"
              opacity="0.9"
            />
          </g>
        );
      })}

      {/* 3. Tapered Bone Wedges + Pivot Rotation Protractors + Anchor Crosshairs */}
      {solvedBones.map((s) => {
        const { def } = s;
        const isRoot = !def.parentId;
        const isSel = selectedBoneId === def.id;
        const boneColor = isSel
          ? '#FACC15'
          : s.detached
          ? '#F87171'
          : isRoot
          ? '#F59E0B'
          : '#2DD4BF';

        const dx = s.tipX - s.worldX;
        const dy = s.tipY - s.worldY;
        const len = Math.max(1, Math.hypot(dx, dy));
        const nx = -dy / len;
        const ny = dx / len;
        const baseHalf = isRoot ? 3.8 : 2.8;
        const midX = s.worldX + dx * 0.22;
        const midY = s.worldY + dy * 0.22;

        // Pivot rotation protractor angles in world space
        const restWorldDir = s.parentWorldAngle + def.restAngle + def.boneDirDeg;
        const curWorldDir = s.worldAngle + def.boneDirDeg;
        const minWorldDir = restWorldDir + def.minAngle;
        const maxWorldDir = restWorldDir + def.maxAngle;
        const ringR = isRoot ? 13 : isSel ? 14 : 10.5;
        const limitWedge = describeSectorPath(
          s.worldX,
          s.worldY,
          ringR,
          minWorldDir,
          maxWorldDir
        );
        const sweepArc = describeArcPath(
          s.worldX,
          s.worldY,
          ringR,
          restWorldDir,
          curWorldDir
        );
        const restTickRad = degToRad(restWorldDir);
        const curTickRad = degToRad(curWorldDir);

        return (
          <g key={`bone_${def.id}`}>
            {/* Physical Rotation Limit Wedge */}
            {limitWedge && (
              <path
                d={limitWedge}
                fill={isSel ? 'rgba(250,204,21,0.16)' : 'rgba(56,189,248,0.10)'}
                stroke={isSel ? '#FACC15' : '#38BDF8'}
                strokeWidth="0.6"
                strokeDasharray="2 2"
                opacity="0.72"
              />
            )}

            {/* Protractor Ring */}
            <circle
              cx={s.worldX}
              cy={s.worldY}
              r={ringR}
              fill="none"
              stroke="#94A3B8"
              strokeWidth="0.65"
              opacity="0.48"
            />

            {/* Rest-Angle Reference Tick */}
            <line
              x1={s.worldX + Math.cos(restTickRad) * (ringR - 3)}
              y1={s.worldY + Math.sin(restTickRad) * (ringR - 3)}
              x2={s.worldX + Math.cos(restTickRad) * (ringR + 3)}
              y2={s.worldY + Math.sin(restTickRad) * (ringR + 3)}
              stroke="#E2E8F0"
              strokeWidth="1.2"
              opacity="0.85"
            />

            {/* Active Pivot Rotation Sweep Arc */}
            {sweepArc && (
              <path
                d={sweepArc}
                fill="none"
                stroke="#FACC15"
                strokeWidth="2.1"
                strokeLinecap="round"
              />
            )}

            {/* Current Angle Needle */}
            <line
              x1={s.worldX}
              y1={s.worldY}
              x2={s.worldX + Math.cos(curTickRad) * (ringR + 2.5)}
              y2={s.worldY + Math.sin(curTickRad) * (ringR + 2.5)}
              stroke="#FACC15"
              strokeWidth="1.25"
            />

            {/* Tapered Bone Connection Wedge (Pivot -> Tip) */}
            <polygon
              points={`${s.worldX.toFixed(1)},${s.worldY.toFixed(1)} ${(midX + nx * baseHalf).toFixed(1)},${(midY + ny * baseHalf).toFixed(1)} ${s.tipX.toFixed(1)},${s.tipY.toFixed(1)} ${(midX - nx * baseHalf).toFixed(1)},${(midY - ny * baseHalf).toFixed(1)}`}
              fill={boneColor}
              fillOpacity="0.22"
              stroke={boneColor}
              strokeWidth={isSel ? '1.6' : '1.15'}
              strokeLinejoin="round"
            />

            {/* Bone Tip Marker */}
            <circle cx={s.tipX} cy={s.tipY} r="2.1" fill={boneColor} />

            {/* Anchor Point Crosshair Marker */}
            <circle
              cx={s.worldX}
              cy={s.worldY}
              r={isRoot ? 4.4 : 3.4}
              fill="#090D16"
              stroke={boneColor}
              strokeWidth="1.5"
            />
            <line
              x1={s.worldX - 6}
              y1={s.worldY}
              x2={s.worldX + 6}
              y2={s.worldY}
              stroke={boneColor}
              strokeWidth="0.95"
            />
            <line
              x1={s.worldX}
              y1={s.worldY - 6}
              x2={s.worldX}
              y2={s.worldY + 6}
              stroke={boneColor}
              strokeWidth="0.95"
            />
            <circle cx={s.worldX} cy={s.worldY} r="1.3" fill="#FFFFFF" />

            {/* Crisp Tabular Angle Label (hidden on tiny thumbnails to prevent clutter) */}
            {!compact && (
              <g transform={`translate(${(s.worldX + 7).toFixed(1)}, ${(s.worldY - 7).toFixed(1)})`}>
                <rect
                  x="-2"
                  y="-7.5"
                  width={def.id.length * 4.4 + 22}
                  height="9.5"
                  rx="2"
                  fill="#090D16"
                  fillOpacity="0.82"
                  stroke={boneColor}
                  strokeWidth="0.5"
                />
                <text
                  x="0"
                  y="-0.5"
                  fontSize="6.6"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  fontWeight="700"
                  fill="#F8FAFC"
                >
                  {def.id} {s.localAngle >= 0 ? '+' : ''}
                  {Math.round(s.localAngle)}°
                </text>
              </g>
            )}
          </g>
        );
      })}

      {/* 4. Independent AnatomicMovement Limb Arc Targets */}
      {solvedLimbs &&
        solvedLimbs.map((limb) => (
          <g key={`arc_${limb.role}`} opacity="0.82">
            <line
              x1={limb.restEndX.toFixed(1)}
              y1={limb.restEndY.toFixed(1)}
              x2={limb.targetX.toFixed(1)}
              y2={limb.targetY.toFixed(1)}
              stroke="#34D399"
              strokeWidth="1.25"
              strokeDasharray="2.5 2"
            />
            <circle
              cx={limb.restEndX.toFixed(1)}
              cy={limb.restEndY.toFixed(1)}
              r="2.2"
              fill="none"
              stroke="#A7F3D0"
              strokeWidth="1"
            />
            <circle
              cx={limb.targetX.toFixed(1)}
              cy={limb.targetY.toFixed(1)}
              r="3.2"
              fill="#10B981"
              stroke="#090D16"
              strokeWidth="1"
            />
          </g>
        ))}
    </g>
  );
};
