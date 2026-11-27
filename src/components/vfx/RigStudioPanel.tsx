import React, { useCallback, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Crosshair,
  MessageSquareText,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Users,
} from 'lucide-react';
import { ELEMENT_INFO } from '../../game/catalog';
import { HAIRSTYLE_CATALOG } from '../../game/customization';
import { soundFx } from '../../game/sound';
import type { ElementType, WeaponVisualStyle } from '../../game/types';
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
  { id: 'idle', label: 'Siaga' },
  { id: 'anticipation', label: 'Kuda-kuda' },
  { id: 'run', label: 'Ninja Run' },
  { id: 'attack', label: 'Serang' },
  { id: 'cast', label: 'Jurus' },
  { id: 'hit', label: 'Terkena' },
  { id: 'dodge', label: 'Hindar' },
  { id: 'win', label: 'Menang' },
  { id: 'dead', label: 'Tumbang' },
];

const ELEMENTS: ElementType[] = ['angin', 'api', 'petir', 'air', 'tanah'];

const HAIRSTYLES = HAIRSTYLE_CATALOG.map((h) => ({
  id: h.id,
  label: `${h.code} ${h.name}`,
}));

const WEAPONS: { id: WeaponVisualStyle; label: string }[] = [
  { id: 'kunai', label: 'Kunai' },
  { id: 'katana', label: 'Katana' },
  { id: 'belati_ganda', label: 'Belati Ganda' },
  { id: 'kipas_raksasa', label: 'Kipas Raksasa' },
  { id: 'pedang_api', label: 'Pedang Api' },
  { id: 'pedang_petir', label: 'Pedang Petir' },
];

const PLAYBACK_RATES = [0.25, 0.5, 1, 2] as const;

interface LiveHudState {
  displayFrame: number;
  isHitstop: boolean;
  smearAlpha: number;
}

export const RigStudioPanel: React.FC = () => {
  const { effectiveQuality, setQuality, characterVisualMode, setCharacterVisualMode } = useVfx();

  const [viewMode, setViewMode] = useState<ViewMode>('compare');
  const [animState, setAnimState] = useState<RigAnimState>('attack');
  const [replayKey, setReplayKey] = useState(0);
  const [paused, setPaused] = useState(false);
  const [manualFrame, setManualFrame] = useState<number | undefined>(undefined);
  const [dualRate, setDualRate] = useState(true);
  const [hitstopMs, setHitstopMs] = useState(70);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [showRigGuides, setShowRigGuides] = useState(false);

  const [element, setElement] = useState<ElementType>('angin');
  const [hairStyle, setHairStyle] = useState<number>(0);
  const [weaponStyle, setWeaponStyle] = useState<WeaponVisualStyle>('katana');
  const [expressionMode, setExpressionMode] = useState<AnimeExpression | 'auto'>('auto');
  const [storyGender, setStoryGender] = useState<'pria' | 'wanita'>('pria');
  const [studioCutIn, setStudioCutIn] = useState<JutsuCutInPayload | null>(null);
  const cutInTimerRef = useRef<number | null>(null);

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

  const sharedRigOptions = {
    dualRate,
    hitstopMs,
    playbackRate,
    paused,
    manualFrame,
    replayKey,
  };

  const maleAppearance = {
    gender: 'pria' as const,
    hairStyle,
    hairColor: '#1B2436',
    skinColor: '#F3C7A4',
    headbandColor: '#DC2626',
  };

  const femaleAppearance = {
    gender: 'wanita' as const,
    hairStyle: hairStyle === 0 ? 1 : hairStyle,
    hairColor: '#1B2436',
    skinColor: '#FBE3D0',
    headbandColor: '#DC2626',
  };

  React.useEffect(() => {
    return () => {
      if (cutInTimerRef.current) window.clearTimeout(cutInTimerRef.current);
    };
  }, []);

  const triggerStudioCutIn = (gender: 'pria' | 'wanita') => {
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
            className="rounded-md bg-[#141D2F] px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer whitespace-nowrap"
          >
            Aktifkan Mode Penuh
          </button>
        </div>
      )}

      {/* Top Selector Strip: Gender Comparison + 7 Rig States */}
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
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === m.id
                  ? 'bg-[#141D2F] text-white'
                  : 'bg-[#E6EDF6] text-[#0F172A] hover:bg-[#DCE6F2]'
              }`}
            >
              {m.label}
            </button>
          ))}

          <div className="ml-1 flex rounded-lg border border-[#CBD5E1] bg-[#E6EDF6] p-0.5">
            {(
              [
                { id: 'pixi_rig', label: 'PixiJS Anime Rig' },
                { id: 'anime_hd', label: 'Splash Art HD' },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  setCharacterVisualMode(mode.id);
                  if (mode.id === 'anime_hd') setShowRigGuides(false);
                }}
                className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  characterVisualMode === mode.id
                    ? 'bg-[#DC2626] text-white'
                    : 'text-[#334155] hover:text-[#0F172A]'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {ANIM_STATES.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => triggerState(st.id)}
              className={`rounded-md px-2.5 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                animState === st.id
                  ? 'bg-[#DC2626] text-white'
                  : 'bg-[#F1F5F9] text-[#1E293B] hover:bg-[#E2E8F0]'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main 12-Col Studio Layout */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left/Main Blueprint Inspection Stage */}
        <div className="lg:col-span-7 flex flex-col">
          <div className="blueprint-grid-bg relative flex min-h-[370px] flex-col justify-between overflow-hidden rounded-2xl border-2 border-[#1E293B] p-4">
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
              </div>

              <div className="flex items-center gap-2 text-[11px] font-bold">
                {hud.smearAlpha > 0.08 && (
                  <span className="rounded bg-[#0284C7] px-2 py-0.5 text-white whitespace-nowrap">
                    SMEAR BILAH
                  </span>
                )}
                <span
                  className={`rounded px-2 py-0.5 font-mono-num whitespace-nowrap transition-colors ${
                    hud.isHitstop
                      ? 'bg-[#DC2626] text-white'
                      : 'bg-[#1E293B] text-[#94A3B8]'
                  }`}
                >
                  {hud.isHitstop ? 'HITSTOP AKTIF (0x / 0.3x)' : `Hitstop: ${hitstopMs} ms`}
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
                    rigOptions={sharedRigOptions}
                    showRigGuides={showRigGuides}
                    onPoseSample={handlePoseSample}
                    size={viewMode === 'compare' ? 236 : 272}
                  />
                  <div className="mt-1 rounded-md border border-[#CBD5E1] bg-white/95 px-3 py-1 text-center">
                    <div className="text-xs font-extrabold text-[#0F172A]">Shinobi Pria</div>
                    <div className="text-[10px] text-[#475569]">
                      Bahu V-taper · Celana longgar · Sabuk utilitas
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
                    rigOptions={sharedRigOptions}
                    showRigGuides={showRigGuides}
                    onPoseSample={viewMode === 'wanita' ? handlePoseSample : undefined}
                    size={viewMode === 'compare' ? 236 : 272}
                  />
                  <div className="mt-1 rounded-md border border-[#CBD5E1] bg-white/95 px-3 py-1 text-center">
                    <div className="text-xs font-extrabold text-[#0F172A]">Kunoichi Wanita</div>
                    <div className="text-[10px] text-[#475569]">
                      Pinggang ramping · Rok tempur terpisah · Sarung paha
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
                    className="inline-flex h-8 items-center gap-0.5 rounded-md border border-[#CBD5E1] bg-[#F8FAFC] px-2 text-xs font-bold text-[#0F172A] hover:bg-[#E6EDF6] cursor-pointer whitespace-nowrap"
                    aria-label="Mundur 1 frame"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    1f
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStepFrame(1)}
                    className="inline-flex h-8 items-center gap-0.5 rounded-md border border-[#CBD5E1] bg-[#F8FAFC] px-2 text-xs font-bold text-[#0F172A] hover:bg-[#E6EDF6] cursor-pointer whitespace-nowrap"
                    aria-label="Maju 1 frame"
                  >
                    1f
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Playback Rate Pills */}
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
                      className={`rounded px-2 py-1 font-mono-num text-[11px] font-bold cursor-pointer ${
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
          {/* Dual-Rate, Hitstop & Rig Guide Controls */}
          <div className="rounded-xl border border-[#CBD5E1] bg-white p-4 space-y-4">
            <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-2">
              <SlidersHorizontal className="h-4 w-4 text-[#DC2626]" />
              <h3 className="font-display text-sm font-extrabold text-[#0F172A]">
                Parameter Sampler &amp; Hitstop
              </h3>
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
                <div className="text-xs font-bold text-[#0F172A]">Panduan Pivot &amp; 5-Kepala</div>
                <div className="text-[11px] text-[#64748B]">
                  Garis 0H–5H · Titik Cyan (Primary) &amp; Amber (Secondary)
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
              <div className="mt-0.5 flex justify-between font-mono-num text-[10px] text-[#64748B]">
                <span>0 ms (Tanpa jeda)</span>
                <span>70 ms (Rekomendasi)</span>
                <span>120 ms (Berat)</span>
              </div>
            </div>
          </div>

          {/* Loadout Quick Customizer */}
          <div className="rounded-xl border border-[#CBD5E1] bg-white p-4 space-y-3.5">
            <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-2">
              <Crosshair className="h-4 w-4 text-[#141D2F]" />
              <h3 className="font-display text-sm font-extrabold text-[#0F172A]">
                Uji Elemen, Rambut &amp; Senjata (2-Layer Grip)
              </h3>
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
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-bold cursor-pointer ${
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
              <div className="text-[11px] font-bold text-[#475569]">Gaya Rambut (01–04)</div>
              <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                {HAIRSTYLES.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      setHairStyle(h.id);
                    }}
                    className={`rounded-md px-2.5 py-1.5 text-left text-xs font-bold cursor-pointer ${
                      hairStyle === h.id
                        ? 'bg-[#141D2F] text-[#FACC15]'
                        : 'bg-[#F1F5F9] text-[#1E293B] hover:bg-[#E2E8F0]'
                    }`}
                  >
                    {h.label}
                  </button>
                ))}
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

      {/* NEW: HD Anime Bust-Up 7 Expressions + Story Dialogue & Jutsu Cut-In Preview */}
      <div className="rounded-2xl border-2 border-[#1E293B] bg-[#141D2F] p-4 text-[#F4F7FB]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#334155] pb-3">
          <div className="flex items-center gap-2">
            <MessageSquareText className="h-4 w-4 text-[#FACC15]" />
            <div>
              <h3 className="font-display text-base font-extrabold text-white">
                Potret Bust-Up Anime HD (7 Ekspresi) &amp; Pratinjau Dialog Story
              </h3>
              <p className="text-[11px] text-[#94A3B8]">
                Fondasi visual novel &amp; Jutsu Cut-In — 100% mengikuti kustomisasi rambut, warna,
                elemen, dan postur karakter.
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
                  className={`rounded-md px-2.5 py-1 text-xs font-bold cursor-pointer whitespace-nowrap ${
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

        {/* 7-Expression Selector Strip (Also overrides Full-Body Rig faces!) */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs font-bold text-[#94A3B8]">Ekspresi:</span>
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              setExpressionMode('auto');
            }}
            className={`rounded-md px-2.5 py-1 text-xs font-bold cursor-pointer whitespace-nowrap ${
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
              className={`rounded-md px-2.5 py-1 text-xs font-bold cursor-pointer whitespace-nowrap ${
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
              Pratinjau bingkai dialog visual novel — siap dihubungkan ke alur Story berikutnya.
            </div>
          </div>
        </div>
      </div>

      {/* Compact Technical Reference Matrix from PDF Analysis */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="rounded-xl border border-[#CBD5E1] bg-white p-3.5 text-xs">
          <div className="font-mono-num text-[11px] font-extrabold text-[#0284C7]">[TERUKUR]</div>
          <div className="mt-0.5 font-display text-sm font-bold text-[#0F172A]">
            Timeline 24fps &amp; Anti-Clipping
          </div>
          <p className="mt-1 leading-relaxed text-[#475569]">
            Base timeline 24 fps, draw-order kaku (lengan belakang di belakang torso/kepala, grip
            senjata 2-layer di bawah telapak &amp; di atas jari), serta proporsi 5-kepala.
          </p>
        </div>

        <div className="rounded-xl border border-[#CBD5E1] bg-white p-3.5 text-xs">
          <div className="font-mono-num text-[11px] font-extrabold text-[#B45309]">[INFERENSI]</div>
          <div className="mt-0.5 font-display text-sm font-bold text-[#0F172A]">
            Hierarki Bone &amp; Anatomi Terpisah
          </div>
          <p className="mt-1 leading-relaxed text-[#475569]">
            Rantai tulang <code>hips → spine → chest → head</code>, rantai 3-segmen syal, dan
            pemisahan siluet penuh Pria (bahu lebar + celana longgar) vs Kunoichi (pinggang
            ramping + rok tempur).
          </p>
        </div>

        <div className="rounded-xl border border-[#CBD5E1] bg-white p-3.5 text-xs">
          <div className="font-mono-num text-[11px] font-extrabold text-[#DC2626]">[USULAN]</div>
          <div className="mt-0.5 font-display text-sm font-bold text-[#0F172A]">
            Dual-Rate, Hitstop 70ms &amp; Recovery 7f
          </div>
          <p className="mt-1 leading-relaxed text-[#475569]">
            Primary 24fps stepped + Secondary 60fps lag 2–3f; Hitstop f5 membekukan primary (0x)
            sambil melambatkan syal/rambut/rok (0.3x), smear bilah 2f (f3–f4), dan recovery cepat
            7 frame (f11–f18).
          </p>
        </div>
      </div>
    </div>
  );
};
