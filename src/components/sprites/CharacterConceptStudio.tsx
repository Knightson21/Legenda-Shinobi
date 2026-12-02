import React, { useEffect, useState } from 'react';
import {
  FlipHorizontal2,
  Maximize2,
  Minimize2,
  RotateCw,
  Ruler,
  ScanEye,
} from 'lucide-react';
import maleConceptArt from '../../assets/images/shinobi_concept_male_1796039591056.jpg';
import femaleConceptArt from '../../assets/images/shinobi_concept_female_1796039591994.jpg';
import type { resolvePlayerEquipmentVisuals } from '../../game/engine';
import type { ElementType, Gender } from '../../game/types';
import { soundFx } from '../../game/sound';
import { ShinobiSprite } from './ShinobiSprite';
import type { RigAnimState } from './shinobiRigEngine';

interface CharacterConceptStudioProps {
  gearVisuals: ReturnType<typeof resolvePlayerEquipmentVisuals>;
  element: ElementType;
  bloodlineColor?: string;
  reincarnationCount?: number;
  characterName: string;
  rankLabel: string;
  expanded?: boolean;
  onToggleExpand?: () => void;
}

type StudioDisplayMode = 'illustration' | 'live_sheet';
type StudioPoseId = Extract<RigAnimState, 'stand' | 'idle' | 'walk' | 'attack'>;

const STUDIO_POSES: { id: StudioPoseId; label: string }[] = [
  { id: 'stand', label: 'Berdiri 3/4' },
  { id: 'idle', label: 'Siaga' },
  { id: 'walk', label: 'Jalan' },
  { id: 'attack', label: 'Serang' },
];

export const CharacterConceptStudio: React.FC<CharacterConceptStudioProps> = ({
  gearVisuals,
  element,
  bloodlineColor,
  reincarnationCount = 0,
  characterName,
  rankLabel,
  expanded = false,
  onToggleExpand,
}) => {
  const [displayMode, setDisplayMode] = useState<StudioDisplayMode>('illustration');
  const [conceptGender, setConceptGender] = useState<Gender>(gearVisuals.appearance.gender);
  const [studioPose, setStudioPose] = useState<StudioPoseId>('stand');
  const [facing, setFacing] = useState<'right' | 'left'>('right');
  const [showGuides, setShowGuides] = useState(false);
  const [showSilhouette, setShowSilhouette] = useState(false);
  const [replayKey, setReplayKey] = useState(0);
  const [imgError, setImgError] = useState<Record<Gender, boolean>>({
    pria: false,
    wanita: false,
  });

  useEffect(() => {
    setConceptGender(gearVisuals.appearance.gender);
  }, [gearVisuals.appearance.gender]);

  const activeConceptSrc = conceptGender === 'wanita' ? femaleConceptArt : maleConceptArt;
  const activeImageBroken = imgError[conceptGender];
  const showingIllustration = displayMode === 'illustration' && !activeImageBroken;
  const spriteSize = expanded ? 340 : 228;

  const handleSelectPose = (nextPose: StudioPoseId) => {
    soundFx.playClick();
    setStudioPose(nextPose);
    if (nextPose === 'attack') {
      setReplayKey((k) => k + 1);
    }
  };

  return (
    <div className="flex w-full flex-col">
      {/* Studio Top Control Bar */}
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-2">
        <div className="flex items-center gap-1.5">
          <div className="flex rounded-lg border border-[#CBD5E1] bg-[#E6EDF6] p-0.5">
            {(
              [
                { id: 'illustration', label: 'Konsep Asli' },
                { id: 'live_sheet', label: 'Rig Kustom' },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  setDisplayMode(mode.id);
                }}
                className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  displayMode === mode.id
                    ? 'bg-[#090D16] text-[#FACC15]'
                    : 'text-[#475569] hover:text-[#090D16]'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          {showingIllustration && (
            <div className="flex rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-0.5">
              {(
                [
                  { id: 'pria', label: 'Pria' },
                  { id: 'wanita', label: 'Wanita' },
                ] as const
              ).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    setConceptGender(g.id);
                  }}
                  className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    conceptGender === g.id
                      ? 'bg-[#1E293B] text-white'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              setShowSilhouette((v) => !v);
            }}
            title="Mode siluet untuk memeriksa keterbacaan postur"
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              showSilhouette
                ? 'border-[#090D16] bg-[#090D16] text-[#FACC15]'
                : 'border-[#CBD5E1] bg-white text-[#475569] hover:border-[#090D16] hover:text-[#090D16]'
            }`}
          >
            <ScanEye className="h-3.5 w-3.5" />
            Siluet
          </button>

          {!showingIllustration && (
            <>
              <button
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  setShowGuides((v) => !v);
                }}
                title="Tampilkan garis panduan proporsi 7.2 kepala"
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  showGuides
                    ? 'border-[#B45309] bg-[#FEF3C7] text-[#92400E]'
                    : 'border-[#CBD5E1] bg-white text-[#475569] hover:border-[#090D16] hover:text-[#090D16]'
                }`}
              >
                <Ruler className="h-3.5 w-3.5" />
                7.2H
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  setFacing((f) => (f === 'right' ? 'left' : 'right'));
                }}
                title="Balik arah hadap 3/4"
                className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-2 py-1 text-[11px] font-semibold text-[#475569] transition-colors hover:border-[#090D16] hover:text-[#090D16] cursor-pointer whitespace-nowrap shrink-0"
              >
                <FlipHorizontal2 className="h-3.5 w-3.5" />
                Balik
              </button>
            </>
          )}

          {onToggleExpand && (
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                onToggleExpand();
              }}
              title={expanded ? 'Perkecil tampilan studio konsep' : 'Perluas tampilan studio konsep'}
              className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-2 py-1 text-[11px] font-semibold text-[#334155] transition-colors hover:border-[#090D16] hover:text-[#090D16] cursor-pointer whitespace-nowrap shrink-0"
            >
              {expanded ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5" />
                  Ringkas
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5" />
                  Perluas
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Clean Bright Studio Paper Sheet Canvas */}
      <div
        className={`relative flex w-full flex-col items-center justify-between overflow-hidden rounded-xl border border-[#D6D3CD] bg-[#F5F4EF] transition-all ${
          expanded ? 'min-h-[470px] px-6 py-5' : 'min-h-[310px] px-3 py-3'
        }`}
      >
        {/* Subtle Editorial Corner Sheet Heading (Unboxed, Zero Pill Clutter) */}
        <div className="z-10 flex w-full items-baseline justify-between gap-2 border-b border-[#E5E2DA] pb-2 text-[#1E293B]">
          <div className="min-w-0">
            <div className="truncate font-display text-sm font-bold tracking-tight text-[#0F172A]">
              {showingIllustration
                ? conceptGender === 'wanita'
                  ? 'Konsep Kunoichi Modern — Berdiri 3/4'
                  : 'Konsep Shinobi Modern — Berdiri 3/4'
                : `${characterName} — Lembar Karakter 3/4`}
            </div>
            <div className="text-[11px] font-medium text-[#64748B]">
              7.2 Kepala · Tiga Perempat Netral · Studio Cel Shading
            </div>
          </div>
          <div className="shrink-0 text-right text-[11px] font-semibold text-[#64748B]">
            {rankLabel}
          </div>
        </div>

        {/* Center Full-Body Stage */}
        <div
          className={`relative flex w-full flex-1 items-center justify-center ${
            expanded ? 'my-3' : 'my-2'
          }`}
        >
          {/* Soft floor studio contact shadow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-1.5 h-4 w-44 rounded-full bg-[#0F172A]/12 blur-md"
          />

          {showingIllustration ? (
            <div className="relative flex w-full items-center justify-center">
              <img
                src={activeConceptSrc}
                alt={
                  conceptGender === 'wanita'
                    ? 'Konsep Karakter Kunoichi Anime Modern Full-Body 3/4'
                    : 'Konsep Karakter Shinobi Anime Modern Full-Body 3/4'
                }
                onError={() =>
                  setImgError((prev) => ({
                    ...prev,
                    [conceptGender]: true,
                  }))
                }
                className={`w-auto object-contain select-none transition-all duration-200 ${
                  expanded ? 'max-h-[395px]' : 'max-h-[255px]'
                } ${showSilhouette ? 'brightness-0 contrast-200 opacity-90' : ''}`}
              />
            </div>
          ) : (
            <div className="relative flex items-center justify-center py-1">
              <ShinobiSprite
                appearance={gearVisuals.appearance}
                element={element}
                facing={facing}
                animState={studioPose}
                rigOptions={{ replayKey }}
                showRigGuides={showGuides}
                silhouetteMode={showSilhouette}
                forceRig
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
                bloodlineColor={bloodlineColor}
                reincarnationCount={reincarnationCount}
                size={spriteSize}
              />
            </div>
          )}
        </div>

        {/* Bottom Pose Controls (Live Sheet Mode) or Clean Sheet Caption (Illustration Mode) */}
        {!showingIllustration ? (
          <div className="z-10 flex w-full flex-wrap items-center justify-between gap-2 border-t border-[#E5E2DA] pt-2">
            <div className="flex flex-wrap items-center gap-1">
              {STUDIO_POSES.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectPose(p.id)}
                  className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    studioPose === p.id
                      ? 'border-[#090D16] bg-[#090D16] text-[#FACC15]'
                      : 'border-[#D6D3CD] bg-white text-[#475569] hover:border-[#090D16] hover:text-[#090D16]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {studioPose === 'attack' && (
              <button
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  setReplayKey((k) => k + 1);
                }}
                className="inline-flex items-center gap-1 rounded-md border border-[#D6D3CD] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#334155] transition-colors hover:border-[#090D16] hover:text-[#090D16] cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCw className="h-3 w-3" />
                Ulangi
              </button>
            )}
          </div>
        ) : (
          <div className="z-10 flex w-full items-center justify-between gap-2 border-t border-[#E5E2DA] pt-2 text-[11px] text-[#64748B]">
            <span>Pose berdiri netral seluruh tubuh · latar kertas studio terang</span>
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                setDisplayMode('live_sheet');
                setStudioPose('stand');
              }}
              className="font-semibold text-[#0F172A] underline decoration-[#94A3B8] underline-offset-2 transition-colors hover:text-[#B45309] cursor-pointer whitespace-nowrap shrink-0"
            >
              Lihat Rig Kustom →
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
