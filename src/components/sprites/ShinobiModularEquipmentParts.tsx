import React from 'react';
import type {
  ArmorStyleType,
  GreavesVisualStyle,
  HeadgearType,
  VambraceVisualStyle,
  WeaponVisualStyle,
} from '../../game/types';
import { SHINOBI_INK, shiftHexColor } from './animeFaceSystem';

const INK = SHINOBI_INK;

export interface ShinobiEquipmentRenderContext {
  headgear: HeadgearType;
  armorStyle: ArmorStyleType;
  vambraceStyle: VambraceVisualStyle;
  greavesStyle: GreavesVisualStyle;
  weaponStyle: WeaponVisualStyle;
  hairColor: string;
  skinColor: string;
  headPrim: string;
  headAcc: string;
  headAura?: string;
  bodyPrim: string;
  bodyAcc: string;
  bodyAura?: string;
  vambPrim: string;
  vambAcc: string;
  vambAura?: string;
  greavePrim: string;
  greaveAcc: string;
  greaveAura?: string;
  weaponPrim?: string;
  weaponAcc?: string;
  weaponAura?: string;
  weaponRot: number;
  rimColor: string;
  chakraGradUrl: string;
  isDead: boolean;
}

/**
 * Determines whether a Shinobi bone should completely replace its base hand-drawn cutout
 * with a sculpted cel-shaded modular equipment body part so zero base suit or duplicate
 * baked-in kunai shows underneath.
 */
export function shouldReplaceShinobiBone(
  boneId: string,
  ctx: Pick<
    ShinobiEquipmentRenderContext,
    'headgear' | 'armorStyle' | 'vambraceStyle' | 'greavesStyle' | 'weaponStyle'
  >
): boolean {
  switch (boneId) {
    case 'head':
      return ctx.headgear !== 'tidak_ada';
    case 'torso':
      return ctx.armorStyle !== 'standar';
    case 'armNear':
      // Replace base cutout whenever wearing vambrace OR wielding any non-kunai weapon
      // (eliminates the baked-in kunai from the base arm sprite!)
      return ctx.vambraceStyle !== 'balut_kain' || ctx.weaponStyle !== 'kunai';
    case 'armFar':
      return ctx.vambraceStyle !== 'balut_kain';
    case 'legLeft':
    case 'legRight':
      return ctx.greavesStyle !== 'sandal_shinobi';
    default:
      return false;
  }
}

/**
 * SLOT 1 — FULL HEAD REPLACEMENT (Neck pivot = 0, 0 in head local space)
 * Sculpted cel-shaded anime head + full helmet/mask/hood/hat with crisp ink contour,
 * 3-step anime shading, neck lock, and expressive visor/eyes.
 */
export const ShinobiModularHeadPart: React.FC<{ ctx: ShinobiEquipmentRenderContext }> = ({
  ctx,
}) => {
  const { headgear, headPrim, headAcc, headAura, skinColor, hairColor } = ctx;
  const primDark = shiftHexColor(headPrim, -34);
  const primLight = shiftHexColor(headPrim, 28);
  const skinDark = shiftHexColor(skinColor, -24);
  const eyeGlow = headAura ?? (headgear === 'helm_tenno' ? '#38BDF8' : '#F8FAFC');

  return (
    <g>
      {/* Solid Anime Neck & Jaw Lock anchored directly at (0, 0) */}
      <path
        d="M-8 4 L-9 -12 L9 -12 L10 4 C4 8, -4 8, -8 4 Z"
        fill={skinDark}
        stroke={INK}
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path d="M-6 2 L-6 -10 L6 -10 L7 2 Z" fill={skinColor} />

      {/* Lower Face / Chin Base (shared 3/4 right-facing anime head anatomy) */}
      <path
        d="M-19 -34 C-20 -16, -10 -6, 6 -4 C18 -4, 24 -14, 24 -30 C24 -48, 12 -56, -2 -56 C-14 -56, -20 -46, -19 -34 Z"
        fill={skinColor}
        stroke={INK}
        strokeWidth="2.0"
        strokeLinejoin="round"
      />
      {/* Jaw cel-shadow */}
      <path
        d="M-18 -26 C-16 -12, -6 -6, 6 -5 C-2 -9, -11 -16, -13 -28 Z"
        fill={skinDark}
        opacity="0.65"
      />

      {/* Base Anime Eye (visible on open-face styles) */}
      {(headgear === 'topi_ronin' ||
        headgear === 'helm_samurai' ||
        headgear === 'tanduk_oni' ||
        headgear === 'topi_kage' ||
        headgear === 'tudung_bayangan') && (
        <g>
          {/* Fierce slanted shinobi eye */}
          <path
            d="M4 -29 L18 -31 L16 -24 L5 -24 Z"
            fill="#FFFFFF"
            stroke={INK}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <circle cx="12.5" cy="-27.5" r="2.6" fill={INK} />
          <circle cx="13.4" cy="-28.3" r="0.9" fill="#FFFFFF" />
          <path d="M2 -32 L20 -34" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          {/* Lower face stealth mask cloth matching armor tone */}
          <path
            d="M-16 -20 Q4 -16 23 -20 C21 -8, 13 -4, 4 -4 C-8 -4, -16 -10, -16 -20 Z"
            fill={primDark}
            stroke={INK}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M-8 -14 Q6 -11 19 -14" stroke={headAcc} strokeWidth="1.4" fill="none" opacity="0.8" />
        </g>
      )}

      {/* Back Hair Tufts peeking beneath helmets/hats */}
      {(headgear === 'topi_ronin' || headgear === 'tanduk_oni' || headgear === 'topi_kage') && (
        <path
          d="M-18 -36 L-30 -24 L-20 -22 L-28 -10 L-12 -14 Z"
          fill={hairColor}
          stroke={INK}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      )}

      {/* ===== STYLE-SPECIFIC FULL HEADGEAR SCULPTS ===== */}
      {headgear === 'topi_ronin' && (
        <g>
          {/* Conical Bamboo / Lacquered Ronin Kasa */}
          <path
            d="M-44 -34 Q2 -68 48 -34 Q2 -24 -44 -34 Z"
            fill={headPrim}
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M-38 -36 Q2 -62 42 -36 Q2 -42 -38 -36 Z"
            fill={primLight}
            opacity="0.55"
          />
          <path d="M-34 -34 Q2 -50 38 -34" fill="none" stroke={headAcc} strokeWidth="2.6" />
          <polygon points="2,-58 8,-49 2,-45 -4,-49" fill={headAcc} stroke={INK} strokeWidth="1.5" />
        </g>
      )}

      {headgear === 'topeng_anbu' && (
        <g>
          {/* Sleek Spiky Hair + Hood Frame */}
          <path
            d="M-24 -30 C-26 -54, -4 -64, 14 -58 L26 -42 L20 -52 C6 -62, -16 -56, -24 -30 Z"
            fill={hairColor}
            stroke={INK}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          {/* Full Porcelain Kitsune / Hunter ANBU Mask covering entire face */}
          <path
            d="M-12 -46 C4 -56, 26 -48, 27 -28 C27 -10, 14 -2, 2 -4 C-10 -6, -16 -24, -12 -46 Z"
            fill={headPrim}
            stroke={INK}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          {/* Fox Ears sculpted onto mask crown */}
          <polygon
            points="-6,-46 -12,-64 4,-50"
            fill={headPrim}
            stroke={INK}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <polygon
            points="10,-50 22,-64 22,-44"
            fill={headPrim}
            stroke={INK}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <polygon points="-5,-49 -9,-59 1,-51" fill={headAcc} />
          <polygon points="13,-50 19,-59 19,-46" fill={headAcc} />
          {/* Crimson / Accent Kitsune Markings */}
          <path
            d="M-3 -35 L8 -38 M15 -38 L24 -35 M-2 -18 L10 -20 M14 -20 L23 -18"
            stroke={headAcc}
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          {/* Piercing Mask Eye Slits */}
          <polygon points="1,-29 11,-32 10,-26 0,-25" fill={INK} />
          <polygon points="16,-31 24,-29 23,-25 15,-26" fill={INK} />
          <circle cx="7" cy="-28" r="1.4" fill={eyeGlow} />
          <circle cx="19" cy="-28" r="1.4" fill={eyeGlow} />
        </g>
      )}

      {headgear === 'helm_samurai' && (
        <g>
          {/* Full Layered Kabuto Neck Guard (Shikoro) */}
          <path
            d="M-28 -14 L-22 -34 L10 -34 L-4 -10 Z"
            fill={primDark}
            stroke={INK}
            strokeWidth="2.0"
            strokeLinejoin="round"
          />
          <line x1="-25" y1="-22" x2="-8" y2="-22" stroke={headAcc} strokeWidth="2.0" />
          {/* Armored Kabuto Dome */}
          <path
            d="M-24 -32 C-24 -58, 18 -60, 26 -34 L20 -28 L-20 -28 Z"
            fill={headPrim}
            stroke={INK}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path
            d="M-16 -44 C-10 -54, 12 -55, 19 -42"
            fill="none"
            stroke={primLight}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          {/* Sweeping Crescent Kuwagata Horns */}
          <path
            d="M6 -44 C12 -58, 26 -68, 34 -72 C28 -58, 22 -48, 12 -40 Z"
            fill={headAcc}
            stroke={INK}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path
            d="M-2 -44 C-10 -56, -22 -64, -28 -66 C-20 -54, -14 -46, -6 -40 Z"
            fill={headAcc}
            stroke={INK}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <circle cx="3" cy="-42" r="4.5" fill={headAcc} stroke={INK} strokeWidth="1.6" />
        </g>
      )}

      {headgear === 'tanduk_oni' && (
        <g>
          {/* Wild Hair + Armored Oni Forehead Circlet */}
          <path
            d="M-24 -34 C-24 -58, 16 -62, 24 -38 C12 -44, -8 -44, -24 -34 Z"
            fill={hairColor}
            stroke={INK}
            strokeWidth="2.0"
            strokeLinejoin="round"
          />
          <path
            d="M-20 -36 Q4 -44 24 -35 L22 -28 Q4 -36 -18 -29 Z"
            fill={headPrim}
            stroke={INK}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          {/* Twin Curved Monster Oni Horns */}
          <path
            d="M-8 -40 L-24 -70 L2 -44 Z"
            fill={headAcc}
            stroke={INK}
            strokeWidth="2.0"
            strokeLinejoin="round"
          />
          <path
            d="M10 -41 L32 -72 L20 -38 Z"
            fill={headAcc}
            stroke={INK}
            strokeWidth="2.0"
            strokeLinejoin="round"
          />
          {/* Glowing Forehead Gem */}
          <polygon points="4,-40 8,-35 4,-30 0,-35" fill={eyeGlow} stroke={INK} strokeWidth="1.3" />
        </g>
      )}

      {headgear === 'helm_tenno' && (
        <g>
          {/* Full Sleek Cyber-Shinobi Tenno Visor Helmet */}
          <path
            d="M-24 -24 C-26 -54, 14 -64, 28 -38 C30 -20, 20 -4, 4 -4 C-12 -4, -22 -12, -24 -24 Z"
            fill={headPrim}
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Swept Aerodynamic Crest */}
          <path
            d="M-10 -52 L-28 -64 L-6 -44 L16 -56 L8 -44 Z"
            fill={headAcc}
            stroke={INK}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          {/* Cel-Shaded Top Plate Highlight */}
          <path
            d="M-14 -48 C-4 -56, 12 -54, 20 -42"
            fill="none"
            stroke={primLight}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          {/* Illuminated V-Shaped Energy Visor */}
          <path
            d="M0 -32 L26 -35 L23 -23 L3 -22 Z"
            fill={INK}
            stroke={INK}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M4 -28 L23 -30 L21 -26 L5 -25 Z" fill={eyeGlow} />
          {/* Jaw Respirator Vent */}
          <path d="M2 -14 L18 -15 L15 -8 L3 -8 Z" fill={primDark} stroke={INK} strokeWidth="1.4" />
        </g>
      )}

      {headgear === 'tudung_bayangan' && (
        <g>
          {/* Deep Enveloping Shadow Assassin Cowl & Scarf Collar */}
          <path
            d="M-28 -8 C-34 -34, -22 -60, 6 -60 C24 -60, 30 -44, 26 -28 C14 -38, -6 -38, -14 -24 C-18 -14, -14 -4, -28 -8 Z"
            fill={headPrim}
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M-22 -42 C-14 -54, 10 -56, 22 -42"
            fill="none"
            stroke={headAcc}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M-16 -20 L22 -22 L18 -8 L-14 -8 Z"
            fill={primDark}
            stroke={INK}
            strokeWidth="1.7"
          />
        </g>
      )}

      {headgear === 'topi_kage' && (
        <g>
          {/* Ceremonial Grand Kage Hat with Rear Draped Cloth */}
          <path
            d="M-28 -36 L-34 -4 L-12 -10 L-10 -34 Z"
            fill="#F8FAFC"
            stroke={INK}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path
            d="M-40 -36 Q2 -70 42 -36 L30 -28 Q2 -36 -30 -28 Z"
            fill={headPrim}
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M-30 -35 Q2 -58 32 -35" fill="none" stroke={primLight} strokeWidth="2.2" />
          {/* Front Kage Medallion */}
          <circle cx="8" cy="-42" r="7" fill={headAcc} stroke={INK} strokeWidth="1.8" />
          <circle cx="8" cy="-42" r="3" fill="#FEF08A" />
        </g>
      )}
    </g>
  );
};

/**
 * SLOT 2 — FULL TORSO REPLACEMENT (Pelvis root = 0, 0; neck collar = 1, -62; shoulders = -22,-47 / 19,-44)
 * Replaces the base torso cutout completely with a sculpted cel-shaded anime torso piece.
 */
export const ShinobiModularTorsoPart: React.FC<{ ctx: ShinobiEquipmentRenderContext }> = ({
  ctx,
}) => {
  const { armorStyle, bodyPrim, bodyAcc, rimColor } = ctx;
  const primDark = shiftHexColor(bodyPrim, -34);
  const primLight = shiftHexColor(bodyPrim, 26);

  return (
    <g>
      {/* Athletic Under-Tunic Base Silhouette (locked from pelvis y=6 to collar y=-62) */}
      <path
        d="M-19 4 L-26 -46 C-24 -58, -12 -63, 1 -63 C14 -63, 24 -56, 25 -44 L18 4 C8 8, -8 8, -19 4 Z"
        fill={primDark}
        stroke={INK}
        strokeWidth="2.1"
        strokeLinejoin="round"
      />

      {/* Main Cel-Shaded Chestplate / Jacket Body */}
      <path
        d="M-17 0 L-23 -46 C-16 -56, -8 -58, 1 -58 C12 -58, 20 -54, 22 -44 L16 0 Z"
        fill={bodyPrim}
        stroke={INK}
        strokeWidth="2.0"
        strokeLinejoin="round"
      />
      {/* Left-side anime cel shadow plane */}
      <path
        d="M-17 0 L-23 -46 C-16 -54, -8 -56, -4 -56 L-6 0 Z"
        fill={primDark}
        opacity="0.58"
      />
      {/* Right-chest specular highlight band */}
      <path
        d="M5 -52 L16 -46 L12 -14 L3 -16 Z"
        fill={primLight}
        opacity="0.34"
      />

      {/* ===== STYLE-SPECIFIC ARMOR ARCHITECTURE ===== */}
      {armorStyle === 'rompi_jounin' && (
        <g>
          {/* High Padded Tactical Collar */}
          <path
            d="M-18 -54 C-10 -65, 12 -65, 19 -54 L14 -45 L-14 -45 Z"
            fill={bodyPrim}
            stroke={INK}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          {/* Front Zipper & 2 Scroll Pouches */}
          <line x1="1" y1="-52" x2="1" y2="-4" stroke={INK} strokeWidth="2.0" />
          <rect x="-15" y="-34" width="12" height="16" rx="2.5" fill={primDark} stroke={INK} strokeWidth="1.6" />
          <rect x="5" y="-34" width="12" height="16" rx="2.5" fill={primDark} stroke={INK} strokeWidth="1.6" />
          <line x1="-13" y1="-28" x2="-5" y2="-28" stroke={bodyAcc} strokeWidth="1.8" />
          <line x1="7" y1="-28" x2="15" y2="-28" stroke={bodyAcc} strokeWidth="1.8" />
          {/* Reinforced Shoulder Flaps */}
          <path d="M-28 -44 L-14 -54 L-12 -38 L-26 -34 Z" fill={bodyPrim} stroke={INK} strokeWidth="1.8" />
          <path d="M27 -42 L14 -52 L12 -38 L25 -34 Z" fill={primDark} stroke={INK} strokeWidth="1.8" />
        </g>
      )}

      {(armorStyle === 'zirah_samurai' || armorStyle === 'zirah_tenno') && (
        <g>
          {/* Layered Samurai Do Chest Lamellar Plates */}
          <path
            d="M-18 -40 L20 -40 L18 -28 L-16 -28 Z"
            fill={bodyPrim}
            stroke={INK}
            strokeWidth="1.8"
          />
          <path
            d="M-17 -26 L19 -26 L17 -14 L-15 -14 Z"
            fill={primDark}
            stroke={INK}
            strokeWidth="1.8"
          />
          <line x1="-14" y1="-34" x2="16" y2="-34" stroke={bodyAcc} strokeWidth="2.0" />
          <line x1="-13" y1="-20" x2="15" y2="-20" stroke={bodyAcc} strokeWidth="2.0" />
          {/* Sculpted Sode Shoulder Pauldrons */}
          <path
            d="M-34 -46 C-30 -60, -14 -60, -8 -48 L-14 -30 L-32 -34 Z"
            fill={bodyPrim}
            stroke={INK}
            strokeWidth="2.0"
            strokeLinejoin="round"
          />
          <path d="M-30 -40 L-12 -40" stroke={bodyAcc} strokeWidth="2.2" />
          <path
            d="M33 -46 C29 -58, 15 -58, 10 -48 L15 -32 L31 -36 Z"
            fill={primDark}
            stroke={INK}
            strokeWidth="2.0"
            strokeLinejoin="round"
          />
          <path d="M14 -40 L29 -41" stroke={bodyAcc} strokeWidth="2.0" />
          {/* Tenno Glowing Chakra Core */}
          {armorStyle === 'zirah_tenno' && (
            <g>
              <polygon
                points="1,-44 9,-34 1,-24 -7,-34"
                fill={rimColor}
                stroke={INK}
                strokeWidth="1.6"
              />
              <polygon points="1,-40 5,-34 1,-28 -3,-34" fill="#FFFFFF" opacity="0.9" />
            </g>
          )}
        </g>
      )}

      {armorStyle === 'jubah_anbu' && (
        <g>
          {/* Sleek Fitted ANBU Slate Chest Cuirass & Diagonal Strap */}
          <path
            d="M-16 -48 L18 -48 L14 -16 L-12 -16 Z"
            fill={primLight}
            stroke={INK}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path d="M-16 -44 L16 -20" stroke={bodyAcc} strokeWidth="4.2" strokeLinecap="round" />
          <path d="M-16 -44 L16 -20" stroke={INK} strokeWidth="1.2" strokeDasharray="4 4" />
          <circle cx="1" cy="-32" r="4" fill={bodyAcc} stroke={INK} strokeWidth="1.5" />
        </g>
      )}

      {armorStyle === 'jubah_kage' && (
        <g>
          {/* Ceremonial Kage Mantle Collar + Golden Clasp + Flame Trim */}
          <path
            d="M-28 -48 Q-12 -64 1 -50 Q14 -64 28 -48 L22 -28 Q1 -36 -22 -28 Z"
            fill="#F8FAFC"
            stroke={INK}
            strokeWidth="2.0"
            strokeLinejoin="round"
          />
          <path
            d="M-22 -28 L-14 -36 L-6 -28 L1 -36 L8 -28 L16 -36 L22 -28"
            fill="none"
            stroke={bodyAcc}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle cx="1" cy="-42" r="5" fill="#FACC15" stroke={INK} strokeWidth="1.6" />
        </g>
      )}

      {/* Obi Waist Sash & Kusazuri Hip Skirt Plates locking cleanly into legs */}
      <rect
        x="-20"
        y="-9"
        width="40"
        height="11"
        rx="3"
        fill={bodyAcc}
        stroke={INK}
        strokeWidth="1.9"
      />
      <rect x="-7" y="-10" width="14" height="13" rx="2.5" fill={primDark} stroke={INK} strokeWidth="1.6" />
      <circle cx="0" cy="-3.5" r="2.4" fill="#FACC15" />
    </g>
  );
};

/**
 * SLOT 3 — FULL ARM & VAMBRACE REPLACEMENT (Shoulder pivot = 0, 0; Hand grip = 44, 24)
 * Replaces the base `bl` arm cutout completely (removing the baked-in kunai!) with a
 * sculpted cel-shaded anime arm + armored vambrace + clenched gauntlet hand.
 */
export const ShinobiModularArmPart: React.FC<{
  ctx: ShinobiEquipmentRenderContext;
  isFar?: boolean;
}> = ({ ctx, isFar = false }) => {
  const { vambraceStyle, vambPrim, vambAcc, vambAura, bodyPrim, skinColor } = ctx;
  const primDark = shiftHexColor(vambPrim, -30);
  const primLight = shiftHexColor(vambPrim, 26);
  const sleeveColor = shiftHexColor(bodyPrim, isFar ? -36 : -14);

  return (
    <g>
      {/* Shoulder Deltoid Cap locked centered at pivot (0, 0) */}
      <circle cx="0" cy="0" r="10.5" fill={sleeveColor} stroke={INK} strokeWidth="2.0" />
      {/* Upper Arm Sleeve sweeping to elbow (20, 14) */}
      <path
        d="M-4 -8 L24 6 L16 20 L-9 6 Z"
        fill={sleeveColor}
        stroke={INK}
        strokeWidth="2.0"
        strokeLinejoin="round"
      />
      {/* Forearm Core from elbow (18, 12) to wrist (40, 22) */}
      <path
        d="M16 7 L43 16 L38 29 L12 19 Z"
        fill={vambraceStyle === 'balut_kain' ? skinColor : vambPrim}
        stroke={INK}
        strokeWidth="2.0"
        strokeLinejoin="round"
      />

      {/* ===== STYLE-SPECIFIC VAMBRACE ARMOR SCULPT ===== */}
      {vambraceStyle === 'balut_kain' && (
        <g>
          {/* Clean Shinobi Wrist Wraps (no duplicate kunai!) */}
          <path d="M21 9 L39 16 L36 27 L17 19 Z" fill="#E2E8F0" stroke={INK} strokeWidth="1.7" />
          <line x1="25" y1="11" x2="21" y2="21" stroke={INK} strokeWidth="1.3" />
          <line x1="32" y1="14" x2="28" y2="24" stroke={INK} strokeWidth="1.3" />
        </g>
      )}

      {vambraceStyle === 'pelat_shinobi' && (
        <g>
          <path d="M18 7 L41 15 L37 28 L14 19 Z" fill={vambPrim} stroke={INK} strokeWidth="1.9" />
          <path d="M21 10 L38 16 L36 21 L19 14 Z" fill={primLight} opacity="0.45" />
          <line x1="20" y1="14" x2="38" y2="21" stroke={vambAcc} strokeWidth="2.4" strokeLinecap="round" />
        </g>
      )}

      {vambraceStyle === 'cakar_wyvern' && (
        <g>
          <path d="M16 6 L42 15 L38 29 L13 19 Z" fill={vambPrim} stroke={INK} strokeWidth="2.0" />
          {/* Monster Claw Fin Blades along forearm spine */}
          <polygon points="20,7 29,-3 30,11" fill={vambAcc} stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
          <polygon points="29,11 39,2 38,15" fill={vambAcc} stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
          <line x1="18" y1="16" x2="36" y2="23" stroke={vambAura ?? vambAcc} strokeWidth="2.2" />
        </g>
      )}

      {vambraceStyle === 'sarung_samurai' && (
        <g>
          {/* Layered Kote Armored Gauntlet Plates */}
          <path d="M15 6 L42 15 L38 29 L12 19 Z" fill={vambPrim} stroke={INK} strokeWidth="2.0" />
          <path d="M23 9 L19 22 M31 12 L27 25" stroke={vambAcc} strokeWidth="2.2" />
          <path d="M17 9 L39 17 L37 21 L15 13 Z" fill={primLight} opacity="0.4" />
        </g>
      )}

      {vambraceStyle === 'lengan_tenno' && (
        <g>
          <path d="M15 5 L43 15 L38 29 L12 19 Z" fill={primDark} stroke={INK} strokeWidth="2.0" />
          <path d="M19 8 L40 16 L37 22 L16 14 Z" fill={vambPrim} stroke={INK} strokeWidth="1.5" />
          <line x1="20" y1="14" x2="38" y2="20" stroke={vambAura ?? '#38BDF8'} strokeWidth="2.8" strokeLinecap="round" />
        </g>
      )}

      {vambraceStyle === 'bracer_kage' && (
        <g>
          <path d="M16 6 L43 15 L38 29 L13 19 Z" fill={vambPrim} stroke={INK} strokeWidth="2.0" />
          <path d="M18 11 L39 18" stroke="#FACC15" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="29" cy="18" r="3.4" fill={vambAcc} stroke={INK} strokeWidth="1.3" />
        </g>
      )}

      {/* Clenched Gauntlet Palm Base at Hand Socket (44, 24) */}
      <circle
        cx="43"
        cy="23"
        r="6.2"
        fill={vambraceStyle === 'balut_kain' ? skinColor : primDark}
        stroke={INK}
        strokeWidth="1.9"
      />
    </g>
  );
};

/**
 * Hand knuckle/thumb overlay drawn ON TOP of the weapon hilt so the shinobi grips the handle cleanly.
 */
export const ShinobiHandGripCap: React.FC<{ ctx: ShinobiEquipmentRenderContext }> = ({ ctx }) => {
  const fill =
    ctx.vambraceStyle === 'balut_kain'
      ? ctx.skinColor
      : shiftHexColor(ctx.vambPrim, -12);
  return (
    <g transform="translate(44, 24)">
      <rect
        x="-4.5"
        y="-3.8"
        width="8.5"
        height="7.6"
        rx="3"
        fill={fill}
        stroke={INK}
        strokeWidth="1.65"
      />
      <line x1="-1.5" y1="-3" x2="-1.5" y2="3" stroke={INK} strokeWidth="1.1" />
      <line x1="1.5" y1="-3" x2="1.5" y2="3" stroke={INK} strokeWidth="1.1" />
    </g>
  );
};

/**
 * SLOT 4 — FULL INDEPENDENT LEG & GREAVES REPLACEMENT (Hip pivot = 0, 0; foot plants at y ≈ 78)
 * Replaces `legLeft` and `legRight` cutouts completely with cel-shaded anime armored legs.
 */
export const ShinobiModularLegPart: React.FC<{
  ctx: ShinobiEquipmentRenderContext;
  side: 'left' | 'right';
}> = ({ ctx, side }) => {
  const { greavesStyle, greavePrim, greaveAcc, greaveAura, bodyPrim } = ctx;
  const isLeft = side === 'left';
  const trouserFill = shiftHexColor(bodyPrim, isLeft ? -18 : -28);
  const primDark = shiftHexColor(greavePrim, -30);
  const primLight = shiftHexColor(greavePrim, 24);
  const dir = isLeft ? -1 : 1;

  // Stance vector: left leg sweeps slightly back-left, right leg strides forward-right
  const kneeX = isLeft ? -11 : 11;
  const kneeY = 36;
  const ankleX = isLeft ? -21 : 18;
  const ankleY = 70;

  return (
    <g>
      {/* Thigh Trouser Volume from Hip (0,0) to Knee */}
      <path
        d={`M${-9 * dir} -4 L${10 * dir} -2 L${kneeX + 9 * dir} ${kneeY} L${kneeX - 10 * dir} ${kneeY + 2} Z`}
        fill={trouserFill}
        stroke={INK}
        strokeWidth="2.1"
        strokeLinejoin="round"
      />

      {/* Sculpted Armored Knee Pad */}
      <polygon
        points={`${kneeX - 8},${kneeY - 6} ${kneeX + 9},${kneeY - 6} ${kneeX + 7},${kneeY + 9} ${kneeX - 7},${kneeY + 9}`}
        fill={greavePrim}
        stroke={INK}
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <line
        x1={kneeX - 4}
        y1={kneeY + 1}
        x2={kneeX + 5}
        y2={kneeY + 1}
        stroke={greaveAcc}
        strokeWidth="2.0"
        strokeLinecap="round"
      />

      {/* Armored Shin / Suneate Greave from Knee to Ankle */}
      <path
        d={`M${kneeX - 8} ${kneeY + 5} L${kneeX + 9} ${kneeY + 5} L${ankleX + 8} ${ankleY} L${ankleX - 8} ${ankleY} Z`}
        fill={greavePrim}
        stroke={INK}
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      {/* Cel highlight stripe along shin plate */}
      <path
        d={`M${kneeX + 1} ${kneeY + 8} L${kneeX + 6} ${kneeY + 8} L${ankleX + 5} ${ankleY - 3} L${ankleX + 1} ${ankleY - 3} Z`}
        fill={primLight}
        opacity="0.42"
      />

      {/* Style-Specific Greaves Ornamentation */}
      {greavesStyle === 'sepatu_cakar' && (
        <polygon
          points={`${kneeX + 8},${kneeY + 12} ${kneeX + 16},${kneeY + 6} ${ankleX + 9},${ankleY - 12}`}
          fill={greaveAcc}
          stroke={INK}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      )}
      {(greavesStyle === 'greaves_samurai' || greavesStyle === 'sepatu_kage') && (
        <g>
          <line x1={kneeX - 6} y1={kneeY + 16} x2={kneeX + 7} y2={kneeY + 16} stroke={greaveAcc} strokeWidth="2.1" />
          <line x1={ankleX - 6} y1={ankleY - 12} x2={ankleX + 6} y2={ankleY - 12} stroke={greaveAcc} strokeWidth="2.1" />
        </g>
      )}
      {greavesStyle === 'kaki_tenno' && (
        <line
          x1={kneeX + 2}
          y1={kneeY + 9}
          x2={ankleX + 2}
          y2={ankleY - 4}
          stroke={greaveAura ?? '#38BDF8'}
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      )}

      {/* Grounded Armored Shinobi Boot / Tabi Foot */}
      <path
        d={`M${ankleX - 8} ${ankleY - 2} L${ankleX + 8} ${ankleY - 2} L${ankleX + 18} ${ankleY + 7} L${ankleX + 16} ${ankleY + 12} L${ankleX - 10} ${ankleY + 12} Z`}
        fill={primDark}
        stroke={INK}
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      {/* Toe armor cap */}
      <path
        d={`M${ankleX + 5} ${ankleY + 3} L${ankleX + 17} ${ankleY + 7} L${ankleX + 15} ${ankleY + 11} L${ankleX + 4} ${ankleY + 11} Z`}
        fill={greaveAcc}
        stroke={INK}
        strokeWidth="1.4"
      />
    </g>
  );
};

/**
 * SLOT 5 — POLISHED CEL-SHADED MELEE WEAPON (mounted at hand grip 44, 24 in armNear space)
 */
export const ShinobiPolishedWeapon: React.FC<{
  ctx: ShinobiEquipmentRenderContext;
  hx: number;
  hy: number;
}> = ({ ctx, hx, hy }) => {
  const {
    weaponStyle,
    weaponPrim,
    weaponAcc,
    weaponAura,
    weaponRot,
    bodyAcc,
    chakraGradUrl,
    isDead,
  } = ctx;

  switch (weaponStyle) {
    case 'kunai':
      return !isDead && weaponAura ? (
        <ellipse cx={hx + 14} cy={hy - 4} rx="16" ry="8" fill={chakraGradUrl} className="anim-chakra-glow" />
      ) : null;

    case 'katana':
      return (
        <g transform={`translate(${hx}, ${hy}) rotate(${(-24 + weaponRot * 0.45).toFixed(2)})`}>
          {!isDead && (
            <ellipse cx="44" cy="0" rx="36" ry="9" fill={chakraGradUrl} className="anim-chakra-glow" />
          )}
          <rect x="-16" y="-3" width="20" height="6" rx="1.4" fill="#1E293B" stroke={INK} strokeWidth="1.7" />
          <path d="M-12 -3 L-8 3 M-5 -3 L-1 3" stroke={weaponAcc ?? '#D97706'} strokeWidth="1.3" />
          <rect x="4" y="-8.5" width="4.5" height="17" rx="1.5" fill={weaponAcc ?? '#F59E0B'} stroke={INK} strokeWidth="1.7" />
          <path
            d="M8.5 -3.6 Q44 -6.4 82 -2.2 L71 3.8 Q40 2.4 8.5 3.6 Z"
            fill={weaponPrim ?? '#E2E8F0'}
            stroke={INK}
            strokeWidth="2.0"
            strokeLinejoin="round"
          />
          <path d="M10 -2.6 Q44 -5 76 -2 L70 0.2 Q42 -1.6 10 -0.4 Z" fill="#FFFFFF" opacity="0.88" />
        </g>
      );

    case 'belati_ganda':
      return (
        <g transform={`translate(${hx}, ${hy}) rotate(${(12 + weaponRot * 0.45).toFixed(2)})`}>
          {!isDead && (
            <circle cx="26" cy="-6" r="20" fill={chakraGradUrl} className="anim-chakra-glow" />
          )}
          <rect x="-14" y="-2.8" width="30" height="5.6" rx="1.6" fill="#451A03" stroke={INK} strokeWidth="1.7" />
          <rect x="14" y="-4.5" width="5.5" height="9" rx="1.4" fill={weaponAcc ?? '#F59E0B'} stroke={INK} strokeWidth="1.5" />
          <path
            d="M19 -3 C35 -7, 48 -19, 52 -34 C41 -25, 32 -19, 19 -17 Z"
            fill={weaponPrim ?? '#CBD5E1'}
            stroke={INK}
            strokeWidth="2.0"
            strokeLinejoin="round"
          />
          <path d="M22 -12 C34 -16, 43 -22, 48 -30" stroke="#FFFFFF" strokeWidth="1.6" fill="none" />
        </g>
      );

    case 'kipas_raksasa':
      return (
        <g transform={`translate(${hx + 4}, ${hy - 4}) rotate(${(-12 + weaponRot * 0.45).toFixed(2)})`}>
          {!isDead && (
            <circle cx="26" cy="0" r="30" fill={chakraGradUrl} className="anim-chakra-glow" />
          )}
          <g transform="translate(26, 0)">
            <polygon
              points="0,-31 9,-9 31,0 9,9 0,31 -9,9 -31,0 -9,-9"
              fill={weaponPrim ?? '#CBD5E1'}
              stroke={INK}
              strokeWidth="2.1"
              strokeLinejoin="round"
            />
            <polygon points="0,-24 5,-6 24,0 5,6 0,24 -5,6 -24,0 -5,-6" fill="#FFFFFF" opacity="0.28" />
            <circle cx="0" cy="0" r="8" fill="#1E293B" stroke={INK} strokeWidth="1.8" />
            <circle cx="0" cy="0" r="3.6" fill={weaponAcc ?? bodyAcc} />
          </g>
        </g>
      );

    case 'sabit_gelap':
      return (
        <g transform={`translate(${hx}, ${hy}) rotate(${(-22 + weaponRot * 0.45).toFixed(2)})`}>
          {!isDead && (
            <ellipse cx="34" cy="-16" rx="30" ry="13" fill={chakraGradUrl} className="anim-chakra-glow" />
          )}
          <rect x="-20" y="-3" width="70" height="6" rx="1.8" fill="#334155" stroke={INK} strokeWidth="1.9" />
          <path
            d="M46 -3 C62 -34, 24 -46, 6 -27 C28 -26, 40 -16, 40 0 Z"
            fill={weaponPrim ?? '#DC2626'}
            stroke={INK}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path d="M48 -14 C44 -28, 28 -36, 14 -28" stroke="#FFFFFF" strokeWidth="1.6" fill="none" opacity="0.82" />
        </g>
      );

    case 'pedang_api':
      return (
        <g transform={`translate(${hx}, ${hy}) rotate(${(-20 + weaponRot * 0.45).toFixed(2)})`}>
          {!isDead && (
            <ellipse cx="46" cy="0" rx="38" ry="12" fill={chakraGradUrl} className="anim-chakra-glow" />
          )}
          <rect x="-16" y="-3" width="20" height="6" rx="1.4" fill="#451A03" stroke={INK} strokeWidth="1.7" />
          <rect x="4" y="-8.5" width="5" height="17" rx="1.5" fill={weaponAcc ?? '#F59E0B'} stroke={INK} strokeWidth="1.8" />
          <path
            d="M9 -5.2 L70 -6.2 L86 0 L70 5.2 L9 5.2 Z"
            fill={weaponPrim ?? '#F97316'}
            stroke={INK}
            strokeWidth="2.0"
            strokeLinejoin="round"
          />
          <path d="M16 -1.8 L64 -1.8 L74 0 L64 1.8 L16 1.8 Z" fill={weaponAcc ?? '#FEF08A'} />
        </g>
      );

    case 'pedang_petir':
      return (
        <g transform={`translate(${hx}, ${hy}) rotate(${(-20 + weaponRot * 0.45).toFixed(2)})`}>
          {!isDead && (
            <ellipse cx="46" cy="0" rx="38" ry="12" fill={chakraGradUrl} className="anim-chakra-glow" />
          )}
          <rect x="-16" y="-3" width="20" height="6" rx="1.4" fill="#1E3A8A" stroke={INK} strokeWidth="1.7" />
          <rect x="4" y="-8.5" width="5" height="17" rx="1.5" fill={weaponAcc ?? '#FACC15'} stroke={INK} strokeWidth="1.8" />
          <path
            d="M9 -3.6 L32 -7.4 L27 -1 L50 -6.4 L46 0 L82 -3 L58 6.4 L61 1 L33 6.4 L37 1 L9 3.6 Z"
            fill={weaponPrim ?? '#38BDF8'}
            stroke={INK}
            strokeWidth="1.95"
            strokeLinejoin="round"
          />
          <path d="M14 -1 L62 -1" stroke="#FFFFFF" strokeWidth="1.5" opacity="0.88" />
        </g>
      );

    case 'tombak_naga':
      return (
        <g transform={`translate(${hx - 4}, ${hy}) rotate(${(-18 + weaponRot * 0.45).toFixed(2)})`}>
          {!isDead && (
            <ellipse cx="66" cy="0" rx="28" ry="11" fill={chakraGradUrl} className="anim-chakra-glow" />
          )}
          <rect x="-36" y="-3" width="92" height="6" rx="1.8" fill={weaponAcc ?? '#7F1D1D'} stroke={INK} strokeWidth="1.9" />
          <polygon
            points="54,-9 88,0 54,9 61,0"
            fill={weaponPrim ?? '#F59E0B'}
            stroke={INK}
            strokeWidth="2.0"
            strokeLinejoin="round"
          />
          <polygon points="56,-7 85,0 62,0" fill="#FEF08A" opacity="0.72" />
        </g>
      );
  }
};
