import type { UnlayerContent, UnlayerDesign, UnlayerRow } from './unlayer-types';

let seq = 1;
export function nextId(prefix = 'id'): string {
  seq += 1;
  return `${prefix}_${Date.now().toString(36)}_${seq}`;
}

export function createDefaultDesign(): UnlayerDesign {
  return {
    schemaVersion: 16,
    counters: { u_row: 3, u_column: 5 },
    body: {
      id: 'body_1',
      values: {
        backgroundColor: '#f8fafc',
        contentWidth: '600px',
        contentAlign: 'center',
        textColor: '#0f172a',
        fontFamily: { label: 'Inter', value: 'Inter, Arial, Helvetica, sans-serif' },
        preheaderText: 'Introducing new products designed to help your business grow.',
      },
      rows: [
        {
          id: 'row_hero',
          cells: [1],
          values: {
            columnsBackgroundColor: '#ecfdf5',
            padding: '28px 24px',
          },
          columns: [
            {
              id: 'col_hero',
              values: { padding: '0px' },
              contents: [
                {
                  id: 'blk_brand',
                  type: 'header',
                  values: {
                    brandName: 'YOUR BRAND',
                    color: '#0f766e',
                    textAlign: 'center',
                    containerPadding: '6px',
                  },
                },
                {
                  id: 'blk_h1',
                  type: 'heading',
                  values: {
                    headingType: 'h1',
                    text: 'Launch smarter campaigns',
                    fontSize: '36px',
                    color: '#0f172a',
                    textAlign: 'center',
                    lineHeight: '115%',
                    containerPadding: '8px 10px',
                  },
                },
                {
                  id: 'blk_sub',
                  type: 'text',
                  values: {
                    text: 'Introducing new tools designed to help {{company_name}} grow faster.',
                    fontSize: '15px',
                    color: '#475569',
                    textAlign: 'center',
                    lineHeight: '155%',
                    containerPadding: '4px 20px 14px',
                  },
                },
                {
                  id: 'blk_cta',
                  type: 'button',
                  values: {
                    text: 'Shop now',
                    href: { name: 'web', values: { href: 'https://aeoral.com', target: '_blank' } },
                    buttonColors: { backgroundColor: '#0d9488', color: '#ffffff' },
                    borderRadius: '8px',
                    padding: '12px 28px',
                    textAlign: 'center',
                    containerPadding: '6px 10px',
                  },
                },
              ],
            },
          ],
        },
        {
          id: 'row_cards',
          cells: [1, 1, 1],
          values: {
            columnsBackgroundColor: '#ffffff',
            padding: '20px 16px',
          },
          columns: [
            {
              id: 'col_c1',
              values: { padding: '6px' },
              contents: [
                {
                  id: 'blk_card1',
                  type: 'card',
                  values: {
                    cardTitle: 'Fast to build',
                    cardPrice: '',
                    cardBody: 'Create professional emails in minutes.',
                    buttonText: 'Explore',
                    href: { name: 'web', values: { href: 'https://aeoral.com' } },
                    containerPadding: '4px',
                  },
                },
              ],
            },
            {
              id: 'col_c2',
              values: { padding: '6px' },
              contents: [
                {
                  id: 'blk_card2',
                  type: 'card',
                  values: {
                    cardTitle: 'Responsive',
                    cardPrice: '',
                    cardBody: 'Looks great on every desktop & mobile.',
                    buttonText: 'Explore',
                    href: { name: 'web', values: { href: 'https://aeoral.com' } },
                    containerPadding: '4px',
                  },
                },
              ],
            },
            {
              id: 'col_c3',
              values: { padding: '6px' },
              contents: [
                {
                  id: 'blk_card3',
                  type: 'card',
                  values: {
                    cardTitle: 'Reusable',
                    cardPrice: '',
                    cardBody: 'Save time with Unlayer-compatible JSON.',
                    buttonText: 'Explore',
                    href: { name: 'web', values: { href: 'https://aeoral.com' } },
                    containerPadding: '4px',
                  },
                },
              ],
            },
          ],
        },
        {
          id: 'row_footer',
          cells: [1],
          values: {
            columnsBackgroundColor: '#f1f5f9',
            padding: '16px 20px',
          },
          columns: [
            {
              id: 'col_footer',
              values: { padding: '0px' },
              contents: [
                {
                  id: 'blk_footer',
                  type: 'footer',
                  values: {
                    text: 'Need help? Visit our Help Center or reply to this email.',
                    textAlign: 'center',
                    color: '#64748b',
                    containerPadding: '6px',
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
          fontSize: '24px',
          color: '#0f172a',
          textAlign: 'left',
          containerPadding: '10px',
        },
      };
    case 'text':
      return {
        id,
        type: 'text',
        values: {
          text: 'Write your email copy here. Insert merge tags like {{customer_name}}.',
          fontSize: '15px',
          color: '#475569',
          textAlign: 'left',
          lineHeight: '160%',
          containerPadding: '10px',
        },
      };
    case 'image':
      return {
        id,
        type: 'image',
        values: {
          src: { url: 'https://placehold.co/600x240/e2e8f0/0f172a?text=Email+Banner', width: 600 },
          altText: 'Image',
          textAlign: 'center',
          fullWidth: true,
          borderRadius: '8px',
          containerPadding: '10px',
        },
      };
    case 'gif':
      return {
        id,
        type: 'gif',
        values: {
          src: { url: 'https://placehold.co/480x270/0d9488/ffffff?text=Animated+GIF', width: 480 },
          altText: 'Animated GIF',
          textAlign: 'center',
          borderRadius: '8px',
          containerPadding: '10px',
        },
      };
    case 'button':
      return {
        id,
        type: 'button',
        values: {
          text: 'Shop now',
          href: { name: 'web', values: { href: 'https://aeoral.com', target: '_blank' } },
          buttonColors: { backgroundColor: '#0d9488', color: '#ffffff' },
          borderRadius: '8px',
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
          borderTopColor: '#e2e8f0',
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
    case 'table':
      return {
        id,
        type: 'table',
        values: {
          tableRows: [
            ['Item', 'Qty', 'Total'],
            ['Product A', '1', '$29.00'],
            ['Product B', '2', '$58.00'],
          ],
          headerBg: '#f1f5f9',
          borderColor: '#e2e8f0',
          containerPadding: '10px',
        },
      };
    case 'card':
      return {
        id,
        type: 'card',
        values: {
          cardTitle: 'Hydra Bottle',
          cardPrice: '$29.00',
          cardBody: 'Insulated stainless steel bottle.',
          buttonText: 'Shop now',
          src: { url: 'https://placehold.co/320x220/ecfdf5/0f766e?text=Product' },
          href: { name: 'web', values: { href: 'https://aeoral.com' } },
          containerPadding: '10px',
        },
      };
    case 'list':
      return {
        id,
        type: 'list',
        values: {
          listItems: [
            '1. Create your account',
            '2. Connect your tools',
            '3. Launch your first project',
          ],
          fontSize: '14px',
          color: '#334155',
          containerPadding: '10px',
        },
      };
    case 'header':
      return {
        id,
        type: 'header',
        values: {
          brandName: 'YOUR BRAND',
          color: '#0f766e',
          textAlign: 'center',
          containerPadding: '10px',
        },
      };
    case 'footer':
      return {
        id,
        type: 'footer',
        values: {
          text: 'Need help? Visit our Help Center or reply to this email.',
          textAlign: 'center',
          color: '#64748b',
          containerPadding: '10px',
        },
      };
    case 'html':
      return {
        id,
        type: 'html',
        values: {
          html: '<div style="padding:12px;background:#f8fafc;border-radius:8px;text-align:center;">Custom HTML Block</div>',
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
          color: '#0f172a',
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
            thumbnailUrl: 'https://placehold.co/600x340/0f172a/ffffff?text=Play+Video',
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
          color: '#0f172a',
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
