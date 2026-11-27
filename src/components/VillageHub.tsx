import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Clock, Sparkles, User, Volume2, VolumeX } from 'lucide-react';
import {
  ASSET_IMAGES,
  BLOODLINE_BY_ID,
  ELEMENT_INFO,
  EQUIPMENT_BY_ID,
  MATERIAL_BY_ID,
} from '../game/catalog';
import {
  applyXpAndRewards,
  calculateIdlePreview,
  computeNinjaStats,
  formatDurationId,
  resolvePlayerOutfitColors,
  xpForNextLevel,
} from '../game/engine';
import { soundFx } from '../game/sound';
import type { BattleConfig, NinjaProfile, VillageBuildingId } from '../game/types';
import { AcademyModal } from './modals/AcademyModal';
import { ArenaModal } from './modals/ArenaModal';
import { ExamModal } from './modals/ExamModal';
import { HuntingHouseModal } from './modals/HuntingHouseModal';
import { IdleDojoModal } from './modals/IdleDojoModal';
import { MissionModal } from './modals/MissionModal';
import { PetShopModal } from './modals/PetShopModal';
import { ProfileModal } from './modals/ProfileModal';
import { RecruitModal } from './modals/RecruitModal';
import { ShopModal } from './modals/ShopModal';
import { TalentBloodlineModal } from './modals/TalentBloodlineModal';
import { ShinobiSprite } from './sprites/ShinobiSprite';
import {
  AnimatedCounter,
  ImpactButton,
  SakugaButton,
  VFX_QUALITY_LABELS,
  useVfx,
} from './vfx';
import { PixiVillageCanvas } from './pixi/PixiVillageCanvas';
import { SakugaGalleryModal } from './vfx/SakugaGalleryModal';

interface VillageHubProps {
  profile: NinjaProfile;
  showOfflineWelcome: boolean;
  onDismissOfflineWelcome: () => void;
  onUpdateProfile: (next: NinjaProfile) => void;
  onStartBattle: (config: BattleConfig, autoRepeat: boolean) => void;
  onReturnToTitle: () => void;
}

interface BuildingHotspot {
  id: VillageBuildingId;
  label: string;
  shortLabel: string;
  xPct: number;
  yPct: number;
  accent: string;
}

const BUILDING_HOTSPOTS: BuildingHotspot[] = [
  { id: 'bakat', label: 'Kuil Bakat & Garis Darah', shortLabel: 'Kuil Bakat', xPct: 12, yPct: 26, accent: '#7E22CE' },
  { id: 'akademi', label: 'Akademi Jurus', shortLabel: 'Akademi', xPct: 20, yPct: 58, accent: '#2563EB' },
  { id: 'misi', label: 'Balai Misi', shortLabel: 'Balai Misi', xPct: 42, yPct: 35, accent: '#DC2626' },
  { id: 'perburuan', label: 'Rumah Perburuan Boss', shortLabel: 'Perburuan', xPct: 65, yPct: 18, accent: '#B91C1C' },
  { id: 'ujian', label: 'Ruang Ujian', shortLabel: 'Ujian', xPct: 64, yPct: 44, accent: '#D97706' },
  { id: 'toko', label: 'Toko Senjata & Item', shortLabel: 'Toko', xPct: 58, yPct: 59, accent: '#B45309' },
  { id: 'dojo_idle', label: 'Dojo Latihan (Idle)', shortLabel: 'Dojo Idle', xPct: 71, yPct: 68, accent: '#15803D' },
  { id: 'arena', label: 'Arena Offline', shortLabel: 'Arena', xPct: 80, yPct: 37, accent: '#DC2626' },
  { id: 'pet', label: 'Toko & Kandang Pet', shortLabel: 'Toko Pet', xPct: 90, yPct: 51, accent: '#0284C7' },
  { id: 'rekrut', label: 'Pos Rekrut Rekan AI', shortLabel: 'Rekan AI', xPct: 86, yPct: 79, accent: '#1E293B' },
];

export const VillageHub: React.FC<VillageHubProps> = ({
  profile,
  showOfflineWelcome,
  onDismissOfflineWelcome,
  onUpdateProfile,
  onStartBattle,
  onReturnToTitle,
}) => {
  const { quality, effectiveQuality, cycleQuality, pushToast } = useVfx();
  const [activeModal, setActiveModal] = useState<VillageBuildingId | null>(null);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [muted, setMuted] = useState(soundFx.isMuted());
  const [nowMs, setNowMs] = useState(() => Date.now());
  const noMotion = effectiveQuality === 'nonaktif';

  // Tick every 2 seconds so HUD idle indicator updates smoothly
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 2000);
    return () => window.clearInterval(id);
  }, []);

  const stats = computeNinjaStats(profile);
  const idlePreview = calculateIdlePreview(profile, nowMs);
  const nextXp = xpForNextLevel(profile.level);
  const xpPct = Math.min(100, Math.round((profile.xp / nextXp) * 100));

  const weapon = EQUIPMENT_BY_ID[profile.equipped.senjata];
  const outfitColors = resolvePlayerOutfitColors(profile);
  const back = EQUIPMENT_BY_ID[profile.equipped.punggung];
  const bloodline = profile.bloodlineId ? BLOODLINE_BY_ID[profile.bloodlineId] : null;

  const openBuilding = (id: VillageBuildingId) => {
    soundFx.playClick();
    setActiveModal(id);
  };

  const handleClaimOfflineWelcome = () => {
    const latest = calculateIdlePreview(profile, Date.now());
    const { updated, levelsGained, petEvolvedNow } = applyXpAndRewards(profile, {
      xp: latest.pendingXp,
      petXp: latest.pendingPetXp,
      gold: latest.pendingGold,
      tp: latest.pendingTp,
      materials: latest.pendingMaterial ? [latest.pendingMaterial] : [],
    });
    if (levelsGained > 0 || petEvolvedNow) {
      soundFx.playLevelUp();
    } else {
      soundFx.playCoin();
    }
    onUpdateProfile({
      ...updated,
      idleState: {
        ...updated.idleState,
        lastClaimAt: Date.now(),
      },
    });
    pushToast({
      title: levelsGained > 0 ? `Hasil Idle Diklaim (+${levelsGained} Level!)` : 'Hasil Idle Offline Diklaim',
      description: `+${latest.pendingXp} XP · +${latest.pendingGold} Gold · +${latest.pendingTp} TP`,
      tone: levelsGained > 0 ? 'levelup' : 'sukses',
    });
    onDismissOfflineWelcome();
  };

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center bg-[#0B1120] p-2 sm:p-4">
      <div className="flex w-full max-w-6xl flex-col overflow-hidden rounded-2xl border-2 border-[#1E293B] bg-[#141D2F] shadow-2xl">
        {/* TOP SHINOBI HUD BAR */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#1E293B] bg-[#0F172A] px-4 py-3 text-[#F4F7FB]">
          {/* Left: Character Summary + XP */}
          <motion.button
            type="button"
            whileHover={noMotion ? undefined : { scale: 1.015 }}
            whileTap={noMotion ? undefined : { scale: 0.98 }}
            onClick={() => openBuilding('profil')}
            className="flex items-center gap-3 rounded-xl border border-[#334155] bg-[#141D2F] px-3 py-1.5 text-left transition-colors hover:border-[#FACC15] cursor-pointer"
          >
            <div className="blueprint-grid-bg flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#334155]">
              <ShinobiSprite
                appearance={profile.appearance}
                element={profile.primaryElement}
                outfitPrimary={outfitColors.primary}
                outfitAccent={outfitColors.accent}
                weaponStyle={weapon?.visualWeapon}
                backStyle={back?.visualBack}
                bloodlineColor={bloodline?.color}
                portraitOnly
                size={50}
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-display text-sm font-bold text-white truncate">
                  {profile.name}
                </span>
                <span className="font-mono-num text-xs font-bold text-[#FACC15]">
                  Lv.{profile.level} {profile.rank}
                </span>
              </div>
              <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[#94A3B8]">
                <span>Elemen {ELEMENT_INFO[profile.primaryElement].name}</span>
                <span>·</span>
                <span className="font-mono-num">HP {stats.maxHp}</span>
                <span>·</span>
                <span className="font-mono-num">CP {stats.maxCp}</span>
              </div>
              <div className="mt-1 flex items-center gap-2">
                <div className="h-1.5 w-32 overflow-hidden rounded-full bg-[#1E293B]">
                  <div
                    className="h-full bg-[#16A34A] transition-all duration-300"
                    style={{ width: `${xpPct}%` }}
                  />
                </div>
                <span className="font-mono-num text-[10px] text-[#86EFAC]">
                  {profile.xp}/{nextXp} XP
                </span>
              </div>
            </div>
          </motion.button>

          {/* Center: Currencies & Party Status */}
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <div>
              <div className="text-[11px] text-[#94A3B8]">Gold Desa</div>
              <AnimatedCounter
                value={profile.gold}
                className="text-sm font-bold text-[#FACC15]"
              />
            </div>
            <div>
              <div className="text-[11px] text-[#94A3B8]">Poin Bakat</div>
              <AnimatedCounter
                value={profile.tp}
                suffix=" TP"
                className="text-sm font-bold text-[#38BDF8]"
              />
            </div>
            <div>
              <div className="text-[11px] text-[#94A3B8]">Tim Aktif</div>
              <div className="font-mono-num text-sm font-bold text-white">
                {profile.activeNpcIds.length} NPC · {profile.activePetSpeciesId ? '1 Pet' : '0 Pet'}
              </div>
            </div>
          </div>

          {/* Right: Quick Dojo Idle + Galeri VFX + Quality + Profile + Sound */}
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <SakugaButton
              variant="cedar"
              size="sm"
              className="!border-[#15803D] !bg-[#14532D] !text-[#DCFCE7] hover:!bg-[#166534]"
              onClick={() => openBuilding('dojo_idle')}
            >
              <Clock className="h-3.5 w-3.5 text-[#86EFAC]" />
              <span>Idle:</span>
              <AnimatedCounter
                value={idlePreview.pendingGold}
                prefix="+"
                suffix="G"
                className="text-[#FDE047]"
              />
            </SakugaButton>

            <SakugaButton
              variant="cedar"
              size="sm"
              sparkOnClick
              sparkTheme="emas"
              onClick={() => {
                soundFx.playClick();
                setGalleryOpen(true);
              }}
            >
              <Sparkles className="h-3.5 w-3.5 text-[#FDE047]" />
              Galeri VFX
            </SakugaButton>

            <SakugaButton
              variant="cedar"
              size="sm"
              onClick={() => {
                soundFx.playClick();
                cycleQuality();
              }}
            >
              VFX: {VFX_QUALITY_LABELS[quality]}
            </SakugaButton>

            <SakugaButton
              variant="cedar"
              size="sm"
              onClick={() => openBuilding('profil')}
            >
              <User className="h-3.5 w-3.5" />
              Profil{profile.freeAttributePoints > 0 ? ` (+${profile.freeAttributePoints})` : ''}
            </SakugaButton>

            <SakugaButton
              variant="cedar"
              size="sm"
              className="!px-2.5"
              onClick={() => setMuted(soundFx.toggleMute())}
              aria-label={muted ? 'Nyalakan suara' : 'Bisukan suara'}
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </SakugaButton>
          </div>
        </header>

        {/* CENTER 16:9 INTERACTIVE VILLAGE MAP */}
        <main className="relative aspect-[16/9] w-full min-h-[400px] overflow-hidden bg-[#0B1120]">
          <img
            src={ASSET_IMAGES.village}
            alt="Peta Interaktif Desa Daun Merah"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />

          {/* PixiJS v8 WebGL Village Atmosphere (Sakura Petals, Additive Lantern Fireflies & Wind) */}
          <PixiVillageCanvas className="z-[5]" />

          {/* Interactive Building Signpost Hotspots */}
          {BUILDING_HOTSPOTS.map((spot) => (
            <motion.button
              key={spot.id}
              type="button"
              onClick={() => openBuilding(spot.id)}
              style={{ left: `${spot.xPct}%`, top: `${spot.yPct}%` }}
              whileHover={noMotion ? undefined : { scale: 1.07, y: -3 }}
              whileTap={noMotion ? undefined : { scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 520, damping: 22 }}
              className="group absolute -translate-x-1/2 -translate-y-1/2 rounded-lg border-2 border-[#0F172A] bg-[#F4F7FB]/95 px-2.5 py-1.5 text-left shadow-[0_3px_0_#070B14] hover:z-20 hover:bg-[#FFFFFF] cursor-pointer"
            >
              <div className="flex items-center gap-1.5 whitespace-nowrap">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-sm border border-[#0F172A]"
                  style={{ backgroundColor: spot.accent }}
                />
                <span className="font-display text-xs font-extrabold text-[#0F172A] sm:text-[13px]">
                  {spot.shortLabel}
                </span>
              </div>
            </motion.button>
          ))}

          {/* Bottom-left subtle village caption */}
          <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg border border-[#334155]/70 bg-[#0F172A]/85 px-3 py-1.5 text-xs font-semibold text-[#CBD5E1]">
            Desa Daun Merah · Klik bangunan di peta atau pilih menu cepat di bawah
          </div>
        </main>

        {/* BOTTOM QUICK-ACCESS NAVIGATION BAR */}
        <nav
          aria-label="Menu cepat bangunan desa"
          className="flex items-center gap-1.5 overflow-x-auto border-t-2 border-[#1E293B] bg-[#0F172A] px-3 py-2.5 shinobi-scroll"
        >
          {BUILDING_HOTSPOTS.map((spot) => (
            <SakugaButton
              key={spot.id}
              variant="cedar"
              size="sm"
              className="shrink-0 hover:!border-[#DC2626] hover:!bg-[#DC2626]"
              onClick={() => openBuilding(spot.id)}
            >
              {spot.shortLabel}
            </SakugaButton>
          ))}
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
              berlatih otomatis di Dojo Daun Merah.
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
    </div>
  );
};
