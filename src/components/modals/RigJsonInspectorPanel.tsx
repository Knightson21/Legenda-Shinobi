import React, { useMemo, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Download,
  GitBranch,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import {
  getPaintedPuppetRigSchema,
  serializePaintedPuppetRigJson,
  validatePaintedPuppetRigJson,
  type PuppetFkBoneDef,
} from '../../game/paintedPuppetSchema';
import type { PuppetAtlasId } from '../../game/puppetAtlasEngine';
import { soundFx } from '../../game/sound';
import type { RigAnimState } from '../sprites/shinobiRigEngine';

interface RigJsonInspectorPanelProps {
  archetype: PuppetAtlasId;
  activePose: RigAnimState;
  onNotify: (title: string, detail: string) => void;
}

type InspectorSubTab = 'bones' | 'slots' | 'json';

function computeBoneDepthMap(bones: PuppetFkBoneDef[]): Map<string, number> {
  const parentMap = new Map<string, string | null>();
  for (const b of bones) parentMap.set(b.name, b.parent);
  const depthMap = new Map<string, number>();

  const getDepth = (name: string, guard = 0): number => {
    if (guard > 16) return 0;
    const cached = depthMap.get(name);
    if (cached !== undefined) return cached;
    const p = parentMap.get(name);
    const d = p ? getDepth(p, guard + 1) + 1 : 0;
    depthMap.set(name, d);
    return d;
  };

  for (const b of bones) getDepth(b.name);
  return depthMap;
}

export const RigJsonInspectorPanel: React.FC<RigJsonInspectorPanelProps> = ({
  archetype,
  activePose,
  onNotify,
}) => {
  const [subTab, setSubTab] = useState<InspectorSubTab>('bones');
  const [copied, setCopied] = useState(false);

  const schema = useMemo(() => getPaintedPuppetRigSchema(archetype), [archetype]);
  const validation = useMemo(() => validatePaintedPuppetRigJson(schema), [schema]);
  const boneDepths = useMemo(() => computeBoneDepthMap(schema.bones), [schema.bones]);
  const jsonText = useMemo(() => serializePaintedPuppetRigJson(schema), [schema]);

  const handleCopyJson = async () => {
    soundFx.playClick();
    try {
      await navigator.clipboard.writeText(jsonText);
      setCopied(true);
      onNotify(
        'Skema JSON Disalin',
        `${schema.bones.length} tulang FK & ${schema.slots.length} slot 3/4 siap ditempel.`
      );
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify('Gagal Menyalin', 'Gunakan tombol Unduh .json untuk menyimpan berkas skema.');
    }
  };

  const handleDownloadJson = () => {
    soundFx.playClick();
    const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ninja_pemburu_puppet34_${archetype}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onNotify('Skema JSON Diunduh', `Berkas puppet34_${archetype}.json tersimpan.`);
  };

  const p34 = schema.perspective34;

  return (
    <div className="space-y-3">
      {/* Header Summary + Ragdoll 2D Semi-3D Schema Status */}
      <div className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-[10px] font-semibold text-[#64748B]">
              Ragdoll 2D Rigid FK · Semi-3D Anime · {schema.skeleton.headToBodyRatio} Kepala Tegak
            </div>
            <div className="font-display text-xs font-extrabold text-[#0F172A]">
              {archetype === 'female_kunoichi'
                ? 'Kunoichi Wanita (Atletis Feminim · 30 FPS)'
                : archetype === 'male_shinobi'
                ? 'Shinobi Pria (Atletis Langsing · 30 FPS)'
                : archetype}
            </div>
          </div>
          <span
            className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-bold whitespace-nowrap shrink-0 ${
              validation.valid
                ? 'border-[#16A34A]/40 bg-[#DCFCE7] text-[#15803D]'
                : 'border-[#DC2626]/40 bg-[#FEE2E2] text-[#B91C1C]'
            }`}
          >
            <ShieldCheck className="h-3 w-3" />
            {validation.valid ? 'Valid' : `${validation.issues.length} Isu`}
          </span>
        </div>

        {/* 4 Key Ragdoll & Schema Metrics */}
        <div className="mt-2 grid grid-cols-4 gap-1.5 text-center">
          <div className="rounded border border-[#E2E8F0] bg-white px-1.5 py-1">
            <div className="text-[9px] font-semibold text-[#64748B]">Tulang FK</div>
            <div className="font-mono-num text-xs font-extrabold text-[#0F172A]">{validation.boneCount}</div>
          </div>
          <div className="rounded border border-[#E2E8F0] bg-white px-1.5 py-1">
            <div className="text-[9px] font-semibold text-[#64748B]">Slot Z</div>
            <div className="font-mono-num text-xs font-extrabold text-[#0F172A]">{validation.slotCount}</div>
          </div>
          <div className="rounded border border-[#E2E8F0] bg-white px-1.5 py-1">
            <div className="text-[9px] font-semibold text-[#64748B]">Proporsi</div>
            <div className="font-mono-num text-xs font-extrabold text-[#0F172A]">{schema.skeleton.headToBodyRatio}H</div>
          </div>
          <div className="rounded border border-[#E2E8F0] bg-white px-1.5 py-1">
            <div className="text-[9px] font-semibold text-[#64748B]">Laju Halus</div>
            <div className="font-mono-num text-xs font-extrabold text-[#0284C7]">{schema.skeleton.fps} FPS</div>
          </div>
        </div>

        {/* Upright Ragdoll & Anti-Stretch Calibration Bar */}
        <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 border-t border-[#E2E8F0] pt-2 text-[10px] text-[#334155]">
          <div className="flex justify-between">
            <span className="text-[#64748B]">Batas Punggung</span>
            <span className="font-mono-num font-bold">
              {schema.ragdoll.jointLimits.spineStandMinDeg}° .. +{schema.ragdoll.jointLimits.spineStandMaxDeg}°
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#64748B]">Toleransi Melar</span>
            <span className="font-mono-num font-bold">
              ±{(schema.ragdoll.jointLimits.maxScaleDeviation * 100).toFixed(1)}%
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#64748B]">Bahu / Pinggul</span>
            <span className="font-mono-num font-bold">
              {schema.ragdoll.silhouette.shoulderHalfWidth} / {schema.ragdoll.silhouette.hipHalfWidth}px
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#64748B]">Depth Jauh / Dekat</span>
            <span className="font-mono-num font-bold">
              {p34.farSideDepthScale}x / {p34.nearSideDepthScale}x
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#64748B]">Skew Punggung</span>
            <span className="font-mono-num font-bold">0° (Tegak)</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#64748B]">Pose Aktif</span>
            <span className="font-bold text-[#0284C7]">{activePose}</span>
          </div>
        </div>
      </div>

      {/* Sub-Navigation + Copy / Download Actions */}
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex rounded-md border border-[#CBD5E1] bg-[#E6EDF6] p-0.5">
          {(
            [
              { id: 'bones', label: 'Tulang FK', icon: GitBranch },
              { id: 'slots', label: 'Slot Z', icon: Layers },
              { id: 'json', label: 'JSON', icon: Code2 },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  setSubTab(tab.id);
                }}
                className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[10px] font-bold transition-colors cursor-pointer ${
                  subTab === tab.id
                    ? 'bg-[#090D16] text-[#FACC15]'
                    : 'text-[#475569] hover:text-[#090D16]'
                }`}
              >
                <Icon className="h-3 w-3" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleCopyJson}
            className="inline-flex items-center gap-1 rounded-md border border-[#CBD5E1] bg-white px-2 py-1 text-[10px] font-bold text-[#0F172A] transition-colors hover:border-[#090D16] cursor-pointer"
          >
            {copied ? <Check className="h-3 w-3 text-[#16A34A]" /> : <Copy className="h-3 w-3" />}
            {copied ? 'Disalin' : 'Salin'}
          </button>
          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-1 rounded-md border border-[#090D16] bg-[#090D16] px-2 py-1 text-[10px] font-bold text-[#FACC15] transition-colors hover:bg-[#1E293B] cursor-pointer"
          >
            <Download className="h-3 w-3" />
            .json
          </button>
        </div>
      </div>

      {/* Sub-View 1: FK Bone Hierarchy Tree */}
      {subTab === 'bones' && (
        <div className="space-y-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2">
          {schema.bones.map((bone) => {
            const depth = boneDepths.get(bone.name) ?? 0;
            const sideBadge =
              bone.depthSide === 'far'
                ? 'bg-[#E2E8F0] text-[#475569]'
                : bone.depthSide === 'near'
                ? 'bg-[#DBEAFE] text-[#1D4ED8]'
                : 'bg-[#FEF3C7] text-[#92400E]';
            return (
              <div
                key={bone.name}
                className="flex items-center justify-between gap-2 rounded bg-white px-2 py-1 text-[10px] border border-[#E2E8F0]/70"
                style={{ marginLeft: `${Math.min(depth * 8, 32)}px` }}
              >
                <div className="min-w-0 truncate font-mono font-bold text-[#0F172A]">
                  {depth > 0 ? '└ ' : ''}
                  {bone.name}
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <span className="font-mono text-[9px] text-[#64748B]">
                    L:{bone.length} · {bone.perspectiveScale}x
                  </span>
                  <span className={`rounded px-1 py-0.5 text-[9px] font-bold ${sideBadge}`}>
                    {bone.depthSide === 'far'
                      ? 'Jauh'
                      : bone.depthSide === 'near'
                      ? 'Dekat'
                      : 'Poros'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Sub-View 2: Back-to-Front 3/4 DrawOrder & Modular Slot Bindings */}
      {subTab === 'slots' && (
        <div className="space-y-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2">
          {schema.slots.map((slot) => (
            <div
              key={slot.name}
              className="flex items-center justify-between gap-2 rounded border border-[#E2E8F0]/80 bg-white px-2 py-1 text-[10px]"
            >
              <div className="min-w-0">
                <div className="truncate font-mono font-bold text-[#0F172A]">
                  Z{slot.drawOrder.toString().padStart(2, '0')} · {slot.name}
                </div>
                <div className="text-[9px] text-[#64748B]">
                  bone: <span className="font-mono text-[#334155]">{slot.bone}</span> · terang{' '}
                  {Math.round(slot.brightness * 100)}%
                </div>
              </div>
              {slot.modularSlotId && (
                <span className="shrink-0 rounded border border-[#CBD5E1] bg-[#F1F5F9] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#0F172A]">
                  {slot.modularSlotId}
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Sub-View 3: Full Formatted Spine 4.2 Hybrid JSON */}
      {subTab === 'json' && (
        <pre className="max-h-[280px] overflow-auto rounded-lg border border-[#1E293B] bg-[#0B1120] p-2.5 font-mono text-[10px] leading-relaxed text-[#E2E8F0]">
          {jsonText}
        </pre>
      )}
    </div>
  );
};
