import React from 'react';
import type { EnemySpriteId } from '../../game/assetRegistry';
import type { PuppetAtlasId } from '../../game/puppetAtlasEngine';
import type {
  AppearanceConfig,
  ElementType,
  HeadgearType,
  WeaponVisualStyle,
} from '../../game/types';
import { HdEnemyVectorRig } from './HdEnemyVectorRig';
import { ShinobiSprite } from './ShinobiSprite';

export type EnemySpriteAnimState =
  | 'idle'
  | 'anticipation'
  | 'run'
  | 'attack'
  | 'cast'
  | 'hit'
  | 'stunned'
  | 'dodge'
  | 'win'
  | 'dead';

interface EnemySheetSpriteProps {
  spriteId: EnemySpriteId;
  animState?: EnemySpriteAnimState;
  facing?: 'left' | 'right';
  size?: number;
  scaleOverride?: number;
  playbackRate?: number;
  hitFlash?: boolean;
  silhouetteMode?: boolean;
  staticPreview?: boolean;
  className?: string;
}

interface HybridEnemyPuppetConfig {
  puppetAtlasId: PuppetAtlasId;
  gender: 'pria' | 'wanita';
  hairStyle: number;
  faceStyle: number;
  hairColor: string;
  skinColor: string;
  eyeColor: string;
  headgear: HeadgearType;
  outfitPrimary: string;
  outfitAccent: string;
  element: ElementType;
  weaponStyle: WeaponVisualStyle;
  weaponAuraColor?: string;
}

/**
 * Maps all 15 Shinobi, Kunoichi, and Samurai enemy archetypes to the 60 FPS Hybrid
 * Painted Puppet Skeleton + Living 3/4 Anime Face system with faction live-dye palettes
 * and distinct equipped weapons/headgear.
 */
const HYBRID_SHINOBI_ENEMY_MAP: Partial<Record<EnemySpriteId, HybridEnemyPuppetConfig>> = {
  // Female Kunoichi Shinobi Enemies (enemy_kunoichi puppet atlas)
  ene_05: {
    puppetAtlasId: 'enemy_kunoichi',
    gender: 'wanita',
    hairStyle: 1,
    faceStyle: 4,
    hairColor: '#1B1A26',
    skinColor: '#F3D2BE',
    eyeColor: '#10B981',
    headgear: 'tudung_bayangan',
    outfitPrimary: '#1A1B24',
    outfitAccent: '#10B981',
    element: 'angin',
    weaponStyle: 'belati_ganda',
    weaponAuraColor: '#34D399',
  },
  ene_09: {
    puppetAtlasId: 'enemy_kunoichi',
    gender: 'wanita',
    hairStyle: 2,
    faceStyle: 2,
    hairColor: '#3B1D4A',
    skinColor: '#F6D6C2',
    eyeColor: '#F43F5E',
    headgear: 'tidak_ada',
    outfitPrimary: '#4C1D4B',
    outfitAccent: '#E11D48',
    element: 'api',
    weaponStyle: 'kunai',
    weaponAuraColor: '#FB7185',
  },
  ene_11: {
    puppetAtlasId: 'enemy_kunoichi',
    gender: 'wanita',
    hairStyle: 3,
    faceStyle: 6,
    hairColor: '#991B1B',
    skinColor: '#F6D6C2',
    eyeColor: '#F97316',
    headgear: 'tidak_ada',
    outfitPrimary: '#7F1D1D',
    outfitAccent: '#F97316',
    element: 'api',
    weaponStyle: 'sabit_gelap',
    weaponAuraColor: '#EF4444',
  },
  ene_12: {
    puppetAtlasId: 'enemy_kunoichi',
    gender: 'wanita',
    hairStyle: 4,
    faceStyle: 2,
    hairColor: '#C2410C',
    skinColor: '#F4D3BF',
    eyeColor: '#FACC15',
    headgear: 'tidak_ada',
    outfitPrimary: '#312E59',
    outfitAccent: '#F59E0B',
    element: 'petir',
    weaponStyle: 'pedang_petir',
    weaponAuraColor: '#FACC15',
  },
  ene_104: {
    puppetAtlasId: 'enemy_kunoichi',
    gender: 'wanita',
    hairStyle: 0,
    faceStyle: 1,
    hairColor: '#1E3A5F',
    skinColor: '#F5D5C0',
    eyeColor: '#38BDF8',
    headgear: 'tidak_ada',
    outfitPrimary: '#1E3A5F',
    outfitAccent: '#38BDF8',
    element: 'air',
    weaponStyle: 'kunai',
    weaponAuraColor: '#38BDF8',
  },

  // Male Shinobi & Samurai Enemies (enemy_shinobi puppet atlas)
  ene_03: {
    puppetAtlasId: 'enemy_shinobi',
    gender: 'pria',
    hairStyle: 2,
    faceStyle: 1,
    hairColor: '#E2E8F0',
    skinColor: '#EFC9B0',
    eyeColor: '#EAB308',
    headgear: 'topeng_anbu',
    outfitPrimary: '#CBD5E1',
    outfitAccent: '#EAB308',
    element: 'petir',
    weaponStyle: 'sabit_gelap',
    weaponAuraColor: '#FACC15',
  },
  ene_04: {
    puppetAtlasId: 'enemy_shinobi',
    gender: 'pria',
    hairStyle: 0,
    faceStyle: 7,
    hairColor: '#334155',
    skinColor: '#ECC7AE',
    eyeColor: '#A855F7',
    headgear: 'tudung_bayangan',
    outfitPrimary: '#1E3A8A',
    outfitAccent: '#A855F7',
    element: 'air',
    weaponStyle: 'katana',
    weaponAuraColor: '#A855F7',
  },
  ene_07: {
    puppetAtlasId: 'enemy_shinobi',
    gender: 'pria',
    hairStyle: 3,
    faceStyle: 3,
    hairColor: '#1F2937',
    skinColor: '#ECC5AC',
    eyeColor: '#EF4444',
    headgear: 'helm_samurai',
    outfitPrimary: '#7F1D1D',
    outfitAccent: '#F59E0B',
    element: 'api',
    weaponStyle: 'pedang_api',
    weaponAuraColor: '#F97316',
  },
  ene_08: {
    puppetAtlasId: 'enemy_shinobi',
    gender: 'pria',
    hairStyle: 4,
    faceStyle: 6,
    hairColor: '#334155',
    skinColor: '#EEC9B2',
    eyeColor: '#2DD4BF',
    headgear: 'topi_ronin',
    outfitPrimary: '#155E75',
    outfitAccent: '#2DD4BF',
    element: 'angin',
    weaponStyle: 'katana',
    weaponAuraColor: '#2DD4BF',
  },
  ene_10: {
    puppetAtlasId: 'enemy_shinobi',
    gender: 'pria',
    hairStyle: 1,
    faceStyle: 4,
    hairColor: '#1E293B',
    skinColor: '#EBC6AE',
    eyeColor: '#38BDF8',
    headgear: 'tidak_ada',
    outfitPrimary: '#0C4A6E',
    outfitAccent: '#38BDF8',
    element: 'air',
    weaponStyle: 'tombak_naga',
    weaponAuraColor: '#38BDF8',
  },
  ene_103: {
    puppetAtlasId: 'enemy_shinobi',
    gender: 'pria',
    hairStyle: 0,
    faceStyle: 2,
    hairColor: '#334155',
    skinColor: '#F1CCB5',
    eyeColor: '#34D399',
    headgear: 'tidak_ada',
    outfitPrimary: '#1D4ED8',
    outfitAccent: '#34D399',
    element: 'angin',
    weaponStyle: 'kipas_raksasa',
    weaponAuraColor: '#34D399',
  },
  ene_105: {
    puppetAtlasId: 'enemy_shinobi',
    gender: 'pria',
    hairStyle: 5,
    faceStyle: 5,
    hairColor: '#475569',
    skinColor: '#EFCAB2',
    eyeColor: '#FACC15',
    headgear: 'tudung_bayangan',
    outfitPrimary: '#312E81',
    outfitAccent: '#FACC15',
    element: 'petir',
    weaponStyle: 'belati_ganda',
    weaponAuraColor: '#FACC15',
  },
  ene_109: {
    puppetAtlasId: 'enemy_shinobi',
    gender: 'pria',
    hairStyle: 4,
    faceStyle: 7,
    hairColor: '#451A03',
    skinColor: '#E5BC9E',
    eyeColor: '#F59E0B',
    headgear: 'tudung_bayangan',
    outfitPrimary: '#57361E',
    outfitAccent: '#D97706',
    element: 'tanah',
    weaponStyle: 'katana',
    weaponAuraColor: '#F59E0B',
  },
  ene_110: {
    puppetAtlasId: 'enemy_shinobi',
    gender: 'pria',
    hairStyle: 0,
    faceStyle: 3,
    hairColor: '#1E293B',
    skinColor: '#EFCBB3',
    eyeColor: '#4ADE80',
    headgear: 'tidak_ada',
    outfitPrimary: '#14532D',
    outfitAccent: '#22C55E',
    element: 'angin',
    weaponStyle: 'belati_ganda',
    weaponAuraColor: '#4ADE80',
  },
  ene_111: {
    puppetAtlasId: 'enemy_shinobi',
    gender: 'pria',
    hairStyle: 2,
    faceStyle: 4,
    hairColor: '#1E293B',
    skinColor: '#E8C0A5',
    eyeColor: '#FB923C',
    headgear: 'helm_samurai',
    outfitPrimary: '#166534',
    outfitAccent: '#EA580C',
    element: 'api',
    weaponStyle: 'pedang_api',
    weaponAuraColor: '#FB923C',
  },
};

/**
 * Unified Enemy Sprite Renderer.
 * Renders all 15 Shinobi, Kunoichi, and Samurai enemy archetypes via the 60 FPS Hybrid
 * Painted Puppet Skeleton + Living 3/4 Anime Face rig, while non-humanoid training dummies,
 * giant brutes, and demonic bosses continue using HdEnemyVectorRig.
 */
export const EnemySheetSprite: React.FC<EnemySheetSpriteProps> = ({
  spriteId,
  animState = 'idle',
  facing = 'left',
  size = 148,
  scaleOverride,
  playbackRate = 1,
  hitFlash = false,
  silhouetteMode = false,
  staticPreview = false,
  className = '',
}) => {
  const cfg = HYBRID_SHINOBI_ENEMY_MAP[spriteId];

  if (cfg) {
    const scaledSize = Math.round(size * (scaleOverride ?? 1));
    const appearance: AppearanceConfig = {
      gender: cfg.gender,
      hairStyle: cfg.hairStyle,
      faceStyle: cfg.faceStyle,
      hairColor: cfg.hairColor,
      skinColor: cfg.skinColor,
      eyeColor: cfg.eyeColor,
      headbandColor: cfg.outfitAccent,
      headgear: cfg.headgear,
      armorStyle: 'rompi_jounin',
      outfitPrimaryColor: cfg.outfitPrimary,
      outfitAccentColor: cfg.outfitAccent,
    };

    return (
      <ShinobiSprite
        appearance={appearance}
        puppetAtlasId={cfg.puppetAtlasId}
        outfitPrimary={cfg.outfitPrimary}
        outfitAccent={cfg.outfitAccent}
        element={cfg.element}
        weaponStyle={cfg.weaponStyle}
        weaponAuraColor={cfg.weaponAuraColor}
        facing={facing}
        animState={animState}
        size={scaledSize}
        staticPreview={staticPreview}
        hitFlash={hitFlash}
        silhouetteMode={silhouetteMode}
        rigOptions={{ playbackRate }}
        className={className}
      />
    );
  }

  return (
    <HdEnemyVectorRig
      spriteId={spriteId}
      animState={animState}
      facing={facing}
      size={size}
      scaleOverride={scaleOverride}
      playbackRate={playbackRate}
      hitFlash={hitFlash}
      silhouetteMode={silhouetteMode}
      staticPreview={staticPreview}
      className={className}
    />
  );
};
