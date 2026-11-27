import React, { useId, useState } from 'react';
import type {
  AppearanceConfig,
  BackVisualStyle,
  ElementType,
  WeaponVisualStyle,
} from '../../game/types';
import { useVfx } from '../vfx/VfxContext';
import {
  SHINOBI_PIVOTS,
  useShinobiRigPose,
  type RigAnimState,
  type RigPlaybackOptions,
  type RigPose,
} from './shinobiRigEngine';
import {
  AnimeHeadSvg,
  SHINOBI_INK,
  expressionFromAnimState,
  type AnimeExpression,
} from './animeFaceSystem';
import { normalizeAppearance } from '../../game/customization';
import { ANIME_HD_ASSETS, ELEMENT_HD_GRADE } from './animeHdAssets';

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
  /** Renders crisp anime head + hairstyle closeup for customization thumbnails */
  portraitOnly?: boolean;
  /** Disables continuous rAF loop (useful for static card thumbnails) */
  staticPreview?: boolean;
  /** Optional dual-rate / hitstop / scrubbing overrides (used by Rig Studio) */
  rigOptions?: RigPlaybackOptions;
  /** Draws 5-Head guide lines & primary/secondary joint pivot markers */
  showRigGuides?: boolean;
  /** Forces the Dual-Rate SVG Vector Rig even when global visual mode is Studio Anime HD */
  forceRig?: boolean;
  /** Art Inspector: renders solid #1A1412 silhouette to inspect pose readability */
  silhouetteMode?: boolean;
  /** Recoil hit flash (warm-white flash on damage impact) */
  hitFlash?: boolean;
  /** Optional facial expression override (auto-mapped from animState if omitted) */
  expression?: AnimeExpression;
  /** Signals low HP (<30%) so idle stance automatically shifts to Exhausted ('lelah') expression */
  lowHp?: boolean;
  /** Callback to report current sampled frame / hitstop status to Studio HUD */
  onPoseSample?: (pose: RigPose) => void;
  className?: string;
}

const ELEMENT_AURA: Record<
  ElementType,
  { trim: string; glow: string; rim: string; dark: string }
> = {
  angin: { trim: '#10B981', glow: '#5EEAD4', rim: '#5EEAD4', dark: '#065F46' },
  api: { trim: '#EA580C', glow: '#FDBA74', rim: '#FDBA74', dark: '#9A3412' },
  petir: { trim: '#EAB308', glow: '#FEF08A', rim: '#FEF08A', dark: '#854D0E' },
  air: { trim: '#0284C7', glow: '#7DD3FC', rim: '#7DD3FC', dark: '#075985' },
  tanah: { trim: '#B45309', glow: '#FDE68A', rim: '#FDE68A', dark: '#78350F' },
};

/**
 * Modernized Ninja Saga — 5-Head Hierarchical Cel-Shaded Layered SVG Rig.
 * Incorporates technical findings from "Analisis Referensi Animasi & Rig 2D — Ren Kurogane":
 * - Unmistakable Male (Broad Athletic) vs Female Kunoichi (Hourglass + Separate Combat Skirt)
 * - Dual-Rate Skeletal Sampler: Primary 24fps stepped, Secondary 60fps smooth with 2-3f lag
 * - Explicit 70ms Hitstop (primary timeScale=0, secondary timeScale=0.3)
 * - Anti-clipping 2-layer weapon grip (weapon_blade below hand + gripping fingers above handle)
 * - 2-tone cel-shading + elemental rim light + 2-frame weapon smear arc at f3-f4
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
  onPoseSample,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const { effectiveQuality, prefersReducedMotion, characterVisualMode } = useVfx();
  const [hdLoadFailed, setHdLoadFailed] = useState(false);

  const normalizedApp = normalizeAppearance(appearance);
  const resolvedPrimary = outfitPrimary ?? normalizedApp.outfitPrimaryColor;
  const resolvedAccent = outfitAccent ?? normalizedApp.outfitAccentColor;

  const isStatic =
    portraitOnly ||
    staticPreview ||
    (rigOptions?.staticMode ??
      (effectiveQuality === 'nonaktif' || prefersReducedMotion));

  const pose = useShinobiRigPose(animState, {
    ...rigOptions,
    staticMode: isStatic,
  });

  // Notify Studio HUD if subscribed (non-blocking ref-free pattern handled by parent)
  React.useEffect(() => {
    if (onPoseSample) onPoseSample(pose);
  }, [onPoseSample, pose]);

  const ink = SHINOBI_INK;
  const skin = normalizedApp.skinColor;
  const isFemale = normalizedApp.gender === 'wanita';
  const pivots = SHINOBI_PIVOTS[isFemale ? 'wanita' : 'pria'];
  const activeExpression: AnimeExpression =
    expression ?? expressionFromAnimState(animState, lowHp);

  const elTheme = element ? ELEMENT_AURA[element] : null;
  const scarfColor = resolvedAccent || (elTheme ? elTheme.trim : '#DC2626');
  const weaponGlowColor = elTheme ? elTheme.glow : scarfColor;
  const rimColor = elTheme ? elTheme.rim : '#93C5FD';

  // Crisp Shonen Action lineart hierarchy: bold outer silhouette, delicate inner folds
  const outerStroke = 2.75;
  const innerStroke = 1.15;

  const widthPx = portraitOnly ? size : Math.round(size * 0.72);
  const heightPx = size;
  const viewBox = portraitOnly ? '38 6 104 94' : '0 0 180 264';

  const useStudioAnimeHd =
    characterVisualMode === 'anime_hd' &&
    !forceRig &&
    !showRigGuides &&
    !silhouetteMode &&
    !portraitOnly &&
    !hdLoadFailed;

  if (useStudioAnimeHd) {
    const hdAsset = ANIME_HD_ASSETS[isFemale ? 'wanita' : 'pria'];
    const hdGrade = ELEMENT_HD_GRADE[element ?? 'angin'];
    const facingDir = facing === 'left' ? -1 : 1;
    const lungeX = pose.hipX * 1.15 * facingDir;
    const bounceY = pose.hipY * 0.85;
    const leanDeg = (pose.torsoRot * 0.45) * facingDir;
    const isHit = animState === 'hit';
    const isCast = animState === 'cast';
    const isDodge = animState === 'dodge';
    const isWin = animState === 'win';
    const isDead = animState === 'dead';
    const cardW = Math.round(size * 0.76);
    const cardH = size;

    return (
      <div
        className={`relative inline-flex items-center justify-center select-none ${
          isDead ? 'opacity-50 grayscale' : ''
        } ${className}`}
        style={{ width: cardW, height: cardH }}
      >
        {/* Ground Shadow & Bloodline Chakra Ring */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full"
          style={{
            width: Math.round(cardW * 0.82),
            height: Math.max(10, Math.round(cardH * 0.075)),
            background: 'radial-gradient(ellipse at center, rgba(7,11,20,0.68) 0%, rgba(7,11,20,0) 75%)',
          }}
        />
        {bloodlineColor && !isDead && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-full border-2 border-dashed opacity-70"
            style={{
              width: Math.round(cardW * 0.9),
              height: Math.max(14, Math.round(cardH * 0.1)),
              borderColor: bloodlineColor,
              boxShadow: `0 0 12px ${bloodlineColor}`,
            }}
          />
        )}

        {/* Dodge Afterimage Ghost (ufotable high-speed motion trail principle) */}
        {isDodge && !isStatic && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl opacity-45"
            style={{
              transform: `translate3d(${-facingDir * 16}px, -2px, 0) scale(0.96)`,
              filter: 'hue-rotate(15deg) brightness(1.35) blur(1px)',
            }}
          >
            <img
              src={hdAsset.full}
              alt=""
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-top"
              style={{ transform: facing === 'left' ? 'scaleX(-1)' : undefined }}
            />
          </div>
        )}

        {/* 2.5D Animated Studio Anime HD Standee Card */}
        <div
          className="relative h-full w-full overflow-hidden rounded-2xl border-2 bg-[#0B1120] transition-[filter] duration-100"
          style={{
            borderColor: isHit
              ? '#FCA5A5'
              : isWin
              ? '#FACC15'
              : isCast
              ? hdGrade.rimColor
              : hdGrade.borderAccent,
            boxShadow: isCast
              ? `0 0 24px ${hdGrade.glowColor}, 0 8px 18px rgba(7,11,20,0.65)`
              : isWin
              ? '0 0 22px rgba(250,204,21,0.55), 0 8px 18px rgba(7,11,20,0.65)'
              : `0 0 14px ${hdGrade.scrimFrom}, 0 6px 14px rgba(7,11,20,0.6)`,
            transform: isStatic
              ? undefined
              : `translate3d(${lungeX.toFixed(1)}px, ${bounceY.toFixed(1)}px, 0) rotate(${leanDeg.toFixed(1)}deg) scale(${pose.torsoScaleX.toFixed(3)}, ${pose.torsoScaleY.toFixed(3)})`,
            filter: isHit
              ? 'brightness(1.45) contrast(1.2) saturate(1.25)'
              : pose.isHitstop
              ? 'brightness(1.18) contrast(1.18)'
              : isCast
              ? 'brightness(1.08) contrast(1.08)'
              : undefined,
          }}
        >
          {/* Full-Body Studio Anime HD Illustration */}
          <img
            src={hdAsset.full}
            alt={hdAsset.label}
            referrerPolicy="no-referrer"
            onError={() => setHdLoadFailed(true)}
            className="h-full w-full object-cover object-top"
            style={{
              transform: facing === 'left' ? 'scaleX(-1)' : undefined,
            }}
          />

          {/* Subtle Elemental Atmospheric Rim & Bottom Vignette */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: `linear-gradient(180deg, transparent 58%, rgba(7,11,20,0.62) 100%), radial-gradient(circle at ${
                facing === 'left' ? '82%' : '18%'
              } 26%, ${hdGrade.chakraWash} 0%, transparent 56%)`,
            }}
          />

          {/* Cast Chakra Surge Overlay */}
          {isCast && !isStatic && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                boxShadow: `inset 0 0 22px ${hdGrade.rimColor}`,
                background: `linear-gradient(0deg, ${hdGrade.scrimFrom} 0%, transparent 65%)`,
              }}
            />
          )}

          {/* Hit Flash Tint */}
          {isHit && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[#DC2626]/25"
            />
          )}

          {/* Graphic-Ink Corner Frame Accent */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-0.5 opacity-80"
            style={{ backgroundColor: hdGrade.rimColor }}
          />
        </div>

        {/* Graphic-Ink Weapon Smear Slash Arc on Attack Frames (f3-f4) */}
        {pose.smearAlpha > 0.05 && !isStatic && (
          <svg
            aria-hidden="true"
            viewBox="0 0 180 220"
            className="pointer-events-none absolute -inset-4 z-20 overflow-visible"
            style={{
              opacity: pose.smearAlpha,
              transform: facing === 'left' ? 'scaleX(-1)' : undefined,
            }}
          >
            <path
              d="M68 24 C156 26, 198 112, 128 198 C156 122, 134 58, 68 38 Z"
              fill={hdGrade.glowColor}
              opacity="0.82"
            />
            <path
              d="M78 30 C148 34, 182 110, 126 186 C148 118, 130 62, 78 40 Z"
              fill="#FFFFFF"
              opacity="0.92"
            />
            <path
              d="M62 22 C160 24, 202 114, 130 202"
              fill="none"
              stroke="#0B1120"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
          </svg>
        )}
      </div>
    );
  }

  const [hipX0, hipY0] = pivots.hip;
  const [spineX, spineY] = pivots.spine;
  const [neckX, neckY] = pivots.neck;
  const [farShX, farShY] = pivots.farShoulder;
  const [farElX, farElY] = pivots.farElbow;
  const [nearShX, nearShY] = pivots.nearShoulder;
  const [nearElX, nearElY] = pivots.nearElbow;
  const [nearHandX, nearHandY] = pivots.nearHand;
  const [farHipX, farHipY] = pivots.farHip;
  const [farKneeX, farKneeY] = pivots.farKnee;
  const [nearHipX, nearHipY] = pivots.nearHip;
  const [nearKneeX, nearKneeY] = pivots.nearKnee;
  const [skirtX, skirtY] = pivots.skirt;
  const [sc1X, sc1Y] = pivots.scarf1;
  const [sc2X, sc2Y] = pivots.scarf2;
  const [sc3X, sc3Y] = pivots.scarf3;
  const [hbX, hbY] = pivots.hairBack;
  const [ahX, ahY] = pivots.ahoge;

  // Squash & stretch transform anchored at spine
  const torsoTransform = `translate(${spineX} ${spineY}) rotate(${pose.torsoRot}) scale(${pose.torsoScaleX} ${pose.torsoScaleY}) translate(${-spineX} ${-spineY})`;
  const hipTransform = `translate(${pose.hipX} ${pose.hipY})`;

  const renderWeaponBlade = () => {
    switch (weaponStyle) {
      case 'kunai':
        return (
          <g transform={`translate(${nearHandX + 2}, ${nearHandY - 1}) rotate(${-24 + pose.weaponRot})`}>
            {animState !== 'dead' && (
              <ellipse
                cx="26"
                cy="0"
                rx="24"
                ry="11"
                fill={`url(#chakra_${uid})`}
                className="anim-chakra-glow"
              />
            )}
            <circle cx="-8" cy="0" r="4" fill="none" stroke={ink} strokeWidth="2.4" />
            <rect x="-4" y="-2.5" width="14" height="5" fill="#5C4033" stroke={ink} strokeWidth="2" />
            <polygon points="10,-7 39,0 10,7 14,0" fill="#CBD5E1" stroke={ink} strokeWidth="2.4" />
            <polygon points="10,-7 39,0 14,0" fill="#F8FAFC" opacity="0.6" />
            <line x1="14" y1="0" x2="35" y2="0" stroke={ink} strokeWidth={innerStroke} opacity="0.65" />
          </g>
        );
      case 'katana':
        return (
          <g transform={`translate(${nearHandX + 1}, ${nearHandY + 1}) rotate(${-38 + pose.weaponRot})`}>
            {animState !== 'dead' && (
              <ellipse cx="44" cy="0" rx="36" ry="10" fill={`url(#chakra_${uid})`} className="anim-chakra-glow" />
            )}
            <rect x="-14" y="-3" width="18" height="6" fill="#1E293B" stroke={ink} strokeWidth="2" />
            <rect x="4" y="-7.5" width="4" height="15" rx="1" fill="#D97706" stroke={ink} strokeWidth="2" />
            <path d="M8 -3.5 L68 -4.5 L78 0 L68 3.5 L8 3.5 Z" fill="#E2E8F0" stroke={ink} strokeWidth="2.4" />
            <line x1="12" y1="-1.2" x2="66" y2="-1.8" stroke="#FFFFFF" strokeWidth="1.4" opacity="0.85" />
          </g>
        );
      case 'belati_ganda':
        return (
          <g transform={`translate(${nearHandX + 1}, ${nearHandY - 1}) rotate(${pose.weaponRot})`}>
            {animState !== 'dead' && (
              <circle cx="22" cy="0" r="20" fill={`url(#chakra_${uid})`} className="anim-chakra-glow" />
            )}
            <g transform="rotate(-32)">
              <rect x="-4" y="-2" width="10" height="4" fill="#1E293B" stroke={ink} strokeWidth="1.8" />
              <polygon points="6,-5 38,-2 32,4 6,3" fill="#CBD5E1" stroke={ink} strokeWidth="2.3" />
            </g>
            <g transform="rotate(24)">
              <rect x="-4" y="-2" width="10" height="4" fill="#1E293B" stroke={ink} strokeWidth="1.8" />
              <polygon points="6,-3 36,0 30,5 6,4" fill="#94A3B8" stroke={ink} strokeWidth="2.3" />
            </g>
          </g>
        );
      case 'kipas_raksasa':
        return (
          <g transform={`translate(${nearHandX + 3}, ${nearHandY - 1}) rotate(${-20 + pose.weaponRot})`}>
            {animState !== 'dead' && (
              <circle cx="26" cy="0" r="28" fill={`url(#chakra_${uid})`} className="anim-chakra-glow" />
            )}
            <g transform="translate(24, 0)">
              <polygon
                points="0,-28 8,-8 28,0 8,8 0,28 -8,8 -28,0 -8,-8"
                fill="#CBD5E1"
                stroke={ink}
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <circle cx="0" cy="0" r="7" fill="#1E293B" stroke={ink} strokeWidth="2.2" />
              <circle cx="0" cy="0" r="3" fill={scarfColor} />
            </g>
          </g>
        );
      case 'sabit_gelap':
        return (
          <g transform={`translate(${nearHandX}, ${nearHandY}) rotate(${-32 + pose.weaponRot})`}>
            <rect x="-18" y="-3" width="66" height="6" fill="#334155" stroke={ink} strokeWidth="2.2" />
            <path
              d="M44 -3 C58 -32, 24 -42, 8 -26 C28 -26, 38 -16, 38 0 Z"
              fill="#DC2626"
              stroke={ink}
              strokeWidth="2.6"
            />
          </g>
        );
      case 'pedang_api':
        return (
          <g transform={`translate(${nearHandX + 1}, ${nearHandY + 1}) rotate(${-38 + pose.weaponRot})`}>
            {animState !== 'dead' && (
              <ellipse cx="46" cy="0" rx="38" ry="12" fill={`url(#chakra_${uid})`} className="anim-chakra-glow" />
            )}
            <rect x="-14" y="-3" width="18" height="6" fill="#451A03" stroke={ink} strokeWidth="2" />
            <rect x="4" y="-8" width="4.5" height="16" fill="#F59E0B" stroke={ink} strokeWidth="2" />
            <path d="M9 -4.5 L68 -5.5 L80 0 L68 4.5 L9 4.5 Z" fill="#F97316" stroke={ink} strokeWidth="2.4" />
            <path d="M16 -1.5 L62 -1.5 L70 0 L62 1.5 L16 1.5 Z" fill="#FEF08A" />
          </g>
        );
      case 'pedang_petir':
        return (
          <g transform={`translate(${nearHandX + 1}, ${nearHandY + 1}) rotate(${-38 + pose.weaponRot})`}>
            {animState !== 'dead' && (
              <ellipse cx="46" cy="0" rx="38" ry="12" fill={`url(#chakra_${uid})`} className="anim-chakra-glow" />
            )}
            <rect x="-14" y="-3" width="18" height="6" fill="#1E3A8A" stroke={ink} strokeWidth="2" />
            <rect x="4" y="-8" width="4.5" height="16" fill="#FACC15" stroke={ink} strokeWidth="2" />
            <path
              d="M9 -3.5 L30 -7 L26 -1 L48 -6 L44 0 L76 -3 L56 6 L59 1 L32 6 L36 1 L9 3.5 Z"
              fill="#38BDF8"
              stroke={ink}
              strokeWidth="2.2"
            />
          </g>
        );
      case 'tombak_naga':
        return (
          <g transform={`translate(${nearHandX - 3}, ${nearHandY + 1}) rotate(${-34 + pose.weaponRot})`}>
            <rect x="-32" y="-3" width="88" height="6" fill="#7F1D1D" stroke={ink} strokeWidth="2.2" />
            <polygon points="54,-8 82,0 54,8 60,0" fill="#F59E0B" stroke={ink} strokeWidth="2.4" />
          </g>
        );
    }
  };

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${
        animState === 'dead' ? 'opacity-50 grayscale' : ''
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
          <radialGradient id={`chakra_${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
            <stop offset="45%" stopColor={weaponGlowColor} stopOpacity="0.65" />
            <stop offset="100%" stopColor={weaponGlowColor} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`smear_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
            <stop offset="50%" stopColor={weaponGlowColor} stopOpacity="0.72" />
            <stop offset="100%" stopColor={scarfColor} stopOpacity="0" />
          </linearGradient>
          {/* Art Inspector: Solid Warm-Ink Silhouette Filter */}
          <filter id={`sil_${uid}`}>
            <feColorMatrix
              type="matrix"
              values="0 0 0 0 0.102  0 0 0 0 0.078  0 0 0 0 0.071  0 0 0 1 0"
            />
          </filter>
          {/* Combat Impact Recoil: Bright Warm-White Flash Filter */}
          <filter id={`hitflash_${uid}`}>
            <feColorMatrix
              type="matrix"
              values="0.25 0 0 0 0.88  0 0.25 0 0 0.84  0 0 0.25 0 0.76  0 0 0 1 0"
            />
          </filter>
        </defs>

        {/* ===== LAYER 0: GROUND SHADOW & BLOODLINE RING (Anchored to ground) ===== */}
        {!portraitOnly && (
          <g transform={`translate(${pose.hipX * 0.85}, 0)`}>
            <ellipse
              cx="90"
              cy="252"
              rx={isFemale ? 38 : 44}
              ry="7.5"
              fill="rgba(7, 11, 20, 0.42)"
            />

            {bloodlineColor && animState !== 'dead' && (
              <g opacity="0.55">
                <ellipse
                  cx="90"
                  cy="249"
                  rx="48"
                  ry="10.5"
                  fill="none"
                  stroke={bloodlineColor}
                  strokeWidth="2.8"
                  strokeDasharray="12 6"
                />
                <ellipse cx="90" cy="249" rx="36" ry="7.5" fill={bloodlineColor} opacity="0.22" />
              </g>
            )}
          </g>
        )}

        {/* ===== ROOT HIP HIERARCHY ===== */}
        <g
          transform={portraitOnly ? undefined : hipTransform}
          filter={
            silhouetteMode
              ? `url(#sil_${uid})`
              : hitFlash
              ? `url(#hitflash_${uid})`
              : undefined
          }
        >
          {!portraitOnly && (
            <>
              {/* ===== Z2: BACK ITEM & 3-SEGMENT FLOWING SCARF (60 FPS SECONDARY CHAIN) ===== */}
              <g transform={torsoTransform}>
                {backStyle === 'gulungan' && (
                  <g transform="translate(0, 4)">
                    <rect
                      x="43"
                      y="74"
                      width="23"
                      height="72"
                      rx="8"
                      transform="rotate(-24 54 111)"
                      fill="#B91C1C"
                      stroke={ink}
                      strokeWidth={outerStroke}
                    />
                    <rect
                      x="40"
                      y="70"
                      width="29"
                      height="11"
                      rx="4"
                      transform="rotate(-24 54 111)"
                      fill="#F59E0B"
                      stroke={ink}
                      strokeWidth="2.3"
                    />
                    <rect
                      x="40"
                      y="138"
                      width="29"
                      height="11"
                      rx="4"
                      transform="rotate(-24 54 111)"
                      fill="#F59E0B"
                      stroke={ink}
                      strokeWidth="2.3"
                    />
                    <rect
                      x="43"
                      y="104"
                      width="23"
                      height="12"
                      transform="rotate(-24 54 111)"
                      fill="#1E293B"
                      stroke={ink}
                      strokeWidth="2"
                    />
                  </g>
                )}

                {backStyle === 'pedang_punggung' && (
                  <g>
                    <g transform="rotate(-28 62 110)">
                      <rect x="57" y="48" width="9" height="106" rx="2" fill="#334155" stroke={ink} strokeWidth="2.6" />
                      <rect x="52" y="42" width="19" height="6" rx="2" fill="#D97706" stroke={ink} strokeWidth="2" />
                      <rect x="59" y="28" width="5" height="14" rx="1" fill="#1E293B" stroke={ink} strokeWidth="2" />
                    </g>
                    <g transform="rotate(24 114 112)">
                      <rect x="109" y="54" width="9" height="100" rx="2" fill="#1E293B" stroke={ink} strokeWidth="2.6" />
                      <rect x="104" y="48" width="19" height="6" rx="2" fill="#D97706" stroke={ink} strokeWidth="2" />
                    </g>
                  </g>
                )}

                {backStyle === 'jubah_angin' && (
                  <g transform={`rotate(${pose.scarf1Rot * 0.7} ${sc1X} ${sc1Y})`}>
                    <path
                      d="M68 84 C36 108, 22 152, 26 206 L68 196 L78 88 Z"
                      fill="#15803D"
                      stroke={ink}
                      strokeWidth={outerStroke}
                      strokeLinejoin="round"
                    />
                    <path d="M36 176 L58 170 L54 190 L32 196 Z" fill="#4ADE80" opacity="0.45" />
                  </g>
                )}

                {backStyle === 'sayap_api' && (
                  <g>
                    <path
                      d="M68 96 C20 58, 8 104, 28 134 C40 122, 52 126, 68 116 Z"
                      fill="#EA580C"
                      stroke={ink}
                      strokeWidth="2.8"
                    />
                    <path d="M64 100 C32 76, 26 106, 38 122 Z" fill="#FACC15" />
                    <path
                      d="M112 94 C156 58, 168 102, 148 132 C136 120, 124 124, 112 114 Z"
                      fill="#DC2626"
                      stroke={ink}
                      strokeWidth="2.8"
                    />
                    <path d="M116 98 C144 76, 150 104, 138 120 Z" fill="#FACC15" />
                  </g>
                )}

                {backStyle === 'cincin_petir' && (
                  <g>
                    <circle
                      cx="90"
                      cy="98"
                      r="48"
                      fill="none"
                      stroke="#FACC15"
                      strokeWidth="4"
                      strokeDasharray="12 7"
                    />
                    <circle cx="48" cy="74" r="7.5" fill="#D97706" stroke={ink} strokeWidth="2.4" />
                    <circle cx="90" cy="50" r="7.5" fill="#D97706" stroke={ink} strokeWidth="2.4" />
                    <circle cx="132" cy="74" r="7.5" fill="#D97706" stroke={ink} strokeWidth="2.4" />
                  </g>
                )}

                {/* 3-Segment Flowing Scarf Chain [USULAN 2.3 & 4.2] */}
                <g transform={`rotate(${pose.scarf1Rot} ${sc1X} ${sc1Y})`}>
                  {/* Segment 1: Shoulder drape */}
                  <path
                    d={`M${sc1X} ${sc1Y - 4} C${sc1X - 14} ${sc1Y - 3}, ${sc2X + 4} ${sc2Y - 6}, ${sc2X} ${sc2Y + 4} L${sc2X + 10} ${sc2Y + 11} C${sc1X - 6} ${sc1Y + 12}, ${sc1X + 2} ${sc1Y + 6}, ${sc1X + 2} ${sc1Y + 4} Z`}
                    fill={scarfColor}
                    stroke={ink}
                    strokeWidth="2.6"
                    strokeLinejoin="round"
                  />
                  {/* Segment 2: Mid ribbon */}
                  <g transform={`rotate(${pose.scarf2Rot} ${sc2X} ${sc2Y})`}>
                    <path
                      d={`M${sc2X + 3} ${sc2Y - 4} C${sc2X - 12} ${sc2Y - 3}, ${sc3X + 4} ${sc3Y - 12}, ${sc3X} ${sc3Y} L${sc3X + 11} ${sc3Y + 8} C${sc2X - 2} ${sc2Y + 10}, ${sc2X + 10} ${sc2Y + 8}, ${sc2X + 8} ${sc2Y + 5} Z`}
                      fill={scarfColor}
                      stroke={ink}
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                    />
                    {/* Segment 3: Tattered flowing tail */}
                    <g transform={`rotate(${pose.scarf3Rot} ${sc3X} ${sc3Y})`}>
                      <path
                        d={`M${sc3X + 2} ${sc3Y - 3} C${sc3X - 12} ${sc3Y + 2}, ${sc3X - 20} ${sc3Y + 16}, ${sc3X - 14} ${sc3Y + 34} L${sc3X - 4} ${sc3Y + 24} L${sc3X - 2} ${sc3Y + 38} C${sc3X + 8} ${sc3Y + 26}, ${sc3X + 12} ${sc3Y + 14}, ${sc3X + 10} ${sc3Y + 4} Z`}
                        fill={scarfColor}
                        stroke={ink}
                        strokeWidth="2.4"
                        strokeLinejoin="round"
                      />
                      <path
                        d={`M${sc3X - 6} ${sc3Y + 20} Q${sc3X} ${sc3Y + 14} ${sc3X + 4} ${sc3Y + 18}`}
                        fill="none"
                        stroke="#FDE047"
                        strokeWidth={innerStroke}
                        opacity="0.75"
                      />
                    </g>
                  </g>
                </g>

                {/* ===== Z3: FAR ARM CHAIN (Behind torso & head — zero clipping [TERUKUR 2.2]) ===== */}
                <g transform={`rotate(${pose.farUpperArmRot} ${farShX} ${farShY})`}>
                  {/* Upper Arm (Male muscular vs Female slender) */}
                  <path
                    d={
                      isFemale
                        ? `M${farShX + 2} ${farShY - 2} L${farElX - 3} ${farElY + 1} L${farElX + 5} ${farElY + 4} L${farShX + 8} ${farShY + 6} Z`
                        : `M${farShX + 1} ${farShY - 3} L${farElX - 6} ${farElY} L${farElX + 5} ${farElY + 5} L${farShX + 9} ${farShY + 8} Z`
                    }
                    fill={skin}
                    stroke={ink}
                    strokeWidth="2.6"
                    strokeLinejoin="round"
                  />
                  {/* Cel shadow inside far arm */}
                  <path
                    d={`M${farShX + 5} ${farShY + 2} L${farElX + 3} ${farElY + 3}`}
                    stroke={ink}
                    strokeWidth="1.6"
                    opacity="0.22"
                  />
                  {/* Far Forearm + Bracer + Hand */}
                  <g transform={`rotate(${pose.farLowerArmRot} ${farElX} ${farElY})`}>
                    <path
                      d={
                        isFemale
                          ? `M${farElX - 3} ${farElY} L${farElX - 7} ${farElY + 27} L${farElX + 2} ${farElY + 29} L${farElX + 6} ${farElY + 3} Z`
                          : `M${farElX - 6} ${farElY - 1} L${farElX - 11} ${farElY + 27} L${farElX + 1} ${farElY + 29} L${farElX + 6} ${farElY + 4} Z`
                      }
                      fill="#1E293B"
                      stroke={ink}
                      strokeWidth="2.6"
                      strokeLinejoin="round"
                    />
                    <line
                      x1={farElX - 5}
                      y1={farElY + 10}
                      x2={farElX + 4}
                      y2={farElY + 12}
                      stroke={scarfColor}
                      strokeWidth="2.2"
                    />
                    <line
                      x1={farElX - 7}
                      y1={farElY + 20}
                      x2={farElX + 2}
                      y2={farElY + 22}
                      stroke={scarfColor}
                      strokeWidth="2.2"
                    />
                    {/* Articulated Far Shinobi Hand & Fingerless Glove */}
                    <path
                      d={
                        isFemale
                          ? `M${farElX - 8} ${farElY + 28} L${farElX + 1} ${farElY + 29} L${farElX + 2} ${farElY + 35} L${farElX - 3} ${farElY + 38} L${farElX - 9} ${farElY + 35} Z`
                          : `M${farElX - 10} ${farElY + 27} L${farElX + 1} ${farElY + 29} L${farElX + 2} ${farElY + 36} L${farElX - 4} ${farElY + 39} L${farElX - 11} ${farElY + 35} Z`
                      }
                      fill={skin}
                      stroke={ink}
                      strokeWidth="2.1"
                      strokeLinejoin="round"
                    />
                    <path
                      d={`M${farElX - 8} ${farElY + 28} L${farElX + 1} ${farElY + 29} L${farElX} ${farElY + 33} L${farElX - 9} ${farElY + 32} Z`}
                      fill="#1E293B"
                    />
                    <path
                      d={`M${farElX - 6} ${farElY + 35} L${farElX - 1} ${farElY + 36}`}
                      stroke={ink}
                      strokeWidth="1.0"
                      opacity="0.55"
                    />
                  </g>
                </g>
              </g>

              {/* ===== Z4: ATHLETIC LEGS (Male Baggy Pants vs Female Kunoichi Leggings/Thigh Wrap) ===== */}
              {/* FAR LEG */}
              <g transform={`rotate(${pose.farLegRot} ${farHipX} ${farHipY})`}>
                {isFemale ? (
                  <>
                    {/* Female sleek fitted thigh + dark combat shorts */}
                    <path
                      d="M73 148 L67 198 L81 198 L87 150 Z"
                      fill={skin}
                      stroke={ink}
                      strokeWidth="2.6"
                      strokeLinejoin="round"
                    />
                    {/* Fitted Kunoichi short leggings upper thigh */}
                    <path
                      d="M73 148 L70 174 L84 174 L87 150 Z"
                      fill="#1E293B"
                      stroke={ink}
                      strokeWidth="2.4"
                      strokeLinejoin="round"
                    />
                    {/* Subtle thigh shading */}
                    <path d="M81 174 L78 196" stroke={ink} strokeWidth={innerStroke} opacity="0.22" />
                  </>
                ) : (
                  <>
                    {/* Male baggy shinobi trousers */}
                    <path
                      d="M71 150 L56 196 L64 202 L83 198 L88 152 Z"
                      fill={resolvedPrimary}
                      stroke={ink}
                      strokeWidth={outerStroke}
                      strokeLinejoin="round"
                    />
                    <path d="M73 160 L66 192" stroke={ink} strokeWidth={innerStroke} opacity="0.35" />
                    <path d="M64 166 L60 192" stroke={rimColor} strokeWidth="1.5" opacity="0.45" />
                  </>
                )}

                {/* Far Shin & Sandal */}
                <g transform={`rotate(${pose.farShinRot} ${farKneeX} ${farKneeY})`}>
                  {isFemale ? (
                    <>
                      {/* Sleek Kunoichi knee pad & slim calf guard */}
                      <path d="M67 195 L81 195 L79 203 L68 203 Z" fill="#475569" stroke={ink} strokeWidth="2.2" />
                      <path d="M68 203 L79 203 L76 238 L66 238 Z" fill="#1E293B" stroke={ink} strokeWidth="2.5" />
                      <line x1="68" y1="214" x2="78" y2="214" stroke={scarfColor} strokeWidth="2.2" />
                      <line x1="67" y1="227" x2="77" y2="227" stroke={scarfColor} strokeWidth="2.2" />
                      {/* Slender Kunoichi sandal */}
                      <path d="M65 238 L76 238 L78 248 L60 248 Z" fill={skin} stroke={ink} strokeWidth="2.1" />
                      <path d="M59 247 L79 247 L79 252 L59 252 Z" fill="#1E293B" stroke={ink} strokeWidth="2.3" />
                      <path d="M66 239 L75 247 M75 239 L65 247" stroke={ink} strokeWidth="1.7" />
                    </>
                  ) : (
                    <>
                      {/* Male broad armored knee & shin guard */}
                      <path d="M60 195 L80 194 L78 204 L61 205 Z" fill="#475569" stroke={ink} strokeWidth="2.4" />
                      <path d="M61 204 L77 203 L75 238 L60 238 Z" fill="#1E293B" stroke={ink} strokeWidth="2.6" />
                      <line x1="61" y1="215" x2="76" y2="214" stroke={scarfColor} strokeWidth="2.5" />
                      <line x1="60" y1="229" x2="75" y2="228" stroke={scarfColor} strokeWidth="2.5" />
                      <path d="M59 238 L75 238 L78 248 L54 249 Z" fill={skin} stroke={ink} strokeWidth="2.2" />
                      <path d="M53 247 L79 246 L79 252 L53 252 Z" fill="#1E293B" stroke={ink} strokeWidth="2.4" />
                      <path d="M60 239 L73 247 M73 239 L60 247" stroke={ink} strokeWidth="2" />
                    </>
                  )}
                </g>
              </g>

              {/* NEAR LEG */}
              <g transform={`rotate(${pose.nearLegRot} ${nearHipX} ${nearHipY})`}>
                {isFemale ? (
                  <>
                    {/* Female sleek fitted thigh + white bandage wrap & kunai holster */}
                    <path
                      d="M93 150 L98 198 L113 198 L109 148 Z"
                      fill={skin}
                      stroke={ink}
                      strokeWidth="2.6"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M93 150 L95 174 L111 174 L109 148 Z"
                      fill="#1E293B"
                      stroke={ink}
                      strokeWidth="2.4"
                      strokeLinejoin="round"
                    />
                    {/* Classic Kunoichi Thigh Bandage Wrap + Pouch */}
                    <path
                      d="M96 177 L112 176 L113 188 L97 189 Z"
                      fill="#E2E8F0"
                      stroke={ink}
                      strokeWidth="1.9"
                    />
                    <line x1="97" y1="182" x2="112" y2="181" stroke="#94A3B8" strokeWidth="1.2" />
                    <rect x="108" y="177" width="7" height="11" rx="1.5" fill="#452C1E" stroke={ink} strokeWidth="1.7" />
                  </>
                ) : (
                  <>
                    {/* Male baggy shinobi trousers */}
                    <path
                      d="M91 152 L99 198 L120 196 L112 150 Z"
                      fill={resolvedPrimary}
                      stroke={ink}
                      strokeWidth={outerStroke}
                      strokeLinejoin="round"
                    />
                    <path d="M104 162 L109 192" stroke="#FFFFFF" strokeWidth={innerStroke} opacity="0.16" />
                    <path d="M97 162 L101 193" stroke={rimColor} strokeWidth="1.5" opacity="0.4" />
                  </>
                )}

                {/* Near Shin & Sandal */}
                <g transform={`rotate(${pose.nearShinRot} ${nearKneeX} ${nearKneeY})`}>
                  {isFemale ? (
                    <>
                      <path d="M99 195 L113 195 L112 203 L100 203 Z" fill="#64748B" stroke={ink} strokeWidth="2.2" />
                      <path d="M100 203 L112 203 L114 238 L103 238 Z" fill="#1E293B" stroke={ink} strokeWidth="2.5" />
                      <line x1="101" y1="214" x2="113" y2="214" stroke={scarfColor} strokeWidth="2.2" />
                      <line x1="102" y1="227" x2="114" y2="227" stroke={scarfColor} strokeWidth="2.2" />
                      <path d="M103 238 L114 238 L120 248 L102 248 Z" fill={skin} stroke={ink} strokeWidth="2.1" />
                      <path d="M101 247 L122 247 L122 252 L101 252 Z" fill="#1E293B" stroke={ink} strokeWidth="2.3" />
                      <path d="M104 239 L115 247 M114 239 L105 247" stroke={ink} strokeWidth="1.7" />
                    </>
                  ) : (
                    <>
                      <path d="M100 194 L120 195 L119 205 L101 204 Z" fill="#64748B" stroke={ink} strokeWidth="2.4" />
                      <path d="M102 203 L119 204 L120 238 L104 238 Z" fill="#1E293B" stroke={ink} strokeWidth="2.6" />
                      <line x1="103" y1="214" x2="119" y2="215" stroke={scarfColor} strokeWidth="2.5" />
                      <line x1="104" y1="228" x2="120" y2="229" stroke={scarfColor} strokeWidth="2.5" />
                      <path d="M105 238 L121 238 L127 248 L103 248 Z" fill={skin} stroke={ink} strokeWidth="2.2" />
                      <path d="M102 246 L129 247 L129 252 L102 252 Z" fill="#1E293B" stroke={ink} strokeWidth="2.4" />
                      <path d="M107 239 L121 247 M119 239 L109 247" stroke={ink} strokeWidth="2" />
                    </>
                  )}
                </g>
              </g>

              {/* ===== Z5: SEPARATE SKIRT / WAIST TASSETS LAYER (Independent secondary swing [TERUKUR 1.1]) ===== */}
              <g transform={`rotate(${pose.skirtRot} ${skirtX} ${skirtY})`}>
                {isFemale ? (
                  /* Kunoichi Side-Slit Layered Combat Skirt */
                  <g>
                    {/* Back hem flare */}
                    <path
                      d="M72 142 L61 176 L119 176 L108 142 Z"
                      fill="#0F172A"
                      opacity="0.35"
                    />
                    {/* Left combat skirt flap */}
                    <path
                      d="M72 141 C67 154, 62 167, 58 179 L82 175 L86 143 Z"
                      fill={resolvedPrimary}
                      stroke={ink}
                      strokeWidth="2.8"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M61 171 L80 168 L79 175 L59 178 Z"
                      fill={scarfColor}
                    />
                    {/* Right combat skirt flap (with dynamic side slit showing thigh wrap) */}
                    <path
                      d="M108 141 C113 154, 118 167, 122 179 L98 175 L94 143 Z"
                      fill={resolvedPrimary}
                      stroke={ink}
                      strokeWidth="2.8"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M119 171 L100 168 L101 175 L121 178 Z"
                      fill={scarfColor}
                    />
                    {/* Center Kunoichi Ribbon Tabard */}
                    <path
                      d="M84 142 L96 142 L99 178 L90 185 L81 178 Z"
                      fill={scarfColor}
                      stroke={ink}
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M87 148 L90 176 L93 148"
                      fill="none"
                      stroke="#FDE047"
                      strokeWidth="1.3"
                      opacity="0.7"
                    />
                  </g>
                ) : (
                  /* Male Armored Waist Tassets */
                  <g>
                    <path
                      d="M67 144 L55 178 L76 170 L84 146 Z"
                      fill={resolvedPrimary}
                      stroke={ink}
                      strokeWidth="2.7"
                      strokeLinejoin="round"
                    />
                    <path d="M61 170 L74 166 L69 175 Z" fill={scarfColor} />
                    <path
                      d="M113 144 L125 178 L104 170 L96 146 Z"
                      fill={resolvedPrimary}
                      stroke={ink}
                      strokeWidth="2.7"
                      strokeLinejoin="round"
                    />
                    <path d="M119 170 L106 166 L111 175 Z" fill={scarfColor} />
                    <path
                      d="M82 146 L98 146 L95 174 L90 180 L85 174 Z"
                      fill={scarfColor}
                      stroke={ink}
                      strokeWidth="2.4"
                      strokeLinejoin="round"
                    />
                  </g>
                )}
              </g>

              {/* ===== Z6: TORSO CHAIN (Male Broad Athletic vs Female Hourglass Kunoichi) ===== */}
              <g transform={torsoTransform}>
                {isFemale ? (
                  <>
                    {/* Female Sleeveless Contoured Kunoichi Tunic (Narrow shoulders -> Cinched hourglass waist -> Curved hip) */}
                    <path
                      d="M71 81 L109 81 C111 94, 111 103, 105 113 C102 121, 102 129, 107 144 L73 144 C78 129, 78 121, 75 113 C69 103, 69 94, 71 81 Z"
                      fill={resolvedPrimary}
                      stroke={ink}
                      strokeWidth={outerStroke}
                      strokeLinejoin="round"
                    />
                    {/* 2-tone cel shadow on right/under bust */}
                    <path
                      d="M98 83 L109 82 C110 95, 109 104, 104 114 C101 122, 101 130, 106 142 L95 142 C93 128, 95 118, 98 109 Z"
                      fill="rgba(7, 11, 20, 0.25)"
                    />
                    {/* Elemental Rim Light on left edge [USULAN 1.3] */}
                    <path
                      d="M73 85 C71 96, 72 104, 76 113 C79 121, 79 128, 75 140"
                      fill="none"
                      stroke={rimColor}
                      strokeWidth="1.9"
                      opacity="0.65"
                      strokeLinecap="round"
                    />
                    {/* Subtle contoured chest line & mesh neckline */}
                    <path d="M78 82 L90 102 L102 82" fill="#1E293B" stroke={ink} strokeWidth="2" />
                    <path
                      d="M76 108 Q84 113 90 109 Q96 113 104 108"
                      fill="none"
                      stroke={ink}
                      strokeWidth={innerStroke}
                      opacity="0.5"
                    />
                    {/* Fitted Kunoichi Obi Sash & Accent Bow */}
                    <path
                      d="M74 128 Q90 132 106 128 L108 143 Q90 147 72 143 Z"
                      fill={scarfColor}
                      stroke={ink}
                      strokeWidth="2.5"
                    />
                    <line x1="74" y1="135" x2="106" y2="135" stroke="#FDE047" strokeWidth="1.8" opacity="0.85" />
                    {/* Gold Obi Clasp + Small Side Pouch */}
                    <rect x="86" y="131" width="8" height="9" rx="2" fill="#FACC15" stroke={ink} strokeWidth="1.8" />
                    <rect x="103" y="136" width="9" height="10" rx="2" fill="#452C1E" stroke={ink} strokeWidth="1.8" />
                  </>
                ) : (
                  <>
                    {/* Male Broad Athletic V-Taper Sleeveless Tunic */}
                    <path
                      d="M62 80 L118 80 L112 146 L68 146 Z"
                      fill={resolvedPrimary}
                      stroke={ink}
                      strokeWidth={outerStroke}
                      strokeLinejoin="round"
                    />
                    {/* 2-tone cel shadow on right half */}
                    <path d="M98 81 L117 81 L111 144 L94 144 Z" fill="rgba(7, 11, 20, 0.25)" />
                    {/* Elemental Rim Light on left edge */}
                    <path
                      d="M65 84 L70 142"
                      fill="none"
                      stroke={rimColor}
                      strokeWidth="2"
                      opacity="0.65"
                      strokeLinecap="round"
                    />
                    {/* Tunic V-Overlap & Cross Chest Leather Straps */}
                    <path d="M74 80 L90 110 L106 80" fill="none" stroke={ink} strokeWidth="2.3" />
                    <path d="M90 110 L86 144" stroke={ink} strokeWidth={innerStroke} opacity="0.6" />
                    <line x1="66" y1="86" x2="112" y2="125" stroke="#5C4433" strokeWidth="4.6" strokeLinecap="round" />
                    <line x1="114" y1="86" x2="68" y2="125" stroke="#473427" strokeWidth="4.6" strokeLinecap="round" />
                    <circle cx="90" cy="105" r="3.5" fill="#CBD5E1" stroke={ink} strokeWidth="1.6" />
                    {/* Wide Utility Belt & Side Kunai Pouches */}
                    <rect
                      x="66"
                      y="135"
                      width="48"
                      height="11.5"
                      rx="2.5"
                      fill="#5C4033"
                      stroke={ink}
                      strokeWidth="2.6"
                    />
                    <rect x="85" y="134" width="10" height="13.5" rx="2" fill="#EAB308" stroke={ink} strokeWidth="2" />
                    <rect x="65" y="139" width="11" height="13" rx="2" fill="#452C1E" stroke={ink} strokeWidth="2" />
                    <rect x="104" y="139" width="11" height="13" rx="2" fill="#452C1E" stroke={ink} strokeWidth="2" />
                  </>
                )}

                {/* Elemental Shoulder Pauldrons (Scaled per Gender) */}
                {isFemale ? (
                  <>
                    <path d="M68 82 Q75 77 81 84 L75 93 Q67 91 68 82 Z" fill={scarfColor} stroke={ink} strokeWidth="2.2" />
                    <path d="M112 82 Q105 77 99 84 L105 93 Q113 91 112 82 Z" fill={scarfColor} stroke={ink} strokeWidth="2.2" />
                  </>
                ) : (
                  <>
                    <path d="M60 81 Q70 74 79 83 L70 96 Q60 93 60 81 Z" fill={scarfColor} stroke={ink} strokeWidth="2.5" />
                    <path d="M120 81 Q110 74 101 83 L110 96 Q120 93 120 81 Z" fill={scarfColor} stroke={ink} strokeWidth="2.5" />
                  </>
                )}

                {/* Neck Scarf Collar Wrap */}
                <path
                  d={
                    isFemale
                      ? 'M75 79 Q90 87 105 79 L107 87 Q90 95 73 87 Z'
                      : 'M71 78 Q90 87 109 78 L112 87 Q90 96 68 87 Z'
                  }
                  fill={scarfColor}
                  stroke={ink}
                  strokeWidth="2.5"
                />
                <rect x="86" y="84" width="8" height="7" rx="1.5" fill="#FACC15" stroke={ink} strokeWidth="1.6" />
              </g>
            </>
          )}

          {/* ===== Z7: SHONEN ACTION ANIME HEAD, 7 EXPRESSIONS & 4 LAYERED HAIRSTYLES ===== */}
          <g transform={portraitOnly ? undefined : torsoTransform}>
            <g transform={portraitOnly ? undefined : `rotate(${pose.headRot} ${neckX} ${neckY})`}>
              <AnimeHeadSvg
                uid={uid}
                appearance={appearance}
                element={element}
                bloodlineColor={bloodlineColor}
                expression={activeExpression}
                scarf1Rot={portraitOnly ? 0 : pose.scarf1Rot}
                hairBackRot={portraitOnly ? 0 : pose.hairBackRot}
                ahogeRot={portraitOnly ? 0 : pose.ahogeRot}
                hairBackPivot={[hbX, hbY]}
                ahogePivot={[ahX, ahY]}
                detailLevel={portraitOnly ? 'hd' : 'rig'}
                disableAutoBlink={portraitOnly || staticPreview}
              />
            </g>

            {/* ===== Z8: NEAR ARM + 2-LAYER ANTI-CLIPPING WEAPON GRIP (Above head [TERUKUR 2.2]) ===== */}
            {!portraitOnly && (
              <g transform={`rotate(${pose.nearUpperArmRot} ${nearShX} ${nearShY})`}>
                {/* Upper Arm (Male muscular vs Female slender) */}
                <path
                  d={
                    isFemale
                      ? `M${nearShX - 2} ${nearShY - 2} L${nearElX + 3} ${nearElY + 1} L${nearElX - 5} ${nearElY + 4} L${nearShX - 8} ${nearShY + 6} Z`
                      : `M${nearShX - 1} ${nearShY - 3} L${nearElX + 6} ${nearElY} L${nearElX - 5} ${nearElY + 5} L${nearShX - 9} ${nearShY + 8} Z`
                  }
                  fill={skin}
                  stroke={ink}
                  strokeWidth="2.45"
                  strokeLinejoin="round"
                />
                {/* Crisp Shonen Deltoid / Tricep Cel Shadow */}
                <path
                  d={`M${nearShX - 6} ${nearShY + 3} L${nearElX - 3} ${nearElY + 3}`}
                  stroke="#0F172A"
                  strokeWidth="1.5"
                  opacity="0.22"
                />

                {/* Near Forearm + Bracer + 2-Layer Weapon */}
                <g transform={`rotate(${pose.nearLowerArmRot} ${nearElX} ${nearElY})`}>
                  {/* Layer 8A: Weapon Blade (Under front fingers — anti-clipping [TERUKUR 2.2]) */}
                  {renderWeaponBlade()}

                  {/* Armored Forearm Bracer with Metallic Edge Highlight */}
                  <path
                    d={
                      isFemale
                        ? `M${nearElX - 5} ${nearElY + 2} L${nearElX + 4} ${nearElY - 1} L${nearHandX + 5} ${nearHandY - 3} L${nearHandX - 4} ${nearHandY} Z`
                        : `M${nearElX - 6} ${nearElY + 3} L${nearElX + 6} ${nearElY - 2} L${nearHandX + 7} ${nearHandY - 4} L${nearHandX - 5} ${nearHandY} Z`
                    }
                    fill="#1E293B"
                    stroke={ink}
                    strokeWidth="2.45"
                    strokeLinejoin="round"
                  />
                  <line
                    x1={nearElX + 2}
                    y1={nearElY + 1}
                    x2={nearHandX + 3}
                    y2={nearHandY - 3}
                    stroke={rimColor}
                    strokeWidth="1.2"
                    opacity="0.55"
                  />
                  <line
                    x1={nearElX - 3}
                    y1={nearElY + 9}
                    x2={nearElX + 8}
                    y2={nearElY + 6}
                    stroke={scarfColor}
                    strokeWidth="2.2"
                  />
                  <line
                    x1={nearElX - 1}
                    y1={nearElY + 20}
                    x2={nearElX + 10}
                    y2={nearElY + 17}
                    stroke={scarfColor}
                    strokeWidth="2.2"
                  />

                  {/* Layer 8B: Articulated Shinobi Gripping Hand + Fingerless Glove Plate (weapon_grip_front) */}
                  <path
                    d={
                      isFemale
                        ? `M${nearHandX - 5} ${nearHandY - 4} L${nearHandX + 5} ${nearHandY - 5} L${nearHandX + 7} ${nearHandY + 1} L${nearHandX + 3} ${nearHandY + 6} L${nearHandX - 5} ${nearHandY + 4} Z`
                        : `M${nearHandX - 6} ${nearHandY - 5} L${nearHandX + 6} ${nearHandY - 6} L${nearHandX + 8} ${nearHandY + 1} L${nearHandX + 4} ${nearHandY + 7} L${nearHandX - 6} ${nearHandY + 5} Z`
                    }
                    fill={skin}
                    stroke={ink}
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                  {/* Fingerless tactical glove armor plate */}
                  <path
                    d={`M${nearHandX - 5} ${nearHandY - 4} L${nearHandX + 5} ${nearHandY - 5} L${nearHandX + 5} ${nearHandY} L${nearHandX - 5} ${nearHandY + 1} Z`}
                    fill="#1E293B"
                    stroke={ink}
                    strokeWidth="1.2"
                  />
                  <line
                    x1={nearHandX - 3}
                    y1={nearHandY - 2.2}
                    x2={nearHandX + 3}
                    y2={nearHandY - 2.8}
                    stroke="#94A3B8"
                    strokeWidth="1.2"
                  />
                  {/* Front gripping knuckles & thumb overlapping weapon hilt */}
                  <path
                    d={`M${nearHandX - 2} ${nearHandY - 0.5} Q${nearHandX + 3} ${nearHandY + 3.5} ${nearHandX + 6.5} ${nearHandY + 1}`}
                    fill="none"
                    stroke={skin}
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                  <path
                    d={`M${nearHandX - 2} ${nearHandY - 0.5} Q${nearHandX + 3} ${nearHandY + 3.5} ${nearHandX + 6.5} ${nearHandY + 1}`}
                    fill="none"
                    stroke={ink}
                    strokeWidth="1.45"
                    strokeLinecap="round"
                  />
                </g>
              </g>
            )}
          </g>
        </g>

        {/* ===== Z9: 2-FRAME WEAPON SMEAR ARC AT STRIKE PEAK (f3-f4 [USULAN 4.2]) ===== */}
        {!portraitOnly && pose.smearAlpha > 0.05 && (
          <g
            opacity={pose.smearAlpha}
            transform={`translate(${pose.hipX}, ${pose.hipY}) rotate(${pose.smearAngle} 108 118)`}
            style={{ pointerEvents: 'none' }}
          >
            <path
              d="M96 42 C158 58, 178 124, 152 192 C148 134, 134 86, 86 62 Z"
              fill={`url(#smear_${uid})`}
            />
            <path
              d="M104 46 C156 64, 172 122, 152 184"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
          </g>
        )}

        {/* ===== OPTIONAL RIG GUIDES & KAZE-SHINOBI SKELETON BONES OVERLAY ===== */}
        {!portraitOnly && showRigGuides && (
          <g style={{ pointerEvents: 'none' }}>
            {/* 5-Head Proportion Lines: 0H (y=252) to 5H (y=18), 1H = 46.8px */}
            {[0, 1, 2, 3, 4, 5].map((h) => {
              const y = 252 - h * 46.8;
              return (
                <g key={h}>
                  <line
                    x1="4"
                    y1={y}
                    x2="176"
                    y2={y}
                    stroke="#00FFC8"
                    strokeWidth="0.85"
                    strokeDasharray="4 4"
                    opacity="0.45"
                  />
                  <text
                    x="6"
                    y={y - 2}
                    fontSize="8"
                    fontFamily="monospace"
                    fontWeight="bold"
                    fill="#00FFC8"
                  >
                    {h}H
                  </text>
                </g>
              );
            })}

            {/* Kaze-Shinobi Dashed Cyan Skeleton Bone Connectors */}
            <g
              stroke="#00FFC8"
              strokeWidth="1.8"
              strokeDasharray="4 3"
              strokeLinecap="round"
              opacity="0.92"
            >
              {/* Pelvis -> Spine -> Neck -> Head */}
              <line x1={hipX0 + pose.hipX} y1={hipY0 + pose.hipY} x2={spineX + pose.hipX} y2={spineY + pose.hipY} />
              <line x1={spineX + pose.hipX} y1={spineY + pose.hipY} x2={neckX + pose.hipX} y2={neckY + pose.hipY} />
              <line x1={neckX + pose.hipX} y1={neckY + pose.hipY} x2={neckX + pose.hipX + 4} y2={neckY + pose.hipY - 32} />
              {/* Shoulders -> Elbows -> Hands */}
              <line x1={neckX + pose.hipX} y1={neckY + pose.hipY} x2={farShX + pose.hipX} y2={farShY + pose.hipY} />
              <line x1={farShX + pose.hipX} y1={farShY + pose.hipY} x2={farElX + pose.hipX} y2={farElY + pose.hipY} />
              <line x1={neckX + pose.hipX} y1={neckY + pose.hipY} x2={nearShX + pose.hipX} y2={nearShY + pose.hipY} />
              <line x1={nearShX + pose.hipX} y1={nearShY + pose.hipY} x2={nearElX + pose.hipX} y2={nearElY + pose.hipY} />
              <line x1={nearElX + pose.hipX} y1={nearElY + pose.hipY} x2={nearHandX + pose.hipX} y2={nearHandY + pose.hipY} />
              {/* Pelvis -> Hips -> Knees -> Ankles */}
              <line x1={hipX0 + pose.hipX} y1={hipY0 + pose.hipY} x2={farHipX + pose.hipX} y2={farHipY + pose.hipY} />
              <line x1={farHipX + pose.hipX} y1={farHipY + pose.hipY} x2={farKneeX + pose.hipX} y2={farKneeY + pose.hipY} />
              <line x1={farKneeX + pose.hipX} y1={farKneeY + pose.hipY} x2={farKneeX + pose.hipX - 4} y2={248 + pose.hipY} />
              <line x1={hipX0 + pose.hipX} y1={hipY0 + pose.hipY} x2={nearHipX + pose.hipX} y2={nearHipY + pose.hipY} />
              <line x1={nearHipX + pose.hipX} y1={nearHipY + pose.hipY} x2={nearKneeX + pose.hipX} y2={nearKneeY + pose.hipY} />
              <line x1={nearKneeX + pose.hipX} y1={nearKneeY + pose.hipY} x2={nearKneeX + pose.hipX + 4} y2={248 + pose.hipY} />
            </g>

            {/* Primary Bone Pivots (24 fps Stepped — Crimson/Cyan Joints) */}
            {[
              [hipX0 + pose.hipX, hipY0 + pose.hipY],
              [spineX + pose.hipX, spineY + pose.hipY],
              [neckX + pose.hipX, neckY + pose.hipY],
              [farShX + pose.hipX, farShY + pose.hipY],
              [farElX + pose.hipX, farElY + pose.hipY],
              [nearShX + pose.hipX, nearShY + pose.hipY],
              [nearElX + pose.hipX, nearElY + pose.hipY],
              [nearHandX + pose.hipX, nearHandY + pose.hipY],
              [farHipX + pose.hipX, farHipY + pose.hipY],
              [farKneeX + pose.hipX, farKneeY + pose.hipY],
              [nearHipX + pose.hipX, nearHipY + pose.hipY],
              [nearKneeX + pose.hipX, nearKneeY + pose.hipY],
            ].map(([px, py], idx) => (
              <circle
                key={`p_${idx}`}
                cx={px}
                cy={py}
                r="3.2"
                fill="#FF3366"
                stroke="#00FFC8"
                strokeWidth="1.2"
              />
            ))}

            {/* Secondary Bone Pivots (60 fps Smooth — Amber) */}
            {[
              [skirtX + pose.hipX, skirtY + pose.hipY],
              [sc1X + pose.hipX, sc1Y + pose.hipY],
              [sc2X + pose.hipX, sc2Y + pose.hipY],
              [sc3X + pose.hipX, sc3Y + pose.hipY],
              [hbX + pose.hipX, hbY + pose.hipY],
              [ahX + pose.hipX, ahY + pose.hipY],
            ].map(([px, py], idx) => (
              <circle
                key={`s_${idx}`}
                cx={px}
                cy={py}
                r="2.8"
                fill="#F59E0B"
                stroke="#1E1614"
                strokeWidth="1.1"
              />
            ))}
          </g>
        )}
      </svg>
    </div>
  );
};
