import React, { useId, useState } from 'react';
import type { AppearanceConfig, ElementType } from '../../game/types';
import { useVfx } from '../vfx/VfxContext';
import {
  ANIME_ELEMENT_PALETTE,
  AnimeHeadSvg,
  SHINOBI_INK,
  type AnimeExpression,
} from './animeFaceSystem';
import { normalizeAppearance } from '../../game/customization';
import {
  ANIME_HD_ASSETS,
  ELEMENT_HD_GRADE,
  EXPRESSION_MOOD_CONFIG,
} from './animeHdAssets';

export interface ShinobiBustPortraitProps {
  appearance: AppearanceConfig;
  element?: ElementType;
  outfitPrimary?: string;
  outfitAccent?: string;
  bloodlineColor?: string;
  expression?: AnimeExpression;
  facing?: 'right' | 'left';
  size?: number;
  /** Hides the framed elemental backdrop (ideal inside Jutsu Cut-In strip or custom containers) */
  transparentBg?: boolean;
  /** Enables gentle anime breathing / wind sway when VFX is active */
  animated?: boolean;
  /** Forces the SVG Vector Bust-Up even when global visual mode is Studio Anime HD */
  forceVector?: boolean;
  className?: string;
}

/**
 * High-Detail Studio Anime HD & Vector Shonen Bust-Up Portrait Renderer.
 * Defaults to Studio Anime HD artwork with 7 Story visual-novel expression moods
 * (camera framing, lighting temperature, graphic-ink manga overlays) and falls back
 * seamlessly to the live Vector SVG Bust-Up if Rig Vektor mode is chosen or on image error.
 */
export const ShinobiBustPortrait: React.FC<ShinobiBustPortraitProps> = ({
  appearance,
  element = 'angin',
  outfitPrimary,
  outfitAccent,
  bloodlineColor,
  expression = 'serius',
  facing = 'right',
  size = 220,
  transparentBg = false,
  animated = true,
  forceVector = false,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const { effectiveQuality, prefersReducedMotion, characterVisualMode } = useVfx();
  const [hdLoadFailed, setHdLoadFailed] = useState(false);

  const normalizedApp = normalizeAppearance(appearance);
  const ink = SHINOBI_INK;
  const skin = normalizedApp.skinColor;
  const isFemale = normalizedApp.gender === 'wanita';
  const pal = ANIME_ELEMENT_PALETTE[element];
  const resolvedPrimary = outfitPrimary ?? normalizedApp.outfitPrimaryColor;
  const scarfColor = outfitAccent || normalizedApp.outfitAccentColor || pal.trim;
  const rimColor = pal.rim;
  const allowAnim = animated && effectiveQuality !== 'nonaktif' && !prefersReducedMotion;

  const heightPx = Math.round(size * 1.06);
  const useStudioHd = characterVisualMode === 'anime_hd' && !forceVector && !hdLoadFailed;

  if (useStudioHd) {
    const hdAsset = ANIME_HD_ASSETS[isFemale ? 'wanita' : 'pria'];
    const hdGrade = ELEMENT_HD_GRADE[element];
    const mood = EXPRESSION_MOOD_CONFIG[expression];
    const flip = facing === 'left' ? -1 : 1;

    return (
      <div
        className={`relative inline-flex items-center justify-center overflow-hidden select-none bg-[#0B1120] ${className}`}
        style={{
          width: size,
          height: heightPx,
          boxShadow: transparentBg ? undefined : `inset 0 0 0 2px ${hdGrade.borderAccent}`,
        }}
      >
        {/* Studio Anime HD Bust-Up Artwork with Mood Camera & Lighting */}
        <img
          src={hdAsset.bust}
          alt={`${hdAsset.label} — Ekspresi ${mood.label}`}
          referrerPolicy="no-referrer"
          onError={() => setHdLoadFailed(true)}
          className={`h-full w-full object-cover object-top transition-transform duration-200 ${
            allowAnim ? 'anim-idle' : ''
          }`}
          style={{
            filter: mood.filter,
            transform: `scaleX(${flip}) scale(${mood.scale}) translateY(${mood.translateY}px) rotate(${mood.tiltDeg}deg)`,
          }}
        />

        {/* Elemental Rim Wash & Mood Lighting Tint */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(circle at ${
              facing === 'left' ? '82%' : '18%'
            } 22%, ${hdGrade.chakraWash} 0%, transparent 58%), radial-gradient(circle at 50% 50%, transparent 45%, rgba(7,11,20,${mood.vignetteOpacity}) 100%)`,
          }}
        />
        {mood.tintColor !== 'transparent' && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ backgroundColor: mood.tintColor, mixBlendMode: 'multiply' }}
          />
        )}

        {/* Bloodline Eye/Aura Accent Ring */}
        {bloodlineColor && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-1 rounded-lg border opacity-55"
            style={{
              borderColor: bloodlineColor,
              boxShadow: `inset 0 0 14px ${bloodlineColor}`,
            }}
          />
        )}

        {/* Graphic-Ink Manga Expression FX Overlay (7 Distinct Story Moods) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 220 234"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          {mood.fxKind === 'serious' && (
            <g opacity="0.45">
              <rect x="0" y="0" width="220" height="32" fill="#0B1120" opacity="0.55" />
              <line x1="0" y1="32" x2="220" y2="32" stroke={hdGrade.rimColor} strokeWidth="1.5" />
            </g>
          )}

          {mood.fxKind === 'rage' && (
            <g>
              <g stroke="#F87171" strokeWidth="2.4" opacity="0.72">
                <line x1="0" y1="16" x2="54" y2="54" />
                <line x1="220" y1="16" x2="166" y2="54" />
                <line x1="0" y1="118" x2="42" y2="112" />
                <line x1="220" y1="118" x2="178" y2="112" />
                <line x1="12" y1="216" x2="64" y2="178" />
                <line x1="208" y1="216" x2="156" y2="178" />
              </g>
              {/* Classic Shonen Anger Vein Emblem */}
              <g transform="translate(174, 28)" stroke="#EF4444" strokeWidth="3.2" fill="none" strokeLinecap="round">
                <path d="M0 10 Q8 8 10 0" />
                <path d="M22 10 Q14 8 12 0" />
                <path d="M0 14 Q8 16 10 24" />
                <path d="M22 14 Q14 16 12 24" />
              </g>
            </g>
          )}

          {mood.fxKind === 'focus' && (
            <g>
              <g stroke={hdGrade.rimColor} strokeWidth="2" opacity="0.78">
                <line x1="0" y1="28" x2="48" y2="58" />
                <line x1="220" y1="28" x2="172" y2="58" />
                <line x1="0" y1="192" x2="46" y2="164" />
                <line x1="220" y1="192" x2="174" y2="164" />
              </g>
              <circle
                cx="110"
                cy="98"
                r="82"
                fill="none"
                stroke={hdGrade.rimColor}
                strokeWidth="1.8"
                strokeDasharray="16 10"
                opacity="0.52"
              />
            </g>
          )}

          {mood.fxKind === 'shock' && (
            <g>
              <g stroke="#FFFFFF" strokeWidth="2.8" opacity="0.88" strokeLinecap="round">
                <line x1="20" y1="16" x2="46" y2="44" />
                <line x1="200" y1="16" x2="174" y2="44" />
                <line x1="10" y1="74" x2="38" y2="82" />
                <line x1="210" y1="74" x2="182" y2="82" />
              </g>
              {/* Crisp Anime Sweat Drop */}
              <path
                d="M180 48 C186 60, 190 68, 180 74 C170 68, 174 60, 180 48 Z"
                fill="#7DD3FC"
                stroke="#0B1120"
                strokeWidth="2.2"
              />
              <circle cx="178" cy="64" r="2" fill="#FFFFFF" />
            </g>
          )}

          {mood.fxKind === 'hurt' && (
            <g>
              <path d="M22 44 L54 68 M28 56 L48 70" stroke="#EF4444" strokeWidth="3.2" strokeLinecap="round" opacity="0.82" />
              <path d="M164 152 L198 184 M172 146 L194 166" stroke="#DC2626" strokeWidth="3" strokeLinecap="round" opacity="0.72" />
              <rect x="0" y="0" width="220" height="234" fill="none" stroke="#991B1B" strokeWidth="6" opacity="0.55" />
            </g>
          )}

          {mood.fxKind === 'happy' && (
            <g fill="#FDE047" stroke="#0B1120" strokeWidth="1.2">
              <path d="M36 30 L40 42 L52 46 L40 50 L36 62 L32 50 L20 46 L32 42 Z" opacity="0.92" />
              <path d="M184 44 L187 52 L195 55 L187 58 L184 66 L181 58 L173 55 L181 52 Z" opacity="0.88" />
              <path d="M174 172 L176 178 L182 180 L176 182 L174 188 L172 182 L166 180 L172 178 Z" opacity="0.75" />
            </g>
          )}
        </svg>
      </div>
    );
  }

  return (
    <div
      className={`relative inline-flex items-center justify-center overflow-hidden select-none ${className}`}
      style={{ width: size, height: heightPx }}
    >
      <svg
        viewBox="0 0 220 234"
        width={size}
        height={Math.round(size * 1.06)}
        style={{ transform: facing === 'left' ? 'scaleX(-1)' : undefined }}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`bustbg_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={pal.bgFrom} />
            <stop offset="55%" stopColor="#141D2F" />
            <stop offset="100%" stopColor={pal.bgTo} />
          </linearGradient>
          <radialGradient id={`bustaura_${uid}`} cx="50%" cy="46%" r="52%">
            <stop offset="0%" stopColor={rimColor} stopOpacity="0.42" />
            <stop offset="65%" stopColor={scarfColor} stopOpacity="0.14" />
            <stop offset="100%" stopColor={scarfColor} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Stylized Shonen Action Backdrop */}
        {!transparentBg && (
          <g>
            <rect x="0" y="0" width="220" height="234" fill={`url(#bustbg_${uid})`} />
            {/* Diagonal anime action speed-stripes */}
            <polygon points="0,190 220,90 220,118 0,218" fill={rimColor} opacity="0.12" />
            <polygon points="0,60 220,-10 220,8 0,78" fill="#FFFFFF" opacity="0.06" />
            <circle cx="110" cy="108" r="96" fill={`url(#bustaura_${uid})`} />
            {/* Focus / Angry intensity lines */}
            {(expression === 'fokus' || expression === 'marah') && (
              <g stroke={rimColor} strokeWidth="1.6" opacity="0.32">
                <line x1="8" y1="24" x2="54" y2="52" />
                <line x1="212" y1="24" x2="166" y2="52" />
                <line x1="6" y1="120" x2="46" y2="112" />
                <line x1="214" y1="120" x2="174" y2="112" />
              </g>
            )}
          </g>
        )}

        {/* Character Bust-Up Group (Scaled cleanly around center x=110) */}
        <g className={allowAnim ? 'anim-idle' : undefined}>
          {/* Flowing Scarf Tail behind Left Shoulder */}
          <path
            d="M84 156 C46 154, 18 176, 8 214 L38 206 L34 226 C60 208, 76 188, 92 170 Z"
            fill={scarfColor}
            stroke={ink}
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <path
            d="M28 192 Q54 176 78 168"
            fill="none"
            stroke="#FDE047"
            strokeWidth="1.8"
            opacity="0.72"
            strokeLinecap="round"
          />

          {/* Shoulders, Collarbones & Layered Shonen Tunic */}
          {isFemale ? (
            <g>
              {/* Female Slender Bare Shoulders & Graceful Arms */}
              <path
                d="M54 172 C58 158, 76 152, 92 150 L128 150 C144 152, 162 158, 166 172 L176 234 L44 234 Z"
                fill={skin}
                stroke={ink}
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
              {/* Delicate Collarbone Hints */}
              <path d="M88 160 Q98 164 105 161" fill="none" stroke={ink} strokeWidth="1.3" opacity="0.45" />
              <path d="M132 160 Q122 164 115 161" fill="none" stroke={ink} strokeWidth="1.3" opacity="0.45" />
              {/* Contoured Sleeveless Kunoichi Tunic */}
              <path
                d="M68 154 L152 154 L158 234 L62 234 Z"
                fill={resolvedPrimary}
                stroke={ink}
                strokeWidth="3.4"
                strokeLinejoin="round"
              />
              {/* 2-tone cel shadow */}
              <path d="M126 155 L151 155 L156 234 L120 234 Z" fill="#070B14" opacity="0.28" />
              {/* Mesh V-Neckline */}
              <path d="M85 154 L110 198 L135 154 Z" fill="#1E293B" stroke={ink} strokeWidth="2.4" />
              <path d="M92 166 L128 166 M98 178 L122 178" stroke="#475569" strokeWidth="1.2" opacity="0.65" />
              {/* Kunoichi Sculpted Elemental Shoulder Pauldrons */}
              <path d="M58 160 Q72 146 86 158 L75 182 Q55 178 58 160 Z" fill={scarfColor} stroke={ink} strokeWidth="3" />
              <path d="M162 160 Q148 146 134 158 L145 182 Q165 178 162 160 Z" fill={scarfColor} stroke={ink} strokeWidth="3" />
              {/* Left Rim Light */}
              <path d="M62 162 Q64 188 64 230" fill="none" stroke={rimColor} strokeWidth="2.4" opacity="0.7" />
            </g>
          ) : (
            <g>
              {/* Male Broad Athletic Trapezius & Muscular Shoulders */}
              <path
                d="M36 174 C44 156, 68 148, 88 146 L132 146 C152 148, 176 156, 184 174 L196 234 L24 234 Z"
                fill={skin}
                stroke={ink}
                strokeWidth="3.4"
                strokeLinejoin="round"
              />
              {/* Muscular Deltoid Shadow Lines */}
              <path d="M46 184 Q56 174 62 192" fill="none" stroke={ink} strokeWidth="1.6" opacity="0.32" />
              <path d="M174 184 Q164 174 158 192" fill="none" stroke={ink} strokeWidth="1.6" opacity="0.32" />
              {/* Sleeveless V-Taper Navy Shinobi Tunic */}
              <path
                d="M54 150 L166 150 L160 234 L60 234 Z"
                fill={resolvedPrimary}
                stroke={ink}
                strokeWidth="3.6"
                strokeLinejoin="round"
              />
              {/* 2-Tone Cel Shadow Plane */}
              <path d="M128 152 L164 152 L158 234 L120 234 Z" fill="#070B14" opacity="0.28" />
              {/* Tunic Wrap Lapel & Cross Chest Leather Straps */}
              <path d="M78 150 L110 212 L142 150" fill="none" stroke={ink} strokeWidth="3.2" />
              <line x1="60" y1="162" x2="156" y2="230" stroke="#5C4433" strokeWidth="8.5" strokeLinecap="round" />
              <line x1="160" y1="162" x2="64" y2="230" stroke="#473427" strokeWidth="8.5" strokeLinecap="round" />
              <circle cx="110" cy="196" r="6.5" fill="#CBD5E1" stroke={ink} strokeWidth="2.4" />
              {/* Broad Elemental Shoulder Pauldrons */}
              <path d="M44 158 Q64 142 84 158 L68 188 Q44 182 44 158 Z" fill={scarfColor} stroke={ink} strokeWidth="3.2" />
              <path d="M176 158 Q156 142 136 158 L152 188 Q176 182 176 158 Z" fill={scarfColor} stroke={ink} strokeWidth="3.2" />
              {/* Elemental Rim Light */}
              <path d="M48 160 L58 230" fill="none" stroke={rimColor} strokeWidth="2.6" opacity="0.72" />
            </g>
          )}

          {/* Layered High-Detail Neck Scarf Collar */}
          <path
            d={
              isFemale
                ? 'M78 148 Q110 165 142 148 L146 168 Q110 185 74 168 Z'
                : 'M72 146 Q110 165 148 146 L154 168 Q110 187 66 168 Z'
            }
            fill={scarfColor}
            stroke={ink}
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <path
            d="M78 159 Q110 174 142 159"
            fill="none"
            stroke="#0B1120"
            strokeWidth="1.8"
            opacity="0.35"
          />
          <rect
            x="102"
            y="160"
            width="16"
            height="13"
            rx="2.5"
            fill="#FACC15"
            stroke={ink}
            strokeWidth="2.2"
          />

          {/* High-Detail Shonen Head Scaled 1.95x Centered Perfectly on Collar */}
          <g transform="translate(110, 152) scale(1.92) translate(-90, -76)">
            <AnimeHeadSvg
              uid={`bust_${uid}`}
              appearance={appearance}
              element={element}
              bloodlineColor={bloodlineColor}
              expression={expression}
              detailLevel="hd"
              disableAutoBlink={!animated}
            />
          </g>
        </g>

        {/* Subtle Inner Frame Accent when using background */}
        {!transparentBg && (
          <rect
            x="2"
            y="2"
            width="216"
            height="230"
            fill="none"
            stroke={rimColor}
            strokeWidth="2"
            opacity="0.35"
          />
        )}
      </svg>
    </div>
  );
};
