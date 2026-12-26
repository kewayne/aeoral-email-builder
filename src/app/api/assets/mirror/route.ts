import { NextRequest, NextResponse } from 'next/server';
import {
  assertSafePublicUrl,
  checkRateLimit,
  getClientIp,
  MAX_IMAGE_BYTES,
  validateImageBuffer,
} from '@/lib/security';
import { storeImageAsset } from '@/lib/storage';
import type { UnlayerDesign } from '@/lib/unlayer-types';

async function mirrorUrl(
  url: string,
  origin: string,
  cache: Map<string, string>
): Promise<string> {
  if (!url || !/^https?:\/\//i.test(url)) return url;
  if (url.startsWith(`${origin}/assets/`) || url.startsWith('https://cdn.editor.aeoral.com/')) {
    return url;
  }
  if (cache.has(url)) return cache.get(url)!;

  try {
    const safeUrl = await assertSafePublicUrl(url);
    const res = await fetch(safeUrl.toString(), {
      signal: AbortSignal.timeout(8000),
      redirect: 'manual',
    });
    if (!res.ok) return url;

    const lenHeader = Number(res.headers.get('content-length') || 0);
    if (lenHeader > MAX_IMAGE_BYTES) return url;

    const buf = Buffer.from(await res.arrayBuffer());
    const validated = validateImageBuffer(buf, res.headers.get('content-type'));
    const stored = await storeImageAsset(buf, validated, origin);
    cache.set(url, stored.url);
    return stored.url;
  } catch {
    return url;
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  if (!checkRateLimit(`mirror:${ip}`, 20, 60_000)) {
    return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
  }

  try {
    const { design } = (await req.json()) as { design: UnlayerDesign };
    if (!design?.body?.rows) {
      return NextResponse.json({ error: 'Invalid design' }, { status: 400 });
    }

    const proto = req.headers.get('x-forwarded-proto') || 'https';
    const host = req.headers.get('host') || 'editor.aeoral.com';
    const origin = `${proto}://${host}`;
    const cache = new Map<string, string>();
    const clone: UnlayerDesign = structuredClone(design);

    if (clone.body.values?.backgroundImage?.url) {
      clone.body.values.backgroundImage.url = await mirrorUrl(
        clone.body.values.backgroundImage.url,
        origin,
        cache
      );
    }

    for (const row of clone.body.rows) {
      if (row.values?.backgroundImage?.url) {
        row.values.backgroundImage.url = await mirrorUrl(
          row.values.backgroundImage.url,
          origin,
          cache
        );
      }
      for (const col of row.columns || []) {
        for (const c of col.contents || []) {
          if (c.values?.src?.url) {
            c.values.src.url = await mirrorUrl(c.values.src.url, origin, cache);
          }
          if (c.values?.video?.thumbnailUrl) {
            c.values.video.thumbnailUrl = await mirrorUrl(
              c.values.video.thumbnailUrl,
              origin,
              cache
            );
          }
        }
      }
    }

    return NextResponse.json({
      design: clone,
      mirroredCount: cache.size,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Mirror failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
