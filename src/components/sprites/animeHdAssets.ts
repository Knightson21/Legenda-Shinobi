import type { ElementType } from '../../game/types';
import type { AnimeExpression } from './animeFaceSystem';

import shinobiMaleFull from '../../assets/images/shinobi_male_full_1795763113702.jpg';
import shinobiFemaleFull from '../../assets/images/shinobi_female_full_1795763115961.jpg';
import shinobiMaleBust from '../../assets/images/shinobi_male_bust_1795763117381.jpg';
import shinobiFemaleBust from '../../assets/images/shinobi_female_bust_1795763119060.jpg';
import shinobiMaleCutin from '../../assets/images/shinobi_male_cutin_1795763120400.jpg';
import shinobiFemaleCutin from '../../assets/images/shinobi_female_cutin_1795763121303.jpg';

export interface GenderHdAssets {
  full: string;
  bust: string;
  cutin: string;
  label: string;
  silhouetteNote: string;
}

export const ANIME_HD_ASSETS: Record<'pria' | 'wanita', GenderHdAssets> = {
  pria: {
    full: shinobiMaleFull,
    bust: shinobiMaleBust,
    cutin: shinobiMaleCutin,
    label: 'Shinobi Pria (Studio Anime HD)',
    silhouetteNote: 'Bahu atletis V-taper · Rambut runcing gelap · Tali silang dada · Kunai chakra',
  },
  wanita: {
    full: shinobiFemaleFull,
    bust: shinobiFemaleBust,
    cutin: shinobiFemaleCutin,
    label: 'Kunoichi Wanita (Studio Anime HD)',
    silhouetteNote: 'Kuncir tinggi dinamis · Tunik ramping · Obi merah · Rok tempur belah samping · Belati ganda',
  },
};

export interface ElementHdGrade {
  rimColor: string;
  glowColor: string;
  scrimFrom: string;
  scrimTo: string;
  borderAccent: string;
  /** Subtle non-destructive tint filter so base illustration keeps skin tones natural while shifting chakra aura */
  chakraWash: string;
}

export const ELEMENT_HD_GRADE: Record<ElementType, ElementHdGrade> = {
  angin: {
    rimColor: '#5EEAD4',
    glowColor: '#10B981',
    scrimFrom: 'rgba(16, 185, 129, 0.28)',
    scrimTo: 'rgba(6, 78, 59, 0.55)',
    borderAccent: '#10B981',
    chakraWash: 'rgba(45, 212, 191, 0.16)',
  },
  api: {
    rimColor: '#FDBA74',
    glowColor: '#EA580C',
    scrimFrom: 'rgba(234, 88, 12, 0.32)',
    scrimTo: 'rgba(124, 45, 18, 0.56)',
    borderAccent: '#EA580C',
    chakraWash: 'rgba(249, 115, 22, 0.18)',
  },
  petir: {
    rimColor: '#FEF08A',
    glowColor: '#EAB308',
    scrimFrom: 'rgba(234, 179, 8, 0.30)',
    scrimTo: 'rgba(113, 63, 18, 0.54)',
    borderAccent: '#EAB308',
    chakraWash: 'rgba(250, 204, 21, 0.18)',
  },
  air: {
    rimColor: '#7DD3FC',
    glowColor: '#0284C7',
    scrimFrom: 'rgba(2, 132, 199, 0.32)',
    scrimTo: 'rgba(12, 74, 110, 0.56)',
    borderAccent: '#0284C7',
    chakraWash: 'rgba(56, 189, 248, 0.18)',
  },
  tanah: {
    rimColor: '#FDE68A',
    glowColor: '#B45309',
    scrimFrom: 'rgba(180, 83, 9, 0.30)',
    scrimTo: 'rgba(120, 53, 15, 0.56)',
    borderAccent: '#D97706',
    chakraWash: 'rgba(217, 119, 6, 0.16)',
  },
};

export interface ExpressionMoodConfig {
  label: string;
  filter: string;
  scale: number;
  translateY: number;
  tiltDeg: number;
  tintColor: string;
  vignetteOpacity: number;
  fxKind: 'none' | 'serious' | 'rage' | 'focus' | 'shock' | 'hurt' | 'happy';
}

/**
 * 7 Visual-Novel Expression Mood Presets for Studio Anime HD Bust-Up Portraits.
 * Combines subtle camera framing, cinematic lighting temperature, and crisp
 * graphic-ink manga overlays so every Story expression reads unmistakably.
 */
export const EXPRESSION_MOOD_CONFIG: Record<AnimeExpression, ExpressionMoodConfig> = {
  netral: {
    label: 'Netral',
    filter: 'brightness(1.02) contrast(1.02) saturate(1.0)',
    scale: 1.0,
    translateY: 0,
    tiltDeg: 0,
    tintColor: 'transparent',
    vignetteOpacity: 0.18,
    fxKind: 'none',
  },
  serius: {
    label: 'Serius',
    filter: 'brightness(0.97) contrast(1.1) saturate(1.04)',
    scale: 1.04,
    translateY: -1,
    tiltDeg: 0,
    tintColor: 'rgba(15, 23, 42, 0.18)',
    vignetteOpacity: 0.36,
    fxKind: 'serious',
  },
  marah: {
    label: 'Marah',
    filter: 'brightness(1.02) contrast(1.18) saturate(1.22)',
    scale: 1.09,
    translateY: -2,
    tiltDeg: -1.8,
    tintColor: 'rgba(220, 38, 38, 0.24)',
    vignetteOpacity: 0.45,
    fxKind: 'rage',
  },
  fokus: {
    label: 'Fokus',
    filter: 'brightness(1.06) contrast(1.14) saturate(1.15)',
    scale: 1.07,
    translateY: -1,
    tiltDeg: 0.8,
    tintColor: 'rgba(14, 165, 233, 0.18)',
    vignetteOpacity: 0.32,
    fxKind: 'focus',
  },
  terkejut: {
    label: 'Terkejut',
    filter: 'brightness(1.14) contrast(1.06) saturate(0.95)',
    scale: 0.97,
    translateY: 2,
    tiltDeg: 1.6,
    tintColor: 'rgba(226, 232, 240, 0.14)',
    vignetteOpacity: 0.2,
    fxKind: 'shock',
  },
  terluka: {
    label: 'Terluka',
    filter: 'brightness(0.84) contrast(1.18) saturate(0.76)',
    scale: 1.03,
    translateY: 4,
    tiltDeg: -2.6,
    tintColor: 'rgba(153, 27, 27, 0.30)',
    vignetteOpacity: 0.56,
    fxKind: 'hurt',
  },
  senang: {
    label: 'Menyeringai',
    filter: 'brightness(1.1) contrast(1.04) saturate(1.16)',
    scale: 1.02,
    translateY: -2,
    tiltDeg: 1.2,
    tintColor: 'rgba(250, 204, 21, 0.16)',
    vignetteOpacity: 0.12,
    fxKind: 'happy',
  },
  lelah: {
    label: 'Lelah',
    filter: 'brightness(0.82) contrast(1.08) saturate(0.68)',
    scale: 0.99,
    translateY: 4,
    tiltDeg: -1.4,
    tintColor: 'rgba(15, 23, 42, 0.34)',
    vignetteOpacity: 0.62,
    fxKind: 'shock',
  },
};
