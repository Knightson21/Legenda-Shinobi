import React, { useEffect, useMemo, useRef, useState } from 'react';
import { shinobi3dPool } from '../../game/shinobi3dRendererPool';
import type { Shinobi3DVisualSpec } from '../../game/shinobi3dTypes';
import type { RigAnimState } from './shinobiRigEngine';

export interface Shinobi3DCanvasProps {
  spec: Shinobi3DVisualSpec;
  animState: RigAnimState;
  facing: 'right' | 'left';
  widthPx: number;
  heightPx: number;
  portraitOnly: boolean;
  isStatic: boolean;
  worldOffsetX: number;
  replayKey: number;
  showGuides: boolean;
}

function serializeSpecKey(spec: Shinobi3DVisualSpec): string {
  const app = spec.appearance;
  const mod = spec.modularVisuals;
  return [
    app.gender,
    app.hairStyle,
    app.hairColor,
    app.skinColor,
    app.headbandColor,
    app.headbandStyle ?? 'dahi',
    app.headgear ?? 'tidak_ada',
    app.faceStyle ?? 0,
    app.eyeColor ?? '',
    app.faceAccessory ?? 'tidak_ada',
    app.armorStyle ?? 'standar',
    spec.outfitPrimary,
    spec.outfitAccent,
    spec.weaponStyle,
    spec.backStyle,
    spec.bloodlineColor ?? '',
    spec.element ?? '',
    spec.vambraceStyle,
    spec.vambracePrimary,
    spec.vambraceAccent,
    spec.greavesStyle,
    spec.greavesPrimary,
    spec.greavesAccent,
    spec.headgearPrimary ?? '',
    spec.headgearAccent ?? '',
    spec.weaponPrimary ?? '',
    spec.weaponAccent ?? '',
    spec.weaponAura ?? '',
    spec.backPrimary ?? '',
    spec.backAccent ?? '',
    spec.outfitAura ?? '',
    spec.ringColor ?? '',
    spec.headgearTier ?? '',
    spec.bodyTier ?? '',
    spec.vambraceTier ?? '',
    spec.greavesTier ?? '',
    spec.weaponTier ?? '',
    spec.hideHeadgear ? 'H1' : 'H0',
    spec.reincarnationCount,
    spec.expression,
    spec.silhouetteMode ? 'S1' : 'S0',
    spec.hitFlash ? 'F1' : 'F0',
    spec.isDead ? 'D1' : 'D0',
    spec.viewMode,
    mod?.shoulderStyle ?? '',
    mod?.shoulderPrimary ?? '',
    mod?.shoulderSecondary ?? '',
    mod?.shoulderAccent ?? '',
    mod?.shoulderFinish ?? '',
    mod?.waistStyle ?? '',
    mod?.waistPrimary ?? '',
    mod?.waistSecondary ?? '',
    mod?.waistAccent ?? '',
    mod?.waistFinish ?? '',
    mod?.chestFinish ?? '',
    mod?.armsFinish ?? '',
    mod?.legsFinish ?? '',
    mod?.headFinish ?? '',
    mod?.backFinish ?? '',
    mod?.weaponFinish ?? '',
    mod?.auraStyle ?? '',
    mod?.auraPrimary ?? '',
    mod?.auraAccent ?? '',
  ].join('|');
}

export const Shinobi3DCanvas: React.FC<Shinobi3DCanvasProps> = ({
  spec,
  animState,
  facing,
  widthPx,
  heightPx,
  portraitOnly,
  isStatic,
  worldOffsetX,
  replayKey,
  showGuides,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const handleIdRef = useRef<number | null>(null);
  const [webglReady, setWebglReady] = useState(true);

  const specKey = useMemo(() => serializeSpecKey(spec), [spec]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!shinobi3dPool.isAvailable()) {
      setWebglReady(false);
      return;
    }

    const id = shinobi3dPool.register({
      targetCanvas: canvas,
      widthPx,
      heightPx,
      portraitOnly,
      facing,
      animState,
      isStatic,
      worldOffsetX,
      replayKey,
      spec,
      specKey,
    });
    handleIdRef.current = id;

    return () => {
      if (handleIdRef.current !== null) {
        shinobi3dPool.unregister(handleIdRef.current);
        handleIdRef.current = null;
      }
    };
    // Register once on mount; subsequent prop changes flow through pool.update()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (handleIdRef.current === null) return;
    shinobi3dPool.update(handleIdRef.current, {
      widthPx,
      heightPx,
      portraitOnly,
      facing,
      animState,
      isStatic,
      worldOffsetX,
      replayKey,
      spec,
      specKey,
    });
  }, [
    widthPx,
    heightPx,
    portraitOnly,
    facing,
    animState,
    isStatic,
    worldOffsetX,
    replayKey,
    spec,
    specKey,
  ]);

  if (!webglReady) {
    return (
      <div
        className="flex items-center justify-center rounded-lg border border-slate-700/40 bg-slate-900/60 text-center text-[10px] font-semibold text-slate-300"
        style={{ width: widthPx, height: heightPx }}
      >
        3D WebGL
      </div>
    );
  }

  // Tall-Anime proportion guide ruler markers (0H ground to 7.3H Female / 7.4H Male crown)
  const topLabel = spec.appearance.gender === 'wanita' ? '7.3H' : '7.4H';
  const guideMarks = [
    { h: topLabel, pct: 8 },
    { h: '6.3H', pct: 20 },
    { h: '5.0H', pct: 36 },
    { h: '4.0H', pct: 48 },
    { h: '2.2H', pct: 70 },
    { h: '0.0H', pct: 92 },
  ];

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isStatic || handleIdRef.current === null) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    // Reference eye anchor inside viewport (upper-center on full body, center on portrait closeup)
    const eyeAnchorY = portraitOnly ? 0.46 : 0.19;
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2.1;
    const ny = ((e.clientY - rect.top) / rect.height - eyeAnchorY) * (portraitOnly ? 2.2 : 1.75);
    shinobi3dPool.setPointerGaze(handleIdRef.current, nx, ny, true);
  };

  const handlePointerLeave = () => {
    if (handleIdRef.current === null) return;
    shinobi3dPool.setPointerGaze(handleIdRef.current, 0, 0, false);
  };

  return (
    <div
      className="relative inline-block select-none"
      style={{ width: widthPx, height: heightPx }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
        style={{ width: widthPx, height: heightPx }}
        aria-hidden="true"
      />

      {showGuides && !portraitOnly && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
        >
          {/* Vertical center plumb line */}
          <div className="absolute top-[8%] bottom-[8%] left-1/2 w-px -translate-x-1/2 border-l border-dashed border-amber-500/65" />
          {/* 6.5-Head horizontal landmarks */}
          {guideMarks.map((mark) => (
            <div
              key={mark.h}
              className="absolute inset-x-1 flex items-center justify-between border-t border-dashed border-sky-500/45"
              style={{ top: `${mark.pct}%` }}
            >
              <span className="bg-slate-900/75 px-1 text-[8px] font-bold text-amber-300">
                {mark.h}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
