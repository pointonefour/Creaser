import { del, get, put } from '@vercel/blob';

const MAX_PAYLOAD_BYTES = 4_200_000;
const TTL_DAYS = 3;
const TTL_MS = TTL_DAYS * 24 * 60 * 60 * 1000;
const ID_REGEX = /^[a-z0-9]{8,24}$/;
const TOKEN_REGEX = /^[A-Za-z0-9_-]{16,128}$/;

interface StoredHandoffRecord {
  editTokenHash: string;
  fileName: string;
  createdAt: string;
  updatedAt: string;
  expiresAt: number;
  json: string;
}

function getCorsHeaders(req: Request): Headers {
  const headers = new Headers({
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    'Cache-Control': 'no-store',
  });
  const origin = req.headers.get('origin');
  if (!origin) return headers;

  const appUrl = (process.env.APP_URL || '').replace(/\/+$/, '');
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
  const isAllowed =
    origin === 'null' || // Sandboxed Figma plugin iframe
    (appUrl && origin === appUrl) ||
    Boolean(host && (origin === `https://${host}` || origin === `http://${host}`)) ||
    /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin) ||
    /^http:\/\/localhost(:\d+)?$/i.test(origin);

  if (isAllowed) {
    headers.set('Access-Control-Allow-Origin', origin);
    headers.append('Vary', 'Origin');
  }
  return headers;
}

function jsonResponse(req: Request, body: unknown, status = 200): Response {
  const headers = getCorsHeaders(req);
  headers.set('Content-Type', 'application/json; charset=utf-8');
  return new Response(JSON.stringify(body), { status, headers });
}

function randomBase36Id(length = 12): string {
  const alphabet = '0123456789abcdefghijklmnopqrstuvwxyz';
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

function randomEditToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function sha256Hex(value: string): Promise<string> {
  const data = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function sanitizeFileName(name: unknown): string {
  if (typeof name !== 'string') return 'design.creaser.json';
  const cleaned = name
    .trim()
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '-')
    .slice(0, 120);
  if (!cleaned) return 'design.creaser.json';
  return /\.json$/i.test(cleaned) ? cleaned : `${cleaned}.creaser.json`;
}

function isStorageConfigured(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
}

function blobPath(id: string): string {
  return `handoffs/${id}.json`;
}

async function readRecord(id: string): Promise<StoredHandoffRecord | null> {
  const result = await get(blobPath(id), { access: 'private', useCache: false });
  if (!result || !result.stream) return null;
  const text = await new Response(result.stream).text();
  return JSON.parse(text) as StoredHandoffRecord;
}

export async function OPTIONS(req: Request): Promise<Response> {
  return new Response(null, { status: 204, headers: getCorsHeaders(req) });
}

export async function GET(req: Request): Promise<Response> {
  if (!isStorageConfigured()) {
    return jsonResponse(
      req,
      { error: 'Cloud handoff storage is not configured yet. Connect Vercel Blob in Storage settings.' },
      503
    );
  }

  const url = new URL(req.url);
  const id = (url.searchParams.get('id') || '').trim().toLowerCase();
  if (!ID_REGEX.test(id)) {
    return jsonResponse(req, { error: 'Invalid preview ID.' }, 400);
  }

  try {
    const record = await readRecord(id);
    if (!record) {
      return jsonResponse(req, { error: 'Preview link not found or already expired.' }, 404);
    }
    if (Date.now() > record.expiresAt) {
      await del(blobPath(id)).catch(() => {});
      return jsonResponse(req, { error: 'This preview link has expired.' }, 410);
    }

    const headers = getCorsHeaders(req);
    headers.set('Content-Type', 'application/json; charset=utf-8');
    headers.set('X-Creaser-Filename', record.fileName);
    return new Response(record.json, { status: 200, headers });
  } catch {
    return jsonResponse(req, { error: 'Could not load preview from storage.' }, 500);
  }
}

export async function POST(req: Request): Promise<Response> {
  if (!isStorageConfigured()) {
    return jsonResponse(
      req,
      { error: 'Cloud handoff storage is not configured yet. Connect Vercel Blob in Storage settings.' },
      503
    );
  }

  const contentLength = Number(req.headers.get('content-length') || '0');
  if (contentLength > MAX_PAYLOAD_BYTES + 65_536) {
    return jsonResponse(
      req,
      { error: 'Design export is too large (max ~4 MB). Try SVG format or smaller embedded images.' },
      413
    );
  }

  let bodyText = '';
  try {
    bodyText = await req.text();
  } catch {
    return jsonResponse(req, { error: 'Could not read request body.' }, 400);
  }

  if (new TextEncoder().encode(bodyText).byteLength > MAX_PAYLOAD_BYTES + 65_536) {
    return jsonResponse(
      req,
      { error: 'Design export is too large (max ~4 MB). Try SVG format or smaller embedded images.' },
      413
    );
  }

  let body: { json?: unknown; id?: unknown; editToken?: unknown; fileName?: unknown };
  try {
    body = JSON.parse(bodyText) as typeof body;
  } catch {
    return jsonResponse(req, { error: 'Request body must be valid JSON.' }, 400);
  }

  if (typeof body.json !== 'string' || !body.json.trim()) {
    return jsonResponse(req, { error: 'Missing Creaser document payload.' }, 400);
  }
  if (new TextEncoder().encode(body.json).byteLength > MAX_PAYLOAD_BYTES) {
    return jsonResponse(
      req,
      { error: 'Design export is too large (max ~4 MB). Try SVG format or smaller embedded images.' },
      413
    );
  }

  let parsedDoc: Record<string, unknown>;
  try {
    parsedDoc = JSON.parse(body.json) as Record<string, unknown>;
  } catch {
    return jsonResponse(req, { error: 'Exported .creaser.json is not valid JSON.' }, 400);
  }

  const params = parsedDoc.params as Record<string, unknown> | undefined;
  if (
    parsedDoc.format !== 'creaser-document' ||
    !params ||
    typeof params !== 'object' ||
    typeof params.style !== 'string' ||
    typeof params.length !== 'number' ||
    !Number.isFinite(params.length) ||
    typeof params.width !== 'number' ||
    !Number.isFinite(params.width) ||
    typeof params.height !== 'number' ||
    !Number.isFinite(params.height)
  ) {
    return jsonResponse(req, { error: 'Payload is not a valid Creaser document.' }, 400);
  }

  const fileName = sanitizeFileName(body.fileName ?? parsedDoc.fileName);
  const now = new Date();
  const expiresAt = now.getTime() + TTL_MS;

  const requestedId = typeof body.id === 'string' ? body.id.trim().toLowerCase() : '';
  const requestedToken = typeof body.editToken === 'string' ? body.editToken.trim() : '';

  try {
    let targetId = randomBase36Id(12);
    let editToken = randomEditToken();
    let createdAt = now.toISOString();

    if (requestedId && ID_REGEX.test(requestedId) && TOKEN_REGEX.test(requestedToken)) {
      const existing = await readRecord(requestedId).catch(() => null);
      if (existing) {
        const suppliedHash = await sha256Hex(requestedToken);
        if (!constantTimeEqual(suppliedHash, existing.editTokenHash)) {
          return jsonResponse(req, { error: 'Invalid edit token for this preview link.' }, 403);
        }
        targetId = requestedId;
        editToken = requestedToken;
        createdAt = existing.createdAt;
      }
    }

    const record: StoredHandoffRecord = {
      editTokenHash: await sha256Hex(editToken),
      fileName,
      createdAt,
      updatedAt: now.toISOString(),
      expiresAt,
      json: body.json,
    };

    await put(blobPath(targetId), JSON.stringify(record), {
      access: 'private',
      contentType: 'application/json',
      addRandomSuffix: false,
      allowOverwrite: true,
      ttlDays: TTL_DAYS,
    });

    return jsonResponse(req, {
      id: targetId,
      editToken,
      fileName,
      previewPath: `/?import=${targetId}`,
      expiresAt,
      updated: targetId === requestedId,
    });
  } catch {
    return jsonResponse(req, { error: 'Failed to store preview in Vercel Blob.' }, 500);
  }
}
