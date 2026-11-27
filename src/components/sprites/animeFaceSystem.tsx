import React, { useEffect, useState } from 'react';
import { normalizeAppearance } from '../../game/customization';
import type { AppearanceConfig, ElementType } from '../../game/types';
import { useVfx } from '../vfx/VfxContext';
import type { RigAnimState } from './shinobiRigEngine';

export type AnimeExpression =
  | 'netral'
  | 'serius'
  | 'marah'
  | 'terkejut'
  | 'terluka'
  | 'senang'
  | 'lelah'
  | 'fokus';

export const ANIME_EXPRESSION_LABELS: Record<AnimeExpression, string> = {
  netral: 'Netral',
  serius: 'Tegas',
  marah: 'Marah',
  terkejut: 'Terkejut',
  terluka: 'Terluka',
  senang: 'Menyeringai',
  lelah: 'Lelah',
  fokus: 'Fokus',
};

export interface ModularExpressionItem {
  id: AnimeExpression;
  keyNum: number;
  label: string;
  studioTag: string;
  sampleQuote: string;
}

export const ANIME_EXPRESSION_LIST: ModularExpressionItem[] = [
  {
    id: 'netral',
    keyNum: 1,
    label: 'Netral',
    studioTag: 'Neutral',
    sampleQuote: 'Angin sore di halaman kuil terasa tenang... tapi latihan tidak boleh berhenti.',
  },
  {
    id: 'serius',
    keyNum: 2,
    label: 'Tegas',
    studioTag: 'Determined',
    sampleQuote: 'Chakra musuh di depan tidak biasa. Tetap waspada dan jaga kuda-kuda!',
  },
  {
    id: 'marah',
    keyNum: 3,
    label: 'Marah',
    studioTag: 'Angry',
    sampleQuote: 'Jangan pernah meremehkan tekad seorang Shinobi! Rasakan tebasanku!',
  },
  {
    id: 'terkejut',
    keyNum: 4,
    label: 'Terkejut',
    studioTag: 'Shocked',
    sampleQuote: 'Mustahil! Kecepatan jurusnya melampaui bayanganku sendiri!',
  },
  {
    id: 'terluka',
    keyNum: 5,
    label: 'Terluka',
    studioTag: 'Pain',
    sampleQuote: 'Ugh... serangan tadi cukup telak, tapi aku masih sanggup berdiri!',
  },
  {
    id: 'senang',
    keyNum: 6,
    label: 'Menyeringai',
    studioTag: 'Smirk',
    sampleQuote: 'Heh, cuma segitu kemampuanmu? Sekarang giliran jurus andalanku!',
  },
  {
    id: 'lelah',
    keyNum: 7,
    label: 'Lelah',
    studioTag: 'Exhausted',
    sampleQuote: 'Hah... hah... chakraku hampir habis, tapi aku tidak akan mundur selangkah pun...',
  },
];

export function expressionFromAnimState(
  animState: RigAnimState,
  lowHp = false
): AnimeExpression {
  switch (animState) {
    case 'attack':
      return 'marah';
    case 'run':
    case 'anticipation':
    case 'cast':
      return 'fokus';
    case 'hit':
    case 'dead':
      return 'terluka';
    case 'dodge':
    case 'win':
      return 'senang';
    case 'idle':
    default:
      return lowHp ? 'lelah' : 'serius';
  }
}

export const ANIME_ELEMENT_PALETTE: Record<
  ElementType,
  {
    irisTop: string;
    irisMid: string;
    irisGlow: string;
    trim: string;
    rim: string;
    bgFrom: string;
    bgTo: string;
  }
> = {
  angin: {
    irisTop: '#064E3B',
    irisMid: '#10B981',
    irisGlow: '#A7F3D0',
    trim: '#10B981',
    rim: '#5EEAD4',
    bgFrom: '#064E3B',
    bgTo: '#0F172A',
  },
  api: {
    irisTop: '#7C2D12',
    irisMid: '#EA580C',
    irisGlow: '#FDE68A',
    trim: '#EA580C',
    rim: '#FDBA74',
    bgFrom: '#7C2D12',
    bgTo: '#141D2F',
  },
  petir: {
    irisTop: '#713F12',
    irisMid: '#EAB308',
    irisGlow: '#FEF9C3',
    trim: '#EAB308',
    rim: '#FEF08A',
    bgFrom: '#713F12',
    bgTo: '#0F172A',
  },
  air: {
    irisTop: '#1E1B4B',
    irisMid: '#2563EB',
    irisGlow: '#7DD3FC',
    trim: '#0284C7',
    rim: '#7DD3FC',
    bgFrom: '#0C4A6E',
    bgTo: '#0F172A',
  },
  tanah: {
    irisTop: '#78350F',
    irisMid: '#D97706',
    irisGlow: '#FDE68A',
    trim: '#B45309',
    rim: '#FCD34D',
    bgFrom: '#78350F',
    bgTo: '#141D2F',
  },
};

/** Warm Flash-Era Oriental RPG Ink Outline (Kaze-Shinobi palette) */
export const SHINOBI_INK = '#1E1614';

export function shiftHexColor(hex: string, delta: number): string {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return hex;
  const clamp = (n: number) => Math.max(0, Math.min(255, n));
  const r = clamp(parseInt(clean.slice(0, 2), 16) + delta);
  const g = clamp(parseInt(clean.slice(2, 4), 16) + delta);
  const b = clamp(parseInt(clean.slice(4, 6), 16) + delta);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

function useAutoBlink(enabled: boolean): boolean {
  const [blinking, setBlinking] = useState(false);

  useEffect(() => {
    if (!enabled) {
      setBlinking(false);
      return;
    }

    let blinkTimer = 0;
    const periodMs = 3100 + Math.floor(Math.random() * 800);
    const intervalId = window.setInterval(() => {
      setBlinking(true);
      blinkTimer = window.setTimeout(() => {
        setBlinking(false);
      }, 115);
    }, periodMs);

    return () => {
      window.clearInterval(intervalId);
      window.clearTimeout(blinkTimer);
    };
  }, [enabled]);

  return blinking;
}

export interface AnimeHeadSvgProps {
  uid: string;
  appearance: AppearanceConfig;
  element?: ElementType;
  bloodlineColor?: string;
  expression: AnimeExpression;
  scarf1Rot?: number;
  hairBackRot?: number;
  ahogeRot?: number;
  hairBackPivot?: [number, number];
  ahogePivot?: [number, number];
  detailLevel?: 'rig' | 'hd';
  disableAutoBlink?: boolean;
}

/**
 * True 3/4 Right-Facing Ninja Saga Anime Head Rig (Kaze-Shinobi Warm Ink #1E1614 + 2-Step Cel Shading).
 * - Asymmetric 3/4 silhouette: single rear ear on left, shifted nose bridge & forward chin at x=96.5
 * - Perspective eyes: full-width near eye (left) + foreshortened far eye (right)
 * - 8 Distinct Ninja Saga 3/4 Face Styles (faceStyle 0..7) + Free Eye Color
 * - 10 Distinct 3/4 Anime Hairstyles (hairStyle 0..9)
 * - 6 Face Accessories (masker, luka_mata, luka_pipi, tanda_klan, perban_hidung)
 * - 4 Headband Styles (dahi, miring, leher, tanpa)
 * - Automatic transient battle reactions (attack/cast/hit/win) preserving chosen face identity!
 */
export const AnimeHeadSvg: React.FC<AnimeHeadSvgProps> = ({
  uid,
  appearance,
  element,
  bloodlineColor,
  expression,
  scarf1Rot = 0,
  hairBackRot = 0,
  ahogeRot = 0,
  hairBackPivot = [82, 36],
  ahogePivot = [88, 14],
  detailLevel = 'rig',
  disableAutoBlink = false,
}) => {
  const { effectiveQuality, prefersReducedMotion } = useVfx();
  const canAnimateFace =
    !disableAutoBlink && effectiveQuality !== 'nonaktif' && !prefersReducedMotion;
  const isBlinking = useAutoBlink(canAnimateFace && expression !== 'terluka');

  const norm = normalizeAppearance(appearance);
  const ink = SHINOBI_INK;
  const skin = norm.skinColor;
  const skinShadow = shiftHexColor(skin, -26);
  const hair = norm.hairColor;
  const hairDark = shiftHexColor(hair, -32);
  const hairTip = shiftHexColor(hair, 24);
  const band = norm.headbandColor;
  const isFemale = norm.gender === 'wanita';
  const isHd = detailLevel === 'hd';
  const faceStyle = norm.faceStyle; // 0..7
  const hairStyle = norm.hairStyle; // 0..9
  const accessory = norm.faceAccessory;
  const headbandStyle = norm.headbandStyle;

  const elPal = element ? ANIME_ELEMENT_PALETTE[element] : null;
  const rimColor = elPal ? elPal.rim : '#FFE08A';

  // Free eye color priority: Custom Eye Color -> Bloodline -> Element -> Deep Onyx
  const customEye = norm.eyeColor?.trim();
  const irisTop = customEye
    ? shiftHexColor(customEye, -55)
    : bloodlineColor
    ? '#2A0810'
    : elPal
    ? elPal.irisTop
    : '#1E1B4B';
  const irisMid = customEye || bloodlineColor || (elPal ? elPal.irisMid : '#2563EB');
  const irisGlow = customEye
    ? shiftHexColor(customEye, 78)
    : bloodlineColor
    ? '#FCA5A5'
    : elPal
    ? elPal.irisGlow
    : '#7DD3FC';

  const irisGradId = `iris_${uid}`;
  const hairOmbreId = `hombre_${uid}`;
  const hairSheenId = `hsheen_${uid}`;
  const plateGradId = `plate_${uid}`;
  const gloomGradId = `gloom_${uid}`;
  const sweatGradId = `sweat_${uid}`;

  const [hbX, hbY] = hairBackPivot;
  const [ahX, ahY] = ahogePivot;

  // Combat reaction flags layered on top of chosen 3/4 Face Style
  const isHurt = expression === 'terluka';
  const isAngry = expression === 'marah';
  const isFocus = expression === 'fokus';
  const isShocked = expression === 'terkejut';
  const isExhausted = expression === 'lelah';
  const isWinSmirk = expression === 'senang';

  const isTremor = canAnimateFace && (isAngry || isShocked);
  const gloomOpacity =
    faceStyle === 7
      ? 0.72
      : isExhausted
      ? 0.72
      : isAngry
      ? 0.52
      : 0;
  const showSweat = isShocked || isHurt || isExhausted;

  // Face-style baseline eye height & lid droop (preserved during idle/normal)
  const styleLidOffset =
    faceStyle === 1
      ? 2.2 // Dingin Stoik (narrow sharp)
      : faceStyle === 2
      ? -0.7 // Ceria Semangat (bright wide)
      : faceStyle === 3
      ? 1.5 // Garang Liar
      : faceStyle === 5
      ? 2.5 // Senyum Licik (half-lidded)
      : faceStyle === 6
      ? 1.4 // Tatapan Tenang
      : faceStyle === 7
      ? 1.8 // Misterius Bayangan
      : 0.7; // Tajam Shonen / Anggun Kunoichi

  const reactionLidDelta = isShocked
    ? -1.6
    : isExhausted
    ? 2.2
    : isAngry
    ? 0.9
    : isFocus
    ? 0.7
    : 0;

  const lidOffsetY = isBlinking ? 10.6 : Math.max(-1.4, styleLidOffset + reactionLidDelta);

  // =========================================================================
  // 3/4 ASYMMETRIC PERSPECTIVE EYES (Near-Left Wide + Far-Right Foreshortened)
  // =========================================================================
  const render34Eye = (which: 'near' | 'far') => {
    const isNear = which === 'near';
    // Near eye (left side facing viewer) vs Far eye (right side wrapping 3/4 curve)
    const cx = isNear ? 84.4 : 103.1;
    const irisCx = isNear ? 85.4 : 103.7; // gaze locks forward right!

    // Wincing 3/4 Pain Eyes (> <)
    if (isHurt) {
      const d = isNear
        ? 'M77.5 47.4 L89.5 51.4 L78.2 55.2'
        : 'M107.4 47.6 L99.4 51.2 L106.8 54.6';
      return (
        <g key={which}>
          <path
            d={d}
            fill="none"
            stroke={ink}
            strokeWidth={isHd ? 2.5 : 2.25}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      );
    }

    const sleekFemale = isFemale || faceStyle === 4;
    const fierceShape = isAngry || faceStyle === 3 || faceStyle === 0 || isFocus;
    const wideBright = faceStyle === 2 || isShocked;

    const halfW = isNear ? (sleekFemale ? 6.9 : 6.7) : sleekFemale ? 4.4 : 4.2;
    const leftX = cx - halfW;
    const rightX = cx + halfW;

    const eyeTopY = wideBright ? 45.4 : sleekFemale ? 46.0 : 46.8;
    const eyeBotY = wideBright ? 56.0 : sleekFemale ? 55.5 : 54.4;
    const midY = (eyeTopY + eyeBotY) / 2 + 0.25;

    // Slight inward tilt toward nose bridge (x=96.5)
    const outerDrop = isNear ? (fierceShape ? 0.4 : 1.4) : fierceShape ? 0.2 : 1.1;
    const innerDrop = fierceShape ? 2.5 : 1.6;
    const topLeftY = isNear ? eyeTopY + outerDrop : eyeTopY + innerDrop;
    const topRightY = isNear ? eyeTopY + innerDrop : eyeTopY + outerDrop;

    const scleraPath = `M${leftX} ${topLeftY} Q${cx} ${eyeTopY - (wideBright ? 1.8 : 0.7)} ${rightX} ${topRightY} L${rightX - (isNear ? 0.5 : 0.3)} ${eyeBotY - 0.6} Q${cx} ${eyeBotY + (isWinSmirk ? -0.5 : 0.5)} ${leftX + (isNear ? 0.9 : 0.4)} ${eyeBotY - 0.8} Z`;

    const upperLashPath = isNear
      ? `M${leftX - (sleekFemale ? 2.1 : 1.3)} ${topLeftY - 0.5} Q${cx - 0.4} ${eyeTopY - (wideBright ? 2.5 : 1.4)} ${rightX + 0.5} ${topRightY - 0.2} L${rightX - 0.2} ${topRightY + 1.2} Q${cx} ${eyeTopY + 0.5} ${leftX + 0.5} ${topLeftY + 1.5} Z`
      : `M${leftX - 0.3} ${topLeftY - 0.1} Q${cx + 0.3} ${eyeTopY - (wideBright ? 2.2 : 1.2)} ${rightX + (sleekFemale ? 1.4 : 0.9)} ${topRightY - 0.6} L${rightX - 0.2} ${topRightY + 1.3} Q${cx} ${eyeTopY + 0.5} ${leftX + 0.2} ${topLeftY + 1.1} Z`;

    const irisRx = isNear
      ? isShocked
        ? 2.5
        : wideBright
        ? 3.7
        : 3.35
      : isShocked
      ? 1.9
      : wideBright
      ? 2.7
      : 2.45;
    const irisRy = isShocked ? 2.8 : wideBright ? 4.2 : sleekFemale ? 4.1 : 3.65;
    const pupilR = (isShocked ? 0.95 : isAngry || faceStyle === 3 ? 1.25 : 1.6) * (isNear ? 1 : 0.85);
    const irisCy = midY + (isExhausted ? 0.6 : 0.1);

    const eyeClipId = `eclip_${uid}_${which}`;
    const lidMinX = leftX - 2.5;
    const lidW = rightX - leftX + 5;
    const lidH = 12.5;

    return (
      <g key={which}>
        <defs>
          <clipPath id={eyeClipId}>
            <path d={scleraPath} />
          </clipPath>
        </defs>

        {/* Crisp White Sclera */}
        <path d={scleraPath} fill="#FFFFFF" />

        <g clipPath={`url(#${eyeClipId})`}>
          {/* Upper sclera cel shadow */}
          <rect
            x={lidMinX}
            y={eyeTopY - 3}
            width={lidW}
            height={fierceShape ? 4.4 : 3.6}
            fill="#94A3B8"
            opacity="0.34"
          />

          <g className="anime-pupil-group">
            {/* 3-Stop Glossy Iris */}
            <ellipse
              cx={irisCx}
              cy={irisCy}
              rx={irisRx}
              ry={irisRy}
              fill={`url(#${irisGradId})`}
              stroke={ink}
              strokeWidth="0.9"
            />
            {/* Lower Luminous Crescent */}
            <path
              d={`M${irisCx - irisRx * 0.65} ${irisCy + irisRy * 0.25} Q${irisCx} ${irisCy + irisRy * 0.95} ${irisCx + irisRx * 0.65} ${irisCy + irisRy * 0.25} Q${irisCx} ${irisCy + irisRy * 0.55} ${irisCx - irisRx * 0.65} ${irisCy + irisRy * 0.25} Z`}
              fill={irisGlow}
              opacity={isExhausted ? 0.35 : faceStyle === 7 || isFocus ? 0.98 : 0.84}
            />
            {/* Sharp Dark Pupil */}
            <circle cx={irisCx} cy={irisCy} r={pupilR} fill="#090D16" />

            {/* Upper Lid Iris Cast Shadow */}
            <rect
              x={irisCx - irisRx - 1}
              y={eyeTopY - 2}
              width={irisRx * 2 + 2}
              height={fierceShape ? 4.5 : 3.6}
              fill={ink}
              opacity="0.3"
            />

            {/* Primary & Secondary Specular Catchlights */}
            {!isExhausted && (
              <>
                <ellipse
                  cx={irisCx - irisRx * 0.36}
                  cy={irisCy - irisRy * 0.35}
                  rx={isNear ? (wideBright ? 1.35 : 1.1) : 0.85}
                  ry={isNear ? (wideBright ? 1.15 : 0.95) : 0.78}
                  fill="#FFFFFF"
                  opacity="0.96"
                />
                <circle
                  cx={irisCx + irisRx * 0.34}
                  cy={irisCy + irisRy * 0.4}
                  r={isNear ? 0.62 : 0.45}
                  fill="#FFFFFF"
                  opacity="0.9"
                />
              </>
            )}
          </g>

          {/* Clipped Sliding Upper Eyelid */}
          <g
            className={canAnimateFace ? 'anime-eyelid-slide' : undefined}
            style={{ transform: `translateY(${lidOffsetY}px)` }}
          >
            <rect x={lidMinX} y={eyeTopY - lidH + 0.5} width={lidW} height={lidH} fill={skin} />
            <line
              x1={lidMinX}
              y1={eyeTopY + 0.5}
              x2={lidMinX + lidW}
              y2={eyeTopY + 0.5}
              stroke={ink}
              strokeWidth={isBlinking ? 2.1 : 1.35}
            />
          </g>
        </g>

        {/* Winged Upper Eyelash */}
        <path d={upperLashPath} fill={ink} />

        {/* Delicate Outer Wing Flick for Kunoichi / Face Style 4 */}
        {sleekFemale && (
          <path
            d={
              isNear
                ? `M${leftX - 1.5} ${topLeftY + 0.2} L${leftX - 3.3} ${topLeftY - 1.1}`
                : `M${rightX + 1.0} ${topRightY + 0.1} L${rightX + 2.3} ${topRightY - 0.9}`
            }
            stroke={ink}
            strokeWidth={isHd ? 1.5 : 1.3}
            strokeLinecap="round"
          />
        )}

        {/* Double-Eyelid Crease (Futae) */}
        <path
          d={`M${leftX + 1.1} ${eyeTopY - 1.3} Q${cx} ${eyeTopY - (wideBright ? 3.1 : 2.1)} ${rightX - 1.0} ${eyeTopY + 0.4}`}
          fill="none"
          stroke={ink}
          strokeWidth="0.82"
          opacity="0.58"
          strokeLinecap="round"
        />

        {/* Lower Eyelid Accent Line */}
        <path
          d={`M${leftX + 1.3} ${eyeBotY - 0.6} Q${cx} ${eyeBotY + 0.45} ${rightX - 1.2} ${eyeBotY - 0.5}`}
          fill="none"
          stroke={ink}
          strokeWidth={isHd ? 1.1 : 0.95}
          opacity="0.72"
          strokeLinecap="round"
        />
      </g>
    );
  };

  // =========================================================================
  // 3/4 ASYMMETRIC EYEBROWS (Face Style Identity + Battle Reaction Override)
  // =========================================================================
  const render34Eyebrows = () => {
    const sw = isFemale || faceStyle === 4 ? (isHd ? 1.7 : 1.55) : isHd ? 2.35 : 2.2;

    // Transient battle overrides
    if (isAngry) {
      return (
        <g>
          <path d="M75.5 41.2 L91.8 46.8" stroke={ink} strokeWidth={sw + 0.35} strokeLinecap="round" />
          <path d="M108.5 41.8 L98.5 46.6" stroke={ink} strokeWidth={sw + 0.2} strokeLinecap="round" />
          <path d="M93.6 45.2 L94.2 47.6 M96.6 45.2 L96.2 47.5" stroke={ink} strokeWidth="0.95" opacity="0.65" />
        </g>
      );
    }
    if (isHurt || isExhausted) {
      return (
        <g>
          <path d="M76.5 45.4 Q83.5 42.6 90.8 41.4" fill="none" stroke={ink} strokeWidth={sw} strokeLinecap="round" />
          <path d="M108.2 44.8 Q103.5 42.4 98.8 41.4" fill="none" stroke={ink} strokeWidth={sw * 0.92} strokeLinecap="round" />
        </g>
      );
    }
    if (isShocked) {
      return (
        <g>
          <path d="M76.5 42.0 Q83.5 37.8 90.8 41.0" fill="none" stroke={ink} strokeWidth={sw * 0.9} strokeLinecap="round" />
          <path d="M108.0 41.8 Q103.5 38.2 98.8 41.0" fill="none" stroke={ink} strokeWidth={sw * 0.85} strokeLinecap="round" />
        </g>
      );
    }
    if (isFocus) {
      return (
        <g>
          <path d="M75.8 42.2 L91.2 45.8" stroke={ink} strokeWidth={sw + 0.15} strokeLinecap="round" />
          <path d="M108.4 42.4 L98.6 45.6" stroke={ink} strokeWidth={sw} strokeLinecap="round" />
        </g>
      );
    }

    // 8 Distinct Face Style Eyebrows in 3/4 perspective
    switch (faceStyle) {
      case 1: // Dingin Stoik (flat cool brows)
        return (
          <g>
            <path d="M76.4 43.4 L90.8 44.4" stroke={ink} strokeWidth={sw} strokeLinecap="round" />
            <path d="M108.2 43.4 L98.8 44.3" stroke={ink} strokeWidth={sw * 0.92} strokeLinecap="round" />
          </g>
        );
      case 2: // Ceria Semangat (lifted upbeat brows)
        return (
          <g>
            <path d="M76.5 42.2 Q83.6 39.4 90.8 42.0" fill="none" stroke={ink} strokeWidth={sw * 0.95} strokeLinecap="round" />
            <path d="M107.8 41.8 Q103.2 39.6 98.8 42.0" fill="none" stroke={ink} strokeWidth={sw * 0.88} strokeLinecap="round" />
          </g>
        );
      case 3: // Garang Liar (fierce steep brows)
        return (
          <g>
            <path d="M75.4 41.4 L91.6 46.4" stroke={ink} strokeWidth={sw + 0.3} strokeLinecap="round" />
            <path d="M108.5 41.8 L98.6 46.2" stroke={ink} strokeWidth={sw + 0.1} strokeLinecap="round" />
          </g>
        );
      case 4: // Anggun Kunoichi (graceful slender arch)
        return (
          <g>
            <path d="M76.8 43.2 Q84.0 40.4 90.8 42.8" fill="none" stroke={ink} strokeWidth={sw * 0.9} strokeLinecap="round" />
            <path d="M107.8 42.8 Q103.5 40.8 98.8 42.8" fill="none" stroke={ink} strokeWidth={sw * 0.85} strokeLinecap="round" />
          </g>
        );
      case 5: // Senyum Licik (asymmetric confident raised brow)
        return (
          <g>
            <path d="M76.4 43.6 Q83.5 41.8 91.0 44.4" fill="none" stroke={ink} strokeWidth={sw} strokeLinecap="round" />
            <path d="M108.2 41.2 Q103.5 39.6 98.6 43.2" fill="none" stroke={ink} strokeWidth={sw * 0.92} strokeLinecap="round" />
          </g>
        );
      case 6: // Tatapan Tenang (calm relaxed curve)
        return (
          <g>
            <path d="M76.8 43.2 Q84.0 42.0 90.6 43.2" fill="none" stroke={ink} strokeWidth={sw * 0.92} strokeLinecap="round" />
            <path d="M107.6 43.0 Q103.2 42.0 98.8 43.2" fill="none" stroke={ink} strokeWidth={sw * 0.85} strokeLinecap="round" />
          </g>
        );
      case 7: // Misterius Bayangan (sharp low shadow brow)
        return (
          <g>
            <path d="M76.0 42.8 L91.2 45.4" stroke={ink} strokeWidth={sw} strokeLinecap="round" />
            <path d="M108.4 42.8 L98.6 45.2" stroke={ink} strokeWidth={sw * 0.92} strokeLinecap="round" />
          </g>
        );
      case 0: // Tajam Shonen (classic Ninja Saga determined brow)
      default:
        return (
          <g>
            <path d="M76.0 42.2 L91.2 45.4" stroke={ink} strokeWidth={sw} strokeLinecap="round" />
            <path d="M108.3 42.4 L98.6 45.2" stroke={ink} strokeWidth={sw * 0.92} strokeLinecap="round" />
          </g>
        );
    }
  };

  // =========================================================================
  // 3/4 SHIFTED MOUTH (Centered under nose at x=95.5; hidden if wearing Mask)
  // =========================================================================
  const render34Mouth = () => {
    if (accessory === 'masker') return null;

    if (isAngry) {
      return (
        <g>
          <path
            d="M89.2 63.0 Q95.6 61.2 101.2 63.0 L100.2 67.6 Q95.4 68.8 90.2 67.4 Z"
            fill="#7F1D1D"
            stroke={ink}
            strokeWidth="1.45"
            strokeLinejoin="round"
          />
          <path d="M90.3 63.2 Q95.5 62.4 100.4 63.2 L99.9 64.8 L90.8 64.8 Z" fill="#FFFFFF" />
          <path d="M92.0 66.8 Q95.5 65.5 98.8 66.8 Q95.5 68.1 92.0 66.8 Z" fill="#FB7185" opacity="0.85" />
        </g>
      );
    }
    if (isHurt) {
      return (
        <g>
          <path
            d="M89.6 63.8 Q95.5 62.4 100.8 63.8 L100.0 66.5 Q95.4 65.8 90.4 66.5 Z"
            fill="#FFFFFF"
            stroke={ink}
            strokeWidth="1.45"
            strokeLinejoin="round"
          />
          <line x1="93.2" y1="63.3" x2="93.2" y2="66.1" stroke={ink} strokeWidth="0.85" opacity="0.58" />
          <line x1="96.2" y1="63.2" x2="96.2" y2="66.0" stroke={ink} strokeWidth="0.85" opacity="0.58" />
          <line x1="98.6" y1="63.4" x2="98.6" y2="66.0" stroke={ink} strokeWidth="0.85" opacity="0.58" />
        </g>
      );
    }
    if (isShocked) {
      return (
        <g>
          <ellipse cx="95.6" cy="64.8" rx="2.9" ry="3.4" fill="#7F1D1D" stroke={ink} strokeWidth="1.45" />
          <ellipse cx="95.6" cy="66.3" rx="1.6" ry="1.0" fill="#FB7185" opacity="0.72" />
        </g>
      );
    }
    if (isExhausted) {
      return (
        <path
          d="M91.4 65.2 Q95.6 63.0 99.6 65.2 Q95.6 66.8 91.4 65.2 Z"
          fill="#7F1D1D"
          stroke={ink}
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
      );
    }
    if (isWinSmirk) {
      return (
        <g>
          <path
            d="M89.5 64.2 Q96.0 66.5 101.6 61.6"
            fill="none"
            stroke={ink}
            strokeWidth="1.85"
            strokeLinecap="round"
          />
          <path d="M93.5 67.3 Q95.8 68.0 97.6 67.1" fill="none" stroke={ink} strokeWidth="0.85" opacity="0.4" />
        </g>
      );
    }

    // 8 Distinct Face Style Mouths in 3/4 Perspective
    switch (faceStyle) {
      case 1: // Dingin Stoik
      case 7: // Misterius Bayangan
        return (
          <g>
            <path d="M91.4 64.4 Q95.6 64.1 99.5 64.0" fill="none" stroke={ink} strokeWidth="1.65" strokeLinecap="round" />
            <path d="M93.8 66.8 Q95.6 67.2 97.4 66.7" fill="none" stroke={ink} strokeWidth="0.8" opacity="0.36" />
          </g>
        );
      case 2: // Ceria Semangat (energetic open smile)
        return (
          <g>
            <path
              d="M89.8 63.2 Q95.6 64.8 101.2 62.6 Q99.6 67.8 95.4 67.8 Q91.2 67.6 89.8 63.2 Z"
              fill="#9F1239"
              stroke={ink}
              strokeWidth="1.45"
              strokeLinejoin="round"
            />
            <path d="M90.6 63.5 Q95.6 64.5 100.4 63.2 L99.8 64.8 L91.2 64.8 Z" fill="#FFFFFF" />
          </g>
        );
      case 3: // Garang Liar (feral grinning fang)
        return (
          <g>
            <path
              d="M89.0 64.4 Q95.6 66.6 101.8 61.8"
              fill="none"
              stroke={ink}
              strokeWidth="1.9"
              strokeLinecap="round"
            />
            <polygon points="97.4,64.2 99.4,63.3 98.6,66.0" fill="#FFFFFF" stroke={ink} strokeWidth="0.9" />
          </g>
        );
      case 4: // Anggun Kunoichi (soft warm smile)
        return (
          <g>
            <path d="M91.2 63.8 Q95.8 66.0 100.2 63.2" fill="none" stroke={ink} strokeWidth="1.6" strokeLinecap="round" />
            <path d="M94.0 66.6 Q95.8 67.2 97.6 66.6" fill="none" stroke="#F43F5E" strokeWidth="1.1" opacity="0.45" strokeLinecap="round" />
          </g>
        );
      case 5: // Senyum Licik (sideways cocky smirk)
        return (
          <g>
            <path d="M89.6 64.4 Q95.8 66.0 101.8 61.5" fill="none" stroke={ink} strokeWidth="1.8" strokeLinecap="round" />
            <path d="M88.8 63.6 L90.2 64.8" stroke={ink} strokeWidth="1.1" strokeLinecap="round" opacity="0.7" />
          </g>
        );
      case 6: // Tatapan Tenang
        return (
          <path d="M91.2 64.2 Q95.6 65.2 99.8 63.8" fill="none" stroke={ink} strokeWidth="1.6" strokeLinecap="round" />
        );
      case 0: // Tajam Shonen (classic confident Ninja Saga slight smirk)
      default:
        return (
          <g>
            <path d="M90.4 64.4 Q95.8 65.2 100.8 62.9" fill="none" stroke={ink} strokeWidth="1.75" strokeLinecap="round" />
            <path d="M93.6 66.8 Q95.6 67.4 97.6 66.8" fill="none" stroke={ink} strokeWidth="0.8" opacity="0.38" />
          </g>
        );
    }
  };

  // =========================================================================
  // 6 FACE ACCESSORIES IN 3/4 PERSPECTIVE
  // =========================================================================
  const renderFaceAccessory = () => {
    switch (accessory) {
      case 'masker':
        return (
          <g>
            {/* Half-face Shinobi Cloth Mask wrapping 3/4 nose bridge & jawline */}
            <path
              d="M69.2 54.5 Q83.5 57.6 98.4 55.2 Q105.2 54.6 109.2 54.8 L106.4 64.5 L96.4 74.8 L76.2 67.2 L70.2 57.5 Z"
              fill="#1E2433"
              stroke={ink}
              strokeWidth="2.3"
              strokeLinejoin="round"
            />
            {/* 2-Step Cel Shadow on Back Half of Mask */}
            <path
              d="M69.6 55.2 Q76.5 57.0 82.0 57.4 L82.8 69.8 L76.2 67.2 L70.2 57.5 Z"
              fill="#111622"
              opacity="0.78"
            />
            {/* Crisp Cloth Nose-Bridge Highlight Fold */}
            <path
              d="M84.0 59.5 Q94.5 60.8 104.2 58.2"
              fill="none"
              stroke="#64748B"
              strokeWidth="1.25"
              opacity="0.55"
              strokeLinecap="round"
            />
            <path
              d="M86.0 64.8 Q95.2 66.2 103.0 63.4"
              fill="none"
              stroke="#090D16"
              strokeWidth="1.15"
              opacity="0.6"
              strokeLinecap="round"
            />
          </g>
        );
      case 'luka_mata':
        return (
          <g>
            <path
              d="M82.4 40.6 L85.8 60.2"
              stroke="#991B1B"
              strokeWidth="2.0"
              strokeLinecap="round"
              opacity="0.88"
            />
            <path
              d="M81.5 45.4 L85.2 44.8 M82.6 56.2 L86.4 55.6"
              stroke="#7F1D1D"
              strokeWidth="1.0"
              strokeLinecap="round"
              opacity="0.78"
            />
          </g>
        );
      case 'luka_pipi':
        return (
          <g stroke="#991B1B" strokeLinecap="round" opacity="0.86">
            <path d="M74.4 56.2 L82.8 62.6" strokeWidth="1.9" />
            <path d="M81.6 55.6 L75.4 63.0" strokeWidth="1.75" />
          </g>
        );
      case 'tanda_klan':
        return (
          <g stroke="#7C2D12" strokeWidth="1.35" strokeLinecap="round" opacity="0.78">
            {/* Near cheek clan whiskers/marks */}
            <path d="M75.0 56.6 L82.4 57.6" />
            <path d="M74.6 59.2 L82.0 60.0" />
            <path d="M75.4 61.8 L81.8 62.4" />
            {/* Far cheek foreshortened clan marks */}
            <path d="M103.2 57.4 L108.0 56.8" />
            <path d="M103.0 59.8 L107.4 59.2" />
            <path d="M102.6 62.0 L106.4 61.6" />
          </g>
        );
      case 'perban_hidung':
        return (
          <g>
            <path
              d="M88.5 55.2 L103.8 53.2 L104.5 57.4 L89.2 59.4 Z"
              fill="#F8FAFC"
              stroke={ink}
              strokeWidth="1.35"
              strokeLinejoin="round"
            />
            <rect
              x="94.4"
              y="54.2"
              width="4.4"
              height="3.8"
              rx="0.6"
              transform="rotate(-7 96.6 56.1)"
              fill="#E2E8F0"
            />
          </g>
        );
      case 'tidak_ada':
      default:
        return null;
    }
  };

  // =========================================================================
  // 10 DISTINCT 3/4 ANIME HAIRSTYLES — BACK HAIR MASS (Secondary Motion Bone)
  // =========================================================================
  const renderBackHair = () => {
    switch (hairStyle) {
      case 0: // Runcing Shonen (spiky swept back on left)
        return (
          <path
            d="M66 36 L48 44 L59 51 L48 61 L64 60 L61 70 L76 62 L106 62 L114 54 L109 38 Z"
            fill={`url(#${hairOmbreId})`}
            stroke={ink}
            strokeWidth="2.35"
            strokeLinejoin="round"
          />
        );
      case 1: // Kuncir Kuda Tinggi (high flowing ponytail trailing left)
        return (
          <g>
            <path
              d="M68 29 C46 8, 22 24, 26 65 C34 54, 41 68, 49 80 C53 60, 60 47, 71 39 Z"
              fill={`url(#${hairOmbreId})`}
              stroke={ink}
              strokeWidth="2.45"
              strokeLinejoin="round"
            />
            <path
              d="M60 26 C44 22, 34 38, 34 56"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="1.6"
              opacity="0.26"
              strokeLinecap="round"
            />
            <rect
              x="59"
              y="24"
              width="9.5"
              height="9.5"
              rx="3"
              transform="rotate(-24 64 29)"
              fill={band}
              stroke={ink}
              strokeWidth="2.1"
            />
          </g>
        );
      case 2: // Pendek Acak Liar
        return (
          <path
            d="M64 40 L52 52 L62 55 L56 66 L72 64 L107 62 L113 44 Z"
            fill={`url(#${hairOmbreId})`}
            stroke={ink}
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
        );
      case 3: // Panjang Terurai Angin (long wind-swept hair)
        return (
          <g>
            <path
              d="M62 34 C46 56, 42 84, 52 104 L65 94 L71 105 L85 97 L96 102 L105 84 L112 42 Z"
              fill={`url(#${hairOmbreId})`}
              stroke={ink}
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path d="M58 56 Q52 76 58 94 M74 68 Q72 84 74 96" fill="none" stroke={ink} strokeWidth="1.25" opacity="0.38" />
          </g>
        );
      case 4: // Poni Samping Dingin (cool layered nape)
        return (
          <path
            d="M62 36 C54 52, 54 68, 62 79 L72 70 L78 76 L104 66 L112 42 Z"
            fill={`url(#${hairOmbreId})`}
            stroke={ink}
            strokeWidth="2.35"
            strokeLinejoin="round"
          />
        );
      case 5: // Bob Tajam Kunoichi (sleek chin-length bob)
        return (
          <path
            d="M61 36 C55 52, 57 68, 68 74 L84 72 L108 66 L112 40 Z"
            fill={`url(#${hairOmbreId})`}
            stroke={ink}
            strokeWidth="2.35"
            strokeLinejoin="round"
          />
        );
      case 6: // Spiky Tinggi Petir (tall flaring spikes)
        return (
          <path
            d="M64 38 L44 36 L56 49 L45 58 L62 61 L59 71 L78 65 L108 60 L114 40 Z"
            fill={`url(#${hairOmbreId})`}
            stroke={ink}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        );
      case 7: // Belah Tengah Klasik
        return (
          <path
            d="M62 38 C56 54, 58 68, 66 76 L78 68 L106 66 L112 42 Z"
            fill={`url(#${hairOmbreId})`}
            stroke={ink}
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
        );
      case 8: // Kuncir Dua Shinobi (twin side tails)
        return (
          <g>
            {/* Rear twin tail (large, left) */}
            <path
              d="M62 34 C44 40, 34 62, 42 86 L53 77 L57 88 C62 72, 65 55, 68 42 Z"
              fill={`url(#${hairOmbreId})`}
              stroke={ink}
              strokeWidth="2.35"
              strokeLinejoin="round"
            />
            <circle cx="62" cy="37" r="4.2" fill={band} stroke={ink} strokeWidth="1.9" />
            {/* Far twin tail peeking behind right side */}
            <path
              d="M107 38 C117 46, 121 62, 114 78 L108 71 L106 78 Z"
              fill={`url(#${hairOmbreId})`}
              stroke={ink}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
          </g>
        );
      case 9: // Sapu Belakang Elit (slick swept back jounin)
        return (
          <path
            d="M64 34 L46 28 L55 40 L45 49 L60 54 L56 66 L74 63 L106 60 L112 38 Z"
            fill={`url(#${hairOmbreId})`}
            stroke={ink}
            strokeWidth="2.35"
            strokeLinejoin="round"
          />
        );
      default:
        return null;
    }
  };

  // =========================================================================
  // 10 DISTINCT 3/4 ANIME HAIRSTYLES — FRONT BANGS & CROWN
  // =========================================================================
  const renderFrontHair = () => {
    switch (hairStyle) {
      case 0: // Runcing Shonen (Classic Ninja Saga / Kaze-Shinobi spiky silhouette)
        return (
          <g>
            <path
              d="M64 41 L51 30 L62 25 L57 12 L75 18 L85 5 L94 17 L107 9 L109 22 L122 19 L115 32 L119 42 L111 45 L107 35 L102 47 L96 34 L89 49 L82 35 L75 49 L70 39 L67 59 L62 51 Z"
              fill={`url(#${hairOmbreId})`}
              stroke={ink}
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path
              d="M72 24 L80 19 L86 24 L94 18 L101 24 L109 20 L106 27 L95 24 L85 28 L76 25 Z"
              fill={`url(#${hairSheenId})`}
            />
          </g>
        );
      case 1: // Kuncir Kuda Tinggi
        return (
          <g>
            <path
              d="M63 40 C62 17, 79 12, 95 14 C109 16, 117 26, 114 42 L109 35 L105 48 L98 34 L91 48 L84 35 L76 50 L71 38 L68 62 L62 52 Z"
              fill={`url(#${hairOmbreId})`}
              stroke={ink}
              strokeWidth="2.45"
              strokeLinejoin="round"
            />
            <path
              d="M72 23 L81 19 L89 23 L98 19 L106 23 L103 27 L91 25 L77 27 Z"
              fill={`url(#${hairSheenId})`}
            />
          </g>
        );
      case 2: // Pendek Acak Liar
        return (
          <g>
            <path
              d="M63 44 L55 32 L64 25 L66 13 L80 19 L91 9 L98 20 L111 15 L112 28 L120 35 L113 46 L108 37 L103 50 L97 36 L90 52 L83 37 L76 52 L71 39 L67 58 L62 50 Z"
              fill={`url(#${hairOmbreId})`}
              stroke={ink}
              strokeWidth="2.45"
              strokeLinejoin="round"
            />
            <path
              d="M71 26 L81 21 L90 25 L99 20 L107 26 L100 29 L89 28 L77 29 Z"
              fill={`url(#${hairSheenId})`}
            />
          </g>
        );
      case 3: // Panjang Terurai Angin
        return (
          <g>
            <path
              d="M62 42 C61 17, 78 13, 93 14 C107 15, 116 23, 115 43 L113 66 L107 58 L106 40 L100 33 L92 45 L83 34 L75 42 L72 68 L64 62 Z"
              fill={`url(#${hairOmbreId})`}
              stroke={ink}
              strokeWidth="2.45"
              strokeLinejoin="round"
            />
            <path
              d="M72 23 L82 19 L92 23 L101 19 L109 24 L104 28 L91 26 L77 28 Z"
              fill={`url(#${hairSheenId})`}
            />
          </g>
        );
      case 4: // Poni Samping Dingin (dramatic angled side-sweep bangs)
        return (
          <g>
            <path
              d="M62 42 C61 16, 79 11, 96 13 C111 15, 118 25, 115 42 L110 47 L107 35 L95 54 L89 39 L80 56 L73 41 L68 65 L61 54 Z"
              fill={`url(#${hairOmbreId})`}
              stroke={ink}
              strokeWidth="2.45"
              strokeLinejoin="round"
            />
            <path
              d="M72 24 Q88 18 106 25 Q92 27 75 28 Z"
              fill={`url(#${hairSheenId})`}
            />
          </g>
        );
      case 5: // Bob Tajam Kunoichi (clean framing bob + straight-cut bangs)
        return (
          <g>
            <path
              d="M62 42 C61 17, 78 12, 93 13 C108 14, 117 24, 114 43 L111 62 L105 56 L106 41 L99 42 L95 36 L90 43 L82 43 L78 36 L74 44 L73 68 L64 63 Z"
              fill={`url(#${hairOmbreId})`}
              stroke={ink}
              strokeWidth="2.45"
              strokeLinejoin="round"
            />
            <path
              d="M71 25 L82 21 L92 25 L102 21 L109 26 L102 29 L91 28 L76 29 Z"
              fill={`url(#${hairSheenId})`}
            />
          </g>
        );
      case 6: // Spiky Tinggi Petir (tall upward lightning-crest spikes)
        return (
          <g>
            <path
              d="M63 42 L53 26 L64 20 L65 5 L79 14 L90 1 L99 14 L114 4 L112 22 L124 23 L115 36 L112 46 L106 36 L100 48 L94 35 L86 49 L79 36 L72 48 L67 56 L62 49 Z"
              fill={`url(#${hairOmbreId})`}
              stroke={ink}
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path
              d="M73 21 L82 15 L91 20 L100 15 L109 21 L103 25 L91 23 L78 25 Z"
              fill={`url(#${hairSheenId})`}
            />
          </g>
        );
      case 7: // Belah Tengah Klasik (curtain parted bangs)
        return (
          <g>
            <path
              d="M62 43 C60 18, 76 12, 92 13 C108 14, 117 24, 115 44 L111 58 L106 50 L106 38 C102 36, 98 38, 95 45 C92 38, 86 35, 79 44 L75 62 L66 64 Z"
              fill={`url(#${hairOmbreId})`}
              stroke={ink}
              strokeWidth="2.45"
              strokeLinejoin="round"
            />
            <path
              d="M72 24 Q84 19 94 24 Q102 19 109 25 L103 28 Q94 25 76 28 Z"
              fill={`url(#${hairSheenId})`}
            />
          </g>
        );
      case 8: // Kuncir Dua Shinobi
        return (
          <g>
            <path
              d="M63 41 C62 17, 78 13, 93 14 C108 15, 116 25, 114 42 L109 36 L104 47 L98 35 L91 46 L84 35 L77 48 L71 39 L69 61 L63 52 Z"
              fill={`url(#${hairOmbreId})`}
              stroke={ink}
              strokeWidth="2.45"
              strokeLinejoin="round"
            />
            <path
              d="M73 24 L83 20 L92 24 L102 20 L108 25 L102 28 L92 26 L78 28 Z"
              fill={`url(#${hairSheenId})`}
            />
          </g>
        );
      case 9: // Sapu Belakang Elit (slick swept-back jounin with stray bangs)
        return (
          <g>
            <path
              d="M63 41 L51 28 L61 20 L69 10 L86 11 C102 11, 115 19, 115 36 L112 43 L107 34 L103 44 L97 32 L85 33 L76 47 L71 38 L66 56 L61 48 Z"
              fill={`url(#${hairOmbreId})`}
              stroke={ink}
              strokeWidth="2.45"
              strokeLinejoin="round"
            />
            <path
              d="M71 20 Q88 15 107 22 L103 26 Q88 21 73 24 Z"
              fill={`url(#${hairSheenId})`}
            />
          </g>
        );
      default:
        return null;
    }
  };

  return (
    <g className={isTremor ? 'anime-tremor' : undefined}>
      <defs>
        <linearGradient id={irisGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={irisTop} />
          <stop offset="52%" stopColor={irisMid} />
          <stop offset="100%" stopColor={irisGlow} />
        </linearGradient>

        <linearGradient id={hairOmbreId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={hairDark} />
          <stop offset="58%" stopColor={hair} />
          <stop offset="100%" stopColor={hairTip} />
        </linearGradient>

        <linearGradient id={hairSheenId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.06" />
          <stop offset="34%" stopColor="#FFFFFF" stopOpacity="0.48" />
          <stop offset="68%" stopColor={rimColor} stopOpacity="0.32" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.06" />
        </linearGradient>

        <linearGradient id={plateGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F1F5F9" />
          <stop offset="50%" stopColor="#CBD5E1" />
          <stop offset="100%" stopColor="#64748B" />
        </linearGradient>

        <linearGradient id={gloomGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#140D18" stopOpacity="0.92" />
          <stop offset="55%" stopColor="#1E1B4B" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#1E1B4B" stopOpacity="0" />
        </linearGradient>

        <linearGradient id={sweatGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#E0F2FE" />
          <stop offset="55%" stopColor="#7DD3FC" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
      </defs>

      {/* Headband Flowing Cloth Tails (Dahi & Miring styles) */}
      {(headbandStyle === 'dahi' || headbandStyle === 'miring') && (
        <g transform={`rotate(${scarf1Rot * 0.72} 65 40)`}>
          <path
            d="M65 37 Q44 31 30 44 Q45 50 65 43 Z"
            fill={band}
            stroke={ink}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M65 42 Q45 51 37 64 Q52 59 67 46 Z"
            fill={shiftHexColor(band, -22)}
            stroke={ink}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M58 40 Q45 38 36 44" fill="none" stroke="#FFFFFF" strokeWidth="1" opacity="0.24" />
        </g>
      )}

      {/* Back Hair Mass (Secondary Motion Bone) */}
      <g transform={`rotate(${hairBackRot} ${hbX} ${hbY})`}>{renderBackHair()}</g>

      {/* 3/4 Neck & Chin Cast Shadow */}
      <path
        d={isFemale ? 'M81.5 65 L94.2 66 L95.5 83 L80.5 83 Z' : 'M78.5 64 L96.5 65 L98.5 82 L77.0 82 Z'}
        fill={skin}
        stroke={ink}
        strokeWidth="2.35"
      />
      <path
        d={isFemale ? 'M81.5 67 Q89 76 94.2 68 L94.8 76 Q88 80 81.2 75 Z' : 'M78.5 67 Q88 76 96.5 68 L97.2 76 Q87 80 78.0 75 Z'}
        fill={skinShadow}
        opacity="0.72"
      />

      {/* Neck Headband Protector ('leher' style) */}
      {headbandStyle === 'leher' && (
        <g>
          <path
            d="M76.5 72 Q88.5 78.5 100.5 72.5 L101.8 79.5 Q88.5 85.5 75.5 79.5 Z"
            fill={band}
            stroke={ink}
            strokeWidth="2.1"
          />
          <rect
            x="87.5"
            y="74.2"
            width="13.5"
            height="6.4"
            rx="1.5"
            transform="rotate(-5 94 77.4)"
            fill={`url(#${plateGradId})`}
            stroke={ink}
            strokeWidth="1.6"
          />
        </g>
      )}

      {/* SINGLE REAR EAR ON LEFT (Essential 3/4 Side-Facing Readability!) */}
      <g>
        <path
          d="M69.2 46.2 C63.6 45.8, 63.8 56.5, 69.8 57.6"
          fill={skin}
          stroke={ink}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path d="M66.8 49.6 Q67.8 53.0 69.4 54.0" fill="none" stroke={ink} strokeWidth="1.05" opacity="0.58" />
      </g>

      {/* ===== TRUE 3/4 RIGHT-FACING ANIME HEAD SILHOUETTE ===== */}
      <path
        d={
          isFemale
            ? 'M68.5 38 C68.5 19.5, 108.5 20.5, 108.8 38.5 L108.4 45.2 L109.6 53.4 C108.0 63.0, 102.2 70.6, 95.8 74.2 C85.5 71.8, 74.8 64.8, 70.2 54.5 Z'
            : 'M67.5 38 C67.5 19, 109.5 20, 109.5 38.5 L108.8 45.6 L110.2 53.8 L105.6 64.6 L96.4 74.8 L76.6 67.0 L69.4 54.6 Z'
        }
        fill={skin}
        stroke={ink}
        strokeWidth="2.6"
        strokeLinejoin="round"
      />

      {/* 2-Step Cel Shading: Back-Left Jaw Shadow + Under-Bangs Shadow */}
      <path
        d={
          isFemale
            ? 'M69.2 40 L70.4 54.2 C75.0 64.2, 85.2 71.2, 95.2 73.6 C84.5 68.8, 77.6 60.8, 75.5 49.5 L75.0 40 Z'
            : 'M68.2 39.5 L69.8 54.2 L76.8 66.4 L95.4 74.0 C83.8 68.0, 77.4 60.0, 75.6 49.2 L74.8 39.5 Z'
        }
        fill={skinShadow}
        opacity="0.56"
      />
      <path
        d="M69.5 39.5 Q89.5 44.5 108.6 39.5 L108.0 44.5 Q89.5 47.8 70.5 44.2 Z"
        fill={ink}
        opacity="0.12"
      />

      {/* Dramatic Forehead Shadow Band (Misterius Bayangan / Angry / Exhausted) */}
      {gloomOpacity > 0 && (
        <path
          d="M68.2 38 C68.2 22, 109.2 22, 109.2 38.5 L108.8 53.5 Q89 56.5 70.0 53.2 Z"
          fill={`url(#${gloomGradId})`}
          opacity={gloomOpacity}
        />
      )}

      {/* Subtle Forward Cheek Highlight */}
      <path
        d="M107.6 49.5 Q107.8 56.8 103.5 63.8"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="1.25"
        opacity="0.45"
        strokeLinecap="round"
      />

      {/* Cheek Blush for Kunoichi / Ceria / Anggun / Win */}
      {(isFemale || faceStyle === 2 || faceStyle === 4 || isWinSmirk) && accessory !== 'masker' && (
        <g opacity={faceStyle === 4 || isWinSmirk ? 0.34 : 0.22}>
          <ellipse cx="79.5" cy="57.6" rx="3.8" ry="1.6" fill="#FB7185" />
          <ellipse cx="104.5" cy="57.2" rx="2.6" ry="1.3" fill="#FB7185" />
        </g>
      )}

      {/* Battle Scuff Marks when Hurt */}
      {isHurt && (
        <g stroke="#991B1B" strokeWidth="1.05" strokeLinecap="round" opacity="0.82">
          <line x1="74.2" y1="57.8" x2="79.5" y2="56.4" />
          <line x1="75.2" y1="60.2" x2="80.4" y2="58.8" />
        </g>
      )}

      {/* Focus / Misterius Eye Chakra Glint */}
      {(isFocus || faceStyle === 7) && (
        <g opacity="0.46">
          <ellipse cx="85.2" cy="51.0" rx="6.2" ry="2.8" fill={irisGlow} />
          <ellipse cx="103.4" cy="50.8" rx="4.2" ry="2.4" fill={irisGlow} />
        </g>
      )}

      {/* 3/4 Perspective Eyes (Near Left + Far Right) */}
      {render34Eye('near')}
      {render34Eye('far')}

      {/* 3/4 Eyebrows */}
      {render34Eyebrows()}

      {/* 3/4 Shifted Anime Nose Profile (Angled right at x=97..99.4) */}
      {accessory !== 'masker' && (
        <g>
          <path
            d={isFemale ? 'M96.4 53.5 L98.8 57.6 L96.8 58.6' : 'M96.2 52.8 L99.4 57.8 L96.6 59.1'}
            fill="none"
            stroke={ink}
            strokeWidth={isFemale ? 1.25 : 1.45}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.78"
          />
          <polygon points="96.2,53.8 98.8,57.8 95.4,58.6" fill={skinShadow} opacity="0.65" />
        </g>
      )}

      {/* 3/4 Mouth */}
      {render34Mouth()}

      {/* 6 Face Accessories (Masker, Scars, Clan Marks, Nose Bandage) */}
      {renderFaceAccessory()}

      {/* Sweat Drop for Shocked/Pain/Exhausted */}
      {showSweat && (
        <g>
          <path
            d="M73.5 44.5 C75.7 48.2, 76.0 52.0, 73.5 52.8 C71.0 52.0, 71.3 48.2, 73.5 44.5 Z"
            fill={`url(#${sweatGradId})`}
            stroke={ink}
            strokeWidth="1.05"
          />
          <circle cx="72.9" cy="49.8" r="0.8" fill="#FFFFFF" opacity="0.95" />
        </g>
      )}

      {/* Headband ('dahi' Classic 3/4 or 'miring' Rebellious Slanted) */}
      {headbandStyle === 'dahi' && (
        <g>
          <path
            d="M65.8 34.4 Q90 29.2 110.8 34.4 L110.0 42.2 Q90 37.2 66.8 42.2 Z"
            fill={band}
            stroke={ink}
            strokeWidth="2.35"
          />
          {/* Shifted 3/4 Metallic Forehead Plate */}
          <rect
            x="84.5"
            y="32.4"
            width="21.5"
            height="8.6"
            rx="1.8"
            transform="rotate(2.5 95 36.7)"
            fill={`url(#${plateGradId})`}
            stroke={ink}
            strokeWidth="1.95"
          />
          <polygon points="88,33.4 92,33.6 89.2,40.4 85.8,40.2" fill="#FFFFFF" opacity="0.62" />
          <circle cx="87.4" cy="36.6" r="0.85" fill="#334155" />
          <circle cx="103.2" cy="37.2" r="0.85" fill="#334155" />
          <path
            d="M93.5 35.4 Q96.6 34.5 97.6 37.2 Q95.6 39.5 92.8 38.4"
            fill="none"
            stroke="#334155"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </g>
      )}

      {headbandStyle === 'miring' && (
        <g transform="rotate(8 90 38)">
          <path
            d="M65.5 34.0 Q90 29.5 111.5 34.5 L110.5 42.0 Q90 37.2 66.5 41.8 Z"
            fill={band}
            stroke={ink}
            strokeWidth="2.35"
          />
          <rect
            x="84.5"
            y="32.4"
            width="21.0"
            height="8.4"
            rx="1.8"
            fill={`url(#${plateGradId})`}
            stroke={ink}
            strokeWidth="1.95"
          />
          <path d="M91.5 36.6 L99.5 36.6" stroke="#334155" strokeWidth="1.7" strokeLinecap="round" />
        </g>
      )}

      {/* 10 Layered 3/4 Front Hairstyles */}
      {renderFrontHair()}

      {/* Wind-Reactive Ahoge Crest (skipped on sleek bob/slick back) */}
      {hairStyle !== 5 && hairStyle !== 9 && (
        <g transform={`rotate(${ahogeRot} ${ahX} ${ahY})`}>
          <path
            d={`M${ahX - 3} ${ahY + 2} Q${ahX - 8} ${ahY - 9} ${ahX + 6} ${ahY - 12} Q${ahX} ${ahY - 4} ${ahX + 3} ${ahY + 2} Z`}
            fill={`url(#${hairOmbreId})`}
            stroke={ink}
            strokeWidth="1.95"
            strokeLinejoin="round"
          />
        </g>
      )}
    </g>
  );
};

export interface ModularAnimeFaceSvgProps {
  uid: string;
  appearance: AppearanceConfig;
  element?: ElementType;
  bloodlineColor?: string;
  expression: AnimeExpression;
  size?: number;
  disableAutoBlink?: boolean;
  svgRef?: React.Ref<SVGSVGElement>;
  className?: string;
}

/**
 * Standalone 256x256 Transparent 3/4 Ninja Saga Head & Collar SVG (for Studio & PNG Sprite Sheet Export).
 */
export const ModularAnimeFaceSvg: React.FC<ModularAnimeFaceSvgProps> = ({
  uid,
  appearance,
  element = 'air',
  bloodlineColor,
  expression,
  size = 256,
  disableAutoBlink = false,
  svgRef,
  className = '',
}) => {
  const norm = normalizeAppearance(appearance);
  const pal = ANIME_ELEMENT_PALETTE[element];
  const isFemale = norm.gender === 'wanita';
  const ink = SHINOBI_INK;

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 256 256"
      width={size}
      height={size}
      className={className}
      style={{ overflow: 'visible' }}
    >
      {/* 3/4 Angled Shinobi Shoulders & Collar */}
      <g>
        <path
          d={
            isFemale
              ? 'M62 206 C72 190, 98 184, 126 184 C154 184, 178 191, 186 208 L194 252 L54 252 Z'
              : 'M48 208 C62 188, 94 182, 128 182 C160 182, 186 190, 198 208 L208 252 L40 252 Z'
          }
          fill={norm.outfitPrimaryColor}
          stroke={ink}
          strokeWidth="3.8"
          strokeLinejoin="round"
        />
        <path
          d={
            isFemale
              ? 'M82 188 Q128 208 168 188 L174 212 Q128 232 76 212 Z'
              : 'M74 186 Q128 208 174 186 L180 212 Q128 234 68 212 Z'
          }
          fill={norm.outfitAccentColor || pal.trim}
          stroke={ink}
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <rect
          x="122"
          y="202"
          width="20"
          height="14"
          rx="3"
          fill="#D9A74A"
          stroke={ink}
          strokeWidth="2.4"
        />
      </g>

      {/* Scaled High-Detail 3/4 Ninja Saga Head Centered Inside 256x256 */}
      <g transform="translate(128, 184) scale(2.35) translate(-90, -76)">
        <AnimeHeadSvg
          uid={uid}
          appearance={norm}
          element={element}
          bloodlineColor={bloodlineColor}
          expression={expression}
          detailLevel="hd"
          disableAutoBlink={disableAutoBlink}
        />
      </g>
    </svg>
  );
};

/**
 * Serializes 7 SVG nodes into a single transparent 1792x256 PNG data URL.
 */
export async function composeModularSpriteSheetPng(
  svgNodes: (SVGSVGElement | null)[]
): Promise<{ dataUrl: string; width: number; height: number } | null> {
  const validCount = svgNodes.filter(Boolean).length;
  if (validCount < 7) return null;

  const frameSize = 256;
  const canvas = document.createElement('canvas');
  canvas.width = frameSize * 7;
  canvas.height = frameSize;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const serializer = new XMLSerializer();

  const drawFrame = (svgEl: SVGSVGElement, index: number) =>
    new Promise<void>((resolve) => {
      const clone = svgEl.cloneNode(true) as SVGSVGElement;
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      clone.setAttribute('width', String(frameSize));
      clone.setAttribute('height', String(frameSize));
      const markup = serializer.serializeToString(clone);
      const blob = new Blob([markup], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, index * frameSize, 0, frameSize, frameSize);
        URL.revokeObjectURL(url);
        resolve();
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve();
      };
      img.src = url;
    });

  for (let i = 0; i < 7; i++) {
    const node = svgNodes[i];
    if (node) {
      await drawFrame(node, i);
    }
  }

  return {
    dataUrl: canvas.toDataURL('image/png'),
    width: canvas.width,
    height: canvas.height,
  };
}
