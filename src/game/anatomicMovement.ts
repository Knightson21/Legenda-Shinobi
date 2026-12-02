import type {
  ModularAnimClip,
  ModularBoneDef,
  ModularRigAnimationSample,
  ModularRigBlueprint,
  ModularRigSubjectId,
  MonsterLocomotionArchetype,
  RigPoseAngles,
} from './modularRigSystem';

export interface Vec2 {
  x: number;
  y: number;
}

export interface CubicBezierArc {
  /** Start point relative to limb's rest end-effector (stage px) */
  p0: Vec2;
  /** First control point (windup / lift curvature) */
  p1: Vec2;
  /** Second control point (strike apex / sweep arc) */
  p2: Vec2;
  /** End point (follow-through / return) */
  p3: Vec2;
}

export interface EllipticalArcParams {
  /** Horizontal half-radius of the motion ellipse (stage px) */
  rx: number;
  /** Vertical half-radius of the motion ellipse (stage px) */
  ry: number;
  /** Center offset from rest end-effector */
  offsetX: number;
  offsetY: number;
  /** Rotation of the ellipse axes (degrees) */
  tiltDeg: number;
  /** Angular frequency multiplier (slightly irrational per limb to break symmetry) */
  freqScale: number;
  /** Independent limb phase offset (radians) */
  phaseOffset: number;
  /** 0 = pure ellipse, >0 = figure-8 / Lissajous secondary harmonic */
  figure8Mix: number;
}

export type MonsterLimbRole =
  | 'armNear'
  | 'armFar'
  | 'legNear'
  | 'legFar'
  | 'wingNear'
  | 'wingFar';

export interface LimbArcProfile {
  /** Idle independent elliptical / figure-8 motion arc */
  idleArc: EllipticalArcParams;
  /** 0..1: how strongly the foot/paw anchors to the ground line during idle breathing */
  idleGroundLock: number;
  /** Multi-phase Cubic Bézier windup -> slash -> settle arc for attack */
  attackWindupArc: CubicBezierArc;
  attackStrikeArc: CubicBezierArc;
  attackRecoveryArc: CubicBezierArc;
  /** Independent phase lead/lag (in cycles) so arms & legs don't peak at the same millisecond */
  attackPhaseLag: number;
  /** Dynamic forearm/shin whip overlap (degrees) added during peak arc velocity */
  distalWhipGain: number;
  /** Anticipation coil displacement relative to rest end-effector */
  anticipationOffset: Vec2;
  /** Walk/Run stride ellipse parameters */
  strideRx: number;
  strideLiftY: number;
  stridePhaseOffset: number;
  /** Preferred anatomical bend direction when limb is nearly straight at rest (+1 or -1) */
  defaultBendSign: 1 | -1;
}

export interface ArchetypeAnatomicProfile {
  armNear: LimbArcProfile;
  armFar: LimbArcProfile;
  legNear: LimbArcProfile;
  legFar: LimbArcProfile;
  wingNear?: LimbArcProfile;
  wingFar?: LimbArcProfile;
  /** Attack cycle speed multiplier (cycles per second) */
  attackRate: number;
  /** Base idle frequency (radians per second) */
  idleRate: number;
}

export interface SolvedLimbArcPoint {
  role: MonsterLimbRole;
  proximalId: string;
  distalId: string | null;
  shoulderX: number;
  shoulderY: number;
  targetX: number;
  targetY: number;
  restEndX: number;
  restEndY: number;
  proximalDeltaDeg: number;
  distalDeltaDeg: number;
}

interface LimbChainSpec {
  role: MonsterLimbRole;
  proximal: ModularBoneDef;
  distal: ModularBoneDef | null;
  /** Distance from proximal pivot to distal pivot (or proximal tip if 1-segment) */
  l1: number;
  /** Angle of upper segment in proximal bone local frame (radians) */
  phi1: number;
  /** Distance from distal pivot to end-effector tip (0 if 1-segment) */
  l2: number;
  /** Rest angle of lower segment in proximal bone local frame (radians) */
  phi2: number;
  /** Natural anatomical bend sign at rest (+1 or -1) */
  bendSign: 1 | -1;
  /** World-space end-effector position in neutral rest pose */
  restEndX: number;
  restEndY: number;
}

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function wrapDeg(deg: number): number {
  let d = ((deg + 180) % 360 + 360) % 360 - 180;
  if (d < -180) d += 360;
  return d;
}

function wrapRad(rad: number): number {
  let r = ((rad + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  if (r < -Math.PI) r += Math.PI * 2;
  return r;
}

/**
 * Softly clamps a solved joint delta angle into anatomical `[min, max]` limits using
 * hyperbolic tangent falloff near the boundary so limbs never snap abruptly.
 */
function softClampAngle(angle: number, min: number, max: number): number {
  const margin = Math.max(4, (max - min) * 0.14);
  const softMin = min + margin;
  const softMax = max - margin;
  if (angle > softMax) {
    return softMax + margin * Math.tanh((angle - softMax) / margin);
  }
  if (angle < softMin) {
    return softMin - margin * Math.tanh((softMin - angle) / margin);
  }
  return angle;
}

/**
 * Evaluates a point on a Cubic Bézier motion arc at parameter `u ∈ [0, 1]`.
 */
export function sampleCubicBezierArc(arc: CubicBezierArc, uRaw: number): Vec2 {
  const u = clamp(uRaw, 0, 1);
  const inv = 1 - u;
  const inv2 = inv * inv;
  const inv3 = inv2 * inv;
  const u2 = u * u;
  const u3 = u2 * u;
  return {
    x: inv3 * arc.p0.x + 3 * inv2 * u * arc.p1.x + 3 * inv * u2 * arc.p2.x + u3 * arc.p3.x,
    y: inv3 * arc.p0.y + 3 * inv2 * u * arc.p1.y + 3 * inv * u2 * arc.p2.y + u3 * arc.p3.y,
  };
}

/**
 * Evaluates a smooth elliptical / figure-8 Lissajous breathing arc at `phase` (radians).
 */
export function sampleEllipticalArc(params: EllipticalArcParams, phase: number): Vec2 {
  const p = phase * params.freqScale + params.phaseOffset;
  const localX = Math.cos(p) * params.rx;
  const localY =
    (Math.sin(p) * (1 - params.figure8Mix) + Math.sin(p * 2) * params.figure8Mix * 0.85) *
    params.ry;

  const tilt = params.tiltDeg * DEG2RAD;
  const cos = Math.cos(tilt);
  const sin = Math.sin(tilt);

  return {
    x: params.offsetX + localX * cos - localY * sin,
    y: params.offsetY + localX * sin + localY * cos,
  };
}

/**
 * Smooth cubic-hermite ease-in-out for organic acceleration & deceleration along arcs.
 */
function easeInOutCubic(t: number): number {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/**
 * Explosive snap-out ease for claw/fang strike arcs (fast acceleration into impact apex).
 */
function easeOutQuint(t: number): number {
  const x = clamp(t, 0, 1);
  return 1 - Math.pow(1 - x, 5);
}

/**
 * Samples a continuous 3-stage attack Bézier arc (Windup -> Explosive Slash -> Follow-through Return)
 * returning both spatial offset `(x, y)` and signed normalized tangential velocity `velNorm`
 * for authentic distal elbow/wrist follow-through overlap.
 */
function sampleThreeStageAttackArc(
  profile: LimbArcProfile,
  cycleRaw: number
): { offset: Vec2; velNorm: number } {
  const c = (((cycleRaw - profile.attackPhaseLag) % 1) + 1) % 1;

  // Stage 1 (0.00 .. 0.30): Coiled Windup Arc (draws smoothly up & back)
  if (c < 0.3) {
    const u = easeInOutCubic(c / 0.3);
    return {
      offset: sampleCubicBezierArc(profile.attackWindupArc, u),
      velNorm: -Math.sin((c / 0.3) * Math.PI) * 0.65,
    };
  }

  // Stage 2 (0.30 .. 0.56): Explosive Strike Slash Arc (wide forward sweeping crescent)
  if (c < 0.56) {
    const p = (c - 0.3) / 0.26;
    const u = easeOutQuint(p);
    // Peak whip acceleration right across the middle of the strike arc
    const whipPulse = Math.sin(p * Math.PI);
    return {
      offset: sampleCubicBezierArc(profile.attackStrikeArc, u),
      velNorm: whipPulse * 1.25,
    };
  }

  // Stage 3 (0.56 .. 1.00): Decelerated Follow-Through & Return Arc back to rest
  const p = (c - 0.56) / 0.44;
  const u = easeInOutCubic(p);
  return {
    offset: sampleCubicBezierArc(profile.attackRecoveryArc, u),
    velNorm: (1 - p) * 0.35 * Math.cos(p * Math.PI * 0.5),
  };
}

/**
 * Samples a biomechanical walk/run stride loop:
 * - Stance phase (0..0.55): foot glides rearward along the ground plane pushing weight forward
 * - Swing phase (0.55..1.0): foot lifts cleanly along a smooth parabolic clearance arc
 */
function sampleStrideArc(
  profile: LimbArcProfile,
  cycleRaw: number,
  ampScale: number
): Vec2 {
  const c = (((cycleRaw + profile.stridePhaseOffset) % 1) + 1) % 1;
  const rx = profile.strideRx * ampScale;
  const liftY = profile.strideLiftY * ampScale;

  if (c < 0.55) {
    // Grounded stance push (front -> back along flat ground line)
    const p = c / 0.55;
    return {
      x: -rx + 2 * rx * p,
      y: Math.sin(p * Math.PI) * 1.6 * ampScale,
    };
  }

  // Airborne swing recovery arc (back -> front with smooth parabolic lift)
  const p = (c - 0.55) / 0.45;
  const u = easeInOutCubic(p);
  return {
    x: rx - 2 * rx * u,
    y: -Math.sin(p * Math.PI) * liftY,
  };
}

/**
 * Analytical 2-Bone Planar Inverse Kinematics Solver.
 * Solves exact proximal (`shoulder/hip`) and distal (`elbow/knee`) delta angles in degrees
 * so the end-effector tracks `(targetX, targetY)` along any smooth spatial arc with zero
 * jitter, singularity popping, or rest-pose drift.
 */
export function solveTwoBoneIK(
  shoulderX: number,
  shoulderY: number,
  targetX: number,
  targetY: number,
  torsoWorldAngle: number,
  chain: LimbChainSpec
): { proximalDelta: number; distalDelta: number } {
  const dx = targetX - shoulderX;
  const dy = targetY - shoulderY;
  const alpha = Math.atan2(dy, dx);

  // 1-Segment limb fallback (e.g. raptor forelimbs or leviathan fins)
  if (!chain.distal || chain.l2 <= 0.5) {
    const desiredPWorldDeg = (alpha - chain.phi1) * RAD2DEG;
    const rawDeltaP = wrapDeg(desiredPWorldDeg - (torsoWorldAngle + chain.proximal.restAngle));
    return {
      proximalDelta: softClampAngle(rawDeltaP, chain.proximal.minAngle, chain.proximal.maxAngle),
      distalDelta: 0,
    };
  }

  const l1 = chain.l1;
  const l2 = chain.l2;
  const minDist = Math.abs(l1 - l2) + 2.2;
  const maxDist = (l1 + l2) * 0.985;
  const dist = clamp(Math.hypot(dx, dy), minDist, maxDist);

  // Law of cosines for shoulder interior angle (beta) & elbow/knee exterior flexion (bend)
  const cosBeta = clamp((l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist), -1, 1);
  const beta = Math.acos(cosBeta);

  const cosGamma = clamp((l1 * l1 + l2 * l2 - dist * dist) / (2 * l1 * l2), -1, 1);
  const interiorBend = Math.PI - Math.acos(cosGamma);

  const theta1 = alpha - chain.bendSign * beta;
  const theta2 = theta1 + chain.bendSign * interiorBend;

  const desiredPWorldDeg = (theta1 - chain.phi1) * RAD2DEG;
  const rawDeltaP = wrapDeg(desiredPWorldDeg - (torsoWorldAngle + chain.proximal.restAngle));
  const rawDeltaD = wrapDeg((theta2 - chain.phi2) * RAD2DEG - desiredPWorldDeg);

  return {
    proximalDelta: softClampAngle(rawDeltaP, chain.proximal.minAngle, chain.proximal.maxAngle),
    distalDelta: softClampAngle(rawDeltaD, chain.distal.minAngle, chain.distal.maxAngle),
  };
}

/**
 * =========================================================================
 * BIOMECHANICAL ARC PROFILES PER MONSTER LOCOMOTION ARCHETYPE
 * Every monster faces LEFT toward the Shinobi (-X = forward toward target,
 * +X = backward, -Y = upward, +Y = downward toward floor).
 * =========================================================================
 */
const ARCHETYPE_ANATOMIC_PROFILES: Record<
  Exclude<MonsterLocomotionArchetype, 'shinobi'>,
  ArchetypeAnatomicProfile
> = {
  /**
   * HEAVY BRUISER (Kaki Biru — Muscular Bear Boss)
   * - Idle: Massive heavy claw pendulum arcs with slight irrational phase desync;
   *   hind legs firmly floor-locked so knees absorb the heavy breathing heave.
   * - Attack: Wide overhead-to-ground bear maul crescent arc on `armNear`, opposing
   *   balance sweep on `armFar`, braced lunge step on `legNear`.
   */
  heavy_bruiser: {
    idleRate: 2.05,
    attackRate: 1.48,
    armNear: {
      idleArc: {
        rx: 7.5,
        ry: 5.2,
        offsetX: -1.5,
        offsetY: 1.5,
        tiltDeg: 18,
        freqScale: 1.0,
        phaseOffset: -0.65,
        figure8Mix: 0.28,
      },
      idleGroundLock: 0.12,
      attackWindupArc: {
        p0: { x: 0, y: 0 },
        p1: { x: 18, y: -14 },
        p2: { x: 26, y: -38 },
        p3: { x: 16, y: -44 },
      },
      attackStrikeArc: {
        p0: { x: 16, y: -44 },
        p1: { x: -24, y: -48 },
        p2: { x: -46, y: -8 },
        p3: { x: -34, y: 20 },
      },
      attackRecoveryArc: {
        p0: { x: -34, y: 20 },
        p1: { x: -22, y: 24 },
        p2: { x: -6, y: 8 },
        p3: { x: 0, y: 0 },
      },
      attackPhaseLag: 0.0,
      distalWhipGain: 15,
      anticipationOffset: { x: 20, y: -24 },
      strideRx: 18,
      strideLiftY: 14,
      stridePhaseOffset: 0.0,
      defaultBendSign: -1,
    },
    armFar: {
      idleArc: {
        rx: 6.0,
        ry: 4.5,
        offsetX: 1.0,
        offsetY: 1.2,
        tiltDeg: -14,
        freqScale: 0.87,
        phaseOffset: 1.45,
        figure8Mix: 0.22,
      },
      idleGroundLock: 0.16,
      attackWindupArc: {
        p0: { x: 0, y: 0 },
        p1: { x: -10, y: -6 },
        p2: { x: -16, y: -2 },
        p3: { x: -12, y: 6 },
      },
      attackStrikeArc: {
        p0: { x: -12, y: 6 },
        p1: { x: 6, y: 12 },
        p2: { x: 24, y: -10 },
        p3: { x: 22, y: -22 },
      },
      attackRecoveryArc: {
        p0: { x: 22, y: -22 },
        p1: { x: 16, y: -12 },
        p2: { x: 6, y: -2 },
        p3: { x: 0, y: 0 },
      },
      attackPhaseLag: 0.05,
      distalWhipGain: 10,
      anticipationOffset: { x: -10, y: 8 },
      strideRx: 17,
      strideLiftY: 13,
      stridePhaseOffset: 0.5,
      defaultBendSign: -1,
    },
    legNear: {
      idleArc: {
        rx: 1.4,
        ry: 0.6,
        offsetX: 0,
        offsetY: 0,
        tiltDeg: 0,
        freqScale: 0.92,
        phaseOffset: 0.2,
        figure8Mix: 0,
      },
      idleGroundLock: 0.94,
      attackWindupArc: {
        p0: { x: 0, y: 0 },
        p1: { x: 4, y: 2 },
        p2: { x: 6, y: 2 },
        p3: { x: 6, y: 0 },
      },
      attackStrikeArc: {
        p0: { x: 6, y: 0 },
        p1: { x: -2, y: -12 },
        p2: { x: -16, y: -8 },
        p3: { x: -18, y: 1 },
      },
      attackRecoveryArc: {
        p0: { x: -18, y: 1 },
        p1: { x: -14, y: -5 },
        p2: { x: -5, y: -2 },
        p3: { x: 0, y: 0 },
      },
      attackPhaseLag: 0.02,
      distalWhipGain: 4,
      anticipationOffset: { x: 5, y: 2 },
      strideRx: 18,
      strideLiftY: 12,
      stridePhaseOffset: 0.45,
      defaultBendSign: 1,
    },
    legFar: {
      idleArc: {
        rx: 1.2,
        ry: 0.5,
        offsetX: 0,
        offsetY: 0,
        tiltDeg: 0,
        freqScale: 1.08,
        phaseOffset: 2.1,
        figure8Mix: 0,
      },
      idleGroundLock: 0.96,
      attackWindupArc: {
        p0: { x: 0, y: 0 },
        p1: { x: 2, y: 1 },
        p2: { x: 4, y: 1 },
        p3: { x: 4, y: 0 },
      },
      attackStrikeArc: {
        p0: { x: 4, y: 0 },
        p1: { x: 10, y: 1 },
        p2: { x: 16, y: -2 },
        p3: { x: 14, y: 0 },
      },
      attackRecoveryArc: {
        p0: { x: 14, y: 0 },
        p1: { x: 10, y: -5 },
        p2: { x: 4, y: -2 },
        p3: { x: 0, y: 0 },
      },
      attackPhaseLag: 0.04,
      distalWhipGain: 3,
      anticipationOffset: { x: 8, y: 1 },
      strideRx: 18,
      strideLiftY: 12,
      stridePhaseOffset: 0.95,
      defaultBendSign: 1,
    },
  },

  /**
   * AGILE QUADRUPED (Tanduk Embun, Surya Guntur, Musang Kilat)
   * - Idle: Springy poised hooves/paws with subtle alternating weight-shift micro-arcs
   *   and strong ground lock on hind legs.
   * - Attack: Coiled crouch -> forward raking foreleg arc (`armNear`) + leaping drive push
   *   from hind legs (`legNear`, `legFar`).
   */
  agile_quadruped: {
    idleRate: 2.85,
    attackRate: 1.75,
    armNear: {
      idleArc: {
        rx: 4.8,
        ry: 3.6,
        offsetX: -1.0,
        offsetY: -0.8,
        tiltDeg: 14,
        freqScale: 1.0,
        phaseOffset: -0.5,
        figure8Mix: 0.32,
      },
      idleGroundLock: 0.56,
      attackWindupArc: {
        p0: { x: 0, y: 0 },
        p1: { x: 12, y: -8 },
        p2: { x: 18, y: -28 },
        p3: { x: 10, y: -32 },
      },
      attackStrikeArc: {
        p0: { x: 10, y: -32 },
        p1: { x: -18, y: -36 },
        p2: { x: -42, y: -12 },
        p3: { x: -28, y: 12 },
      },
      attackRecoveryArc: {
        p0: { x: -28, y: 12 },
        p1: { x: -16, y: 14 },
        p2: { x: -5, y: 4 },
        p3: { x: 0, y: 0 },
      },
      attackPhaseLag: 0.0,
      distalWhipGain: 14,
      anticipationOffset: { x: 12, y: -14 },
      strideRx: 24,
      strideLiftY: 18,
      stridePhaseOffset: 0.0,
      defaultBendSign: -1,
    },
    armFar: {
      idleArc: {
        rx: 3.4,
        ry: 2.4,
        offsetX: 0.6,
        offsetY: 0,
        tiltDeg: -10,
        freqScale: 0.89,
        phaseOffset: 1.8,
        figure8Mix: 0.18,
      },
      idleGroundLock: 0.72,
      attackWindupArc: {
        p0: { x: 0, y: 0 },
        p1: { x: 6, y: -4 },
        p2: { x: 10, y: -12 },
        p3: { x: 6, y: -14 },
      },
      attackStrikeArc: {
        p0: { x: 6, y: -14 },
        p1: { x: -12, y: -18 },
        p2: { x: -26, y: 2 },
        p3: { x: -14, y: 10 },
      },
      attackRecoveryArc: {
        p0: { x: -14, y: 10 },
        p1: { x: -8, y: 8 },
        p2: { x: -2, y: 2 },
        p3: { x: 0, y: 0 },
      },
      attackPhaseLag: 0.06,
      distalWhipGain: 10,
      anticipationOffset: { x: 6, y: 2 },
      strideRx: 22,
      strideLiftY: 16,
      stridePhaseOffset: 0.5,
      defaultBendSign: -1,
    },
    legNear: {
      idleArc: {
        rx: 1.6,
        ry: 0.7,
        offsetX: 0,
        offsetY: 0,
        tiltDeg: 0,
        freqScale: 1.07,
        phaseOffset: 0.4,
        figure8Mix: 0,
      },
      idleGroundLock: 0.94,
      attackWindupArc: {
        p0: { x: 0, y: 0 },
        p1: { x: -6, y: 2 },
        p2: { x: -10, y: 2 },
        p3: { x: -8, y: 1 },
      },
      attackStrikeArc: {
        p0: { x: -8, y: 1 },
        p1: { x: 8, y: 2 },
        p2: { x: 24, y: -10 },
        p3: { x: 16, y: -4 },
      },
      attackRecoveryArc: {
        p0: { x: 16, y: -4 },
        p1: { x: 10, y: -9 },
        p2: { x: 3, y: -3 },
        p3: { x: 0, y: 0 },
      },
      attackPhaseLag: 0.03,
      distalWhipGain: 8,
      anticipationOffset: { x: -8, y: 2 },
      strideRx: 24,
      strideLiftY: 16,
      stridePhaseOffset: 0.5,
      defaultBendSign: 1,
    },
    legFar: {
      idleArc: {
        rx: 1.4,
        ry: 0.6,
        offsetX: 0,
        offsetY: 0,
        tiltDeg: 0,
        freqScale: 0.93,
        phaseOffset: 2.3,
        figure8Mix: 0,
      },
      idleGroundLock: 0.96,
      attackWindupArc: {
        p0: { x: 0, y: 0 },
        p1: { x: -4, y: 2 },
        p2: { x: -8, y: 2 },
        p3: { x: -6, y: 1 },
      },
      attackStrikeArc: {
        p0: { x: -6, y: 1 },
        p1: { x: 10, y: 2 },
        p2: { x: 20, y: -8 },
        p3: { x: 14, y: -2 },
      },
      attackRecoveryArc: {
        p0: { x: 14, y: -2 },
        p1: { x: 8, y: -7 },
        p2: { x: 2, y: -2 },
        p3: { x: 0, y: 0 },
      },
      attackPhaseLag: 0.07,
      distalWhipGain: 6,
      anticipationOffset: { x: -6, y: 2 },
      strideRx: 24,
      strideLiftY: 16,
      stridePhaseOffset: 0.0,
      defaultBendSign: 1,
    },
  },

  /**
   * SERPENTINE LEVIATHAN (Lembayung — Aquatic Fox-Dragon)
   * - Idle: Smooth independent figure-8 water-treading arcs on all 4 finned limbs!
   * - Attack: Fluid ribbon-slash arc on `armNear`, sweeping aquatic paddle brace on rear fins.
   */
  serpentine_leviathan: {
    idleRate: 2.4,
    attackRate: 1.65,
    armNear: {
      idleArc: {
        rx: 9.5,
        ry: 6.8,
        offsetX: -1.0,
        offsetY: 0.5,
        tiltDeg: 22,
        freqScale: 1.0,
        phaseOffset: -0.5,
        figure8Mix: 0.55,
      },
      idleGroundLock: 0.08,
      attackWindupArc: {
        p0: { x: 0, y: 0 },
        p1: { x: 14, y: -12 },
        p2: { x: 22, y: -26 },
        p3: { x: 16, y: -28 },
      },
      attackStrikeArc: {
        p0: { x: 16, y: -28 },
        p1: { x: -16, y: -32 },
        p2: { x: -34, y: -4 },
        p3: { x: -24, y: 16 },
      },
      attackRecoveryArc: {
        p0: { x: -24, y: 16 },
        p1: { x: -14, y: 18 },
        p2: { x: -4, y: 6 },
        p3: { x: 0, y: 0 },
      },
      attackPhaseLag: 0.0,
      distalWhipGain: 8,
      anticipationOffset: { x: 16, y: -14 },
      strideRx: 16,
      strideLiftY: 12,
      stridePhaseOffset: 0.0,
      defaultBendSign: -1,
    },
    armFar: {
      idleArc: {
        rx: 8.2,
        ry: 6.0,
        offsetX: 0.5,
        offsetY: 0.5,
        tiltDeg: -18,
        freqScale: 0.91,
        phaseOffset: 1.75,
        figure8Mix: 0.52,
      },
      idleGroundLock: 0.08,
      attackWindupArc: {
        p0: { x: 0, y: 0 },
        p1: { x: -8, y: -6 },
        p2: { x: -12, y: 4 },
        p3: { x: -8, y: 10 },
      },
      attackStrikeArc: {
        p0: { x: -8, y: 10 },
        p1: { x: 8, y: 14 },
        p2: { x: 22, y: -6 },
        p3: { x: 16, y: -14 },
      },
      attackRecoveryArc: {
        p0: { x: 16, y: -14 },
        p1: { x: 10, y: -8 },
        p2: { x: 4, y: -2 },
        p3: { x: 0, y: 0 },
      },
      attackPhaseLag: 0.06,
      distalWhipGain: 6,
      anticipationOffset: { x: -6, y: 6 },
      strideRx: 15,
      strideLiftY: 11,
      stridePhaseOffset: 0.5,
      defaultBendSign: -1,
    },
    legNear: {
      idleArc: {
        rx: 6.2,
        ry: 4.4,
        offsetX: 0,
        offsetY: 0,
        tiltDeg: 16,
        freqScale: 0.94,
        phaseOffset: -1.1,
        figure8Mix: 0.45,
      },
      idleGroundLock: 0.22,
      attackWindupArc: {
        p0: { x: 0, y: 0 },
        p1: { x: -6, y: 4 },
        p2: { x: -10, y: 6 },
        p3: { x: -8, y: 4 },
      },
      attackStrikeArc: {
        p0: { x: -8, y: 4 },
        p1: { x: 6, y: 8 },
        p2: { x: 18, y: -4 },
        p3: { x: 12, y: -6 },
      },
      attackRecoveryArc: {
        p0: { x: 12, y: -6 },
        p1: { x: 8, y: -4 },
        p2: { x: 3, y: -1 },
        p3: { x: 0, y: 0 },
      },
      attackPhaseLag: 0.08,
      distalWhipGain: 5,
      anticipationOffset: { x: -6, y: 5 },
      strideRx: 14,
      strideLiftY: 10,
      stridePhaseOffset: 0.35,
      defaultBendSign: 1,
    },
    legFar: {
      idleArc: {
        rx: 5.5,
        ry: 3.8,
        offsetX: 0,
        offsetY: 0,
        tiltDeg: -14,
        freqScale: 1.09,
        phaseOffset: 1.2,
        figure8Mix: 0.42,
      },
      idleGroundLock: 0.22,
      attackWindupArc: {
        p0: { x: 0, y: 0 },
        p1: { x: -4, y: 3 },
        p2: { x: -8, y: 5 },
        p3: { x: -6, y: 3 },
      },
      attackStrikeArc: {
        p0: { x: -6, y: 3 },
        p1: { x: 4, y: 6 },
        p2: { x: 16, y: -3 },
        p3: { x: 10, y: -5 },
      },
      attackRecoveryArc: {
        p0: { x: 10, y: -5 },
        p1: { x: 6, y: -3 },
        p2: { x: 2, y: -1 },
        p3: { x: 0, y: 0 },
      },
      attackPhaseLag: 0.11,
      distalWhipGain: 4,
      anticipationOffset: { x: -4, y: 4 },
      strideRx: 14,
      strideLiftY: 10,
      stridePhaseOffset: 0.85,
      defaultBendSign: 1,
    },
  },

  /**
   * RAPTOR BIPED (Kadal Bara — Theropod Ember Raptor)
   * - Idle: Agile claw twitching arcs on short forelimbs + springy grounded digitigrade
   *   feet locked via 2-bone IK while the chest bobs briskly.
   * - Attack: Whip-fast raptor claw rake arc + springy bipedal lunge step.
   */
  raptor_biped: {
    idleRate: 3.55,
    attackRate: 1.9,
    armNear: {
      idleArc: {
        rx: 6.2,
        ry: 4.6,
        offsetX: -1.5,
        offsetY: -0.5,
        tiltDeg: 28,
        freqScale: 1.0,
        phaseOffset: -0.6,
        figure8Mix: 0.36,
      },
      idleGroundLock: 0.0,
      attackWindupArc: {
        p0: { x: 0, y: 0 },
        p1: { x: 10, y: -10 },
        p2: { x: 16, y: -18 },
        p3: { x: 12, y: -22 },
      },
      attackStrikeArc: {
        p0: { x: 12, y: -22 },
        p1: { x: -12, y: -24 },
        p2: { x: -28, y: -2 },
        p3: { x: -18, y: 14 },
      },
      attackRecoveryArc: {
        p0: { x: -18, y: 14 },
        p1: { x: -10, y: 12 },
        p2: { x: -3, y: 4 },
        p3: { x: 0, y: 0 },
      },
      attackPhaseLag: 0.0,
      distalWhipGain: 10,
      anticipationOffset: { x: 12, y: -14 },
      strideRx: 12,
      strideLiftY: 8,
      stridePhaseOffset: 0.5,
      defaultBendSign: -1,
    },
    armFar: {
      idleArc: {
        rx: 5.2,
        ry: 3.8,
        offsetX: 0.5,
        offsetY: 0,
        tiltDeg: -22,
        freqScale: 0.86,
        phaseOffset: 1.5,
        figure8Mix: 0.3,
      },
      idleGroundLock: 0.0,
      attackWindupArc: {
        p0: { x: 0, y: 0 },
        p1: { x: -6, y: -4 },
        p2: { x: -10, y: 2 },
        p3: { x: -8, y: 8 },
      },
      attackStrikeArc: {
        p0: { x: -8, y: 8 },
        p1: { x: 6, y: 10 },
        p2: { x: 16, y: -8 },
        p3: { x: 12, y: -14 },
      },
      attackRecoveryArc: {
        p0: { x: 12, y: -14 },
        p1: { x: 8, y: -8 },
        p2: { x: 3, y: -2 },
        p3: { x: 0, y: 0 },
      },
      attackPhaseLag: 0.05,
      distalWhipGain: 8,
      anticipationOffset: { x: -6, y: 4 },
      strideRx: 11,
      strideLiftY: 7,
      stridePhaseOffset: 0.0,
      defaultBendSign: -1,
    },
    legNear: {
      idleArc: {
        rx: 1.4,
        ry: 0.5,
        offsetX: 0,
        offsetY: 0,
        tiltDeg: 0,
        freqScale: 0.94,
        phaseOffset: 0.3,
        figure8Mix: 0,
      },
      idleGroundLock: 0.96,
      attackWindupArc: {
        p0: { x: 0, y: 0 },
        p1: { x: 4, y: 2 },
        p2: { x: 8, y: 2 },
        p3: { x: 6, y: 0 },
      },
      attackStrikeArc: {
        p0: { x: 6, y: 0 },
        p1: { x: -4, y: -16 },
        p2: { x: -22, y: -10 },
        p3: { x: -20, y: 1 },
      },
      attackRecoveryArc: {
        p0: { x: -20, y: 1 },
        p1: { x: -14, y: -8 },
        p2: { x: -4, y: -3 },
        p3: { x: 0, y: 0 },
      },
      attackPhaseLag: 0.02,
      distalWhipGain: 9,
      anticipationOffset: { x: 5, y: 2 },
      strideRx: 24,
      strideLiftY: 16,
      stridePhaseOffset: 0.0,
      defaultBendSign: -1,
    },
    legFar: {
      idleArc: {
        rx: 1.2,
        ry: 0.5,
        offsetX: 0,
        offsetY: 0,
        tiltDeg: 0,
        freqScale: 1.07,
        phaseOffset: 2.0,
        figure8Mix: 0,
      },
      idleGroundLock: 0.96,
      attackWindupArc: {
        p0: { x: 0, y: 0 },
        p1: { x: 2, y: 2 },
        p2: { x: 5, y: 2 },
        p3: { x: 4, y: 0 },
      },
      attackStrikeArc: {
        p0: { x: 4, y: 0 },
        p1: { x: 10, y: 2 },
        p2: { x: 18, y: -6 },
        p3: { x: 14, y: 0 },
      },
      attackRecoveryArc: {
        p0: { x: 14, y: 0 },
        p1: { x: 10, y: -6 },
        p2: { x: 4, y: -2 },
        p3: { x: 0, y: 0 },
      },
      attackPhaseLag: 0.05,
      distalWhipGain: 7,
      anticipationOffset: { x: 7, y: 2 },
      strideRx: 24,
      strideLiftY: 16,
      stridePhaseOffset: 0.5,
      defaultBendSign: -1,
    },
  },

  /**
   * WINGED PREDATOR (Gagak Cadas, Bayang Rimba, Raja Bara)
   * - Idle: Perched avian talons anchored to the ground via 2-bone IK so legs flex cleanly
   *   with wing-mantling heave.
   * - Attack: Sweeping raptor talon-rake Bézier arc (tucks up high during dive prep,
   *   rakes fiercely forward-downward through target, settles back to perch).
   */
  winged_predator: {
    idleRate: 3.05,
    attackRate: 1.78,
    armNear: {
      idleArc: {
        rx: 5.0,
        ry: 4.0,
        offsetX: 0,
        offsetY: 0,
        tiltDeg: 12,
        freqScale: 1.0,
        phaseOffset: -0.5,
        figure8Mix: 0.25,
      },
      idleGroundLock: 0.1,
      attackWindupArc: {
        p0: { x: 0, y: 0 },
        p1: { x: 12, y: -10 },
        p2: { x: 16, y: -24 },
        p3: { x: 10, y: -26 },
      },
      attackStrikeArc: {
        p0: { x: 10, y: -26 },
        p1: { x: -14, y: -28 },
        p2: { x: -30, y: -4 },
        p3: { x: -20, y: 12 },
      },
      attackRecoveryArc: {
        p0: { x: -20, y: 12 },
        p1: { x: -12, y: 10 },
        p2: { x: -4, y: 3 },
        p3: { x: 0, y: 0 },
      },
      attackPhaseLag: 0.0,
      distalWhipGain: 10,
      anticipationOffset: { x: 10, y: -12 },
      strideRx: 14,
      strideLiftY: 12,
      stridePhaseOffset: 0.0,
      defaultBendSign: -1,
    },
    armFar: {
      idleArc: {
        rx: 4.2,
        ry: 3.4,
        offsetX: 0,
        offsetY: 0,
        tiltDeg: -10,
        freqScale: 0.9,
        phaseOffset: 1.5,
        figure8Mix: 0.2,
      },
      idleGroundLock: 0.1,
      attackWindupArc: {
        p0: { x: 0, y: 0 },
        p1: { x: -6, y: -6 },
        p2: { x: -10, y: 0 },
        p3: { x: -6, y: 6 },
      },
      attackStrikeArc: {
        p0: { x: -6, y: 6 },
        p1: { x: 6, y: 8 },
        p2: { x: 16, y: -8 },
        p3: { x: 12, y: -12 },
      },
      attackRecoveryArc: {
        p0: { x: 12, y: -12 },
        p1: { x: 8, y: -6 },
        p2: { x: 3, y: -2 },
        p3: { x: 0, y: 0 },
      },
      attackPhaseLag: 0.05,
      distalWhipGain: 8,
      anticipationOffset: { x: -5, y: 4 },
      strideRx: 14,
      strideLiftY: 12,
      stridePhaseOffset: 0.5,
      defaultBendSign: -1,
    },
    legNear: {
      idleArc: {
        rx: 1.6,
        ry: 0.8,
        offsetX: 0,
        offsetY: 0,
        tiltDeg: 0,
        freqScale: 0.95,
        phaseOffset: 0.2,
        figure8Mix: 0,
      },
      idleGroundLock: 0.92,
      attackWindupArc: {
        p0: { x: 0, y: 0 },
        p1: { x: 8, y: -8 },
        p2: { x: 12, y: -22 },
        p3: { x: 8, y: -26 },
      },
      attackStrikeArc: {
        p0: { x: 8, y: -26 },
        p1: { x: -12, y: -28 },
        p2: { x: -32, y: -10 },
        p3: { x: -20, y: 4 },
      },
      attackRecoveryArc: {
        p0: { x: -20, y: 4 },
        p1: { x: -12, y: -8 },
        p2: { x: -4, y: -3 },
        p3: { x: 0, y: 0 },
      },
      attackPhaseLag: 0.02,
      distalWhipGain: 12,
      anticipationOffset: { x: 6, y: -6 },
      strideRx: 16,
      strideLiftY: 16,
      stridePhaseOffset: 0.0,
      defaultBendSign: -1,
    },
    legFar: {
      idleArc: {
        rx: 1.4,
        ry: 0.7,
        offsetX: 0,
        offsetY: 0,
        tiltDeg: 0,
        freqScale: 1.07,
        phaseOffset: 2.1,
        figure8Mix: 0,
      },
      idleGroundLock: 0.94,
      attackWindupArc: {
        p0: { x: 0, y: 0 },
        p1: { x: 6, y: -6 },
        p2: { x: 10, y: -16 },
        p3: { x: 6, y: -18 },
      },
      attackStrikeArc: {
        p0: { x: 6, y: -18 },
        p1: { x: -6, y: -18 },
        p2: { x: -18, y: -4 },
        p3: { x: -10, y: 4 },
      },
      attackRecoveryArc: {
        p0: { x: -10, y: 4 },
        p1: { x: -6, y: -6 },
        p2: { x: -2, y: -2 },
        p3: { x: 0, y: 0 },
      },
      attackPhaseLag: 0.08,
      distalWhipGain: 9,
      anticipationOffset: { x: 4, y: -4 },
      strideRx: 16,
      strideLiftY: 16,
      stridePhaseOffset: 0.5,
      defaultBendSign: -1,
    },
    wingNear: {
      idleArc: {
        rx: 9.5,
        ry: 13.5,
        offsetX: 2,
        offsetY: -2,
        tiltDeg: -16,
        freqScale: 1.0,
        phaseOffset: 0.0,
        figure8Mix: 0.42,
      },
      idleGroundLock: 0.08,
      attackWindupArc: {
        p0: { x: 0, y: 0 },
        p1: { x: 14, y: -14 },
        p2: { x: 24, y: -28 },
        p3: { x: 20, y: -32 },
      },
      attackStrikeArc: {
        p0: { x: 20, y: -32 },
        p1: { x: -8, y: -24 },
        p2: { x: -32, y: 8 },
        p3: { x: -24, y: 20 },
      },
      attackRecoveryArc: {
        p0: { x: -24, y: 20 },
        p1: { x: -12, y: 12 },
        p2: { x: -4, y: 4 },
        p3: { x: 0, y: 0 },
      },
      attackPhaseLag: -0.02,
      distalWhipGain: 15,
      anticipationOffset: { x: 16, y: -18 },
      strideRx: 18,
      strideLiftY: 22,
      stridePhaseOffset: 0.0,
      defaultBendSign: -1,
    },
    wingFar: {
      idleArc: {
        rx: 8.2,
        ry: 11.5,
        offsetX: -1,
        offsetY: -2,
        tiltDeg: 14,
        freqScale: 0.96,
        phaseOffset: 0.45,
        figure8Mix: 0.36,
      },
      idleGroundLock: 0.08,
      attackWindupArc: {
        p0: { x: 0, y: 0 },
        p1: { x: -10, y: -12 },
        p2: { x: -18, y: -24 },
        p3: { x: -14, y: -26 },
      },
      attackStrikeArc: {
        p0: { x: -14, y: -26 },
        p1: { x: 8, y: -16 },
        p2: { x: 24, y: 10 },
        p3: { x: 18, y: 16 },
      },
      attackRecoveryArc: {
        p0: { x: 18, y: 16 },
        p1: { x: 10, y: 8 },
        p2: { x: 4, y: 2 },
        p3: { x: 0, y: 0 },
      },
      attackPhaseLag: 0.04,
      distalWhipGain: 13,
      anticipationOffset: { x: -12, y: -14 },
      strideRx: 16,
      strideLiftY: 19,
      stridePhaseOffset: 0.14,
      defaultBendSign: 1,
    },
  },
};

const LIMB_ROLE_PAIRS: ReadonlyArray<{
  role: MonsterLimbRole;
  proximalId: string;
  distalId: string;
}> = [
  { role: 'armNear', proximalId: 'armNear', distalId: 'armNearLower' },
  { role: 'armFar', proximalId: 'armFar', distalId: 'armFarLower' },
  { role: 'legNear', proximalId: 'legNear', distalId: 'legNearLower' },
  { role: 'legFar', proximalId: 'legFar', distalId: 'legFarLower' },
  { role: 'wingNear', proximalId: 'wingNear', distalId: 'wingNearOuter' },
  { role: 'wingFar', proximalId: 'wingFar', distalId: 'wingFarOuter' },
];

/**
 * `AnatomicMovement` — Independent Arc-Driven Monster Limb Kinematics Engine.
 *
 * Extracts the exact anatomical 2-bone / 1-bone limb chains from any monster blueprint,
 * generates smooth independent spatial motion arcs (elliptical/figure-8 arcs in idle,
 * grounded floor-lock IK on weight-bearing feet, and 3-stage Cubic Bézier strike crescents
 * in attack), and solves exact analytical 2-bone IK + distal follow-through whip for every
 * arm and leg independently.
 */
export class AnatomicMovement {
  private chainCache = new WeakMap<ModularRigBlueprint, LimbChainSpec[]>();

  /**
   * Resolves the biomechanical arc profile for a given monster archetype & subject ID.
   */
  public getProfile(
    archetype: MonsterLocomotionArchetype,
    rigId: ModularRigSubjectId
  ): ArchetypeAnatomicProfile | null {
    if (archetype === 'shinobi') return null;
    const base = ARCHETYPE_ANATOMIC_PROFILES[archetype];
    if (rigId === 'raja_bara') {
      return {
        ...base,
        idleRate: 2.15,
        attackRate: 1.48,
      };
    }
    return base;
  }

  /**
   * Builds and caches the exact rest-pose anatomical limb chain metrics directly
   * from a monster blueprint (zero hardcoded offsets, stays synced with calibrations).
   */
  private getLimbChains(
    blueprint: ModularRigBlueprint,
    profile: ArchetypeAnatomicProfile
  ): LimbChainSpec[] {
    const cached = this.chainCache.get(blueprint);
    if (cached) return cached;

    const boneMap = new Map(blueprint.bones.map((b) => [b.id, b]));
    const torso = boneMap.get('torso');
    if (!torso) return [];

    const torsoRestRad = torso.restAngle * DEG2RAD;
    const cosT = Math.cos(torsoRestRad);
    const sinT = Math.sin(torsoRestRad);

    const chains: LimbChainSpec[] = [];

    for (const pair of LIMB_ROLE_PAIRS) {
      const proximal = boneMap.get(pair.proximalId);
      if (!proximal || proximal.parentId !== 'torso') continue;

      const distal = boneMap.get(pair.distalId) ?? null;
      const limbProfile = profile[pair.role];
      if (!limbProfile) continue;

      // Rest shoulder/hip world coordinates
      const sX = blueprint.rootX + proximal.socketX * cosT - proximal.socketY * sinT;
      const sY = blueprint.rootY + proximal.socketX * sinT + proximal.socketY * cosT;
      const pRestWorldRad = (torso.restAngle + proximal.restAngle) * DEG2RAD;

      if (distal && distal.parentId === proximal.id) {
        const l1 = Math.max(8, Math.hypot(distal.socketX, distal.socketY));
        const phi1 = Math.atan2(distal.socketY, distal.socketX);
        const l2 = Math.max(10, distal.boneLength);
        const phi2 = (distal.restAngle + distal.boneDirDeg) * DEG2RAD;

        const theta1Rest = pRestWorldRad + phi1;
        const theta2Rest = pRestWorldRad + phi2;

        const elbowX = sX + Math.cos(theta1Rest) * l1;
        const elbowY = sY + Math.sin(theta1Rest) * l1;
        const restEndX = elbowX + Math.cos(theta2Rest) * l2;
        const restEndY = elbowY + Math.sin(theta2Rest) * l2;

        // Preserve natural rest-pose bend direction so rest target solves to exact 0° delta
        const restBend = wrapRad(theta2Rest - theta1Rest);
        const bendSign: 1 | -1 =
          Math.abs(restBend) > 0.08 ? (restBend >= 0 ? 1 : -1) : limbProfile.defaultBendSign;

        chains.push({
          role: pair.role,
          proximal,
          distal,
          l1,
          phi1,
          l2,
          phi2,
          bendSign,
          restEndX,
          restEndY,
        });
      } else {
        const l1 = Math.max(10, proximal.boneLength);
        const phi1 = proximal.boneDirDeg * DEG2RAD;
        const theta1Rest = pRestWorldRad + phi1;
        const restEndX = sX + Math.cos(theta1Rest) * l1;
        const restEndY = sY + Math.sin(theta1Rest) * l1;

        chains.push({
          role: pair.role,
          proximal,
          distal: null,
          l1,
          phi1,
          l2: 0,
          phi2: 0,
          bendSign: limbProfile.defaultBendSign,
          restEndX,
          restEndY,
        });
      }
    }

    this.chainCache.set(blueprint, chains);
    return chains;
  }

  /**
   * Computes independent arc-following arm & leg joint angles and blends them smoothly
   * into the base monster pose sample.
   */
  public applyToSample(
    blueprint: ModularRigBlueprint,
    animState: ModularAnimClip,
    t: number,
    baseSample: ModularRigAnimationSample
  ): { sample: ModularRigAnimationSample; solvedLimbs: SolvedLimbArcPoint[] } {
    // Hit recoil, stunned wobble, and ragdoll death remain pure FK reaction curves
    if (
      blueprint.locomotionArchetype === 'shinobi' ||
      animState === 'dead' ||
      animState === 'hit' ||
      animState === 'stunned'
    ) {
      return { sample: baseSample, solvedLimbs: [] };
    }

    const profile = this.getProfile(blueprint.locomotionArchetype, blueprint.id);
    if (!profile) {
      return { sample: baseSample, solvedLimbs: [] };
    }

    const chains = this.getLimbChains(blueprint, profile);
    if (chains.length === 0) {
      return { sample: baseSample, solvedLimbs: [] };
    }

    const torsoDef = blueprint.bones.find((b) => b.id === 'torso');
    const torsoRestAngle = torsoDef?.restAngle ?? 0;
    const torsoWorldAngle = torsoRestAngle + (baseSample.angles.torso ?? 0);
    const torsoWorldX = blueprint.rootX + baseSample.rootOffsetX;
    const torsoWorldY = blueprint.rootY + baseSample.rootOffsetY;

    const radT = torsoWorldAngle * DEG2RAD;
    const cosT = Math.cos(radT);
    const sinT = Math.sin(radT);

    const nextAngles: RigPoseAngles = { ...baseSample.angles };
    const solvedLimbs: SolvedLimbArcPoint[] = [];

    for (const chain of chains) {
      const limbProfile = profile[chain.role];
      if (!limbProfile) continue;
      const shoulderX =
        torsoWorldX + chain.proximal.socketX * cosT - chain.proximal.socketY * sinT;
      const shoulderY =
        torsoWorldY + chain.proximal.socketX * sinT + chain.proximal.socketY * cosT;

      let targetX = chain.restEndX;
      let targetY = chain.restEndY;
      let whipDeg = 0;
      let blendWeight = 1.0;

      if (animState === 'idle') {
        const arcOff = sampleEllipticalArc(limbProfile.idleArc, t * profile.idleRate);
        // Ground lock keeps weight-bearing feet anchored near the floor while torso breathes;
        // free arms ride gently with the upper body while tracing independent elliptical arcs.
        const bodyFollow = 1 - limbProfile.idleGroundLock;
        targetX = chain.restEndX + baseSample.rootOffsetX * bodyFollow + arcOff.x;
        targetY = chain.restEndY + baseSample.rootOffsetY * bodyFollow + arcOff.y;
        // Subtle forearm/wrist drag behind the elliptical arc velocity
        whipDeg =
          Math.cos(
            t * profile.idleRate * limbProfile.idleArc.freqScale +
              limbProfile.idleArc.phaseOffset -
              0.75
          ) *
          (limbProfile.idleGroundLock < 0.4 ? 4.8 : 0);
        blendWeight = 0.94;
      } else if (animState === 'attack') {
        const cycle = t * profile.attackRate;
        const { offset, velNorm } = sampleThreeStageAttackArc(limbProfile, cycle);
        const isLeg = chain.role === 'legNear' || chain.role === 'legFar';
        // Legs step along world floor coordinates; arms slash relative to lunging torso
        const followX = isLeg ? 0.32 : 0.82;
        const followY = isLeg ? 0.15 : 0.72;
        targetX = chain.restEndX + baseSample.rootOffsetX * followX + offset.x;
        targetY = chain.restEndY + baseSample.rootOffsetY * followY + offset.y;
        whipDeg = velNorm * limbProfile.distalWhipGain;
        blendWeight = 0.96;
      } else if (animState === 'anticipation') {
        const micro = Math.sin(t * 14 + limbProfile.idleArc.phaseOffset) * 1.4;
        const isLeg = chain.role === 'legNear' || chain.role === 'legFar';
        targetX =
          chain.restEndX +
          baseSample.rootOffsetX * (isLeg ? 0.12 : 0.78) +
          limbProfile.anticipationOffset.x +
          micro;
        targetY =
          chain.restEndY +
          baseSample.rootOffsetY * (isLeg ? 0.05 : 0.72) +
          limbProfile.anticipationOffset.y;
        blendWeight = 0.92;
      } else if (animState === 'walk' || animState === 'run') {
        const isRun = animState === 'run';
        const strideFreq =
          blueprint.locomotionArchetype === 'heavy_bruiser'
            ? isRun
              ? 1.15
              : 0.68
            : isRun
            ? 1.55
            : 0.92;
        const amp = isRun ? 1.0 : 0.64;
        const strideOff = sampleStrideArc(limbProfile, t * strideFreq, amp);
        targetX = chain.restEndX + baseSample.rootOffsetX * 0.25 + strideOff.x;
        targetY = chain.restEndY + strideOff.y;
        blendWeight = 0.92;
      } else if (animState === 'cast') {
        const isLeg = chain.role === 'legNear' || chain.role === 'legFar';
        const roarWave = Math.sin(t * 9.5 + limbProfile.idleArc.phaseOffset);
        if (isLeg) {
          // Firmly braced feet absorbing the rearing roar
          targetX = chain.restEndX + baseSample.rootOffsetX * 0.12;
          targetY = chain.restEndY + 1.5;
          blendWeight = 0.88;
        } else {
          // Arms flare outward along an intimidating raised arc
          const flareX = chain.role === 'armNear' ? -14 : 14;
          targetX = chain.restEndX + baseSample.rootOffsetX * 0.7 + flareX + roarWave * 5.5;
          targetY = chain.restEndY + baseSample.rootOffsetY * 0.6 - 24 + Math.cos(t * 9.5) * 4.5;
          whipDeg = roarWave * 7.5;
          blendWeight = 0.82;
        }
      }

      const solved = solveTwoBoneIK(
        shoulderX,
        shoulderY,
        targetX,
        targetY,
        torsoWorldAngle,
        chain
      );

      const finalProximal =
        (baseSample.angles[chain.proximal.id] ?? 0) * (1 - blendWeight) +
        solved.proximalDelta * blendWeight;
      nextAngles[chain.proximal.id] = Number(finalProximal.toFixed(3));

      let finalDistal = 0;
      if (chain.distal) {
        const ikDistalWithWhip = softClampAngle(
          solved.distalDelta + whipDeg,
          chain.distal.minAngle,
          chain.distal.maxAngle
        );
        finalDistal =
          (baseSample.angles[chain.distal.id] ?? 0) * (1 - blendWeight) +
          ikDistalWithWhip * blendWeight;
        nextAngles[chain.distal.id] = Number(finalDistal.toFixed(3));
      }

      solvedLimbs.push({
        role: chain.role,
        proximalId: chain.proximal.id,
        distalId: chain.distal?.id ?? null,
        shoulderX,
        shoulderY,
        targetX,
        targetY,
        restEndX: chain.restEndX,
        restEndY: chain.restEndY,
        proximalDeltaDeg: finalProximal,
        distalDeltaDeg: finalDistal,
      });
    }

    return {
      sample: {
        ...baseSample,
        angles: nextAngles,
      },
      solvedLimbs,
    };
  }
}

/** Shared singleton instance driving arc-based anatomical limb kinematics for all monsters */
export const anatomicMovement = new AnatomicMovement();
