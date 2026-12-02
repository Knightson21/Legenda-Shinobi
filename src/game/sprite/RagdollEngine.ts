import type { Gender } from '../types';
import type { RigAnimState, RigPose } from '../../components/sprites/shinobiRigEngine';
import {
  sharedTicker30Fps,
  SPRITE_ENGINE_FPS,
  SPRITE_ENGINE_STEP_MS,
  SPRITE_ENGINE_STEP_SEC,
  type SharedTick30FpsPayload,
} from '../sharedTicker30Fps';
import {
  evaluateTransitionCurve,
  RAGDOLL_POSE_BY_ID,
  resolvePoseTransitionSpec,
  solveStudioSkeleton,
  STUDIO_TRANSITION_CHAINS,
  type PoseTransitionEasing,
  type PoseTransitionSpec,
  type PoseTransitionStateInfo,
  type SolvedStudioSkeleton,
  type StudioRagdollPoseId,
  type StudioTransitionChainStep,
} from '../studioSkeletonSystem';
import type { BlendableSkeletalPose } from '../weaponWeightSquash';

/**
 * ============================================================================
 * RAGDOLL ENGINE — 30 FPS FIXED-TIMESTEP POSE TRANSITION INTERPOLATOR
 * ============================================================================
 * Mengelola transisi frame antar pose ragdoll secara halus berbasis waktu
 * menggunakan fixed-timestep 30 FPS (33.333ms / tick):
 * - Segel Bertahan (`guard_seal`)
 * - Kuda-kuda Rendah (`crouch_charge`)
 * - Lonjakan Pegas (`surge_coil`)
 * - Lompatan (`aerial_leap`)
 * - Hantaman (`ground_slam`)
 * - Static Fullbody Master (`static_fullbody`) & Dasar (`stand`, `idle`)
 *
 * Fitur utama:
 * 1. Fixed-timestep 30 FPS accumulator (`advance(rawDtMs)` / `stepFixed()`)
 *    dengan batas catch-up agar ritme gerakan identik di layar 60Hz/120Hz/144Hz.
 * 2. Interpolasi sudut terpendek (`lerpAngleDeg`) + kurva easing bela diri
 *    (`smooth_hermite`, `ease_out`, `snap_spring`, `impact_drop`).
 * 3. Lengkungan balistik vertikal (`arcLiftPx`) untuk lompatan & hantaman serta
 *    inersia susulan (follow-through) untuk selendang, rok, dan rambut.
 * 4. Rigid-body lock (`bodyScaleX/Y = 1`, `bodySkewX = 0`) menjaga panjang tulang
 *    konstan 1:1 tanpa distorsi selama transisi.
 * 5. Mode standalone (untuk urutan pose / pratinjau) sekaligus `blendIncomingPose`
 *    untuk menyatu langsung dengan rig klip 30 FPS yang sedang berjalan.
 */

export const RAGDOLL_FIXED_FPS = SPRITE_ENGINE_FPS; // 30
export const RAGDOLL_FIXED_STEP_MS = SPRITE_ENGINE_STEP_MS; // 33.3333ms
export const RAGDOLL_FIXED_STEP_SEC = SPRITE_ENGINE_STEP_SEC; // 1/30s
const MAX_FIXED_STEPS_PER_ADVANCE = 4;

/** Alias nama pose bahasa Indonesia & Inggris yang didukung RagdollEngine */
export type RagdollPoseAlias =
  | StudioRagdollPoseId
  | 'segel_bertahan'
  | 'kuda_kuda_rendah'
  | 'lonjakan'
  | 'lonjakan_pegas'
  | 'lompatan'
  | 'lompatan_udara'
  | 'hantaman'
  | 'hantaman_tanah'
  | 'kombo_ragdoll'
  | 'berdiri'
  | 'siaga';

const POSE_ALIAS_MAP: Record<string, StudioRagdollPoseId> = {
  static_fullbody: 'static_fullbody',
  stand: 'stand',
  berdiri: 'stand',
  idle: 'idle',
  siaga: 'idle',
  guard_seal: 'guard_seal',
  segel_bertahan: 'guard_seal',
  crouch_charge: 'crouch_charge',
  kuda_kuda_rendah: 'crouch_charge',
  surge_coil: 'surge_coil',
  lonjakan: 'surge_coil',
  lonjakan_pegas: 'surge_coil',
  aerial_leap: 'aerial_leap',
  lompatan: 'aerial_leap',
  lompatan_udara: 'aerial_leap',
  ground_slam: 'ground_slam',
  hantaman: 'ground_slam',
  hantaman_tanah: 'ground_slam',
  ragdoll_combo: 'ragdoll_combo',
  kombo_ragdoll: 'ragdoll_combo',
};

export function normalizeRagdollPoseKey(pose: RagdollPoseAlias | RigAnimState): StudioRagdollPoseId {
  const key = String(pose).trim().toLowerCase();
  return POSE_ALIAS_MAP[key] ?? 'idle';
}

export function isRagdollManagedState(state: RigAnimState): state is StudioRagdollPoseId {
  return (
    state === 'static_fullbody' ||
    state === 'guard_seal' ||
    state === 'crouch_charge' ||
    state === 'surge_coil' ||
    state === 'aerial_leap' ||
    state === 'ground_slam' ||
    state === 'ragdoll_combo'
  );
}

/** Frame pose lengkap berbasis saluran sendi ragdoll 2D (kompatibel dengan BlendableSkeletalPose) */
export interface RagdollPoseFrame extends BlendableSkeletalPose {
  /** Intensitas puncak VFX elemen tipis (0..1, menyala hanya di puncak pose/transisi) */
  vfxPeakAlpha: number;
}

export const NEUTRAL_RAGDOLL_FRAME: RagdollPoseFrame = {
  hipX: 0,
  hipY: 0,
  torsoRot: 0,
  torsoScaleX: 1,
  torsoScaleY: 1,
  bodyScaleX: 1,
  bodyScaleY: 1,
  bodySkewX: 0,
  leadArmScaleX: 1,
  leadArmScaleY: 1,
  headRot: 0,
  farUpperArmRot: 4,
  farLowerArmRot: -6,
  nearUpperArmRot: -4,
  nearLowerArmRot: -4,
  weaponRot: 8,
  farLegRot: 0,
  farShinRot: 0,
  nearLegRot: 0,
  nearShinRot: 0,
  skirtRot: 0,
  scarf1Rot: 0,
  scarf2Rot: 0,
  scarf3Rot: 0,
  hairBackRot: 0,
  hairMidRot: 0,
  hairTipRot: 0,
  hairBangsRot: 0,
  ahogeRot: 0,
  vfxPeakAlpha: 0,
};

/** Saluran kunci pose kanonik untuk interpolasi frame langsung (Segel, Kuda-kuda, Lompatan, Hantaman, dll) */
export const CANONICAL_RAGDOLL_FRAMES: Record<StudioRagdollPoseId, RagdollPoseFrame> = {
  static_fullbody: { ...NEUTRAL_RAGDOLL_FRAME },
  stand: {
    ...NEUTRAL_RAGDOLL_FRAME,
    hipY: -2,
    torsoRot: -1.5,
    headRot: 1.5,
    farUpperArmRot: 10,
    farLowerArmRot: -12,
    nearUpperArmRot: -8,
    nearLowerArmRot: -8,
    weaponRot: 12,
  },
  idle: {
    ...NEUTRAL_RAGDOLL_FRAME,
    hipY: 4,
    torsoRot: 4,
    headRot: -2,
    farUpperArmRot: -12,
    farLowerArmRot: -22,
    nearUpperArmRot: 10,
    nearLowerArmRot: -18,
    weaponRot: 6,
    farLegRot: 8,
    farShinRot: 8,
    nearLegRot: -10,
    nearShinRot: 12,
  },
  guard_seal: {
    ...NEUTRAL_RAGDOLL_FRAME,
    hipX: -2,
    hipY: 10,
    torsoRot: 4,
    headRot: -4,
    farUpperArmRot: -62,
    farLowerArmRot: -88,
    nearUpperArmRot: -48,
    nearLowerArmRot: -94,
    weaponRot: -14,
    farLegRot: 22,
    farShinRot: 24,
    nearLegRot: -26,
    nearShinRot: 32,
    scarf1Rot: -6,
    scarf2Rot: 4,
    scarf3Rot: -8,
    hairBackRot: -3,
    vfxPeakAlpha: 0.72,
  },
  crouch_charge: {
    ...NEUTRAL_RAGDOLL_FRAME,
    hipX: -6,
    hipY: 36,
    torsoRot: 28,
    headRot: -20,
    farUpperArmRot: -28,
    farLowerArmRot: -82,
    nearUpperArmRot: 46,
    nearLowerArmRot: -42,
    weaponRot: -24,
    farLegRot: 48,
    farShinRot: 86,
    nearLegRot: -62,
    nearShinRot: 92,
    skirtRot: 14,
    scarf1Rot: -18,
    scarf2Rot: -22,
    scarf3Rot: -26,
    hairBackRot: -14,
    hairMidRot: -12,
    hairTipRot: -16,
    vfxPeakAlpha: 0.68,
  },
  surge_coil: {
    ...NEUTRAL_RAGDOLL_FRAME,
    hipX: 8,
    hipY: 16,
    torsoRot: 34,
    headRot: -22,
    farUpperArmRot: -84,
    farLowerArmRot: -44,
    nearUpperArmRot: 68,
    nearLowerArmRot: -34,
    weaponRot: -30,
    farLegRot: 56,
    farShinRot: 36,
    nearLegRot: -46,
    nearShinRot: 62,
    skirtRot: 20,
    scarf1Rot: -28,
    scarf2Rot: -36,
    scarf3Rot: -42,
    hairBackRot: -22,
    hairMidRot: -20,
    hairTipRot: -26,
    vfxPeakAlpha: 0.78,
  },
  aerial_leap: {
    ...NEUTRAL_RAGDOLL_FRAME,
    hipX: 12,
    hipY: -50,
    torsoRot: 18,
    headRot: -12,
    farUpperArmRot: -126,
    farLowerArmRot: -28,
    nearUpperArmRot: 58,
    nearLowerArmRot: -52,
    weaponRot: -36,
    farLegRot: 34,
    farShinRot: 94,
    nearLegRot: -64,
    nearShinRot: 98,
    skirtRot: 24,
    scarf1Rot: -34,
    scarf2Rot: -44,
    scarf3Rot: -52,
    hairBackRot: -26,
    hairMidRot: -28,
    hairTipRot: -34,
    ahogeRot: -20,
    vfxPeakAlpha: 0.88,
  },
  ground_slam: {
    ...NEUTRAL_RAGDOLL_FRAME,
    hipX: 14,
    hipY: 32,
    torsoRot: 38,
    headRot: -18,
    farUpperArmRot: 48,
    farLowerArmRot: -18,
    nearUpperArmRot: -78,
    nearLowerArmRot: -48,
    weaponRot: 44,
    farLegRot: 44,
    farShinRot: 78,
    nearLegRot: -56,
    nearShinRot: 84,
    skirtRot: 26,
    scarf1Rot: 22,
    scarf2Rot: 30,
    scarf3Rot: 38,
    hairBackRot: 18,
    hairMidRot: 22,
    hairTipRot: 28,
    ahogeRot: 22,
    vfxPeakAlpha: 0.95,
  },
  ragdoll_combo: {
    ...NEUTRAL_RAGDOLL_FRAME,
    hipX: 0,
    hipY: 10,
    torsoRot: 12,
    headRot: -8,
    farUpperArmRot: -48,
    farLowerArmRot: -68,
    nearUpperArmRot: -28,
    nearLowerArmRot: -64,
    farLegRot: 24,
    farShinRot: 34,
    nearLegRot: -32,
    nearShinRot: 42,
    vfxPeakAlpha: 0.6,
  },
};

export interface RagdollTransitionOptions {
  /** Override durasi transisi dalam milidetik (default: dari POSE_TRANSITION_MATRIX) */
  durationMs?: number;
  /** Override kurva easing (default: dari POSE_TRANSITION_MATRIX) */
  easing?: PoseTransitionEasing;
  /** Override lengkungan vertikal (negatif = naik saat lompat, positif = menekan ke tanah) */
  arcLiftPx?: number;
  /** Pengali inersia rambut/selendang saat bertransisi */
  clothWhipGain?: number;
  /** Jika true, langsung melompat ke pose target tanpa interpolasi */
  immediate?: boolean;
}

export interface RagdollTransitionSnapshot extends PoseTransitionStateInfo {
  /** Nilai kurva easing saat ini (bisa sedikit overshoot ~1.04 pada snap_spring) */
  easedProgress: number;
  /** Waktu berjalan transisi aktif (ms) */
  elapsedMs: number;
  /** Sisa waktu transisi (ms) */
  remainingMs: number;
  /** Indeks frame diskrit pada 30 FPS di dalam transisi saat ini */
  frameIndex30Fps: number;
  /** Total estimasi frame diskrit pada 30 FPS untuk transisi saat ini */
  totalFrames30Fps: number;
  /** Offset vertikal balistik yang sedang diterapkan (px) */
  arcLiftPx: number;
  /** Label deskriptif transisi (mis. "Segel → Kuda-Kuda Rendah") */
  label: string;
}

export interface RagdollSequencePlaybackState {
  active: boolean;
  chainId: string | null;
  stepIndex: number;
  totalSteps: number;
  stepElapsedMs: number;
  stepHoldMs: number;
}

export interface RagdollEngineStepResult {
  frame: RagdollPoseFrame;
  poseId: StudioRagdollPoseId;
  transition: RagdollTransitionSnapshot;
  sequence: RagdollSequencePlaybackState;
  solvedSkeleton?: SolvedStudioSkeleton;
  /** Nomor tick 30 FPS monotonik */
  tickIndex: number;
  /** Jam simulasi 30 FPS dalam detik */
  clockSec: number;
  /** Sub-frame interpolation alpha (0..1) untuk rendering di monitor > 30Hz */
  renderAlpha: number;
  /** Sinyal apakah pose target baru saja berganti pada tick ini (berguna untuk sinkronisasi UI) */
  poseChanged: boolean;
}

export type RagdollEngineListener = (result: RagdollEngineStepResult) => void;

export interface RagdollEngineConfig {
  initialPose?: RagdollPoseAlias;
  gender?: Gender;
  playbackRate?: number;
  reducedMotion?: boolean;
  /** Jika true, hasil stepFixed otomatis menyertakan solvedSkeleton 15-tulang FK */
  solveSkeletonEachTick?: boolean;
  /** Callback saat rangkaian pose otomatis berpindah ke pose berikutnya */
  onSequencePoseChange?: (pose: StudioRagdollPoseId, stepIndex: number, totalSteps: number) => void;
  /** Callback saat rangkaian pose otomatis selesai seluruhnya */
  onSequenceComplete?: (chainId: string | null) => void;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Interpolasi sudut terpendek dalam derajat agar rotasi sendi tidak pernah berputar 360° */
export function lerpAngleDeg(fromDeg: number, toDeg: number, t: number): number {
  const delta = ((((toDeg - fromDeg) % 360) + 540) % 360) - 180;
  return fromDeg + delta * t;
}

export function getCanonicalRagdollFrame(pose: RagdollPoseAlias | RigAnimState): RagdollPoseFrame {
  const id = normalizeRagdollPoseKey(pose);
  const libEntry = RAGDOLL_POSE_BY_ID[id];
  const base = CANONICAL_RAGDOLL_FRAMES[id] ?? NEUTRAL_RAGDOLL_FRAME;
  if (!libEntry?.canonicalPose) {
    return { ...base };
  }
  return {
    ...base,
    ...libEntry.canonicalPose,
    // Pastikan rigid-body scale tetap terkunci pada 1.0
    bodyScaleX: 1,
    bodyScaleY: 1,
    bodySkewX: 0,
    leadArmScaleX: 1,
    leadArmScaleY: 1,
  };
}

export function extractRagdollFrameFromPose(
  pose: BlendableSkeletalPose,
  vfxPeakAlpha = 0
): RagdollPoseFrame {
  return {
    hipX: pose.hipX,
    hipY: pose.hipY,
    torsoRot: pose.torsoRot,
    torsoScaleX: pose.torsoScaleX,
    torsoScaleY: pose.torsoScaleY,
    bodyScaleX: 1,
    bodyScaleY: 1,
    bodySkewX: 0,
    leadArmScaleX: 1,
    leadArmScaleY: 1,
    headRot: pose.headRot,
    farUpperArmRot: pose.farUpperArmRot,
    farLowerArmRot: pose.farLowerArmRot,
    nearUpperArmRot: pose.nearUpperArmRot,
    nearLowerArmRot: pose.nearLowerArmRot,
    weaponRot: pose.weaponRot,
    farLegRot: pose.farLegRot,
    farShinRot: pose.farShinRot,
    nearLegRot: pose.nearLegRot,
    nearShinRot: pose.nearShinRot,
    skirtRot: pose.skirtRot,
    scarf1Rot: pose.scarf1Rot,
    scarf2Rot: pose.scarf2Rot,
    scarf3Rot: pose.scarf3Rot,
    hairBackRot: pose.hairBackRot,
    hairMidRot: pose.hairMidRot,
    hairTipRot: pose.hairTipRot,
    hairBangsRot: pose.hairBangsRot,
    ahogeRot: pose.ahogeRot,
    vfxPeakAlpha,
  };
}

/**
 * Menginterpolasi dua `RagdollPoseFrame` berdasarkan progres ternormalisasi `rawU ∈ [0..1]`
 * dan faktor kurva easing `easedAlpha`, lengkap dengan:
 * - shortest-arc angle blending untuk semua sendi tubuh
 * - lengkungan vertikal balistik (`arcLiftPx`) untuk transisi lompatan & hantaman
 * - lag inersia sekunder pada selendang, rok, dan rambut (cloth follow-through)
 * - pembatasan sudut anatomis dan kunci panjang tulang kaku (rigid-body lock)
 */
export function interpolateRagdollFrames(
  from: RagdollPoseFrame,
  to: RagdollPoseFrame,
  rawU: number,
  options?: {
    easing?: PoseTransitionEasing;
    easedAlpha?: number;
    arcLiftPx?: number;
    clothWhipGain?: number;
    reducedMotion?: boolean;
  }
): RagdollPoseFrame {
  const u = clamp(rawU, 0, 1);
  const easing = options?.easing ?? 'smooth_hermite';
  const alpha = options?.easedAlpha ?? evaluateTransitionCurve(u, easing);
  const motionGain = options?.reducedMotion ? 0.25 : 1.0;

  // Kurva sekunder sedikit tertinggal (follow-through) agar kain & rambut melambai alami
  const secondaryU = clamp((u - 0.08) / 0.92, 0, 1);
  const secondaryAlpha = evaluateTransitionCurve(secondaryU, 'smooth_hermite');
  const bell = Math.sin(u * Math.PI);

  const arcLiftPx = (options?.arcLiftPx ?? 0) * bell * motionGain;
  const clothWhipGain = (options?.clothWhipGain ?? 1.0) * motionGain;

  // Dorongan angin translasi (gerak ke kanan atau turun memicu sapuan selendang/rambut berlawanan)
  const deltaHipX = to.hipX - from.hipX;
  const deltaHipY = to.hipY - from.hipY;
  const whipImpulseDeg = clamp(
    (-deltaHipX * 0.65 - deltaHipY * 0.22) * bell * 0.35 * clothWhipGain,
    -26,
    26
  );

  const hipX = clamp(lerp(from.hipX, to.hipX, alpha), -28, 30);
  const hipY = clamp(lerp(from.hipY, to.hipY, alpha) + arcLiftPx, -62, 46);

  return {
    hipX,
    hipY,
    torsoRot: clamp(lerpAngleDeg(from.torsoRot, to.torsoRot, alpha), -28, 48),
    torsoScaleX: clamp(lerp(from.torsoScaleX, to.torsoScaleX, alpha), 0.975, 1.025),
    torsoScaleY: clamp(lerp(from.torsoScaleY, to.torsoScaleY, alpha), 0.975, 1.025),
    bodyScaleX: 1,
    bodyScaleY: 1,
    bodySkewX: 0,
    leadArmScaleX: 1,
    leadArmScaleY: 1,
    headRot: clamp(lerpAngleDeg(from.headRot, to.headRot, alpha), -28, 28),
    farUpperArmRot: clamp(lerpAngleDeg(from.farUpperArmRot, to.farUpperArmRot, alpha), -158, 108),
    farLowerArmRot: clamp(lerpAngleDeg(from.farLowerArmRot, to.farLowerArmRot, alpha), -138, 42),
    nearUpperArmRot: clamp(
      lerpAngleDeg(from.nearUpperArmRot, to.nearUpperArmRot, alpha),
      -152,
      108
    ),
    nearLowerArmRot: clamp(
      lerpAngleDeg(from.nearLowerArmRot, to.nearLowerArmRot, alpha),
      -138,
      42
    ),
    weaponRot: lerpAngleDeg(from.weaponRot, to.weaponRot, alpha),
    farLegRot: clamp(lerpAngleDeg(from.farLegRot, to.farLegRot, alpha), -88, 78),
    farShinRot: clamp(lerpAngleDeg(from.farShinRot, to.farShinRot, alpha), -28, 132),
    nearLegRot: clamp(lerpAngleDeg(from.nearLegRot, to.nearLegRot, alpha), -88, 78),
    nearShinRot: clamp(lerpAngleDeg(from.nearShinRot, to.nearShinRot, alpha), -28, 132),
    skirtRot: lerpAngleDeg(from.skirtRot, to.skirtRot, secondaryAlpha) + whipImpulseDeg * 0.45,
    scarf1Rot: lerpAngleDeg(from.scarf1Rot, to.scarf1Rot, secondaryAlpha) + whipImpulseDeg * 0.8,
    scarf2Rot: lerpAngleDeg(from.scarf2Rot, to.scarf2Rot, secondaryAlpha) + whipImpulseDeg * 1.0,
    scarf3Rot: lerpAngleDeg(from.scarf3Rot, to.scarf3Rot, secondaryAlpha) + whipImpulseDeg * 1.15,
    hairBackRot:
      lerpAngleDeg(from.hairBackRot, to.hairBackRot, secondaryAlpha) + whipImpulseDeg * 0.65,
    hairMidRot:
      lerpAngleDeg(from.hairMidRot, to.hairMidRot, secondaryAlpha) + whipImpulseDeg * 0.78,
    hairTipRot:
      lerpAngleDeg(from.hairTipRot, to.hairTipRot, secondaryAlpha) + whipImpulseDeg * 0.92,
    hairBangsRot: clamp(
      lerpAngleDeg(from.hairBangsRot, to.hairBangsRot, secondaryAlpha) + whipImpulseDeg * 0.14,
      -4.5,
      4.5
    ),
    ahogeRot: lerpAngleDeg(from.ahogeRot, to.ahogeRot, secondaryAlpha) + whipImpulseDeg * 0.7,
    vfxPeakAlpha: clamp(lerp(from.vfxPeakAlpha, to.vfxPeakAlpha, alpha), 0, 1),
  };
}

/**
 * Menghasilkan seluruh daftar frame diskrit pada 30 FPS untuk sebuah transisi antar dua pose
 * (berguna untuk pratinjau timeline, verifikasi kurva, atau baking sprite).
 */
export function sampleRagdollTransitionFrames30Fps(
  fromPose: RagdollPoseAlias,
  toPose: RagdollPoseAlias,
  options?: RagdollTransitionOptions & { gender?: Gender; reducedMotion?: boolean }
): Array<{
  frameIndex: number;
  timeMs: number;
  progress: number;
  easedProgress: number;
  frame: RagdollPoseFrame;
}> {
  const fromId = normalizeRagdollPoseKey(fromPose);
  const toId = normalizeRagdollPoseKey(toPose);
  const spec = resolvePoseTransitionSpec(fromId, toId);
  const durationMs = Math.max(RAGDOLL_FIXED_STEP_MS, options?.durationMs ?? spec.durationMs);
  const easing = options?.easing ?? spec.easing;
  const arcLiftPx = options?.arcLiftPx ?? spec.arcLiftPx;
  const clothWhipGain = options?.clothWhipGain ?? spec.clothWhipGain;

  const fromFrame = getCanonicalRagdollFrame(fromId);
  const toFrame = getCanonicalRagdollFrame(toId);
  const totalSteps = Math.max(1, Math.ceil(durationMs / RAGDOLL_FIXED_STEP_MS));

  const samples: Array<{
    frameIndex: number;
    timeMs: number;
    progress: number;
    easedProgress: number;
    frame: RagdollPoseFrame;
  }> = [];

  for (let i = 0; i <= totalSteps; i++) {
    const timeMs = Math.min(durationMs, i * RAGDOLL_FIXED_STEP_MS);
    const progress = clamp(timeMs / durationMs, 0, 1);
    const easedProgress = evaluateTransitionCurve(progress, easing);
    const frame = interpolateRagdollFrames(fromFrame, toFrame, progress, {
      easing,
      easedAlpha: easedProgress,
      arcLiftPx,
      clothWhipGain,
      reducedMotion: options?.reducedMotion,
    });
    samples.push({
      frameIndex: i,
      timeMs: Number(timeMs.toFixed(1)),
      progress: Number(progress.toFixed(3)),
      easedProgress: Number(easedProgress.toFixed(3)),
      frame,
    });
  }

  return samples;
}

/**
 * Kelas utama pengelola transisi frame ragdoll dengan fixed-timestep 30 FPS.
 */
export class RagdollEngine {
  private gender: Gender;
  private playbackRate: number;
  private reducedMotion: boolean;
  private solveSkeletonEachTick: boolean;

  private currentPoseId: StudioRagdollPoseId;
  private fromPoseId: StudioRagdollPoseId | null = null;
  private currentFrame: RagdollPoseFrame;
  private previousFixedFrame: RagdollPoseFrame;
  private outgoingFrame: RagdollPoseFrame | null = null;
  private targetCanonicalFrame: RagdollPoseFrame;

  private transitionActive = false;
  private transitionElapsedMs = 0;
  private transitionDurationMs = 0;
  private transitionEasing: PoseTransitionEasing = 'smooth_hermite';
  private transitionArcLiftPx = 0;
  private transitionClothWhipGain = 1.0;
  private transitionLabel = '';

  // 30 FPS fixed-timestep accumulator state
  private accumulatorMs = 0;
  private tickIndex = 0;
  private clockSec = 0;

  // Automated sequence runner state (runs strictly on the 30 FPS fixed timestep)
  private sequenceActive = false;
  private sequenceChainId: string | null = null;
  private sequenceSteps: StudioTransitionChainStep[] = [];
  private sequenceStepIndex = 0;
  private sequenceStepElapsedMs = 0;
  private onSequencePoseChange?: (
    pose: StudioRagdollPoseId,
    stepIndex: number,
    totalSteps: number
  ) => void;
  private onSequenceComplete?: (chainId: string | null) => void;

  private listeners = new Set<RagdollEngineListener>();
  private unsubscribeSharedTicker: (() => void) | null = null;

  constructor(config?: RagdollEngineConfig) {
    this.gender = config?.gender ?? 'pria';
    this.playbackRate = clamp(config?.playbackRate ?? 1.0, 0.1, 4.0);
    this.reducedMotion = Boolean(config?.reducedMotion);
    this.solveSkeletonEachTick = Boolean(config?.solveSkeletonEachTick);
    this.onSequencePoseChange = config?.onSequencePoseChange;
    this.onSequenceComplete = config?.onSequenceComplete;

    const initialId = normalizeRagdollPoseKey(config?.initialPose ?? 'static_fullbody');
    this.currentPoseId = initialId;
    const initialFrame = getCanonicalRagdollFrame(initialId);
    this.currentFrame = { ...initialFrame };
    this.previousFixedFrame = { ...initialFrame };
    this.targetCanonicalFrame = { ...initialFrame };
  }

  public setGender(gender: Gender): void {
    this.gender = gender;
  }

  public setPlaybackRate(rate: number): void {
    this.playbackRate = clamp(rate, 0.1, 4.0);
  }

  public setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
  }

  public setSequenceCallbacks(callbacks: {
    onSequencePoseChange?: (
      pose: StudioRagdollPoseId,
      stepIndex: number,
      totalSteps: number
    ) => void;
    onSequenceComplete?: (chainId: string | null) => void;
  }): void {
    this.onSequencePoseChange = callbacks.onSequencePoseChange;
    this.onSequenceComplete = callbacks.onSequenceComplete;
  }

  public getCurrentPoseId(): StudioRagdollPoseId {
    return this.currentPoseId;
  }

  public getCurrentFrame(): RagdollPoseFrame {
    return { ...this.currentFrame };
  }

  public getTransitionSnapshot(): RagdollTransitionSnapshot {
    const active = this.transitionActive && this.transitionDurationMs > 0;
    const rawProgress = active
      ? clamp(this.transitionElapsedMs / Math.max(1e-3, this.transitionDurationMs), 0, 1)
      : 1;
    const easedProgress = active
      ? evaluateTransitionCurve(rawProgress, this.transitionEasing)
      : 1;
    const totalFrames30Fps = active
      ? Math.max(1, Math.ceil(this.transitionDurationMs / RAGDOLL_FIXED_STEP_MS))
      : 0;
    const frameIndex30Fps = active
      ? Math.min(totalFrames30Fps, Math.round(this.transitionElapsedMs / RAGDOLL_FIXED_STEP_MS))
      : 0;

    return {
      active,
      fromState: active ? this.fromPoseId : null,
      toState: this.currentPoseId,
      progress: Number(rawProgress.toFixed(3)),
      easedProgress: Number(easedProgress.toFixed(3)),
      elapsedMs: Math.round(active ? this.transitionElapsedMs : 0),
      remainingMs: Math.round(
        active ? Math.max(0, this.transitionDurationMs - this.transitionElapsedMs) : 0
      ),
      durationMs: Math.round(active ? this.transitionDurationMs : 0),
      easing: this.transitionEasing,
      frameIndex30Fps,
      totalFrames30Fps,
      arcLiftPx: active
        ? Number((this.transitionArcLiftPx * Math.sin(rawProgress * Math.PI)).toFixed(2))
        : 0,
      label: active
        ? this.transitionLabel
        : RAGDOLL_POSE_BY_ID[this.currentPoseId]?.name ?? this.currentPoseId,
    };
  }

  public getSequenceState(): RagdollSequencePlaybackState {
    const currentStep = this.sequenceSteps[this.sequenceStepIndex];
    return {
      active: this.sequenceActive,
      chainId: this.sequenceActive ? this.sequenceChainId : null,
      stepIndex: this.sequenceActive ? this.sequenceStepIndex : 0,
      totalSteps: this.sequenceActive ? this.sequenceSteps.length : 0,
      stepElapsedMs: Math.round(this.sequenceActive ? this.sequenceStepElapsedMs : 0),
      stepHoldMs: this.sequenceActive && currentStep ? currentStep.holdMs : 0,
    };
  }

  /**
   * Menanamkan pose awal/statis (mis. `static_fullbody`) tanpa memicu transisi,
   * sehingga perpindahan pose berikutnya langsung berinterpolasi mulus dari titik ini.
   */
  public seedPose(
    pose: RagdollPoseAlias | RigAnimState,
    customFrame?: BlendableSkeletalPose
  ): void {
    const id = normalizeRagdollPoseKey(pose);
    const frame = customFrame
      ? extractRagdollFrameFromPose(customFrame)
      : getCanonicalRagdollFrame(id);

    this.currentPoseId = id;
    this.fromPoseId = null;
    this.currentFrame = { ...frame };
    this.previousFixedFrame = { ...frame };
    this.targetCanonicalFrame = { ...frame };
    this.outgoingFrame = null;
    this.transitionActive = false;
    this.transitionElapsedMs = 0;
    this.transitionDurationMs = 0;
    this.transitionArcLiftPx = 0;
    this.transitionClothWhipGain = 1.0;
    this.transitionLabel = '';
  }

  /**
   * Memulai transisi halus dari pose saat ini (termasuk jika masih di tengah transisi lain)
   * menuju pose target (Segel Bertahan, Kuda-kuda Rendah, Lompatan, Hantaman, dll).
   */
  public transitionTo(
    targetPose: RagdollPoseAlias | RigAnimState,
    options?: RagdollTransitionOptions
  ): PoseTransitionSpec {
    const nextId = normalizeRagdollPoseKey(targetPose);
    const prevId = this.currentPoseId;
    const spec = resolvePoseTransitionSpec(prevId, nextId);

    if (options?.immediate || (prevId === nextId && !this.transitionActive)) {
      this.seedPose(nextId);
      return spec;
    }

    // Tangkap frame terinterpolasi saat ini sebagai titik awal agar bebas patah (zero popping)
    this.outgoingFrame = { ...this.currentFrame };
    this.fromPoseId = prevId;
    this.currentPoseId = nextId;
    this.targetCanonicalFrame = getCanonicalRagdollFrame(nextId);

    this.transitionActive = true;
    this.transitionElapsedMs = 0;
    this.transitionDurationMs = Math.max(
      RAGDOLL_FIXED_STEP_MS,
      options?.durationMs ?? spec.durationMs
    );
    this.transitionEasing = options?.easing ?? spec.easing;
    this.transitionArcLiftPx = options?.arcLiftPx ?? spec.arcLiftPx;
    this.transitionClothWhipGain = options?.clothWhipGain ?? spec.clothWhipGain;
    this.transitionLabel = spec.label;

    return {
      ...spec,
      durationMs: this.transitionDurationMs,
      easing: this.transitionEasing,
      arcLiftPx: this.transitionArcLiftPx,
      clothWhipGain: this.transitionClothWhipGain,
    };
  }

  /**
   * Memulai rangkaian transisi pose otomatis (mis. Segel → Kuda-kuda → Lompatan → Hantaman)
   * yang dijalankan tepat di dalam loop fixed-timestep 30 FPS.
   */
  public playSequence(
    steps: StudioTransitionChainStep[],
    chainId: string | null = 'custom_sequence'
  ): void {
    if (steps.length === 0) {
      this.stopSequence();
      return;
    }
    this.sequenceSteps = steps.map((s) => ({
      pose: normalizeRagdollPoseKey(s.pose),
      holdMs: Math.max(RAGDOLL_FIXED_STEP_MS, s.holdMs),
    }));
    this.sequenceChainId = chainId;
    this.sequenceStepIndex = 0;
    this.sequenceStepElapsedMs = 0;
    this.sequenceActive = true;

    const first = this.sequenceSteps[0];
    this.transitionTo(first.pose);
    this.onSequencePoseChange?.(first.pose, 0, this.sequenceSteps.length);
  }

  /** Memainkan preset chain dari `STUDIO_TRANSITION_CHAINS` berdasarkan ID */
  public playPresetChain(chainId: string): boolean {
    const found = STUDIO_TRANSITION_CHAINS.find((c) => c.id === chainId);
    if (!found) return false;
    this.playSequence(found.steps, found.id);
    return true;
  }

  public stopSequence(): void {
    this.sequenceActive = false;
    this.sequenceChainId = null;
    this.sequenceSteps = [];
    this.sequenceStepIndex = 0;
    this.sequenceStepElapsedMs = 0;
  }

  public reset(initialPose: RagdollPoseAlias = 'static_fullbody'): void {
    this.stopSequence();
    this.accumulatorMs = 0;
    this.tickIndex = 0;
    this.clockSec = 0;
    this.seedPose(initialPose);
  }

  /**
   * Memajukan simulasi tepat 1 langkah fixed-timestep 30 FPS (`33.333ms * playbackRate`).
   */
  public stepFixed(fixedDtSec: number = RAGDOLL_FIXED_STEP_SEC): RagdollEngineStepResult {
    const scaledDtMs = Math.max(1, fixedDtSec * 1000 * this.playbackRate);
    this.previousFixedFrame = { ...this.currentFrame };
    this.tickIndex += 1;
    this.clockSec += fixedDtSec * this.playbackRate;

    let poseChanged = false;

    // 1. Evaluasi rangkaian pose otomatis pada tick 30 FPS yang deterministik
    if (this.sequenceActive && this.sequenceSteps.length > 0) {
      this.sequenceStepElapsedMs += scaledDtMs;
      const activeStep = this.sequenceSteps[this.sequenceStepIndex];
      if (activeStep && this.sequenceStepElapsedMs >= activeStep.holdMs) {
        this.sequenceStepElapsedMs -= activeStep.holdMs;
        const nextIdx = this.sequenceStepIndex + 1;
        if (nextIdx < this.sequenceSteps.length) {
          this.sequenceStepIndex = nextIdx;
          const nextStep = this.sequenceSteps[nextIdx];
          this.transitionTo(nextStep.pose);
          poseChanged = true;
          this.onSequencePoseChange?.(nextStep.pose, nextIdx, this.sequenceSteps.length);
        } else {
          const finishedId = this.sequenceChainId;
          this.stopSequence();
          this.onSequenceComplete?.(finishedId);
        }
      }
    }

    // 2. Interpolasi frame transisi aktif berbasis waktu
    if (this.transitionActive && this.outgoingFrame && this.transitionDurationMs > 0) {
      this.transitionElapsedMs += scaledDtMs;
      const rawU = clamp(this.transitionElapsedMs / this.transitionDurationMs, 0, 1);
      const easedAlpha = evaluateTransitionCurve(rawU, this.transitionEasing);

      this.currentFrame = interpolateRagdollFrames(
        this.outgoingFrame,
        this.targetCanonicalFrame,
        rawU,
        {
          easing: this.transitionEasing,
          easedAlpha,
          arcLiftPx: this.transitionArcLiftPx,
          clothWhipGain: this.transitionClothWhipGain,
          reducedMotion: this.reducedMotion,
        }
      );

      if (rawU >= 1) {
        this.currentFrame = { ...this.targetCanonicalFrame };
        this.outgoingFrame = null;
        this.transitionActive = false;
        this.transitionElapsedMs = this.transitionDurationMs;
      }
    } else {
      this.currentFrame = { ...this.targetCanonicalFrame };
    }

    const result = this.buildStepResult(1, poseChanged);
    this.emit(result);
    return result;
  }

  /**
   * Memajukan engine dari delta frame browser yang bervariasi (`rawDtMs`) menggunakan
   * akumulator fixed-timestep 30 FPS (33.333ms) + interpolasi sub-frame (`renderAlpha`).
   */
  public advance(rawDtMs: number): RagdollEngineStepResult {
    const safeDtMs = clamp(rawDtMs, 0, 120);
    this.accumulatorMs += safeDtMs;

    let steps = 0;
    let lastPoseChanged = false;
    while (
      this.accumulatorMs >= RAGDOLL_FIXED_STEP_MS &&
      steps < MAX_FIXED_STEPS_PER_ADVANCE
    ) {
      this.accumulatorMs -= RAGDOLL_FIXED_STEP_MS;
      const stepped = this.stepFixed(RAGDOLL_FIXED_STEP_SEC);
      lastPoseChanged = lastPoseChanged || stepped.poseChanged;
      steps += 1;
    }

    if (this.accumulatorMs > RAGDOLL_FIXED_STEP_MS * MAX_FIXED_STEPS_PER_ADVANCE) {
      this.accumulatorMs = 0;
    }

    const renderAlpha = clamp(this.accumulatorMs / RAGDOLL_FIXED_STEP_MS, 0, 1);
    const smoothFrame =
      renderAlpha > 0.001 && renderAlpha < 0.999
        ? interpolateRagdollFrames(this.previousFixedFrame, this.currentFrame, renderAlpha, {
            easing: 'smooth_hermite',
            easedAlpha: renderAlpha,
            arcLiftPx: 0,
            clothWhipGain: 0,
            reducedMotion: this.reducedMotion,
          })
        : { ...this.currentFrame };

    return {
      ...this.buildStepResult(renderAlpha, lastPoseChanged),
      frame: smoothFrame,
    };
  }

  /**
   * Memadukan frame klip rig 30 FPS yang masuk (`incomingPose`) dengan snapshot pose
   * sebelumnya secara mulus selama transisi aktif — mempertahankan gerak napas/aksi
   * di klip tujuan sekaligus memastikan transisi antar pose ragdoll bebas patah.
   */
  public blendIncomingPose<T extends BlendableSkeletalPose>(
    incomingPose: T,
    targetState: RigAnimState,
    fixedDtSec: number = RAGDOLL_FIXED_STEP_SEC,
    reducedMotion = this.reducedMotion
  ): { pose: T; transition: RagdollTransitionSnapshot } {
    const incomingFrame = extractRagdollFrameFromPose(incomingPose);
    this.targetCanonicalFrame = incomingFrame;

    if (!this.transitionActive || !this.outgoingFrame || this.transitionDurationMs <= 0) {
      this.currentFrame = incomingFrame;
      this.currentPoseId = normalizeRagdollPoseKey(targetState);
      return {
        pose: incomingPose,
        transition: this.getTransitionSnapshot(),
      };
    }

    const dtMs = clamp(fixedDtSec * 1000, 1, 100);
    this.transitionElapsedMs += dtMs;
    const rawU = clamp(this.transitionElapsedMs / this.transitionDurationMs, 0, 1);
    const easedAlpha = evaluateTransitionCurve(rawU, this.transitionEasing);

    const blended = interpolateRagdollFrames(this.outgoingFrame, incomingFrame, rawU, {
      easing: this.transitionEasing,
      easedAlpha,
      arcLiftPx: this.transitionArcLiftPx,
      clothWhipGain: this.transitionClothWhipGain,
      reducedMotion,
    });

    if (rawU >= 1) {
      this.outgoingFrame = null;
      this.transitionActive = false;
    }

    this.currentFrame = blended;

    const merged: T = {
      ...incomingPose,
      hipX: blended.hipX,
      hipY: blended.hipY,
      torsoRot: blended.torsoRot,
      torsoScaleX: blended.torsoScaleX,
      torsoScaleY: blended.torsoScaleY,
      bodyScaleX: blended.bodyScaleX,
      bodyScaleY: blended.bodyScaleY,
      bodySkewX: blended.bodySkewX,
      leadArmScaleX: blended.leadArmScaleX,
      leadArmScaleY: blended.leadArmScaleY,
      headRot: blended.headRot,
      farUpperArmRot: blended.farUpperArmRot,
      farLowerArmRot: blended.farLowerArmRot,
      nearUpperArmRot: blended.nearUpperArmRot,
      nearLowerArmRot: blended.nearLowerArmRot,
      weaponRot: blended.weaponRot,
      farLegRot: blended.farLegRot,
      farShinRot: blended.farShinRot,
      nearLegRot: blended.nearLegRot,
      nearShinRot: blended.nearShinRot,
      skirtRot: blended.skirtRot,
      scarf1Rot: blended.scarf1Rot,
      scarf2Rot: blended.scarf2Rot,
      scarf3Rot: blended.scarf3Rot,
      hairBackRot: blended.hairBackRot,
      hairMidRot: blended.hairMidRot,
      hairTipRot: blended.hairTipRot,
      hairBangsRot: blended.hairBangsRot,
      ahogeRot: blended.ahogeRot,
    };

    return {
      pose: merged,
      transition: this.getTransitionSnapshot(),
    };
  }

  /** Berlangganan ke pembaruan setiap tick 30 FPS */
  public subscribe(listener: RagdollEngineListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** Menghubungkan RagdollEngine langsung ke global `sharedTicker30Fps` (33.333ms/tick) */
  public attachToSharedTicker(): () => void {
    if (this.unsubscribeSharedTicker) {
      return this.unsubscribeSharedTicker;
    }
    this.unsubscribeSharedTicker = sharedTicker30Fps.subscribe((tick: SharedTick30FpsPayload) => {
      this.stepFixed(tick.dtSec);
    });
    return () => this.detachFromSharedTicker();
  }

  public detachFromSharedTicker(): void {
    if (this.unsubscribeSharedTicker) {
      this.unsubscribeSharedTicker();
      this.unsubscribeSharedTicker = null;
    }
  }

  /** Memecahkan kerangka FK 15-tulang berdasarkan frame aktif saat ini */
  public solveCurrentSkeleton(gender: Gender = this.gender): SolvedStudioSkeleton {
    const asRigPose: RigPose = {
      ...this.currentFrame,
      smearAlpha: 0,
      smearAngle: 0,
      displayFrame: this.tickIndex,
      totalFrames: RAGDOLL_FIXED_FPS,
      isHitstop: false,
      timeSec: this.clockSec,
    };
    return solveStudioSkeleton(gender, asRigPose);
  }

  private buildStepResult(renderAlpha: number, poseChanged: boolean): RagdollEngineStepResult {
    return {
      frame: { ...this.currentFrame },
      poseId: this.currentPoseId,
      transition: this.getTransitionSnapshot(),
      sequence: this.getSequenceState(),
      solvedSkeleton: this.solveSkeletonEachTick ? this.solveCurrentSkeleton() : undefined,
      tickIndex: this.tickIndex,
      clockSec: Number(this.clockSec.toFixed(3)),
      renderAlpha: Number(renderAlpha.toFixed(3)),
      poseChanged,
    };
  }

  private emit(result: RagdollEngineStepResult): void {
    this.listeners.forEach((cb) => cb(result));
  }
}

export function createRagdollEngine(config?: RagdollEngineConfig): RagdollEngine {
  return new RagdollEngine(config);
}
