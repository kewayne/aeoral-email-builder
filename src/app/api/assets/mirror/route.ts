import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { UnlayerDesign } from '@/lib/unlayer-types';

const ASSETS_DIR = path.join(process.cwd(), 'public', 'assets');

function extFromContentType(ct: string | null, url: string): string {
  if (ct?.includes('png')) return '.png';
  if (ct?.includes('jpeg') || ct?.includes('jpg')) return '.jpg';
  if (ct?.includes('webp')) return '.webp';
  if (ct?.includes('gif')) return '.gif';
  if (ct?.includes('svg')) return '.svg';
  const m = url.split('?')[0].match(/\.(png|jpe?g|webp|gif|svg)$/i);
  return m ? `.${m[1].toLowerCase()}` : '.png';
}

async function mirrorUrl(
  url: string,
  origin: string,
  cache: Map<string, string>
): Promise<string> {
  if (!url || !/^https?:\/\//i.test(url)) return url;
  if (url.startsWith(`${origin}/assets/`)) return url;
  if (cache.has(url)) return cache.get(url)!;

  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return url;
    const buf = Buffer.from(await res.arrayBuffer());
    const hash = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 16);
    const ext = extFromContentType(res.headers.get('content-type'), url);
    const filename = `${hash}${ext}`;
    await fs.mkdir(ASSETS_DIR, { recursive: true });
    await fs.writeFile(path.join(ASSETS_DIR, filename), buf);
    const localUrl = `${origin}/assets/${filename}`;
    cache.set(url, localUrl);
    return localUrl;
  } catch {
    return url;
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

export async function POST(req: NextRequest) {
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
