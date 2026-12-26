import type {
  UnlayerColumn,
  UnlayerContent,
  UnlayerDesign,
  UnlayerRow,
} from './unlayer-types';

export interface EasyEmailNode {
  type: string;
  data?: Record<string, unknown>;
  attributes?: Record<string, string | number | boolean | undefined>;
  children?: Array<EasyEmailNode | { text: string }>;
}

export interface EasyEmailTemplate {
  subject?: string;
  content: EasyEmailNode;
}

function stripHtmlToText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .trim();
}

function extractNodeText(node: EasyEmailNode): string {
  if (!node.children) return '';
  return node.children
    .map((c) => {
      if ('text' in c && typeof c.text === 'string') return c.text;
      if ('type' in c) return extractNodeText(c as EasyEmailNode);
      return '';
    })
    .join('');
}

function unlayerContentToEasyNode(item: UnlayerContent): EasyEmailNode {
  const v = item.values || {};
  const pad = v.containerPadding || '10px';

  switch (item.type) {
    case 'heading': {
      const sizeMap: Record<string, string> = {
        h1: '28px',
        h2: '22px',
        h3: '18px',
        h4: '16px',
      };
      return {
        type: 'standard-paragraph',
        data: { unlayerType: 'heading', displayCondition: v.displayCondition || null },
        attributes: {
          'font-size': v.fontSize || sizeMap[v.headingType || 'h2'] || '22px',
          'font-weight': String(v.fontWeight || '700'),
          color: v.color || '#111827',
          align: v.textAlign || 'left',
          'line-height': v.lineHeight || '130%',
          padding: pad,
        },
        children: [{ text: stripHtmlToText(String(v.text || 'Heading')) }],
      };
    }

    case 'text':
      return {
        type: 'standard-paragraph',
        data: { unlayerType: 'text', displayCondition: v.displayCondition || null },
        attributes: {
          'font-size': v.fontSize || '14px',
          color: v.color || '#374151',
          align: v.textAlign || 'left',
          'line-height': v.lineHeight || '150%',
          padding: pad,
        },
        children: [{ text: stripHtmlToText(String(v.text || '')) }],
      };

    case 'image':
      return {
        type: 'standard-image',
        data: { displayCondition: v.displayCondition || null },
        attributes: {
          src: v.src?.url || 'https://placehold.co/600x220/png',
          alt: v.altText || '',
          align: v.textAlign || 'center',
          href: v.action?.values?.href || undefined,
          width: v.src?.width ? `${v.src.width}px` : undefined,
          padding: pad,
        },
        children: [{ text: '' }],
      };

    case 'button':
      return {
        type: 'standard-button',
        data: { displayCondition: v.displayCondition || null },
        attributes: {
          href: v.href?.values?.href || '#',
          'background-color': v.buttonColors?.backgroundColor || '#2563eb',
          color: v.buttonColors?.color || '#ffffff',
          'border-radius': v.borderRadius || '6px',
          'inner-padding': v.padding || '12px 24px',
          align: v.textAlign || 'center',
          'font-size': v.fontSize || '14px',
          padding: pad,
        },
        children: [{ text: String(v.text || 'Click Here') }],
      };

    case 'divider':
      return {
        type: 'standard-divider',
        data: { displayCondition: v.displayCondition || null },
        attributes: {
          'border-width': v.borderTopWidth || '1px',
          'border-style': v.borderTopStyle || 'solid',
          'border-color': v.borderTopColor || '#e5e7eb',
          width: v.width || '100%',
          padding: pad,
        },
        children: [{ text: '' }],
      };

    case 'spacer':
      return {
        type: 'standard-spacer',
        data: { displayCondition: v.displayCondition || null },
        attributes: {
          height: v.height || '24px',
        },
        children: [{ text: '' }],
      };

    case 'social':
      return {
        type: 'standard-social',
        data: {
          displayCondition: v.displayCondition || null,
          elements: (v.icons?.icons || []).map((ic) => ({
            content: ic.name || '',
            href: ic.url || '#',
            name: (ic.name || 'facebook').toLowerCase(),
          })),
        },
        attributes: {
          align: v.textAlign || 'center',
          padding: pad,
        },
        children: [{ text: '' }],
      };

    case 'menu':
      return {
        type: 'standard-navbar',
        data: {
          displayCondition: v.displayCondition || null,
          elements: (v.menu?.items || []).map((m) => ({
            content: m.text || 'Link',
            href: m.link?.values?.href || '#',
            color: v.color || '#2563eb',
          })),
        },
        attributes: {
          align: v.textAlign || 'center',
          padding: pad,
        },
        children: [{ text: '' }],
      };

    default:
      // html, video, timer, or custom#* blocks preserved safely
      return {
        type: 'standard-paragraph',
        data: {
          unlayerType: item.type,
          unlayerValues: v,
          displayCondition: v.displayCondition || null,
        },
        attributes: { padding: pad },
        children: [
          {
            text:
              item.type === 'html'
                ? stripHtmlToText(String(v.html || ''))
                : `[${item.type}]`,
          },
        ],
      };
  }
}

export function unlayerToEasyEmail(design: UnlayerDesign): EasyEmailTemplate {
  const bv = design.body?.values || {};
  const sections: EasyEmailNode[] = (design.body?.rows || []).map((row) => {
    const cells = row.cells?.length ? row.cells : [1];
    const total = cells.reduce((a, b) => a + b, 0) || 1;
    const cols: EasyEmailNode[] = (row.columns || []).map((col, idx) => {
      const pct = `${((cells[idx] || 1) / total) * 100}%`;
      return {
        type: 'standard-column',
        data: {},
        attributes: {
          width: pct,
          'background-color': col.values?.backgroundColor,
          padding: col.values?.padding || '0px',
        },
        children: (col.contents || []).map(unlayerContentToEasyNode),
      };
    });

    return {
      type: 'standard-section',
      data: { displayCondition: row.values?.displayCondition || null },
      attributes: {
        'background-color':
          row.values?.columnsBackgroundColor || row.values?.backgroundColor || '#ffffff',
        padding: row.values?.padding || '16px 20px',
      },
      children: cols,
    };
  });

  return {
    subject: bv.preheaderText || 'Email Template',
    content: {
      type: 'page',
      attributes: {
        width: bv.contentWidth || '600px',
        'background-color': bv.backgroundColor || '#f3f4f6',
      },
      data: {
        breakpoint: '480px',
        globalAttributes: {
          'font-family': bv.fontFamily?.value || 'Arial, Helvetica, sans-serif',
          'background-color': bv.backgroundColor || '#f3f4f6',
          width: bv.contentWidth || '600px',
          color: bv.textColor || '#1f2937',
        },
      },
      children: sections,
    },
  };
}

function easyNodeToUnlayerContent(node: EasyEmailNode, idx: number): UnlayerContent {
  const attrs = node.attributes || {};
  const data = (node.data || {}) as Record<string, unknown>;
  const pad = String(attrs.padding || '10px');
  const displayCondition = (data.displayCondition as UnlayerContent['values']['displayCondition']) || null;

  if (data.unlayerType && typeof data.unlayerType === 'string' && data.unlayerValues) {
    return {
      id: `blk_${idx}`,
      type: data.unlayerType,
      values: {
        ...(data.unlayerValues as Record<string, unknown>),
        displayCondition,
      },
    };
  }

  switch (node.type) {
    case 'standard-paragraph': {
      const text = extractNodeText(node);
      const isHeading = data.unlayerType === 'heading';
      return {
        id: `blk_${idx}`,
        type: isHeading ? 'heading' : 'text',
        values: {
          text: isHeading ? text : `<p>${text}</p>`,
          fontSize: String(attrs['font-size'] || (isHeading ? '22px' : '14px')),
          fontWeight: attrs['font-weight'] ? String(attrs['font-weight']) : undefined,
          color: String(attrs.color || '#374151'),
          textAlign: (attrs.align as 'left' | 'center' | 'right') || 'left',
          lineHeight: String(attrs['line-height'] || '150%'),
          containerPadding: pad,
          displayCondition,
        },
      };
    }

    case 'standard-image':
      return {
        id: `blk_${idx}`,
        type: 'image',
        values: {
          src: {
            url: String(attrs.src || ''),
            width: attrs.width ? parseInt(String(attrs.width), 10) : undefined,
          },
          altText: String(attrs.alt || ''),
          textAlign: (attrs.align as 'left' | 'center' | 'right') || 'center',
          action: attrs.href
            ? { name: 'web', values: { href: String(attrs.href), target: '_blank' } }
            : undefined,
          containerPadding: pad,
          displayCondition,
        },
      };

    case 'standard-button':
      return {
        id: `blk_${idx}`,
        type: 'button',
        values: {
          text: extractNodeText(node) || 'Click Here',
          href: {
            name: 'web',
            values: { href: String(attrs.href || '#'), target: '_blank' },
          },
          buttonColors: {
            backgroundColor: String(attrs['background-color'] || '#2563eb'),
            color: String(attrs.color || '#ffffff'),
          },
          borderRadius: String(attrs['border-radius'] || '6px'),
          padding: String(attrs['inner-padding'] || '12px 24px'),
          textAlign: (attrs.align as 'left' | 'center' | 'right') || 'center',
          fontSize: String(attrs['font-size'] || '14px'),
          containerPadding: pad,
          displayCondition,
        },
      };

    case 'standard-divider':
      return {
        id: `blk_${idx}`,
        type: 'divider',
        values: {
          borderTopWidth: String(attrs['border-width'] || '1px'),
          borderTopStyle: String(attrs['border-style'] || 'solid'),
          borderTopColor: String(attrs['border-color'] || '#e5e7eb'),
          width: String(attrs.width || '100%'),
          containerPadding: pad,
          displayCondition,
        },
      };

    case 'standard-spacer':
      return {
        id: `blk_${idx}`,
        type: 'spacer',
        values: {
          height: String(attrs.height || '24px'),
          containerPadding: '0px',
          displayCondition,
        },
      };

    case 'standard-social': {
      const elements = (data.elements as Array<{ content?: string; href?: string; name?: string }>) || [];
      return {
        id: `blk_${idx}`,
        type: 'social',
        values: {
          textAlign: (attrs.align as 'left' | 'center' | 'right') || 'center',
          containerPadding: pad,
          icons: {
            icons: elements.map((el) => ({ name: el.name || el.content, url: el.href })),
          },
          displayCondition,
        },
      };
    }

    case 'standard-navbar': {
      const elements = (data.elements as Array<{ content?: string; href?: string }>) || [];
      return {
        id: `blk_${idx}`,
        type: 'menu',
        values: {
          textAlign: (attrs.align as 'left' | 'center' | 'right') || 'center',
          containerPadding: pad,
          menu: {
            items: elements.map((el, i) => ({
              key: String(i + 1),
              text: el.content || 'Link',
              link: { values: { href: el.href || '#' } },
            })),
          },
          displayCondition,
        },
      };
    }

    default:
      return {
        id: `blk_${idx}`,
        type: 'text',
        values: {
          text: extractNodeText(node),
          containerPadding: pad,
          displayCondition,
        },
      };
  }
}

export function easyEmailToUnlayer(template: EasyEmailTemplate): UnlayerDesign {
  const page = template.content;
  const ga = (page.data?.globalAttributes as Record<string, string>) || {};
  const sections = ((page.children || []) as EasyEmailNode[]).filter(
    (n) => 'type' in n && n.type.includes('section')
  );

  let contentCounter = 0;
  const rows: UnlayerRow[] = sections.map((sec, rIdx) => {
    const colNodes = ((sec.children || []) as EasyEmailNode[]).filter(
      (n) => 'type' in n && n.type.includes('column')
    );
    const cells = colNodes.map((c) => {
      const w = parseFloat(String(c.attributes?.width || '100'));
      return Number.isFinite(w) && w > 0 ? Math.round(w) : 1;
    });

    const columns: UnlayerColumn[] = colNodes.map((col, cIdx) => {
      const contentNodes = ((col.children || []) as EasyEmailNode[]).filter(
        (n) => 'type' in n
      );
      return {
        id: `col_${rIdx}_${cIdx}`,
        values: {
          backgroundColor: col.attributes?.['background-color']
            ? String(col.attributes['background-color'])
            : undefined,
          padding: String(col.attributes?.padding || '0px'),
        },
        contents: contentNodes.map((cn) => easyNodeToUnlayerContent(cn, ++contentCounter)),
      };
    });

    return {
      id: `row_${rIdx}`,
      cells: cells.length ? cells : [1],
      values: {
        columnsBackgroundColor: String(sec.attributes?.['background-color'] || '#ffffff'),
        padding: String(sec.attributes?.padding || '16px 20px'),
        displayCondition:
          (sec.data?.displayCondition as NonNullable<UnlayerRow['values']>['displayCondition']) ||
          null,
      },
      columns,
    };
  });

  return {
    schemaVersion: 16,
    counters: { u_row: rows.length, u_column: rows.reduce((a, r) => a + r.columns.length, 0) },
    body: {
      id: 'body_1',
      rows,
      values: {
        backgroundColor: ga['background-color'] || '#f3f4f6',
        contentWidth: ga.width || '600px',
        textColor: ga.color || '#1f2937',
        fontFamily: { label: 'Arial', value: ga['font-family'] || 'Arial, Helvetica, sans-serif' },
        preheaderText: template.subject || '',
      },
    },
  };
}
