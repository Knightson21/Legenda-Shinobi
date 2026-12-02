import type { ArmorStyleType, ElementType } from './types';

export type HaoriPatternKind = 'asanoha' | 'seigaiha' | 'ichimatsu' | 'uroko';

export interface PainterlyCharacterPalette {
  // Material-tinted thin colored lineart inks (replaces flat black cartoon strokes)
  skinInk: string;
  clothInk: string;
  accentInk: string;
  hairInk: string;
  metalInk: string;
  /** Calligraphic Ufotable/Kimetsu upper-eyelash & focal expression ink */
  eyeInk: string;

  // Painterly directional skin tones with subsurface scattering warmth
  skinHighlight: string;
  skinBase: string;
  skinSss: string;
  skinShadow: string;
  skinDeepShadow: string;
  skinBlush: string;

  // Painterly garment tones (key light -> base -> cool shadow -> reflected bounce)
  clothHighlight: string;
  clothBase: string;
  clothShadow: string;
  clothDeepShadow: string;
  clothBounce: string;

  // Painterly accent / obi / trim tones
  accHighlight: string;
  accBase: string;
  accShadow: string;

  // Kimetsu-inspired 4-stop dip-dye ombre hair tones
  hairRoot: string;
  hairBase: string;
  hairMid: string;
  hairDipTip: string;
  hairSheen: string;

  // Vambrace & Greaves painterly tones
  vambHighlight: string;
  vambBase: string;
  vambShadow: string;
  vambInk: string;
  greaveHighlight: string;
  greaveBase: string;
  greaveShadow: string;
  greaveInk: string;

  // Traditional Japanese Forged Mastercraft (Tamahagane steel & Maki-e gold filigree)
  goldLight: string;
  goldBase: string;
  goldDeep: string;
  goldInk: string;
  forgedSteelLight: string;
  forgedSteelMid: string;
  forgedSteelDark: string;
  forgedSteelDeep: string;
  haoriPatternStroke: string;
  haoriPatternFill: string;
  haoriPatternKind: HaoriPatternKind;
}

interface Rgb {
  r: number;
  g: number;
  b: number;
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function hexToRgb(hex: string, fallback: Rgb = { r: 30, g: 38, b: 56 }): Rgb {
  if (!hex || typeof hex !== 'string') return fallback;
  const clean = hex.trim().replace('#', '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return Number.isNaN(r) ? fallback : { r, g, b };
  }
  if (clean.length !== 6) return fallback;
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return fallback;
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function rgbToHex(rgb: Rgb): string {
  const r = clampByte(rgb.r).toString(16).padStart(2, '0');
  const g = clampByte(rgb.g).toString(16).padStart(2, '0');
  const b = clampByte(rgb.b).toString(16).padStart(2, '0');
  return `#${r}${g}${b}`;
}

export function mixHex(hexA: string, hexB: string, t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return rgbToHex({
    r: a.r + (b.r - a.r) * clamped,
    g: a.g + (b.g - a.g) * clamped,
    b: a.b + (b.b - a.b) * clamped,
  });
}

function rgbLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

const ELEMENT_DIP_TIP_TINT: Record<ElementType, string> = {
  angin: '#34D399',
  api: '#F97316',
  petir: '#FACC15',
  air: '#38BDF8',
  tanah: '#D97706',
};

/**
 * Selects a harmonious traditional Japanese kimono/haori textile motif
 * (Asanoha, Seigaiha, Ichimatsu, or Uroko) based on element & armor style.
 */
export function resolveHaoriPatternKind(
  element?: ElementType,
  armorStyle?: ArmorStyleType
): HaoriPatternKind {
  if (armorStyle === 'zirah_samurai' || armorStyle === 'jubah_kage') return 'seigaiha';
  if (armorStyle === 'jubah_anbu' || armorStyle === 'zirah_tenno') return 'asanoha';
  switch (element) {
    case 'air':
      return 'seigaiha';
    case 'angin':
      return 'ichimatsu';
    case 'api':
    case 'petir':
      return 'uroko';
    case 'tanah':
    default:
      return 'asanoha';
  }
}

/**
 * Computes a refined Kimetsu no Yaiba-style dip-dye ombre tip color from the chosen hair color
 * and optional element/accent tint: dark hair develops subtle luminous colored tips while
 * lighter/vivid hair shifts gracefully into a warm-luminous tip gradient without losing identity.
 */
export function computeDipDyeHairTip(
  hairColor: string,
  element?: ElementType,
  accentColor?: string
): string {
  const lum = rgbLuminance(hairColor);
  const targetTint = element
    ? ELEMENT_DIP_TIP_TINT[element]
    : accentColor ?? '#E11D48';

  if (lum < 0.28) {
    // Classic Kimetsu dark-hair -> vibrant colored ombre tips (like Tanjiro / Nezuko / Muichiro)
    return mixHex(hairColor, targetTint, 0.56);
  }
  if (lum < 0.62) {
    // Mid-tone hair -> luminous sunset/elemental kissed tips
    return mixHex(mixHex(hairColor, '#FFF4E6', 0.28), targetTint, 0.34);
  }
  // Already light/silver/blonde hair -> soft warm pearl-rose or element pastel tips
  return mixHex(hairColor, targetTint, 0.24);
}

/**
 * Derives a cohesive semi-realistic anime painterly palette + material-tinted thin colored
 * lineart inks + traditional Tamahagane/Maki-e mastercraft tokens directly from existing colors.
 */
export function buildPainterlyCharacterPalette(params: {
  skinColor: string;
  bodyPrim: string;
  bodyAcc: string;
  hairColor: string;
  vambPrim?: string;
  greavePrim?: string;
  rimColor?: string;
  element?: ElementType;
  armorStyle?: ArmorStyleType;
}): PainterlyCharacterPalette {
  const {
    skinColor,
    bodyPrim,
    bodyAcc,
    hairColor,
    vambPrim = '#1E2430',
    greavePrim = '#1E2430',
    rimColor = '#E2E8F0',
    element,
    armorStyle,
  } = params;

  // Material-tinted thin colored lineart inks (rich, warm/chromatic, never harsh flat pure black)
  const skinInk = mixHex(skinColor, '#4A1F1A', 0.66);
  const clothInk = mixHex(bodyPrim, '#0E1322', 0.68);
  const accentInk = mixHex(bodyAcc, '#1C0D12', 0.64);
  const hairInk = mixHex(hairColor, '#130E18', 0.68);
  const metalInk = '#1C2638';
  const eyeInk = '#171016';

  // Painterly skin ramp: warm ivory key light -> skin base -> rosy SSS boundary -> cool-mauve shadow
  const skinHighlight = mixHex(skinColor, '#FFF8F0', 0.34);
  const skinSss = mixHex(skinColor, '#E06D58', 0.24);
  const skinShadow = mixHex(skinColor, '#8A4E5A', 0.34);
  const skinDeepShadow = mixHex(skinColor, '#5E3240', 0.52);
  const skinBlush = mixHex(skinColor, '#F45B69', 0.42);

  // Painterly cloth ramp with subtle cool shadows & rim-tinted reflected bounce light
  const clothHighlight = mixHex(bodyPrim, '#F8FAFC', 0.26);
  const clothShadow = mixHex(bodyPrim, '#0F1528', 0.42);
  const clothDeepShadow = mixHex(bodyPrim, '#090D1A', 0.62);
  const clothBounce = mixHex(clothShadow, rimColor, 0.24);

  // Painterly accent ramp
  const accHighlight = mixHex(bodyAcc, '#FFF7ED', 0.3);
  const accShadow = mixHex(bodyAcc, '#1A0D18', 0.44);

  // Kimetsu-style 4-stop dip-dye ombre hair ramp
  const hairRoot = mixHex(hairColor, '#0D0A14', 0.46);
  const hairMid = mixHex(hairColor, '#FFFFFF', 0.08);
  const hairDipTip = computeDipDyeHairTip(hairColor, element, bodyAcc);
  const hairSheen = mixHex(hairDipTip, '#FFFFFF', 0.64);

  // Vambrace & Greaves painterly ramps
  const vambHighlight = mixHex(vambPrim, '#F1F5F9', 0.28);
  const vambShadow = mixHex(vambPrim, '#0A0F1D', 0.46);
  const vambInk = mixHex(vambPrim, '#0D1220', 0.66);

  const greaveHighlight = mixHex(greavePrim, '#F1F5F9', 0.28);
  const greaveShadow = mixHex(greavePrim, '#0A0F1D', 0.46);
  const greaveInk = mixHex(greavePrim, '#0D1220', 0.66);

  // Traditional Maki-e Gold Filigree & Forged Tamahagane Steel tokens
  const goldLight = '#FEF3C7';
  const goldBase = '#F59E0B';
  const goldDeep = '#92400E';
  const goldInk = '#451A03';

  const forgedSteelLight = '#F8FAFC';
  const forgedSteelMid = '#CBD5E1';
  const forgedSteelDark = '#475569';
  const forgedSteelDeep = '#1E293B';

  // Harmonious Haori textile pattern tint (contrasts gracefully whether fabric is dark or light)
  const clothLum = rgbLuminance(bodyPrim);
  const haoriPatternStroke =
    clothLum < 0.42
      ? mixHex(bodyAcc, '#FEF3C7', 0.36)
      : mixHex(bodyPrim, '#1E293B', 0.54);
  const haoriPatternFill =
    clothLum < 0.42
      ? mixHex(bodyPrim, '#090D16', 0.48)
      : mixHex(bodyPrim, bodyAcc, 0.22);
  const haoriPatternKind = resolveHaoriPatternKind(element, armorStyle);

  return {
    skinInk,
    clothInk,
    accentInk,
    hairInk,
    metalInk,
    eyeInk,
    skinHighlight,
    skinBase: skinColor,
    skinSss,
    skinShadow,
    skinDeepShadow,
    skinBlush,
    clothHighlight,
    clothBase: bodyPrim,
    clothShadow,
    clothDeepShadow,
    clothBounce,
    accHighlight,
    accBase: bodyAcc,
    accShadow,
    hairRoot,
    hairBase: hairColor,
    hairMid,
    hairDipTip,
    hairSheen,
    vambHighlight,
    vambBase: vambPrim,
    vambShadow,
    vambInk,
    greaveHighlight,
    greaveBase: greavePrim,
    greaveShadow,
    greaveInk,
    goldLight,
    goldBase,
    goldDeep,
    goldInk,
    forgedSteelLight,
    forgedSteelMid,
    forgedSteelDark,
    forgedSteelDeep,
    haoriPatternStroke,
    haoriPatternFill,
    haoriPatternKind,
  };
}
