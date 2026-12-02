import React, { useId, useMemo, useRef } from 'react';
import { normalizeAppearance } from '../../game/customization';
import type { PuppetAtlasId } from '../../game/puppetAtlasEngine';
import {
  ALL_ANIME_PART_MASK,
  DEFAULT_HYBRID_PART_MASK,
  RAGDOLL_FOOT_ANCHORS,
  UNIFIED_RAGDOLL_PIVOTS,
  solveRagdoll2DFrame,
  type HybridPartMask,
  type PuppetRenderMode,
} from '../../game/ragdoll2dEngine';
import type {
  AppearanceConfig,
  BackVisualStyle,
  ElementType,
  GreavesVisualStyle,
  VambraceVisualStyle,
  WeaponVisualStyle,
} from '../../game/types';
import { useVfx } from '../vfx/VfxContext';
import {
  ANIME_ELEMENT_PALETTE,
  AnimeHeadSvg,
  expressionFromAnimState,
  type AnimeExpression,
} from './animeFaceSystem';
import type { GearMaterialTier } from '../../game/gearVisualizer';
import {
  applyVariantOffsetsToPivots,
  resolveRigVariant,
  type RigVariantPatch,
} from '../../game/shinobiRigVariants';
import type { ResolvedModularLayerVisuals } from '../../game/modularEquipmentSystem';
import {
  useShinobiRigPose,
  type RigAnimState,
  type RigPlaybackOptions,
  type RigPose,
} from './shinobiRigEngine';
import {
  buildCharacterDeformationRig,
  calculateDeformationMatrix,
  type CharacterDeformationRig,
} from '../../game/skeletalDeformationMatrix';
import {
  resolveCharacterCombatVisualProfile,
  type CharacterCombatVisualProfile,
} from '../../game/characterCombatVisuals';
import type { StudioLightAngle } from '../../game/shinobi3dTypes';
import { buildPainterlyCharacterPalette } from '../../game/painterlyCharacterPalette';
import {
  GearVisualizerDefs,
  getForgedSteelUrl,
  getGoldFiligreeUrl,
  getHaoriPatternUrl,
  getLacquerSheenUrl,
} from './GearVisualizerDefs';
import {
  Shinobi34BackAccessories,
  Shinobi34CosmeticAura,
  Shinobi34ForearmVambrace,
  Shinobi34HandGripCap,
  Shinobi34OpenHand,
  Shinobi34ShinGreave,
  Shinobi34ShoulderArmor,
  Shinobi34Thigh,
  Shinobi34Torso,
  Shinobi34UpperArm,
  Shinobi34WaistSkirt,
  Shinobi34Weapon,
  type Shinobi34VisualCtx,
} from './Shinobi34BodyParts';
import {
  Ragdoll2DMannequin,
  RagdollHeadProportionGuides,
  RagdollJointOverlay,
} from './Ragdoll2DMannequin';
import { evaluateEyeDynamics2D } from '../../game/eyeDynamics2D';
import { getReincarnationAura } from '../../game/reincarnationSystem';
import {
  ACTION_VFX_BY_ID,
  DEFAULT_VFX_TINT,
  VFX_ELEMENT_TINT,
  resolvePeakJurusVfx,
  type HighlightPartGroup,
} from '../../game/modularShapesLibrary';
import {
  solveStudioSkeleton,
  type StudioBoneId,
} from '../../game/studioSkeletonSystem';
import {
  resolveNinjaSagaCostumeId,
  resolveNinjaSagaHairId,
} from '../../game/ninjaSagaAssetCatalog';
import {
  useNinjaSagaCostumeBundle,
  useNinjaSagaHeadBundle,
} from '../../game/ninjaSagaSpriteExtractor';
import { NinjaSagaPuppetLayers } from './NinjaSagaPuppetLayers';

export interface ShinobiSpriteProps {
  appearance: AppearanceConfig;
  outfitPrimary?: string;
  outfitAccent?: string;
  weaponStyle?: WeaponVisualStyle;
  backStyle?: BackVisualStyle;
  bloodlineColor?: string;
  element?: ElementType;
  facing?: 'right' | 'left';
  animState?: RigAnimState;
  size?: number;
  /** Renders crisp zoomed 3/4 anime bust closeup (upper torso, shoulders, collar, scarf, head) */
  portraitOnly?: boolean;
  /** Disables continuous 30 FPS animation loop (ideal for static card thumbnails) */
  staticPreview?: boolean;
  /** Optional playback / replay overrides (used by Studio & Battle) */
  rigOptions?: RigPlaybackOptions;
  /** Draws 7.0-Head proportion guide lines & vertical plumb axis */
  showRigGuides?: boolean;
  /** Preserved for consumer compatibility */
  forceRig?: boolean;
  /** Art Inspector: renders solid #111318 silhouette to inspect 3/4 pose readability */
  silhouetteMode?: boolean;
  /** Recoil hit flash (pure-white impact flash silhouette) */
  hitFlash?: boolean;
  /** Optional facial expression override */
  expression?: AnimeExpression;
  /** Signals low HP (<30%) for dynamic tired/grit anime expression */
  lowHp?: boolean;
  /** Optional live HP ratio (0..1) */
  hpRatio?: number;
  /** Optional live Chakra/CP ratio (0..1) */
  chakraRatio?: number;
  /** Optional consecutive hit / momentum combo streak (0+) */
  comboCount?: number;
  /** Callback to report current sampled frame / hitstop status to Studio HUD */
  onPoseSample?: (pose: RigPose) => void;
  /** Reincarnation Prestige count (renders special tiered Aura Khusus Reinkarnasi) */
  reincarnationCount?: number;
  /** Equipped Shinobi Ring/Accessory gemstone color rendered subtly on the lead hand */
  ringColor?: string;
  /** Optional custom equipment color/aura overrides across all 5 slots */
  headgearPrimaryColor?: string;
  headgearAccentColor?: string;
  headgearAuraColor?: string;
  vambraceStyle?: VambraceVisualStyle;
  vambracePrimaryColor?: string;
  vambraceAccentColor?: string;
  vambraceAuraColor?: string;
  greavesStyle?: GreavesVisualStyle;
  greavesPrimaryColor?: string;
  greavesAccentColor?: string;
  greavesAuraColor?: string;
  weaponPrimaryColor?: string;
  weaponAccentColor?: string;
  weaponAuraColor?: string;
  backPrimaryColor?: string;
  backAccentColor?: string;
  backAuraColor?: string;
  outfitAuraColor?: string;
  /** Gear Visualizer material tier overrides per slot */
  headgearTier?: GearMaterialTier;
  bodyTier?: GearMaterialTier;
  vambraceTier?: GearMaterialTier;
  greavesTier?: GearMaterialTier;
  weaponTier?: GearMaterialTier;
  /** Optional live-draft Rig Variant override patch (for Rig Studio calibration) */
  rigVariantOverride?: RigVariantPatch | null;
  /** Independent modular layered armor visuals (shoulders, waist, cosmetic aura, per-slot finishes) */
  modularVisuals?: ResolvedModularLayerVisuals;
  /** Optional external world X translation (px, e.g. battle dash/knockback) feeding secondary cloth inertia */
  worldOffsetX?: number;
  /** Optional legacy puppet atlas id (preserved for enemy wrapper compatibility) */
  puppetAtlasId?: PuppetAtlasId;
  /** Render inspection mode: 'anime' (full 2D 3/4 cel-shaded), 'hybrid', or 'ragdoll' */
  renderMode?: PuppetRenderMode;
  /** Part mask when renderMode === 'hybrid' */
  hybridPartMask?: HybridPartMask;
  /** Optional studio key light angle ('kiri' | 'depan' | 'kanan') for smooth cel-shading & eye shine */
  studioLightAngle?: StudioLightAngle;
  /** Shows clean 7.0-head upright proportion & plumb spine alignment guides */
  showHeadGuides?: boolean;
  /** Optional Studio Shapes Inspector anatomical part group highlight */
  highlightPartGroup?: HighlightPartGroup;
  /** Optional Studio Shapes Inspector Action VFX SVG shape preview id */
  previewVfxShapeId?: string | null;
  /** Optional Studio Skeleton Inspector active bone highlight */
  selectedSkeletonBoneId?: StudioBoneId | null;
  /** Forces the 15-bone FK skeleton & CoM overlay on top of the sprite */
  showSkeletonOverlay?: boolean;
  className?: string;
}

const ELEMENT_ACCENT: Record<ElementType, string> = {
  angin: '#10B981',
  api: '#EA580C',
  petir: '#EAB308',
  air: '#0284C7',
  tanah: '#B45309',
};

function computeCharacterSeed(app: AppearanceConfig): number {
  const key = `${app.gender}_${app.hairStyle}_${app.faceStyle}_${app.hairColor}_${app.skinColor}`;
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1000) / 137 + 0.41;
}

/**
 * 2D 3/4 Smooth 30 FPS Anime Cel-Shaded Layered Sprite Renderer (7.0-Head Tall Slender Proportions).
 * Combines silky continuous 30 FPS cubic-bezier bone animation, spring cloth/hair WindInertia,
 * dynamic 3-depth corneal eye shine & pupil tracking, and full 10-slot modular armor/weapon/face customization.
 */
export const ShinobiSprite: React.FC<ShinobiSpriteProps> = ({
  appearance,
  outfitPrimary,
  outfitAccent,
  weaponStyle = 'kunai',
  backStyle = 'tidak_ada',
  bloodlineColor,
  element,
  facing = 'right',
  animState = 'idle',
  size = 152,
  portraitOnly = false,
  staticPreview = false,
  rigOptions,
  showRigGuides = false,
  forceRig = false,
  silhouetteMode = false,
  hitFlash = false,
  expression,
  lowHp = false,
  hpRatio,
  chakraRatio,
  comboCount,
  onPoseSample,
  reincarnationCount = 0,
  ringColor,
  headgearPrimaryColor,
  headgearAccentColor,
  headgearAuraColor,
  vambraceStyle = 'balut_kain',
  vambracePrimaryColor,
  vambraceAccentColor,
  vambraceAuraColor,
  greavesStyle = 'sandal_shinobi',
  greavesPrimaryColor,
  greavesAccentColor,
  greavesAuraColor,
  weaponPrimaryColor,
  weaponAccentColor,
  weaponAuraColor,
  backPrimaryColor,
  backAccentColor,
  backAuraColor,
  outfitAuraColor,
  headgearTier,
  bodyTier,
  vambraceTier,
  greavesTier,
  weaponTier,
  rigVariantOverride = null,
  modularVisuals,
  worldOffsetX = 0,
  puppetAtlasId,
  renderMode = 'anime',
  hybridPartMask,
  studioLightAngle = 'kanan',
  showHeadGuides = false,
  highlightPartGroup = 'all',
  previewVfxShapeId = null,
  selectedSkeletonBoneId = null,
  showSkeletonOverlay = false,
  className = '',
}) => {
  void forceRig;
  void puppetAtlasId;

  const uid = useId().replace(/:/g, '');
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Zero-re-render pointer hover gaze tracker damped cleanly on each 30 FPS rig pose commit
  const pointerTargetRef = useRef({ x: 0, y: 0, active: false });
  const pointerSmoothRef = useRef({ x: 0, y: 0, weight: 0 });

  const {
    effectiveQuality,
    prefersReducedMotion,
    rigDebugOverlay,
    hideHeadgear,
  } = useVfx();

  const normalizedApp = useMemo(() => normalizeAppearance(appearance), [appearance]);
  const isFemale = normalizedApp.gender === 'wanita';
  const charSeed = useMemo(() => computeCharacterSeed(normalizedApp), [normalizedApp]);

  // Direct Ninja Saga PNG costume, original 3/4 face & hair/6-frame animated headgear extraction
  const resolvedNsCostumeId = resolveNinjaSagaCostumeId(
    normalizedApp.ninjaSagaCostumeId,
    normalizedApp.gender
  );
  const resolvedNsHairId = resolveNinjaSagaHairId(
    normalizedApp.ninjaSagaHairId,
    normalizedApp.gender,
    normalizedApp.hairStyle
  );
  const enableNsPngRig = renderMode !== 'ragdoll';
  const nsCostumeParts = useNinjaSagaCostumeBundle(resolvedNsCostumeId, enableNsPngRig);
  const nsHeadBundle = useNinjaSagaHeadBundle(
    resolvedNsHairId,
    normalizedApp.gender,
    enableNsPngRig
  );
  const useNinjaSagaRig = Boolean(enableNsPngRig && nsCostumeParts && nsHeadBundle);

  const resolvedPrimary =
    outfitPrimary ?? normalizedApp.outfitPrimaryColor ?? '#1E293B';
  const resolvedAccent =
    outfitAccent ??
    normalizedApp.outfitAccentColor ??
    (element ? ELEMENT_ACCENT[element] : '#DC2626');
  const resolvedVambPrim = vambracePrimaryColor ?? '#1E2430';
  const resolvedVambAcc = vambraceAccentColor ?? resolvedAccent;
  const resolvedGreavePrim = greavesPrimaryColor ?? '#1E2430';
  const resolvedGreaveAcc = greavesAccentColor ?? resolvedAccent;
  const resolvedWeaponPrim = weaponPrimaryColor;
  const resolvedWeaponAcc = weaponAccentColor;
  const resolvedBackPrim = backPrimaryColor;
  const resolvedBackAcc = backAccentColor;
  const resolvedHeadPrim = headgearPrimaryColor;
  const resolvedHeadAcc = headgearAccentColor;

  const isStatic =
    staticPreview ||
    animState === 'static_fullbody' ||
    (rigOptions?.staticMode ??
      (effectiveQuality === 'nonaktif' || prefersReducedMotion));
  const canAnimateVfx = !isStatic && effectiveQuality !== 'nonaktif' && !prefersReducedMotion;

  const combatProfile = useMemo(
    () =>
      resolveCharacterCombatVisualProfile(
        { hpRatio, chakraRatio, comboCount, lowHp },
        animState
      ),
    [hpRatio, chakraRatio, comboCount, lowHp, animState]
  );

  // Smooth continuous 30 FPS skeletal pose + WindInertia cloth/hair + cross-state transition blending
  const pose = useShinobiRigPose(animState, {
    ...rigOptions,
    dualRate: rigOptions?.dualRate ?? false,
    staticMode: isStatic,
    gender: normalizedApp.gender,
    worldOffsetX,
    facing,
    weaponStyle,
    reducedMotion: prefersReducedMotion,
    combatProfile,
  });

  React.useEffect(() => {
    if (onPoseSample) onPoseSample(pose);
  }, [onPoseSample, pose]);

  const resolvedExpr =
    expression ??
    expressionFromAnimState(
      animState,
      lowHp || combatProfile.isCriticalHp,
      combatProfile.stanceMode
    );

  // Resolve 7.0-head pivots (with optional Studio variant calibration patch)
  const pivots = useMemo(() => {
    const base = UNIFIED_RAGDOLL_PIVOTS[normalizedApp.gender];
    if (!rigVariantOverride) return base;
    const variant = resolveRigVariant(normalizedApp.gender, null, rigVariantOverride);
    return applyVariantOffsetsToPivots(base, variant);
  }, [normalizedApp.gender, rigVariantOverride]);

  const elPal = element ? ANIME_ELEMENT_PALETTE[element] : null;
  const rimColor = elPal ? elPal.rim : '#FFE08A';
  const auraColor =
    outfitAuraColor ??
    weaponAuraColor ??
    bloodlineColor ??
    (elPal ? elPal.irisGlow : '#38BDF8');

  const palette = useMemo(
    () =>
      buildPainterlyCharacterPalette({
        skinColor: normalizedApp.skinColor,
        bodyPrim: resolvedPrimary,
        bodyAcc: resolvedAccent,
        hairColor: normalizedApp.hairColor,
        vambPrim: resolvedVambPrim,
        greavePrim: resolvedGreavePrim,
        rimColor,
        element,
        armorStyle: normalizedApp.armorStyle,
      }),
    [
      normalizedApp.skinColor,
      normalizedApp.hairColor,
      normalizedApp.armorStyle,
      resolvedPrimary,
      resolvedAccent,
      resolvedVambPrim,
      resolvedGreavePrim,
      rimColor,
      element,
    ]
  );

  // Smoothly damp interactive pointer eye contact on every 30 FPS commit (zero extra timers!)
  const smoothPtr = pointerSmoothRef.current;
  const targetPtr = pointerTargetRef.current;
  const targetWeight = targetPtr.active && !isStatic ? 0.82 : 0;
  smoothPtr.x += (targetPtr.x - smoothPtr.x) * 0.22;
  smoothPtr.y += (targetPtr.y - smoothPtr.y) * 0.22;
  smoothPtr.weight += (targetWeight - smoothPtr.weight) * 0.18;

  const eyeDynamics = evaluateEyeDynamics2D({
    timeSec: pose.timeSec ?? 0,
    stateTimeSec: pose.stateTimeSec ?? 0,
    animState,
    expression: resolvedExpr,
    headRotDeg: pose.torsoRot + pose.headRot,
    studioLightAngle,
    pointerGazeX: smoothPtr.x,
    pointerGazeY: smoothPtr.y,
    pointerWeight: smoothPtr.weight,
    characterSeed: charSeed,
    isStatic,
  });

  // Anatomical mid-bone muscle bulge & cloth tension deformation rig
  const deformRig: CharacterDeformationRig = useMemo(
    () => buildCharacterDeformationRig(pivots, pose),
    [pivots, pose]
  );

  // Solve rigid FK Ragdoll frame & 15-bone Studio Skeleton when inspection is active
  const showGuides = showRigGuides || showHeadGuides || rigDebugOverlay;
  const showBones =
    showSkeletonOverlay ||
    Boolean(selectedSkeletonBoneId) ||
    renderMode === 'ragdoll' ||
    renderMode === 'hybrid' ||
    showGuides;
  const ragdollFrame = useMemo(
    () =>
      showBones
        ? solveRagdoll2DFrame(pivots, pose, normalizedApp.gender)
        : null,
    [showBones, pivots, pose, normalizedApp.gender]
  );
  const solvedSkeleton = useMemo(
    () =>
      showSkeletonOverlay || Boolean(selectedSkeletonBoneId)
        ? solveStudioSkeleton(normalizedApp.gender, pose, pivots)
        : null,
    [showSkeletonOverlay, selectedSkeletonBoneId, normalizedApp.gender, pose, pivots]
  );

  const activeMask: HybridPartMask =
    renderMode === 'hybrid'
      ? hybridPartMask ?? DEFAULT_HYBRID_PART_MASK
      : renderMode === 'ragdoll'
      ? { head: false, torso: false, arms: false, legs: false, cloth: false }
      : ALL_ANIME_PART_MASK;

  // Directional cel-shading gradient coordinates reacting to Studio Light Angle
  const lightX1 =
    studioLightAngle === 'kiri' ? '10%' : studioLightAngle === 'depan' ? '55%' : '90%';
  const lightX2 =
    studioLightAngle === 'kiri' ? '90%' : studioLightAngle === 'depan' ? '45%' : '10%';

  const skinGradId = `sk_g_${uid}`;
  const clothPrimGradId = `cp_g_${uid}`;
  const clothAccGradId = `ca_g_${uid}`;
  const vambGradId = `vb_g_${uid}`;
  const greaveGradId = `gr_g_${uid}`;
  const chakraGradId = `ck_g_${uid}`;
  const silhouetteFilterId = `sil_f_${uid}`;
  const hitFlashFilterId = `hit_f_${uid}`;
  const vfxTintFilterId = `vfx_t_${uid}`;

  const vfxTint = element ? VFX_ELEMENT_TINT[element] : DEFAULT_VFX_TINT;
  const vfxColorMatrixValues = `0 0 0 0 ${vfxTint.rgbMatrix[0]}  0 0 0 0 ${vfxTint.rgbMatrix[1]}  0 0 0 0 ${vfxTint.rgbMatrix[2]}  0 0 0 1 0`;

  const partOpacity = (groups: HighlightPartGroup[]): number | undefined => {
    if (!highlightPartGroup || highlightPartGroup === 'all') return undefined;
    return groups.includes(highlightPartGroup) ? 1 : 0.24;
  };

  const isDead = animState === 'dead';
  const isOpenHandPose =
    animState === 'static_fullbody' ||
    animState === 'stand' ||
    animState === 'walk' ||
    animState === 'win' ||
    animState === 'cast' ||
    animState === 'guard_seal';

  const visualCtx: Shinobi34VisualCtx = {
    uid,
    isFemale,
    skinColor: normalizedApp.skinColor,
    armorStyle: normalizedApp.armorStyle,
    vambraceStyle,
    greavesStyle,
    weaponStyle,
    backStyle,
    headgearTier,
    bodyTier,
    vambraceTier,
    greavesTier,
    weaponTier,
    bodyPrim: resolvedPrimary,
    bodyAcc: resolvedAccent,
    bodyAura: outfitAuraColor,
    vambPrim: resolvedVambPrim,
    vambAcc: resolvedVambAcc,
    vambAura: vambraceAuraColor,
    greavePrim: resolvedGreavePrim,
    greaveAcc: resolvedGreaveAcc,
    greaveAura: greavesAuraColor,
    weaponPrim: resolvedWeaponPrim,
    weaponAcc: resolvedWeaponAcc,
    weaponAura: weaponAuraColor,
    backPrim: resolvedBackPrim,
    backAcc: resolvedBackAcc,
    backAura: backAuraColor,
    rimColor,
    chakraGradUrl: `url(#${chakraGradId})`,
    isDead,
    silhouetteMode,
    palette,
    skinGradUrl: `url(#${skinGradId})`,
    clothPrimGradUrl: `url(#${clothPrimGradId})`,
    clothAccGradUrl: `url(#${clothAccGradId})`,
    vambGradUrl: `url(#${vambGradId})`,
    greaveGradUrl: `url(#${greaveGradId})`,
    haoriPatternUrl: getHaoriPatternUrl(palette.haoriPatternKind, uid),
    forgedSteelUrl: getForgedSteelUrl(uid),
    goldFiligreeUrl: getGoldFiligreeUrl(uid),
    lacquerSheenUrl: getLacquerSheenUrl(uid),
    clothWave: {
      w1: pose.scarf1Rot,
      w2: pose.scarf2Rot,
      w3: pose.scarf3Rot,
      torsoLean: pose.torsoRot,
    },
    canAnimateVfx,
    isOpenHandPose,
    modular: modularVisuals,
  };

  // Rigid-body relative segment vectors derived from 7.0-head UNIFIED_RAGDOLL_PIVOTS
  const [sx, sy] = pivots.spine;
  const neckRelX = pivots.neck[0] - sx;
  const neckRelY = pivots.neck[1] - sy;

  // Rear (back-left) arm vectors (inside spine local space)
  const rearShX = pivots.nearShoulder[0] - sx;
  const rearShY = pivots.nearShoulder[1] - sy;
  const rearUpperDx = pivots.nearElbow[0] - pivots.nearShoulder[0];
  const rearUpperDy = pivots.nearElbow[1] - pivots.nearShoulder[1];
  const rearLowerDx = pivots.nearHand[0] - pivots.nearElbow[0];
  const rearLowerDy = pivots.nearHand[1] - pivots.nearElbow[1];

  // Lead (front-right) arm vectors (inside spine local space)
  const leadShX = pivots.farShoulder[0] - sx;
  const leadShY = pivots.farShoulder[1] - sy;
  const leadUpperDx = pivots.farElbow[0] - pivots.farShoulder[0];
  const leadUpperDy = pivots.farElbow[1] - pivots.farShoulder[1];
  const leadLowerDx = pivots.farHand[0] - pivots.farElbow[0];
  const leadLowerDy = pivots.farHand[1] - pivots.farElbow[1];

  // Trailing (far/rear) leg vectors (inside hip root space)
  const [farHipX, farHipY] = pivots.farHip;
  const farThighDx = pivots.farKnee[0] - farHipX;
  const farThighDy = pivots.farKnee[1] - farHipY;
  const farShinDx = RAGDOLL_FOOT_ANCHORS.rearFootX - pivots.farKnee[0];
  const farShinDy = RAGDOLL_FOOT_ANCHORS.floorY - pivots.farKnee[1];

  // Lead (near/front) leg vectors (inside hip root space)
  const [nearHipX, nearHipY] = pivots.nearHip;
  const nearThighDx = pivots.nearKnee[0] - nearHipX;
  const nearThighDy = pivots.nearKnee[1] - nearHipY;
  const nearShinDx = RAGDOLL_FOOT_ANCHORS.leadFootX - pivots.nearKnee[0];
  const nearShinDy = RAGDOLL_FOOT_ANCHORS.floorY - pivots.nearKnee[1];

  // Sleek 7.0-head Genshin anime head scale around neck anchor (90, 76)
  const headScale = isFemale ? 0.72 : 0.75;

  const reincAura =
    reincarnationCount > 0 ? getReincarnationAura(reincarnationCount) : null;

  const showAnimeHead = renderMode === 'anime' || (renderMode === 'hybrid' && activeMask.head);
  const showAnimeTorso = renderMode === 'anime' || (renderMode === 'hybrid' && activeMask.torso);
  const showAnimeArms = renderMode === 'anime' || (renderMode === 'hybrid' && activeMask.arms);
  const showAnimeLegs = renderMode === 'anime' || (renderMode === 'hybrid' && activeMask.legs);
  const showAnimeCloth = renderMode === 'anime' || (renderMode === 'hybrid' && activeMask.cloth);

  const filterUrl = hitFlash
    ? `url(#${hitFlashFilterId})`
    : silhouetteMode
    ? `url(#${silhouetteFilterId})`
    : undefined;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isStatic || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    // Normalize pointer around character eye level (y ~ 26% full body 6.2H, y ~ 44% bust-up portrait)
    const eyeNormY = portraitOnly ? 0.44 : 0.26;
    const rawX = ((e.clientX - rect.left) / rect.width - 0.5) * 2.2;
    const rawY = ((e.clientY - rect.top) / rect.height - eyeNormY) * 2.2;
    const dirX = facing === 'left' ? -rawX : rawX;
    pointerTargetRef.current.x = Math.max(-1, Math.min(1, dirX));
    pointerTargetRef.current.y = Math.max(-0.85, Math.min(0.85, rawY));
    pointerTargetRef.current.active = true;
  };

  const handlePointerLeave = () => {
    pointerTargetRef.current.active = false;
    pointerTargetRef.current.x = 0;
    pointerTargetRef.current.y = 0;
  };

  // Classic 6.2-head Ninja Saga stage (210x266, floor y=248) vs crisp centered bust-up (62 32 84 84)
  const viewBox = portraitOnly ? '62 32 84 84' : '0 0 210 266';
  const widthPx = portraitOnly ? size : Math.round(size * 0.8);
  const heightPx = size;

  const showEyeGlint =
    combatProfile.eyeGlint ||
    animState === 'cast' ||
    animState === 'attack' ||
    animState === 'guard_seal' ||
    animState === 'aerial_leap' ||
    animState === 'ground_slam' ||
    animState === 'ragdoll_combo' ||
    resolvedExpr === 'fokus';
  const eyeGlintIntensity =
    combatProfile.eyeGlintIntensity > 0
      ? combatProfile.eyeGlintIntensity
      : animState === 'cast' || animState === 'guard_seal' || animState === 'ground_slam'
      ? 0.9
      : 0.62;

  const airLiftPx = Math.max(0, -pose.hipY);
  const slamSpreadPx = animState === 'ground_slam' ? 7 : 0;
  const groundShadowRx = isDead
    ? 44
    : Math.max(11, 31 + slamSpreadPx - airLiftPx * 0.36);
  const groundShadowRy = isDead
    ? 8
    : Math.max(3.2, 6.2 - airLiftPx * 0.045);
  const groundShadowOpacity = isDead
    ? 0.24
    : Math.max(0.11, 0.32 - airLiftPx * 0.0036);

  const peakVfx =
    !portraitOnly &&
    !silhouetteMode &&
    !isStatic &&
    !prefersReducedMotion &&
    renderMode !== 'ragdoll'
      ? resolvePeakJurusVfx(animState, pose.clipProgress ?? 0, pose.hipX, pose.hipY)
      : null;

  const previewVfxShape =
    !portraitOnly && previewVfxShapeId ? ACTION_VFX_BY_ID[previewVfxShapeId] ?? null : null;

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative inline-flex items-center justify-center select-none ${
        isDead ? 'opacity-65 grayscale' : ''
      } ${className}`}
      style={{ width: widthPx, height: heightPx }}
    >
      <svg
        viewBox={viewBox}
        width={widthPx}
        height={heightPx}
        style={{
          transform: facing === 'left' ? 'scaleX(-1)' : undefined,
          overflow: 'visible',
        }}
        aria-hidden="true"
      >
        <defs>
          {/* Genshin-Style Smooth Directional 2-Tone Cel-Shading Gradients */}
          <linearGradient id={skinGradId} x1={lightX1} y1="8%" x2={lightX2} y2="92%">
            <stop offset="0%" stopColor={palette.skinHighlight} />
            <stop offset="48%" stopColor={palette.skinBase} />
            <stop offset="80%" stopColor={palette.skinSss} />
            <stop offset="100%" stopColor={palette.skinShadow} />
          </linearGradient>

          <linearGradient id={clothPrimGradId} x1={lightX1} y1="6%" x2={lightX2} y2="94%">
            <stop offset="0%" stopColor={palette.clothHighlight} />
            <stop offset="46%" stopColor={palette.clothBase} />
            <stop offset="82%" stopColor={palette.clothShadow} />
            <stop offset="100%" stopColor={palette.clothBounce} />
          </linearGradient>

          <linearGradient id={clothAccGradId} x1={lightX1} y1="10%" x2={lightX2} y2="92%">
            <stop offset="0%" stopColor={palette.accHighlight} />
            <stop offset="52%" stopColor={palette.accBase} />
            <stop offset="100%" stopColor={palette.accShadow} />
          </linearGradient>

          <linearGradient id={vambGradId} x1={lightX1} y1="8%" x2={lightX2} y2="92%">
            <stop offset="0%" stopColor={palette.vambHighlight} />
            <stop offset="52%" stopColor={palette.vambBase} />
            <stop offset="100%" stopColor={palette.vambShadow} />
          </linearGradient>

          <linearGradient id={greaveGradId} x1={lightX1} y1="8%" x2={lightX2} y2="92%">
            <stop offset="0%" stopColor={palette.greaveHighlight} />
            <stop offset="52%" stopColor={palette.greaveBase} />
            <stop offset="100%" stopColor={palette.greaveShadow} />
          </linearGradient>

          <linearGradient id={chakraGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="35%" stopColor={rimColor} />
            <stop offset="100%" stopColor={auraColor} />
          </linearGradient>

          {/* Forged Tamahagane Steel, Maki-e Gold, Lacquer Sheen, 4 Edo Weaves & 3 Craft Tiers */}
          <GearVisualizerDefs
            uid={uid}
            chakraGlowColor={auraColor}
            beastAccentColor={resolvedAccent}
            haoriStrokeColor={palette.haoriPatternStroke}
            haoriFillColor={palette.haoriPatternFill}
          />

          {/* Silhouette Inspection Filter (#111318 Matte Ink) */}
          <filter id={silhouetteFilterId}>
            <feColorMatrix
              type="matrix"
              values="0 0 0 0 0.067  0 0 0 0 0.075  0 0 0 0 0.094  0 0 0 1 0"
            />
          </filter>

          {/* Combat Recoil Impact Flash Filter (Pure White) */}
          <filter id={hitFlashFilterId}>
            <feColorMatrix
              type="matrix"
              values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0"
            />
          </filter>

          {/* Element Tint Filter for Uploaded Pure-White Action VFX Vector Shapes */}
          <filter id={vfxTintFilterId}>
            <feColorMatrix type="matrix" values={vfxColorMatrixValues} />
          </filter>
        </defs>

        {/* LAYER 0: Ground Contact Shadow & Prestige / Cosmetic Back Auras (Full Body Only) */}
        {!portraitOnly && !silhouetteMode && (
          <g pointerEvents="none">
            <ellipse
              cx={(103 + pose.hipX * 0.45).toFixed(1)}
              cy={RAGDOLL_FOOT_ANCHORS.floorY + 3.5}
              rx={groundShadowRx.toFixed(1)}
              ry={groundShadowRy.toFixed(1)}
              fill="#0B1120"
              opacity={groundShadowOpacity.toFixed(2)}
            />
            {reincAura && !isDead && (
              <g className={canAnimateVfx ? 'anim-chakra-glow' : undefined} opacity="0.72">
                <ellipse
                  cx="104"
                  cy="247"
                  rx="42"
                  ry="8.5"
                  fill="none"
                  stroke={reincAura.primary}
                  strokeWidth="2.0"
                  strokeDasharray={reincAura.tier >= 3 ? '12 5' : undefined}
                />
                <ellipse
                  cx="104"
                  cy="132"
                  rx="46"
                  ry="98"
                  fill="none"
                  stroke={reincAura.secondary}
                  strokeWidth="1.2"
                  opacity="0.42"
                />
              </g>
            )}
            {showAnimeCloth && (
              <g transform="translate(0, 18)">
                <Shinobi34CosmeticAura ctx={visualCtx} />
              </g>
            )}
          </g>
        )}

        {/* OPTIONAL RAGDOLL / HYBRID MANNEQUIN UNDERLAY */}
        {ragdollFrame && (renderMode === 'ragdoll' || renderMode === 'hybrid') && (
          <Ragdoll2DMannequin
            uid={uid}
            frame={ragdollFrame}
            variant={renderMode === 'ragdoll' ? 'full' : 'underlay'}
            replacedMask={renderMode === 'hybrid' ? activeMask : undefined}
          />
        )}

        {/* MAIN 2D 3/4 ARTICULATED NINJA SAGA PNG PUPPET RIG (5.0-HEAD, 30 FPS CONTINUOUS) */}
        {useNinjaSagaRig && nsCostumeParts && nsHeadBundle && (
          <>
            <NinjaSagaPuppetLayers
              costumeId={resolvedNsCostumeId}
              costumeParts={nsCostumeParts}
              headBundle={nsHeadBundle}
              showBackScroll={normalizedApp.ninjaSagaShowBackScroll !== false}
              pose={pose}
              pivots={pivots}
              animState={animState}
              portraitOnly={portraitOnly}
              isStatic={isStatic}
              eyeDynamics={eyeDynamics}
              visualCtx={visualCtx}
              showParts={{
                head: showAnimeHead,
                torso: showAnimeTorso,
                arms: showAnimeArms,
                legs: showAnimeLegs,
                cloth: showAnimeCloth,
              }}
              partOpacity={partOpacity}
              filterUrl={filterUrl}
            />
            {!portraitOnly && !silhouetteMode && pose.smearAlpha > 0.04 && (
              <g
                transform={`translate(${pose.hipX.toFixed(2)}, ${pose.hipY.toFixed(2)})`}
                pointerEvents="none"
              >
                <g
                  transform={`translate(${(sx + 26).toFixed(1)}, ${(sy - 8).toFixed(1)}) rotate(${pose.smearAngle.toFixed(1)})`}
                  opacity={Math.min(0.88, pose.smearAlpha).toFixed(2)}
                >
                  <path
                    d="M-12 -46 C34 -42, 64 -10, 56 36 C44 10, 26 -14, -14 -24 Z"
                    fill={`url(#${chakraGradId})`}
                  />
                  <path
                    d="M-4 -40 C30 -34, 52 -6, 48 26"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    opacity="0.9"
                  />
                </g>
              </g>
            )}
          </>
        )}

        {/* FALLBACK 2D VECTOR RIG (ONLY WHILE PNG SHEETS DECODE ON FIRST LOAD) */}
        {renderMode !== 'ragdoll' && !useNinjaSagaRig && (
          <g filter={filterUrl}>
            <g
              transform={`translate(${pose.hipX.toFixed(2)}, ${pose.hipY.toFixed(2)})`}
            >
              {/* LAYER 1: BACK GEAR, CLOAK & 3-SEGMENT FLOWING SCARF (Torso Space) */}
              {showAnimeCloth && (
                <g
                  transform={`translate(${sx.toFixed(1)}, ${sy.toFixed(1)}) rotate(${pose.torsoRot.toFixed(2)}) scale(${pose.torsoScaleX.toFixed(3)}, ${pose.torsoScaleY.toFixed(3)})`}
                  opacity={partOpacity(['cape_scarf'])}
                >
                  <Shinobi34BackAccessories ctx={visualCtx} pose={pose} pivots={pivots} />
                </g>
              )}

              {/* LAYER 2: REAR (BACK-LEFT) ARM + REAR SHOULDER ARMOR + OFFHAND */}
              {showAnimeArms && (
                <g
                  transform={`translate(${sx.toFixed(1)}, ${sy.toFixed(1)}) rotate(${pose.torsoRot.toFixed(2)})`}
                  opacity={partOpacity(['rear_arm'])}
                >
                  <g
                    transform={`translate(${rearShX.toFixed(1)}, ${rearShY.toFixed(1)}) rotate(${pose.nearUpperArmRot.toFixed(2)})`}
                  >
                    <Shinobi34UpperArm
                      ctx={visualCtx}
                      dx={rearUpperDx}
                      dy={rearUpperDy}
                      deform={deformRig.rearUpperArm}
                    />
                    <Shinobi34ShoulderArmor ctx={visualCtx} isRear />
                    <g
                      transform={`translate(${rearUpperDx.toFixed(1)}, ${rearUpperDy.toFixed(1)}) rotate(${pose.nearLowerArmRot.toFixed(2)})`}
                    >
                      <Shinobi34ForearmVambrace
                        ctx={visualCtx}
                        dx={rearLowerDx}
                        dy={rearLowerDy}
                        deform={deformRig.rearForearm}
                      />
                      <g transform={`translate(${rearLowerDx.toFixed(1)}, ${rearLowerDy.toFixed(1)})`}>
                        <Shinobi34Weapon ctx={visualCtx} weaponRot={pose.weaponRot} isOffhand />
                        <Shinobi34OpenHand ctx={visualCtx} isRear />
                      </g>
                    </g>
                  </g>
                </g>
              )}

              {/* LAYER 3: TRAILING (FAR/REAR) LEG */}
              {!portraitOnly && showAnimeLegs && (
                <g
                  transform={`translate(${farHipX.toFixed(1)}, ${farHipY.toFixed(1)}) rotate(${pose.farLegRot.toFixed(2)})`}
                  opacity={partOpacity(['rear_leg'])}
                >
                  <Shinobi34Thigh
                    ctx={visualCtx}
                    dx={farThighDx}
                    dy={farThighDy}
                    deform={deformRig.trailThigh}
                  />
                  <g
                    transform={`translate(${farThighDx.toFixed(1)}, ${farThighDy.toFixed(1)}) rotate(${pose.farShinRot.toFixed(2)})`}
                  >
                    <Shinobi34ShinGreave
                      ctx={visualCtx}
                      dx={farShinDx}
                      dy={farShinDy}
                      isLead={false}
                      deform={deformRig.trailShin}
                    />
                  </g>
                </g>
              )}

              {/* LAYER 4A: MALE WAIST / ARMORED FAULDS (Behind Lead Leg for Clean Hakama Overlap) */}
              {!portraitOnly && !isFemale && showAnimeCloth && (
                <g
                  transform={`translate(${sx.toFixed(1)}, ${sy.toFixed(1)}) rotate(${pose.torsoRot.toFixed(2)}) scale(${pose.torsoScaleX.toFixed(3)}, ${pose.torsoScaleY.toFixed(3)})`}
                  opacity={partOpacity(['waist'])}
                >
                  <Shinobi34WaistSkirt ctx={visualCtx} pose={pose} pivots={pivots} />
                </g>
              )}

              {/* LAYER 5: FORWARD (NEAR/LEAD) LEG + KUNAI HOLSTER */}
              {!portraitOnly && showAnimeLegs && (
                <g
                  transform={`translate(${nearHipX.toFixed(1)}, ${nearHipY.toFixed(1)}) rotate(${pose.nearLegRot.toFixed(2)})`}
                  opacity={partOpacity(['lead_leg'])}
                >
                  <Shinobi34Thigh
                    ctx={visualCtx}
                    dx={nearThighDx}
                    dy={nearThighDy}
                    showHolster
                    deform={deformRig.leadThigh}
                  />
                  <g
                    transform={`translate(${nearThighDx.toFixed(1)}, ${nearThighDy.toFixed(1)}) rotate(${pose.nearShinRot.toFixed(2)})`}
                  >
                    <Shinobi34ShinGreave
                      ctx={visualCtx}
                      dx={nearShinDx}
                      dy={nearShinDy}
                      isLead
                      deform={deformRig.leadShin}
                    />
                  </g>
                </g>
              )}

              {/* LAYER 4B: FEMALE WAIST / PLEATED SKIRT & OBI SASH (Drapes Cleanly Over Thighs) */}
              {!portraitOnly && isFemale && showAnimeCloth && (
                <g
                  transform={`translate(${sx.toFixed(1)}, ${sy.toFixed(1)}) rotate(${pose.torsoRot.toFixed(2)}) scale(${pose.torsoScaleX.toFixed(3)}, ${pose.torsoScaleY.toFixed(3)})`}
                  opacity={partOpacity(['waist'])}
                >
                  <Shinobi34WaistSkirt ctx={visualCtx} pose={pose} pivots={pivots} />
                </g>
              )}

              {/* LAYER 6: SCULPTED 7-HEAD TORSO + LIVING 3/4 ANIME HEAD */}
              <g
                transform={`translate(${sx.toFixed(1)}, ${sy.toFixed(1)}) rotate(${pose.torsoRot.toFixed(2)}) scale(${pose.torsoScaleX.toFixed(3)}, ${pose.torsoScaleY.toFixed(3)})`}
              >
                {showAnimeTorso && (
                  <g opacity={partOpacity(['torso'])}>
                    <Shinobi34Torso
                      ctx={visualCtx}
                      pose={pose}
                      pivots={pivots}
                      hideWaistSkirt
                      deform={deformRig.torso}
                    />
                  </g>
                )}

                {/* LAYER 7: 3/4 ANIME HEAD WITH 30 FPS EYE DYNAMICS, BLINK & CORNEAL SHINE */}
                {showAnimeHead && (
                  <g
                    transform={`translate(${neckRelX.toFixed(1)}, ${neckRelY.toFixed(1)}) rotate(${pose.headRot.toFixed(2)}) scale(${headScale.toFixed(3)}) translate(-90, -76)`}
                    opacity={partOpacity(['head', 'hair'])}
                  >
                    <AnimeHeadSvg
                      uid={`hd_${uid}`}
                      appearance={normalizedApp}
                      element={element}
                      bloodlineColor={bloodlineColor}
                      expression={resolvedExpr}
                      animState={animState}
                      combatMode={combatProfile.stanceMode}
                      headScale={headScale}
                      scarf1Rot={pose.scarf1Rot}
                      hairBackRot={pose.hairBackRot}
                      hairMidRot={pose.hairMidRot}
                      hairTipRot={pose.hairTipRot}
                      hairBangsRot={pose.hairBangsRot}
                      ahogeRot={pose.ahogeRot}
                      detailLevel={portraitOnly || size >= 180 ? 'hd' : 'rig'}
                      disableAutoBlink={isStatic}
                      hideHeadgear={hideHeadgear}
                      headgearPrimaryColor={resolvedHeadPrim}
                      headgearAccentColor={resolvedHeadAcc}
                      headgearAuraColor={headgearAuraColor}
                      headgearTier={headgearTier}
                      eyeGlint={showEyeGlint}
                      eyeGlintIntensity={eyeGlintIntensity}
                      battleWear={combatProfile.battleWear}
                      eyeDynamics={eyeDynamics}
                      studioLightAngle={studioLightAngle}
                    />
                  </g>
                )}
              </g>

              {/* LAYER 8: LEAD (FRONT-RIGHT) STRIKING ARM + SHOULDER + WEAPON + HAND GRIP CAP */}
              {showAnimeArms && (
                <g
                  transform={`translate(${sx.toFixed(1)}, ${sy.toFixed(1)}) rotate(${pose.torsoRot.toFixed(2)})`}
                  opacity={partOpacity(['lead_arm', 'weapon'])}
                >
                  <g
                    transform={`translate(${leadShX.toFixed(1)}, ${leadShY.toFixed(1)}) rotate(${pose.farUpperArmRot.toFixed(2)})`}
                  >
                    <Shinobi34UpperArm
                      ctx={visualCtx}
                      dx={leadUpperDx}
                      dy={leadUpperDy}
                      deform={deformRig.leadUpperArm}
                    />
                    <Shinobi34ShoulderArmor ctx={visualCtx} />
                    <g
                      transform={`translate(${leadUpperDx.toFixed(1)}, ${leadUpperDy.toFixed(1)}) rotate(${pose.farLowerArmRot.toFixed(2)})`}
                    >
                      <Shinobi34ForearmVambrace
                        ctx={visualCtx}
                        dx={leadLowerDx}
                        dy={leadLowerDy}
                        deform={deformRig.leadForearm}
                      />
                      <g transform={`translate(${leadLowerDx.toFixed(1)}, ${leadLowerDy.toFixed(1)})`}>
                        <Shinobi34Weapon ctx={visualCtx} weaponRot={pose.weaponRot} />
                        {isOpenHandPose && weaponStyle === 'kunai' ? (
                          <Shinobi34OpenHand ctx={visualCtx} />
                        ) : (
                          <Shinobi34HandGripCap ctx={visualCtx} ringColor={ringColor} />
                        )}
                      </g>
                    </g>
                  </g>
                </g>
              )}

              {/* LAYER 9: KINETIC ATTACK SMEAR ARC (Only on High-Speed Strikes) */}
              {!portraitOnly && !silhouetteMode && pose.smearAlpha > 0.04 && (
                <g
                  transform={`translate(${(sx + 26).toFixed(1)}, ${(sy - 8).toFixed(1)}) rotate(${pose.smearAngle.toFixed(1)})`}
                  opacity={Math.min(0.88, pose.smearAlpha).toFixed(2)}
                  pointerEvents="none"
                >
                  <path
                    d="M-12 -46 C34 -42, 64 -10, 56 36 C44 10, 26 -14, -14 -24 Z"
                    fill={`url(#${chakraGradId})`}
                  />
                  <path
                    d="M-4 -40 C30 -34, 52 -6, 48 26"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    opacity="0.9"
                  />
                </g>
              )}
            </g>
          </g>
        )}

        {/* LAYER 9B: LIGHT PEAK-ONLY ELEMENTAL ACTION VFX (Uploaded Flash Vector SVGs) */}
        {peakVfx?.active && (
          <g pointerEvents="none">
            {peakVfx.groundArcAlpha > 0.02 && (
              <g opacity={peakVfx.groundArcAlpha}>
                <ellipse
                  cx={(104 + pose.hipX * 0.5).toFixed(1)}
                  cy={RAGDOLL_FOOT_ANCHORS.floorY + 1.5}
                  rx="48"
                  ry="10.5"
                  fill="none"
                  stroke={vfxTint.glowHex}
                  strokeWidth="2.6"
                />
                <ellipse
                  cx={(104 + pose.hipX * 0.5).toFixed(1)}
                  cy={RAGDOLL_FOOT_ANCHORS.floorY + 1.5}
                  rx="36"
                  ry="7.2"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="1.2"
                  opacity="0.85"
                />
              </g>
            )}
            {peakVfx.ringAlpha > 0.02 && (
              <g opacity={peakVfx.ringAlpha}>
                <circle
                  cx={peakVfx.ringCx.toFixed(1)}
                  cy={peakVfx.ringCy.toFixed(1)}
                  r={peakVfx.ringRadius.toFixed(1)}
                  fill="none"
                  stroke={vfxTint.glowHex}
                  strokeWidth="2.8"
                />
                <circle
                  cx={peakVfx.ringCx.toFixed(1)}
                  cy={peakVfx.ringCy.toFixed(1)}
                  r={(peakVfx.ringRadius - 2.6).toFixed(1)}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="1.15"
                  opacity="0.82"
                />
              </g>
            )}
            {peakVfx.svgUrl && peakVfx.svgOpacity > 0.02 && (
              <image
                href={peakVfx.svgUrl}
                x={peakVfx.svgX.toFixed(1)}
                y={peakVfx.svgY.toFixed(1)}
                width={peakVfx.svgW.toFixed(1)}
                height={peakVfx.svgH.toFixed(1)}
                opacity={peakVfx.svgOpacity}
                filter={`url(#${vfxTintFilterId})`}
                preserveAspectRatio="xMidYMid meet"
                transform={
                  peakVfx.svgRotationDeg !== 0
                    ? `rotate(${peakVfx.svgRotationDeg} ${(peakVfx.svgX + peakVfx.svgW / 2).toFixed(1)} ${(peakVfx.svgY + peakVfx.svgH / 2).toFixed(1)})`
                    : undefined
                }
              />
            )}
            {peakVfx.accentSvgUrl && peakVfx.accentSize && (peakVfx.accentOpacity ?? 0) > 0.02 && (
              <image
                href={peakVfx.accentSvgUrl}
                x={(peakVfx.accentX ?? 96).toFixed(1)}
                y={(peakVfx.accentY ?? 96).toFixed(1)}
                width={peakVfx.accentSize}
                height={peakVfx.accentSize}
                opacity={peakVfx.accentOpacity}
                filter={`url(#${vfxTintFilterId})`}
                preserveAspectRatio="xMidYMid meet"
              />
            )}
          </g>
        )}

        {/* LAYER 9C: STUDIO SHAPES INSPECTOR ACTION VFX PREVIEW OVERLAY */}
        {previewVfxShape && (
          <g pointerEvents="none" opacity="0.86">
            {(() => {
              const boxSize = Math.round(136 * previewVfxShape.baseScale + 42);
              const anchorCoords: Record<typeof previewVfxShape.anchor, [number, number]> = {
                chest: [104, 106],
                hand: [134, 114],
                floor: [106, 206],
                air: [104, 84],
                impact: [118, 138],
              };
              const [cx, cy] = anchorCoords[previewVfxShape.anchor];
              const x = cx - boxSize / 2;
              const y = cy - boxSize / 2;
              return (
                <image
                  href={previewVfxShape.svgUrl}
                  x={x.toFixed(1)}
                  y={y.toFixed(1)}
                  width={boxSize}
                  height={boxSize}
                  filter={`url(#${vfxTintFilterId})`}
                  preserveAspectRatio="xMidYMid meet"
                  transform={
                    previewVfxShape.baseRotationDeg !== 0
                      ? `rotate(${previewVfxShape.baseRotationDeg} ${cx} ${cy})`
                      : undefined
                  }
                />
              );
            })()}
          </g>
        )}

        {/* LAYER 10: OPTIONAL 7.0-HEAD GUIDES & 15-BONE FK SKELETON OVERLAY */}
        {!portraitOnly && showGuides && <RagdollHeadProportionGuides />}
        {!portraitOnly && ragdollFrame && showBones && (
          <RagdollJointOverlay
            frame={ragdollFrame}
            subtle={renderMode === 'anime' && !showSkeletonOverlay && !selectedSkeletonBoneId}
            solvedSkeleton={solvedSkeleton}
            selectedBoneId={selectedSkeletonBoneId}
          />
        )}
      </svg>
    </div>
  );
};

export type CharacterRigProps = ShinobiSpriteProps;
export const CharacterRig = ShinobiSprite;
export {
  calculateDeformationMatrix,
  buildCharacterDeformationRig,
  type CharacterDeformationRig,
  resolveCharacterCombatVisualProfile,
  type CharacterCombatVisualProfile,
};
