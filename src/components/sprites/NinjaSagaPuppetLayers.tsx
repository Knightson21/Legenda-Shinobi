import React from 'react';
import {
  NINJA_SAGA_COSTUME_BY_ID,
  type NinjaSagaCostumeId,
} from '../../game/ninjaSagaAssetCatalog';
import type {
  ExtractedCostumeParts,
  ExtractedHeadBundle,
  ExtractedSpriteSlice,
} from '../../game/ninjaSagaSpriteExtractor';
import type { EyeDynamics2DState } from '../../game/eyeDynamics2D';
import type { HighlightPartGroup } from '../../game/modularShapesLibrary';
import type { PivotMap, RigAnimState, RigPose } from './shinobiRigEngine';
import { Shinobi34Weapon, type Shinobi34VisualCtx } from './Shinobi34BodyParts';

/**
 * ============================================================================
 * NINJA SAGA CLASSIC 6.2-HEAD ARTICULATED PNG PUPPET RENDERER
 * ============================================================================
 * Mounts directly sliced transparent PNG body parts from the 18 original Ninja Saga
 * costume sets, original Male/Female 3/4 faces (with 30 FPS blink), curated hairstyles,
 * and 6-frame animated headgears directly onto the 15-bone 30 FPS FK rig.
 */

const NS_PART_SCALE = 0.86;
const NS_HEAD_SCALE = 0.54;

export interface NinjaSagaPuppetLayersProps {
  costumeId: NinjaSagaCostumeId;
  costumeParts: ExtractedCostumeParts;
  headBundle: ExtractedHeadBundle;
  showBackScroll: boolean;
  pose: RigPose;
  pivots: PivotMap;
  animState: RigAnimState;
  portraitOnly: boolean;
  isStatic: boolean;
  eyeDynamics: EyeDynamics2DState;
  visualCtx: Shinobi34VisualCtx;
  showParts: {
    head: boolean;
    torso: boolean;
    arms: boolean;
    legs: boolean;
    cloth: boolean;
  };
  partOpacity: (groups: HighlightPartGroup[]) => number | undefined;
  filterUrl?: string;
}

function segmentAngleFromDownDeg(dx: number, dy: number): number {
  return (Math.atan2(dy, dx) * 180) / Math.PI - 90;
}

interface LimbSpriteProps {
  slice?: ExtractedSpriteSlice;
  dx: number;
  dy: number;
  overlapTop?: number;
  overlapBottom?: number;
  scaleX?: number;
}

const LimbPngPart: React.FC<LimbSpriteProps> = ({
  slice,
  dx,
  dy,
  overlapTop = 5,
  overlapBottom = 4,
  scaleX = 1,
}) => {
  if (!slice) return null;
  const boneLen = Math.max(8, Math.hypot(dx, dy));
  const angle = segmentAngleFromDownDeg(dx, dy);
  const nativeH = slice.height * NS_PART_SCALE;
  const targetH = Math.max(nativeH, boneLen + overlapTop + overlapBottom);
  const heightRatio = targetH / Math.max(1, slice.height);
  const drawW = slice.width * Math.min(NS_PART_SCALE * 1.12, Math.max(NS_PART_SCALE * 0.92, heightRatio)) * scaleX;

  return (
    <g transform={`rotate(${angle.toFixed(2)})`}>
      <image
        href={slice.dataUrl}
        x={(-drawW * 0.5).toFixed(2)}
        y={(-overlapTop).toFixed(2)}
        width={drawW.toFixed(2)}
        height={targetH.toFixed(2)}
        preserveAspectRatio="none"
      />
    </g>
  );
};

interface HandSpriteProps {
  slice?: ExtractedSpriteSlice;
  offsetX?: number;
  offsetY?: number;
}

const HandPngPart: React.FC<HandSpriteProps> = ({ slice, offsetX = 0, offsetY = 0 }) => {
  if (!slice) return null;
  const w = slice.width * NS_PART_SCALE;
  const h = slice.height * NS_PART_SCALE;
  return (
    <image
      href={slice.dataUrl}
      x={(-w * 0.5 + offsetX).toFixed(2)}
      y={(-h * 0.32 + offsetY).toFixed(2)}
      width={w.toFixed(2)}
      height={h.toFixed(2)}
      preserveAspectRatio="xMidYMid meet"
    />
  );
};

interface ShoeSpriteProps {
  slice?: ExtractedSpriteSlice;
  counterRotDeg?: number;
}

const ShoePngPart: React.FC<ShoeSpriteProps> = ({ slice, counterRotDeg = 0 }) => {
  if (!slice) return null;
  const w = slice.width * NS_PART_SCALE * 1.04;
  const h = slice.height * NS_PART_SCALE * 1.04;
  return (
    <g transform={counterRotDeg !== 0 ? `rotate(${counterRotDeg.toFixed(2)})` : undefined}>
      <image
        href={slice.dataUrl}
        x={(-w * 0.34).toFixed(2)}
        y={(-h + 11.5).toFixed(2)}
        width={w.toFixed(2)}
        height={h.toFixed(2)}
        preserveAspectRatio="xMidYMid meet"
      />
    </g>
  );
};

export const NinjaSagaPuppetLayers: React.FC<NinjaSagaPuppetLayersProps> = ({
  costumeId,
  costumeParts,
  headBundle,
  showBackScroll,
  pose,
  pivots,
  animState,
  portraitOnly,
  isStatic,
  eyeDynamics,
  visualCtx,
  showParts,
  partOpacity,
  filterUrl,
}) => {
  const costumeDef = NINJA_SAGA_COSTUME_BY_ID[costumeId];
  const [sx, sy] = pivots.spine;
  const [hx, hy] = pivots.hip;
  const [nx, ny] = pivots.neck;
  const neckRelX = nx - sx;
  const neckRelY = ny - sy;

  // Far/forward-side arm (right_* in sheet, tucked behind chest edge & holding primary weapon)
  const farShX = pivots.farShoulder[0] - sx;
  const farShY = pivots.farShoulder[1] - sy;
  const farUpperDx = pivots.farElbow[0] - pivots.farShoulder[0];
  const farUpperDy = pivots.farElbow[1] - pivots.farShoulder[1];
  const farLowerDx = pivots.farHand[0] - pivots.farElbow[0];
  const farLowerDy = pivots.farHand[1] - pivots.farElbow[1];

  // Near/foreground arm (left_* in sheet with iconic Ninja Saga pauldron, drawn ON TOP of torso!)
  const nearShX = pivots.nearShoulder[0] - sx;
  const nearShY = pivots.nearShoulder[1] - sy;
  const nearUpperDx = pivots.nearElbow[0] - pivots.nearShoulder[0];
  const nearUpperDy = pivots.nearElbow[1] - pivots.nearShoulder[1];
  const nearLowerDx = pivots.nearHand[0] - pivots.nearElbow[0];
  const nearLowerDy = pivots.nearHand[1] - pivots.nearElbow[1];

  // Rear / trailing leg (right_* leg in sheet)
  const [farHipX, farHipY] = pivots.farHip;
  const farThighDx = pivots.farKnee[0] - pivots.farHip[0];
  const farThighDy = pivots.farKnee[1] - pivots.farHip[1];
  const farShinDx = 83 - pivots.farKnee[0];
  const farShinDy = 236 - pivots.farKnee[1];

  // Lead / foreground leg (left_* leg in sheet)
  const [nearHipX, nearHipY] = pivots.nearHip;
  const nearThighDx = pivots.nearKnee[0] - pivots.nearHip[0];
  const nearThighDy = pivots.nearKnee[1] - pivots.nearHip[1];
  const nearShinDx = 123 - pivots.nearKnee[0];
  const nearShinDy = 236 - pivots.nearKnee[1];

  // Upper body & lower body sprite geometry
  const upperSlice = costumeParts.upperBody;
  const lowerSlice = costumeParts.lowerBody;
  const backSlice = costumeParts.back;

  const upperW = upperSlice ? upperSlice.width * NS_PART_SCALE * 1.02 : 38;
  const upperH = upperSlice ? upperSlice.height * NS_PART_SCALE * 1.0 : 70;
  const lowerW = lowerSlice ? lowerSlice.width * NS_PART_SCALE * 1.02 : 40;
  const lowerH = lowerSlice ? lowerSlice.height * NS_PART_SCALE * 1.0 : 34;

  // Head & animated 6-frame headgear resolution (sleek 6.2H classic Ninja Saga scale)
  const { hairDef, frames, faceBundle } = headBundle;
  const animFrameIdx =
    frames.length > 1 && !isStatic
      ? Math.floor((pose.timeSec ?? 0) * (hairDef.animFps ?? 9)) % frames.length
      : 0;
  const activeHair = frames[animFrameIdx] ?? frames[0];

  const effectiveHeadScale = NS_HEAD_SCALE * (hairDef.scaleBoost ?? 1);
  const hairW = activeHair ? activeHair.width * effectiveHeadScale : 34;
  const hairH = activeHair ? activeHair.height * effectiveHeadScale : 38;
  const hairAnchorX = activeHair ? activeHair.faceCenterX * effectiveHeadScale : hairW * 0.5;
  const hairAnchorY = activeHair ? activeHair.chinY * effectiveHeadScale : hairH * 0.9;
  const headNudgeY = (hairDef.offsetY ?? 0) * 0.65;

  // Facial features overlay aligned onto the hair's detected face region
  const isBlinking =
    !isStatic && (eyeDynamics.blinkAmount > 0.55 || animState === 'dead' || animState === 'hit');
  const featuresSlice =
    hairDef.faceOverlayMode === 'eyes_only'
      ? faceBundle.featuresEyesOnly
      : faceBundle.featuresFull;
  const faceDrawW = activeHair
    ? activeHair.faceWidth * effectiveHeadScale * 1.03
    : 26;
  const faceAspect =
    faceBundle.fullFace.height / Math.max(1, faceBundle.fullFace.width);
  const faceDrawH = faceDrawW * faceAspect;
  // In right-facing flipped 3/4 space, eyes sit cleanly centered inside the sleek 6.2H face oval
  const faceOverlayX = -faceDrawW * 0.49;
  const faceOverlayY = -faceDrawH + 2 + headNudgeY;

  // Ankle stabilization: keep shoes flat on ground during grounded stances, natural toe-follow during stride/air poses
  const isAirPose =
    animState === 'aerial_leap' ||
    animState === 'backhop' ||
    animState === 'spin_kick' ||
    animState === 'run' ||
    animState === 'walk' ||
    animState === 'dead';
  const farShoeCounterRot = isAirPose ? 0 : -(pose.farLegRot + pose.farShinRot) * 0.72;
  const nearShoeCounterRot = isAirPose ? 0 : -(pose.nearLegRot + pose.nearShinRot) * 0.72;

  const isLongCoat = Boolean(costumeDef?.isLongCoatLower);

  return (
    <g filter={filterUrl}>
      <g transform={`translate(${pose.hipX.toFixed(2)}, ${pose.hipY.toFixed(2)})`}>
        {/* LAYER 1: NINJA SAGA BACK SCROLL (Torso Space) */}
        {showParts.cloth && showBackScroll && backSlice && (
          <g
            transform={`translate(${sx.toFixed(1)}, ${sy.toFixed(1)}) rotate(${pose.torsoRot.toFixed(2)})`}
            opacity={partOpacity(['cape_scarf'])}
          >
            <g transform="translate(-4, 2) rotate(-20)">
              <image
                href={backSlice.dataUrl}
                x={(-(backSlice.width * NS_PART_SCALE) * 0.5).toFixed(1)}
                y={(-(backSlice.height * NS_PART_SCALE) * 0.5).toFixed(1)}
                width={(backSlice.width * NS_PART_SCALE).toFixed(1)}
                height={(backSlice.height * NS_PART_SCALE).toFixed(1)}
                preserveAspectRatio="xMidYMid meet"
              />
            </g>
          </g>
        )}

        {/* LAYER 2: FAR/FORWARD ARM (Drawn behind chest edge, reaches forward with weapon!) */}
        {showParts.arms && (
          <g
            transform={`translate(${sx.toFixed(1)}, ${sy.toFixed(1)}) rotate(${pose.torsoRot.toFixed(2)})`}
            opacity={partOpacity(['lead_arm', 'weapon'])}
          >
            <g
              transform={`translate(${farShX.toFixed(1)}, ${farShY.toFixed(1)}) rotate(${pose.farUpperArmRot.toFixed(2)})`}
            >
              <LimbPngPart
                slice={costumeParts.rightUpperArm ?? costumeParts.leftUpperArm}
                dx={farUpperDx}
                dy={farUpperDy}
                overlapTop={6}
                overlapBottom={5}
              />
              <g
                transform={`translate(${farUpperDx.toFixed(1)}, ${farUpperDy.toFixed(1)}) rotate(${pose.farLowerArmRot.toFixed(2)})`}
              >
                <LimbPngPart
                  slice={costumeParts.rightLowerArm ?? costumeParts.leftLowerArm}
                  dx={farLowerDx}
                  dy={farLowerDy}
                  overlapTop={5}
                  overlapBottom={4}
                />
                <g transform={`translate(${farLowerDx.toFixed(1)}, ${farLowerDy.toFixed(1)})`}>
                  {!portraitOnly && <Shinobi34Weapon ctx={visualCtx} weaponRot={pose.weaponRot} />}
                  <HandPngPart slice={costumeParts.rightHand ?? costumeParts.leftHand} />
                </g>
              </g>
            </g>
          </g>
        )}

        {/* LAYER 3: REAR / TRAILING LEG + SHOE */}
        {!portraitOnly && showParts.legs && (
          <g
            transform={`translate(${farHipX.toFixed(1)}, ${farHipY.toFixed(1)}) rotate(${pose.farLegRot.toFixed(2)})`}
            opacity={partOpacity(['rear_leg'])}
          >
            <LimbPngPart
              slice={costumeParts.rightUpperLeg ?? costumeParts.leftUpperLeg}
              dx={farThighDx}
              dy={farThighDy}
              overlapTop={8}
              overlapBottom={6}
            />
            <g
              transform={`translate(${farThighDx.toFixed(1)}, ${farThighDy.toFixed(1)}) rotate(${pose.farShinRot.toFixed(2)})`}
            >
              <LimbPngPart
                slice={costumeParts.rightLowerLeg ?? costumeParts.leftLowerLeg}
                dx={farShinDx}
                dy={farShinDy}
                overlapTop={6}
                overlapBottom={4}
              />
              <g transform={`translate(${farShinDx.toFixed(1)}, ${farShinDy.toFixed(1)})`}>
                <ShoePngPart
                  slice={costumeParts.rightShoe ?? costumeParts.leftShoe}
                  counterRotDeg={farShoeCounterRot}
                />
              </g>
            </g>
          </g>
        )}

        {/* LAYER 4: LEAD / FOREGROUND LEG + SHOE */}
        {!portraitOnly && showParts.legs && (
          <g
            transform={`translate(${nearHipX.toFixed(1)}, ${nearHipY.toFixed(1)}) rotate(${pose.nearLegRot.toFixed(2)})`}
            opacity={partOpacity(['lead_leg'])}
          >
            <LimbPngPart
              slice={costumeParts.leftUpperLeg ?? costumeParts.rightUpperLeg}
              dx={nearThighDx}
              dy={nearThighDy}
              overlapTop={8}
              overlapBottom={6}
            />
            <g
              transform={`translate(${nearThighDx.toFixed(1)}, ${nearThighDy.toFixed(1)}) rotate(${pose.nearShinRot.toFixed(2)})`}
            >
              <LimbPngPart
                slice={costumeParts.leftLowerLeg ?? costumeParts.rightLowerLeg}
                dx={nearShinDx}
                dy={nearShinDy}
                overlapTop={6}
                overlapBottom={4}
              />
              <g transform={`translate(${nearShinDx.toFixed(1)}, ${nearShinDy.toFixed(1)})`}>
                <ShoePngPart
                  slice={costumeParts.leftShoe ?? costumeParts.rightShoe}
                  counterRotDeg={nearShoeCounterRot}
                />
              </g>
            </g>
          </g>
        )}

        {/* LAYER 5: LOWER BODY / PELVIS / COAT SKIRT (Cleanly bridges hip joints) */}
        {!portraitOnly && showParts.cloth && lowerSlice && (
          <g
            transform={`translate(${hx.toFixed(1)}, ${hy.toFixed(1)}) rotate(${(pose.torsoRot * 0.45 + pose.skirtRot * 0.25).toFixed(2)})`}
            opacity={partOpacity(['waist'])}
          >
            <image
              href={lowerSlice.dataUrl}
              x={(-lowerW * 0.5).toFixed(1)}
              y={(isLongCoat ? -10 : -11).toFixed(1)}
              width={lowerW.toFixed(1)}
              height={lowerH.toFixed(1)}
              preserveAspectRatio="xMidYMid meet"
            />
          </g>
        )}

        {/* LAYER 6: UPPER BODY TORSO + HEAD (3/4 ORIGINAL FACE + HAIR / ANIMATED HEADGEAR) */}
        <g
          transform={`translate(${sx.toFixed(1)}, ${sy.toFixed(1)}) rotate(${pose.torsoRot.toFixed(2)}) scale(${pose.torsoScaleX.toFixed(3)}, ${pose.torsoScaleY.toFixed(3)})`}
        >
          {showParts.torso && upperSlice && (
            <g opacity={partOpacity(['torso'])}>
              <image
                href={upperSlice.dataUrl}
                x={(-upperW * 0.5).toFixed(1)}
                y={(14 - upperH).toFixed(1)}
                width={upperW.toFixed(1)}
                height={upperH.toFixed(1)}
                preserveAspectRatio="xMidYMid meet"
              />
            </g>
          )}

          {/* LAYER 7: ORIGINAL NINJA SAGA 6.2H HEAD (Hair/Mask + Original Face Features + 30 FPS Blink) */}
          {showParts.head && (
            <g
              transform={`translate(${neckRelX.toFixed(1)}, ${neckRelY.toFixed(1)}) rotate(${pose.headRot.toFixed(2)})`}
              opacity={partOpacity(['head', 'hair'])}
            >
              {activeHair ? (
                <>
                  {/* Hair / Headgear PNG auto-anchored to chin pivot right atop neck collar */}
                  <image
                    href={activeHair.dataUrl}
                    x={(-hairAnchorX).toFixed(2)}
                    y={(-hairAnchorY + 2 + headNudgeY).toFixed(2)}
                    width={hairW.toFixed(2)}
                    height={hairH.toFixed(2)}
                    preserveAspectRatio="xMidYMid meet"
                  />

                  {/* Original Ninja Saga Facial Features Overlay (Eyes, Brows, Nose, Mouth) */}
                  {hairDef.faceOverlayMode !== 'none' && activeHair.hasSkinAnchor && (
                    <g>
                      {!isBlinking ? (
                        <image
                          href={featuresSlice.dataUrl}
                          x={faceOverlayX.toFixed(2)}
                          y={faceOverlayY.toFixed(2)}
                          width={faceDrawW.toFixed(2)}
                          height={faceDrawH.toFixed(2)}
                          preserveAspectRatio="xMidYMid meet"
                        />
                      ) : (
                        <>
                          {/* Keep nose & mouth visible when blinking on full-face mode, swap eyes to closed curved lines */}
                          {hairDef.faceOverlayMode === 'full' && (
                            <g stroke="#111318" strokeLinecap="round" fill="none">
                              <path
                                d={`M ${(faceOverlayX + faceDrawW * 0.56).toFixed(1)} ${(faceOverlayY + faceDrawH * 0.72).toFixed(1)} L ${(faceOverlayX + faceDrawW * 0.62).toFixed(1)} ${(faceOverlayY + faceDrawH * 0.76).toFixed(1)}`}
                                strokeWidth="1.2"
                              />
                              <path
                                d={`M ${(faceOverlayX + faceDrawW * 0.44).toFixed(1)} ${(faceOverlayY + faceDrawH * 0.83).toFixed(1)} Q ${(faceOverlayX + faceDrawW * 0.56).toFixed(1)} ${(faceOverlayY + faceDrawH * 0.85).toFixed(1)} ${(faceOverlayX + faceDrawW * 0.65).toFixed(1)} ${(faceOverlayY + faceDrawH * 0.82).toFixed(1)}`}
                                strokeWidth="1.35"
                              />
                            </g>
                          )}
                          {/* Closed Ninja Saga ink blink arcs */}
                          <g stroke="#0F172A" strokeWidth="1.75" strokeLinecap="round" fill="none">
                            <path
                              d={`M ${(faceOverlayX + faceDrawW * 0.34).toFixed(1)} ${(faceOverlayY + faceDrawH * faceBundle.eyeBandYRatio).toFixed(1)} Q ${(faceOverlayX + faceDrawW * 0.43).toFixed(1)} ${(faceOverlayY + faceDrawH * (faceBundle.eyeBandYRatio + 0.035)).toFixed(1)} ${(faceOverlayX + faceDrawW * 0.51).toFixed(1)} ${(faceOverlayY + faceDrawH * faceBundle.eyeBandYRatio).toFixed(1)}`}
                            />
                            <path
                              d={`M ${(faceOverlayX + faceDrawW * 0.62).toFixed(1)} ${(faceOverlayY + faceDrawH * faceBundle.eyeBandYRatio).toFixed(1)} Q ${(faceOverlayX + faceDrawW * 0.71).toFixed(1)} ${(faceOverlayY + faceDrawH * (faceBundle.eyeBandYRatio + 0.035)).toFixed(1)} ${(faceOverlayX + faceDrawW * 0.78).toFixed(1)} ${(faceOverlayY + faceDrawH * faceBundle.eyeBandYRatio).toFixed(1)}`}
                            />
                          </g>
                        </>
                      )}
                    </g>
                  )}
                </>
              ) : (
                /* Fallback original base face while hair finishes decoding */
                <image
                  href={faceBundle.fullFace.dataUrl}
                  x={(-14).toFixed(1)}
                  y={(-34).toFixed(1)}
                  width="28"
                  height="36"
                  preserveAspectRatio="xMidYMid meet"
                />
              )}
            </g>
          )}
        </g>

        {/* LAYER 8: NEAR/FOREGROUND ARM (left_* with Ninja Saga pauldron/shield drawn ON TOP of torso!) */}
        {showParts.arms && (
          <g
            transform={`translate(${sx.toFixed(1)}, ${sy.toFixed(1)}) rotate(${pose.torsoRot.toFixed(2)})`}
            opacity={partOpacity(['rear_arm'])}
          >
            <g
              transform={`translate(${nearShX.toFixed(1)}, ${nearShY.toFixed(1)}) rotate(${pose.nearUpperArmRot.toFixed(2)})`}
            >
              <LimbPngPart
                slice={costumeParts.leftUpperArm ?? costumeParts.rightUpperArm}
                dx={nearUpperDx}
                dy={nearUpperDy}
                overlapTop={7}
                overlapBottom={5}
              />
              <g
                transform={`translate(${nearUpperDx.toFixed(1)}, ${nearUpperDy.toFixed(1)}) rotate(${pose.nearLowerArmRot.toFixed(2)})`}
              >
                <LimbPngPart
                  slice={costumeParts.leftLowerArm ?? costumeParts.rightLowerArm}
                  dx={nearLowerDx}
                  dy={nearLowerDy}
                  overlapTop={5}
                  overlapBottom={4}
                />
                <g transform={`translate(${nearLowerDx.toFixed(1)}, ${nearLowerDy.toFixed(1)})`}>
                  <Shinobi34Weapon ctx={visualCtx} weaponRot={pose.weaponRot} isOffhand />
                  <HandPngPart slice={costumeParts.leftHand ?? costumeParts.rightHand} />
                </g>
              </g>
            </g>
          </g>
        )}
      </g>
    </g>
  );
};
