/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useRef, useState } from 'react';
import { BattleScreen } from './components/battle/BattleScreen';
import { CharacterCreate } from './components/CharacterCreate';
import { TitleScreen } from './components/TitleScreen';
import { VillageHub } from './components/VillageHub';
import { VfxProvider, useVfx } from './components/vfx';
import {
  applyXpAndRewards,
  calculateIdlePreview,
  createNewNinjaProfile,
  deleteSaveSlot,
  loadAllSaveSlots,
  saveProfileToSlot,
  type SaveSlotsRecord,
} from './game/engine';
import { soundFx } from './game/sound';
import type {
  AppearanceConfig,
  BattleConfig,
  BattleResultSummary,
  ElementType,
  NinjaProfile,
  NinjaRank,
} from './game/types';

type AppScreen = 'title' | 'create' | 'village' | 'battle';

function LegendaShinobiApp() {
  const { triggerTransition, pushToast } = useVfx();

  const [slots, setSlots] = useState<SaveSlotsRecord>(() => loadAllSaveSlots());
  const [screen, setScreen] = useState<AppScreen>('title');
  const [creatingSlotId, setCreatingSlotId] = useState<number>(0);
  const [activeSlotId, setActiveSlotId] = useState<number | null>(null);
  const [showOfflineWelcome, setShowOfflineWelcome] = useState(false);

  const [activeBattle, setActiveBattle] = useState<{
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
      label: `MEMASUKI DESA DAUN MERAH`,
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
    triggerTransition({
      label: config.source.type === 'boss' ? 'PERBURUAN BOSS DIMULAI!' : 'MEMASUKI ARENA PERTARUNGAN',
      accentColor: config.source.type === 'boss' ? '#991B1B' : '#C9342B',
      onMidpoint: () => {
        setActiveBattle({ config, autoRepeat });
        setScreen('battle');
      },
    });
  };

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

  const handleBattleVictory = useCallback(
    (config: BattleConfig): BattleResultSummary => {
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

      const droppedMaterials: { materialId: string; count: number }[] = [];
      if (config.dropMaterialId) {
        const chance = config.dropChance ?? 1;
        if (Math.random() <= chance) {
          const min = config.dropCountMin ?? 1;
          const max = config.dropCountMax ?? 1;
          const count = min + Math.floor(Math.random() * (max - min + 1));
          droppedMaterials.push({ materialId: config.dropMaterialId, count });
        }
      }

      const petXpGained = current.activePetSpeciesId
        ? Math.round(config.rewardXp * 0.65)
        : 0;

      const { updated, levelsGained, petLevelsGained, petEvolvedNow } = applyXpAndRewards(
        current,
        {
          xp: config.rewardXp,
          petXp: petXpGained,
          gold: config.rewardGold,
          tp: config.rewardTp,
          trophies: config.rewardTrophies ?? 0,
          arenaPoints: config.rewardArenaPoints ?? 0,
          materials: droppedMaterials,
        }
      );

      let nextProfile: NinjaProfile = { ...updated };
      let examPromotedTo: NinjaRank | undefined;
      let examStageCleared: number | undefined;

      if (config.source.type === 'mission') {
        if (!nextProfile.completedMissionIds.includes(config.source.missionId)) {
          nextProfile = {
            ...nextProfile,
            completedMissionIds: [...nextProfile.completedMissionIds, config.source.missionId],
          };
        }
      } else if (config.source.type === 'boss') {
        if (!nextProfile.defeatedBossIds.includes(config.source.bossId)) {
          nextProfile = {
            ...nextProfile,
            defeatedBossIds: [...nextProfile.defeatedBossIds, config.source.bossId],
          };
        }
      } else if (config.source.type === 'arena') {
        nextProfile = {
          ...nextProfile,
          arenaWins: nextProfile.arenaWins + 1,
        };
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
        xpGained: config.rewardXp,
        petXpGained,
        goldGained: config.rewardGold,
        tpGained: config.rewardTp,
        trophiesGained: config.rewardTrophies ?? 0,
        arenaPointsGained: config.rewardArenaPoints ?? 0,
        levelsGained,
        petLevelsGained,
        petEvolvedNow,
        droppedMaterials,
        examPromotedTo,
        examStageCleared,
      };
    },
    [pushToast, updateActiveProfile]
  );

  if (screen === 'title' || (screen !== 'create' && !activeProfile)) {
    return (
      <TitleScreen
        slots={slots}
        onSelectSlot={handleSelectSlot}
        onCreateInSlot={handleCreateInSlot}
        onDeleteSlot={handleDeleteSlot}
        onImportedSlots={(imported) => setSlots(imported)}
      />
    );
  }

  if (screen === 'create') {
    return (
      <CharacterCreate
        slotId={creatingSlotId}
        onCancel={() => setScreen('title')}
        onConfirm={handleConfirmCharacter}
      />
    );
  }

  if (screen === 'battle' && activeProfile && activeBattle) {
    return (
      <BattleScreen
        profile={activeProfile}
        config={activeBattle.config}
        initialAutoRepeat={activeBattle.autoRepeat}
        onConsumeItem={handleConsumeItem}
        onToggleIdlePrefs={handleToggleIdlePrefs}
        onBattleVictory={handleBattleVictory}
        onExitBattle={() => {
          triggerTransition({
            label: 'KEMBALI KE DESA DAUN MERAH',
            accentColor: '#2A211B',
            onMidpoint: () => {
              setActiveBattle(null);
              setScreen('village');
            },
          });
        }}
      />
    );
  }

  return (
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

export default function App() {
  return (
    <VfxProvider>
      <LegendaShinobiApp />
    </VfxProvider>
  );
}
