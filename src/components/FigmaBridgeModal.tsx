import React, { useRef, useState } from 'react';
import { ArrowDownToLine, ArrowUpFromLine, ExternalLink, Link2, Upload, X } from 'lucide-react';
import { buildCreaserDocument, generateRigidBoxDieline } from '../engine/core';
import {
  getBoxStyleDisplayLabel,
  parseProjectJson,
  type ProjectDocument,
} from '../engine/projectFile';
import { getWrapTemplateLayout } from '../engine/wrapUvEngine';
import { BoxParams, WrapTargetId } from '../types/dieline';
import { saveBlobWithLocation } from '../utils/fileLocationManager';

const FIGMA_PLUGIN_URL = 'https://www.figma.com/community/plugin/1720447007933645502';

interface FigmaBridgeModalProps {
  open: boolean;
  onClose: () => void;
  params: BoxParams;
  wrapTarget: WrapTargetId;
  onImportProject: (project: ProjectDocument, warning?: string) => void;
}

function extractHandoffId(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^[a-z0-9]{8,24}$/i.test(trimmed)) {
    return trimmed.toLowerCase();
  }
  try {
    const parsed = new URL(trimmed);
    const id = (parsed.searchParams.get('import') || '').trim().toLowerCase();
    return /^[a-z0-9]{8,24}$/.test(id) ? id : null;
  } catch {
    const match = trimmed.match(/[?&]import=([a-z0-9]{8,24})/i);
    return match ? match[1].toLowerCase() : null;
  }
}

export const FigmaBridgeModal: React.FC<FigmaBridgeModalProps> = ({
  open,
  onClose,
  params,
  wrapTarget,
  onImportProject,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [linkInput, setLinkInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  if (!open) return null;

  const handleExportForFigma = async () => {
    try {
      setStatus(null);
      const dieline = generateRigidBoxDieline(params);
      const layout = getWrapTemplateLayout(params, wrapTarget);
      const safeBase = `${params.style}-${params.length}x${params.width}x${params.height}`.toLowerCase();
      const fileName = `${safeBase}.creaser.json`;
      const doc = buildCreaserDocument({
        source: 'web',
        fileName,
        params,
        wrapTarget,
        layout,
        entities: dieline.entities,
        artwork: [],
      });
      const blob = new Blob([JSON.stringify(doc, null, 2)], {
        type: 'application/json;charset=utf-8',
      });
      await saveBlobWithLocation(blob, fileName);
      setStatus({
        kind: 'ok',
        text: `Downloaded ${fileName}. In Figma, open Creaser → Preview → Import .creaser.json to Canvas.`,
      });
    } catch {
      setStatus({ kind: 'err', text: 'Could not generate Figma dieline file.' });
    }
  };

  const handleImportFromLink = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = extractHandoffId(linkInput);
    if (!id) {
      setStatus({
        kind: 'err',
        text: 'Paste a valid Creaser preview link (?import=...) or preview ID.',
      });
      return;
    }

    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch(`/api/handoff?id=${encodeURIComponent(id)}`, {
        cache: 'no-store',
      });
      if (!res.ok) {
        const payload = (await res.json().catch(() => null)) as { error?: string } | null;
        setStatus({
          kind: 'err',
          text: payload?.error || 'Could not load that Figma preview link.',
        });
        return;
      }
      const text = await res.text();
      const fileName = res.headers.get('X-Creaser-Filename') || 'figma-design.creaser.json';
      const result = parseProjectJson(text, fileName);
      if (!result.ok) {
        setStatus({ kind: 'err', text: result.error });
        return;
      }
      onImportProject(result.project, result.warning);
      setLinkInput('');
      onClose();
    } catch {
      setStatus({ kind: 'err', text: 'Network error while fetching Figma preview.' });
    } finally {
      setBusy(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setStatus(null);
    try {
      const text = await file.text();
      const result = parseProjectJson(text, file.name);
      if (!result.ok) {
        setStatus({ kind: 'err', text: result.error });
        return;
      }
      onImportProject(result.project, result.warning);
      onClose();
    } catch {
      setStatus({ kind: 'err', text: 'Could not read the selected .creaser.json file.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[#0f172a]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="figma-bridge-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[440px] bg-[#f5f7fc] dark:bg-[#151c2e] border border-[#b7c3d9] dark:border-[#33415f] text-[#182139] dark:text-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#d5ddec] dark:border-[#2a3652]">
          <div>
            <h2
              id="figma-bridge-title"
              className="text-sm font-semibold tracking-tight text-[#182139] dark:text-white"
            >
              Figma Bridge
            </h2>
            <p className="text-[11px] text-[#596982] dark:text-[#98a9cb] mt-0.5">
              {getBoxStyleDisplayLabel(params.style)} · {params.length}×{params.width}×{params.height} {params.unit} · {wrapTarget}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Figma Bridge"
            className="p-1 text-[#596982] dark:text-[#98a9cb] hover:text-[#182139] dark:hover:text-white hover:bg-[#e5ecf8] dark:hover:bg-[#232f49] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 flex flex-col gap-4">
          {/* Export section */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#596982] dark:text-[#98a9cb]">
              <ArrowUpFromLine className="w-3.5 h-3.5 text-[#304bb6] dark:text-[#8ea5ff]" />
              Export dieline to Figma
            </div>
            <p className="text-[11px] leading-relaxed text-[#43516a] dark:text-[#bac6de]">
              Downloads your exact box structure as a <code className="font-mono text-[10px]">.creaser.json</code> file. Open Creaser inside Figma, switch to <strong>Preview</strong>, and click <strong>Import .creaser.json to Canvas</strong>.
            </p>
            <button
              type="button"
              onClick={handleExportForFigma}
              className="w-full h-9 inline-flex items-center justify-center gap-2 text-xs font-semibold text-white bg-[#304bb6] hover:bg-[#263b94] border border-[#26397e] cursor-pointer transition-colors"
            >
              <ArrowUpFromLine className="w-3.5 h-3.5" />
              Download .creaser.json for Figma
            </button>
          </div>

          <div className="border-t border-[#d5ddec] dark:border-[#2a3652]" />

          {/* Import section */}
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#596982] dark:text-[#98a9cb]">
              <ArrowDownToLine className="w-3.5 h-3.5 text-[#304bb6] dark:text-[#8ea5ff]" />
              Import design from Figma
            </div>

            <form onSubmit={handleImportFromLink} className="flex gap-1.5">
              <div className="relative flex-1 min-w-0">
                <Link2 className="w-3.5 h-3.5 text-[#7a89a4] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={linkInput}
                  onChange={(e) => setLinkInput(e.target.value)}
                  placeholder="Paste Figma preview link or ID"
                  className="w-full h-8 pl-8 pr-2 text-xs bg-white dark:bg-[#0f1626] border border-[#cbd4e5] dark:border-[#33415f] text-[#182139] dark:text-white placeholder:text-[#8594ac] outline-none focus:border-[#304bb6]"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="h-8 px-3 text-xs font-semibold text-[#182139] dark:text-white bg-[#e3e9f5] dark:bg-[#25314d] hover:bg-[#d3ddf0] dark:hover:bg-[#314063] border border-[#b7c3d9] dark:border-[#3d4d70] cursor-pointer disabled:opacity-50"
              >
                {busy ? 'Loading…' : 'Load'}
              </button>
            </form>

            <button
              type="button"
              disabled={busy}
              onClick={() => fileInputRef.current?.click()}
              className="w-full h-8 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[#222d49] dark:text-[#e5ebf7] bg-transparent hover:bg-[#e5ecf8] dark:hover:bg-[#232f49] border border-[#cbd4e5] dark:border-[#33415f] cursor-pointer disabled:opacity-50"
            >
              <Upload className="w-3.5 h-3.5" />
              Import .creaser.json file
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.creaser.json,application/json"
              onChange={handleFileChange}
              className="hidden"
              aria-hidden="true"
            />
          </div>

          {status && (
            <div
              className={`px-3 py-2 text-[11px] leading-relaxed border-l-2 ${
                status.kind === 'ok'
                  ? 'border-[#16a34a] bg-[#f0fdf4] dark:bg-[#0f291a] text-[#166534] dark:text-[#86efac]'
                  : 'border-[#dc2626] bg-[#fef2f2] dark:bg-[#2d1316] text-[#991b1b] dark:text-[#fca5a5]'
              }`}
            >
              {status.text}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 border-t border-[#d5ddec] dark:border-[#2a3652] bg-[#edf1fa] dark:bg-[#101626] flex items-center justify-between gap-2 text-[11px]">
          <span className="text-[#596982] dark:text-[#98a9cb]">Need the plugin?</span>
          <a
            href={FIGMA_PLUGIN_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-[#304bb6] dark:text-[#8ea5ff] hover:underline"
          >
            Open Creaser on Figma Community
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>
    </div>
  );
};
