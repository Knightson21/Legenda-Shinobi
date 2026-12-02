import React, { useMemo, useRef, useState } from 'react';
import { BookOpen, Play, Shield, Sparkles, Swords } from 'lucide-react';
import {
  ENEMY_SPRITE_LIST,
  SKILL_ASSET_LIST,
  type EnemyBestiaryCategory,
  type EnemySpriteMeta,
  type SkillAssetMeta,
} from '../../game/assetRegistry';
import {
  CATEGORY_LABELS,
  ELEMENT_INFO,
  EQUIPMENT_CATALOG,
  JUTSU_CATALOG,
  STATUS_LABELS,
} from '../../game/catalog';
import { SLOT_LABELS } from '../../game/customEquipmentSystem';
import { resolvePlayerEquipmentVisuals } from '../../game/engine';
import { resolveEquipmentMaterialTier } from '../../game/gearVisualizer';
import { getJutsuChoreography } from '../../game/jutsuChoreography';
import { soundFx } from '../../game/sound';
import type { BattleUnit, EquipmentDef, JutsuDeliveryMode, NinjaProfile } from '../../game/types';
import { VfxBurst } from '../battle/BattleVfxLayer';
import {
  ChakraFocusRingSvg,
  HandSealCutInBox,
  type HandSealEvent,
} from '../battle/HandSealCutInBox';
import { UnitStatusVisualOverlay } from '../battle/UnitStatusVisualOverlay';
import { ElementEmblem } from '../sprites/ElementEmblem';
import { HdEnemyVectorRig } from '../sprites/HdEnemyVectorRig';
import { ShinobiSprite } from '../sprites/ShinobiSprite';
import { SkillIcon } from '../sprites/SkillAssetComponents';
import { StatusEffectIcon } from '../sprites/StatusEffectIcon';
import { ModalShell } from '../ui/ModalShell';
import { SakugaButton } from '../vfx';

interface EncyclopediaModalProps {
  profile: NinjaProfile;
  onClose: () => void;
}

type EncyclopediaTab = 'musuh' | 'jurus' | 'kustomisasi';
type EnemyFilter = 'semua' | EnemyBestiaryCategory;
type SkillFilter = 'semua' | 'api' | 'air' | 'petir' | 'angin' | 'tanah' | 'genjutsu' | 'taijutsu';

const ENEMY_FILTER_LABELS: Record<EnemyFilter, string> = {
  semua: 'Semua (30)',
  latihan: 'Latihan',
  bandit: 'Bandit',
  shinobi: 'Shinobi',
  samurai: 'Samurai',
  boss: 'Boss',
};

const SKILL_FILTER_LABELS: Record<SkillFilter, string> = {
  semua: 'Semua (40)',
  api: 'Api',
  air: 'Air',
  petir: 'Petir',
  angin: 'Angin',
  tanah: 'Tanah',
  genjutsu: 'Genjutsu',
  taijutsu: 'Taijutsu & Utilitas',
};

const DELIVERY_MODE_LABELS: Record<JutsuDeliveryMode, string> = {
  melee_dash: 'Serbuan Jarak Dekat',
  projectile: 'Proyektil Jarak Jauh',
  sky_strike: 'Serangan dari Langit',
  ground_eruption: 'Letusan dari Tanah',
  genjutsu_illusion: 'Ilusi Genjutsu (Stun)',
  self_aura: 'Aura Diri / Tim',
};

const RIG_16_PARTS = [
  { code: 'baju (set_png)', label: 'Slot Baju: 18 Kostum Ninja Saga Asli & Zirah Badan' },
  { code: 'senjata (melee)', label: 'Slot Senjata: Katana, Odachi, Kunai, Tombak & Sabit' },
  { code: 'rambut + wajah', label: 'Katalog Rambut & Wajah Ninja Saga Asli (Pria & Wanita)' },
  { code: 'rig 6.2H 30fps', label: 'Animasi Kuda-Kuda, Lari Ninja, 59 Jurus & Lompat Mundur' },
];

export const EncyclopediaModal: React.FC<EncyclopediaModalProps> = ({ profile, onClose }) => {
  const [tab, setTab] = useState<EncyclopediaTab>('musuh');

  // Tab 1: 30 Enemies Bestiary
  const [enemyFilter, setEnemyFilter] = useState<EnemyFilter>('semua');
  const [selectedEnemy, setSelectedEnemy] = useState<EnemySpriteMeta>(ENEMY_SPRITE_LIST[0]);
  const [enemyAnim, setEnemyAnim] = useState<BattleUnit['animState']>('idle');

  // Tab 2: 40 Classic Skills
  const [skillFilter, setSkillFilter] = useState<SkillFilter>('semua');
  const [selectedSkill, setSelectedSkill] = useState<SkillAssetMeta>(SKILL_ASSET_LIST[9]); // skill_10 Katon Fireball
  const [previewPhase, setPreviewPhase] = useState<'idle' | 'seal' | 'burst'>('idle');
  const [previewBurstKey, setPreviewBurstKey] = useState(0);
  const [previewSealEvent, setPreviewSealEvent] = useState<HandSealEvent | null>(null);
  const previewTimersRef = useRef<number[]>([]);

  // Tab 3: 5-Slot Equipment & Rig preview
  const [previewGear, setPreviewGear] = useState<EquipmentDef | null>(null);
  const [previewOutfitGender, setPreviewOutfitGender] = useState<'keduanya' | 'pria' | 'wanita'>(
    'keduanya'
  );

  const gearVisuals = resolvePlayerEquipmentVisuals(profile);

  const clearPreviewTimers = () => {
    previewTimersRef.current.forEach((id) => window.clearTimeout(id));
    previewTimersRef.current = [];
  };

  const filteredEnemies = useMemo(() => {
    if (enemyFilter === 'semua') return ENEMY_SPRITE_LIST;
    return ENEMY_SPRITE_LIST.filter((e) => e.category === enemyFilter);
  }, [enemyFilter]);

  const jutsuBySkillAsset = useMemo(() => {
    const map = new Map<string, (typeof JUTSU_CATALOG)[number]>();
    for (const j of JUTSU_CATALOG) {
      if (j.skillAssetId && !map.has(j.skillAssetId)) {
        map.set(j.skillAssetId, j);
      }
    }
    return map;
  }, []);

  const filteredSkills = useMemo(() => {
    return SKILL_ASSET_LIST.filter((s) => {
      if (skillFilter === 'semua') return true;
      return s.element === skillFilter;
    });
  }, [skillFilter]);

  const showcaseGearCatalog = useMemo(
    () =>
      EQUIPMENT_CATALOG.filter(
        (e) => (e.slot === 'badan' || e.slot === 'senjata') && (e.source === 'boss' || e.source === 'arena')
      ),
    []
  );

  const selectedJutsu = jutsuBySkillAsset.get(selectedSkill.id);
  const selectedChoreo = getJutsuChoreography(selectedJutsu);

  const handleTestSkillAnimation = (skill: SkillAssetMeta) => {
    clearPreviewTimers();
    const linked = jutsuBySkillAsset.get(skill.id);
    const choreo = getJutsuChoreography(linked);
    soundFx.playJutsu(skill.element, linked?.id);
    const displayName = linked?.name ?? skill.label;

    if (skill.usesHandSeal !== false || choreo.sealPose !== 'none') {
      setPreviewPhase('seal');
      setPreviewSealEvent({
        id: `enc_seal_${Date.now()}`,
        side: 'pemain',
        category: skill.element,
        jutsuName: displayName,
        durationMs: 460,
      });
      const t1 = window.setTimeout(() => {
        setPreviewSealEvent(null);
        setPreviewPhase('burst');
        setPreviewBurstKey((k) => k + 1);
      }, 480);
      const t2 = window.setTimeout(() => {
        setPreviewPhase('idle');
      }, 1350);
      previewTimersRef.current.push(t1, t2);
    } else {
      setPreviewSealEvent(null);
      setPreviewPhase('burst');
      setPreviewBurstKey((k) => k + 1);
      const t1 = window.setTimeout(() => setPreviewPhase('idle'), 980);
      previewTimersRef.current.push(t1);
    }
  };

  const learnedClassicCount = useMemo(() => {
    return SKILL_ASSET_LIST.filter((s) => {
      const j = jutsuBySkillAsset.get(s.id);
      return j && profile.learnedJutsuIds.includes(j.id);
    }).length;
  }, [jutsuBySkillAsset, profile.learnedJutsuIds]);

  const ownedShowcaseCount = useMemo(() => {
    return showcaseGearCatalog.filter((r) => profile.ownedEquipmentIds.includes(r.id)).length;
  }, [profile.ownedEquipmentIds, showcaseGearCatalog]);

  return (
    <ModalShell
      title="Ensiklopedia Ninja Pemburu — Arsip Gulungan Desa"
      subtitle="Katalog interaktif 30 musuh, 40 gulungan jurus beserta uji animasi & suara unik, serta katalog Baju & Senjata."
      onClose={() => {
        clearPreviewTimers();
        onClose();
      }}
      rightSlot={
        <div className="flex items-center gap-3 font-mono-num text-xs font-bold text-[#FDE047]">
          <span>30 Musuh</span>
          <span className="text-[#94A3B8]">·</span>
          <span>{learnedClassicCount}/40 Jurus</span>
          <span className="text-[#94A3B8]">·</span>
          <span>
            {ownedShowcaseCount}/{showcaseGearCatalog.length} Baju &amp; Senjata
          </span>
        </div>
      }
    >
      {/* Top Section Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#CBD5E1] pb-4">
        {(
          [
            { id: 'musuh', label: 'Bestiari 30 Musuh', icon: Swords },
            { id: 'jurus', label: 'Gulungan 40 Jurus', icon: Sparkles },
            { id: 'kustomisasi', label: 'Katalog Baju & Senjata', icon: Shield },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                soundFx.playClick();
                clearPreviewTimers();
                setPreviewPhase('idle');
                setPreviewSealEvent(null);
                setTab(t.id);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-4 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'border-[#D99B26] bg-[#090D16] text-[#FACC15]'
                  : 'border-[#CBD5E1] bg-white text-[#090D16] hover:bg-[#E6EDF6]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: BESTIARI 30 MUSUH */}
      {tab === 'musuh' && (
        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left: Filter + 30 Enemies List */}
          <div className="lg:col-span-7">
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(ENEMY_FILTER_LABELS) as EnemyFilter[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    setEnemyFilter(f);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    enemyFilter === f
                      ? 'bg-[#991B1B] text-[#FEF2F2]'
                      : 'bg-[#E6EDF6] text-[#0F172A] hover:bg-[#DCE6F2]'
                  }`}
                >
                  {ENEMY_FILTER_LABELS[f]}
                </button>
              ))}
            </div>

            <div className="mt-3 grid max-h-[420px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3 shinobi-scroll">
              {filteredEnemies.map((ene) => {
                const isSelected = selectedEnemy.id === ene.id;
                return (
                  <button
                    key={ene.id}
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      setSelectedEnemy(ene);
                      setEnemyAnim('idle');
                    }}
                    className={`flex flex-col items-start rounded-xl border p-2.5 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#DC2626] bg-[#FEF2F2]'
                        : 'border-[#CBD5E1] bg-white hover:bg-[#F1F5F9]'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-1">
                      <span className="font-mono-num text-[10px] font-extrabold text-[#64748B]">
                        {ene.id}
                      </span>
                      <ElementEmblem category={ene.element} size={15} />
                    </div>
                    <div className="mt-1 line-clamp-2 font-display text-xs font-bold text-[#0F172A]">
                      {ene.name}
                    </div>
                    <div className="mt-1 text-[10px] font-semibold capitalize text-[#475569]">
                      {ene.category}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Interactive HD Enemy Preview & Anim Tester */}
          <div className="rounded-xl border border-[#CBD5E1] bg-white p-4 lg:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-num text-xs font-extrabold text-[#991B1B]">
                {selectedEnemy.id.toUpperCase()} · {selectedEnemy.category.toUpperCase()}
              </span>
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#334155]">
                <ElementEmblem category={selectedEnemy.element} size={16} />
                <span>{ELEMENT_INFO[selectedEnemy.element].name}</span>
              </div>
            </div>

            <h3 className="mt-1 font-display text-lg font-extrabold text-[#0F172A]">
              {selectedEnemy.name}
            </h3>

            {/* Live Stage Preview Box */}
            <div className="relative mt-3 flex h-[226px] items-center justify-center overflow-hidden rounded-xl border-2 border-[#273248] bg-gradient-to-b from-[#090D16] via-[#131D31] to-[#0B1220]">
              <div className={`relative ${enemyAnim === 'stunned' ? 'anim-stun-wobble' : ''}`}>
                <HdEnemyVectorRig
                  spriteId={selectedEnemy.id}
                  animState={enemyAnim}
                  facing="left"
                  hitFlash={enemyAnim === 'hit'}
                  size={188}
                />
                <UnitStatusVisualOverlay
                  statuses={[]}
                  isAlive={enemyAnim !== 'dead'}
                  forceStunned={enemyAnim === 'stunned'}
                  compact
                />
              </div>
            </div>

            {/* Animation State Controls (includes Pingsan / Stun test) */}
            <div className="mt-3 grid grid-cols-5 gap-1.5">
              {(
                [
                  { state: 'idle', label: 'Siaga' },
                  { state: 'attack', label: 'Serang' },
                  { state: 'hit', label: 'Terkena' },
                  { state: 'stunned', label: 'Pingsan' },
                  { state: 'dead', label: 'KO' },
                ] as { state: BattleUnit['animState']; label: string }[]
              ).map((btn) => (
                <button
                  key={btn.state}
                  type="button"
                  onClick={() => {
                    if (btn.state === 'stunned') {
                      soundFx.playStun();
                    } else {
                      soundFx.playClick();
                    }
                    setEnemyAnim(btn.state);
                  }}
                  className={`rounded-lg border py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    enemyAnim === btn.state
                      ? btn.state === 'stunned'
                        ? 'border-[#C084FC] bg-[#4C1D95] text-[#FDE047]'
                        : 'border-[#D99B26] bg-[#090D16] text-[#FACC15]'
                      : 'border-[#CBD5E1] bg-[#E6EDF6] text-[#090D16] hover:bg-[#DCE6F2]'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>

            <p className="mt-3 text-xs leading-relaxed text-[#334155]">
              {selectedEnemy.description}
            </p>

            {selectedEnemy.signatureAttack && (
              <div className="mt-2.5 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-xs text-[#78350F]">
                <strong>Serangan Khas:</strong> {selectedEnemy.signatureAttack}
              </div>
            )}

            <div className="mt-2.5 border-t border-[#E2E8F0] pt-2 text-[11px] font-semibold text-[#475569]">
              <strong>Lokasi Muncul:</strong> {selectedEnemy.locations}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: GULUNGAN 40 JURUS */}
      {tab === 'jurus' && (
        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left: Filter + 40 Classic Skills Grid */}
          <div className="lg:col-span-7">
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(SKILL_FILTER_LABELS) as SkillFilter[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    setSkillFilter(f);
                  }}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    skillFilter === f
                      ? f === 'genjutsu'
                        ? 'border-[#C084FC] bg-[#4C1D95] text-[#F5D0FE]'
                        : 'border-[#D99B26] bg-[#090D16] text-[#FACC15]'
                      : 'border-[#CBD5E1] bg-white text-[#090D16] hover:bg-[#E6EDF6]'
                  }`}
                >
                  {SKILL_FILTER_LABELS[f]}
                </button>
              ))}
            </div>

            <div className="mt-3 grid max-h-[430px] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 shinobi-scroll">
              {filteredSkills.map((skill) => {
                const linked = jutsuBySkillAsset.get(skill.id);
                const learned = linked ? profile.learnedJutsuIds.includes(linked.id) : false;
                const isSelected = selectedSkill.id === skill.id;
                const accent =
                  skill.element === 'genjutsu'
                    ? '#9333EA'
                    : skill.element === 'taijutsu'
                    ? '#E11D48'
                    : skill.element === 'bloodline'
                    ? '#7E22CE'
                    : ELEMENT_INFO[skill.element].color;

                return (
                  <button
                    key={skill.id}
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      clearPreviewTimers();
                      setPreviewPhase('idle');
                      setPreviewSealEvent(null);
                      setSelectedSkill(skill);
                    }}
                    className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#DC2626] bg-[#FEF2F2]'
                        : 'border-[#CBD5E1] bg-white hover:bg-[#F1F5F9]'
                    }`}
                  >
                    <SkillIcon
                      skillId={skill.id}
                      category={skill.element}
                      size={42}
                      accentColor={accent}
                      alt={linked?.name ?? skill.label}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1 text-[10px] font-bold text-[#64748B]">
                        <span className="font-mono-num">{skill.id}</span>
                        <span className={learned ? 'text-[#15803D]' : 'text-[#64748B]'}>
                          {learned ? 'Dikuasai' : 'Belum'}
                        </span>
                      </div>
                      <div className="truncate font-display text-xs font-bold text-[#090D16]">
                        {linked?.name ?? skill.label}
                      </div>
                      <div className="truncate text-[10px] font-semibold text-[#475569]">
                        {CATEGORY_LABELS[skill.element]} · {DELIVERY_MODE_LABELS[skill.deliveryMode]}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Live Uji Jurus Playback Stage */}
          {(() => {
            const isSelfAura = selectedChoreo.stageVfx === 'self_aura';
            const isGenjutsu = selectedChoreo.stageVfx === 'genjutsu_illusion';
            const isMelee = selectedChoreo.approach !== 'in_place';
            const casterAnim: BattleUnit['animState'] =
              previewPhase === 'seal'
                ? selectedChoreo.sealPose !== 'none'
                  ? selectedChoreo.sealPose
                  : 'cast'
                : previewPhase === 'burst'
                ? selectedChoreo.rigPose
                : 'idle';
            const targetAnim: BattleUnit['animState'] =
              previewPhase === 'burst' && !isSelfAura
                ? isGenjutsu
                  ? 'stunned'
                  : 'hit'
                : 'idle';
            const ringAccent =
              selectedSkill.element === 'genjutsu'
                ? '#C084FC'
                : selectedSkill.element === 'taijutsu'
                ? '#FB7185'
                : selectedSkill.element === 'bloodline'
                ? '#C084FC'
                : ELEMENT_INFO[selectedSkill.element].color;

            return (
              <div className="rounded-xl border border-[#CBD5E1] bg-white p-4 lg:col-span-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-num text-xs font-extrabold text-[#1E3A8A]">
                    {selectedSkill.id.toUpperCase()} · {CATEGORY_LABELS[selectedSkill.element]}
                  </span>
                  {selectedSkill.katakanaSfx && (
                    <span className="font-display text-xs font-black italic text-[#DC2626]">
                      SFX: {selectedSkill.katakanaSfx}
                    </span>
                  )}
                </div>

                <h3 className="mt-1 font-display text-lg font-extrabold text-[#090D16]">
                  {selectedJutsu?.name ?? selectedSkill.label}
                </h3>

                {/* Interactive Battle Stage Preview */}
                <div className="relative mt-3 flex h-[230px] items-end justify-between overflow-hidden rounded-xl border-2 border-[#273248] bg-gradient-to-b from-[#090D16] via-[#131D31] to-[#0B1220] px-5 pb-5">
                  {/* Genjutsu Hypnotic Dim Wash */}
                  {previewPhase === 'burst' && isGenjutsu && (
                    <div
                      className="pointer-events-none absolute inset-0 z-10 anim-genjutsu-pulse"
                      style={{
                        background:
                          'radial-gradient(circle at 70% 50%, rgba(147,51,234,0.45) 0%, rgba(220,38,38,0.22) 55%, rgba(9,13,22,0.75) 100%)',
                      }}
                    />
                  )}

                  {/* Hand-Seal Cut-In during seal phase */}
                  {previewSealEvent && (
                    <div className="absolute left-2.5 top-2.5 z-40">
                      <HandSealCutInBox sealEvent={previewSealEvent} inlinePreview />
                    </div>
                  )}

                  {/* Caster Shinobi (Left) + Chakra Focus Ring + Self-Aura VFX */}
                  <div
                    className={`relative z-20 flex items-center justify-center transition-transform duration-150 ${
                      previewPhase === 'burst' && isMelee ? 'translate-x-10' : ''
                    }`}
                  >
                    {previewPhase === 'seal' && (
                      <div className="pointer-events-none absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2">
                        <ChakraFocusRingSvg accentColor={ringAccent} size={112} progress={0.5} />
                      </div>
                    )}
                    <ShinobiSprite
                      appearance={gearVisuals.appearance}
                      element={profile.primaryElement}
                      outfitPrimary={gearVisuals.outfitPrimary}
                      outfitAccent={gearVisuals.outfitAccent}
                      headgearPrimaryColor={gearVisuals.headgearPrimaryColor}
                      vambraceStyle={gearVisuals.vambraceStyle}
                      vambracePrimaryColor={gearVisuals.vambracePrimaryColor}
                      greavesStyle={gearVisuals.greavesStyle}
                      greavesPrimaryColor={gearVisuals.greavesPrimaryColor}
                      weaponStyle={gearVisuals.weaponStyle}
                      weaponPrimaryColor={gearVisuals.weaponPrimaryColor}
                      facing="right"
                      animState={casterAnim}
                      size={122}
                    />
                    {previewPhase === 'burst' && isSelfAura && (
                      <VfxBurst
                        category={selectedSkill.element}
                        eventKey={previewBurstKey}
                        skillAssetId={selectedSkill.id}
                        fromSide="pemain"
                        katakanaSfx={selectedSkill.katakanaSfx}
                      />
                    )}
                  </div>

                  {/* Target Training Scarecrow (Right) + Signature VFX Burst + Genjutsu Stun Preview */}
                  <div
                    className={`relative z-20 flex items-center justify-center ${
                      previewPhase === 'burst' && isGenjutsu ? 'anim-stun-wobble' : ''
                    }`}
                  >
                    <HdEnemyVectorRig
                      spriteId="ene_01"
                      animState={targetAnim}
                      facing="left"
                      hitFlash={previewPhase === 'burst' && !isSelfAura && !isGenjutsu}
                      size={126}
                    />
                    {previewPhase === 'burst' && isGenjutsu && (
                      <UnitStatusVisualOverlay statuses={[]} isAlive forceStunned compact />
                    )}
                    {previewPhase === 'burst' && !isSelfAura && (
                      <VfxBurst
                        category={selectedSkill.element}
                        eventKey={previewBurstKey}
                        skillAssetId={selectedSkill.id}
                        fromSide="pemain"
                        katakanaSfx={selectedSkill.katakanaSfx}
                      />
                    )}
                  </div>
                </div>

                <div className="mt-3">
                  <SakugaButton
                    variant="primary"
                    size="sm"
                    sparkOnClick
                    sparkTheme={selectedSkill.element === 'taijutsu' ? 'emas' : selectedSkill.element}
                    onClick={() => handleTestSkillAnimation(selectedSkill)}
                    className="w-full justify-center"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Uji Animasi &amp; Suara Unik
                  </SakugaButton>
                  <div className="mt-1.5 text-center text-[11px] font-bold text-[#78350F]">
                    Koreografi: {selectedChoreo.styleLabel}
                  </div>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-[#334155]">
                  {selectedJutsu?.description ??
                    `Teknik klasik ${selectedSkill.label} bergaya ${DELIVERY_MODE_LABELS[selectedSkill.deliveryMode]}.`}
                </p>

                {selectedJutsu && (
                  <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 font-mono-num text-xs font-semibold text-[#1E293B]">
                    <div>Biaya: {selectedJutsu.cpCost} CP</div>
                    <div>Cooldown: {selectedJutsu.cooldown} giliran</div>
                    <div>
                      Daya:{' '}
                      {selectedJutsu.damageMultiplier > 0
                        ? `${Math.round(selectedJutsu.damageMultiplier * 100)}%`
                        : 'Dukungan'}
                    </div>
                    <div>Min Lv.{selectedJutsu.minLevel}</div>
                    {selectedJutsu.effect && (
                      <div className="col-span-2 flex items-center gap-1.5 text-[#7E22CE]">
                        <StatusEffectIcon type={selectedJutsu.effect.type} size={15} />
                        <span>
                          Efek: {STATUS_LABELS[selectedJutsu.effect.type].name} (
                          {Math.round(selectedJutsu.effect.chance * 100)}%)
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {/* TAB 3: KOLEKSI ZIRAH 5-SLOT */}
      {tab === 'kustomisasi' && (
        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left: 5-Slot Shinobi Rig Architecture & Male (_0) vs Female (_1) Comparison */}
          <div className="rounded-xl border border-[#CBD5E1] bg-white p-4 lg:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <BookOpen className="h-4 w-4 text-[#DC2626]" />
                <h3 className="font-display text-base font-extrabold text-[#0F172A]">
                  Arsitektur Rig 5-Slot &amp; Varian Pria / Wanita
                </h3>
              </div>
              <div className="flex rounded-lg border border-[#CBD5E1] bg-[#E6EDF6] p-0.5 text-[11px] font-bold">
                {(
                  [
                    { id: 'keduanya', label: 'Bandingkan' },
                    { id: 'pria', label: 'Pria (_0)' },
                    { id: 'wanita', label: 'Wanita (_1)' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      setPreviewOutfitGender(m.id);
                    }}
                    className={`rounded-md px-2 py-0.5 cursor-pointer ${
                      previewOutfitGender === m.id
                        ? 'bg-[#090D16] text-[#FACC15]'
                        : 'text-[#475569] hover:text-[#090D16]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="blueprint-grid-bg mt-3 flex items-end justify-around rounded-xl border border-[#CBD5E1] py-4">
              {(previewOutfitGender === 'keduanya' || previewOutfitGender === 'pria') && (
                <div className="flex flex-col items-center">
                  <ShinobiSprite
                    appearance={{
                      ...gearVisuals.appearance,
                      gender: 'pria',
                      armorStyle:
                        previewGear?.slot === 'badan'
                          ? previewGear.customArmorStyle ?? gearVisuals.appearance.armorStyle
                          : gearVisuals.appearance.armorStyle,
                    }}
                    element={profile.primaryElement}
                    outfitPrimary={
                      previewGear?.slot === 'badan'
                        ? previewGear.visualPrimaryColor ?? gearVisuals.outfitPrimary
                        : gearVisuals.outfitPrimary
                    }
                    outfitAccent={
                      previewGear?.slot === 'badan'
                        ? previewGear.visualAccentColor ?? gearVisuals.outfitAccent
                        : gearVisuals.outfitAccent
                    }
                    weaponStyle={
                      previewGear?.slot === 'senjata'
                        ? previewGear.visualWeapon ?? gearVisuals.weaponStyle
                        : gearVisuals.weaponStyle
                    }
                    weaponPrimaryColor={
                      previewGear?.slot === 'senjata'
                        ? previewGear.visualPrimaryColor
                        : gearVisuals.weaponPrimaryColor
                    }
                    bodyTier={
                      previewGear?.slot === 'badan'
                        ? resolveEquipmentMaterialTier(previewGear)
                        : gearVisuals.bodyTier
                    }
                    weaponTier={
                      previewGear?.slot === 'senjata'
                        ? resolveEquipmentMaterialTier(previewGear)
                        : gearVisuals.weaponTier
                    }
                    animState="stand"
                    size={148}
                  />
                  <span className="mt-1 font-mono-num text-[11px] font-bold text-[#0F172A]">
                    Varian Pria (_0)
                  </span>
                </div>
              )}
              {(previewOutfitGender === 'keduanya' || previewOutfitGender === 'wanita') && (
                <div className="flex flex-col items-center">
                  <ShinobiSprite
                    appearance={{
                      ...gearVisuals.appearance,
                      gender: 'wanita',
                      armorStyle:
                        previewGear?.slot === 'badan'
                          ? previewGear.customArmorStyle ?? gearVisuals.appearance.armorStyle
                          : gearVisuals.appearance.armorStyle,
                    }}
                    element={profile.primaryElement}
                    outfitPrimary={
                      previewGear?.slot === 'badan'
                        ? previewGear.visualPrimaryColor ?? gearVisuals.outfitPrimary
                        : gearVisuals.outfitPrimary
                    }
                    outfitAccent={
                      previewGear?.slot === 'badan'
                        ? previewGear.visualAccentColor ?? gearVisuals.outfitAccent
                        : gearVisuals.outfitAccent
                    }
                    weaponStyle={
                      previewGear?.slot === 'senjata'
                        ? previewGear.visualWeapon ?? gearVisuals.weaponStyle
                        : gearVisuals.weaponStyle
                    }
                    weaponPrimaryColor={
                      previewGear?.slot === 'senjata'
                        ? previewGear.visualPrimaryColor
                        : gearVisuals.weaponPrimaryColor
                    }
                    bodyTier={
                      previewGear?.slot === 'badan'
                        ? resolveEquipmentMaterialTier(previewGear)
                        : gearVisuals.bodyTier
                    }
                    weaponTier={
                      previewGear?.slot === 'senjata'
                        ? resolveEquipmentMaterialTier(previewGear)
                        : gearVisuals.weaponTier
                    }
                    animState="stand"
                    size={148}
                  />
                  <span className="mt-1 font-mono-num text-[11px] font-bold text-[#0F172A]">
                    Varian Wanita (_1)
                  </span>
                </div>
              )}
            </div>

            <div className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {RIG_16_PARTS.map((part) => (
                <div
                  key={part.code}
                  className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-[11px]"
                >
                  <div className="font-mono-num font-bold text-[#B45309]">{part.code}</div>
                  <div className="text-[#334155]">{part.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: 5-Slot Monster & Arena Gear Catalog */}
          <div className="rounded-xl border border-[#CBD5E1] bg-white p-4 lg:col-span-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-extrabold text-[#0F172A]">
                Katalog Baju &amp; Senjata Monster &amp; Arena
              </h3>
              <span className="font-mono-num text-xs font-bold text-[#15803D]">
                Dimiliki: {ownedShowcaseCount}/{showcaseGearCatalog.length}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#475569]">
              Klik perlengkapan di bawah untuk mempratinjau visualnya langsung pada karakter shinobi
              di sebelah kiri.
            </p>

            <div className="mt-3 max-h-[380px] space-y-2 overflow-y-auto pr-1 shinobi-scroll">
              {showcaseGearCatalog.map((eq) => {
                const owned = profile.ownedEquipmentIds.includes(eq.id);
                const selected = previewGear?.id === eq.id;
                const sourceLabel = eq.source === 'boss' ? 'Tempa Monster' : 'Toko Arena';

                return (
                  <button
                    key={eq.id}
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      setPreviewGear(eq);
                    }}
                    className={`flex w-full items-start justify-between gap-3 rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#D97706] bg-[#FFFBEB]'
                        : 'border-[#CBD5E1] bg-white hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-3.5 w-3.5 shrink-0 rounded-sm border border-[#1E1614]"
                          style={{ backgroundColor: eq.visualPrimaryColor ?? '#94A3B8' }}
                        />
                        <span className="font-mono-num text-[10px] font-bold text-[#64748B]">
                          {SLOT_LABELS[eq.slot]}
                        </span>
                        <span className="font-display text-xs font-extrabold text-[#0F172A] truncate">
                          {eq.name}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-[#475569]">{eq.description}</p>
                      <div className="mt-1 font-mono-num text-[11px] font-semibold text-[#15803D]">
                        {eq.bonusDamage > 0 ? `+${eq.bonusDamage} ATK · ` : ''}
                        {eq.bonusMaxHp > 0 ? `+${eq.bonusMaxHp} HP · ` : ''}
                        {eq.bonusMaxCp > 0 ? `+${eq.bonusMaxCp} CP · ` : ''}
                        {eq.bonusCrit > 0 ? `+${eq.bonusCrit}% Crit · ` : ''}
                        {eq.bonusDodge > 0 ? `+${eq.bonusDodge}% Dodge · ` : ''}
                        {eq.bonusSpeed > 0 ? `+${eq.bonusSpeed} Spd` : ''}
                      </div>
                    </div>
                    <div className="shrink-0 text-right text-[11px]">
                      <div className="font-bold text-[#334155]">{sourceLabel}</div>
                      <div className={owned ? 'font-bold text-[#15803D]' : 'text-[#64748B]'}>
                        {owned ? 'Dimiliki' : `Min Lv.${eq.minLevel}`}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </ModalShell>
  );
};
