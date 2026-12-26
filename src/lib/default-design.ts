import type { UnlayerContent, UnlayerDesign, UnlayerRow } from './unlayer-types';

let seq = 1;
export function nextId(prefix = 'id'): string {
  seq += 1;
  return `${prefix}_${Date.now().toString(36)}_${seq}`;
}

export function createDefaultDesign(): UnlayerDesign {
  return {
    schemaVersion: 16,
    counters: { u_row: 2, u_column: 2, u_content_heading: 1, u_content_text: 1, u_content_button: 1 },
    body: {
      id: 'body_1',
      values: {
        backgroundColor: '#f3f4f6',
        contentWidth: '600px',
        contentAlign: 'center',
        textColor: '#1f2937',
        fontFamily: { label: 'Arial', value: 'Arial, Helvetica, sans-serif' },
        preheaderText: '',
      },
      rows: [
        {
          id: 'row_1',
          cells: [1],
          values: {
            columnsBackgroundColor: '#ffffff',
            padding: '24px 20px',
          },
          columns: [
            {
              id: 'col_1',
              values: { padding: '0px' },
              contents: [
                {
                  id: 'content_1',
                  type: 'heading',
                  values: {
                    headingType: 'h1',
                    text: 'Welcome, {{customer_name}}!',
                    fontSize: '26px',
                    color: '#111827',
                    textAlign: 'center',
                    containerPadding: '10px',
                  },
                },
                {
                  id: 'content_2',
                  type: 'text',
                  values: {
                    text: '<p>Drag and drop blocks from the left panel, import any existing Unlayer JSON, or export email-safe HTML compiled with MJML.</p>',
                    fontSize: '15px',
                    color: '#4b5563',
                    textAlign: 'center',
                    lineHeight: '160%',
                    containerPadding: '10px',
                  },
                },
                {
                  id: 'content_3',
                  type: 'button',
                  values: {
                    text: 'Track Your Package',
                    href: { name: 'web', values: { href: 'https://aeoral.com', target: '_blank' } },
                    buttonColors: { backgroundColor: '#2563eb', color: '#ffffff' },
                    borderRadius: '6px',
                    padding: '12px 24px',
                    textAlign: 'center',
                    containerPadding: '16px 10px',
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  };
}

export function createBlock(type: string): UnlayerContent {
  const id = nextId('blk');
  switch (type) {
    case 'heading':
      return {
        id,
        type: 'heading',
        values: {
          headingType: 'h2',
          text: 'Section Heading',
          fontSize: '22px',
          color: '#111827',
          textAlign: 'left',
          containerPadding: '10px',
        },
      };
    case 'text':
      return {
        id,
        type: 'text',
        values: {
          text: '<p>Write your email copy here. Use merge tags like {{customer_name}}.</p>',
          fontSize: '14px',
          color: '#374151',
          textAlign: 'left',
          lineHeight: '150%',
          containerPadding: '10px',
        },
      };
    case 'image':
      return {
        id,
        type: 'image',
        values: {
          src: { url: 'https://placehold.co/600x220/e2e8f0/1e293b?text=Email+Banner', width: 600 },
          altText: 'Image',
          textAlign: 'center',
          fullWidth: true,
          containerPadding: '10px',
        },
      };
    case 'button':
      return {
        id,
        type: 'button',
        values: {
          text: 'Call To Action',
          href: { name: 'web', values: { href: 'https://aeoral.com', target: '_blank' } },
          buttonColors: { backgroundColor: '#2563eb', color: '#ffffff' },
          borderRadius: '6px',
          padding: '12px 24px',
          textAlign: 'center',
          containerPadding: '10px',
        },
      };
    case 'divider':
      return {
        id,
        type: 'divider',
        values: {
          borderTopWidth: '1px',
          borderTopStyle: 'solid',
          borderTopColor: '#e5e7eb',
          width: '100%',
          containerPadding: '12px 10px',
        },
      };
    case 'spacer':
      return {
        id,
        type: 'spacer',
        values: {
          height: '24px',
          containerPadding: '0px',
        },
      };
    case 'html':
      return {
        id,
        type: 'html',
        values: {
          html: '<div style="padding:12px;background:#f8fafc;border-radius:6px;text-align:center;">Custom HTML Block</div>',
          containerPadding: '10px',
        },
      };
    case 'social':
      return {
        id,
        type: 'social',
        values: {
          textAlign: 'center',
          containerPadding: '10px',
          icons: {
            icons: [
              { name: 'twitter', url: 'https://twitter.com' },
              { name: 'linkedin', url: 'https://linkedin.com' },
            ],
          },
        },
      };
    case 'menu':
      return {
        id,
        type: 'menu',
        values: {
          textAlign: 'center',
          color: '#2563eb',
          containerPadding: '10px',
          menu: {
            items: [
              { key: '1', text: 'Home', link: { values: { href: 'https://aeoral.com' } } },
              { key: '2', text: 'Support', link: { values: { href: 'https://aeoral.com' } } },
            ],
          },
        },
      };
    case 'video':
      return {
        id,
        type: 'video',
        values: {
          video: {
            url: 'https://youtube.com',
            thumbnailUrl: 'https://placehold.co/600x340/111827/ffffff?text=Play+Video',
          },
          containerPadding: '10px',
        },
      };
    case 'timer':
      return {
        id,
        type: 'timer',
        values: {
          endTime: '2026-12-31 23:59',
          textAlign: 'center',
          color: '#111827',
          containerPadding: '10px',
        },
      };
    default:
      return {
        id,
        type,
        values: {
          html: `<div style="padding:12px;border:1px dashed #94a3b8;text-align:center;">${type}</div>`,
          containerPadding: '10px',
        },
      };
  }
}

export function createRow(cells: number[] = [1]): UnlayerRow {
  return {
    id: nextId('row'),
    cells,
    values: {
      columnsBackgroundColor: '#ffffff',
      padding: '16px 20px',
    },
    columns: cells.map(() => ({
      id: nextId('col'),
      values: { padding: '0px' },
      contents: [],
    })),
  };
}
