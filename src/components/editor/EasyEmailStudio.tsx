'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EmailEditorProvider, EmailTemplate, useEditorState } from 'easy-email-pro-editor';
import { IconFont, Retro, ThemeConfigProps } from 'easy-email-pro-theme';
import { ElementType, t } from 'easy-email-pro-core';
import { Button, Layout, Modal, Space, Tag, Typography } from '@arco-design/web-react';
import 'easy-email-pro-theme/lib/style.css';
import '@arco-themes/react-easy-email-pro/css/arco.css';

import { createDefaultDesign } from '@/lib/default-design';
import {
  easyEmailToUnlayer,
  type EasyEmailTemplate,
  unlayerToEasyEmail,
} from '@/lib/unlayer-adapter';
import type { MergeTagDefinition, UnlayerDesign } from '@/lib/unlayer-types';

interface EasyEmailStudioProps {
  embedMode?: boolean;
}

const DEFAULT_MERGE_TAGS: Record<string, MergeTagDefinition> = {
  customer_name: { name: 'Customer Name', value: '{{customer_name}}' },
  tracking_number: { name: 'Tracking Number', value: '{{tracking_number}}' },
  order_id: { name: 'Order ID', value: '{{order_id}}' },
  company_name: { name: 'Company Name', value: '{{company_name}}' },
};

const categories: ThemeConfigProps['categories'] = [
  {
    get label() {
      return t('Content');
    },
    active: true,
    displayType: 'grid',
    blocks: [
      {
        type: ElementType.STANDARD_PARAGRAPH,
        icon: <IconFont className="block-list-grid-item-icon" iconName="icon-text" />,
      },
      {
        type: ElementType.STANDARD_IMAGE,
        payload: {},
        icon: <IconFont className="block-list-grid-item-icon" iconName="icon-img" />,
      },
      {
        type: ElementType.STANDARD_BUTTON,
        icon: <IconFont className="block-list-grid-item-icon" iconName="icon-button" />,
      },
      {
        type: ElementType.STANDARD_DIVIDER,
        icon: <IconFont className="block-list-grid-item-icon" iconName="icon-divider" />,
      },
      {
        type: ElementType.STANDARD_SPACER,
        icon: <IconFont className="block-list-grid-item-icon" iconName="icon-spacing" />,
      },
      {
        type: ElementType.STANDARD_NAVBAR,
        icon: <IconFont className="block-list-grid-item-icon" iconName="icon-navbar" />,
      },
      {
        type: ElementType.STANDARD_SOCIAL,
        icon: <IconFont className="block-list-grid-item-icon" iconName="icon-social" />,
      },
      {
        type: ElementType.STANDARD_HERO,
        icon: <IconFont className="block-list-grid-item-icon" iconName="icon-hero" />,
      },
    ],
  },
  {
    get label() {
      return t('Layout');
    },
    active: true,
    displayType: 'column',
    blocks: [
      { get title() { return t('1 column'); }, payload: [['100%']] },
      {
        get title() { return t('2 column'); },
        payload: [['50%', '50%'], ['33%', '67%'], ['67%', '33%'], ['25%', '75%'], ['75%', '25%']],
      },
      {
        get title() { return t('3 column'); },
        payload: [['33.33%', '33.33%', '33.33%'], ['25%', '50%', '25%']],
      },
      { get title() { return t('4 column'); }, payload: [['25%', '25%', '25%', '25%']] },
    ],
  },
];

function StudioBridge({
  embedMode,
  currentTemplateRef,
  onLoadUnlayer,
  onOpenImport,
  onOpenEmbed,
  onFlash,
}: {
  embedMode: boolean;
  currentTemplateRef: React.MutableRefObject<EmailTemplate>;
  onLoadUnlayer: (design: UnlayerDesign) => void;
  onOpenImport: () => void;
  onOpenEmbed: () => void;
  onFlash: (msg: string) => void;
}) {
  const editorState = useEditorState();
  const latestValues = (editorState as unknown as { values?: EmailTemplate })?.values;
  if (latestValues) {
    currentTemplateRef.current = latestValues;
  }

  const exportCurrentUnlayer = useCallback(async () => {
    const unlayerDesign = easyEmailToUnlayer(
      currentTemplateRef.current as unknown as EasyEmailTemplate
    );
    const res = await fetch('/api/compile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ design: unlayerDesign }),
    });
    const compiled = await res.json();
    return { design: unlayerDesign, html: compiled.html || '', mjml: compiled.mjml || '' };
  }, [currentTemplateRef]);

  useEffect(() => {
    if (!embedMode) return;
    const onMessage = async (event: MessageEvent) => {
      const data = event.data;
      if (!data || data.source !== 'aeoral-host') return;

      switch (data.type) {
        case 'LOAD_DESIGN': {
          if (data.payload?.design?.body) {
            onLoadUnlayer(data.payload.design as UnlayerDesign);
          }
          break;
        }
        case 'SAVE_DESIGN': {
          const unlayerDesign = easyEmailToUnlayer(
            currentTemplateRef.current as unknown as EasyEmailTemplate
          );
          window.parent.postMessage(
            {
              source: 'aeoral-editor',
              type: 'RESPONSE',
              requestId: data.requestId,
              payload: unlayerDesign,
            },
            '*'
          );
          break;
        }
        case 'EXPORT_HTML': {
          try {
            const exported = await exportCurrentUnlayer();
            window.parent.postMessage(
              {
                source: 'aeoral-editor',
                type: 'RESPONSE',
                requestId: data.requestId,
                payload: exported,
              },
              '*'
            );
          } catch {
            window.parent.postMessage(
              {
                source: 'aeoral-editor',
                type: 'RESPONSE',
                requestId: data.requestId,
                payload: { design: null, html: '', error: 'Compile failed' },
              },
              '*'
            );
          }
          break;
        }
      }
    };

    window.addEventListener('message', onMessage);
    if (window.parent !== window) {
      window.parent.postMessage({ source: 'aeoral-editor', type: 'EDITOR_READY' }, '*');
    }
    return () => window.removeEventListener('message', onMessage);
  }, [embedMode, exportCurrentUnlayer, onLoadUnlayer, currentTemplateRef]);

  if (embedMode) return null;

  const handleExportUnlayer = () => {
    const unlayerDesign = easyEmailToUnlayer(
      currentTemplateRef.current as unknown as EasyEmailTemplate
    );
    const blob = new Blob([JSON.stringify(unlayerDesign, null, 2)], {
      type: 'application/json',
    });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'unlayer-design.json';
    a.click();
  };

  const handleCopyHtml = async () => {
    try {
      const exported = await exportCurrentUnlayer();
      await navigator.clipboard?.writeText(exported.html);
      onFlash('Compiled HTML copied to clipboard');
    } catch {
      onFlash('Compile failed');
    }
  };

  return (
    <Layout.Header
      style={{
        height: 52,
        background: '#ffffff',
        borderBottom: '1px solid #e5e7eb',
        padding: '0 16px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <Space>
        <Typography.Text style={{ fontWeight: 700, fontSize: 15 }}>
          Aeoral Email Studio
        </Typography.Text>
        <Tag color="arcoblue">EasyEmailPro + Unlayer Compatible</Tag>
      </Space>
      <Space>
        <Button size="small" onClick={onOpenImport}>
          Import Unlayer JSON
        </Button>
        <Button size="small" onClick={handleExportUnlayer}>
          Export Unlayer JSON
        </Button>
        <Button size="small" type="primary" onClick={handleCopyHtml}>
          Compile &amp; Copy HTML
        </Button>
        <Button size="small" type="secondary" onClick={onOpenEmbed}>
          Embed SDK
        </Button>
      </Space>
    </Layout.Header>
  );
}

export default function EasyEmailStudio({ embedMode = false }: EasyEmailStudioProps) {
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [embedOpen, setEmbedOpen] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const flash = useCallback((msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), 2800);
  }, []);

  const [editorKey, setEditorKey] = useState(0);
  const [initialValues, setInitialValues] = useState<EmailTemplate>(() => {
    const def = createDefaultDesign();
    return unlayerToEasyEmail(def) as unknown as EmailTemplate;
  });
  const currentTemplateRef = useRef<EmailTemplate>(initialValues);

  const handleLoadUnlayer = useCallback(
    (design: UnlayerDesign) => {
      const converted = unlayerToEasyEmail(design) as unknown as EmailTemplate;
      setInitialValues(converted);
      currentTemplateRef.current = converted;
      setEditorKey((k) => k + 1);
      flash('Loaded Unlayer JSON');
    },
    [flash]
  );

  const onUpload = useCallback(async (file: Blob): Promise<string> => {
    const fd = new FormData();
    fd.append('file', file, 'upload.png');
    const res = await fetch('/api/assets/upload', { method: 'POST', body: fd });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Upload failed');
    return data.url as string;
  }, []);

  const config = Retro.useCreateConfig({
    clientId: 'FREE',
    height: embedMode ? '100vh' : 'calc(100vh - 52px)',
    onUpload,
    initialValues,
    onSubmit: (vals) => {
      currentTemplateRef.current = vals;
    },
    categories,
    showSourceCode: true,
    showLayer: true,
    showPreview: true,
    showSidebar: true,
    compact: false,
    showDragMoveIcon: true,
    showInsertTips: true,
    enabledAutoComplete: true,
    mergetagsData: Object.values(DEFAULT_MERGE_TAGS).map((m) => ({
      label: m.name,
      value: m.value,
    })),
  });

  const handleImport = () => {
    try {
      const parsed = JSON.parse(importText) as UnlayerDesign;
      if (!parsed?.body?.rows) throw new Error('Invalid Unlayer JSON (missing body.rows)');
      handleLoadUnlayer(parsed);
      setImportOpen(false);
      setImportText('');
    } catch (e) {
      flash(e instanceof Error ? e.message : 'Invalid JSON');
    }
  };

  return (
    <div style={{ height: '100vh', overflow: 'hidden' }}>
      {statusMsg && (
        <div
          style={{
            position: 'fixed',
            bottom: 16,
            left: 16,
            zIndex: 9999,
            background: '#111827',
            color: '#fff',
            padding: '6px 14px',
            borderRadius: 999,
            fontSize: 12,
          }}
        >
          {statusMsg}
        </div>
      )}

      <EmailEditorProvider key={editorKey} {...config}>
        <StudioBridge
          embedMode={embedMode}
          currentTemplateRef={currentTemplateRef}
          onLoadUnlayer={handleLoadUnlayer}
          onOpenImport={() => setImportOpen(true)}
          onOpenEmbed={() => setEmbedOpen(true)}
          onFlash={flash}
        />
        <Layout.Content>
          <Retro.Layout />
        </Layout.Content>
      </EmailEditorProvider>

      <Modal
        title="Import Unlayer Design JSON"
        visible={importOpen}
        onOk={handleImport}
        onCancel={() => setImportOpen(false)}
        okText="Load Design"
      >
        <textarea
          rows={10}
          value={importText}
          onChange={(e) => setImportText(e.target.value)}
          placeholder='Paste Unlayer JSON here ({ "body": { "rows": [...] } })'
          style={{
            width: '100%',
            fontFamily: 'monospace',
            fontSize: 12,
            padding: 8,
            border: '1px solid #d1d5db',
            borderRadius: 6,
          }}
        />
      </Modal>

      <Modal
        title="Embed in Any Site (Unlayer-Compatible SDK)"
        visible={embedOpen}
        onOk={() => setEmbedOpen(false)}
        onCancel={() => setEmbedOpen(false)}
        footer={null}
      >
        <pre
          style={{
            background: '#0f172a',
            color: '#f8fafc',
            padding: 14,
            borderRadius: 8,
            fontSize: 12,
            overflowX: 'auto',
          }}
        >
{`<div id="editor-container" style="height: 720px;"></div>
<script src="https://editor.aeoral.com/embed.js"></script>
<script>
  unlayer.init({
    id: 'editor-container',
    projectId: 1,
    displayMode: 'email'
  });

  // Load any Unlayer JSON:
  // unlayer.loadDesign(unlayerJson);

  // Export Unlayer JSON + MJML-compiled HTML:
  // unlayer.exportHtml(({ design, html }) => console.log(design, html));
</script>`}
        </pre>
      </Modal>
    </div>
  );
}
