import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  BookOpen,
  CalendarCheck,
  Clock,
  Crown,
  Eye,
  EyeOff,
  Flame,
  GraduationCap,
  Home,
  Menu,
  PawPrint,
  ScrollText,
  ShieldAlert,
  Sparkles,
  Store,
  Swords,
  Target,
  TowerControl,
  User,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  ASSET_IMAGES,
  BLOODLINE_BY_ID,
  ELEMENT_INFO,
  MATERIAL_BY_ID,
} from '../game/catalog';
import { countClaimableDailyItems, incrementDailyProgress } from '../game/dailySystem';
import {
  applyXpAndRewards,
  calculateIdlePreview,
  computeNinjaStats,
  formatDurationId,
  resolvePlayerEquipmentVisuals,
  xpForNextLevel,
} from '../game/engine';
import { normalizeHuntingProgress } from '../game/huntingSystem';
import {
  canExecuteKagePrestige,
  getReincarnationTitle,
} from '../game/reincarnationSystem';
import { soundFx } from '../game/sound';
import { STORY_CHAPTERS, normalizeStoryProgress } from '../game/storySystem';
import type { BattleConfig, NinjaProfile, VillageBuildingId } from '../game/types';
import { AcademyModal } from './modals/AcademyModal';
import { ArenaModal } from './modals/ArenaModal';
import { DailyModal } from './modals/DailyModal';
import { EncyclopediaModal } from './modals/EncyclopediaModal';
import { EndlessTowerModal } from './modals/EndlessTowerModal';
import { ExamModal } from './modals/ExamModal';
import { HuntingHouseModal } from './modals/HuntingHouseModal';
import { IdleDojoModal } from './modals/IdleDojoModal';
import { MissionModal } from './modals/MissionModal';
import { PetShopModal } from './modals/PetShopModal';
import { ProfileModal } from './modals/ProfileModal';
import { RecruitModal } from './modals/RecruitModal';
import { ReincarnationModal } from './modals/ReincarnationModal';
import { RumahStudioModal } from './modals/RumahStudioModal';
import { ShopModal } from './modals/ShopModal';
import { StoryCampaignModal } from './modals/StoryCampaignModal';
import { TalentBloodlineModal } from './modals/TalentBloodlineModal';
import { PixiVillageCanvas } from './pixi/PixiVillageCanvas';
import { ElementEmblem } from './sprites/ElementEmblem';
import { ShinobiSprite } from './sprites/ShinobiSprite';
import {
  AnimatedCounter,
  ImpactButton,
  SakugaButton,
  VFX_QUALITY_LABELS,
  useVfx,
} from './vfx';
import { SakugaGalleryModal } from './vfx/SakugaGalleryModal';

interface VillageHubProps {
  profile: NinjaProfile;
  showOfflineWelcome: boolean;
  onDismissOfflineWelcome: () => void;
  onUpdateProfile: (next: NinjaProfile) => void;
  onStartBattle: (config: BattleConfig, autoRepeat: boolean) => void;
  onReturnToTitle: () => void;
}

interface CoreLandmark {
  id: VillageBuildingId;
  shortLabel: string;
  description: string;
  xPct: number;
  yPct: number;
  accent: string;
  /** SVG 1600x900 building silhouette polygon mapped directly to the illustrated Desa Pemburu map */
  buildingPolygon: string;
  icon: React.ComponentType<{ className?: string }>;
}

/**
 * Desa Pemburu — 8 iconic core landmarks aligned directly to the illustrated village buildings.
 * Hovering or focusing either the building structure or its signpost illuminates the building contour.
 */
const CORE_MAP_LANDMARKS: CoreLandmark[] = [
  {
    id: 'perburuan',
    shortLabel: 'Balai Perburuan',
    description: 'Buru Small & Large Monster, pecahkan bagian tubuh Boss, dan kumpulkan bahan tempa.',
    xPct: 18.5,
    yPct: 35.5,
    accent: '#DC2626',
    buildingPolygon: '125,310 140,220 245,162 390,185 458,265 445,355 292,398 138,348',
    icon: Target,
  },
  {
    id: 'kisah',
    shortLabel: 'Menara Kage',
    description: 'Jalani alur cerita Shinobi Desa Pemburu hingga penobatan gelar Kage.',
    xPct: 50,
    yPct: 33.5,
    accent: '#D97706',
    buildingPolygon: '745,75 802,12 855,75 896,240 890,322 798,350 706,320 712,235',
    icon: Crown,
  },
  {
    id: 'reinkarnasi',
    shortLabel: 'Kuil Prestige',
    description: 'Reset progres setelah menjadi Kage sambil menyimpan permanen Kinjutsu, armor kustom & Pet.',
    xPct: 88,
    yPct: 29.5,
    accent: '#9333EA',
    buildingPolygon: '1298,215 1385,180 1425,112 1515,116 1538,215 1445,275 1315,278',
    icon: Sparkles,
  },
  {
    id: 'akademi',
    shortLabel: 'Akademi Jurus',
    description: 'Pelajari jurus elemen, Taijutsu, Genjutsu, dan Kinjutsu rahasia desa.',
    xPct: 18.5,
    yPct: 62,
    accent: '#2563EB',
    buildingPolygon: '88,522 252,418 468,468 538,538 430,618 265,698 78,615',
    icon: GraduationCap,
  },
  {
    id: 'misi',
    shortLabel: 'Balai Misi',
    description: 'Ambil kontrak misi Shinobi Rank D hingga Rank S untuk XP, Gold, dan TP.',
    xPct: 50.2,
    yPct: 56,
    accent: '#EA580C',
    buildingPolygon: '692,450 740,402 868,402 910,455 895,546 710,546',
    icon: ScrollText,
  },
  {
    id: 'ujian',
    shortLabel: 'Ruang Ujian',
    description: 'Ikuti Ujian Chunin (Lv.20) dan Ujian Jounin (Lv.40) lengkap dengan segel tangan.',
    xPct: 89.5,
    yPct: 59.5,
    accent: '#CA8A04',
    buildingPolygon: '1362,518 1432,468 1528,500 1516,582 1435,610 1365,568',
    icon: ShieldAlert,
  },
  {
    id: 'arena',
    shortLabel: 'Arena Duel',
    description: 'Uji build 5-slot milikmu melawan rival shinobi demi Trofi & perlengkapan Arena.',
    xPct: 79.5,
    yPct: 71.5,
    accent: '#E11D48',
    buildingPolygon: '1152,580 1235,530 1358,530 1432,598 1418,682 1320,716 1200,695 1142,638',
    icon: Swords,
  },
  {
    id: 'toko',
    shortLabel: 'Toko & Bengkel',
    description: 'Beli gear 5-slot dengan Preview Equip, tempa Set Monster, desain kustom, & tempa +∞.',
    xPct: 37.5,
    yPct: 83.5,
    accent: '#D97706',
    buildingPolygon: '418,722 528,668 625,728 745,745 765,838 565,848 415,792',
    icon: Store,
  },
  {
    id: 'rumah',
    shortLabel: 'Rumah',
    description: 'Rumah pribadi Shinobi — Studio Kustomisasi Modular 10-slot, dye independen, material & preset.',
    xPct: 33.8,
    yPct: 47.5,
    accent: '#B45309',
    buildingPolygon: '442,380 520,332 602,380 594,464 450,464',
    icon: Home,
  },
];

export const VillageHub: React.FC<VillageHubProps> = ({
  profile,
  showOfflineWelcome,
  onDismissOfflineWelcome,
  onUpdateProfile,
  onStartBattle,
  onReturnToTitle,
}) => {
  const {
    quality,
    effectiveQuality,
    cycleQuality,
    pushToast,
    hideHeadgear,
    toggleHideHeadgear,
  } = useVfx();
  const [activeModal, setActiveModal] = useState<VillageBuildingId | null>(null);
  const [hoveredLandmarkId, setHoveredLandmarkId] = useState<VillageBuildingId | null>(null);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [muted, setMuted] = useState(soundFx.isMuted());
  const [nowMs, setNowMs] = useState(() => Date.now());
  const noMotion = effectiveQuality === 'nonaktif';

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 2000);
    return () => window.clearInterval(id);
  }, []);

  const stats = computeNinjaStats(profile);
  const idlePreview = calculateIdlePreview(profile, nowMs);
  const claimableDaily = countClaimableDailyItems(profile);
  const nextXp = xpForNextLevel(profile.level);
  const xpPct = Math.min(100, Math.round((profile.xp / nextXp) * 100));

  const gearVisuals = resolvePlayerEquipmentVisuals(profile);
  const bloodline = profile.bloodlineId ? BLOODLINE_BY_ID[profile.bloodlineId] : null;
  const reincCount = profile.reincarnation?.count ?? 0;
  const prestigePoints = profile.reincarnation?.jiwaChakra ?? 0;
  const canPrestigeNow = canExecuteKagePrestige(profile);
  const storyState = normalizeStoryProgress(profile.storyProgress);
  const hunting = normalizeHuntingProgress(profile);
  const hoveredLandmark = CORE_MAP_LANDMARKS.find((l) => l.id === hoveredLandmarkId) ?? null;

  const openBuilding = (id: VillageBuildingId) => {
    soundFx.playClick();
    setMenuOpen(false);
    setActiveModal(id);
  };

  const handleClaimOfflineWelcome = () => {
    const latest = calculateIdlePreview(profile, Date.now());
    const { updated, levelsGained, petEvolvedNow } = applyXpAndRewards(profile, {
      xp: latest.pendingXp,
      petXp: latest.pendingPetXp,
      gold: latest.pendingGold,
      tp: latest.pendingTp,
      skipReincarnationBonus: true,
      materials: latest.pendingMaterial ? [latest.pendingMaterial] : [],
    });
    if (levelsGained > 0 || petEvolvedNow) {
      soundFx.playLevelUp();
    } else {
      soundFx.playCoin();
    }
    const nextProfile = incrementDailyProgress(
      {
        ...updated,
        idleState: {
          ...updated.idleState,
          lastClaimAt: Date.now(),
        },
      },
      'idleClaims',
      1
    );
    onUpdateProfile(nextProfile);
    pushToast({
      title: levelsGained > 0 ? `Hasil Idle Diklaim (+${levelsGained} Level!)` : 'Hasil Idle Offline Diklaim',
      description: `+${latest.pendingXp} XP · +${latest.pendingGold} Gold · +${latest.pendingTp} TP`,
      tone: levelsGained > 0 ? 'levelup' : 'sukses',
    });
    onDismissOfflineWelcome();
  };

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center bg-[#18100A] p-2 sm:p-4">
      <div className="flex w-full max-w-6xl flex-col overflow-hidden rounded-2xl border-2 border-[#1A120B] bg-[#2C1A10] shadow-[0_24px_64px_rgba(0,0,0,0.75)]">
        {/* TOP CLASSIC NINJA SAGA HUD BAR — Circular Bronze Bust-Up Medallion + Wood HP/CP/XP Plate */}
        <header className="relative z-30 flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#1A120B] bg-gradient-to-b from-[#5E3B21] via-[#4A2C17] to-[#341E0F] px-3.5 py-2 text-[#FFF7E6] shadow-[inset_0_1px_0_rgba(255,232,186,0.28)]">
          {/* Zone 1 (Left): Classic Ninja Saga Circular Medallion + Stacked Red HP / Blue CP / Green XP Bars */}
          <motion.button
            type="button"
            whileHover={noMotion ? undefined : { scale: 1.01 }}
            whileTap={noMotion ? undefined : { scale: 0.985 }}
            onClick={() => openBuilding('profil')}
            className="flex items-center gap-2.5 rounded-xl border-2 border-[#1A120B] bg-gradient-to-b from-[#6B4426] to-[#3E2412] px-2.5 py-1.5 text-left shadow-[inset_0_1px_0_rgba(255,232,186,0.22)] transition-colors hover:border-[#FACC15] cursor-pointer"
          >
            {/* Circular Bronze-Rimmed Bust-Up Avatar Medallion (like images.jpg top-left) */}
            <div className="relative flex h-13 w-13 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#1A120B] ring-2 ring-[#C99C59] bg-gradient-to-b from-[#EBD3A8] to-[#B88D58] shadow-inner">
              <ShinobiSprite
                appearance={gearVisuals.appearance}
                element={profile.primaryElement}
                outfitPrimary={gearVisuals.outfitPrimary}
                outfitAccent={gearVisuals.outfitAccent}
                outfitAuraColor={gearVisuals.outfitAuraColor}
                headgearPrimaryColor={gearVisuals.headgearPrimaryColor}
                headgearAccentColor={gearVisuals.headgearAccentColor}
                headgearAuraColor={gearVisuals.headgearAuraColor}
                headgearTier={gearVisuals.headgearTier}
                bodyTier={gearVisuals.bodyTier}
                vambraceStyle={gearVisuals.vambraceStyle}
                vambracePrimaryColor={gearVisuals.vambracePrimaryColor}
                vambraceAccentColor={gearVisuals.vambraceAccentColor}
                vambraceTier={gearVisuals.vambraceTier}
                greavesStyle={gearVisuals.greavesStyle}
                greavesPrimaryColor={gearVisuals.greavesPrimaryColor}
                greavesAccentColor={gearVisuals.greavesAccentColor}
                greavesTier={gearVisuals.greavesTier}
                weaponStyle={gearVisuals.weaponStyle}
                weaponPrimaryColor={gearVisuals.weaponPrimaryColor}
                weaponAccentColor={gearVisuals.weaponAccentColor}
                weaponAuraColor={gearVisuals.weaponAuraColor}
                weaponTier={gearVisuals.weaponTier}
                backStyle={gearVisuals.backStyle}
                backPrimaryColor={gearVisuals.backPrimaryColor}
                backAccentColor={gearVisuals.backAccentColor}
                backAuraColor={gearVisuals.backAuraColor}
                modularVisuals={gearVisuals.modularVisuals}
                bloodlineColor={bloodline?.color}
                portraitOnly
                size={52}
              />
            </div>

            {/* Name + Level + Classic Stacked Red HP / Blue CP / Green XP Bars */}
            <div className="min-w-[170px] sm:min-w-[200px]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-xs sm:text-sm font-extrabold text-[#FFF7E6] drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)] truncate max-w-[125px]">
                  {profile.name}
                </span>
                <span className="font-mono-num text-[11px] font-extrabold text-[#FDE047] whitespace-nowrap drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)]">
                  Lv.{profile.level}
                  {reincCount > 0 ? ` · P${reincCount}` : ''}
                </span>
              </div>

              {/* Red HP Bar */}
              <div className="relative mt-1 h-3.5 w-full overflow-hidden rounded border border-[#1A120B] bg-[#24130B]">
                <div className="h-full w-full bg-gradient-to-b from-[#EF4444] via-[#DC2626] to-[#991B1B]" />
                <span className="pointer-events-none absolute inset-0 flex items-center justify-center font-mono-num text-[9.5px] font-extrabold text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.95)]">
                  {stats.maxHp} / {stats.maxHp}
                </span>
              </div>

              {/* Blue CP Bar */}
              <div className="relative mt-0.5 h-3.5 w-full overflow-hidden rounded border border-[#1A120B] bg-[#131C2B]">
                <div className="h-full w-full bg-gradient-to-b from-[#38BDF8] via-[#2563EB] to-[#1D4ED8]" />
                <span className="pointer-events-none absolute inset-0 flex items-center justify-center font-mono-num text-[9.5px] font-extrabold text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.95)]">
                  {stats.maxCp} / {stats.maxCp}
                </span>
              </div>

              {/* Green XP Bar */}
              <div className="relative mt-0.5 h-3 w-full overflow-hidden rounded border border-[#1A120B] bg-[#132211]">
                <div
                  className="h-full bg-gradient-to-b from-[#84CC16] via-[#65A30D] to-[#3F6212] transition-all duration-300"
                  style={{ width: `${Math.max(4, xpPct)}%` }}
                />
                <span className="pointer-events-none absolute inset-0 flex items-center justify-center font-mono-num text-[8.5px] font-extrabold text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.95)]">
                  {profile.xp} / {nextXp}
                </span>
              </div>
            </div>
          </motion.button>

          {/* Zone 2 (Center): Classic Gold, TP, Scrolls, Prestige & Hunter Rank Strip */}
          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 rounded-xl border-2 border-[#1A120B] bg-[#2D1A0E]/85 px-3 py-1.5 text-xs">
            <div className="flex items-center gap-1.5">
              <ElementEmblem category={profile.primaryElement} size={16} />
              <div>
                <div className="text-[9.5px] font-bold uppercase tracking-wider text-[#D4B07F]">
                  Gold
                </div>
                <AnimatedCounter
                  value={profile.gold}
                  className="text-xs sm:text-sm font-extrabold text-[#FACC15]"
                />
              </div>
            </div>
            <div className="h-6 w-px bg-[#6B4426]" aria-hidden="true" />
            <div>
              <div className="text-[9.5px] font-bold uppercase tracking-wider text-[#D4B07F]">
                Bakat
              </div>
              <AnimatedCounter
                value={profile.tp}
                suffix=" TP"
                className="text-xs sm:text-sm font-extrabold text-[#7DD3FC]"
              />
            </div>
            <div className="h-6 w-px bg-[#6B4426]" aria-hidden="true" />
            <div>
              <div className="text-[9.5px] font-bold uppercase tracking-wider text-[#D4B07F]">
                Gulungan
              </div>
              <div className="flex items-center gap-1 text-xs sm:text-sm font-extrabold text-[#E9D5FF]">
                <ScrollText className="h-3.5 w-3.5 text-[#C084FC]" />
                <AnimatedCounter value={profile.secretScrolls ?? 0} />
              </div>
            </div>
            <div className="h-6 w-px bg-[#6B4426]" aria-hidden="true" />
            <div>
              <div className="text-[9.5px] font-bold uppercase tracking-wider text-[#D4B07F]">
                Prestige
              </div>
              <button
                type="button"
                onClick={() => openBuilding('reinkarnasi')}
                className="flex items-center gap-1 text-xs sm:text-sm font-extrabold text-[#FDE047] hover:underline cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#FACC15]" />
                <AnimatedCounter value={prestigePoints} />
              </button>
            </div>
            <div className="h-6 w-px bg-[#6B4426]" aria-hidden="true" />
            <div>
              <div className="text-[9.5px] font-bold uppercase tracking-wider text-[#D4B07F]">
                Pemburu
              </div>
              <button
                type="button"
                onClick={() => openBuilding('perburuan')}
                className="font-mono-num text-xs sm:text-sm font-extrabold text-[#FCA5A5] hover:text-[#FDE047] cursor-pointer"
              >
                HR {hunting.hunterRank}
              </button>
            </div>
          </div>

          {/* Zone 3 (Right): Direct Gear/Studio + Sound + Utility Menu */}
          <div className="relative flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => openBuilding('rumah')}
              className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#1A120B] bg-gradient-to-b from-[#DF4937] via-[#C13020] to-[#921D11] px-2.5 py-1.5 text-xs font-extrabold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] hover:brightness-110 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Home className="h-3.5 w-3.5" />
              Gear &amp; Studio
            </button>

            <SakugaButton
              variant="cedar"
              size="sm"
              className="!px-2.5"
              onClick={() => setMuted(soundFx.toggleMute())}
              aria-label={muted ? 'Nyalakan suara' : 'Bisukan suara'}
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </SakugaButton>

            <SakugaButton
              variant="cedar"
              size="sm"
              onClick={() => {
                soundFx.playClick();
                setMenuOpen((o) => !o);
              }}
              aria-expanded={menuOpen}
              aria-label="Menu utilitas desa"
            >
              <Menu className="h-3.5 w-3.5" />
              Menu
            </SakugaButton>

            {menuOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setMenuOpen(false)}
                  aria-hidden="true"
                />
                <div className="absolute right-0 top-11 z-40 w-56 rounded-xl border border-[#334155] bg-[#0F172A] p-2 shadow-2xl">
                  <button
                    type="button"
                    onClick={() => openBuilding('rumah')}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-bold text-[#FDE047] hover:bg-[#1E293B] cursor-pointer"
                  >
                    <Home className="h-4 w-4 text-[#F59E0B]" />
                    <span>Rumah (Studio Modular)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openBuilding('ensiklopedia')}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-bold text-[#E2E8F0] hover:bg-[#1E293B] cursor-pointer"
                  >
                    <BookOpen className="h-4 w-4 text-[#93C5FD]" />
                    <span>Ensiklopedia Jurus &amp; Musuh</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      toggleHideHeadgear();
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-bold text-[#E2E8F0] hover:bg-[#1E293B] cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      {hideHeadgear ? (
                        <EyeOff className="h-4 w-4 text-[#FACC15]" />
                      ) : (
                        <Eye className="h-4 w-4 text-[#94A3B8]" />
                      )}
                      <span>Sembunyikan Helm</span>
                    </span>
                    <span className={`font-mono-num ${hideHeadgear ? 'text-[#FACC15]' : 'text-[#94A3B8]'}`}>
                      {hideHeadgear ? 'ON' : 'OFF'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      setMenuOpen(false);
                      setGalleryOpen(true);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-bold text-[#E2E8F0] hover:bg-[#1E293B] cursor-pointer"
                  >
                    <Sparkles className="h-4 w-4 text-[#FDE047]" />
                    <span>Galeri Sakuga VFX</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      cycleQuality();
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-bold text-[#E2E8F0] hover:bg-[#1E293B] cursor-pointer"
                  >
                    <span>Kualitas VFX</span>
                    <span className="font-mono-num text-[#FACC15]">
                      {VFX_QUALITY_LABELS[quality]}
                    </span>
                  </button>
                </div>
              </>
            )}
          </div>
        </header>

        {/* CENTER 16:9 INTERACTIVE VILLAGE MAP — Desa Pemburu (8 Building Highlights & Landmarks) */}
        <main className="relative aspect-[16/9] w-full min-h-[380px] overflow-hidden bg-[#090D16]">
          <img
            src={ASSET_IMAGES.village}
            alt="Peta Interaktif Desa Pemburu — Ninja Pemburu"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover select-none"
          />

          {/* PixiJS v8 WebGL Village Atmosphere */}
          <PixiVillageCanvas className="z-[5]" />

          {/* Interactive 8-Building SVG Highlight Layer (locked 1:1 to 16:9 village artwork) */}
          <svg
            viewBox="0 0 1600 900"
            preserveAspectRatio="xMidYMid slice"
            aria-label="Zona sorot bangunan Desa Pemburu"
            className="absolute inset-0 z-[8] h-full w-full"
          >
            <defs>
              <filter id="desa-building-glow" x="-25%" y="-25%" width="150%" height="150%">
                <feGaussianBlur stdDeviation="8" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            {CORE_MAP_LANDMARKS.map((spot) => {
              const isActive = hoveredLandmarkId === spot.id;
              const isPrestigeReady = spot.id === 'reinkarnasi' && canPrestigeNow;
              const strokeColor = isActive
                ? '#FDE047'
                : isPrestigeReady
                ? '#C084FC'
                : spot.accent;

              return (
                <g
                  key={spot.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Buka ${spot.shortLabel}: ${spot.description}`}
                  onClick={() => openBuilding(spot.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openBuilding(spot.id);
                    }
                  }}
                  onMouseEnter={() => setHoveredLandmarkId(spot.id)}
                  onMouseLeave={() =>
                    setHoveredLandmarkId((curr) => (curr === spot.id ? null : curr))
                  }
                  onFocus={() => setHoveredLandmarkId(spot.id)}
                  onBlur={() =>
                    setHoveredLandmarkId((curr) => (curr === spot.id ? null : curr))
                  }
                  className="cursor-pointer outline-none"
                >
                  {/* Soft illuminated architectural highlight contour */}
                  <polygon
                    points={spot.buildingPolygon}
                    fill={isActive ? spot.accent : isPrestigeReady ? '#9333EA' : '#FACC15'}
                    fillOpacity={isActive ? 0.24 : isPrestigeReady ? 0.1 : 0.03}
                    stroke={strokeColor}
                    strokeWidth={isActive ? 5 : isPrestigeReady ? 3 : 1.5}
                    strokeOpacity={isActive ? 0.95 : isPrestigeReady ? 0.6 : 0.18}
                    strokeLinejoin="round"
                    filter={isActive || isPrestigeReady ? 'url(#desa-building-glow)' : undefined}
                    style={{
                      transition: noMotion
                        ? undefined
                        : 'fill-opacity 180ms cubic-bezier(0.16, 1, 0.3, 1), stroke-opacity 180ms cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                  />
                  {/* Crisp inner golden rim on hover/focus */}
                  {isActive && (
                    <polygon
                      points={spot.buildingPolygon}
                      fill="none"
                      stroke="#FEF9C3"
                      strokeWidth="2"
                      strokeDasharray="10 6"
                      strokeLinejoin="round"
                      strokeOpacity="0.9"
                    />
                  )}
                </g>
              );
            })}
          </svg>

          {/* 8 Interactive Landmark Signposts (Synced with Building Highlight Polygons) */}
          {CORE_MAP_LANDMARKS.map((spot) => {
            const Icon = spot.icon;
            const isActive = hoveredLandmarkId === spot.id;
            const isStory = spot.id === 'kisah';
            const isHunt = spot.id === 'perburuan';
            const isPrestige = spot.id === 'reinkarnasi';
            const storySub =
              profile.rank === 'Kage'
                ? 'Kage'
                : `Bab ${storyState.completedChapterIds.length}/${STORY_CHAPTERS.length}`;

            return (
              <motion.button
                key={spot.id}
                type="button"
                onClick={() => openBuilding(spot.id)}
                onMouseEnter={() => setHoveredLandmarkId(spot.id)}
                onMouseLeave={() =>
                  setHoveredLandmarkId((curr) => (curr === spot.id ? null : curr))
                }
                onFocus={() => setHoveredLandmarkId(spot.id)}
                onBlur={() =>
                  setHoveredLandmarkId((curr) => (curr === spot.id ? null : curr))
                }
                style={{ left: `${spot.xPct}%`, top: `${spot.yPct}%` }}
                animate={
                  noMotion
                    ? undefined
                    : isActive
                    ? { scale: 1.07, y: -4 }
                    : { scale: 1, y: 0 }
                }
                whileTap={noMotion ? undefined : { scale: 0.95 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className={`group absolute z-10 -translate-x-1/2 -translate-y-1/2 rounded-lg border-2 px-2.5 py-1.5 text-left shadow-[0_4px_0_#070B14] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15] ${
                  isActive
                    ? 'z-20 border-[#FACC15] bg-[#0F172A]/96 text-white shadow-[0_6px_18px_rgba(250,204,21,0.38)]'
                    : isPrestige && canPrestigeNow
                    ? 'border-[#A855F7] bg-[#FAF5FF]/95 text-[#090D16] hover:border-[#FACC15]'
                    : 'border-[#090D16] bg-[#FAF6EE]/95 text-[#090D16] hover:border-[#D99B26]'
                }`}
              >
                <div className="flex items-center gap-1.5 whitespace-nowrap">
                  <span
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-white shadow-sm"
                    style={{ backgroundColor: spot.accent }}
                  >
                    <Icon className="h-3 w-3" />
                  </span>
                  <span
                    className={`font-display text-xs font-extrabold sm:text-sm ${
                      isActive ? 'text-[#FEF9C3]' : 'text-[#090D16]'
                    }`}
                  >
                    {spot.shortLabel}
                  </span>
                  {isStory && (
                    <span
                      className={`font-mono-num text-[11px] font-extrabold ${
                        isActive ? 'text-[#FDE047]' : 'text-[#B45309]'
                      }`}
                    >
                      · {storySub}
                    </span>
                  )}
                  {isHunt && (
                    <span
                      className={`font-mono-num text-[11px] font-extrabold ${
                        isActive ? 'text-[#FCA5A5]' : 'text-[#B91C1C]'
                      }`}
                    >
                      · HR {hunting.hunterRank}
                    </span>
                  )}
                  {isPrestige && canPrestigeNow && (
                    <span
                      className={`font-mono-num text-[11px] font-extrabold ${
                        isActive ? 'text-[#E9D5FF]' : 'text-[#7E22CE]'
                      }`}
                    >
                      · SIAP
                    </span>
                  )}
                </div>
              </motion.button>
            );
          })}

          {/* Dynamic Bottom-Left Village Location & Hovered Building Info Bar */}
          <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-10 flex items-center justify-between gap-3 sm:right-auto sm:max-w-xl">
            <div className="rounded-lg border border-[#D99B26]/55 bg-[#090D16]/90 px-3.5 py-2 text-xs text-[#E2E8F0] shadow-lg backdrop-blur-xs">
              {hoveredLandmark ? (
                <div className="flex items-center gap-2.5">
                  <span
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-white"
                    style={{ backgroundColor: hoveredLandmark.accent }}
                  >
                    <hoveredLandmark.icon className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="font-display text-xs font-extrabold text-[#FDE047]">
                      {hoveredLandmark.shortLabel} · Klik bangunan untuk masuk
                    </div>
                    <div className="truncate text-[11px] text-[#CBD5E1]">
                      {hoveredLandmark.description}
                    </div>
                  </div>
                </div>
              ) : (
                <span className="font-semibold text-[#E2E8F0]">
                  Desa Pemburu · Arahkan kursor &amp; klik salah satu dari 9 bangunan utama di peta (termasuk Rumah)
                </span>
              )}
            </div>
          </div>
        </main>

        {/* BOTTOM CLASSIC NINJA SAGA GLOSSY WOOD ACTION DOCK (Profile · Pets · Gear · Jutsu · Talent · Tower) */}
        <nav
          aria-label="Bilah ikon cepat fasilitas desa"
          className="grid grid-cols-4 gap-1.5 border-t-2 border-[#C99C59]/75 bg-gradient-to-b from-[#3E2414] via-[#2B170C] to-[#1A0D06] px-3 py-2 sm:grid-cols-8"
        >
          {/* 1. Profil */}
          <button
            type="button"
            onClick={() => openBuilding('profil')}
            className="flex items-center justify-center gap-1.5 rounded-lg border-2 border-[#1A120B] bg-gradient-to-b from-[#6B4426] to-[#422613] px-2 py-1.5 text-xs font-extrabold text-[#FFF7E6] transition-all hover:border-[#FACC15] hover:brightness-110 cursor-pointer whitespace-nowrap"
          >
            <User className="h-3.5 w-3.5 shrink-0 text-[#FDE047]" />
            <span>Profil</span>
            {profile.freeAttributePoints > 0 && (
              <span className="font-mono-num text-[10px] text-[#FACC15]">
                +{profile.freeAttributePoints}
              </span>
            )}
          </button>

          {/* 2. Gear / Studio */}
          <button
            type="button"
            onClick={() => openBuilding('rumah')}
            className="flex items-center justify-center gap-1.5 rounded-lg border-2 border-[#1A120B] bg-gradient-to-b from-[#DF4937] to-[#982013] px-2 py-1.5 text-xs font-extrabold text-white transition-all hover:border-[#FACC15] hover:brightness-110 cursor-pointer whitespace-nowrap"
          >
            <Home className="h-3.5 w-3.5 shrink-0 text-[#FEF08A]" />
            <span>Gear</span>
          </button>

          {/* 3. Akademi / Jutsu */}
          <button
            type="button"
            onClick={() => openBuilding('akademi')}
            className="flex items-center justify-center gap-1.5 rounded-lg border-2 border-[#1A120B] bg-gradient-to-b from-[#6B4426] to-[#422613] px-2 py-1.5 text-xs font-extrabold text-[#FFF7E6] transition-all hover:border-[#FACC15] hover:brightness-110 cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#FCA5A5]" />
            <span>Jutsu</span>
          </button>

          {/* 4. Toko Pet */}
          <button
            type="button"
            onClick={() => openBuilding('pet')}
            className="flex items-center justify-center gap-1.5 rounded-lg border-2 border-[#1A120B] bg-gradient-to-b from-[#6B4426] to-[#422613] px-2 py-1.5 text-xs font-extrabold text-[#FFF7E6] transition-all hover:border-[#FACC15] hover:brightness-110 cursor-pointer whitespace-nowrap"
          >
            <PawPrint className="h-3.5 w-3.5 shrink-0 text-[#7DD3FC]" />
            <span>Pets</span>
          </button>

          {/* 5. Kuil Bakat */}
          <button
            type="button"
            onClick={() => openBuilding('bakat')}
            className="flex items-center justify-center gap-1.5 rounded-lg border-2 border-[#1A120B] bg-gradient-to-b from-[#6B4426] to-[#422613] px-2 py-1.5 text-xs font-extrabold text-[#FFF7E6] transition-all hover:border-[#FACC15] hover:brightness-110 cursor-pointer whitespace-nowrap"
          >
            <Flame className="h-3.5 w-3.5 shrink-0 text-[#D8B4FE]" />
            <span>Bakat</span>
          </button>

          {/* 6. Rekan AI */}
          <button
            type="button"
            onClick={() => openBuilding('rekrut')}
            className="flex items-center justify-center gap-1.5 rounded-lg border-2 border-[#1A120B] bg-gradient-to-b from-[#6B4426] to-[#422613] px-2 py-1.5 text-xs font-extrabold text-[#FFF7E6] transition-all hover:border-[#FACC15] hover:brightness-110 cursor-pointer whitespace-nowrap"
          >
            <Users className="h-3.5 w-3.5 shrink-0 text-[#E7CFA7]" />
            <span>Tim</span>
          </button>

          {/* 7. Dojo Idle */}
          <button
            type="button"
            onClick={() => openBuilding('dojo_idle')}
            className="flex items-center justify-center gap-1 rounded-lg border-2 border-[#1A120B] bg-gradient-to-b from-[#2F6B3B] to-[#1D4726] px-2 py-1.5 text-xs font-extrabold text-[#DCFCE7] transition-all hover:border-[#86EFAC] hover:brightness-110 cursor-pointer whitespace-nowrap"
          >
            <Clock className="h-3.5 w-3.5 shrink-0 text-[#86EFAC]" />
            <AnimatedCounter
              value={idlePreview.pendingGold}
              prefix="+"
              suffix="G"
              className="text-[11px] font-extrabold text-[#FDE047]"
            />
          </button>

          {/* 8. Harian / Menara */}
          <button
            type="button"
            onClick={() => openBuilding(claimableDaily > 0 ? 'harian' : 'menara')}
            className="flex items-center justify-center gap-1 rounded-lg border-2 border-[#1A120B] bg-gradient-to-b from-[#6B4426] to-[#422613] px-2 py-1.5 text-xs font-extrabold text-[#FFF7E6] transition-all hover:border-[#FACC15] hover:brightness-110 cursor-pointer whitespace-nowrap"
          >
            {claimableDaily > 0 ? (
              <>
                <CalendarCheck className="h-3.5 w-3.5 shrink-0 text-[#FACC15]" />
                <span>Harian ({claimableDaily})</span>
              </>
            ) : (
              <>
                <TowerControl className="h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />
                <span>Menara</span>
              </>
            )}
          </button>
        </nav>
      </div>

      {/* OFFLINE IDLE WELCOME BACK POPUP */}
      {showOfflineWelcome && idlePreview.cappedSeconds >= 60 && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Laporan Latihan Idle Offline"
        >
          <div className="parchment-panel w-full max-w-md rounded-2xl p-6 text-center">
            <h2 className="font-display text-2xl font-extrabold text-[#0F172A]">
              Selamat Datang Kembali!
            </h2>
            <p className="mt-1 text-sm text-[#475569]">
              Selama kamu pergi ({formatDurationId(idlePreview.cappedSeconds)}), shinobimu tetap
              berlatih otomatis di Dojo Desa Pemburu.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-xl border border-[#CBD5E1] bg-white p-4 font-mono-num text-sm font-bold">
              <div className="text-[#16A34A]">+{idlePreview.pendingXp} XP</div>
              <div className="text-[#B45309]">+{idlePreview.pendingGold} Gold</div>
              <div className="text-[#0284C7]">+{idlePreview.pendingTp} TP</div>
              {idlePreview.pendingPetXp > 0 && (
                <div className="text-[#7E22CE]">+{idlePreview.pendingPetXp} XP Pet</div>
              )}
            </div>
            {idlePreview.pendingMaterial && (
              <div className="mt-2 text-xs font-bold text-[#9A3412]">
                Bonus Material: +{idlePreview.pendingMaterial.count}{' '}
                {MATERIAL_BY_ID[idlePreview.pendingMaterial.materialId]?.name}
              </div>
            )}
            <div className="mt-5 flex justify-center gap-2">
              <ImpactButton theme="emas" className="flex-1" onClick={handleClaimOfflineWelcome}>
                Klaim Semua Hasil
              </ImpactButton>
              <SakugaButton variant="secondary" onClick={onDismissOfflineWelcome}>
                Nanti
              </SakugaButton>
            </div>
          </div>
        </div>
      )}

      {galleryOpen && <SakugaGalleryModal onClose={() => setGalleryOpen(false)} />}

      {/* ACTIVE BUILDING MODALS */}
      {activeModal === 'kisah' && (
        <StoryCampaignModal
          profile={profile}
          onUpdateProfile={onUpdateProfile}
          onStartBattle={(cfg, rep) => {
            setActiveModal(null);
            onStartBattle(cfg, rep);
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'misi' && (
        <MissionModal
          profile={profile}
          onStartBattle={(cfg, rep) => {
            setActiveModal(null);
            onStartBattle(cfg, rep);
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'dojo_idle' && (
        <IdleDojoModal
          profile={profile}
          onUpdateProfile={onUpdateProfile}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'akademi' && (
        <AcademyModal
          profile={profile}
          onUpdateProfile={onUpdateProfile}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'toko' && (
        <ShopModal
          profile={profile}
          onUpdateProfile={onUpdateProfile}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'rekrut' && (
        <RecruitModal
          profile={profile}
          onUpdateProfile={onUpdateProfile}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'pet' && (
        <PetShopModal
          profile={profile}
          onUpdateProfile={onUpdateProfile}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'perburuan' && (
        <HuntingHouseModal
          profile={profile}
          onUpdateProfile={onUpdateProfile}
          onStartBattle={(cfg, rep) => {
            setActiveModal(null);
            onStartBattle(cfg, rep);
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'ujian' && (
        <ExamModal
          profile={profile}
          onUpdateProfile={onUpdateProfile}
          onStartBattle={(cfg, rep) => {
            setActiveModal(null);
            onStartBattle(cfg, rep);
          }}
          onOpenStory={() => setActiveModal('kisah')}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'arena' && (
        <ArenaModal
          profile={profile}
          onUpdateProfile={onUpdateProfile}
          onStartBattle={(cfg, rep) => {
            setActiveModal(null);
            onStartBattle(cfg, rep);
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'bakat' && (
        <TalentBloodlineModal
          profile={profile}
          onUpdateProfile={onUpdateProfile}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'harian' && (
        <DailyModal
          profile={profile}
          onUpdateProfile={onUpdateProfile}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'reinkarnasi' && (
        <ReincarnationModal
          profile={profile}
          onUpdateProfile={onUpdateProfile}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'menara' && (
        <EndlessTowerModal
          profile={profile}
          onUpdateProfile={onUpdateProfile}
          onStartBattle={(cfg, rep) => {
            setActiveModal(null);
            onStartBattle(cfg, rep);
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'ensiklopedia' && (
        <EncyclopediaModal
          profile={profile}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'profil' && (
        <ProfileModal
          profile={profile}
          onUpdateProfile={onUpdateProfile}
          onReturnToTitle={() => {
            setActiveModal(null);
            onReturnToTitle();
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'rumah' && (
        <RumahStudioModal
          profile={profile}
          onUpdateProfile={onUpdateProfile}
          onClose={() => setActiveModal(null)}
        />
      )}
    </div>
  );
};
