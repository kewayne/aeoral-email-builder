import { NextRequest, NextResponse } from 'next/server';
import { compileDesignToHtml } from '@/lib/compiler';
import { checkRateLimit, getClientIp } from '@/lib/security';
import type { UnlayerDesign } from '@/lib/unlayer-types';

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  if (!checkRateLimit(`compile:${ip}`, 120, 60_000)) {
    return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
  }

  try {
    const rawText = await req.text();
    if (rawText.length > 1_048_576) {
      return NextResponse.json({ error: 'Payload exceeds 1 MB limit' }, { status: 413 });
    }
    const body = JSON.parse(rawText);
    const design = (body?.design || body) as UnlayerDesign;
    if (!design || !design.body || !Array.isArray(design.body.rows)) {
      return NextResponse.json(
        { error: 'Invalid Unlayer design JSON: missing body.rows' },
        { status: 400 }
      );
    }

    const result = compileDesignToHtml(design, {
      customTemplates: body?.customTemplates,
      minify: Boolean(body?.minify),
    });

    return NextResponse.json({
      html: result.html,
      mjml: result.mjml,
      errors: result.errors,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Compilation failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
