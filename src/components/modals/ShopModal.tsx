import React, { useState } from 'react';
import { CONSUMABLE_CATALOG, EQUIPMENT_CATALOG } from '../../game/catalog';
import { soundFx } from '../../game/sound';
import type { ConsumableDef, EquipmentDef, EquipmentSlot, NinjaProfile } from '../../game/types';
import { ModalShell } from '../ui/ModalShell';
import { AnimatedCounter, MotionCard, SakugaButton, useVfx } from '../vfx';

interface ShopModalProps {
  profile: NinjaProfile;
  onUpdateProfile: (next: NinjaProfile) => void;
  onClose: () => void;
}

type ShopTab = EquipmentSlot | 'item';

export const ShopModal: React.FC<ShopModalProps> = ({
  profile,
  onUpdateProfile,
  onClose,
}) => {
  const { pushToast } = useVfx();
  const [tab, setTab] = useState<ShopTab>('senjata');
  const [feedback, setFeedback] = useState<string | null>(null);

  const shopEquipment = EQUIPMENT_CATALOG.filter(
    (e) => e.source === 'toko' && e.slot === tab && e.priceGold > 0
  );

  const buyEquipment = (eq: EquipmentDef) => {
    if (profile.ownedEquipmentIds.includes(eq.id)) return;
    if (profile.gold < eq.priceGold || profile.level < eq.minLevel) return;
    soundFx.playCoin();
    onUpdateProfile({
      ...profile,
      gold: profile.gold - eq.priceGold,
      ownedEquipmentIds: [...profile.ownedEquipmentIds, eq.id],
      equipped: {
        ...profile.equipped,
        [eq.slot]: eq.id,
      },
    });
    setFeedback(`Berhasil membeli dan memasang ${eq.name}!`);
    pushToast({
      title: 'Pembelian Berhasil',
      description: `${eq.name} dibeli dan langsung dipasang.`,
      tone: 'sukses',
    });
  };

  const equipOwned = (eq: EquipmentDef) => {
    soundFx.playClick();
    onUpdateProfile({
      ...profile,
      equipped: {
        ...profile.equipped,
        [eq.slot]: eq.id,
      },
    });
    setFeedback(`${eq.name} kini dipakai.`);
    pushToast({
      title: 'Perlengkapan Dipasang',
      description: `${eq.name} kini dipakai.`,
      tone: 'info',
    });
  };

  const buyConsumable = (item: ConsumableDef, qty: number) => {
    const total = item.priceGold * qty;
    if (profile.gold < total) return;
    soundFx.playCoin();
    onUpdateProfile({
      ...profile,
      gold: profile.gold - total,
      consumables: {
        ...profile.consumables,
        [item.id]: (profile.consumables[item.id] ?? 0) + qty,
      },
    });
    setFeedback(`Membeli ${qty}x ${item.name}.`);
    pushToast({
      title: 'Item Ditambahkan',
      description: `Berhasil membeli ${qty}x ${item.name}.`,
      tone: 'sukses',
    });
  };

  return (
    <ModalShell
      title="Toko Senjata & Perlengkapan Desa"
      subtitle="Tingkatkan senjata, kostum, aksesori punggung, serta persediaan ramuan pertarungan."
      onClose={onClose}
      rightSlot={
        <div className="font-mono-num text-sm font-bold text-[#FDE047]">
          <AnimatedCounter value={profile.gold} suffix=" Gold" />
        </div>
      }
    >
      {feedback && (
        <div className="mb-4 rounded-lg border border-[#15803D] bg-[#EAF7EE] px-4 py-2 text-sm font-semibold text-[#14532D]">
          {feedback}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#CBD5E1] pb-4">
        {[
          { id: 'senjata' as ShopTab, label: 'Senjata' },
          { id: 'kostum' as ShopTab, label: 'Kostum Shinobi' },
          { id: 'punggung' as ShopTab, label: 'Aksesori Punggung' },
          { id: 'item' as ShopTab, label: 'Ramuan & Item' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              soundFx.playClick();
              setTab(t.id);
            }}
            className={`rounded-lg px-4 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              tab === t.id
                ? 'bg-[#141D2F] text-[#F4F7FB]'
                : 'bg-[#E6EDF6] text-[#0F172A] hover:bg-[#DCE6F2]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'item' ? (
        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
          {CONSUMABLE_CATALOG.map((item, idx) => {
            const owned = profile.consumables[item.id] ?? 0;
            return (
              <MotionCard
                key={item.id}
                index={idx}
                className="flex flex-col justify-between rounded-xl border border-[#CBD5E1] bg-white p-4"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-[#475569]">
                    <span className="font-mono-num font-bold text-[#B45309]">
                      {item.priceGold} Gold / buah
                    </span>
                    <span className="font-mono-num font-bold">Dimiliki: {owned}</span>
                  </div>
                  <h3 className="mt-1 font-display text-base font-bold text-[#0F172A]">
                    {item.name}
                  </h3>
                  <p className="mt-1 text-xs text-[#475569]">{item.description}</p>
                </div>

                <div className="mt-4 flex items-center gap-2 border-t border-[#E6EDF6] pt-3">
                  <SakugaButton
                    variant="primary"
                    size="sm"
                    sparkOnClick
                    sparkTheme="emas"
                    disabled={profile.gold < item.priceGold}
                    onClick={() => buyConsumable(item, 1)}
                    className="flex-1"
                  >
                    Beli 1
                  </SakugaButton>
                  <SakugaButton
                    variant="cedar"
                    size="sm"
                    sparkOnClick
                    sparkTheme="emas"
                    disabled={profile.gold < item.priceGold * 5}
                    onClick={() => buyConsumable(item, 5)}
                    className="flex-1"
                  >
                    Beli 5 ({(item.priceGold * 5).toLocaleString('id-ID')}G)
                  </SakugaButton>
                </div>
              </MotionCard>
            );
          })}
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
          {shopEquipment.map((eq, idx) => {
            const owned = profile.ownedEquipmentIds.includes(eq.id);
            const equipped = profile.equipped[eq.slot] === eq.id;
            const meetsLv = profile.level >= eq.minLevel;

            return (
              <MotionCard
                key={eq.id}
                index={idx}
                className={`flex flex-col justify-between rounded-xl border p-4 ${
                  equipped
                    ? 'border-[#DC2626] bg-[#FEF2F2]/75'
                    : 'border-[#CBD5E1] bg-white'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-[#475569]">
                    <span>Min Lv.{eq.minLevel}</span>
                    <span className="font-mono-num font-bold text-[#B45309]">
                      {eq.priceGold.toLocaleString('id-ID')} Gold
                    </span>
                  </div>
                  <h3 className="mt-1 font-display text-base font-bold text-[#0F172A]">
                    {eq.name}
                  </h3>
                  <p className="mt-1 text-xs text-[#475569]">{eq.description}</p>

                  <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 font-mono-num text-xs font-semibold text-[#15803D]">
                    {eq.bonusDamage > 0 && <span>+{eq.bonusDamage} Serangan</span>}
                    {eq.bonusMaxHp > 0 && <span>+{eq.bonusMaxHp} HP</span>}
                    {eq.bonusMaxCp > 0 && <span>+{eq.bonusMaxCp} CP</span>}
                    {eq.bonusCrit > 0 && <span>+{eq.bonusCrit}% Kritis</span>}
                    {eq.bonusDodge > 0 && <span>+{eq.bonusDodge}% Hindar</span>}
                    {eq.bonusSpeed > 0 && <span>+{eq.bonusSpeed} Cepat</span>}
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-[#E6EDF6] pt-3">
                  {owned ? (
                    <>
                      <span className="text-xs font-bold text-[#15803D]">
                        {equipped ? 'Sedang Dipakai' : 'Sudah Dimiliki'}
                      </span>
                      {!equipped && (
                        <SakugaButton
                          variant="cedar"
                          size="sm"
                          onClick={() => equipOwned(eq)}
                        >
                          Pakai
                        </SakugaButton>
                      )}
                    </>
                  ) : (
                    <>
                      <span className="text-xs text-[#475569]">
                        {meetsLv ? 'Tersedia dibeli' : `Terbuka di Lv.${eq.minLevel}`}
                      </span>
                      <SakugaButton
                        variant="primary"
                        size="sm"
                        sparkOnClick
                        sparkTheme="emas"
                        disabled={!meetsLv || profile.gold < eq.priceGold}
                        onClick={() => buyEquipment(eq)}
                      >
                        Beli &amp; Pakai
                      </SakugaButton>
                    </>
                  )}
                </div>
              </MotionCard>
            );
          })}
        </div>
      )}
    </ModalShell>
  );
};
