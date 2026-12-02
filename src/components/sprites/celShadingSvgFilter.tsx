import React from 'react';

export interface UnifiedCelShaderDefsProps {
  /** Unique filter ID suffix (from useId) */
  uid: string;
  /** Unified outer dark-ink silhouette color fusing modular body parts */
  inkColor?: string;
  /** Subtle directional anime rim highlight tint */
  rimColor?: string;
  /** Dynamic directional rim highlight opacity (default 0.38, boosted during Chakra Charged / Overdrive) */
  rimOpacity?: number;
  /** Outer contour radius in SVG user units (default 1.35) */
  outlineRadius?: number;
  /** Directional rim offset X (negative = top-left light) */
  rimDx?: number;
  /** Directional rim offset Y */
  rimDy?: number;
  /** Visual shading mode: 'cel' (crisp anime steps) or 'painterly' (smooth semi-realistic gradients + fine tinted contour) */
  renderStyle?: 'cel' | 'painterly';
}

/**
 * Reusable SVG Composite Shading Filter Graph for live gameplay modular rigs.
 * Supports both classic stepped cel-shading (monsters/legacy) and smooth semi-realistic
 * painterly shading with fine tinted outer contour & luminous directional rim highlight.
 */
export const UnifiedCelShaderDefs: React.FC<UnifiedCelShaderDefsProps> = ({
  uid,
  inkColor = '#0E1320',
  rimColor = '#E0F2FE',
  rimOpacity = 0.38,
  outlineRadius = 1.35,
  rimDx = -1.6,
  rimDy = -1.4,
  renderStyle = 'cel',
}) => {
  const clampedRimOpacity = Math.max(0.18, Math.min(0.78, rimOpacity));
  const isPainterly = renderStyle === 'painterly';
  const effectiveRadius = isPainterly ? Math.max(0.35, outlineRadius * 0.62) : outlineRadius;
  const inkOpacity = isPainterly ? 0.84 : 0.96;

  return (
    <>
      {/* Standard Unified Shading Filter (Painterly Semi-Realistic or Classic Cel) */}
      <filter
        id={`cel_${uid}`}
        x="-14%"
        y="-14%"
        width="128%"
        height="128%"
        colorInterpolationFilters="sRGB"
      >
        {/* 1. Unified outer silhouette contour fusing overlapping modular parts */}
        <feMorphology
          in="SourceAlpha"
          operator="dilate"
          radius={effectiveRadius}
          result="dilated"
        />
        <feFlood floodColor={inkColor} floodOpacity={inkOpacity} result="inkFlood" />
        <feComposite in="inkFlood" in2="dilated" operator="in" result="outerInk" />

        {/* 2. Smooth painterly tonal curve (preserves soft skin/fabric gradients) vs stepped cel curve */}
        <feComponentTransfer in="SourceGraphic" result="celShaded">
          {isPainterly ? (
            <>
              <feFuncR type="table" tableValues="0 0.04 0.14 0.31 0.52 0.73 0.90 1" />
              <feFuncG type="table" tableValues="0 0.04 0.14 0.30 0.51 0.72 0.90 1" />
              <feFuncB type="table" tableValues="0 0.05 0.16 0.33 0.53 0.74 0.91 1" />
            </>
          ) : (
            <>
              <feFuncR type="table" tableValues="0 0.07 0.21 0.43 0.68 0.89 1" />
              <feFuncG type="table" tableValues="0 0.07 0.21 0.43 0.68 0.89 1" />
              <feFuncB type="table" tableValues="0 0.09 0.24 0.46 0.71 0.91 1" />
            </>
          )}
        </feComponentTransfer>

        {/* 3. Shared directional anime rim highlight along lit silhouette edge */}
        <feOffset in="SourceAlpha" dx={-rimDx} dy={-rimDy} result="shiftedAlpha" />
        <feComposite
          in="SourceAlpha"
          in2="shiftedAlpha"
          operator="out"
          result="rimEdgeMask"
        />
        <feFlood floodColor={rimColor} floodOpacity={clampedRimOpacity} result="rimFlood" />
        <feComposite in="rimFlood" in2="rimEdgeMask" operator="in" result="rimLight" />

        <feMerge>
          <feMergeNode in="outerInk" />
          <feMergeNode in="celShaded" />
          <feMergeNode in="rimLight" />
        </feMerge>
      </filter>

      {/* Rage Phase Unified Cel-Shader (heated crimson-amber shift + outer ink) */}
      <filter
        id={`cel_rage_${uid}`}
        x="-14%"
        y="-14%"
        width="128%"
        height="128%"
        colorInterpolationFilters="sRGB"
      >
        <feMorphology
          in="SourceAlpha"
          operator="dilate"
          radius={outlineRadius + 0.2}
          result="dilated"
        />
        <feFlood floodColor="#2A0909" floodOpacity="0.98" result="inkFlood" />
        <feComposite in="inkFlood" in2="dilated" operator="in" result="outerInk" />
        <feColorMatrix
          in="SourceGraphic"
          type="matrix"
          values="1.24 0.08 0 0 0.06  0.04 0.90 0 0 -0.02  0 0 0.84 0 -0.03  0 0 0 1 0"
          result="rageTone"
        />
        <feOffset in="SourceAlpha" dx={-rimDx} dy={-rimDy} result="shiftedAlpha" />
        <feComposite in="SourceAlpha" in2="shiftedAlpha" operator="out" result="rimEdgeMask" />
        <feFlood floodColor="#FB923C" floodOpacity="0.52" result="rimFlood" />
        <feComposite in="rimFlood" in2="rimEdgeMask" operator="in" result="rimLight" />
        <feMerge>
          <feMergeNode in="outerInk" />
          <feMergeNode in="rageTone" />
          <feMergeNode in="rimLight" />
        </feMerge>
      </filter>

      {/* Critical Overdrive Unified Cel-Shader (crimson-violet overdrive + outer ink) */}
      <filter
        id={`cel_crit_${uid}`}
        x="-14%"
        y="-14%"
        width="128%"
        height="128%"
        colorInterpolationFilters="sRGB"
      >
        <feMorphology
          in="SourceAlpha"
          operator="dilate"
          radius={outlineRadius + 0.35}
          result="dilated"
        />
        <feFlood floodColor="#220718" floodOpacity="0.98" result="inkFlood" />
        <feComposite in="inkFlood" in2="dilated" operator="in" result="outerInk" />
        <feColorMatrix
          in="SourceGraphic"
          type="matrix"
          values="1.36 0.12 0.05 0 0.09  0 0.78 0.04 0 -0.04  0.14 0 1.08 0 0.04  0 0 0 1 0"
          result="critTone"
        />
        <feOffset in="SourceAlpha" dx={-rimDx} dy={-rimDy} result="shiftedAlpha" />
        <feComposite in="SourceAlpha" in2="shiftedAlpha" operator="out" result="rimEdgeMask" />
        <feFlood floodColor="#F43F5E" floodOpacity="0.6" result="rimFlood" />
        <feComposite in="rimFlood" in2="rimEdgeMask" operator="in" result="rimLight" />
        <feMerge>
          <feMergeNode in="outerInk" />
          <feMergeNode in="critTone" />
          <feMergeNode in="rimLight" />
        </feMerge>
      </filter>

      {/* Pure White Ninja Saga Flash Hit-Flash */}
      <filter id={`cel_hit_${uid}`} x="-10%" y="-10%" width="120%" height="120%">
        <feColorMatrix
          type="matrix"
          values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0"
        />
      </filter>

      {/* Solid Silhouette Inspector Mode */}
      <filter id={`cel_sil_${uid}`} x="-10%" y="-10%" width="120%" height="120%">
        <feColorMatrix
          type="matrix"
          values="0 0 0 0 0.067  0 0 0 0 0.075  0 0 0 0 0.094  0 0 0 1 0"
        />
      </filter>
    </>
  );
};
