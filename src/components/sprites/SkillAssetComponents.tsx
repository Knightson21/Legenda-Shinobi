import React from 'react';
import {
  SKILL_ASSET_BY_ID,
  type SkillAssetId,
  type SkillVfxMotionStyle,
} from '../../game/assetRegistry';
import type { JutsuCategory } from '../../game/types';

interface SkillIconProps {
  skillId?: SkillAssetId;
  category?: JutsuCategory;
  size?: number;
  accentColor?: string;
  className?: string;
  alt?: string;
}

const ELEMENT_BG_PALETTE: Record<
  JutsuCategory,
  { top: string; bot: string; rim: string; glow: string; hi: string }
> = {
  api: { top: '#7F1D1D', bot: '#1C0909', rim: '#F97316', glow: '#FB923C', hi: '#FEF08A' },
  air: { top: '#0C4A6E', bot: '#061A29', rim: '#38BDF8', glow: '#0EA5E9', hi: '#E0F2FE' },
  petir: { top: '#713F12', bot: '#1A1104', rim: '#FACC15', glow: '#EAB308', hi: '#FEF9C3' },
  angin: { top: '#065F46', bot: '#041F17', rim: '#34D399', glow: '#10B981', hi: '#D1FAE5' },
  tanah: { top: '#78350F', bot: '#1C0F06', rim: '#F59E0B', glow: '#D97706', hi: '#FDE68A' },
  taijutsu: { top: '#881337', bot: '#1E0810', rim: '#FB7185', glow: '#F43F5E', hi: '#FFE4E6' },
  genjutsu: { top: '#581C87', bot: '#160726', rim: '#F43F5E', glow: '#A855F7', hi: '#FCE7F3' },
  bloodline: { top: '#4C1D95', bot: '#15082E', rim: '#C084FC', glow: '#9333EA', hi: '#F3E8FF' },
};

/**
 * Renders crisp, bespoke HD vector illustration inside a 64x64 viewBox for every skill_01..skill_40.
 * Zero blurry PNG sprite-sheet crops.
 */
function renderSkillArtwork(skillId: SkillAssetId | undefined, cat: JutsuCategory): React.ReactNode {
  const pal = ELEMENT_BG_PALETTE[cat] ?? ELEMENT_BG_PALETTE.taijutsu;
  const ink = '#090D16';

  switch (skillId) {
    /* ===== PETIR (Lightning) ===== */
    case 'skill_01': // Aliran Petir Tanah (forked ground lightning)
      return (
        <g>
          <path d="M10 48 Q32 42 54 48 L54 55 L10 55 Z" fill="#422006" stroke={ink} strokeWidth="1.6" />
          <polyline points="20,46 27,32 22,32 31,14 29,28 36,28 28,46" fill="#FEF08A" stroke={ink} strokeWidth="1.4" strokeLinejoin="round" />
          <polyline points="38,46 43,35 39,35 46,20 44,32 49,32 43,46" fill="#38BDF8" stroke={ink} strokeWidth="1.3" strokeLinejoin="round" />
          <circle cx="31" cy="46" r="5" fill="#FACC15" opacity="0.7" />
        </g>
      );
    case 'skill_05': // Tombak Petir (diagonal electric spear)
      return (
        <g>
          <line x1="12" y1="50" x2="50" y2="14" stroke="#FACC15" strokeWidth="5.5" strokeLinecap="round" />
          <line x1="12" y1="50" x2="50" y2="14" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
          <polygon points="54,10 40,15 49,24" fill="#FEF9C3" stroke={ink} strokeWidth="1.4" />
          <path d="M18 32 L26 28 L24 38 M32 20 L40 22 L38 30" fill="none" stroke="#7DD3FC" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case 'skill_14': // Tusukan Chidori Kilat (blazing palm lightning ball)
      return (
        <g>
          <circle cx="32" cy="32" r="15" fill="#38BDF8" opacity="0.45" />
          <circle cx="32" cy="32" r="9.5" fill="#FFFFFF" stroke="#0EA5E9" strokeWidth="2.4" />
          <path d="M32 7 L34 18 L43 13 L38 24 L55 24 L42 32 L54 41 L39 39 L44 52 L32 43 L22 53 L26 40 L10 41 L21 32 L11 23 L25 24 L20 12 L29 19 Z" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.2" opacity="0.92" />
          <circle cx="32" cy="32" r="5" fill="#FFFFFF" />
        </g>
      );
    case 'skill_15': // Pilar Petir Kembar (twin vertical sky bolts)
      return (
        <g>
          <polygon points="22,8 14,31 21,31 16,54 30,27 23,27" fill="#FEF08A" stroke={ink} strokeWidth="1.5" strokeLinejoin="round" />
          <polygon points="44,8 36,31 43,31 38,54 52,27 45,27" fill="#FACC15" stroke={ink} strokeWidth="1.5" strokeLinejoin="round" />
          <ellipse cx="32" cy="52" rx="20" ry="4" fill="#38BDF8" opacity="0.65" />
        </g>
      );
    case 'skill_26': // Gelombang Energi Petir / Kirin beam
      return (
        <g>
          <path d="M10 38 Q22 18 36 26 Q46 32 55 18 L52 38 Q40 46 28 38 Q18 32 10 46 Z" fill="#38BDF8" stroke={ink} strokeWidth="1.5" />
          <path d="M14 36 Q26 24 38 30 L52 24" fill="none" stroke="#FEF9C3" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="48" cy="24" r="5.5" fill="#FFFFFF" stroke="#FACC15" strokeWidth="2" />
        </g>
      );
    case 'skill_27': // Roh Dewa Halilintar (Raijin drums + mega bolt)
      return (
        <g>
          <circle cx="32" cy="32" r="20" fill="none" stroke="#FACC15" strokeWidth="2.4" strokeDasharray="6 4" />
          <circle cx="32" cy="12" r="4.5" fill="#FDE047" stroke={ink} strokeWidth="1.3" />
          <circle cx="15" cy="23" r="4" fill="#FDE047" stroke={ink} strokeWidth="1.3" />
          <circle cx="49" cy="23" r="4" fill="#FDE047" stroke={ink} strokeWidth="1.3" />
          <polygon points="35,16 22,34 31,34 26,52 43,30 34,30" fill="#FFFFFF" stroke="#0EA5E9" strokeWidth="1.8" strokeLinejoin="round" />
        </g>
      );
    case 'skill_35': // Rantai Belenggu Kilat (electric prison chains)
      return (
        <g>
          <path d="M12 18 L52 46 M52 18 L12 46" stroke="#FACC15" strokeWidth="5" strokeLinecap="round" strokeDasharray="7 4" />
          <path d="M12 18 L52 46 M52 18 L12 46" stroke="#FEF9C3" strokeWidth="2" strokeLinecap="round" strokeDasharray="7 4" />
          <circle cx="32" cy="32" r="9" fill="#0C4A6E" stroke="#38BDF8" strokeWidth="2.4" />
          <polygon points="33.5,25 28.5,32.5 32,32.5 30.5,39 36,31 32.5,31" fill="#FEF08A" />
        </g>
      );
    case 'skill_38': // Sambaran Petir Langit (sky storm cloud + bolt)
      return (
        <g>
          <path d="M14 23 C14 16 22 14 26 17 C29 11 40 11 42 17 C48 16 52 21 50 26 L16 26 Z" fill="#475569" stroke={ink} strokeWidth="1.5" />
          <polygon points="35,24 23,39 31,39 27,54 43,36 34,36" fill="#FEF08A" stroke={ink} strokeWidth="1.5" strokeLinejoin="round" />
        </g>
      );

    /* ===== GENJUTSU (Eye, Crows, Mental Mirror) ===== */
    case 'skill_02': // Genjutsu: Tatapan Segel Pusing (crimson hypnotic eye)
      return (
        <g>
          <circle cx="32" cy="32" r="21" fill="none" stroke="#C084FC" strokeWidth="1.8" strokeDasharray="4 3" opacity="0.85" />
          <path d="M9 32 C17 18, 47 18, 55 32 C47 46, 17 46, 9 32 Z" fill="#E11D48" stroke={ink} strokeWidth="2" />
          <circle cx="32" cy="32" r="10.5" fill="#9F1239" stroke="#FCE7F3" strokeWidth="1.5" />
          <circle cx="32" cy="32" r="4.5" fill={ink} />
          <circle cx="32" cy="24" r="2.1" fill={ink} />
          <circle cx="38.8" cy="36" r="2.1" fill={ink} />
          <circle cx="25.2" cy="36" r="2.1" fill={ink} />
          <circle cx="29.5" cy="29.5" r="1.8" fill="#FFFFFF" />
        </g>
      );
    case 'skill_03': // Genjutsu: Kawanan Gagak Bayangan (crimson moon + shadow crows)
      return (
        <g>
          <circle cx="32" cy="30" r="16" fill="#E11D48" opacity="0.85" stroke="#FDA4AF" strokeWidth="1.5" />
          {/* Three sharp silhouette crows */}
          <path d="M12 24 Q20 18 27 25 Q22 24 19 29 Q17 25 12 24 Z" fill={ink} />
          <path d="M34 19 Q43 13 52 21 Q46 20 43 26 Q40 21 34 19 Z" fill={ink} />
          <path d="M20 39 Q32 30 46 39 Q38 38 33 46 Q29 39 20 39 Z" fill={ink} stroke="#C084FC" strokeWidth="0.9" />
          <circle cx="33" cy="39" r="1.4" fill="#FB7185" />
        </g>
      );
    case 'skill_04': // Genjutsu: Belenggu Cermin Mental (shattered amethyst mirror & mental seal)
      return (
        <g>
          <polygon points="32,8 52,20 46,48 18,48 12,20" fill="#3B0764" stroke="#E879F9" strokeWidth="2" />
          <path d="M32 8 L32 48 M12 20 L46 48 M52 20 L18 48" stroke="#FCE7F3" strokeWidth="1.4" opacity="0.8" />
          <circle cx="32" cy="30" r="9" fill="#9333EA" stroke="#FFFFFF" strokeWidth="1.8" />
          <path d="M24 30 Q32 23 40 30 Q32 37 24 30 Z" fill="#F43F5E" />
          <circle cx="32" cy="30" r="2.2" fill={ink} />
        </g>
      );

    /* ===== API (Fire) ===== */
    case 'skill_10': // Bola Api Katon (blazing fireball)
      return (
        <g>
          <path d="M10 38 C16 20 30 14 44 16 C40 22 44 26 52 28 C44 36 46 44 38 48 C24 52 14 46 10 38 Z" fill="#EA580C" stroke={ink} strokeWidth="1.5" />
          <circle cx="36" cy="33" r="12" fill="#F97316" />
          <circle cx="37" cy="33" r="7.5" fill="#FEF08A" />
          <circle cx="39" cy="32" r="3.5" fill="#FFFFFF" />
        </g>
      );
    case 'skill_11': // Hujan Bunga Phoenix (triple fire blossoms)
      return (
        <g>
          <circle cx="20" cy="24" r="7" fill="#F97316" stroke={ink} strokeWidth="1.3" />
          <circle cx="20" cy="24" r="3.5" fill="#FEF08A" />
          <circle cx="44" cy="20" r="8" fill="#EA580C" stroke={ink} strokeWidth="1.3" />
          <circle cx="44" cy="20" r="4" fill="#FEF08A" />
          <circle cx="34" cy="43" r="9" fill="#DC2626" stroke={ink} strokeWidth="1.4" />
          <circle cx="34" cy="43" r="4.8" fill="#FDE047" />
          <path d="M12 18 L18 22 M36 12 L42 18 M24 36 L31 41" stroke="#FED7AA" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case 'skill_18': // Sayap Burung Phoenix (spread flaming wings)
      return (
        <g>
          <path d="M32 36 C24 22 14 14 8 18 C11 26 14 34 22 40 L32 48 L42 40 C50 34 53 26 56 18 C50 14 40 22 32 36 Z" fill="#F97316" stroke={ink} strokeWidth="1.5" />
          <path d="M32 39 C26 28 19 23 14 25 C17 31 20 36 26 41 L32 46 L38 41 C44 36 47 31 50 25 C45 23 38 28 32 39 Z" fill="#FEF08A" />
          <polygon points="32,14 36,28 32,33 28,28" fill="#FFFFFF" />
        </g>
      );
    case 'skill_19': // Pusaran Pilar Neraka / Naga Api (rising flame pillar)
      return (
        <g>
          <path d="M20 54 C16 38 22 26 32 9 C42 26 48 38 44 54 Z" fill="#DC2626" stroke={ink} strokeWidth="1.5" />
          <path d="M25 54 C22 42 26 32 32 19 C38 32 42 42 39 54 Z" fill="#F97316" />
          <path d="M29 54 C28 45 30 39 32 31 C34 39 36 45 35 54 Z" fill="#FEF08A" />
          <path d="M16 42 Q32 34 48 42" fill="none" stroke="#FDE047" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );
    case 'skill_20': // Roda Api Berputar (spinning fire wheel)
      return (
        <g>
          <circle cx="32" cy="32" r="18" fill="none" stroke="#F97316" strokeWidth="6" strokeDasharray="11 5" />
          <circle cx="32" cy="32" r="12" fill="none" stroke="#FEF08A" strokeWidth="3" />
          <circle cx="32" cy="32" r="6" fill="#DC2626" stroke="#FEF08A" strokeWidth="1.5" />
        </g>
      );
    case 'skill_21': // Sinar Matahari Katon (solar flare burst)
      return (
        <g>
          <polygon points="32,6 37,20 51,13 44,27 58,32 44,37 51,51 37,44 32,58 27,44 13,51 20,37 6,32 20,27 13,13 27,20" fill="#F97316" stroke={ink} strokeWidth="1.2" />
          <circle cx="32" cy="32" r="11" fill="#FEF08A" />
          <circle cx="32" cy="32" r="6" fill="#FFFFFF" />
        </g>
      );
    case 'skill_28': // Rentetan Bom Api / Meteor Neraka (falling meteors)
      return (
        <g>
          <path d="M18 10 L44 36" stroke="#FB923C" strokeWidth="7" strokeLinecap="round" opacity="0.65" />
          <circle cx="43" cy="36" r="11" fill="#B91C1C" stroke="#FEF08A" strokeWidth="2" />
          <path d="M38 33 L46 39 M44 30 L39 41" stroke="#FEF08A" strokeWidth="1.6" />
          <circle cx="21" cy="43" r="6.5" fill="#EA580C" stroke="#FDE047" strokeWidth="1.6" />
        </g>
      );

    /* ===== AIR (Water) ===== */
    case 'skill_08': // Taring Cambuk Air (coiled water whip)
      return (
        <g>
          <path d="M11 48 C14 26 28 16 42 22 C52 26 52 40 39 42 C30 43 26 35 32 30" fill="none" stroke="#0EA5E9" strokeWidth="6.5" strokeLinecap="round" />
          <path d="M11 48 C14 26 28 16 42 22 C52 26 52 40 39 42" fill="none" stroke="#E0F2FE" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="51" cy="18" r="3" fill="#BAE6FD" />
        </g>
      );
    case 'skill_09': // Kabut Geiser Pemulih (healing mist droplets + cross)
      return (
        <g>
          <path d="M32 10 C22 24 16 31 16 39 C16 47.5 23.2 54 32 54 C40.8 54 48 47.5 48 39 C48 31 42 24 32 10 Z" fill="#0EA5E9" stroke={ink} strokeWidth="1.5" />
          <rect x="29.5" y="29" width="5" height="16" rx="1.2" fill="#E0F2FE" />
          <rect x="24" y="34.5" width="16" height="5" rx="1.2" fill="#E0F2FE" />
        </g>
      );
    case 'skill_22': // Peluru Tekanan Air (high-pressure water bullet)
      return (
        <g>
          <path d="M10 32 L38 18 C48 18 54 24 54 32 C54 40 48 46 38 46 Z" fill="#0284C7" stroke={ink} strokeWidth="1.5" />
          <path d="M18 32 L40 24 C46 24 50 28 50 32 C50 36 46 40 40 40 Z" fill="#7DD3FC" />
          <circle cx="43" cy="32" r="4" fill="#FFFFFF" />
        </g>
      );
    case 'skill_23': // Pusaran Tsunami Naga (water dragon wave)
      return (
        <g>
          <path d="M10 48 C12 26 26 12 46 14 C38 20 38 26 48 28 C44 40 36 50 10 52 Z" fill="#0EA5E9" stroke={ink} strokeWidth="1.6" />
          <path d="M16 46 C18 30 28 20 42 20" fill="none" stroke="#E0F2FE" strokeWidth="3" strokeLinecap="round" />
          <circle cx="40" cy="21" r="2.2" fill="#FEF08A" />
        </g>
      );
    case 'skill_24': // Penjara Bola Air (water sphere prison)
      return (
        <g>
          <circle cx="32" cy="32" r="20" fill="#0284C7" fillOpacity="0.7" stroke="#7DD3FC" strokeWidth="2.8" />
          <ellipse cx="32" cy="32" rx="19" ry="7" fill="none" stroke="#E0F2FE" strokeWidth="1.8" />
          <ellipse cx="32" cy="32" rx="7" ry="19" fill="none" stroke="#BAE6FD" strokeWidth="1.5" />
          <circle cx="24" cy="23" r="4" fill="#FFFFFF" opacity="0.65" />
        </g>
      );
    case 'skill_25': // Hiu Pemburu Samudra (water shark)
      return (
        <g>
          <path d="M10 38 L22 26 L30 14 L36 24 L54 28 L44 38 L52 44 L34 42 L22 46 Z" fill="#0284C7" stroke={ink} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M22 36 L44 30 L40 36 Z" fill="#E0F2FE" />
          <circle cx="44" cy="29" r="1.8" fill="#FEF08A" />
        </g>
      );
    case 'skill_33': // Kubah Perisai Air (water barrier dome)
      return (
        <g>
          <path d="M11 46 A 21 21 0 0 1 53 46 Z" fill="#0EA5E9" fillOpacity="0.55" stroke="#BAE6FD" strokeWidth="3" />
          <path d="M18 46 A 14 14 0 0 1 46 46" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeDasharray="5 3" />
          <line x1="8" y1="48" x2="56" y2="48" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" />
        </g>
      );

    /* ===== ANGIN (Wind) ===== */
    case 'skill_06': // Pusaran Angin Daun (emerald wind vortex + leaves)
      return (
        <g>
          <path d="M12 22 H42 C48 22 51 17 48 13 C45 9 38 11 38 16" fill="none" stroke="#34D399" strokeWidth="3.8" strokeLinecap="round" />
          <path d="M10 34 H48 C54 34 55 41 49 44 C44 46 40 42 42 38" fill="none" stroke="#D1FAE5" strokeWidth="3.6" strokeLinecap="round" />
          <path d="M16 46 H36" fill="none" stroke="#10B981" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M24 14 Q30 12 31 18 Q25 19 24 14 Z" fill="#A7F3D0" />
        </g>
      );
    case 'skill_13': // Tornado Langit (tall wind funnel)
      return (
        <g>
          <ellipse cx="32" cy="15" rx="18" ry="5" fill="#10B981" stroke="#D1FAE5" strokeWidth="1.8" />
          <ellipse cx="32" cy="26" rx="14" ry="4" fill="#34D399" stroke="#D1FAE5" strokeWidth="1.6" />
          <ellipse cx="32" cy="37" rx="10" ry="3.2" fill="#059669" stroke="#A7F3D0" strokeWidth="1.5" />
          <ellipse cx="32" cy="47" rx="6" ry="2.2" fill="#D1FAE5" />
          <path d="M32 49 L32 55" stroke="#A7F3D0" strokeWidth="3" strokeLinecap="round" />
        </g>
      );
    case 'skill_16': // Meriam Vakum Angin (air cannon blast)
      return (
        <g>
          <circle cx="20" cy="32" r="9" fill="#059669" stroke="#D1FAE5" strokeWidth="2.2" />
          <path d="M26 24 L54 14 L46 32 L54 50 L26 40 Z" fill="#34D399" fillOpacity="0.82" stroke={ink} strokeWidth="1.4" />
          <line x1="22" y1="32" x2="52" y2="32" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      );
    case 'skill_17': // Kubah Badai Penangkis (emerald storm shield ring)
      return (
        <g>
          <circle cx="32" cy="32" r="19" fill="#065F46" fillOpacity="0.55" stroke="#34D399" strokeWidth="3.2" strokeDasharray="10 4" />
          <circle cx="32" cy="32" r="12" fill="none" stroke="#D1FAE5" strokeWidth="2.2" />
          <polygon points="32,19 36,32 32,45 28,32" fill="#A7F3D0" />
        </g>
      );
    case 'skill_29': // Tornado Kembar Raksasa (twin funnels)
      return (
        <g>
          <path d="M12 14 L30 14 L23 50 L19 50 Z" fill="#10B981" stroke="#D1FAE5" strokeWidth="1.5" />
          <path d="M34 14 L52 14 L45 50 L41 50 Z" fill="#34D399" stroke="#D1FAE5" strokeWidth="1.5" />
          <path d="M14 22 H28 M36 22 H50 M16 32 H26 M38 32 H48" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      );
    case 'skill_30': // Tebasan Badai Beruntun (triple razor wind slashes)
      return (
        <g>
          <path d="M10 22 Q32 10 54 20 Q34 20 10 22 Z" fill="#D1FAE5" />
          <path d="M8 34 Q32 22 56 32 Q34 32 8 34 Z" fill="#34D399" />
          <path d="M12 46 Q32 35 52 44 Q34 44 12 46 Z" fill="#A7F3D0" />
        </g>
      );
    case 'skill_40': // Gelombang Sabit Angin (giant wind crescent)
      return (
        <g>
          <path d="M22 10 C42 12 52 24 50 38 C48 48 38 54 22 54 C36 48 41 39 40 31 C39 22 33 15 22 10 Z" fill="#34D399" stroke={ink} strokeWidth="1.5" />
          <path d="M28 14 C40 18 46 26 45 36 C44 43 38 48 28 50 C36 44 40 38 39 31 C39 24 35 19 28 14 Z" fill="#ECFDF5" />
        </g>
      );

    /* ===== TANAH (Earth) ===== */
    case 'skill_07': // Hujan Batu Tinju (falling rock boulders)
      return (
        <g>
          <polygon points="22,12 34,15 32,27 18,28 14,19" fill="#D97706" stroke={ink} strokeWidth="1.5" />
          <polygon points="44,16 54,23 50,35 38,34 36,23" fill="#B45309" stroke={ink} strokeWidth="1.5" />
          <polygon points="28,33 42,37 39,51 22,52 18,41" fill="#F59E0B" stroke={ink} strokeWidth="1.5" />
          <polygon points="28,33 42,37 30,42 18,41" fill="#FDE68A" opacity="0.7" />
        </g>
      );
    case 'skill_12': // Hantaman Retak Bumi (earth fissure eruption)
      return (
        <g>
          <path d="M8 44 L22 38 L32 48 L42 36 L56 44 L56 54 L8 54 Z" fill="#78350F" stroke={ink} strokeWidth="1.5" />
          <polygon points="24,42 32,12 40,42" fill="#F59E0B" stroke={ink} strokeWidth="1.5" />
          <polygon points="14,44 21,24 27,44" fill="#B45309" stroke={ink} strokeWidth="1.4" />
          <polygon points="37,44 45,22 50,44" fill="#D97706" stroke={ink} strokeWidth="1.4" />
        </g>
      );
    case 'skill_31': // Pilar Monolit Batu (giant stone monolith)
      return (
        <g>
          <polygon points="22,52 20,16 32,9 44,16 42,52" fill="#B45309" stroke={ink} strokeWidth="1.6" />
          <polygon points="32,9 44,16 42,52 32,52" fill="#78350F" />
          <path d="M24 26 L36 22 M26 38 L38 35" stroke="#FDE68A" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );
    case 'skill_32': // Pemanggilan Golem Bumi (stone golem head)
      return (
        <g>
          <polygon points="16,20 32,11 48,20 45,46 32,53 19,46" fill="#B45309" stroke={ink} strokeWidth="1.7" />
          <polygon points="22,27 29,29 27,33 21,31" fill="#FEF08A" />
          <polygon points="42,27 35,29 37,33 43,31" fill="#FEF08A" />
          <path d="M24 42 H40" stroke="#FDE68A" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );
    case 'skill_34': // Tangan Lumpur Raksasa (giant stone/mud fist)
      return (
        <g>
          <rect x="16" y="20" width="32" height="24" rx="6" fill="#D97706" stroke={ink} strokeWidth="1.8" />
          <path d="M24 20 V32 M32 20 V32 M40 20 V32" stroke={ink} strokeWidth="1.8" />
          <rect x="21" y="42" width="22" height="10" rx="2" fill="#92400E" stroke={ink} strokeWidth="1.6" />
          <path d="M18 24 H46" stroke="#FDE68A" strokeWidth="2" opacity="0.65" />
        </g>
      );

    /* ===== TAIJUTSU & UTILITY ===== */
    case 'skill_36': // Perisai Cakra Merah (crimson defensive barrier)
      return (
        <g>
          <path d="M32 9 L50 17 V32 C50 44 41 51 32 55 C23 51 14 44 14 32 V17 Z" fill="#DC2626" stroke="#FEF08A" strokeWidth="2.4" />
          <path d="M32 16 L43 21 V32 C43 39 38 44 32 47 C26 44 21 39 21 32 V21 Z" fill="#991B1B" />
          <circle cx="32" cy="32" r="5" fill="#FEF08A" />
        </g>
      );
    case 'skill_37': // Segel Yin-Yang Pemulih (healing yin-yang seal)
      return (
        <g>
          <circle cx="32" cy="32" r="20" fill="#F8FAFC" stroke={ink} strokeWidth="1.8" />
          <path d="M32 12 A20 20 0 0 1 32 52 A10 10 0 0 1 32 32 A10 10 0 0 0 32 12 Z" fill="#0F172A" />
          <circle cx="32" cy="22" r="3.2" fill="#0F172A" />
          <circle cx="32" cy="42" r="3.2" fill="#F8FAFC" />
          <circle cx="32" cy="32" r="22" fill="none" stroke="#34D399" strokeWidth="1.6" strokeDasharray="4 3" />
        </g>
      );
    case 'skill_39': // Langkah Kilat +SP (speed dash arrows)
      return (
        <g>
          <polygon points="14,18 32,32 14,46 21,32" fill="#FB7185" stroke={ink} strokeWidth="1.3" />
          <polygon points="28,14 49,32 28,50 36,32" fill="#FEF08A" stroke={ink} strokeWidth="1.4" />
          <line x1="10" y1="32" x2="26" y2="32" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );

    default:
      // Crisp category-specific fallback for Bloodline, Kinjutsu, or unmapped Taijutsu/Genjutsu
      if (cat === 'genjutsu') {
        return (
          <g>
            <circle cx="32" cy="32" r="19" fill="#9F1239" stroke="#FDA4AF" strokeWidth="2" />
            <path d="M15 32 Q32 19 49 32 Q32 45 15 32 Z" fill="#F43F5E" stroke={ink} strokeWidth="1.6" />
            <circle cx="32" cy="32" r="6" fill={ink} />
            <circle cx="30" cy="30" r="1.8" fill="#FFFFFF" />
          </g>
        );
      }
      if (cat === 'bloodline') {
        return (
          <g>
            <circle cx="32" cy="32" r="18" fill="none" stroke={pal.rim} strokeWidth="2.8" />
            <polygon points="32,12 37,26 52,26 40,35 45,49 32,40 19,49 24,35 12,26 27,26" fill={pal.hi} stroke={ink} strokeWidth="1.3" />
            <circle cx="32" cy="32" r="4.5" fill={pal.glow} />
          </g>
        );
      }
      if (cat === 'taijutsu') {
        return (
          <g>
            <polygon points="32,9 37,24 53,20 42,32 53,44 37,40 32,55 27,40 11,44 22,32 11,20 27,24" fill={pal.hi} stroke={ink} strokeWidth="1.4" />
            <circle cx="32" cy="32" r="7" fill={pal.glow} />
          </g>
        );
      }
      return (
        <g>
          <circle cx="32" cy="32" r="15" fill={pal.glow} stroke={pal.hi} strokeWidth="2.4" />
          <circle cx="32" cy="32" r="6.5" fill={pal.hi} />
        </g>
      );
  }
}

export const SkillIcon: React.FC<SkillIconProps> = ({
  skillId,
  category,
  size = 40,
  accentColor,
  className = '',
  alt,
}) => {
  const meta = skillId ? SKILL_ASSET_BY_ID[skillId] : undefined;
  const resolvedCategory: JutsuCategory = category ?? meta?.element ?? 'taijutsu';
  const pal = ELEMENT_BG_PALETTE[resolvedCategory] ?? ELEMENT_BG_PALETTE.taijutsu;
  const rimColor = accentColor ?? pal.rim;
  const gradId = `ski_${skillId ?? resolvedCategory}_${size}`;

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-lg shadow-sm ${className}`}
      style={{
        width: size,
        height: size,
        border: `1.5px solid ${rimColor}`,
        boxShadow: `inset 0 1px 0 rgba(255,255,255,0.22), 0 2px 6px rgba(0,0,0,0.45)`,
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        className="block h-full w-full"
        role="img"
        aria-label={alt ?? meta?.label ?? 'Ikon Jurus'}
      >
        <defs>
          <radialGradient id={gradId} cx="35%" cy="25%" r="78%">
            <stop offset="0%" stopColor={pal.top} />
            <stop offset="100%" stopColor={pal.bot} />
          </radialGradient>
        </defs>
        <rect x="0" y="0" width="64" height="64" fill={`url(#${gradId})`} />
        {/* Subtle tactical diagonal lacquer sheen */}
        <path d="M0 0 L42 0 L0 42 Z" fill="#FFFFFF" opacity="0.06" />
        {/* Inner ink frame */}
        <rect x="2.5" y="2.5" width="59" height="59" rx="5" fill="none" stroke={pal.rim} strokeOpacity="0.32" strokeWidth="1.2" />
        {renderSkillArtwork(skillId, resolvedCategory)}
      </svg>
    </div>
  );
};

interface SkillVfxSpriteProps {
  skillId: SkillAssetId;
  eventKey?: number | string;
  fromSide?: 'pemain' | 'musuh';
  size?: number;
  loop?: boolean;
  fps?: number;
  motionStyle?: SkillVfxMotionStyle;
  className?: string;
}

/**
 * Pure HD vector fallback preview (replaces legacy blurry PNG canvas crops).
 */
export const SkillVfxSprite: React.FC<SkillVfxSpriteProps> = ({
  skillId,
  size = 140,
  className = '',
}) => {
  const meta = SKILL_ASSET_BY_ID[skillId];
  return (
    <div
      className={`pointer-events-none flex select-none items-center justify-center ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <SkillIcon skillId={skillId} size={Math.round(size * 0.72)} />
    </div>
  );
};
