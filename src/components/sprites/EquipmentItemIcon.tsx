import React, { useId } from 'react';
import type { ConsumableDef, EquipmentDef } from '../../game/types';
import { getEquipmentEnhanceVisualTier } from '../../game/reincarnationSystem';

interface EquipmentItemIconProps {
  equipment?: EquipmentDef;
  consumable?: ConsumableDef;
  plusLevel?: number;
  size?: number;
  className?: string;
}

const INK = '#161B28';
const GOLD_INK = '#451A03';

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

export const EquipmentItemIcon: React.FC<EquipmentItemIconProps> = ({
  equipment,
  consumable,
  plusLevel = 0,
  size = 54,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');

  if (consumable) {
    const isHp = consumable.kind === 'heal_hp';
    const isCp = consumable.kind === 'heal_cp';
    const tier = consumable.amount >= 500 ? 3 : consumable.amount >= 250 ? 2 : 1;
    const liquid = isHp ? '#DC2626' : isCp ? '#0284C7' : '#16A34A';
    const liquidLight = isHp ? '#FCA5A5' : isCp ? '#7DD3FC' : '#86EFAC';
    const liquidDark = isHp ? '#7F1D1D' : isCp ? '#0C4A6E' : '#14532D';
    const cap = tier === 3 ? '#F59E0B' : '#92400E';

    return (
      <div
        style={{ width: size, height: size }}
        className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#334155] bg-gradient-to-br from-[#162033] via-[#0F172A] to-[#090D16] shadow-inner ${className}`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 64 64" className="h-full w-full">
          <defs>
            <radialGradient id={`bg_${uid}`} cx="50%" cy="45%" r="55%">
              <stop offset="0%" stopColor={liquid} stopOpacity="0.34" />
              <stop offset="100%" stopColor="#090D16" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`liq_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={liquidLight} />
              <stop offset="45%" stopColor={liquid} />
              <stop offset="100%" stopColor={liquidDark} />
            </linearGradient>
          </defs>
          <rect width="64" height="64" fill={`url(#bg_${uid})`} />

          {isCp ? (
            <g>
              <rect x="17" y="18" width="30" height="28" rx="4" fill="#E0F2FE" stroke={INK} strokeWidth="1.7" />
              <rect x="17" y="34" width="30" height="12" rx="3" fill="#BAE6FD" opacity="0.65" />
              <rect x="13" y="15" width="38" height="6" rx="3" fill={cap} stroke={INK} strokeWidth="1.6" />
              <rect x="13" y="43" width="38" height="6" rx="3" fill={cap} stroke={INK} strokeWidth="1.6" />
              <circle cx="32" cy="32" r="8.8" fill={`url(#liq_${uid})`} stroke={INK} strokeWidth="1.6" />
              <path d="M27.5 32c1.8-3.8 7.2-3.8 9 0-1.8 3.8-7.2 3.8-9 0Z" fill="#FFFFFF" opacity="0.82" />
              {tier >= 2 && (
                <path d="M21 25h22M21 39h22" stroke="#0369A1" strokeWidth="1.25" strokeDasharray="3 2" />
              )}
            </g>
          ) : (
            <g>
              <rect x="27" y="9" width="10" height="7" rx="2" fill={cap} stroke={INK} strokeWidth="1.6" />
              <path
                d="M25 16h14l-1.5 7 9.5 11c2.5 3 2.5 7.5 0 11-2.2 3-5.8 5-15 5s-12.8-2-15-5c-2.5-3.5-2.5-8 0-11l9.5-11L25 16Z"
                fill="#F1F5F9"
                stroke={INK}
                strokeWidth="1.75"
                strokeLinejoin="round"
              />
              <path
                d="M18.8 36.5c4.5 2 9.5-2 13.2 0s9 2 13.2 0c2 3 1.4 6.5-.5 8.8-2.2 2.6-5.5 3.7-12.7 3.7s-10.5-1.1-12.7-3.7c-1.9-2.3-2.5-5.8-.5-8.8Z"
                fill={`url(#liq_${uid})`}
              />
              <path d="M22 38c1.2 4 3.5 7 6.5 8" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" fill="none" opacity="0.72" />
              {tier === 3 && (
                <path d="M23 23h18" stroke="#FACC15" strokeWidth="2.1" strokeLinecap="round" />
              )}
              {!isHp && (
                <path d="M32 37v8M28 41h8" stroke="#ECFDF5" strokeWidth="2.0" strokeLinecap="round" />
              )}
            </g>
          )}
        </svg>
      </div>
    );
  }

  if (!equipment) return null;

  const enhanceTier = getEquipmentEnhanceVisualTier(plusLevel);
  const primary = equipment.visualPrimaryColor ?? (equipment.source === 'boss' ? '#7C2D12' : '#334155');
  const accent = equipment.visualAccentColor ?? (equipment.source === 'boss' ? '#F59E0B' : '#DC2626');
  const effectiveAura =
    enhanceTier.auraColor ??
    equipment.customAuraColor ??
    (equipment.source === 'boss' ? accent : equipment.source === 'arena' ? '#FACC15' : undefined);
  const darkPrimary = shiftHex(primary, -40);
  const lightPrimary = shiftHex(primary, 46);
  const darkAccent = shiftHex(accent, -36);
  const lightAccent = shiftHex(accent, 44);
  const isMastercraft = equipment.source !== 'toko' || enhanceTier.tier >= 1;

  const frameBorderColor =
    enhanceTier.tier >= 1
      ? enhanceTier.auraColor
      : equipment.source === 'boss'
      ? '#D97706'
      : equipment.source === 'arena'
      ? '#EAB308'
      : equipment.source === 'kustom'
      ? '#0EA5E9'
      : '#334155';

  const metalGrad = `url(#metal_${uid})`;
  const goldGrad = `url(#gold_${uid})`;
  const primGrad = `url(#prim_${uid})`;
  const accGrad = `url(#acc_${uid})`;

  const renderWeapon = () => {
    const style = equipment.visualWeapon ?? 'katana';
    switch (style) {
      case 'kunai':
        return (
          <g transform="rotate(-42 32 32)">
            <path d="M32 54 C37 59, 41 56, 43 52 C38 53, 35 53, 32 52 Z" fill={accGrad} stroke={INK} strokeWidth="1.05" />
            <polygon
              points="32,5 42.5,25 32,34.5 21.5,25"
              fill={metalGrad}
              stroke={INK}
              strokeWidth="1.55"
              strokeLinejoin="round"
            />
            <polygon points="32,7 40.5,24.5 32,31.5" fill="#FFFFFF" opacity="0.68" />
            <path d="M32 8 L32 32" stroke={GOLD_INK} strokeWidth="0.9" opacity="0.45" />
            <rect x="28.8" y="34" width="6.4" height="14" rx="1.5" fill={accGrad} stroke={INK} strokeWidth="1.4" />
            <path d="M29 37 L35 40 M35 37 L29 40 M29 42 L35 45 M35 42 L29 45" stroke={goldGrad} strokeWidth="1.0" />
            <circle cx="32" cy="53" r="4.8" fill="none" stroke={goldGrad} strokeWidth="2.8" />
            <circle cx="32" cy="53" r="4.8" fill="none" stroke={GOLD_INK} strokeWidth="0.9" />
          </g>
        );
      case 'belati_ganda':
        return (
          <g>
            <g transform="rotate(-34 32 32)">
              <path d="M27 7 L36.5 14.5 L34.5 36 L27 36 Z" fill={metalGrad} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
              <path d="M33.2 12 Q31.8 19 33.4 26 T32.6 34.5" fill="none" stroke={goldGrad} strokeWidth="1.05" opacity="0.85" />
              <polygon points="24,35 37,35 35,39.5 26,39.5" fill={goldGrad} stroke={GOLD_INK} strokeWidth="1.25" />
              <rect x="28" y="39.5" width="5.5" height="13.5" rx="1.5" fill={primGrad} stroke={INK} strokeWidth="1.35" />
            </g>
            <g transform="rotate(34 32 32)">
              <path d="M28.5 7 L38 14.5 L36 36 L28.5 36 Z" fill={metalGrad} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
              <path d="M34.6 12 Q33.2 19 34.8 26 T34 34.5" fill="none" stroke={goldGrad} strokeWidth="1.05" opacity="0.85" />
              <polygon points="25.5,35 38.5,35 36.5,39.5 27.5,39.5" fill={goldGrad} stroke={GOLD_INK} strokeWidth="1.25" />
              <rect x="29.5" y="39.5" width="5.5" height="13.5" rx="1.5" fill={primGrad} stroke={INK} strokeWidth="1.35" />
            </g>
          </g>
        );
      case 'kipas_raksasa':
        return (
          <g>
            <path
              d="M14 42 C9 21, 22 9, 39 9 C51 9, 57 20, 52 35 L30 48 Z"
              fill={primGrad}
              stroke={INK}
              strokeWidth="1.65"
              strokeLinejoin="round"
            />
            <path d="M16 37 C13 22, 24 12, 39 12 C48 12, 53 20, 49 32" fill="none" stroke={goldGrad} strokeWidth="2.6" />
            <path d="M30 48 L21 15 M30 48 L36 11 M30 48 L48 18" stroke={INK} strokeWidth="1.15" opacity="0.55" />
            <circle cx="26" cy="24" r="3.6" fill={accGrad} stroke={goldGrad} strokeWidth="1.25" />
            <circle cx="36" cy="21" r="4.2" fill={accGrad} stroke={goldGrad} strokeWidth="1.25" />
            <circle cx="43" cy="30" r="3.6" fill={accGrad} stroke={goldGrad} strokeWidth="1.25" />
            <rect
              x="14"
              y="44"
              width="16"
              height="6"
              rx="2"
              transform="rotate(-38 22 47)"
              fill="#78350F"
              stroke={INK}
              strokeWidth="1.45"
            />
            <circle cx="14" cy="53" r="3" fill="none" stroke={goldGrad} strokeWidth="1.9" />
          </g>
        );
      case 'sabit_gelap':
        return (
          <g>
            <path
              d="M17 14 C37 6, 54 15, 55 31 C44 23, 35 23, 25 28 L29 21 C24 22, 20 22, 17 20 Z"
              fill={primGrad}
              stroke={INK}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path d="M21 15 C36 10, 48 16, 51 26" stroke="#FFFFFF" strokeWidth="1.6" fill="none" opacity="0.86" />
            <path d="M21 15 L14 55" stroke="#1E293B" strokeWidth="4.6" strokeLinecap="round" />
            <path d="M21 15 L14 55" stroke={INK} strokeWidth="1.2" strokeLinecap="round" />
            <rect x="16" y="14" width="9" height="6" rx="1.5" transform="rotate(10 20 17)" fill={goldGrad} stroke={GOLD_INK} strokeWidth="1.25" />
            <path d="M14 53 C20 58, 26 54, 24 49" fill="none" stroke="#CBD5E1" strokeWidth="1.8" strokeDasharray="3 2" />
          </g>
        );
      case 'pedang_petir':
        return (
          <g transform="rotate(-40 32 32)">
            <polygon
              points="32,4 38,16 33.5,21 39.5,29 33.5,34 36.5,41 27.5,41 29.5,32 24.5,25 29.5,18 26.5,11"
              fill={primGrad}
              stroke={INK}
              strokeWidth="1.55"
              strokeLinejoin="round"
            />
            <path d="M32 7 L30 19 L34 28 L31 39" fill="none" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
            <polygon points="21,40 43,40 39,45 25,45" fill={goldGrad} stroke={GOLD_INK} strokeWidth="1.35" />
            <rect x="29" y="45" width="6" height="12" rx="1.5" fill="#1E3A8A" stroke={INK} strokeWidth="1.4" />
            <circle cx="32" cy="58" r="2.6" fill={goldGrad} stroke={GOLD_INK} strokeWidth="1.05" />
          </g>
        );
      case 'pedang_api':
        return (
          <g transform="rotate(-40 32 32)">
            <path
              d="M32 5 L41 16 L38.5 41 L25.5 41 L23 16 Z"
              fill={primGrad}
              stroke={INK}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path d="M32 9 L36 19 L34.5 38 L29.5 38 L28 19 Z" fill={accGrad} />
            <path d="M32 13 L33.4 20 L33 36 L31 36 L30.6 20 Z" fill="#FFFFFF" opacity="0.9" />
            <path d="M19 39 L45 39 L40 45.5 L24 45.5 Z" fill={goldGrad} stroke={GOLD_INK} strokeWidth="1.4" strokeLinejoin="round" />
            <rect x="29" y="45.5" width="6" height="12" rx="1.5" fill="#451A03" stroke={INK} strokeWidth="1.4" />
          </g>
        );
      case 'tombak_naga':
        return (
          <g transform="rotate(-42 32 32)">
            <path d="M25 25 C19 29, 17 34, 20 38 C23 34, 25 30, 28 26 Z" fill="#DC2626" stroke={INK} strokeWidth="1.05" />
            <path d="M39 25 C45 29, 47 34, 44 38 C41 34, 39 30, 36 26 Z" fill="#DC2626" stroke={INK} strokeWidth="1.05" />
            <path
              d="M32 4 L40 19 L32 25.5 L24 19 Z"
              fill={metalGrad}
              stroke={INK}
              strokeWidth="1.55"
              strokeLinejoin="round"
            />
            <path d="M32 6 L37 18.5 L32 23 Z" fill="#FEF9C3" opacity="0.78" />
            <rect x="29.5" y="25" width="5" height="33" rx="2" fill={accGrad} stroke={INK} strokeWidth="1.45" />
            <path d="M24 23 L32 29 L40 23" stroke={goldGrad} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );
      case 'katana':
      default:
        return (
          <g transform="rotate(-42 32 32)">
            <path
              d="M31.5 4.5 C36.2 14.5, 36.2 28, 34.5 39.5 L29 39.5 C29 28, 29 14.5, 31.5 4.5 Z"
              fill={metalGrad}
              stroke={INK}
              strokeWidth="1.55"
              strokeLinejoin="round"
            />
            {/* Mirror Cutting Edge + Carved Wavy Hamon */}
            <path d="M32.4 7.5 C34.8 16, 34.8 27, 33.8 37.5" fill="none" stroke="#FFFFFF" strokeWidth="1.15" opacity="0.9" />
            <path d="M31.8 9 Q30.5 15 32.1 21 T31.8 36" fill="none" stroke={accent} strokeWidth="1.15" opacity="0.88" />
            {/* Gold Habaki Collar + Ornate Filigree Tsuba */}
            <rect x="29" y="36.2" width="5.5" height="3.6" fill={goldGrad} stroke={GOLD_INK} strokeWidth="0.95" />
            <ellipse cx="31.8" cy="40.8" rx="9" ry="3.1" fill={goldGrad} stroke={GOLD_INK} strokeWidth="1.35" />
            <rect x="29" y="43.5" width="5.6" height="14" rx="1.5" fill={primGrad} stroke={INK} strokeWidth="1.4" />
            <path d="M29 45.8 L34.6 48.2 M34.6 45.8 L29 48.2 M29 50.5 L34.6 52.8 M34.6 50.5 L29 52.8" stroke={goldGrad} strokeWidth="1.05" />
          </g>
        );
    }
  };

  const renderHeadgear = () => {
    const style = equipment.visualHeadgear ?? 'tidak_ada';
    switch (style) {
      case 'topi_ronin':
      case 'topi_kage':
        return (
          <g>
            <path
              d="M7 38 L32 13 L57 38 Q32 45 7 38 Z"
              fill={primGrad}
              stroke={INK}
              strokeWidth="1.65"
              strokeLinejoin="round"
            />
            <path d="M32 15 L52 37 Q42 40 32 41 Z" fill="#000000" opacity="0.2" />
            <path d="M13 37 Q32 42.5 51 37" stroke={goldGrad} strokeWidth="2.8" fill="none" />
            <circle cx="32" cy="15.5" r="3.4" fill={goldGrad} stroke={GOLD_INK} strokeWidth="1.2" />
            {style === 'topi_kage' && (
              <>
                <path d="M17 40 L17 52 Q32 56 47 52 L47 40" fill="#F8FAFC" stroke={INK} strokeWidth="1.5" />
                <path d="M27 45 H37 M32 43 V51" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
              </>
            )}
          </g>
        );
      case 'topeng_anbu':
        return (
          <g>
            <path
              d="M17 15 L24 23 L40 23 L47 15 L48 36 C48 47, 39 54, 32 55 C25 54, 16 47, 16 36 Z"
              fill="#F8FAFC"
              stroke={INK}
              strokeWidth="1.65"
              strokeLinejoin="round"
            />
            <path d="M32 23 L47 15 L48 36 C48 46, 39 53, 32 54 Z" fill="#CBD5E1" opacity="0.42" />
            <path d="M21 33 L28.5 35.5 L22 38 Z" fill={INK} />
            <path d="M43 33 L35.5 35.5 L42 38 Z" fill={INK} />
            <path d="M19 25 L26.5 29.5 M45 25 L37.5 29.5 M32 23.5 L32 32" stroke={accGrad} strokeWidth="2.1" strokeLinecap="round" />
            <path d="M25 44 Q32 48 39 44" stroke={goldGrad} strokeWidth="1.9" fill="none" strokeLinecap="round" />
          </g>
        );
      case 'tanduk_oni':
        return (
          <g>
            <path d="M19 25 C11 17, 11 9, 18 7 C18 14, 22 19, 26 22" fill={goldGrad} stroke={GOLD_INK} strokeWidth="1.45" strokeLinejoin="round" />
            <path d="M45 25 C53 17, 53 9, 46 7 C46 14, 42 19, 38 22" fill={goldGrad} stroke={GOLD_INK} strokeWidth="1.45" strokeLinejoin="round" />
            <path
              d="M16 24 C16 17, 48 17, 48 24 L50 41 C50 50, 41 55, 32 55 C23 55, 14 50, 14 41 Z"
              fill={primGrad}
              stroke={INK}
              strokeWidth="1.65"
            />
            <path d="M21 34 L29 36.5 L22 39 Z" fill="#FACC15" />
            <path d="M43 34 L35 36.5 L42 39 Z" fill="#FACC15" />
            <path d="M23 46 L27 42 L32 46 L37 42 L41 46" stroke="#F8FAFC" strokeWidth="1.8" fill="none" strokeLinejoin="round" />
          </g>
        );
      case 'helm_samurai':
        return (
          <g>
            <path
              d="M13 44 L17 24 C19 16, 45 16, 47 24 L51 44 L42 47 L42 39 L22 39 L22 47 Z"
              fill={primGrad}
              stroke={INK}
              strokeWidth="1.65"
              strokeLinejoin="round"
            />
            <path d="M16 13 L32 25 L48 13 L39 28 L32 22.5 L25 28 Z" fill={goldGrad} stroke={GOLD_INK} strokeWidth="1.35" strokeLinejoin="round" />
            <circle cx="32" cy="22" r="2.6" fill={accGrad} stroke={GOLD_INK} strokeWidth="1.05" />
            <rect x="20" y="34" width="24" height="5.5" rx="1.5" fill={accGrad} stroke={INK} strokeWidth="1.3" />
          </g>
        );
      case 'helm_tenno':
        return (
          <g>
            <path
              d="M18 47 L15 27 C17 13, 47 13, 49 27 L46 47 L32 54 Z"
              fill={primGrad}
              stroke={INK}
              strokeWidth="1.65"
              strokeLinejoin="round"
            />
            <path d="M20 29 L32 35 L44 29 L32 24.5 Z" fill={accGrad} stroke={INK} strokeWidth="1.3" />
            <path d="M24 29 L32 32.5 L40 29" fill="none" stroke="#FFFFFF" strokeWidth="1.4" opacity="0.88" />
            <path d="M32 13 L32 24.5" stroke={goldGrad} strokeWidth="2.1" />
          </g>
        );
      case 'tudung_bayangan':
        return (
          <g>
            <path
              d="M13 50 L16 25 C18 12, 46 12, 48 25 L51 50 Q32 55 13 50 Z"
              fill={primGrad}
              stroke={INK}
              strokeWidth="1.65"
            />
            <path d="M21 45 L22 27 C24 20, 40 20, 42 27 L43 45 Z" fill="#090D16" />
            <path d="M16 49 Q32 53 48 49" fill="none" stroke={goldGrad} strokeWidth="1.3" opacity="0.82" />
            <ellipse cx="27" cy="34" rx="3.1" ry="1.6" fill={accent} />
            <ellipse cx="37" cy="34" rx="3.1" ry="1.6" fill={accent} />
            <circle cx="27" cy="34" r="1.1" fill="#FFFFFF" />
            <circle cx="37" cy="34" r="1.1" fill="#FFFFFF" />
          </g>
        );
      case 'tidak_ada':
      default:
        return (
          <g>
            <path
              d="M9 29 Q32 21 55 29 L53 40 Q32 33 11 40 Z"
              fill={primGrad}
              stroke={INK}
              strokeWidth="1.65"
            />
            <rect x="20" y="25.5" width="24" height="13" rx="2.8" fill={metalGrad} stroke={INK} strokeWidth="1.5" />
            <path d="M26 32 Q32 28 38 32 Q32 35 26 32" fill="none" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="23.5" cy="32" r="1.2" fill={INK} />
            <circle cx="40.5" cy="32" r="1.2" fill={INK} />
          </g>
        );
    }
  };

  const renderBody = () => {
    const style = equipment.customArmorStyle ?? 'standar';
    return (
      <g>
        <path
          d="M15 18 L24 12 L32 19 L40 12 L49 18 L56 30 L47 34 L45 54 L19 54 L17 34 L8 30 Z"
          fill={primGrad}
          stroke={INK}
          strokeWidth="1.65"
          strokeLinejoin="round"
        />
        {/* Woven Haori Texture Clipped inside Armor Silhouette */}
        <path
          d="M15 18 L24 12 L32 19 L40 12 L49 18 L56 30 L47 34 L45 54 L19 54 L17 34 L8 30 Z"
          fill={`url(#wave_${uid})`}
          opacity="0.55"
        />
        {style === 'zirah_samurai' || style === 'zirah_tenno' ? (
          <>
            <rect x="21" y="23" width="22" height="7" rx="1.5" fill={darkPrimary} stroke={goldGrad} strokeWidth="1.25" />
            <rect x="21" y="32" width="22" height="7" rx="1.5" fill={darkPrimary} stroke={goldGrad} strokeWidth="1.25" />
            <path d="M11 22 L20 17 L21 29 L12 31 Z" fill={accGrad} stroke={goldGrad} strokeWidth="1.25" />
            <path d="M53 22 L44 17 L43 29 L52 31 Z" fill={accGrad} stroke={goldGrad} strokeWidth="1.25" />
            <circle cx="32" cy="26.5" r="2.2" fill={goldGrad} />
          </>
        ) : style === 'rompi_jounin' ? (
          <>
            <rect x="21" y="25" width="8.5" height="10.5" rx="1.5" fill={darkPrimary} stroke={INK} strokeWidth="1.25" />
            <rect x="34.5" y="25" width="8.5" height="10.5" rx="1.5" fill={darkPrimary} stroke={INK} strokeWidth="1.25" />
            <line x1="32" y1="19" x2="32" y2="53" stroke={goldGrad} strokeWidth="1.4" />
          </>
        ) : (
          <path d="M24 14 L36 37 M40 14 L30 28" stroke={goldGrad} strokeWidth="2.0" strokeLinecap="round" />
        )}
        <rect x="18" y="41" width="28" height="6.8" rx="1.5" fill={accGrad} stroke={INK} strokeWidth="1.4" />
        <line x1="19" y1="44.4" x2="45" y2="44.4" stroke={goldGrad} strokeWidth="1.15" />
        <rect x="29" y="41.5" width="6" height="5.8" rx="1.2" fill={goldGrad} stroke={GOLD_INK} strokeWidth="1.05" />
        {style === 'jubah_kage' && (
          <path d="M19 53 L24 47.5 L29 53 L34 47.5 L39 53 L45 48.5" stroke="#DC2626" strokeWidth="2.2" fill="none" />
        )}
      </g>
    );
  };

  const renderVambrace = () => {
    const style = equipment.visualVambrace ?? 'pelat_shinobi';
    return (
      <g transform="rotate(-18 32 32)">
        <path
          d="M20 14 L44 14 L40 49 L24 49 Z"
          fill={primGrad}
          stroke={INK}
          strokeWidth="1.65"
          strokeLinejoin="round"
        />
        <rect x="21.5" y="21" width="21" height="5.2" rx="1.5" fill={accGrad} stroke={goldGrad} strokeWidth="1.2" />
        <rect x="23" y="34" width="18" height="5.2" rx="1.5" fill={accGrad} stroke={goldGrad} strokeWidth="1.2" />
        {(style === 'cakar_wyvern' || style === 'bracer_kage') && (
          <>
            <path d="M22 14 L17 5 L27 14" fill={metalGrad} stroke={INK} strokeWidth="1.3" />
            <path d="M32 14 L32 3 L36 14" fill={metalGrad} stroke={INK} strokeWidth="1.3" />
            <path d="M42 14 L47 5 L37 14" fill={metalGrad} stroke={INK} strokeWidth="1.3" />
          </>
        )}
        {style === 'lengan_tenno' && (
          <circle cx="32" cy="30" r="3.8" fill="#38BDF8" stroke={goldGrad} strokeWidth="1.25" />
        )}
      </g>
    );
  };

  const renderGreaves = () => {
    const style = equipment.visualGreaves ?? 'pelindung_betis';
    return (
      <g>
        <path
          d="M21 10 L38 10 L39 41 L52 45 C54 46, 54 53, 49 53 L19 53 L19 42 Z"
          fill={primGrad}
          stroke={INK}
          strokeWidth="1.65"
          strokeLinejoin="round"
        />
        <rect x="20.5" y="18" width="17.5" height="5.2" rx="1.5" fill={accGrad} stroke={goldGrad} strokeWidth="1.2" />
        <rect x="20.5" y="30" width="17.5" height="5.2" rx="1.5" fill={accGrad} stroke={goldGrad} strokeWidth="1.2" />
        <rect x="18" y="48.5" width="35" height="4.8" rx="1.5" fill={darkPrimary} stroke={INK} strokeWidth="1.35" />
        {style === 'sepatu_cakar' && (
          <path d="M48 45 L57 42.5 L53 50.5 Z" fill={metalGrad} stroke={INK} strokeWidth="1.3" />
        )}
        {style === 'sepatu_kage' && (
          <circle cx="29" cy="24" r="3.2" fill={goldGrad} stroke={GOLD_INK} strokeWidth="1.1" />
        )}
      </g>
    );
  };

  return (
    <div
      style={{
        width: size,
        height: size,
        borderColor: frameBorderColor,
        boxShadow:
          enhanceTier.tier >= 1 && enhanceTier.auraColor
            ? `inset 0 0 14px ${enhanceTier.auraColor}38, 0 0 10px ${enhanceTier.auraColor}28`
            : undefined,
      }}
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-gradient-to-br from-[#1B263B] via-[#111827] to-[#090D16] shadow-inner ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 64" className="h-full w-full">
        <defs>
          <radialGradient id={`eqglow_${uid}`} cx="50%" cy="46%" r="56%">
            <stop offset="0%" stopColor={effectiveAura ?? accent} stopOpacity={effectiveAura ? 0.44 : 0.22} />
            <stop offset="100%" stopColor="#090D16" stopOpacity="0" />
          </radialGradient>
          <pattern id={`wave_${uid}`} width="12" height="8" patternUnits="userSpaceOnUse">
            <path
              d="M0 8 A6 6 0 0 1 12 8 M-6 4 A6 6 0 0 1 6 4 M6 4 A6 6 0 0 1 18 4"
              fill="none"
              stroke="#FDE68A"
              strokeWidth="0.5"
              opacity="0.24"
            />
          </pattern>
          <linearGradient id={`metal_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="28%" stopColor="#E2E8F0" />
            <stop offset="62%" stopColor="#94A3B8" />
            <stop offset="100%" stopColor="#334155" />
          </linearGradient>
          <linearGradient id={`gold_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FEF9C3" />
            <stop offset="35%" stopColor="#FACC15" />
            <stop offset="72%" stopColor="#D97706" />
            <stop offset="100%" stopColor="#78350F" />
          </linearGradient>
          <linearGradient id={`prim_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={lightPrimary} />
            <stop offset="48%" stopColor={primary} />
            <stop offset="100%" stopColor={darkPrimary} />
          </linearGradient>
          <linearGradient id={`acc_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={lightAccent} />
            <stop offset="52%" stopColor={accent} />
            <stop offset="100%" stopColor={darkAccent} />
          </linearGradient>
        </defs>

        <rect width="64" height="64" fill={`url(#eqglow_${uid})`} />
        <rect width="64" height="64" fill={`url(#wave_${uid})`} opacity="0.34" />
        {/* Traditional Forged Maki-e Corner Filigree Brackets on Rare / Enhanced Gear */}
        {isMastercraft && (
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path
              d="M4 12 V4 H12 M52 4 H60 V12 M4 52 V60 H12 M52 60 H60 V52"
              stroke={enhanceTier.tier >= 1 ? frameBorderColor : goldGrad}
              strokeWidth="1.45"
              strokeOpacity="0.82"
            />
            <circle cx="6.5" cy="6.5" r="0.9" fill="#FEF08A" opacity="0.82" />
            <circle cx="57.5" cy="6.5" r="0.9" fill="#FEF08A" opacity="0.82" />
            <circle cx="6.5" cy="57.5" r="0.9" fill="#FEF08A" opacity="0.82" />
            <circle cx="57.5" cy="57.5" r="0.9" fill="#FEF08A" opacity="0.82" />
          </g>
        )}

        {equipment.slot === 'senjata' && renderWeapon()}
        {equipment.slot === 'kepala' && renderHeadgear()}
        {equipment.slot === 'badan' && renderBody()}
        {equipment.slot === 'vambrace' && renderVambrace()}
        {equipment.slot === 'greaves' && renderGreaves()}

        {/* Subtle Diagonal Metallic Sheen on Enhanced +N Equipment */}
        {enhanceTier.tier >= 1 && (
          <line
            x1="8"
            y1="54"
            x2="54"
            y2="8"
            stroke="#FEF9C3"
            strokeWidth="1.6"
            strokeLinecap="round"
            className="anim-blade-sheen"
            opacity="0.45"
          />
        )}
      </svg>

      {plusLevel > 0 && (
        <span
          className="font-mono-num pointer-events-none absolute right-0.5 bottom-0.5 rounded px-1 py-[0.5px] text-[9px] leading-none font-black tracking-tight shadow-sm"
          style={{
            backgroundColor: '#090D16E6',
            color: enhanceTier.auraColor ?? '#FDE047',
            border: `1px solid ${enhanceTier.auraColor ?? '#CA8A04'}`,
          }}
        >
          +{plusLevel}
        </span>
      )}
    </div>
  );
};
