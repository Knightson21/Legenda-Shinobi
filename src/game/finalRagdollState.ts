import {
  buildSolvedFromRagdoll,
  createRagdollState,
  type ModularRigAnimationSample,
  type ModularRigBlueprint,
  type MonsterLocomotionArchetype,
  type RagdollBoneBody,
  type RagdollState,
  type SolvedBoneTransform,
} from './modularRigSystem';
import type {
  FinalRagdollFallStyle,
  FinalRagdollTrigger,
  MonsterPartSlot,
} from './types';

export interface FinalRagdollDustPuff {
  x: number;
  y: number;
  alpha: number;
  radius: number;
  spread: number;
}

export interface FinalRagdollWoundAnchor {
  x: number;
  y: number;
  slot: MonsterPartSlot;
}

export interface FinalRagdollSnapshot {
  solvedBones: SolvedBoneTransform[];
  fallStyle: FinalRagdollFallStyle;
  collapseTitle: string;
  collapseSummary: string;
  rootX: number;
  rootY: number;
  rootAngle: number;
  elapsedSec: number;
  settleProgress: number;
  isSettled: boolean;
  dustPuff: FinalRagdollDustPuff;
  woundAnchor: FinalRagdollWoundAnchor | null;
  detachedBoneIds: string[];
}

export interface FinalRagdollProfile {
  fallStyle: FinalRagdollFallStyle;
  title: string;
  summary: string;
  /** Target resting torso rotation in degrees (+ = supine/backward, - = prone/forward) */
  restTiltDeg: number;
  /** Initial linear impulse on root torso */
  rootImpulseVx: number;
  rootImpulseVy: number;
  /** Initial rotational torque on root torso (deg/s) */
  rootImpulseAngVel: number;
  /** Gravity scale tuned per archetype + collapse style */
  gravity: number;
  /** Floor bounce restitution (0..1) */
  restitution: number;
  /** Ground slide damping */
  groundFriction: number;
  /** Whether to snap & fling distal tail debris independently on KO */
  detachTailDebris: boolean;
  /** Specific bone angular impulses (deg/s) to sell the directional anatomy of the fall */
  boneImpulses: {
    neck: number;
    head: number;
    armNear: number;
    armNearLower: number;
    armFar: number;
    armFarLower: number;
    legNear: number;
    legNearLower: number;
    legFar: number;
    legFarLower: number;
    wingNear: number;
    wingNearOuter: number;
    wingFar: number;
    wingFarOuter: number;
    tail: number;
    tailTip: number;
  };
}

/**
 * Deterministic PRNG (Mulberry32) so both the live Battle Arena and the Victory
 * showcase replay the exact same collapse arc for a given KO while keeping every
 * defeat organically distinct.
 */
function createSeededRandom(seed: number): () => number {
  let a = (seed >>> 0) || 0x9e3779b9;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashStringSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function resolveFallStyleFromPart(
  lastDestroyedPartSlot: MonsterPartSlot | null | undefined
): FinalRagdollFallStyle {
  if (lastDestroyedPartSlot === 'head') return 'head_whiplash';
  if (lastDestroyedPartSlot === 'body') return 'body_crumple';
  if (lastDestroyedPartSlot === 'tail') return 'tail_topple';
  return 'kinetic_knockback';
}

export function describeFinalRagdollCollapse(
  trigger?: FinalRagdollTrigger | null
): { title: string; detail: string } {
  const style = trigger?.fallStyle ?? resolveFallStyleFromPart(trigger?.lastDestroyedPartSlot);
  const partName = trigger?.lastDestroyedPartName;

  switch (style) {
    case 'head_whiplash':
      return {
        title: 'Terjengkang Mundur',
        detail: partName
          ? `Hantaman terakhir menghancurkan ${partName}`
          : 'Kehilangan keseimbangan kepala & jatuh telentang',
      };
    case 'body_crumple':
      return {
        title: 'Ambruk Terjerembab',
        detail: partName
          ? `Inti pertahanan runtuh usai ${partName} pecah`
          : 'Tubuh merosot tumbang ke depan ke tanah arena',
      };
    case 'tail_topple':
      return {
        title: 'Terguling Hilang Keseimbangan',
        detail: partName
          ? `Penyeimbang putus saat ${partName} hancur`
          : 'Berputar kehilangan tumpuan ekor & terguling miring',
      };
    case 'kinetic_knockback':
    default:
      return {
        title: 'Terhempas Tumbang',
        detail: partName
          ? `Tumbang berat setelah kerusakan pada ${partName}`
          : 'Tumbang dinamis mengikuti arah dorongan serangan terakhir',
      };
  }
}

export function createFinalRagdollTrigger(params: {
  unitUid: string;
  lastDestroyedPartSlot: MonsterPartSlot | null;
  lastDestroyedPartName?: string;
  brokenSlots: MonsterPartSlot[];
  damage: number;
  maxHp: number;
  roundNum?: number;
  battleSeed?: number;
  isCrit?: boolean;
  brokenOnFinishingBlow?: boolean;
}): FinalRagdollTrigger {
  const fallStyle = resolveFallStyleFromPart(params.lastDestroyedPartSlot);
  const uidHash = hashStringSeed(
    `${params.unitUid}_${params.lastDestroyedPartSlot ?? 'none'}_${params.lastDestroyedPartName ?? ''}`
  );
  const impactSeed =
    (uidHash ^
      Math.imul((params.battleSeed ?? 1) + 17, 2654435761) ^
      Math.imul((params.roundNum ?? 1) + 31, 1597334677) ^
      Math.imul(Math.max(1, Math.round(params.damage)), 3812015801)) >>>
    0;

  const dmgRatio = params.maxHp > 0 ? params.damage / params.maxHp : 0.25;
  const basePower = 0.92 + Math.min(0.45, dmgRatio * 0.9);
  const critBoost = params.isCrit ? 0.16 : 0;
  const breakBoost = params.brokenOnFinishingBlow ? 0.18 : 0;

  return {
    lastDestroyedPartSlot: params.lastDestroyedPartSlot,
    lastDestroyedPartName: params.lastDestroyedPartName,
    brokenSlots: Array.from(new Set(params.brokenSlots)),
    fallStyle,
    impactSeed: impactSeed || 1337,
    impactPower: Number(Math.min(1.48, Math.max(0.85, basePower + critBoost + breakBoost)).toFixed(2)),
    brokenOnFinishingBlow: Boolean(params.brokenOnFinishingBlow),
  };
}

function getArchetypePhysicsModifiers(archetype: MonsterLocomotionArchetype): {
  gravityScale: number;
  massScale: number;
  bounceScale: number;
  wingDrag: number;
} {
  switch (archetype) {
    case 'heavy_bruiser':
      return { gravityScale: 1.18, massScale: 1.25, bounceScale: 0.72, wingDrag: 1.0 };
    case 'winged_predator':
      return { gravityScale: 0.88, massScale: 0.88, bounceScale: 0.92, wingDrag: 0.84 };
    case 'serpentine_leviathan':
      return { gravityScale: 0.94, massScale: 0.92, bounceScale: 0.86, wingDrag: 0.92 };
    case 'raptor_biped':
      return { gravityScale: 1.04, massScale: 0.84, bounceScale: 1.12, wingDrag: 1.0 };
    case 'agile_quadruped':
    default:
      return { gravityScale: 1.06, massScale: 0.9, bounceScale: 1.04, wingDrag: 1.0 };
  }
}

export function buildFinalRagdollProfile(
  blueprint: ModularRigBlueprint,
  trigger: FinalRagdollTrigger
): FinalRagdollProfile {
  const rand = createSeededRandom(trigger.impactSeed);
  const jitter = (min: number, max: number) => min + rand() * (max - min);
  const power = trigger.impactPower;
  const arch = getArchetypePhysicsModifiers(blueprint.locomotionArchetype);
  const desc = describeFinalRagdollCollapse(trigger);

  if (trigger.fallStyle === 'head_whiplash') {
    // Head destroyed last: dramatic upward-backward cranial snap -> supine back-tumble
    return {
      fallStyle: 'head_whiplash',
      title: desc.title,
      summary: desc.detail,
      restTiltDeg: jitter(74, 92),
      rootImpulseVx: jitter(135, 195) * power / arch.massScale,
      rootImpulseVy: -jitter(135, 185) * power,
      rootImpulseAngVel: jitter(225, 295) * power,
      gravity: 760 * arch.gravityScale,
      restitution: 0.34 * arch.bounceScale,
      groundFriction: 0.09,
      detachTailDebris: false,
      boneImpulses: {
        neck: jitter(220, 310) * power,
        head: jitter(280, 390) * power,
        armNear: -jitter(190, 260) * power,
        armNearLower: -jitter(230, 320) * power,
        armFar: -jitter(140, 210) * power,
        armFarLower: -jitter(180, 250) * power,
        legNear: jitter(120, 185) * power,
        legNearLower: -jitter(155, 225) * power,
        legFar: jitter(85, 145) * power,
        legFarLower: -jitter(115, 175) * power,
        wingNear: -jitter(210, 290) * power,
        wingNearOuter: -jitter(270, 360) * power,
        wingFar: jitter(170, 240) * power,
        wingFarOuter: jitter(220, 300) * power,
        tail: -jitter(140, 210) * power,
        tailTip: -jitter(220, 310) * power,
      },
    };
  }

  if (trigger.fallStyle === 'body_crumple') {
    // Core/body armor destroyed last: structural collapse -> heavy forward face-plant crumple
    return {
      fallStyle: 'body_crumple',
      title: desc.title,
      summary: desc.detail,
      restTiltDeg: -jitter(66, 84),
      rootImpulseVx: -jitter(52, 98) * power / arch.massScale,
      rootImpulseVy: jitter(65, 115) * power,
      rootImpulseAngVel: -jitter(210, 275) * power,
      gravity: 840 * arch.gravityScale,
      restitution: 0.24 * arch.bounceScale,
      groundFriction: 0.06,
      detachTailDebris: false,
      boneImpulses: {
        neck: -jitter(165, 235) * power,
        head: -jitter(195, 275) * power,
        armNear: jitter(175, 245) * power,
        armNearLower: jitter(210, 290) * power,
        armFar: jitter(120, 185) * power,
        armFarLower: jitter(145, 215) * power,
        legNear: -jitter(155, 220) * power,
        legNearLower: jitter(180, 250) * power,
        legFar: -jitter(110, 175) * power,
        legFarLower: jitter(140, 210) * power,
        wingNear: jitter(185, 260) * power,
        wingNearOuter: jitter(245, 335) * power,
        wingFar: -jitter(135, 200) * power,
        wingFarOuter: -jitter(185, 265) * power,
        tail: jitter(165, 235) * power,
        tailTip: jitter(240, 330) * power,
      },
    };
  }

  if (trigger.fallStyle === 'tail_topple') {
    // Tail / counterweight destroyed last: off-balance twist, sideways topple + severed tail tip debris
    const rollSign = rand() > 0.42 ? -1 : 1;
    return {
      fallStyle: 'tail_topple',
      title: desc.title,
      summary: desc.detail,
      restTiltDeg: rollSign * jitter(54, 72),
      rootImpulseVx: jitter(105, 165) * power / arch.massScale,
      rootImpulseVy: -jitter(90, 138) * power,
      rootImpulseAngVel: rollSign * jitter(245, 330) * power,
      gravity: 780 * arch.gravityScale,
      restitution: 0.38 * arch.bounceScale,
      groundFriction: 0.11,
      detachTailDebris: true,
      boneImpulses: {
        neck: -rollSign * jitter(150, 220) * power,
        head: -rollSign * jitter(190, 265) * power,
        armNear: rollSign * jitter(220, 295) * power,
        armNearLower: -rollSign * jitter(180, 255) * power,
        armFar: -rollSign * jitter(180, 245) * power,
        armFarLower: rollSign * jitter(155, 220) * power,
        legNear: rollSign * jitter(190, 265) * power,
        legNearLower: -rollSign * jitter(215, 290) * power,
        legFar: -rollSign * jitter(140, 205) * power,
        legFarLower: rollSign * jitter(170, 235) * power,
        wingNear: rollSign * jitter(250, 330) * power,
        wingNearOuter: -rollSign * jitter(230, 315) * power,
        wingFar: -rollSign * jitter(200, 280) * power,
        wingFarOuter: rollSign * jitter(210, 290) * power,
        tail: jitter(250, 350) * power,
        tailTip: jitter(340, 460) * power,
      },
    };
  }

  // Dynamic fallback when no body part broke: seeded knockback collapse (never static!)
  const fallBack = rand() > 0.35;
  const dir = fallBack ? 1 : -1;
  return {
    fallStyle: 'kinetic_knockback',
    title: desc.title,
    summary: desc.detail,
    restTiltDeg: dir * jitter(64, 82),
    rootImpulseVx: jitter(95, 155) * power / arch.massScale,
    rootImpulseVy: -jitter(82, 132) * power,
    rootImpulseAngVel: dir * jitter(175, 245) * power,
    gravity: 790 * arch.gravityScale,
    restitution: 0.32 * arch.bounceScale,
    groundFriction: 0.08,
    detachTailDebris: false,
    boneImpulses: {
      neck: dir * jitter(130, 195) * power,
      head: dir * jitter(165, 235) * power,
      armNear: -dir * jitter(145, 215) * power,
      armNearLower: -dir * jitter(175, 245) * power,
      armFar: dir * jitter(110, 175) * power,
      armFarLower: dir * jitter(135, 200) * power,
      legNear: dir * jitter(125, 185) * power,
      legNearLower: -dir * jitter(145, 210) * power,
      legFar: -dir * jitter(95, 155) * power,
      legFarLower: dir * jitter(120, 180) * power,
      wingNear: -dir * jitter(160, 230) * power,
      wingNearOuter: -dir * jitter(210, 290) * power,
      wingFar: dir * jitter(130, 195) * power,
      wingFarOuter: dir * jitter(175, 245) * power,
      tail: -dir * jitter(150, 225) * power,
      tailTip: -dir * jitter(210, 300) * power,
    },
  };
}

/**
 * =========================================================================
 * FINAL RAGDOLL STATE CONTROLLER
 * Real-time directional collapse & living post-KO settling engine driven by
 * the monster's last destroyed body part (`head`, `body`, `tail`, or `none`).
 *
 * Features:
 * - Biomechanically distinct fall arcs (head whiplash supine collapse,
 *   body core face-plant crumple, tail counterweight topple with detached
 *   tail debris, or seeded kinetic knockback).
 * - Floor collision for root pelvis AND child bone tips so limbs drape
 *   realistically across the arena ground instead of clipping underground.
 * - Impact dust puff burst on ground slam.
 * - Subtle living post-KO micro-settle (faint defeated breathing heave +
 *   breeze drift on distal wings/tails) so the Victory screen is never static.
 * =========================================================================
 */
export class FinalRagdollState {
  readonly blueprint: ModularRigBlueprint;
  readonly trigger: FinalRagdollTrigger;
  readonly profile: FinalRagdollProfile;

  private ragdoll: RagdollState;
  private rand: () => number;
  private elapsedSec = 0;
  private impactCount = 0;
  private dustAlpha = 0;
  private dustX: number;
  private dustY: number;
  private dustSpread = 0;
  private settleProgress = 0;
  private detachedBoneIds: string[] = [];
  private microPhaseOffset: number;

  constructor(
    blueprint: ModularRigBlueprint,
    trigger: FinalRagdollTrigger,
    initialPose?: ModularRigAnimationSample | null
  ) {
    this.blueprint = blueprint;
    this.trigger = trigger;
    this.profile = buildFinalRagdollProfile(blueprint, trigger);
    this.rand = createSeededRandom(trigger.impactSeed ^ 0x51f15e2d);
    this.microPhaseOffset = this.rand() * Math.PI * 2;

    this.ragdoll = createRagdollState(blueprint);
    this.dustX = blueprint.rootX;
    this.dustY = blueprint.floorY;

    // Seed initial ragdoll pose from the monster's live pose right at the KO hit
    if (initialPose) {
      this.ragdoll.rootX = blueprint.rootX + initialPose.rootOffsetX;
      this.ragdoll.rootY = blueprint.rootY + initialPose.rootOffsetY;
      this.ragdoll.rootAngle = initialPose.angles.torso ?? 0;
      for (const b of blueprint.bones) {
        const body = this.ragdoll.bodies[b.id];
        if (!body) continue;
        body.angle = initialPose.angles[b.id] ?? 0;
      }
    }

    // Mark all broken slots visually on their corresponding bones
    const brokenSlotSet = new Set(trigger.brokenSlots);
    if (trigger.lastDestroyedPartSlot) {
      brokenSlotSet.add(trigger.lastDestroyedPartSlot);
    }
    for (const b of blueprint.bones) {
      const body = this.ragdoll.bodies[b.id];
      if (body && brokenSlotSet.has(b.partSlot)) {
        body.broken = true;
      }
    }

    this.applyInitialCollapseImpulses();
  }

  private applyInitialCollapseImpulses() {
    const p = this.profile;
    this.ragdoll.rootVx = p.rootImpulseVx;
    this.ragdoll.rootVy = p.rootImpulseVy;
    this.ragdoll.rootAngVel = p.rootImpulseAngVel;

    const imp = p.boneImpulses;
    for (const b of this.blueprint.bones) {
      const body = this.ragdoll.bodies[b.id];
      if (!body || !b.parentId) continue;

      const mapped = (imp as Record<string, number>)[b.id];
      const jitter = (this.rand() - 0.5) * 90;
      body.angVel = (mapped ?? p.rootImpulseAngVel * 0.75) + jitter;
    }

    // If tail / counterweight broke last (or tail broke on finishing blow), snap distal tail debris!
    if (p.detachTailDebris) {
      this.detachDistalTailDebris();
    }
  }

  private detachDistalTailDebris() {
    const preSolved = buildSolvedFromRagdoll(this.ragdoll, this.blueprint);
    const solvedMap = new Map(preSolved.map((s) => [s.def.id, s]));

    // Prefer detaching outer `tailTip` first so the main tail base stays attached cleanly;
    // fall back to single-segment `tail` bone only if it is explicitly detachable.
    const candidate =
      this.blueprint.bones.find((b) => b.id === 'tailTip' && b.detachable) ??
      this.blueprint.bones.find((b) => b.id === 'tail' && b.detachable);

    if (!candidate) return;
    const body = this.ragdoll.bodies[candidate.id];
    const solved = solvedMap.get(candidate.id);
    if (!body || !solved || body.detached) return;

    body.detached = true;
    body.broken = true;
    body.x = solved.worldX;
    body.y = solved.worldY;
    body.angle = solved.worldAngle;
    body.vx = 125 + this.rand() * 85;
    body.vy = -(185 + this.rand() * 85);
    body.angVel = (this.rand() > 0.5 ? 1 : -1) * (340 + this.rand() * 190);
    this.detachedBoneIds.push(candidate.id);
  }

  /**
   * Deterministic fast-forward (e.g. for Victory diorama warm-start or reduced-motion settled pose).
   */
  fastForward(seconds: number): FinalRagdollSnapshot {
    const stepDt = 1 / 60;
    const steps = Math.max(0, Math.round(seconds / stepDt));
    let snapshot = this.getSnapshot();
    for (let i = 0; i < steps; i++) {
      snapshot = this.step(stepDt);
    }
    return snapshot;
  }

  step(dtRaw: number): FinalRagdollSnapshot {
    const dt = Math.min(0.032, Math.max(0.004, dtRaw));
    this.elapsedSec += dt;

    const { blueprint, profile, ragdoll } = this;
    const floorY = blueprint.floorY;
    const minX = 64;
    const maxX = blueprint.stageWidth - 64;

    // 1. Root torso rigid-body collapse with floor slam, bounce, and tailored restTiltDeg
    ragdoll.rootVy += profile.gravity * dt;

    const tiltRad = (ragdoll.rootAngle * Math.PI) / 180;
    const tiltFactor = Math.abs(Math.sin(tiltRad));
    // Lower pelvis close to ground once horizontal so the fallen monster looks grounded
    const standingPelvisClearance =
      blueprint.locomotionArchetype === 'serpentine_leviathan'
        ? 30
        : blueprint.locomotionArchetype === 'heavy_bruiser'
        ? 36
        : 32;
    const collapsedPelvisClearance =
      profile.fallStyle === 'body_crumple' ? 18 : 22;
    const pelvisFloor =
      floorY -
      (standingPelvisClearance * (1 - tiltFactor) + collapsedPelvisClearance * tiltFactor);

    ragdoll.rootX += ragdoll.rootVx * dt;
    ragdoll.rootY += ragdoll.rootVy * dt;

    let grounded = false;
    if (ragdoll.rootY >= pelvisFloor) {
      grounded = true;
      ragdoll.rootY = pelvisFloor;

      if (ragdoll.rootVy > 48) {
        const impactStrength = Math.min(1, ragdoll.rootVy / 240);
        this.impactCount += 1;
        this.dustAlpha = Math.max(this.dustAlpha, 0.52 + impactStrength * 0.42);
        this.dustX = ragdoll.rootX + (profile.restTiltDeg < 0 ? -18 : 16);
        this.dustY = floorY - 2;
        this.dustSpread = 0.25;

        ragdoll.rootVy = -ragdoll.rootVy * profile.restitution;
        ragdoll.rootAngVel +=
          (profile.restTiltDeg - ragdoll.rootAngle) * 1.45 + ragdoll.rootVx * 0.22;
      } else {
        ragdoll.rootVy = 0;
      }

      ragdoll.rootVx *= Math.pow(profile.groundFriction, dt);
      const tiltErr = profile.restTiltDeg - ragdoll.rootAngle;
      ragdoll.rootAngVel += tiltErr * 5.4 * dt;
      ragdoll.rootAngVel *= Math.pow(0.14, dt);
    } else {
      // Airborne torque guides torso gently toward the directional fall attitude
      const airTiltErr = profile.restTiltDeg - ragdoll.rootAngle;
      ragdoll.rootAngVel += airTiltErr * 1.35 * dt;
      ragdoll.rootAngVel *= Math.pow(0.68, dt);
    }

    if (ragdoll.rootX < minX) {
      ragdoll.rootX = minX;
      ragdoll.rootVx = Math.abs(ragdoll.rootVx) * 0.42;
    } else if (ragdoll.rootX > maxX) {
      ragdoll.rootX = maxX;
      ragdoll.rootVx = -Math.abs(ragdoll.rootVx) * 0.42;
    }

    ragdoll.rootAngle += ragdoll.rootAngVel * dt;
    ragdoll.rootAngle = Math.max(-98, Math.min(98, ragdoll.rootAngle));

    if (ragdoll.bodies.torso) {
      ragdoll.bodies.torso.angle = ragdoll.rootAngle;
      ragdoll.bodies.torso.angVel = ragdoll.rootAngVel;
      ragdoll.bodies.torso.x = ragdoll.rootX;
      ragdoll.bodies.torso.y = ragdoll.rootY;
    }

    // 2. Child bone limp pendulum + parent angular whip + floor-drape constraint
    const preSolved = buildSolvedFromRagdoll(ragdoll, blueprint);
    const preMap = new Map(preSolved.map((s) => [s.def.id, s]));

    for (const b of blueprint.bones) {
      if (!b.parentId) continue;
      const body = ragdoll.bodies[b.id];
      if (!body) continue;

      if (body.detached) {
        this.stepDetachedDebris(body, b.height, dt, profile.gravity, floorY, 34, blueprint.stageWidth - 34);
        continue;
      }

      const solved = preMap.get(b.id);
      const parentBody = ragdoll.bodies[b.parentId];
      const worldDirRad = (((solved?.worldAngle ?? 0) + b.boneDirDeg) * Math.PI) / 180;

      // Gravity pulls distal tips downward naturally
      const gravityTorque =
        (profile.gravity / 410) * Math.cos(worldDirRad) * (b.isSubSegment ? 270 : 235);

      // Inertial whip from root motion + parent rotation
      const inertiaTorque =
        (-ragdoll.rootVx * Math.sin(worldDirRad) + ragdoll.rootVy * Math.cos(worldDirRad)) * 0.36 -
        (parentBody ? parentBody.angVel * (b.isSubSegment ? 0.54 : 0.28) : 0);

      // Floor-drape repulsion: prevents head, wings, arms, and tail from sinking below floorY
      let floorTorque = 0;
      if (solved && solved.tipY > floorY + 2) {
        const penetration = Math.min(48, solved.tipY - (floorY + 2));
        // Push tip upward away from floor depending on which side of the pivot the tip lies
        const tipSideSign = solved.tipX >= solved.worldX ? -1 : 1;
        floorTorque = tipSideSign * penetration * 24 - body.angVel * 2.8;
      }

      const dampScale = grounded ? 1.18 : 0.72;
      const angAcc =
        gravityTorque +
        inertiaTorque +
        floorTorque -
        body.angVel * (b.damping * dampScale) -
        body.angle * 1.15;

      body.angVel += angAcc * dt;
      body.angle += body.angVel * dt;

      const limMin = b.minAngle * 1.28;
      const limMax = b.maxAngle * 1.28;
      if (body.angle < limMin) {
        body.angle = limMin;
        if (body.angVel < 0) body.angVel = -body.angVel * 0.28;
      } else if (body.angle > limMax) {
        body.angle = limMax;
        if (body.angVel > 0) body.angVel = -body.angVel * 0.28;
      }
    }

    // 3. Dust puff decay + expansion
    if (this.dustAlpha > 0.004) {
      this.dustAlpha = Math.max(0, this.dustAlpha - dt * 0.85);
      this.dustSpread = Math.min(1.65, this.dustSpread + dt * 1.65);
    } else {
      this.dustAlpha = 0;
    }

    // 4. Smoothly measure settling progress (0 = falling, 1 = settled on floor)
    const speedMetric =
      Math.hypot(ragdoll.rootVx, ragdoll.rootVy) + Math.abs(ragdoll.rootAngVel) * 0.55;
    if (grounded && speedMetric < 28 && this.elapsedSec > 0.55) {
      this.settleProgress = Math.min(1, this.settleProgress + dt * 1.6);
    } else if (this.elapsedSec > 2.2) {
      this.settleProgress = Math.min(1, this.settleProgress + dt * 1.1);
    }

    return this.getSnapshot();
  }

  private stepDetachedDebris(
    body: RagdollBoneBody,
    height: number,
    dt: number,
    gravity: number,
    floorY: number,
    minX: number,
    maxX: number
  ) {
    body.vy += gravity * 1.12 * dt;
    body.x += body.vx * dt;
    body.y += body.vy * dt;
    body.angle += body.angVel * dt;

    const restY = floorY - Math.min(18, height * 0.22);
    if (body.y > restY) {
      body.y = restY;
      if (body.vy > 36) {
        body.vy = -body.vy * 0.4;
        body.angVel = body.angVel * 0.62 + body.vx * 0.35;
        this.dustAlpha = Math.max(this.dustAlpha, 0.35);
      } else {
        body.vy = 0;
        body.angVel *= Math.pow(0.08, dt);
      }
      body.vx *= Math.pow(0.12, dt);
    }
    if (body.x < minX) {
      body.x = minX;
      body.vx = Math.abs(body.vx) * 0.5;
    } else if (body.x > maxX) {
      body.x = maxX;
      body.vx = -Math.abs(body.vx) * 0.5;
    }
  }

  /**
   * Builds the current solved bone transforms, blending in subtle organic post-KO
   * breathing/breeze settling once grounded so the Victory screen stays alive.
   */
  getSnapshot(): FinalRagdollSnapshot {
    const t = this.elapsedSec + this.microPhaseOffset;
    const settle = this.settleProgress;

    // Gentle living post-KO breathing & breeze settle (decays smoothly to a soft ambient floor)
    const decayEnv = 0.42 + 0.58 * Math.exp(-Math.max(0, this.elapsedSec - 1.2) * 0.35);
    const heave = Math.sin(t * 1.55) * settle * decayEnv;
    const breeze = Math.sin(t * 2.1 - 0.7) * settle;
    const breezeLag = Math.sin(t * 2.1 - 1.55) * settle;
    const tremor =
      this.trigger.lastDestroyedPartSlot
        ? Math.sin(t * 6.8) * Math.exp(-this.elapsedSec * 0.55) * settle * 2.2
        : 0;

    // Build an overlayed RagdollState view without mutating the underlying physics integrator
    const renderState: RagdollState = {
      ...this.ragdoll,
      rootY: this.ragdoll.rootY + heave * 0.95,
      rootAngle: this.ragdoll.rootAngle + heave * 1.15,
      bodies: {},
    };

    for (const b of this.blueprint.bones) {
      const src = this.ragdoll.bodies[b.id];
      if (!src) continue;
      if (src.detached) {
        renderState.bodies[b.id] = src;
        continue;
      }

      let microDelta = 0;
      if (b.id === 'torso') {
        microDelta = heave * 1.15;
      } else if (b.id === 'neck') {
        microDelta = -heave * 1.45 + (this.trigger.lastDestroyedPartSlot === 'head' ? tremor : 0);
      } else if (b.id === 'head') {
        microDelta = heave * 1.85 + (this.trigger.lastDestroyedPartSlot === 'head' ? tremor * 1.25 : 0);
      } else if (b.id === 'wingNearOuter' || b.id === 'wingFarOuter') {
        microDelta = breezeLag * 2.8;
      } else if (b.id === 'wingNear' || b.id === 'wingFar') {
        microDelta = breeze * 1.65;
      } else if (b.id === 'tailTip') {
        microDelta = breezeLag * 3.1;
      } else if (b.id === 'tail') {
        microDelta = breeze * 1.75;
      } else if (b.id === 'armNearLower' || b.id === 'armFarLower') {
        microDelta = heave * 1.35 + (this.trigger.lastDestroyedPartSlot === 'body' ? tremor * 0.8 : 0);
      } else if (b.id === 'legNearLower' || b.id === 'legFarLower') {
        microDelta = -heave * 0.9;
      }

      renderState.bodies[b.id] = {
        ...src,
        angle: src.angle + microDelta,
      };
    }

    const solvedBones = buildSolvedFromRagdoll(renderState, this.blueprint);

    // Locate the world-space wound anchor on the last destroyed part for subtle rising smoke/embers
    let woundAnchor: FinalRagdollWoundAnchor | null = null;
    if (this.trigger.lastDestroyedPartSlot) {
      const slot = this.trigger.lastDestroyedPartSlot;
      const targetBone =
        (slot === 'head'
          ? solvedBones.find((s) => s.def.id === 'head')
          : slot === 'tail'
          ? solvedBones.find((s) => s.def.id === 'tail' && !s.detached) ??
            solvedBones.find((s) => s.def.partSlot === 'tail')
          : solvedBones.find((s) => s.def.id === 'torso')) ??
        solvedBones.find((s) => s.def.partSlot === slot);

      if (targetBone) {
        woundAnchor = {
          x: (targetBone.worldX + targetBone.tipX) * 0.5,
          y: (targetBone.worldY + targetBone.tipY) * 0.5,
          slot,
        };
      }
    }

    return {
      solvedBones,
      fallStyle: this.profile.fallStyle,
      collapseTitle: this.profile.title,
      collapseSummary: this.profile.summary,
      rootX: renderState.rootX,
      rootY: renderState.rootY,
      rootAngle: renderState.rootAngle,
      elapsedSec: this.elapsedSec,
      settleProgress: this.settleProgress,
      isSettled: this.settleProgress >= 0.92,
      dustPuff: {
        x: this.dustX,
        y: this.dustY,
        alpha: this.dustAlpha,
        radius: 18 + this.dustSpread * 22,
        spread: this.dustSpread,
      },
      woundAnchor,
      detachedBoneIds: this.detachedBoneIds,
    };
  }
}
