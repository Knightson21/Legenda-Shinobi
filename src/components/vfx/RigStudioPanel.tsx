import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Layers,
  MessageSquareText,
  Pause,
  Play,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Sparkles,
  Users,
} from 'lucide-react';
import { ELEMENT_INFO } from '../../game/catalog';
import {
  getFaceStyleCatalog,
  getHairStyleCatalog,
} from '../../game/customization';
import {
  DEFAULT_RIG_VARIANTS,
  GENDER_OVERRIDE_STATE_SUMMARIES,
  RIG_DEPTH_SLOT_META,
  getGenderCadenceScale,
  getSortedRigDepthSlots,
  resolveRigVariant,
  type RigDepthSlotKey,
  type RigVariantBoneOffsets,
  type RigVariantConfig,
  type RigVariantPatch,
} from '../../game/shinobiRigVariants';
import { soundFx } from '../../game/sound';
import type { ElementType, Gender, WeaponVisualStyle } from '../../game/types';
import {
  JutsuCutInOverlay,
  type JutsuCutInPayload,
} from '../battle/JutsuCutInOverlay';
import { ShinobiSprite } from '../sprites/ShinobiSprite';
import { ShinobiBustPortrait } from '../sprites/ShinobiBustPortrait';
import {
  ANIME_EXPRESSION_LIST,
  type AnimeExpression,
} from '../sprites/animeFaceSystem';
import {
  SHINOBI_RIG_CLIPS,
  type RigAnimState,
  type RigPose,
} from '../sprites/shinobiRigEngine';
import { PixiCharacterAuraCanvas } from '../pixi/PixiCharacterAuraCanvas';
import { AnimatedToggle, SakugaButton, useVfx } from './index';

type ViewMode = 'compare' | 'pria' | 'wanita';

const ANIM_STATES: { id: RigAnimState; label: string }[] = [
  { id: 'static_fullbody', label: 'Static 7.0H' },
  { id: 'stand', label: 'Berdiri' },
  { id: 'idle', label: 'Siaga' },
  { id: 'walk', label: 'Jalan' },
  { id: 'run', label: 'Lari' },
  { id: 'anticipation', label: 'Kuda-kuda' },
  { id: 'attack', label: 'Serang' },
  { id: 'cast', label: 'Jurus' },
  { id: 'guard_seal', label: 'Segel Bertahan' },
  { id: 'crouch_charge', label: 'Kuda-Kuda Rendah' },
  { id: 'surge_coil', label: 'Lonjakan' },
  { id: 'aerial_leap', label: 'Lompatan Udara' },
  { id: 'ground_slam', label: 'Hantaman Tanah' },
  { id: 'ragdoll_combo', label: 'Kombo Ragdoll' },
  { id: 'hit', label: 'Terkena' },
  { id: 'dodge', label: 'Hindar' },
  { id: 'win', label: 'Menang' },
  { id: 'dead', label: 'Tumbang' },
];

const ELEMENTS: ElementType[] = ['angin', 'api', 'petir', 'air', 'tanah'];

const WEAPONS: { id: WeaponVisualStyle; label: string }[] = [
  { id: 'kunai', label: 'Kunai' },
  { id: 'katana', label: 'Katana' },
  { id: 'belati_ganda', label: 'Belati Ganda' },
  { id: 'kipas_raksasa', label: 'Kipas Raksasa' },
  { id: 'pedang_api', label: 'Pedang Api' },
  { id: 'pedang_petir', label: 'Pedang Petir' },
];

const PLAYBACK_RATES = [0.25, 0.5, 1, 2] as const;

interface OffsetSliderSpec {
  key: keyof RigVariantBoneOffsets;
  label: string;
  min: number;
  max: number;
}

const OFFSET_SLIDERS: OffsetSliderSpec[] = [
  { key: 'shoulderLeadX', label: 'Bahu Depan X', min: -10, max: 10 },
  { key: 'shoulderLeadY', label: 'Bahu Depan Y', min: -8, max: 8 },
  { key: 'shoulderRearX', label: 'Bahu Belakang X', min: -10, max: 10 },
  { key: 'shoulderRearY', label: 'Bahu Belakang Y', min: -8, max: 8 },
  { key: 'waistX', label: 'Pinggang / Spine X', min: -8, max: 8 },
  { key: 'waistY', label: 'Pinggang / Spine Y', min: -8, max: 8 },
  { key: 'hipX', label: 'Panggul / Hip X', min: -8, max: 8 },
  { key: 'hipY', label: 'Panggul / Hip Y', min: -8, max: 8 },
];

interface LiveHudState {
  displayFrame: number;
  isHitstop: boolean;
  smearAlpha: number;
}

function buildPatchFromConfig(cfg: RigVariantConfig): RigVariantPatch {
  return {
    boneOffsets: { ...cfg.boneOffsets },
    proportion: { ...cfg.proportion },
    zOrder: { ...cfg.zOrder },
    overrideIntensity: cfg.overrideIntensity,
  };
}

export const RigStudioPanel: React.FC = () => {
  const {
    effectiveQuality,
    setQuality,
    rigVariantOverrides,
    saveRigVariantOverride,
    resetRigVariantOverride,
    pushToast,
  } = useVfx();

  const [viewMode, setViewMode] = useState<ViewMode>('compare');
  const [animState, setAnimState] = useState<RigAnimState>('walk');
  const [replayKey, setReplayKey] = useState(0);
  const [paused, setPaused] = useState(false);
  const [manualFrame, setManualFrame] = useState<number | undefined>(undefined);
  const [dualRate, setDualRate] = useState(true);
  const [hitstopMs, setHitstopMs] = useState(70);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [showRigGuides, setShowRigGuides] = useState(false);
  const [genderOverrideEnabled, setGenderOverrideEnabled] = useState(true);

  const [element, setElement] = useState<ElementType>('angin');
  const [variantGender, setVariantGender] = useState<Gender>('wanita');
  const [maleHairStyle, setMaleHairStyle] = useState<number>(0);
  const [femaleHairStyle, setFemaleHairStyle] = useState<number>(0);
  const [maleFaceStyle, setMaleFaceStyle] = useState<number>(0);
  const [femaleFaceStyle, setFemaleFaceStyle] = useState<number>(0);
  const [weaponStyle, setWeaponStyle] = useState<WeaponVisualStyle>('katana');
  const [expressionMode, setExpressionMode] = useState<AnimeExpression | 'auto'>('auto');
  const [combatPreview, setCombatPreview] = useState<
    'normal' | 'critical' | 'charged' | 'overdrive'
  >('normal');
  const [storyGender, setStoryGender] = useState<Gender>('wanita');
  const [studioCutIn, setStudioCutIn] = useState<JutsuCutInPayload | null>(null);
  const cutInTimerRef = useRef<number | null>(null);

  // Live unsaved Rig Variant calibration drafts per gender
  const [draftPatches, setDraftPatches] = useState<Record<Gender, RigVariantPatch>>(() => ({
    pria: buildPatchFromConfig(resolveRigVariant('pria', rigVariantOverrides)),
    wanita: buildPatchFromConfig(resolveRigVariant('wanita', rigVariantOverrides)),
  }));
  const [dirtyGenders, setDirtyGenders] = useState<Record<Gender, boolean>>({
    pria: false,
    wanita: false,
  });

  // Sync draft when persisted store changes externally and draft isn't dirty
  useEffect(() => {
    setDraftPatches((prev) => ({
      pria: dirtyGenders.pria
        ? prev.pria
        : buildPatchFromConfig(resolveRigVariant('pria', rigVariantOverrides)),
      wanita: dirtyGenders.wanita
        ? prev.wanita
        : buildPatchFromConfig(resolveRigVariant('wanita', rigVariantOverrides)),
    }));
  }, [rigVariantOverrides, dirtyGenders.pria, dirtyGenders.wanita]);

  const resolvedVariants = useMemo(
    () => ({
      pria: resolveRigVariant('pria', rigVariantOverrides, draftPatches.pria),
      wanita: resolveRigVariant('wanita', rigVariantOverrides, draftPatches.wanita),
    }),
    [rigVariantOverrides, draftPatches]
  );

  const activeVariant = resolvedVariants[variantGender];
  const sortedActiveDepthSlots = useMemo(
    () => getSortedRigDepthSlots(activeVariant),
    [activeVariant]
  );

  const activeHairCatalog = useMemo(
    () => getHairStyleCatalog(variantGender),
    [variantGender]
  );
  const activeFaceCatalog = useMemo(
    () => getFaceStyleCatalog(variantGender),
    [variantGender]
  );

  const [hud, setHud] = useState<LiveHudState>({
    displayFrame: 0,
    isHitstop: false,
    smearAlpha: 0,
  });

  const lastHudKeyRef = useRef('');

  const activeClip = SHINOBI_RIG_CLIPS[animState];
  const elInfo = ELEMENT_INFO[element];

  const handlePoseSample = useCallback((pose: RigPose) => {
    const key = `${Math.round(pose.displayFrame * 4)}|${pose.isHitstop ? 1 : 0}|${pose.smearAlpha > 0.05 ? 1 : 0}`;
    if (key !== lastHudKeyRef.current) {
      lastHudKeyRef.current = key;
      setHud({
        displayFrame: pose.displayFrame,
        isHitstop: pose.isHitstop,
        smearAlpha: pose.smearAlpha,
      });
    }
  }, []);

  const triggerState = (next: RigAnimState) => {
    if (next === 'attack') soundFx.playSlash();
    else if (next === 'cast') soundFx.playJutsu(element);
    else if (next === 'dodge') soundFx.playDodge();
    else soundFx.playClick();

    setAnimState(next);
    setPaused(false);
    setManualFrame(undefined);
    setReplayKey((k) => k + 1);
  };

  const handleReplay = () => {
    if (animState === 'attack') soundFx.playSlash();
    else if (animState === 'cast') soundFx.playJutsu(element);
    else soundFx.playClick();
    setPaused(false);
    setManualFrame(undefined);
    setReplayKey((k) => k + 1);
  };

  const handleTogglePlay = () => {
    soundFx.playClick();
    if (paused) {
      setPaused(false);
      setManualFrame(undefined);
    } else {
      setPaused(true);
      setManualFrame(Number(hud.displayFrame.toFixed(1)));
    }
  };

  const handleStepFrame = (delta: number) => {
    soundFx.playClick();
    const base = manualFrame !== undefined ? manualFrame : hud.displayFrame;
    const clamped = Math.max(0, Math.min(activeClip.length, Math.round(base + delta)));
    setPaused(true);
    setManualFrame(clamped);
  };

  const handleScrub = (val: number) => {
    setPaused(true);
    setManualFrame(val);
  };

  const updateDraftBoneOffset = (key: keyof RigVariantBoneOffsets, val: number) => {
    setDirtyGenders((prev) => ({ ...prev, [variantGender]: true }));
    setDraftPatches((prev) => ({
      ...prev,
      [variantGender]: {
        ...prev[variantGender],
        boneOffsets: {
          ...resolvedVariants[variantGender].boneOffsets,
          ...prev[variantGender].boneOffsets,
          [key]: val,
        },
      },
    }));
  };

  const updateDraftProportion = (
    key: 'torsoWidthScale' | 'headScale',
    val: number
  ) => {
    setDirtyGenders((prev) => ({ ...prev, [variantGender]: true }));
    setDraftPatches((prev) => ({
      ...prev,
      [variantGender]: {
        ...prev[variantGender],
        proportion: {
          ...resolvedVariants[variantGender].proportion,
          ...prev[variantGender].proportion,
          [key]: val,
        },
      },
    }));
  };

  const updateDraftOverrideIntensity = (val: number) => {
    setDirtyGenders((prev) => ({ ...prev, [variantGender]: true }));
    setDraftPatches((prev) => ({
      ...prev,
      [variantGender]: {
        ...prev[variantGender],
        overrideIntensity: val,
      },
    }));
  };

  const moveDepthSlot = (slotKey: RigDepthSlotKey, direction: -1 | 1) => {
    const ordered = getSortedRigDepthSlots(activeVariant);
    const idx = ordered.indexOf(slotKey);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= ordered.length) return;

    soundFx.playClick();
    const nextOrder = [...ordered];
    const [moved] = nextOrder.splice(idx, 1);
    nextOrder.splice(targetIdx, 0, moved);

    // Reassign clean ascending 10-step depth values so every slot stays strictly ordered
    const nextZOrder = { ...activeVariant.zOrder };
    nextOrder.forEach((key, orderIndex) => {
      nextZOrder[key] = (orderIndex + 1) * 10;
    });

    setDirtyGenders((prev) => ({ ...prev, [variantGender]: true }));
    setDraftPatches((prev) => ({
      ...prev,
      [variantGender]: {
        ...prev[variantGender],
        zOrder: nextZOrder,
      },
    }));
  };

  const handleSaveVariant = () => {
    soundFx.playLevelUp();
    saveRigVariantOverride(variantGender, draftPatches[variantGender]);
    setDirtyGenders((prev) => ({ ...prev, [variantGender]: false }));
    pushToast({
      title: `Preset ${variantGender === 'wanita' ? 'Kunoichi Wanita' : 'Shinobi Pria'} Disimpan`,
      description: 'Offset tulang bahu/pinggang, z-order 3/4, dan intensitas GenderOverride kini aktif global.',
      tone: 'sukses',
    });
  };

  const handleResetVariant = () => {
    soundFx.playClick();
    resetRigVariantOverride(variantGender);
    setDraftPatches((prev) => ({
      ...prev,
      [variantGender]: buildPatchFromConfig(DEFAULT_RIG_VARIANTS[variantGender]),
    }));
    setDirtyGenders((prev) => ({ ...prev, [variantGender]: false }));
    pushToast({
      title: `Preset ${variantGender === 'wanita' ? 'Wanita' : 'Pria'} Direset`,
      description: 'Koordinat tulang dan urutan z-order 3/4 dikembalikan ke bawaan standar.',
      tone: 'info',
    });
  };

  const sharedRigOptions = {
    dualRate,
    hitstopMs,
    playbackRate,
    paused,
    manualFrame,
    replayKey,
    genderOverrideEnabled,
  };

  const maleAppearance = {
    gender: 'pria' as const,
    hairStyle: maleHairStyle,
    faceStyle: maleFaceStyle,
    hairColor: '#1B2436',
    skinColor: '#F3C7A4',
    headbandColor: '#DC2626',
  };

  const femaleAppearance = {
    gender: 'wanita' as const,
    hairStyle: femaleHairStyle,
    faceStyle: femaleFaceStyle,
    hairColor: '#1B2436',
    skinColor: '#FBE3D0',
    headbandColor: '#DC2626',
  };

  useEffect(() => {
    return () => {
      if (cutInTimerRef.current) window.clearTimeout(cutInTimerRef.current);
    };
  }, []);

  const triggerStudioCutIn = (gender: Gender) => {
    soundFx.playJutsu(element);
    if (cutInTimerRef.current) window.clearTimeout(cutInTimerRef.current);
    const id = `studio_cutin_${Date.now()}`;
    setStudioCutIn({
      id,
      casterName: gender === 'pria' ? 'Ren Kurogane' : 'Ayaka Kazehana',
      jutsuName: `Tebasan Topan ${elInfo.name}`,
      subtitle: `Jurus Rahasia · ${elInfo.name}`,
      element,
      side: gender === 'pria' ? 'pemain' : 'musuh',
      appearance: gender === 'pria' ? maleAppearance : femaleAppearance,
      outfitPrimary: '#1E2A3F',
      outfitAccent: elInfo.color,
      expression: expressionMode === 'auto' ? 'fokus' : expressionMode,
    });
    cutInTimerRef.current = window.setTimeout(() => {
      setStudioCutIn(null);
    }, 950);
  };

  const activeBustExpression: AnimeExpression =
    expressionMode === 'auto' ? 'serius' : expressionMode;
  const activeQuoteItem =
    ANIME_EXPRESSION_LIST.find((e) => e.id === activeBustExpression) ?? ANIME_EXPRESSION_LIST[1];

  const currentFrameForSlider =
    manualFrame !== undefined ? manualFrame : Math.min(activeClip.length, hud.displayFrame);

  const maleCadence = getGenderCadenceScale(
    'pria',
    animState,
    genderOverrideEnabled,
    resolvedVariants.pria.overrideIntensity
  );
  const femaleCadence = getGenderCadenceScale(
    'wanita',
    animState,
    genderOverrideEnabled,
    resolvedVariants.wanita.overrideIntensity
  );

  return (
    <div className="mt-5 space-y-5">
      {effectiveQuality === 'nonaktif' && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#D97706] bg-[#FEF9E7] px-4 py-2 text-xs font-semibold text-[#854D0E]">
          <span>
            Mode VFX saat ini <strong>Nonaktif</strong> (rig otomatis berada pada pose statis).
            Gunakan slider frame manual di bawah atau aktifkan mode Penuh untuk melihat animasi rAF.
          </span>
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              setQuality('penuh');
            }}
            className="rounded-md bg-[#141D2F] px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer whitespace-nowrap shrink-0"
          >
            Aktifkan Mode Penuh
          </button>
        </div>
      )}

      {/* Top Selector Strip: Gender Comparison + All Rig States including Walk */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#CBD5E1] bg-white p-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 inline-flex items-center gap-1 text-xs font-bold text-[#475569]">
            <Users className="h-3.5 w-3.5" />
            Postur:
          </span>
          {(
            [
              { id: 'compare', label: 'Bandingkan Pria vs Wanita' },
              { id: 'pria', label: 'Shinobi Pria' },
              { id: 'wanita', label: 'Kunoichi Wanita' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                soundFx.playClick();
                setViewMode(m.id);
                if (m.id === 'pria' || m.id === 'wanita') {
                  setVariantGender(m.id);
                }
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                viewMode === m.id
                  ? 'bg-[#141D2F] text-white'
                  : 'bg-[#E6EDF6] text-[#0F172A] hover:bg-[#DCE6F2]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {ANIM_STATES.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => triggerState(st.id)}
              className={`rounded-md px-2.5 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                animState === st.id
                  ? 'bg-[#DC2626] text-white'
                  : 'bg-[#F1F5F9] text-[#1E293B] hover:bg-[#E2E8F0]'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'normal', label: 'Normal' },
              { id: 'critical', label: 'HP Kritis' },
              { id: 'charged', label: 'Chakra Penuh' },
              { id: 'overdrive', label: 'Kombo 4x' },
            ] as const
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => {
                soundFx.playClick();
                setCombatPreview(mode.id);
              }}
              className={`rounded-md px-2.5 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                combatPreview === mode.id
                  ? 'bg-[#0F172A] text-[#FACC15]'
                  : 'bg-[#F1F5F9] text-[#334155] hover:bg-[#E2E8F0]'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main 12-Col Studio Layout */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left/Main Blueprint Inspection Stage */}
        <div className="lg:col-span-7 flex flex-col">
          <div className="blueprint-grid-bg relative flex min-h-[400px] flex-col justify-between overflow-hidden rounded-2xl border-2 border-[#1E293B] p-4">
            <PixiCharacterAuraCanvas element={element} intensity="sedang" className="z-[1]" />
            <JutsuCutInOverlay cutIn={studioCutIn} />

            {/* Stage Telemetry Bar */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#1E293B] bg-[#141D2F]/95 px-3.5 py-2 text-[#F4F7FB]">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                <span className="font-display font-bold text-[#FACC15]">
                  {activeClip.label}
                </span>
                <span className="font-mono-num font-bold">
                  f{String(hud.displayFrame).padStart(2, '0')} / {activeClip.length}
                </span>
                <span className="text-[#94A3B8]">
                  {dualRate ? 'Dual-Rate 24/60fps' : 'Interpolasi 60fps Murni'}
                </span>
                <span className="text-[#CBD5E1]">
                  · GenderOverride {genderOverrideEnabled ? 'Aktif' : 'Nonaktif'}
                </span>
              </div>

              <div className="flex items-center gap-2 text-[11px] font-bold font-mono-num">
                {hud.smearAlpha > 0.08 && (
                  <span className="text-[#38BDF8] whitespace-nowrap">SMEAR BILAH</span>
                )}
                <span
                  className={
                    hud.isHitstop ? 'text-[#F87171] whitespace-nowrap' : 'text-[#94A3B8] whitespace-nowrap'
                  }
                >
                  {hud.isHitstop ? 'HITSTOP AKTIF' : `Hitstop ${hitstopMs}ms`}
                </span>
              </div>
            </div>

            {/* Rig Canvas Area */}
            <div className="relative z-10 my-3 flex flex-1 items-center justify-around gap-4">
              {(viewMode === 'compare' || viewMode === 'pria') && (
                <div className="flex flex-col items-center">
                  <ShinobiSprite
                    appearance={maleAppearance}
                    element={element}
                    outfitPrimary="#1E2A3F"
                    outfitAccent={elInfo.color}
                    weaponStyle={weaponStyle}
                    animState={animState}
                    expression={expressionMode === 'auto' ? undefined : expressionMode}
                    hpRatio={combatPreview === 'critical' ? 0.2 : 1}
                    chakraRatio={combatPreview === 'charged' ? 1 : 0.5}
                    comboCount={combatPreview === 'overdrive' ? 4 : 0}
                    rigOptions={sharedRigOptions}
                    rigVariantOverride={draftPatches.pria}
                    showRigGuides={showRigGuides}
                    onPoseSample={handlePoseSample}
                    size={viewMode === 'compare' ? 240 : 276}
                  />
                  <div className="mt-1 rounded-md border border-[#CBD5E1] bg-white/95 px-3 py-1.5 text-center">
                    <div className="text-xs font-extrabold text-[#0F172A]">
                      Shinobi Pria · Grounded
                    </div>
                    {genderOverrideEnabled && GENDER_OVERRIDE_STATE_SUMMARIES[animState] && (
                      <div className="text-[10px] font-semibold text-[#1E293B]">
                        {GENDER_OVERRIDE_STATE_SUMMARIES[animState]?.pria}
                      </div>
                    )}
                    <div className="font-mono-num text-[10px] text-[#475569]">
                      Tempo {maleCadence.toFixed(2)}x · Bahu ({resolvedVariants.pria.boneOffsets.shoulderLeadX >= 0 ? '+' : ''}
                      {resolvedVariants.pria.boneOffsets.shoulderLeadX}, {resolvedVariants.pria.boneOffsets.shoulderLeadY >= 0 ? '+' : ''}
                      {resolvedVariants.pria.boneOffsets.shoulderLeadY}) · z-Rok {resolvedVariants.pria.zOrder.waistSkirt}
                    </div>
                  </div>
                </div>
              )}

              {(viewMode === 'compare' || viewMode === 'wanita') && (
                <div className="flex flex-col items-center">
                  <ShinobiSprite
                    appearance={femaleAppearance}
                    element={element}
                    outfitPrimary="#1E2A3F"
                    outfitAccent={elInfo.color}
                    weaponStyle={weaponStyle}
                    animState={animState}
                    expression={expressionMode === 'auto' ? undefined : expressionMode}
                    hpRatio={combatPreview === 'critical' ? 0.2 : 1}
                    chakraRatio={combatPreview === 'charged' ? 1 : 0.5}
                    comboCount={combatPreview === 'overdrive' ? 4 : 0}
                    rigOptions={sharedRigOptions}
                    rigVariantOverride={draftPatches.wanita}
                    showRigGuides={showRigGuides}
                    onPoseSample={viewMode === 'wanita' ? handlePoseSample : undefined}
                    size={viewMode === 'compare' ? 240 : 276}
                  />
                  <div className="mt-1 rounded-md border border-[#CBD5E1] bg-white/95 px-3 py-1.5 text-center">
                    <div className="text-xs font-extrabold text-[#0F172A]">
                      Kunoichi Wanita · Agile
                    </div>
                    {genderOverrideEnabled && GENDER_OVERRIDE_STATE_SUMMARIES[animState] && (
                      <div className="text-[10px] font-semibold text-[#1E293B]">
                        {GENDER_OVERRIDE_STATE_SUMMARIES[animState]?.wanita}
                      </div>
                    )}
                    <div className="font-mono-num text-[10px] text-[#475569]">
                      Tempo {femaleCadence.toFixed(2)}x · Bahu ({resolvedVariants.wanita.boneOffsets.shoulderLeadX >= 0 ? '+' : ''}
                      {resolvedVariants.wanita.boneOffsets.shoulderLeadX}, {resolvedVariants.wanita.boneOffsets.shoulderLeadY >= 0 ? '+' : ''}
                      {resolvedVariants.wanita.boneOffsets.shoulderLeadY}) · z-Rok {resolvedVariants.wanita.zOrder.waistSkirt}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Timeline Scrubber & Frame Stepping Controls */}
            <div className="relative z-10 rounded-xl border border-[#CBD5E1] bg-white/95 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <SakugaButton size="sm" variant="primary" onClick={handleReplay}>
                    <RotateCcw className="h-3.5 w-3.5" />
                    Picu Ulang
                  </SakugaButton>
                  <SakugaButton size="sm" variant="cedar" onClick={handleTogglePlay}>
                    {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                    {paused ? 'Putar' : 'Jeda'}
                  </SakugaButton>
                  <button
                    type="button"
                    onClick={() => handleStepFrame(-1)}
                    className="inline-flex h-8 items-center gap-0.5 rounded-md border border-[#CBD5E1] bg-[#F8FAFC] px-2 text-xs font-bold text-[#0F172A] hover:bg-[#E6EDF6] cursor-pointer whitespace-nowrap shrink-0"
                    aria-label="Mundur 1 frame"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    1f
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStepFrame(1)}
                    className="inline-flex h-8 items-center gap-0.5 rounded-md border border-[#CBD5E1] bg-[#F8FAFC] px-2 text-xs font-bold text-[#0F172A] hover:bg-[#E6EDF6] cursor-pointer whitespace-nowrap shrink-0"
                    aria-label="Maju 1 frame"
                  >
                    1f
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  <span className="text-[11px] font-bold text-[#64748B]">Laju:</span>
                  {PLAYBACK_RATES.map((rate) => (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => {
                        soundFx.playClick();
                        setPlaybackRate(rate);
                      }}
                      className={`rounded px-2 py-1 font-mono-num text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                        playbackRate === rate
                          ? 'bg-[#141D2F] text-[#FACC15]'
                          : 'bg-[#E6EDF6] text-[#334155] hover:bg-[#CBD5E1]'
                      }`}
                    >
                      {rate}x
                    </button>
                  ))}
                </div>
              </div>

              {/* Scrubber Slider */}
              <div className="mt-3">
                <div className="flex items-center justify-between text-[11px] font-semibold text-[#475569]">
                  <span>Scrubber Timeline ({activeClip.fps} fps)</span>
                  <span className="font-mono-num font-bold text-[#0F172A]">
                    Frame {currentFrameForSlider.toFixed(1)} / {activeClip.length}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={activeClip.length}
                  step={0.25}
                  value={currentFrameForSlider}
                  onChange={(e) => handleScrub(Number(e.target.value))}
                  aria-label="Scrubber Frame Animasi"
                  className="mt-1.5 h-2 w-full cursor-pointer accent-[#DC2626]"
                />
                {animState === 'walk' && (
                  <div className="mt-1 grid grid-cols-4 text-[10px] font-mono-num text-[#64748B]">
                    <span>f0 Kontak Kanan</span>
                    <span>f6 Passing Rendah</span>
                    <span>f12 Kontak Kiri</span>
                    <span className="text-right">f18 Passing · Loop 24f</span>
                  </div>
                )}
                {animState === 'attack' && (
                  <div className="mt-1 grid grid-cols-4 text-[10px] font-mono-num text-[#64748B]">
                    <span>f0–2 Antisipasi</span>
                    <span>f2–5 Strike + Smear</span>
                    <span>f5 Hitstop + Follow</span>
                    <span className="text-right">f11–18 Recovery (7f)</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right Controls Panel */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {/* Sampler, GenderOverride & Hitstop Controls */}
          <div className="rounded-xl border border-[#CBD5E1] bg-white p-4 space-y-3.5">
            <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-2">
              <SlidersHorizontal className="h-4 w-4 text-[#DC2626]" />
              <h3 className="font-display text-sm font-extrabold text-[#0F172A]">
                Parameter Sampler, GenderOverride &amp; Hitstop
              </h3>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-[#0F172A]">GenderOverride Animasi</div>
                <div className="text-[11px] text-[#64748B]">
                  Pria lebih tegap (grounded) · Wanita lebih lincah (agile) di semua klip
                </div>
              </div>
              <AnimatedToggle
                checked={genderOverrideEnabled}
                onChange={(v) => {
                  soundFx.playClick();
                  setGenderOverrideEnabled(v);
                }}
                label={genderOverrideEnabled ? 'Aktif' : 'Netral'}
                className="bg-[#E6EDF6] text-[#0F172A]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-[#0F172A]">Sampler Dual-Rate</div>
                <div className="text-[11px] text-[#64748B]">
                  Primary 24fps stepped · Secondary 60fps halus
                </div>
              </div>
              <AnimatedToggle
                checked={dualRate}
                onChange={(v) => {
                  soundFx.playClick();
                  setDualRate(v);
                }}
                label={dualRate ? '24/60fps' : '60fps'}
                className="bg-[#E6EDF6] text-[#0F172A]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-[#0F172A]">Panduan Pivot &amp; 4.5-Kepala</div>
                <div className="text-[11px] text-[#64748B]">
                  Sinkron otomatis dengan offset tulang bahu &amp; pinggang 3/4
                </div>
              </div>
              <AnimatedToggle
                checked={showRigGuides}
                onChange={(v) => {
                  soundFx.playClick();
                  setShowRigGuides(v);
                }}
                label={showRigGuides ? 'Aktif' : 'Sembunyi'}
                className="bg-[#E6EDF6] text-[#0F172A]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-bold text-[#0F172A]">
                <span>Durasi Hitstop Impact</span>
                <span className="font-mono-num text-[#DC2626]">{hitstopMs} ms</span>
              </div>
              <input
                type="range"
                min={0}
                max={120}
                step={10}
                value={hitstopMs}
                onChange={(e) => setHitstopMs(Number(e.target.value))}
                aria-label="Durasi Hitstop dalam milidetik"
                className="mt-1.5 h-2 w-full cursor-pointer accent-[#DC2626]"
              />
            </div>
          </div>

          {/* Loadout Quick Customizer (Gender-Separated Hair & Face Catalogs) */}
          <div className="rounded-xl border border-[#CBD5E1] bg-white p-4 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-2">
              <div className="flex items-center gap-2">
                <Crosshair className="h-4 w-4 text-[#141D2F]" />
                <h3 className="font-display text-sm font-extrabold text-[#0F172A]">
                  Uji Elemen, Wajah, Rambut &amp; Senjata
                </h3>
              </div>
              <span className="text-[11px] font-bold text-[#64748B]">
                Katalog {variantGender === 'wanita' ? 'Wanita' : 'Pria'}
              </span>
            </div>

            <div>
              <div className="text-[11px] font-bold text-[#475569]">Elemen &amp; Warna Syal</div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {ELEMENTS.map((el) => (
                  <button
                    key={el}
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      setElement(el);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                      element === el
                        ? 'bg-[#141D2F] text-white'
                        : 'bg-[#E6EDF6] text-[#0F172A] hover:bg-[#DCE6F2]'
                    }`}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: ELEMENT_INFO[el].color }}
                    />
                    {ELEMENT_INFO[el].name}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-[11px] font-bold text-[#475569]">
                <span>
                  Gaya Rambut {variantGender === 'wanita' ? 'Kunoichi (W01–W10)' : 'Shinobi (P01–P10)'}
                </span>
                <span className="font-mono-num text-[#0F172A]">
                  {
                    activeHairCatalog[
                      variantGender === 'wanita' ? femaleHairStyle : maleHairStyle
                    ]?.code
                  }
                </span>
              </div>
              <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                {activeHairCatalog.map((h) => {
                  const selected =
                    (variantGender === 'wanita' ? femaleHairStyle : maleHairStyle) === h.id;
                  return (
                    <button
                      key={`${variantGender}-hair-${h.id}`}
                      type="button"
                      onClick={() => {
                        soundFx.playClick();
                        if (variantGender === 'wanita') setFemaleHairStyle(h.id);
                        else setMaleHairStyle(h.id);
                      }}
                      className={`rounded-md px-2.5 py-1.5 text-left text-[11px] font-bold cursor-pointer truncate ${
                        selected
                          ? 'bg-[#141D2F] text-[#FACC15]'
                          : 'bg-[#F1F5F9] text-[#1E293B] hover:bg-[#E2E8F0]'
                      }`}
                    >
                      {h.code} {h.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-[11px] font-bold text-[#475569]">
                <span>
                  Wajah 3/4 {variantGender === 'wanita' ? 'Kunoichi (W1–W8)' : 'Shinobi (P1–P8)'}
                </span>
                <span className="font-mono-num text-[#0F172A]">
                  {
                    activeFaceCatalog[
                      variantGender === 'wanita' ? femaleFaceStyle : maleFaceStyle
                    ]?.code
                  }
                </span>
              </div>
              <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                {activeFaceCatalog.map((f) => {
                  const selected =
                    (variantGender === 'wanita' ? femaleFaceStyle : maleFaceStyle) === f.id;
                  return (
                    <button
                      key={`${variantGender}-face-${f.id}`}
                      type="button"
                      onClick={() => {
                        soundFx.playClick();
                        if (variantGender === 'wanita') setFemaleFaceStyle(f.id);
                        else setMaleFaceStyle(f.id);
                      }}
                      className={`rounded-md px-2.5 py-1 text-left text-[11px] font-bold cursor-pointer truncate ${
                        selected
                          ? 'bg-[#DC2626] text-white'
                          : 'bg-[#F1F5F9] text-[#1E293B] hover:bg-[#E2E8F0]'
                      }`}
                    >
                      {f.code} {f.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-bold text-[#475569]">Senjata (Anti-Clipping Grip)</div>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                {WEAPONS.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      setWeaponStyle(w.id);
                    }}
                    className={`rounded-md px-2 py-1.5 text-center text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                      weaponStyle === w.id
                        ? 'bg-[#DC2626] text-white'
                        : 'bg-[#F1F5F9] text-[#1E293B] hover:bg-[#E2E8F0]'
                    }`}
                  >
                    {w.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Dedicated Rig Variant 3/4 Calibration Panel (Offsets, Proportions, Z-Order & GenderOverride) */}
      <div className="rounded-2xl border-2 border-[#1E293B] bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-3.5">
          <div>
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#DC2626]" />
              <h3 className="font-display text-base font-extrabold text-[#0F172A]">
                Kalibrasi Rig Variant 3/4 — Offset Tulang, Z-Order &amp; GenderOverride
              </h3>
            </div>
            <p className="mt-0.5 text-xs text-[#475569]">
              {activeVariant.postureTag} · Perubahan diterapkan langsung pada stage perbandingan dan
              tersimpan per preset gender.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-lg border border-[#CBD5E1] bg-[#E6EDF6] p-0.5">
              {(
                [
                  { id: 'pria', label: 'Varian Pria' },
                  { id: 'wanita', label: 'Varian Wanita' },
                ] as const
              ).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    setVariantGender(g.id);
                  }}
                  className={`rounded-md px-3 py-1.5 text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    variantGender === g.id
                      ? 'bg-[#141D2F] text-[#FACC15]'
                      : 'text-[#334155] hover:text-[#0F172A]'
                  }`}
                >
                  {g.label}
                  {dirtyGenders[g.id] ? ' *' : ''}
                </button>
              ))}
            </div>

            <SakugaButton size="sm" variant="primary" onClick={handleSaveVariant}>
              <Save className="h-3.5 w-3.5" />
              Simpan Varian
            </SakugaButton>

            <button
              type="button"
              onClick={handleResetVariant}
              className="inline-flex h-8 items-center gap-1 rounded-md border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 text-xs font-bold text-[#334155] hover:bg-[#E6EDF6] cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Default
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left 7 cols: Bone Offsets + Proportion + Override Intensity */}
          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 gap-x-5 gap-y-3 sm:grid-cols-2">
              {OFFSET_SLIDERS.map((spec) => {
                const value = activeVariant.boneOffsets[spec.key];
                return (
                  <div key={spec.key}>
                    <div className="flex items-center justify-between text-xs font-bold text-[#0F172A]">
                      <span>{spec.label}</span>
                      <span className="font-mono-num text-[#DC2626]">
                        {value > 0 ? `+${value}` : value} px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={spec.min}
                      max={spec.max}
                      step={0.5}
                      value={value}
                      onChange={(e) => updateDraftBoneOffset(spec.key, Number(e.target.value))}
                      aria-label={spec.label}
                      className="mt-1 h-1.5 w-full cursor-pointer accent-[#141D2F]"
                    />
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-x-5 gap-y-3 border-t border-[#E2E8F0] pt-3.5 sm:grid-cols-3">
              <div>
                <div className="flex items-center justify-between text-xs font-bold text-[#0F172A]">
                  <span>Lebar Torso</span>
                  <span className="font-mono-num text-[#0284C7]">
                    {activeVariant.proportion.torsoWidthScale.toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={0.84}
                  max={1.18}
                  step={0.01}
                  value={activeVariant.proportion.torsoWidthScale}
                  onChange={(e) => updateDraftProportion('torsoWidthScale', Number(e.target.value))}
                  aria-label="Skala Lebar Torso"
                  className="mt-1 h-1.5 w-full cursor-pointer accent-[#0284C7]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-bold text-[#0F172A]">
                  <span>Skala Kepala</span>
                  <span className="font-mono-num text-[#0284C7]">
                    {activeVariant.proportion.headScale.toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={0.84}
                  max={1.08}
                  step={0.01}
                  value={activeVariant.proportion.headScale}
                  onChange={(e) => updateDraftProportion('headScale', Number(e.target.value))}
                  aria-label="Skala Kepala 3/4"
                  className="mt-1 h-1.5 w-full cursor-pointer accent-[#0284C7]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-bold text-[#0F172A]">
                  <span>Intensitas Override</span>
                  <span className="font-mono-num text-[#DC2626]">
                    {Math.round(activeVariant.overrideIntensity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1.5}
                  step={0.05}
                  value={activeVariant.overrideIntensity}
                  onChange={(e) => updateDraftOverrideIntensity(Number(e.target.value))}
                  aria-label="Intensitas GenderOverride"
                  className="mt-1 h-1.5 w-full cursor-pointer accent-[#DC2626]"
                />
              </div>
            </div>
          </div>

          {/* Right 5 cols: 3/4 Dynamic Z-Order Stack */}
          <div className="lg:col-span-5 lg:border-l lg:border-[#E2E8F0] lg:pl-5">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-extrabold text-[#0F172A]">
                Urutan Z-Order 3/4 (Belakang → Depan)
              </span>
              <span className="font-mono-num text-[11px] font-bold text-[#64748B]">
                8 Layer
              </span>
            </div>

            <div className="divide-y divide-[#E2E8F0] rounded-xl border border-[#CBD5E1] bg-[#F8FAFC]">
              {sortedActiveDepthSlots.map((slotKey, index) => {
                const meta = RIG_DEPTH_SLOT_META[slotKey];
                const zVal = activeVariant.zOrder[slotKey];
                const isKeySwapSlot = slotKey === 'waistSkirt' || slotKey === 'leadLeg';
                return (
                  <div
                    key={slotKey}
                    className={`flex items-center justify-between gap-2 px-3 py-1.5 ${
                      isKeySwapSlot ? 'bg-[#FEF9E7]/70' : ''
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono-num text-[11px] font-extrabold text-[#DC2626]">
                          #{index + 1}
                        </span>
                        <span className="text-xs font-bold text-[#0F172A] truncate">
                          {meta.label}
                        </span>
                      </div>
                      <div className="text-[10px] text-[#64748B] truncate">
                        {meta.roleHint}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="font-mono-num text-[11px] font-bold text-[#475569]">
                        z={zVal}
                      </span>
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => moveDepthSlot(slotKey, -1)}
                        className="inline-flex h-6 w-6 items-center justify-center rounded border border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#E6EDF6] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                        aria-label={`Pindah ${meta.label} lebih belakang`}
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={index === sortedActiveDepthSlots.length - 1}
                        onClick={() => moveDepthSlot(slotKey, 1)}
                        className="inline-flex h-6 w-6 items-center justify-center rounded border border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#E6EDF6] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                        aria-label={`Pindah ${meta.label} lebih depan`}
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* HD Anime Bust-Up 7 Expressions + Story Dialogue & Jutsu Cut-In Preview */}
      <div className="rounded-2xl border-2 border-[#1E293B] bg-[#141D2F] p-4 text-[#F4F7FB]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#334155] pb-3">
          <div className="flex items-center gap-2">
            <MessageSquareText className="h-4 w-4 text-[#FACC15]" />
            <div>
              <h3 className="font-display text-base font-extrabold text-white">
                Potret Bust-Up Anime HD (7 Ekspresi) &amp; Pratinjau Dialog Story
              </h3>
              <p className="text-[11px] text-[#94A3B8]">
                Fondasi visual novel &amp; Jutsu Cut-In — mengikuti katalog wajah &amp; rambut
                khusus Pria dan Kunoichi.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-lg border border-[#334155] bg-[#0B1120] p-0.5">
              {(
                [
                  { id: 'pria', label: 'Pria' },
                  { id: 'wanita', label: 'Kunoichi' },
                ] as const
              ).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    setStoryGender(g.id);
                  }}
                  className={`rounded-md px-2.5 py-1 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                    storyGender === g.id
                      ? 'bg-[#DC2626] text-white'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>

            <SakugaButton
              size="sm"
              variant="primary"
              sparkOnClick
              sparkTheme={element}
              onClick={() => triggerStudioCutIn(storyGender)}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Uji Jutsu Cut-In
            </SakugaButton>
          </div>
        </div>

        {/* 7-Expression Selector Strip */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs font-bold text-[#94A3B8]">Ekspresi:</span>
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              setExpressionMode('auto');
            }}
            className={`rounded-md px-2.5 py-1 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
              expressionMode === 'auto'
                ? 'bg-[#FACC15] text-[#0B1120]'
                : 'bg-[#1E293B] text-[#CBD5E1] hover:bg-[#334155]'
            }`}
          >
            Otomatis (Rig)
          </button>
          {ANIME_EXPRESSION_LIST.map((exp) => (
            <button
              key={exp.id}
              type="button"
              onClick={() => {
                soundFx.playClick();
                setExpressionMode(exp.id);
              }}
              className={`rounded-md px-2.5 py-1 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                expressionMode === exp.id
                  ? 'bg-[#DC2626] text-white'
                  : 'bg-[#1E293B] text-[#CBD5E1] hover:bg-[#334155]'
              }`}
            >
              {exp.label}
            </button>
          ))}
        </div>

        {/* Story Visual-Novel Dialogue Box Preview */}
        <div className="mt-4 flex flex-col items-center gap-4 rounded-xl border border-[#334155] bg-[#0B1120] p-4 sm:flex-row sm:items-end">
          <div className="shrink-0 overflow-hidden rounded-xl border-2 border-[#334155] shadow-lg">
            <ShinobiBustPortrait
              appearance={storyGender === 'pria' ? maleAppearance : femaleAppearance}
              element={element}
              outfitPrimary="#1E2A3F"
              outfitAccent={elInfo.color}
              expression={activeBustExpression}
              size={172}
            />
          </div>

          <div className="flex-1 rounded-xl border border-[#334155] bg-[#141D2F] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-display text-base font-extrabold text-[#FACC15]">
                {storyGender === 'pria' ? 'Ren Kurogane' : 'Ayaka Kazehana'}
              </div>
              <span className="text-xs font-semibold text-[#94A3B8]">
                Elemen {elInfo.name} · Ekspresi {activeQuoteItem.label}
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[#E2E8F0]">
              &ldquo;{activeQuoteItem.sampleQuote}&rdquo;
            </p>
            <div className="mt-3 text-[11px] text-[#64748B]">
              Pratinjau bingkai dialog visual novel — 100% mengikuti katalog wajah &amp; rambut aktif.
            </div>
          </div>
        </div>
      </div>

      {/* Compact Technical Reference Matrix */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="rounded-xl border border-[#CBD5E1] bg-white p-3.5 text-xs">
          <div className="font-mono-num text-[11px] font-extrabold text-[#0284C7]">RIG VARIANT 3/4</div>
          <div className="mt-0.5 font-display text-sm font-bold text-[#0F172A]">
            Offset Bahu, Pinggang &amp; Z-Order Dinamis
          </div>
          <p className="mt-1 leading-relaxed text-[#475569]">
            Pria menaruh paha depan lapis hakama di depan faulds pinggang, sedangkan Kunoichi
            menempatkan rok tempur lipat di depan paha depan agar siluet 3/4 bebas clipping.
          </p>
        </div>

        <div className="rounded-xl border border-[#CBD5E1] bg-white p-3.5 text-xs">
          <div className="font-mono-num text-[11px] font-extrabold text-[#B45309]">GENDEROVERRIDE</div>
          <div className="mt-0.5 font-display text-sm font-bold text-[#0F172A]">
            Grounded Male vs Agile Female
          </div>
          <p className="mt-1 leading-relaxed text-[#475569]">
            Modulasi tempo, elevasi pinggul, sudut bahu, dan ayunan rambut/rok diterapkan ke
            seluruh 11 klip animasi — mulai dari Siaga dan Jalan hingga Serang dan Menang.
          </p>
        </div>

        <div className="rounded-xl border border-[#CBD5E1] bg-white p-3.5 text-xs">
          <div className="font-mono-num text-[11px] font-extrabold text-[#DC2626]">KATALOG TERPISAH</div>
          <div className="mt-0.5 font-display text-sm font-bold text-[#0F172A]">
            10 Rambut &amp; 8 Wajah Khusus Kunoichi
          </div>
          <p className="mt-1 leading-relaxed text-[#475569]">
            Indeks numerik tetap kompatibel penuh dengan slot simpanan lama sambil memisahkan
            seluruh gaya mata, alis, bibir, dan potongan rambut antara Shinobi Pria dan Wanita.
          </p>
        </div>
      </div>
    </div>
  );
};
