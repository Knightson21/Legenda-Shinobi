import React, { useMemo, useState } from 'react';
import { FlipHorizontal2, Gauge, Play, RotateCcw } from 'lucide-react';
import {
  ENEMY_SPRITE_LIST,
  SKILL_ASSET_LIST,
  type EnemyBestiaryCategory,
  type EnemySpriteId,
  type SkillAssetId,
  type SkillVfxMotionStyle,
} from '../../game/assetRegistry';
import { CATEGORY_LABELS, ELEMENT_INFO, JUTSU_CATALOG } from '../../game/catalog';
import { soundFx } from '../../game/sound';
import type { JutsuCategory } from '../../game/types';
import { EnemySheetSprite, type EnemySpriteAnimState } from '../sprites/EnemySheetSprite';
import { SkillIcon, SkillVfxSprite } from '../sprites/SkillAssetComponents';

interface BestiaryGalleryPanelProps {
  mode: 'musuh' | 'jurus';
}

const ENEMY_CAT_LABELS: Record<'semua' | EnemyBestiaryCategory, string> = {
  semua: 'Semua (30)',
  latihan: 'Latihan',
  bandit: 'Bandit',
  shinobi: 'Shinobi',
  samurai: 'Samurai',
  boss: 'Boss',
};

const ENEMY_ANIM_OPTIONS: { id: EnemySpriteAnimState; label: string }[] = [
  { id: 'idle', label: 'Siaga' },
  { id: 'attack', label: 'Serang' },
  { id: 'hit', label: 'Terkena' },
  { id: 'dead', label: 'Tumbang' },
];

const SKILL_CAT_FILTERS: ('semua' | JutsuCategory)[] = [
  'semua',
  'api',
  'air',
  'petir',
  'angin',
  'tanah',
  'taijutsu',
  'genjutsu',
  'bloodline',
];

const MOTION_LABELS: Record<SkillVfxMotionStyle, string> = {
  impact: 'Hantaman Langsung',
  projectile: 'Proyektil Meluncur',
  pillar: 'Pilar Elemen',
  aura: 'Aura & Perisai',
  transform: 'Ilusi Genjutsu',
};

function getCategoryAccent(cat: JutsuCategory): string {
  if (cat === 'genjutsu') return '#9333EA';
  if (cat === 'taijutsu') return '#E11D48';
  if (cat === 'bloodline') return '#7E22CE';
  return ELEMENT_INFO[cat].color;
}

export const BestiaryGalleryPanel: React.FC<BestiaryGalleryPanelProps> = ({ mode }) => {
  // Enemy Bestiary state
  const [enemyCat, setEnemyCat] = useState<'semua' | EnemyBestiaryCategory>('semua');
  const [selectedEnemyId, setSelectedEnemyId] = useState<EnemySpriteId>(ENEMY_SPRITE_LIST[0].id);
  const [enemyAnim, setEnemyAnim] = useState<EnemySpriteAnimState>('idle');
  const [enemySpeed, setEnemySpeed] = useState<1 | 0.5>(1);
  const [enemyFacing, setEnemyFacing] = useState<'left' | 'right'>('left');

  // 40 Skill Catalog state
  const [skillCat, setSkillCat] = useState<'semua' | JutsuCategory>('semua');
  const [selectedSkillId, setSelectedSkillId] = useState<SkillAssetId>('skill_10');
  const [loopVfx, setLoopVfx] = useState(true);
  const [replayKey, setReplayKey] = useState(0);

  const filteredEnemies = useMemo(
    () =>
      enemyCat === 'semua'
        ? ENEMY_SPRITE_LIST
        : ENEMY_SPRITE_LIST.filter((e) => e.category === enemyCat),
    [enemyCat]
  );

  const selectedEnemy =
    ENEMY_SPRITE_LIST.find((e) => e.id === selectedEnemyId) ?? ENEMY_SPRITE_LIST[0];

  const filteredSkills = useMemo(
    () =>
      skillCat === 'semua'
        ? SKILL_ASSET_LIST
        : SKILL_ASSET_LIST.filter((s) => s.element === skillCat),
    [skillCat]
  );

  const selectedSkill =
    SKILL_ASSET_LIST.find((s) => s.id === selectedSkillId) ?? SKILL_ASSET_LIST[0];

  const linkedJutsus = useMemo(
    () => JUTSU_CATALOG.filter((j) => j.skillAssetId === selectedSkill.id),
    [selectedSkill.id]
  );

  if (mode === 'musuh') {
    return (
      <div className="mt-5 space-y-4">
        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(Object.keys(ENEMY_CAT_LABELS) as ('semua' | EnemyBestiaryCategory)[]).map((cat) => {
            const active = enemyCat === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  setEnemyCat(cat);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#141D2F] text-[#FDE047]'
                    : 'bg-[#E6EDF6] text-[#0F172A] hover:bg-[#DCE6F2]'
                }`}
              >
                {ENEMY_CAT_LABELS[cat]}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left: 30-Enemy Transparent Sprite Grid */}
          <div className="lg:col-span-7">
            <div className="grid max-h-[500px] grid-cols-2 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-3">
              {filteredEnemies.map((enemy) => {
                const isSelected = enemy.id === selectedEnemy.id;
                const elemColor = ELEMENT_INFO[enemy.element].color;
                return (
                  <button
                    key={enemy.id}
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      setSelectedEnemyId(enemy.id);
                    }}
                    className={`flex flex-col items-center rounded-xl border-2 p-2.5 text-center transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#DC2626] bg-[#FEF2F2]'
                        : 'border-[#CBD5E1] bg-white hover:border-[#94A3B8]'
                    }`}
                  >
                    <div className="flex h-20 w-full items-center justify-center rounded-lg bg-gradient-to-b from-[#29201E] to-[#1A1311]">
                      <EnemySheetSprite spriteId={enemy.id} staticPreview size={72} />
                    </div>
                    <div className="mt-2 line-clamp-1 w-full text-xs font-extrabold text-[#0F172A]">
                      {enemy.name}
                    </div>
                    <div className="mt-0.5 text-[11px] font-semibold text-[#475569]">
                      <span style={{ color: elemColor }}>{ELEMENT_INFO[enemy.element].name}</span>
                      {' · '}
                      <span className="capitalize">{enemy.category}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Live Animation Inspection Stage */}
          <div className="flex flex-col justify-between rounded-2xl border-2 border-[#1E293B] bg-[#141D2F] p-5 text-[#F4F7FB] lg:col-span-5">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-mono-num text-xs font-semibold text-[#94A3B8]">
                    {selectedEnemy.id.toUpperCase()} · {ELEMENT_INFO[selectedEnemy.element].name} ·{' '}
                    <span className="capitalize">{selectedEnemy.category}</span>
                  </div>
                  <h3 className="mt-0.5 font-display text-xl font-extrabold text-[#FDF6E7]">
                    {selectedEnemy.name}
                  </h3>
                </div>
              </div>

              {/* Transparent Sprite Preview Stage */}
              <div
                className="relative mt-4 flex h-60 w-full items-center justify-center overflow-hidden rounded-xl border border-[#334155]"
                style={{
                  background:
                    'radial-gradient(circle at 50% 62%, #473226 0%, #241916 58%, #140F0D 100%)',
                }}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-14 border-t border-[#D9A74A]/25 bg-gradient-to-t from-[#1A1311] to-transparent"
                />
                <EnemySheetSprite
                  spriteId={selectedEnemy.id}
                  animState={enemyAnim}
                  facing={enemyFacing}
                  playbackRate={enemySpeed}
                  size={206}
                />
              </div>

              {/* Animation State Controls */}
              <div className="mt-4 flex flex-wrap gap-1.5">
                {ENEMY_ANIM_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      setEnemyAnim(opt.id);
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      enemyAnim === opt.id
                        ? 'bg-[#DC2626] text-white'
                        : 'bg-[#1E293B] text-[#CBD5E1] hover:bg-[#334155]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    setEnemySpeed((s) => (s === 1 ? 0.5 : 1));
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#334155] bg-[#0F172A] px-2.5 py-1.5 font-mono-num text-xs font-bold text-[#FDE047] hover:border-[#FDE047] cursor-pointer whitespace-nowrap"
                >
                  <Gauge className="h-3.5 w-3.5" />
                  {enemySpeed}x
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    setEnemyFacing((f) => (f === 'left' ? 'right' : 'left'));
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#334155] bg-[#0F172A] px-2.5 py-1.5 text-xs font-bold text-[#93C5FD] hover:border-[#93C5FD] cursor-pointer whitespace-nowrap"
                >
                  <FlipHorizontal2 className="h-3.5 w-3.5" />
                  {enemyFacing === 'left' ? 'Hadap Kiri' : 'Hadap Kanan'}
                </button>
              </div>
            </div>

            <div className="mt-4 space-y-2 border-t border-[#334155] pt-3 text-xs">
              <p className="leading-relaxed text-[#CBD5E1]">{selectedEnemy.description}</p>
              <div className="text-[#94A3B8]">
                Lokasi Kemunculan:{' '}
                <span className="font-bold text-[#FDE047]">{selectedEnemy.locations}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // MODE: KATALOG 40 JURUS
  const selectedAccent = getCategoryAccent(selectedSkill.element);

  return (
    <div className="mt-5 space-y-4">
      {/* Element Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5">
        {SKILL_CAT_FILTERS.map((cat) => {
          const active = skillCat === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => {
                soundFx.playClick();
                setSkillCat(cat);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#141D2F] text-[#FDE047]'
                  : 'bg-[#E6EDF6] text-[#0F172A] hover:bg-[#DCE6F2]'
              }`}
            >
              {cat === 'semua' ? 'Semua (40)' : CATEGORY_LABELS[cat]}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: 40 Skill Original Icons Grid */}
        <div className="lg:col-span-7">
          <div className="grid max-h-[500px] grid-cols-2 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-3">
            {filteredSkills.map((sk) => {
              const isSelected = sk.id === selectedSkill.id;
              const accent = getCategoryAccent(sk.element);
              return (
                <button
                  key={sk.id}
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    setSelectedSkillId(sk.id);
                    setReplayKey((k) => k + 1);
                  }}
                  className={`flex items-center gap-2.5 rounded-xl border-2 p-2.5 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#DC2626] bg-[#FEF2F2]'
                      : 'border-[#CBD5E1] bg-white hover:border-[#94A3B8]'
                  }`}
                >
                  <SkillIcon skillId={sk.id} size={44} accentColor={accent} alt={sk.label} />
                  <div className="min-w-0 flex-1">
                    <div className="line-clamp-2 text-xs font-extrabold leading-snug text-[#0F172A]">
                      {sk.label}
                    </div>
                    <div className="mt-0.5 text-[10px] font-semibold text-[#475569]">
                      <span style={{ color: accent }}>{CATEGORY_LABELS[sk.element]}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Live Transparent Skill VFX Stage */}
        <div className="flex flex-col justify-between rounded-2xl border-2 border-[#1E293B] bg-[#141D2F] p-5 text-[#F4F7FB] lg:col-span-5">
          <div>
            <div className="flex items-center gap-3">
              <SkillIcon
                skillId={selectedSkill.id}
                size={48}
                accentColor={selectedAccent}
                alt={selectedSkill.label}
              />
              <div className="min-w-0">
                <div className="font-mono-num text-xs font-semibold text-[#94A3B8]">
                  {selectedSkill.id.toUpperCase()} · {CATEGORY_LABELS[selectedSkill.element]} ·{' '}
                  {MOTION_LABELS[selectedSkill.motionStyle]}
                </div>
                <h3 className="mt-0.5 font-display text-lg font-extrabold text-[#FDF6E7]">
                  {selectedSkill.label}
                </h3>
              </div>
            </div>

            {/* Transparent VFX Flipbook Stage */}
            <div
              className="relative mt-4 flex h-56 w-full items-center justify-center overflow-hidden rounded-xl border border-[#334155]"
              style={{
                background:
                  'radial-gradient(circle at 50% 50%, #2D2220 0%, #171210 65%, #0D0B0A 100%)',
              }}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute h-40 w-40 rounded-full blur-2xl opacity-35"
                style={{ backgroundColor: selectedAccent }}
              />
              <SkillVfxSprite
                skillId={selectedSkill.id}
                eventKey={replayKey}
                fromSide="pemain"
                size={212}
                loop={loopVfx}
                fps={8}
                className="relative z-10"
              />
            </div>

            {/* Controls */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  soundFx.playJutsu(selectedSkill.element);
                  setReplayKey((k) => k + 1);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#DC2626] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#B91C1C] cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Putar Ulang Efek
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  setLoopVfx((v) => !v);
                  setReplayKey((k) => k + 1);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap ${
                  loopVfx
                    ? 'border-[#FDE047] bg-[#1E293B] text-[#FDE047]'
                    : 'border-[#334155] bg-[#0F172A] text-[#CBD5E1]'
                }`}
              >
                <Play className="h-3.5 w-3.5" />
                {loopVfx ? 'Mode: Loop Terus' : 'Mode: Sekali Serang'}
              </button>
            </div>
          </div>

          {/* Linked In-Game Jutsus */}
          <div className="mt-4 border-t border-[#334155] pt-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#94A3B8]">
              Terpasang Pada Jurus Akademi ({linkedJutsus.length})
            </div>
            {linkedJutsus.length > 0 ? (
              <div className="mt-2 space-y-2">
                {linkedJutsus.map((j) => (
                  <div
                    key={j.id}
                    className="rounded-lg border border-[#334155] bg-[#0F172A] px-3 py-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2 font-bold">
                      <span className="text-[#FDF6E7]">{j.name}</span>
                      <span className="font-mono-num text-[#93C5FD]">
                        {j.cpCost} CP · Lv.{j.minLevel}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#94A3B8]">{j.description}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-1.5 text-xs text-[#94A3B8]">
                Aset efek jurus siap dipakai untuk jurus kustom dan efek elemen musuh.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
