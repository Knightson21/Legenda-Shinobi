/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { BattleScreen } from './components/battle/BattleScreen';
import { CharacterCreate } from './components/CharacterCreate';
import { RigRagdollLabModal } from './components/modals/RigRagdollLabModal';
import { TitleScreen } from './components/TitleScreen';
import { VillageHub } from './components/VillageHub';
import { VfxProvider, useVfx } from './components/vfx';
import { incrementDailyProgress } from './game/dailySystem';
import {
  applyXpAndRewards,
  calculateIdlePreview,
  createNewNinjaProfile,
  deleteSaveSlot,
  loadAllSaveSlots,
  saveProfileToSlot,
  type SaveSlotsRecord,
} from './game/engine';
import { buildEndlessTowerBattleConfig } from './game/reincarnationSystem';
import { awardHuntingVictory } from './game/huntingSystem';
import { rollDynamicBattleLoot } from './game/lootSystem';
import { STORY_CHAPTER_BY_ID, normalizeStoryProgress } from './game/storySystem';
import { soundFx } from './game/sound';
import type {
  AppearanceConfig,
  BattleConfig,
  BattleResultSummary,
  BrokenPartRecord,
  ElementType,
  NinjaProfile,
  NinjaRank,
} from './game/types';

type AppScreen = 'title' | 'create' | 'village' | 'battle';

function LegendaShinobiApp() {
  const { triggerTransition, pushToast, rigDebugOverlay, toggleRigDebugOverlay } = useVfx();

  const [slots, setSlots] = useState<SaveSlotsRecord>(() => loadAllSaveSlots());
  const [screen, setScreen] = useState<AppScreen>('title');
  const [creatingSlotId, setCreatingSlotId] = useState<number>(0);
  const [activeSlotId, setActiveSlotId] = useState<number | null>(null);
  const [showOfflineWelcome, setShowOfflineWelcome] = useState(false);
  const [secretRigLabOpen, setSecretRigLabOpen] = useState(false);

  const rigDebugRef = useRef(rigDebugOverlay);
  rigDebugRef.current = rigDebugOverlay;

  // Secret developer keyboard shortcuts (hidden from player UI):
  // Ctrl + Shift + L -> Toggle Lab Rig & Ragdoll
  // Ctrl + Shift + D -> Toggle Debug Rig Overlay
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (!e.ctrlKey || !e.shiftKey || e.altKey || e.metaKey) return;
      const key = e.key.toLowerCase();
      if (key === 'l') {
        e.preventDefault();
        soundFx.playClick();
        setSecretRigLabOpen((prev) => !prev);
      } else if (key === 'd') {
        e.preventDefault();
        soundFx.playClick();
        const nextVal = !rigDebugRef.current;
        toggleRigDebugOverlay();
        pushToast({
          title: `Debug Rig: ${nextVal ? 'AKTIF' : 'NONAKTIF'}`,
          description: 'Pintasan dev (Ctrl+Shift+D) · Lab Rig (Ctrl+Shift+L).',
          tone: 'info',
          durationMs: 2200,
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pushToast, toggleRigDebugOverlay]);

  const [activeBattle, setActiveBattle] = useState<{
    key: number;
    config: BattleConfig;
    autoRepeat: boolean;
  } | null>(null);

  const activeProfile: NinjaProfile | null =
    activeSlotId !== null ? slots[activeSlotId] ?? null : null;

  const profileRef = useRef<NinjaProfile | null>(activeProfile);
  profileRef.current = activeProfile;

  const updateActiveProfile = useCallback((next: NinjaProfile) => {
    const updatedSlots = saveProfileToSlot(next);
    setSlots(updatedSlots);
  }, []);

  const handleSelectSlot = (profile: NinjaProfile) => {
    triggerTransition({
      label: `MEMASUKI DESA PEMBURU`,
      accentColor: '#2A211B',
      onMidpoint: () => {
        setActiveSlotId(profile.slotId);
        const preview = calculateIdlePreview(profile);
        setShowOfflineWelcome(preview.cappedSeconds >= 60);
        setScreen('village');
      },
    });
  };

  const handleCreateInSlot = (slotId: number) => {
    setCreatingSlotId(slotId);
    setScreen('create');
  };

  const handleConfirmCharacter = (
    name: string,
    element: ElementType,
    appearance: AppearanceConfig
  ) => {
    const fresh = createNewNinjaProfile(creatingSlotId, name, element, appearance);
    const updatedSlots = saveProfileToSlot(fresh);
    setSlots(updatedSlots);
    triggerTransition({
      label: `SELAMAT DATANG, ${fresh.name.toUpperCase()}!`,
      accentColor: '#C9342B',
      onMidpoint: () => {
        setActiveSlotId(creatingSlotId);
        setShowOfflineWelcome(false);
        setScreen('village');
      },
    });
    pushToast({
      title: `Shinobi ${fresh.name} Terdaftar`,
      description: 'Tersimpan otomatis di penyimpanan offline perangkatmu.',
      tone: 'sukses',
    });
  };

  const handleDeleteSlot = (slotId: number) => {
    const targetName = slots[slotId]?.name ?? `Slot ${slotId + 1}`;
    const updatedSlots = deleteSaveSlot(slotId);
    setSlots(updatedSlots);
    if (activeSlotId === slotId) {
      setActiveSlotId(null);
      setScreen('title');
    }
    pushToast({
      title: 'Slot Dihapus',
      description: `Data ${targetName} telah dihapus dari perangkat.`,
      tone: 'info',
    });
  };

  const handleStartBattle = (config: BattleConfig, autoRepeat: boolean) => {
    const bannerLabel =
      config.source.type === 'boss'
        ? 'PERBURUAN MONSTER DIMULAI!'
        : config.source.type === 'story'
        ? 'PERBURUAN KISAH KAGE!'
        : config.source.type === 'tower'
        ? `MENARA ABADI · LANTAI ${config.source.floor}`
        : 'MEMASUKI ARENA PERTARUNGAN';
    triggerTransition({
      label: bannerLabel,
      accentColor:
        config.source.type === 'boss'
          ? '#991B1B'
          : config.source.type === 'story'
          ? '#B45309'
          : config.source.type === 'tower'
          ? '#7E22CE'
          : '#C9342B',
      onMidpoint: () => {
        setActiveBattle({ key: Date.now(), config, autoRepeat });
        setScreen('battle');
      },
    });
  };

  const handleAdvanceTowerFloor = useCallback((nextFloor: number) => {
    const current = profileRef.current;
    if (!current) return;
    const nextConfig = buildEndlessTowerBattleConfig(nextFloor, current);
    setActiveBattle({ key: Date.now(), config: nextConfig, autoRepeat: false });
  }, []);

  const handleConsumeItem = useCallback(
    (itemId: string) => {
      const current = profileRef.current;
      if (!current) return;
      const qty = current.consumables[itemId] ?? 0;
      if (qty <= 0) return;
      updateActiveProfile({
        ...current,
        consumables: {
          ...current.consumables,
          [itemId]: qty - 1,
        },
      });
    },
    [updateActiveProfile]
  );

  const handleToggleIdlePrefs = useCallback(
    (prefs: { autoBattleEnabled?: boolean; battleSpeed?: 1 | 2 }) => {
      const current = profileRef.current;
      if (!current) return;
      updateActiveProfile({
        ...current,
        idleState: {
          ...current.idleState,
          ...prefs,
        },
      });
    },
    [updateActiveProfile]
  );

  const handleJutsuUsed = useCallback(() => {
    const current = profileRef.current;
    if (!current) return;
    updateActiveProfile(incrementDailyProgress(current, 'jutsusUsed', 1));
  }, [updateActiveProfile]);

  const handleBattleVictory = useCallback(
    (config: BattleConfig, brokenParts: BrokenPartRecord[] = []): BattleResultSummary => {
      const current = profileRef.current;
      if (!current) {
        return {
          won: true,
          xpGained: 0,
          petXpGained: 0,
          goldGained: 0,
          tpGained: 0,
          trophiesGained: 0,
          arenaPointsGained: 0,
          levelsGained: 0,
          petLevelsGained: 0,
          petEvolvedNow: false,
          droppedMaterials: [],
        };
      }

      const lootResult = rollDynamicBattleLoot(current, config, brokenParts);
      const brokenPartNames = brokenParts.map((b) => b.partName);
      const partsBrokenCount = brokenParts.length;
      const totalScrolls = (config.rewardScrolls ?? 0) + lootResult.bonusScrolls;

      const petXpGained = current.activePetSpeciesId
        ? Math.round(config.rewardXp * 0.65)
        : 0;

      const {
        updated,
        levelsGained,
        petLevelsGained,
        petEvolvedNow,
        effectiveXp,
        effectivePetXp,
        effectiveGold,
      } = applyXpAndRewards(current, {
        xp: config.rewardXp,
        petXp: petXpGained,
        gold: config.rewardGold,
        tp: config.rewardTp,
        trophies: config.rewardTrophies ?? 0,
        arenaPoints: config.rewardArenaPoints ?? 0,
        jiwaChakra: config.rewardJiwaChakra ?? 0,
        scrolls: totalScrolls,
        materials: lootResult.droppedMaterials,
        consumables: lootResult.droppedConsumables,
      });

      let nextProfile: NinjaProfile = {
        ...updated,
        lootPityStreak: lootResult.nextPityStreak,
      };
      let examPromotedTo: NinjaRank | undefined;
      let examStageCleared: number | undefined;
      let towerFloorCleared: number | undefined;
      let bossTierCleared: number | undefined;
      let huntStarCleared: number | undefined;
      let hunterXpGained: number | undefined;
      let hunterRankUpTo: number | undefined;
      let storyChapterCleared: string | undefined;
      let kageCandidateUnlockedNow = false;
      let kageCrownedNow = false;

      if (config.source.type === 'mission') {
        if (!nextProfile.completedMissionIds.includes(config.source.missionId)) {
          nextProfile = {
            ...nextProfile,
            completedMissionIds: [...nextProfile.completedMissionIds, config.source.missionId],
          };
        }
        nextProfile = incrementDailyProgress(nextProfile, 'missionsDone', 1);
      } else if (config.source.type === 'boss') {
        const star = config.source.starRank ?? config.source.tier ?? 1;
        const huntKind = config.source.huntKind ?? 'large';
        bossTierCleared = star;
        huntStarCleared = star;
        const prevTier = nextProfile.bossAscensionTiers?.[config.source.bossId] ?? 0;
        const nextDefeated = nextProfile.defeatedBossIds.includes(config.source.bossId)
          ? nextProfile.defeatedBossIds
          : [...nextProfile.defeatedBossIds, config.source.bossId];
        const hrRes = awardHuntingVictory(nextProfile, config.source.bossId, star, huntKind);
        hunterXpGained = hrRes.hunterXpGained;
        hunterRankUpTo = hrRes.hunterRankUpTo;

        nextProfile = {
          ...nextProfile,
          defeatedBossIds: nextDefeated,
          bossAscensionTiers: {
            ...(nextProfile.bossAscensionTiers ?? {}),
            [config.source.bossId]: Math.max(prevTier, star),
          },
          huntingProgress: hrRes.nextHunting,
        };
        nextProfile = incrementDailyProgress(nextProfile, 'bossesDone', 1);
        if (hrRes.hunterRankUpTo) {
          pushToast({
            title: `Hunter Rank Naik ke HR ${hrRes.hunterRankUpTo}!`,
            description: `Perburuan ★${star} selesai · Bintang ★${star + 1} kini terbuka.`,
            tone: 'levelup',
          });
        }
      } else if (config.source.type === 'tower') {
        const floor = config.source.floor;
        towerFloorCleared = floor;
        const nextBest = Math.max(nextProfile.towerBestFloor ?? 0, floor);
        const nextMilestone =
          floor % 5 === 0
            ? Math.max(nextProfile.towerHighestMilestoneFloor ?? 0, floor)
            : nextProfile.towerHighestMilestoneFloor ?? 0;
        nextProfile = {
          ...nextProfile,
          towerBestFloor: nextBest,
          towerCurrentFloor: floor + 1,
          towerHighestMilestoneFloor: nextMilestone,
        };
        nextProfile = incrementDailyProgress(
          nextProfile,
          floor % 5 === 0 ? 'bossesDone' : 'missionsDone',
          1
        );
      } else if (config.source.type === 'arena') {
        nextProfile = {
          ...nextProfile,
          arenaWins: nextProfile.arenaWins + 1,
        };
        nextProfile = incrementDailyProgress(nextProfile, 'arenaWins', 1);
      } else if (config.source.type === 'exam') {
        const { examKind, stage } = config.source;
        examStageCleared = stage;
        if (examKind === 'chunin') {
          const nextStage = Math.max(nextProfile.examProgress.chuninStage, stage);
          nextProfile = {
            ...nextProfile,
            examProgress: { ...nextProfile.examProgress, chuninStage: nextStage },
          };
          if (stage === 3 && nextProfile.rank === 'Genin') {
            nextProfile = { ...nextProfile, rank: 'Chunin' };
            examPromotedTo = 'Chunin';
          }
        } else {
          const nextStage = Math.max(nextProfile.examProgress.jouninStage, stage);
          nextProfile = {
            ...nextProfile,
            examProgress: { ...nextProfile.examProgress, jouninStage: nextStage },
          };
          if (stage === 3 && nextProfile.rank === 'Chunin') {
            nextProfile = { ...nextProfile, rank: 'Jounin' };
            examPromotedTo = 'Jounin';
          }
        }
      } else if (config.source.type === 'story') {
        const chapterId = config.source.chapterId;
        const chapter = STORY_CHAPTER_BY_ID[chapterId];
        const prevSp = normalizeStoryProgress(nextProfile.storyProgress);
        const firstClear = !prevSp.completedChapterIds.includes(chapterId);
        const crownedNow = chapterId === 'story_8' && nextProfile.rank !== 'Kage';
        const unlockedKageNow = !prevSp.kageCandidateUnlocked && chapterId === 'story_8';
        storyChapterCleared = chapter?.title ?? chapterId;
        kageCandidateUnlockedNow = unlockedKageNow;
        kageCrownedNow = crownedNow;

        nextProfile = {
          ...nextProfile,
          rank: chapterId === 'story_8' ? 'Kage' : nextProfile.rank,
          storyProgress: {
            ...prevSp,
            completedChapterIds: firstClear
              ? [...prevSp.completedChapterIds, chapterId]
              : prevSp.completedChapterIds,
            kageReputation:
              prevSp.kageReputation + (firstClear ? chapter?.rewardReputation ?? 30 : 0),
            kageCandidateUnlocked: prevSp.kageCandidateUnlocked || chapterId === 'story_8',
          },
        };
        nextProfile = incrementDailyProgress(nextProfile, 'bossesDone', 1);

        if (crownedNow || unlockedKageNow) {
          soundFx.playLevelUp();
          pushToast({
            title: 'DINOBATKAN MENJADI KAGE!',
            description:
              'Naga Badai Merah tumbang! Kuil Prestige Kage kini terbuka di Desa Pemburu.',
            tone: 'levelup',
          });
        } else if (firstClear && chapter) {
          pushToast({
            title: `Kisah Bab ${chapter.chapterNumber} Selesai!`,
            description: `+${chapter.rewardReputation} Reputasi Kage diraih.`,
            tone: 'levelup',
          });
        }
      }

      const legendaryDrops = lootResult.lootDrops.filter((d) => d.rarity === 'legendaris');
      if (legendaryDrops.length > 0) {
        pushToast({
          title: `Drop Legendaris: ${legendaryDrops[0].name} x${legendaryDrops[0].count}!`,
          description: `Keberuntungan ${lootResult.luckSnapshot.totalLuck} (${lootResult.luckSnapshot.tierLabel}) memicu hasil langka.`,
          tone: 'levelup',
        });
      } else if (lootResult.bonusScrolls > 0) {
        pushToast({
          title: `Drop Langka: +${lootResult.bonusScrolls} Gulungan Rahasia!`,
          description: 'Gunakan di Akademi untuk membuka Kinjutsu terlarang.',
          tone: 'levelup',
        });
      }

      if (levelsGained > 0 || petEvolvedNow || examPromotedTo) {
        soundFx.playLevelUp();
        pushToast({
          title: examPromotedTo
            ? `Pangkat Baru: ${examPromotedTo}!`
            : petEvolvedNow
            ? 'Pet Berevolusi Tahap 2!'
            : `Naik +${levelsGained} Level!`,
          description: `Level ${nextProfile.level} · +${levelsGained * 3} Poin Atribut tersedia.`,
          tone: 'levelup',
        });
      }

      updateActiveProfile(nextProfile);

      return {
        won: true,
        xpGained: effectiveXp,
        petXpGained: effectivePetXp,
        goldGained: effectiveGold,
        tpGained: config.rewardTp,
        trophiesGained: config.rewardTrophies ?? 0,
        arenaPointsGained: config.rewardArenaPoints ?? 0,
        jiwaChakraGained: config.rewardJiwaChakra ?? 0,
        scrollsGained: totalScrolls,
        towerFloorCleared,
        bossTierCleared,
        huntStarCleared,
        hunterXpGained,
        hunterRankUpTo,
        levelsGained,
        petLevelsGained,
        petEvolvedNow,
        droppedMaterials: lootResult.droppedMaterials,
        droppedConsumables: lootResult.droppedConsumables,
        lootDrops: lootResult.lootDrops,
        luckSnapshot: lootResult.luckSnapshot,
        pityTriggered: lootResult.pityTriggered,
        monsterClassLabel: lootResult.monsterClassLabel,
        examPromotedTo,
        examStageCleared,
        storyChapterCleared,
        kageCandidateUnlockedNow,
        kageCrownedNow,
        partsBrokenCount,
        brokenPartNames,
      };
    },
    [pushToast, updateActiveProfile]
  );

  let content: ReactNode;

  if (screen === 'title' || (screen !== 'create' && !activeProfile)) {
    content = (
      <TitleScreen
        slots={slots}
        onSelectSlot={handleSelectSlot}
        onCreateInSlot={handleCreateInSlot}
        onDeleteSlot={handleDeleteSlot}
        onImportedSlots={(imported) => setSlots(imported)}
      />
    );
  } else if (screen === 'create') {
    content = (
      <CharacterCreate
        slotId={creatingSlotId}
        onCancel={() => setScreen('title')}
        onConfirm={handleConfirmCharacter}
      />
    );
  } else if (screen === 'battle' && activeProfile && activeBattle) {
    content = (
      <BattleScreen
        key={activeBattle.key}
        profile={activeProfile}
        config={activeBattle.config}
        initialAutoRepeat={activeBattle.autoRepeat}
        onConsumeItem={handleConsumeItem}
        onJutsuUsed={handleJutsuUsed}
        onToggleIdlePrefs={handleToggleIdlePrefs}
        onBattleVictory={handleBattleVictory}
        onAdvanceTowerFloor={handleAdvanceTowerFloor}
        onExitBattle={() => {
          triggerTransition({
            label: 'KEMBALI KE DESA PEMBURU',
            accentColor: '#2A211B',
            onMidpoint: () => {
              setActiveBattle(null);
              setScreen('village');
            },
          });
        }}
      />
    );
  } else {
    content = (
      <VillageHub
        profile={activeProfile!}
        showOfflineWelcome={showOfflineWelcome}
        onDismissOfflineWelcome={() => setShowOfflineWelcome(false)}
        onUpdateProfile={updateActiveProfile}
        onStartBattle={handleStartBattle}
        onReturnToTitle={() => {
          setActiveSlotId(null);
          setScreen('title');
        }}
      />
    );
  }

  return (
    <>
      {content}
      {secretRigLabOpen && (
        <RigRagdollLabModal onClose={() => setSecretRigLabOpen(false)} />
      )}
    </>
  );
}

export default function App() {
  return (
    <VfxProvider>
      <LegendaShinobiApp />
    </VfxProvider>
  );
}
