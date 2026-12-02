import * as THREE from 'three';
import type {
  Shinobi3DAnimParams,
  Shinobi3DBones,
  Shinobi3DEyeState,
} from './shinobi3dTypes';
import { getShinobi3DMetrics } from './shinobi3dTypes';
import type { WeaponVisualStyle } from './types';
import {
  SKOWT_PANTALONE_RUN_A_REL,
  SKOWT_PANTALONE_RUN_B_REL,
  SKOWT_RAIDEN_IDLE_MIRROR_REL,
  SKOWT_RAIDEN_IDLE_REL,
  createEmptyRelativePose,
  slerpSkowtRelativePose,
  type SkowtRelativePose,
} from './skowtPoseRetargeter';

const DEG = Math.PI / 180;

// Module-level pre-allocated math scratchpads (Zero GC inside 30 FPS animation tick)
const _skowtPoseBuf: SkowtRelativePose = createEmptyRelativePose();
const _tmpQuatA = new THREE.Quaternion();
const _tmpEuler = new THREE.Euler(0, 0, 0, 'XYZ');
const _identityQuat = new THREE.Quaternion();
const _eyeStateBuf: Shinobi3DEyeState = {
  blinkAmount: 0,
  gazeX: 0,
  gazeY: 0,
  pupilDilation: 1,
  shineShiftX: 0,
  shineShiftY: 0,
  shinePulse: 0.65,
  shineJitterX: 0,
  shineJitterY: 0,
};
// Natural Genshin-style idle saccade fixation table: [gazeX, gazeY, dwellSec]
const IDLE_SACCADE_POINTS: ReadonlyArray<[number, number, number]> = [
  [0.06, -0.02, 2.3],
  [0.34, -0.08, 1.45],
  [0.02, 0.04, 2.05],
  [-0.3, -0.05, 1.55],
  [0.14, 0.12, 1.75],
  [-0.12, -0.14, 1.65],
];
const IDLE_SACCADE_TOTAL = IDLE_SACCADE_POINTS.reduce((acc, p) => acc + p[2], 0);
// Skowt.cc base models rest in a slight ~11° A-pose whereas our arms hang vertically (0°)
const _abductLQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 11 * DEG));
const _abductRQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -11 * DEG));
const _abductHeavyRQuat = new THREE.Quaternion().setFromEuler(
  new THREE.Euler(10 * DEG, -6 * DEG, -20 * DEG)
);
const _abductRunLQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 8 * DEG));
const _abductRunRQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -8 * DEG));

interface BoneEuler {
  x: number;
  y: number;
  z: number;
}

interface Pose3DTarget {
  pelvisPos: [number, number, number];
  pelvisRot: BoneEuler;
  spineRot: BoneEuler;
  chestRot: BoneEuler;
  neckRot: BoneEuler;
  headRot: BoneEuler;
  clavicleL: BoneEuler;
  shoulderL: BoneEuler;
  upperArmL: BoneEuler;
  forearmL: BoneEuler;
  handL: BoneEuler;
  clavicleR: BoneEuler;
  shoulderR: BoneEuler;
  upperArmR: BoneEuler;
  forearmR: BoneEuler;
  handR: BoneEuler;
  fingerCurlL: number;
  thumbCurlL: number;
  fingerCurlR: number;
  thumbCurlR: number;
  thighL: BoneEuler;
  shinL: BoneEuler;
  footL: BoneEuler;
  thighR: BoneEuler;
  shinR: BoneEuler;
  footR: BoneEuler;
  hairSwayX: number;
  hairSwayZ: number;
  capeSwayX: number;
  capeSwayZ: number;
  slashOpacity: number;
  slashRotZ: number;
  slashScale: number;
  auraSpin: number;
}

function e(x = 0, y = 0, z = 0): BoneEuler {
  return { x: x * DEG, y: y * DEG, z: z * DEG };
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(t: number): number {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

function isHeavyWeapon(w: WeaponVisualStyle): boolean {
  return w === 'kipas_raksasa' || w === 'sabit_gelap' || w === 'tombak_naga';
}

function isDualWeapon(w: WeaponVisualStyle): boolean {
  return w === 'belati_ganda';
}

function applyHandCurl(
  bones: Shinobi3DBones,
  curlL: number,
  thumbL: number,
  curlR: number,
  thumbR: number
): void {
  const cL = clamp(curlL, 0.05, 1.45);
  const cR = clamp(curlR, 0.05, 1.45);
  const tL = clamp(thumbL, 0.05, 1.15);
  const tR = clamp(thumbR, 0.05, 1.15);
  bones.fingersL.rotation.set(-cL * 0.92, 0, -cL * 0.34);
  bones.thumbL.rotation.set(-tL * 0.55, tL * 0.25, -tL * 0.42);
  bones.fingersR.rotation.set(-cR * 0.92, 0, cR * 0.34);
  bones.thumbR.rotation.set(-tR * 0.55, -tR * 0.25, tR * 0.42);
}

function applySkowtQuaternionPose(
  bones: Shinobi3DBones,
  pose: SkowtRelativePose,
  opts: {
    pelvisX: number;
    pelvisY: number;
    pelvisZ: number;
    breathPitch: number;
    headYawBias: number;
    headRollSway: number;
    armAbductL: THREE.Quaternion;
    armAbductR: THREE.Quaternion;
    armSwayX: number;
    weaponGripBoostR: number;
    weaponGripBoostL: number;
  }
): void {
  bones.pelvis.position.set(opts.pelvisX, opts.pelvisY, opts.pelvisZ);
  bones.pelvis.quaternion.copy(pose.hips);

  bones.spine.quaternion.copy(pose.spine);
  if (opts.breathPitch !== 0) {
    _tmpEuler.set(opts.breathPitch * 0.45, 0, 0, 'XYZ');
    _tmpQuatA.setFromEuler(_tmpEuler);
    bones.spine.quaternion.multiply(_tmpQuatA);
  }

  bones.chest.quaternion.copy(pose.chest);
  if (opts.breathPitch !== 0) {
    _tmpEuler.set(opts.breathPitch * 0.55, 0, 0, 'XYZ');
    _tmpQuatA.setFromEuler(_tmpEuler);
    bones.chest.quaternion.multiply(_tmpQuatA);
  }

  bones.neck.quaternion.copy(pose.neck);
  bones.head.quaternion.copy(pose.head);
  _tmpEuler.set(0, opts.headYawBias, opts.headRollSway, 'XYZ');
  _tmpQuatA.setFromEuler(_tmpEuler);
  bones.head.quaternion.multiply(_tmpQuatA);

  // Clavicle + Shoulder + Arm chain (Skowt shoulder-L/R drives upperArmL/R directly; shoulderL/R wrapper stays identity)
  bones.clavicleL.quaternion.copy(pose.clavicleL);
  bones.shoulderL.quaternion.copy(_identityQuat);
  bones.upperArmL.quaternion.copy(pose.shoulderL).multiply(opts.armAbductL);
  if (opts.armSwayX !== 0) {
    _tmpEuler.set(opts.armSwayX, 0, 0, 'XYZ');
    _tmpQuatA.setFromEuler(_tmpEuler);
    bones.upperArmL.quaternion.multiply(_tmpQuatA);
  }
  bones.forearmL.quaternion.copy(pose.elbowL);
  bones.handL.quaternion.copy(pose.wristL);

  bones.clavicleR.quaternion.copy(pose.clavicleR);
  bones.shoulderR.quaternion.copy(_identityQuat);
  bones.upperArmR.quaternion.copy(pose.shoulderR).multiply(opts.armAbductR);
  if (opts.armSwayX !== 0) {
    _tmpEuler.set(-opts.armSwayX, 0, 0, 'XYZ');
    _tmpQuatA.setFromEuler(_tmpEuler);
    bones.upperArmR.quaternion.multiply(_tmpQuatA);
  }
  bones.forearmR.quaternion.copy(pose.elbowR);
  bones.handR.quaternion.copy(pose.wristR);

  // Articulated 3D fingers & thumb directly driven by Skowt.cc finger joint curl data
  applyHandCurl(
    bones,
    Math.max(pose.fingersL.average, opts.weaponGripBoostL),
    Math.max(pose.fingersL.thumb, opts.weaponGripBoostL * 0.72),
    Math.max(pose.fingersR.average, opts.weaponGripBoostR),
    Math.max(pose.fingersR.thumb, opts.weaponGripBoostR * 0.72)
  );

  // Legs chain (Skowt hip-L/R drives thighL/R)
  bones.thighL.quaternion.copy(pose.hipL);
  bones.shinL.quaternion.copy(pose.kneeL);
  bones.footL.quaternion.copy(pose.ankleL);

  bones.thighR.quaternion.copy(pose.hipR);
  bones.shinR.quaternion.copy(pose.kneeR);
  bones.footR.quaternion.copy(pose.ankleR);
}

function createBaseUprightPose(isFemale: boolean): Pose3DTarget {
  const m = getShinobi3DMetrics(isFemale);
  // Regal upright tall-anime martial posture (Raiden & Zhongli/Pantalone poise)
  const hipStance = isFemale ? 3.5 : 5.5;
  const armOut = isFemale ? 10 : 14;
  return {
    pelvisPos: [0, m.pelvisY, 0],
    pelvisRot: e(0, -10, 0),
    spineRot: e(0.5, 6, 0),
    chestRot: e(0.5, 6, 0),
    neckRot: e(0, -2, 0),
    headRot: e(0, -6, 0),
    clavicleL: e(0, -4, -1),
    shoulderL: e(0, 0, 2),
    upperArmL: e(8, 6, armOut),
    forearmL: e(-24, 0, 8),
    handL: e(0, 0, 0),
    clavicleR: e(0, 4, 1),
    shoulderR: e(0, 0, -2),
    upperArmR: e(10, -8, -armOut),
    forearmR: e(-28, 0, -10),
    handR: e(0, 0, 0),
    fingerCurlL: 0.48,
    thumbCurlL: 0.36,
    fingerCurlR: 0.85,
    thumbCurlR: 0.62,
    thighL: e(-5, 4, hipStance),
    shinL: e(10, 0, 0),
    footL: e(-5, 6, -hipStance * 0.5),
    thighR: e(6, -6, -hipStance),
    shinR: e(9, 0, 0),
    footR: e(-15, -4, hipStance * 0.5),
    hairSwayX: 4 * DEG,
    hairSwayZ: 0,
    capeSwayX: 8 * DEG,
    capeSwayZ: 0,
    slashOpacity: 0,
    slashRotZ: 0,
    slashScale: 1,
    auraSpin: 0,
  };
}

/**
 * Evaluates clean 3D martial-arts poses for all 12 RigAnimState animations at 30 FPS.
 * - `stand`: Retargets verified Skowt.cc Raiden Shogun Idle quaternions (with breathing & A-pose clearance).
 * - `run`: Retargets verified Skowt.cc Pantalone Run quaternions via continuous mirrored sprint slerp.
 * - All 12 states drive clavicles + articulated 3D fingers/thumbs with zero per-frame GC allocations.
 */
export function applyShinobi3DAnimation(
  bones: Shinobi3DBones,
  params: Shinobi3DAnimParams
): Shinobi3DEyeState {
  const { animState, timeSec, stateTimeSec, facing, isFemale, weaponStyle, isStatic, worldOffsetX } =
    params;
  const metrics = getShinobi3DMetrics(isFemale);
  const pelvisY = metrics.pelvisY;
  const t = isStatic ? 0 : timeSec;
  const st = isStatic ? 0.18 : stateTimeSec;
  const heavy = isHeavyWeapon(weaponStyle);
  const dual = isDualWeapon(weaponStyle);
  const dir = facing === 'right' ? 1 : -1;
  const ptrW = clamp(params.pointerGazeWeight ?? 0, 0, 1);
  const ptrX = clamp(params.pointerGazeX ?? 0, -1, 1);
  const ptrY = clamp(params.pointerGazeY ?? 0, -1, 1);

  // Side-profile face-to-face orientation for full-body views (~64 deg yaw so player & enemy face each other cleanly!)
  // Portrait close-ups stay at crisp 3/4 (~24 deg) so facial features & customization read clearly.
  const baseYaw = params.portraitOnly ? dir * 24 * DEG : dir * 64 * DEG;
  bones.root.rotation.set(0, baseYaw, 0);

  // Subtle natural breathing wave (2.6s period)
  const breath = Math.sin(t * 2.4);
  const windPush = clamp(-worldOffsetX * 0.0025, -0.32, 0.32);
  const headFaceBias = params.portraitOnly ? -10 * DEG * dir : -14 * DEG * dir;

  let hairSwayX = 4 * DEG;
  let hairSwayZ = 0;
  let capeSwayX = 8 * DEG;
  let capeSwayZ = 0;
  let slashOpacity = 0;
  let slashRotZ = 0;
  let slashScale = 1;
  let auraSpin = 0;
  let shadowX = 0;
  let shadowZ = 0;

  if (animState === 'stand') {
    // Verified Skowt.cc Reference #1: Raiden Shogun Idle (exact S-curve spine, clavicle poise, contrapposto stance & open curved fingers)
    const refPose = facing === 'right' ? SKOWT_RAIDEN_IDLE_REL : SKOWT_RAIDEN_IDLE_MIRROR_REL;
    const sway = Math.sin(t * 1.9);
    const px = refPose.hipsOffset[0];
    const py = pelvisY + refPose.hipsOffset[1] + breath * 0.007;
    const pz = refPose.hipsOffset[2];
    shadowX = px;
    shadowZ = pz;

    applySkowtQuaternionPose(bones, refPose, {
      pelvisX: px,
      pelvisY: py,
      pelvisZ: pz,
      breathPitch: -breath * 1.2 * DEG,
      headYawBias: headFaceBias + ptrX * ptrW * (params.portraitOnly ? 5.5 : 3.2) * DEG,
      headRollSway: sway * 1.1 * DEG - ptrX * ptrW * 1.4 * DEG,
      armAbductL: _abductLQuat,
      armAbductR: heavy ? _abductHeavyRQuat : _abductRQuat,
      armSwayX: breath * 1.1 * DEG,
      weaponGripBoostR: weaponStyle ? 0.96 : 0,
      weaponGripBoostL: dual ? 0.94 : 0,
    });
    if (ptrW > 0.01) {
      _tmpEuler.set(ptrY * ptrW * (params.portraitOnly ? 4.0 : 2.2) * DEG, 0, 0, 'XYZ');
      _tmpQuatA.setFromEuler(_tmpEuler);
      bones.head.quaternion.multiply(_tmpQuatA);
    }

    hairSwayX = (5 + Math.sin(t * 2.2) * 3) * DEG;
    capeSwayX = (9 + Math.sin(t * 2.0 - 0.5) * 4) * DEG;
  } else if (animState === 'run') {
    // Verified Skowt.cc Reference #2: Pantalone Run (continuous mirrored quaternion slerp sprint cycle!)
    const cyc = t * 10.4;
    const phase = 0.5 - 0.5 * Math.cos(cyc); // Smooth ease-in/out between left-drive and right-drive stride peaks
    const poseA = facing === 'right' ? SKOWT_PANTALONE_RUN_A_REL : SKOWT_PANTALONE_RUN_B_REL;
    const poseB = facing === 'right' ? SKOWT_PANTALONE_RUN_B_REL : SKOWT_PANTALONE_RUN_A_REL;
    slerpSkowtRelativePose(poseA, poseB, phase, _skowtPoseBuf);

    // Athletic sprint center-of-gravity bounce (peaks at mid-flight between strides)
    const flightLift = Math.abs(Math.sin(cyc)) * 0.044;
    const px = _skowtPoseBuf.hipsOffset[0];
    const py = pelvisY - 0.068 + flightLift;
    const pz = Math.max(0.02, -_skowtPoseBuf.hipsOffset[2] * 0.65);
    shadowX = px;
    shadowZ = pz;

    applySkowtQuaternionPose(bones, _skowtPoseBuf, {
      pelvisX: px,
      pelvisY: py,
      pelvisZ: pz,
      breathPitch: 0,
      headYawBias: headFaceBias * 0.5,
      headRollSway: 0,
      armAbductL: _abductRunLQuat,
      armAbductR: heavy ? _abductHeavyRQuat : _abductRunRQuat,
      armSwayX: 0,
      weaponGripBoostR: 1.12,
      weaponGripBoostL: dual ? 1.12 : 0.95,
    });

    hairSwayX = (34 + Math.sin(cyc * 0.5) * 8) * DEG;
    capeSwayX = (48 + Math.sin(cyc * 0.5 - 0.4) * 10) * DEG;
  } else {
    const p = createBaseUprightPose(isFemale);

    switch (animState) {
      case 'idle': {
        // Agile combat-ready shinobi guard (upright chest, clavicle poise, weapon-ready grip)
        const bob = Math.sin(t * 3.6);
        const bob2 = Math.cos(t * 3.6);
        p.pelvisPos = [0, pelvisY - 0.045 + bob * 0.014, 0];
        p.pelvisRot = e(4, -22, 0);
        p.spineRot = e(4, 10, 0);
        p.chestRot = e(3 - bob * 1.4, 14, 0);
        p.neckRot = e(-3, -4, 0);
        p.headRot = e(-3, -8, bob2 * 1.4);
        p.clavicleL = e(-1, -10, -2 + bob * 1.2);
        p.clavicleR = e(1, 10, 4 - bob * 1.2);
        // Lead left guard arm raised cleanly, right weapon arm poised
        p.upperArmL = dual
          ? e(-26 + bob * 2, 18, 22)
          : e(-30 + bob * 2.5, 22, isFemale ? 16 : 20);
        p.forearmL = e(-62 + bob2 * 3, 10, 12);
        p.upperArmR = heavy
          ? e(18 - bob * 2, -16, -28)
          : e(-14 - bob * 2, -14, -(isFemale ? 20 : 25));
        p.forearmR = heavy ? e(-48, 0, -14) : e(-54 - bob2 * 2.5, -8, -10);
        p.fingerCurlL = dual ? 1.08 : 0.72;
        p.thumbCurlL = dual ? 0.76 : 0.48;
        p.fingerCurlR = 1.08;
        p.thumbCurlR = 0.78;
        // Athletic grounded martial arts split stance
        p.thighL = e(-22 + bob * 2, 10, isFemale ? 7 : 9);
        p.shinL = e(34 - bob * 3, 0, 0);
        p.footL = e(-12, 8, -4);
        p.thighR = e(16 - bob * 2, -14, -(isFemale ? 8 : 10));
        p.shinR = e(26 + bob * 2, 0, 0);
        p.footR = e(-42, -8, 5);
        p.hairSwayX = (8 + Math.sin(t * 3.6 - 0.6) * 5) * DEG;
        p.capeSwayX = (13 + Math.sin(t * 3.6 - 0.9) * 6) * DEG;
        break;
      }

      case 'walk': {
        const cyc = t * 5.6;
        const s = Math.sin(cyc);
        const c = Math.cos(cyc);
        p.pelvisPos = [0, pelvisY - 0.02 + Math.abs(c) * 0.022, 0];
        p.pelvisRot = e(3, -8 + s * 7, -s * 2.5);
        p.spineRot = e(3, -s * 5, s * 1.5);
        p.chestRot = e(2, -s * 6, 0);
        p.headRot = e(-3, 2, 0);
        p.clavicleL = e(0, -6 - s * 4, -1);
        p.clavicleR = e(0, 6 - s * 4, 1);
        p.thighL = e(-6 - s * 28, 3, isFemale ? 3.5 : 5);
        p.shinL = e(14 + Math.max(0, c) * 34, 0, 0);
        p.footL = e(-8 + s * 10, 0, 0);
        p.thighR = e(-6 + s * 28, -3, -(isFemale ? 3.5 : 5));
        p.shinR = e(14 + Math.max(0, -c) * 34, 0, 0);
        p.footR = e(-8 - s * 10, 0, 0);
        p.upperArmL = e(s * 26, 4, isFemale ? 11 : 15);
        p.forearmL = e(-24 - Math.max(0, -s) * 18, 0, 4);
        p.upperArmR = e(-s * 26, -6, -(isFemale ? 11 : 15));
        p.forearmR = e(-28 - Math.max(0, s) * 18, 0, -4);
        p.fingerCurlL = 0.44;
        p.thumbCurlL = 0.32;
        p.fingerCurlR = 0.92;
        p.thumbCurlR = 0.65;
        p.hairSwayX = (10 + Math.abs(s) * 6) * DEG;
        p.capeSwayX = (16 + Math.abs(s) * 8) * DEG;
        break;
      }

      case 'anticipation': {
        // Coiled spring tension before dash or strike (aligned spine, bent knees)
        const pulse = Math.sin(t * 14) * 0.5 + 0.5;
        p.pelvisPos = [0, pelvisY - 0.12, -0.05];
        p.pelvisRot = e(10, -28, 0);
        p.spineRot = e(8, 8, 0);
        p.chestRot = e(6, 12, 0);
        p.headRot = e(-14, -6, 0);
        p.clavicleL = e(2, -12, -4);
        p.clavicleR = e(4, 14, 6);
        p.upperArmL = e(-42, 26, 18);
        p.forearmL = e(-74, 10, 14);
        p.upperArmR = e(34, -22, -32);
        p.forearmR = e(-58, 0, -14);
        p.fingerCurlL = 1.05;
        p.thumbCurlL = 0.72;
        p.fingerCurlR = 1.18;
        p.thumbCurlR = 0.85;
        p.thighL = e(-40, 12, 9);
        p.shinL = e(56, 0, 0);
        p.footL = e(-16, 6, -4);
        p.thighR = e(24, -14, -10);
        p.shinR = e(42, 0, 0);
        p.footR = e(-66, -8, 5);
        p.hairSwayX = (18 + pulse * 6) * DEG;
        p.capeSwayX = (26 + pulse * 8) * DEG;
        break;
      }

      case 'attack': {
        // Crisp 3-phase martial-arts slash combo (0..0.26 windup, 0.26..0.58 cleave, 0.58..1.0 follow-through)
        const cycle = isStatic ? 0.42 : (st % 0.72) / 0.72;
        p.fingerCurlL = dual ? 1.18 : 0.92;
        p.thumbCurlL = 0.72;
        p.fingerCurlR = 1.24;
        p.thumbCurlR = 0.9;
        if (cycle < 0.26) {
          const k = smoothstep(cycle / 0.26);
          p.pelvisPos = [0, pelvisY - 0.07 * k, -0.04 * k];
          p.pelvisRot = e(5 * k, lerp(-14, -36, k), 0);
          p.spineRot = e(4 * k, lerp(6, -12, k), 0);
          p.chestRot = e(3 * k, lerp(8, -18, k), 0);
          p.headRot = e(-4 * k, lerp(-4, 24, k), 0);
          p.clavicleL = e(0, lerp(-8, -14, k), -3);
          p.clavicleR = e(-2 * k, lerp(8, 18, k), lerp(4, -10, k));
          p.upperArmR = e(lerp(-14, -76, k), lerp(-10, -28, k), lerp(-22, -48, k));
          p.forearmR = e(lerp(-50, -78, k), 0, -10);
          p.upperArmL = e(lerp(-24, -46, k), 22, 24);
          p.forearmL = e(-66, 12, 12);
          p.thighL = e(lerp(-18, -32, k), 8, 8);
          p.shinL = e(lerp(28, 44, k), 0, 0);
          p.thighR = e(lerp(14, 22, k), -12, -9);
          p.shinR = e(lerp(20, 32, k), 0, 0);
          p.hairSwayX = 18 * DEG;
          p.capeSwayX = 28 * DEG;
        } else if (cycle < 0.58) {
          const k = smoothstep((cycle - 0.26) / 0.32);
          p.pelvisPos = [0, pelvisY - 0.09, lerp(-0.04, 0.14, k)];
          p.pelvisRot = e(8, lerp(-36, 26, k), 0);
          p.spineRot = e(6, lerp(-12, 16, k), 0);
          p.chestRot = e(5, lerp(-18, 28, k), 0);
          p.headRot = e(-8, lerp(24, -22, k), 0);
          p.clavicleL = e(0, lerp(-14, 8, k), 4 * k);
          p.clavicleR = e(4 * k, lerp(18, -16, k), lerp(-10, 8, k));
          p.upperArmR = e(lerp(-76, -18, k), lerp(-28, 48, k), lerp(-48, -12, k));
          p.forearmR = e(lerp(-78, -22, k), 0, lerp(-10, 14, k));
          p.handR = e(0, 0, lerp(-20, 26, k));
          p.upperArmL = dual
            ? e(lerp(-46, -24, k), lerp(22, -22, k), lerp(24, 34, k))
            : e(lerp(-46, 24, k), 14, 28);
          p.forearmL = e(-48, 0, 8);
          p.thighL = e(lerp(-32, -42, k), 10, 9);
          p.shinL = e(lerp(44, 52, k), 0, 0);
          p.footL = e(-10, 8, -4);
          p.thighR = e(lerp(22, 34, k), -14, -10);
          p.shinR = e(lerp(32, 24, k), 0, 0);
          p.footR = e(-54, -8, 4);
          p.slashOpacity = Math.sin(k * Math.PI) * 0.92;
          p.slashRotZ = lerp(-0.85, 0.72, k);
          p.slashScale = heavy ? 1.25 : 1.02;
          p.hairSwayX = 32 * DEG;
          p.capeSwayX = 44 * DEG;
          p.capeSwayZ = -12 * DEG;
        } else {
          const k = smoothstep((cycle - 0.58) / 0.42);
          p.pelvisPos = [0, pelvisY - lerp(0.09, 0.045, k), lerp(0.14, 0, k)];
          p.pelvisRot = e(lerp(8, 4, k), lerp(26, -20, k), 0);
          p.spineRot = e(lerp(6, 4, k), lerp(16, 10, k), 0);
          p.chestRot = e(lerp(5, 3, k), lerp(28, 12, k), 0);
          p.headRot = e(lerp(-8, -3, k), lerp(-22, -8, k), 0);
          p.clavicleL = e(0, lerp(8, -10, k), lerp(4, -2, k));
          p.clavicleR = e(0, lerp(-16, 10, k), lerp(8, 4, k));
          p.upperArmR = e(lerp(-18, -14, k), lerp(48, -14, k), lerp(-12, -24, k));
          p.forearmR = e(lerp(-22, -52, k), 0, -10);
          p.upperArmL = e(lerp(24, -28, k), 18, 20);
          p.forearmL = e(-58, 8, 10);
          p.thighL = e(lerp(-42, -22, k), 10, 8);
          p.shinL = e(lerp(52, 34, k), 0, 0);
          p.thighR = e(lerp(34, 16, k), -12, -9);
          p.shinR = e(lerp(24, 26, k), 0, 0);
          p.hairSwayX = lerp(32, 10, k) * DEG;
          p.capeSwayX = lerp(44, 14, k) * DEG;
        }
        break;
      }

      case 'cast': {
        // Focused shinobi hand-seal jutsu channeling stance (both hands centered before chest with crisp seal fingers)
        const pulse = Math.sin(t * 8.5);
        p.pelvisPos = [0, pelvisY - 0.05 + pulse * 0.01, 0];
        p.pelvisRot = e(3, -16, 0);
        p.spineRot = e(2, 8, 0);
        p.chestRot = e(2, 10, 0);
        p.headRot = e(-4, -8, 0);
        p.clavicleL = e(2, -16, -2);
        p.clavicleR = e(2, 16, 2);
        // Both forearms converging cleanly in front of sternum for chakra seal
        p.upperArmL = e(-44, 34, 22);
        p.forearmL = e(-84, 28, -22);
        p.handL = e(12, 0, -18);
        p.upperArmR = e(-44, -34, -22);
        p.forearmR = e(-84, -28, 22);
        p.handR = e(12, 0, 18);
        // Open crisp jutsu seal fingers
        p.fingerCurlL = 0.2;
        p.thumbCurlL = 0.24;
        p.fingerCurlR = 0.2;
        p.thumbCurlR = 0.24;
        p.thighL = e(-24, 10, 9);
        p.shinL = e(36, 0, 0);
        p.footL = e(-12, 8, -4);
        p.thighR = e(18, -12, -9);
        p.shinR = e(28, 0, 0);
        p.footR = e(-46, -8, 4);
        p.hairSwayX = (18 + pulse * 8) * DEG;
        p.capeSwayX = (30 + pulse * 10) * DEG;
        p.auraSpin = t * 2.4;
        break;
      }

      case 'hit': {
        const k = Math.sin(clamp(st * 4.5, 0, Math.PI));
        p.pelvisPos = [0, pelvisY - 0.05, -0.1 * k];
        p.pelvisRot = e(-6 * k, -10, 0);
        p.spineRot = e(-10 * k, -8 * k, 0);
        p.chestRot = e(-10 * k, -10 * k, 0);
        p.headRot = e(-14 * k, 8 * k, -6 * k);
        p.clavicleL = e(-4 * k, 6 * k, 8 * k);
        p.clavicleR = e(-4 * k, -6 * k, -8 * k);
        p.upperArmL = e(-28, 12, 34);
        p.forearmL = e(-42, 0, 14);
        p.upperArmR = e(-20, -14, -38);
        p.forearmR = e(-36, 0, -14);
        p.fingerCurlL = 0.35;
        p.thumbCurlL = 0.28;
        p.fingerCurlR = 0.72;
        p.thumbCurlR = 0.5;
        p.thighL = e(-14, 6, 8);
        p.shinL = e(26, 0, 0);
        p.thighR = e(16, -8, -8);
        p.shinR = e(22, 0, 0);
        p.hairSwayX = -14 * k * DEG;
        p.capeSwayX = -16 * k * DEG;
        break;
      }

      case 'stunned': {
        const wobble = Math.sin(t * 4.2);
        p.pelvisPos = [wobble * 0.03, pelvisY - 0.08, 0];
        p.pelvisRot = e(6, -12, wobble * 4);
        p.spineRot = e(6, 4, wobble * 4);
        p.chestRot = e(6, 4, -wobble * 3);
        p.headRot = e(12, wobble * 12, wobble * 8);
        p.clavicleL = e(2, -4, -4);
        p.clavicleR = e(2, 4, 4);
        p.upperArmL = e(18, 8, 22);
        p.forearmL = e(-28, 0, 8);
        p.upperArmR = e(20, -8, -22);
        p.forearmR = e(-30, 0, -8);
        p.fingerCurlL = 0.3;
        p.thumbCurlL = 0.25;
        p.fingerCurlR = 0.65;
        p.thumbCurlR = 0.45;
        p.thighL = e(-22, 8, 8);
        p.shinL = e(38, 0, 0);
        p.thighR = e(14, -8, -8);
        p.shinR = e(30, 0, 0);
        break;
      }

      case 'dodge': {
        const k = smoothstep(Math.sin(clamp(st * 4.2, 0, Math.PI)));
        p.pelvisPos = [0, pelvisY - 0.14 * k, -0.18 * k];
        p.pelvisRot = e(8 * k, -34 * k, 0);
        p.spineRot = e(8 * k, 12 * k, 0);
        p.chestRot = e(6 * k, 16 * k, 0);
        p.headRot = e(-12 * k, -10 * k, 0);
        p.clavicleL = e(0, -10 * k, -4 * k);
        p.clavicleR = e(0, 12 * k, 5 * k);
        p.upperArmL = e(-36, 20, 26);
        p.forearmL = e(-68, 0, 12);
        p.upperArmR = e(38, -14, -30);
        p.forearmR = e(-36, 0, -10);
        p.fingerCurlL = 0.85;
        p.thumbCurlL = 0.62;
        p.fingerCurlR = 1.05;
        p.thumbCurlR = 0.78;
        p.thighL = e(-42, 10, 9);
        p.shinL = e(60, 0, 0);
        p.thighR = e(24, -10, -10);
        p.shinR = e(46, 0, 0);
        p.hairSwayX = 36 * DEG;
        p.capeSwayX = 50 * DEG;
        break;
      }

      case 'win': {
        // Heroic victory pose: upright chest, right arm/weapon lifted proudly, left hand on hip
        const bob = Math.sin(t * 2.5);
        p.pelvisPos = [0, pelvisY + 0.01 + bob * 0.008, 0];
        p.pelvisRot = e(-2, -16, 0);
        p.spineRot = e(-2, 8, 0);
        p.chestRot = e(-3, 10, 0);
        p.headRot = e(-4, -8, 2);
        p.clavicleL = e(0, -6, 2);
        p.clavicleR = e(-4, 10, -12);
        p.upperArmR = e(-116 + bob * 2, -14, -22);
        p.forearmR = e(-24, 0, -10);
        p.upperArmL = e(14, 14, 30);
        p.forearmL = e(-64, 0, -24);
        p.fingerCurlL = 0.42;
        p.thumbCurlL = 0.34;
        p.fingerCurlR = 1.12;
        p.thumbCurlR = 0.82;
        p.thighL = e(-10, 8, 7);
        p.shinL = e(12, 0, 0);
        p.thighR = e(8, -10, -7);
        p.shinR = e(10, 0, 0);
        p.hairSwayX = (8 + Math.sin(t * 3.0) * 5) * DEG;
        p.capeSwayX = (14 + Math.sin(t * 2.8) * 6) * DEG;
        break;
      }

      case 'dead': {
        // Defeated kneel/collapse cleanly on the ground without distorting proportions
        p.pelvisPos = [0, 0.36, -0.06];
        p.pelvisRot = e(28, -14, 0);
        p.spineRot = e(18, 6, 0);
        p.chestRot = e(16, 4, 0);
        p.headRot = e(22, -6, 8);
        p.clavicleL = e(4, -6, -6);
        p.clavicleR = e(4, 6, 6);
        p.upperArmL = e(28, 10, 26);
        p.forearmL = e(-40, 0, 8);
        p.upperArmR = e(34, -10, -28);
        p.forearmR = e(-34, 0, -8);
        p.fingerCurlL = 0.25;
        p.thumbCurlL = 0.2;
        p.fingerCurlR = 0.28;
        p.thumbCurlR = 0.22;
        p.thighL = e(-78, 12, 12);
        p.shinL = e(118, 0, 0);
        p.footL = e(18, 0, 0);
        p.thighR = e(-64, -12, -12);
        p.shinR = e(110, 0, 0);
        p.footR = e(22, 0, 0);
        p.hairSwayX = 14 * DEG;
        p.capeSwayX = 24 * DEG;
        break;
      }
    }

    // Mirror Y/Z twists cleanly by facing direction so left-facing enemies always angle chest & face slightly toward viewer
    bones.pelvis.position.set(p.pelvisPos[0] * dir, p.pelvisPos[1], p.pelvisPos[2]);
    bones.pelvis.rotation.set(p.pelvisRot.x, p.pelvisRot.y * dir, p.pelvisRot.z * dir);
    bones.spine.rotation.set(p.spineRot.x, p.spineRot.y * dir, p.spineRot.z * dir);
    bones.chest.rotation.set(p.chestRot.x, p.chestRot.y * dir, p.chestRot.z * dir);
    bones.neck.rotation.set(p.neckRot.x, p.neckRot.y * dir, p.neckRot.z * dir);
    bones.head.rotation.set(p.headRot.x, p.headRot.y * dir + headFaceBias, p.headRot.z * dir);

    bones.clavicleL.rotation.set(p.clavicleL.x, p.clavicleL.y, p.clavicleL.z);
    bones.shoulderL.rotation.set(p.shoulderL.x, p.shoulderL.y, p.shoulderL.z);
    bones.upperArmL.rotation.set(p.upperArmL.x, p.upperArmL.y, p.upperArmL.z);
    bones.forearmL.rotation.set(p.forearmL.x, p.forearmL.y, p.forearmL.z);
    bones.handL.rotation.set(p.handL.x, p.handL.y, p.handL.z);

    bones.clavicleR.rotation.set(p.clavicleR.x, p.clavicleR.y, p.clavicleR.z);
    bones.shoulderR.rotation.set(p.shoulderR.x, p.shoulderR.y, p.shoulderR.z);
    bones.upperArmR.rotation.set(p.upperArmR.x, p.upperArmR.y, p.upperArmR.z);
    bones.forearmR.rotation.set(p.forearmR.x, p.forearmR.y, p.forearmR.z);
    bones.handR.rotation.set(p.handR.x, p.handR.y, p.handR.z);

    applyHandCurl(bones, p.fingerCurlL, p.thumbCurlL, p.fingerCurlR, p.thumbCurlR);

    bones.thighL.rotation.set(p.thighL.x, p.thighL.y, p.thighL.z);
    bones.shinL.rotation.set(p.shinL.x, p.shinL.y, p.shinL.z);
    bones.footL.rotation.set(p.footL.x, p.footL.y, p.footL.z);

    bones.thighR.rotation.set(p.thighR.x, p.thighR.y, p.thighR.z);
    bones.shinR.rotation.set(p.shinR.x, p.shinR.y, p.shinR.z);
    bones.footR.rotation.set(p.footR.x, p.footR.y, p.footR.z);

    hairSwayX = p.hairSwayX;
    hairSwayZ = p.hairSwayZ;
    capeSwayX = p.capeSwayX;
    capeSwayZ = p.capeSwayZ;
    slashOpacity = p.slashOpacity;
    slashRotZ = p.slashRotZ;
    slashScale = p.slashScale;
    auraSpin = p.auraSpin;
    shadowX = p.pelvisPos[0] * dir;
    shadowZ = p.pelvisPos[2];
  }

  // Secondary spring-like hair, cape, and scarf motion
  const wave2 = Math.sin(t * 3.1 - 0.8) * 4 * DEG;
  bones.hairBack1.rotation.set(hairSwayX + Math.abs(windPush) * 0.45, 0, hairSwayZ + windPush * 0.35);
  bones.hairBack2.rotation.set(hairSwayX * 0.7 + wave2, 0, windPush * 0.25);

  bones.cape1.rotation.set(capeSwayX + Math.abs(windPush) * 0.65, 0, capeSwayZ + windPush * 0.45);
  bones.cape2.rotation.set(capeSwayX * 0.65 + wave2 * 1.4, 0, windPush * 0.3);

  bones.scarf1.rotation.set(capeSwayX * 0.85 + Math.abs(windPush) * 0.55, 0, windPush * 0.45);
  bones.scarf2.rotation.set(capeSwayX * 0.6 + wave2 * 1.6, 0, windPush * 0.3);

  // 3D slash ribbon VFX
  const slashMat = bones.slashArc.material as THREE.MeshBasicMaterial;
  bones.slashArc.visible = slashOpacity > 0.02;
  if (bones.slashArc.visible) {
    slashMat.opacity = slashOpacity;
    bones.slashArc.rotation.z = slashRotZ;
    bones.slashArc.scale.setScalar(slashScale);
  }

  // Ground chakra ring gentle spin
  bones.chakraRing.rotation.y = auraSpin || t * 0.55;

  // Ground shadow stays centered under pelvis XZ
  bones.groundShadow.position.set(shadowX, 0.004, shadowZ);

  // =========================================================================
  // DYNAMIC PUPIL MOVEMENT & CORNEAL EYE SHINE SOLVER (Genshin Impact Quality)
  // =========================================================================
  const expr = params.expression ?? 'netral';
  const lightAzim = clamp(params.lightAzimuth ?? 0.18, -1, 1);

  // 1. Natural asymmetric anime blink with occasional charming double-blink every 3rd cycle
  let blinkAmount = 0;
  if (animState === 'dead' || expr === 'terluka') {
    blinkAmount = 1;
  } else if (!isStatic) {
    const cycleLen = 3.72;
    const cycleIdx = Math.floor(t / cycleLen);
    const phase = t % cycleLen;
    const evalBlink = (localT: number): number => {
      if (localT < 0 || localT > 0.175) return 0;
      // Snappy close (0..0.065s) + silky graceful lid open (0.065..0.175s)
      return localT < 0.065
        ? smoothstep(localT / 0.065)
        : 1 - smoothstep((localT - 0.065) / 0.11);
    };
    blinkAmount = evalBlink(phase - 3.48);
    if (cycleIdx % 3 === 2) {
      blinkAmount = Math.max(blinkAmount, evalBlink(phase - 3.22) * 0.92);
    }
  }

  // 2. Living Saccadic Pupil Movement + Combat Eye Tracking + Interactive Pointer Gaze
  let gazeX = 0;
  let gazeY = 0;
  let pupilDilation = 1.0;

  if (isStatic) {
    // Static portrait/card: poised slight look toward viewer/opponent
    gazeX = params.portraitOnly ? -0.06 * dir : 0.18 * dir;
    gazeY = -0.04;
    pupilDilation = expr === 'terkejut' ? 0.74 : expr === 'marah' ? 0.85 : 1.0;
  } else {
    // Organic continuous micro-drift (never frozen)
    const driftX = Math.sin(t * 1.15) * 0.055 + Math.sin(t * 2.45 + 1.1) * 0.025;
    const driftY = Math.cos(t * 0.92 + 0.4) * 0.045 + Math.sin(t * 1.95) * 0.02;

    if (animState === 'stand' || animState === 'win' || params.portraitOnly) {
      // Smooth stepped Genshin saccades between focal points (0.16s quick glance + calm dwell)
      let acc = t % IDLE_SACCADE_TOTAL;
      let segIdx = 0;
      for (let i = 0; i < IDLE_SACCADE_POINTS.length; i++) {
        if (acc < IDLE_SACCADE_POINTS[i][2]) {
          segIdx = i;
          break;
        }
        acc -= IDLE_SACCADE_POINTS[i][2];
      }
      const prevIdx = (segIdx - 1 + IDLE_SACCADE_POINTS.length) % IDLE_SACCADE_POINTS.length;
      const transK = smoothstep(acc / 0.16);
      const baseSx = lerp(IDLE_SACCADE_POINTS[prevIdx][0], IDLE_SACCADE_POINTS[segIdx][0], transK);
      const baseSy = lerp(IDLE_SACCADE_POINTS[prevIdx][1], IDLE_SACCADE_POINTS[segIdx][1], transK);
      // Mirror saccade bias slightly toward viewer on portrait/stand
      const viewerBiasX = params.portraitOnly ? -0.14 * dir : 0.12 * dir;
      gazeX = baseSx + viewerBiasX + driftX;
      gazeY = baseSy + (animState === 'win' ? -0.1 : 0) + driftY;
      pupilDilation = animState === 'win' ? 1.09 : 1.02 + Math.sin(t * 1.8) * 0.025;
    } else if (animState === 'attack') {
      // Eyes lead the martial slash: windup glance -> locked-on strike -> recovery
      const cycle = (st % 0.72) / 0.72;
      if (cycle < 0.26) {
        const k = smoothstep(cycle / 0.26);
        gazeX = lerp(0.15 * dir, -0.32 * dir, k);
        gazeY = lerp(0, -0.12, k);
        pupilDilation = lerp(0.95, 0.84, k);
      } else if (cycle < 0.58) {
        const k = smoothstep((cycle - 0.26) / 0.32);
        gazeX = lerp(-0.2 * dir, 0.56 * dir, k);
        gazeY = 0.04;
        pupilDilation = 0.78;
      } else {
        const k = smoothstep((cycle - 0.58) / 0.42);
        gazeX = lerp(0.56 * dir, 0.26 * dir, k);
        gazeY = lerp(0.04, 0, k);
        pupilDilation = lerp(0.8, 0.95, k);
      }
    } else if (animState === 'cast') {
      // Channeling chakra: lifted intense focus + subtle radiant pupil pulse
      gazeX = 0.18 * dir + Math.sin(t * 7.5) * 0.04;
      gazeY = -0.22 + Math.cos(t * 6.0) * 0.04;
      pupilDilation = 1.12 + Math.sin(t * 9.0) * 0.05;
    } else if (animState === 'stunned') {
      // Dizzy orbital eye drift
      gazeX = Math.cos(t * 5.2) * 0.52;
      gazeY = Math.sin(t * 5.2) * 0.36;
      pupilDilation = 0.74;
    } else if (animState === 'hit') {
      // Recoil shock constriction
      gazeX = -0.26 * dir + Math.sin(t * 28) * 0.06;
      gazeY = -0.14;
      pupilDilation = 0.68;
    } else if (animState === 'dodge') {
      gazeX = 0.48 * dir;
      gazeY = 0.08;
      pupilDilation = 0.84;
    } else if (animState === 'run' || animState === 'walk') {
      // Forward path focus with subtle stride vertical counter-stabilization
      const freq = animState === 'run' ? 10.4 : 5.6;
      gazeX = 0.34 * dir + driftX * 0.5;
      gazeY = -0.06 + Math.sin(t * freq) * 0.06;
      pupilDilation = 0.94;
    } else if (animState === 'anticipation') {
      // High-tension combat focus tremor
      gazeX = 0.44 * dir + Math.sin(t * 22) * 0.05;
      gazeY = -0.08 + Math.cos(t * 19) * 0.03;
      pupilDilation = 0.8;
    } else {
      // Combat 'idle': alert opponent lock-on with slight scanning glances
      const scan = Math.sin(t * 0.85);
      gazeX = 0.28 * dir + scan * 0.16 + driftX * 0.7;
      gazeY = -0.03 + driftY * 0.7;
      pupilDilation = 0.96;
    }

    // Blend interactive pointer gaze smoothly when user hovers over the character canvas
    if (ptrW > 0.001 && animState !== 'dead' && animState !== 'stunned') {
      const targetGx = clamp(ptrX * 0.88, -0.92, 0.92);
      const targetGy = clamp(ptrY * 0.76, -0.78, 0.78);
      gazeX = lerp(gazeX, targetGx, ptrW * 0.86);
      gazeY = lerp(gazeY, targetGy, ptrW * 0.86);
    }
  }

  // Expression-driven pupil dilation & vertical emotion offset
  if (expr === 'terkejut') {
    pupilDilation *= 0.72;
  } else if (expr === 'marah') {
    pupilDilation *= 0.84;
  } else if (expr === 'fokus' || expr === 'serius') {
    pupilDilation *= 0.9;
  } else if (expr === 'senang') {
    pupilDilation *= 1.1;
    gazeY -= 0.04;
  } else if (expr === 'lelah') {
    pupilDilation *= 0.96;
    gazeY += 0.16;
  }

  // 3. Dynamic Corneal Eye Shine (Light-Azimuth Parallax + Living Liquid-Jewel Shimmer)
  const headPitchProxy = bones.head.rotation.x;
  const headYawProxy = bones.head.rotation.y;
  const shineBreath = isStatic ? 0.72 : 0.5 + 0.5 * Math.sin(t * 3.1);
  const shineBoost =
    animState === 'cast'
      ? 0.34
      : animState === 'win' || expr === 'senang'
      ? 0.24
      : animState === 'attack' || expr === 'fokus'
      ? 0.18
      : expr === 'lelah'
      ? -0.35
      : 0;
  const shinePulse = clamp(shineBreath * 0.72 + 0.28 + shineBoost, 0.12, 1.0);

  // Corneal reflection shifts smoothly with real-time Studio Light Azimuth + subtle head angle
  const shineShiftX = clamp(
    lightAzim * 0.68 - headYawProxy * 0.35 + (isStatic ? 0 : Math.sin(t * 1.9) * 0.08),
    -1,
    1
  );
  const shineShiftY = clamp(
    -headPitchProxy * 0.45 + (isStatic ? -0.08 : Math.cos(t * 2.3) * 0.11 - breath * 0.07),
    -1,
    1
  );

  // Delicate Genshin liquid-gem micro-shimmer on secondary highlights & star glint
  const tremorAmp =
    isStatic || expr === 'lelah'
      ? 0
      : animState === 'cast' || animState === 'anticipation' || expr === 'terkejut' || expr === 'marah'
      ? 1.0
      : 0.45;
  const shineJitterX = tremorAmp * (Math.sin(t * 13.7) * 0.62 + Math.cos(t * 23.1) * 0.38);
  const shineJitterY = tremorAmp * (Math.cos(t * 15.3) * 0.62 + Math.sin(t * 21.4) * 0.38);

  _eyeStateBuf.blinkAmount = clamp(blinkAmount, 0, 1);
  _eyeStateBuf.gazeX = clamp(gazeX, -1, 1);
  _eyeStateBuf.gazeY = clamp(gazeY, -1, 1);
  _eyeStateBuf.pupilDilation = clamp(pupilDilation, 0.64, 1.22);
  _eyeStateBuf.shineShiftX = shineShiftX;
  _eyeStateBuf.shineShiftY = shineShiftY;
  _eyeStateBuf.shinePulse = shinePulse;
  _eyeStateBuf.shineJitterX = shineJitterX;
  _eyeStateBuf.shineJitterY = shineJitterY;

  return _eyeStateBuf;
}
