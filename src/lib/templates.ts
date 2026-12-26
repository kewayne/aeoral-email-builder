import { createDefaultDesign } from './default-design';
import type { UnlayerDesign } from './unlayer-types';

export interface EmailTemplatePreset {
  id: string;
  name: string;
  category: string;
  accent: string;
  description: string;
  design: UnlayerDesign;
}

export const EMAIL_TEMPLATES: EmailTemplatePreset[] = [
  {
    id: 'product-launch',
    name: 'Product Launch',
    category: 'E-Commerce',
    accent: '#0d9488',
    description: 'Clean botanical hero + 3-column product cards.',
    design: createDefaultDesign(),
  },
  {
    id: 'workspace-welcome',
    name: 'Workspace Welcome',
    category: 'SaaS Onboarding',
    accent: '#4f46e5',
    description: 'Dark indigo hero + 3-step onboarding checklist.',
    design: {
      schemaVersion: 16,
      counters: { u_row: 3, u_column: 5 },
      body: {
        id: 'body_ws',
        values: {
          backgroundColor: '#f8fafc',
          contentWidth: '600px',
          textColor: '#0f172a',
          fontFamily: { label: 'Inter', value: 'Inter, Arial, Helvetica, sans-serif' },
          preheaderText: 'Everything you need to get started is right here.',
        },
        rows: [
          {
            id: 'ws_hero',
            cells: [1],
            values: { columnsBackgroundColor: '#0f172a', padding: '32px 24px' },
            columns: [
              {
                id: 'ws_col1',
                values: { padding: '0px' },
                contents: [
                  {
                    id: 'ws_brand',
                    type: 'header',
                    values: {
                      brandName: 'YOUR BRAND',
                      color: '#818cf8',
                      textAlign: 'center',
                      containerPadding: '6px',
                    },
                  },
                  {
                    id: 'ws_h1',
                    type: 'heading',
                    values: {
                      headingType: 'h1',
                      text: 'Welcome to your workspace',
                      fontSize: '34px',
                      color: '#ffffff',
                      textAlign: 'center',
                      containerPadding: '8px 10px',
                    },
                  },
                  {
                    id: 'ws_sub',
                    type: 'text',
                    values: {
                      text: 'Hi {{customer_name}}, everything you need to get started is right here.',
                      fontSize: '15px',
                      color: '#cbd5e1',
                      textAlign: 'center',
                      containerPadding: '4px 16px 14px',
                    },
                  },
                  {
                    id: 'ws_btn',
                    type: 'button',
                    values: {
                      text: 'Set up account',
                      href: { name: 'web', values: { href: 'https://aeoral.com' } },
                      buttonColors: { backgroundColor: '#4f46e5', color: '#ffffff' },
                      borderRadius: '8px',
                      padding: '12px 26px',
                      textAlign: 'center',
                      containerPadding: '8px',
                    },
                  },
                ],
              },
            ],
          },
          {
            id: 'ws_steps',
            cells: [1],
            values: { columnsBackgroundColor: '#ffffff', padding: '24px' },
            columns: [
              {
                id: 'ws_col2',
                values: { padding: '0px' },
                contents: [
                  {
                    id: 'ws_h2',
                    type: 'heading',
                    values: {
                      headingType: 'h2',
                      text: 'Get started in 3 easy steps',
                      fontSize: '20px',
                      color: '#0f172a',
                      textAlign: 'center',
                      containerPadding: '8px',
                    },
                  },
                  {
                    id: 'ws_list',
                    type: 'list',
                    values: {
                      listItems: [
                        '1. Create your account and invite your team',
                        '2. Connect your tools and import templates',
                        '3. Launch your first project',
                      ],
                      fontSize: '14px',
                      color: '#334155',
                      containerPadding: '10px',
                    },
                  },
                ],
              },
            ],
          },
          {
            id: 'ws_foot',
            cells: [1],
            values: { columnsBackgroundColor: '#0f172a', padding: '16px 20px' },
            columns: [
              {
                id: 'ws_col3',
                values: { padding: '0px' },
                contents: [
                  {
                    id: 'ws_f',
                    type: 'footer',
                    values: {
                      text: 'Need help? Visit our Help Center or reply to this email.',
                      color: '#94a3b8',
                      textAlign: 'center',
                      containerPadding: '4px',
                    },
                  },
                ],
              },
            ],
          },
        ],
      },
    },
  },
  {
    id: 'order-invoice',
    name: 'Order & Invoice Table',
    category: 'Transactional',
    accent: '#0284c7',
    description: 'Order confirmation with itemized pricing table & tracking.',
    design: {
      schemaVersion: 16,
      counters: { u_row: 2, u_column: 2 },
      body: {
        id: 'body_inv',
        values: {
          backgroundColor: '#f8fafc',
          contentWidth: '600px',
          textColor: '#0f172a',
          fontFamily: { label: 'Inter', value: 'Inter, Arial, Helvetica, sans-serif' },
          preheaderText: 'Your order {{order_id}} is on the way!',
        },
        rows: [
          {
            id: 'inv_r1',
            cells: [1],
            values: { columnsBackgroundColor: '#ffffff', padding: '24px' },
            columns: [
              {
                id: 'inv_c1',
                values: { padding: '0px' },
                contents: [
                  {
                    id: 'inv_h',
                    type: 'heading',
                    values: {
                      headingType: 'h2',
                      text: 'Order #{{order_id}} Confirmed',
                      fontSize: '24px',
                      color: '#0f172a',
                      textAlign: 'left',
                      containerPadding: '8px',
                    },
                  },
                  {
                    id: 'inv_t',
                    type: 'text',
                    values: {
                      text: 'Hi {{customer_name}}, thanks for your order. Tracking: {{tracking_number}}.',
                      fontSize: '14px',
                      color: '#475569',
                      textAlign: 'left',
                      containerPadding: '6px 8px',
                    },
                  },
                  {
                    id: 'inv_tbl',
                    type: 'table',
                    values: {
                      tableRows: [
                        ['Item', 'Qty', 'Price'],
                        ['Hydra Bottle', '1', '$29.00'],
                        ['Everyday Backpack', '1', '$59.00'],
                        ['Total', '', '$88.00'],
                      ],
                      headerBg: '#f1f5f9',
                      borderColor: '#e2e8f0',
                      containerPadding: '12px 8px',
                    },
                  },
                  {
                    id: 'inv_btn',
                    type: 'button',
                    values: {
                      text: 'Track Package',
                      href: { name: 'web', values: { href: 'https://aeoral.com' } },
                      buttonColors: { backgroundColor: '#0284c7', color: '#ffffff' },
                      borderRadius: '8px',
                      padding: '12px 24px',
                      textAlign: 'center',
                      containerPadding: '12px 8px',
                    },
                  },
                ],
              },
            ],
          },
        ],
      },
    },
  },
  {
    id: 'newsletter-digest',
    name: 'Minimal Newsletter',
    category: 'Editorial',
    accent: '#0f172a',
    description: 'Clean editorial header, article image, and social links.',
    design: {
      schemaVersion: 16,
      counters: { u_row: 1, u_column: 1 },
      body: {
        id: 'body_nl',
        values: {
          backgroundColor: '#f8fafc',
          contentWidth: '600px',
          textColor: '#0f172a',
          fontFamily: { label: 'Inter', value: 'Inter, Arial, Helvetica, sans-serif' },
        },
        rows: [
          {
            id: 'nl_r1',
            cells: [1],
            values: { columnsBackgroundColor: '#ffffff', padding: '24px' },
            columns: [
              {
                id: 'nl_c1',
                values: { padding: '0px' },
                contents: [
                  {
                    id: 'nl_menu',
                    type: 'menu',
                    values: {
                      textAlign: 'center',
                      color: '#0f172a',
                      containerPadding: '8px',
                      menu: {
                        items: [
                          { key: '1', text: 'Latest', link: { values: { href: 'https://aeoral.com' } } },
                          { key: '2', text: 'Guides', link: { values: { href: 'https://aeoral.com' } } },
                          { key: '3', text: 'Archive', link: { values: { href: 'https://aeoral.com' } } },
                        ],
                      },
                    },
                  },
                  {
                    id: 'nl_img',
                    type: 'image',
                    values: {
                      src: { url: 'https://placehold.co/560x240/f1f5f9/0f172a?text=Weekly+Digest', width: 560 },
                      altText: 'Weekly Digest',
                      textAlign: 'center',
                      borderRadius: '8px',
                      containerPadding: '10px',
                    },
                  },
                  {
                    id: 'nl_h',
                    type: 'heading',
                    values: {
                      headingType: 'h2',
                      text: 'This week in product & engineering',
                      fontSize: '22px',
                      color: '#0f172a',
                      textAlign: 'left',
                      containerPadding: '8px',
                    },
                  },
                  {
                    id: 'nl_p',
                    type: 'text',
                    values: {
                      text: 'A curated summary of our top stories, shipped features, and upcoming events.',
                      fontSize: '15px',
                      color: '#475569',
                      textAlign: 'left',
                      containerPadding: '6px 8px',
                    },
                  },
                  {
                    id: 'nl_soc',
                    type: 'social',
                    values: {
                      textAlign: 'center',
                      containerPadding: '14px 8px',
                      icons: {
                        icons: [
                          { name: 'twitter', url: 'https://twitter.com' },
                          { name: 'linkedin', url: 'https://linkedin.com' },
                        ],
                      },
                    },
                  },
                ],
              },
            ],
          },
        ],
      },
    },
  },
];
