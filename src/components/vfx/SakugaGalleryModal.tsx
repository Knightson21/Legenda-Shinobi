import React, { useState } from 'react';
import {
  Activity,
  BookOpen,
  Flame,
  FlaskConical,
  Palette,
  Skull,
  Smile,
  Sparkles,
  Table2,
  Zap,
} from 'lucide-react';
import { soundFx } from '../../game/sound';
import { ModalShell } from '../ui/ModalShell';
import { ArtDirectionBiblePanel } from './ArtDirectionBiblePanel';
import { BestiaryGalleryPanel } from './BestiaryGalleryPanel';
import { ModularExpressionStudioPanel } from './ModularExpressionStudioPanel';
import { RigStudioPanel } from './RigStudioPanel';
import {
  AnimatedCounter,
  AnimatedToggle,
  EnergyEffect,
  ImpactButton,
  ImpactFrame,
  LoadingVFX,
  MotionCard,
  ParticleBurst,
  SakugaButton,
  ScreenShake,
  Shockwave,
  VFX_QUALITY_LABELS,
  useVfx,
  type SakugaThemeColor,
  type VfxQuality,
} from './index';

interface SakugaGalleryModalProps {
  onClose: () => void;
}

const THEMES: { id: SakugaThemeColor; label: string }[] = [
  { id: 'api', label: 'Api' },
  { id: 'air', label: 'Air' },
  { id: 'petir', label: 'Petir' },
  { id: 'angin', label: 'Angin' },
  { id: 'tanah', label: 'Tanah' },
  { id: 'bloodline', label: 'Garis Darah' },
  { id: 'emas', label: 'Emas' },
];

const API_DOCS = [
  {
    name: '1. SakugaButton',
    props: 'variant, size, sparkOnClick, sparkTheme, disabled, onClick',
    desc: 'Tombol utama berfisika pegas (anticipation press, squash-stretch tap, rebound halus). Otomatis menjadi tombol statis saat VFX Nonaktif.',
    usage: '<SakugaButton variant="primary" sparkOnClick sparkTheme="emas">Simpan</SakugaButton>',
  },
  {
    name: '2. ImpactButton',
    props: 'theme, size, disabled, onClick',
    desc: 'Tombol klimaks untuk aksi penting (Mulai Pertarungan, Klaim Idle, Tempa Boss) dengan gelombang kejut Shockwave dan ParticleBurst terpadu.',
    usage: '<ImpactButton theme="api" size="lg">Tantang Boss</ImpactButton>',
  },
  {
    name: '3. ParticleBurst',
    props: 'burstKey, theme, count, radius, duration',
    desc: 'Semburan partikel SVG/DOM singkat (pointer-events: none) tanpa memory leak. Jumlah partikel otomatis berkurang 50% pada mode Ringan.',
    usage: '<ParticleBurst burstKey={k} theme="petir" count={12} radius={70} />',
  },
  {
    name: '4. EnergyEffect',
    props: 'theme, active, intensity ("halus"|"sedang"|"kuat")',
    desc: 'Aura dan percikan energi elemen di sekeliling elemen fokus tanpa mengganggu pembacaan teks atau klik.',
    usage: '<EnergyEffect theme="bloodline" intensity="sedang">{children}</EnergyEffect>',
  },
  {
    name: '5. Shockwave',
    props: 'waveKey, theme, size',
    desc: 'Cincin gelombang kejut bergaya garis tinta anime yang mengembang lalu memudar cepat via CSS transform/opacity.',
    usage: '<Shockwave waveKey={w} theme="api" size={140} />',
  },
  {
    name: '6. ScreenShake & ImpactFrame',
    props: 'shakeKey, intensity ("ringan"|"sedang"|"kuat") · impactKey, theme, label',
    desc: 'Getaran teredam tanpa menggeser layout dan kilatan kontras anime singkat (110ms) + speed lines SVG khusus momen kritis.',
    usage: '<ScreenShake shakeKey={s} intensity="sedang">{stage}</ScreenShake>',
  },
  {
    name: '7. MotionCard',
    props: 'index, interactive, className',
    desc: 'Kartu konten dengan staggered spring entrance dan efek hover lift ringan untuk slot save, misi, dan daftar jurus.',
    usage: '<MotionCard index={idx} className="rounded-xl p-4">...</MotionCard>',
  },
  {
    name: '8. AnimatedCounter',
    props: 'value, prefix, suffix, durationMs',
    desc: 'Penghitung angka halus berbasis requestAnimationFrame dengan tabular-nums dan efek scale-pop singkat saat nilai naik.',
    usage: '<AnimatedCounter value={gold} suffix=" Gold" />',
  },
  {
    name: '9. DynamicToast (useVfx().pushToast)',
    props: 'title, description, tone ("sukses"|"gagal"|"info"|"levelup"), durationMs',
    desc: 'Notifikasi mengambang dengan pegas masuk, micro-shake pada error, dan bilah durasi otomatis yang dibersihkan saat unmount.',
    usage: 'pushToast({ title: "Berhasil Disimpan", tone: "sukses" })',
  },
  {
    name: '10. LoadingVFX',
    props: 'label, size, theme',
    desc: 'Indikator pemuatan bermotif segel cakra dan shuriken berputar dengan label konteks.',
    usage: '<LoadingVFX label="Menyiapkan Arena..." theme="air" />',
  },
  {
    name: '11. AnimatedToggle',
    props: 'checked, onChange, label, activeColor, disabled',
    desc: 'Sakelar pegas dengan efek squash-stretch pada thumb, role="switch" aksesibel, dan label eksplisit.',
    usage: '<AnimatedToggle checked={auto} onChange={setAuto} label="Auto-Battle" />',
  },
  {
    name: '12. TransitionOverlay (useVfx().triggerTransition)',
    props: 'label, accentColor, onMidpoint',
    desc: 'Tirai tebasan tinta diagonal cepat (~340ms) dengan speed lines saat berpindah antara Desa dan Arena Pertarungan.',
    usage: 'triggerTransition({ label: "Memasuki Arena", onMidpoint: () => go() })',
  },
];

const RESEARCH_ROWS = [
  { lib: 'Sakuga VFX (finktheartist)', tech: 'Web Components / CSS / SVG', license: 'MIT', verdict: 'Inspirasi pola utama (impact frame, squash-stretch, smoke/sparks)' },
  { lib: 'KanaWorks Sakuga VFX', tech: 'Flipbook Spritesheet (Unity/Web)', license: 'Gratis (@KanaWorks_AI)', verdict: 'Referensi gaya elemen; terlalu berat untuk kontrol UI DOM' },
  { lib: 'Motion (motion.dev)', tech: 'React Spring & Layout Engine', license: 'MIT', verdict: 'DIPILIH (sudah terpasang ^12.23.24, ringan & deklaratif)' },
  { lib: 'Motion Primitives', tech: 'React + Tailwind + Motion', license: 'MIT', verdict: 'Inspirasi pola counter, disclosure, & transisi aksesibel' },
  { lib: 'Animate UI', tech: 'React + Motion + Primitives', license: 'MIT + Commons Clause', verdict: 'Inspirasi pola toggle & dialog berbasis spring' },
  { lib: 'React Bits', tech: 'React + Tailwind / CSS', license: 'MIT + Commons (Pro berbayar)', verdict: 'Inspirasi selektif micro-interaction tombol & teks' },
  { lib: 'Magic UI', tech: 'React + Tailwind + Motion', license: 'MIT Core / Pro', verdict: 'Terlalu SaaS-modern; konsep ticker diadaptasi ke gaya perkamen' },
  { lib: 'Aceternity UI', tech: 'React + Tailwind + Motion', license: 'Gratis / All-Access', verdict: 'Efek 3D tilt/beam terlalu berat untuk modal game padat' },
  { lib: 'GalaxyJS', tech: 'Canvas 2D (~20kB) / WebGL', license: 'MIT', verdict: 'Estetika kosmik tidak cocok dengan tema desa shinobi' },
  { lib: 'PixiJS v8', tech: 'WebGL / WebGPU 2D Engine', license: 'MIT', verdict: 'DIPILIH — Aktif di Panggung Desa, Aura Karakter, Arena Pertarungan & Pratinjau Sprite Sheet' },
  { lib: 'GSAP', tech: 'Imperative Timeline JS', license: 'Standard / Club', verdict: 'Tumpang tindih dengan Motion yang sudah terpasang' },
  { lib: 'Rive', tech: 'WASM + Binary .riv Assets', license: 'MIT Runtime / Berbayar', verdict: 'Membutuhkan file editor .riv eksternal di luar workflow SVG dinamis' },
];

export const SakugaGalleryModal: React.FC<SakugaGalleryModalProps> = ({ onClose }) => {
  const { quality, effectiveQuality, prefersReducedMotion, setQuality, pushToast, triggerTransition } =
    useVfx();

  const [tab, setTab] = useState<
    'bestiary' | 'jurus40' | 'ekspresi' | 'rig' | 'playground' | 'bible' | 'api' | 'riset'
  >('bestiary');
  const [theme, setTheme] = useState<SakugaThemeColor>('api');
  const [burstKey, setBurstKey] = useState(0);
  const [waveKey, setWaveKey] = useState(0);
  const [shakeKey, setShakeKey] = useState(0);
  const [impactKey, setImpactKey] = useState(0);
  const [counterVal, setCounterVal] = useState(1250);
  const [toggleOn, setToggleOn] = useState(true);
  const [energyOn, setEnergyOn] = useState(true);

  const fireComboImpact = () => {
    soundFx.playCrit();
    setShakeKey((k) => k + 1);
    setImpactKey((k) => k + 1);
    setWaveKey((k) => k + 1);
    setBurstKey((k) => k + 1);
  };

  return (
    <ModalShell
      title="Galeri Bestiary, 40 Jurus & Studio Sakuga"
      subtitle="Inspeksi 30 animasi musuh transparan, 40 ikon & efek VFX jurus, Studio Rig Shinobi, dan komponen Sakuga VFX."
      onClose={onClose}
      maxWidthClass="max-w-6xl"
      rightSlot={
        <div className="flex items-center gap-1 rounded-lg border border-[#334155] bg-[#0B1120] p-1">
          {(['penuh', 'ringan', 'nonaktif'] as VfxQuality[]).map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => {
                soundFx.playClick();
                setQuality(q);
              }}
              className={`rounded-md px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer ${
                quality === q
                  ? 'bg-[#DC2626] text-white'
                  : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              {VFX_QUALITY_LABELS[q]}
            </button>
          ))}
        </div>
      }
    >
      {prefersReducedMotion && (
        <div className="mb-4 rounded-lg border border-[#D97706] bg-[#FEF9E7] px-4 py-2 text-xs font-semibold text-[#854D0E]">
          Perangkatmu mengaktifkan <code>prefers-reduced-motion</code>; efek intensif otomatis
          dinonaktifkan demi kenyamanan aksesibilitas.
        </div>
      )}

      {/* Main Gallery Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#CBD5E1] pb-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              setTab('bestiary');
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap ${
              tab === 'bestiary' ? 'bg-[#DC2626] text-white' : 'bg-[#E6EDF6] text-[#0F172A]'
            }`}
          >
            <Skull className="h-4 w-4" />
            Bestiary Musuh (30)
          </button>
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              setTab('jurus40');
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap ${
              tab === 'jurus40' ? 'bg-[#DC2626] text-white' : 'bg-[#E6EDF6] text-[#0F172A]'
            }`}
          >
            <Flame className="h-4 w-4" />
            Katalog 40 Jurus
          </button>
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              setTab('ekspresi');
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap ${
              tab === 'ekspresi' ? 'bg-[#DC2626] text-white' : 'bg-[#E6EDF6] text-[#0F172A]'
            }`}
          >
            <Smile className="h-4 w-4" />
            Wajah &amp; Exporter PNG
          </button>
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              setTab('rig');
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap ${
              tab === 'rig' ? 'bg-[#DC2626] text-white' : 'bg-[#E6EDF6] text-[#0F172A]'
            }`}
          >
            <Activity className="h-4 w-4" />
            Studio Rig &amp; Animasi
          </button>
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              setTab('playground');
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap ${
              tab === 'playground' ? 'bg-[#DC2626] text-white' : 'bg-[#E6EDF6] text-[#0F172A]'
            }`}
          >
            <FlaskConical className="h-4 w-4" />
            Playground 12 Komponen
          </button>
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              setTab('bible');
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap ${
              tab === 'bible' ? 'bg-[#DC2626] text-white' : 'bg-[#E6EDF6] text-[#0F172A]'
            }`}
          >
            <Palette className="h-4 w-4" />
            Art Bible &amp; Riset (14)
          </button>
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              setTab('api');
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap ${
              tab === 'api' ? 'bg-[#141D2F] text-[#F4F7FB]' : 'bg-[#E6EDF6] text-[#0F172A]'
            }`}
          >
            <BookOpen className="h-4 w-4" />
            Dokumentasi API (12)
          </button>
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              setTab('riset');
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold cursor-pointer ${
              tab === 'riset' ? 'bg-[#141D2F] text-[#F4F7FB]' : 'bg-[#E6EDF6] text-[#0F172A]'
            }`}
          >
            <Table2 className="h-4 w-4" />
            Riset 12 Library &amp; QA
          </button>
        </div>

        {tab === 'playground' && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-[#475569] mr-1">Palet Elemen:</span>
            {THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  setTheme(t.id);
                }}
                className={`rounded-md px-2.5 py-1 text-xs font-bold cursor-pointer ${
                  theme === t.id
                    ? 'bg-[#141D2F] text-[#FDE047]'
                    : 'bg-[#E6EDF6] text-[#0F172A] hover:bg-[#DCE6F2]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* TAB: BESTIARY 30 MUSUH & KATALOG 40 JURUS */}
      {tab === 'bestiary' && <BestiaryGalleryPanel mode="musuh" />}
      {tab === 'jurus40' && <BestiaryGalleryPanel mode="jurus" />}

      {/* TAB 0: MODULAR EXPRESSION & PIXIJS SPRITE SHEET EXPORTER */}
      {tab === 'ekspresi' && <ModularExpressionStudioPanel />}

      {/* TAB 1: LIVE INTERACTIVE PLAYGROUND */}
      {tab === 'playground' && (
        <div className="mt-5 space-y-5">
          {/* Interactive Signature Impact Stage */}
          <ScreenShake shakeKey={shakeKey} intensity="kuat">
            <div className="relative overflow-hidden rounded-2xl border-2 border-[#1E293B] bg-[#141D2F] p-6 text-[#F4F7FB]">
              <ImpactFrame
                impactKey={impactKey}
                theme={theme}
                label="SERANGAN KRITIS SAKUGA!"
              />
              <div className="relative z-10 flex flex-col items-center justify-between gap-4 sm:flex-row">
                <div>
                  <div className="text-xs font-semibold text-[#94A3B8]">
                    Panggung Uji Signature VFX · Kualitas Aktif: {VFX_QUALITY_LABELS[effectiveQuality]}
                  </div>
                  <h3 className="mt-1 font-display text-xl font-bold">
                    ScreenShake + ImpactFrame + Shockwave + ParticleBurst
                  </h3>
                  <p className="mt-1 text-xs text-[#94A3B8]">
                    Klik tombol pemicu di kanan untuk menguji kombinasi penuh atau efek satuan.
                  </p>
                </div>
                <div className="relative flex flex-wrap items-center gap-2.5">
                  <div className="relative">
                    <Shockwave waveKey={waveKey} theme={theme} size={148} />
                    <ParticleBurst burstKey={burstKey} theme={theme} count={14} radius={78} />
                    <ImpactButton theme={theme} onClick={fireComboImpact}>
                      <Zap className="h-4 w-4" />
                      Picu Kombo Sakuga
                    </ImpactButton>
                  </div>
                  <SakugaButton
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      soundFx.playSlash();
                      setWaveKey((k) => k + 1);
                    }}
                  >
                    Shockwave
                  </SakugaButton>
                  <SakugaButton
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      soundFx.playJutsu(theme);
                      setBurstKey((k) => k + 1);
                    }}
                  >
                    ParticleBurst
                  </SakugaButton>
                </div>
              </div>
            </div>
          </ScreenShake>

          {/* Grid of remaining reusable components */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {/* 1. SakugaButton & ImpactButton */}
            <MotionCard index={0} className="rounded-xl border border-[#CBD5E1] bg-white p-4">
              <div className="text-xs font-bold text-[#475569]">01 &amp; 02 · Tombol Interaktif</div>
              <h4 className="mt-0.5 font-display text-base font-bold text-[#0F172A]">
                SakugaButton &amp; ImpactButton
              </h4>
              <p className="mt-1 text-xs text-[#475569]">
                Tekan &amp; tahan untuk merasakan anticipation squash-stretch dan pegas rebound.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <SakugaButton
                  variant="primary"
                  size="sm"
                  sparkOnClick
                  sparkTheme={theme}
                  onClick={() => soundFx.playClick()}
                >
                  Sakuga Primary
                </SakugaButton>
                <SakugaButton
                  variant="cedar"
                  size="sm"
                  onClick={() => soundFx.playClick()}
                >
                  Navy Action
                </SakugaButton>
              </div>
            </MotionCard>

            {/* 4. EnergyEffect */}
            <MotionCard index={1} className="rounded-xl border border-[#CBD5E1] bg-white p-4">
              <div className="text-xs font-bold text-[#475569]">04 · Aura Elemen</div>
              <h4 className="mt-0.5 font-display text-base font-bold text-[#0F172A]">
                EnergyEffect
              </h4>
              <div className="mt-3 flex items-center justify-between gap-3">
                <EnergyEffect theme={theme} active={energyOn} intensity="sedang">
                  <div className="rounded-lg border-2 border-[#1E293B] bg-[#141D2F] px-4 py-2 text-xs font-bold text-[#F4F7FB]">
                    Aura Chakra Aktif
                  </div>
                </EnergyEffect>
                <AnimatedToggle
                  checked={energyOn}
                  onChange={(v) => {
                    soundFx.playClick();
                    setEnergyOn(v);
                  }}
                  label={energyOn ? 'Nyala' : 'Mati'}
                  className="bg-[#E6EDF6] text-[#0F172A]"
                />
              </div>
            </MotionCard>

            {/* 8. AnimatedCounter */}
            <MotionCard index={2} className="rounded-xl border border-[#CBD5E1] bg-white p-4">
              <div className="text-xs font-bold text-[#475569]">08 · Visualisasi Data</div>
              <h4 className="mt-0.5 font-display text-base font-bold text-[#0F172A]">
                AnimatedCounter
              </h4>
              <div className="mt-2 font-display text-2xl font-extrabold text-[#B45309]">
                <AnimatedCounter value={counterVal} suffix=" Gold" />
              </div>
              <div className="mt-3 flex gap-2">
                <SakugaButton
                  size="sm"
                  variant="primary"
                  onClick={() => {
                    soundFx.playCoin();
                    setCounterVal((v) => v + 250);
                  }}
                >
                  +250 Gold
                </SakugaButton>
                <SakugaButton
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    soundFx.playClick();
                    setCounterVal((v) => Math.max(0, v - 150));
                  }}
                >
                  -150
                </SakugaButton>
              </div>
            </MotionCard>

            {/* 9. DynamicToast */}
            <MotionCard index={3} className="rounded-xl border border-[#CBD5E1] bg-white p-4">
              <div className="text-xs font-bold text-[#475569]">09 · Umpan Balik Kontekstual</div>
              <h4 className="mt-0.5 font-display text-base font-bold text-[#0F172A]">
                DynamicToast
              </h4>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <SakugaButton
                  size="sm"
                  variant="cedar"
                  onClick={() => {
                    soundFx.playCoin();
                    pushToast({
                      title: 'Berhasil Menyimpan',
                      description: 'Progres Shinobi tersimpan di perangkat lokal.',
                      tone: 'sukses',
                    });
                  }}
                >
                  Sukses
                </SakugaButton>
                <SakugaButton
                  size="sm"
                  variant="danger"
                  onClick={() => {
                    soundFx.playDefeat();
                    pushToast({
                      title: 'Gold Tidak Cukup',
                      description: 'Kumpulkan Gold di Balai Misi atau Dojo Idle.',
                      tone: 'gagal',
                    });
                  }}
                >
                  Error Shake
                </SakugaButton>
                <SakugaButton
                  size="sm"
                  variant="primary"
                  onClick={() => {
                    soundFx.playLevelUp();
                    pushToast({
                      title: 'NAIK LEVEL!',
                      description: '+3 Poin Atribut siap dialokasikan.',
                      tone: 'levelup',
                    });
                  }}
                >
                  Level Up
                </SakugaButton>
              </div>
            </MotionCard>

            {/* 10. LoadingVFX & 11. AnimatedToggle */}
            <MotionCard index={4} className="rounded-xl border border-[#CBD5E1] bg-white p-4">
              <div className="text-xs font-bold text-[#475569]">10 &amp; 11 · Loader &amp; Sakelar</div>
              <h4 className="mt-0.5 font-display text-base font-bold text-[#0F172A]">
                LoadingVFX &amp; AnimatedToggle
              </h4>
              <div className="mt-3 flex flex-col gap-3">
                <LoadingVFX theme={theme} size={36} label="Mengumpulkan Cakra..." />
                <AnimatedToggle
                  checked={toggleOn}
                  onChange={(v) => {
                    soundFx.playClick();
                    setToggleOn(v);
                  }}
                  label={toggleOn ? 'Mode Auto-Battle Aktif' : 'Mode Manual'}
                  className="w-fit bg-[#E6EDF6] text-[#0F172A]"
                />
              </div>
            </MotionCard>

            {/* 12. TransitionOverlay */}
            <MotionCard index={5} className="rounded-xl border border-[#CBD5E1] bg-white p-4">
              <div className="text-xs font-bold text-[#475569]">12 · Transisi Sinematik</div>
              <h4 className="mt-0.5 font-display text-base font-bold text-[#0F172A]">
                TransitionOverlay
              </h4>
              <p className="mt-1 text-xs text-[#475569]">
                Tirai tebasan tinta cepat (~340ms) saat berpindah ke Arena Pertarungan.
              </p>
              <div className="mt-3">
                <SakugaButton
                  size="sm"
                  variant="cedar"
                  onClick={() => {
                    soundFx.playSlash();
                    triggerTransition({
                      label: 'MEMASUKI ARENA PERTARUNGAN',
                      onMidpoint: () => {},
                    });
                  }}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Uji Transisi Layar
                </SakugaButton>
              </div>
            </MotionCard>
          </div>
        </div>
      )}

      {/* TAB 2: STUDIO RIG & ANIMASI */}
      {tab === 'rig' && <RigStudioPanel />}

      {/* TAB 3: ART DIRECTION BIBLE & 14-SECTION PRODUCTION RESEARCH */}
      {tab === 'bible' && <ArtDirectionBiblePanel />}

      {/* TAB 3: API DOCUMENTATION */}
      {tab === 'api' && (
        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
          {API_DOCS.map((doc) => (
            <div
              key={doc.name}
              className="rounded-xl border border-[#CBD5E1] bg-white p-4"
            >
              <h3 className="font-display text-base font-bold text-[#0F172A]">
                {doc.name}
              </h3>
              <div className="mt-1 font-mono-num text-[11px] font-semibold text-[#DC2626]">
                Props: {doc.props}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
                {doc.desc}
              </p>
              <pre className="mt-2.5 overflow-x-auto rounded-lg bg-[#141D2F] px-3 py-2 font-mono-num text-[11px] text-[#FDE047]">
                {doc.usage}
              </pre>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: RESEARCH REPORT & QA */}
      {tab === 'riset' && (
        <div className="mt-5 space-y-5">
          <div className="overflow-x-auto rounded-xl border border-[#CBD5E1] bg-white">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#CBD5E1] bg-[#E6EDF6] text-[#0F172A]">
                <tr>
                  <th className="px-3.5 py-2.5 font-bold">Library / Referensi</th>
                  <th className="px-3.5 py-2.5 font-bold">Teknologi</th>
                  <th className="px-3.5 py-2.5 font-bold">Lisensi</th>
                  <th className="px-3.5 py-2.5 font-bold">Keputusan Evaluasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6EDF6] text-[#1E293B]">
                {RESEARCH_ROWS.map((r) => (
                  <tr key={r.lib}>
                    <td className="px-3.5 py-2 font-bold text-[#0F172A]">{r.lib}</td>
                    <td className="px-3.5 py-2">{r.tech}</td>
                    <td className="px-3.5 py-2 font-mono-num">{r.license}</td>
                    <td className="px-3.5 py-2">{r.verdict}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-[#CBD5E1] bg-[#E6EDF6] p-4 text-xs text-[#0F172A]">
              <h4 className="font-display text-sm font-bold">
                Checklist QA Performa &amp; Aksesibilitas
              </h4>
              <ul className="mt-2 space-y-1 text-[#1E293B]">
                <li>· Nol tambahan dependency: hanya memanfaatkan motion v12 + CSS/SVG</li>
                <li>· Seluruh overlay VFX memakai pointer-events: none (tidak menghalangi klik)</li>
                <li>· Hanya menganimasikan properti compositor GPU (transform, opacity)</li>
                <li>· Pembersihan timeout &amp; rAF otomatis saat komponen unmount</li>
                <li>· Mendukung prefers-reduced-motion dan sakelar Penuh / Ringan / Nonaktif</li>
              </ul>
            </div>

            <div className="rounded-xl border border-[#CBD5E1] bg-[#E6EDF6] p-4 text-xs text-[#0F172A]">
              <h4 className="font-display text-sm font-bold">
                Rencana Pengembangan Lanjutan
              </h4>
              <ul className="mt-2 space-y-1 text-[#1E293B]">
                <li>· Tambah efek proyektil berlintasan melengkung (Bezier) untuk Bola Api &amp; Shuriken</li>
                <li>· Efek tulisan onomatopoeia manga (ZASH!, BOOM!) opsional pada jurus Bloodline</li>
                <li>· Preset tema warna desa (Siang, Senja, Malam Bulan Merah) terhubung ke palet VFX</li>
                <li>· Ekspor profil konfigurasi animasi bersama file JSON cadangan save</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </ModalShell>
  );
};
