import React, { useEffect, useState } from 'react';
import type { SkillAssetId } from '../../game/assetRegistry';
import type { JutsuCategory } from '../../game/types';
import { ChakraFocusRingSvg } from './HandSealCutInBox';

export interface StageProjectileEvent {
  id: string;
  kind: 'projectile' | 'cast_seal' | 'sky_strike' | 'ground_eruption' | 'genjutsu_illusion';
  fromSide: 'pemain' | 'musuh';
  category: JutsuCategory;
  skillAssetId?: SkillAssetId;
  durationMs: number;
  isAoe?: boolean;
}

const PROJ_COLORS: Record<JutsuCategory, { core: string; glow: string; ring: string }> = {
  api: { core: '#FEF08A', glow: '#F97316', ring: '#EA580C' },
  air: { core: '#E0F2FE', glow: '#38BDF8', ring: '#0284C7' },
  petir: { core: '#FFFFFF', glow: '#FACC15', ring: '#38BDF8' },
  angin: { core: '#ECFDF5', glow: '#34D399', ring: '#059669' },
  tanah: { core: '#FEF3C7', glow: '#D97706', ring: '#92400E' },
  taijutsu: { core: '#FFF1F2', glow: '#FB7185', ring: '#E11D48' },
  genjutsu: { core: '#FCE7F3', glow: '#C084FC', ring: '#E11D48' },
  bloodline: { core: '#FCE7F3', glow: '#C084FC', ring: '#9333EA' },
};

/**
 * Crisp bespoke HD vector flying projectile art matched to element & skillAssetId.
 * Authored pointing RIGHT; mirrored cleanly when enemy casts LEFT.
 */
const VectorProjectileArt: React.FC<{
  category: JutsuCategory;
  skillAssetId?: SkillAssetId;
  dir: 1 | -1;
  isAoe?: boolean;
}> = ({ category, skillAssetId, dir, isAoe }) => {
  const pal = PROJ_COLORS[category] ?? PROJ_COLORS.api;
  const size = isAoe ? 132 : 104;
  const ink = '#090D16';

  return (
    <svg
      width={size}
      height={size * 0.72}
      viewBox="0 0 140 100"
      style={{ transform: dir === -1 ? 'scaleX(-1)' : undefined }}
      aria-hidden="true"
    >
      {/* Fire: Fireball, Phoenix Wings, Phoenix Triple Blossoms */}
      {category === 'api' && skillAssetId === 'skill_18' && (
        <g>
          <path d="M12 50 C34 12, 76 8, 128 50 C76 92, 34 88, 12 50 Z" fill="#F97316" stroke={ink} strokeWidth="2.5" />
          <path d="M24 22 C54 6, 86 24, 118 46 L72 44 Z" fill="#FEF08A" />
          <path d="M24 78 C54 94, 86 76, 118 54 L72 56 Z" fill="#FEF08A" />
          <ellipse cx="102" cy="50" rx="18" ry="11" fill="#FFFFFF" />
        </g>
      )}
      {category === 'api' && skillAssetId === 'skill_11' && (
        <g>
          <path d="M12 28 L76 22" stroke="#FB923C" strokeWidth="6" strokeLinecap="round" opacity="0.7" />
          <circle cx="84" cy="22" r="13" fill="#EA580C" stroke={ink} strokeWidth="2" />
          <circle cx="87" cy="22" r="6" fill="#FEF08A" />
          <path d="M24 50 L108 50" stroke="#F97316" strokeWidth="8" strokeLinecap="round" opacity="0.75" />
          <circle cx="114" cy="50" r="16" fill="#DC2626" stroke={ink} strokeWidth="2.2" />
          <circle cx="117" cy="50" r="8" fill="#FEF08A" />
          <path d="M14 74 L80 78" stroke="#FB923C" strokeWidth="6" strokeLinecap="round" opacity="0.7" />
          <circle cx="88" cy="78" r="12" fill="#EA580C" stroke={ink} strokeWidth="2" />
          <circle cx="91" cy="78" r="5.5" fill="#FEF08A" />
        </g>
      )}
      {category === 'api' && skillAssetId !== 'skill_18' && skillAssetId !== 'skill_11' && (
        <g>
          <path
            d="M8 50 C26 24, 62 12, 102 18 C124 22, 134 36, 134 50 C134 64, 124 78, 102 82 C62 88, 26 76, 8 50 Z"
            fill="#EA580C"
            stroke={ink}
            strokeWidth="2.6"
          />
          <path
            d="M32 50 C46 32, 74 24, 104 28 C118 32, 124 41, 124 50 C124 59, 118 68, 104 72 C74 76, 46 68, 32 50 Z"
            fill="#F97316"
          />
          <circle cx="102" cy="50" r="17" fill="#FEF08A" />
          <circle cx="108" cy="49" r="8" fill="#FFFFFF" />
        </g>
      )}

      {/* Water: Shark Missile, Water Bullet, Water Whip */}
      {category === 'air' && skillAssetId === 'skill_25' && (
        <g>
          <path d="M10 56 L42 36 L64 12 L78 34 L132 48 L108 66 L124 76 L72 72 L36 78 Z" fill="#0284C7" stroke={ink} strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M40 54 L108 48 L92 60 Z" fill="#E0F2FE" />
          <circle cx="106" cy="44" r="3.2" fill="#FEF08A" />
        </g>
      )}
      {category === 'air' && skillAssetId !== 'skill_25' && (
        <g>
          <path d="M10 50 L86 24 C112 24, 132 35, 132 50 C132 65, 112 76, 86 76 Z" fill="#0284C7" stroke={ink} strokeWidth="2.4" />
          <path d="M26 50 L92 34 C110 34, 122 41, 122 50 C122 59, 110 66, 92 66 Z" fill="#38BDF8" />
          <ellipse cx="106" cy="50" rx="14" ry="8" fill="#E0F2FE" />
        </g>
      )}

      {/* Lightning: Electric Spear / Energy Wave */}
      {category === 'petir' && (
        <g>
          <polyline
            points="10,50 42,36 38,54 78,34 74,56 130,48 82,66 86,50 44,64 48,48 10,50"
            fill="#FACC15"
            stroke={ink}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <polyline points="16,50 58,42 54,54 124,49" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="122" cy="49" r="9" fill="#38BDF8" opacity="0.85" />
          <circle cx="122" cy="49" r="4.5" fill="#FFFFFF" />
        </g>
      )}

      {/* Wind: Giant Crescent / Vacuum Blast / Leaf Vortex */}
      {category === 'angin' && (
        <g>
          <path
            d="M66 8 C108 14, 132 34, 132 50 C132 66, 108 86, 66 92 C94 78, 106 64, 106 50 C106 36, 94 22, 66 8 Z"
            fill="#10B981"
            stroke={ink}
            strokeWidth="2.4"
          />
          <path
            d="M82 16 C110 24, 124 38, 124 50 C124 62, 110 76, 82 84 C100 72, 108 61, 108 50 C108 39, 100 28, 82 16 Z"
            fill="#ECFDF5"
          />
          <path d="M14 42 H76 M24 58 H82" stroke="#34D399" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      )}

      {/* Earth / Bloodline / Taijutsu / Default */}
      {(category === 'tanah' || category === 'bloodline' || category === 'taijutsu' || category === 'genjutsu') && (
        <g>
          <polygon
            points="16,50 96,20 132,50 96,80"
            fill={pal.glow}
            stroke={ink}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <polygon points="48,50 98,32 122,50 98,68" fill={pal.core} />
        </g>
      )}
    </svg>
  );
};

const StageEventNode: React.FC<{ item: StageProjectileEvent }> = ({ item }) => {
  const [progress, setProgress] = useState(0);
  const pal = PROJ_COLORS[item.category] ?? PROJ_COLORS.api;

  useEffect(() => {
    let rafId = 0;
    const startTs = performance.now();
    const dur = Math.max(180, item.durationMs);

    const step = (now: number) => {
      const elapsed = Math.max(0, now - startTs);
      const t = Math.min(1, elapsed / dur);
      setProgress(t);
      if (t < 1) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [item.id, item.durationMs]);

  const targetLeft = item.fromSide === 'pemain' ? 76 : 24;
  const casterLeft = item.fromSide === 'pemain' ? 22 : 78;

  // 1. Hand-seal chakra focus ring at caster
  if (item.kind === 'cast_seal') {
    const opacity = progress < 0.78 ? 0.96 : Math.max(0, (1 - progress) / 0.22);
    return (
      <div
        className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
        style={{ left: `${casterLeft}%`, top: '56%', opacity }}
      >
        <ChakraFocusRingSvg accentColor={pal.glow} size={136} progress={progress} />
      </div>
    );
  }

  // 2. Sky Strike: Descending lightning pillars, falling meteors, or solar beam from TOP onto target!
  if (item.kind === 'sky_strike') {
    const drop = Math.min(1, progress * 1.45);
    const fade = progress > 0.76 ? Math.max(0, (1 - progress) / 0.24) : 1;
    const beamY = -20 + drop * 66;

    return (
      <div
        className="pointer-events-none absolute inset-0"
        style={{ opacity: fade }}
      >
        {/* Dark storm sky flash */}
        <div
          className="absolute inset-x-0 top-0 h-28"
          style={{
            background: `linear-gradient(180deg, ${pal.ring}55 0%, transparent 100%)`,
          }}
        />
        <div
          className="absolute -translate-x-1/2"
          style={{
            left: `${targetLeft}%`,
            top: `${beamY}%`,
            width: item.isAoe ? 220 : 148,
            height: 220,
          }}
        >
          <svg viewBox="0 0 160 220" className="h-full w-full overflow-visible">
            {item.category === 'petir' ? (
              <g>
                <polygon
                  points="86,0 50,96 78,96 58,214 114,84 82,84"
                  fill="#FACC15"
                  stroke="#090D16"
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
                <polygon points="84,12 62,92 80,92 68,188 100,88 82,88" fill="#FFFFFF" />
                {item.isAoe && (
                  <polygon
                    points="38,10 18,90 36,90 22,190 56,80 38,80"
                    fill="#38BDF8"
                    opacity="0.88"
                  />
                )}
              </g>
            ) : item.category === 'tanah' ? (
              <g>
                <polygon points="48,18 96,26 106,74 72,94 34,70" fill="#B45309" stroke="#090D16" strokeWidth="3" />
                <polygon points="96,82 134,98 128,144 86,148 76,108" fill="#D97706" stroke="#090D16" strokeWidth="3" />
                <polygon points="42,112 78,120 74,162 36,158 26,130" fill="#F59E0B" stroke="#090D16" strokeWidth="3" />
              </g>
            ) : (
              /* Fire meteors / solar column */
              <g>
                <path d="M52 0 L108 0 L98 205 L62 205 Z" fill={pal.glow} opacity="0.55" />
                <circle cx="80" cy="148" r="34" fill="#DC2626" stroke="#FEF08A" strokeWidth="3.5" />
                <circle cx="80" cy="148" r="18" fill="#FEF08A" />
                <path d="M40 30 L80 120 M120 20 L80 120" stroke="#FDE047" strokeWidth="4" strokeLinecap="round" />
              </g>
            )}
          </svg>
        </div>
      </div>
    );
  }

  // 3. Ground Eruption: Earth spikes, flame pillar, tidal wave, tornado funnel, or ground lightning rising from below!
  if (item.kind === 'ground_eruption') {
    const rise = Math.min(1, progress * 1.6);
    const fade = progress > 0.76 ? Math.max(0, (1 - progress) / 0.24) : 1;

    return (
      <div
        className="pointer-events-none absolute -translate-x-1/2"
        style={{
          left: `${targetLeft}%`,
          top: '56%',
          width: item.isAoe ? 230 : 168,
          height: 180,
          opacity: fade,
          transform: `translate(-50%, -44%) scaleY(${(0.3 + rise * 0.7).toFixed(3)})`,
          transformOrigin: 'center bottom',
        }}
      >
        <svg viewBox="0 0 180 180" className="h-full w-full overflow-visible">
          {/* Ground fissure glow */}
          <ellipse cx="90" cy="162" rx="76" ry="14" fill={pal.glow} opacity="0.65" />
          <path d="M22 162 L64 154 L90 166 L122 152 L158 162" fill="none" stroke="#090D16" strokeWidth="4" />

          {item.category === 'api' && (
            <g>
              <path d="M46 164 C36 108 54 62 90 10 C126 62 144 108 134 164 Z" fill="#DC2626" stroke="#090D16" strokeWidth="3" />
              <path d="M62 164 C56 118 68 82 90 42 C112 82 124 118 118 164 Z" fill="#F97316" />
              <path d="M76 164 C74 132 82 106 90 78 C98 106 106 132 104 164 Z" fill="#FEF08A" />
            </g>
          )}
          {item.category === 'air' && (
            <g>
              <path d="M28 164 C34 86 64 26 126 24 C106 48 110 72 138 82 C132 126 108 158 28 164 Z" fill="#0284C7" stroke="#090D16" strokeWidth="3" />
              <path d="M46 154 C54 96 78 52 118 46" fill="none" stroke="#E0F2FE" strokeWidth="6" strokeLinecap="round" />
            </g>
          )}
          {item.category === 'angin' && (
            <g>
              <path
                d="M34 26 C92 12, 148 26, 140 46 C132 66, 46 60, 52 80 C58 100, 134 96, 124 116 C114 136, 68 134, 76 154 L90 166"
                fill="none"
                stroke="#10B981"
                strokeWidth="12"
                strokeLinecap="round"
              />
              <path
                d="M44 30 C94 18, 138 30, 132 46 C124 62, 54 60, 60 80 C66 96, 124 96, 116 114"
                fill="none"
                stroke="#ECFDF5"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
            </g>
          )}
          {item.category === 'tanah' && (
            <g>
              <polygon points="62,164 78,24 102,24 118,164" fill="#92400E" stroke="#090D16" strokeWidth="3.2" />
              <polygon points="28,164 46,66 66,164" fill="#B45309" stroke="#090D16" strokeWidth="2.8" />
              <polygon points="114,164 136,62 152,164" fill="#D97706" stroke="#090D16" strokeWidth="2.8" />
              <polygon points="78,24 90,14 102,24 90,164" fill="#F59E0B" opacity="0.6" />
            </g>
          )}
          {item.category === 'petir' && (
            <g>
              <polyline points="42,164 62,102 48,102 74,26 70,86 92,86 68,164" fill="#FACC15" stroke="#090D16" strokeWidth="2.6" />
              <polyline points="104,164 122,94 108,94 136,30 128,84 148,84 122,164" fill="#38BDF8" stroke="#090D16" strokeWidth="2.6" />
            </g>
          )}
        </svg>
      </div>
    );
  }

  // 4. Genjutsu Illusion: Atmospheric crimson-indigo dim + giant hypnotic eye / swirling shadow crows / mental mirror rings!
  if (item.kind === 'genjutsu_illusion') {
    const pulse = Math.sin(progress * Math.PI);
    const rot = Math.round(progress * 110);
    const isCrows = item.skillAssetId === 'skill_03';
    const isMirror = item.skillAssetId === 'skill_04';

    return (
      <div
        className="pointer-events-none absolute inset-0"
        style={{ opacity: Math.min(1, pulse * 1.45) }}
      >
        {/* Crimson-Indigo Genjutsu Arena Dimension Dim */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 48%, rgba(88, 28, 135, 0.24) 0%, rgba(159, 18, 57, 0.44) 68%, rgba(9, 13, 22, 0.72) 100%)',
          }}
        />

        {/* Giant Hypnotic Crimson Eye / Moon centered behind target */}
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2"
          style={{
            left: `${targetLeft}%`,
            top: '50%',
            width: item.isAoe ? 240 : 196,
            height: item.isAoe ? 240 : 196,
          }}
        >
          <svg viewBox="0 0 200 200" className="h-full w-full overflow-visible">
            {/* Outer rotating mental seal ring */}
            <g transform={`rotate(${rot} 100 100)`}>
              <circle cx="100" cy="100" r="84" fill="none" stroke="#C084FC" strokeWidth="3" strokeDasharray="14 8" opacity="0.88" />
              <circle cx="100" cy="100" r="70" fill="none" stroke="#F43F5E" strokeWidth="2" strokeDasharray="8 6" opacity="0.82" />
            </g>

            {isCrows ? (
              /* Crimson Moon + Swirling Shadow Crows */
              <g>
                <circle cx="100" cy="100" r="54" fill="#BE123C" fillOpacity="0.45" stroke="#FB7185" strokeWidth="2.4" />
                <g transform={`rotate(${rot * 1.4} 100 100)`}>
                  <path d="M24 72 Q46 54 68 72 Q52 70 42 84 Q36 72 24 72 Z" fill="#090D16" stroke="#C084FC" strokeWidth="1.2" />
                  <path d="M126 52 Q152 38 176 58 Q158 56 146 70 Q140 58 126 52 Z" fill="#090D16" stroke="#C084FC" strokeWidth="1.2" />
                  <path d="M72 142 Q102 122 134 142 Q114 140 102 158 Q92 142 72 142 Z" fill="#090D16" stroke="#F43F5E" strokeWidth="1.2" />
                  <path d="M40 124 Q58 112 76 124 Q62 124 54 134 Z" fill="#090D16" />
                </g>
              </g>
            ) : isMirror ? (
              /* Shattered Amethyst Mental Mirror & Chains */
              <g>
                <polygon
                  points="100,24 166,64 152,158 48,158 34,64"
                  fill="#581C87"
                  fillOpacity="0.42"
                  stroke="#E879F9"
                  strokeWidth="3"
                />
                <path d="M100 24 L100 158 M34 64 L152 158 M166 64 L48 158" stroke="#FCE7F3" strokeWidth="2" opacity="0.82" />
                <circle cx="100" cy="96" r="24" fill="#9F1239" stroke="#FFFFFF" strokeWidth="2" />
                <circle cx="100" cy="96" r="9" fill="#090D16" />
              </g>
            ) : (
              /* Hypnotic Crimson Sharingan-style Eye & Ripples */
              <g>
                <path
                  d="M24 100 C54 52, 146 52, 176 100 C146 148, 54 148, 24 100 Z"
                  fill="#E11D48"
                  fillOpacity="0.78"
                  stroke="#090D16"
                  strokeWidth="3.5"
                />
                <circle cx="100" cy="100" r="32" fill="#9F1239" stroke="#FCE7F3" strokeWidth="2.4" />
                <g transform={`rotate(${-rot * 1.5} 100 100)`}>
                  <circle cx="100" cy="100" r="20" fill="none" stroke="#090D16" strokeWidth="2" />
                  <circle cx="100" cy="80" r="5" fill="#090D16" />
                  <circle cx="117" cy="110" r="5" fill="#090D16" />
                  <circle cx="83" cy="110" r="5" fill="#090D16" />
                </g>
                <circle cx="100" cy="100" r="10" fill="#090D16" />
                <circle cx="94" cy="94" r="3.5" fill="#FFFFFF" />
              </g>
            )}
          </svg>
        </div>
      </div>
    );
  }

  // 5. Projectile: Crisp HD vector projectile flying smoothly from caster to target
  const eased = 1 - (1 - progress) * (1 - progress);
  const startX = item.fromSide === 'pemain' ? 23 : 77;
  const endX = item.fromSide === 'pemain' ? 76 : 24;
  const curX = startX + (endX - startX) * eased;
  const arcY = Math.sin(progress * Math.PI) * -5;
  const curY = 55 + arcY;
  const dir: 1 | -1 = item.fromSide === 'pemain' ? 1 : -1;
  const fadeOut = progress > 0.86 ? Math.max(0, (1 - progress) / 0.14) : 1;

  return (
    <div
      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
      style={{
        left: `${curX.toFixed(2)}%`,
        top: `${curY.toFixed(2)}%`,
        opacity: fadeOut,
      }}
    >
      {/* Trailing Comet Tail */}
      <div
        aria-hidden="true"
        className="absolute top-1/2 -translate-y-1/2 rounded-full blur-sm"
        style={{
          width: item.isAoe ? 148 : 116,
          height: item.isAoe ? 34 : 24,
          right: dir === 1 ? '44%' : undefined,
          left: dir === -1 ? '44%' : undefined,
          background:
            dir === 1
              ? `linear-gradient(90deg, transparent 0%, ${pal.ring}88 45%, ${pal.glow} 85%, ${pal.core} 100%)`
              : `linear-gradient(270deg, transparent 0%, ${pal.ring}88 45%, ${pal.glow} 85%, ${pal.core} 100%)`,
        }}
      />

      {/* Glowing Core Halo */}
      <div
        aria-hidden="true"
        className="absolute left-1/2 top-1/2 h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full blur-md"
        style={{
          background: `radial-gradient(circle, ${pal.core} 0%, ${pal.glow}BB 45%, transparent 74%)`,
        }}
      />

      <VectorProjectileArt
        category={item.category}
        skillAssetId={item.skillAssetId}
        dir={dir}
        isAoe={item.isAoe}
      />
    </div>
  );
};

interface BattleProjectileLayerProps {
  projectiles: StageProjectileEvent[];
}

export const BattleProjectileLayer: React.FC<BattleProjectileLayerProps> = ({ projectiles }) => {
  if (projectiles.length === 0) return null;
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-30 overflow-hidden"
    >
      {projectiles.map((item) => (
        <StageEventNode key={item.id} item={item} />
      ))}
    </div>
  );
};
