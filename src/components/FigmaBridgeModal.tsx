import React, { useRef, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Check,
  Copy,
  ExternalLink,
  Link2,
  Send,
  Upload,
  X,
} from 'lucide-react';
import { buildCreaserDocument, generateRigidBoxDieline } from '../engine/core';
import {
  getBoxStyleDisplayLabel,
  parseProjectJson,
  type ProjectDocument,
} from '../engine/projectFile';
import { exportToSvg } from '../engine/svgExporter';
import { getWrapTemplateLayout } from '../engine/wrapUvEngine';
import { BoxParams, LayerName, WrapTargetId } from '../types/dieline';
import { saveBlobWithLocation } from '../utils/fileLocationManager';

const FIGMA_PLUGIN_URL = 'https://www.figma.com/community/plugin/1720447007933645502';
const COPY_SVG_LAYERS = new Set<LayerName>(['CUT', 'CREASE', 'FOLD', 'V_GROOVE', 'BLEED']);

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

async function copyTextSafe(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    } catch {
      return false;
    }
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
  const [sendingCode, setSendingCode] = useState(false);
  const [bridgeCode, setBridgeCode] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [status, setStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  if (!open) return null;

  const buildPayload = () => {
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
    return { dieline, fileName, doc };
  };

  const handleSendToFigmaCode = async () => {
    setSendingCode(true);
    setStatus(null);
    setCopiedCode(false);
    try {
      const { fileName, doc } = buildPayload();
      const res = await fetch('/api/handoff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          json: JSON.stringify(doc),
          fileName,
        }),
      });
      const data = (await res.json().catch(() => null)) as { id?: string; error?: string } | null;
      if (!res.ok || !data?.id) {
        setStatus({
          kind: 'err',
          text: data?.error || 'Could not generate a Figma bridge code right now. Try downloading .creaser.json below.',
        });
        return;
      }
      setBridgeCode(data.id);
      const copied = await copyTextSafe(data.id);
      if (copied) setCopiedCode(true);
      setStatus({
        kind: 'ok',
        text: copied
          ? 'Bridge code copied! Open Creaser in Figma, paste it into Import from Creaser, and hit Load.'
          : 'Bridge code ready. Copy it and paste into Import from Creaser inside Figma.',
      });
    } catch {
      setStatus({
        kind: 'err',
        text: 'Network error generating bridge code. You can still use Copy SVG or .creaser.json below.',
      });
    } finally {
      setSendingCode(false);
    }
  };

  const handleCopyCode = async () => {
    if (!bridgeCode) return;
    const copied = await copyTextSafe(bridgeCode);
    setCopiedCode(copied);
    setStatus({
      kind: copied ? 'ok' : 'err',
      text: copied ? 'Bridge code copied to clipboard.' : 'Could not copy automatically — select the code manually.',
    });
  };

  const handleCopySvg = async () => {
    try {
      setStatus(null);
      const dieline = generateRigidBoxDieline(params);
      const { content } = exportToSvg(dieline, {
        includedLayers: COPY_SVG_LAYERS,
        unit: params.unit,
        includeTitleBlock: false,
        includeWrapArtwork: false,
      });
      const copied = await copyTextSafe(content);
      setStatus({
        kind: copied ? 'ok' : 'err',
        text: copied
          ? 'SVG copied! Press Ctrl+V / Cmd+V on any Figma page to paste editable vector lines.'
          : 'Clipboard blocked. Use Send to Figma or Download .creaser.json instead.',
      });
    } catch {
      setStatus({ kind: 'err', text: 'Could not generate SVG dieline.' });
    }
  };

  const handleExportForFigma = async () => {
    try {
      setStatus(null);
      const { fileName, doc } = buildPayload();
      const blob = new Blob([JSON.stringify(doc, null, 2)], {
        type: 'application/json;charset=utf-8',
      });
      await saveBlobWithLocation(blob, fileName);
      setStatus({
        kind: 'ok',
        text: `Downloaded ${fileName}. Drag it into Import from Creaser inside the Figma plugin.`,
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
        className="w-full max-w-[450px] bg-[#f5f7fc] dark:bg-[#151c2e] border border-[#b7c3d9] dark:border-[#33415f] text-[#182139] dark:text-white shadow-xl"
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
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#596982] dark:text-[#98a9cb]">
              <ArrowUpFromLine className="w-3.5 h-3.5 text-[#304bb6] dark:text-[#8ea5ff]" />
              Send dieline to Figma
            </div>
            <p className="text-[11px] leading-relaxed text-[#43516a] dark:text-[#bac6de]">
              Generate a short bridge code to paste inside the Creaser plugin on any Figma page—style your wrap artwork, then click <strong>Send to Creaser 3D Preview</strong> to bring it right back.
            </p>

            <button
              type="button"
              disabled={sendingCode}
              onClick={handleSendToFigmaCode}
              className="w-full h-9 inline-flex items-center justify-center gap-2 text-xs font-semibold text-white bg-[#304bb6] hover:bg-[#263b94] border border-[#26397e] cursor-pointer disabled:opacity-60 transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              {sendingCode ? 'Generating bridge code…' : bridgeCode ? 'Generate New Bridge Code' : 'Send to Figma (Get Bridge Code)'}
            </button>

            {bridgeCode && (
              <div className="flex items-center justify-between gap-2 px-3 py-2 bg-white dark:bg-[#0f1626] border border-[#9db0d9] dark:border-[#3e5280]">
                <div className="min-w-0">
                  <div className="text-[9px] font-semibold uppercase tracking-[0.08em] text-[#596982] dark:text-[#98a9cb]">
                    Bridge code (valid 3 days)
                  </div>
                  <div className="font-mono text-sm font-semibold tracking-wider text-[#182139] dark:text-white select-all">
                    {bridgeCode}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="h-8 px-2.5 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#182139] dark:text-white bg-[#e8eef9] dark:bg-[#222f4d] hover:bg-[#d7e1f5] dark:hover:bg-[#2f4068] border border-[#b7c3d9] dark:border-[#3d4d70] cursor-pointer shrink-0"
                >
                  {copiedCode ? <Check className="w-3.5 h-3.5 text-[#15803d]" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedCode ? 'Copied' : 'Copy'}
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={handleCopySvg}
                className="h-8 inline-flex items-center justify-center gap-1.5 text-[11px] font-medium text-[#222d49] dark:text-[#e5ebf7] bg-transparent hover:bg-[#e5ecf8] dark:hover:bg-[#232f49] border border-[#cbd4e5] dark:border-[#33415f] cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy SVG (Paste)
              </button>
              <button
                type="button"
                onClick={handleExportForFigma}
                className="h-8 inline-flex items-center justify-center gap-1.5 text-[11px] font-medium text-[#222d49] dark:text-[#e5ebf7] bg-transparent hover:bg-[#e5ecf8] dark:hover:bg-[#232f49] border border-[#cbd4e5] dark:border-[#33415f] cursor-pointer"
              >
                <ArrowUpFromLine className="w-3.5 h-3.5" />
                Download .json
              </button>
            </div>
          </div>

          <div className="border-t border-[#d5ddec] dark:border-[#2a3652]" />

          {/* Import section */}
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#596982] dark:text-[#98a9cb]">
              <ArrowDownToLine className="w-3.5 h-3.5 text-[#304bb6] dark:text-[#8ea5ff]" />
              Import styled design back from Figma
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
