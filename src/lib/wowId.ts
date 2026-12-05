import QRCode from 'qrcode';

const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

/**
 * Generates a consistent, readable WOW ID (e.g. "WOW-7K4M9P") from a stable user seed
 * (Supabase user UUID or verified email). Avoids ambiguous characters (0, O, 1, I).
 */
export function generateWowId(seed: string): string {
  const clean = seed.trim().toLowerCase() || 'student-wow-member';
  let h1 = 2166136261;
  let h2 = 374761393;
  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 16777619);
    h2 = Math.imul(h2 ^ ch, 668265263);
  }
  const combined = [
    Math.abs(h1),
    Math.abs(h2),
    Math.abs(h1 ^ (h2 >>> 3)),
    Math.abs((h1 >>> 5) + h2),
    Math.abs(Math.imul(h1 ^ 0x9e3779b9, 2246822519)),
    Math.abs(Math.imul(h2 ^ 0x85ebca6b, 3266489917)),
  ];
  const code = combined.map((val) => ALPHABET[val % ALPHABET.length]).join('');
  return `WOW-${code}`;
}

export function normalizeWowId(input: string): string {
  const trimmed = input.trim().toUpperCase().replace(/\s+/g, '');
  if (!trimmed) return '';
  if (trimmed.startsWith('WOW-')) return trimmed;
  if (trimmed.startsWith('WOW') && trimmed.length >= 9) {
    return `WOW-${trimmed.slice(3)}`;
  }
  return trimmed;
}

export function isValidWowIdFormat(wowId: string): boolean {
  return /^WOW-[A-Z0-9]{6,10}$/.test(normalizeWowId(wowId));
}

export interface WowIdQrPayload {
  wowId: string;
  studentName?: string;
  institution?: string;
  countryCode?: string;
  version: 'SWD1' | 'RAW';
}

function sanitizePipeField(value: string | null | undefined, maxLen = 48): string {
  return (value ?? '')
    .replace(/[|\r\n]+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

/**
 * Compact pipe-delimited QR payload so phone screens scan instantly in-store:
 * SWD1|WOW-7K4M9P|Chloe M.|University of Queensland|AU
 */
export function encodeWowIdQrPayload(input: {
  wowId: string;
  studentName?: string;
  institution?: string | null;
  countryCode?: string;
}): string {
  const wowId = normalizeWowId(input.wowId);
  const name = sanitizePipeField(input.studentName || 'Verified Student', 40);
  const inst = sanitizePipeField(input.institution || 'Verified Education Email', 48);
  const cc = sanitizePipeField((input.countryCode || 'AU').toUpperCase(), 4);
  return `SWD1|${wowId}|${name}|${inst}|${cc}`;
}

/**
 * Parses either a full SWD1 QR payload, a URL containing ?wowId=..., JSON, or a raw WOW-XXXXXX code.
 */
export function parseWowIdQrPayload(raw: string): WowIdQrPayload | null {
  const cleaned = raw.trim();
  if (!cleaned) return null;

  // Format 1: SWD1|WOW-XXXXXX|Name|Institution|CC
  if (cleaned.startsWith('SWD1|')) {
    const parts = cleaned.split('|');
    const wowId = normalizeWowId(parts[1] ?? '');
    if (!isValidWowIdFormat(wowId)) return null;
    return {
      wowId,
      studentName: parts[2]?.trim() || undefined,
      institution: parts[3]?.trim() || undefined,
      countryCode: parts[4]?.trim() || undefined,
      version: 'SWD1',
    };
  }

  // Format 2: URL with ?wowId=WOW-XXXXXX
  try {
    if (/^https?:\/\//i.test(cleaned)) {
      const url = new URL(cleaned);
      const param = url.searchParams.get('wowId') || url.searchParams.get('id') || '';
      const wowId = normalizeWowId(param);
      if (isValidWowIdFormat(wowId)) {
        return {
          wowId,
          studentName: url.searchParams.get('name') || undefined,
          institution: url.searchParams.get('inst') || undefined,
          version: 'RAW',
        };
      }
    }
  } catch {
    // Not a URL
  }

  // Format 3: JSON payload
  if (cleaned.startsWith('{')) {
    try {
      const parsed = JSON.parse(cleaned) as {
        wowId?: string;
        name?: string;
        institution?: string;
        countryCode?: string;
      };
      const wowId = normalizeWowId(parsed.wowId ?? '');
      if (isValidWowIdFormat(wowId)) {
        return {
          wowId,
          studentName: parsed.name,
          institution: parsed.institution,
          countryCode: parsed.countryCode,
          version: 'SWD1',
        };
      }
    } catch {
      // Ignore malformed JSON
    }
  }

  // Format 4: Direct WOW ID text (or embedded inside scanned string)
  const match = cleaned.toUpperCase().match(/WOW-[A-Z0-9]{6,10}/);
  if (match) {
    return {
      wowId: match[0],
      version: 'RAW',
    };
  }

  return null;
}

export async function renderWowIdQrDataUrl(payload: string, width = 320): Promise<string> {
  return QRCode.toDataURL(payload, {
    errorCorrectionLevel: 'M',
    margin: 2,
    width,
    color: {
      dark: '#1D0A2E',
      light: '#FFFFFF',
    },
  });
}
