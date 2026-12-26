import { NextRequest, NextResponse } from 'next/server';
import fs from 'node:fs/promises';
import path from 'node:path';

const ASSETS_DIR = path.join(process.cwd(), 'public', 'assets');
const SAFE_FILENAME = /^[a-f0-9]{8,64}\.(png|jpg|webp|gif)$/;

const MIME_MAP: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
};

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  if (!SAFE_FILENAME.test(filename)) {
    return NextResponse.json({ error: 'Invalid asset filename' }, { status: 400 });
  }

  const filePath = path.join(ASSETS_DIR, filename);
  try {
    const buf = await fs.readFile(filePath);
    const ext = filename.split('.').pop() || 'png';
    return new NextResponse(buf, {
      status: 200,
      headers: {
        'Content-Type': MIME_MAP[ext] || 'application/octet-stream',
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Asset not found' }, { status: 404 });
  }
}
