import React, { useMemo, useState } from 'react';
import { ScrollText, Search, Sparkles } from 'lucide-react';
import {
  NINJA_SAGA_COSTUMES,
  NINJA_SAGA_COSTUME_BY_ID,
  NINJA_SAGA_HAIRS,
  NINJA_SAGA_HAIR_BY_ID,
  getDefaultNinjaSagaCostume,
  getDefaultNinjaSagaHair,
  resolveNinjaSagaCostumeId,
  resolveNinjaSagaHairId,
  type NinjaSagaCostumeDef,
  type NinjaSagaCostumeId,
  type NinjaSagaHairCategory,
  type NinjaSagaHairDef,
} from '../../game/ninjaSagaAssetCatalog';
import {
  useNinjaSagaCostumePreview,
  useNinjaSagaHairPreview,
} from '../../game/ninjaSagaSpriteExtractor';
import { soundFx } from '../../game/sound';
import type { AppearanceConfig, Gender } from '../../game/types';

export interface NinjaSagaCatalogPickerProps {
  appearance: AppearanceConfig;
  onChangeAppearance: (next: AppearanceConfig) => void;
  /** Compact mode fits Studio left panel cleanly; wide mode fits Character Creation */
  layout?: 'studio' | 'wide';
  /** Optionally lock sub-tab to costumes or hair */
  initialSection?: 'kostum' | 'rambut';
}

const HAIR_CATEGORY_TABS: { id: NinjaSagaHairCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'Semua' },
  { id: 'klasik', label: 'Klasik' },
  { id: 'kunoichi', label: 'Kunoichi' },
  { id: 'topeng', label: 'Topeng' },
  { id: 'animasi', label: 'Animasi 6F' },
];

/**
 * Classic Ninja Saga Gear Slot Card (inspired directly by images.jpg):
 * - Slate-blue beveled icon frame with 2px black ink border
 * - Warm sunlit gold/cream backdrop inside the slot
 * - Crimson beveled "Pasang" button or classic blue "Terpasang" label underneath
 */
const CostumeThumbCard: React.FC<{
  costume: NinjaSagaCostumeDef;
  active: boolean;
  onSelect: () => void;
}> = React.memo(({ costume, active, onSelect }) => {
  const thumbUrl = useNinjaSagaCostumePreview(costume.id);

  return (
    <div
      className="group flex flex-col items-center"
      title={`${costume.name} — ${costume.theme}`}
    >
      {/* Classic Slate-Blue Beveled Gear Slot Frame */}
      <button
        type="button"
        onClick={onSelect}
        className={`relative flex h-20 w-full items-center justify-center overflow-hidden rounded-lg border-2 border-[#1A120B] p-1 transition-transform duration-150 hover:scale-[1.02] cursor-pointer ${
          active
            ? 'bg-gradient-to-b from-[#3B82A6] to-[#1D4E6B] ring-2 ring-[#FACC15]'
            : 'bg-gradient-to-b from-[#2E5D7A] to-[#1B3A4D]'
        }`}
      >
        <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded border border-[#1A120B]/70 bg-gradient-to-b from-[#FFF6D6] via-[#F7D774] to-[#D99B26]">
          <span className="pointer-events-none absolute left-1 top-0.5 font-mono-num text-[9px] font-extrabold text-[#1A120B] drop-shadow-[0_1px_0_rgba(255,255,255,0.85)]">
            {costume.code}
          </span>
          {thumbUrl ? (
            <img
              src={thumbUrl}
              alt={costume.name}
              draggable={false}
              className="h-16 w-auto object-contain drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)] transition-transform duration-150 group-hover:scale-105"
            />
          ) : (
            <div className="h-10 w-8 rounded bg-[#C49A45]/40" />
          )}
        </div>
      </button>

      {/* Item Name + Classic Ninja Saga Red Equip / Blue Equipped Footer */}
      <div className="mt-1 w-full text-center">
        <div className="truncate text-[10px] font-bold text-[#2B190B] leading-tight">
          {costume.name}
        </div>
        <button
          type="button"
          onClick={onSelect}
          className={`mt-1 w-full rounded border-2 border-[#1A120B] py-0.5 text-[10px] font-extrabold tracking-tight transition-all cursor-pointer whitespace-nowrap ${
            active
              ? 'border-[#1E3A5F] bg-[#DBEAFE] text-[#1D4ED8] shadow-inner'
              : 'bg-gradient-to-b from-[#DF4937] via-[#C13020] to-[#921D11] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] hover:brightness-110'
          }`}
        >
          {active ? 'Terpasang' : 'Pasang'}
        </button>
      </div>
    </div>
  );
});
CostumeThumbCard.displayName = 'CostumeThumbCard';

const HairThumbCard: React.FC<{
  hair: NinjaSagaHairDef;
  active: boolean;
  onSelect: () => void;
}> = React.memo(({ hair, active, onSelect }) => {
  const thumbUrl = useNinjaSagaHairPreview(hair.id);
  const isAnim = hair.category === 'animasi';

  return (
    <div className="group flex flex-col items-center" title={`${hair.name} (${hair.id})`}>
      <button
        type="button"
        onClick={onSelect}
        className={`relative flex h-16 w-full items-center justify-center overflow-hidden rounded-lg border-2 border-[#1A120B] p-1 transition-transform duration-150 hover:scale-[1.02] cursor-pointer ${
          active
            ? 'bg-gradient-to-b from-[#3B82A6] to-[#1D4E6B] ring-2 ring-[#FACC15]'
            : isAnim
            ? 'bg-gradient-to-b from-[#7C3F19] to-[#4A220C]'
            : 'bg-gradient-to-b from-[#2E5D7A] to-[#1B3A4D]'
        }`}
      >
        <div
          className={`relative flex h-full w-full items-center justify-center overflow-hidden rounded border border-[#1A120B]/70 ${
            isAnim
              ? 'bg-gradient-to-b from-[#FFF3B0] via-[#F5C542] to-[#C88412]'
              : 'bg-gradient-to-b from-[#FAF0D7] to-[#DFC496]'
          }`}
        >
          <span className="pointer-events-none absolute left-1 top-0.5 font-mono-num text-[8.5px] font-extrabold text-[#1A120B] drop-shadow-[0_1px_0_rgba(255,255,255,0.85)]">
            {isAnim ? '6F' : hair.id}
          </span>
          {thumbUrl ? (
            <img
              src={thumbUrl}
              alt={hair.name}
              draggable={false}
              className="h-12 w-auto object-contain transition-transform duration-150 group-hover:scale-105"
            />
          ) : (
            <div className="h-8 w-8 rounded-full bg-[#C49A45]/40" />
          )}
        </div>
      </button>

      <div className="mt-1 w-full text-center">
        <div className="truncate text-[10px] font-bold text-[#2B190B] leading-tight">
          {hair.name}
        </div>
        <button
          type="button"
          onClick={onSelect}
          className={`mt-0.5 w-full rounded border-2 border-[#1A120B] py-0.5 text-[9.5px] font-extrabold transition-all cursor-pointer whitespace-nowrap ${
            active
              ? 'border-[#1E3A5F] bg-[#DBEAFE] text-[#1D4ED8]'
              : 'bg-gradient-to-b from-[#DF4937] via-[#C13020] to-[#921D11] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] hover:brightness-110'
          }`}
        >
          {active ? 'Terpasang' : 'Pakai'}
        </button>
      </div>
    </div>
  );
});
HairThumbCard.displayName = 'HairThumbCard';

/**
 * Unified Classic Ninja Saga Original PNG Costume (18 sets) & Hair / Animated 6-Frame Headgear Picker.
 * Styled after the authentic Ninja Saga Gear parchment & slate-blue beveled slot grid.
 */
export const NinjaSagaCatalogPicker: React.FC<NinjaSagaCatalogPickerProps> = ({
  appearance,
  onChangeAppearance,
  layout = 'studio',
  initialSection = 'kostum',
}) => {
  const [section, setSection] = useState<'kostum' | 'rambut'>(initialSection);
  const [hairCat, setHairCat] = useState<NinjaSagaHairCategory | 'all'>('all');
  const [query, setQuery] = useState('');

  const activeCostumeId = resolveNinjaSagaCostumeId(
    appearance.ninjaSagaCostumeId,
    appearance.gender
  );
  const activeHairId = resolveNinjaSagaHairId(
    appearance.ninjaSagaHairId,
    appearance.gender,
    appearance.hairStyle
  );
  const activeCostume = NINJA_SAGA_COSTUME_BY_ID[activeCostumeId];
  const activeHair = NINJA_SAGA_HAIR_BY_ID[activeHairId];
  const showBackScroll = appearance.ninjaSagaShowBackScroll !== false;

  const filteredCostumes = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return NINJA_SAGA_COSTUMES;
    return NINJA_SAGA_COSTUMES.filter((c) =>
      `${c.name} ${c.code} ${c.theme} ${c.id}`.toLowerCase().includes(q)
    );
  }, [query]);

  const filteredHairs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return NINJA_SAGA_HAIRS.filter((h) => {
      if (hairCat !== 'all' && h.category !== hairCat) return false;
      if (q && !`${h.name} ${h.id} ${h.category}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [hairCat, query]);

  const handleGenderChange = (nextGender: Gender) => {
    if (nextGender === appearance.gender) return;
    soundFx.playClick();
    const prevDefCostume = getDefaultNinjaSagaCostume(appearance.gender);
    const prevDefHair = getDefaultNinjaSagaHair(appearance.gender);
    const nextCostume =
      activeCostumeId === prevDefCostume
        ? getDefaultNinjaSagaCostume(nextGender)
        : activeCostumeId;
    const nextHair =
      activeHairId === prevDefHair ? getDefaultNinjaSagaHair(nextGender) : activeHairId;

    onChangeAppearance({
      ...appearance,
      gender: nextGender,
      ninjaSagaCostumeId: nextCostume,
      ninjaSagaHairId: nextHair,
    });
  };

  const handleSelectCostume = (id: NinjaSagaCostumeId) => {
    soundFx.playClick();
    onChangeAppearance({
      ...appearance,
      ninjaSagaCostumeId: id,
    });
  };

  const handleSelectHair = (id: string) => {
    soundFx.playClick();
    onChangeAppearance({
      ...appearance,
      ninjaSagaHairId: id,
    });
  };

  const handleToggleBackScroll = () => {
    soundFx.playClick();
    onChangeAppearance({
      ...appearance,
      ninjaSagaShowBackScroll: !showBackScroll,
    });
  };

  const gridColsClass =
    layout === 'wide'
      ? 'grid-cols-3 sm:grid-cols-4 md:grid-cols-6'
      : 'grid-cols-3';

  return (
    <div className="flex flex-col space-y-2.5">
      {/* Classic Parchment Section Tabs + Gender Face Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex rounded-lg border-2 border-[#1A120B] bg-[#C8A575] p-0.5">
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              setSection('kostum');
              setQuery('');
            }}
            className={`rounded-md px-2.5 py-1 text-[11px] font-extrabold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              section === 'kostum'
                ? 'bg-[#54341C] text-[#FDE047] shadow-xs'
                : 'text-[#3A2315] hover:bg-[#DFC496]'
            }`}
          >
            Kostum ({NINJA_SAGA_COSTUMES.length})
          </button>
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              setSection('rambut');
              setQuery('');
            }}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-extrabold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              section === 'rambut'
                ? 'bg-[#54341C] text-[#FDE047] shadow-xs'
                : 'text-[#3A2315] hover:bg-[#DFC496]'
            }`}
          >
            <Sparkles className="h-3 w-3 shrink-0" />
            Rambut ({NINJA_SAGA_HAIRS.length})
          </button>
        </div>

        <div className="flex rounded-lg border-2 border-[#1A120B] bg-[#C8A575] p-0.5">
          {(
            [
              { id: 'pria', label: 'Pria' },
              { id: 'wanita', label: 'Wanita' },
            ] as const
          ).map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => handleGenderChange(g.id)}
              className={`rounded-md px-2.5 py-1 text-[10px] font-extrabold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                appearance.gender === g.id
                  ? 'bg-[#54341C] text-[#FDE047]'
                  : 'text-[#3A2315] hover:bg-[#DFC496]'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>

      {/* Active Selection Summary Strip (Zero-Pill Typographic Metadata) */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-y border-[#B89362] py-1.5 text-[11px]">
        <div className="min-w-0 truncate text-[#4E311D]">
          <span className="font-extrabold text-[#1A120B]">
            {section === 'kostum' ? activeCostume?.name : activeHair?.name}
          </span>
          <span className="mx-1 text-[#8A653E]">·</span>
          <span>
            {section === 'kostum'
              ? activeCostume?.theme
              : activeHair?.category === 'animasi'
              ? 'Headgear Animasi 6-Frame Aktif'
              : `Wajah ${appearance.gender === 'wanita' ? 'Kunoichi' : 'Shinobi'} Klasik`}
          </span>
        </div>

        {section === 'kostum' && (
          <button
            type="button"
            disabled={!activeCostume?.hasBackScroll}
            onClick={handleToggleBackScroll}
            title={
              activeCostume?.hasBackScroll
                ? 'Tampilkan atau sembunyikan gulungan punggung khas set ini'
                : 'Set kostum ini tidak memiliki gulungan punggung'
            }
            className={`inline-flex items-center gap-1 rounded-md border-2 border-[#1A120B] px-2 py-0.5 text-[10px] font-extrabold transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-45 ${
              showBackScroll && activeCostume?.hasBackScroll
                ? 'bg-[#54341C] text-[#FDE047]'
                : 'bg-[#F5E6C8] text-[#4E311D] hover:bg-white'
            }`}
          >
            <ScrollText className="h-3 w-3 shrink-0" />
            {activeCostume?.hasBackScroll
              ? showBackScroll
                ? 'Gulungan Aktif'
                : 'Tanpa Gulungan'
              : 'Tanpa Gulungan'}
          </button>
        )}
      </div>

      {/* Search & Category Filters */}
      <div className="space-y-1.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B4426]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              section === 'kostum'
                ? 'Cari 18 set kostum Ninja Saga...'
                : 'Cari rambut, topeng, atau headgear animasi...'
            }
            className="w-full rounded-lg border-2 border-[#8A653E] bg-[#FAF0D7] py-1.5 pl-8 pr-3 text-xs font-medium text-[#1A120B] placeholder:text-[#8A653E] focus:border-[#1A120B] focus:bg-[#FFF9EB] focus:outline-none"
          />
        </div>

        {section === 'rambut' && (
          <div className="flex flex-wrap gap-1">
            {HAIR_CATEGORY_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  setHairCat(tab.id);
                }}
                className={`rounded-md border border-[#1A120B] px-2 py-0.5 text-[10px] font-extrabold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  hairCat === tab.id
                    ? 'bg-[#54341C] text-[#FDE047]'
                    : 'bg-[#FAF0D7] text-[#3A2315] hover:bg-[#FFF8E7]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Scrollable Classic Ninja Saga Recessed Gear Grid */}
      <div
        className={`shinobi-scroll grid gap-2 overflow-y-auto rounded-lg border-2 border-[#8A653E] bg-[#D4B382]/75 p-2 ${gridColsClass} ${
          layout === 'studio' ? 'max-h-[410px]' : 'max-h-[340px]'
        }`}
      >
        {section === 'kostum' ? (
          filteredCostumes.length > 0 ? (
            filteredCostumes.map((costume) => (
              <CostumeThumbCard
                key={costume.id}
                costume={costume}
                active={activeCostumeId === costume.id}
                onSelect={() => handleSelectCostume(costume.id)}
              />
            ))
          ) : (
            <div className="col-span-full rounded-lg border border-[#B89362] bg-[#FAF0D7] py-6 text-center text-xs font-semibold text-[#5C3A21]">
              Tidak ada kostum yang cocok dengan pencarian.
            </div>
          )
        ) : filteredHairs.length > 0 ? (
          filteredHairs.map((hair) => (
            <HairThumbCard
              key={hair.id}
              hair={hair}
              active={activeHairId === hair.id}
              onSelect={() => handleSelectHair(hair.id)}
            />
          ))
        ) : (
          <div className="col-span-full rounded-lg border border-[#B89362] bg-[#FAF0D7] py-6 text-center text-xs font-semibold text-[#5C3A21]">
            Tidak ada gaya rambut atau headgear yang cocok.
          </div>
        )}
      </div>
    </div>
  );
};
