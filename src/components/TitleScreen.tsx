import React, { useRef, useState } from 'react';
import { Download, Plus, Sparkles, Trash2, Upload, Volume2, VolumeX } from 'lucide-react';
import { ASSET_IMAGES, ELEMENT_INFO } from '../game/catalog';
import {
  calculateIdlePreview,
  exportAllSavesJson,
  formatDurationId,
  importAllSavesJson,
  resolvePlayerEquipmentVisuals,
  type SaveSlotsRecord,
} from '../game/engine';
import { getReincarnationTitle } from '../game/reincarnationSystem';
import { soundFx } from '../game/sound';
import type { NinjaProfile } from '../game/types';
import { ShinobiSprite } from './sprites/ShinobiSprite';
import {
  AnimatedCounter,
  ImpactButton,
  MotionCard,
  SakugaButton,
  VFX_QUALITY_LABELS,
  useVfx,
} from './vfx';
import { SakugaGalleryModal } from './vfx/SakugaGalleryModal';

interface TitleScreenProps {
  slots: SaveSlotsRecord;
  onSelectSlot: (profile: NinjaProfile) => void;
  onCreateInSlot: (slotId: number) => void;
  onDeleteSlot: (slotId: number) => void;
  onImportedSlots: (slots: SaveSlotsRecord) => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  slots,
  onSelectSlot,
  onCreateInSlot,
  onDeleteSlot,
  onImportedSlots,
}) => {
  const { quality, cycleQuality, pushToast } = useVfx();
  const [confirmDeleteSlot, setConfirmDeleteSlot] = useState<number | null>(null);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [muted, setMuted] = useState(soundFx.isMuted());
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleExport = () => {
    soundFx.playCoin();
    const json = exportAllSavesJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ninja-pemburu-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({
      title: 'Cadangan Save Diunduh',
      description: 'File JSON cadangan karakter berhasil disimpan ke perangkatmu.',
      tone: 'sukses',
    });
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      const result = importAllSavesJson(text);
      if (result.ok && result.slots) {
        soundFx.playCoin();
        onImportedSlots(result.slots);
        pushToast({
          title: 'Save Offline Dipulihkan',
          description: 'Seluruh slot karakter dari file cadangan berhasil dimuat.',
          tone: 'sukses',
        });
      } else {
        soundFx.playDefeat();
        pushToast({
          title: 'Gagal Mengimpor Save',
          description: result.error ?? 'Format file JSON tidak dikenali.',
          tone: 'gagal',
        });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center bg-[#0B1120] p-4 sm:p-6">
      <div className="relative w-full max-w-6xl overflow-hidden rounded-2xl border-2 border-[#1E293B] bg-[#141D2F] shadow-2xl">
        {/* Background Village Illustration with measured Navy scrim */}
        <div className="relative min-h-[640px] w-full">
          <img
            src={ASSET_IMAGES.village}
            alt="Pemandangan Desa Pemburu"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0B1120]/88 via-[#141D2F]/68 to-[#0B1120]/94" />

          {/* Foreground Content */}
          <div className="relative z-10 flex min-h-[640px] flex-col justify-between p-6 sm:p-10">
            {/* Top Row */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm font-semibold text-[#CBD5E1]">
                Desa Pemburu · Penyimpanan Lokal 100% Offline
              </div>
              <div className="flex flex-wrap items-center gap-2">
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
                  Galeri Sakuga VFX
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
                  onClick={handleExport}
                >
                  <Download className="h-3.5 w-3.5" />
                  Ekspor Save
                </SakugaButton>

                <SakugaButton
                  variant="cedar"
                  size="sm"
                  onClick={() => {
                    soundFx.playClick();
                    fileInputRef.current?.click();
                  }}
                >
                  <Upload className="h-3.5 w-3.5" />
                  Impor Save
                </SakugaButton>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json"
                  onChange={handleImportFile}
                  className="hidden"
                />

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
            </div>

            {/* Center Title Hero */}
            <div className="my-8 max-w-2xl">
              <h1 className="font-display text-4xl font-extrabold tracking-tight text-white sm:text-6xl text-balance">
                Ninja Pemburu
              </h1>
              <p className="mt-3 text-base leading-relaxed text-[#CBD5E1] sm:text-lg">
                RPG shinobi &amp; perburuan monster 100% offline. Buru Boss raksasa dengan sistem
                pecah bagian tubuh, tempa &amp; desain 5 slot zirah kustom, tuntaskan kisah hingga
                menjadi Kage, lalu tempuh jalur Prestige abadi.
              </p>
            </div>

            {/* 3 Save Slots Grid */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {[0, 1, 2].map((slotId) => {
                const profile = slots[slotId];
                if (!profile) {
                  return (
                    <MotionCard
                      key={slotId}
                      index={slotId}
                      className="flex flex-col items-center justify-between rounded-xl border-2 border-dashed border-[#334155] bg-[#141D2F]/88 p-5 text-center"
                    >
                      <div className="text-xs font-semibold text-[#94A3B8]">
                        Slot Karakter {slotId + 1} · Kosong
                      </div>
                      <div className="my-6 flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#334155] bg-[#0B1120]/70 text-[#94A3B8]">
                        <Plus className="h-8 w-8" />
                      </div>
                      <SakugaButton
                        variant="primary"
                        className="w-full"
                        sparkOnClick
                        sparkTheme="api"
                        onClick={() => {
                          soundFx.playClick();
                          onCreateInSlot(slotId);
                        }}
                      >
                        Buat Shinobi Baru
                      </SakugaButton>
                    </MotionCard>
                  );
                }

                const gearVisuals = resolvePlayerEquipmentVisuals(profile);
                const idlePreview = calculateIdlePreview(profile);
                const reincCount = profile.reincarnation?.count ?? 0;

                return (
                  <MotionCard
                    key={slotId}
                    index={slotId}
                    className="parchment-panel flex flex-col justify-between rounded-xl p-5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#475569]">
                          Slot {slotId + 1} · {profile.rank} · Elemen{' '}
                          {ELEMENT_INFO[profile.primaryElement].name}
                        </div>
                        <h3 className="mt-0.5 font-display text-xl font-bold text-[#0F172A] truncate">
                          {profile.name}
                        </h3>
                        {reincCount > 0 && (
                          <div className="text-[11px] font-extrabold text-[#7E22CE]">
                            P{reincCount} · {getReincarnationTitle(reincCount)}
                          </div>
                        )}
                      </div>
                      <span className="font-mono-num text-sm font-bold text-[#DC2626] shrink-0">
                        Lv.{profile.level}
                      </span>
                    </div>

                    <div className="my-3 flex items-center gap-4">
                      <div className="blueprint-grid-bg flex h-32 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#CBD5E1]">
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
                          vambraceAuraColor={gearVisuals.vambraceAuraColor}
                          vambraceTier={gearVisuals.vambraceTier}
                          greavesStyle={gearVisuals.greavesStyle}
                          greavesPrimaryColor={gearVisuals.greavesPrimaryColor}
                          greavesAccentColor={gearVisuals.greavesAccentColor}
                          greavesAuraColor={gearVisuals.greavesAuraColor}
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
                          reincarnationCount={reincCount}
                          size={120}
                        />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1.5 text-xs text-[#334155]">
                        <div className="flex justify-between">
                          <span>Gold</span>
                          <AnimatedCounter
                            value={profile.gold}
                            className="font-bold text-[#B45309]"
                          />
                        </div>
                        <div className="flex justify-between">
                          <span>Poin Bakat</span>
                          <AnimatedCounter value={profile.tp} suffix=" TP" className="font-bold" />
                        </div>
                        <div className="flex justify-between">
                          <span>Menara Abadi</span>
                          <span className="font-mono-num font-bold text-[#7E22CE]">
                            Lt.{profile.towerBestFloor ?? 0}
                          </span>
                        </div>
                        {idlePreview.cappedSeconds >= 60 && (
                          <div className="pt-1 text-xs font-semibold text-[#16A34A]">
                            Hasil Idle siap: {formatDurationId(idlePreview.cappedSeconds)}
                          </div>
                        )}
                      </div>
                    </div>

                    {confirmDeleteSlot === slotId ? (
                      <div className="flex items-center gap-2 pt-2 border-t border-[#CBD5E1]">
                        <span className="text-xs font-semibold text-[#DC2626]">Hapus slot ini?</span>
                        <SakugaButton
                          variant="danger"
                          size="sm"
                          className="ml-auto"
                          onClick={() => {
                            soundFx.playClick();
                            onDeleteSlot(slotId);
                            setConfirmDeleteSlot(null);
                          }}
                        >
                          Ya, Hapus
                        </SakugaButton>
                        <SakugaButton
                          variant="secondary"
                          size="sm"
                          onClick={() => setConfirmDeleteSlot(null)}
                        >
                          Batal
                        </SakugaButton>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 pt-2 border-t border-[#CBD5E1]">
                        <ImpactButton
                          theme={profile.primaryElement}
                          className="flex-1"
                          onClick={() => {
                            soundFx.playClick();
                            onSelectSlot(profile);
                          }}
                        >
                          Masuk Desa
                        </ImpactButton>
                        <SakugaButton
                          variant="secondary"
                          size="sm"
                          className="!h-10 !w-10 !p-0 hover:!bg-[#FEE2E2] hover:!text-[#B91C1C]"
                          onClick={() => {
                            soundFx.playClick();
                            setConfirmDeleteSlot(slotId);
                          }}
                          aria-label={`Hapus karakter ${profile.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </SakugaButton>
                      </div>
                    )}
                  </MotionCard>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {galleryOpen && <SakugaGalleryModal onClose={() => setGalleryOpen(false)} />}
    </div>
  );
};
