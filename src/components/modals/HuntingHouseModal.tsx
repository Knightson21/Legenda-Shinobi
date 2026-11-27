import React, { useState } from 'react';
import { Hammer, Skull } from 'lucide-react';
import {
  BOSS_CATALOG,
  ELEMENT_INFO,
  EQUIPMENT_CATALOG,
  MATERIAL_BY_ID,
  MATERIAL_CATALOG,
} from '../../game/catalog';
import { soundFx } from '../../game/sound';
import type { BattleConfig, BossDef, EquipmentDef, NinjaProfile } from '../../game/types';
import { BossEnemySprite } from '../sprites/CreatureSprite';
import { EnemySheetSprite } from '../sprites/EnemySheetSprite';
import { ModalShell } from '../ui/ModalShell';
import { AnimatedCounter, AnimatedToggle, ImpactButton, MotionCard, useVfx } from '../vfx';

interface HuntingHouseModalProps {
  profile: NinjaProfile;
  onUpdateProfile: (next: NinjaProfile) => void;
  onStartBattle: (config: BattleConfig, autoRepeat: boolean) => void;
  onClose: () => void;
}

export const HuntingHouseModal: React.FC<HuntingHouseModalProps> = ({
  profile,
  onUpdateProfile,
  onStartBattle,
  onClose,
}) => {
  const { pushToast } = useVfx();
  const [tab, setTab] = useState<'buru' | 'tempa'>('buru');
  const [autoRepeat, setAutoRepeat] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const craftableGear = EQUIPMENT_CATALOG.filter((e) => e.source === 'boss');

  const launchBoss = (boss: BossDef) => {
    soundFx.playClick();
    const defeatedBefore = profile.defeatedBossIds.includes(boss.id);
    const config: BattleConfig = {
      title: `Perburuan Boss: ${boss.name}`,
      subtitle: boss.description,
      backdrop: boss.backdrop,
      enemies: [boss.enemy, ...(boss.minions ?? [])],
      allowParty: true,
      allowItems: true,
      canAutoRepeat: true,
      rewardXp: boss.rewardXp,
      rewardGold: boss.rewardGold,
      rewardTp: boss.rewardTp,
      dropMaterialId: boss.dropMaterialId,
      dropChance: 1.0,
      dropCountMin: boss.dropCountMin,
      dropCountMax: boss.dropCountMax,
      source: { type: 'boss', bossId: boss.id },
    };
    onStartBattle(config, autoRepeat && defeatedBefore);
  };

  const handleCraft = (eq: EquipmentDef) => {
    if (profile.ownedEquipmentIds.includes(eq.id)) return;
    if (profile.gold < eq.priceGold) return;
    const recipe = eq.craftRecipe ?? [];
    for (const req of recipe) {
      if ((profile.materials[req.materialId] ?? 0) < req.count) return;
    }

    const nextMaterials = { ...profile.materials };
    for (const req of recipe) {
      nextMaterials[req.materialId] = (nextMaterials[req.materialId] ?? 0) - req.count;
    }

    soundFx.playLevelUp();
    onUpdateProfile({
      ...profile,
      gold: profile.gold - eq.priceGold,
      materials: nextMaterials,
      ownedEquipmentIds: [...profile.ownedEquipmentIds, eq.id],
      equipped: {
        ...profile.equipped,
        [eq.slot]: eq.id,
      },
    });
    setNotice(`Berhasil menempa & memasang perlengkapan Boss: ${eq.name}!`);
    pushToast({
      title: 'Penempaan Boss Berhasil!',
      description: `${eq.name} ditempa dan langsung terpasang.`,
      tone: 'levelup',
    });
  };

  return (
    <ModalShell
      title="Rumah Perburuan Boss"
      subtitle="Tantang 6 Boss raksasa untuk mengumpulkan material langka dan menempa senjata legendaris."
      onClose={onClose}
      rightSlot={
        <div className="flex items-center gap-3">
          {tab === 'buru' && (
            <AnimatedToggle
              checked={autoRepeat}
              onChange={(next) => {
                soundFx.playClick();
                setAutoRepeat(next);
              }}
              label="Auto-Repeat"
              activeColor="#15803D"
              className="bg-[#1E293B] text-[#F4F7FB]"
            />
          )}
          <span className="font-mono-num text-sm font-bold text-[#FDE047]">
            <AnimatedCounter value={profile.gold} suffix=" Gold" />
          </span>
        </div>
      }
    >
      {notice && (
        <div className="mb-4 rounded-lg border border-[#15803D] bg-[#EAF7EE] px-4 py-2 text-sm font-semibold text-[#14532D]">
          {notice}
        </div>
      )}

      {/* Tabs + Material Stock Summary */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#CBD5E1] pb-4">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              setTab('buru');
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold cursor-pointer ${
              tab === 'buru' ? 'bg-[#DC2626] text-white' : 'bg-[#E6EDF6] text-[#0F172A]'
            }`}
          >
            <Skull className="h-4 w-4" />
            Daftar Boss Raksasa
          </button>
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              setTab('tempa');
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold cursor-pointer ${
              tab === 'tempa' ? 'bg-[#141D2F] text-[#F4F7FB]' : 'bg-[#E6EDF6] text-[#0F172A]'
            }`}
          >
            <Hammer className="h-4 w-4" />
            Tempa Material Boss
          </button>
        </div>

        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-[#1E293B]">
          {MATERIAL_CATALOG.map((m) => (
            <span key={m.id}>
              {m.name}:{' '}
              <strong className="font-mono-num text-[#B45309]">
                {profile.materials[m.id] ?? 0}
              </strong>
            </span>
          ))}
        </div>
      </div>

      {tab === 'buru' ? (
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {BOSS_CATALOG.map((boss, idx) => {
            const unlocked = profile.level >= boss.minLevel;
            const defeated = profile.defeatedBossIds.includes(boss.id);
            const mat = MATERIAL_BY_ID[boss.dropMaterialId];

            return (
              <MotionCard
                key={boss.id}
                index={idx}
                className="flex flex-col justify-between rounded-xl border border-[#CBD5E1] bg-white p-4"
              >
                <div className="flex gap-4">
                  <div className="flex h-32 w-32 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#1E293B] bg-[#141D2F]">
                    {boss.enemy.spriteId ? (
                      <EnemySheetSprite
                        spriteId={boss.enemy.spriteId}
                        scaleOverride={boss.enemy.spriteScale}
                        size={120}
                      />
                    ) : (
                      <BossEnemySprite visualType={boss.enemy.visualType} size={118} />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-[#475569]">
                      {boss.title} · Min Lv.{boss.minLevel}
                    </div>
                    <h3 className="mt-0.5 font-display text-lg font-bold text-[#0F172A]">
                      {boss.name}
                    </h3>
                    <p className="mt-1 text-xs text-[#475569]">{boss.description}</p>
                    <div className="mt-2 font-mono-num text-xs font-semibold text-[#1E293B]">
                      HP {boss.enemy.maxHp.toLocaleString('id-ID')} · Elemen{' '}
                      {ELEMENT_INFO[boss.enemy.element].name}
                      {boss.minions && boss.minions.length > 0
                        ? ` · +${boss.minions.length} Pengawal`
                        : ''}
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E6EDF6] pt-3">
                  <div className="text-xs">
                    <div className="font-mono-num font-bold text-[#15803D]">
                      +{boss.rewardXp} XP · +{boss.rewardGold} Gold · +{boss.rewardTp} TP
                    </div>
                    <div className="font-semibold text-[#9A3412]">
                      Drop Pasti: {boss.dropCountMin}–{boss.dropCountMax}x {mat?.name}
                    </div>
                  </div>

                  <ImpactButton
                    theme={boss.enemy.element}
                    disabled={!unlocked}
                    onClick={() => launchBoss(boss)}
                    className="px-4 py-2 text-xs"
                  >
                    {unlocked
                      ? autoRepeat && defeated
                        ? 'Auto-Farm Boss'
                        : 'Tantang Boss'
                      : `Butuh Lv.${boss.minLevel}`}
                  </ImpactButton>
                </div>
              </MotionCard>
            );
          })}
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
          {craftableGear.map((eq) => {
            const owned = profile.ownedEquipmentIds.includes(eq.id);
            const equipped = profile.equipped[eq.slot] === eq.id;
            const recipe = eq.craftRecipe ?? [];
            const hasMaterials = recipe.every(
              (r) => (profile.materials[r.materialId] ?? 0) >= r.count
            );
            const canCraft = !owned && profile.gold >= eq.priceGold && hasMaterials;

            return (
              <div
                key={eq.id}
                className="flex flex-col justify-between rounded-xl border border-[#CBD5E1] bg-white p-4"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-[#475569]">
                    <span className="capitalize font-bold">
                      {eq.slot} Boss · Min Lv.{eq.minLevel}
                    </span>
                    <span className="font-mono-num font-bold text-[#B45309]">
                      Biaya Tempa: {eq.priceGold.toLocaleString('id-ID')} Gold
                    </span>
                  </div>
                  <h3 className="mt-1 font-display text-base font-bold text-[#0F172A]">
                    {eq.name}
                  </h3>
                  <p className="mt-1 text-xs text-[#475569]">{eq.description}</p>

                  <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 font-mono-num text-xs font-semibold text-[#15803D]">
                    {eq.bonusDamage > 0 && <span>+{eq.bonusDamage} Serangan</span>}
                    {eq.bonusMaxHp > 0 && <span>+{eq.bonusMaxHp} HP</span>}
                    {eq.bonusMaxCp > 0 && <span>+{eq.bonusMaxCp} CP</span>}
                    {eq.bonusCrit > 0 && <span>+{eq.bonusCrit}% Kritis</span>}
                    {eq.bonusSpeed > 0 && <span>+{eq.bonusSpeed} Cepat</span>}
                  </div>

                  <div className="mt-2.5 text-xs text-[#1E293B]">
                    Bahan:{' '}
                    {recipe.map((r) => {
                      const have = profile.materials[r.materialId] ?? 0;
                      const ok = have >= r.count;
                      return (
                        <span
                          key={r.materialId}
                          className={`mr-3 font-semibold ${ok ? 'text-[#15803D]' : 'text-[#B91C1C]'}`}
                        >
                          {MATERIAL_BY_ID[r.materialId]?.name} ({have}/{r.count})
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-[#E6EDF6] pt-3">
                  {owned ? (
                    <span className="text-xs font-bold text-[#15803D]">
                      {equipped ? 'Sedang Dipakai' : 'Sudah Ditempa (cek Profil)'}
                    </span>
                  ) : (
                    <>
                      <span className="text-xs text-[#475569]">
                        {hasMaterials ? 'Material lengkap' : 'Kumpulkan drop Boss'}
                      </span>
                      <ImpactButton
                        theme="emas"
                        disabled={!canCraft}
                        onClick={() => handleCraft(eq)}
                        className="px-4 py-2 text-xs"
                      >
                        Tempa Sekarang
                      </ImpactButton>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </ModalShell>
  );
};
