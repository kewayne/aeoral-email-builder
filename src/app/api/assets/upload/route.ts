import { NextRequest, NextResponse } from 'next/server';
import {
  checkRateLimit,
  getClientIp,
  MAX_IMAGE_BYTES,
  validateImageBuffer,
} from '@/lib/security';
import { storeImageAsset } from '@/lib/storage';

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  if (!checkRateLimit(`upload:${ip}`, 30, 60_000)) {
    return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Missing file field' }, { status: 400 });
    }
    if (file.size > MAX_IMAGE_BYTES) {
      return NextResponse.json({ error: 'File exceeds 5 MB limit' }, { status: 413 });
    }

    const buf = Buffer.from(await file.arrayBuffer());
    const validated = validateImageBuffer(buf, file.type);

    const proto = req.headers.get('x-forwarded-proto') || 'https';
    const host = req.headers.get('host') || 'editor.aeoral.com';
    const stored = await storeImageAsset(buf, validated, `${proto}://${host}`);

    return NextResponse.json({
      url: stored.url,
      storage: stored.storage,
      mime: validated.mime,
      size: buf.length,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Upload failed';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
