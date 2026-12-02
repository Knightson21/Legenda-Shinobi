import React, { useEffect, useMemo, useRef, useState } from 'react';
import { resolveFallStyleFromPart } from '../../game/finalRagdollState';
import {
  resolveMonsterDesign,
  resolvePhaseShaderFactors,
  type VariantAnatomyModule,
} from '../../game/monsterDesignSystem';
import {
  applyMatrix2D,
  calculateDeformationMatrix,
  calculateGlobalSquashMatrix,
  type Matrix2D,
} from '../../game/skeletalDeformationMatrix';
import {
  SkinnedMonsterRenderer,
  SkinnedPoseBlender,
  loadCompiledMonsterMesh,
  type CompiledMonsterMesh,
  type SolvedSkinnedBone,
} from '../../game/skinnedMonsterMesh';

export { calculateDeformationMatrix };
import type {
  ElementType,
  FinalRagdollTrigger,
  MonsterBodyPartState,
  MonsterPartSlot,
  MonsterPhase,
  MonsterRigSpecies,
  MonsterTelegraphState,
  MonsterVariantTier,
} from '../../game/types';
import { useVfx } from '../vfx/VfxContext';
import type { RigAnimState } from './shinobiRigEngine';

export interface MonsterVectorRigProps {
  species: MonsterRigSpecies;
  name?: string;
  element: ElementType;
  animState?: RigAnimState;
  hpRatio?: number;
  hitFlash?: boolean;
  silhouetteMode?: boolean;
  breakablePartLabel?: string;
  bodyParts?: MonsterBodyPartState[];
  focusedPartSlot?: MonsterPartSlot;
  onSelectPart?: (slot: MonsterPartSlot) => void;
  recentBreakSlot?: MonsterPartSlot | null;
  monsterPhase?: MonsterPhase;
  /** Star Rank (★1..★21+) driving deterministic Variant Tier evolution */
  starRank?: number;
  /** Optional explicit variant tier override */
  variantTier?: MonsterVariantTier;
  /** Active pre-attack organ Telegraph state */
  activeTelegraph?: MonsterTelegraphState | null;
  /** Dynamic KO ragdoll configuration keyed to the last destroyed body part */
  finalRagdoll?: FinalRagdollTrigger | null;
  /** Highlight mode used on the Victory screen diorama (full clarity + dynamic settle) */
  victoryShowcase?: boolean;
  size?: number;
  staticPreview?: boolean;
  /** Default true: monsters face LEFT toward player shinobi on the left */
  facingLeft?: boolean;
  showHudTags?: boolean;
  className?: string;
}

interface OverlayFrameState {
  bones: SolvedSkinnedBone[];
  rootShiftX: number;
  rootShiftY: number;
  globalSquashX: number;
  globalSquashY: number;
  globalSkewDeg: number;
  timeSec: number;
  meshPositions?: Float32Array;
}

const CANVAS_RES = 640;

/**
 * Renders bone-anchored cel-shaded anatomical upgrades (Alfa/Tetua/Apex/Legenda horns,
 * dorsal spines, shoulder carapace plates, tail blades, apex crest) directly in the live
 * deformed bone coordinate space. Automatically detaches/shatters when its partSlot breaks.
 */
function renderVariantAnatomyModule(
  mod: VariantAnatomyModule,
  bone: SolvedSkinnedBone,
  phase: MonsterPhase,
  timeSec: number,
  globalMat: Matrix2D
): React.ReactNode {
  const boneDeg = (bone.deltaRad * 180) / Math.PI + mod.angleOffsetDeg;
  const rawCx = (bone.worldX0 + bone.worldX1) * 0.5 + mod.offsetX;
  const rawCy = (bone.worldY0 + bone.worldY1) * 0.5 + mod.offsetY;
  const [cx, cy] = applyMatrix2D(globalMat, rawCx, rawCy);
  const sx = mod.scale * (0.65 + 0.35 * bone.deform.effectiveStretchX);
  const sy = mod.scale * (0.65 + 0.35 * bone.deform.effectiveStretchY);
  const glowPulse =
    phase === 'critical'
      ? 0.72 + 0.28 * Math.sin(timeSec * 8)
      : phase === 'rage'
      ? 0.55 + 0.25 * Math.sin(timeSec * 5)
      : 0.35 + 0.15 * Math.sin(timeSec * 2.5);

  return (
    <g
      key={mod.id}
      transform={`translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) rotate(${boneDeg.toFixed(1)}) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`}
    >
      {mod.kind === 'crown_horns' && (
        <g>
          <path
            d="M -6 8 C -14 -4 -22 -18 -14 -32 C -6 -20 -2 -10 2 4 Z"
            fill={mod.primaryHex}
            stroke={mod.inkHex}
            strokeWidth={2.4}
            strokeLinejoin="round"
          />
          <path
            d="M 4 6 C 12 -6 24 -22 18 -36 C 10 -22 5 -10 0 2 Z"
            fill={mod.secondaryHex}
            stroke={mod.inkHex}
            strokeWidth={2.4}
            strokeLinejoin="round"
          />
          <path
            d="M -12 -24 L -5 -8 M 14 -26 L 6 -6"
            stroke={mod.emissiveHex}
            strokeWidth={1.8}
            strokeLinecap="round"
            opacity={glowPulse}
          />
        </g>
      )}

      {mod.kind === 'dorsal_spines' && (
        <g>
          <path
            d="M -22 8 L -14 -14 L -6 6 L 4 -18 L 12 6 L 22 -12 L 26 10 Z"
            fill={mod.primaryHex}
            stroke={mod.inkHex}
            strokeWidth={2.3}
            strokeLinejoin="round"
          />
          <path
            d="M -14 -10 L -11 2 M 4 -14 L 6 2 M 21 -8 L 21 4"
            stroke={mod.emissiveHex}
            strokeWidth={1.7}
            strokeLinecap="round"
            opacity={glowPulse}
          />
        </g>
      )}

      {mod.kind === 'shoulder_plates' && (
        <g>
          <path
            d="M -18 -6 C -6 -16 14 -14 22 -2 L 14 10 C 4 4 -8 4 -16 10 Z"
            fill={mod.primaryHex}
            stroke={mod.inkHex}
            strokeWidth={2.3}
            strokeLinejoin="round"
          />
          <path
            d="M -10 -4 C 0 -9 10 -8 16 -1"
            fill="none"
            stroke={mod.secondaryHex}
            strokeWidth={2}
            strokeLinecap="round"
          />
          <circle cx={2} cy={-2} r={3} fill={mod.emissiveHex} opacity={glowPulse} />
        </g>
      )}

      {mod.kind === 'tail_blades' && (
        <g>
          <path
            d="M -10 4 L 18 -14 L 8 4 L 22 10 L -4 12 Z"
            fill={mod.secondaryHex}
            stroke={mod.inkHex}
            strokeWidth={2.2}
            strokeLinejoin="round"
          />
          <path
            d="M 0 4 L 14 -8"
            stroke={mod.emissiveHex}
            strokeWidth={1.8}
            strokeLinecap="round"
            opacity={glowPulse}
          />
        </g>
      )}

      {mod.kind === 'apex_crest' && (
        <g>
          <path
            d="M -4 8 L -20 -18 L -6 -6 L 4 -30 L 10 -8 L 24 -16 L 10 8 Z"
            fill={mod.primaryHex}
            stroke={mod.inkHex}
            strokeWidth={2.2}
            strokeLinejoin="round"
          />
          <path
            d="M -14 -12 L -2 2 M 4 -24 L 5 2 M 18 -11 L 8 2"
            stroke={mod.emissiveHex}
            strokeWidth={2}
            strokeLinecap="round"
            opacity={0.7 + 0.3 * glowPulse}
          />
        </g>
      )}
    </g>
  );
}

/**
 * `MonsterVectorRig` (also exported as `MonsterRig`) —
 * Continuous 2D Skeletal Mesh Deformation Renderer ("kulit & otot tertarik mulus tanpa potongan")
 * with verified biological locomotion per species (4 kaki, 2 kaki, bersayap, melata, naga 4+2),
 * WebGL2 elemental cel-shading, bone-locked Alfa/Tetua/Apex/Legenda anatomical upgrades,
 * localized Telegraph organ coiling VFX, and FinalRagdollState KO deformation.
 */
export const MonsterVectorRig: React.FC<MonsterVectorRigProps> = ({
  species,
  animState = 'idle',
  hpRatio = 1,
  hitFlash = false,
  silhouetteMode = false,
  bodyParts,
  focusedPartSlot,
  onSelectPart,
  recentBreakSlot = null,
  monsterPhase,
  starRank = 1,
  variantTier,
  activeTelegraph = null,
  finalRagdoll = null,
  victoryShowcase = false,
  size = 240,
  staticPreview = false,
  facingLeft = true,
  className = '',
}) => {
  const { rigDebugOverlay, prefersReducedMotion } = useVfx();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<SkinnedMonsterRenderer | null>(null);
  const meshRef = useRef<CompiledMonsterMesh | null>(null);
  const poseBlenderRef = useRef<SkinnedPoseBlender>(new SkinnedPoseBlender());
  const deadStartRef = useRef<number | null>(null);

  const [meshReady, setMeshReady] = useState(false);
  const [overlayFrame, setOverlayFrame] = useState<OverlayFrameState | null>(null);

  const design = useMemo(
    () => resolveMonsterDesign(species, starRank, variantTier, true),
    [species, starRank, variantTier]
  );

  const effectivePhase: MonsterPhase = useMemo(() => {
    if (monsterPhase) return monsterPhase;
    if (hpRatio <= design.criticalHpRatio) return 'critical';
    if (hpRatio <= design.enrageHpRatio) return 'rage';
    return 'normal';
  }, [monsterPhase, hpRatio, design.criticalHpRatio, design.enrageHpRatio]);

  const resolvedFallStyle = useMemo(() => {
    if (finalRagdoll?.fallStyle) return finalRagdoll.fallStyle;
    const lastBroken = bodyParts?.find((p) => p.broken)?.slot ?? null;
    return resolveFallStyleFromPart(finalRagdoll?.lastDestroyedPartSlot ?? lastBroken);
  }, [finalRagdoll, bodyParts]);

  // Keep latest reactive props in a ref so the 60fps rAF loop never tears down on prop updates
  const livePropsRef = useRef({
    animState,
    hitFlash,
    silhouetteMode,
    effectivePhase,
    bodyParts,
    activeTelegraph,
    design,
    reducedMotion: prefersReducedMotion,
    rigDebugMode: rigDebugOverlay,
    staticPreview,
    fallStyle: resolvedFallStyle,
    victoryShowcase,
  });
  livePropsRef.current = {
    animState,
    hitFlash,
    silhouetteMode,
    effectivePhase,
    bodyParts,
    activeTelegraph,
    design,
    reducedMotion: prefersReducedMotion,
    rigDebugMode: rigDebugOverlay,
    staticPreview,
    fallStyle: resolvedFallStyle,
    victoryShowcase,
  };

  // Track KO collapse timestamp cleanly
  useEffect(() => {
    if (animState === 'dead') {
      deadStartRef.current = performance.now();
    } else {
      deadStartRef.current = null;
    }
  }, [animState, finalRagdoll]);

  // Compile full-body RGBA texture + adaptive continuous LBS mesh once per species
  useEffect(() => {
    let cancelled = false;
    setMeshReady(false);
    poseBlenderRef.current.reset();
    loadCompiledMonsterMesh(species)
      .then((compiled) => {
        if (cancelled) return;
        meshRef.current = compiled;
        setMeshReady(true);
      })
      .catch(() => {
        // Silently ignore if image fails to load in headless test
      });
    return () => {
      cancelled = true;
    };
  }, [species]);

  // Manage WebGL2 / Canvas2D renderer lifecycle
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderer = new SkinnedMonsterRenderer(canvas);
    rendererRef.current = renderer;
    return () => {
      renderer.dispose();
      rendererRef.current = null;
    };
  }, []);

  // Main 60fps Continuous Skeletal Mesh Deformation Loop (never tears down on animState/hit/telegraph changes)
  useEffect(() => {
    if (!meshReady) return;
    let rafId = 0;
    const startTs = performance.now();
    let prevTs = startTs;
    let overlayTick = 0;

    const renderFrame = (now: number) => {
      const mesh = meshRef.current;
      const renderer = rendererRef.current;
      const lp = livePropsRef.current;
      if (!mesh || !renderer) return;

      const dtSec = Math.max(0.001, Math.min(0.08, (now - prevTs) / 1000));
      prevTs = now;
      const timeSec = lp.staticPreview ? 0.45 : (now - startTs) / 1000;

      let deadProgress = 1;
      if (lp.animState === 'dead') {
        const elapsedDead = deadStartRef.current ? (now - deadStartRef.current) / 1000 : 1;
        deadProgress = lp.victoryShowcase
          ? Math.min(1, 0.72 + elapsedDead * 0.8)
          : Math.min(1, elapsedDead / 0.65);
      }

      const telegraphSlot = lp.activeTelegraph?.organSlot ?? null;
      const pose = poseBlenderRef.current.step(
        mesh,
        {
          animState: lp.animState,
          timeSec,
          phase: lp.effectivePhase,
          telegraphSlot,
          reducedMotion: lp.reducedMotion,
          fallStyle: lp.fallStyle,
          deadProgress,
        },
        dtSec,
        lp.staticPreview
      );

      const phaseFx = resolvePhaseShaderFactors(lp.effectivePhase);
      const headBroken = lp.bodyParts?.some((p) => p.slot === 'head' && p.broken) ? 1 : 0;
      const bodyBroken = lp.bodyParts?.some((p) => p.slot === 'body' && p.broken) ? 1 : 0;
      const tailBroken = lp.bodyParts?.some((p) => p.slot === 'tail' && p.broken) ? 1 : 0;

      const positions = renderer.render(
        mesh,
        pose.bones,
        {
          rimRgb: lp.design.shaderProfile.rimRgb,
          rimStrength: lp.design.shaderProfile.rimStrength * phaseFx.rimBoost,
          veinRgb: lp.design.shaderProfile.veinRgb,
          veinStrength: lp.design.shaderProfile.veinStrength * phaseFx.veinBoost,
          contrastBoost: lp.design.shaderProfile.contrastBoost,
          saturationBoost: lp.design.shaderProfile.saturationBoost,
          prismaticMix: lp.design.shaderProfile.prismaticMix,
          timeSec,
          hitFlash: lp.hitFlash,
          silhouetteMode: lp.silhouetteMode,
          telegraphSlot,
          brokenMask: [headBroken, bodyBroken, tailBroken],
        },
        {
          squashX: pose.globalSquashX,
          squashY: pose.globalSquashY,
          skewDeg: pose.globalSkewDeg,
        }
      );

      // Throttle SVG overlay sync to ~30fps (or instant on static preview / debug mode)
      overlayTick++;
      if (lp.staticPreview || lp.rigDebugMode || overlayTick % 2 === 0) {
        setOverlayFrame({
          bones: pose.bones,
          rootShiftX: pose.rootShiftX,
          rootShiftY: pose.rootShiftY,
          globalSquashX: pose.globalSquashX,
          globalSquashY: pose.globalSquashY,
          globalSkewDeg: pose.globalSkewDeg,
          timeSec,
          meshPositions: lp.rigDebugMode ? new Float32Array(positions) : undefined,
        });
      }

      if (!lp.staticPreview) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [meshReady, staticPreview, species]);

  // Re-draw static preview immediately if visual styling props change while paused
  useEffect(() => {
    if (!meshReady || !staticPreview) return;
    const mesh = meshRef.current;
    const renderer = rendererRef.current;
    const lp = livePropsRef.current;
    if (!mesh || !renderer) return;

    const telegraphSlot = lp.activeTelegraph?.organSlot ?? null;
    const pose = poseBlenderRef.current.step(
      mesh,
      {
        animState: lp.animState,
        timeSec: 0.45,
        phase: lp.effectivePhase,
        telegraphSlot,
        reducedMotion: lp.reducedMotion,
        fallStyle: lp.fallStyle,
        deadProgress: 1,
      },
      0.016,
      true
    );

    const phaseFx = resolvePhaseShaderFactors(lp.effectivePhase);
    const headBroken = lp.bodyParts?.some((p) => p.slot === 'head' && p.broken) ? 1 : 0;
    const bodyBroken = lp.bodyParts?.some((p) => p.slot === 'body' && p.broken) ? 1 : 0;
    const tailBroken = lp.bodyParts?.some((p) => p.slot === 'tail' && p.broken) ? 1 : 0;

    const positions = renderer.render(
      mesh,
      pose.bones,
      {
        rimRgb: lp.design.shaderProfile.rimRgb,
        rimStrength: lp.design.shaderProfile.rimStrength * phaseFx.rimBoost,
        veinRgb: lp.design.shaderProfile.veinRgb,
        veinStrength: lp.design.shaderProfile.veinStrength * phaseFx.veinBoost,
        contrastBoost: lp.design.shaderProfile.contrastBoost,
        saturationBoost: lp.design.shaderProfile.saturationBoost,
        prismaticMix: lp.design.shaderProfile.prismaticMix,
        timeSec: 0.45,
        hitFlash: lp.hitFlash,
        silhouetteMode: lp.silhouetteMode,
        telegraphSlot,
        brokenMask: [headBroken, bodyBroken, tailBroken],
      },
      {
        squashX: pose.globalSquashX,
        squashY: pose.globalSquashY,
        skewDeg: pose.globalSkewDeg,
      }
    );

    setOverlayFrame({
      bones: pose.bones,
      rootShiftX: pose.rootShiftX,
      rootShiftY: pose.rootShiftY,
      globalSquashX: pose.globalSquashX,
      globalSquashY: pose.globalSquashY,
      globalSkewDeg: pose.globalSkewDeg,
      timeSec: 0.45,
      meshPositions: lp.rigDebugMode ? new Float32Array(positions) : undefined,
    });
  }, [meshReady, staticPreview, animState, hitFlash, silhouetteMode, starRank, variantTier, activeTelegraph, effectivePhase, rigDebugOverlay]);

  const boneById = useMemo(() => {
    const map = new Map<string, SolvedSkinnedBone>();
    if (overlayFrame) {
      for (const b of overlayFrame.bones) map.set(b.id, b);
    }
    return map;
  }, [overlayFrame]);

  const overlayGlobalMatrix = useMemo<Matrix2D>(
    () =>
      calculateGlobalSquashMatrix(
        200,
        342,
        overlayFrame?.globalSquashX ?? 1,
        overlayFrame?.globalSquashY ?? 1,
        overlayFrame?.globalSkewDeg ?? 0
      ),
    [overlayFrame]
  );

  // Compute live anchor points for the 3 interactive organ slots (`head`, `body`, `tail`)
  const organAnchors = useMemo(() => {
    const pick = (slot: MonsterPartSlot): { x: number; y: number } => {
      const preferredBone = design.dna.organs[slot].anchorBoneId;
      const b =
        boneById.get(preferredBone) ??
        overlayFrame?.bones.find((x) => x.partSlot === slot);
      if (b) {
        const [gx, gy] = applyMatrix2D(
          overlayGlobalMatrix,
          (b.worldX0 + b.worldX1) * 0.5,
          (b.worldY0 + b.worldY1) * 0.5
        );
        return { x: gx, y: gy };
      }
      if (slot === 'head') return { x: 115, y: 155 };
      if (slot === 'tail') return { x: 295, y: 200 };
      return { x: 200, y: 195 };
    };
    return {
      head: pick('head'),
      body: pick('body'),
      tail: pick('tail'),
    };
  }, [boneById, overlayFrame, overlayGlobalMatrix, design.dna.organs]);

  const brokenSlotSet = useMemo(() => {
    const set = new Set<MonsterPartSlot>();
    bodyParts?.forEach((p) => {
      if (p.broken) set.add(p.slot);
    });
    return set;
  }, [bodyParts]);

  const visualScale = design.shaderProfile.scaleMultiplier;
  const phaseAuraColor = design.dna.palette.auraHex;
  const veinColor = design.dna.palette.veinHex;
  const telegraphSlot = activeTelegraph?.organSlot ?? null;
  const telegraphPos = telegraphSlot ? organAnchors[telegraphSlot] : null;
  const recentBreakPos = recentBreakSlot ? organAnchors[recentBreakSlot] : null;

  return (
    <div
      className={`relative select-none ${className}`}
      style={{
        width: size,
        height: size,
      }}
    >
      <div
        className="relative w-full h-full"
        style={{
          transform: `${facingLeft ? '' : 'scaleX(-1) '}scale(${visualScale.toFixed(3)})`,
          transformOrigin: '50% 85%',
        }}
      >
        {/* Ground Contact Shadow & Phase Energy Ground Ring */}
        <svg
          viewBox="0 0 400 400"
          className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
          aria-hidden="true"
        >
          <ellipse
            cx={200 + (overlayFrame?.rootShiftX ?? 0) * 0.5}
            cy={animState === 'dead' ? 356 : 344}
            rx={
              (animState === 'dead' ? 142 : 118) *
              (0.45 + 0.55 * (overlayFrame?.globalSquashX ?? 1))
            }
            ry={animState === 'dead' ? 22 : 17}
            fill="rgba(0,0,0,0.42)"
          />
          {!silhouetteMode &&
            animState !== 'dead' &&
            (effectivePhase !== 'normal' || design.variantTier !== 'standar') && (
              <ellipse
                cx={200 + (overlayFrame?.rootShiftX ?? 0) * 0.45}
                cy={344}
                rx={126 * (0.55 + 0.45 * (overlayFrame?.globalSquashX ?? 1))}
                ry={19}
                fill="none"
                stroke={phaseAuraColor}
                strokeWidth={effectivePhase === 'critical' ? 3.2 : 2.1}
                strokeDasharray={design.variantTier === 'apex' || design.variantTier === 'legenda' ? '14 8' : undefined}
                opacity={effectivePhase === 'critical' ? 0.72 : effectivePhase === 'rage' ? 0.52 : 0.34}
              />
            )}
        </svg>

        {/* Continuous 2D Skeletal Mesh Deformation Canvas (WebGL2 / Canvas2D LBS) */}
        <canvas
          ref={canvasRef}
          width={CANVAS_RES}
          height={CANVAS_RES}
          className="absolute inset-0 w-full h-full pointer-events-none"
          style={{
            opacity: meshReady ? 1 : 0,
            transition: 'opacity 140ms ease-out',
          }}
        />

        {/* Bone-Locked SVG Layer: Variant Anatomy Upgrades, Telegraph Convergence, Part-Break Targets & Dev Mesh Wireframe */}
        <svg
          viewBox="0 0 400 400"
          className="absolute inset-0 w-full h-full overflow-visible"
        >
          {/* Bone-anchored Alfa / Tetua / Apex / Legenda anatomical growths (shatter when part breaks) */}
          {!silhouetteMode &&
            overlayFrame &&
            design.anatomyModules.map((mod) => {
              if (mod.breakDetaches && brokenSlotSet.has(mod.partSlot)) return null;
              const bone = boneById.get(mod.boneId);
              if (!bone) return null;
              return renderVariantAnatomyModule(
                mod,
                bone,
                effectivePhase,
                overlayFrame.timeSec,
                overlayGlobalMatrix
              );
            })}

          {/* Localized Organ Telegraph Charge-Up Convergence VFX */}
          {!silhouetteMode && telegraphPos && animState !== 'dead' && (
            <g
              className="pointer-events-none"
              transform={`translate(${telegraphPos.x.toFixed(1)}, ${telegraphPos.y.toFixed(1)})`}
            >
              <circle
                r={30 + Math.sin((overlayFrame?.timeSec ?? 0) * 10) * 4}
                fill="none"
                stroke={veinColor}
                strokeWidth={2.8}
                strokeDasharray="10 6"
                opacity={0.88}
              />
              <circle
                r={16}
                fill={veinColor}
                opacity={0.28 + Math.abs(Math.sin((overlayFrame?.timeSec ?? 0) * 9)) * 0.28}
              />
              <path
                d="M -42 0 L -22 0 M 22 0 L 42 0 M 0 -42 L 0 -22 M 0 22 L 0 42"
                stroke="#FEF08A"
                strokeWidth={2.4}
                strokeLinecap="round"
                opacity={0.9}
              />
            </g>
          )}

          {/* Part-Break Shatter Burst FX */}
          {!silhouetteMode && recentBreakPos && (
            <g
              className="pointer-events-none"
              transform={`translate(${recentBreakPos.x.toFixed(1)}, ${recentBreakPos.y.toFixed(1)})`}
            >
              <circle
                r={36}
                fill="none"
                stroke="#FDE047"
                strokeWidth={3.5}
                strokeDasharray="8 6"
                opacity={0.92}
              />
              <path
                d="M -28 -18 L -8 -5 L -24 14 M 28 -16 L 8 -4 L 22 18 M 0 -34 L 2 -10"
                stroke="#FEF08A"
                strokeWidth={3}
                strokeLinecap="round"
              />
            </g>
          )}

          {/* Interactive Bone-Locked Organ Target Reticles in Battle */}
          {!silhouetteMode &&
            animState !== 'dead' &&
            onSelectPart &&
            bodyParts &&
            bodyParts.map((part) => {
              const pos = organAnchors[part.slot];
              const isFocused = focusedPartSlot === part.slot;
              const isCharging = telegraphSlot === part.slot;
              if (part.broken && !isFocused) return null;

              return (
                <g
                  key={part.slot}
                  transform={`translate(${pos.x.toFixed(1)}, ${pos.y.toFixed(1)})`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectPart(part.slot);
                  }}
                  className="cursor-pointer"
                >
                  <circle
                    r={isFocused || isCharging ? 20 : 14}
                    fill="transparent"
                    stroke={
                      isCharging
                        ? '#FACC15'
                        : isFocused
                        ? design.dna.palette.veinHex
                        : 'rgba(255,255,255,0.45)'
                    }
                    strokeWidth={isFocused || isCharging ? 2.4 : 1.5}
                    strokeDasharray={part.broken ? '3 4' : '6 4'}
                    opacity={isFocused || isCharging ? 0.92 : 0.48}
                  />
                  {(isFocused || isCharging) && (
                    <circle
                      r={4}
                      fill={isCharging ? '#FEF08A' : design.dna.palette.coreGlowHex}
                    />
                  )}
                </g>
              );
            })}

          {/* Hidden Developer Rig & Continuous Mesh Debug Overlay (Ctrl+Shift+D / Ctrl+Shift+L) */}
          {rigDebugOverlay && overlayFrame && meshRef.current && (
            <g className="pointer-events-none">
              {overlayFrame.meshPositions &&
                (() => {
                  const pos = overlayFrame.meshPositions;
                  const idx = meshRef.current.indices;
                  const segs: string[] = [];
                  for (let t = 0; t < idx.length; t += 3) {
                    const i0 = idx[t] * 2;
                    const i1 = idx[t + 1] * 2;
                    const i2 = idx[t + 2] * 2;
                    segs.push(
                      `M${pos[i0].toFixed(1)},${pos[i0 + 1].toFixed(1)}L${pos[i1].toFixed(1)},${pos[i1 + 1].toFixed(1)}L${pos[i2].toFixed(1)},${pos[i2 + 1].toFixed(1)}Z`
                    );
                  }
                  return (
                    <path
                      d={segs.join('')}
                      fill="none"
                      stroke="rgba(56,189,248,0.28)"
                      strokeWidth={0.75}
                    />
                  );
                })()}
              {overlayFrame.bones.map((b) => (
                <g key={`dbg_${b.id}`}>
                  <line
                    x1={b.worldX0}
                    y1={b.worldY0}
                    x2={b.worldX1}
                    y2={b.worldY1}
                    stroke={
                      b.partSlot === 'head'
                        ? '#FACC15'
                        : b.partSlot === 'tail'
                        ? '#F472B6'
                        : '#34D399'
                    }
                    strokeWidth={2.2}
                    strokeLinecap="round"
                  />
                  <circle cx={b.worldX0} cy={b.worldY0} r={3.2} fill="#FFFFFF" stroke="#0F172A" strokeWidth={1.2} />
                </g>
              ))}
            </g>
          )}
        </svg>
      </div>
    </div>
  );
};

export type MonsterRigProps = MonsterVectorRigProps;
export const MonsterRig = MonsterVectorRig;
