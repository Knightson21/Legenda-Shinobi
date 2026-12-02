import React, { useId } from 'react';
import type { EnemyVisualType, PetVisualType } from '../../game/types';

function shiftHex(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return hex;
  const clamp = (v: number) => Math.max(0, Math.min(255, v));
  const r = clamp(((num >> 16) & 255) + amount);
  const g = clamp(((num >> 8) & 255) + amount);
  const b = clamp((num & 255) + amount);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

interface PetSpriteProps {
  visualType: PetVisualType;
  primaryColor: string;
  accentColor: string;
  evolved?: boolean;
  enhanceLevel?: number;
  facing?: 'right' | 'left';
  animState?: 'idle' | 'attack' | 'cast' | 'hit' | 'dodge' | 'win' | 'dead';
  size?: number;
}

export const PetSprite: React.FC<PetSpriteProps> = ({
  visualType,
  primaryColor,
  accentColor,
  evolved = false,
  enhanceLevel = 0,
  facing = 'right',
  animState = 'idle',
  size = 86,
}) => {
  const uid = useId().replace(/:/g, '');

  const animClass =
    animState === 'attack'
      ? facing === 'right'
        ? 'anim-attack-right'
        : 'anim-attack-left'
      : animState === 'cast'
      ? 'anim-cast'
      : animState === 'hit'
      ? 'anim-hit'
      : animState === 'dodge'
      ? 'anim-dodge'
      : animState === 'dead'
      ? 'opacity-40 grayscale'
      : 'anim-idle';

  const ink = '#141118';
  const primLight = shiftHex(primaryColor, 36);
  const primDark = shiftHex(primaryColor, -38);
  const accLight = shiftHex(accentColor, 34);
  const accDark = shiftHex(accentColor, -34);

  const isAction = animState === 'attack' || animState === 'cast';
  const auraColor =
    enhanceLevel >= 10
      ? '#FACC15'
      : enhanceLevel >= 5
      ? '#C084FC'
      : enhanceLevel >= 1
      ? '#38BDF8'
      : accentColor;
  const showAura = !!(evolved || enhanceLevel > 0 || isAction) && animState !== 'dead';

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${animClass}`}
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="0 0 116 116"
        width={size}
        height={size}
        style={{ transform: facing === 'left' ? 'scaleX(-1)' : undefined, overflow: 'visible' }}
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`pAura_${uid}`} cx="50%" cy="55%" r="50%">
            <stop offset="0%" stopColor={auraColor} stopOpacity={isAction ? 0.56 : enhanceLevel >= 5 ? 0.42 : 0.28} />
            <stop offset="65%" stopColor={auraColor} stopOpacity="0.1" />
            <stop offset="100%" stopColor={auraColor} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`pPrim_${uid}`} x1="20%" y1="0%" x2="85%" y2="100%">
            <stop offset="0%" stopColor={primLight} />
            <stop offset="48%" stopColor={primaryColor} />
            <stop offset="100%" stopColor={primDark} />
          </linearGradient>
          <linearGradient id={`pAcc_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={accLight} />
            <stop offset="55%" stopColor={accentColor} />
            <stop offset="100%" stopColor={accDark} />
          </linearGradient>
          <linearGradient id={`pGold_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="50%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#92400E" />
          </linearGradient>
        </defs>

        {/* Ground Shadow & Chakra Bond Ring */}
        <ellipse cx="58" cy="101" rx="31" ry="7.5" fill="rgba(12,10,16,0.38)" />
        {showAura && (
          <g className="anim-chakra-glow">
            <ellipse cx="58" cy="64" rx="46" ry="42" fill={`url(#pAura_${uid})`} />
            <ellipse
              cx="58"
              cy="99"
              rx={evolved ? 38 : 33}
              ry="9"
              fill="none"
              stroke={auraColor}
              strokeWidth={enhanceLevel >= 5 ? 2.4 : 1.7}
              strokeDasharray="9 5"
              opacity="0.72"
            />
          </g>
        )}

        {/* 1. INUMARU — ANJING NINJA (3/4 ANIME SHINOBI HOUND) */}
        {visualType === 'anjing' && (
          <g>
            {/* Bushy Curved Tail */}
            <path
              d="M31 74 C10 66, 9 42, 26 37 C22 48, 28 56, 36 62 Z"
              fill={`url(#pPrim_${uid})`}
              stroke={ink}
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            <path d="M18 46 C20 41, 24 39, 26 39 C23 45, 24 50, 27 53 C20 51, 17 49, 18 46 Z" fill="#FEF3C7" opacity="0.9" />
            {/* Back Legs */}
            <path d="M36 82 L33 98 L42 98 L44 82 Z" fill={primDark} stroke={ink} strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M62 82 L60 98 L69 98 L70 82 Z" fill={primDark} stroke={ink} strokeWidth="2.4" strokeLinejoin="round" />
            {/* Athletic Torso */}
            <path
              d="M30 74 C30 58, 52 54, 74 62 C80 68, 78 84, 64 87 L39 87 C32 86, 30 81, 30 74 Z"
              fill={`url(#pPrim_${uid})`}
              stroke={ink}
              strokeWidth="2.7"
            />
            {/* Cream Chest Ruff */}
            <path d="M58 61 C71 61, 78 70, 74 82 C66 84, 60 80, 57 73 Z" fill={`url(#pAcc_${uid})`} />
            {/* Evolved Shinobi War Cloak */}
            {evolved && (
              <path
                d="M52 58 L24 64 L32 76 L56 71 Z"
                fill="#B91C1C"
                stroke={ink}
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
            )}
            {/* Front Legs + Bandages */}
            <path d="M42 81 L40 99 L49 99 L51 82 Z" fill={`url(#pPrim_${uid})`} stroke={ink} strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M67 80 L67 99 L76 99 L75 80 Z" fill={`url(#pPrim_${uid})`} stroke={ink} strokeWidth="2.4" strokeLinejoin="round" />
            <rect x="67.5" y="88" width="8" height="4.5" fill="#F8FAFC" stroke={ink} strokeWidth="1.3" />
            {/* Flowing Crimson Ninja Scarf */}
            <path d="M54 57 C66 56, 78 60, 81 66 L71 73 C61 70, 54 66, 51 62 Z" fill="#DC2626" stroke={ink} strokeWidth="2.3" strokeLinejoin="round" />
            <path d="M52 61 L35 67 L40 73 L55 66 Z" fill="#B91C1C" stroke={ink} strokeWidth="1.8" strokeLinejoin="round" />
            {/* Ears */}
            <polygon points="56,41 47,19 66,34" fill={`url(#pPrim_${uid})`} stroke={ink} strokeWidth="2.6" strokeLinejoin="round" />
            <polygon points="54,36 51,25 62,33" fill="#FDE68A" />
            <polygon points="75,37 87,18 89,40" fill={`url(#pPrim_${uid})`} stroke={ink} strokeWidth="2.6" strokeLinejoin="round" />
            <polygon points="78,36 85,24 86,38" fill="#FDE68A" />
            {/* Head */}
            <path
              d="M52 49 C52 34, 70 29, 84 37 C91 44, 92 56, 84 63 C74 68, 56 65, 52 49 Z"
              fill={`url(#pPrim_${uid})`}
              stroke={ink}
              strokeWidth="2.7"
            />
            {/* Forehead Shinobi Band */}
            <path d="M56 39 Q71 33 85 38 L84 44 Q71 39 56 44 Z" fill="#1E293B" stroke={ink} strokeWidth="1.8" />
            <rect x="66" y="36" width="12" height="6" rx="1.5" fill="#CBD5E1" stroke={ink} strokeWidth="1.4" />
            {/* Snout & Cheek Fluff */}
            <path d="M72 52 C80 50, 91 53, 92 58 C92 64, 82 67, 71 63 Z" fill={`url(#pAcc_${uid})`} stroke={ink} strokeWidth="2" />
            <ellipse cx="90" cy="56" rx="3.4" ry="2.4" fill={ink} />
            {/* Expressive Anime Eye */}
            <ellipse cx="75" cy="49" rx="4.2" ry="4.8" fill="#FFFFFF" stroke={ink} strokeWidth="1.6" />
            <ellipse cx="76" cy="49.2" rx="2.6" ry="3.4" fill="#B45309" />
            <circle cx="76.2" cy="49.4" r="1.4" fill={ink} />
            <circle cx="74.8" cy="47.6" r="1.2" fill="#FFFFFF" />
            {/* Evolved Golden Wolf Crest */}
            {evolved && (
              <path
                d="M65 35 L72 16 L79 35 L72 30 Z"
                fill={`url(#pGold_${uid})`}
                stroke={ink}
                strokeWidth="2.1"
                strokeLinejoin="round"
              />
            )}
          </g>
        )}

        {/* 2. KITSUNE — RUBAH API SUCI (SPIRIT FOX WITH FLAMING TAILS) */}
        {visualType === 'rubah' && (
          <g>
            {/* Evolved Sacred Shrine Ring */}
            {evolved && (
              <circle
                cx="58"
                cy="48"
                r="38"
                fill="none"
                stroke="#FACC15"
                strokeWidth="2.6"
                strokeDasharray="10 6"
                opacity="0.72"
              />
            )}
            {/* Multi-layered Spirit Tails */}
            <path
              d="M36 74 C4 62, 5 26, 33 34 C25 46, 30 58, 41 66 Z"
              fill={`url(#pPrim_${uid})`}
              stroke={ink}
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            <path d="M16 40 C20 34, 27 33, 32 35 C26 42, 26 48, 29 53 C20 50, 15 46, 16 40 Z" fill="#FEF08A" />
            {evolved && (
              <>
                <path
                  d="M34 80 C2 78, 2 48, 24 52 C19 62, 26 70, 36 74 Z"
                  fill="#F97316"
                  stroke={ink}
                  strokeWidth="2.3"
                  strokeLinejoin="round"
                />
                <path
                  d="M40 68 C16 42, 26 14, 48 26 C38 38, 40 52, 46 62 Z"
                  fill="#FB923C"
                  stroke={ink}
                  strokeWidth="2.3"
                  strokeLinejoin="round"
                />
              </>
            )}
            {/* Legs */}
            <path d="M40 82 L38 98 L46 98 L47 82 Z" fill={primDark} stroke={ink} strokeWidth="2.3" />
            <path d="M64 81 L65 98 L73 98 L72 81 Z" fill={`url(#pPrim_${uid})`} stroke={ink} strokeWidth="2.3" />
            {/* Lithe Fox Body */}
            <path
              d="M33 75 C33 60, 52 56, 73 63 C79 69, 77 83, 64 86 L42 86 C35 85, 33 81, 33 75 Z"
              fill={`url(#pPrim_${uid})`}
              stroke={ink}
              strokeWidth="2.6"
            />
            {/* Fluffy Cream Collar Mane */}
            <path d="M54 57 L62 74 L70 69 L75 76 L80 63 C74 56, 62 55, 54 57 Z" fill={`url(#pAcc_${uid})`} stroke={ink} strokeWidth="2" strokeLinejoin="round" />
            {/* Shrine Red Rope & Bell */}
            <path d="M55 60 Q68 67 79 62" fill="none" stroke="#DC2626" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="71" cy="67" r="3.8" fill={`url(#pGold_${uid})`} stroke={ink} strokeWidth="1.5" />
            {/* Tall Fox Ears */}
            <polygon points="56,41 44,14 68,33" fill={`url(#pPrim_${uid})`} stroke={ink} strokeWidth="2.6" strokeLinejoin="round" />
            <polygon points="55,36 49,21 63,32" fill="#FEF08A" />
            <polygon points="73,36 88,13 87,40" fill={`url(#pPrim_${uid})`} stroke={ink} strokeWidth="2.6" strokeLinejoin="round" />
            <polygon points="76,35 84,20 84,37" fill="#FEF08A" />
            {/* Head */}
            <path
              d="M52 48 C52 34, 70 29, 83 37 C90 44, 92 55, 86 60 C77 66, 56 64, 52 48 Z"
              fill={`url(#pPrim_${uid})`}
              stroke={ink}
              strokeWidth="2.6"
            />
            {/* Cheek Fur & Pointed Muzzle */}
            <path d="M58 55 Q72 67 90 56 Q78 51 64 53 Z" fill="#FEF3C7" stroke={ink} strokeWidth="1.8" />
            <circle cx="89" cy="56" r="2.2" fill={ink} />
            {/* Crimson Kitsune Markings & Forehead Flame */}
            <path d="M62 47 L67 49 M71 36 L74 30 L77 36 L74 39 Z" fill="#DC2626" stroke="#DC2626" strokeWidth="1.4" strokeLinejoin="round" />
            {/* Expressive Amber Spirit Eye */}
            <path d="M69 48 Q75 43 81 48 Q75 53 69 48 Z" fill="#FFFFFF" stroke={ink} strokeWidth="1.6" />
            <circle cx="75.5" cy="48" r="2.7" fill="#EA580C" />
            <circle cx="75.8" cy="48" r="1.3" fill={ink} />
            <circle cx="74.5" cy="46.9" r="1" fill="#FFFFFF" />
          </g>
        )}

        {/* 3. GENBU — KURA-KURA GIOK (ARMORED JADE FORTRESS TORTOISE) */}
        {visualType === 'kurakura' && (
          <g>
            {/* Armored Legs */}
            <path d="M29 84 L26 98 L40 98 L41 84 Z" fill="#22C55E" stroke={ink} strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M62 84 L61 98 L75 98 L74 84 Z" fill="#16A34A" stroke={ink} strokeWidth="2.5" strokeLinejoin="round" />
            {/* Claws */}
            <path d="M38 98 L43 96 L40 93 M73 98 L78 96 L75 93" stroke="#FEF3C7" strokeWidth="2" strokeLinecap="round" />
            {/* Evolved Back Jade Spikes & Gold Crown Crest */}
            {evolved && (
              <g>
                <polygon points="34,53 26,38 43,48" fill={`url(#pAcc_${uid})`} stroke={ink} strokeWidth="2.1" strokeLinejoin="round" />
                <polygon points="46,49 54,28 62,49" fill={`url(#pGold_${uid})`} stroke={ink} strokeWidth="2.3" strokeLinejoin="round" />
                <polygon points="64,53 76,38 72,56" fill={`url(#pAcc_${uid})`} stroke={ink} strokeWidth="2.1" strokeLinejoin="round" />
              </g>
            )}
            {/* Domed Jade Fortress Shell */}
            <path
              d="M20 79 C20 44, 86 44, 86 79 Z"
              fill={`url(#pPrim_${uid})`}
              stroke={ink}
              strokeWidth="3"
              strokeLinejoin="round"
            />
            {/* Hexagonal Carved Shell Plates */}
            <polygon points="41,62 53,53 65,62 61,75 45,75" fill={primLight} opacity="0.52" stroke={`url(#pAcc_${uid})`} strokeWidth="2.4" />
            <path d="M53 53 V46 M41 62 L28 66 M65 62 L78 66 M45 75 L34 79 M61 75 L72 79" stroke={accentColor} strokeWidth="2.2" />
            {/* Gold Rim Plastron */}
            <rect x="20" y="77" width="66" height="10" rx="4.5" fill={`url(#pAcc_${uid})`} stroke={ink} strokeWidth="2.5" />
            {/* Dragon-Tortoise Head */}
            <path
              d="M78 74 C80 58, 96 54, 104 64 C107 71, 102 79, 91 80 L79 80 Z"
              fill="#4ADE80"
              stroke={ink}
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            <path d="M84 58 L80 51 L90 56" fill={`url(#pGold_${uid})`} stroke={ink} strokeWidth="1.6" />
            {/* Determined Eye */}
            <ellipse cx="94" cy="66" rx="3.8" ry="4" fill="#FFFFFF" stroke={ink} strokeWidth="1.5" />
            <circle cx="95" cy="66" r="2.2" fill="#0F766E" />
            <circle cx="95.4" cy="66" r="1.1" fill={ink} />
            <circle cx="93.8" cy="64.8" r="1" fill="#FFFFFF" />
          </g>
        )}

        {/* 4. TAKA — ELANG KILAT (THUNDER FALCON WITH LAYERED BATTLE WINGS) */}
        {visualType === 'elang' && (
          <g>
            {/* Back Wing */}
            <path
              d="M50 56 L10 26 L19 46 L12 56 L26 61 L22 71 L46 67 Z"
              fill={primDark}
              stroke={ink}
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            <path d="M16 34 L42 54 M18 50 L41 60" stroke={accentColor} strokeWidth="1.8" opacity="0.85" />
            {/* Tail Feathers */}
            <path d="M44 76 L32 98 L45 91 L52 100 L58 84 Z" fill={`url(#pPrim_${uid})`} stroke={ink} strokeWidth="2.4" strokeLinejoin="round" />
            {/* Front Swept Wing */}
            <path
              d="M64 56 L104 26 L94 46 L102 56 L86 62 L90 72 L64 68 Z"
              fill={`url(#pAcc_${uid})`}
              stroke={ink}
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            <path d="M98 34 L70 55 M94 50 L70 61" stroke="#FEF08A" strokeWidth="1.8" opacity="0.85" />
            {/* Talons */}
            <path d="M51 82 L47 93 M54 83 L54 94 M62 82 L66 93" stroke="#F59E0B" strokeWidth="3.2" strokeLinecap="round" />
            {/* Armored Torso */}
            <ellipse cx="58" cy="66" rx="18" ry="20" fill={`url(#pPrim_${uid})`} stroke={ink} strokeWidth="2.7" />
            <path d="M46 61 Q58 55 70 61 L66 74 Q58 79 50 74 Z" fill="#FEF3C7" stroke={ink} strokeWidth="1.8" />
            {/* Evolved Thunder Scarf & Crown */}
            {evolved && (
              <path
                d="M49 27 L58 10 L65 22 L73 14 L71 29 Z"
                fill={`url(#pGold_${uid})`}
                stroke={ink}
                strokeWidth="2.1"
                strokeLinejoin="round"
              />
            )}
            {/* Falcon Head */}
            <path
              d="M46 42 C46 28, 66 24, 75 34 C79 41, 76 52, 64 54 C52 54, 46 49, 46 42 Z"
              fill="#F8FAFC"
              stroke={ink}
              strokeWidth="2.6"
            />
            {/* Hooked Golden Beak */}
            <path d="M73 37 L92 43 C88 49, 80 50, 72 48 Z" fill={`url(#pGold_${uid})`} stroke={ink} strokeWidth="2.3" strokeLinejoin="round" />
            {/* Sharp Raptor Eye & Mask */}
            <path d="M57 38 L72 36 L68 44 L56 42 Z" fill={primaryColor} />
            <ellipse cx="66" cy="40" rx="3.4" ry="2.8" fill="#FEF08A" stroke={ink} strokeWidth="1.4" />
            <circle cx="67" cy="40" r="1.4" fill={ink} />
            <circle cx="65.8" cy="39" r="0.9" fill="#FFFFFF" />
          </g>
        )}

        {/* 5. KURO — KUCING BAYANGAN (NEKOMATA SHADOW ASSASSIN CAT) */}
        {visualType === 'kucing' && (
          <g>
            {/* Whip Shadow Tail (Twin-tailed Nekomata when Evolved) */}
            <path
              d="M32 76 C8 66, 8 40, 24 34"
              fill="none"
              stroke={`url(#pPrim_${uid})`}
              strokeWidth="7.5"
              strokeLinecap="round"
            />
            <path d="M32 76 C8 66, 8 40, 24 34" fill="none" stroke={ink} strokeWidth="2.2" strokeLinecap="round" />
            {evolved && (
              <>
                <path d="M34 80 C12 80, 6 58, 17 50" fill="none" stroke={accentColor} strokeWidth="6" strokeLinecap="round" />
                <circle cx="24" cy="34" r="5" fill={accentColor} opacity="0.72" className="anim-chakra-glow" />
                <circle cx="17" cy="50" r="4.2" fill={accentColor} opacity="0.65" className="anim-chakra-glow" />
              </>
            )}
            {/* Sleek Shadow Paws */}
            <path d="M40 82 L38 98 L46 98 L47 82 Z" fill={primDark} stroke={ink} strokeWidth="2.3" />
            <path d="M64 81 L65 98 L73 98 L72 81 Z" fill={`url(#pPrim_${uid})`} stroke={ink} strokeWidth="2.3" />
            {/* Agile Feline Torso */}
            <path
              d="M32 75 C32 60, 52 56, 73 63 C79 69, 77 83, 64 86 L42 86 C35 85, 32 81, 32 75 Z"
              fill={`url(#pPrim_${uid})`}
              stroke={ink}
              strokeWidth="2.6"
            />
            {/* Glowing Purple Shinobi Scarf & Gold Bell */}
            <path d="M51 60 Q67 68 82 61 L78 69 Q66 74 50 67 Z" fill={`url(#pAcc_${uid})`} stroke={ink} strokeWidth="2" />
            <circle cx="71" cy="70" r="4" fill={`url(#pGold_${uid})`} stroke={ink} strokeWidth="1.5" />
            {/* Pointed Cat Ears */}
            <polygon points="55,42 48,18 68,35" fill={`url(#pPrim_${uid})`} stroke={ink} strokeWidth="2.6" strokeLinejoin="round" />
            <polygon points="55,37 52,25 63,34" fill={accentColor} opacity="0.85" />
            <polygon points="73,37 86,18 86,42" fill={`url(#pPrim_${uid})`} stroke={ink} strokeWidth="2.6" strokeLinejoin="round" />
            <polygon points="76,36 83,25 83,39" fill={accentColor} opacity="0.85" />
            {/* Head */}
            <circle cx="70" cy="51" r="17.5" fill={`url(#pPrim_${uid})`} stroke={ink} strokeWidth="2.7" />
            {/* Evolved Crescent Moon Emblem */}
            {evolved && (
              <path
                d="M68 37 A5.5 5.5 0 1 0 75 43 A4 4 0 1 1 68 37 Z"
                fill="#FACC15"
                stroke={ink}
                strokeWidth="1.2"
              />
            )}
            {/* Glowing Luminous Feline Eyes */}
            <path d="M59 50 Q64 45 69 50 Q64 54 59 50 Z" fill={accentColor} stroke={ink} strokeWidth="1.4" />
            <ellipse cx="64.5" cy="50" rx="1.4" ry="3.2" fill={ink} />
            <circle cx="63" cy="48.8" r="1" fill="#FFFFFF" />
            <path d="M73 50 Q78 45 83 50 Q78 54 73 50 Z" fill={accentColor} stroke={ink} strokeWidth="1.4" />
            <ellipse cx="78.5" cy="50" rx="1.4" ry="3.2" fill={ink} />
            <circle cx="77" cy="48.8" r="1" fill="#FFFFFF" />
            {/* Whiskers */}
            <path d="M51 54 L59 55 M51 58 L59 57 M83 55 L91 54 M83 57 L91 58" stroke="#94A3B8" strokeWidth="1.3" strokeLinecap="round" />
          </g>
        )}

        {/* Bond Enhancement Floating Sparkles (+1/+5/+10) */}
        {enhanceLevel > 0 && animState !== 'dead' && (
          <g className="anim-chakra-glow">
            <circle cx="26" cy="34" r="2.6" fill={auraColor} />
            <circle cx="92" cy="28" r="2.2" fill="#FFFFFF" />
            {enhanceLevel >= 5 && <circle cx="96" cy="76" r="2.8" fill={auraColor} />}
            {enhanceLevel >= 10 && (
              <path d="M58 10 L60 15 L65 17 L60 19 L58 24 L56 19 L51 17 L56 15 Z" fill="#FEF08A" />
            )}
          </g>
        )}
      </svg>
    </div>
  );
};

interface BossEnemySpriteProps {
  visualType: EnemyVisualType;
  animState?: 'idle' | 'attack' | 'cast' | 'hit' | 'dodge' | 'win' | 'dead';
  size?: number;
}

export const BossEnemySprite: React.FC<BossEnemySpriteProps> = ({
  visualType,
  animState = 'idle',
  size = 152,
}) => {
  const animClass =
    animState === 'attack'
      ? 'anim-attack-left'
      : animState === 'cast'
      ? 'anim-cast'
      : animState === 'hit'
      ? 'anim-hit'
      : animState === 'dodge'
      ? 'anim-dodge'
      : animState === 'dead'
      ? 'opacity-35 grayscale'
      : 'anim-idle';

  const ink = '#1E1612';

  return (
    <div className={`relative inline-flex items-center justify-center select-none ${animClass}`} style={{ width: size, height: size }}>
      <svg viewBox="0 0 160 160" width={size} height={size} style={{ overflow: 'visible' }} aria-hidden="true">
        <ellipse cx="80" cy="148" rx="46" ry="10" fill="rgba(16,10,8,0.42)" />

        {visualType === 'bandit' && (
          <g>
            {/* Legs */}
            <rect x="56" y="110" width="16" height="32" rx="4" fill="#3F3F46" stroke={ink} strokeWidth="3" />
            <rect x="86" y="110" width="16" height="32" rx="4" fill="#3F3F46" stroke={ink} strokeWidth="3" />
            {/* Torso */}
            <path d="M48 68 L112 68 L106 116 L54 116 Z" fill="#57534E" stroke={ink} strokeWidth="3.2" />
            <rect x="52" y="98" width="56" height="10" fill="#B91C1C" stroke={ink} strokeWidth="2.5" />
            {/* Head + Bandana Mask */}
            <circle cx="80" cy="48" r="24" fill="#E8B896" stroke={ink} strokeWidth="3.2" />
            <path d="M56 48 Q80 54 104 48 L100 68 Q80 76 60 68 Z" fill="#27272A" stroke={ink} strokeWidth="2.8" />
            <path d="M56 36 Q80 28 104 36 L104 44 Q80 38 56 44 Z" fill="#991B1B" stroke={ink} strokeWidth="2.8" />
            <circle cx="71" cy="46" r="3" fill={ink} />
            <circle cx="89" cy="46" r="3" fill={ink} />
            {/* Heavy Cleaver */}
            <path d="M48 84 L12 62 L24 46 L56 76 Z" fill="#CBD5E1" stroke={ink} strokeWidth="3" />
          </g>
        )}

        {visualType === 'samurai' && (
          <g>
            <rect x="54" y="112" width="18" height="32" rx="4" fill="#1E293B" stroke={ink} strokeWidth="3" />
            <rect x="88" y="112" width="18" height="32" rx="4" fill="#1E293B" stroke={ink} strokeWidth="3" />
            {/* Armored Torso */}
            <path d="M42 66 L118 66 L112 116 L48 116 Z" fill="#7F1D1D" stroke={ink} strokeWidth="3.2" />
            <path d="M36 66 L54 66 L50 90 L32 86 Z" fill="#991B1B" stroke={ink} strokeWidth="2.8" />
            <path d="M124 66 L106 66 L110 90 L128 86 Z" fill="#991B1B" stroke={ink} strokeWidth="2.8" />
            <rect x="50" y="96" width="60" height="10" fill="#D97706" stroke={ink} strokeWidth="2.4" />
            {/* Kabuto Helmet */}
            <circle cx="80" cy="48" r="22" fill="#E8B896" stroke={ink} strokeWidth="3" />
            <path d="M52 44 C54 20, 106 20, 108 44 Z" fill="#1E293B" stroke={ink} strokeWidth="3" />
            <path d="M62 28 L80 12 L98 28 L80 22 Z" fill="#FACC15" stroke={ink} strokeWidth="2.4" />
            <circle cx="72" cy="48" r="2.8" fill={ink} />
            <circle cx="88" cy="48" r="2.8" fill={ink} />
            {/* Long Katana */}
            <path d="M46 92 L4 44 L12 38 L52 84 Z" fill="#F1F5F9" stroke={ink} strokeWidth="2.8" />
          </g>
        )}

        {visualType === 'ginkotsu' && (
          <g>
            {/* Massive Iron Golem Boss */}
            <rect x="44" y="110" width="26" height="36" rx="5" fill="#475569" stroke={ink} strokeWidth="3.5" />
            <rect x="90" y="110" width="26" height="36" rx="5" fill="#475569" stroke={ink} strokeWidth="3.5" />
            <path d="M26 52 L134 52 L120 116 L40 116 Z" fill="#64748B" stroke={ink} strokeWidth="3.8" />
            <circle cx="80" cy="84" r="14" fill="#F59E0B" stroke={ink} strokeWidth="3" />
            {/* Giant Arms */}
            <rect x="8" y="56" width="24" height="58" rx="8" fill="#475569" stroke={ink} strokeWidth="3.5" />
            <rect x="128" y="56" width="24" height="58" rx="8" fill="#475569" stroke={ink} strokeWidth="3.5" />
            {/* Horned Iron Head */}
            <rect x="56" y="20" width="48" height="34" rx="8" fill="#334155" stroke={ink} strokeWidth="3.5" />
            <polygon points="56,28 36,10 62,20" fill="#CBD5E1" stroke={ink} strokeWidth="2.8" />
            <polygon points="104,28 124,10 98,20" fill="#CBD5E1" stroke={ink} strokeWidth="2.8" />
            <rect x="64" y="34" width="32" height="8" rx="3" fill="#EF4444" stroke={ink} strokeWidth="2" />
          </g>
        )}

        {visualType === 'kitsune_boss' && (
          <g>
            {/* Multi-tailed Shadow Fire Kitsune Boss */}
            <path d="M98 104 C146 86, 152 34, 118 40 C130 62, 118 82, 98 90 Z" fill="#DC2626" stroke={ink} strokeWidth="3" />
            <path d="M98 112 C152 108, 158 64, 128 66 C136 84, 120 96, 98 102 Z" fill="#F97316" stroke={ink} strokeWidth="3" />
            <path d="M98 92 C136 52, 126 10, 98 28 C110 46, 104 68, 92 84 Z" fill="#FACC15" stroke={ink} strokeWidth="3" />
            {/* Body */}
            <ellipse cx="74" cy="104" rx="34" ry="26" fill="#991B1B" stroke={ink} strokeWidth="3.5" />
            <path d="M52 118 L44 144 L58 144 L64 120 Z" fill="#7F1D1D" stroke={ink} strokeWidth="3" />
            <path d="M84 118 L92 144 L106 144 L96 120 Z" fill="#7F1D1D" stroke={ink} strokeWidth="3" />
            {/* Head */}
            <circle cx="58" cy="64" r="24" fill="#DC2626" stroke={ink} strokeWidth="3.5" />
            <polygon points="44,46 32,14 60,40" fill="#991B1B" stroke={ink} strokeWidth="3" />
            <polygon points="64,42 78,12 80,48" fill="#991B1B" stroke={ink} strokeWidth="3" />
            <path d="M36 68 Q56 86 76 68 Q58 62 36 68 Z" fill="#FEF08A" stroke={ink} strokeWidth="2.5" />
            <circle cx="48" cy="60" r="4" fill="#FACC15" stroke={ink} strokeWidth="1.8" />
            <circle cx="66" cy="60" r="4" fill="#FACC15" stroke={ink} strokeWidth="1.8" />
          </g>
        )}

        {visualType === 'orochi_boss' && (
          <g>
            {/* Coiled Thunder Dragon Boss */}
            <path
              d="M126 134 C146 98, 128 60, 96 76 C68 90, 44 132, 92 138 C118 142, 134 126, 126 134 Z"
              fill="#1E3A8A"
              stroke={ink}
              strokeWidth="3.8"
            />
            <path
              d="M96 80 C84 54, 62 42, 42 54 C30 62, 34 80, 52 84 C68 88, 86 98, 96 80 Z"
              fill="#2563EB"
              stroke={ink}
              strokeWidth="3.5"
            />
            {/* Lightning Horns & Mane */}
            <polygon points="56,46 46,16 68,40" fill="#FACC15" stroke={ink} strokeWidth="2.8" />
            <polygon points="72,44 86,16 84,48" fill="#FACC15" stroke={ink} strokeWidth="2.8" />
            <path d="M24 52 L10 38 L22 40 L12 24" fill="none" stroke="#FACC15" strokeWidth="4" strokeLinecap="round" />
            <path d="M128 52 L144 36 L132 42 L146 24" fill="none" stroke="#38BDF8" strokeWidth="4" strokeLinecap="round" />
            <circle cx="48" cy="64" r="4.5" fill="#FACC15" stroke={ink} strokeWidth="2" />
            <path d="M36 74 L56 76" stroke="#FEF08A" strokeWidth="3" />
          </g>
        )}

        {visualType === 'shogun_boss' && (
          <g>
            {/* Spectral Crimson Shogun Boss */}
            <path d="M34 56 L126 56 L136 140 L24 140 Z" fill="#4C1D95" stroke={ink} strokeWidth="3.5" />
            <path d="M44 62 L116 62 L108 130 L52 130 Z" fill="#7F1D1D" stroke={ink} strokeWidth="3.2" />
            {/* Golden Shoulder Plates */}
            <path d="M22 56 L50 56 L46 92 L18 86 Z" fill="#D97706" stroke={ink} strokeWidth="3" />
            <path d="M138 56 L110 56 L114 92 L142 86 Z" fill="#D97706" stroke={ink} strokeWidth="3" />
            {/* Demon Mask & Giant Crescent Kabuto */}
            <circle cx="80" cy="44" r="24" fill="#18181B" stroke={ink} strokeWidth="3.2" />
            <path d="M52 36 C56 14, 104 14, 108 36 Z" fill="#991B1B" stroke={ink} strokeWidth="3.2" />
            <path d="M40 20 Q80 42 120 20 Q80 28 40 20 Z" fill="#FACC15" stroke={ink} strokeWidth="2.8" />
            <circle cx="71" cy="44" r="4" fill="#EF4444" />
            <circle cx="89" cy="44" r="4" fill="#EF4444" />
            {/* Giant Cursed Naginata */}
            <path d="M38 118 L4 24 L18 18 L46 112 Z" fill="#F97316" stroke={ink} strokeWidth="3" />
          </g>
        )}
      </svg>
    </div>
  );
};
