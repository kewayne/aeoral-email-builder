import { NextRequest, NextResponse } from 'next/server';
import { compileDesignToHtml } from '@/lib/compiler';
import type { UnlayerDesign } from '@/lib/unlayer-types';

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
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
