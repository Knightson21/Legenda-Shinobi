import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  ELEMENT_SLASH_HEX,
  getCachedProcessedSheet,
  getTintedFrameCanvas,
  loadProcessedSpriteSheet,
  prewarmPaintedSheets,
  type PaintedDyeSpec,
  type PaintedSheetId,
  type ProcessedSpriteSheet,
} from '../../game/paintedSpriteEngine';
import type { ElementType, WeaponVisualStyle } from '../../game/types';
import type {
  CosmeticAuraStyle,
  MaterialFinishType,
} from '../../game/modularEquipmentSystem';
import { getReincarnationAura } from '../../game/reincarnationSystem';
import { getMaterialFinishFilterStyle } from './Shinobi34BodyParts';
import type { RigAnimState } from './shinobiRigEngine';

export type PaintedCharacterArchetype =
  | 'player_male'
  | 'player_female'
  | 'enemy_shinobi'
  | 'enemy_kunoichi';

export interface PaintedAnimeSpriteProps {
  archetype: PaintedCharacterArchetype;
  animState?: RigAnimState;
  facing?: 'right' | 'left';
  size?: number;
  portraitOnly?: boolean;
  staticPreview?: boolean;
  playbackRate?: number;
  /** Live dye colors driven by outfit / Rumah modular studio / enemy palette */
  outfitPrimary?: string;
  outfitAccent?: string;
  hairColor?: string;
  element?: ElementType;
  bloodlineColor?: string;
  weaponStyle?: WeaponVisualStyle;
  weaponAuraColor?: string;
  outfitAuraColor?: string;
  backAuraColor?: string;
  /** Modular aura & material finish from Rumah Studio */
  cosmeticAura?: CosmeticAuraStyle;
  cosmeticAuraPrimary?: string;
  cosmeticAuraAccent?: string;
  materialFinish?: MaterialFinishType;
  reincarnationCount?: number;
  /** Combat juice props */
  hitFlash?: boolean;
  silhouetteMode?: boolean;
  lowHp?: boolean;
  chakraRatio?: number;
  comboCount?: number;
  /** Optional fallback callback if image loading fails */
  onLoadFailed?: () => void;
  className?: string;
}

interface FrameStep {
  sheet: PaintedSheetId;
  frame: number;
  durationMs: number;
  /** Subtle procedural motion polish for crisp action feel */
  offsetX?: number;
  offsetY?: number;
  tiltDeg?: number;
  scaleX?: number;
  scaleY?: number;
  slashPulse?: number;
}

let prewarmedOnce = false;

function getSequenceForState(
  archetype: PaintedCharacterArchetype,
  animState: RigAnimState
): FrameStep[] {
  if (archetype === 'player_male' || archetype === 'player_female') {
    const move: PaintedSheetId =
      archetype === 'player_male' ? 'male_move' : 'female_move';
    const atk: PaintedSheetId =
      archetype === 'player_male' ? 'male_attack' : 'female_attack';

    switch (animState) {
      case 'stand':
        return [
          { sheet: move, frame: 0, durationMs: 560 },
          { sheet: move, frame: 1, durationMs: 560, scaleY: 1.012 },
        ];
      case 'idle':
        return [
          { sheet: move, frame: 0, durationMs: 420 },
          { sheet: move, frame: 1, durationMs: 420, scaleY: 1.014 },
          { sheet: move, frame: 0, durationMs: 420, scaleY: 0.995 },
        ];
      case 'walk':
        return [
          { sheet: move, frame: 2, durationMs: 135 },
          { sheet: move, frame: 3, durationMs: 135, offsetY: -1.5 },
          { sheet: move, frame: 4, durationMs: 135 },
          { sheet: move, frame: 5, durationMs: 135, offsetY: -1.5 },
        ];
      case 'anticipation':
        return [
          { sheet: atk, frame: 0, durationMs: 170, offsetX: -4, scaleY: 0.97 },
          { sheet: atk, frame: 1, durationMs: 210, offsetX: -2 },
        ];
      case 'run':
        return [
          { sheet: move, frame: 4, durationMs: 90, offsetX: 3 },
          { sheet: move, frame: 5, durationMs: 90, offsetX: 5, offsetY: -2 },
          { sheet: move, frame: 6, durationMs: 90, offsetX: 6 },
          { sheet: move, frame: 7, durationMs: 90, offsetX: 8, offsetY: -3 },
        ];
      case 'attack':
        return [
          { sheet: atk, frame: 0, durationMs: 85, offsetX: -3 },
          { sheet: atk, frame: 1, durationMs: 85, offsetX: 2 },
          { sheet: atk, frame: 2, durationMs: 85, offsetX: 5, slashPulse: 0.45 },
          { sheet: atk, frame: 3, durationMs: 115, offsetX: 12, scaleX: 1.04, slashPulse: 1 },
          { sheet: atk, frame: 4, durationMs: 120, offsetX: 14, scaleX: 1.03, slashPulse: 0.92 },
          { sheet: atk, frame: 5, durationMs: 145, offsetX: 6, scaleY: 0.96 },
        ];
      case 'cast':
        return [
          { sheet: atk, frame: 0, durationMs: 140, slashPulse: 0.35 },
          { sheet: atk, frame: 2, durationMs: 210, offsetY: -3, slashPulse: 0.85 },
          { sheet: atk, frame: 4, durationMs: 190, offsetX: 8, slashPulse: 1 },
          { sheet: atk, frame: 5, durationMs: 170, offsetX: 2, slashPulse: 0.4 },
        ];
      case 'hit':
        return [
          { sheet: atk, frame: 0, durationMs: 130, offsetX: -12, tiltDeg: -10, scaleX: 0.95 },
          { sheet: move, frame: 1, durationMs: 150, offsetX: -6, tiltDeg: -5 },
        ];
      case 'stunned':
        return [
          { sheet: atk, frame: 5, durationMs: 320, tiltDeg: -6, offsetY: 2 },
          { sheet: atk, frame: 5, durationMs: 320, tiltDeg: 4, offsetY: 4 },
        ];
      case 'dodge':
        return [
          { sheet: move, frame: 6, durationMs: 110, offsetX: -14, tiltDeg: -8 },
          { sheet: move, frame: 7, durationMs: 140, offsetX: -20, tiltDeg: -4 },
          { sheet: atk, frame: 5, durationMs: 130, offsetX: -8 },
        ];
      case 'win':
        return [
          { sheet: atk, frame: 1, durationMs: 260, offsetY: -3, slashPulse: 0.5 },
          { sheet: move, frame: 0, durationMs: 650, scaleY: 1.02 },
          { sheet: move, frame: 1, durationMs: 650, scaleY: 1.01 },
        ];
      case 'dead':
        return [{ sheet: atk, frame: 5, durationMs: 800, offsetY: 14, tiltDeg: -16, scaleY: 0.88 }];
      case 'guard_seal':
        return [
          { sheet: atk, frame: 0, durationMs: 160, slashPulse: 0.45 },
          { sheet: atk, frame: 2, durationMs: 240, offsetY: -2, slashPulse: 0.9 },
        ];
      case 'crouch_charge':
      case 'surge_coil':
      case 'aerial_leap':
      case 'ground_slam':
      case 'ragdoll_combo':
        return [
          { sheet: atk, frame: 1, durationMs: 110, offsetX: 4 },
          { sheet: atk, frame: 3, durationMs: 140, offsetX: 12, offsetY: -6, slashPulse: 0.9 },
          { sheet: atk, frame: 5, durationMs: 150, offsetX: 8, offsetY: 4, slashPulse: 0.6 },
        ];
      case 'static_fullbody':
      default:
        return [{ sheet: move, frame: 0, durationMs: 1000 }];
    }
  }

  // Rival / Enemy Shinobi & Kunoichi (2x3 combat sheet: 0=idle, 1=dash, 2=windup, 3=slash, 4=hit, 5=crouch/defeat)
  const sheet: PaintedSheetId =
    archetype === 'enemy_shinobi' ? 'enemy_shinobi' : 'enemy_kunoichi';

  switch (animState) {
    case 'stand':
    case 'idle':
      return [
        { sheet, frame: 0, durationMs: 440 },
        { sheet, frame: 0, durationMs: 440, scaleY: 1.018, offsetY: -1 },
      ];
    case 'walk':
      return [
        { sheet, frame: 0, durationMs: 180 },
        { sheet, frame: 1, durationMs: 180, offsetX: 4, offsetY: -2 },
      ];
    case 'anticipation':
      return [{ sheet, frame: 2, durationMs: 220, offsetX: -4, scaleY: 0.97 }];
    case 'run':
      return [
        { sheet, frame: 1, durationMs: 130, offsetX: 6, offsetY: -3 },
        { sheet, frame: 1, durationMs: 130, offsetX: 10, tiltDeg: 4 },
      ];
    case 'attack':
      return [
        { sheet, frame: 0, durationMs: 80 },
        { sheet, frame: 2, durationMs: 110, offsetX: 4, slashPulse: 0.45 },
        { sheet, frame: 3, durationMs: 165, offsetX: 14, scaleX: 1.05, slashPulse: 1 },
        { sheet, frame: 5, durationMs: 135, offsetX: 6 },
      ];
    case 'cast':
      return [
        { sheet, frame: 2, durationMs: 180, offsetY: -3, slashPulse: 0.7 },
        { sheet, frame: 3, durationMs: 200, offsetX: 10, slashPulse: 1 },
        { sheet, frame: 0, durationMs: 160, slashPulse: 0.3 },
      ];
    case 'hit':
      return [
        { sheet, frame: 4, durationMs: 170, offsetX: -12, tiltDeg: -6 },
        { sheet, frame: 4, durationMs: 140, offsetX: -6, tiltDeg: -2 },
      ];
    case 'stunned':
      return [
        { sheet, frame: 5, durationMs: 300, tiltDeg: -5 },
        { sheet, frame: 5, durationMs: 300, tiltDeg: 4 },
      ];
    case 'dodge':
      return [
        { sheet, frame: 1, durationMs: 140, offsetX: -16, tiltDeg: -8 },
        { sheet, frame: 5, durationMs: 150, offsetX: -10 },
      ];
    case 'win':
      return [
        { sheet, frame: 2, durationMs: 260, offsetY: -2, slashPulse: 0.5 },
        { sheet, frame: 0, durationMs: 560, scaleY: 1.02 },
      ];
    case 'dead':
      return [{ sheet, frame: 5, durationMs: 800, offsetY: 12, tiltDeg: -10, scaleY: 0.9 }];
    case 'guard_seal':
      return [
        { sheet, frame: 2, durationMs: 200, offsetY: -2, slashPulse: 0.7 },
        { sheet, frame: 0, durationMs: 200, slashPulse: 0.35 },
      ];
    case 'crouch_charge':
    case 'surge_coil':
    case 'aerial_leap':
    case 'ground_slam':
    case 'ragdoll_combo':
      return [
        { sheet, frame: 2, durationMs: 120, offsetX: 4, slashPulse: 0.5 },
        { sheet, frame: 3, durationMs: 170, offsetX: 14, slashPulse: 1 },
        { sheet, frame: 5, durationMs: 140, offsetX: 6 },
      ];
    case 'static_fullbody':
    default:
      return [{ sheet, frame: 0, durationMs: 1000 }];
  }
}

const PaintedCosmeticAuraSvg: React.FC<{
  auraStyle: CosmeticAuraStyle;
  prim: string;
  acc: string;
  animate: boolean;
}> = ({ auraStyle, prim, acc, animate }) => {
  if (auraStyle === 'tidak_ada') return null;
  const animCls = animate ? 'anim-chakra-glow' : undefined;

  return (
    <g className={animCls} style={{ pointerEvents: 'none' }}>
      {auraStyle === 'bayangan' && (
        <g opacity="0.74">
          <path d="M52 214 C40 172, 52 126, 74 96 C62 132, 62 174, 72 212 Z" fill={prim} opacity="0.48" />
          <path d="M156 214 C168 170, 158 124, 136 92 C148 130, 148 172, 138 212 Z" fill={prim} opacity="0.46" />
          <circle cx="58" cy="112" r="2.8" fill={acc} opacity="0.82" />
          <circle cx="152" cy="100" r="2.4" fill={acc} opacity="0.8" />
          <circle cx="72" cy="76" r="2.0" fill={acc} opacity="0.7" />
        </g>
      )}
      {auraStyle === 'angin_halus' && (
        <g fill="none" strokeLinecap="round" opacity="0.78">
          <path d="M46 190 C36 140, 62 90, 108 62 C78 96, 62 142, 70 186" stroke={prim} strokeWidth="2.5" />
          <path d="M162 194 C172 146, 150 96, 114 64" stroke={acc} strokeWidth="2.0" strokeDasharray="16 8" />
          <ellipse cx="105" cy="218" rx="48" ry="8" stroke={acc} strokeWidth="1.5" opacity="0.65" />
        </g>
      )}
      {auraStyle === 'kilat_ronin' && (
        <g fill="none" strokeLinecap="round" strokeLinejoin="round" opacity="0.88">
          <path d="M56 202 L44 166 L62 146 L48 110 L70 82" stroke={acc} strokeWidth="2.4" />
          <path d="M152 198 L166 158 L146 140 L162 102 L140 76" stroke={prim} strokeWidth="2.2" />
          <path d="M74 64 L98 52 L94 64 L126 48" stroke={acc} strokeWidth="1.8" />
        </g>
      )}
      {auraStyle === 'bara_merah' && (
        <g opacity="0.76">
          <path d="M62 214 C46 178, 58 136, 76 110 C70 144, 78 170, 84 202 Z" fill={prim} opacity="0.55" />
          <path d="M148 214 C164 174, 152 132, 134 104 C140 138, 132 168, 126 202 Z" fill={acc} opacity="0.52" />
          <circle cx="56" cy="96" r="2.6" fill={acc} />
          <circle cx="152" cy="88" r="2.3" fill={acc} />
          <circle cx="104" cy="52" r="2.1" fill={prim} />
        </g>
      )}
      {auraStyle === 'daun_rimba' && (
        <g opacity="0.82">
          <path d="M50 184 C44 134, 74 92, 114 70" fill="none" stroke={prim} strokeWidth="1.8" strokeDasharray="10 8" />
          <path d="M56 146 Q62 138 68 144 Q62 150 56 146 Z" fill={acc} />
          <path d="M148 122 Q156 114 161 121 Q154 127 148 122 Z" fill={acc} />
          <path d="M76 84 Q83 77 89 83 Q82 88 76 84 Z" fill={prim} />
          <path d="M138 176 Q145 169 150 175 Q143 181 138 176 Z" fill={acc} />
        </g>
      )}
      {auraStyle === 'api_naga' && (
        <g opacity="0.82">
          <path d="M52 218 C34 170, 50 116, 86 78 C70 120, 74 166, 86 212 Z" fill={prim} opacity="0.52" />
          <path d="M158 218 C176 168, 160 114, 124 74 C140 118, 136 164, 124 212 Z" fill={prim} opacity="0.5" />
          <path d="M66 214 C56 176, 68 134, 92 104 C84 138, 86 172, 92 210 Z" fill={acc} opacity="0.46" />
          <path d="M144 214 C154 174, 142 132, 118 100 C126 136, 124 170, 118 210 Z" fill={acc} opacity="0.44" />
        </g>
      )}
      {auraStyle === 'kabut_hantu' && (
        <g opacity="0.78">
          <ellipse cx="105" cy="138" rx="54" ry="74" fill="none" stroke={prim} strokeWidth="2.0" strokeDasharray="14 10" opacity="0.62" />
          <circle cx="56" cy="120" r="5.5" fill={prim} opacity="0.45" />
          <circle cx="56" cy="120" r="2.6" fill={acc} />
          <circle cx="154" cy="108" r="5" fill={prim} opacity="0.45" />
          <circle cx="154" cy="108" r="2.4" fill={acc} />
          <circle cx="146" cy="176" r="4.5" fill={prim} opacity="0.42" />
          <circle cx="146" cy="176" r="2.0" fill={acc} />
        </g>
      )}
      {auraStyle === 'segel_kuno' && (
        <g fill="none" opacity="0.76">
          <circle cx="105" cy="118" r="50" stroke={prim} strokeWidth="2.0" strokeDasharray="12 5" />
          <circle cx="105" cy="118" r="42" stroke={acc} strokeWidth="1.2" opacity="0.82" />
          <polygon points="105,68 148,143 62,143" stroke={acc} strokeWidth="1.1" opacity="0.52" />
          <polygon points="105,168 148,93 62,93" stroke={prim} strokeWidth="1.1" opacity="0.52" />
        </g>
      )}
    </g>
  );
};

export const PaintedAnimeSprite: React.FC<PaintedAnimeSpriteProps> = ({
  archetype,
  animState = 'idle',
  facing = 'right',
  size = 152,
  portraitOnly = false,
  staticPreview = false,
  playbackRate = 1,
  outfitPrimary,
  outfitAccent,
  hairColor,
  element,
  bloodlineColor,
  weaponStyle = 'katana',
  weaponAuraColor,
  outfitAuraColor,
  backAuraColor,
  cosmeticAura = 'tidak_ada',
  cosmeticAuraPrimary,
  cosmeticAuraAccent,
  materialFinish = 'fabric',
  reincarnationCount = 0,
  hitFlash = false,
  silhouetteMode = false,
  lowHp = false,
  chakraRatio,
  comboCount = 0,
  onLoadFailed,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!prewarmedOnce) {
      prewarmedOnce = true;
      prewarmPaintedSheets();
    }
  }, []);

  const requiredSheets = useMemo<PaintedSheetId[]>(() => {
    if (archetype === 'player_male') return ['male_move', 'male_attack'];
    if (archetype === 'player_female') return ['female_move', 'female_attack'];
    if (archetype === 'enemy_shinobi') return ['enemy_shinobi'];
    return ['enemy_kunoichi'];
  }, [archetype]);

  const [sheets, setSheets] = useState<Partial<Record<PaintedSheetId, ProcessedSpriteSheet>>>(() => {
    const initial: Partial<Record<PaintedSheetId, ProcessedSpriteSheet>> = {};
    for (const id of requiredSheets) {
      const cached = getCachedProcessedSheet(id);
      if (cached) initial[id] = cached;
    }
    return initial;
  });

  useEffect(() => {
    let active = true;
    let anyFailed = false;
    Promise.all(
      requiredSheets.map(async (id) => {
        const res = await loadProcessedSpriteSheet(id);
        if (!res) anyFailed = true;
        return [id, res] as const;
      })
    ).then((entries) => {
      if (!active) return;
      const next: Partial<Record<PaintedSheetId, ProcessedSpriteSheet>> = {};
      let loadedCount = 0;
      for (const [id, res] of entries) {
        if (res) {
          next[id] = res;
          loadedCount++;
        }
      }
      if (loadedCount === 0 && anyFailed) {
        onLoadFailed?.();
        return;
      }
      setSheets((prev) => ({ ...prev, ...next }));
    });
    return () => {
      active = false;
    };
  }, [requiredSheets, onLoadFailed]);

  const sequence = useMemo(
    () => getSequenceForState(archetype, animState),
    [archetype, animState]
  );

  const [stepIndex, setStepIndex] = useState(0);
  const [breathPhase, setBreathPhase] = useState(0);

  useEffect(() => {
    setStepIndex(0);
  }, [animState, archetype]);

  useEffect(() => {
    if (staticPreview || portraitOnly || sequence.length <= 1) return;

    let rafId = 0;
    let lastTime = performance.now();
    let elapsedInStep = 0;
    let currentIdx = 0;
    let totalTime = 0;
    let lastBreathTick = 0;
    const rate = Math.max(0.25, playbackRate);

    const tick = (now: number) => {
      const dt = Math.min(80, Math.max(0, now - lastTime)) * rate;
      lastTime = now;
      elapsedInStep += dt;
      totalTime += dt;

      const step = sequence[currentIdx] ?? sequence[0];
      if (elapsedInStep >= step.durationMs) {
        elapsedInStep -= step.durationMs;
        if (animState === 'dead') {
          currentIdx = sequence.length - 1;
        } else {
          currentIdx = (currentIdx + 1) % sequence.length;
        }
        setStepIndex(currentIdx);
      }

      if ((animState === 'idle' || animState === 'stand') && now - lastBreathTick > 55) {
        lastBreathTick = now;
        setBreathPhase(Math.sin(totalTime * 0.0032));
      } else if (animState !== 'idle' && animState !== 'stand' && lastBreathTick !== -1) {
        lastBreathTick = -1;
        setBreathPhase(0);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [sequence, animState, staticPreview, portraitOnly, playbackRate]);

  const activeStep = sequence[stepIndex % sequence.length] ?? sequence[0];
  const activeSheet = sheets[activeStep.sheet] ?? sheets[requiredSheets[0]];

  const dyeSpec = useMemo<PaintedDyeSpec>(
    () => ({
      outfitPrimary,
      outfitAccent,
      hairColor,
      weaponAuraColor,
      element,
      materialFinish,
      strength: archetype.startsWith('enemy_') ? 0.78 : 0.68,
    }),
    [
      outfitPrimary,
      outfitAccent,
      hairColor,
      weaponAuraColor,
      element,
      materialFinish,
      archetype,
    ]
  );

  // Generous width (1.16x height) so dynamic katana slash sweeps never clip horizontally
  const widthPx = portraitOnly ? size : Math.round(size * 1.16);
  const heightPx = size;

  const showAfterimage =
    !portraitOnly &&
    !staticPreview &&
    !silhouetteMode &&
    (animState === 'dodge' || animState === 'run' || comboCount >= 3);

  // Render active painted anime sprite frame + optional speed afterimage onto Retina HiDPI canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !activeSheet) return;
    const frameBounds = activeSheet.frames[activeStep.frame] ?? activeSheet.frames[0];
    if (!frameBounds) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const targetW = Math.max(1, Math.round(widthPx * dpr));
    const targetH = Math.max(1, Math.round(heightPx * dpr));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, targetW, targetH);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const tinted = getTintedFrameCanvas(activeSheet, activeStep.frame, dyeSpec);

    if (portraitOnly) {
      const cropH = Math.round(frameBounds.contentH * 0.39);
      const cropW = cropH;
      const sx = Math.max(
        frameBounds.cellX,
        Math.min(
          frameBounds.cellX + frameBounds.cellW - cropW,
          Math.round(frameBounds.headCenterX - cropW * 0.5)
        )
      );
      const sy = Math.max(frameBounds.cellY, frameBounds.minY - Math.round(cropH * 0.08));

      ctx.save();
      if (facing === 'left') {
        ctx.translate(targetW, 0);
        ctx.scale(-1, 1);
      }

      if (tinted) {
        const localSx = Math.max(0, sx - frameBounds.minX);
        const localSy = Math.max(0, sy - frameBounds.minY);
        const drawW = Math.min(tinted.width - localSx, cropW);
        const drawH = Math.min(tinted.height - localSy, cropH);
        ctx.drawImage(tinted, localSx, localSy, drawW, drawH, 0, 0, targetW, targetH);
      } else {
        ctx.drawImage(activeSheet.canvas, sx, sy, cropW, cropH, 0, 0, targetW, targetH);
      }
      ctx.restore();
      return;
    }

    const baseScale = (targetH * 0.85) / Math.max(1, activeSheet.referenceBodyH);
    const drawW = frameBounds.contentW * baseScale;
    const drawH = frameBounds.contentH * baseScale;
    const maxAllowedW = targetW * 0.96;
    const maxAllowedH = targetH * 0.93;
    const clampFactor = Math.min(
      1,
      maxAllowedW / Math.max(1, drawW),
      maxAllowedH / Math.max(1, drawH)
    );
    const finalScale = baseScale * clampFactor;

    const finalW = frameBounds.contentW * finalScale;
    const finalH = frameBounds.contentH * finalScale;

    const relAnchorX = (frameBounds.anchorX - frameBounds.minX) * finalScale;
    const destFootY = targetH * 0.935 + (activeStep.offsetY ?? 0) * dpr;
    const destCenterX = targetW * 0.5 + (activeStep.offsetX ?? 0) * dpr;

    const sx = (activeStep.scaleX ?? 1) * (1 - breathPhase * 0.004);
    const sy = (activeStep.scaleY ?? 1) * (1 + breathPhase * 0.011);
    const tiltRad = ((activeStep.tiltDeg ?? 0) * Math.PI) / 180;

    const drawFrameAt = (shiftX: number, alpha: number) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      if (facing === 'left') {
        ctx.translate(targetW, 0);
        ctx.scale(-1, 1);
      }
      ctx.translate(destCenterX + shiftX * dpr, destFootY);
      if (tiltRad !== 0) ctx.rotate(tiltRad);
      ctx.scale(sx, sy);

      const drawX = -relAnchorX;
      const drawY = -finalH;

      if (tinted) {
        ctx.drawImage(tinted, 0, 0, tinted.width, tinted.height, drawX, drawY, finalW, finalH);
      } else {
        ctx.drawImage(
          activeSheet.canvas,
          frameBounds.minX,
          frameBounds.minY,
          frameBounds.contentW,
          frameBounds.contentH,
          drawX,
          drawY,
          finalW,
          finalH
        );
      }
      ctx.restore();
    };

    // High-speed kinetic afterimage ghosts behind character
    if (showAfterimage) {
      drawFrameAt(-16, animState === 'dodge' ? 0.22 : 0.14);
      drawFrameAt(-8, animState === 'dodge' ? 0.36 : 0.24);
    }

    drawFrameAt(0, 1);
  }, [
    activeSheet,
    activeStep,
    dyeSpec,
    widthPx,
    heightPx,
    portraitOnly,
    facing,
    breathPhase,
    showAfterimage,
    animState,
  ]);

  const accentGlowColor =
    weaponAuraColor ??
    outfitAuraColor ??
    backAuraColor ??
    (element ? ELEMENT_SLASH_HEX[element] : '#38BDF8');

  const reincAura = reincarnationCount > 0 ? getReincarnationAura(reincarnationCount) : null;
  const finishFilter = !silhouetteMode
    ? getMaterialFinishFilterStyle(materialFinish, accentGlowColor)?.filter
    : undefined;

  const combinedFilter = silhouetteMode
    ? 'brightness(0) contrast(1.4)'
    : hitFlash
    ? 'brightness(2.8) saturate(0.2) drop-shadow(0 0 8px rgba(255,255,255,0.9))'
    : [
        finishFilter,
        animState === 'dead' ? 'grayscale(0.65) brightness(0.68)' : '',
        (chakraRatio ?? 0) > 0.78 && animState !== 'dead'
          ? `drop-shadow(0 0 6px ${accentGlowColor})`
          : '',
      ]
        .filter(Boolean)
        .join(' ') || undefined;

  const showSlashOverlay =
    !portraitOnly &&
    !silhouetteMode &&
    (activeStep.slashPulse ?? 0) > 0.3 &&
    (animState === 'attack' || animState === 'cast');

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${className}`}
      style={{
        width: widthPx,
        height: heightPx,
        overflow: portraitOnly ? 'hidden' : 'visible',
      }}
    >
      {/* LAYER 1: Back Aura, Ground Contact Shadow, Bloodline, Reincarnation Ring & Cosmetic Aura */}
      {!portraitOnly && (
        <svg
          viewBox="0 0 210 245"
          width={widthPx}
          height={heightPx}
          className="pointer-events-none absolute inset-0 overflow-visible"
          style={{
            transform: facing === 'left' ? 'scaleX(-1)' : undefined,
          }}
        >
          {/* Ground Shadow */}
          <ellipse
            cx="105"
            cy="228"
            rx={animState === 'dead' ? 58 : 48}
            ry={animState === 'dead' ? 9 : 11}
            fill="rgba(8, 12, 24, 0.42)"
          />

          {/* Bloodline Ground Seal */}
          {bloodlineColor && animState !== 'dead' && !silhouetteMode && (
            <g opacity="0.72">
              <ellipse
                cx="105"
                cy="228"
                rx="54"
                ry="11"
                fill="none"
                stroke={bloodlineColor}
                strokeWidth="2.1"
                strokeDasharray="10 6"
              />
              <ellipse cx="105" cy="228" rx="40" ry="7" fill={bloodlineColor} opacity="0.18" />
            </g>
          )}

          {/* Reincarnation Prestige Aura */}
          {reincAura && animState !== 'dead' && !silhouetteMode && (
            <g className={staticPreview ? undefined : 'anim-chakra-glow'}>
              <radialGradient id={`reinc_p_${uid}`} cx="50%" cy="52%" r="52%">
                <stop offset="0%" stopColor={reincAura.secondary} stopOpacity="0.44" />
                <stop offset="55%" stopColor={reincAura.primary} stopOpacity="0.18" />
                <stop offset="100%" stopColor={reincAura.primary} stopOpacity="0" />
              </radialGradient>
              <ellipse cx="105" cy="132" rx="72" ry="96" fill={`url(#reinc_p_${uid})`} />
              <ellipse
                cx="105"
                cy="228"
                rx="60"
                ry="13"
                fill="none"
                stroke={reincAura.secondary}
                strokeWidth="2.2"
                opacity="0.82"
              />
              {reincAura.tier >= 2 && (
                <circle
                  cx="105"
                  cy="112"
                  r="62"
                  fill="none"
                  stroke={reincAura.primary}
                  strokeWidth="2"
                  strokeDasharray="10 7"
                  opacity="0.68"
                />
              )}
            </g>
          )}

          {/* Back Gear / Outfit Elemental Aura Glow */}
          {(backAuraColor || outfitAuraColor) && animState !== 'dead' && !silhouetteMode && (
            <ellipse
              cx="105"
              cy="128"
              rx="58"
              ry="84"
              fill={backAuraColor ?? outfitAuraColor}
              opacity="0.14"
            />
          )}

          {/* Rumah Modular Cosmetic Aura */}
          {cosmeticAura !== 'tidak_ada' && animState !== 'dead' && !silhouetteMode && (
            <PaintedCosmeticAuraSvg
              auraStyle={cosmeticAura}
              prim={cosmeticAuraPrimary ?? accentGlowColor}
              acc={cosmeticAuraAccent ?? '#F8FAFC'}
              animate={!staticPreview}
            />
          )}
        </svg>
      )}

      {/* LAYER 2: Core Painted 2D Anime Sprite Canvas */}
      <canvas
        ref={canvasRef}
        style={{
          width: widthPx,
          height: heightPx,
          display: 'block',
          position: 'relative',
          zIndex: 2,
          filter: combinedFilter,
          opacity: animState === 'dead' ? 0.78 : activeSheet ? 1 : 0,
          transition: 'opacity 140ms ease-out',
        }}
      />

      {/* LAYER 3: Front Live Weapon Elemental Slash Glow, Chakra Charge & Manga Hit SFX */}
      {!portraitOnly && (
        <svg
          viewBox="0 0 210 245"
          width={widthPx}
          height={heightPx}
          className="pointer-events-none absolute inset-0 z-10 overflow-visible"
          style={{
            transform: facing === 'left' ? 'scaleX(-1)' : undefined,
          }}
        >
          <defs>
            <linearGradient id={`pSlash_${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
              <stop offset="45%" stopColor={accentGlowColor} stopOpacity="0.78" />
              <stop offset="100%" stopColor={accentGlowColor} stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Elemental / Weapon Aura Spark Accents on Attack & Cast */}
          {showSlashOverlay && (
            <g opacity={Math.min(0.92, (activeStep.slashPulse ?? 0.6) * 0.85)}>
              <path
                d={
                  weaponStyle === 'kipas_raksasa' ||
                  weaponStyle === 'sabit_gelap' ||
                  weaponStyle === 'tombak_naga'
                    ? 'M 102 36 Q 194 74 176 178 Q 162 118 112 68 Z'
                    : 'M 114 48 Q 190 88 164 166 Q 156 112 118 72 Z'
                }
                fill={`url(#pSlash_${uid})`}
              />
              <circle cx="170" cy="96" r="3.2" fill="#FFFFFF" />
              <circle cx="182" cy="128" r="2.5" fill={accentGlowColor} />
              <circle cx="156" cy="158" r="2.1" fill="#FFFFFF" />
            </g>
          )}

          {/* Charged Chakra Orbit Sparks */}
          {(chakraRatio ?? 0) > 0.78 && animState !== 'dead' && !silhouetteMode && (
            <g opacity="0.72">
              <circle cx="62" cy="98" r="2.5" fill={accentGlowColor} />
              <circle cx="150" cy="84" r="2.8" fill="#FFFFFF" />
              <circle cx="144" cy="176" r="2.2" fill={accentGlowColor} />
            </g>
          )}

          {/* Low HP Critical Pulse */}
          {lowHp && animState !== 'dead' && !silhouetteMode && (
            <ellipse
              cx="105"
              cy="125"
              rx="60"
              ry="86"
              fill="none"
              stroke="#EF4444"
              strokeWidth="1.6"
              strokeDasharray="6 8"
              opacity="0.38"
            />
          )}

          {/* Manga Impact Burst + Katakana SFX on Hit */}
          {hitFlash && !silhouetteMode && (
            <g transform="translate(86, 18) rotate(-10)">
              <polygon
                points="18,38 26,26 32,37 44,30 37,43 48,49 34,51 36,64 25,53 14,60 20,47 8,42"
                fill="#FFFFFF"
                stroke="#18121E"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <text
                x="4"
                y="26"
                fontSize="25"
                fontWeight="900"
                fontStyle="italic"
                fill="#EF4444"
                stroke="#FFFFFF"
                strokeWidth="4"
                paintOrder="stroke"
                style={{ letterSpacing: '-2px' }}
              >
                ガッ
              </text>
              <text
                x="4"
                y="26"
                fontSize="25"
                fontWeight="900"
                fontStyle="italic"
                fill="#EF4444"
                stroke="#18121E"
                strokeWidth="1.5"
                paintOrder="stroke"
                style={{ letterSpacing: '-2px' }}
              >
                ガッ
              </text>
            </g>
          )}
        </svg>
      )}
    </div>
  );
};
