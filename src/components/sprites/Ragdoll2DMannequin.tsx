import React from 'react';
import type {
  HybridPartMask,
  SolvedRagdoll2DFrame,
  Vec2,
} from '../../game/ragdoll2dEngine';
import type {
  SolvedStudioSkeleton,
  StudioBoneId,
} from '../../game/studioSkeletonSystem';

/**
 * ============================================================================
 * 2D RIGID-BODY RAGDOLL MANNEQUIN & 5.7-HEAD PROPORTION GUIDES
 * ============================================================================
 * Visualizes the clean, upright 5.5–6 head athletic-slim 2D Ragdoll foundation
 * with semi-3D cylindrical shading, revolute joint pins, and subtle feminine
 * chest/hip silhouette sculpting for female characters.
 *
 * Used directly in Rumah Studio's 3-Mode Switcher:
 * - 'ragdoll' : Full sculpted 2D Ragdoll Mannequin animating smoothly at 30 FPS
 * - 'hybrid'  : Ragdoll base + live per-part replacement verification + hinge pins
 */

function segmentTransform(a: Vec2, b: Vec2): { len: number; angleDeg: number } {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI - 90;
  return { len, angleDeg };
}

const TaperedCapsule: React.FC<{
  from: Vec2;
  to: Vec2;
  rTop: number;
  rBot: number;
  fill: string;
  stroke: string;
  highlight?: string;
  opacity?: number;
}> = ({ from, to, rTop, rBot, fill, stroke, highlight, opacity = 1 }) => {
  const { len, angleDeg } = segmentTransform(from, to);
  const d = `
    M ${(-rTop).toFixed(2)} 0
    A ${rTop.toFixed(2)} ${rTop.toFixed(2)} 0 0 1 ${rTop.toFixed(2)} 0
    L ${rBot.toFixed(2)} ${len.toFixed(2)}
    A ${rBot.toFixed(2)} ${rBot.toFixed(2)} 0 0 1 ${(-rBot).toFixed(2)} ${len.toFixed(2)}
    Z
  `;
  return (
    <g
      transform={`translate(${from.x.toFixed(2)}, ${from.y.toFixed(2)}) rotate(${angleDeg.toFixed(2)})`}
      opacity={opacity}
    >
      <path d={d} fill={fill} stroke={stroke} strokeWidth="1.25" strokeLinejoin="round" />
      {highlight && (
        <line
          x1={(rTop * 0.34).toFixed(2)}
          y1="3"
          x2={(rBot * 0.32).toFixed(2)}
          y2={(len - 3).toFixed(2)}
          stroke={highlight}
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity="0.55"
        />
      )}
    </g>
  );
};

const JointHingePin: React.FC<{
  pos: Vec2;
  r?: number;
  accent?: string;
  ring?: string;
}> = ({ pos, r = 3.1, accent = '#FACC15', ring = '#0F172A' }) => (
  <g transform={`translate(${pos.x.toFixed(2)}, ${pos.y.toFixed(2)})`}>
    <circle cx="0" cy="0" r={(r + 1.1).toFixed(2)} fill={ring} opacity="0.88" />
    <circle cx="0" cy="0" r={r.toFixed(2)} fill={accent} />
    <circle cx="0" cy="0" r={(r * 0.36).toFixed(2)} fill={ring} />
  </g>
);

export const Ragdoll2DMannequin: React.FC<{
  uid: string;
  frame: SolvedRagdoll2DFrame;
  /** 'full' = pure Ragdoll 2D mode; 'underlay' = behind replaced parts in Hybrid mode */
  variant: 'full' | 'underlay';
  /** In Hybrid mode, parts marked true are already replaced by Anime parts so mannequin softens */
  replacedMask?: HybridPartMask;
}> = ({ uid, frame, variant, replacedMask }) => {
  const { joints, profile, gender, torsoRotDeg, headRotDeg } = frame;
  const isFemale = gender === 'wanita';

  const farFill = `url(#rag_far_${uid})`;
  const nearFill = `url(#rag_near_${uid})`;
  const torsoFill = `url(#rag_torso_${uid})`;
  const strokeFar = '#334155';
  const strokeNear = '#0F172A';
  const rimLight = '#F8FAFC';

  const showLegs = variant === 'full' || !replacedMask?.legs;
  const showArms = variant === 'full' || !replacedMask?.arms;
  const showTorso = variant === 'full' || !replacedMask?.torso;
  const showHead = variant === 'full' || !replacedMask?.head;

  const legOp = showLegs ? 1 : 0.22;
  const armOp = showArms ? 1 : 0.22;
  const torsoOp = showTorso ? 1 : 0.22;
  const headOp = showHead ? 1 : 0.22;

  // Sculpted torso path in spine-local coordinates (origin = spine joint, neck at y = -48)
  const shW = profile.shoulderHalfWidth;
  const waW = profile.waistHalfWidth;
  const bust = profile.bustForwardProjection;
  const torsoD = isFemale
    ? // Upright athletic-slim female ribcage + graceful bust contour + cinched waist
      `M ${(-shW * 0.86).toFixed(1)} -41
       Q 0 -46 ${(shW * 0.88).toFixed(1)} -41
       C ${(shW * 1.05).toFixed(1)} -35, ${(shW + bust).toFixed(1)} -25, ${(shW * 0.94 + bust * 0.85).toFixed(1)} -18
       C ${(shW * 0.72 + bust * 0.25).toFixed(1)} -12, ${(waW * 0.96).toFixed(1)} -6, ${(waW * 0.92).toFixed(1)} 2
       Q 0 5 ${(-waW * 0.95).toFixed(1)} 2
       C ${(-waW * 0.98).toFixed(1)} -8, ${(-shW * 0.86).toFixed(1)} -24, ${(-shW * 0.86).toFixed(1)} -41 Z`
    : // Upright athletic-slim male V-taper ribcage + flat pectoral plane
      `M ${(-shW * 0.96).toFixed(1)} -42
       Q 0 -47 ${(shW * 0.98).toFixed(1)} -42
       C ${(shW * 1.04).toFixed(1)} -33, ${(shW * 0.96).toFixed(1)} -20, ${(waW * 1.02).toFixed(1)} 2
       Q 0 5 ${(-waW * 1.0).toFixed(1)} 2
       C ${(-shW * 0.94).toFixed(1)} -20, ${(-shW * 1.02).toFixed(1)} -33, ${(-shW * 0.96).toFixed(1)} -42 Z`;

  // Sculpted pelvis / hip capsule in pelvis-local coordinates
  const hipW = profile.hipHalfWidth;
  const pelvisD = isFemale
    ? // Feminine rounded hip curve
      `M ${(-waW * 0.94).toFixed(1)} -10
       Q 0 -12 ${(waW * 0.94).toFixed(1)} -10
       C ${(hipW * 1.12).toFixed(1)} -4, ${(hipW * 1.14).toFixed(1)} 7, ${(hipW * 0.76).toFixed(1)} 13
       Q 0 16 ${(-hipW * 0.76).toFixed(1)} 13
       C ${(-hipW * 1.12).toFixed(1)} 7, ${(-hipW * 1.08).toFixed(1)} -4, ${(-waW * 0.94).toFixed(1)} -10 Z`
    : // Slim athletic straight male pelvis
      `M ${(-waW * 1.0).toFixed(1)} -10
       Q 0 -12 ${(waW * 1.0).toFixed(1)} -10
       C ${(hipW * 1.02).toFixed(1)} -3, ${(hipW * 0.98).toFixed(1)} 6, ${(hipW * 0.74).toFixed(1)} 12
       Q 0 15 ${(-hipW * 0.74).toFixed(1)} 12
       C ${(-hipW * 0.98).toFixed(1)} 6, ${(-hipW * 1.02).toFixed(1)} -3, ${(-waW * 1.0).toFixed(1)} -10 Z`;

  return (
    <g>
      <defs>
        <linearGradient id={`rag_near_${uid}`} x1="88%" y1="8%" x2="12%" y2="92%">
          <stop offset="0%" stopColor="#F8FAFC" />
          <stop offset="45%" stopColor="#CBD5E1" />
          <stop offset="88%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#64748B" />
        </linearGradient>
        <linearGradient id={`rag_far_${uid}`} x1="85%" y1="10%" x2="15%" y2="90%">
          <stop offset="0%" stopColor="#CBD5E1" />
          <stop offset="52%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#64748B" />
        </linearGradient>
        <linearGradient id={`rag_torso_${uid}`} x1="86%" y1="8%" x2="16%" y2="92%">
          <stop offset="0%" stopColor={isFemale ? '#FDF2F8' : '#F1F5F9'} />
          <stop offset="46%" stopColor={isFemale ? '#E2D4E7' : '#CBD5E1'} />
          <stop offset="88%" stopColor={isFemale ? '#A89AB8' : '#8FA0B5'} />
          <stop offset="100%" stopColor="#64748B" />
        </linearGradient>
      </defs>

      {/* 1. Far / Trailing Leg */}
      <g opacity={legOp}>
        <TaperedCapsule
          from={joints.rearHip}
          to={joints.rearKnee}
          rTop={profile.thighRadius * 0.92}
          rBot={profile.shinRadius * 0.9}
          fill={farFill}
          stroke={strokeFar}
        />
        <TaperedCapsule
          from={joints.rearKnee}
          to={joints.rearFoot}
          rTop={profile.shinRadius * 0.88}
          rBot={profile.shinRadius * 0.56}
          fill={farFill}
          stroke={strokeFar}
        />
        {/* Far Foot Wedge */}
        <path
          d={`M ${(joints.rearFoot.x - 4).toFixed(1)} ${(joints.rearFoot.y - 3).toFixed(1)}
              L ${(joints.rearFoot.x + 11).toFixed(1)} ${(joints.rearFoot.y + 1).toFixed(1)}
              L ${(joints.rearFoot.x + 10).toFixed(1)} ${(joints.rearFoot.y + 3).toFixed(1)}
              L ${(joints.rearFoot.x - 5).toFixed(1)} ${(joints.rearFoot.y + 3).toFixed(1)} Z`}
          fill={farFill}
          stroke={strokeFar}
          strokeWidth="1.15"
          strokeLinejoin="round"
        />
      </g>

      {/* 2. Far / Rear Arm */}
      <g opacity={armOp}>
        <TaperedCapsule
          from={joints.rearShoulder}
          to={joints.rearElbow}
          rTop={profile.upperArmRadius * 0.92}
          rBot={profile.forearmRadius * 0.9}
          fill={farFill}
          stroke={strokeFar}
        />
        <TaperedCapsule
          from={joints.rearElbow}
          to={joints.rearHand}
          rTop={profile.forearmRadius * 0.88}
          rBot={profile.forearmRadius * 0.62}
          fill={farFill}
          stroke={strokeFar}
        />
      </g>

      {/* 3. Sculpted Pelvis & Upright Torso */}
      <g opacity={torsoOp}>
        {/* Pelvis / Hip block */}
        <g transform={`translate(${joints.pelvis.x.toFixed(2)}, ${joints.pelvis.y.toFixed(2)})`}>
          <path
            d={pelvisD}
            fill={torsoFill}
            stroke={strokeNear}
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          {/* Pelvis 3/4 Centerline */}
          <path
            d="M 2.2 -9 Q 3.2 2 2.0 13"
            fill="none"
            stroke="#475569"
            strokeWidth="0.9"
            strokeDasharray="2.5 2"
            opacity="0.7"
          />
        </g>

        {/* Upright Thoracic Ribcage + Neck */}
        <g
          transform={`translate(${joints.spine.x.toFixed(2)}, ${joints.spine.y.toFixed(2)}) rotate(${torsoRotDeg.toFixed(2)})`}
        >
          {/* Straight upright neck cylinder */}
          <rect
            x={isFemale ? '-4.2' : '-5.0'}
            y="-55"
            width={isFemale ? '8.4' : '10.0'}
            height="14"
            rx="3.5"
            fill={nearFill}
            stroke={strokeNear}
            strokeWidth="1.2"
          />
          {/* Sculpted Torso */}
          <path
            d={torsoD}
            fill={torsoFill}
            stroke={strokeNear}
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          {/* 3/4 Sternum Centerline & Collarbone */}
          <path
            d={`M ${(2.5).toFixed(1)} -43 Q ${(3.6 + bust * 0.55).toFixed(1)} -22 2.2 2`}
            fill="none"
            stroke="#475569"
            strokeWidth="0.95"
            strokeDasharray="3 2"
            opacity="0.75"
          />
          {isFemale && (
            /* Subtle feminine bust contour line on ragdoll mannequin */
            <path
              d="M -2.5 -24 Q 6.5 -17 14.5 -21"
              fill="none"
              stroke="#64748B"
              strokeWidth="1.05"
              strokeLinecap="round"
              opacity="0.78"
            />
          )}
          {/* Clavicle guide */}
          <path
            d={`M ${(-shW * 0.72).toFixed(1)} -38 Q 2.5 -35 ${(shW * 0.76).toFixed(1)} -38`}
            fill="none"
            stroke={rimLight}
            strokeWidth="1.2"
            opacity="0.65"
          />
        </g>
      </g>

      {/* 4. Sculpted 3/4 Anime Head Mannequin (5.7H proportional cranium + jaw) */}
      <g opacity={headOp}>
        <g
          transform={`translate(${joints.neck.x.toFixed(2)}, ${joints.neck.y.toFixed(2)}) rotate(${headRotDeg.toFixed(2)})`}
        >
          {/* Cranium + refined anime 3/4 jaw */}
          <path
            d="M -12.5 -22
               C -13.5 -34, -5 -41, 3 -40.5
               C 12.5 -40, 16.5 -31, 15.8 -20
               C 15.2 -12.5, 12.5 -6.5, 6.2 -3.5
               C 1.8 -1.8, -4.5 -3.5, -8.8 -7.8
               C -12 -11.5, -12.5 -16.5, -12.5 -22 Z"
            fill={nearFill}
            stroke={strokeNear}
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          {/* 3/4 Face Axis Cross (Eye-line & Nose Centerline) */}
          <path
            d="M 5.2 -39.5 Q 9.5 -22 6.8 -3.8"
            fill="none"
            stroke="#0EA5E9"
            strokeWidth="0.95"
            opacity="0.78"
          />
          <path
            d="M -11.5 -19.5 Q 4 -17.5 15.5 -19.8"
            fill="none"
            stroke="#0EA5E9"
            strokeWidth="0.95"
            opacity="0.78"
          />
          {/* Ear anchor circle */}
          <ellipse
            cx="-7.8"
            cy="-16.5"
            rx="2.3"
            ry="3.6"
            fill="#94A3B8"
            stroke={strokeNear}
            strokeWidth="0.9"
          />
        </g>
      </g>

      {/* 5. Near / Lead Leg */}
      <g opacity={legOp}>
        <TaperedCapsule
          from={joints.leadHip}
          to={joints.leadKnee}
          rTop={profile.thighRadius}
          rBot={profile.shinRadius * 0.94}
          fill={nearFill}
          stroke={strokeNear}
          highlight={rimLight}
        />
        <TaperedCapsule
          from={joints.leadKnee}
          to={joints.leadFoot}
          rTop={profile.shinRadius * 0.92}
          rBot={profile.shinRadius * 0.6}
          fill={nearFill}
          stroke={strokeNear}
          highlight={rimLight}
        />
        {/* Lead Foot Wedge */}
        <path
          d={`M ${(joints.leadFoot.x - 4.5).toFixed(1)} ${(joints.leadFoot.y - 3.2).toFixed(1)}
              L ${(joints.leadFoot.x + 12.5).toFixed(1)} ${(joints.leadFoot.y + 1.2).toFixed(1)}
              L ${(joints.leadFoot.x + 11.5).toFixed(1)} ${(joints.leadFoot.y + 3.4).toFixed(1)}
              L ${(joints.leadFoot.x - 5.2).toFixed(1)} ${(joints.leadFoot.y + 3.4).toFixed(1)} Z`}
          fill={nearFill}
          stroke={strokeNear}
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
      </g>

      {/* 6. Near / Lead Arm */}
      <g opacity={armOp}>
        <TaperedCapsule
          from={joints.leadShoulder}
          to={joints.leadElbow}
          rTop={profile.upperArmRadius}
          rBot={profile.forearmRadius * 0.95}
          fill={nearFill}
          stroke={strokeNear}
          highlight={rimLight}
        />
        <TaperedCapsule
          from={joints.leadElbow}
          to={joints.leadHand}
          rTop={profile.forearmRadius * 0.94}
          rBot={profile.forearmRadius * 0.66}
          fill={nearFill}
          stroke={strokeNear}
          highlight={rimLight}
        />
      </g>
    </g>
  );
};

/**
 * Crisp Translucent Revolute Joint Overlay & Plumb Spine Alignment Vector
 * rendered on top in Ragdoll 2D and Hybrid modes so the user can directly verify
 * zero spine hunching and 1:1 joint registration!
 */
export const RagdollJointOverlay: React.FC<{
  frame: SolvedRagdoll2DFrame;
  subtle?: boolean;
  solvedSkeleton?: SolvedStudioSkeleton | null;
  selectedBoneId?: StudioBoneId | null;
}> = ({ frame, subtle = false, solvedSkeleton = null, selectedBoneId = null }) => {
  const { joints } = frame;
  const op = subtle ? 0.68 : 0.95;
  const selectedBone =
    solvedSkeleton && selectedBoneId ? solvedSkeleton.byId[selectedBoneId] : null;

  return (
    <g pointerEvents="none" opacity={op}>
      {/* Upright Spine Alignment Chain (Pelvis -> Spine -> Chest -> Neck) */}
      <polyline
        points={`${joints.pelvis.x.toFixed(1)},${joints.pelvis.y.toFixed(1)} ${joints.spine.x.toFixed(1)},${joints.spine.y.toFixed(1)} ${joints.chest.x.toFixed(1)},${joints.chest.y.toFixed(1)} ${joints.neck.x.toFixed(1)},${joints.neck.y.toFixed(1)}`}
        fill="none"
        stroke="#DC2626"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Far Limb Axis Lines */}
      <polyline
        points={`${joints.rearShoulder.x.toFixed(1)},${joints.rearShoulder.y.toFixed(1)} ${joints.rearElbow.x.toFixed(1)},${joints.rearElbow.y.toFixed(1)} ${joints.rearHand.x.toFixed(1)},${joints.rearHand.y.toFixed(1)}`}
        fill="none"
        stroke="#0284C7"
        strokeWidth="1.1"
        strokeDasharray="2.5 2"
      />
      <polyline
        points={`${joints.rearHip.x.toFixed(1)},${joints.rearHip.y.toFixed(1)} ${joints.rearKnee.x.toFixed(1)},${joints.rearKnee.y.toFixed(1)} ${joints.rearFoot.x.toFixed(1)},${joints.rearFoot.y.toFixed(1)}`}
        fill="none"
        stroke="#0284C7"
        strokeWidth="1.1"
        strokeDasharray="2.5 2"
      />
      {/* Near Limb Axis Lines */}
      <polyline
        points={`${joints.leadShoulder.x.toFixed(1)},${joints.leadShoulder.y.toFixed(1)} ${joints.leadElbow.x.toFixed(1)},${joints.leadElbow.y.toFixed(1)} ${joints.leadHand.x.toFixed(1)},${joints.leadHand.y.toFixed(1)}`}
        fill="none"
        stroke="#D97706"
        strokeWidth="1.25"
      />
      <polyline
        points={`${joints.leadHip.x.toFixed(1)},${joints.leadHip.y.toFixed(1)} ${joints.leadKnee.x.toFixed(1)},${joints.leadKnee.y.toFixed(1)} ${joints.leadFoot.x.toFixed(1)},${joints.leadFoot.y.toFixed(1)}`}
        fill="none"
        stroke="#D97706"
        strokeWidth="1.25"
      />

      {/* Core Spine & Far/Near Revolute Joint Pins */}
      <JointHingePin pos={joints.pelvis} r={3.4} accent="#EF4444" />
      <JointHingePin pos={joints.spine} r={2.8} accent="#F97316" />
      <JointHingePin pos={joints.neck} r={3.0} accent="#EF4444" />

      <JointHingePin pos={joints.rearShoulder} r={2.6} accent="#38BDF8" />
      <JointHingePin pos={joints.rearElbow} r={2.3} accent="#38BDF8" />
      <JointHingePin pos={joints.rearHip} r={2.6} accent="#38BDF8" />
      <JointHingePin pos={joints.rearKnee} r={2.4} accent="#38BDF8" />

      <JointHingePin pos={joints.leadShoulder} r={3.0} accent="#FACC15" />
      <JointHingePin pos={joints.leadElbow} r={2.6} accent="#FACC15" />
      <JointHingePin pos={joints.leadHand} r={2.2} accent="#FACC15" />
      <JointHingePin pos={joints.leadHip} r={3.0} accent="#FACC15" />
      <JointHingePin pos={joints.leadKnee} r={2.8} accent="#FACC15" />
      <JointHingePin pos={joints.leadFoot} r={2.2} accent="#FACC15" />

      {/* Center of Mass (CoM) Biomechanical Reticle */}
      {solvedSkeleton && (
        <g
          transform={`translate(${solvedSkeleton.centerOfMass.x.toFixed(1)}, ${solvedSkeleton.centerOfMass.y.toFixed(1)})`}
          opacity="0.92"
        >
          <circle cx="0" cy="0" r="4.8" fill="none" stroke="#10B981" strokeWidth="1.25" />
          <line x1="-7" y1="0" x2="7" y2="0" stroke="#10B981" strokeWidth="1" />
          <line x1="0" y1="-7" x2="0" y2="7" stroke="#10B981" strokeWidth="1" />
        </g>
      )}

      {/* Selected Bone Highlight Vector & Pivot Ring */}
      {selectedBone && (
        <g>
          <line
            x1={selectedBone.start.x.toFixed(1)}
            y1={selectedBone.start.y.toFixed(1)}
            x2={selectedBone.end.x.toFixed(1)}
            y2={selectedBone.end.y.toFixed(1)}
            stroke="#FACC15"
            strokeWidth="4.2"
            strokeLinecap="round"
            opacity="0.95"
          />
          <line
            x1={selectedBone.start.x.toFixed(1)}
            y1={selectedBone.start.y.toFixed(1)}
            x2={selectedBone.end.x.toFixed(1)}
            y2={selectedBone.end.y.toFixed(1)}
            stroke="#090D16"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <circle
            cx={selectedBone.start.x.toFixed(1)}
            cy={selectedBone.start.y.toFixed(1)}
            r="5.6"
            fill="none"
            stroke="#FACC15"
            strokeWidth="1.8"
          />
          <circle
            cx={selectedBone.end.x.toFixed(1)}
            cy={selectedBone.end.y.toFixed(1)}
            r="3.2"
            fill="#FACC15"
            stroke="#090D16"
            strokeWidth="1.2"
          />
        </g>
      )}
    </g>
  );
};

/**
 * 6.2-Head Classic Ninja Saga Upright Proportion & Vertical Plumb Centerline Guide Overlay
 * (Crown y=50 to Floor y=248 -> 198px total height / 32px head = 6.2 heads).
 */
export const RagdollHeadProportionGuides: React.FC = () => {
  const levels = [
    { y: 50, label: '0H Mahkota' },
    { y: 82, label: '1H Dagu' },
    { y: 114, label: '2H Dada' },
    { y: 146, label: '3H Pinggul' },
    { y: 180, label: '4H Paha' },
    { y: 214, label: '5H Betis' },
    { y: 248, label: '6.2H Lantai' },
  ];

  return (
    <g pointerEvents="none" opacity="0.68">
      {/* Vertical Plumb Spine Centerline verifying upright 6.2H posture */}
      <line
        x1="103"
        y1="32"
        x2="103"
        y2="254"
        stroke="#DC2626"
        strokeWidth="0.75"
        strokeDasharray="4 3"
        opacity="0.55"
      />
      {levels.map((g) => (
        <g key={g.label}>
          <line
            x1="8"
            y1={g.y}
            x2="202"
            y2={g.y}
            stroke={g.label.includes('Lantai') ? '#0F172A' : '#64748B'}
            strokeWidth={g.label.includes('Lantai') ? '1.1' : '0.65'}
            strokeDasharray={g.label.includes('Lantai') ? undefined : '3 3'}
          />
          <text x="10" y={g.y - 2} fontSize="6.5" fontWeight="600" fill="#475569">
            {g.label}
          </text>
        </g>
      ))}
    </g>
  );
};
