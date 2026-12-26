import mjml2html from 'mjml';
import sanitizeHtml from 'sanitize-html';
import type {
  DisplayCondition,
  UnlayerColumn,
  UnlayerContent,
  UnlayerDesign,
  UnlayerRow,
} from './unlayer-types';

export interface CompileOptions {
  customTemplates?: Record<string, string>;
  minify?: boolean;
}

export interface CompileResult {
  html: string;
  mjml: string;
  errors: Array<{ message: string; line?: number; tagName?: string }>;
}

function escapeAttr(val: unknown): string {
  if (val === null || val === undefined) return '';
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function sanitizeEmailHtml(dirty: string): string {
  return sanitizeHtml(dirty, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat([
      'img',
      'table',
      'thead',
      'tbody',
      'tr',
      'th',
      'td',
      'center',
      'font',
      'span',
      'div',
      'h1',
      'h2',
      'h3',
      'h4',
      'h5',
      'h6',
      'hr',
      'br',
      'style',
    ]),
    allowedAttributes: false,
    allowVulnerableTags: true,
    allowedSchemes: ['http', 'https', 'mailto', 'tel', 'data'],
  });
}

function wrapDisplayCondition(
  inner: string,
  condition?: DisplayCondition | null
): string {
  if (!condition || (!condition.before && !condition.after)) return inner;
  const before = condition.before ? `\n<!--${condition.before}-->\n` : '';
  const after = condition.after ? `\n<!--${condition.after}-->\n` : '';
  return `${before}${inner}${after}`;
}

function interpolateTemplate(
  template: string,
  values: Record<string, unknown>
): string {
  return template.replace(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g, (match, key) => {
    const parts = key.split('.');
    let cur: unknown = values;
    for (const p of parts) {
      if (cur && typeof cur === 'object' && p in (cur as Record<string, unknown>)) {
        cur = (cur as Record<string, unknown>)[p];
      } else {
        return match; // Keep unresolved merge tags like {{customer_name}} intact
      }
    }
    return cur === undefined || cur === null ? match : String(cur);
  });
}

function compileContentToMjml(
  content: UnlayerContent,
  customTemplates?: Record<string, string>
): string {
  const v = content.values || {};
  const padding = v.containerPadding || '10px';
  const fontFamily = v.fontFamily?.value || 'Arial, Helvetica, sans-serif';
  let blockMjml = '';

  switch (content.type) {
    case 'heading': {
      const sizeMap: Record<string, string> = {
        h1: '28px',
        h2: '22px',
        h3: '18px',
        h4: '16px',
      };
      const fontSize = v.fontSize || sizeMap[v.headingType || 'h2'] || '22px';
      const color = v.color || '#111827';
      const align = v.textAlign || 'left';
      const lineHeight = v.lineHeight || '130%';
      const text = v.text || '';
      blockMjml = `<mj-text padding="${escapeAttr(padding)}" font-family="${escapeAttr(fontFamily)}" font-size="${escapeAttr(fontSize)}" font-weight="${escapeAttr(v.fontWeight || 700)}" color="${escapeAttr(color)}" align="${escapeAttr(align)}" line-height="${escapeAttr(lineHeight)}">${text}</mj-text>`;
      break;
    }

    case 'text': {
      const fontSize = v.fontSize || '14px';
      const color = v.color || '#374151';
      const align = v.textAlign || 'left';
      const lineHeight = v.lineHeight || '150%';
      const text = v.text || '';
      blockMjml = `<mj-text padding="${escapeAttr(padding)}" font-family="${escapeAttr(fontFamily)}" font-size="${escapeAttr(fontSize)}" color="${escapeAttr(color)}" align="${escapeAttr(align)}" line-height="${escapeAttr(lineHeight)}">${text}</mj-text>`;
      break;
    }

    case 'image': {
      const src = v.src?.url || 'https://placehold.co/600x200/png';
      const alt = v.altText || '';
      const align = v.textAlign || 'center';
      const href = v.action?.values?.href;
      const widthAttr = v.fullWidth
        ? 'width="600px"'
        : v.src?.width
          ? `width="${escapeAttr(v.src.width)}px"`
          : '';
      const hrefAttr = href ? `href="${escapeAttr(href)}"` : '';
      blockMjml = `<mj-image padding="${escapeAttr(padding)}" src="${escapeAttr(src)}" alt="${escapeAttr(alt)}" align="${escapeAttr(align)}" ${widthAttr} ${hrefAttr} />`;
      break;
    }

    case 'button': {
      const href = v.href?.values?.href || '#';
      const bg = v.buttonColors?.backgroundColor || '#2563eb';
      const color = v.buttonColors?.color || '#ffffff';
      const align = v.textAlign || 'center';
      const borderRadius = v.borderRadius || '6px';
      const innerPadding = v.padding || '12px 24px';
      const fontSize = v.fontSize || '14px';
      const text = v.text || 'Click Here';
      blockMjml = `<mj-button padding="${escapeAttr(padding)}" inner-padding="${escapeAttr(innerPadding)}" href="${escapeAttr(href)}" background-color="${escapeAttr(bg)}" color="${escapeAttr(color)}" align="${escapeAttr(align)}" border-radius="${escapeAttr(borderRadius)}" font-family="${escapeAttr(fontFamily)}" font-size="${escapeAttr(fontSize)}">${text}</mj-button>`;
      break;
    }

    case 'divider': {
      const borderWidth = v.borderTopWidth || '1px';
      const borderStyle = v.borderTopStyle || 'solid';
      const borderColor = v.borderTopColor || '#e5e7eb';
      const width = v.width || '100%';
      blockMjml = `<mj-divider padding="${escapeAttr(padding)}" border-width="${escapeAttr(borderWidth)}" border-style="${escapeAttr(borderStyle)}" border-color="${escapeAttr(borderColor)}" width="${escapeAttr(width)}" />`;
      break;
    }

    case 'spacer': {
      const height = v.height || '24px';
      blockMjml = `<mj-spacer height="${escapeAttr(height)}" padding="0px" />`;
      break;
    }

    case 'html': {
      const safe = sanitizeEmailHtml(String(v.html || ''));
      blockMjml = `<mj-raw>${safe}</mj-raw>`;
      break;
    }

    case 'social': {
      const items = v.icons?.icons || [];
      const align = v.textAlign || 'center';
      const els = items
        .map((item) => {
          const name = (item.name || 'facebook').toLowerCase();
          const href = item.url || '#';
          return `<mj-social-element name="${escapeAttr(name)}" href="${escapeAttr(href)}">${escapeAttr(item.name || '')}</mj-social-element>`;
        })
        .join('\n');
      blockMjml = `<mj-social padding="${escapeAttr(padding)}" align="${escapeAttr(align)}" font-size="13px" icon-size="28px" mode="horizontal">${els}</mj-social>`;
      break;
    }

    case 'menu': {
      const items = v.menu?.items || [];
      const align = v.textAlign || 'center';
      const color = v.color || '#374151';
      const links = items
        .map((item) => {
          const href = item.link?.values?.href || '#';
          return `<mj-navbar-link href="${escapeAttr(href)}" color="${escapeAttr(color)}">${escapeAttr(item.text || 'Link')}</mj-navbar-link>`;
        })
        .join('\n');
      blockMjml = `<mj-navbar padding="${escapeAttr(padding)}" align="${escapeAttr(align)}">${links}</mj-navbar>`;
      break;
    }

    case 'video': {
      const thumb = v.video?.thumbnailUrl || 'https://placehold.co/600x340/111827/ffffff?text=Play+Video';
      const href = v.video?.url || '#';
      blockMjml = `<mj-image padding="${escapeAttr(padding)}" src="${escapeAttr(thumb)}" href="${escapeAttr(href)}" alt="Watch video" />`;
      break;
    }

    case 'timer': {
      const endTime = v.endTime || '';
      blockMjml = `<mj-text padding="${escapeAttr(padding)}" align="${escapeAttr(v.textAlign || 'center')}" font-size="16px" font-weight="700" color="${escapeAttr(v.color || '#111827')}">Countdown ends: ${escapeAttr(endTime || 'Soon')}</mj-text>`;
      break;
    }

    default: {
      // Custom blocks (e.g., custom#package_summary)
      if (content.type.startsWith('custom#')) {
        const tpl = customTemplates?.[content.type];
        if (tpl) {
          const rendered = sanitizeEmailHtml(interpolateTemplate(tpl, v));
          blockMjml = `<mj-text padding="${escapeAttr(padding)}">${rendered}</mj-text>`;
        } else if (typeof v.html === 'string' && v.html.trim()) {
          blockMjml = `<mj-raw>${sanitizeEmailHtml(v.html)}</mj-raw>`;
        } else {
          blockMjml = `<mj-text padding="${escapeAttr(padding)}" color="#6b7280">[Custom block: ${escapeAttr(content.type)}]</mj-text>`;
        }
      } else if (typeof v.html === 'string') {
        blockMjml = `<mj-raw>${sanitizeEmailHtml(v.html)}</mj-raw>`;
      }
      break;
    }
  }

  return wrapDisplayCondition(blockMjml, v.displayCondition);
}

function compileColumnToMjml(
  col: UnlayerColumn,
  widthPct: string,
  customTemplates?: Record<string, string>
): string {
  const v = col.values || {};
  const bg = v.backgroundColor ? `background-color="${escapeAttr(v.backgroundColor)}"` : '';
  const padding = v.padding ? `padding="${escapeAttr(v.padding)}"` : 'padding="0px"';
  const children = (col.contents || [])
    .map((c) => compileContentToMjml(c, customTemplates))
    .join('\n');

  return `<mj-column width="${widthPct}" ${bg} ${padding}>
${children}
</mj-column>`;
}

function compileRowToMjml(
  row: UnlayerRow,
  customTemplates?: Record<string, string>
): string {
  const v = row.values || {};
  const cells = row.cells && row.cells.length > 0 ? row.cells : [1];
  const total = cells.reduce((a, b) => a + b, 0) || 1;
  const bg = v.columnsBackgroundColor || v.backgroundColor || 'transparent';
  const padding = v.padding || '0px';
  const bgImg = v.backgroundImage?.url
    ? `background-url="${escapeAttr(v.backgroundImage.url)}"`
    : '';

  const cols = (row.columns || [])
    .map((col, idx) => {
      const weight = cells[idx] || 1;
      const pct = `${((weight / total) * 100).toFixed(2)}%`;
      return compileColumnToMjml(col, pct, customTemplates);
    })
    .join('\n');

  const section = `<mj-section background-color="${escapeAttr(bg)}" padding="${escapeAttr(padding)}" ${bgImg}>
${cols}
</mj-section>`;

  return wrapDisplayCondition(section, v.displayCondition);
}

export function compileDesignToMjml(
  design: UnlayerDesign,
  options?: CompileOptions
): string {
  const body = design.body || { rows: [], values: {} };
  const bv = body.values || {};
  const contentWidth = bv.contentWidth || '600px';
  const bg = bv.backgroundColor || '#f3f4f6';
  const textColor = bv.textColor || '#111827';
  const fontFamily = bv.fontFamily?.value || 'Arial, Helvetica, sans-serif';
  const preheader = bv.preheaderText
    ? `<mj-preview>${escapeAttr(bv.preheaderText)}</mj-preview>`
    : '';

  const rowsMjml = (body.rows || [])
    .map((r) => compileRowToMjml(r, options?.customTemplates))
    .join('\n');

  return `<mjml>
  <mj-head>
    ${preheader}
    <mj-attributes>
      <mj-all font-family="${escapeAttr(fontFamily)}" />
      <mj-text color="${escapeAttr(textColor)}" />
    </mj-attributes>
  </mj-head>
  <mj-body background-color="${escapeAttr(bg)}" width="${escapeAttr(contentWidth)}">
    ${rowsMjml}
  </mj-body>
</mjml>`;
}

export function compileDesignToHtml(
  design: UnlayerDesign,
  options?: CompileOptions
): CompileResult {
  const mjml = compileDesignToMjml(design, options);
  const result = mjml2html(mjml, {
    validationLevel: 'soft',
    minify: options?.minify ?? false,
  });

  return {
    html: result.html,
    mjml,
    errors: (result.errors || []).map((e) => ({
      message: e.message,
      line: e.line,
      tagName: e.tagName,
    })),
  };
}
