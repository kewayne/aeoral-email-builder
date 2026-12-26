import dns from 'node:dns/promises';
import net from 'node:net';

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_IMAGE_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
]);

function isPrivateIPv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true; // link-local / cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  if (a >= 224) return true; // multicast / reserved
  return false;
}

function isPrivateIP(ip: string): boolean {
  const normalized = ip.replace(/^::ffff:/i, '');
  if (net.isIPv4(normalized)) return isPrivateIPv4(normalized);
  if (net.isIPv6(ip)) {
    const low = ip.toLowerCase();
    if (low === '::1' || low === '::') return true;
    if (low.startsWith('fc') || low.startsWith('fd')) return true; // unique local
    if (low.startsWith('fe80:')) return true; // link-local
    return false;
  }
  return true;
}

export async function assertSafePublicUrl(rawUrl: string): Promise<URL> {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Blocked non-HTTP(S) URL');
  }
  if (parsed.username || parsed.password) {
    throw new Error('Blocked URL with embedded credentials');
  }

  const host = parsed.hostname;
  if (net.isIP(host)) {
    if (isPrivateIP(host)) throw new Error('Blocked private IP address');
    return parsed;
  }

  const records = await dns.lookup(host, { all: true });
  if (!records.length) throw new Error('DNS lookup returned no addresses');
  for (const rec of records) {
    if (isPrivateIP(rec.address)) {
      throw new Error('Blocked URL resolving to private/internal network');
    }
  }
  return parsed;
}

export interface ValidatedImage {
  ext: '.png' | '.jpg' | '.webp' | '.gif';
  mime: 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif';
}

/**
 * Validates image buffers strictly by magic bytes (ignores untrusted headers/extensions).
 * SVG is intentionally excluded to prevent stored XSS.
 */
export function validateImageBuffer(
  buf: Buffer,
  declaredMime?: string | null
): ValidatedImage {
  if (buf.length === 0) throw new Error('Empty file');
  if (buf.length > MAX_IMAGE_BYTES) {
    throw new Error(`Image exceeds ${MAX_IMAGE_BYTES / 1024 / 1024} MB limit`);
  }

  if (declaredMime && !ALLOWED_IMAGE_MIMES.has(declaredMime.split(';')[0].trim().toLowerCase())) {
    // Still check magic bytes below; reject explicit SVG/HTML/JS immediately
    if (declaredMime.includes('svg') || declaredMime.includes('html') || declaredMime.includes('javascript')) {
      throw new Error('Unsupported or unsafe media type');
    }
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return { ext: '.png', mime: 'image/png' };
  }

  // JPEG: FF D8 FF
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: '.jpg', mime: 'image/jpeg' };
  }

  // GIF: GIF87a or GIF89a
  if (
    buf.length >= 6 &&
    buf.subarray(0, 4).toString('ascii') === 'GIF8' &&
    (buf[4] === 0x37 || buf[4] === 0x39) &&
    buf[5] === 0x61
  ) {
    return { ext: '.gif', mime: 'image/gif' };
  }

  // WEBP: RIFF....WEBP
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: '.webp', mime: 'image/webp' };
  }

  throw new Error('Invalid image file: magic bytes do not match PNG, JPEG, GIF, or WEBP');
}

const rateStore = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(
  key: string,
  maxRequests = 60,
  windowMs = 60_000
): boolean {
  const now = Date.now();
  const entry = rateStore.get(key);
  if (!entry || now > entry.resetAt) {
    rateStore.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) return false;
  entry.count += 1;
  return true;
}

export function getClientIp(headers: Headers): string {
  return (
    headers.get('cf-connecting-ip') ||
    headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    headers.get('x-real-ip') ||
    'unknown'
  );
}
