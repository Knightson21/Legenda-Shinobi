import React from 'react';
import type { EnemyVisualType, PetVisualType } from '../../game/types';

interface PetSpriteProps {
  visualType: PetVisualType;
  primaryColor: string;
  accentColor: string;
  evolved?: boolean;
  facing?: 'right' | 'left';
  animState?: 'idle' | 'attack' | 'cast' | 'hit' | 'dodge' | 'win' | 'dead';
  size?: number;
}

export const PetSprite: React.FC<PetSpriteProps> = ({
  visualType,
  primaryColor,
  accentColor,
  evolved = false,
  facing = 'right',
  animState = 'idle',
  size = 86,
}) => {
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

  const ink = '#1E1612';

  return (
    <div className={`relative inline-flex items-center justify-center select-none ${animClass}`} style={{ width: size, height: size }}>
      <svg
        viewBox="0 0 110 110"
        width={size}
        height={size}
        style={{ transform: facing === 'left' ? 'scaleX(-1)' : undefined, overflow: 'visible' }}
        aria-hidden="true"
      >
        <ellipse cx="55" cy="96" rx="28" ry="7" fill="rgba(20,14,10,0.32)" />
        {evolved && <ellipse cx="55" cy="92" rx="35" ry="10" fill={accentColor} opacity="0.38" />}

        {visualType === 'anjing' && (
          <g>
            {/* Tail */}
            <path d="M26 70 Q12 52 24 44" fill="none" stroke={primaryColor} strokeWidth="8" strokeLinecap="round" />
            <path d="M26 70 Q12 52 24 44" fill="none" stroke={ink} strokeWidth="2.5" strokeLinecap="round" />
            {/* Body */}
            <ellipse cx="52" cy="74" rx="24" ry="15" fill={primaryColor} stroke={ink} strokeWidth="3" />
            {/* Scarf */}
            <path d="M56 58 L74 62 L66 72 L52 68 Z" fill="#C9342B" stroke={ink} strokeWidth="2.4" />
            {/* Head */}
            <circle cx="68" cy="52" r="18" fill={primaryColor} stroke={ink} strokeWidth="3" />
            <ellipse cx="78" cy="57" rx="9" ry="7" fill={accentColor} stroke={ink} strokeWidth="2.2" />
            {/* Ears */}
            <polygon points="56,38 50,22 65,33" fill={primaryColor} stroke={ink} strokeWidth="2.8" />
            <polygon points="74,36 82,20 84,38" fill={primaryColor} stroke={ink} strokeWidth="2.8" />
            {/* Eyes & Nose */}
            <circle cx="72" cy="49" r="3" fill={ink} />
            <circle cx="84" cy="54" r="3" fill={ink} />
            {/* Legs */}
            <rect x="36" y="82" width="9" height="14" rx="4" fill={primaryColor} stroke={ink} strokeWidth="2.5" />
            <rect x="62" y="82" width="9" height="14" rx="4" fill={primaryColor} stroke={ink} strokeWidth="2.5" />
            {evolved && (
              <polygon points="64,32 70,18 76,32" fill="#FACC15" stroke={ink} strokeWidth="2.2" />
            )}
          </g>
        )}

        {visualType === 'rubah' && (
          <g>
            {/* Flaming tails */}
            <path d="M32 72 C6 56, 8 30, 32 38 C24 50, 30 60, 38 66 Z" fill={accentColor} stroke={ink} strokeWidth="2.8" />
            {evolved && (
              <path d="M30 78 C2 72, 2 44, 24 52 Z" fill="#F97316" stroke={ink} strokeWidth="2.5" />
            )}
            <ellipse cx="54" cy="74" rx="22" ry="14" fill={primaryColor} stroke={ink} strokeWidth="3" />
            <circle cx="68" cy="52" r="17" fill={primaryColor} stroke={ink} strokeWidth="3" />
            <polygon points="56,40 48,18 67,34" fill={primaryColor} stroke={ink} strokeWidth="2.8" />
            <polygon points="73,36 85,18 85,40" fill={primaryColor} stroke={ink} strokeWidth="2.8" />
            <path d="M60 58 Q72 68 85 56 Q74 52 60 58 Z" fill={accentColor} stroke={ink} strokeWidth="2" />
            <circle cx="72" cy="49" r="3" fill={ink} />
            <rect x="40" y="82" width="8" height="13" rx="3" fill={primaryColor} stroke={ink} strokeWidth="2.5" />
            <rect x="62" y="82" width="8" height="13" rx="3" fill={primaryColor} stroke={ink} strokeWidth="2.5" />
          </g>
        )}

        {visualType === 'kurakura' && (
          <g>
            <path d="M24 78 A30 26 0 0 1 82 78 Z" fill={primaryColor} stroke={ink} strokeWidth="3.2" />
            <path d="M34 62 L52 54 L70 62 M52 54 L52 78" stroke={accentColor} strokeWidth="3" fill="none" />
            <rect x="24" y="76" width="58" height="9" rx="4" fill={accentColor} stroke={ink} strokeWidth="2.6" />
            <circle cx="88" cy="68" r="12" fill="#4ADE80" stroke={ink} strokeWidth="2.8" />
            <circle cx="92" cy="65" r="2.6" fill={ink} />
            <rect x="30" y="84" width="12" height="11" rx="4" fill="#4ADE80" stroke={ink} strokeWidth="2.5" />
            <rect x="62" y="84" width="12" height="11" rx="4" fill="#4ADE80" stroke={ink} strokeWidth="2.5" />
            {evolved && (
              <polygon points="46,52 53,36 60,52" fill="#FACC15" stroke={ink} strokeWidth="2.4" />
            )}
          </g>
        )}

        {visualType === 'elang' && (
          <g>
            <path d="M46 56 L14 34 L24 64 Z" fill={primaryColor} stroke={ink} strokeWidth="2.8" />
            <path d="M62 56 L96 34 L86 64 Z" fill={accentColor} stroke={ink} strokeWidth="2.8" />
            <ellipse cx="56" cy="64" rx="18" ry="20" fill={primaryColor} stroke={ink} strokeWidth="3" />
            <circle cx="62" cy="40" r="14" fill="#F8FAFC" stroke={ink} strokeWidth="2.8" />
            <polygon points="74,38 89,44 74,48" fill="#F59E0B" stroke={ink} strokeWidth="2.5" />
            <circle cx="67" cy="38" r="2.8" fill={ink} />
            {evolved && <path d="M52 28 L62 14 L72 28 Z" fill="#FACC15" stroke={ink} strokeWidth="2.4" />}
          </g>
        )}

        {visualType === 'kucing' && (
          <g>
            <path d="M26 76 Q8 64 18 42" fill="none" stroke={primaryColor} strokeWidth="7" strokeLinecap="round" />
            <ellipse cx="54" cy="74" rx="22" ry="14" fill={primaryColor} stroke={ink} strokeWidth="3" />
            <circle cx="68" cy="52" r="17" fill={primaryColor} stroke={ink} strokeWidth="3" />
            <polygon points="54,40 50,20 66,35" fill={primaryColor} stroke={ink} strokeWidth="2.8" />
            <polygon points="73,36 84,20 84,40" fill={primaryColor} stroke={ink} strokeWidth="2.8" />
            <circle cx="65" cy="50" r="3.4" fill={accentColor} />
            <circle cx="77" cy="50" r="3.4" fill={accentColor} />
            <path d="M52 64 L78 64" stroke={accentColor} strokeWidth="5" strokeLinecap="round" />
            <rect x="40" y="82" width="8" height="13" rx="3" fill={primaryColor} stroke={ink} strokeWidth="2.5" />
            <rect x="62" y="82" width="8" height="13" rx="3" fill={primaryColor} stroke={ink} strokeWidth="2.5" />
            {evolved && <circle cx="71" cy="39" r="4" fill="#FACC15" stroke={ink} strokeWidth="1.8" />}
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
