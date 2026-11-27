import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Camera,
  FolderTree,
  Layers,
  Play,
  Sparkles,
} from 'lucide-react';
import { ELEMENT_INFO } from '../../game/catalog';
import { soundFx } from '../../game/sound';
import type { ElementType, JutsuCategory } from '../../game/types';
import {
  ANIME_STYLE_LIBRARY_FOLDERS,
  ANIMATION_TECHNIQUES_15,
  BREATHING_STYLES_8,
  CAMERA_TECHNIQUES_11,
  EVIDENCE_TAG_META,
  HYBRID_PIPELINE_STAGES,
  JS_ARCHITECTURE_PSEUDOCODE,
  JS_TECH_EVAL_9,
  ORIGINAL_ASSET_SPECS,
  PRODUCTION_WORKFLOW_6,
  RESEARCH_SOURCES,
  SCENE_BREAKDOWNS_6,
  VFX_LAYER_BREAKDOWNS_8,
  type EvidenceTag,
} from '../../data/cinematicAnimeBibleData';
import { VfxBurst } from '../battle/BattleVfxLayer';
import { JutsuCutInOverlay, type JutsuCutInPayload } from '../battle/JutsuCutInOverlay';
import { ShinobiSprite } from '../sprites/ShinobiSprite';
import { ShinobiBustPortrait } from '../sprites/ShinobiBustPortrait';
import { ANIME_HD_ASSETS, ELEMENT_HD_GRADE } from '../sprites/animeHdAssets';
import { SakugaButton, useVfx } from './index';

type TopSubView = 'library' | 'bible';

const BIBLE_SECTIONS = [
  { id: 1, label: '01. Ringkasan Eksekutif' },
  { id: 2, label: '02. Bedah Gaya Visual' },
  { id: 3, label: '03. 15 Teknik Animasi' },
  { id: 4, label: '04. 8 Elemen & Breathing' },
  { id: 5, label: '05. 8 Breakdown Layer VFX' },
  { id: 6, label: '06. Pipeline Hybrid 2D/3D' },
  { id: 7, label: '07. 11 Bahasa Kamera' },
  { id: 8, label: '08. Studi 6 Adegan Duel' },
  { id: 9, label: '09. Implementasi JS' },
  { id: 10, label: '10. Spesifikasi Aset' },
  { id: 11, label: '11. Art Direction Original' },
  { id: 12, label: '12. Alur Produksi (6 Fase)' },
  { id: 13, label: '13. Galeri & Uji Langsung' },
  { id: 14, label: '14. Sumber & Bibliografi' },
] as const;

const EvidenceLabel: React.FC<{ tag: EvidenceTag }> = ({ tag }) => {
  const meta = EVIDENCE_TAG_META[tag];
  return (
    <span
      className="font-mono-num text-[10px] font-extrabold tracking-wide uppercase"
      style={{ color: meta.color }}
    >
      [{meta.label}]
    </span>
  );
};

export const ArtDirectionBiblePanel: React.FC = () => {
  const { characterVisualMode, setCharacterVisualMode } = useVfx();
  const [subView, setSubView] = useState<TopSubView>('bible');
  const [activeFolderCode, setActiveFolderCode] = useState('02');
  const [activeSection, setActiveSection] = useState<number>(13);

  // Interactive Live Tester state (Section 13)
  const [testGender, setTestGender] = useState<'pria' | 'wanita'>('pria');
  const [testElement, setTestElement] = useState<ElementType>('angin');
  const [testVfxCategory, setTestVfxCategory] = useState<JutsuCategory | 'slash'>('api');
  const [vfxTriggerKey, setVfxTriggerKey] = useState(0);
  const [camZoomActive, setCamZoomActive] = useState(false);
  const [liveCutIn, setLiveCutIn] = useState<JutsuCutInPayload | null>(null);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  };

  const activeFolder =
    ANIME_STYLE_LIBRARY_FOLDERS.find((f) => f.code === activeFolderCode) ??
    ANIME_STYLE_LIBRARY_FOLDERS[1];

  const triggerLiveShowcase = () => {
    soundFx.playJutsu(testElement);
    setCamZoomActive(true);
    const id = `bible_cutin_${Date.now()}`;
    setLiveCutIn({
      id,
      casterName: testGender === 'pria' ? 'Ren Kurogane' : 'Ayaka Kazehana',
      jutsuName: `Tebasan Kuas ${ELEMENT_INFO[testElement].name}`,
      subtitle: 'Studio Anime HD · 16:9 Cut-In',
      element: testElement,
      side: 'pemain',
      appearance: {
        gender: testGender,
        hairStyle: testGender === 'wanita' ? 1 : 0,
        hairColor: '#1B2436',
        skinColor: testGender === 'wanita' ? '#FBE3D0' : '#F3C7A4',
        headbandColor: '#DC2626',
      },
      outfitPrimary: '#1E2A3F',
      outfitAccent: ELEMENT_INFO[testElement].color,
      expression: 'fokus',
    });

    schedule(() => {
      setVfxTriggerKey((k) => k + 1);
    }, 260);
    schedule(() => {
      setLiveCutIn((curr) => (curr?.id === id ? null : curr));
    }, 760);
    schedule(() => {
      setCamZoomActive(false);
    }, 920);
  };

  const testAppearance = {
    gender: testGender,
    hairStyle: testGender === 'wanita' ? 1 : 0,
    hairColor: '#1B2436',
    skinColor: testGender === 'wanita' ? '#FBE3D0' : '#F3C7A4',
    headbandColor: '#DC2626',
  };

  return (
    <div className="mt-5 space-y-5">
      {/* Top Switcher: Production Bible (14 Sections) vs ANIME_ART_STYLE_LIBRARY (01-07) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#CBD5E1] bg-white p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              setSubView('bible');
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold cursor-pointer whitespace-nowrap ${
              subView === 'bible'
                ? 'bg-[#141D2F] text-[#FACC15]'
                : 'bg-[#E6EDF6] text-[#0F172A] hover:bg-[#DCE6F2]'
            }`}
          >
            <BookOpen className="h-4 w-4" />
            Production Bible &amp; Riset (14 Bagian)
          </button>
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              setSubView('library');
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold cursor-pointer whitespace-nowrap ${
              subView === 'library'
                ? 'bg-[#141D2F] text-[#FACC15]'
                : 'bg-[#E6EDF6] text-[#0F172A] hover:bg-[#DCE6F2]'
            }`}
          >
            <FolderTree className="h-4 w-4" />
            ANIME_ART_STYLE_LIBRARY (01–07)
          </button>
        </div>

        {/* Global Mode Quick Indicator */}
        <div className="flex items-center gap-2 text-xs">
          <span className="font-semibold text-[#475569]">Mode Aktif Game:</span>
          <div className="flex rounded-lg border border-[#CBD5E1] bg-[#E6EDF6] p-0.5">
            {(
              [
                { id: 'pixi_rig', label: 'PixiJS Anime Rig' },
                { id: 'anime_hd', label: 'Splash Art HD' },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  setCharacterVisualMode(mode.id);
                }}
                className={`rounded-md px-2.5 py-1 text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                  characterVisualMode === mode.id
                    ? 'bg-[#DC2626] text-white'
                    : 'text-[#334155] hover:text-[#0F172A]'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* =================================================================== */}
      {/* VIEW A: ANIME_ART_STYLE_LIBRARY (01–07)                             */}
      {/* =================================================================== */}
      {subView === 'library' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Left Folder Tree */}
          <div className="rounded-xl border border-[#CBD5E1] bg-[#141D2F] p-4 text-[#F4F7FB] lg:col-span-4">
            <div className="font-mono-num text-[11px] font-bold text-[#94A3B8]">
              ANIME_ART_STYLE_LIBRARY/
            </div>
            <div className="mt-3 space-y-1.5">
              {ANIME_STYLE_LIBRARY_FOLDERS.map((folder) => {
                const active = folder.code === activeFolderCode;
                return (
                  <button
                    key={folder.code}
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      setActiveFolderCode(folder.code);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-bold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#DC2626] text-white'
                        : 'bg-[#1E293B] text-[#CBD5E1] hover:bg-[#334155]'
                    }`}
                  >
                    <span className="font-mono-num truncate">{folder.folder}/</span>
                    {folder.selectedForGame && (
                      <span className="ml-2 shrink-0 text-[10px] text-[#FACC15]">PILAR</span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 border-t border-[#334155] pt-3 text-[11px] leading-relaxed text-[#94A3B8]">
              <div className="font-bold text-[#FACC15]">Identitas Terpilih Legenda Shinobi:</div>
              <div className="mt-1 text-[#E2E8F0]">
                Modern Shonen + Sakuga Action + Character Splash Art · Cel Shading Tajam + Aksen
                Graphic Ink Kuas.
              </div>
            </div>
          </div>

          {/* Right Folder Breakdown */}
          <div className="rounded-xl border border-[#CBD5E1] bg-white p-5 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
              <div>
                <div className="font-mono-num text-xs font-bold text-[#DC2626]">
                  {activeFolder.folder}/
                </div>
                <h3 className="font-display text-lg font-extrabold text-[#0F172A]">
                  {activeFolder.title}
                </h3>
              </div>
              <span className="text-xs font-bold text-[#475569]">
                {activeFolder.selectedForGame ? 'Digunakan sebagai Pilar Utama' : 'Referensi Selektif'}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {activeFolder.items.map((item) => (
                <div
                  key={item.name}
                  className={`rounded-xl border p-3.5 ${
                    item.selected
                      ? 'border-[#141D2F] bg-[#F8FAFC]'
                      : 'border-[#E2E8F0] bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-num text-xs font-extrabold text-[#0F172A]">
                      {item.name}
                    </span>
                    <span
                      className={`text-[10px] font-extrabold ${
                        item.selected ? 'text-[#15803D]' : 'text-[#64748B]'
                      }`}
                    >
                      {item.selected ? 'AKTIF DI GAME' : 'REFERENSI'}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#334155]">{item.summary}</p>
                  <div className="mt-2 border-t border-[#E2E8F0] pt-2 text-[11px] text-[#475569]">
                    <strong className="text-[#0F172A]">Penerapan:</strong> {item.application}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* VIEW B: 14-SECTION EVIDENCE-BASED PRODUCTION BIBLE                  */}
      {/* =================================================================== */}
      {subView === 'bible' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Left Navigation Rail (14 Deliverables) */}
          <div className="rounded-xl border border-[#CBD5E1] bg-[#141D2F] p-3 text-[#F4F7FB] lg:col-span-3">
            <div className="px-2 pb-2 text-[11px] font-extrabold uppercase tracking-wider text-[#FACC15]">
              14 Deliverables Riset
            </div>
            <div className="grid grid-cols-2 gap-1 lg:grid-cols-1">
              {BIBLE_SECTIONS.map((sec) => {
                const active = activeSection === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      setActiveSection(sec.id);
                    }}
                    className={`rounded-lg px-2.5 py-2 text-left text-[11px] font-bold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#DC2626] text-white'
                        : 'text-[#CBD5E1] hover:bg-[#1E293B] hover:text-white'
                    }`}
                  >
                    {sec.label}
                  </button>
                );
              })}
            </div>

            {/* Evidence Legend */}
            <div className="mt-4 border-t border-[#334155] pt-3 px-1.5 space-y-1.5 text-[10px]">
              <div className="font-bold uppercase tracking-wide text-[#94A3B8]">
                Disiplin Klasifikasi Bukti
              </div>
              {(Object.keys(EVIDENCE_TAG_META) as EvidenceTag[]).map((tag) => (
                <div key={tag} className="leading-snug text-[#CBD5E1]">
                  <EvidenceLabel tag={tag} /> — {EVIDENCE_TAG_META[tag].desc}
                </div>
              ))}
            </div>
          </div>

          {/* Right Content Stage */}
          <div className="rounded-xl border border-[#CBD5E1] bg-white p-5 lg:col-span-9">
            {/* SECTION 01: EXECUTIVE SUMMARY */}
            {activeSection === 1 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
                  <h3 className="font-display text-lg font-extrabold text-[#0F172A]">
                    01. Ringkasan Eksekutif — Produksi Hybrid ke Game 2D JavaScript
                  </h3>
                  <EvidenceLabel tag="VERIFIED FACT" />
                </div>
                <p className="text-xs leading-relaxed text-[#334155]">
                  Keunggulan visual adaptasi anime <strong>Kimetsu no Yaiba</strong> oleh studio{' '}
                  <strong>ufotable</strong> bukan semata hasil gambar bingkai-per-bingkai, melainkan
                  integrasi erat antara <strong>2D hand-drawn key animation</strong>,{' '}
                  <strong>ruang kamera 3D</strong>, dan <strong>tim Digital/Fotografi in-house</strong>{' '}
                  yang dilibatkan sejak tahap pra-produksi (Yūichi Terao, Haruo Sotozaki, Akira
                  Matsushima). Untuk <strong>Legenda Shinobi</strong>, prinsip teknis tersebut
                  diterjemahkan menjadi identitas visual 100% original:{' '}
                  <strong>&ldquo;Cinematic Elemental Action Anime&rdquo;</strong>.
                </p>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-3.5 text-xs">
                    <div className="font-bold text-[#0F172A]">1. Studio Anime HD + Fallback Rig</div>
                    <p className="mt-1 text-[#475569]">
                      Karakter tampil dalam ilustrasi Studio Anime HD (Full-Body 3:4, Bust-Up 7-Mood,
                      Cut-In 16:9) dengan garis tinta meruncing &amp; cel shading 2-nada, tetap bisa
                      beralih instan ke Rig Vektor 24/60fps.
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-3.5 text-xs">
                    <div className="font-bold text-[#0F172A]">2. 5-Layer Elemental Brush VFX</div>
                    <p className="mt-1 text-[#475569]">
                      Setiap elemen (Angin, Api, Petir, Air, Tanah) memiliki bahasa bentuk kuas unik
                      yang tersusun dari 5 lapisan: Atmospheric Glow, Primary Ink Shape, White Core,
                      Particles, dan Shockwave.
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-3.5 text-xs">
                    <div className="font-bold text-[#0F172A]">3. 2D Cinematic Battle Camera</div>
                    <p className="mt-1 text-[#475569]">
                      Fokus zoom-in terarah, color-grade vignette elemen, Hitstop 70ms, ImpactFrame
                      110ms, dan ScreenShake teredam menggunakan GPU transform agar tetap 60fps.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* SECTION 02: VISUAL STYLE BREAKDOWN */}
            {activeSection === 2 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
                  <h3 className="font-display text-lg font-extrabold text-[#0F172A]">
                    02. Bedah Gaya Visual — Desain Karakter, Art Direction &amp; Adaptasi
                  </h3>
                  <EvidenceLabel tag="VISUAL OBSERVATION" />
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 text-xs">
                  <div className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-3.5 space-y-2">
                    <div className="font-display text-sm font-bold text-[#0F172A]">
                      Character Design (Anatomi, Wajah, Line Art &amp; Cel Shading)
                    </div>
                    <ul className="space-y-1.5 text-[#334155]">
                      <li>· <strong>Proporsi:</strong> 5.5–6.5 kepala dengan siluet luar sangat mudah dikenali dalam gerak cepat.</li>
                      <li>· <strong>Mata &amp; Ekspresi:</strong> Iris berlapis dengan gradasi atas-gelap ke bawah-terang dan 2 titik specular tajam.</li>
                      <li>· <strong>Line Art &amp; Outline:</strong> Outline terluar tegas berujung meruncing (tapered ink) terinspirasi kaligrafi; lipatan dalam tipis.</li>
                      <li>· <strong>Cel-Shading &amp; Material:</strong> 2-nada bayangan keras + rim light elemen berwarna di tepi baju/rambut.</li>
                    </ul>
                  </div>

                  <div className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-3.5 space-y-2">
                    <div className="font-display text-sm font-bold text-[#0F172A]">
                      Art Direction &amp; Pemisahan Latar (Compositing Separation)
                    </div>
                    <ul className="space-y-1.5 text-[#334155]">
                      <li>· <strong>Visual Hierarchy:</strong> Karakter selalu memiliki kontras nilai (value) &amp; garis tepi paling tajam dibanding latar lukis.</li>
                      <li>· <strong>Color Language:</strong> Latar malam biru-abu dingin (#0B1120) sengaja meredam saturasi agar elemen jurus langsung menyala.</li>
                      <li>· <strong>Atmospheric Lighting:</strong> Cahaya jurus memantul ke wajah dan bahu karakter (bukan sekadar stiker ditempel di atas sprite).</li>
                      <li>· <strong>Konsistensi Adaptasi:</strong> <EvidenceLabel tag="VERIFIED FACT" /> Akira Matsushima menyeragamkan ketebalan garis manga yang ekspresif-kasar menjadi model sheet presisi siap animasi cepat.</li>
                    </ul>
                  </div>
                </div>

                <div className="rounded-lg border border-[#CBD5E1] bg-[#141D2F] p-3.5 text-xs text-[#E2E8F0]">
                  <div className="font-bold text-[#FACC15]">
                    Pemisahan: Manga Asli vs Desain Anime vs Keputusan Adaptasi Produksi
                  </div>
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3 text-[11px]">
                    <div>
                      <strong className="text-white">Manga (Koyoharu Gotouge):</strong> Goresan tinta
                      ekspresif dan tekstur organik kasar; pola kain datar hitam-putih.
                    </div>
                    <div>
                      <strong className="text-white">Desain Karakter Anime:</strong> Proporsi dirapikan,
                      tapered line art bersih, highlight rambut terstruktur untuk kemudahan in-between.
                    </div>
                    <div>
                      <strong className="text-white">Keputusan Adaptasi ufotable:</strong> Integrasi
                      pencahayaan digital, kamera 3D dinamis, dan layer VFX ukiyo-e berwarna cerah.
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SECTION 03: 15 CHARACTER ANIMATION TECHNIQUES */}
            {activeSection === 3 && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
                  <h3 className="font-display text-lg font-extrabold text-[#0F172A]">
                    03. Analisis 15 Teknik Animasi Pertarungan (2D vs Digital vs Kamera)
                  </h3>
                  <span className="text-xs font-semibold text-[#475569]">
                    Seluruh 15 teknik dipisahkan sumber produksinya
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                  {ANIMATION_TECHNIQUES_15.map((t) => (
                    <div
                      key={t.id}
                      className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-3 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="font-display text-sm font-bold text-[#0F172A]">
                          {t.id}. {t.name}
                        </span>
                        <EvidenceLabel tag={t.evidence} />
                      </div>
                      <div className="mt-0.5 text-[11px] font-semibold text-[#DC2626]">
                        Sumber Produksi: {t.layerSource}
                      </div>
                      <p className="mt-1.5 text-[#334155]">
                        <strong>Definisi:</strong> {t.definition}
                      </p>
                      <p className="mt-1 text-[#475569]">
                        <strong>Fungsi Visual:</strong> {t.visualFunction}
                      </p>
                      <p className="mt-1 text-[#475569]">
                        <strong>Penerapan:</strong> {t.application}
                      </p>
                      <p className="mt-1 text-[#475569]">
                        <strong>Contoh Adegan:</strong> {t.exampleScene}
                      </p>
                      <p className="mt-1.5 border-t border-[#E2E8F0] pt-1.5 text-[#0F172A]">
                        <strong>Game 2D JS:</strong> {t.game2dPotential}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SECTION 04: 8 BREATHING & ELEMENTAL VFX */}
            {activeSection === 4 && (
              <div className="space-y-4">
                <div className="border-b border-[#E2E8F0] pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-lg font-extrabold text-[#0F172A]">
                      04. Analisis 8 Gaya Elemen (Breathing Styles) &amp; Pemetaan Original
                    </h3>
                    <EvidenceLabel tag="VERIFIED FACT" />
                  </div>
                  <p className="mt-1 text-xs text-[#475569]">
                    <strong>Distingsi Penting (Catatan Vol. 17 Koyoharu Gotouge):</strong> Efek
                    elemen Breathing Style adalah <em>representasi visual / metafora artistik</em>{' '}
                    yang dirasakan pengamat atas teknik pedang fisik (berbeda dari Blood Demon Arts
                    yang mematerialkan fenomena supernatural nyata). Di <strong>Legenda Shinobi</strong>,
                    prinsip bahasa bentuk kuasnya diadaptasi menjadi Jurus Chakra 5 Elemen original.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {BREATHING_STYLES_8.map((b) => (
                    <div
                      key={b.name}
                      className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-3.5 text-xs space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-display text-sm font-extrabold text-[#0F172A]">
                            {b.name}
                          </div>
                          <div className="text-[11px] font-semibold text-[#DC2626]">
                            Adaptasi Original: {b.originalElementLink}
                          </div>
                        </div>
                        <EvidenceLabel tag={b.evidence} />
                      </div>

                      {/* Swatch Palette Strip */}
                      <div className="flex items-center gap-1.5 pt-0.5">
                        {b.colorPalette.map((hex) => (
                          <span
                            key={hex}
                            className="inline-block h-3.5 w-6 rounded border border-[#0F172A]/40"
                            style={{ backgroundColor: hex }}
                            title={hex}
                          />
                        ))}
                        <span className="font-mono-num text-[10px] text-[#64748B]">
                          {b.colorPalette.join(' · ')}
                        </span>
                      </div>

                      <div className="text-[#334155]">
                        <strong>Shape:</strong> {b.shapeLanguage}
                      </div>
                      <div className="text-[#334155]">
                        <strong>Motion:</strong> {b.motionLanguage}
                      </div>
                      <div className="text-[#475569]">
                        <strong>Particles:</strong> {b.particleBehavior} · <strong>Flow:</strong>{' '}
                        {b.energyFlow}
                      </div>
                      <div className="text-[#475569]">
                        <strong>Direction &amp; Trail:</strong> {b.directionalMovement} / {b.trailBehavior}
                      </div>
                      <div className="text-[#475569]">
                        <strong>Lighting &amp; Impact:</strong> {b.glowLighting} — {b.impactBehavior}
                      </div>
                      <div className="text-[#475569]">
                        <strong>Dissolve:</strong> {b.dissolveTransition}
                      </div>
                      <div className="border-t border-[#E2E8F0] pt-1.5 text-[11px] text-[#0F172A]">
                        {b.productionNote}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SECTION 05: 8 VFX LAYER BREAKDOWNS */}
            {activeSection === 5 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
                  <h3 className="font-display text-lg font-extrabold text-[#0F172A]">
                    05. Susunan Layer VFX (8 Tipe Efek Utama)
                  </h3>
                  <EvidenceLabel tag="TECHNICAL INTERPRETATION" />
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {VFX_LAYER_BREAKDOWNS_8.map((fx) => (
                    <div
                      key={fx.effectName}
                      className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-3.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-bold text-[#0F172A]">
                          {fx.effectName}
                        </span>
                        <span className="font-mono-num text-[10px] font-bold text-[#475569]">
                          {fx.totalDuration}
                        </span>
                      </div>
                      <div className="mt-2.5 space-y-1.5">
                        {fx.layers.map((ly) => (
                          <div
                            key={ly.order}
                            className="rounded border border-[#E2E8F0] bg-white px-2.5 py-1.5"
                          >
                            <div className="flex items-center justify-between gap-2 font-bold text-[#0F172A]">
                              <span>
                                L{ly.order}. {ly.layerName}
                              </span>
                              <span className="font-mono-num text-[10px] text-[#0284C7]">
                                {ly.appearAt} · dur {ly.relDuration}
                              </span>
                            </div>
                            <div className="mt-0.5 text-[11px] text-[#475569]">{ly.role}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SECTION 06: COMPOSITING & RENDERING PIPELINE */}
            {activeSection === 6 && (
              <div className="space-y-4">
                <div className="border-b border-[#E2E8F0] pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-lg font-extrabold text-[#0F172A]">
                      06. Diagram Pipeline Hybrid Konseptual (Storyboard → Final Frame)
                    </h3>
                    <EvidenceLabel tag="TECHNICAL INTERPRETATION" />
                  </div>
                  <p className="mt-1 text-xs text-[#475569]">
                    Diagram ini adalah model konseptual berbasis dokumentasi publik wawancara
                    staf &amp; praktik hybrid standar industri — bukan klaim rahasia pipeline
                    internal resmi ufotable.
                  </p>
                </div>

                <div className="space-y-2.5">
                  {HYBRID_PIPELINE_STAGES.map((st) => (
                    <div
                      key={st.step}
                      className="flex flex-col gap-2 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-3.5 sm:flex-row sm:items-start"
                    >
                      <div className="font-mono-num text-lg font-black text-[#DC2626] shrink-0 sm:w-10">
                        {st.step}
                      </div>
                      <div className="flex-1 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-display text-sm font-bold text-[#0F172A]">
                            {st.title}
                          </span>
                          <EvidenceLabel tag={st.evidence} />
                        </div>
                        <p className="mt-1 leading-relaxed text-[#334155]">{st.details}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SECTION 07: CINEMATOGRAPHY & CAMERA LANGUAGE */}
            {activeSection === 7 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
                  <h3 className="font-display text-lg font-extrabold text-[#0F172A]">
                    07. Bahasa Kamera Sinematik (11 Teknik &amp; Implementasi 2D JS)
                  </h3>
                  <EvidenceLabel tag="VISUAL OBSERVATION" />
                </div>

                <div className="overflow-x-auto rounded-xl border border-[#CBD5E1]">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#CBD5E1] bg-[#E6EDF6] text-[#0F172A]">
                      <tr>
                        <th className="px-3 py-2.5 font-bold">Teknik Kamera</th>
                        <th className="px-3 py-2.5 font-bold">Fungsi Sinematik</th>
                        <th className="px-3 py-2.5 font-bold">Penerapan di Game 2D JS</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0] text-[#334155]">
                      {CAMERA_TECHNIQUES_11.map((c) => (
                        <tr key={c.name}>
                          <td className="px-3 py-2 font-bold text-[#0F172A] whitespace-nowrap">
                            <div>{c.name}</div>
                            <EvidenceLabel tag={c.evidence} />
                          </td>
                          <td className="px-3 py-2">{c.cinematicRole}</td>
                          <td className="px-3 py-2 font-medium text-[#0F172A]">
                            {c.game2dImplementation}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* SECTION 08: SCENE-BY-SCENE BREAKDOWN */}
            {activeSection === 8 && (
              <div className="space-y-4">
                <div className="border-b border-[#E2E8F0] pb-3">
                  <h3 className="font-display text-lg font-extrabold text-[#0F172A]">
                    08. Studi 6 Adegan Pertarungan Representatif (10 Dimensi Analisis)
                  </h3>
                  <p className="mt-1 text-xs text-[#475569]">
                    Mematuhi disiplin bukti ketat: seluruh studi berbasis observasi adegan rilis
                    dan kredit animator terdokumentasi, tanpa fabrikasi timestamp atau nomor frame
                    internal yang tidak terverifikasi.
                  </p>
                </div>

                <div className="space-y-3">
                  {SCENE_BREAKDOWNS_6.map((sc) => (
                    <div
                      key={sc.title}
                      className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-4 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="font-display text-sm font-extrabold text-[#0F172A]">
                            {sc.title}
                          </div>
                          <div className="text-[11px] font-semibold text-[#DC2626]">{sc.arc}</div>
                        </div>
                        <EvidenceLabel tag={sc.evidence} />
                      </div>
                      <p className="mt-1 text-[11px] italic text-[#64748B]">{sc.noteHonesty}</p>

                      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <div><strong>1. Komposisi:</strong> {sc.dimensions.composition}</div>
                        <div><strong>2. Gerak Karakter:</strong> {sc.dimensions.characterMovement}</div>
                        <div><strong>3. Kamera:</strong> {sc.dimensions.cameraMovement}</div>
                        <div><strong>4. Timing:</strong> {sc.dimensions.timing}</div>
                        <div><strong>5. VFX:</strong> {sc.dimensions.vfx}</div>
                        <div><strong>6. Lighting:</strong> {sc.dimensions.lighting}</div>
                        <div><strong>7. Compositing:</strong> {sc.dimensions.compositing}</div>
                        <div><strong>8. Impact:</strong> {sc.dimensions.impact}</div>
                        <div><strong>9. Transisi:</strong> {sc.dimensions.transition}</div>
                        <div><strong>10. Emosi:</strong> {sc.dimensions.emotionalDelivery}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SECTION 09: JAVASCRIPT TECHNICAL IMPLEMENTATION */}
            {activeSection === 9 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
                  <h3 className="font-display text-lg font-extrabold text-[#0F172A]">
                    09. Implementasi Teknis JavaScript (Evaluasi 9 Teknologi &amp; Arsitektur)
                  </h3>
                  <EvidenceLabel tag="HYPOTHESIS" />
                </div>

                <div className="overflow-x-auto rounded-xl border border-[#CBD5E1]">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#CBD5E1] bg-[#E6EDF6] text-[#0F172A]">
                      <tr>
                        <th className="px-3 py-2 font-bold">Teknologi</th>
                        <th className="px-3 py-2 font-bold">Kelebihan</th>
                        <th className="px-3 py-2 font-bold">Keterbatasan</th>
                        <th className="px-3 py-2 font-bold">Keputusan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0] text-[#334155]">
                      {JS_TECH_EVAL_9.map((row) => (
                        <tr key={row.tech}>
                          <td className="px-3 py-2 font-bold text-[#0F172A]">
                            <div>{row.tech}</div>
                            <div className="text-[10px] font-normal text-[#64748B]">{row.role}</div>
                          </td>
                          <td className="px-3 py-2">{row.pros}</td>
                          <td className="px-3 py-2">{row.cons}</td>
                          <td className="px-3 py-2 font-semibold text-[#0F172A]">{row.verdict}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div>
                  <div className="text-xs font-bold text-[#0F172A]">
                    Pseudocode Arsitektur Orkestrasi Combat VFX &amp; 2D Camera
                  </div>
                  <pre className="mt-1.5 overflow-x-auto rounded-xl bg-[#0B1120] p-4 font-mono-num text-[11px] leading-relaxed text-[#E2E8F0]">
                    {JS_ARCHITECTURE_PSEUDOCODE}
                  </pre>
                </div>
              </div>
            )}

            {/* SECTION 10: ORIGINAL ASSET SPECIFICATIONS */}
            {activeSection === 10 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
                  <h3 className="font-display text-lg font-extrabold text-[#0F172A]">
                    10. Spesifikasi Pustaka Aset Animasi &amp; VFX Original
                  </h3>
                  <EvidenceLabel tag="TECHNICAL INTERPRETATION" />
                </div>

                <div className="overflow-x-auto rounded-xl border border-[#CBD5E1]">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#CBD5E1] bg-[#E6EDF6] text-[#0F172A]">
                      <tr>
                        <th className="px-3 py-2 font-bold">Kategori &amp; Aset</th>
                        <th className="px-3 py-2 font-bold">Canvas / FPS</th>
                        <th className="px-3 py-2 font-bold">Pivot &amp; Layer</th>
                        <th className="px-3 py-2 font-bold">Loop &amp; Naming</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0] text-[#334155]">
                      {ORIGINAL_ASSET_SPECS.map((sp) => (
                        <tr key={sp.assetName}>
                          <td className="px-3 py-2">
                            <div className="font-bold text-[#0F172A]">{sp.category}</div>
                            <div className="text-[11px] text-[#475569]">{sp.assetName}</div>
                          </td>
                          <td className="px-3 py-2 font-mono-num text-[11px]">
                            <div>{sp.canvasSize}</div>
                            <div className="text-[#0284C7]">{sp.framesFps}</div>
                            <div className="text-[#64748B]">{sp.duration}</div>
                          </td>
                          <td className="px-3 py-2 text-[11px]">
                            <div><strong>Pivot:</strong> {sp.pivotAnchor}</div>
                            <div><strong>Format:</strong> {sp.layersFormat}</div>
                          </td>
                          <td className="px-3 py-2 text-[11px]">
                            <div>{sp.loopMode}</div>
                            <div className="mt-0.5 font-mono-num text-[#DC2626]">{sp.naming}</div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* SECTION 11: ORIGINAL ART DIRECTION */}
            {activeSection === 11 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
                  <h3 className="font-display text-lg font-extrabold text-[#0F172A]">
                    11. Original Art Direction — &ldquo;Cinematic Elemental Action Anime&rdquo;
                  </h3>
                  <EvidenceLabel tag="HYPOTHESIS" />
                </div>

                <div className="rounded-xl border-2 border-[#141D2F] bg-[#141D2F] p-4 text-xs text-[#E2E8F0]">
                  <div className="font-display text-base font-extrabold text-[#FACC15]">
                    100% Identitas Original Legenda Shinobi — Nol Elemen Hak Cipta Pihak Ketiga
                  </div>
                  <p className="mt-1.5 leading-relaxed">
                    Seluruh karakter, ikat kepala logam desa, segel chakra 5 elemen, dan kuas jurus
                    dirancang original untuk <strong>Legenda Shinobi</strong>. Inspirasi dari ufotable
                    diambil murni pada <em>prinsip teknisnya</em>: disiplin kontras gelap-terang,
                    susunan 5-layer VFX kuas tinta, pencahayaan rim-light elemen, dan kamera 2D sinematik.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
                  <div className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-3.5">
                    <div className="font-bold text-[#0F172A]">Palet Kunci Identitas</div>
                    <div className="mt-2 space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="h-4 w-4 rounded bg-[#0B1120]" />
                        <span className="font-mono-num font-bold">#0B1120</span> — Midnight Ink Navy (Kanvas &amp; Outline)
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="h-4 w-4 rounded bg-[#DC2626]" />
                        <span className="font-mono-num font-bold">#DC2626</span> — Crimson Shinobi Seal (Aksi &amp; Obi)
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="h-4 w-4 rounded bg-[#FACC15]" />
                        <span className="font-mono-num font-bold">#FACC15</span> — Gold Crest (Peringkat &amp; Kritis)
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="h-4 w-4 rounded bg-[#10B981]" />
                        <span className="font-mono-num font-bold">#10B981 / #5EEAD4</span> — Chakra Rim Accent
                      </div>
                    </div>
                  </div>
                  <div className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-3.5">
                    <div className="font-bold text-[#0F172A]">Aturan Keterbacaan &amp; Story Readiness</div>
                    <ul className="mt-2 space-y-1 text-[#475569]">
                      <li>· Kontras siluet Pria (bahu V-taper, kunai) vs Kunoichi (kuncir tinggi, rok belah samping, belati ganda).</li>
                      <li>· Potret Bust-Up 1:1 mendukung 7 mood ekspresi visual novel siap pakai untuk sistem Story.</li>
                      <li>· Setiap gambar HD memiliki fallback otomatis ke Rig Vektor SVG agar tidak pernah rusak.</li>
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {/* SECTION 12: PRODUCTION WORKFLOW */}
            {activeSection === 12 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
                  <h3 className="font-display text-lg font-extrabold text-[#0F172A]">
                    12. Alur Produksi End-to-End Game 2D Anime (6 Fase)
                  </h3>
                  <EvidenceLabel tag="TECHNICAL INTERPRETATION" />
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {PRODUCTION_WORKFLOW_6.map((w) => (
                    <div
                      key={w.phase}
                      className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-3.5 text-xs"
                    >
                      <div className="font-display text-sm font-bold text-[#0F172A]">{w.phase}</div>
                      <p className="mt-1 leading-relaxed text-[#475569]">{w.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SECTION 13: LIVE INTERACTIVE REFERENCE GALLERY & 5-LAYER VFX / CAMERA TESTER */}
            {activeSection === 13 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
                  <div>
                    <h3 className="font-display text-lg font-extrabold text-[#0F172A]">
                      13. Galeri Referensi Studio Anime HD &amp; Penguji Kamera + 5-Layer VFX
                    </h3>
                    <p className="text-xs text-[#475569]">
                      Bandingkan langsung aset Studio Anime HD vs Rig Vektor 24/60fps serta uji
                      Cut-In 16:9, Zoom Kamera 2D, dan 5-Layer Elemental Brush VFX.
                    </p>
                  </div>
                  <SakugaButton
                    variant="primary"
                    size="sm"
                    sparkOnClick
                    sparkTheme={testElement}
                    onClick={triggerLiveShowcase}
                  >
                    <Play className="h-3.5 w-3.5" />
                    Uji Cut-In 16:9 + Kamera + VFX
                  </SakugaButton>
                </div>

                {/* Controls Strip */}
                <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-3 text-xs">
                  <div className="flex items-center gap-1">
                    <span className="font-bold text-[#475569]">Postur:</span>
                    {(['pria', 'wanita'] as const).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => {
                          soundFx.playClick();
                          setTestGender(g);
                        }}
                        className={`rounded px-2.5 py-1 font-bold cursor-pointer ${
                          testGender === g
                            ? 'bg-[#141D2F] text-white'
                            : 'bg-white border border-[#CBD5E1] text-[#334155]'
                        }`}
                      >
                        {g === 'pria' ? 'Shinobi Pria' : 'Kunoichi Wanita'}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-1">
                    <span className="font-bold text-[#475569]">Elemen &amp; Kuas VFX:</span>
                    {(['angin', 'api', 'petir', 'air', 'tanah'] as ElementType[]).map((el) => (
                      <button
                        key={el}
                        type="button"
                        onClick={() => {
                          soundFx.playJutsu(el);
                          setTestElement(el);
                          setTestVfxCategory(el);
                          setVfxTriggerKey((k) => k + 1);
                        }}
                        className={`rounded px-2 py-1 text-[11px] font-bold cursor-pointer ${
                          testElement === el
                            ? 'bg-[#DC2626] text-white'
                            : 'bg-white border border-[#CBD5E1] text-[#334155]'
                        }`}
                      >
                        {ELEMENT_INFO[el].name}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.playSlash();
                        setTestVfxCategory('slash');
                        setVfxTriggerKey((k) => k + 1);
                      }}
                      className="rounded border border-[#CBD5E1] bg-white px-2 py-1 text-[11px] font-bold text-[#0F172A] hover:bg-[#E6EDF6] cursor-pointer"
                    >
                      Tebasan Tinta
                    </button>
                  </div>
                </div>

                {/* Live Interactive 2D Camera & Cut-In Stage */}
                <div className="relative overflow-hidden rounded-2xl border-2 border-[#0F172A] bg-[#0B1120] p-5 text-[#F4F7FB]">
                  <JutsuCutInOverlay cutIn={liveCutIn} />

                  <div
                    className="relative transition-transform duration-300 ease-out"
                    style={{
                      transform: camZoomActive
                        ? 'scale(1.06) translate3d(1.5%, -1%, 0)'
                        : 'scale(1) translate3d(0, 0, 0)',
                    }}
                  >
                    {/* Atmospheric Elemental Vignette */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-5 transition-opacity duration-200"
                      style={{
                        opacity: camZoomActive ? 0.85 : 0.25,
                        background: `radial-gradient(circle at 30% 45%, ${ELEMENT_HD_GRADE[testElement].scrimFrom} 0%, transparent 65%)`,
                      }}
                    />

                    <div className="relative z-10 grid grid-cols-1 items-center gap-5 md:grid-cols-3">
                      {/* 1. Studio Anime HD Full-Body */}
                      <div className="flex flex-col items-center">
                        <div className="relative">
                          {vfxTriggerKey > 0 && (
                            <VfxBurst category={testVfxCategory} eventKey={vfxTriggerKey} />
                          )}
                          <ShinobiSprite
                            appearance={testAppearance}
                            element={testElement}
                            animState={camZoomActive ? 'cast' : 'idle'}
                            size={220}
                          />
                        </div>
                        <div className="mt-2 text-center text-xs font-bold text-[#FACC15]">
                          Studio Anime HD (Full-Body 3:4)
                        </div>
                      </div>

                      {/* 2. Studio Anime HD Bust-Up & 16:9 Cut-In Preview */}
                      <div className="flex flex-col items-center gap-3">
                        <div className="overflow-hidden rounded-xl border-2 border-[#334155]">
                          <ShinobiBustPortrait
                            appearance={testAppearance}
                            element={testElement}
                            expression={camZoomActive ? 'fokus' : 'serius'}
                            size={136}
                          />
                        </div>
                        <div className="w-full overflow-hidden rounded-lg border border-[#334155]">
                          <img
                            src={ANIME_HD_ASSETS[testGender].cutin}
                            alt={`Cut-In 16:9 ${ANIME_HD_ASSETS[testGender].label}`}
                            referrerPolicy="no-referrer"
                            className="h-20 w-full object-cover"
                          />
                        </div>
                        <div className="text-center text-[11px] text-[#94A3B8]">
                          Bust-Up 1:1 (7 Mood) · Cut-In 16:9
                        </div>
                      </div>

                      {/* 3. Side-by-Side Dual-Rate SVG Vector Rig Fallback */}
                      <div className="flex flex-col items-center">
                        <ShinobiSprite
                          appearance={testAppearance}
                          element={testElement}
                          animState={camZoomActive ? 'attack' : 'idle'}
                          forceRig
                          size={220}
                        />
                        <div className="mt-2 text-center text-xs font-bold text-[#7DD3FC]">
                          Rig Vektor 24/60fps (Fallback &amp; Custom)
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="relative z-10 mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#1E293B] pt-3 text-[11px] text-[#94A3B8]">
                    <span className="inline-flex items-center gap-1.5">
                      <Camera className="h-3.5 w-3.5 text-[#FACC15]" />
                      Kamera 2D: {camZoomActive ? 'Zoom Fokus 1.06x Aktif' : 'Siaga (1.00x)'}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Layers className="h-3.5 w-3.5 text-[#38BDF8]" />
                      5-Layer Elemental Brush VFX · <Sparkles className="h-3 w-3 text-[#FACC15]" />{' '}
                      {ANIME_HD_ASSETS[testGender].silhouetteNote}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* SECTION 14: SOURCES & BIBLIOGRAPHY */}
            {activeSection === 14 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
                  <h3 className="font-display text-lg font-extrabold text-[#0F172A]">
                    14. Sumber Referensi &amp; Bibliografi Terverifikasi
                  </h3>
                  <EvidenceLabel tag="VERIFIED FACT" />
                </div>

                <div className="space-y-2.5">
                  {RESEARCH_SOURCES.map((src) => (
                    <div
                      key={src.title}
                      className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-3.5 text-xs"
                    >
                      <div className="font-display text-sm font-bold text-[#0F172A]">
                        {src.title}
                      </div>
                      <div className="mt-0.5 text-[11px] font-semibold text-[#0284C7]">
                        {src.publisher}
                        {src.url.startsWith('http') && (
                          <span className="ml-2 font-mono-num text-[#64748B]">{src.url}</span>
                        )}
                      </div>
                      <p className="mt-1.5 text-[#334155]">{src.evidenceUsed}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
