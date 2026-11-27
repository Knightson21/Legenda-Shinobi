import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { AppearanceConfig, ElementType } from '../../game/types';
import { ANIME_ELEMENT_PALETTE, type AnimeExpression } from '../sprites/animeFaceSystem';
import { ANIME_HD_ASSETS, ELEMENT_HD_GRADE } from '../sprites/animeHdAssets';
import { ShinobiBustPortrait } from '../sprites/ShinobiBustPortrait';
import { useVfx } from '../vfx/VfxContext';

export interface JutsuCutInPayload {
  id: string;
  casterName: string;
  jutsuName: string;
  subtitle?: string;
  element: ElementType;
  side: 'pemain' | 'musuh';
  appearance: AppearanceConfig;
  outfitPrimary?: string;
  outfitAccent?: string;
  bloodlineColor?: string;
  expression?: AnimeExpression;
}

interface JutsuCutInOverlayProps {
  cutIn: JutsuCutInPayload | null;
}

/**
 * Dramatic 16:9 Sakuga Battle Jutsu Cut-In Banner.
 * In Studio Anime HD mode, unleashes the full-bleed 16:9 horizontal Cut-In
 * illustration inside a slanted graphic-ink slash strip with elemental lighting
 * wash and speed lines. In Rig Vektor mode (or on image fallback), renders the
 * live vector Bust-Up portrait. Compositor-only, pointer-events: none.
 */
export const JutsuCutInOverlay: React.FC<JutsuCutInOverlayProps> = ({ cutIn }) => {
  const { effectiveQuality, prefersReducedMotion, characterVisualMode } = useVfx();
  const [cutInImgFailed, setCutInImgFailed] = useState(false);

  if (effectiveQuality === 'nonaktif' || prefersReducedMotion) {
    return null;
  }

  const fromLeft = cutIn?.side !== 'musuh';
  const pal = cutIn ? ANIME_ELEMENT_PALETTE[cutIn.element] : ANIME_ELEMENT_PALETTE.angin;
  const hdGrade = cutIn ? ELEMENT_HD_GRADE[cutIn.element] : ELEMENT_HD_GRADE.angin;
  const genderKey = cutIn?.appearance.gender === 'wanita' ? 'wanita' : 'pria';
  const use16x9Hd = characterVisualMode === 'anime_hd' && !cutInImgFailed;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center overflow-hidden"
    >
      <AnimatePresence mode="wait">
        {cutIn && (
          <motion.div
            key={cutIn.id}
            initial={{ opacity: 0, x: fromLeft ? -150 : 150, scaleY: 0.7 }}
            animate={{ opacity: 1, x: 0, scaleY: 1 }}
            exit={{ opacity: 0, x: fromLeft ? 130 : -130, scaleY: 0.76 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-[108%] -rotate-2 overflow-hidden border-y-4 border-[#0B1120] shadow-[0_16px_38px_rgba(7,11,20,0.82)]"
            style={{
              background: `linear-gradient(105deg, ${pal.bgTo} 0%, ${pal.bgFrom} 48%, #0B1120 100%)`,
            }}
          >
            {/* Full-Bleed 16:9 Studio Anime HD Cut-In Splash Artwork */}
            {use16x9Hd && (
              <motion.div
                initial={{ scale: 1.14, x: fromLeft ? -26 : 26 }}
                animate={{ scale: 1.03, x: 0 }}
                transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-none absolute inset-0"
              >
                <img
                  src={ANIME_HD_ASSETS[genderKey].cutin}
                  alt=""
                  referrerPolicy="no-referrer"
                  onError={() => setCutInImgFailed(true)}
                  className="h-full w-full object-cover object-center opacity-90"
                  style={{
                    transform: fromLeft ? undefined : 'scaleX(-1)',
                  }}
                />
                {/* Elemental Color-Grade Wash & High-Contrast Text Readability Scrim */}
                <div
                  className="absolute inset-0"
                  style={{
                    background: fromLeft
                      ? `linear-gradient(90deg, rgba(7,11,20,0.22) 0%, rgba(7,11,20,0.58) 54%, rgba(7,11,20,0.88) 100%)`
                      : `linear-gradient(270deg, rgba(7,11,20,0.22) 0%, rgba(7,11,20,0.58) 54%, rgba(7,11,20,0.88) 100%)`,
                  }}
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background: `radial-gradient(circle at ${
                      fromLeft ? '28%' : '72%'
                    } 50%, ${hdGrade.scrimFrom} 0%, transparent 62%)`,
                  }}
                />
              </motion.div>
            )}

            {/* Graphic-Ink & Speed-Line Accents */}
            <svg
              className="pointer-events-none absolute inset-0 h-full w-full opacity-45"
              preserveAspectRatio="none"
              viewBox="0 0 800 156"
            >
              <line x1="-20" y1="14" x2="820" y2="14" stroke={pal.rim} strokeWidth="3" />
              <line x1="-20" y1="30" x2="820" y2="30" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.65" />
              <line x1="-20" y1="128" x2="820" y2="128" stroke={pal.rim} strokeWidth="3.2" />
              <line x1="-20" y1="142" x2="820" y2="142" stroke="#FFFFFF" strokeWidth="1.5" opacity="0.55" />
              <polygon points="180,0 240,0 194,156 134,156" fill={pal.rim} opacity="0.16" />
              <polygon points="560,0 612,0 566,156 514,156" fill="#FFFFFF" opacity="0.09" />
            </svg>

            {/* Inner Strip Content */}
            <div
              className={`relative z-10 mx-auto flex min-h-[132px] max-w-4xl items-center justify-between gap-4 px-8 py-3 sm:min-h-[152px] ${
                fromLeft ? 'flex-row' : 'flex-row-reverse'
              }`}
            >
              {/* In Default PixiJS Rig Mode, display the Live Modular 7-Expression Bust-Up */}
              {!use16x9Hd ? (
                <motion.div
                  initial={{ x: fromLeft ? -44 : 44, scale: 0.9 }}
                  animate={{ x: 0, scale: 1.08 }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  className="relative -my-8 shrink-0 drop-shadow-[0_6px_18px_rgba(7,11,20,0.9)]"
                >
                  <ShinobiBustPortrait
                    appearance={cutIn.appearance}
                    element={cutIn.element}
                    outfitPrimary={cutIn.outfitPrimary}
                    outfitAccent={cutIn.outfitAccent}
                    bloodlineColor={cutIn.bloodlineColor}
                    expression={cutIn.expression ?? 'fokus'}
                    facing={fromLeft ? 'right' : 'left'}
                    size={162}
                    transparentBg
                    animated
                    forceVector
                  />
                </motion.div>
              ) : (
                /* Spacer so the 16:9 Cut-In focal face & eyes stay completely unobstructed */
                <div className="hidden w-[42%] shrink-0 sm:block" />
              )}

              {/* Bold Shonen Calligraphic Jutsu Title */}
              <div
                className={`min-w-0 flex-1 ${
                  fromLeft ? 'text-right' : 'text-left'
                }`}
              >
                <div
                  className="text-xs font-extrabold tracking-widest uppercase"
                  style={{
                    color: pal.rim,
                    textShadow: '0 2px 6px rgba(7,11,20,0.95)',
                  }}
                >
                  {cutIn.casterName} · {cutIn.subtitle ?? 'Jurus Rahasia'}
                </div>
                <div
                  className="mt-1 font-display text-2xl font-black tracking-tight text-white sm:text-4xl"
                  style={{
                    textShadow: `0 4px 0 #0B1120, 0 0 22px ${pal.trim}`,
                  }}
                >
                  {cutIn.jutsuName}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
