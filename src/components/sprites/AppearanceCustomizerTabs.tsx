import React, { useState } from 'react';
import {
  EYE_COLOR_SWATCHES,
  FACE_ACCESSORY_CATALOG,
  FACE_STYLE_CATALOG,
  HAIR_COLOR_SWATCHES,
  HAIRSTYLE_CATALOG,
  HEADBAND_COLOR_SWATCHES,
  HEADBAND_STYLE_CATALOG,
  OUTFIT_ACCENT_SWATCHES,
  OUTFIT_PRIMARY_SWATCHES,
  SKIN_COLOR_SWATCHES,
  normalizeAppearance,
} from '../../game/customization';
import { soundFx } from '../../game/sound';
import type { AppearanceConfig, ElementType } from '../../game/types';
import { ShinobiSprite } from './ShinobiSprite';

export interface AppearanceCustomizerTabsProps {
  appearance: AppearanceConfig;
  element: ElementType;
  onChange: (next: AppearanceConfig) => void;
  /** Shows a gentle hint if a shop/boss costume is currently overriding starter tunic colors */
  hasCustomCostumeEquipped?: boolean;
}

type CustomizerTab = 'wajah' | 'rambut' | 'kostum';

/**
 * Shared 3-Tab Ninja Saga Character Customizer (3/4 Side-Facing Anime System).
 * Replaces the old 7-expression switcher with rich permanent customization:
 * - Wajah & Mata: 8 Pilihan Wajah 3/4, 10 Warna Mata Bebas, 6 Aksesori Wajah
 * - Rambut: 10 Gaya Rambut 3/4, 12 Warna Rambut
 * - Gaya & Kostum: Gender, 6 Warna Kulit, 4 Gaya Ikat Kepala, 8 Warna Bandana, Warna Baju Awal
 */
export const AppearanceCustomizerTabs: React.FC<AppearanceCustomizerTabsProps> = ({
  appearance,
  element,
  onChange,
  hasCustomCostumeEquipped = false,
}) => {
  const [activeTab, setActiveTab] = useState<CustomizerTab>('wajah');
  const norm = normalizeAppearance(appearance);

  const patch = (partial: Partial<AppearanceConfig>) => {
    soundFx.playClick();
    onChange({ ...norm, ...partial });
  };

  return (
    <div className="rounded-xl border border-[#CBD5E1] bg-white p-4">
      {/* Tab Bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'wajah', label: 'Wajah & Mata' },
              { id: 'rambut', label: 'Rambut (10)' },
              { id: 'kostum', label: 'Gaya & Kostum' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                soundFx.playClick();
                setActiveTab(t.id);
              }}
              className={`rounded-lg px-3.5 py-2 text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === t.id
                  ? 'bg-[#1E1614] text-[#FDE047] shadow-sm'
                  : 'bg-[#E6EDF6] text-[#334155] hover:bg-[#DCE6F2]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <span className="text-[11px] font-semibold text-[#64748B]">
          Wajah 3/4 samping otomatis bereaksi saat bertarung
        </span>
      </div>

      {/* TAB 1: WAJAH, WARNA MATA & AKSESORI */}
      {activeTab === 'wajah' && (
        <div className="space-y-4">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-extrabold text-[#0F172A]">
                Pilihan Wajah 3/4 (8 Karakter)
              </span>
              <span className="text-[11px] font-semibold text-[#64748B]">
                {FACE_STYLE_CATALOG[norm.faceStyle]?.name}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {FACE_STYLE_CATALOG.map((face) => {
                const active = norm.faceStyle === face.id;
                return (
                  <button
                    key={face.id}
                    type="button"
                    onClick={() => patch({ faceStyle: face.id })}
                    className={`flex flex-col items-center rounded-xl border-2 p-2 text-center transition-colors cursor-pointer ${
                      active
                        ? 'border-[#DC2626] bg-[#1E1614] text-white'
                        : 'border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A] hover:border-[#64748B] hover:bg-[#EFF4FA]'
                    }`}
                  >
                    <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-[#E6EDF6]/85">
                      <ShinobiSprite
                        appearance={{ ...norm, faceStyle: face.id }}
                        element={element}
                        portraitOnly
                        staticPreview
                        size={54}
                      />
                    </div>
                    <div className="mt-1 text-[11px] font-extrabold leading-tight">
                      {face.name}
                    </div>
                    <div
                      className={`text-[10px] leading-tight ${
                        active ? 'text-[#CBD5E1]' : 'text-[#64748B]'
                      }`}
                    >
                      {face.subtitle}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 border-t border-[#E2E8F0] pt-4 sm:grid-cols-2">
            {/* Eye Color Free Swatches */}
            <div>
              <span className="block text-xs font-extrabold text-[#0F172A]">
                Warna Mata Bebas (10 Pilihan)
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {EYE_COLOR_SWATCHES.map((sw) => {
                  const active = norm.eyeColor.toLowerCase() === sw.hex.toLowerCase();
                  return (
                    <button
                      key={sw.hex}
                      type="button"
                      title={sw.name}
                      onClick={() => patch({ eyeColor: sw.hex })}
                      style={{ backgroundColor: sw.hex }}
                      className={`h-8 w-8 rounded-full border-2 cursor-pointer transition-transform ${
                        active
                          ? 'scale-110 border-[#DC2626] ring-2 ring-[#DC2626]/40'
                          : 'border-[#1E1614]'
                      }`}
                      aria-label={`Warna mata ${sw.name}`}
                    />
                  );
                })}
              </div>
            </div>

            {/* Face Accessories */}
            <div>
              <span className="block text-xs font-extrabold text-[#0F172A]">
                Aksesori Wajah
              </span>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {FACE_ACCESSORY_CATALOG.map((acc) => {
                  const active = norm.faceAccessory === acc.id;
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => patch({ faceAccessory: acc.id })}
                      className={`rounded-lg border px-2.5 py-1.5 text-left text-[11px] font-bold transition-colors cursor-pointer ${
                        active
                          ? 'border-[#DC2626] bg-[#1E1614] text-[#FDE047]'
                          : 'border-[#CBD5E1] bg-[#F8FAFC] text-[#334155] hover:bg-[#EFF4FA]'
                      }`}
                    >
                      {acc.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: 10 GAYA RAMBUT & 12 WARNA RAMBUT */}
      {activeTab === 'rambut' && (
        <div className="space-y-4">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-extrabold text-[#0F172A]">
                Gaya Rambut 3/4 (10 Pilihan)
              </span>
              <span className="text-[11px] font-semibold text-[#64748B]">
                {HAIRSTYLE_CATALOG[norm.hairStyle]?.name}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {HAIRSTYLE_CATALOG.map((style) => {
                const active = norm.hairStyle === style.id;
                return (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() => patch({ hairStyle: style.id })}
                    className={`flex flex-col items-center rounded-xl border-2 p-2 text-center transition-colors cursor-pointer ${
                      active
                        ? 'border-[#DC2626] bg-[#1E1614] text-white'
                        : 'border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A] hover:border-[#64748B] hover:bg-[#EFF4FA]'
                    }`}
                  >
                    <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-[#E6EDF6]/85">
                      <ShinobiSprite
                        appearance={{ ...norm, hairStyle: style.id }}
                        element={element}
                        portraitOnly
                        staticPreview
                        size={54}
                      />
                    </div>
                    <div className="mt-1 text-[11px] font-extrabold leading-tight">
                      {style.name}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-[#E2E8F0] pt-4">
            <span className="block text-xs font-extrabold text-[#0F172A]">
              Warna Rambut (12 Pilihan)
            </span>
            <div className="mt-2 flex flex-wrap gap-2">
              {HAIR_COLOR_SWATCHES.map((sw) => {
                const active = norm.hairColor.toLowerCase() === sw.hex.toLowerCase();
                return (
                  <button
                    key={sw.hex}
                    type="button"
                    title={sw.name}
                    onClick={() => patch({ hairColor: sw.hex })}
                    style={{ backgroundColor: sw.hex }}
                    className={`h-8 w-8 rounded-full border-2 cursor-pointer transition-transform ${
                      active
                        ? 'scale-110 border-[#DC2626] ring-2 ring-[#DC2626]/40'
                        : 'border-[#1E1614]'
                    }`}
                    aria-label={`Warna rambut ${sw.name}`}
                  />
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: POSTUR, KULIT, IKAT KEPALA & WARNA BAJU AWAL */}
      {activeTab === 'kostum' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Gender */}
            <div>
              <span className="block text-xs font-extrabold text-[#0F172A]">Postur Tubuh</span>
              <div className="mt-2 flex rounded-lg border border-[#CBD5E1] bg-[#E6EDF6] p-1">
                {(['pria', 'wanita'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => patch({ gender: g })}
                    className={`flex-1 rounded-md py-2 text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                      norm.gender === g
                        ? 'bg-[#1E1614] text-[#FDE047]'
                        : 'text-[#475569] hover:text-[#0F172A]'
                    }`}
                  >
                    {g === 'pria' ? 'Shinobi Pria' : 'Kunoichi Wanita'}
                  </button>
                ))}
              </div>
            </div>

            {/* Skin Tone */}
            <div>
              <span className="block text-xs font-extrabold text-[#0F172A]">
                Warna Kulit (6 Pilihan)
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {SKIN_COLOR_SWATCHES.map((sw) => {
                  const active = norm.skinColor.toLowerCase() === sw.hex.toLowerCase();
                  return (
                    <button
                      key={sw.hex}
                      type="button"
                      title={sw.name}
                      onClick={() => patch({ skinColor: sw.hex })}
                      style={{ backgroundColor: sw.hex }}
                      className={`h-8 w-8 rounded-full border-2 cursor-pointer transition-transform ${
                        active
                          ? 'scale-110 border-[#DC2626] ring-2 ring-[#DC2626]/40'
                          : 'border-[#1E1614]'
                      }`}
                      aria-label={`Warna kulit ${sw.name}`}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* Headband Style + Color */}
          <div className="grid grid-cols-1 gap-4 border-t border-[#E2E8F0] pt-4 sm:grid-cols-2">
            <div>
              <span className="block text-xs font-extrabold text-[#0F172A]">
                Gaya Ikat Kepala (Hitai-ate)
              </span>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {HEADBAND_STYLE_CATALOG.map((hb) => {
                  const active = norm.headbandStyle === hb.id;
                  return (
                    <button
                      key={hb.id}
                      type="button"
                      onClick={() => patch({ headbandStyle: hb.id })}
                      className={`rounded-lg border px-2.5 py-2 text-left text-[11px] font-bold transition-colors cursor-pointer ${
                        active
                          ? 'border-[#DC2626] bg-[#1E1614] text-[#FDE047]'
                          : 'border-[#CBD5E1] bg-[#F8FAFC] text-[#334155] hover:bg-[#EFF4FA]'
                      }`}
                    >
                      {hb.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="block text-xs font-extrabold text-[#0F172A]">
                Warna Ikat Kepala (8 Pilihan)
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {HEADBAND_COLOR_SWATCHES.map((sw) => {
                  const active = norm.headbandColor.toLowerCase() === sw.hex.toLowerCase();
                  return (
                    <button
                      key={sw.hex}
                      type="button"
                      title={sw.name}
                      onClick={() => patch({ headbandColor: sw.hex })}
                      style={{ backgroundColor: sw.hex }}
                      className={`h-8 w-8 rounded-full border-2 cursor-pointer transition-transform ${
                        active
                          ? 'scale-110 border-[#DC2626] ring-2 ring-[#DC2626]/40'
                          : 'border-[#1E1614]'
                      }`}
                      aria-label={`Warna ikat kepala ${sw.name}`}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* Starter Outfit Primary & Accent Colors */}
          <div className="grid grid-cols-1 gap-4 border-t border-[#E2E8F0] pt-4 sm:grid-cols-2">
            <div>
              <span className="block text-xs font-extrabold text-[#0F172A]">
                Warna Utama Baju Awal (8 Pilihan)
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {OUTFIT_PRIMARY_SWATCHES.map((sw) => {
                  const active = norm.outfitPrimaryColor.toLowerCase() === sw.hex.toLowerCase();
                  return (
                    <button
                      key={sw.hex}
                      type="button"
                      title={sw.name}
                      onClick={() => patch({ outfitPrimaryColor: sw.hex })}
                      style={{ backgroundColor: sw.hex }}
                      className={`h-8 w-8 rounded-full border-2 cursor-pointer transition-transform ${
                        active
                          ? 'scale-110 border-[#DC2626] ring-2 ring-[#DC2626]/40'
                          : 'border-[#1E1614]'
                      }`}
                      aria-label={`Warna utama baju ${sw.name}`}
                    />
                  );
                })}
              </div>
            </div>

            <div>
              <span className="block text-xs font-extrabold text-[#0F172A]">
                Warna Syal &amp; Aksen Baju Awal (6 Pilihan)
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {OUTFIT_ACCENT_SWATCHES.map((sw) => {
                  const active = norm.outfitAccentColor.toLowerCase() === sw.hex.toLowerCase();
                  return (
                    <button
                      key={sw.hex}
                      type="button"
                      title={sw.name}
                      onClick={() => patch({ outfitAccentColor: sw.hex })}
                      style={{ backgroundColor: sw.hex }}
                      className={`h-8 w-8 rounded-full border-2 cursor-pointer transition-transform ${
                        active
                          ? 'scale-110 border-[#DC2626] ring-2 ring-[#DC2626]/40'
                          : 'border-[#1E1614]'
                      }`}
                      aria-label={`Warna aksen baju ${sw.name}`}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {hasCustomCostumeEquipped && (
            <p className="rounded-lg border border-[#F59E0B]/40 bg-[#FFFBEB] px-3 py-2 text-[11px] font-semibold text-[#92400E]">
              Catatan: Warna baju awal berlaku saat memakai Seragam Genin. Kostum khusus dari Toko/Boss tetap menampilkan warna khasnya.
            </p>
          )}
        </div>
      )}
    </div>
  );
};
