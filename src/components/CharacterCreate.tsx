import React, { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { ELEMENT_INFO } from '../game/catalog';
import {
  DEFAULT_APPEARANCE,
  FACE_STYLE_CATALOG,
  HAIRSTYLE_CATALOG,
  getElementDefaultAccent,
  normalizeAppearance,
} from '../game/customization';
import { soundFx } from '../game/sound';
import type { AppearanceConfig, ElementType } from '../game/types';
import { AppearanceCustomizerTabs } from './sprites/AppearanceCustomizerTabs';
import { ShinobiSprite } from './sprites/ShinobiSprite';
import { ShinobiBustPortrait } from './sprites/ShinobiBustPortrait';
import type { RigAnimState } from './sprites/shinobiRigEngine';
import { PixiCharacterAuraCanvas } from './pixi/PixiCharacterAuraCanvas';
import { EnergyEffect, ImpactButton, ParticleBurst, SakugaButton, useVfx } from './vfx';

interface CharacterCreateProps {
  slotId: number;
  onCancel: () => void;
  onConfirm: (name: string, element: ElementType, appearance: AppearanceConfig) => void;
}

const ELEMENTS: ElementType[] = ['angin', 'api', 'petir', 'air', 'tanah'];

export const CharacterCreate: React.FC<CharacterCreateProps> = ({
  slotId,
  onCancel,
  onConfirm,
}) => {
  const { pushToast, characterVisualMode, setCharacterVisualMode } = useVfx();
  const [name, setName] = useState('');
  const [element, setElement] = useState<ElementType>('angin');
  const [elementBurstKey, setElementBurstKey] = useState(0);
  const [appearance, setAppearance] = useState<AppearanceConfig>(() => ({
    ...DEFAULT_APPEARANCE,
    outfitAccentColor: getElementDefaultAccent('angin'),
  }));
  const [error, setError] = useState<string | null>(null);
  const [errorShakeKey, setErrorShakeKey] = useState(0);
  const [previewPose, setPreviewPose] = useState<RigAnimState>('idle');
  const [poseReplayKey, setPoseReplayKey] = useState(0);
  const [stageView, setStageView] = useState<'rig' | 'bust'>('rig');

  const normApp = normalizeAppearance(appearance);
  const activeEl = ELEMENT_INFO[element];

  const handleElementSelect = (nextEl: ElementType) => {
    soundFx.playClick();
    const prevDefault = getElementDefaultAccent(element);
    const nextDefault = getElementDefaultAccent(nextEl);
    setElement(nextEl);
    setElementBurstKey((k) => k + 1);
    setAppearance((prev) => {
      const p = normalizeAppearance(prev);
      if (p.outfitAccentColor.toLowerCase() === prevDefault.toLowerCase()) {
        return { ...p, outfitAccentColor: nextDefault };
      }
      return p;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      soundFx.playDefeat();
      setError('Nama Shinobi minimal 2 huruf.');
      setErrorShakeKey((k) => k + 1);
      pushToast({
        title: 'Nama Belum Valid',
        description: 'Isi nama Shinobi minimal 2 huruf sebelum mendaftar.',
        tone: 'gagal',
      });
      return;
    }
    soundFx.playLevelUp();
    onConfirm(trimmed, element, normApp);
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[#140F0D] p-4 sm:p-6">
      <div className="parchment-panel w-full max-w-6xl overflow-hidden rounded-2xl border-2 border-[#D9A74A]/70">
        {/* Oriental Lacquer Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#D9A74A]/55 bg-gradient-to-b from-[#2A1E1B] to-[#1A1311] px-6 py-4 text-[#F8EFE2]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs font-semibold text-[#D6C3AC]">
              <span>Lembar Kustomisasi Shinobi 3/4</span>
              <span aria-hidden="true">·</span>
              <span>Slot {slotId + 1}</span>
              <span aria-hidden="true">·</span>
              <span style={{ color: activeEl.color }} className="font-bold">
                Elemen {activeEl.name}
              </span>
            </div>
            <h1 className="mt-0.5 font-display text-2xl font-extrabold tracking-tight text-[#FDF6E7]">
              {name.trim() || 'Pendaftaran Shinobi Baru'}
            </h1>
          </div>

          <SakugaButton
            variant="cedar"
            size="sm"
            onClick={() => {
              soundFx.playClick();
              onCancel();
            }}
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali
          </SakugaButton>
        </div>

        {/* 2-Column Blueprint Layout */}
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 items-stretch gap-6 bg-[#F4F7FB] p-6 lg:grid-cols-12"
        >
          {/* Left 3/4 Athletic Shinobi Preview Stage */}
          <div className="flex flex-col justify-between lg:col-span-4">
            <EnergyEffect theme={element} intensity="sedang">
              <div className="blueprint-grid-bg relative flex min-h-[440px] flex-col items-center justify-between overflow-hidden rounded-xl border-2 border-[#1E1614] px-4 py-5">
                {/* 5-Head Proportion Ruler Lines */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-6 left-3 flex flex-col justify-between border-l border-[#94A3B8]/60 pl-2 text-[10px] font-mono-num text-[#64748B]"
                >
                  <span>5 Kepala</span>
                  <span>3/4 Samping</span>
                  <span>Proporsi</span>
                  <span>Atletis</span>
                  <span>0 cm</span>
                </div>

                <div className="pointer-events-none absolute inset-x-10 top-12 bottom-16 flex flex-col justify-between">
                  {[0, 1, 2, 3, 4].map((line) => (
                    <div key={line} className="w-full border-t border-dashed border-[#94A3B8]/35" />
                  ))}
                </div>

                {/* PixiJS v8 WebGL Live Elemental Aura */}
                <PixiCharacterAuraCanvas element={element} intensity="sedang" className="z-[2]" />

                {/* Stage Mode Switchers (PixiJS Rig vs Splash HD + Full-Body vs Bust-Up) */}
                <div className="relative z-10 flex w-full flex-wrap items-center justify-between gap-1.5">
                  <div className="flex rounded-lg border border-[#CBD5E1] bg-white/90 p-0.5">
                    {(
                      [
                        { id: 'pixi_rig', label: 'Rig 3/4' },
                        { id: 'anime_hd', label: 'Splash HD' },
                      ] as const
                    ).map((mode) => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => {
                          soundFx.playClick();
                          setCharacterVisualMode(mode.id);
                        }}
                        className={`rounded-md px-2 py-1 text-[10px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                          characterVisualMode === mode.id
                            ? 'bg-[#DC2626] text-white'
                            : 'text-[#475569] hover:text-[#0F172A]'
                        }`}
                      >
                        {mode.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex rounded-lg border border-[#CBD5E1] bg-white/90 p-0.5">
                    {(
                      [
                        { id: 'rig', label: 'Full-Body' },
                        { id: 'bust', label: 'Bust-Up' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          soundFx.playClick();
                          setStageView(m.id);
                        }}
                        className={`rounded-md px-2 py-1 text-[10px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                          stageView === m.id
                            ? 'bg-[#1E1614] text-[#FDE047]'
                            : 'text-[#475569] hover:text-[#0F172A]'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Live 3/4 Shinobi Full-Body or Bust-Up */}
                <div className="relative z-10 mt-1 flex flex-1 items-center justify-center w-full">
                  <ParticleBurst burstKey={elementBurstKey} theme={element} count={12} radius={86} />
                  {stageView === 'rig' ? (
                    <>
                      <ShinobiSprite
                        appearance={normApp}
                        element={element}
                        outfitPrimary={normApp.outfitPrimaryColor}
                        outfitAccent={normApp.outfitAccentColor}
                        weaponStyle="kunai"
                        animState={previewPose}
                        rigOptions={{ replayKey: poseReplayKey }}
                        size={268}
                      />

                      {/* Close-Up Wajah 3/4 Inset Frame */}
                      <div className="absolute right-0 bottom-1 flex flex-col items-center rounded-xl border-2 border-[#1E1614] bg-[#FAF3E4]/95 p-1.5 shadow-md">
                        <span className="text-[9px] font-extrabold uppercase tracking-wide text-[#5C473B]">
                          Wajah 3/4
                        </span>
                        <ShinobiSprite
                          appearance={normApp}
                          element={element}
                          portraitOnly
                          staticPreview
                          size={76}
                        />
                      </div>
                    </>
                  ) : (
                    <div className="overflow-hidden rounded-xl border-2 border-[#1E1614] shadow-lg">
                      <ShinobiBustPortrait
                        appearance={normApp}
                        element={element}
                        outfitPrimary={normApp.outfitPrimaryColor}
                        outfitAccent={normApp.outfitAccentColor}
                        expression="serius"
                        size={230}
                      />
                    </div>
                  )}
                </div>

                {/* Live Pose Preview Bar (Idle / Attack / Cast / Win — Ninja Run is battle-only) */}
                {stageView === 'rig' && (
                  <div className="relative z-10 mt-1 flex w-full items-center justify-center gap-1.5">
                    {(
                      [
                        { id: 'idle', label: 'Siaga' },
                        { id: 'attack', label: 'Serang' },
                        { id: 'cast', label: 'Jurus' },
                        { id: 'win', label: 'Menang' },
                      ] as const
                    ).map((pose) => {
                      const active = previewPose === pose.id;
                      return (
                        <button
                          key={pose.id}
                          type="button"
                          onClick={() => {
                            if (pose.id === 'attack') soundFx.playSlash();
                            else if (pose.id === 'cast') soundFx.playJutsu(element);
                            else soundFx.playClick();
                            setPreviewPose(pose.id);
                            setPoseReplayKey((k) => k + 1);
                          }}
                          className={`rounded-md border px-2.5 py-1 text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                            active
                              ? 'border-[#DC2626] bg-[#DC2626] text-white'
                              : 'border-[#CBD5E1] bg-white/90 text-[#1E293B] hover:border-[#64748B] hover:bg-white'
                          }`}
                        >
                          {pose.label}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Character Spec Footer inside Stage */}
                <div className="relative z-10 mt-2.5 w-full rounded-lg border border-[#574238] bg-[#1E1614] px-3.5 py-2.5 text-[#F8EFE2]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-base font-bold truncate">
                      {name.trim() || 'Shinobi Baru'}
                    </span>
                    <span className="text-xs font-bold text-[#FDE047] whitespace-nowrap">
                      Genin · {activeEl.name}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] font-semibold text-[#D6C3AC]">
                    Wajah:{' '}
                    <span className="text-white">
                      {FACE_STYLE_CATALOG[normApp.faceStyle]?.name}
                    </span>{' '}
                    · Rambut:{' '}
                    <span className="text-white">
                      {HAIRSTYLE_CATALOG[normApp.hairStyle]?.name}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#CBD5E1]">{activeEl.statHint}</p>
                </div>
              </div>
            </EnergyEffect>

            <div className="mt-4 rounded-xl border border-[#CBD5E1] bg-white p-4 text-xs text-[#334155]">
              <div className="font-display text-sm font-bold text-[#0F172A]">
                Perlengkapan &amp; Bekal Awal
              </div>
              <div className="mt-1.5 space-y-1 text-[#475569]">
                <div>· 350 Gold, 20 Poin Bakat, 3 Poin Atribut Bebas</div>
                <div>· Kunai Elemen &amp; Seragam Genin Warna Pilihanmu</div>
                <div>· 2 Jurus Awal (Tendangan Badai Daun + Jurus {activeEl.name})</div>
                <div>· 4 Ramuan HP Kecil &amp; 3 Gulungan Cakra Kecil</div>
              </div>
            </div>
          </div>

          {/* Right Customization Grid */}
          <div className="flex flex-col justify-between space-y-4 lg:col-span-8">
            <div className="space-y-4">
              {/* 01. Identity & Primary Element */}
              <div className="rounded-xl border border-[#CBD5E1] bg-white p-4">
                <div className="mb-3 flex items-center justify-between border-b border-[#E2E8F0] pb-2">
                  <h2 className="font-display text-sm font-extrabold text-[#0F172A]">
                    01. Nama &amp; Elemen Dasar Shinobi
                  </h2>
                  <span className="text-xs text-[#64748B]">Wajib diisi</span>
                </div>

                <div
                  key={errorShakeKey}
                  className={error ? 'sakuga-error-shake' : ''}
                >
                  <label htmlFor="ninja-name" className="block text-xs font-bold text-[#334155]">
                    Nama Shinobi
                  </label>
                  <input
                    id="ninja-name"
                    type="text"
                    maxLength={18}
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      setError(null);
                    }}
                    placeholder="Contoh: Ren Kurogane, Hikaru, Kazuya..."
                    className={`mt-1.5 h-11 w-full rounded-lg border-2 bg-[#F8FAFC] px-3.5 text-sm font-semibold text-[#0F172A] focus:bg-white focus:outline-none ${
                      error ? 'border-[#DC2626]' : 'border-[#CBD5E1] focus:border-[#1E1614]'
                    }`}
                  />
                  {error && <p className="mt-1 text-xs font-semibold text-[#DC2626]">{error}</p>}
                </div>

                {/* 5 Elemental Choice */}
                <div className="mt-3.5">
                  <span className="block text-xs font-bold text-[#334155]">
                    Elemen Utama (Jurus &amp; Aura Senjata)
                  </span>
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
                    {ELEMENTS.map((el) => {
                      const info = ELEMENT_INFO[el];
                      const active = element === el;
                      return (
                        <button
                          key={el}
                          type="button"
                          onClick={() => handleElementSelect(el)}
                          className={`flex flex-col items-start rounded-lg border-2 p-2.5 text-left transition-colors cursor-pointer ${
                            active
                              ? 'border-[#1E1614] bg-[#1E1614] text-white'
                              : 'border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A] hover:bg-[#E6EDF6]'
                          }`}
                        >
                          <div className="flex items-center gap-1.5">
                            <span
                              className="inline-block h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: info.color }}
                            />
                            <span className="text-xs font-extrabold">{info.name}</span>
                          </div>
                          <span
                            className={`mt-1 text-[10px] leading-snug ${
                              active ? 'text-[#D6C3AC]' : 'text-[#64748B]'
                            }`}
                          >
                            Unggul vs {ELEMENT_INFO[info.strongAgainst].name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 02. Deep 3-Tab Ninja Saga Customization (Wajah & Mata, Rambut 10, Gaya & Kostum) */}
              <AppearanceCustomizerTabs
                appearance={normApp}
                element={element}
                onChange={setAppearance}
              />
            </div>

            <div className="pt-1">
              <ImpactButton type="submit" theme={element} size="lg" className="w-full">
                Mulai Petualangan di Desa Daun Merah
              </ImpactButton>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
