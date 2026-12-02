import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bone,
  Crosshair,
  Flame,
  Hammer,
  Play,
  RotateCcw,
  Save,
  Sliders,
  Sparkles,
  Sun,
  Wind,
  X,
} from 'lucide-react';
import {
  MODULAR_RIG_BLUEPRINTS,
  applyBlueprintCalibration,
  applyRagdollImpulse,
  createRagdollState,
  findHitBoneAtPoint,
  sampleModularRigAnimation,
  stepRagdollSimulation,
  triggerRagdollPartBreak,
  type BoneCalibrationOverride,
  type ModularRigSubjectId,
  type RagdollState,
  type SolvedBoneTransform,
} from '../../game/modularRigSystem';
import { soundFx } from '../../game/sound';
import { useAnimeCutoutParts } from '../sprites/animeCutoutRigEngine';
import {
  CelShadingCanvasRenderer,
  drawBoneGizmosOverlay,
  drawModularRigToCanvas2D,
  hexToRgb01,
} from '../sprites/celShadingShader';
import { useVfx } from '../vfx/VfxContext';

export interface RigRagdollLabModalProps {
  initialSubject?: ModularRigSubjectId;
  onClose: () => void;
}

type SimMode = 'ragdoll' | 'active_ragdoll' | 'animation';
type AnimClip = 'idle' | 'attack' | 'cast' | 'hit' | 'stunned' | 'dead';

const SUBJECT_ORDER: { id: ModularRigSubjectId; short: string; tag: string }[] = [
  { id: 'kaki_biru', short: 'Kaki Biru', tag: 'Boss ★1' },
  { id: 'tanduk_embun', short: 'Tanduk Embun', tag: 'Boss ★2' },
  { id: 'shinobi', short: 'Shinobi', tag: 'Karakter' },
  { id: 'kadal_bara', short: 'Kadal Bara', tag: 'Small' },
  { id: 'gagak_cadas', short: 'Gagak Cadas', tag: 'Small' },
  { id: 'musang_kilat', short: 'Musang Kilat', tag: 'Small' },
  { id: 'lembayung', short: 'Lembayung', tag: 'Boss ★3' },
  { id: 'bayang_rimba', short: 'Bayang Rimba', tag: 'Boss ★3' },
  { id: 'surya_guntur', short: 'Surya Guntur', tag: 'Boss ★4' },
  { id: 'raja_bara', short: 'Raja Bara', tag: 'Boss ★5' },
];

const ANIM_CLIPS: { id: AnimClip; label: string }[] = [
  { id: 'idle', label: 'Idle' },
  { id: 'attack', label: 'Serang' },
  { id: 'cast', label: 'Jurus' },
  { id: 'hit', label: 'Kena Hit' },
  { id: 'stunned', label: 'Pingsan' },
  { id: 'dead', label: 'Tumbang' },
];

const STAGE_CANVAS_W = 640;
const STAGE_CANVAS_H = 460;

export const RigRagdollLabModal: React.FC<RigRagdollLabModalProps> = ({
  initialSubject = 'kaki_biru',
  onClose,
}) => {
  const {
    rigCalibrations,
    saveSubjectCalibrations,
    resetSubjectCalibration,
    rigDebugOverlay,
    toggleRigDebugOverlay,
    pushToast,
  } = useVfx();

  const [subjectId, setSubjectId] = useState<ModularRigSubjectId>(initialSubject);
  const [simMode, setSimMode] = useState<SimMode>('animation');
  const [animClip, setAnimClip] = useState<AnimClip>('idle');
  const [inspectorTab, setInspectorTab] = useState<'kalibrasi' | 'simulasi'>('kalibrasi');

  // Cel-Shading Shader Controls
  const [celEnabled, setCelEnabled] = useState(true);
  const [lightAngleDeg, setLightAngleDeg] = useState(-135);
  const [outlineWidth, setOutlineWidth] = useState(2.4);
  const [rimStrength, setRimStrength] = useState(0.62);
  const [celBands, setCelBands] = useState(4);
  const [rageTint, setRageTint] = useState(false);

  // Inspection, Calibration & Physics State
  const [showGizmos, setShowGizmos] = useState(true);
  const [showJointBridges, setShowJointBridges] = useState(true);
  const [detachedIds, setDetachedIds] = useState<string[]>([]);
  const [hoveredBoneLabel, setHoveredBoneLabel] = useState<string | null>(null);
  const [shaderBackend, setShaderBackend] = useState<'webgl2' | 'canvas2d'>('webgl2');

  const baseBlueprint = MODULAR_RIG_BLUEPRINTS[subjectId];
  const [draftOverrides, setDraftOverrides] = useState<
    Record<string, BoneCalibrationOverride>
  >(() => ({ ...(rigCalibrations[initialSubject] ?? {}) }));
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [selectedBoneId, setSelectedBoneId] = useState<string>(() => {
    const initialBp = MODULAR_RIG_BLUEPRINTS[initialSubject];
    return (
      initialBp.bones.find((b) => b.id === 'armNear')?.id ??
      initialBp.bones.find((b) => b.parentId !== null)?.id ??
      initialBp.bones[0].id
    );
  });

  const blueprint = useMemo(
    () => applyBlueprintCalibration(baseBlueprint, draftOverrides),
    [baseBlueprint, draftOverrides]
  );
  const sheet = useAnimeCutoutParts(blueprint.sheetKey);

  // Canvas & Renderer Refs
  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const gizmoCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const offscreenCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<CelShadingCanvasRenderer | null>(null);

  // Live Simulation Refs (mutated at 60fps without triggering React re-renders)
  const blueprintRef = useRef(blueprint);
  blueprintRef.current = blueprint;
  const ragdollRef = useRef<RagdollState>(createRagdollState(blueprint));
  const lastSolvedRef = useRef<SolvedBoneTransform[]>([]);
  const draggedBoneIdRef = useRef<string | null>(null);
  const hoveredBoneIdRef = useRef<string | null>(null);
  const selectedBoneIdRef = useRef<string | null>(selectedBoneId);
  selectedBoneIdRef.current = selectedBoneId;
  const dragPosRef = useRef<{ x: number; y: number }>({ x: blueprint.rootX, y: blueprint.rootY });
  const hitFlashRef = useRef(0);

  // Sync draft calibration & default bone selection whenever subject changes
  useEffect(() => {
    const bp = MODULAR_RIG_BLUEPRINTS[subjectId];
    const saved = rigCalibrations[subjectId] ?? {};
    setDraftOverrides({ ...saved });
    setHasUnsavedChanges(false);
    setSelectedBoneId(
      bp.bones.find((b) => b.id === 'armNear')?.id ??
        bp.bones.find((b) => b.parentId !== null)?.id ??
        bp.bones[0].id
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subjectId]);

  // Sync mutable config refs so rAF loop always reads latest UI values
  const simConfigRef = useRef({
    simMode,
    animClip,
    celEnabled,
    lightAngleDeg,
    outlineWidth,
    rimStrength,
    celBands,
    rageTint,
    showGizmos,
    showJointBridges,
  });
  simConfigRef.current = {
    simMode,
    animClip,
    celEnabled,
    lightAngleDeg,
    outlineWidth,
    rimStrength,
    celBands,
    rageTint,
    showGizmos,
    showJointBridges,
  };

  // Compute uniform viewport mapping from blueprint stage coordinates to 640x460 canvas
  const viewport = useMemo(() => {
    const scale = Math.min(
      (STAGE_CANVAS_W * 0.86) / baseBlueprint.stageWidth,
      (STAGE_CANVAS_H * 0.88) / baseBlueprint.stageHeight
    );
    const offsetX = (STAGE_CANVAS_W - baseBlueprint.stageWidth * scale) / 2;
    const offsetY = (STAGE_CANVAS_H - baseBlueprint.stageHeight * scale) / 2 + 8;
    return { scale, offsetX, offsetY };
  }, [baseBlueprint.stageWidth, baseBlueprint.stageHeight]);

  // Reset ragdoll state cleanly whenever subject changes (does not reset on slider tweaks)
  const resetRagdoll = useCallback((dropFromTop = false) => {
    const bp = blueprintRef.current;
    const fresh = createRagdollState(bp);
    if (dropFromTop) {
      fresh.rootY = Math.max(66, bp.rootY - 58);
      fresh.rootVy = -40;
      fresh.rootAngVel = (Math.random() > 0.5 ? 1 : -1) * 75;
    }
    ragdollRef.current = fresh;
    draggedBoneIdRef.current = null;
    setDetachedIds([]);
  }, []);

  useEffect(() => {
    resetRagdoll(simConfigRef.current.simMode === 'ragdoll');
  }, [subjectId, resetRagdoll]);

  // Initialize WebGL2 Cel-Shading renderer once
  useEffect(() => {
    const glCanvas = glCanvasRef.current;
    if (!glCanvas) return;

    const offscreen = document.createElement('canvas');
    offscreen.width = STAGE_CANVAS_W;
    offscreen.height = STAGE_CANVAS_H;
    offscreenCanvasRef.current = offscreen;

    const renderer = new CelShadingCanvasRenderer(glCanvas);
    rendererRef.current = renderer;
    setShaderBackend(renderer.backend);

    return () => {
      renderer.dispose();
      rendererRef.current = null;
    };
  }, []);

  // Main 60fps Simulation + Offscreen Rig Assembly + WebGL2 Cel-Shading Render Loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    const startTime = lastTime;

    const tick = (now: number) => {
      const dt = Math.min(0.033, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;
      const elapsedSec = (now - startTime) / 1000;

      const cfg = simConfigRef.current;
      const liveBp = blueprintRef.current;
      const targetSample = sampleModularRigAnimation(
        liveBp.id,
        cfg.animClip,
        elapsedSec,
        cfg.rageTint ? 1.35 : 1.0,
        liveBp
      );

      const solved = stepRagdollSimulation(ragdollRef.current, liveBp, dt, {
        mode: cfg.simMode,
        targetSample,
        gravity: 620,
        draggedBoneId: draggedBoneIdRef.current,
        dragTargetX: dragPosRef.current.x,
        dragTargetY: dragPosRef.current.y,
      });
      lastSolvedRef.current = solved;

      if (hitFlashRef.current > 0) {
        hitFlashRef.current = Math.max(0, hitFlashRef.current - dt * 5.2);
      }

      const offscreen = offscreenCanvasRef.current;
      const renderer = rendererRef.current;
      if (offscreen && renderer && sheet) {
        const offCtx = offscreen.getContext('2d');
        if (offCtx) {
          drawModularRigToCanvas2D(offCtx, liveBp, sheet, solved, {
            scale: viewport.scale,
            offsetX: viewport.offsetX,
            offsetY: viewport.offsetY,
            drawGroundShadow: true,
            drawJointBridges: cfg.showJointBridges,
            drawBreakCracks: true,
          });

          renderer.render(offscreen, {
            celEnabled: cfg.celEnabled,
            lightAngleDeg: cfg.lightAngleDeg,
            celBands: cfg.celBands,
            rimStrength: cfg.rimStrength,
            outlineWidth: cfg.outlineWidth,
            shadowTint: liveBp.shadowTint,
            rimTint: liveBp.rimTint,
            inkColor: hexToRgb01(liveBp.inkColor),
            hitFlash: hitFlashRef.current,
            rageAmount: cfg.rageTint ? 0.72 : 0,
          });
        }
      }

      const gizmoCanvas = gizmoCanvasRef.current;
      if (gizmoCanvas) {
        const gCtx = gizmoCanvas.getContext('2d');
        if (gCtx) {
          if (cfg.showGizmos || draggedBoneIdRef.current) {
            drawBoneGizmosOverlay(
              gCtx,
              liveBp,
              solved,
              viewport.scale,
              viewport.offsetX,
              viewport.offsetY,
              hoveredBoneIdRef.current,
              draggedBoneIdRef.current,
              selectedBoneIdRef.current
            );
          } else {
            gCtx.clearRect(0, 0, gizmoCanvas.width, gizmoCanvas.height);
          }
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [subjectId, sheet, viewport]);

  // Convert client pointer event -> blueprint stage space
  const clientToStage = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * STAGE_CANVAS_W;
    const cy = ((e.clientY - rect.top) / Math.max(1, rect.height)) * STAGE_CANVAS_H;
    return {
      x: (cx - viewport.offsetX) / viewport.scale,
      y: (cy - viewport.offsetY) / viewport.scale,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = clientToStage(e);
    dragPosRef.current = pt;
    const hit = findHitBoneAtPoint(lastSolvedRef.current, pt.x, pt.y);
    if (hit) {
      setSelectedBoneId(hit.def.id);
      setHoveredBoneLabel(hit.def.label);
      if (simMode !== 'animation') {
        e.currentTarget.setPointerCapture(e.pointerId);
        draggedBoneIdRef.current = hit.def.id;
      }
      soundFx.playClick();
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = clientToStage(e);
    dragPosRef.current = pt;
    if (!draggedBoneIdRef.current) {
      const hit = findHitBoneAtPoint(lastSolvedRef.current, pt.x, pt.y);
      hoveredBoneIdRef.current = hit ? hit.def.id : null;
      setHoveredBoneLabel(hit ? hit.def.label : null);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (draggedBoneIdRef.current) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer already released
      }
      draggedBoneIdRef.current = null;
    }
  };

  const handleImpulse = () => {
    soundFx.playSlash();
    hitFlashRef.current = 0.72;
    if (simMode === 'animation') {
      setSimMode('active_ragdoll');
    }
    const dirX = blueprint.facing === 'left' ? 1 : -1;
    applyRagdollImpulse(ragdollRef.current, blueprint, dirX, -0.55, 1.15);
  };

  const handleDropTest = () => {
    soundFx.playClick();
    setSimMode('ragdoll');
    resetRagdoll(true);
  };

  const handleDetachPart = (boneId: string) => {
    const ok = triggerRagdollPartBreak(ragdollRef.current, blueprint, boneId);
    if (ok) {
      soundFx.playSlash();
      hitFlashRef.current = 0.95;
      setDetachedIds((prev) => (prev.includes(boneId) ? prev : [...prev, boneId]));
    }
  };

  const updateBoneOverride = (boneId: string, patch: BoneCalibrationOverride) => {
    setDraftOverrides((prev) => ({
      ...prev,
      [boneId]: {
        ...(prev[boneId] ?? {}),
        ...patch,
      },
    }));
    setHasUnsavedChanges(true);
  };

  const handleSaveCalibration = () => {
    saveSubjectCalibrations(subjectId, draftOverrides);
    setHasUnsavedChanges(false);
    soundFx.playCoin();
    pushToast({
      title: 'Kalibrasi Rig Disimpan',
      description: `Offset sendi ${blueprint.name} langsung aktif di Arena, Toko & Hub.`,
      tone: 'sukses',
    });
  };

  const handleResetBoneCalibration = (boneId: string) => {
    soundFx.playClick();
    setDraftOverrides((prev) => {
      const next = { ...prev };
      delete next[boneId];
      return next;
    });
    setHasUnsavedChanges(true);
  };

  const handleResetAllCalibration = () => {
    soundFx.playClick();
    setDraftOverrides({});
    resetSubjectCalibration(subjectId);
    setHasUnsavedChanges(false);
    pushToast({
      title: 'Kalibrasi Direset',
      description: `Semua sendi ${blueprint.name} dikembalikan ke posisi standar.`,
      tone: 'info',
    });
  };

  const selectedBone = useMemo(
    () => blueprint.bones.find((b) => b.id === selectedBoneId) ?? blueprint.bones[0],
    [blueprint.bones, selectedBoneId]
  );

  const selectedBaseBone = useMemo(
    () => baseBlueprint.bones.find((b) => b.id === selectedBone.id) ?? baseBlueprint.bones[0],
    [baseBlueprint.bones, selectedBone.id]
  );

  const detachableBones = useMemo(
    () => blueprint.bones.filter((b) => b.detachable),
    [blueprint.bones]
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#060911]/88 p-2 sm:p-4 backdrop-blur-sm">
      <div className="flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border-2 border-[#273248] bg-[#0B1120] text-[#F1F5F9] shadow-[0_28px_80px_rgba(0,0,0,0.75)]">
        {/* Top Studio Header */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E293B] bg-[#0F172A] px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-extrabold tracking-tight text-white sm:text-xl">
              Lab Rig Modular &amp; Ragdoll Cel-Shading
            </h2>
            <p className="text-xs text-[#94A3B8]">
              {blueprint.name} · {blueprint.bones.length} tulang FK · Shader{' '}
              {shaderBackend === 'webgl2' ? 'WebGL2 GLSL' : 'Canvas2D'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                toggleRigDebugOverlay();
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                rigDebugOverlay
                  ? 'border-[#2DD4BF] bg-[#134E4A]/55 text-[#99F6E4]'
                  : 'border-[#334155] bg-[#1E293B] text-[#CBD5E1] hover:border-[#38BDF8] hover:text-white'
              }`}
            >
              <Crosshair className="h-3.5 w-3.5" />
              Debug Global: {rigDebugOverlay ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#334155] bg-[#1E293B] px-3 py-1.5 text-xs font-bold text-[#E2E8F0] transition-colors hover:border-[#FACC15] hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
              Tutup
            </button>
          </div>
        </header>

        {/* Character / Monster Switcher Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-[#1E293B] bg-[#0D1424] px-4 py-2 sm:px-5">
          {SUBJECT_ORDER.map((item) => {
            const active = subjectId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  setSubjectId(item.id);
                }}
                className={`flex shrink-0 items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? 'border-[#FACC15] bg-[#1E293B] text-[#FEF08A]'
                    : 'border-[#1E293B] bg-[#0B1120] text-[#94A3B8] hover:border-[#334155] hover:text-[#E2E8F0]'
                }`}
              >
                <span>{item.short}</span>
                <span className="font-mono-num text-[10px] font-semibold opacity-70">
                  {item.tag}
                </span>
              </button>
            );
          })}
        </div>

        {/* Main 2-Column Studio Body */}
        <div className="grid flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-[1fr_340px]">
          {/* LEFT: Interactive WebGL2 Cel-Shaded Ragdoll & FK Stage */}
          <div className="relative flex flex-col justify-between bg-[#090E1A] p-3 sm:p-4">
            {/* Stage Top Action Bar */}
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {(
                  [
                    { id: 'ragdoll', label: 'Ragdoll Fisika' },
                    { id: 'active_ragdoll', label: 'Active Ragdoll' },
                    { id: 'animation', label: 'Animasi FK' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      setSimMode(m.id);
                      if (m.id === 'ragdoll') {
                        applyRagdollImpulse(ragdollRef.current, blueprint, 0.25, -0.35, 0.55);
                      }
                    }}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                      simMode === m.id
                        ? 'border-[#38BDF8] bg-[#0C4A6E]/55 text-[#E0F2FE]'
                        : 'border-[#1E293B] bg-[#111827] text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    setShowGizmos((v) => !v);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                    showGizmos
                      ? 'border-[#2DD4BF] bg-[#134E4A]/50 text-[#99F6E4]'
                      : 'border-[#1E293B] bg-[#111827] text-[#94A3B8] hover:text-white'
                  }`}
                >
                  <Bone className="h-3.5 w-3.5" />
                  Tulang &amp; Anchor
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    setCelEnabled((v) => !v);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                    celEnabled
                      ? 'border-[#FACC15] bg-[#713F12]/45 text-[#FEF08A]'
                      : 'border-[#1E293B] bg-[#111827] text-[#94A3B8] hover:text-white'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Cel-Shader: {celEnabled ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>

            {/* Interactive Canvas Viewport */}
            <div className="relative mx-auto aspect-[640/460] w-full max-w-[740px] overflow-hidden rounded-xl border border-[#1E293B] bg-[radial-gradient(circle_at_50%_38%,#1B2840_0%,#0B1120_72%,#070B14_100%)] shadow-inner">
              {/* Subtle drafting grid */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-20"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, #334155 1px, transparent 1px), linear-gradient(to bottom, #334155 1px, transparent 1px)',
                  backgroundSize: '32px 32px',
                }}
              />

              {/* WebGL2 Cel-Shaded Output Canvas */}
              <canvas
                ref={glCanvasRef}
                width={STAGE_CANVAS_W}
                height={STAGE_CANVAS_H}
                className="absolute inset-0 h-full w-full"
              />

              {/* Interactive Bone Gizmo & Pointer Hit Canvas */}
              <canvas
                ref={gizmoCanvasRef}
                width={STAGE_CANVAS_W}
                height={STAGE_CANVAS_H}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                onPointerLeave={() => {
                  hoveredBoneIdRef.current = null;
                  setHoveredBoneLabel(null);
                }}
                className={`absolute inset-0 h-full w-full touch-none ${
                  hoveredBoneLabel ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
                }`}
              />

              {/* Lightweight Corner Readout (selected bone or drag cue) */}
              <div className="pointer-events-none absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[11px] font-semibold text-[#94A3B8]">
                <span>
                  {hoveredBoneLabel
                    ? simMode === 'animation'
                      ? `Klik pilih tulang: ${hoveredBoneLabel}`
                      : `Tarik tulang: ${hoveredBoneLabel}`
                    : simMode === 'animation'
                    ? `Terpilih: ${selectedBone.label} · Klik tulang di kanvas untuk kalibrasi`
                    : 'Seret bagian tubuh mana saja untuk menguji sendi & ragdoll'}
                </span>
                <span className="font-mono-num text-[#CBD5E1]">
                  {detachedIds.length > 0
                    ? `Part-Break: ${detachedIds.length}/${detachableBones.length}`
                    : `${blueprint.bones.length} sendi terkunci`}
                </span>
              </div>
            </div>

            {/* Quick Physics Action Footer */}
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleImpulse}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#EA580C]/70 bg-[#9A3412]/40 px-3 py-1.5 text-xs font-bold text-[#FED7AA] transition-colors hover:bg-[#9A3412]/70 cursor-pointer"
              >
                <Wind className="h-3.5 w-3.5" />
                Hantam / Dorong
              </button>
              <button
                type="button"
                onClick={handleDropTest}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#38BDF8]/60 bg-[#075985]/40 px-3 py-1.5 text-xs font-bold text-[#BAE6FD] transition-colors hover:bg-[#075985]/70 cursor-pointer"
              >
                <Play className="h-3.5 w-3.5" />
                Jatuhkan Ragdoll
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  resetRagdoll(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#334155] bg-[#1E293B] px-3 py-1.5 text-xs font-bold text-[#E2E8F0] transition-colors hover:border-[#94A3B8] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Rig
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  setRageTint((v) => !v);
                }}
                className={`ml-auto inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  rageTint
                    ? 'border-[#EF4444] bg-[#7F1D1D]/55 text-[#FECACA]'
                    : 'border-[#334155] bg-[#111827] text-[#94A3B8] hover:text-white'
                }`}
              >
                <Flame className="h-3.5 w-3.5" />
                Aura Rage
              </button>
            </div>
          </div>

          {/* RIGHT: Clean 2-Tab Inspector Panel (Kalibrasi Sendi + Simulasi & Shader) */}
          <aside className="flex flex-col gap-3.5 border-t border-[#1E293B] bg-[#0F172A] p-4 lg:border-l lg:border-t-0">
            {/* Inspector Mode Tabs */}
            <div className="grid grid-cols-2 gap-1 rounded-lg border border-[#1E293B] bg-[#0B1120] p-1">
              <button
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  setInspectorTab('kalibrasi');
                  setShowGizmos(true);
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  inspectorTab === 'kalibrasi'
                    ? 'bg-[#1E293B] text-[#FEF08A] shadow-sm'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                <Sliders className="h-3.5 w-3.5" />
                Kalibrasi Sendi
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  setInspectorTab('simulasi');
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  inspectorTab === 'simulasi'
                    ? 'bg-[#1E293B] text-[#E0F2FE] shadow-sm'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                Simulasi &amp; Shader
              </button>
            </div>

            {inspectorTab === 'kalibrasi' ? (
              <div className="flex flex-1 flex-col gap-3.5">
                {/* Bone Picker List */}
                <section>
                  <div className="mb-1.5 flex items-center justify-between">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#94A3B8]">
                      Pilih Tulang ({blueprint.bones.length})
                    </h3>
                    <span className="font-mono-num text-[10px] font-semibold text-[#64748B]">
                      {selectedBone.parentId ? `Induk: ${selectedBone.parentId}` : 'Akar (Root)'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {blueprint.bones.map((b) => {
                      const active = b.id === selectedBone.id;
                      const isEdited = Boolean(draftOverrides[b.id]);
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => {
                            soundFx.playClick();
                            setSelectedBoneId(b.id);
                            setShowGizmos(true);
                          }}
                          className={`flex items-center justify-between gap-1 rounded-lg border px-2.5 py-1.5 text-left text-[11px] font-bold transition-colors cursor-pointer ${
                            active
                              ? 'border-[#FACC15] bg-[#1E293B] text-[#FEF08A]'
                              : 'border-[#1E293B] bg-[#0B1120] text-[#CBD5E1] hover:border-[#334155]'
                          }`}
                        >
                          <span className="truncate">{b.label}</span>
                          {isEdited && (
                            <span className="shrink-0 font-mono-num text-[10px] text-[#2DD4BF]">
                              *
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Live Calibration Sliders */}
                <section className="space-y-2.5 border-t border-[#1E293B] pt-3 text-xs">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#FACC15]">
                      {selectedBone.label}
                    </h3>
                    <button
                      type="button"
                      onClick={() => handleResetBoneCalibration(selectedBone.id)}
                      className="text-[11px] font-bold text-[#38BDF8] hover:underline cursor-pointer"
                    >
                      Reset Tulang
                    </button>
                  </div>

                  {/* Socket X & Y (Parent connection offset) */}
                  <div className={selectedBone.parentId ? '' : 'opacity-45'}>
                    <div className="mb-1 flex justify-between text-[#CBD5E1]">
                      <span>Socket X (Induk)</span>
                      <span className="font-mono-num font-bold text-[#F59E0B]">
                        {selectedBone.socketX.toFixed(0)} px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-90}
                      max={90}
                      step={1}
                      disabled={!selectedBone.parentId}
                      value={selectedBone.socketX}
                      onChange={(e) =>
                        updateBoneOverride(selectedBone.id, { socketX: Number(e.target.value) })
                      }
                      className="w-full accent-[#F59E0B] cursor-pointer disabled:cursor-not-allowed"
                    />
                  </div>

                  <div className={selectedBone.parentId ? '' : 'opacity-45'}>
                    <div className="mb-1 flex justify-between text-[#CBD5E1]">
                      <span>Socket Y (Induk)</span>
                      <span className="font-mono-num font-bold text-[#F59E0B]">
                        {selectedBone.socketY.toFixed(0)} px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-120}
                      max={80}
                      step={1}
                      disabled={!selectedBone.parentId}
                      value={selectedBone.socketY}
                      onChange={(e) =>
                        updateBoneOverride(selectedBone.id, { socketY: Number(e.target.value) })
                      }
                      className="w-full accent-[#F59E0B] cursor-pointer disabled:cursor-not-allowed"
                    />
                  </div>

                  {/* Anchor U & V (Sprite pivot origin) */}
                  <div>
                    <div className="mb-1 flex justify-between text-[#CBD5E1]">
                      <span>Anchor Pivot U (Horizontal)</span>
                      <span className="font-mono-num font-bold text-[#2DD4BF]">
                        {selectedBone.anchorU.toFixed(2)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.01}
                      value={selectedBone.anchorU}
                      onChange={(e) =>
                        updateBoneOverride(selectedBone.id, { anchorU: Number(e.target.value) })
                      }
                      className="w-full accent-[#2DD4BF] cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="mb-1 flex justify-between text-[#CBD5E1]">
                      <span>Anchor Pivot V (Vertikal)</span>
                      <span className="font-mono-num font-bold text-[#2DD4BF]">
                        {selectedBone.anchorV.toFixed(2)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.01}
                      value={selectedBone.anchorV}
                      onChange={(e) =>
                        updateBoneOverride(selectedBone.id, { anchorV: Number(e.target.value) })
                      }
                      className="w-full accent-[#2DD4BF] cursor-pointer"
                    />
                  </div>

                  {/* Rest Angle */}
                  <div>
                    <div className="mb-1 flex justify-between text-[#CBD5E1]">
                      <span>Sudut Istirahat (Rest Angle)</span>
                      <span className="font-mono-num font-bold text-[#FACC15]">
                        {selectedBone.restAngle.toFixed(0)}°
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      step={1}
                      value={selectedBone.restAngle}
                      onChange={(e) =>
                        updateBoneOverride(selectedBone.id, { restAngle: Number(e.target.value) })
                      }
                      className="w-full accent-[#FACC15] cursor-pointer"
                    />
                  </div>

                  {/* Sprite Box Width & Height */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <div className="mb-1 flex justify-between text-[#CBD5E1]">
                        <span>Lebar</span>
                        <span className="font-mono-num font-bold text-[#E2E8F0]">
                          {Math.round(selectedBone.width)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={Math.max(24, Math.round(selectedBaseBone.width * 0.55))}
                        max={Math.min(200, Math.round(selectedBaseBone.width * 1.55))}
                        step={1}
                        value={selectedBone.width}
                        onChange={(e) =>
                          updateBoneOverride(selectedBone.id, { width: Number(e.target.value) })
                        }
                        className="w-full accent-[#38BDF8] cursor-pointer"
                      />
                    </div>
                    <div>
                      <div className="mb-1 flex justify-between text-[#CBD5E1]">
                        <span>Tinggi</span>
                        <span className="font-mono-num font-bold text-[#E2E8F0]">
                          {Math.round(selectedBone.height)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={Math.max(24, Math.round(selectedBaseBone.height * 0.55))}
                        max={Math.min(200, Math.round(selectedBaseBone.height * 1.55))}
                        step={1}
                        value={selectedBone.height}
                        onChange={(e) =>
                          updateBoneOverride(selectedBone.id, { height: Number(e.target.value) })
                        }
                        className="w-full accent-[#38BDF8] cursor-pointer"
                      />
                    </div>
                  </div>
                </section>

                {/* Save / Reset Actions */}
                <div className="mt-auto space-y-2 border-t border-[#1E293B] pt-3">
                  <button
                    type="button"
                    onClick={handleSaveCalibration}
                    className={`flex w-full items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-extrabold transition-colors cursor-pointer ${
                      hasUnsavedChanges
                        ? 'border-[#FACC15] bg-[#CA8A04] text-[#090D16] hover:bg-[#EAB308]'
                        : 'border-[#16A34A]/70 bg-[#14532D]/60 text-[#BBF7D0] hover:bg-[#14532D]'
                    }`}
                  >
                    <Save className="h-3.5 w-3.5" />
                    {hasUnsavedChanges ? 'Simpan Kalibrasi ke Game' : 'Kalibrasi Tersimpan'}
                  </button>
                  <button
                    type="button"
                    onClick={handleResetAllCalibration}
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#334155] bg-[#0B1120] px-3 py-1.5 text-xs font-bold text-[#94A3B8] transition-colors hover:border-[#F87171] hover:text-[#FCA5A5] cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset Semua Sendi {blueprint.name}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-1 flex-col gap-4">
                {/* Section 1: Animation Clip Selector */}
                <section>
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#94A3B8]">
                      Pose / Klip Animasi
                    </h3>
                    <span className="text-[11px] font-semibold text-[#64748B]">
                      {simMode === 'ragdoll' ? 'Aktif di FK / Active' : 'Aktif'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {ANIM_CLIPS.map((clip) => {
                      const active = animClip === clip.id && simMode !== 'ragdoll';
                      return (
                        <button
                          key={clip.id}
                          type="button"
                          onClick={() => {
                            soundFx.playClick();
                            setAnimClip(clip.id);
                            if (simMode === 'ragdoll') {
                              setSimMode('active_ragdoll');
                            }
                          }}
                          className={`rounded-lg border px-2 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                            active
                              ? 'border-[#FACC15] bg-[#1E293B] text-[#FEF08A]'
                              : 'border-[#1E293B] bg-[#0B1120] text-[#CBD5E1] hover:border-[#334155]'
                          }`}
                        >
                          {clip.label}
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Section 2: Modular Part-Break Detachment Test */}
                <section className="border-t border-[#1E293B] pt-3.5">
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#94A3B8]">
                      <Hammer className="h-3.5 w-3.5 text-[#FACC15]" />
                      Tes Part-Break (Lepas Objek)
                    </h3>
                    {detachedIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          soundFx.playClick();
                          resetRagdoll(false);
                        }}
                        className="text-[11px] font-bold text-[#38BDF8] hover:underline cursor-pointer"
                      >
                        Pasang Ulang
                      </button>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    {detachableBones.map((b) => {
                      const isDetached = detachedIds.includes(b.id);
                      return (
                        <button
                          key={b.id}
                          type="button"
                          disabled={isDetached}
                          onClick={() => handleDetachPart(b.id)}
                          className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs font-bold transition-colors ${
                            isDetached
                              ? 'border-[#7F1D1D]/60 bg-[#450A0A]/35 text-[#FCA5A5] cursor-not-allowed'
                              : 'border-[#334155] bg-[#0B1120] text-[#E2E8F0] hover:border-[#FACC15] hover:bg-[#1E293B] cursor-pointer'
                          }`}
                        >
                          <span className="truncate">{b.label}</span>
                          <span className="shrink-0 text-[11px] font-semibold">
                            {isDetached ? 'Terlepas' : 'Pecahkan'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Section 3: Live GLSL Cel-Shading Shader Parameters */}
                <section className="border-t border-[#1E293B] pt-3.5">
                  <div className="mb-2.5 flex items-center justify-between">
                    <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#94A3B8]">
                      <Sun className="h-3.5 w-3.5 text-[#FACC15]" />
                      Parameter Cel-Shader
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.playClick();
                        setShowJointBridges((v) => !v);
                      }}
                      className={`rounded border px-2 py-0.5 text-[10px] font-bold transition-colors cursor-pointer ${
                        showJointBridges
                          ? 'border-[#2DD4BF]/60 bg-[#134E4A]/40 text-[#99F6E4]'
                          : 'border-[#334155] bg-[#0B1120] text-[#94A3B8]'
                      }`}
                    >
                      Sendi AO: {showJointBridges ? 'ON' : 'OFF'}
                    </button>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div>
                      <div className="mb-1 flex justify-between text-[#CBD5E1]">
                        <span>Arah Cahaya Global</span>
                        <span className="font-mono-num font-bold text-[#FACC15]">
                          {lightAngleDeg}°
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-180}
                        max={180}
                        step={5}
                        value={lightAngleDeg}
                        onChange={(e) => setLightAngleDeg(Number(e.target.value))}
                        className="w-full accent-[#FACC15] cursor-pointer"
                      />
                    </div>

                    <div>
                      <div className="mb-1 flex justify-between text-[#CBD5E1]">
                        <span>Tebal Garis Tinta (Siluet)</span>
                        <span className="font-mono-num font-bold text-[#FACC15]">
                          {outlineWidth.toFixed(1)} px
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={4.5}
                        step={0.2}
                        value={outlineWidth}
                        onChange={(e) => setOutlineWidth(Number(e.target.value))}
                        className="w-full accent-[#FACC15] cursor-pointer"
                      />
                    </div>

                    <div>
                      <div className="mb-1 flex justify-between text-[#CBD5E1]">
                        <span>Intensitas Rim Light</span>
                        <span className="font-mono-num font-bold text-[#FACC15]">
                          {Math.round(rimStrength * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={rimStrength}
                        onChange={(e) => setRimStrength(Number(e.target.value))}
                        className="w-full accent-[#FACC15] cursor-pointer"
                      />
                    </div>

                    <div>
                      <div className="mb-1 flex justify-between text-[#CBD5E1]">
                        <span>Jumlah Band Cel-Shading</span>
                        <span className="font-mono-num font-bold text-[#FACC15]">
                          {celBands} tingkat
                        </span>
                      </div>
                      <input
                        type="range"
                        min={2}
                        max={6}
                        step={1}
                        value={celBands}
                        onChange={(e) => setCelBands(Number(e.target.value))}
                        className="w-full accent-[#FACC15] cursor-pointer"
                      />
                    </div>
                  </div>
                </section>
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
};
