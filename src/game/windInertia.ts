import type { RigAnimState } from '../components/sprites/shinobiRigEngine';

export interface WindInertiaInput {
  /** Frame delta time in seconds */
  dtSec: number;
  /** Active animation clip state */
  animState: RigAnimState;
  /** Internal rig hip X translation (stage px) */
  hipX: number;
  /** Internal rig hip Y translation (stage px, +Y = down) */
  hipY: number;
  /** Torso rotation (degrees) */
  torsoRot: number;
  /** Head rotation (degrees) */
  headRot: number;
  /** Lead arm + weapon sweep rotation (degrees) for attack swing shockwave detection */
  armSweepRot: number;
  /** External arena/world horizontal offset (px, e.g., battle dash or knockback) */
  worldOffsetX?: number;
  /** Character facing direction so external worldOffsetX maps cleanly to headwind sign */
  facing?: 'right' | 'left';
  /** True while frozen in hitstop impact frames (preserves cloth momentum + shockwave gust) */
  isHitstop?: boolean;
  /** Optional ambient breeze intensity multiplier (default 1.0) */
  ambientStrength?: number;
}

export interface WindInertiaChannels {
  skirtOffset: number;
  scarf1Offset: number;
  scarf2Offset: number;
  scarf3Offset: number;
  hairBackOffset: number;
  hairMidOffset: number;
  hairTipOffset: number;
  hairBangsOffset: number;
  ahogeOffset: number;
  /** Normalized airspeed metric [0..1] driving velocity-based flutter */
  airSpeedNorm: number;
  /** Signed attack/movement acceleration impulse [-1..1] */
  accelImpulseNorm: number;
}

interface SpringNodeState {
  angle: number;
  angVel: number;
}

interface SpringNodeConfig {
  stiffness: number;
  damping: number;
  /** How strongly steady horizontal velocity drags this link backward */
  velDragGain: number;
  /** How strongly sudden forward/backward acceleration snaps this link */
  accelKickGain: number;
  /** How strongly vertical velocity lifts/drops this link */
  vertLiftGain: number;
  /** How strongly torso/head pitch counter-rotates this link */
  counterPitchGain: number;
  /** How strongly attack weapon/arm swing acceleration gusts this link */
  attackGustGain: number;
  /** Velocity-scaled aero-flutter amplitude (degrees) */
  flutterAmp: number;
  /** Ambient calm breeze wave amplitude (degrees) */
  ambientAmp: number;
  /** Traveling wave phase delay along the cloth/hair chain (radians) */
  phaseLag: number;
  /** Secondary inertial coupling from parent node's angular velocity */
  parentWhipGain: number;
  /** Hard anatomical rotation clamp (±degrees) */
  minAngle: number;
  maxAngle: number;
}

type InertiaChannelKey =
  | 'skirt'
  | 'scarf1'
  | 'scarf2'
  | 'scarf3'
  | 'hairBack'
  | 'hairMid'
  | 'hairTip'
  | 'hairBangs'
  | 'ahoge';

const NODE_CONFIGS: Record<InertiaChannelKey, SpringNodeConfig> = {
  skirt: {
    stiffness: 88,
    damping: 11.5,
    velDragGain: 0.28,
    accelKickGain: 0.22,
    vertLiftGain: 0.16,
    counterPitchGain: 0.08,
    attackGustGain: 0.25,
    flutterAmp: 5.5,
    ambientAmp: 2.0,
    phaseLag: 0.62,
    parentWhipGain: 0,
    minAngle: -16,
    maxAngle: 18,
  },
  scarf1: {
    stiffness: 78,
    damping: 9.8,
    velDragGain: 0.62,
    accelKickGain: 0.56,
    vertLiftGain: 0.24,
    counterPitchGain: 0.16,
    attackGustGain: 0.62,
    flutterAmp: 8.5,
    ambientAmp: 3.4,
    phaseLag: 0.0,
    parentWhipGain: 0,
    minAngle: -26,
    maxAngle: 22,
  },
  scarf2: {
    stiffness: 64,
    damping: 8.4,
    velDragGain: 0.48,
    accelKickGain: 0.44,
    vertLiftGain: 0.26,
    counterPitchGain: 0.12,
    attackGustGain: 0.72,
    flutterAmp: 12.5,
    ambientAmp: 5.0,
    phaseLag: 0.88,
    parentWhipGain: 0.34,
    minAngle: -32,
    maxAngle: 28,
  },
  scarf3: {
    stiffness: 52,
    damping: 7.2,
    velDragGain: 0.38,
    accelKickGain: 0.36,
    vertLiftGain: 0.28,
    counterPitchGain: 0.08,
    attackGustGain: 0.85,
    flutterAmp: 16.5,
    ambientAmp: 6.8,
    phaseLag: 1.72,
    parentWhipGain: 0.42,
    minAngle: -38,
    maxAngle: 34,
  },
  hairBack: {
    stiffness: 105,
    damping: 12.6,
    velDragGain: 0.4,
    accelKickGain: 0.38,
    vertLiftGain: 0.2,
    counterPitchGain: 0.24,
    attackGustGain: 0.44,
    flutterAmp: 5.2,
    ambientAmp: 2.2,
    phaseLag: 0.28,
    parentWhipGain: 0,
    minAngle: -18,
    maxAngle: 15,
  },
  hairMid: {
    stiffness: 82,
    damping: 10.2,
    velDragGain: 0.54,
    accelKickGain: 0.48,
    vertLiftGain: 0.26,
    counterPitchGain: 0.28,
    attackGustGain: 0.56,
    flutterAmp: 8.8,
    ambientAmp: 3.8,
    phaseLag: 0.78,
    parentWhipGain: 0.32,
    minAngle: -24,
    maxAngle: 20,
  },
  hairTip: {
    stiffness: 62,
    damping: 8.0,
    velDragGain: 0.66,
    accelKickGain: 0.58,
    vertLiftGain: 0.32,
    counterPitchGain: 0.22,
    attackGustGain: 0.74,
    flutterAmp: 13.5,
    ambientAmp: 6.2,
    phaseLag: 1.48,
    parentWhipGain: 0.44,
    minAngle: -30,
    maxAngle: 26,
  },
  hairBangs: {
    stiffness: 150,
    damping: 16.0,
    velDragGain: 0.16,
    accelKickGain: 0.14,
    vertLiftGain: 0.1,
    counterPitchGain: 0.12,
    attackGustGain: 0.16,
    flutterAmp: 2.4,
    ambientAmp: 1.5,
    phaseLag: 0.2,
    parentWhipGain: 0,
    minAngle: -4.2,
    maxAngle: 4.2,
  },
  ahoge: {
    stiffness: 70,
    damping: 6.8,
    velDragGain: 0.52,
    accelKickGain: 0.54,
    vertLiftGain: 0.3,
    counterPitchGain: 0.24,
    attackGustGain: 0.68,
    flutterAmp: 10.5,
    ambientAmp: 4.6,
    phaseLag: 0.42,
    parentWhipGain: 0,
    minAngle: -24,
    maxAngle: 22,
  },
};

const CHANNEL_KEYS: InertiaChannelKey[] = [
  'skirt',
  'scarf1',
  'scarf2',
  'scarf3',
  'hairBack',
  'hairMid',
  'hairTip',
  'hairBangs',
  'ahoge',
];

const PARENT_LINK: Partial<Record<InertiaChannelKey, InertiaChannelKey>> = {
  scarf2: 'scarf1',
  scarf3: 'scarf2',
  hairMid: 'hairBack',
  hairTip: 'hairMid',
};

const ZERO_CHANNELS: WindInertiaChannels = {
  skirtOffset: 0,
  scarf1Offset: 0,
  scarf2Offset: 0,
  scarf3Offset: 0,
  hairBackOffset: 0,
  hairMidOffset: 0,
  hairTipOffset: 0,
  hairBangsOffset: 0,
  ahogeOffset: 0,
  airSpeedNorm: 0,
  accelImpulseNorm: 0,
};

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

/**
 * Baseline locomotion airspeed (px/s in character forward direction) for cyclic in-place
 * animations (`walk`, `run`) where the sprite cycles on the spot even when `worldOffsetX`
 * is constant (e.g., in previews, studios, or steady dashes).
 */
function getBaseLocomotionAirspeed(animState: RigAnimState): number {
  switch (animState) {
    case 'static_fullbody':
      return 0;
    case 'run':
      return 240;
    case 'dodge':
      return -190;
    case 'walk':
      return 85;
    case 'attack':
      return 125;
    case 'cast':
      return 95;
    case 'guard_seal':
      return 38;
    case 'crouch_charge':
      return 64;
    case 'surge_coil':
      return 135;
    case 'aerial_leap':
      return 215;
    case 'ground_slam':
      return 165;
    case 'ragdoll_combo':
      return 145;
    case 'hit':
      return -145;
    case 'win':
      return 45;
    default:
      return 0;
  }
}

/** Smooth cubic Hermite scalar interpolation between previous and current spring samples */
function hermiteBlend(
  p0: number,
  v0: number,
  p1: number,
  v1: number,
  dt: number,
  alpha: number
): number {
  const t = clamp(alpha, 0, 1);
  const t2 = t * t;
  const t3 = t2 * t;
  const h00 = 2 * t3 - 3 * t2 + 1;
  const h10 = t3 - 2 * t2 + t;
  const h01 = -2 * t3 + 3 * t2;
  const h11 = t3 - t2;
  return h00 * p0 + h10 * (v0 * dt) + h01 * p1 + h11 * (v1 * dt);
}

/**
 * `WindInertia` — Real-Time 30 FPS Directional Hair & Cape Physics Engine.
 *
 * Tracks live character 2D linear velocity (`vx`, `vy`), acceleration (`ax`, `ay`),
 * facing-direction turns, and attack swing rotational acceleration (`torsoRot` + `armSweepRot`),
 * driving a 2-substepped hierarchical spring-damper chain with Hermite angular smoothing
 * for silky Genshin-style hair (`hairBack -> hairMid -> hairTip`, bangs, ahoge) and cape/scarf flow.
 */
export class WindInertia {
  private initialized = false;
  private prevX = 0;
  private prevY = 0;
  private prevTorso = 0;
  private prevHead = 0;
  private prevArm = 0;
  private prevFacing: 'right' | 'left' = 'right';

  // Smoothed kinematics (eliminates abrupt velocity spikes while staying responsive)
  private smoothVx = 0;
  private smoothVy = 0;
  private smoothAx = 0;
  private smoothAy = 0;
  private smoothArmVel = 0;
  private smoothAttackAccel = 0;
  private turnWhipImpulse = 0;

  // Continuous traveling-wave phase accumulators (accelerate smoothly with airspeed!)
  private ambientPhase = 0;
  private flutterPhase = 0;
  private hitstopSurge = 0;

  private nodes: Record<InertiaChannelKey, SpringNodeState>;
  private prevNodes: Record<InertiaChannelKey, SpringNodeState>;

  constructor() {
    this.nodes = this.createZeroNodes();
    this.prevNodes = this.createZeroNodes();
  }

  private createZeroNodes(): Record<InertiaChannelKey, SpringNodeState> {
    return {
      skirt: { angle: 0, angVel: 0 },
      scarf1: { angle: 0, angVel: 0 },
      scarf2: { angle: 0, angVel: 0 },
      scarf3: { angle: 0, angVel: 0 },
      hairBack: { angle: 0, angVel: 0 },
      hairMid: { angle: 0, angVel: 0 },
      hairTip: { angle: 0, angVel: 0 },
      hairBangs: { angle: 0, angVel: 0 },
      ahoge: { angle: 0, angVel: 0 },
    };
  }

  public reset(): void {
    this.initialized = false;
    this.smoothVx = 0;
    this.smoothVy = 0;
    this.smoothAx = 0;
    this.smoothAy = 0;
    this.smoothArmVel = 0;
    this.smoothAttackAccel = 0;
    this.turnWhipImpulse = 0;
    this.hitstopSurge = 0;
    this.nodes = this.createZeroNodes();
    this.prevNodes = this.createZeroNodes();
  }

  /**
   * Advances the `WindInertia` simulation by one fixed 30 FPS step (with 2 internal
   * physics substeps + Hermite output smoothing) and returns phase-lagged secondary
   * rotation offsets for hair, bangs, ahoge, cape/scarf segments, and skirt.
   */
  public step(input: WindInertiaInput): WindInertiaChannels {
    if (input.animState === 'dead' || input.animState === 'static_fullbody') {
      this.reset();
      return ZERO_CHANNELS;
    }

    const dt = clamp(input.dtSec, 0.004, 0.045);
    const currentFacing = input.facing ?? 'right';
    const facingSign = currentFacing === 'left' ? -1 : 1;
    // Combine internal rig lunge (`hipX`) with external arena dash (`worldOffsetX`)
    const effectiveX = input.hipX + (input.worldOffsetX ?? 0) * facingSign * 0.65;
    const effectiveY = input.hipY;

    if (!this.initialized) {
      this.initialized = true;
      this.prevX = effectiveX;
      this.prevY = effectiveY;
      this.prevTorso = input.torsoRot;
      this.prevHead = input.headRot;
      this.prevArm = input.armSweepRot;
      this.prevFacing = currentFacing;
    }

    // Detect sudden character turn-around to trigger natural Genshin hair & cape whip follow-through
    if (currentFacing !== this.prevFacing) {
      this.turnWhipImpulse = clamp(this.turnWhipImpulse + 1.15, -1.6, 1.6);
      this.prevFacing = currentFacing;
    } else {
      this.turnWhipImpulse *= Math.exp(-dt * 8.5);
    }

    // 1. Measure instantaneous 2D velocities & accelerations from character + attack motion
    const rawVx = input.isHitstop ? 0 : (effectiveX - this.prevX) / dt;
    const rawVy = input.isHitstop ? 0 : (effectiveY - this.prevY) / dt;
    const rawTorsoVel = input.isHitstop ? 0 : (input.torsoRot - this.prevTorso) / dt;
    const rawArmVel = input.isHitstop ? 0 : (input.armSweepRot - this.prevArm) / dt;

    this.prevX = effectiveX;
    this.prevY = effectiveY;
    this.prevTorso = input.torsoRot;
    this.prevHead = input.headRot;
    this.prevArm = input.armSweepRot;

    const baseAirspeed = getBaseLocomotionAirspeed(input.animState);
    const combinedVx = clamp(rawVx + baseAirspeed, -720, 720);
    const combinedVy = clamp(rawVy, -640, 640);

    // Smooth kinematic filtering prevents frame-boundary jitter while keeping punchy acceleration
    const velAlpha = 1 - Math.exp(-dt * 16.5);
    const prevSmoothVx = this.smoothVx;
    const prevSmoothVy = this.smoothVy;
    const prevSmoothArmVel = this.smoothArmVel;

    this.smoothVx += (combinedVx - this.smoothVx) * velAlpha;
    this.smoothVy += (combinedVy - this.smoothVy) * velAlpha;
    this.smoothArmVel += (clamp(rawArmVel, -1500, 1500) - this.smoothArmVel) * velAlpha;

    const rawAx = clamp((this.smoothVx - prevSmoothVx) / dt, -3800, 3800);
    const rawAy = clamp((this.smoothVy - prevSmoothVy) / dt, -3200, 3200);
    const rawArmAccel = clamp((this.smoothArmVel - prevSmoothArmVel) / dt, -9200, 9200);

    const accelAlpha = 1 - Math.exp(-dt * 11.5);
    this.smoothAx += (rawAx - this.smoothAx) * accelAlpha;
    this.smoothAy += (rawAy - this.smoothAy) * accelAlpha;

    // Attack swing, aerial dive & ground slam kinetic surge
    const isCombatSwing =
      input.animState === 'attack' ||
      input.animState === 'cast' ||
      input.animState === 'aerial_leap' ||
      input.animState === 'ground_slam' ||
      input.animState === 'surge_coil' ||
      input.animState === 'ragdoll_combo';
    const swingEnergy = isCombatSwing
      ? clamp(
          (Math.abs(rawArmAccel) / 5000 + Math.abs(rawTorsoVel) / 460) *
            (rawArmVel >= 0 ? -1 : 0.72),
          -1.65,
          1.45
        )
      : 0;
    this.smoothAttackAccel += (swingEnergy - this.smoothAttackAccel) * (1 - Math.exp(-dt * 14));

    // Hitstop impact shockwave: sudden freeze converts kinetic energy into a crisp cloth billow
    if (input.isHitstop) {
      this.hitstopSurge = Math.min(1.4, this.hitstopSurge + dt * 16);
    } else {
      this.hitstopSurge *= Math.exp(-dt * 10.5);
    }

    // 2. Velocity-Based Flutter Frequency & Amplitude
    const airSpeedMag =
      Math.hypot(this.smoothVx, this.smoothVy * 0.85) +
      Math.abs(rawTorsoVel) * 0.35 +
      Math.abs(this.smoothArmVel) * 0.14;
    const airSpeedNorm = clamp(airSpeedMag / 340, 0, 1.35);
    const accelImpulseNorm = clamp(this.smoothAx / 1800, -1.25, 1.25);

    const ambientStrength = input.ambientStrength ?? 1.0;
    const isEnergyFlowState =
      input.animState === 'cast' ||
      input.animState === 'guard_seal' ||
      input.animState === 'crouch_charge' ||
      input.animState === 'surge_coil';
    this.ambientPhase += dt * (2.55 + (isEnergyFlowState ? 1.1 : 0));
    this.flutterPhase += dt * (4.0 + airSpeedNorm * 11.2 + this.hitstopSurge * 6.0);

    // Directional forces (negative angle = trails gracefully behind facing direction)
    const dragForce = clamp(-this.smoothVx / 21, -25, 25);
    const accelKickForce = clamp(
      -this.smoothAx / 145 - this.turnWhipImpulse * 14.5,
      -24,
      24
    );
    // Vertical inertia: leaping upward (-vy) pulls hair/cape downward-back; landing (+vy / -ay) billows up!
    const vertLiftForce = clamp(this.smoothVy / 30 - this.smoothAy / 420, -14, 15);
    const counterPitchForce = clamp(-(input.torsoRot * 0.22 + input.headRot * 0.2), -11, 11);
    const attackGustForce =
      this.smoothAttackAccel * 12.2 - this.hitstopSurge * 9.2;

    // Save previous spring state for Hermite angular interpolation
    for (const key of CHANNEL_KEYS) {
      this.prevNodes[key].angle = this.nodes[key].angle;
      this.prevNodes[key].angVel = this.nodes[key].angVel;
    }

    // 3. 2-Substepped semi-implicit Euler spring integration (silky stable at 30 FPS!)
    const subSteps = 2;
    const subDt = dt / subSteps;

    for (let s = 0; s < subSteps; s++) {
      const prevAngVels: Record<InertiaChannelKey, number> = {
        skirt: this.nodes.skirt.angVel,
        scarf1: this.nodes.scarf1.angVel,
        scarf2: this.nodes.scarf2.angVel,
        scarf3: this.nodes.scarf3.angVel,
        hairBack: this.nodes.hairBack.angVel,
        hairMid: this.nodes.hairMid.angVel,
        hairTip: this.nodes.hairTip.angVel,
        hairBangs: this.nodes.hairBangs.angVel,
        ahoge: this.nodes.ahoge.angVel,
      };

      for (const key of CHANNEL_KEYS) {
        const cfg = NODE_CONFIGS[key];
        const node = this.nodes[key];

        // Ambient natural mountain breeze (Genshin-inspired gentle idle hair & cape drift)
        const ambientWave =
          (Math.sin(this.ambientPhase - cfg.phaseLag) * 0.72 +
            Math.sin(this.ambientPhase * 0.46 - cfg.phaseLag * 0.62 + 1.85) * 0.28) *
          cfg.ambientAmp *
          ambientStrength;

        // Velocity-driven aerodynamic flutter
        const flutterIntensity = clamp(
          airSpeedNorm * 0.85 + Math.abs(accelImpulseNorm) * 0.4 + this.hitstopSurge * 0.52,
          0,
          1.45
        );
        const flutterWave =
          (Math.sin(this.flutterPhase - cfg.phaseLag * 1.45) * 0.68 +
            Math.sin(this.flutterPhase * 1.72 - cfg.phaseLag * 2.1 + 0.85) * 0.32) *
          cfg.flutterAmp *
          flutterIntensity;

        const targetAngle = clamp(
          dragForce * cfg.velDragGain +
            accelKickForce * cfg.accelKickGain +
            vertLiftForce * cfg.vertLiftGain +
            counterPitchForce * cfg.counterPitchGain +
            attackGustForce * cfg.attackGustGain +
            ambientWave +
            flutterWave,
          cfg.minAngle,
          cfg.maxAngle
        );

        const parentKey = PARENT_LINK[key];
        const parentWhip = parentKey ? -prevAngVels[parentKey] * cfg.parentWhipGain : 0;

        const springAcc =
          (targetAngle - node.angle) * cfg.stiffness -
          node.angVel * cfg.damping +
          parentWhip * 9.2;

        node.angVel += springAcc * subDt;
        node.angle += node.angVel * subDt;

        if (node.angle < cfg.minAngle) {
          node.angle = cfg.minAngle;
          if (node.angVel < 0) node.angVel *= -0.22;
        } else if (node.angle > cfg.maxAngle) {
          node.angle = cfg.maxAngle;
          if (node.angVel > 0) node.angVel *= -0.22;
        }
      }
    }

    // 4. Hermite cubic angular interpolation smooths the 30 FPS output silhouette organically
    const smoothOut = (key: InertiaChannelKey): number => {
      const cfg = NODE_CONFIGS[key];
      const p0 = this.prevNodes[key];
      const p1 = this.nodes[key];
      return clamp(
        hermiteBlend(p0.angle, p0.angVel, p1.angle, p1.angVel, dt, 0.82),
        cfg.minAngle,
        cfg.maxAngle
      );
    };

    return {
      skirtOffset: smoothOut('skirt'),
      scarf1Offset: smoothOut('scarf1'),
      scarf2Offset: smoothOut('scarf2'),
      scarf3Offset: smoothOut('scarf3'),
      hairBackOffset: smoothOut('hairBack'),
      hairMidOffset: smoothOut('hairMid'),
      hairTipOffset: smoothOut('hairTip'),
      hairBangsOffset: smoothOut('hairBangs'),
      ahogeOffset: smoothOut('ahoge'),
      airSpeedNorm: clamp(airSpeedNorm, 0, 1),
      accelImpulseNorm: clamp(accelImpulseNorm, -1, 1),
    };
  }
}

/**
 * Stateless analytical evaluator for scrubbed/static poses (when `useShinobiRigPose`
 * is paused or rendering a single keyframe snapshot) using clip finite-difference
 * velocity & acceleration derivatives.
 */
export function evaluateWindInertiaStateless(params: {
  tSec: number;
  animState: RigAnimState;
  vx: number;
  vy: number;
  ax: number;
  armAccel: number;
  torsoRot: number;
  headRot: number;
  isHitstop?: boolean;
}): WindInertiaChannels {
  if (params.animState === 'dead' || params.animState === 'static_fullbody') {
    return ZERO_CHANNELS;
  }

  const totalVx = clamp(params.vx + getBaseLocomotionAirspeed(params.animState), -680, 680);
  const airSpeedNorm = clamp(Math.hypot(totalVx, params.vy * 0.7) / 340, 0, 1.25);
  const accelNorm = clamp(params.ax / 1800, -1.2, 1.2);
  const dragForce = clamp(-totalVx / 22, -24, 24);
  const accelKickForce = clamp(-params.ax / 160, -20, 20);
  const vertLiftForce = clamp(params.vy / 40, -10, 10);
  const counterPitch = clamp(-(params.torsoRot * 0.2 + params.headRot * 0.18), -9, 9);
  const attackGust =
    clamp(-params.armAccel / 520, -12, 12) + (params.isHitstop ? -9.0 : 0);

  const t = Math.max(0, params.tSec);
  const flutterFreq = 4.2 + airSpeedNorm * 10.5;
  const flutterScale = clamp(airSpeedNorm * 0.82 + Math.abs(accelNorm) * 0.35, 0, 1.3);

  const evalNode = (key: InertiaChannelKey): number => {
    const cfg = NODE_CONFIGS[key];
    const ambient =
      t > 0
        ? (Math.sin(t * 2.65 - cfg.phaseLag) * 0.72 +
            Math.sin(t * 1.18 - cfg.phaseLag * 0.6 + 1.9) * 0.28) *
          cfg.ambientAmp
        : 0;
    const flutter =
      t > 0
        ? (Math.sin(t * flutterFreq - cfg.phaseLag * 1.45) * 0.68 +
            Math.sin(t * flutterFreq * 1.73 - cfg.phaseLag * 2.1 + 0.85) * 0.32) *
          cfg.flutterAmp *
          flutterScale
        : 0;

    return clamp(
      dragForce * cfg.velDragGain +
        accelKickForce * cfg.accelKickGain +
        vertLiftForce * cfg.vertLiftGain +
        counterPitch * cfg.counterPitchGain +
        attackGust * cfg.attackGustGain +
        ambient +
        flutter,
      cfg.minAngle,
      cfg.maxAngle
    );
  };

  return {
    skirtOffset: evalNode('skirt'),
    scarf1Offset: evalNode('scarf1'),
    scarf2Offset: evalNode('scarf2'),
    scarf3Offset: evalNode('scarf3'),
    hairBackOffset: evalNode('hairBack'),
    hairMidOffset: evalNode('hairMid'),
    hairTipOffset: evalNode('hairTip'),
    hairBangsOffset: evalNode('hairBangs'),
    ahogeOffset: evalNode('ahoge'),
    airSpeedNorm: clamp(airSpeedNorm, 0, 1),
    accelImpulseNorm: clamp(accelNorm, -1, 1),
  };
}
