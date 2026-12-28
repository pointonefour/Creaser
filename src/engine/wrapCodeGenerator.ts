import QRCode from 'qrcode';
import JsBarcode from 'jsbarcode';
import { WrapCodeMeta } from '../types/dieline';
import { buildSvgPaintDefXml } from './wrapFillEngine';

export interface GeneratedCodeSvgResult {
  dataUrl: string;
  aspect: number;
  effectivePayload: string;
  warning?: string;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildQrSvg(meta: WrapCodeMeta): GeneratedCodeSvgResult {
  const payload = meta.payload.trim() || 'https://formacad.app';
  const qr = QRCode.create(payload, { errorCorrectionLevel: 'M' });
  const size = qr.modules.size;
  const margin = 2;
  const total = size + margin * 2;
  const fg = meta.fgColor || '#0F172A';
  const bg = meta.bgColor;

  let pathD = '';
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (qr.modules.get(r, c)) {
        pathD += `M${c + margin},${r + margin}h1v1h-1z`;
      }
    }
  }

  const fgBuilt = buildSvgPaintDefXml('qr-fg-fill', meta.fgFill, fg, {
    x: 0,
    y: 0,
    w: total,
    h: total,
  });
  const bgTransparent = !bg || bg === 'transparent';
  const bgBuilt = !bgTransparent
    ? buildSvgPaintDefXml('qr-bg-fill', meta.bgFill, bg, {
        x: 0,
        y: 0,
        w: total,
        h: total,
      })
    : null;

  const defsList: string[] = [];
  if (fgBuilt.defXml) defsList.push(fgBuilt.defXml);
  if (bgBuilt?.defXml) defsList.push(bgBuilt.defXml);
  const defsBlock = defsList.length > 0 ? `<defs>${defsList.join('')}</defs>` : '';

  const bgRect = bgBuilt
    ? `<rect x="0" y="0" width="${total}" height="${total}" fill="${bgBuilt.paintAttr}" />`
    : '';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="240" height="240" shape-rendering="crispEdges">${defsBlock}${bgRect}<path d="${pathD}" fill="${fgBuilt.paintAttr}" /></svg>`;

  return {
    dataUrl: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,
    aspect: 1,
    effectivePayload: payload,
  };
}

function normalizeBarcodePayload(
  raw: string,
  format: WrapCodeMeta['format']
): { value: string; format: NonNullable<WrapCodeMeta['format']>; warning?: string } {
  const fmt = format ?? 'CODE128';
  const trimmed = raw.trim() || 'FORMACAD-01';
  if (fmt === 'EAN13') {
    const digits = trimmed.replace(/\D/g, '');
    if (digits.length === 12 || digits.length === 13) {
      return { value: digits, format: 'EAN13' };
    }
    const padded = (digits || '890123456789').padEnd(12, '0').slice(0, 12);
    return {
      value: padded,
      format: 'EAN13',
      warning: 'EAN-13 expects 12–13 digits; padded numeric sequence.',
    };
  }
  if (fmt === 'UPC') {
    const digits = trimmed.replace(/\D/g, '');
    if (digits.length === 11 || digits.length === 12) {
      return { value: digits, format: 'UPC' };
    }
    const padded = (digits || '01234567890').padEnd(11, '0').slice(0, 11);
    return {
      value: padded,
      format: 'UPC',
      warning: 'UPC expects 11–12 digits; padded numeric sequence.',
    };
  }
  if (fmt === 'CODE39') {
    const cleaned = trimmed.toUpperCase().replace(/[^0-9A-Z\- .$/+%]/g, '');
    return {
      value: cleaned || 'FORMACAD',
      format: 'CODE39',
    };
  }
  return { value: trimmed, format: 'CODE128' };
}

function buildBarcodeSvg(meta: WrapCodeMeta): GeneratedCodeSvgResult {
  const { value, format, warning } = normalizeBarcodePayload(meta.payload, meta.format);
  const svgEl = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svgEl.setAttribute('xmlns', 'http://www.w3.org/2000/svg');

  const fg = meta.fgColor || '#0F172A';
  const bg = meta.bgColor && meta.bgColor !== 'transparent' ? meta.bgColor : '#FFFFFF';

  try {
    JsBarcode(svgEl, value, {
      format,
      lineColor: fg,
      background: bg,
      width: 2,
      height: 64,
      margin: 8,
      displayValue: true,
      font: 'JetBrains Mono, monospace',
      fontSize: 13,
      fontOptions: '600',
      textMargin: 4,
    });
  } catch {
    JsBarcode(svgEl, value || 'FORMACAD-01', {
      format: 'CODE128',
      lineColor: fg,
      background: bg,
      width: 2,
      height: 64,
      margin: 8,
      displayValue: true,
      font: 'JetBrains Mono, monospace',
      fontSize: 13,
    });
  }

  const wAttr = parseFloat(svgEl.getAttribute('width') || '220');
  const hAttr = parseFloat(svgEl.getAttribute('height') || '96');
  const aspect = Math.max(0.5, wAttr / Math.max(1, hAttr));

  if (!svgEl.getAttribute('viewBox')) {
    svgEl.setAttribute('viewBox', `0 0 ${wAttr} ${hAttr}`);
  }

  const fgIsRich = meta.fgFill && meta.fgFill.mode !== 'solid';
  const bgIsRich = bg !== 'transparent' && meta.bgFill && meta.bgFill.mode !== 'solid';
  if (fgIsRich || bgIsRich) {
    const ns = 'http://www.w3.org/2000/svg';
    const parser = new DOMParser();
    const defsEl = document.createElementNS(ns, 'defs');
    const bounds = { x: 0, y: 0, w: wAttr, h: hAttr };
    const fgBuilt = fgIsRich
      ? buildSvgPaintDefXml('bc-fg-fill', meta.fgFill, fg, bounds)
      : null;
    const bgBuilt = bgIsRich
      ? buildSvgPaintDefXml('bc-bg-fill', meta.bgFill, bg, bounds)
      : null;

    if (fgBuilt?.defXml) {
      const node = parser.parseFromString(`<svg xmlns="${ns}">${fgBuilt.defXml}</svg>`, 'image/svg+xml')
        .documentElement.firstChild;
      if (node) defsEl.appendChild(document.importNode(node, true));
    }
    if (bgBuilt?.defXml) {
      const node = parser.parseFromString(`<svg xmlns="${ns}">${bgBuilt.defXml}</svg>`, 'image/svg+xml')
        .documentElement.firstChild;
      if (node) defsEl.appendChild(document.importNode(node, true));
    }
    svgEl.insertBefore(defsEl, svgEl.firstChild);

    if (bgBuilt) {
      const firstRect = svgEl.querySelector('rect');
      if (firstRect) firstRect.setAttribute('fill', bgBuilt.paintAttr);
    }
    if (fgBuilt) {
      const groups = svgEl.querySelectorAll('g');
      groups.forEach((g) => {
        if (g.getAttribute('style')?.includes('fill:') || g.hasAttribute('fill')) {
          g.setAttribute('fill', fgBuilt.paintAttr);
          const st = g.getAttribute('style');
          if (st) {
            g.setAttribute('style', st.replace(/fill\s*:\s*[^;]+/gi, `fill:${fgBuilt.paintAttr}`));
          }
        }
      });
      svgEl.querySelectorAll('rect').forEach((r, idx) => {
        if (idx === 0 && bgIsRich) return;
        const rf = (r.getAttribute('fill') || '').toLowerCase();
        if (rf !== bg.toLowerCase() && rf !== 'none' && !rf.includes('bc-bg-fill')) {
          r.setAttribute('fill', fgBuilt.paintAttr);
        }
      });
    }
  }

  const serialized = new XMLSerializer().serializeToString(svgEl);
  return {
    dataUrl: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(serialized)}`,
    aspect,
    effectivePayload: value,
    warning,
  };
}

export function generateWrapCodeSvg(meta: WrapCodeMeta): GeneratedCodeSvgResult {
  if (meta.kind === 'barcode') {
    return buildBarcodeSvg(meta);
  }
  return buildQrSvg(meta);
}
