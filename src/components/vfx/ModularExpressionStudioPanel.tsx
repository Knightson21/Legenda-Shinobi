import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  Download,
  Pause,
  Play,
  Sparkles,
  CheckCircle2,
  Grid2x2,
} from 'lucide-react';
import { ELEMENT_INFO } from '../../game/catalog';
import { soundFx } from '../../game/sound';
import type { AppearanceConfig, ElementType } from '../../game/types';
import {
  ANIME_EXPRESSION_LIST,
  ModularAnimeFaceSvg,
  composeModularSpriteSheetPng,
  type AnimeExpression,
} from '../sprites/animeFaceSystem';
import { PixiSpriteSheetPreview } from '../pixi/PixiSpriteSheetPreview';
import { AnimatedToggle, SakugaButton, useVfx } from './index';

const HAIR_COLORS = ['#1B2436', '#0F172A', '#7F1D1D', '#1E3A8A', '#D97706', '#E2E8F0'];
const SKIN_COLORS = ['#FBE3D0', '#F3C7A4', '#DDA67C', '#B77B54'];
const HEADBAND_COLORS = ['#DC2626', '#1E3A8A', '#15803D', '#1E293B', '#CA8A04'];
const ELEMENTS: ElementType[] = ['air', 'api', 'petir', 'angin', 'tanah'];
const HAIRSTYLES = [
  { id: 0, label: '01 Runcing' },
  { id: 1, label: '02 Kuncir' },
  { id: 2, label: '03 Poni Liar' },
  { id: 3, label: '04 Panjang' },
];

/**
 * Interactive Modular 7-Expression Anime Rig & 1792x256 Transparent PNG Sprite Sheet Exporter
 * paired with a live PixiJS v8 WebGL Sprite Sheet Player.
 */
export const ModularExpressionStudioPanel: React.FC = () => {
  const uid = useId().replace(/:/g, '');
  const { pushToast } = useVfx();

  const [appearance, setAppearance] = useState<AppearanceConfig>({
    gender: 'pria',
    hairStyle: 0,
    hairColor: '#1B2436',
    skinColor: '#F3C7A4',
    headbandColor: '#DC2626',
  });
  const [element, setElement] = useState<ElementType>('air');
  const [expressionIndex, setExpressionIndex] = useState(0);
  const [autoPlayPixi, setAutoPlayPixi] = useState(true);
  const [pixiFps, setPixiFps] = useState(1.4);
  const [pixiGlow, setPixiGlow] = useState(true);
  const [showAlphaGrid, setShowAlphaGrid] = useState(false);

  const [sheetDataUrl, setSheetDataUrl] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [lastExportSize, setLastExportSize] = useState('1792 × 256 px');

  const exportSvgRefs = useRef<(SVGSVGElement | null)[]>([]);

  const activeItem = ANIME_EXPRESSION_LIST[expressionIndex] ?? ANIME_EXPRESSION_LIST[0];
  const activeExpr: AnimeExpression = activeItem.id;
  const elInfo = ELEMENT_INFO[element];

  // Rebuild the deterministic 1792x256 transparent PNG sprite sheet whenever appearance/element changes
  const rebuildSpriteSheet = useCallback(async () => {
    const result = await composeModularSpriteSheetPng(exportSvgRefs.current);
    if (result) {
      setSheetDataUrl(result.dataUrl);
      setLastExportSize(`${result.width} × ${result.height} px`);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => {
      void rebuildSpriteSheet();
    }, 60);
    return () => window.clearTimeout(t);
  }, [appearance, element, rebuildSpriteSheet]);

  // Keyboard shortcuts 1-7 to switch expressions instantaneously
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      const num = Number(e.key);
      if (num >= 1 && num <= 7) {
        soundFx.playClick();
        setExpressionIndex(num - 1);
        setAutoPlayPixi(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleDownloadPng = async () => {
    setIsExporting(true);
    soundFx.playCoin();
    try {
      const fresh = await composeModularSpriteSheetPng(exportSvgRefs.current);
      const url = fresh?.dataUrl ?? sheetDataUrl;
      if (!url) return;
      setSheetDataUrl(url);
      const a = document.createElement('a');
      a.href = url;
      a.download = `shinobi_7_ekspresi_${appearance.gender}_${element}_1792x256.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      pushToast({
        title: 'Sprite Sheet PNG Diekspor!',
        description: `7-Frame transparan (${lastExportSize}) berhasil diunduh siap pakai di PixiJS.`,
        tone: 'sukses',
      });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="mt-5 space-y-5">
      {/* Top 2-Column Studio Workspace: Live Modular SVG Rig + Live PixiJS WebGL Player */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* LEFT: Live Modular 7-Expression SVG Rig Stage */}
        <div className="flex flex-col justify-between rounded-2xl border-2 border-[#1E293B] bg-[#0F172A] p-5 text-[#F4F7FB] lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#38BDF8]">
                Rig SVG Modular 7-Ekspresi
              </div>
              <h3 className="font-display text-lg font-extrabold text-white">
                {activeItem.keyNum}. {activeItem.label}{' '}
                <span className="text-xs font-semibold text-[#94A3B8]">
                  ({activeItem.studioTag})
                </span>
              </h3>
            </div>
            <div className="text-right text-[11px] font-mono-num text-[#94A3B8]">
              <div>Auto-Blink 3.4s</div>
              <div className="text-[#38BDF8]">Pintasan 1–7</div>
            </div>
          </div>

          {/* 256x256 Interactive Rig Stage */}
          <div
            className="relative my-4 flex aspect-square w-full max-w-[290px] self-center items-center justify-center overflow-hidden rounded-xl border border-[#2A3447]"
            style={{
              background: showAlphaGrid
                ? 'repeating-conic-gradient(#1e293b 0% 25%, #0f172a 0% 50%) 50% / 18px 18px'
                : 'radial-gradient(circle at 50% 42%, #1E293B 0%, #0B1120 100%)',
            }}
          >
            <div className="pointer-events-none absolute left-2.5 top-2.5 font-mono-num text-[10px] font-bold uppercase tracking-wider text-[#38BDF8]">
              {activeItem.studioTag}
            </div>
            {(activeExpr === 'marah' || activeExpr === 'terkejut') && (
              <div className="pointer-events-none absolute right-2.5 top-2.5 font-mono-num text-[10px] font-bold text-[#FCA5A5]">
                Tremor Aktif
              </div>
            )}
            <ModularAnimeFaceSvg
              uid={`studio_live_${uid}`}
              appearance={appearance}
              element={element}
              expression={activeExpr}
              size={248}
            />
          </div>

          {/* Story Dialogue Quote Preview */}
          <div className="rounded-xl border border-[#2A3447] bg-[#141D2F] px-3.5 py-2.5 text-xs text-[#E2E8F0]">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#FACC15]">
              Pratinjau Dialog Cerita · {elInfo.name}
            </div>
            <p className="mt-1 leading-relaxed text-[#CBD5E1]">"{activeItem.sampleQuote}"</p>
          </div>
        </div>

        {/* RIGHT: Expression Controls (1-7), Customization & Live PixiJS WebGL Preview */}
        <div className="flex flex-col justify-between gap-4 lg:col-span-7">
          {/* Expression Selector Grid (Keys 1-7) */}
          <div className="rounded-2xl border border-[#CBD5E1] bg-white p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-2">
              <div>
                <h4 className="font-display text-sm font-extrabold text-[#0F172A]">
                  Pilih Ekspresi Modular (Tekan Tombol 1–7 di Keyboard)
                </h4>
                <p className="text-[11px] text-[#64748B]">
                  Kelopak atas terklip geser, iris gradasi 3-lapis, bayangan dahi, keringat &amp; tremor pupil otomatis.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  setShowAlphaGrid((v) => !v);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-bold text-[#334155] hover:bg-[#E6EDF6] cursor-pointer whitespace-nowrap"
              >
                <Grid2x2 className="h-3.5 w-3.5" />
                {showAlphaGrid ? 'Latar Gelap' : 'Cek Alpha'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {ANIME_EXPRESSION_LIST.map((item, idx) => {
                const active = expressionIndex === idx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      setExpressionIndex(idx);
                      setAutoPlayPixi(false);
                    }}
                    className={`flex items-center justify-between rounded-lg border-2 px-3 py-2 text-left text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'border-[#DC2626] bg-[#141D2F] text-white'
                        : 'border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A] hover:border-[#64748B] hover:bg-[#EFF4FA]'
                    }`}
                  >
                    <span>{item.label}</span>
                    <span
                      className={`font-mono-num text-[11px] ${
                        active ? 'text-[#FACC15]' : 'text-[#64748B]'
                      }`}
                    >
                      {item.keyNum}
                    </span>
                  </button>
                );
              })}

              <SakugaButton
                variant="primary"
                size="sm"
                sparkOnClick
                sparkTheme={element}
                disabled={isExporting}
                onClick={handleDownloadPng}
                className="col-span-2 sm:col-span-1 !px-2.5"
              >
                <Download className="h-3.5 w-3.5 shrink-0" />
                {isExporting ? 'Mengekspor...' : 'Unduh PNG'}
              </SakugaButton>
            </div>

            {/* Compact Appearance Customizer */}
            <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#E2E8F0] pt-3 sm:grid-cols-2">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold text-[#334155]">Postur:</span>
                  {(['pria', 'wanita'] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => {
                        soundFx.playClick();
                        setAppearance((prev) => ({ ...prev, gender: g }));
                      }}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                        appearance.gender === g
                          ? 'bg-[#141D2F] text-[#FACC15]'
                          : 'bg-[#E6EDF6] text-[#334155] hover:bg-[#DCE6F2]'
                      }`}
                    >
                      {g === 'pria' ? 'Shinobi Pria' : 'Kunoichi'}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  {HAIRSTYLES.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => {
                        soundFx.playClick();
                        setAppearance((prev) => ({ ...prev, hairStyle: h.id }));
                      }}
                      className={`rounded px-2 py-1 text-[10px] font-bold cursor-pointer whitespace-nowrap ${
                        appearance.hairStyle === h.id
                          ? 'bg-[#DC2626] text-white'
                          : 'bg-[#F1F5F9] text-[#334155] hover:bg-[#E2E8F0]'
                      }`}
                    >
                      {h.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-bold text-[#64748B]">Rambut:</span>
                  {HAIR_COLORS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => {
                        soundFx.playClick();
                        setAppearance((prev) => ({ ...prev, hairColor: hex }));
                      }}
                      style={{ backgroundColor: hex }}
                      className={`h-5 w-5 rounded-full border-2 cursor-pointer ${
                        appearance.hairColor === hex ? 'border-[#DC2626] scale-110' : 'border-[#334155]'
                      }`}
                      aria-label={`Warna rambut ${hex}`}
                    />
                  ))}
                  <span className="ml-1 text-[10px] font-bold text-[#64748B]">Kulit:</span>
                  {SKIN_COLORS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => {
                        soundFx.playClick();
                        setAppearance((prev) => ({ ...prev, skinColor: hex }));
                      }}
                      style={{ backgroundColor: hex }}
                      className={`h-5 w-5 rounded-full border-2 cursor-pointer ${
                        appearance.skinColor === hex ? 'border-[#DC2626] scale-110' : 'border-[#334155]'
                      }`}
                      aria-label={`Warna kulit ${hex}`}
                    />
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-bold text-[#64748B]">Bandana:</span>
                  {HEADBAND_COLORS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => {
                        soundFx.playClick();
                        setAppearance((prev) => ({ ...prev, headbandColor: hex }));
                      }}
                      style={{ backgroundColor: hex }}
                      className={`h-5 w-5 rounded-full border-2 cursor-pointer ${
                        appearance.headbandColor === hex ? 'border-[#DC2626] scale-110' : 'border-[#334155]'
                      }`}
                      aria-label={`Warna ikat kepala ${hex}`}
                    />
                  ))}
                  <span className="ml-1 text-[10px] font-bold text-[#64748B]">Elemen:</span>
                  {ELEMENTS.map((el) => (
                    <button
                      key={el}
                      type="button"
                      onClick={() => {
                        soundFx.playClick();
                        setElement(el);
                      }}
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold cursor-pointer whitespace-nowrap ${
                        element === el
                          ? 'bg-[#141D2F] text-[#FACC15]'
                          : 'bg-[#E6EDF6] text-[#334155] hover:bg-[#DCE6F2]'
                      }`}
                    >
                      {ELEMENT_INFO[el].name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Live PixiJS v8 WebGL Sprite Sheet Player */}
          <div className="grid grid-cols-1 gap-4 rounded-2xl border-2 border-[#1E293B] bg-[#0F172A] p-4 text-[#F4F7FB] sm:grid-cols-12">
            <div className="sm:col-span-5">
              <div
                className="relative h-[196px] w-full overflow-hidden rounded-xl border border-[#2A3447]"
                style={{
                  background: showAlphaGrid
                    ? 'repeating-conic-gradient(#1e293b 0% 25%, #0f172a 0% 50%) 50% / 16px 16px'
                    : 'radial-gradient(circle at 50% 50%, #172554 0%, #090D16 100%)',
                }}
              >
                <PixiSpriteSheetPreview
                  sheetDataUrl={sheetDataUrl}
                  frameIndex={expressionIndex}
                  autoPlay={autoPlayPixi}
                  fps={pixiFps}
                  element={element}
                  showGlowAura={pixiGlow}
                  onFrameChange={(idx) => setExpressionIndex(idx)}
                />
                <div className="pointer-events-none absolute left-2 top-2 font-mono-num text-[10px] font-bold text-[#38BDF8]">
                  PixiJS v8 WebGL
                </div>
                <div className="pointer-events-none absolute bottom-2 right-2 font-mono-num text-[10px] font-bold text-[#FACC15]">
                  Frame {expressionIndex + 1}/7
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-3 sm:col-span-7">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#38BDF8]">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Pratinjau Langsung Tekstur Sprite Sheet di PixiJS WebGL</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
                  Sprite sheet PNG transparan <span className="font-mono-num text-[#E2E8F0]">{lastExportSize}</span> dipotong otomatis menjadi 7 tekstur <span className="font-mono-num text-[#E2E8F0]">256×256</span> dan dijalankan pada GPU WebGL dengan partikel aura aditif.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <SakugaButton
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    soundFx.playClick();
                    setAutoPlayPixi((v) => !v);
                  }}
                >
                  {autoPlayPixi ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {autoPlayPixi ? 'Jeda Siklus' : 'Putar 7-Frame'}
                </SakugaButton>

                <AnimatedToggle
                  checked={pixiGlow}
                  onChange={(v) => {
                    soundFx.playClick();
                    setPixiGlow(v);
                  }}
                  label="Aura Aditif GPU"
                  activeColor="#0284C7"
                  className="bg-[#141D2F] text-[#F4F7FB]"
                />
              </div>

              <div className="flex items-center gap-3">
                <span className="text-[11px] font-bold text-[#94A3B8] whitespace-nowrap">
                  Kecepatan ({pixiFps.toFixed(1)} FPS)
                </span>
                <input
                  type="range"
                  min={0.5}
                  max={5}
                  step={0.5}
                  value={pixiFps}
                  onChange={(e) => setPixiFps(Number(e.target.value))}
                  className="w-full accent-[#38BDF8] cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom: 7-Frame Transparent PNG Sprite Sheet Strip Inspector */}
      <div className="rounded-2xl border border-[#CBD5E1] bg-white p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-display text-sm font-extrabold text-[#0F172A]">
                Strip Sprite Sheet 7-Frame Transparan ({lastExportSize})
              </h4>
              {sheetDataUrl && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#15803D]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Siap Ekspor PNG
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#64748B]">
              Klik frame mana saja di bawah untuk inspeksi langsung atau unduh PNG transparan 1792×256px untuk dipakai langsung di PixiJS.
            </p>
          </div>
          <SakugaButton
            variant="cedar"
            size="sm"
            sparkOnClick
            sparkTheme={element}
            disabled={isExporting}
            onClick={handleDownloadPng}
          >
            <Download className="h-3.5 w-3.5" />
            Ekspor Sprite Sheet 7-Frame (PNG)
          </SakugaButton>
        </div>

        <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
          {ANIME_EXPRESSION_LIST.map((item, idx) => {
            const active = expressionIndex === idx;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  setExpressionIndex(idx);
                  setAutoPlayPixi(false);
                }}
                className={`flex flex-col items-center rounded-xl border-2 p-1.5 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#DC2626] bg-[#141D2F] text-white'
                    : 'border-[#CBD5E1] bg-[#0F172A]/95 text-[#CBD5E1] hover:border-[#38BDF8]'
                }`}
              >
                <div className="flex h-20 w-full items-center justify-center overflow-hidden rounded-lg bg-[#0B1120]/70">
                  <ModularAnimeFaceSvg
                    uid={`strip_${uid}_${idx}`}
                    appearance={appearance}
                    element={element}
                    expression={item.id}
                    size={80}
                    disableAutoBlink
                  />
                </div>
                <div className="mt-1 text-[10px] font-bold truncate w-full text-center">
                  {item.keyNum}. {item.label}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Hidden Deterministic 256x256 SVG Nodes for Exact 1792x256 Transparent PNG Serialization */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -left-[9999px] -top-[9999px] flex opacity-0"
      >
        {ANIME_EXPRESSION_LIST.map((item, idx) => (
          <ModularAnimeFaceSvg
            key={item.id}
            svgRef={(el) => {
              exportSvgRefs.current[idx] = el;
            }}
            uid={`export_${uid}_${idx}`}
            appearance={appearance}
            element={element}
            expression={item.id}
            size={256}
            disableAutoBlink
          />
        ))}
      </div>
    </div>
  );
};
