import React, { useEffect, useId, useRef, useState } from 'react';
import type { AppearanceConfig, ElementType } from '../../game/types';
import { useVfx } from '../vfx/VfxContext';
import {
  ANIME_ELEMENT_PALETTE,
  AnimeHeadSvg,
  SHINOBI_INK,
  type AnimeExpression,
} from './animeFaceSystem';
import { normalizeAppearance } from '../../game/customization';
import { sampleTravelingWindChannels, type TravelingWindChannels } from './shinobiRigEngine';
import {
  DEFAULT_EYE_DYNAMICS_2D,
  evaluateEyeDynamics2D,
  type EyeDynamics2DState,
} from '../../game/eyeDynamics2D';
import type { StudioLightAngle } from '../../game/shinobi3dTypes';
import { ShinobiSprite } from './ShinobiSprite';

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
  /** Enables gentle anime breathing / wind sway & 30 FPS eye dynamics when VFX is active */
  animated?: boolean;
  /** Optional key light direction for bust cel-shading & corneal shine */
  studioLightAngle?: StudioLightAngle;
  /** @deprecated Vector Rig 3/4 is always rendered */
  forceVector?: boolean;
  className?: string;
}

const ZERO_WIND: TravelingWindChannels = {
  skirtOffset: 0,
  scarf1Offset: 0,
  scarf2Offset: 0,
  scarf3Offset: 0,
  hairBackOffset: 0,
  hairMidOffset: 0,
  hairTipOffset: 0,
  hairBangsOffset: 0,
  ahogeOffset: 0,
};

/**
 * Crisp 3/4 Cel-Shaded Vector Bust-Up Portrait Renderer.
 * Renders the live modular 7-expression AnimeHeadSvg with gentle ambient
 * traveling-wave wind physics on hair, bangs, ahoge, collar scarf, and 30 FPS living eyes.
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
  studioLightAngle = 'kanan',
  forceVector,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pointerTargetRef = useRef({ x: 0, y: 0, active: false });
  const pointerSmoothRef = useRef({ x: 0, y: 0, weight: 0 });
  const { effectiveQuality, prefersReducedMotion, hideHeadgear } = useVfx();

  const normalizedApp = normalizeAppearance(appearance);
  const ink = SHINOBI_INK;
  const skin = normalizedApp.skinColor;
  const isFemale = normalizedApp.gender === 'wanita';
  const pal = ANIME_ELEMENT_PALETTE[element];
  const resolvedPrimary = outfitPrimary ?? normalizedApp.outfitPrimaryColor;
  const scarfColor = outfitAccent || normalizedApp.outfitAccentColor || pal.trim;
  const rimColor = pal.rim;
  const allowAnim = animated && effectiveQuality !== 'nonaktif' && !prefersReducedMotion;
  const isHighEnergy = expression === 'marah' || expression === 'fokus';

  const [wind, setWind] = useState<TravelingWindChannels>(ZERO_WIND);
  const [eyeDynamics, setEyeDynamics] = useState<EyeDynamics2DState>(DEFAULT_EYE_DYNAMICS_2D);

  useEffect(() => {
    if (!allowAnim) {
      setWind(ZERO_WIND);
      setEyeDynamics(
        evaluateEyeDynamics2D({
          timeSec: 0,
          stateTimeSec: 0,
          animState: isHighEnergy ? 'cast' : 'idle',
          expression,
          headRotDeg: 0,
          studioLightAngle,
          isStatic: true,
        })
      );
      return;
    }
    let rafId = 0;
    let lastEmit = 0;
    const startMs = performance.now();

    const tick = (now: number) => {
      if (now - lastEmit >= 33) {
        lastEmit = now;
        const tSec = (now - startMs) / 1000;
        const sampled = sampleTravelingWindChannels(
          tSec,
          isHighEnergy ? 'cast' : 'idle',
          0,
          0,
          false
        );
        // Scale subtly so portrait framing feels crisp and organic
        const k = isHighEnergy ? 0.72 : 0.62;
        setWind({
          skirtOffset: sampled.skirtOffset * k,
          scarf1Offset: sampled.scarf1Offset * k,
          scarf2Offset: sampled.scarf2Offset * k,
          scarf3Offset: sampled.scarf3Offset * k,
          hairBackOffset: sampled.hairBackOffset * k,
          hairMidOffset: sampled.hairMidOffset * k,
          hairTipOffset: sampled.hairTipOffset * k,
          hairBangsOffset: sampled.hairBangsOffset * k,
          ahogeOffset: sampled.ahogeOffset * k,
        });

        const sp = pointerSmoothRef.current;
        const tp = pointerTargetRef.current;
        const tw = tp.active ? 0.85 : 0;
        sp.x += (tp.x - sp.x) * 0.22;
        sp.y += (tp.y - sp.y) * 0.22;
        sp.weight += (tw - sp.weight) * 0.18;

        setEyeDynamics(
          evaluateEyeDynamics2D({
            timeSec: tSec,
            stateTimeSec: tSec,
            animState: isHighEnergy ? 'cast' : 'stand',
            expression,
            headRotDeg: Math.sin(tSec * 1.1) * 1.4,
            studioLightAngle,
            pointerGazeX: sp.x,
            pointerGazeY: sp.y,
            pointerWeight: sp.weight,
            isStatic: false,
          })
        );
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [allowAnim, isHighEnergy, expression, studioLightAngle]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!allowAnim || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const rawX = ((e.clientX - rect.left) / rect.width - 0.5) * 2.2;
    const rawY = ((e.clientY - rect.top) / rect.height - 0.44) * 2.2;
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

  const heightPx = Math.round(size * 1.06);

  // Authentic Ninja Saga 6.2H Bust-Up Renderer (hair + original face + costume collar/shoulders)
  if (!forceVector) {
    return (
      <div
        ref={containerRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className={`relative inline-flex items-center justify-center overflow-hidden select-none ${className}`}
        style={{
          width: size,
          height: heightPx,
          background: transparentBg
            ? 'transparent'
            : `radial-gradient(circle at 50% 42%, #F6E5BE 0%, #D9B681 56%, #9E7344 100%)`,
        }}
      >
        {!transparentBg && (
          <svg
            viewBox="0 0 220 234"
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            <defs>
              <radialGradient id={`ns_bust_glow_${uid}`} cx="50%" cy="44%" r="54%">
                <stop offset="0%" stopColor={rimColor} stopOpacity="0.28" />
                <stop offset="68%" stopColor={scarfColor} stopOpacity="0.08" />
                <stop offset="100%" stopColor="#2A170B" stopOpacity="0.34" />
              </radialGradient>
            </defs>
            <rect x="0" y="0" width="220" height="234" fill={`url(#ns_bust_glow_${uid})`} />
            <polygon points="0,196 220,104 220,126 0,218" fill="#FFF7DF" opacity="0.14" />
            {isHighEnergy && (
              <g stroke={rimColor} strokeWidth="1.8" opacity="0.45">
                <line x1="8" y1="22" x2="52" y2="48" />
                <line x1="212" y1="22" x2="168" y2="48" />
                <line x1="8" y1="126" x2="46" y2="118" />
                <line x1="212" y1="126" x2="174" y2="118" />
              </g>
            )}
            <rect
              x="3"
              y="3"
              width="214"
              height="228"
              rx="6"
              fill="none"
              stroke="#6B4426"
              strokeWidth="2.5"
              opacity="0.65"
            />
          </svg>
        )}

        <div className="relative z-10 flex items-center justify-center translate-y-[4%]">
          <ShinobiSprite
            appearance={normalizedApp}
            element={element}
            outfitPrimary={resolvedPrimary}
            outfitAccent={scarfColor}
            bloodlineColor={bloodlineColor}
            expression={expression}
            facing={facing}
            animState={isHighEnergy ? 'cast' : 'idle'}
            portraitOnly
            staticPreview={!allowAnim}
            studioLightAngle={studioLightAngle}
            size={Math.round(size * 1.12)}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative inline-flex items-center justify-center overflow-hidden select-none ${className}`}
      style={{ width: size, height: heightPx }}
    >
      <svg
        viewBox="0 0 220 234"
        width={size}
        height={heightPx}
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
            {isHighEnergy && (
              <g stroke={rimColor} strokeWidth="1.6" opacity="0.34">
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
          {/* Flowing Scarf Tail behind Left Shoulder with Traveling-Wave Breeze */}
          <g transform={`rotate(${(wind.scarf1Offset * 0.72).toFixed(2)} 86 160)`}>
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
          </g>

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

          {/* High-Detail 3/4 Shonen Head Scaled 1.92x Centered Perfectly on Collar */}
          <g transform="translate(110, 152) scale(1.92) translate(-90, -76)">
            <AnimeHeadSvg
              uid={`bust_${uid}`}
              appearance={appearance}
              element={element}
              bloodlineColor={bloodlineColor}
              expression={expression}
              scarf1Rot={wind.scarf1Offset}
              hairBackRot={wind.hairBackOffset}
              hairMidRot={wind.hairMidOffset}
              hairTipRot={wind.hairTipOffset}
              hairBangsRot={wind.hairBangsOffset}
              ahogeRot={wind.ahogeOffset}
              detailLevel="hd"
              disableAutoBlink={!animated}
              hideHeadgear={hideHeadgear}
              eyeDynamics={eyeDynamics}
              studioLightAngle={studioLightAngle}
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
