import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { Container, Graphics } from 'pixi.js';
import type { ElementType, JutsuCategory } from '../../game/types';
import { useVfx } from '../vfx/VfxContext';
import { createManagedPixiApp, PIXI_ELEMENT_PALETTES } from './pixiThemes';

export interface PixiBattleStageHandle {
  emitSlashTrail: (opts: {
    fromSide: 'pemain' | 'musuh';
    element: ElementType;
    isCrit?: boolean;
  }) => void;
  emitElementalBurst: (opts: {
    fromSide: 'pemain' | 'musuh';
    category: JutsuCategory;
    element?: ElementType;
    isAoe?: boolean;
    isCrit?: boolean;
  }) => void;
  emitHealAura: (opts: { side: 'pemain' | 'musuh' }) => void;
  emitChargeAura: (opts: { side: 'pemain' | 'musuh'; element: ElementType }) => void;
  emitDodgeBurst: (opts: { side: 'pemain' | 'musuh' }) => void;
  emitNinjaDashDust: (opts: { fromSide: 'pemain' | 'musuh'; element: ElementType }) => void;
}

interface ActiveParticle {
  gfx: Graphics;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  drag: number;
  age: number;
  life: number;
  startScale: number;
  endScale: number;
  rotSpeed: number;
}

interface ActiveRing {
  gfx: Graphics;
  x: number;
  y: number;
  age: number;
  life: number;
  maxRadius: number;
  color: number;
  coreColor: number;
  thickness: number;
}

interface ActiveSlashArc {
  gfx: Graphics;
  age: number;
  life: number;
  cx: number;
  cy: number;
  radius: number;
  startAngle: number;
  endAngle: number;
  dir: number;
  primary: number;
  glow: number;
  thickness: number;
}

interface ActiveLightning {
  gfx: Graphics;
  age: number;
  life: number;
  points: { x: number; y: number }[];
  branches: { x: number; y: number }[][];
  primary: number;
  glow: number;
}

interface AmbientMote {
  gfx: Graphics;
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
}

export interface PixiBattleStageCanvasProps {
  accentElement?: ElementType;
  className?: string;
}

/**
 * PixiJS v8 WebGL 2D Battle VFX Stage Engine.
 * Renders 60fps GPU additive elemental particles, glowing tapered blade/elemental
 * slash trails with incandescent white cores, procedural multi-branch lightning,
 * kinetic shockwave rings, and full-stage impact flashes.
 */
export const PixiBattleStageCanvas = forwardRef<
  PixiBattleStageHandle,
  PixiBattleStageCanvasProps
>(({ accentElement = 'angin', className = '' }, ref) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { effectiveQuality, prefersReducedMotion } = useVfx();

  // Internal imperative dispatch bridge into the live PixiJS ticker loop
  const engineRef = useRef<{
    emitSlashTrail: PixiBattleStageHandle['emitSlashTrail'];
    emitElementalBurst: PixiBattleStageHandle['emitElementalBurst'];
    emitHealAura: PixiBattleStageHandle['emitHealAura'];
    emitChargeAura: PixiBattleStageHandle['emitChargeAura'];
    emitDodgeBurst: PixiBattleStageHandle['emitDodgeBurst'];
    emitNinjaDashDust: PixiBattleStageHandle['emitNinjaDashDust'];
  } | null>(null);

  useImperativeHandle(
    ref,
    () => ({
      emitSlashTrail: (opts) => engineRef.current?.emitSlashTrail(opts),
      emitElementalBurst: (opts) => engineRef.current?.emitElementalBurst(opts),
      emitHealAura: (opts) => engineRef.current?.emitHealAura(opts),
      emitChargeAura: (opts) => engineRef.current?.emitChargeAura(opts),
      emitDodgeBurst: (opts) => engineRef.current?.emitDodgeBurst(opts),
      emitNinjaDashDust: (opts) => engineRef.current?.emitNinjaDashDust(opts),
    }),
    []
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el || effectiveQuality === 'nonaktif' || prefersReducedMotion) {
      engineRef.current = null;
      return;
    }

    const density = effectiveQuality === 'ringan' ? 0.5 : 1;
    const basePal = PIXI_ELEMENT_PALETTES[accentElement];

    return createManagedPixiApp(el, (app) => {
      const ambientLayer = new Container();
      const ringLayer = new Container();
      const trailLayer = new Container();
      const particleLayer = new Container();
      const flashLayer = new Container();

      app.stage.addChild(ambientLayer, ringLayer, trailLayer, particleLayer, flashLayer);

      const flashOverlay = new Graphics();
      flashOverlay.blendMode = 'add';
      flashLayer.addChild(flashOverlay);

      let flashAlpha = 0;
      let flashColor = 0xffffff;

      const particles: ActiveParticle[] = [];
      const rings: ActiveRing[] = [];
      const slashes: ActiveSlashArc[] = [];
      const lightnings: ActiveLightning[] = [];
      const ambients: AmbientMote[] = [];

      const getW = () => Math.max(200, app.renderer.width);
      const getH = () => Math.max(160, app.renderer.height);

      // Subtle arena ambient chakra motes
      const ambCount = Math.max(8, Math.round(18 * density));
      for (let i = 0; i < ambCount; i++) {
        const g = new Graphics();
        const r = 1.6 + Math.random() * 2.4;
        g.circle(0, 0, r * 2.2).fill({ color: basePal.primary, alpha: 0.14 });
        g.circle(0, 0, r * 0.85).fill({ color: basePal.glow, alpha: 0.65 });
        g.blendMode = 'add';
        g.x = Math.random() * getW();
        g.y = Math.random() * getH();
        ambientLayer.addChild(g);
        ambients.push({
          gfx: g,
          x: g.x,
          y: g.y,
          vx: (Math.random() - 0.5) * 0.4,
          vy: -(0.2 + Math.random() * 0.45),
          phase: Math.random() * Math.PI * 2,
        });
      }

      const sidePos = (side: 'pemain' | 'musuh') => {
        const w = getW();
        const h = getH();
        return {
          x: side === 'pemain' ? w * 0.24 : w * 0.76,
          y: h * 0.56,
        };
      };

      const spawnParticle = (cfg: {
        x: number;
        y: number;
        vx: number;
        vy: number;
        color: number;
        coreColor?: number;
        radius: number;
        life: number;
        gravity?: number;
        drag?: number;
        shape?: 'orb' | 'spark' | 'shard' | 'petal';
      }) => {
        const g = new Graphics();
        const r = cfg.radius;
        if (cfg.shape === 'spark') {
          g.moveTo(-r * 2.4, 0)
            .lineTo(0, -r * 0.65)
            .lineTo(r * 2.6, 0)
            .lineTo(0, r * 0.65)
            .closePath()
            .fill({ color: cfg.color, alpha: 0.85 });
          g.moveTo(-r * 1.4, 0)
            .lineTo(0, -r * 0.3)
            .lineTo(r * 1.6, 0)
            .lineTo(0, r * 0.3)
            .closePath()
            .fill({ color: cfg.coreColor ?? 0xffffff, alpha: 0.96 });
        } else if (cfg.shape === 'shard') {
          g.poly([0, -r * 1.7, r * 1.1, 0, 0, r * 1.5, -r * 0.9, 0.2])
            .fill({ color: cfg.color, alpha: 0.92 })
            .stroke({ width: 1.2, color: cfg.coreColor ?? 0xffffff, alpha: 0.7 });
        } else {
          g.circle(0, 0, r * 2.3).fill({ color: cfg.color, alpha: 0.22 });
          g.circle(0, 0, r * 1.15).fill({ color: cfg.color, alpha: 0.65 });
          g.circle(0, 0, r * 0.55).fill({ color: cfg.coreColor ?? 0xffffff, alpha: 0.98 });
        }
        g.blendMode = 'add';
        g.x = cfg.x;
        g.y = cfg.y;
        g.rotation = Math.atan2(cfg.vy, cfg.vx);
        particleLayer.addChild(g);
        particles.push({
          gfx: g,
          x: cfg.x,
          y: cfg.y,
          vx: cfg.vx,
          vy: cfg.vy,
          gravity: cfg.gravity ?? 0.06,
          drag: cfg.drag ?? 0.965,
          age: 0,
          life: cfg.life,
          startScale: 1,
          endScale: 0.15,
          rotSpeed: cfg.shape === 'shard' ? (Math.random() - 0.5) * 0.24 : 0,
        });
      };

      const spawnRing = (x: number, y: number, maxRadius: number, color: number, coreColor: number, life = 24, thickness = 7) => {
        const g = new Graphics();
        g.blendMode = 'add';
        ringLayer.addChild(g);
        rings.push({
          gfx: g,
          x,
          y,
          age: 0,
          life,
          maxRadius,
          color,
          coreColor,
          thickness,
        });
      };

      const spawnSlash = (
        cx: number,
        cy: number,
        dir: number,
        primary: number,
        glow: number,
        radius: number,
        thickness = 18
      ) => {
        const g = new Graphics();
        g.blendMode = 'add';
        trailLayer.addChild(g);
        const startAngle = dir > 0 ? -Math.PI * 0.68 : Math.PI * 1.68;
        const endAngle = dir > 0 ? Math.PI * 0.42 : Math.PI * 0.58;
        slashes.push({
          gfx: g,
          age: 0,
          life: 20,
          cx,
          cy,
          radius,
          startAngle,
          endAngle,
          dir,
          primary,
          glow,
          thickness,
        });
      };

      const spawnLightning = (
        x1: number,
        y1: number,
        x2: number,
        y2: number,
        primary: number,
        glow: number
      ) => {
        const segments = 10;
        const pts: { x: number; y: number }[] = [];
        for (let i = 0; i <= segments; i++) {
          const frac = i / segments;
          const jitter = i === 0 || i === segments ? 0 : (Math.random() - 0.5) * 46;
          pts.push({
            x: x1 + (x2 - x1) * frac + (Math.random() - 0.5) * 14,
            y: y1 + (y2 - y1) * frac + jitter,
          });
        }
        const branches: { x: number; y: number }[][] = [];
        for (let b = 2; b < segments - 1; b += 3) {
          const origin = pts[b];
          const branch: { x: number; y: number }[] = [origin];
          let bx = origin.x;
          let by = origin.y;
          for (let s = 0; s < 3; s++) {
            bx += (Math.random() - 0.5) * 44 + (x2 > x1 ? 18 : -18);
            by += (Math.random() - 0.5) * 46;
            branch.push({ x: bx, y: by });
          }
          branches.push(branch);
        }

        const g = new Graphics();
        g.blendMode = 'add';
        trailLayer.addChild(g);
        lightnings.push({
          gfx: g,
          age: 0,
          life: 18,
          points: pts,
          branches,
          primary,
          glow,
        });
      };

      const triggerFlash = (color: number, alpha: number) => {
        flashColor = color;
        flashAlpha = Math.max(flashAlpha, alpha);
      };

      engineRef.current = {
        emitSlashTrail: ({ fromSide, element, isCrit }) => {
          const pal = PIXI_ELEMENT_PALETTES[element];
          const targetSide = fromSide === 'pemain' ? 'musuh' : 'pemain';
          const target = sidePos(targetSide);
          const dir = fromSide === 'pemain' ? 1 : -1;

          spawnSlash(
            target.x - dir * 18,
            target.y - 10,
            dir,
            pal.primary,
            pal.glow,
            isCrit ? 116 : 86,
            isCrit ? 24 : 16
          );
          if (isCrit) {
            spawnSlash(
              target.x + dir * 10,
              target.y - 24,
              -dir,
              pal.glow,
              pal.core,
              96,
              15
            );
            triggerFlash(pal.glow, 0.38);
          } else {
            triggerFlash(pal.primary, 0.14);
          }

          spawnRing(
            target.x,
            target.y - 8,
            isCrit ? 128 : 82,
            pal.primary,
            pal.core,
            20,
            isCrit ? 9 : 6
          );

          const count = Math.round((isCrit ? 34 : 18) * density);
          for (let i = 0; i < count; i++) {
            const ang = (Math.random() - 0.5) * Math.PI * 1.4 + (dir > 0 ? 0 : Math.PI);
            const spd = (isCrit ? 6 : 4) + Math.random() * 9;
            spawnParticle({
              x: target.x + (Math.random() - 0.5) * 28,
              y: target.y - 10 + (Math.random() - 0.5) * 32,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd - 1.5,
              color: i % 3 === 0 ? pal.glow : pal.primary,
              coreColor: pal.core,
              radius: 2.5 + Math.random() * 3.8,
              life: 18 + Math.random() * 18,
              gravity: 0.12,
              shape: i % 2 === 0 ? 'spark' : 'orb',
            });
          }
        },

        emitElementalBurst: ({ fromSide, category, element, isAoe, isCrit }) => {
          const palKey =
            category === 'taijutsu' && element
              ? 'taijutsu'
              : PIXI_ELEMENT_PALETTES[category]
              ? category
              : element ?? 'api';
          const pal = PIXI_ELEMENT_PALETTES[palKey];
          const caster = sidePos(fromSide);
          const targetSide = fromSide === 'pemain' ? 'musuh' : 'pemain';
          const target = sidePos(targetSide);
          const dir = fromSide === 'pemain' ? 1 : -1;

          triggerFlash(pal.primary, isCrit ? 0.42 : 0.24);

          if (category === 'petir') {
            // 3 Jagged Recursive Branching Bolts + Ground Shock Ring
            spawnLightning(caster.x, caster.y - 24, target.x, target.y - 18, pal.secondary, pal.glow);
            spawnLightning(target.x - 18, 10, target.x, target.y + 16, pal.primary, pal.core);
            spawnLightning(target.x + 28, 16, target.x + 8, target.y + 18, pal.secondary, pal.core);
            if (isAoe || isCrit) {
              spawnLightning(target.x - 52, 20, target.x + 42, target.y + 22, pal.secondary, pal.core);
            }
          } else if (category === 'api') {
            // 3-Layer Cel Fireball Impact + Ground Scorch Ring
            spawnRing(target.x, target.y + 34, isAoe ? 155 : 112, 0xdc2626, 0xfef08a, 30, 10);
            spawnRing(target.x, target.y - 8, isAoe ? 132 : 94, 0xf97316, 0xffffff, 22, 12);
            spawnSlash(target.x - dir * 18, target.y - 10, dir, 0xea580c, 0xfde047, isAoe ? 142 : 108, 26);
          } else if (category === 'angin') {
            // 3 Emerald Wind Crescents + Multi-Ring Ribbon Vortex
            spawnSlash(target.x - dir * 28, target.y - 22, dir, 0x059669, 0x6ee7b7, 118, 18);
            spawnSlash(target.x - dir * 8, target.y - 6, dir, 0x10b981, 0xd1fae5, 134, 14);
            spawnSlash(target.x + dir * 14, target.y + 8, -dir, 0x34d399, 0xffffff, 102, 14);
            for (let r = 0; r < 4; r++) {
              spawnRing(target.x, target.y + 14 - r * 14, 58 + r * 24, 0x10b981, 0xd1fae5, 20 + r * 3, 5);
            }
          } else if (category === 'air') {
            // 3-Layer Crashing Tidal Wave + Foam Spray
            spawnSlash(target.x - dir * 32, target.y + 6, dir, 0x0284c7, 0x38bdf8, 144, 28);
            spawnSlash(target.x - dir * 10, target.y - 8, dir, 0x38bdf8, 0xe0f2fe, 124, 20);
            spawnSlash(target.x + dir * 12, target.y - 16, dir, 0x7dd3fc, 0xffffff, 98, 14);
          } else if (category === 'tanah') {
            // Basalt Rock Spire Eruption + Ground Fissure Shockwaves
            spawnRing(target.x, target.y + 32, isAoe ? 168 : 126, 0x92400e, 0xfde68a, 28, 11);
            for (let sp = -1; sp <= 1; sp++) {
              spawnParticle({
                x: target.x + sp * 34,
                y: target.y + 38,
                vx: sp * 1.4,
                vy: -(7.5 + Math.abs(sp) * 1.2),
                color: 0x78350f,
                coreColor: 0xf59e0b,
                radius: 13 - Math.abs(sp) * 2.5,
                life: 26,
                gravity: 0.34,
                drag: 0.96,
                shape: 'shard',
              });
            }
          } else {
            // Sweeping glowing elemental arc trail across target zone
            spawnSlash(
              target.x - dir * 24,
              target.y - 14,
              dir,
              pal.primary,
              pal.glow,
              isAoe ? 148 : 112,
              isCrit ? 28 : 22
            );
            spawnSlash(
              target.x + dir * 16,
              target.y - 6,
              -dir,
              pal.secondary,
              pal.core,
              isAoe ? 122 : 92,
              16
            );
          }

          // Double shockwave rings
          spawnRing(target.x, target.y - 10, isAoe ? 170 : 124, pal.primary, pal.core, 26, 9);
          spawnRing(target.x, target.y - 10, isAoe ? 116 : 82, pal.glow, pal.core, 18, 5);

          // Projectile stream from caster -> target
          const streamCount = Math.round(14 * density);
          for (let i = 0; i < streamCount; i++) {
            const frac = i / Math.max(1, streamCount);
            const sx = caster.x + (target.x - caster.x) * frac + (Math.random() - 0.5) * 26;
            const sy =
              caster.y -
              14 +
              (target.y - caster.y) * frac +
              Math.sin(frac * Math.PI) * -36 +
              (Math.random() - 0.5) * 22;
            spawnParticle({
              x: sx,
              y: sy,
              vx: dir * (3 + Math.random() * 5),
              vy: (Math.random() - 0.5) * 3,
              color: i % 2 === 0 ? pal.primary : pal.glow,
              coreColor: pal.core,
              radius: 3 + Math.random() * 4.5,
              life: 16 + Math.random() * 14,
              gravity: category === 'api' ? -0.14 : 0.04,
              shape: category === 'tanah' ? 'shard' : 'spark',
            });
          }

          // Radial explosive burst at target
          const burstCount = Math.round((isCrit || isAoe ? 44 : 28) * density);
          for (let i = 0; i < burstCount; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 2.5 + Math.random() * (isCrit ? 11 : 8);
            const shape =
              category === 'tanah'
                ? 'shard'
                : category === 'angin' || category === 'petir' || category === 'bloodline'
                ? 'spark'
                : 'orb';
            spawnParticle({
              x: target.x + (Math.random() - 0.5) * (isAoe ? 90 : 34),
              y: target.y - 14 + (Math.random() - 0.5) * 44,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd - (category === 'api' ? 2.4 : 0.8),
              color: i % 3 === 0 ? pal.secondary : i % 2 === 0 ? pal.primary : pal.glow,
              coreColor: pal.core,
              radius: 2.8 + Math.random() * 5,
              life: 22 + Math.random() * 22,
              gravity: category === 'api' ? -0.12 : category === 'tanah' ? 0.22 : 0.06,
              shape,
            });
          }
        },

        emitHealAura: ({ side }) => {
          const pal = PIXI_ELEMENT_PALETTES.heal;
          const pos = sidePos(side);
          spawnRing(pos.x, pos.y + 18, 96, pal.primary, pal.core, 28, 6);
          const count = Math.round(24 * density);
          for (let i = 0; i < count; i++) {
            spawnParticle({
              x: pos.x + (Math.random() - 0.5) * 90,
              y: pos.y + 24 + (Math.random() - 0.5) * 26,
              vx: (Math.random() - 0.5) * 1.4,
              vy: -(2.2 + Math.random() * 4.2),
              color: i % 2 === 0 ? pal.primary : pal.glow,
              coreColor: pal.core,
              radius: 2.5 + Math.random() * 3.5,
              life: 26 + Math.random() * 22,
              gravity: -0.05,
              drag: 0.985,
              shape: 'orb',
            });
          }
        },

        emitChargeAura: ({ side, element }) => {
          const pal = PIXI_ELEMENT_PALETTES[element];
          const pos = sidePos(side);
          // Rising Chakra Pillar + Ground Seal Rings
          spawnRing(pos.x, pos.y + 26, 112, 0x38bdf8, 0xffffff, 28, 7);
          spawnRing(pos.x, pos.y + 10, 88, pal.primary, pal.core, 22, 5);
          const count = Math.round(28 * density);
          for (let i = 0; i < count; i++) {
            const offsetX = (Math.random() - 0.5) * 78;
            spawnParticle({
              x: pos.x + offsetX,
              y: pos.y + 38 + (Math.random() - 0.5) * 16,
              vx: -offsetX * 0.02,
              vy: -(4.2 + Math.random() * 5.2),
              color: i % 2 === 0 ? 0x38bdf8 : pal.glow,
              coreColor: 0xffffff,
              radius: 2.4 + Math.random() * 3.6,
              life: 22 + Math.random() * 14,
              gravity: -0.08,
              drag: 0.97,
              shape: 'spark',
            });
          }
        },

        emitDodgeBurst: ({ side }) => {
          const pal = PIXI_ELEMENT_PALETTES.angin;
          const pos = sidePos(side);
          const count = Math.round(14 * density);
          for (let i = 0; i < count; i++) {
            spawnParticle({
              x: pos.x + (Math.random() - 0.5) * 44,
              y: pos.y + (Math.random() - 0.5) * 56,
              vx: (side === 'pemain' ? -1 : 1) * (3 + Math.random() * 5),
              vy: (Math.random() - 0.5) * 2,
              color: pal.glow,
              coreColor: pal.core,
              radius: 2.2 + Math.random() * 2.8,
              life: 16 + Math.random() * 12,
              gravity: 0,
              drag: 0.94,
              shape: 'spark',
            });
          }
        },

        emitNinjaDashDust: ({ fromSide, element }) => {
          const pal = PIXI_ELEMENT_PALETTES[element];
          const origin = sidePos(fromSide);
          const dir = fromSide === 'pemain' ? 1 : -1;
          const w = getW();

          // Kickoff ring + horizontal Naruto Ninja Run wind-streaks & ground dust
          spawnRing(origin.x, origin.y + 34, 62, pal.glow, 0xffffff, 16, 4);
          const streakCount = Math.round(18 * density);
          for (let i = 0; i < streakCount; i++) {
            const frac = i / Math.max(1, streakCount);
            spawnParticle({
              x: origin.x + dir * frac * (w * 0.34) + (Math.random() - 0.5) * 24,
              y: origin.y + 18 + (Math.random() - 0.5) * 34,
              vx: -dir * (4.5 + Math.random() * 6.5),
              vy: -(0.3 + Math.random() * 1.4),
              color: i % 3 === 0 ? pal.glow : 0xe2e8f0,
              coreColor: 0xffffff,
              radius: 2.2 + Math.random() * 3.0,
              life: 14 + Math.random() * 10,
              gravity: -0.02,
              drag: 0.93,
              shape: 'spark',
            });
          }
        },
      };

      let elapsed = 0;
      const tick = (ticker: { deltaTime: number }) => {
        const dt = Math.min(2.5, ticker.deltaTime || 1);
        elapsed += dt;
        const w = getW();
        const h = getH();

        // 1. Ambient arena motes
        for (const m of ambients) {
          m.phase += 0.035 * dt;
          m.x += (m.vx + Math.sin(m.phase) * 0.25) * dt;
          m.y += m.vy * dt;
          if (m.y < -12) {
            m.y = h + 10;
            m.x = Math.random() * w;
          }
          if (m.x < -12) m.x = w + 10;
          if (m.x > w + 12) m.x = -10;
          m.gfx.x = m.x;
          m.gfx.y = m.y;
          m.gfx.alpha = 0.28 + 0.35 * Math.abs(Math.sin(m.phase));
        }

        // 2. Impact Lighting Flash overlay
        flashOverlay.clear();
        if (flashAlpha > 0.01) {
          flashOverlay.rect(0, 0, w, h).fill({ color: flashColor, alpha: flashAlpha });
          flashAlpha *= Math.pow(0.82, dt);
        } else {
          flashAlpha = 0;
        }

        // 3. Shockwave rings
        for (let i = rings.length - 1; i >= 0; i--) {
          const r = rings[i];
          r.age += dt;
          const p = r.age / r.life;
          if (p >= 1) {
            ringLayer.removeChild(r.gfx);
            r.gfx.destroy();
            rings.splice(i, 1);
            continue;
          }
          const eased = 1 - Math.pow(1 - p, 3);
          const rad = Math.max(4, r.maxRadius * eased);
          const alpha = 1 - p;
          const strokeW = Math.max(1, r.thickness * (1 - p * 0.72));
          r.gfx.clear();
          r.gfx
            .circle(r.x, r.y, rad)
            .stroke({ width: strokeW * 2.2, color: r.color, alpha: alpha * 0.32 })
            .circle(r.x, r.y, rad)
            .stroke({ width: strokeW, color: r.color, alpha: alpha * 0.85 })
            .circle(r.x, r.y, rad)
            .stroke({ width: Math.max(1, strokeW * 0.4), color: r.coreColor, alpha: alpha * 0.95 });
        }

        // 4. Procedural Glowing Blade & Elemental Slash Trails
        for (let i = slashes.length - 1; i >= 0; i--) {
          const s = slashes[i];
          s.age += dt;
          const p = s.age / s.life;
          if (p >= 1) {
            trailLayer.removeChild(s.gfx);
            s.gfx.destroy();
            slashes.splice(i, 1);
            continue;
          }
          const headP = Math.min(1, p * 2.1);
          const tailP = Math.max(0, (p - 0.25) * 1.35);
          const a0 = s.startAngle + (s.endAngle - s.startAngle) * tailP;
          const a1 = s.startAngle + (s.endAngle - s.startAngle) * headP;
          const fade = 1 - Math.pow(p, 2.2);

          s.gfx.clear();
          const steps = 14;
          const drawRibbon = (widthScale: number, color: number, alpha: number) => {
            const outerPts: number[] = [];
            const innerPts: number[] = [];
            for (let k = 0; k <= steps; k++) {
              const t = k / steps;
              const ang = a0 + (a1 - a0) * t;
              const taper = Math.sin(t * Math.PI);
              const wBand = s.thickness * widthScale * taper * fade;
              const rOut = s.radius + wBand * 0.65;
              const rIn = Math.max(8, s.radius - wBand * 0.45);
              outerPts.push(s.cx + Math.cos(ang) * rOut, s.cy + Math.sin(ang) * rOut * 0.86);
              innerPts.unshift(s.cx + Math.cos(ang) * rIn, s.cy + Math.sin(ang) * rIn * 0.86);
            }
            s.gfx.poly([...outerPts, ...innerPts]).fill({ color, alpha });
          };

          // 3-layer bloom: outer glow -> elemental body -> incandescent white core
          drawRibbon(1.9, s.primary, fade * 0.28);
          drawRibbon(1.05, s.glow, fade * 0.78);
          drawRibbon(0.42, 0xffffff, fade * 0.96);
        }

        // 5. Procedural Multi-Branch Lightning Bolts
        for (let i = lightnings.length - 1; i >= 0; i--) {
          const l = lightnings[i];
          l.age += dt;
          const p = l.age / l.life;
          if (p >= 1) {
            trailLayer.removeChild(l.gfx);
            l.gfx.destroy();
            lightnings.splice(i, 1);
            continue;
          }
          const flicker = Math.sin(elapsed * 2.5 + i) > -0.4 ? 1 : 0.45;
          const alpha = (1 - p) * flicker;

          l.gfx.clear();
          const drawPath = (pts: { x: number; y: number }[], width: number, color: number, a: number) => {
            if (pts.length < 2) return;
            l.gfx.moveTo(pts[0].x, pts[0].y);
            for (let k = 1; k < pts.length; k++) {
              l.gfx.lineTo(pts[k].x, pts[k].y);
            }
            l.gfx.stroke({ width, color, alpha: a, cap: 'round', join: 'round' });
          };

          drawPath(l.points, 12, l.primary, alpha * 0.35);
          drawPath(l.points, 5.5, l.glow, alpha * 0.85);
          drawPath(l.points, 2.2, 0xffffff, alpha);

          for (const br of l.branches) {
            drawPath(br, 6, l.primary, alpha * 0.25);
            drawPath(br, 2, 0xffffff, alpha * 0.85);
          }
        }

        // 6. Additive Particles
        for (let i = particles.length - 1; i >= 0; i--) {
          const pt = particles[i];
          pt.age += dt;
          const p = pt.age / pt.life;
          if (p >= 1) {
            particleLayer.removeChild(pt.gfx);
            pt.gfx.destroy();
            particles.splice(i, 1);
            continue;
          }
          pt.vx *= Math.pow(pt.drag, dt);
          pt.vy = pt.vy * Math.pow(pt.drag, dt) + pt.gravity * dt;
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.gfx.x = pt.x;
          pt.gfx.y = pt.y;
          if (pt.rotSpeed !== 0) {
            pt.gfx.rotation += pt.rotSpeed * dt;
          } else {
            pt.gfx.rotation = Math.atan2(pt.vy, pt.vx);
          }
          const sc = pt.startScale + (pt.endScale - pt.startScale) * p;
          pt.gfx.scale.set(sc);
          pt.gfx.alpha = 1 - Math.pow(p, 1.6);
        }
      };

      app.ticker.add(tick);
      return () => {
        engineRef.current = null;
        app.ticker.remove(tick);
      };
    });
  }, [accentElement, effectiveQuality, prefersReducedMotion]);

  if (effectiveQuality === 'nonaktif' || prefersReducedMotion) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-20 overflow-hidden ${className}`}
    />
  );
});

PixiBattleStageCanvas.displayName = 'PixiBattleStageCanvas';
