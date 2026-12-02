import type { AnimeExpression } from '../components/sprites/animeFaceSystem';
import type { RigAnimState } from '../components/sprites/shinobiRigEngine';
import type { StudioLightAngle } from './shinobi3dTypes';

/**
 * ============================================================================
 * 30 FPS PROCEDURAL 2D ANIME EYE DYNAMICS & CORNEAL SHINE ENGINE
 * ============================================================================
 * Drives living Genshin-Impact-grade eye motion inside the 2D 3/4 SVG head rig:
 * - Natural saccadic gaze shifts + micro-fixation drifts + combat gaze lead
 * - Smooth damped interactive pointer hover eye contact (zero extra React timers)
 * - Expression-aware pupil dilation (relaxed -> combat lock -> shocked constriction)
 * - Organic asymmetric eyelid blink & occasional double-blink
 * - 3-depth optical parallax: iris shift, concave pupil shift (1.15x), and
 *   corneal catchlight shift synced to studioLightAngle + head rotation + twinkle
 */

export interface EyeDynamics2DState {
  /** Normalized horizontal gaze (-1 = viewer-left/rear, +1 = viewer-right/forward) */
  gazeX: number;
  /** Normalized vertical gaze (-1 = up, +1 = down) */
  gazeY: number;
  /** Continuous eyelid closure amount (0 = fully open, 1 = fully closed) */
  blinkAmount: number;
  /** Pupil radius multiplier (0.72 constricted .. 1.18 dilated) */
  pupilDilation: number;
  /** Corneal specular highlight horizontal offset in head SVG units */
  shineShiftX: number;
  /** Corneal specular highlight vertical offset in head SVG units */
  shineShiftY: number;
  /** Specular glint brightness/scale pulse (0.86..1.16) */
  shinePulse: number;
  /** 4-point star sparkle twinkle intensity (0.55..1.18) */
  starTwinkle: number;
  /** High-frequency micro-shimmer on corneal gloss */
  shineJitterX: number;
  shineJitterY: number;
  /** Subtle wet tear-line specular gleam opacity multiplier (0.5..1.0) */
  tearGleam: number;
}

export const DEFAULT_EYE_DYNAMICS_2D: EyeDynamics2DState = {
  gazeX: 0.16,
  gazeY: 0,
  blinkAmount: 0,
  pupilDilation: 1,
  shineShiftX: 0,
  shineShiftY: 0,
  shinePulse: 1,
  starTwinkle: 0.92,
  shineJitterX: 0,
  shineJitterY: 0,
  tearGleam: 0.72,
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Deterministic pseudo-random in [0, 1) from integer index + seed */
function hash01(index: number, seed: number): number {
  const n = Math.sin(index * 127.1 + seed * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

/** Converts Studio light preset into signed azimuth (-1 left, 0 front, +1 right) */
export function lightAngleToAzimuth(angle?: StudioLightAngle): number {
  if (angle === 'kiri') return -0.85;
  if (angle === 'kanan') return 0.85;
  return 0.15;
}

export interface EvaluateEyeDynamics2DParams {
  /** Monotonic animation clock in seconds (30 FPS synced with rig) */
  timeSec: number;
  /** Time spent in the current animation state (seconds) */
  stateTimeSec: number;
  animState: RigAnimState;
  expression: AnimeExpression;
  /** Combined world head rotation (torsoRot + headRot) in degrees */
  headRotDeg: number;
  /** Active studio light preset ('kiri' | 'depan' | 'kanan') */
  studioLightAngle?: StudioLightAngle;
  /** Damped interactive pointer gaze target (-1..+1) in facing-corrected space */
  pointerGazeX?: number;
  pointerGazeY?: number;
  /** Blend weight (0..1) of interactive pointer gaze */
  pointerWeight?: number;
  /** Stable per-character seed so multiple characters on screen don't blink in unison */
  characterSeed?: number;
  /** True when static preview or reduced motion disables dynamic saccades & blinks */
  isStatic?: boolean;
}

/**
 * Pure, zero-allocation-friendly 30 FPS solver for 2D anime eye dynamics.
 * Produces smooth gaze saccades, organic blinks, expression-tuned pupil dilation,
 * and studio-light-responsive corneal catchlights.
 */
export function evaluateEyeDynamics2D(
  params: EvaluateEyeDynamics2DParams
): EyeDynamics2DState {
  const {
    timeSec,
    stateTimeSec,
    animState,
    expression,
    headRotDeg,
    studioLightAngle,
    pointerGazeX = 0,
    pointerGazeY = 0,
    pointerWeight = 0,
    characterSeed = 1.37,
    isStatic = false,
  } = params;

  const lightAz = lightAngleToAzimuth(studioLightAngle);

  // Dead / knocked out: closed lids, dim catchlights
  if (animState === 'dead') {
    return {
      gazeX: 0,
      gazeY: 0.25,
      blinkAmount: 1,
      pupilDilation: 0.88,
      shineShiftX: lightAz * 0.45,
      shineShiftY: 0,
      shinePulse: 0.45,
      starTwinkle: 0,
      shineJitterX: 0,
      shineJitterY: 0,
      tearGleam: 0.2,
    };
  }

  // Static / reduced-motion pose: crisp forward-3/4 hero gaze, responsive to light angle
  if (isStatic) {
    const headShift = clamp(-headRotDeg * 0.028, -0.45, 0.45);
    return {
      gazeX: 0.18,
      gazeY: -0.02,
      blinkAmount: 0,
      pupilDilation:
        expression === 'terkejut'
          ? 0.78
          : expression === 'marah' || expression === 'fokus'
          ? 0.92
          : expression === 'senang'
          ? 1.08
          : 1.0,
      shineShiftX: clamp(lightAz * 0.75 + headShift, -0.95, 0.95),
      shineShiftY: -0.08,
      shinePulse: 1.0,
      starTwinkle: 0.92,
      shineJitterX: 0,
      shineJitterY: 0,
      tearGleam: 0.72,
    };
  }

  const t = timeSec + characterSeed * 3.1;

  // -------------------------------------------------------------------------
  // 1. NATURAL SACCADIC GAZE + COMBAT TARGET LOCK
  // -------------------------------------------------------------------------
  // Saccades jump briskly every ~2.3s then settle into subtle living micro-drift
  const sacPeriod = 2.35;
  const sacIdx = Math.floor(t / sacPeriod);
  const sacLocal = (t % sacPeriod) / sacPeriod;
  const sacEase = smoothstep(0.0, 0.11, sacLocal);

  const prevRandX = (hash01(sacIdx - 1, characterSeed) - 0.42) * 0.72;
  const prevRandY = (hash01(sacIdx - 1, characterSeed + 9.2) - 0.5) * 0.34;
  const nextRandX = (hash01(sacIdx, characterSeed) - 0.42) * 0.72;
  const nextRandY = (hash01(sacIdx, characterSeed + 9.2) - 0.5) * 0.34;

  let baseGazeX = prevRandX + (nextRandX - prevRandX) * sacEase;
  let baseGazeY = prevRandY + (nextRandY - prevRandY) * sacEase;

  // Micro organic ocular drift so eyes never look frozen between saccades
  baseGazeX += Math.sin(t * 1.45) * 0.06 + Math.sin(t * 3.2) * 0.025;
  baseGazeY += Math.cos(t * 1.15) * 0.04;

  // Combat & movement gaze lead (eyes anticipate direction of motion & target!)
  let targetLockWeight = 0;
  let targetX = 0.24;
  let targetY = -0.02;

  switch (animState) {
    case 'attack':
      targetLockWeight = 0.88;
      targetX = 0.72;
      targetY = -0.04;
      break;
    case 'anticipation':
      targetLockWeight = 0.84;
      targetX = 0.58;
      targetY = 0.06;
      break;
    case 'cast':
      targetLockWeight = 0.78;
      targetX = 0.42;
      targetY = -0.26;
      break;
    case 'run':
    case 'walk':
      targetLockWeight = 0.65;
      targetX = 0.48;
      targetY = 0.02;
      break;
    case 'dodge':
      targetLockWeight = 0.82;
      targetX = 0.64;
      targetY = 0.04;
      break;
    case 'hit':
    case 'stunned':
      targetLockWeight = 0.72;
      targetX = -0.25 + Math.sin(t * 14.0) * 0.22;
      targetY = -0.18 + Math.cos(t * 11.5) * 0.16;
      break;
    case 'win':
      // Confident glance slightly toward viewer with warm poise
      targetLockWeight = 0.55;
      targetX = 0.12;
      targetY = -0.08;
      break;
    case 'stand':
      // Calm poised look mostly forward with gentle curious glances
      targetLockWeight = 0.42;
      targetX = 0.22;
      targetY = -0.02;
      break;
    case 'idle':
    default:
      targetLockWeight = 0.32;
      targetX = 0.26;
      targetY = -0.02;
      break;
  }

  let gazeX = baseGazeX * (1 - targetLockWeight) + targetX * targetLockWeight;
  let gazeY = baseGazeY * (1 - targetLockWeight) + targetY * targetLockWeight;

  // Blend in smooth interactive cursor eye contact when user hovers the character
  const pW = clamp(pointerWeight, 0, 0.88);
  if (pW > 0.001) {
    gazeX = gazeX * (1 - pW) + clamp(pointerGazeX, -1, 1) * pW;
    gazeY = gazeY * (1 - pW) + clamp(pointerGazeY, -0.8, 0.8) * pW;
  }

  // Subtle vestibulo-ocular reflex: head tilt gently counter-balances vertical gaze
  gazeX = clamp(gazeX - headRotDeg * 0.008, -1, 1);
  gazeY = clamp(gazeY - Math.abs(headRotDeg) * 0.004, -0.85, 0.85);

  // -------------------------------------------------------------------------
  // 2. ORGANIC ASYMMETRIC BLINK + OCCASIONAL DOUBLE BLINK
  // -------------------------------------------------------------------------
  let blinkAmount = 0;
  const suppressBlink =
    expression === 'terluka' ||
    expression === 'terkejut' ||
    animState === 'hit' ||
    (animState === 'attack' && stateTimeSec < 0.35);

  if (!suppressBlink) {
    const blinkCycleSec = 4.2 + hash01(Math.floor(t / 4.6), characterSeed + 3.7) * 1.4;
    const cycleIdx = Math.floor(t / blinkCycleSec);
    const localSec = t % blinkCycleSec;

    const evalSingleBlink = (s: number): number => {
      // Fast natural close (0.065s), brief hold (0.025s), smooth soft open (0.115s)
      if (s < 0 || s > 0.205) return 0;
      if (s < 0.065) return smoothstep(0, 0.065, s);
      if (s < 0.09) return 1;
      return 1 - smoothstep(0.09, 0.205, s);
    };

    const primaryBlink = evalSingleBlink(localSec - 0.15);
    // ~24% of blink cycles feature an authentic Genshin-style delicate double-blink
    const isDouble = hash01(cycleIdx, characterSeed + 19.3) < 0.24;
    const secondBlink = isDouble ? evalSingleBlink(localSec - 0.44) * 0.92 : 0;
    blinkAmount = clamp(Math.max(primaryBlink, secondBlink), 0, 1);
  }

  // -------------------------------------------------------------------------
  // 3. EXPRESSION-AWARE PUPIL DILATION (LIFE & EMOTION)
  // -------------------------------------------------------------------------
  let pupilDilation = 1.0 + Math.sin(t * 2.1) * 0.028;
  if (expression === 'terkejut') {
    pupilDilation = 0.74 + Math.sin(t * 18) * 0.02;
  } else if (expression === 'marah' || expression === 'fokus') {
    pupilDilation = 0.9 + Math.sin(t * 6.5) * 0.025;
  } else if (expression === 'senang') {
    pupilDilation = 1.11 + Math.sin(t * 2.6) * 0.03;
  } else if (expression === 'lelah') {
    pupilDilation = 1.05;
  }
  if (animState === 'cast' || animState === 'attack') {
    pupilDilation *= 0.95;
  }
  pupilDilation = clamp(pupilDilation, 0.7, 1.18);

  // -------------------------------------------------------------------------
  // 4. CORNEAL SPECULAR SHINE PARALLAX & LIVING STAR TWINKLE
  // -------------------------------------------------------------------------
  // Specular highlights sit on the curved cornea: they shift smoothly with light
  // azimuth, head tilt, and subtly oppose/follow gaze for authentic wet glass depth!
  const headLightOffset = clamp(-headRotDeg * 0.032, -0.52, 0.52);
  const shineShiftX = clamp(lightAz * 0.78 + headLightOffset + gazeX * 0.22, -1.05, 1.05);
  const shineShiftY = clamp(-0.08 + gazeY * 0.16 + Math.sin(t * 1.9) * 0.06, -0.55, 0.55);

  const highEnergy =
    animState === 'cast' ||
    animState === 'attack' ||
    expression === 'fokus' ||
    expression === 'senang';

  const shinePulse =
    1.0 +
    Math.sin(t * (highEnergy ? 5.2 : 2.8)) * (highEnergy ? 0.11 : 0.065) +
    Math.cos(t * 6.7) * 0.025;

  const starTwinkle = clamp(
    (highEnergy ? 0.96 : 0.84) + Math.sin(t * 4.4 + characterSeed) * 0.18,
    0.52,
    1.18
  );

  // Subtle watery corneal micro-shimmer (Genshin "living liquid glass" sparkle)
  const shineJitterX = Math.sin(t * 6.2 + characterSeed) * 0.11;
  const shineJitterY = Math.cos(t * 5.4 + characterSeed * 1.7) * 0.09;

  const tearGleam = clamp(
    (expression === 'senang' || expression === 'terkejut' ? 0.86 : 0.68) +
      Math.sin(t * 3.1) * 0.12,
    0.45,
    0.98
  );

  return {
    gazeX,
    gazeY,
    blinkAmount,
    pupilDilation,
    shineShiftX,
    shineShiftY,
    shinePulse,
    starTwinkle,
    shineJitterX,
    shineJitterY,
    tearGleam,
  };
}
