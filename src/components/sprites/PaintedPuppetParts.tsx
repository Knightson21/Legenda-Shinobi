import React, { useEffect, useMemo, useState } from 'react';
import {
  getCachedPuppetAtlas,
  getDyedPuppetPartUrl,
  loadPuppetAtlas,
  prewarmPuppetAtlases,
  type ProcessedPuppetAtlas,
  type PuppetAtlasId,
  type PuppetDyeConfig,
  type PuppetPartKey,
} from '../../game/puppetAtlasEngine';
import type { RigPose } from './shinobiRigEngine';

let prewarmedAtlases = false;

export function usePaintedPuppetAtlas(
  atlasId: PuppetAtlasId,
  dye?: PuppetDyeConfig
): {
  atlas: ProcessedPuppetAtlas | null;
  partUrls: Partial<Record<PuppetPartKey, string>>;
} {
  useEffect(() => {
    if (!prewarmedAtlases) {
      prewarmedAtlases = true;
      prewarmPuppetAtlases();
    }
  }, []);

  const [atlas, setAtlas] = useState<ProcessedPuppetAtlas | null>(() =>
    getCachedPuppetAtlas(atlasId)
  );

  useEffect(() => {
    let active = true;
    const cached = getCachedPuppetAtlas(atlasId);
    if (cached) {
      setAtlas(cached);
      return;
    }
    void loadPuppetAtlas(atlasId).then((loaded) => {
      if (active && loaded) setAtlas(loaded);
    });
    return () => {
      active = false;
    };
  }, [atlasId]);

  const partUrls = useMemo<Partial<Record<PuppetPartKey, string>>>(() => {
    if (!atlas) return {};
    const keys: PuppetPartKey[] = [
      'torso',
      'coatTail',
      'upperArm',
      'forearm',
      'thigh',
      'shinBoot',
      'backHair',
      'waistDrape',
      'pauldron',
      'weapon',
    ];
    const map: Partial<Record<PuppetPartKey, string>> = {};
    for (const k of keys) {
      map[k] = getDyedPuppetPartUrl(atlas, k, dye);
    }
    return map;
  }, [
    atlas,
    dye?.outfitPrimary,
    dye?.outfitAccent,
    dye?.hairColor,
    dye?.strength,
  ]);

  return { atlas, partUrls };
}

function bonePolar(dx: number, dy: number): { len: number; degDown: number } {
  const len = Math.max(1, Math.hypot(dx, dy));
  // Painted limbs point straight DOWN (+Y), which is +90° in SVG polar space
  const degDown = (Math.atan2(dy, dx) * 180) / Math.PI - 90;
  return { len, degDown };
}

/**
 * Semi-3D Painted Puppet Limb Segment fitted 1:1 to a rigid 2D Ragdoll bone (0,0 -> dx,dy).
 * Preserves rigid bone length & slender athletic aspect ratio (ZERO monster stretching!).
 */
export const PaintedPuppetLimb: React.FC<{
  href: string;
  aspect: number;
  dx: number;
  dy: number;
  widthScale?: number;
  /** Subtle 3/4 depth scale (far ~0.92, near ~1.02) */
  depthScale?: number;
  /** Gentle rotation-driven 3/4 perspective cue (clamped strictly to prevent rubbery distortion) */
  foreshortening?: { lengthScale: number; widthScale: number };
  padTop?: number;
  padBot?: number;
  jointFill?: string;
  jointRadius?: number;
  isBoot?: boolean;
}> = ({
  href,
  aspect,
  dx,
  dy,
  widthScale = 1,
  depthScale = 1,
  foreshortening,
  padTop = 4.5,
  padBot = 4.5,
  jointFill = '#1F2433',
  jointRadius = 5.5,
  isBoot = false,
}) => {
  const { len, degDown } = bonePolar(dx, dy);
  // Rigid anti-monster clamping: limb length stays locked within ±3% of exact ragdoll length
  const fsLen = Math.max(0.97, Math.min(1.03, foreshortening?.lengthScale ?? 1));
  const fsWid = Math.max(0.96, Math.min(1.04, foreshortening?.widthScale ?? 1));
  const clampedDepth = Math.max(0.9, Math.min(1.04, depthScale));

  const drawH = len * fsLen + padTop + padBot;
  // Natural slender athletic limb width locked to the part's true aspect ratio
  const naturalW = drawH * Math.max(0.22, Math.min(0.62, aspect));
  const drawW = Math.max(9.5, Math.min(34, naturalW * widthScale * clampedDepth * fsWid));
  const scaledJointR = jointRadius * clampedDepth;
  const shiftX = isBoot ? drawW * 0.12 : 0;

  return (
    <g transform={`rotate(${degDown.toFixed(2)})`}>
      {/* Seamless dark-tinted joint cap beneath feathered semi-3D seam */}
      <circle cx="0" cy="0" r={scaledJointR.toFixed(2)} fill={jointFill} opacity="0.88" />
      <image
        href={href}
        x={(-drawW * 0.5 + shiftX).toFixed(2)}
        y={(-padTop).toFixed(2)}
        width={drawW.toFixed(2)}
        height={drawH.toFixed(2)}
        preserveAspectRatio="none"
      />
    </g>
  );
};

/**
 * Semi-3D Upright 5.7-Head Athletic-Slim Torso mounted directly onto the straight Ragdoll spine.
 * ZERO skewX distortion — keeps the back straight, proud, and anatomically aligned with the 3/4 head!
 */
export const PaintedPuppetTorso: React.FC<{
  href: string;
  aspect: number;
  isFemale: boolean;
  skinColor: string;
  neckOffset: [number, number];
  torsoScaleX?: number;
  torsoSkewXDeg?: number;
  torsoShiftX?: number;
  silhouetteMode?: boolean;
}> = ({
  href,
  aspect,
  isFemale,
  skinColor,
  neckOffset,
  torsoScaleX = 0.96,
  torsoShiftX = 1.0,
  silhouetteMode,
}) => {
  // Exact 5.7-head upright torso height: covers neck (-48) cleanly down to pelvis (+16)
  const drawH = isFemale ? 66 : 68;
  const clampedAspect = Math.max(0.45, Math.min(0.85, aspect));
  const drawW = Math.min(isFemale ? 44 : 48, Math.max(32, drawH * clampedAspect));
  const x = -drawW * 0.5 + (isFemale ? 1.2 : 0.8);
  const y = neckOffset[1] - (isFemale ? 3.5 : 4.5);
  const neckX = neckOffset[0];
  // Strictly upright horizontal framing (ZERO spine-twisting skewX!)
  const safeScaleX = Math.max(0.92, Math.min(1.04, torsoScaleX));
  const safeShiftX = Math.max(-2, Math.min(2.2, torsoShiftX));

  return (
    <g>
      {/* Straight upright anatomical neck bridge connecting Ragdoll spine to 3/4 head */}
      <path
        d={`M${(neckX - (isFemale ? 4.4 : 5.4)).toFixed(1)} ${(neckOffset[1] + 9).toFixed(1)}
            L${(neckX - (isFemale ? 3.9 : 4.9)).toFixed(1)} ${(neckOffset[1] - 7).toFixed(1)}
            L${(neckX + (isFemale ? 3.9 : 4.9)).toFixed(1)} ${(neckOffset[1] - 7).toFixed(1)}
            L${(neckX + (isFemale ? 4.4 : 5.4)).toFixed(1)} ${(neckOffset[1] + 9).toFixed(1)} Z`}
        fill={silhouetteMode ? '#111318' : skinColor}
      />
      <g transform={`translate(${safeShiftX.toFixed(2)}, 0) scale(${safeScaleX.toFixed(3)}, 1)`}>
        <image
          href={href}
          x={x.toFixed(2)}
          y={y.toFixed(2)}
          width={drawW.toFixed(2)}
          height={drawH.toFixed(2)}
          preserveAspectRatio="xMidYMin meet"
        />
      </g>
    </g>
  );
};

/**
 * Semi-3D Flowing Split Haori Coat Tail / Kimono Back Tails / Assassin Scarf
 * driven smoothly at 30 FPS by WindInertia cloth wave!
 */
export const PaintedPuppetCoatTail: React.FC<{
  href: string;
  aspect: number;
  isScarf: boolean;
  isFemale: boolean;
  pose: RigPose;
  neckOffset: [number, number];
  torsoScaleX?: number;
  torsoShiftX?: number;
}> = ({
  href,
  aspect,
  isScarf,
  isFemale,
  pose,
  neckOffset,
  torsoScaleX = 0.96,
  torsoShiftX = 1.0,
}) => {
  const swayDeg = isScarf
    ? pose.scarf1Rot * 0.52 + pose.scarf2Rot * 0.22
    : pose.skirtRot * 0.55 + pose.scarf1Rot * 0.3;
  const safeScaleX = Math.max(0.92, Math.min(1.04, torsoScaleX));
  const safeShiftX = Math.max(-2, Math.min(2, torsoShiftX));

  if (isScarf) {
    const h = 76;
    const w = Math.min(64, Math.max(40, h * aspect));
    const anchorX = neckOffset[0] - 5 + safeShiftX * 0.25;
    const anchorY = neckOffset[1] + 3;
    return (
      <g
        transform={`translate(${anchorX.toFixed(1)}, ${anchorY.toFixed(1)}) rotate(${swayDeg.toFixed(2)}) scale(${safeScaleX.toFixed(3)}, 1)`}
      >
        <image
          href={href}
          x={(-w * 0.6).toFixed(2)}
          y="-5"
          width={w.toFixed(2)}
          height={h.toFixed(2)}
          preserveAspectRatio="xMidYMin meet"
        />
      </g>
    );
  }

  // Split Haori / Kimono Back Tails anchored cleanly at upright 5.7H pelvis
  const h = isFemale ? 80 : 78;
  const w = Math.min(72, Math.max(46, h * aspect));
  return (
    <g
      transform={`translate(${(-2 + safeShiftX * 0.4).toFixed(2)}, 2) rotate(${swayDeg.toFixed(2)}) scale(${safeScaleX.toFixed(3)}, 1)`}
    >
      <image
        href={href}
        x={(-w * 0.52).toFixed(2)}
        y="-4"
        width={w.toFixed(2)}
        height={h.toFixed(2)}
        preserveAspectRatio="xMidYMin meet"
      />
    </g>
  );
};

/**
 * Semi-3D Sculpted Waist Sash / Feminine Obi Bow & Hip Drape mounted cleanly at Ragdoll pelvis.
 */
export const PaintedPuppetWaist: React.FC<{
  href: string;
  aspect: number;
  isFemale: boolean;
  pose: RigPose;
  torsoScaleX?: number;
  torsoShiftX?: number;
}> = ({
  href,
  aspect,
  isFemale,
  pose,
  torsoScaleX = 0.96,
  torsoShiftX = 1.0,
}) => {
  const h = isFemale ? 35 : 34;
  const w = Math.min(48, Math.max(28, h * aspect));
  const sway = pose.skirtRot * 0.32;
  const safeScaleX = Math.max(0.92, Math.min(1.04, torsoScaleX));
  const safeShiftX = Math.max(-2, Math.min(2, torsoShiftX));
  return (
    <g
      transform={`translate(${((isFemale ? -1.5 : 0.8) + safeShiftX * 0.5).toFixed(2)}, ${isFemale ? -1 : 1}) rotate(${sway.toFixed(2)}) scale(${safeScaleX.toFixed(3)}, 1)`}
    >
      <image
        href={href}
        x={(-w * 0.5).toFixed(2)}
        y="-5"
        width={w.toFixed(2)}
        height={h.toFixed(2)}
        preserveAspectRatio="xMidYMin meet"
      />
    </g>
  );
};

/**
 * Semi-3D Flowing Back Ponytail / Braid / Spiky Hair mounted on the 3/4 Head bone.
 */
export const PaintedPuppetBackHair: React.FC<{
  href: string;
  aspect: number;
  isFemale: boolean;
  isEnemyMale?: boolean;
  pose: RigPose;
}> = ({ href, aspect, isFemale, isEnemyMale, pose }) => {
  const hairRot = pose.hairBackRot * 0.5 + pose.hairTipRot * 0.25;

  if (isEnemyMale) {
    const h = 42;
    const w = Math.min(48, Math.max(30, h * aspect));
    return (
      <g transform={`translate(79, 34) rotate(${(hairRot * 0.32).toFixed(2)})`}>
        <image
          href={href}
          x={(-w * 0.52).toFixed(2)}
          y={(-h * 0.52).toFixed(2)}
          width={w.toFixed(2)}
          height={h.toFixed(2)}
          preserveAspectRatio="xMidYMid meet"
        />
      </g>
    );
  }

  const h = isFemale ? 92 : 76;
  const w = Math.min(54, Math.max(28, h * aspect));
  const anchorX = isFemale ? 74 : 74;
  const anchorY = isFemale ? 35 : 32;

  return (
    <g transform={`translate(${anchorX}, ${anchorY}) rotate(${(10 + hairRot).toFixed(2)})`}>
      <image
        href={href}
        x={(-w * 0.62).toFixed(2)}
        y="-10"
        width={w.toFixed(2)}
        height={h.toFixed(2)}
        preserveAspectRatio="xMidYMin meet"
      />
    </g>
  );
};

/**
 * Semi-3D Curved Shoulder Pauldron mounted directly on the upright 3/4 Ragdoll shoulder socket.
 */
export const PaintedPuppetPauldron: React.FC<{
  href: string;
  aspect: number;
  isFemale: boolean;
  isRear?: boolean;
  depthScale?: number;
}> = ({ href, aspect, isFemale, isRear, depthScale = 1 }) => {
  const clampedDepth = Math.max(0.88, Math.min(1.04, depthScale));
  const h = (isFemale ? 17 : 21) * clampedDepth;
  const w = Math.min(24, Math.max(13, h * aspect));
  return (
    <g
      transform={
        isRear
          ? 'translate(-1.5, -5) scale(-0.88, 0.88)'
          : 'translate(1.5, -5.5)'
      }
    >
      <image
        href={href}
        x={(-w * 0.5).toFixed(2)}
        y={(-h * 0.36).toFixed(2)}
        width={w.toFixed(2)}
        height={h.toFixed(2)}
        preserveAspectRatio="xMidYMid meet"
      />
    </g>
  );
};
