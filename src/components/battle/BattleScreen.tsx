import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Eye,
  FastForward,
  Flag,
  Package,
  Repeat,
  SlidersHorizontal,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  CONSUMABLE_BY_ID,
  CONSUMABLE_CATALOG,
  ELEMENT_INFO,
  JUTSU_BY_ID,
  MATERIAL_BY_ID,
  PET_BY_ID,
  STATUS_LABELS,
} from '../../game/catalog';
import {
  buildEnemyBattleUnit,
  buildNpcBattleUnit,
  buildPetBattleUnit,
  buildPlayerBattleUnit,
  getElementalMultiplier,
} from '../../game/engine';
import { soundFx } from '../../game/sound';
import type {
  ActiveStatusEffect,
  ArenaTimeTheme,
  BattleConfig,
  BattleResultSummary,
  BattleUnit,
  FloatingText,
  JutsuCategory,
  JutsuDef,
  NinjaProfile,
  PetSkillDef,
  StatusEffectType,
  VfxEvent,
} from '../../game/types';
import type { SkillAssetId } from '../../game/assetRegistry';
import { BossEnemySprite, PetSprite } from '../sprites/CreatureSprite';
import { EnemySheetSprite } from '../sprites/EnemySheetSprite';
import { ShinobiSprite } from '../sprites/ShinobiSprite';
import { SkillIcon } from '../sprites/SkillAssetComponents';
import { JutsuCutInOverlay, type JutsuCutInPayload } from './JutsuCutInOverlay';
import {
  AnimatedCounter,
  AnimatedToggle,
  ImpactButton,
  ImpactFrame,
  SakugaButton,
  ScreenShake,
  useVfx,
  type SakugaThemeColor,
} from '../vfx';
import { ELEMENT_HD_GRADE } from '../sprites/animeHdAssets';
import {
  PixiBattleStageCanvas,
  type PixiBattleStageHandle,
} from '../pixi/PixiBattleStageCanvas';
import {
  PixiOrientalArenaBackdrop,
  type OrientalArenaBackdropHandle,
} from '../pixi/PixiOrientalArenaBackdrop';
import { UnitBattleEffects } from './BattleVfxLayer';

interface BattleScreenProps {
  profile: NinjaProfile;
  config: BattleConfig;
  initialAutoRepeat: boolean;
  onConsumeItem: (itemId: string) => void;
  onToggleIdlePrefs: (prefs: { autoBattleEnabled?: boolean; battleSpeed?: 1 | 2 }) => void;
  onBattleVictory: (config: BattleConfig) => BattleResultSummary;
  onExitBattle: () => void;
}

function buildInitialUnits(profile: NinjaProfile, config: BattleConfig): BattleUnit[] {
  const units: BattleUnit[] = [buildPlayerBattleUnit(profile)];

  if (config.allowParty) {
    for (const npcId of profile.activeNpcIds.slice(0, 2)) {
      const npcUnit = buildNpcBattleUnit(npcId, profile.level);
      if (npcUnit) units.push(npcUnit);
    }
  }

  if (profile.activePetSpeciesId) {
    const ownedPet = profile.ownedPets.find((p) => p.speciesId === profile.activePetSpeciesId);
    if (ownedPet) {
      const petUnit = buildPetBattleUnit(ownedPet);
      if (petUnit) units.push(petUnit);
    }
  }

  config.enemies.forEach((template, idx) => {
    units.push(buildEnemyBattleUnit(template, idx));
  });

  return units;
}

function getEffectiveAttack(u: BattleUnit): number {
  let mult = 1;
  if (u.statuses.some((s) => s.type === 'tingkat_serang')) mult += 0.3;
  if (u.statuses.some((s) => s.type === 'lemah_serang')) mult -= 0.22;
  return Math.max(5, Math.round(u.attack * mult));
}

function getDamageTakenMultiplier(u: BattleUnit): number {
  let mult = 1;
  const shield = u.statuses.find((s) => s.type === 'perisai');
  if (shield) mult *= 1 - Math.min(0.5, shield.value / 100);
  const weakDef = u.statuses.find((s) => s.type === 'lemah_tahan');
  if (weakDef) mult *= 1 + weakDef.value / 100;
  return mult;
}

function applyOrRefreshStatus(
  statuses: ActiveStatusEffect[],
  type: StatusEffectType,
  duration: number,
  value: number
): ActiveStatusEffect[] {
  const label = STATUS_LABELS[type].name;
  const filtered = statuses.filter((s) => s.type !== type);
  return [...filtered, { type, label, remainingTurns: duration, value }];
}

export const BattleScreen: React.FC<BattleScreenProps> = ({
  profile,
  config,
  initialAutoRepeat,
  onConsumeItem,
  onToggleIdlePrefs,
  onBattleVictory,
  onExitBattle,
}) => {
  const [battleSeed, setBattleSeed] = useState(0);
  const [units, setUnits] = useState<BattleUnit[]>(() => buildInitialUnits(profile, config));
  const [turnQueue, setTurnQueue] = useState<string[]>([]);
  const [activeUid, setActiveUid] = useState<string | null>(null);
  const [roundNum, setRoundNum] = useState(1);
  const [selectedTargetUid, setSelectedTargetUid] = useState<string | null>(null);
  const [commandMode, setCommandMode] = useState<'main' | 'jutsu' | 'item'>('main');
  const [busy, setBusy] = useState(false);
  const [logs, setLogs] = useState<string[]>([`Pertarungan dimulai: ${config.title}`]);
  const [floats, setFloats] = useState<FloatingText[]>([]);
  const [vfxList, setVfxList] = useState<VfxEvent[]>([]);
  const [outcome, setOutcome] = useState<BattleResultSummary | null>(null);
  const [muted, setMuted] = useState(soundFx.isMuted());

  // Idle Auto-Battle & Auto-Repeat state
  const [autoBattle, setAutoBattle] = useState(profile.idleState.autoBattleEnabled);
  const [speed, setSpeed] = useState<1 | 2>(profile.idleState.battleSpeed);
  const [autoRepeat, setAutoRepeat] = useState(initialAutoRepeat && config.canAutoRepeat);
  const [repeatCountdown, setRepeatCountdown] = useState<number | null>(null);
  const [farmStats, setFarmStats] = useState({ wins: 0, xp: 0, gold: 0 });

  const { effectiveQuality, prefersReducedMotion } = useVfx();

  // Sakuga VFX signature triggers & 2D Cinematic Battle Camera
  const [shakeState, setShakeState] = useState<{ key: number; intensity: 'ringan' | 'sedang' | 'kuat' }>({
    key: 0,
    intensity: 'sedang',
  });
  const [impactState, setImpactState] = useState<{
    key: number;
    theme: SakugaThemeColor;
    label?: string;
  }>({ key: 0, theme: 'api' });
  const [cutIn, setCutIn] = useState<JutsuCutInPayload | null>(null);
  const [cameraFocus, setCameraFocus] = useState<{
    active: boolean;
    side: 'pemain' | 'musuh';
    element: BattleUnit['element'];
  }>({ active: false, side: 'pemain', element: 'angin' });

  const triggerShake = useCallback((intensity: 'ringan' | 'sedang' | 'kuat') => {
    setShakeState((prev) => ({ key: prev.key + 1, intensity }));
  }, []);

  const triggerImpactFrame = useCallback((theme: SakugaThemeColor, label?: string) => {
    setImpactState((prev) => ({ key: prev.key + 1, theme, label }));
  }, []);

  // Kaze-Shinobi Oriental Arena Theme + Collapsible Art Inspector
  const defaultTheme: ArenaTimeTheme =
    config.backdrop === 'volcano'
      ? 'crimson'
      : config.backdrop === 'arena'
      ? 'dusk'
      : 'sunset';
  const [arenaTheme, setArenaTheme] = useState<ArenaTimeTheme>(defaultTheme);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [showRigSkeleton, setShowRigSkeleton] = useState(false);
  const [silhouetteCheck, setSilhouetteCheck] = useState(false);
  const [hoveredJutsu, setHoveredJutsu] = useState<JutsuDef | null>(null);

  // Battle-only Naruto Ninja Run horizontal dash, afterimages & recoil flash
  const [dashState, setDashState] = useState<Record<string, { x: number; durationMs: number }>>({});
  const [afterimages, setAfterimages] = useState<
    { id: string; unit: BattleUnit; x: number; opacity: number }[]
  >([]);
  const [hitFlashUids, setHitFlashUids] = useState<Record<string, boolean>>({});
  const [knockbackMap, setKnockbackMap] = useState<Record<string, number>>({});

  const unitsRef = useRef(units);
  unitsRef.current = units;
  const outcomeRef = useRef(outcome);
  outcomeRef.current = outcome;
  const timersRef = useRef<number[]>([]);
  const pixiBattleRef = useRef<PixiBattleStageHandle | null>(null);
  const backdropRef = useRef<OrientalArenaBackdropHandle | null>(null);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearAllTimers();
  }, [clearAllTimers]);

  const addLog = useCallback((msg: string) => {
    setLogs((prev) => [msg, ...prev].slice(0, 6));
  }, []);

  const spawnFloat = useCallback(
    (targetUid: string, text: string, tone: FloatingText['tone']) => {
      const id = `${Date.now()}_${Math.random()}`;
      setFloats((prev) => [...prev, { id, targetUid, text, tone }]);
      schedule(() => {
        setFloats((prev) => prev.filter((f) => f.id !== id));
      }, 1050);
    },
    [schedule]
  );

  const spawnVfx = useCallback(
    (
      targetUid: string,
      category: JutsuCategory | 'heal' | 'slash',
      skillAssetId?: SkillAssetId,
      fromSide?: 'pemain' | 'musuh'
    ) => {
      const id = `${Date.now()}_${Math.random()}`;
      setVfxList((prev) => [...prev, { id, targetUid, category, skillAssetId, fromSide }]);
      schedule(() => {
        setVfxList((prev) => prev.filter((v) => v.id !== id));
      }, skillAssetId ? 700 : 560);
    },
    [schedule]
  );

  const triggerJutsuCutIn = useCallback(
    (actor: BattleUnit, jutsu: JutsuDef) => {
      if (actor.kind === 'pet') return;
      if (
        actor.side === 'musuh' &&
        (actor.spriteId || (actor.enemyVisualType && actor.enemyVisualType !== 'shinobi'))
      ) {
        return;
      }
      const id = `cutin_${Date.now()}_${Math.random()}`;
      const cutInElem =
        jutsu.category === 'taijutsu' || jutsu.category === 'bloodline'
          ? actor.element
          : jutsu.category;
      const payload: JutsuCutInPayload = {
        id,
        casterName: actor.name,
        jutsuName: jutsu.name,
        subtitle:
          jutsu.category === 'bloodline'
            ? 'Jurus Garis Darah'
            : jutsu.target === 'semua_musuh'
            ? 'Jurus Area'
            : `Jurus ${ELEMENT_INFO[cutInElem].name}`,
        element: cutInElem,
        side: actor.side,
        appearance: actor.appearance ?? {
          gender: 'pria',
          hairStyle: 0,
          hairColor: '#1B2436',
          skinColor: '#F3C7A4',
          headbandColor: '#DC2626',
        },
        outfitPrimary: actor.outfitPrimary,
        outfitAccent: actor.outfitAccent,
        bloodlineColor: actor.bloodlineColor,
        expression: jutsu.damageMultiplier >= 2.0 || jutsu.category === 'bloodline' ? 'marah' : 'fokus',
      };
      setCutIn(payload);
      setCameraFocus({ active: true, side: actor.side, element: cutInElem });
      schedule(() => {
        setCutIn((curr) => (curr?.id === id ? null : curr));
      }, speed === 2 ? 420 : 650);
      schedule(() => {
        setCameraFocus((curr) => ({ ...curr, active: false }));
      }, speed === 2 ? 520 : 820);
    },
    [schedule, speed]
  );

  const setAnim = useCallback(
    (uid: string, anim: BattleUnit['animState'], durationMs = 740) => {
      setUnits((prev) =>
        prev.map((u) => (u.uid === uid && u.hp > 0 ? { ...u, animState: anim } : u))
      );
      if (
        anim !== 'idle' &&
        anim !== 'dead' &&
        anim !== 'win' &&
        anim !== 'anticipation' &&
        anim !== 'run'
      ) {
        schedule(() => {
          setUnits((prev) =>
            prev.map((u) =>
              u.uid === uid
                ? { ...u, animState: u.hp <= 0 ? 'dead' : u.animState === 'win' ? 'win' : 'idle' }
                : u
            )
          );
        }, durationMs);
      }
    },
    [schedule]
  );

  const triggerHitRecoil = useCallback(
    (targetUid: string, targetSide: 'pemain' | 'musuh') => {
      const kbDir = targetSide === 'musuh' ? 1 : -1;
      setHitFlashUids((prev) => ({ ...prev, [targetUid]: true }));
      setKnockbackMap((prev) => ({ ...prev, [targetUid]: kbDir * 16 }));
      schedule(() => {
        setHitFlashUids((prev) => {
          const next = { ...prev };
          delete next[targetUid];
          return next;
        });
      }, 145);
      schedule(() => {
        setKnockbackMap((prev) => {
          const next = { ...prev };
          delete next[targetUid];
          return next;
        });
      }, 220);
    },
    [schedule]
  );

  /**
   * Battle-Only 4-Phase Naruto Ninja Run Melee Choreography:
   * 1. anticipation (coil crouch back)
   * 2. run (Naruto Ninja Run: torso +38°, both arms swept back + horizontal dash + translucent afterimages + wind-dust)
   * 3. attack (slash impact at target range)
   * 4. return dash back to formation -> idle
   */
  const runMeleeDashChoreography = useCallback(
    (actor: BattleUnit, onImpact: () => void, onComplete: () => void) => {
      const isShinobi =
        actor.kind !== 'pet' &&
        !(
          actor.side === 'musuh' &&
          (actor.spriteId || (actor.enemyVisualType && actor.enemyVisualType !== 'shinobi'))
        );
      const allowMotion = effectiveQuality !== 'nonaktif' && !prefersReducedMotion;

      if (!isShinobi || !allowMotion) {
        setAnim(actor.uid, 'attack', speed === 2 ? 380 : 720);
        schedule(() => {
          onImpact();
          schedule(onComplete, speed === 2 ? 220 : 420);
        }, speed === 2 ? 170 : 300);
        return;
      }

      const dir = actor.side === 'pemain' ? 1 : -1;
      const dashDist = 250 * dir;
      const tAnticip = speed === 2 ? 65 : 115;
      const tRun = speed === 2 ? 165 : 290;
      const tStrike = speed === 2 ? 175 : 310;
      const tReturn = speed === 2 ? 145 : 240;

      // Phase 1: Anticipation crouch
      setAnim(actor.uid, 'anticipation');
      setDashState((prev) => ({ ...prev, [actor.uid]: { x: -16 * dir, durationMs: tAnticip } }));

      // Phase 2: Naruto Ninja Run Dash-In + Staggered Translucent Afterimages
      schedule(() => {
        setAnim(actor.uid, 'run');
        setDashState((prev) => ({ ...prev, [actor.uid]: { x: dashDist, durationMs: tRun } }));
        pixiBattleRef.current?.emitNinjaDashDust({ fromSide: actor.side, element: actor.element });

        [0.24, 0.54, 0.8].forEach((frac, idx) => {
          schedule(() => {
            const ghostId = `ghost_${actor.uid}_${Date.now()}_${idx}`;
            setAfterimages((prev) => [
              ...prev,
              {
                id: ghostId,
                unit: { ...actor, animState: 'run' },
                x: Math.round(dashDist * frac),
                opacity: 0.44 - idx * 0.08,
              },
            ]);
            schedule(() => {
              setAfterimages((prev) => prev.filter((g) => g.id !== ghostId));
            }, speed === 2 ? 170 : 280);
          }, Math.round(tRun * frac * 0.8));
        });
      }, tAnticip);

      // Phase 3: Slash Strike Impact
      schedule(() => {
        setAnim(actor.uid, 'attack', tStrike);
        soundFx.playSlash();
        schedule(() => {
          onImpact();
        }, speed === 2 ? 65 : 110);
      }, tAnticip + tRun);

      // Phase 4: Return Dash back to formation -> Idle
      schedule(() => {
        setAnim(actor.uid, 'run');
        setDashState((prev) => ({ ...prev, [actor.uid]: { x: 0, durationMs: tReturn } }));
        schedule(() => {
          setUnits((prev) =>
            prev.map((u) =>
              u.uid === actor.uid
                ? { ...u, animState: u.hp <= 0 ? 'dead' : u.animState === 'win' ? 'win' : 'idle' }
                : u
            )
          );
          setDashState((prev) => {
            const next = { ...prev };
            delete next[actor.uid];
            return next;
          });
          onComplete();
        }, tReturn);
      }, tAnticip + tRun + tStrike);
    },
    [effectiveQuality, prefersReducedMotion, schedule, setAnim, speed]
  );

  // Initialize or restart battle when battleSeed changes
  useEffect(() => {
    clearAllTimers();
    const fresh = buildInitialUnits(profile, config);
    unitsRef.current = fresh;
    setUnits(fresh);
    setOutcome(null);
    outcomeRef.current = null;
    setRepeatCountdown(null);
    setRoundNum(1);
    setCommandMode('main');
    setBusy(false);
    setLogs([`Pertarungan dimulai: ${config.title}`]);

    const firstEnemy = fresh.find((u) => u.side === 'musuh');
    setSelectedTargetUid(firstEnemy?.uid ?? null);

    const sorted = [...fresh]
      .filter((u) => u.hp > 0)
      .sort((a, b) => b.speed - a.speed)
      .map((u) => u.uid);
    setActiveUid(sorted[0] ?? null);
    setTurnQueue(sorted.slice(1));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [battleSeed]);

  // Ensure selectedTargetUid always points to a living enemy
  useEffect(() => {
    const livingEnemies = units.filter((u) => u.side === 'musuh' && u.hp > 0);
    if (livingEnemies.length > 0 && !livingEnemies.some((e) => e.uid === selectedTargetUid)) {
      setSelectedTargetUid(livingEnemies[0].uid);
    }
  }, [units, selectedTargetUid]);

  const checkBattleEnd = useCallback(
    (currentUnits: BattleUnit[]): boolean => {
      if (outcomeRef.current) return true;
      const alliesAlive = currentUnits.some((u) => u.side === 'pemain' && u.hp > 0);
      const enemiesAlive = currentUnits.some((u) => u.side === 'musuh' && u.hp > 0);

      if (!enemiesAlive) {
        soundFx.playVictory();
        const victoriousUnits = currentUnits.map((u) =>
          u.side === 'pemain' && u.hp > 0 ? { ...u, animState: 'win' as const } : u
        );
        unitsRef.current = victoriousUnits;
        setUnits(victoriousUnits);
        const summary = onBattleVictory(config);
        outcomeRef.current = summary;
        setOutcome(summary);
        setFarmStats((prev) => ({
          wins: prev.wins + 1,
          xp: prev.xp + summary.xpGained,
          gold: prev.gold + summary.goldGained,
        }));
        return true;
      }

      if (!alliesAlive) {
        soundFx.playDefeat();
        const defeatSummary: BattleResultSummary = {
          won: false,
          xpGained: 0,
          petXpGained: 0,
          goldGained: 0,
          tpGained: 0,
          trophiesGained: 0,
          arenaPointsGained: 0,
          levelsGained: 0,
          petLevelsGained: 0,
          petEvolvedNow: false,
          droppedMaterials: [],
        };
        outcomeRef.current = defeatSummary;
        setOutcome(defeatSummary);
        setAutoRepeat(false);
        return true;
      }
      return false;
    },
    [config, onBattleVictory]
  );

  // Auto-Repeat countdown after victory
  useEffect(() => {
    if (!outcome?.won || !autoRepeat) {
      setRepeatCountdown(null);
      return;
    }
    setRepeatCountdown(2);
    const t1 = schedule(() => setRepeatCountdown(1), 1000);
    const t2 = schedule(() => {
      setBattleSeed((s) => s + 1);
    }, 2000);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [outcome, autoRepeat, schedule]);

  const advanceTurn = useCallback(
    (latestUnits: BattleUnit[]) => {
      if (checkBattleEnd(latestUnits)) {
        setBusy(false);
        return;
      }

      setTurnQueue((prevQueue) => {
        const remainingAlive = prevQueue.filter((uid) => {
          const u = latestUnits.find((x) => x.uid === uid);
          return u && u.hp > 0;
        });

        if (remainingAlive.length > 0) {
          setActiveUid(remainingAlive[0]);
          setBusy(false);
          return remainingAlive.slice(1);
        }

        // Start a new round sorted by speed
        const nextRoundOrder = [...latestUnits]
          .filter((u) => u.hp > 0)
          .sort((a, b) => b.speed - a.speed)
          .map((u) => u.uid);

        setRoundNum((r) => r + 1);
        setActiveUid(nextRoundOrder[0] ?? null);
        setBusy(false);
        return nextRoundOrder.slice(1);
      });
    },
    [checkBattleEnd]
  );

  // Core damage/heal executor for Weapon, Jutsu, Pet Skill, Charge CP, or Item
  const performBasicAttack = useCallback(
    (actorUid: string, targetUid: string) => {
      setBusy(true);
      const snapshot = unitsRef.current;
      const actor = snapshot.find((u) => u.uid === actorUid);
      const target = snapshot.find((u) => u.uid === targetUid && u.hp > 0);
      if (!actor || !target) {
        advanceTurn(snapshot);
        return;
      }

      runMeleeDashChoreography(
        actor,
        () => {
          const dodged = Math.random() * 100 < target.dodgeChance;
          let nextUnits = [...unitsRef.current];

          if (dodged) {
            soundFx.playDodge();
            pixiBattleRef.current?.emitDodgeBurst({ side: target.side });
            setAnim(target.uid, 'dodge', speed === 2 ? 280 : 520);
            spawnFloat(target.uid, 'MELESET!', 'dodge');
            addLog(`${actor.name} menyerang ${target.name}, tetapi berhasil dihindari!`);
          } else {
            const isCrit = Math.random() * 100 < actor.critChance;
            const elemMult = getElementalMultiplier(actor.element, target.element);
            const atk = getEffectiveAttack(actor);
            const raw = Math.max(8, atk - target.defense * 0.42);
            const dmg = Math.max(
              6,
              Math.round(
                raw *
                  elemMult *
                  (isCrit ? 1.55 : 1) *
                  getDamageTakenMultiplier(target) *
                  (0.92 + Math.random() * 0.16)
              )
            );

            pixiBattleRef.current?.emitSlashTrail({
              fromSide: actor.side,
              element: actor.element,
              isCrit,
            });
            triggerHitRecoil(target.uid, target.side);
            if (isCrit) {
              soundFx.playCrit();
              triggerShake('sedang');
              triggerImpactFrame(actor.element, 'KRITIS!');
            } else if (actor.kind === 'boss') {
              triggerShake('ringan');
            }
            spawnVfx(target.uid, 'slash');
            setAnim(target.uid, 'hit', speed === 2 ? 300 : 540);
            spawnFloat(target.uid, isCrit ? `KRITIS! -${dmg}` : `-${dmg}`, isCrit ? 'crit' : 'damage');

            nextUnits = nextUnits.map((u) =>
              u.uid === target.uid
                ? { ...u, hp: Math.max(0, u.hp - dmg), animState: u.hp - dmg <= 0 ? 'dead' : 'hit' }
                : u
            );
            addLog(
              `${actor.name} menebas ${target.name} sebesar ${dmg} kerusakan${isCrit ? ' (Kritis!)' : ''}.`
            );
          }

          unitsRef.current = nextUnits;
          setUnits(nextUnits);
        },
        () => advanceTurn(unitsRef.current)
      );
    },
    [
      addLog,
      advanceTurn,
      runMeleeDashChoreography,
      setAnim,
      spawnFloat,
      spawnVfx,
      speed,
      triggerHitRecoil,
      triggerImpactFrame,
      triggerShake,
    ]
  );

  const performChargeCp = useCallback(
    (actorUid: string) => {
      setBusy(true);
      const actor = unitsRef.current.find((u) => u.uid === actorUid);
      if (!actor) {
        advanceTurn(unitsRef.current);
        return;
      }

      setAnim(actor.uid, 'cast', speed === 2 ? 380 : 720);
      soundFx.playHeal();
      pixiBattleRef.current?.emitChargeAura({ side: actor.side, element: actor.element });
      const gain = Math.max(20, Math.round(actor.maxCp * 0.28));
      spawnVfx(actor.uid, 'air');
      spawnFloat(actor.uid, `+${gain} CP`, 'cp');

      const nextUnits = unitsRef.current.map((u) =>
        u.uid === actor.uid ? { ...u, cp: Math.min(u.maxCp, u.cp + gain) } : u
      );
      unitsRef.current = nextUnits;
      setUnits(nextUnits);
      addLog(`${actor.name} memusatkan Chakra dan memulihkan +${gain} CP.`);
      schedule(() => advanceTurn(nextUnits), speed === 2 ? 240 : 460);
    },
    [addLog, advanceTurn, schedule, setAnim, spawnFloat, spawnVfx, speed]
  );

  const performJutsu = useCallback(
    (actorUid: string, jutsu: JutsuDef, chosenTargetUid?: string) => {
      setBusy(true);
      const snapshot = unitsRef.current;
      const actor = snapshot.find((u) => u.uid === actorUid);
      if (!actor || actor.cp < jutsu.cpCost) {
        advanceTurn(snapshot);
        return;
      }

      soundFx.playJutsu(jutsu.category);
      if (jutsu.category === 'petir') {
        backdropRef.current?.triggerLightningSky();
      }

      const isSignatureJutsu =
        jutsu.damageMultiplier >= 1.65 ||
        jutsu.category === 'bloodline' ||
        jutsu.target === 'semua_musuh' ||
        (jutsu.healPercent ?? 0) >= 25;
      if (isSignatureJutsu) {
        triggerJutsuCutIn(actor, jutsu);
      }

      const isMeleeTaijutsu =
        jutsu.category === 'taijutsu' && jutsu.target === 'satu_musuh';

      const applyJutsuResolution = () => {
        let nextUnits = unitsRef.current.map((u) =>
          u.uid === actor.uid
            ? {
                ...u,
                cp: Math.max(0, u.cp - jutsu.cpCost),
                cooldowns: { ...u.cooldowns, [jutsu.id]: jutsu.cooldown },
              }
            : u
        );

        // Self or Ally Buff/Heal
        if (jutsu.target === 'diri' || jutsu.target === 'semua_sekutu') {
          const targets =
            jutsu.target === 'diri'
              ? nextUnits.filter((u) => u.uid === actor.uid)
              : nextUnits.filter((u) => u.side === actor.side && u.hp > 0);

          soundFx.playHeal();
          pixiBattleRef.current?.emitHealAura({ side: actor.side });
          nextUnits = nextUnits.map((u) => {
            if (!targets.some((t) => t.uid === u.uid)) return u;
            let newHp = u.hp;
            let newCp = u.cp;
            let newStatuses = u.statuses;

            if (jutsu.healPercent) {
              const healAmt = Math.round((u.maxHp * jutsu.healPercent) / 100);
              newHp = Math.min(u.maxHp, u.hp + healAmt);
              spawnFloat(u.uid, `+${healAmt} HP`, 'heal');
            }
            if (jutsu.cpRestorePercent) {
              const cpAmt = Math.round((u.maxCp * jutsu.cpRestorePercent) / 100);
              newCp = Math.min(u.maxCp, u.cp + cpAmt);
              spawnFloat(u.uid, `+${cpAmt} CP`, 'cp');
            }
            if (jutsu.effect && Math.random() <= jutsu.effect.chance) {
              newStatuses = applyOrRefreshStatus(
                newStatuses,
                jutsu.effect.type,
                jutsu.effect.duration,
                jutsu.effect.value
              );
              spawnFloat(u.uid, STATUS_LABELS[jutsu.effect.type].name, 'status');
            }
            spawnVfx(u.uid, 'heal', jutsu.skillAssetId, actor.side);
            return { ...u, hp: newHp, cp: newCp, statuses: newStatuses };
          });

          addLog(`${actor.name} merapal ${jutsu.name}!`);
        } else {
          // Offensive Jutsu (single or AoE)
          const opponents = nextUnits.filter((u) => u.side !== actor.side && u.hp > 0);
          const targets =
            jutsu.target === 'semua_musuh'
              ? opponents
              : opponents.filter((o) => o.uid === chosenTargetUid).length > 0
              ? opponents.filter((o) => o.uid === chosenTargetUid)
              : opponents.slice(0, 1);

          let totalDamageDealt = 0;
          let pixiBurstFired = false;

          nextUnits = nextUnits.map((u) => {
            if (!targets.some((t) => t.uid === u.uid)) return u;

            const dodged = Math.random() * 100 < u.dodgeChance * 0.7;
            if (dodged) {
              soundFx.playDodge();
              pixiBattleRef.current?.emitDodgeBurst({ side: u.side });
              setAnim(u.uid, 'dodge', speed === 2 ? 280 : 520);
              spawnFloat(u.uid, 'MELESET!', 'dodge');
              return u;
            }

            const isCrit = Math.random() * 100 < actor.critChance + 4;
            const elemType =
              jutsu.category === 'taijutsu' || jutsu.category === 'bloodline'
                ? actor.element
                : jutsu.category;
            const elemMult = getElementalMultiplier(elemType, u.element);
            const atk = getEffectiveAttack(actor);
            const raw = Math.max(12, atk * jutsu.damageMultiplier - u.defense * 0.35);
            const dmg = Math.max(
              10,
              Math.round(
                raw *
                  elemMult *
                  (isCrit ? 1.55 : 1) *
                  getDamageTakenMultiplier(u) *
                  (0.94 + Math.random() * 0.14)
              )
            );
            totalDamageDealt += dmg;

            if (!pixiBurstFired) {
              pixiBurstFired = true;
              pixiBattleRef.current?.emitElementalBurst({
                fromSide: actor.side,
                category: jutsu.category,
                element: actor.element,
                isAoe: jutsu.target === 'semua_musuh',
                isCrit,
              });
            }
            triggerHitRecoil(u.uid, u.side);
            if (isCrit) {
              soundFx.playCrit();
              triggerShake('kuat');
              triggerImpactFrame(
                jutsu.category === 'taijutsu' ? 'emas' : jutsu.category,
                `KRITIS · ${jutsu.name.toUpperCase()}`
              );
            } else if (jutsu.damageMultiplier >= 2.0 || jutsu.category === 'bloodline') {
              triggerShake('sedang');
              triggerImpactFrame(
                jutsu.category === 'taijutsu' ? 'emas' : jutsu.category,
                jutsu.name.toUpperCase()
              );
            } else if (jutsu.target === 'semua_musuh') {
              triggerShake('ringan');
            }
            spawnVfx(u.uid, jutsu.category, jutsu.skillAssetId, actor.side);
            setAnim(u.uid, 'hit', speed === 2 ? 300 : 540);
            spawnFloat(u.uid, isCrit ? `KRITIS! -${dmg}` : `-${dmg}`, isCrit ? 'crit' : 'damage');

            let newStatuses = u.statuses;
            const newHp = Math.max(0, u.hp - dmg);
            if (newHp > 0 && jutsu.effect && Math.random() <= jutsu.effect.chance) {
              newStatuses = applyOrRefreshStatus(
                newStatuses,
                jutsu.effect.type,
                jutsu.effect.duration,
                jutsu.effect.value
              );
              spawnFloat(u.uid, STATUS_LABELS[jutsu.effect.type].name, 'status');
            }

            return {
              ...u,
              hp: newHp,
              statuses: newStatuses,
              animState: newHp <= 0 ? 'dead' : 'hit',
            };
          });

          // Lifesteal or CP restore on offensive jutsu
          if (totalDamageDealt > 0 && (jutsu.lifestealPercent || jutsu.cpRestorePercent)) {
            nextUnits = nextUnits.map((u) => {
              if (u.uid !== actor.uid) return u;
              let newHp = u.hp;
              let newCp = u.cp;
              if (jutsu.lifestealPercent) {
                const drain = Math.max(10, Math.round((totalDamageDealt * jutsu.lifestealPercent) / 100));
                newHp = Math.min(u.maxHp, u.hp + drain);
                spawnFloat(u.uid, `+${drain} HP`, 'heal');
              }
              if (jutsu.cpRestorePercent) {
                const cpGain = Math.round((u.maxCp * jutsu.cpRestorePercent) / 100);
                newCp = Math.min(u.maxCp, u.cp + cpGain);
                spawnFloat(u.uid, `+${cpGain} CP`, 'cp');
              }
              return { ...u, hp: newHp, cp: newCp };
            });
          }

          addLog(
            `${actor.name} melancarkan ${jutsu.name}! (${totalDamageDealt} total kerusakan)`
          );
        }

        unitsRef.current = nextUnits;
        setUnits(nextUnits);
      };

      if (isMeleeTaijutsu) {
        runMeleeDashChoreography(actor, applyJutsuResolution, () =>
          advanceTurn(unitsRef.current)
        );
      } else {
        setAnim(actor.uid, 'cast', speed === 2 ? 380 : 720);
        const delay = speed === 2 ? 220 : isSignatureJutsu ? 460 : 340;
        schedule(() => {
          applyJutsuResolution();
          schedule(() => advanceTurn(unitsRef.current), speed === 2 ? 250 : 480);
        }, delay);
      }
    },
    [
      addLog,
      advanceTurn,
      runMeleeDashChoreography,
      schedule,
      setAnim,
      spawnFloat,
      spawnVfx,
      speed,
      triggerHitRecoil,
      triggerImpactFrame,
      triggerJutsuCutIn,
      triggerShake,
    ]
  );

  const performPetSkill = useCallback(
    (petUnit: BattleUnit, skill: PetSkillDef) => {
      setBusy(true);
      setAnim(petUnit.uid, skill.damageMultiplier > 0 ? 'attack' : 'cast', 400);
      soundFx.playJutsu(petUnit.element);

      schedule(() => {
        let nextUnits = unitsRef.current.map((u) =>
          u.uid === petUnit.uid
            ? { ...u, cooldowns: { ...u.cooldowns, [skill.id]: skill.cooldown } }
            : u
        );

        if (skill.target === 'pemilik') {
          const owner = nextUnits.find((u) => u.uid === 'player' && u.hp > 0);
          if (owner) {
            soundFx.playHeal();
            nextUnits = nextUnits.map((u) => {
              if (u.uid !== owner.uid) return u;
              let newHp = u.hp;
              let newStatuses = u.statuses;
              if (skill.healPercent) {
                const amt = Math.round((u.maxHp * skill.healPercent) / 100);
                newHp = Math.min(u.maxHp, u.hp + amt);
                spawnFloat(u.uid, `+${amt} HP`, 'heal');
              }
              if (skill.effect && Math.random() <= skill.effect.chance) {
                newStatuses = applyOrRefreshStatus(
                  newStatuses,
                  skill.effect.type,
                  skill.effect.duration,
                  skill.effect.value
                );
                spawnFloat(u.uid, STATUS_LABELS[skill.effect.type].name, 'status');
              }
              spawnVfx(u.uid, 'heal');
              return { ...u, hp: newHp, statuses: newStatuses };
            });
            addLog(`Pet ${petUnit.name} menggunakan ${skill.name} untuk membantu ${owner.name}!`);
          }
        } else {
          const enemies = nextUnits.filter((u) => u.side === 'musuh' && u.hp > 0);
          const targets = skill.target === 'semua_musuh' ? enemies : enemies.slice(0, 1);
          let totalDmg = 0;

          nextUnits = nextUnits.map((u) => {
            if (!targets.some((t) => t.uid === u.uid)) return u;
            const dmg = Math.max(
              8,
              Math.round(
                (petUnit.attack * skill.damageMultiplier - u.defense * 0.3) *
                  getDamageTakenMultiplier(u) *
                  (0.92 + Math.random() * 0.16)
              )
            );
            totalDmg += dmg;
            spawnVfx(u.uid, petUnit.element);
            setAnim(u.uid, 'hit', 340);
            spawnFloat(u.uid, `-${dmg}`, 'damage');

            let newStatuses = u.statuses;
            const newHp = Math.max(0, u.hp - dmg);
            if (newHp > 0 && skill.effect && Math.random() <= skill.effect.chance) {
              newStatuses = applyOrRefreshStatus(
                newStatuses,
                skill.effect.type,
                skill.effect.duration,
                skill.effect.value
              );
              spawnFloat(u.uid, STATUS_LABELS[skill.effect.type].name, 'status');
            }
            return { ...u, hp: newHp, statuses: newStatuses, animState: newHp <= 0 ? 'dead' : 'hit' };
          });

          addLog(`Pet ${petUnit.name} melancarkan ${skill.name}! (-${totalDmg} HP)`);
        }

        unitsRef.current = nextUnits;
        setUnits(nextUnits);
        schedule(() => advanceTurn(nextUnits), speed === 2 ? 220 : 420);
      }, speed === 2 ? 180 : 320);
    },
    [addLog, advanceTurn, schedule, setAnim, spawnFloat, spawnVfx, speed]
  );

  const performUseItem = (itemId: string) => {
    if (!activeUid || activeUid !== 'player' || busy) return;
    const item = CONSUMABLE_BY_ID[itemId];
    if (!item || (profile.consumables[itemId] ?? 0) <= 0) return;

    setBusy(true);
    setCommandMode('main');
    onConsumeItem(itemId);
    soundFx.playHeal();
    pixiBattleRef.current?.emitHealAura({ side: 'pemain' });
    setAnim('player', 'cast', 360);
    spawnVfx('player', 'heal');

    const nextUnits = unitsRef.current.map((u) => {
      if (u.uid !== 'player') return u;
      if (item.kind === 'heal_hp') {
        spawnFloat(u.uid, `+${item.amount} HP`, 'heal');
        return { ...u, hp: Math.min(u.maxHp, u.hp + item.amount) };
      }
      if (item.kind === 'heal_cp') {
        spawnFloat(u.uid, `+${item.amount} CP`, 'cp');
        return { ...u, cp: Math.min(u.maxCp, u.cp + item.amount) };
      }
      spawnFloat(u.uid, 'STATUS BERSIH', 'status');
      return {
        ...u,
        statuses: u.statuses.filter((s) => STATUS_LABELS[s.type].positive),
      };
    });

    unitsRef.current = nextUnits;
    setUnits(nextUnits);
    addLog(`${profile.name} menggunakan ${item.name}!`);
    schedule(() => advanceTurn(nextUnits), speed === 2 ? 240 : 420);
  };

  // Turn Driver: Tick start-of-turn status effects, check Stun/Freeze, run AI when needed
  useEffect(() => {
    if (!activeUid || outcome) return;

    const current = unitsRef.current.find((u) => u.uid === activeUid);
    if (!current || current.hp <= 0) {
      advanceTurn(unitsRef.current);
      return;
    }

    // 1. Tick Cooldowns, Regenerations, and Damage-over-Time Statuses
    let hpAfterTick = current.hp;
    let cpAfterTick = Math.min(current.maxCp, current.cp + current.cpRegenPerTurn);
    let stunnedOrFrozen = false;
    let skipReason = '';

    if (current.hpRegenPerTurn > 0 && hpAfterTick < current.maxHp) {
      hpAfterTick = Math.min(current.maxHp, hpAfterTick + current.hpRegenPerTurn);
      spawnFloat(current.uid, `+${current.hpRegenPerTurn} HP`, 'heal');
    }

    const updatedStatuses: ActiveStatusEffect[] = [];
    for (const st of current.statuses) {
      if (st.type === 'bakar' || st.type === 'racun' || st.type === 'berdarah') {
        const dot = Math.max(8, Math.round((current.maxHp * st.value) / 100));
        hpAfterTick = Math.max(0, hpAfterTick - dot);
        spawnFloat(current.uid, `${st.label} -${dot}`, 'damage');
      } else if (st.type === 'regenerasi') {
        const hot = Math.max(10, Math.round((current.maxHp * st.value) / 100));
        hpAfterTick = Math.min(current.maxHp, hpAfterTick + hot);
        spawnFloat(current.uid, `+${hot} HP`, 'heal');
      } else if (st.type === 'pingsan' || st.type === 'beku') {
        stunnedOrFrozen = true;
        skipReason = st.label;
      }

      if (st.remainingTurns > 1) {
        updatedStatuses.push({ ...st, remainingTurns: st.remainingTurns - 1 });
      }
    }

    const nextCooldowns: Record<string, number> = {};
    for (const [k, v] of Object.entries(current.cooldowns)) {
      if (v > 1) nextCooldowns[k] = v - 1;
    }

    const updatedUnits = unitsRef.current.map((u) =>
      u.uid === current.uid
        ? {
            ...u,
            hp: hpAfterTick,
            cp: cpAfterTick,
            cooldowns: nextCooldowns,
            statuses: updatedStatuses,
            animState: hpAfterTick <= 0 ? ('dead' as const) : u.animState,
          }
        : u
    );
    unitsRef.current = updatedUnits;
    setUnits(updatedUnits);

    if (hpAfterTick <= 0) {
      addLog(`${current.name} tumbang akibat efek status!`);
      schedule(() => advanceTurn(updatedUnits), speed === 2 ? 220 : 420);
      return;
    }

    if (stunnedOrFrozen) {
      setBusy(true);
      spawnFloat(current.uid, `${skipReason.toUpperCase()}!`, 'status');
      addLog(`${current.name} terkena ${skipReason} dan kehilangan gilirannya.`);
      schedule(() => advanceTurn(updatedUnits), speed === 2 ? 320 : 600);
      return;
    }

    // 2. If manual player turn, stop here and let user pick an action
    const updatedActor = updatedUnits.find((u) => u.uid === current.uid)!;
    if (updatedActor.kind === 'player' && !autoBattle) {
      setBusy(false);
      return;
    }

    // 3. Automated Turn Execution (Player Auto-Battle, NPC Ally, Pet, Enemy, Boss)
    setBusy(true);
    const thinkDelay = speed === 2 ? 280 : 580;
    schedule(() => {
      const snap = unitsRef.current;
      const actor = snap.find((u) => u.uid === updatedActor.uid);
      if (!actor || actor.hp <= 0 || outcomeRef.current) return;

      const enemies = snap.filter((u) => u.side !== actor.side && u.hp > 0);
      const allies = snap.filter((u) => u.side === actor.side && u.hp > 0);
      if (enemies.length === 0) {
        advanceTurn(snap);
        return;
      }

      // Pet AI
      if (actor.kind === 'pet' && actor.petSpeciesId) {
        const species = PET_BY_ID[actor.petSpeciesId];
        if (species) {
          const unlockedSkills = species.skills.filter(
            (sk) =>
              (actor.petLevel ?? 1) >= sk.unlockLevel &&
              (actor.cooldowns[sk.id] ?? 0) === 0
          );
          const owner = allies.find((a) => a.uid === 'player');
          const healSkill = unlockedSkills.find(
            (sk) => sk.target === 'pemilik' && sk.healPercent && owner && owner.hp / owner.maxHp < 0.65
          );
          if (healSkill) {
            performPetSkill(actor, healSkill);
            return;
          }
          const bestSkill = [...unlockedSkills].sort(
            (a, b) => b.damageMultiplier - a.damageMultiplier
          )[0];
          if (bestSkill) {
            performPetSkill(actor, bestSkill);
            return;
          }
        }
        performBasicAttack(actor.uid, enemies[0].uid);
        return;
      }

      // Smart Jutsu AI for Player Auto-Battle, NPCs, Enemies, Bosses
      const readyJutsu = actor.jutsuIds
        .map((id) => JUTSU_BY_ID[id])
        .filter(
          (j): j is JutsuDef =>
            Boolean(j) && (actor.cooldowns[j.id] ?? 0) === 0 && actor.cp >= j.cpCost
        );

      // Priority 1: Heal team if someone is below 55% HP
      const injuredAlly = allies.find((a) => a.hp / a.maxHp < 0.55);
      const teamHeal = readyJutsu.find((j) => j.healPercent && j.healPercent > 0);
      if (injuredAlly && teamHeal) {
        performJutsu(actor.uid, teamHeal);
        return;
      }

      // Priority 2: Low CP (< 22%) and no affordable offensive jutsu -> Charge CP
      if (readyJutsu.length === 0 && actor.cp < actor.maxCp * 0.25 && actor.jutsuIds.length > 0) {
        performChargeCp(actor.uid);
        return;
      }

      // Priority 3: Best offensive/buff jutsu (prefer AoE if 2+ enemies)
      if (readyJutsu.length > 0) {
        const aoe = enemies.length >= 2 ? readyJutsu.find((j) => j.target === 'semua_musuh') : null;
        const strongest =
          aoe ??
          [...readyJutsu].sort((a, b) => b.damageMultiplier - a.damageMultiplier)[0];
        const target =
          actor.side === 'pemain'
            ? enemies.find((e) => e.uid === selectedTargetUid) ?? enemies[0]
            : enemies[Math.floor(Math.random() * enemies.length)];
        performJutsu(actor.uid, strongest, target.uid);
        return;
      }

      // Fallback: Basic weapon attack
      const target =
        actor.side === 'pemain'
          ? enemies.find((e) => e.uid === selectedTargetUid) ?? enemies[0]
          : enemies[Math.floor(Math.random() * enemies.length)];
      performBasicAttack(actor.uid, target.uid);
    }, thinkDelay);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeUid, roundNum, autoBattle, outcome]);

  const playerUnit = units.find((u) => u.uid === 'player');
  const allyUnits = useMemo(() => units.filter((u) => u.side === 'pemain'), [units]);
  const enemyUnits = useMemo(() => units.filter((u) => u.side === 'musuh'), [units]);
  const isPlayerTurn = activeUid === 'player' && !busy && !autoBattle && !outcome;

  const toggleAuto = () => {
    const next = !autoBattle;
    soundFx.playClick();
    setAutoBattle(next);
    onToggleIdlePrefs({ autoBattleEnabled: next });
  };

  const toggleSpeed = () => {
    const next: 1 | 2 = speed === 1 ? 2 : 1;
    soundFx.playClick();
    setSpeed(next);
    onToggleIdlePrefs({ battleSpeed: next });
  };

  const renderUnitCard = (u: BattleUnit) => {
    const isTurn = activeUid === u.uid && !outcome;
    const isTarget = u.side === 'musuh' && selectedTargetUid === u.uid && u.hp > 0;
    const hpPct = Math.max(0, Math.round((u.hp / u.maxHp) * 100));
    const cpPct = Math.max(0, Math.round((u.cp / u.maxCp) * 100));
    const petSpecies = u.petSpeciesId ? PET_BY_ID[u.petSpeciesId] : null;
    const dash = dashState[u.uid];
    const kbX = knockbackMap[u.uid] ?? 0;
    const unitAfterimages = afterimages.filter((g) => g.unit.uid === u.uid);
    const totalShiftX = (dash?.x ?? 0) + kbX;

    return (
      <div
        key={u.uid}
        onClick={() => {
          if (u.side === 'musuh' && u.hp > 0) {
            soundFx.playClick();
            setSelectedTargetUid(u.uid);
          }
        }}
        className={`relative flex flex-col items-center transition-transform ${
          u.side === 'musuh' && u.hp > 0 ? 'cursor-pointer' : ''
        } ${isTarget ? 'scale-105' : ''} ${dash ? 'z-30' : 'z-10'}`}
      >
        {/* Active Turn Indicator Arrow */}
        {isTurn && (
          <div className="mb-1 rounded border border-[#1E1614] bg-gradient-to-b from-[#FDE047] to-[#D9A74A] px-2.5 py-0.5 text-[11px] font-extrabold text-[#1E1614] shadow anim-turn-arrow">
            GILIRAN
          </div>
        )}

        {/* Target Indicator for Enemies */}
        {isTarget && !isTurn && (
          <div className="mb-1 rounded border border-[#1E1614] bg-[#B91C1C] px-2.5 py-0.5 text-[11px] font-bold text-[#FEF2F2] shadow">
            TARGET
          </div>
        )}

        {/* Sprite Container with Naruto Ninja Run Dash, Afterimages & VFX */}
        <div className="relative">
          <UnitBattleEffects unitUid={u.uid} floats={floats} vfxList={vfxList} />

          {/* Translucent Naruto Ninja Run Dash Afterimages */}
          {unitAfterimages.map((ghost) => (
            <div
              key={ghost.id}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-0"
              style={{
                transform: `translate3d(${ghost.x}px, 0, 0)`,
                opacity: ghost.opacity,
                filter: 'saturate(1.25) brightness(1.15) blur(0.6px)',
              }}
            >
              <ShinobiSprite
                appearance={
                  ghost.unit.appearance ?? {
                    gender: 'pria',
                    hairStyle: 0,
                    hairColor: '#1B2436',
                    skinColor: '#F3C7A4',
                    headbandColor: '#DC2626',
                  }
                }
                element={ghost.unit.element}
                outfitPrimary={ghost.unit.outfitPrimary}
                outfitAccent={ghost.unit.outfitAccent}
                weaponStyle={ghost.unit.weaponStyle}
                backStyle={ghost.unit.backStyle}
                facing={ghost.unit.side === 'pemain' ? 'right' : 'left'}
                animState="run"
                staticPreview
                size={ghost.unit.kind === 'boss' ? 166 : 140}
              />
            </div>
          ))}

          {/* Live Character Node (translates smoothly during Naruto Ninja Run & hit knockback) */}
          <div
            className="relative z-10"
            style={{
              transform: `translate3d(${totalShiftX}px, 0, 0)`,
              transition: dash
                ? `transform ${dash.durationMs}ms cubic-bezier(0.22, 1, 0.36, 1)`
                : 'transform 140ms ease-out',
            }}
          >
            {u.kind === 'pet' && petSpecies ? (
              <PetSprite
                visualType={petSpecies.visualType}
                primaryColor={petSpecies.primaryColor}
                accentColor={petSpecies.accentColor}
                evolved={u.petEvolved}
                facing="right"
                animState={u.animState === 'run' || u.animState === 'anticipation' ? 'attack' : u.animState}
                size={84}
              />
            ) : u.side === 'musuh' && u.spriteId ? (
              <EnemySheetSprite
                spriteId={u.spriteId}
                scaleOverride={u.spriteScale}
                animState={u.animState}
                facing="left"
                hitFlash={Boolean(hitFlashUids[u.uid])}
                silhouetteMode={silhouetteCheck}
                playbackRate={speed}
                size={u.kind === 'boss' ? 182 : 148}
              />
            ) : u.side === 'musuh' && u.enemyVisualType && u.enemyVisualType !== 'shinobi' ? (
              <BossEnemySprite
                visualType={u.enemyVisualType}
                animState={u.animState === 'run' || u.animState === 'anticipation' ? 'attack' : u.animState}
                size={u.kind === 'boss' ? 168 : 132}
              />
            ) : (
              <ShinobiSprite
                appearance={
                  u.appearance ?? {
                    gender: 'pria',
                    hairStyle: 0,
                    hairColor: '#1B2436',
                    skinColor: '#F3C7A4',
                    headbandColor: '#DC2626',
                  }
                }
                element={u.element}
                outfitPrimary={u.outfitPrimary}
                outfitAccent={u.outfitAccent}
                weaponStyle={u.weaponStyle}
                backStyle={u.backStyle}
                bloodlineColor={u.bloodlineColor}
                facing={u.side === 'pemain' ? 'right' : 'left'}
                animState={u.animState}
                lowHp={u.hp > 0 && u.hp / u.maxHp < 0.3}
                showRigGuides={showRigSkeleton}
                silhouetteMode={silhouetteCheck}
                hitFlash={Boolean(hitFlashUids[u.uid])}
                rigOptions={{ playbackRate: speed }}
                size={u.kind === 'boss' ? 166 : 140}
              />
            )}
          </div>
        </div>

        {/* Flash-Era Oriental Lacquer & Gold Unit Stat Plate with Delayed Golden HP Trail */}
        <div
          className={`mt-1 w-36 rounded-lg border-2 bg-[#1D1614]/95 px-2.5 py-1.5 text-[#F8EFE2] shadow-lg sm:w-44 ${
            isTarget
              ? 'border-[#DC2626] ring-1 ring-[#DC2626]/50'
              : isTurn
              ? 'border-[#D9A74A] ring-1 ring-[#FDE047]/50'
              : 'border-[#574238]'
          }`}
        >
          <div className="flex items-center justify-between gap-1 text-[11px] font-bold">
            <span className="truncate text-[#FDF8EF]">{u.name}</span>
            <span className="font-mono-num text-[#D9A74A] shrink-0">Lv.{u.level}</span>
          </div>

          {/* Glossy Crimson HP Bar + Delayed Golden Damage Trail */}
          <div className="mt-1">
            <div className="flex justify-between font-mono-num text-[10px]">
              <span className="font-bold text-[#FCA5A5]">HP</span>
              <span>
                {u.hp}/{u.maxHp}
              </span>
            </div>
            <div className="relative h-2.5 w-full overflow-hidden rounded-sm border border-[#1E1614] bg-[#2D201D]">
              {/* Delayed Golden Trail */}
              <div
                className="absolute inset-y-0 left-0 bg-[#FACC15] transition-[width] duration-700 ease-out delay-150"
                style={{ width: `${hpPct}%` }}
              />
              {/* Foreground Glossy Crimson HP */}
              <div
                className="absolute inset-y-0 left-0 bg-gradient-to-b from-[#EF4444] to-[#B91C1C] transition-[width] duration-150"
                style={{ width: `${hpPct}%` }}
              />
              <div className="pointer-events-none absolute inset-x-0 top-0 h-[40%] bg-white/25" />
            </div>
          </div>

          {/* Glossy Cyan CP Bar (hidden for Pet) */}
          {u.kind !== 'pet' && (
            <div className="mt-1">
              <div className="flex justify-between font-mono-num text-[10px]">
                <span className="font-bold text-[#7DD3FC]">CP</span>
                <span>
                  {u.cp}/{u.maxCp}
                </span>
              </div>
              <div className="relative h-2 w-full overflow-hidden rounded-sm border border-[#1E1614] bg-[#192330]">
                <div
                  className="h-full bg-gradient-to-b from-[#38BDF8] to-[#0369A1] transition-[width] duration-200"
                  style={{ width: `${cpPct}%` }}
                />
                <div className="pointer-events-none absolute inset-x-0 top-0 h-[40%] bg-white/25" />
              </div>
            </div>
          )}

          {/* Status Text Strip */}
          {u.statuses.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-x-1.5 text-[10px] font-bold">
              {u.statuses.map((s) => (
                <span key={s.type} style={{ color: STATUS_LABELS[s.type].positive ? '#86EFAC' : '#FCA5A5' }}>
                  {s.label}({s.remainingTurns})
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  const activeUnit = units.find((u) => u.uid === activeUid);

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center bg-[#140F0D] p-2 sm:p-4">
      <div className="flex w-full max-w-6xl flex-col overflow-hidden rounded-2xl border-2 border-[#D9A74A]/70 bg-[#1D1614] shadow-2xl">
        {/* TOP ORIENTAL LACQUER & GOLD BATTLE HUD */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#D9A74A]/55 bg-gradient-to-b from-[#2A1E1B] to-[#1A1311] px-4 py-2.5 text-[#F8EFE2]">
          <div className="min-w-0">
            <div className="font-display text-base font-extrabold tracking-tight text-[#FDF6E7] truncate">
              {config.title}
            </div>
            <div className="text-xs text-[#D6C3AC]">
              Ronde {roundNum} · Klik musuh di sisi kanan untuk memilih target
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {autoRepeat && (
              <button
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  setAutoRepeat(false);
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#16A34A] bg-[#14532D] px-3 text-xs font-bold text-[#86EFAC] hover:bg-[#166534] cursor-pointer whitespace-nowrap"
              >
                <Repeat className="h-3.5 w-3.5" />
                Auto-Farm ({farmStats.wins}x) · Hentikan
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                setInspectorOpen((v) => !v);
              }}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                inspectorOpen || showRigSkeleton || silhouetteCheck
                  ? 'border-[#D9A74A] bg-[#3A2820] text-[#FDE047]'
                  : 'border-[#574238] bg-[#241A17] text-[#E5D5C3] hover:border-[#D9A74A]'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Inspektor Seni
            </button>

            <AnimatedToggle
              checked={autoBattle}
              onChange={() => toggleAuto()}
              label={autoBattle ? 'Auto: NYALA' : 'Auto: MATI'}
              activeColor="#CA8A04"
              className="h-9 bg-[#291E1B] text-[#FDF6E7]"
            />

            <SakugaButton
              variant="cedar"
              size="sm"
              onClick={toggleSpeed}
              className="h-9 font-mono-num"
            >
              <FastForward className="h-3.5 w-3.5" />
              {speed}x
            </SakugaButton>

            <SakugaButton
              variant="cedar"
              size="sm"
              className="!h-9 !w-9 !p-0"
              onClick={() => setMuted(soundFx.toggleMute())}
              aria-label={muted ? 'Nyalakan suara' : 'Bisukan suara'}
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </SakugaButton>
          </div>
        </div>

        {/* CENTER 2D BATTLE STAGE WITH ORIENTAL COURTYARD, CINEMATIC CAMERA & PIXI VFX */}
        <ScreenShake shakeKey={shakeState.key} intensity={shakeState.intensity}>
          <div className="relative min-h-[420px] w-full overflow-hidden sm:min-h-[470px]">
            {/* 2D Cinematic Camera Viewport Layer */}
            <div
              className="relative min-h-[420px] w-full transition-transform duration-300 ease-out sm:min-h-[470px]"
              style={{
                transform:
                  cameraFocus.active && effectiveQuality !== 'nonaktif' && !prefersReducedMotion
                    ? `scale(1.06) translate3d(${cameraFocus.side === 'pemain' ? '2.2%' : '-2.2%'}, -1.2%, 0)`
                    : 'scale(1) translate3d(0, 0, 0)',
              }}
            >
              {/* Hand-Painted Kaze-Shinobi Oriental Courtyard Backdrop (3 Time-of-Day Themes) */}
              <PixiOrientalArenaBackdrop ref={backdropRef} theme={arenaTheme} />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#140F0D]/45 via-transparent to-black/20" />

              {/* Atmospheric Elemental Color-Grade Vignette during Signature Casts */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 transition-opacity duration-200"
                style={{
                  opacity:
                    cameraFocus.active && effectiveQuality !== 'nonaktif' && !prefersReducedMotion
                      ? 0.85
                      : 0,
                  background: `radial-gradient(circle at ${
                    cameraFocus.side === 'pemain' ? '28%' : '72%'
                  } 54%, ${ELEMENT_HD_GRADE[cameraFocus.element].scrimFrom} 0%, ${
                    ELEMENT_HD_GRADE[cameraFocus.element].scrimTo
                  } 100%)`,
                }}
              />

              {/* Oriental Crimson-Gold Turn Scroll Banner */}
              {!outcome && activeUnit && (
                <div className="pointer-events-none absolute inset-x-0 top-3 z-20 flex justify-center">
                  <div
                    className={`rounded-md border-2 px-4 py-1 text-xs font-extrabold tracking-wide shadow-lg ${
                      activeUnit.side === 'pemain'
                        ? 'border-[#D9A74A] bg-gradient-to-r from-[#6B1515] via-[#991B1B] to-[#6B1515] text-[#FEF3C7]'
                        : 'border-[#94A3B8] bg-[#1E1614]/90 text-[#FCA5A5]'
                    }`}
                  >
                    {activeUnit.uid === 'player'
                      ? `GILIRANMU · ${activeUnit.name.toUpperCase()}`
                      : activeUnit.side === 'pemain'
                      ? `GILIRAN SEKUTU · ${activeUnit.name.toUpperCase()}`
                      : `GILIRAN MUSUH · ${activeUnit.name.toUpperCase()}`}
                  </div>
                </div>
              )}

              {/* Collapsible Top-Right Art Inspector Panel (Rig Skeleton, Silhouette Check, 3 Arena Themes) */}
              {inspectorOpen && (
                <div className="absolute right-3 top-3 z-30 w-60 rounded-xl border-2 border-[#D9A74A]/80 bg-[#1D1614]/95 p-3 text-xs text-[#F8EFE2] shadow-2xl">
                  <div className="flex items-center justify-between border-b border-[#574238] pb-2">
                    <span className="font-display font-bold text-[#FDE047]">Inspektor Seni</span>
                    <button
                      type="button"
                      onClick={() => setInspectorOpen(false)}
                      className="text-[11px] font-bold text-[#D6C3AC] hover:text-white cursor-pointer"
                    >
                      Tutup
                    </button>
                  </div>

                  <div className="mt-2.5 space-y-2">
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.playClick();
                        setShowRigSkeleton((v) => !v);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 font-bold cursor-pointer ${
                        showRigSkeleton
                          ? 'border-[#00FFC8] bg-[#0F2F2A] text-[#00FFC8]'
                          : 'border-[#574238] bg-[#281E1B] text-[#E5D5C3]'
                      }`}
                    >
                      <span>Kerangka Rig</span>
                      <span>{showRigSkeleton ? 'NYALA' : 'MATI'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        soundFx.playClick();
                        setSilhouetteCheck((v) => !v);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 font-bold cursor-pointer ${
                        silhouetteCheck
                          ? 'border-[#FDE047] bg-[#3B2A14] text-[#FDE047]'
                          : 'border-[#574238] bg-[#281E1B] text-[#E5D5C3]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1">
                        <Eye className="h-3.5 w-3.5" />
                        Cek Siluet
                      </span>
                      <span>{silhouetteCheck ? 'NYALA' : 'MATI'}</span>
                    </button>

                    <div className="pt-1">
                      <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-[#D6C3AC]">
                        Tema Waktu Arena
                      </div>
                      <div className="grid grid-cols-3 gap-1">
                        {(
                          [
                            { id: 'sunset', label: 'Senja' },
                            { id: 'dusk', label: 'Malam' },
                            { id: 'crimson', label: 'Merah' },
                          ] as const
                        ).map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => {
                              soundFx.playClick();
                              setArenaTheme(t.id);
                            }}
                            className={`rounded-md border py-1 text-[11px] font-bold cursor-pointer ${
                              arenaTheme === t.id
                                ? 'border-[#D9A74A] bg-[#D9A74A] text-[#1E1614]'
                                : 'border-[#574238] bg-[#281E1B] text-[#E5D5C3] hover:border-[#D9A74A]'
                            }`}
                          >
                            {t.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Units Stage */}
              <div className="relative z-10 flex min-h-[420px] items-end justify-between gap-4 px-4 pb-6 pt-14 sm:min-h-[470px] sm:px-10">
                {/* Left Team (Player + NPCs + Pet — 3/4 facing Right) */}
                <div className="flex flex-wrap items-end justify-start gap-2 sm:gap-4">
                  {allyUnits.map(renderUnitCard)}
                </div>

                {/* Right Team (Enemies / Boss — 3/4 facing Left) */}
                <div className="flex flex-wrap items-end justify-end gap-2 sm:gap-4">
                  {enemyUnits.map(renderUnitCard)}
                </div>
              </div>

              {/* PixiJS v8 WebGL Full Battle VFX Stage (Additive Particles, Blade Trails, Lightning & Shockwaves) */}
              <PixiBattleStageCanvas
                ref={pixiBattleRef}
                accentElement={profile.primaryElement}
              />
            </div>

            <ImpactFrame
              impactKey={impactState.key}
              theme={impactState.theme}
              label={impactState.label}
            />

            <JutsuCutInOverlay cutIn={cutIn} />

          {/* VICTORY / DEFEAT OVERLAY */}
          {outcome && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
              <div className="parchment-panel w-full max-w-lg rounded-2xl p-6 text-center">
                <h2
                  className={`font-display text-3xl font-extrabold ${
                    outcome.won ? 'text-[#15803D]' : 'text-[#C9342B]'
                  }`}
                >
                  {outcome.won ? 'Kemenangan Shinobi!' : 'Kamu Tumbang di Arena'}
                </h2>
                <p className="mt-1 text-sm text-[#5C4A3E]">
                  {outcome.won
                    ? 'Seluruh musuh berhasil ditaklukkan dan hadiah telah disimpan otomatis.'
                    : 'Tingkatkan perlengkapan, ajak Rekan NPC, atau berlatih di Dojo Idle lalu coba lagi!'}
                </p>

                {outcome.won && (
                  <div className="mt-4 space-y-2 rounded-xl border border-[#CBD5E1] bg-white p-4 text-left text-sm">
                    <div className="grid grid-cols-2 gap-2 font-mono-num font-bold">
                      <div className="text-[#16A34A]">
                        +<AnimatedCounter value={outcome.xpGained} suffix=" XP" />
                      </div>
                      <div className="text-[#B45309]">
                        +<AnimatedCounter value={outcome.goldGained} suffix=" Gold" />
                      </div>
                      <div className="text-[#0284C7]">
                        +<AnimatedCounter value={outcome.tpGained} suffix=" TP" />
                      </div>
                      {outcome.petXpGained > 0 && (
                        <div className="text-[#7E22CE]">
                          +<AnimatedCounter value={outcome.petXpGained} suffix=" XP Pet" />
                        </div>
                      )}
                      {outcome.arenaPointsGained > 0 && (
                        <div className="text-[#9A3412]">
                          +{outcome.arenaPointsGained} Poin Arena · +{outcome.trophiesGained} Trofi
                        </div>
                      )}
                    </div>

                    {outcome.droppedMaterials.length > 0 && (
                      <div className="pt-2 border-t border-[#E2E8F0] text-xs font-bold text-[#9A3412]">
                        Drop Material:{' '}
                        {outcome.droppedMaterials
                          .map((d) => `${d.count}x ${MATERIAL_BY_ID[d.materialId]?.name}`)
                          .join(', ')}
                      </div>
                    )}

                    {outcome.levelsGained > 0 && (
                      <div className="pt-1 text-sm font-extrabold text-[#DC2626]">
                        NAIK LEVEL! (+{outcome.levelsGained} Level &amp; +{outcome.levelsGained * 3} Poin Atribut)
                      </div>
                    )}
                    {outcome.petLevelsGained > 0 && (
                      <div className="text-xs font-bold text-[#7E22CE]">
                        Pet naik +{outcome.petLevelsGained} Level!
                        {outcome.petEvolvedNow ? ' Pet BEREVOLUSI ke Tahap 2!' : ''}
                      </div>
                    )}
                    {outcome.examStageCleared && (
                      <div className="text-sm font-extrabold text-[#16A34A]">
                        Babak {outcome.examStageCleared} Ujian Lulus!
                      </div>
                    )}
                    {outcome.examPromotedTo && (
                      <div className="text-base font-extrabold text-[#B45309]">
                        SELAMAT! Kamu resmi naik pangkat menjadi {outcome.examPromotedTo}!
                      </div>
                    )}
                  </div>
                )}

                {autoRepeat && outcome.won && repeatCountdown !== null ? (
                  <div className="mt-5 space-y-2">
                    <div className="font-mono-num text-xs font-bold text-[#16A34A]">
                      Auto-Repeat aktif · Menang {farmStats.wins}x (+{farmStats.xp} XP, +{farmStats.gold} Gold) · Mulai ulang dalam {repeatCountdown}d...
                    </div>
                    <SakugaButton
                      variant="cedar"
                      onClick={() => {
                        soundFx.playClick();
                        setAutoRepeat(false);
                      }}
                    >
                      Hentikan Auto-Repeat
                    </SakugaButton>
                  </div>
                ) : (
                  <div className="mt-5 flex flex-wrap justify-center gap-3">
                    {config.canAutoRepeat && (
                      <SakugaButton
                        variant="cedar"
                        onClick={() => {
                          soundFx.playClick();
                          setBattleSeed((s) => s + 1);
                        }}
                      >
                        Bertarung Lagi
                      </SakugaButton>
                    )}
                    <ImpactButton
                      theme="emas"
                      onClick={() => {
                        soundFx.playClick();
                        onExitBattle();
                      }}
                    >
                      Kembali ke Desa
                    </ImpactButton>
                  </div>
                )}
              </div>
            </div>
          )}
          </div>
        </ScreenShake>

        {/* BOTTOM ORIENTAL LACQUER & PARCHMENT COMMAND DECK */}
        <div className="border-t-2 border-[#D9A74A]/65 bg-gradient-to-b from-[#2A1E1B] to-[#1A1311] p-4 text-[#F8EFE2]">
          {/* Parchment Combat Log Strip */}
          <div className="mb-3 rounded-lg border-2 border-[#9B7542] bg-[#F4E8D1] px-3.5 py-2 text-xs text-[#2B1F19] shadow-inner">
            <div className="font-extrabold text-[#1E1614]">{logs[0]}</div>
            {logs[1] && <div className="text-[#5C473B]">{logs[1]}</div>}
          </div>

          {/* Controls */}
          {autoBattle && !outcome ? (
            <div className="flex items-center justify-between rounded-xl border-2 border-[#D9A74A] bg-[#36271C] px-4 py-3 text-sm font-semibold text-[#FEF3C7]">
              <span>
                Mode Auto-Battle sedang mengendalikan {profile.name} secara otomatis.
              </span>
              <SakugaButton variant="cedar" size="sm" onClick={toggleAuto}>
                Ambil Alih Manual
              </SakugaButton>
            </div>
          ) : commandMode === 'jutsu' && playerUnit ? (
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#E5D5C3]">
                  Pilih Jurus (CP Tersedia: {playerUnit.cp}/{playerUnit.maxCp})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setHoveredJutsu(null);
                    setCommandMode('main');
                  }}
                  className="text-xs font-bold text-[#FDE047] hover:underline cursor-pointer"
                >
                  Kembali ke Menu Aksi
                </button>
              </div>

              {/* Parchment Scroll Hover Tooltip */}
              {hoveredJutsu && (
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#D9A74A] bg-[#F4E8D1] px-3 py-1.5 text-xs text-[#2B1F19] shadow">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <SkillIcon
                      skillId={hoveredJutsu.skillAssetId}
                      size={32}
                      accentColor={
                        hoveredJutsu.category === 'taijutsu'
                          ? '#E11D48'
                          : hoveredJutsu.category === 'bloodline'
                          ? '#7E22CE'
                          : ELEMENT_INFO[hoveredJutsu.category].color
                      }
                      alt={hoveredJutsu.name}
                    />
                    <div className="min-w-0">
                      <span className="font-extrabold text-[#1E1614]">{hoveredJutsu.name}</span>
                      <span className="mx-1.5 text-[#8B6B43]">·</span>
                      <span>{hoveredJutsu.description}</span>
                    </div>
                  </div>
                  <div className="font-mono-num text-[11px] font-bold text-[#7C2D12] whitespace-nowrap">
                    {hoveredJutsu.cpCost} CP · CD {hoveredJutsu.cooldown}t
                    {hoveredJutsu.damageMultiplier > 0
                      ? ` · ${Math.round(hoveredJutsu.damageMultiplier * 100)}% ATK`
                      : ''}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {playerUnit.jutsuIds.map((jid) => {
                  const j = JUTSU_BY_ID[jid];
                  if (!j) return null;
                  const cd = playerUnit.cooldowns[jid] ?? 0;
                  const notEnoughCp = playerUnit.cp < j.cpCost;
                  const disabled = !isPlayerTurn || cd > 0 || notEnoughCp;
                  const elemAccent =
                    j.category === 'taijutsu'
                      ? '#E11D48'
                      : j.category === 'bloodline'
                      ? '#7E22CE'
                      : ELEMENT_INFO[j.category].color;

                  return (
                    <button
                      key={jid}
                      type="button"
                      disabled={disabled}
                      onMouseEnter={() => setHoveredJutsu(j)}
                      onFocus={() => setHoveredJutsu(j)}
                      onMouseLeave={() => setHoveredJutsu((curr) => (curr?.id === j.id ? null : curr))}
                      onClick={() => {
                        setHoveredJutsu(null);
                        setCommandMode('main');
                        performJutsu('player', j, selectedTargetUid ?? undefined);
                      }}
                      className="flex items-center gap-2.5 rounded-lg border-2 border-[#9B7542] bg-[#FAF3E4] px-2.5 py-2 text-left transition-colors hover:border-[#D9A74A] hover:bg-white disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
                    >
                      <SkillIcon
                        skillId={j.skillAssetId}
                        size={38}
                        accentColor={elemAccent}
                        alt={j.name}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex w-full items-center justify-between gap-1 text-xs font-extrabold">
                          <span className="truncate" style={{ color: elemAccent }}>
                            {j.name}
                          </span>
                          <span className="font-mono-num text-[#1D4ED8] shrink-0">
                            {cd > 0 ? `CD ${cd}t` : `${j.cpCost} CP`}
                          </span>
                        </div>
                        <span className="mt-0.5 block text-[11px] text-[#5C473B] line-clamp-1">
                          {j.description}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : commandMode === 'item' ? (
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-bold text-[#E5D5C3]">
                  Gunakan Ramuan atau Gulungan
                </span>
                <button
                  type="button"
                  onClick={() => setCommandMode('main')}
                  className="text-xs font-bold text-[#FDE047] hover:underline cursor-pointer"
                >
                  Kembali ke Menu Aksi
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {CONSUMABLE_CATALOG.map((item) => {
                  const qty = profile.consumables[item.id] ?? 0;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={!isPlayerTurn || qty <= 0}
                      onClick={() => performUseItem(item.id)}
                      className="flex items-center justify-between rounded-lg border-2 border-[#9B7542] bg-[#FAF3E4] px-3 py-2.5 text-left text-xs font-bold text-[#1E1614] hover:border-[#D9A74A] hover:bg-white disabled:opacity-45 cursor-pointer"
                    >
                      <span>{item.name}</span>
                      <span className="font-mono-num text-[#B45309]">x{qty}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2.5">
              <ImpactButton
                theme={profile.primaryElement}
                disabled={!isPlayerTurn || !selectedTargetUid}
                onClick={() =>
                  selectedTargetUid && performBasicAttack('player', selectedTargetUid)
                }
                className="h-11 flex-1 min-w-[130px]"
              >
                <Swords className="h-4 w-4" />
                Serang Senjata
              </ImpactButton>

              <SakugaButton
                variant="cedar"
                disabled={!isPlayerTurn}
                sparkOnClick
                sparkTheme="emas"
                onClick={() => {
                  soundFx.playClick();
                  setCommandMode('jutsu');
                }}
                className="h-11 flex-1 min-w-[130px] !text-[#FDE047]"
              >
                <Sparkles className="h-4 w-4" />
                Jurus ({playerUnit?.jutsuIds.length ?? 0})
              </SakugaButton>

              <SakugaButton
                variant="primary"
                disabled={!isPlayerTurn}
                sparkOnClick
                sparkTheme="air"
                onClick={() => performChargeCp('player')}
                className="h-11 flex-1 min-w-[130px] !bg-[#2563EB] hover:!bg-[#1D4ED8]"
              >
                <Zap className="h-4 w-4" />
                Isi Chakra (+28%)
              </SakugaButton>

              {config.allowItems && (
                <SakugaButton
                  variant="secondary"
                  disabled={!isPlayerTurn}
                  onClick={() => {
                    soundFx.playClick();
                    setCommandMode('item');
                  }}
                  className="h-11"
                >
                  <Package className="h-4 w-4" />
                  Item
                </SakugaButton>
              )}

              <SakugaButton
                variant="ghost"
                disabled={!isPlayerTurn}
                onClick={() => {
                  soundFx.playClick();
                  onExitBattle();
                }}
                className="h-11 !border-[#CBD5E1] !bg-white !text-[#475569] hover:!bg-[#FEE2E2] hover:!text-[#B91C1C]"
              >
                <Flag className="h-3.5 w-3.5" />
                Kabur
              </SakugaButton>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
