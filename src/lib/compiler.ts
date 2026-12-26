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

function escapeHtml(val: unknown): string {
  if (val === null || val === undefined) return '';
  return String(val)
    .replace(/&/g, '&amp;')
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
        return match;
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
  const fontFamily = v.fontFamily?.value || 'Inter, Arial, Helvetica, sans-serif';
  let blockMjml = '';

  switch (content.type) {
    case 'heading': {
      const sizeMap: Record<string, string> = {
        h1: '32px',
        h2: '24px',
        h3: '18px',
        h4: '16px',
      };
      const fontSize = v.fontSize || sizeMap[v.headingType || 'h2'] || '24px';
      const color = v.color || '#0F172A';
      const align = v.textAlign || 'left';
      const lineHeight = v.lineHeight || '125%';
      const text = v.text || '';
      blockMjml = `<mj-text padding="${escapeAttr(padding)}" font-family="${escapeAttr(fontFamily)}" font-size="${escapeAttr(fontSize)}" font-weight="${escapeAttr(v.fontWeight || 700)}" color="${escapeAttr(color)}" align="${escapeAttr(align)}" line-height="${escapeAttr(lineHeight)}">${text}</mj-text>`;
      break;
    }

    case 'text': {
      const fontSize = v.fontSize || '15px';
      const color = v.color || '#475569';
      const align = v.textAlign || 'left';
      const lineHeight = v.lineHeight || '160%';
      const text = v.text || '';
      blockMjml = `<mj-text padding="${escapeAttr(padding)}" font-family="${escapeAttr(fontFamily)}" font-size="${escapeAttr(fontSize)}" color="${escapeAttr(color)}" align="${escapeAttr(align)}" line-height="${escapeAttr(lineHeight)}">${text}</mj-text>`;
      break;
    }

    case 'image':
    case 'gif': {
      const src = v.src?.url || 'https://placehold.co/600x240/png';
      const alt = v.altText || '';
      const align = v.textAlign || 'center';
      const href = v.action?.values?.href;
      const widthAttr = v.fullWidth
        ? 'width="600px"'
        : v.src?.width
          ? `width="${escapeAttr(v.src.width)}px"`
          : '';
      const hrefAttr = href ? `href="${escapeAttr(href)}"` : '';
      blockMjml = `<mj-image padding="${escapeAttr(padding)}" src="${escapeAttr(src)}" alt="${escapeAttr(alt)}" align="${escapeAttr(align)}" border-radius="${escapeAttr(v.borderRadius || '0px')}" ${widthAttr} ${hrefAttr} />`;
      break;
    }

    case 'button': {
      const href = v.href?.values?.href || '#';
      const bg = v.buttonColors?.backgroundColor || '#0D9488';
      const color = v.buttonColors?.color || '#ffffff';
      const align = v.textAlign || 'center';
      const borderRadius = v.borderRadius || '8px';
      const innerPadding = v.padding || '12px 24px';
      const fontSize = v.fontSize || '14px';
      const text = v.text || 'Click Here';
      blockMjml = `<mj-button padding="${escapeAttr(padding)}" inner-padding="${escapeAttr(innerPadding)}" href="${escapeAttr(href)}" background-color="${escapeAttr(bg)}" color="${escapeAttr(color)}" align="${escapeAttr(align)}" border-radius="${escapeAttr(borderRadius)}" font-family="${escapeAttr(fontFamily)}" font-size="${escapeAttr(fontSize)}" font-weight="600">${text}</mj-button>`;
      break;
    }

    case 'divider': {
      const borderWidth = v.borderTopWidth || '1px';
      const borderStyle = v.borderTopStyle || 'solid';
      const borderColor = v.borderTopColor || '#e2e8f0';
      const width = v.width || '100%';
      blockMjml = `<mj-divider padding="${escapeAttr(padding)}" border-width="${escapeAttr(borderWidth)}" border-style="${escapeAttr(borderStyle)}" border-color="${escapeAttr(borderColor)}" width="${escapeAttr(width)}" />`;
      break;
    }

    case 'spacer': {
      const height = v.height || '24px';
      blockMjml = `<mj-spacer height="${escapeAttr(height)}" padding="0px" />`;
      break;
    }

    case 'table': {
      const rows = (v.tableRows as string[][]) || [
        ['Item', 'Qty', 'Price'],
        ['Standard Plan', '1', '$29.00'],
      ];
      const headerBg = String(v.headerBg || '#f1f5f9');
      const borderColor = String(v.borderColor || '#e2e8f0');
      const trs = rows
        .map((r, rIdx) => {
          const tag = rIdx === 0 ? 'th' : 'td';
          const bg = rIdx === 0 ? `background-color:${escapeAttr(headerBg)};font-weight:600;` : '';
          const tds = r
            .map(
              (cell) =>
                `<${tag} style="padding:10px 12px;border:1px solid ${escapeAttr(borderColor)};text-align:left;font-size:13px;color:#0f172a;${bg}">${escapeHtml(cell)}</${tag}>`
            )
            .join('');
          return `<tr>${tds}</tr>`;
        })
        .join('');
      blockMjml = `<mj-table padding="${escapeAttr(padding)}">${trs}</mj-table>`;
      break;
    }

    case 'card': {
      const title = escapeHtml(v.cardTitle || 'Featured Card');
      const body = sanitizeEmailHtml(String(v.cardBody || 'Card description goes here.'));
      const price = v.cardPrice ? `<div style="font-size:16px;font-weight:700;color:#0D9488;margin:6px 0;">${escapeHtml(v.cardPrice)}</div>` : '';
      const img = v.src?.url
        ? `<img src="${escapeAttr(v.src.url)}" alt="${title}" style="width:100%;max-width:100%;border-radius:8px 8px 0 0;display:block;" />`
        : '';
      const btnText = escapeHtml(v.buttonText || 'Learn more');
      const btnHref = escapeAttr(v.href?.values?.href || '#');
      blockMjml = `<mj-text padding="${escapeAttr(padding)}"><div style="border:1px solid #e2e8f0;border-radius:10px;background:#ffffff;overflow:hidden;">${img}<div style="padding:16px;"><div style="font-size:16px;font-weight:700;color:#0f172a;">${title}</div>${price}<div style="font-size:13px;color:#475569;margin-top:6px;">${body}</div><a href="${btnHref}" style="display:inline-block;margin-top:12px;padding:8px 16px;border:1px solid #0D9488;border-radius:6px;color:#0D9488;text-decoration:none;font-size:13px;font-weight:600;">${btnText}</a></div></div></mj-text>`;
      break;
    }

    case 'list': {
      const items = (v.listItems as string[]) || ['First item', 'Second item'];
      const lis = items
        .map((item) => `<li style="margin-bottom:6px;">${sanitizeEmailHtml(item)}</li>`)
        .join('');
      blockMjml = `<mj-text padding="${escapeAttr(padding)}" font-size="${escapeAttr(v.fontSize || '14px')}" color="${escapeAttr(v.color || '#334155')}"><ul style="margin:0;padding-left:20px;">${lis}</ul></mj-text>`;
      break;
    }

    case 'header': {
      const brand = escapeHtml(v.brandName || 'YOUR BRAND');
      const color = escapeAttr(v.color || '#0F766E');
      blockMjml = `<mj-text padding="${escapeAttr(padding)}" align="${escapeAttr(v.textAlign || 'center')}" font-size="14px" font-weight="700" color="${color}" letter-spacing="1px">${brand}</mj-text>`;
      break;
    }

    case 'footer': {
      const text = sanitizeEmailHtml(
        String(v.text || 'Need help? Visit our Help Center or reply to this email.')
      );
      blockMjml = `<mj-text padding="${escapeAttr(padding)}" align="${escapeAttr(v.textAlign || 'center')}" font-size="12px" color="${escapeAttr(v.color || '#64748b')}">${text}</mj-text>`;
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
      const color = v.color || '#334155';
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
      const thumb = v.video?.thumbnailUrl || 'https://placehold.co/600x340/0f172a/ffffff?text=Play+Video';
      const href = v.video?.url || '#';
      blockMjml = `<mj-image padding="${escapeAttr(padding)}" src="${escapeAttr(thumb)}" href="${escapeAttr(href)}" alt="Watch video" />`;
      break;
    }

    case 'timer': {
      const endTime = v.endTime || '';
      blockMjml = `<mj-text padding="${escapeAttr(padding)}" align="${escapeAttr(v.textAlign || 'center')}" font-size="16px" font-weight="700" color="${escapeAttr(v.color || '#0F172A')}">Countdown ends: ${escapeAttr(endTime || 'Soon')}</mj-text>`;
      break;
    }

    default: {
      if (content.type.startsWith('custom#')) {
        const tpl = customTemplates?.[content.type];
        if (tpl) {
          const rendered = sanitizeEmailHtml(interpolateTemplate(tpl, v));
          blockMjml = `<mj-text padding="${escapeAttr(padding)}">${rendered}</mj-text>`;
        } else if (typeof v.html === 'string' && v.html.trim()) {
          blockMjml = `<mj-raw>${sanitizeEmailHtml(v.html)}</mj-raw>`;
        } else {
          blockMjml = `<mj-text padding="${escapeAttr(padding)}" color="#64748b">[Custom block: ${escapeAttr(content.type)}]</mj-text>`;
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
  const bg = bv.backgroundColor || '#f8fafc';
  const textColor = bv.textColor || '#0f172a';
  const fontFamily = bv.fontFamily?.value || 'Inter, Arial, Helvetica, sans-serif';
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
