import type { BoneCalibrationOverride } from './modularRigSystem';
import { RAGDOLL_FOOT_ANCHORS } from './ragdoll2dEngine';

/**
 * Standard 2D affine transformation matrix in SVG / Canvas2D column-vector layout:
 * `[a, b, c, d, tx, ty]` where:
 *   x' = a * x + c * y + tx
 *   y' = b * x + d * y + ty
 */
export type Matrix2D = [number, number, number, number, number, number];

export type AnatomicalZone =
  | 'core_spine'
  | 'neck_head'
  | 'limb_upper'
  | 'limb_lower'
  | 'wing_membrane'
  | 'tail_whip'
  | 'cloth_secondary';

export interface DeformationClampLimits {
  /** Minimum allowed along-axis compression (prevents bone collapse/flattening) */
  minStretchX: number;
  /** Maximum allowed along-axis elongation (prevents excessive rubbery stretching) */
  maxStretchX: number;
  /** Minimum allowed cross-axis thickness (prevents paper-thin pinching) */
  minThicknessY: number;
  /** Maximum allowed cross-axis thickness (prevents ballooning/bloating) */
  maxThicknessY: number;
  /** Maximum elongation-to-thickness ratio max(sx/sy, sy/sx) */
  maxAspectRatio: number;
  /** Minimum & maximum area determinant (sx * sy) preserving anatomical silhouette mass */
  minDeterminant: number;
  maxDeterminant: number;
  /** Maximum principal singular value (diagonal stretch ceiling including shear) */
  maxPrincipalStretch: number;
  /** Minimum principal singular value (diagonal thickness floor including shear) */
  minPrincipalThickness: number;
  /** Maximum kinetic shear angle (radians) before shear-stretch SVD coupling */
  maxShearRad: number;
  /** Bounds on non-linear mid-bone muscle belly narrowing (-) / bulge (+) */
  minMuscleBulge: number;
  maxMuscleBulge: number;
  /** Bound on longitudinal elastic tendon pull amplitude */
  maxTendonPull: number;
}

interface AnatomicalZoneProfile extends DeformationClampLimits {
  /** Poisson's ratio governing cross-sectional area conservation (1.0 = incompressible tissue) */
  poissonRatio: number;
  /** Mid-segment muscle belly bulge/narrowing gain */
  bulgeGain: number;
  /** Longitudinal tendon tension pull gain */
  tendonGain: number;
  /** Shear compliance (head/skull resists skewing; spine & limbs shear smoothly) */
  shearCompliance: number;
}

export const ANATOMICAL_DEFORMATION_LIMITS: Record<AnatomicalZone, DeformationClampLimits> = {
  core_spine: {
    // Strictly rigid upright spine (prevents hunched/scoliosis shear & monster stretch)
    minStretchX: 0.97,
    maxStretchX: 1.03,
    minThicknessY: 0.97,
    maxThicknessY: 1.03,
    maxAspectRatio: 1.05,
    minDeterminant: 0.96,
    maxDeterminant: 1.04,
    maxPrincipalStretch: 1.035,
    minPrincipalThickness: 0.965,
    maxShearRad: 0.03,
    minMuscleBulge: -0.02,
    maxMuscleBulge: 0.03,
    maxTendonPull: 0.02,
  },
  neck_head: {
    // Skull/face preserves clean 3/4 anime geometry with zero distortion
    minStretchX: 0.985,
    maxStretchX: 1.015,
    minThicknessY: 0.985,
    maxThicknessY: 1.015,
    maxAspectRatio: 1.03,
    minDeterminant: 0.98,
    maxDeterminant: 1.02,
    maxPrincipalStretch: 1.02,
    minPrincipalThickness: 0.98,
    maxShearRad: 0.015,
    minMuscleBulge: -0.01,
    maxMuscleBulge: 0.01,
    maxTendonPull: 0.01,
  },
  limb_upper: {
    // Rigid 2D Ragdoll upper arm & thigh (anti-monster stretch locked)
    minStretchX: 0.975,
    maxStretchX: 1.025,
    minThicknessY: 0.975,
    maxThicknessY: 1.025,
    maxAspectRatio: 1.05,
    minDeterminant: 0.96,
    maxDeterminant: 1.04,
    maxPrincipalStretch: 1.03,
    minPrincipalThickness: 0.97,
    maxShearRad: 0.03,
    minMuscleBulge: -0.02,
    maxMuscleBulge: 0.03,
    maxTendonPull: 0.02,
  },
  limb_lower: {
    // Rigid 2D Ragdoll forearm & shin/boot (constant bone length)
    minStretchX: 0.98,
    maxStretchX: 1.02,
    minThicknessY: 0.98,
    maxThicknessY: 1.02,
    maxAspectRatio: 1.04,
    minDeterminant: 0.97,
    maxDeterminant: 1.03,
    maxPrincipalStretch: 1.025,
    minPrincipalThickness: 0.975,
    maxShearRad: 0.025,
    minMuscleBulge: -0.015,
    maxMuscleBulge: 0.02,
    maxTendonPull: 0.02,
  },
  wing_membrane: {
    // Aerodynamic wing stretch bounded so wing feathers/membranes never shear paper-thin
    minStretchX: 0.86,
    maxStretchX: 1.22,
    minThicknessY: 0.84,
    maxThicknessY: 1.18,
    maxAspectRatio: 1.36,
    minDeterminant: 0.84,
    maxDeterminant: 1.18,
    maxPrincipalStretch: 1.27,
    minPrincipalThickness: 0.80,
    maxShearRad: 0.27,
    minMuscleBulge: -0.16,
    maxMuscleBulge: 0.18,
    maxTendonPull: 0.22,
  },
  tail_whip: {
    // Elastic whip follow-through capped so tail segments stay meaty and continuous
    minStretchX: 0.87,
    maxStretchX: 1.21,
    minThicknessY: 0.85,
    maxThicknessY: 1.16,
    maxAspectRatio: 1.35,
    minDeterminant: 0.85,
    maxDeterminant: 1.18,
    maxPrincipalStretch: 1.26,
    minPrincipalThickness: 0.80,
    maxShearRad: 0.26,
    minMuscleBulge: -0.15,
    maxMuscleBulge: 0.17,
    maxTendonPull: 0.22,
  },
  cloth_secondary: {
    minStretchX: 0.88,
    maxStretchX: 1.20,
    minThicknessY: 0.86,
    maxThicknessY: 1.16,
    maxAspectRatio: 1.34,
    minDeterminant: 0.85,
    maxDeterminant: 1.17,
    maxPrincipalStretch: 1.25,
    minPrincipalThickness: 0.82,
    maxShearRad: 0.27,
    minMuscleBulge: -0.14,
    maxMuscleBulge: 0.16,
    maxTendonPull: 0.20,
  },
};

const ANATOMICAL_ZONE_PROFILES: Record<AnatomicalZone, AnatomicalZoneProfile> = {
  core_spine: {
    ...ANATOMICAL_DEFORMATION_LIMITS.core_spine,
    poissonRatio: 0.92,
    bulgeGain: 0.34,
    tendonGain: 0.32,
    shearCompliance: 0.90,
  },
  neck_head: {
    ...ANATOMICAL_DEFORMATION_LIMITS.neck_head,
    poissonRatio: 0.56,
    bulgeGain: 0.13,
    tendonGain: 0.20,
    shearCompliance: 0.40,
  },
  limb_upper: {
    ...ANATOMICAL_DEFORMATION_LIMITS.limb_upper,
    poissonRatio: 0.94,
    bulgeGain: 0.40,
    tendonGain: 0.36,
    shearCompliance: 0.84,
  },
  limb_lower: {
    ...ANATOMICAL_DEFORMATION_LIMITS.limb_lower,
    poissonRatio: 0.84,
    bulgeGain: 0.26,
    tendonGain: 0.42,
    shearCompliance: 0.74,
  },
  wing_membrane: {
    ...ANATOMICAL_DEFORMATION_LIMITS.wing_membrane,
    poissonRatio: 0.70,
    bulgeGain: 0.22,
    tendonGain: 0.46,
    shearCompliance: 1.0,
  },
  tail_whip: {
    ...ANATOMICAL_DEFORMATION_LIMITS.tail_whip,
    poissonRatio: 0.80,
    bulgeGain: 0.20,
    tendonGain: 0.50,
    shearCompliance: 0.96,
  },
  cloth_secondary: {
    ...ANATOMICAL_DEFORMATION_LIMITS.cloth_secondary,
    poissonRatio: 0.64,
    bulgeGain: 0.16,
    tendonGain: 0.40,
    shearCompliance: 1.02,
  },
};

export interface DeformationMatrixInput {
  /** Bind-pose joint start X */
  bindOriginX: number;
  /** Bind-pose joint start Y */
  bindOriginY: number;
  /** Live deformed world/parent-space joint start X */
  worldOriginX: number;
  /** Live deformed world/parent-space joint start Y */
  worldOriginY: number;
  /** Rest-pose bone axis angle in radians */
  restAngleRad: number;
  /** Net rotation delta relative to bind pose in radians */
  deltaRad: number;
  /** Requested along-bone-axis stretch/squash factor (>1 stretch, <1 squash) */
  squashX?: number;
  /** Requested cross-bone-axis thickness factor (coupled via Poisson volume conservation) */
  squashY?: number;
  /** Kinetic shear angle in radians along the bone axis */
  shearRad?: number;
  /** Local joint bend angle in radians (drives anatomical muscle flexion bulge) */
  bendAngleRad?: number;
  /** Volume conservation strength 0..1 (default 0.88) */
  volumeConservation?: number;
  /** Anatomical tissue zone calibrating Poisson elasticity, bulge compliance, and safe clamps */
  anatomicalZone?: AnatomicalZone;
  /** Rest length of the bone segment in coordinate units (for belly-envelope projection) */
  boneLength?: number;
  /** Optional per-call anatomical distortion clamp overrides */
  clampLimits?: Partial<DeformationClampLimits>;
}

export interface DeformationMatrixResult {
  /** Composed 2D affine deformation matrix `[a, b, c, d, tx, ty]` */
  matrix: Matrix2D;
  /** Volume-calibrated and clamped stretch scale along the bone axis */
  effectiveStretchX: number;
  /** Volume-calibrated and clamped cross-section scale perpendicular to the bone axis */
  effectiveStretchY: number;
  /** Effective tangent shear factor (SVD-bounded against stretch to prevent diagonal pinching) */
  shearTan: number;
  /** Largest singular value of the linear deformation (true max diagonal stretch) */
  principalStretchMax: number;
  /** Smallest singular value of the linear deformation (true min diagonal thickness) */
  principalThicknessMin: number;
  /** True when any requested stretch, thickness, aspect ratio, or shear hit anatomical clamp guards */
  wasClamped: boolean;
  /**
   * Non-linear mid-bone muscle belly factor:
   * positive = swells outward on squash/flexion, negative = tapers tautly on stretch.
   * Zeroed at joint sockets via sin(π * t) envelope so joints never crack or tear.
   */
  muscleBulge: number;
  /** Longitudinal elastic tendon pull factor along bone axis */
  tendonPull: number;
  /** Rest bone axis angle (rad) */
  restAngleRad: number;
  /** World deformed bone axis angle (rad) */
  worldAngleRad: number;
  /** Precomputed trig values for fast vertex skinning */
  cosR: number;
  sinR: number;
  cosW: number;
  sinW: number;
  bindOriginX: number;
  bindOriginY: number;
  worldOriginX: number;
  worldOriginY: number;
  boneLength: number;
  /** Ready-to-apply SVG `matrix(a b c d tx ty)` transform attribute */
  svgTransform: string;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function sanitizeFinite(v: number, fallback: number): number {
  return Number.isFinite(v) ? v : fallback;
}

/**
 * Smooth hyperbolic-tangent soft-clamp around a neutral center (`neutral`):
 * behaves linearly inside the core safe band, then asymptotically eases into `[lo, hi]`
 * so extreme actions never pop flatly AND strictly cannot breach anatomical limits.
 */
function softClamp(value: number, lo: number, hi: number, neutral = 1, kneeRatio = 0.25): number {
  if (!Number.isFinite(value)) return clamp(neutral, lo, hi);
  const safeNeutral = clamp(neutral, lo, hi);
  if (value >= safeNeutral) {
    const span = hi - safeNeutral;
    if (span <= 1e-6) return hi;
    const linearEnd = safeNeutral + span * (1 - kneeRatio);
    if (value <= linearEnd) return value;
    const knee = Math.max(1e-6, span * kneeRatio);
    const excess = (value - linearEnd) / knee;
    return clamp(linearEnd + knee * Math.tanh(excess), lo, hi);
  }
  const span = safeNeutral - lo;
  if (span <= 1e-6) return lo;
  const linearEnd = safeNeutral - span * (1 - kneeRatio);
  if (value >= linearEnd) return value;
  const knee = Math.max(1e-6, span * kneeRatio);
  const excess = (linearEnd - value) / knee;
  return clamp(linearEnd - knee * Math.tanh(excess), lo, hi);
}

/**
 * Exact closed-form 2×2 singular values (max principal stretch, min principal thickness)
 * for local stretch+shear matrix `[[sx, k * sy], [0, sy]]` with `sx > 0, sy > 0`.
 */
function computeStretchShearSingularValues(
  sx: number,
  sy: number,
  shearTan: number
): { sigmaMax: number; sigmaMin: number } {
  const f = sx * sx + sy * sy * (1 + shearTan * shearTan);
  const d = Math.abs(sx * sy);
  const sPlus = Math.sqrt(Math.max(0, f + 2 * d));
  const sMinus = Math.sqrt(Math.max(0, f - 2 * d));
  return {
    sigmaMax: 0.5 * (sPlus + sMinus),
    sigmaMin: 0.5 * (sPlus - sMinus),
  };
}

/**
 * Enforces coupled anatomical bounds on `(sx, sy, shearTan)` so that:
 * 1. Axial stretch & cross-axis thickness stay inside `[minStretchX, maxStretchX]` & `[minThicknessY, maxThicknessY]`.
 * 2. Area determinant `sx * sy` stays inside `[minDeterminant, maxDeterminant]` (never collapses or bloats).
 * 3. Elongation aspect ratio `max(sx/sy, sy/sx)` never exceeds `maxAspectRatio` (never rubbery or paper-thin).
 * 4. Exact 2×2 singular values stay inside `[minPrincipalThickness, maxPrincipalStretch]` by attenuating
 *    excess shear whenever combined stretch + shear would over-thin or over-stretch along any diagonal.
 */
function clampAnatomicalScaleAndShear(
  rawSx: number,
  rawSy: number,
  rawShearTan: number,
  limits: DeformationClampLimits
): {
  sx: number;
  sy: number;
  shearTan: number;
  sigmaMax: number;
  sigmaMin: number;
  wasClamped: boolean;
} {
  let wasClamped = false;

  // 1. Soft-clamp individual axial stretch & thickness
  let sx = softClamp(rawSx, limits.minStretchX, limits.maxStretchX, 1);
  let sy = softClamp(rawSy, limits.minThicknessY, limits.maxThicknessY, 1);
  if (Math.abs(sx - rawSx) > 1e-4 || Math.abs(sy - rawSy) > 1e-4) {
    wasClamped = true;
  }

  // 2. Preserve silhouette area within [minDeterminant, maxDeterminant]
  const det = sx * sy;
  if (det < limits.minDeterminant || det > limits.maxDeterminant) {
    const targetDet = clamp(det, limits.minDeterminant, limits.maxDeterminant);
    const factor = Math.sqrt(targetDet / Math.max(1e-6, det));
    sx = clamp(sx * factor, limits.minStretchX, limits.maxStretchX);
    sy = clamp(sy * factor, limits.minThicknessY, limits.maxThicknessY);
    wasClamped = true;
  }

  // 3. Enforce max aspect ratio (prevents simultaneously too-long + too-thin silhouette)
  const ratio = sx / Math.max(1e-6, sy);
  const maxRatio = Math.max(1.05, limits.maxAspectRatio);
  const minRatio = 1 / maxRatio;
  if (ratio > maxRatio || ratio < minRatio) {
    const clampedRatio = clamp(ratio, minRatio, maxRatio);
    const geoMean = Math.sqrt(Math.max(1e-6, sx * sy));
    sx = clamp(geoMean * Math.sqrt(clampedRatio), limits.minStretchX, limits.maxStretchX);
    sy = clamp(geoMean / Math.sqrt(clampedRatio), limits.minThicknessY, limits.maxThicknessY);
    wasClamped = true;
  }

  // Ensure axes themselves stay within principal singular bounds before evaluating shear budget
  const clampedSxP = clamp(sx, limits.minPrincipalThickness, limits.maxPrincipalStretch);
  const clampedSyP = clamp(sy, limits.minPrincipalThickness, limits.maxPrincipalStretch);
  if (Math.abs(clampedSxP - sx) > 1e-4 || Math.abs(clampedSyP - sy) > 1e-4) {
    sx = clampedSxP;
    sy = clampedSyP;
    wasClamped = true;
  }

  // 4. Analytical 2×2 SVD shear ceiling:
  //    With fixed (sx, sy), det D = sx * sy = sigmaMax * sigmaMin.
  //    Guaranteeing sigmaMax <= maxPrincipalStretch AND sigmaMin >= minPrincipalThickness
  //    is equivalent to sigmaMax <= U = min(maxPrincipalStretch, D / minPrincipalThickness),
  //    which yields an exact analytical ceiling on shearTan^2:
  //      F = sx^2 + sy^2*(1 + k^2) <= U^2 + (D/U)^2
  const maxShearTanBase = Math.tan(Math.max(0, limits.maxShearRad));
  let shearTan = softClamp(rawShearTan, -maxShearTanBase, maxShearTanBase, 0);
  if (Math.abs(shearTan - rawShearTan) > 1e-4) {
    wasClamped = true;
  }

  const d = sx * sy;
  const maxAllowedSigma = Math.min(
    limits.maxPrincipalStretch,
    d / Math.max(1e-4, limits.minPrincipalThickness)
  );
  const axisMax = Math.max(sx, sy);

  if (maxAllowedSigma <= axisMax + 1e-6) {
    if (Math.abs(shearTan) > 1e-4) {
      shearTan = 0;
      wasClamped = true;
    }
  } else {
    const minCompanion = d / maxAllowedSigma;
    const maxFrobeniusSq = maxAllowedSigma * maxAllowedSigma + minCompanion * minCompanion;
    const availableShearSq = (maxFrobeniusSq - sx * sx - sy * sy) / Math.max(1e-6, sy * sy);
    const svdMaxShearTan = availableShearSq > 0 ? Math.sqrt(availableShearSq) : 0;
    if (Math.abs(shearTan) > svdMaxShearTan) {
      shearTan = Math.sign(shearTan) * svdMaxShearTan;
      wasClamped = true;
    }
  }

  const { sigmaMax, sigmaMin } = computeStretchShearSingularValues(sx, sy, shearTan);

  return {
    sx,
    sy,
    shearTan,
    sigmaMax,
    sigmaMin,
    wasClamped,
  };
}

export function formatSvgMatrix(m: Matrix2D): string {
  return `matrix(${m[0].toFixed(4)} ${m[1].toFixed(4)} ${m[2].toFixed(4)} ${m[3].toFixed(4)} ${m[4].toFixed(2)} ${m[5].toFixed(2)})`;
}

export function multiplyMatrix2D(m1: Matrix2D, m2: Matrix2D): Matrix2D {
  return [
    m1[0] * m2[0] + m1[2] * m2[1],
    m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3],
    m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
    m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
  ];
}

export function applyMatrix2D(m: Matrix2D, x: number, y: number): [number, number] {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}

const GLOBAL_SQUASH_LIMITS: DeformationClampLimits = {
  minStretchX: 0.85,
  maxStretchX: 1.17,
  minThicknessY: 0.85,
  maxThicknessY: 1.16,
  maxAspectRatio: 1.26,
  minDeterminant: 0.88,
  maxDeterminant: 1.14,
  maxPrincipalStretch: 1.21,
  minPrincipalThickness: 0.82,
  maxShearRad: (10.5 * Math.PI) / 180,
  minMuscleBulge: -0.14,
  maxMuscleBulge: 0.14,
  maxTendonPull: 0.14,
};

/**
 * Calculates a grounded foot-anchored global squash-and-stretch + kinetic shear matrix
 * `T(pivot) * SkewX(skewDeg) * S(scaleX, scaleY) * T(-pivot)` guarded by the same
 * anatomical aspect-ratio, determinant, and SVD shear-stretch clamps so whole-body motion
 * never stacks destructively with per-bone deformation.
 */
export function calculateGlobalSquashMatrix(
  pivotX: number,
  pivotY: number,
  scaleX: number,
  scaleY: number,
  skewXDeg = 0
): Matrix2D {
  const safePx = sanitizeFinite(pivotX, 0);
  const safePy = sanitizeFinite(pivotY, 0);
  const rawSx = sanitizeFinite(scaleX, 1);
  const rawSy = sanitizeFinite(scaleY, 1);
  const rawSkewRad = (sanitizeFinite(skewXDeg, 0) * Math.PI) / 180;
  const rawShearTan = Math.tan(clamp(rawSkewRad, -0.45, 0.45));

  const { sx, sy, shearTan } = clampAnatomicalScaleAndShear(
    rawSx,
    rawSy,
    rawShearTan,
    GLOBAL_SQUASH_LIMITS
  );

  // [1 k; 0 1] * [sx 0; 0 sy] = [sx, k*sy; 0, sy]
  const a = sx;
  const b = 0;
  const c = shearTan * sy;
  const d = sy;
  const tx = safePx - (a * safePx + c * safePy);
  const ty = safePy - (b * safePx + d * safePy);
  return [a, b, c, d, tx, ty];
}

/**
 * Core anatomical 2D skeletal mesh deformation matrix calculator shared by both
 * `MonsterRig` (WebGL2 / Canvas2D continuous LBS mesh) and `CharacterRig` (`ShinobiSprite`
 * articulated anatomical vector rig).
 *
 * Composes:
 *   M = T(worldOrigin) · R(restAngle + delta) · Shear(k) · Scale(effX, effY) · R(-restAngle) · T(-bindOrigin)
 *
 * Protected by multi-layer anatomical distortion clamps:
 * - Soft-knee per-zone axial stretch & cross-axis thickness bounds (never too thin or too long).
 * - Poisson volume coupling + silhouette area determinant floor/ceiling (never collapses/inverts).
 * - Aspect-ratio symmetry guard capping `max(effX / effY, effY / effX)`.
 * - Closed-form 2×2 SVD shear-stretch coupling guard capping diagonal principal stretch & thickness.
 * - Bounded mid-bone muscle-belly bulge & longitudinal tendon pull (zeroed at joints via `sin(π * t)`).
 */
export function calculateDeformationMatrix(
  input: DeformationMatrixInput
): DeformationMatrixResult {
  const {
    bindOriginX: rawBindX,
    bindOriginY: rawBindY,
    worldOriginX: rawWorldX,
    worldOriginY: rawWorldY,
    restAngleRad: rawRestAngle,
    deltaRad: rawDeltaRad,
    squashX = 1,
    squashY = 1,
    shearRad = 0,
    bendAngleRad = 0,
    volumeConservation = 0.88,
    anatomicalZone = 'core_spine',
    boneLength = 32,
    clampLimits,
  } = input;

  const bindOriginX = sanitizeFinite(rawBindX, 0);
  const bindOriginY = sanitizeFinite(rawBindY, 0);
  const worldOriginX = sanitizeFinite(rawWorldX, bindOriginX);
  const worldOriginY = sanitizeFinite(rawWorldY, bindOriginY);
  const restAngleRad = sanitizeFinite(rawRestAngle, 0);
  const deltaRad = sanitizeFinite(rawDeltaRad, 0);
  const safeBoneLength = Math.max(4, sanitizeFinite(boneLength, 32));

  const zone = ANATOMICAL_ZONE_PROFILES[anatomicalZone] ?? ANATOMICAL_ZONE_PROFILES.core_spine;
  const limits: DeformationClampLimits = clampLimits ? { ...zone, ...clampLimits } : zone;
  const volK = clamp(sanitizeFinite(volumeConservation, 0.88), 0, 1);

  // 1. Sanitize & soft-clamp requested axial stretch, then couple cross-axis thickness via Poisson ratio
  const reqStretchX = Math.max(0.1, sanitizeFinite(squashX, 1));
  const preStretchX = softClamp(reqStretchX, limits.minStretchX, limits.maxStretchX, 1);
  const poissonTargetY = Math.pow(preStretchX, -zone.poissonRatio);
  const reqThicknessY = Math.max(0.1, sanitizeFinite(squashY, 1));
  const rawCoupledY =
    Math.abs(reqThicknessY - 1) > 0.002
      ? reqThicknessY * (1 - volK * 0.45) + poissonTargetY * (volK * 0.45)
      : 1 + (poissonTargetY - 1) * volK;

  // 2. Apply coupled axial, thickness, determinant, aspect-ratio, and exact 2×2 SVD shear guards
  const reqShearRad = sanitizeFinite(shearRad, 0) * zone.shearCompliance;
  const safePreShearRad = clamp(reqShearRad, -0.55, 0.55);
  const rawShearTan = Math.tan(safePreShearRad);

  const clampedTransform = clampAnatomicalScaleAndShear(
    preStretchX,
    rawCoupledY,
    rawShearTan,
    limits
  );
  const effectiveStretchX = clampedTransform.sx;
  const effectiveStretchY = clampedTransform.sy;
  const shearTan = clampedTransform.shearTan;
  let wasClamped =
    clampedTransform.wasClamped ||
    Math.abs(preStretchX - reqStretchX) > 1e-4 ||
    Math.abs(safePreShearRad - reqShearRad) > 1e-4;

  // 3. Non-linear mid-bone muscle belly bulge & longitudinal tendon pull (anatomically bounded)
  //    - Compressing a bone (effX < 1) or bending a joint (|bendAngleRad| > 0) swells muscle belly (+)
  //    - Stretching a bone (effX > 1) pulls muscle fibers sleek and taut (-)
  const safeBendRad = clamp(sanitizeFinite(bendAngleRad, 0), -Math.PI * 0.65, Math.PI * 0.65);
  const compressionTerm = 1 / effectiveStretchX - 1;
  const flexionBulge = Math.min(0.22, Math.abs(safeBendRad) * 0.12);
  const rawBulge = (compressionTerm * 0.88 + flexionBulge * 0.62) * zone.bulgeGain;
  const muscleBulge = softClamp(rawBulge, limits.minMuscleBulge, limits.maxMuscleBulge, 0);

  const rawPull = ((effectiveStretchX - 1) * 1.1 + shearTan * 0.32) * zone.tendonGain;
  const tendonPull = softClamp(rawPull, -limits.maxTendonPull, limits.maxTendonPull, 0);

  if (Math.abs(muscleBulge - rawBulge) > 1e-4 || Math.abs(tendonPull - rawPull) > 1e-4) {
    wasClamped = true;
  }

  // 4. Exact 2D affine composition:
  //    B = R(worldAngle) * K(shearTan) * S(effectiveStretchX, effectiveStretchY)
  //    L = B * R(-restAngle)
  const cosR = Math.cos(restAngleRad);
  const sinR = Math.sin(restAngleRad);
  const worldAngleRad = restAngleRad + deltaRad;
  const cosW = Math.cos(worldAngleRad);
  const sinW = Math.sin(worldAngleRad);

  const b00 = cosW * effectiveStretchX;
  const b01 = (cosW * shearTan - sinW) * effectiveStretchY;
  const b10 = sinW * effectiveStretchX;
  const b11 = (sinW * shearTan + cosW) * effectiveStretchY;

  const a = b00 * cosR - b01 * sinR;
  const c = b00 * sinR + b01 * cosR;
  const b = b10 * cosR - b11 * sinR;
  const d = b10 * sinR + b11 * cosR;

  const tx = worldOriginX - (a * bindOriginX + c * bindOriginY);
  const ty = worldOriginY - (b * bindOriginX + d * bindOriginY);
  const matrix: Matrix2D = [a, b, c, d, tx, ty];

  return {
    matrix,
    effectiveStretchX,
    effectiveStretchY,
    shearTan,
    principalStretchMax: clampedTransform.sigmaMax,
    principalThicknessMin: clampedTransform.sigmaMin,
    wasClamped,
    muscleBulge,
    tendonPull,
    restAngleRad,
    worldAngleRad,
    cosR,
    sinR,
    cosW,
    sinW,
    bindOriginX,
    bindOriginY,
    worldOriginX,
    worldOriginY,
    boneLength: safeBoneLength,
    svgTransform: formatSvgMatrix(matrix),
  };
}

/**
 * Transforms a single bind-pose vertex `(bx, by)` through one bone's `DeformationMatrixResult`,
 * applying both the exact SVD-bounded affine deformation matrix AND clamped anatomical mid-segment
 * muscle-belly bulge + longitudinal tendon pull (zeroed at joint pivots via `sin(π * t)`).
 */
export function deformVertexByBoneMatrix(
  bx: number,
  by: number,
  deform: DeformationMatrixResult
): [number, number] {
  const m = deform.matrix;
  let x = m[0] * bx + m[2] * by + m[4];
  let y = m[1] * bx + m[3] * by + m[5];

  if (Math.abs(deform.muscleBulge) > 1e-4 || Math.abs(deform.tendonPull) > 1e-4) {
    const dx = bx - deform.bindOriginX;
    const dy = by - deform.bindOriginY;
    const along = dx * deform.cosR + dy * deform.sinR;
    const across = -dx * deform.sinR + dy * deform.cosR;
    const projT = clamp(along / deform.boneLength, 0, 1);

    // Strictly 0 at start joint (0) and tip joint (1), peaking smoothly at mid-muscle (0.5)
    const bellyEnv = Math.sin(projT * Math.PI);
    if (bellyEnv > 1e-4) {
      const lateralNorm = across / (deform.boneLength * 0.85);
      const radialFalloff = 1 / (1 + lateralNorm * lateralNorm);
      const env = bellyEnv * radialFalloff;

      // Per-vertex anatomical displacement clamp:
      // Prevents wide silhouette edges from over-bulging or pinching across the bone centerline
      const maxAcrossDisp = Math.min(Math.abs(across) * 0.20, deform.boneLength * 0.16);
      const maxAlongDisp = deform.boneLength * 0.06;
      const deltaAcross = clamp(across * deform.muscleBulge * env, -maxAcrossDisp, maxAcrossDisp);
      const deltaAlong = clamp(
        deform.tendonPull * deform.boneLength * 0.075 * env,
        -maxAlongDisp,
        maxAlongDisp
      );

      x += deltaAlong * deform.cosW - deltaAcross * deform.sinW;
      y += deltaAlong * deform.sinW + deltaAcross * deform.cosW;
    }
  }

  return [x, y];
}

/**
 * Multi-bone anatomical Linear Blend Skinning (LBS) using per-bone `DeformationMatrixResult`s
 * plus optional grounded global squash-and-stretch with height-weighted elastic easing
 * (keeping ground-contact paws/feet planted while upper anatomy pulls elastically within
 * safe anatomical bounds).
 */
export function deformVertexMultiBoneLBS(
  bx: number,
  by: number,
  b0: number,
  b1: number,
  b2: number,
  b3: number,
  w0: number,
  w1: number,
  w2: number,
  w3: number,
  boneDeforms: DeformationMatrixResult[],
  globalSquash?: {
    matrix: Matrix2D;
    floorY: number;
    bodyHeight: number;
    muscleBulgeX: number;
  }
): [number, number] {
  let x = 0;
  let y = 0;

  if (w0 > 0 && boneDeforms[b0]) {
    const [px, py] = deformVertexByBoneMatrix(bx, by, boneDeforms[b0]);
    x += w0 * px;
    y += w0 * py;
  }
  if (w1 > 0 && boneDeforms[b1]) {
    const [px, py] = deformVertexByBoneMatrix(bx, by, boneDeforms[b1]);
    x += w1 * px;
    y += w1 * py;
  }
  if (w2 > 0 && boneDeforms[b2]) {
    const [px, py] = deformVertexByBoneMatrix(bx, by, boneDeforms[b2]);
    x += w2 * px;
    y += w2 * py;
  }
  if (w3 > 0 && boneDeforms[b3]) {
    const [px, py] = deformVertexByBoneMatrix(bx, by, boneDeforms[b3]);
    x += w3 * px;
    y += w3 * py;
  }

  if (globalSquash) {
    const [gx, gy] = applyMatrix2D(globalSquash.matrix, x, y);
    // Parabolic mid-body belly bulge during whole-body squash/stretch:
    // 0 at floor contact (feet stay anchored), peaking around chest/hips — strictly bounded!
    const safeHeight = Math.max(40, sanitizeFinite(globalSquash.bodyHeight, 200));
    const hNorm = clamp((globalSquash.floorY - y) / safeHeight, 0, 1);
    const bodyBelly = Math.sin(hNorm * Math.PI);
    const pivotCenterX =
      Math.abs(1 - globalSquash.matrix[0]) > 1e-4
        ? (globalSquash.matrix[4] + globalSquash.matrix[2] * globalSquash.floorY) /
          (1 - globalSquash.matrix[0])
        : 200;
    const safeBulgeCoeff = clamp(sanitizeFinite(globalSquash.muscleBulgeX, 0), -0.14, 0.14);
    const maxExtraBulgePx = safeHeight * 0.085;
    const extraBulgeX = clamp(
      (gx - pivotCenterX) * safeBulgeCoeff * bodyBelly,
      -maxExtraBulgePx,
      maxExtraBulgePx
    );
    x = gx + extraBulgeX;
    y = gy;
  }

  return [x, y];
}

/**
 * Computes anatomically curved SVG contour control vertices for a limb segment
 * `(0, 0) -> (len, 0)` from its `DeformationMatrixResult`.
 * Replaces rigid straight-sided cutout trapezoids with elastic pulled muscle curves
 * strictly bounded so limbs never appear overly thin or bloated.
 */
export function deformLocalLimbContour(
  len: number,
  startHalfW: number,
  endHalfW: number,
  deform?: DeformationMatrixResult
): {
  midX: number;
  topMidY: number;
  botMidY: number;
  bellyBiasPx: number;
  tendonShiftX: number;
} {
  const avgHalfW = (startHalfW + endHalfW) * 0.5;
  const bulge = clamp(deform?.muscleBulge ?? 0, -0.18, 0.22);
  const pull = clamp(deform?.tendonPull ?? 0, -0.20, 0.20);
  const shear = clamp(deform?.shearTan ?? 0, -0.28, 0.28);

  // Anatomical mid-muscle belly swells outward when squashed/flexed and pulls inward when stretched
  const bellyScale = clamp(1 + bulge * 1.05, 0.84, 1.24);
  // Subtle asymmetric bicep/calf curvature driven by shear direction
  const shearAsym = clamp(shear * avgHalfW * 0.30, -1.9, 1.9);
  const tendonShiftX = clamp(pull * len * 0.095, -len * 0.11, len * 0.11);
  const midX = len * 0.48 + tendonShiftX;
  const topMidY = -(avgHalfW * bellyScale + shearAsym * 0.42);
  const botMidY = avgHalfW * bellyScale - shearAsym * 0.32;

  return {
    midX,
    topMidY,
    botMidY,
    bellyBiasPx: avgHalfW * (bellyScale - 1),
    tendonShiftX,
  };
}

/**
 * Minimal structural pose & pivot interfaces so `skeletalDeformationMatrix.ts` stays cleanly
 * decoupled from React components while driving `CharacterRig` (`ShinobiSprite`).
 */
export interface CharacterPivotInputs {
  hip: [number, number];
  spine: [number, number];
  neck: [number, number];
  farShoulder: [number, number];
  farElbow: [number, number];
  farHand: [number, number];
  nearShoulder: [number, number];
  nearElbow: [number, number];
  nearHand: [number, number];
  farHip: [number, number];
  farKnee: [number, number];
  nearHip: [number, number];
  nearKnee: [number, number];
}

export interface CharacterPoseInputs {
  hipX: number;
  hipY: number;
  torsoRot: number;
  torsoScaleX: number;
  torsoScaleY: number;
  bodyScaleX: number;
  bodyScaleY: number;
  bodySkewX: number;
  leadArmScaleX: number;
  leadArmScaleY: number;
  headRot: number;
  farUpperArmRot: number;
  farLowerArmRot: number;
  nearUpperArmRot: number;
  nearLowerArmRot: number;
  farLegRot: number;
  farShinRot: number;
  nearLegRot: number;
  nearShinRot: number;
}

export interface CharacterDeformationRig {
  /** Foot-anchored subtle outer ground-contact squash matrix (complementing per-bone deformation) */
  outerBodyMatrix: Matrix2D;
  outerBodySvgTransform: string;
  /** Per-bone anatomical `DeformationMatrixResult` instances computed via `calculateDeformationMatrix` */
  torso: DeformationMatrixResult;
  head: DeformationMatrixResult;
  leadUpperArm: DeformationMatrixResult;
  leadForearm: DeformationMatrixResult;
  rearUpperArm: DeformationMatrixResult;
  rearForearm: DeformationMatrixResult;
  leadThigh: DeformationMatrixResult;
  leadShin: DeformationMatrixResult;
  trailThigh: DeformationMatrixResult;
  trailShin: DeformationMatrixResult;
  /** Exact socket-chained attachment coordinates in local parent space (zero joint gaps) */
  sockets: {
    headInTorso: [number, number];
    leadElbowInTorso: [number, number];
    leadHandInTorso: [number, number];
    rearElbowInTorso: [number, number];
    rearHandInTorso: [number, number];
    leadKneeInHip: [number, number];
    leadFootInHip: [number, number];
    trailKneeInHip: [number, number];
    trailFootInHip: [number, number];
  };
  /** Exact world-oriented angles (deg) for rigid accessories/weapon/hand-cap locks */
  angles: {
    torsoDeg: number;
    headLocalDeg: number;
    leadUpperDeg: number;
    leadLowerDeg: number;
    rearUpperDeg: number;
    rearLowerDeg: number;
    leadLegDeg: number;
    leadShinDeg: number;
    trailLegDeg: number;
    trailShinDeg: number;
  };
  /** Continuous anatomical mesh vertices deformed by `calculateDeformationMatrix` (for debug & inspection) */
  skinMeshPolylines: string[];
}

const DEG2RAD = Math.PI / 180;

/**
 * Computes the complete anatomical skeletal deformation rig for `CharacterRig` (`ShinobiSprite`)
 * by invoking `calculateDeformationMatrix` across every articulated bone in the 10-joint hierarchy.
 *
 * Key properties:
 * - Distributes weapon-weight squash, stretch, kinetic shear, and joint-flexion muscle bulge
 *   anatomically across torso, arms, and legs instead of applying a single flat box scale.
 * - Preserves cranium readability via `neck_head` counter-compensation while stretching the torso/neck.
 * - Chains distal sockets (`elbow`, `hand`, `knee`, `foot`) with exact `applyMatrix2D` math so
 *   limbs stretch organically without ever detaching or distorting rigid weapons.
 */
export function buildCharacterDeformationRig(
  pivots: CharacterPivotInputs,
  pose: CharacterPoseInputs,
  calibrations?: Record<string, BoneCalibrationOverride>
): CharacterDeformationRig {
  const cal = (id: string) => calibrations?.[id];

  // Decompose global squash/stretch into per-bone anatomical deformation (~65%) +
  // grounded outer foot-anchored envelope (~35%) so total silhouette deformation stays faithful
  // while joints, muscles, and tendons visibly pull and bulge organically.
  const globalDeltaY = pose.bodyScaleY - 1; // negative on squash, positive on tall stretch
  const globalDeltaX = pose.bodyScaleX - 1; // positive on lunge stretch / wide squash
  const globalSkewRad = pose.bodySkewX * DEG2RAD;

  // Outer foot-anchored (104, 224) envelope keeps planted feet grounded cleanly
  const outerScaleY = clamp(1 + globalDeltaY * 0.42, 0.86, 1.14);
  const outerScaleX = clamp(1 + globalDeltaX * 0.38, 0.88, 1.16);
  const outerSkewDeg = pose.bodySkewX * 0.45;
  const outerBodyMatrix = calculateGlobalSquashMatrix(104, 224, outerScaleX, outerScaleY, outerSkewDeg);

  // --- 1. TORSO (spine -> neck axis) ---
  const torsoOx = pivots.spine[0] + (cal('torso')?.socketX ?? 0);
  const torsoOy = pivots.spine[1] + (cal('torso')?.socketY ?? 0);
  const torsoDeg = pose.torsoRot + (cal('torso')?.restAngle ?? 0);
  const neckRelX = pivots.neck[0] - pivots.spine[0] + (cal('head')?.socketX ?? 0);
  const neckRelY = pivots.neck[1] - pivots.spine[1] + (cal('head')?.socketY ?? 0);
  const torsoRestLen = Math.max(24, Math.hypot(neckRelX, neckRelY));
  const torsoRestAngle = Math.atan2(neckRelY, neckRelX); // ~ -PI/2 (upward)

  // Along spine axis (vertical): absorbs torsoScaleY + remaining vertical squash/stretch
  const torsoAlongStretch = clamp(pose.torsoScaleY * (1 + globalDeltaY * 0.48), 0.80, 1.24);
  const torsoAcrossStretch = clamp(pose.torsoScaleX * (1 + globalDeltaX * 0.35), 0.82, 1.25);
  const torso = calculateDeformationMatrix({
    bindOriginX: 0,
    bindOriginY: 0,
    worldOriginX: torsoOx,
    worldOriginY: torsoOy,
    restAngleRad: torsoRestAngle,
    deltaRad: torsoDeg * DEG2RAD,
    squashX: torsoAlongStretch,
    squashY: torsoAcrossStretch,
    shearRad: globalSkewRad * 0.55,
    bendAngleRad: torsoDeg * DEG2RAD,
    volumeConservation: 0.86,
    anatomicalZone: 'core_spine',
    boneLength: torsoRestLen,
  });

  // --- 2. HEAD (neck_head zone counter-compensates extreme squash so anime face stays crisp) ---
  const headLocalDeg = pose.headRot + (cal('head')?.restAngle ?? 0);
  const head = calculateDeformationMatrix({
    bindOriginX: 0,
    bindOriginY: 0,
    worldOriginX: neckRelX,
    worldOriginY: neckRelY,
    restAngleRad: -Math.PI * 0.5,
    deltaRad: headLocalDeg * DEG2RAD,
    squashX: 1 - globalDeltaY * 0.22,
    squashY: 1 - globalDeltaX * 0.16,
    shearRad: -globalSkewRad * 0.22,
    bendAngleRad: headLocalDeg * DEG2RAD * 0.4,
    volumeConservation: 0.6,
    anatomicalZone: 'neck_head',
    boneLength: 48,
  });

  // --- 3. LEAD ARM (farShoulder -> farElbow -> farHand) ---
  const leadShX = pivots.farShoulder[0] - pivots.spine[0] + (cal('armNear')?.socketX ?? 0);
  const leadShY = pivots.farShoulder[1] - pivots.spine[1] + (cal('armNear')?.socketY ?? 0);
  const leadUpperDeg = pose.farUpperArmRot + (cal('armNear')?.restAngle ?? 0);
  const leadElDx = pivots.farElbow[0] - pivots.farShoulder[0];
  const leadElDy = pivots.farElbow[1] - pivots.farShoulder[1];
  const leadUpperLen = Math.max(12, Math.hypot(leadElDx, leadElDy));
  const leadUpperRestAngle = Math.atan2(leadElDy, leadElDx);

  const armStretchDrive = pose.leadArmScaleX - 1;
  const leadUpperArm = calculateDeformationMatrix({
    bindOriginX: 0,
    bindOriginY: 0,
    worldOriginX: leadShX,
    worldOriginY: leadShY,
    restAngleRad: leadUpperRestAngle,
    deltaRad: leadUpperDeg * DEG2RAD,
    squashX: 1 + armStretchDrive * 0.62 + globalDeltaX * 0.18,
    squashY: pose.leadArmScaleY,
    shearRad: globalSkewRad * 0.45 + armStretchDrive * 0.42,
    bendAngleRad: pose.farLowerArmRot * DEG2RAD,
    volumeConservation: 0.92,
    anatomicalZone: 'limb_upper',
    boneLength: leadUpperLen,
  });

  // Exact deformed elbow socket in torso local space -> zero gap!
  const leadElbowInTorso = applyMatrix2D(leadUpperArm.matrix, leadElDx, leadElDy);

  const leadHaDx = pivots.farHand[0] - pivots.farElbow[0];
  const leadHaDy = pivots.farHand[1] - pivots.farElbow[1];
  const leadForeLen = Math.max(12, Math.hypot(leadHaDx, leadHaDy));
  const leadForeRestAngle = Math.atan2(leadHaDy, leadHaDx);
  const leadLowerDeg = leadUpperDeg + pose.farLowerArmRot;

  const leadForearm = calculateDeformationMatrix({
    bindOriginX: 0,
    bindOriginY: 0,
    worldOriginX: leadElbowInTorso[0],
    worldOriginY: leadElbowInTorso[1],
    restAngleRad: leadForeRestAngle,
    deltaRad: leadLowerDeg * DEG2RAD,
    squashX: 1 + armStretchDrive * 0.78 + globalDeltaX * 0.15,
    squashY: 1 / Math.sqrt(Math.max(0.75, 1 + armStretchDrive * 0.78)),
    shearRad: globalSkewRad * 0.35 + armStretchDrive * 0.55,
    bendAngleRad: pose.farLowerArmRot * DEG2RAD * 0.7,
    volumeConservation: 0.88,
    anatomicalZone: 'limb_lower',
    boneLength: leadForeLen,
  });

  // Exact deformed wrist socket in torso local space for weapon & hand grip lock
  const leadHandInTorso = applyMatrix2D(leadForearm.matrix, leadHaDx, leadHaDy);

  // --- 4. REAR ARM (nearShoulder -> nearElbow -> nearHand) ---
  const rearShX = pivots.nearShoulder[0] - pivots.spine[0] + (cal('armFar')?.socketX ?? 0);
  const rearShY = pivots.nearShoulder[1] - pivots.spine[1] + (cal('armFar')?.socketY ?? 0);
  const rearUpperDeg = pose.nearUpperArmRot + (cal('armFar')?.restAngle ?? 0);
  const rearElDx = pivots.nearElbow[0] - pivots.nearShoulder[0];
  const rearElDy = pivots.nearElbow[1] - pivots.nearShoulder[1];
  const rearUpperLen = Math.max(12, Math.hypot(rearElDx, rearElDy));
  const rearUpperRestAngle = Math.atan2(rearElDy, rearElDx);

  const rearUpperArm = calculateDeformationMatrix({
    bindOriginX: 0,
    bindOriginY: 0,
    worldOriginX: rearShX,
    worldOriginY: rearShY,
    restAngleRad: rearUpperRestAngle,
    deltaRad: rearUpperDeg * DEG2RAD,
    squashX: 1 + armStretchDrive * 0.25 + globalDeltaX * 0.14,
    squashY: 1,
    shearRad: -globalSkewRad * 0.28,
    bendAngleRad: pose.nearLowerArmRot * DEG2RAD,
    volumeConservation: 0.9,
    anatomicalZone: 'limb_upper',
    boneLength: rearUpperLen,
  });

  const rearElbowInTorso = applyMatrix2D(rearUpperArm.matrix, rearElDx, rearElDy);

  const rearHaDx = pivots.nearHand[0] - pivots.nearElbow[0];
  const rearHaDy = pivots.nearHand[1] - pivots.nearElbow[1];
  const rearForeLen = Math.max(12, Math.hypot(rearHaDx, rearHaDy));
  const rearForeRestAngle = Math.atan2(rearHaDy, rearHaDx);
  const rearLowerDeg = rearUpperDeg + pose.nearLowerArmRot;

  const rearForearm = calculateDeformationMatrix({
    bindOriginX: 0,
    bindOriginY: 0,
    worldOriginX: rearElbowInTorso[0],
    worldOriginY: rearElbowInTorso[1],
    restAngleRad: rearForeRestAngle,
    deltaRad: rearLowerDeg * DEG2RAD,
    squashX: 1 + armStretchDrive * 0.22 + globalDeltaX * 0.12,
    squashY: 1,
    shearRad: -globalSkewRad * 0.22,
    bendAngleRad: pose.nearLowerArmRot * DEG2RAD * 0.65,
    volumeConservation: 0.85,
    anatomicalZone: 'limb_lower',
    boneLength: rearForeLen,
  });

  const rearHandInTorso = applyMatrix2D(rearForearm.matrix, rearHaDx, rearHaDy);

  // --- 5. LEAD LEG (nearHip -> nearKnee -> lead foot [146, 224]) ---
  const leadHipX = pivots.nearHip[0] + (cal('legRight')?.socketX ?? 0);
  const leadHipY = pivots.nearHip[1] + (cal('legRight')?.socketY ?? 0);
  const leadLegDeg = pose.nearLegRot + (cal('legRight')?.restAngle ?? 0);
  const leadKnDx = pivots.nearKnee[0] - pivots.nearHip[0];
  const leadKnDy = pivots.nearKnee[1] - pivots.nearHip[1];
  const leadThighLen = Math.max(16, Math.hypot(leadKnDx, leadKnDy));
  const leadThighRestAngle = Math.atan2(leadKnDy, leadKnDx);

  // Minimal crouch knee-bend micro-compliance (strict rigid-body anti-stretch)
  const crouchComp = clamp(pose.hipY * 0.0015, -0.02, 0.02);
  const leadThigh = calculateDeformationMatrix({
    bindOriginX: 0,
    bindOriginY: 0,
    worldOriginX: leadHipX,
    worldOriginY: leadHipY,
    restAngleRad: leadThighRestAngle,
    deltaRad: leadLegDeg * DEG2RAD,
    squashX: 1 - crouchComp * 0.5,
    squashY: 1,
    shearRad: 0,
    bendAngleRad: pose.nearShinRot * DEG2RAD * 0.2,
    volumeConservation: 0.98,
    anatomicalZone: 'limb_upper',
    boneLength: leadThighLen,
  });

  const leadKneeInHip = applyMatrix2D(leadThigh.matrix, leadKnDx, leadKnDy);

  const leadFtDx = RAGDOLL_FOOT_ANCHORS.leadFootX - pivots.nearKnee[0];
  const leadFtDy = RAGDOLL_FOOT_ANCHORS.floorY - pivots.nearKnee[1];
  const leadShinLen = Math.max(16, Math.hypot(leadFtDx, leadFtDy));
  const leadShinRestAngle = Math.atan2(leadFtDy, leadFtDx);
  const leadShinDeg = leadLegDeg + pose.nearShinRot;

  const leadShin = calculateDeformationMatrix({
    bindOriginX: 0,
    bindOriginY: 0,
    worldOriginX: leadKneeInHip[0],
    worldOriginY: leadKneeInHip[1],
    restAngleRad: leadShinRestAngle,
    deltaRad: leadShinDeg * DEG2RAD,
    squashX: 1,
    squashY: 1,
    shearRad: 0,
    bendAngleRad: pose.nearShinRot * DEG2RAD * 0.15,
    volumeConservation: 0.98,
    anatomicalZone: 'limb_lower',
    boneLength: leadShinLen,
  });

  const leadFootInHip = applyMatrix2D(leadShin.matrix, leadFtDx, leadFtDy);

  // --- 6. TRAILING LEG (farHip -> farKnee -> upright rear foot) ---
  const trailHipX = pivots.farHip[0] + (cal('legLeft')?.socketX ?? 0);
  const trailHipY = pivots.farHip[1] + (cal('legLeft')?.socketY ?? 0);
  const trailLegDeg = pose.farLegRot + (cal('legLeft')?.restAngle ?? 0);
  const trailKnDx = pivots.farKnee[0] - pivots.farHip[0];
  const trailKnDy = pivots.farKnee[1] - pivots.farHip[1];
  const trailThighLen = Math.max(16, Math.hypot(trailKnDx, trailKnDy));
  const trailThighRestAngle = Math.atan2(trailKnDy, trailKnDx);

  const trailThigh = calculateDeformationMatrix({
    bindOriginX: 0,
    bindOriginY: 0,
    worldOriginX: trailHipX,
    worldOriginY: trailHipY,
    restAngleRad: trailThighRestAngle,
    deltaRad: trailLegDeg * DEG2RAD,
    squashX: 1 - crouchComp * 0.4,
    squashY: 1,
    shearRad: 0,
    bendAngleRad: pose.farShinRot * DEG2RAD * 0.2,
    volumeConservation: 0.98,
    anatomicalZone: 'limb_upper',
    boneLength: trailThighLen,
  });

  const trailKneeInHip = applyMatrix2D(trailThigh.matrix, trailKnDx, trailKnDy);

  const trailFtDx = RAGDOLL_FOOT_ANCHORS.rearFootX - pivots.farKnee[0];
  const trailFtDy = RAGDOLL_FOOT_ANCHORS.floorY - pivots.farKnee[1];
  const trailShinLen = Math.max(16, Math.hypot(trailFtDx, trailFtDy));
  const trailShinRestAngle = Math.atan2(trailFtDy, trailFtDx);
  const trailShinDeg = trailLegDeg + pose.farShinRot;

  const trailShin = calculateDeformationMatrix({
    bindOriginX: 0,
    bindOriginY: 0,
    worldOriginX: trailKneeInHip[0],
    worldOriginY: trailKneeInHip[1],
    restAngleRad: trailShinRestAngle,
    deltaRad: trailShinDeg * DEG2RAD,
    squashX: 1 - crouchComp * 0.28 + globalDeltaX * 0.16,
    squashY: 1,
    shearRad: globalSkewRad * 0.26,
    bendAngleRad: pose.farShinRot * DEG2RAD * 0.6,
    volumeConservation: 0.85,
    anatomicalZone: 'limb_lower',
    boneLength: trailShinLen,
  });

  const trailFootInHip = applyMatrix2D(trailShin.matrix, trailFtDx, trailFtDy);

  // Build compact anatomical mesh contour debug ribbons deformed via `deformVertexByBoneMatrix`
  const buildBoneRibbon = (
    deform: DeformationMatrixResult,
    parentMat: Matrix2D,
    halfW: number
  ): string => {
    const steps = 4;
    const upperPts: [number, number][] = [];
    const lowerPts: [number, number][] = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const along = t * deform.boneLength;
      const w = halfW * (1 - 0.18 * t);
      const bxTop = deform.bindOriginX + along * deform.cosR - w * deform.sinR;
      const byTop = deform.bindOriginY + along * deform.sinR + w * deform.cosR;
      const bxBot = deform.bindOriginX + along * deform.cosR + w * deform.sinR;
      const byBot = deform.bindOriginY + along * deform.sinR - w * deform.cosR;
      const [dxTop, dyTop] = deformVertexByBoneMatrix(bxTop, byTop, deform);
      const [dxBot, dyBot] = deformVertexByBoneMatrix(bxBot, byBot, deform);
      upperPts.push(applyMatrix2D(parentMat, dxTop, dyTop));
      lowerPts.push(applyMatrix2D(parentMat, dxBot, dyBot));
    }
    const pts = [...upperPts, ...lowerPts.reverse()];
    return (
      'M' +
      pts.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join('L') +
      'Z'
    );
  };

  const hipShiftMat: Matrix2D = [1, 0, 0, 1, pose.hipX, pose.hipY];
  const worldHipMat = multiplyMatrix2D(outerBodyMatrix, hipShiftMat);
  const worldTorsoMat = multiplyMatrix2D(worldHipMat, torso.matrix);

  const skinMeshPolylines = [
    buildBoneRibbon(torso, worldHipMat, 18),
    buildBoneRibbon(leadUpperArm, worldTorsoMat, 7),
    buildBoneRibbon(leadForearm, worldTorsoMat, 6),
    buildBoneRibbon(rearUpperArm, worldTorsoMat, 7),
    buildBoneRibbon(rearForearm, worldTorsoMat, 6),
    buildBoneRibbon(leadThigh, worldHipMat, 9.5),
    buildBoneRibbon(leadShin, worldHipMat, 7),
    buildBoneRibbon(trailThigh, worldHipMat, 9.5),
    buildBoneRibbon(trailShin, worldHipMat, 7),
  ];

  return {
    outerBodyMatrix,
    outerBodySvgTransform: formatSvgMatrix(outerBodyMatrix),
    torso,
    head,
    leadUpperArm,
    leadForearm,
    rearUpperArm,
    rearForearm,
    leadThigh,
    leadShin,
    trailThigh,
    trailShin,
    sockets: {
      headInTorso: [neckRelX, neckRelY],
      leadElbowInTorso,
      leadHandInTorso,
      rearElbowInTorso,
      rearHandInTorso,
      leadKneeInHip,
      leadFootInHip,
      trailKneeInHip,
      trailFootInHip,
    },
    angles: {
      torsoDeg,
      headLocalDeg,
      leadUpperDeg,
      leadLowerDeg,
      rearUpperDeg,
      rearLowerDeg,
      leadLegDeg,
      leadShinDeg,
      trailLegDeg,
      trailShinDeg,
    },
    skinMeshPolylines,
  };
}
