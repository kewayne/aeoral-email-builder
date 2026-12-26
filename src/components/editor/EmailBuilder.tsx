'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import DOMPurify from 'dompurify';
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Bold,
  Code2,
  Columns,
  Copy,
  CreditCard,
  Download,
  Eye,
  Film,
  Heading,
  Image as ImageIcon,
  Italic,
  LayoutTemplate,
  Link2,
  List,
  ListOrdered,
  Menu as MenuIcon,
  Minus,
  Monitor,
  MousePointerClick,
  PanelBottom,
  PanelTop,
  Plus,
  Redo2,
  Share2,
  Smartphone,
  Sparkles,
  Square,
  Table as TableIcon,
  Tablet,
  Timer,
  Trash2,
  Type,
  Underline,
  Undo2,
  Upload,
  Video,
} from 'lucide-react';
import { createBlock, createDefaultDesign, createRow } from '@/lib/default-design';
import { EMAIL_TEMPLATES } from '@/lib/templates';
import type {
  CustomToolDefinition,
  MergeTagDefinition,
  UnlayerContent,
  UnlayerDesign,
  UnlayerRow,
} from '@/lib/unlayer-types';

interface SelectedRef {
  rowIdx: number;
  colIdx?: number;
  contentIdx?: number;
}

interface EmailBuilderProps {
  embedMode?: boolean;
  initialDesign?: UnlayerDesign;
}

const BLOCK_TILES = [
  { type: 'text', label: 'Text', icon: Type },
  { type: 'image', label: 'Image', icon: ImageIcon },
  { type: 'button', label: 'Button', icon: MousePointerClick },
  { type: 'divider', label: 'Divider', icon: Minus },
  { type: 'spacer', label: 'Spacer', icon: Square },
  { type: 'social', label: 'Social', icon: Share2 },
  { type: 'heading', label: 'Heading', icon: Heading },
  { type: 'card', label: 'Card', icon: CreditCard },
  { type: 'list', label: 'List', icon: List },
  { type: 'table', label: 'Table', icon: TableIcon },
  { type: 'header', label: 'Header', icon: PanelTop },
  { type: 'footer', label: 'Footer', icon: PanelBottom },
  { type: 'menu', label: 'Menu', icon: MenuIcon },
  { type: 'html', label: 'HTML', icon: Code2 },
  { type: 'video', label: 'Video', icon: Video },
  { type: 'gif', label: 'GIF', icon: Film },
  { type: 'timer', label: 'Timer', icon: Timer },
];

const ROW_LAYOUTS = [
  { label: '1 Column', cells: [1] },
  { label: '2 Columns (50/50)', cells: [1, 1] },
  { label: '3 Columns', cells: [1, 1, 1] },
  { label: '2 Columns (33/67)', cells: [1, 2] },
];

const FONT_OPTIONS = [
  { label: 'Inter', value: 'Inter, Arial, Helvetica, sans-serif' },
  { label: 'Arial', value: 'Arial, Helvetica, sans-serif' },
  { label: 'Georgia', value: 'Georgia, serif' },
  { label: 'Courier New', value: '"Courier New", monospace' },
];

const DEFAULT_MERGE_TAGS: Record<string, MergeTagDefinition> = {
  customer_name: { name: 'Customer Name', value: '{{customer_name}}' },
  tracking_number: { name: 'Tracking Number', value: '{{tracking_number}}' },
  order_id: { name: 'Order ID', value: '{{order_id}}' },
  company_name: { name: 'Company Name', value: '{{company_name}}' },
};

function sanitizePreviewHtml(dirty: string): string {
  if (typeof window === 'undefined') {
    return dirty
      .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
      .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, '')
      .replace(/\son\w+\s*=\s*(['"]).*?\1/gi, '');
  }
  return DOMPurify.sanitize(dirty, {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'form'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'onfocus'],
  });
}

function DraggableBlockTile({
  type,
  label,
  Icon,
  onClick,
  isCustom,
}: {
  type: string;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
  onClick: () => void;
  isCustom?: boolean;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `palette:${type}`,
    data: { kind: 'palette-block', blockType: type },
  });

  return (
    <button
      ref={setNodeRef}
      type="button"
      onClick={onClick}
      {...listeners}
      {...attributes}
      className={`group flex h-[76px] cursor-grab flex-col items-center justify-center gap-1.5 rounded-[10px] border bg-white p-2 text-[11px] font-medium text-slate-700 transition active:cursor-grabbing ${
        isCustom
          ? 'border-purple-200 hover:border-purple-500'
          : 'border-slate-200 hover:border-[#0D9488] hover:shadow-sm'
      } ${isDragging ? 'opacity-40' : ''}`}
    >
      <Icon className="h-[18px] w-[18px] text-slate-700 transition group-hover:text-[#0D9488]" />
      <span className="truncate">{label}</span>
    </button>
  );
}

function DroppableColumn({
  id,
  widthPct,
  isDraggingAny,
  children,
  onClick,
}: {
  id: string;
  widthPct: string;
  isDraggingAny: boolean;
  children: React.ReactNode;
  onClick: (e: React.MouseEvent) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div
      ref={setNodeRef}
      onClick={onClick}
      style={{ width: widthPct }}
      className={`relative min-h-[52px] transition ${
        isOver
          ? 'bg-teal-50/90 outline-2 outline-dashed outline-[#0D9488]'
          : isDraggingAny
            ? 'bg-slate-50/60 outline-1 outline-dashed outline-teal-400/70'
            : ''
      }`}
    >
      {isDraggingAny && (
        <div
          className={`pointer-events-none mx-1 mb-1 rounded border border-dashed py-1 text-center text-[10px] font-semibold ${
            isOver
              ? 'border-[#0D9488] bg-teal-100/80 text-[#0F766E]'
              : 'border-teal-300 bg-teal-50/50 text-teal-600'
          }`}
        >
          {isOver ? 'Release to drop here' : 'Drop block here'}
        </div>
      )}
      {children}
    </div>
  );
}

export default function EmailBuilder({ embedMode = false, initialDesign }: EmailBuilderProps) {
  const [design, setDesign] = useState<UnlayerDesign>(
    () => initialDesign || createDefaultDesign()
  );
  const [history, setHistory] = useState<UnlayerDesign[]>([]);
  const [redoStack, setRedoStack] = useState<UnlayerDesign[]>([]);
  const [selected, setSelected] = useState<SelectedRef | null>({
    rowIdx: 0,
    colIdx: 0,
    contentIdx: 1,
  });
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [leftTab, setLeftTab] = useState<'blocks' | 'templates' | 'style' | 'settings'>('blocks');
  const [rightTab, setRightTab] = useState<'content' | 'style' | 'settings'>('content');
  const [mergeTags, setMergeTags] = useState<Record<string, MergeTagDefinition>>(
    DEFAULT_MERGE_TAGS
  );
  const [customTools, setCustomTools] = useState<CustomToolDefinition[]>([]);
  const [activeDragType, setActiveDragType] = useState<string | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewHtml, setPreviewHtml] = useState('');
  const [embedModalOpen, setEmbedModalOpen] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const designRef = useRef(design);
  designRef.current = design;
  const customToolsRef = useRef(customTools);
  customToolsRef.current = customTools;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  );

  const flash = useCallback((msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), 2600);
  }, []);

  const commitDesign = useCallback(
    (updater: (prev: UnlayerDesign) => UnlayerDesign) => {
      setDesign((prev) => {
        const next = updater(structuredClone(prev));
        setHistory((h) => [...h.slice(-29), prev]);
        setRedoStack([]);
        if (embedMode && window.parent !== window) {
          window.parent.postMessage(
            { source: 'aeoral-editor', type: 'DESIGN_UPDATED', payload: { design: next } },
            '*'
          );
        }
        return next;
      });
    },
    [embedMode]
  );

  const undo = useCallback(() => {
    setHistory((h) => {
      if (h.length === 0) return h;
      const prev = h[h.length - 1];
      setRedoStack((r) => [...r, designRef.current]);
      setDesign(prev);
      return h.slice(0, -1);
    });
  }, []);

  const redo = useCallback(() => {
    setRedoStack((r) => {
      if (r.length === 0) return r;
      const next = r[r.length - 1];
      setHistory((h) => [...h, designRef.current]);
      setDesign(next);
      return r.slice(0, -1);
    });
  }, []);

  const compileCurrentDesign = useCallback(async () => {
    const customTemplates: Record<string, string> = {};
    for (const t of customToolsRef.current) {
      if (t.htmlTemplate) customTemplates[t.name] = t.htmlTemplate;
    }
    const res = await fetch('/api/compile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ design: designRef.current, customTemplates }),
    });
    if (!res.ok) throw new Error('Compile request failed');
    return (await res.json()) as { html: string; mjml: string; errors: unknown[] };
  }, []);

  useEffect(() => {
    if (!embedMode) return;
    const onMessage = async (event: MessageEvent) => {
      const data = event.data;
      if (!data || data.source !== 'aeoral-host') return;

      switch (data.type) {
        case 'INIT': {
          const p = data.payload || {};
          if (p.mergeTags && typeof p.mergeTags === 'object') setMergeTags(p.mergeTags);
          if (Array.isArray(p.customTools)) setCustomTools(p.customTools);
          break;
        }
        case 'LOAD_DESIGN': {
          if (data.payload?.design?.body) {
            setDesign(data.payload.design);
            setSelected(null);
          }
          break;
        }
        case 'SET_MERGE_TAGS': {
          if (data.payload?.mergeTags) setMergeTags(data.payload.mergeTags);
          break;
        }
        case 'REGISTER_TOOL': {
          if (data.payload?.tool?.name) {
            setCustomTools((prev) => [
              ...prev.filter((t) => t.name !== data.payload.tool.name),
              data.payload.tool,
            ]);
          }
          break;
        }
        case 'SAVE_DESIGN': {
          window.parent.postMessage(
            {
              source: 'aeoral-editor',
              type: 'RESPONSE',
              requestId: data.requestId,
              payload: designRef.current,
            },
            '*'
          );
          break;
        }
        case 'EXPORT_HTML': {
          try {
            const compiled = await compileCurrentDesign();
            window.parent.postMessage(
              {
                source: 'aeoral-editor',
                type: 'RESPONSE',
                requestId: data.requestId,
                payload: { design: designRef.current, html: compiled.html, mjml: compiled.mjml },
              },
              '*'
            );
          } catch {
            window.parent.postMessage(
              {
                source: 'aeoral-editor',
                type: 'RESPONSE',
                requestId: data.requestId,
                payload: { design: designRef.current, html: '', error: 'Compile failed' },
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
  }, [embedMode, compileCurrentDesign]);

  const insertBlockAt = (type: string, rowIdx: number, colIdx: number, index?: number) => {
    const newBlock = createBlock(type);
    commitDesign((d) => {
      if (d.body.rows.length === 0) d.body.rows.push(createRow([1]));
      const rIdx = Math.min(rowIdx, d.body.rows.length - 1);
      const row = d.body.rows[rIdx];
      const cIdx = Math.min(colIdx, row.columns.length - 1);
      const col = row.columns[cIdx];
      const at = index !== undefined ? index : col.contents.length;
      col.contents.splice(at, 0, newBlock);
      setSelected({ rowIdx: rIdx, colIdx: cIdx, contentIdx: at });
      return d;
    });
  };

  const addBlockToSelectedColumn = (type: string) => {
    const rIdx = selected ? selected.rowIdx : Math.max(0, design.body.rows.length - 1);
    const cIdx = selected?.colIdx ?? 0;
    const at = selected?.contentIdx !== undefined ? selected.contentIdx + 1 : undefined;
    insertBlockAt(type, rIdx, cIdx, at);
  };

  const addRowAt = (cells: number[], atIndex?: number) => {
    commitDesign((d) => {
      const row = createRow(cells);
      const idx = atIndex !== undefined ? atIndex : d.body.rows.length;
      d.body.rows.splice(idx, 0, row);
      setSelected({ rowIdx: idx, colIdx: 0 });
      return d;
    });
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveDragType((event.active.data.current?.blockType as string) || null);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveDragType(null);
    const blockType = event.active.data.current?.blockType as string | undefined;
    const overId = event.over?.id ? String(event.over.id) : null;
    if (!blockType || !overId) return;
    if (overId.startsWith('col:')) {
      const [, rStr, cStr] = overId.split(':');
      insertBlockAt(blockType, Number(rStr), Number(cStr));
    }
  };

  const moveBlock = (rIdx: number, cIdx: number, idx: number, dir: -1 | 1) => {
    commitDesign((d) => {
      const contents = d.body.rows[rIdx]?.columns[cIdx]?.contents;
      if (!contents) return d;
      const target = idx + dir;
      if (target < 0 || target >= contents.length) return d;
      const [item] = contents.splice(idx, 1);
      contents.splice(target, 0, item);
      setSelected({ rowIdx: rIdx, colIdx: cIdx, contentIdx: target });
      return d;
    });
  };

  const duplicateBlock = (rIdx: number, cIdx: number, idx: number) => {
    commitDesign((d) => {
      const contents = d.body.rows[rIdx]?.columns[cIdx]?.contents;
      if (!contents) return d;
      const copy = structuredClone(contents[idx]);
      copy.id = `${copy.id || 'blk'}_copy_${Date.now().toString(36)}`;
      contents.splice(idx + 1, 0, copy);
      setSelected({ rowIdx: rIdx, colIdx: cIdx, contentIdx: idx + 1 });
      return d;
    });
  };

  const deleteBlock = (rIdx: number, cIdx: number, idx: number) => {
    commitDesign((d) => {
      d.body.rows[rIdx]?.columns[cIdx]?.contents.splice(idx, 1);
      setSelected({ rowIdx: rIdx, colIdx: cIdx });
      return d;
    });
  };

  const deleteRow = (rIdx: number) => {
    commitDesign((d) => {
      d.body.rows.splice(rIdx, 1);
      setSelected(null);
      return d;
    });
  };

  const selectedBlock: UnlayerContent | null = useMemo(() => {
    if (!selected || selected.colIdx === undefined || selected.contentIdx === undefined) {
      return null;
    }
    return (
      design.body.rows[selected.rowIdx]?.columns[selected.colIdx]?.contents[
        selected.contentIdx
      ] || null
    );
  }, [design, selected]);

  const selectedRow: UnlayerRow | null = useMemo(() => {
    if (!selected) return null;
    return design.body.rows[selected.rowIdx] || null;
  }, [design, selected]);

  const updateBlockAt = useCallback(
    (rIdx: number, cIdx: number, bIdx: number, patch: Record<string, unknown>) => {
      commitDesign((d) => {
        const blk = d.body.rows[rIdx]?.columns[cIdx]?.contents[bIdx];
        if (!blk) return d;
        blk.values = { ...blk.values, ...patch };
        return d;
      });
    },
    [commitDesign]
  );

  const updateSelectedBlock = (patch: Record<string, unknown>) => {
    if (!selected || selected.colIdx === undefined || selected.contentIdx === undefined) return;
    updateBlockAt(selected.rowIdx, selected.colIdx, selected.contentIdx, patch);
  };

  const handleUploadImage = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/assets/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      if (selectedBlock && (selectedBlock.type === 'image' || selectedBlock.type === 'gif' || selectedBlock.type === 'card')) {
        updateSelectedBlock({ src: { ...selectedBlock.values.src, url: data.url } });
      }
      flash(`Uploaded to ${data.storage.toUpperCase()} CDN`);
    } catch (e) {
      flash(e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleMirrorImages = async () => {
    try {
      flash('Mirroring external images...');
      const res = await fetch('/api/assets/mirror', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ design }),
      });
      const data = await res.json();
      if (data.design) {
        commitDesign(() => data.design);
        flash(`Mirrored ${data.mirroredCount || 0} image(s) to CDN`);
      }
    } catch {
      flash('Failed to mirror images');
    }
  };

  const handlePreviewHtml = async () => {
    try {
      const res = await compileCurrentDesign();
      setPreviewHtml(res.html);
      setPreviewOpen(true);
    } catch {
      flash('Failed to compile HTML');
    }
  };

  const handleSaveExport = async () => {
    try {
      const res = await compileCurrentDesign();
      await navigator.clipboard?.writeText(res.html).catch(() => {});
      flash('Compiled HTML copied & design saved');
    } catch {
      flash('Save failed');
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(design, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'email-design.json';
    a.click();
  };

  const handleImportJson = () => {
    try {
      const parsed = JSON.parse(importText) as UnlayerDesign;
      if (!parsed?.body?.rows) throw new Error('Missing body.rows');
      commitDesign(() => parsed);
      setImportOpen(false);
      setImportText('');
      setSelected(null);
      flash('Imported Unlayer JSON');
    } catch (e) {
      flash(e instanceof Error ? e.message : 'Invalid JSON');
    }
  };

  const canvasWidth =
    viewport === 'mobile'
      ? '375px'
      : viewport === 'tablet'
        ? '480px'
        : design.body.values.contentWidth || '600px';

  return (
    <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="flex h-screen flex-col bg-[#f8fafc] text-slate-900 select-none">
        {/* Clean White Top Bar (matching reference screenshot) */}
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-5">
          {/* Left Tabs: Blocks | Templates | Style | Settings */}
          <div className="flex h-full items-center gap-6">
            {(
              [
                { id: 'blocks', label: 'Blocks' },
                { id: 'templates', label: 'Templates' },
                { id: 'style', label: 'Style' },
                { id: 'settings', label: 'Settings' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setLeftTab(t.id)}
                className={`relative flex h-full items-center text-[13px] font-medium transition ${
                  leftTab === t.id ? 'text-[#0D9488]' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.label}
                {leftTab === t.id && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] rounded-full bg-[#0D9488]" />
                )}
              </button>
            ))}
          </div>

          {/* Center Viewport Switcher */}
          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            {(
              [
                { id: 'desktop', icon: Monitor, label: 'Desktop' },
                { id: 'tablet', icon: Tablet, label: 'Tablet' },
                { id: 'mobile', icon: Smartphone, label: 'Mobile' },
              ] as const
            ).map((vp) => {
              const Icon = vp.icon;
              return (
                <button
                  key={vp.id}
                  onClick={() => setViewport(vp.id)}
                  title={vp.label}
                  className={`rounded-md px-2.5 py-1.5 transition ${
                    viewport === vp.id
                      ? 'bg-[#ccfbf1] text-[#0F766E] shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </button>
              );
            })}
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            {statusMsg && (
              <span className="rounded-full bg-teal-50 px-2.5 py-1 text-xs font-medium text-[#0F766E]">
                {statusMsg}
              </span>
            )}
            <button
              onClick={undo}
              disabled={history.length === 0}
              className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
              title="Undo"
            >
              <Undo2 className="h-4 w-4" />
            </button>
            <button
              onClick={redo}
              disabled={redoStack.length === 0}
              className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
              title="Redo"
            >
              <Redo2 className="h-4 w-4" />
            </button>
            <button
              onClick={handlePreviewHtml}
              className="ml-1 flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Eye className="h-3.5 w-3.5" /> Preview
            </button>
            <button
              onClick={handleSaveExport}
              className="rounded-lg bg-[#0F766E] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0D9488]"
            >
              Save
            </button>
          </div>
        </header>

        {/* 3-Pane Body */}
        <div className="flex min-h-0 flex-1">
          {/* Left Panel */}
          <aside className="flex w-[280px] shrink-0 flex-col border-r border-slate-200 bg-white">
            <div className="flex-1 overflow-y-auto p-4">
              {leftTab === 'blocks' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-3 gap-2.5">
                    {BLOCK_TILES.map((tile) => (
                      <DraggableBlockTile
                        key={tile.type}
                        type={tile.type}
                        label={tile.label}
                        Icon={tile.icon}
                        onClick={() => addBlockToSelectedColumn(tile.type)}
                      />
                    ))}
                    {customTools.map((tool) => (
                      <DraggableBlockTile
                        key={tool.name}
                        type={tool.name}
                        label={tool.label}
                        Icon={Sparkles}
                        isCustom
                        onClick={() => addBlockToSelectedColumn(tool.name)}
                      />
                    ))}
                  </div>

                  <div className="border-t border-slate-100 pt-4">
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Column Rows
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {ROW_LAYOUTS.map((layout) => (
                        <button
                          key={layout.label}
                          onClick={() => addRowAt(layout.cells)}
                          className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-2 text-[11px] font-medium text-slate-700 hover:border-[#0D9488] hover:text-[#0F766E]"
                        >
                          <Columns className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{layout.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {leftTab === 'templates' && (
                <div className="space-y-3">
                  <button
                    onClick={() => setImportOpen(true)}
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#0D9488] bg-teal-50/50 py-2.5 text-xs font-semibold text-[#0F766E] hover:bg-teal-50"
                  >
                    <Upload className="h-3.5 w-3.5" /> Import Unlayer JSON
                  </button>

                  {EMAIL_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      onClick={() => {
                        commitDesign(() => structuredClone(tpl.design));
                        setSelected(null);
                        flash(`Loaded "${tpl.name}"`);
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-white p-3 text-left transition hover:border-[#0D9488] hover:shadow-sm"
                    >
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-900">{tpl.name}</span>
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-medium text-white"
                          style={{ backgroundColor: tpl.accent }}
                        >
                          {tpl.category}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500">{tpl.description}</p>
                    </button>
                  ))}
                </div>
              )}

              {leftTab === 'style' && (
                <div className="space-y-4">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Canvas Background
                    </label>
                    <div className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5">
                      <input
                        type="color"
                        value={design.body.values.backgroundColor || '#f8fafc'}
                        onChange={(e) =>
                          commitDesign((d) => {
                            d.body.values.backgroundColor = e.target.value;
                            return d;
                          })
                        }
                        className="h-5 w-6 cursor-pointer rounded border-0 bg-transparent"
                      />
                      <span className="font-mono text-xs text-slate-600">
                        {design.body.values.backgroundColor || '#f8fafc'}
                      </span>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Content Width
                    </label>
                    <input
                      type="text"
                      value={design.body.values.contentWidth || '600px'}
                      onChange={(e) =>
                        commitDesign((d) => {
                          d.body.values.contentWidth = e.target.value;
                          return d;
                        })
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Default Font
                    </label>
                    <select
                      value={design.body.values.fontFamily?.label || 'Inter'}
                      onChange={(e) => {
                        const found = FONT_OPTIONS.find((f) => f.label === e.target.value);
                        if (found) {
                          commitDesign((d) => {
                            d.body.values.fontFamily = found;
                            return d;
                          });
                        }
                      }}
                      className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                    >
                      {FONT_OPTIONS.map((f) => (
                        <option key={f.label} value={f.label}>
                          {f.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Preheader Text
                    </label>
                    <input
                      type="text"
                      value={design.body.values.preheaderText || ''}
                      onChange={(e) =>
                        commitDesign((d) => {
                          d.body.values.preheaderText = e.target.value;
                          return d;
                        })
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                    />
                  </div>
                </div>
              )}

              {leftTab === 'settings' && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-slate-800">Unlayer &amp; CDN Tools</p>
                    <button
                      onClick={handleMirrorImages}
                      className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Link2 className="h-3.5 w-3.5" /> Mirror Images to CDN
                    </button>
                    <button
                      onClick={handleExportJson}
                      className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Download className="h-3.5 w-3.5" /> Export Unlayer JSON
                    </button>
                    {!embedMode && (
                      <button
                        onClick={() => setEmbedModalOpen(true)}
                        className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        <Code2 className="h-3.5 w-3.5" /> Embed SDK Snippet
                      </button>
                    )}
                  </div>

                  <div className="border-t border-slate-100 pt-3">
                    <p className="mb-2 text-xs font-semibold text-slate-800">Merge Tags</p>
                    <div className="space-y-1.5">
                      {Object.entries(mergeTags).map(([k, t]) => (
                        <button
                          key={k}
                          onClick={() => {
                            navigator.clipboard?.writeText(t.value);
                            flash(`Copied ${t.value}`);
                          }}
                          className="flex w-full items-center justify-between rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs hover:bg-slate-50"
                        >
                          <span className="text-slate-700">{t.name}</span>
                          <code className="text-[11px] text-[#0F766E]">{t.value}</code>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </aside>

          {/* Center Canvas */}
          <main
            className="flex-1 overflow-y-auto px-6 py-8"
            style={{ backgroundColor: design.body.values.backgroundColor || '#f8fafc' }}
            onClick={() => setSelected(null)}
          >
            <div
              className="mx-auto overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-slate-200/80 transition-all duration-200"
              style={{ width: canvasWidth, maxWidth: '100%' }}
            >
              {design.body.rows.length === 0 && (
                <div className="p-14 text-center">
                  <LayoutTemplate className="mx-auto mb-2 h-8 w-8 text-slate-300" />
                  <p className="text-sm font-medium text-slate-600">Start with a row or template</p>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      addRowAt([1]);
                    }}
                    className="mt-3 inline-flex items-center gap-1 rounded-lg bg-[#0F766E] px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Row
                  </button>
                </div>
              )}

              {design.body.rows.map((row, rIdx) => {
                const isRowSelected =
                  selected?.rowIdx === rIdx && selected.contentIdx === undefined;
                const totalCells = row.cells.reduce((a, b) => a + b, 0) || 1;

                return (
                  <div
                    key={row.id || rIdx}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelected({ rowIdx: rIdx, colIdx: 0 });
                    }}
                    className={`group/row relative transition ${
                      isRowSelected
                        ? 'ring-2 ring-inset ring-[#0D9488]'
                        : 'hover:ring-1 hover:ring-inset hover:ring-[#0D9488]/60'
                    }`}
                    style={{
                      backgroundColor:
                        row.values?.columnsBackgroundColor ||
                        row.values?.backgroundColor ||
                        '#ffffff',
                      padding: row.values?.padding || '16px 20px',
                    }}
                  >
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteRow(rIdx);
                      }}
                      className="absolute right-2 top-2 z-20 hidden rounded bg-white p-1 text-red-600 shadow ring-1 ring-slate-200 group-hover/row:block"
                      title="Delete Row"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>

                    <div className="flex flex-wrap">
                      {row.columns.map((col, cIdx) => {
                        const pct =
                          viewport === 'mobile'
                            ? '100%'
                            : `${((row.cells[cIdx] || 1) / totalCells) * 100}%`;

                        return (
                          <DroppableColumn
                            key={col.id || cIdx}
                            id={`col:${rIdx}:${cIdx}`}
                            widthPct={pct}
                            isDraggingAny={Boolean(activeDragType)}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelected({ rowIdx: rIdx, colIdx: cIdx });
                            }}
                          >
                            {col.contents.length === 0 && (
                              <div className="m-1 rounded border border-dashed border-slate-300 p-4 text-center text-[11px] text-slate-400">
                                Drop block here
                              </div>
                            )}

                            {col.contents.map((blk, bIdx) => {
                              const hiddenOn = (blk.values.hideOn as Record<string, boolean>) || {};
                              if (hiddenOn[viewport]) return null;

                              const isBlkSelected =
                                selected?.rowIdx === rIdx &&
                                selected?.colIdx === cIdx &&
                                selected?.contentIdx === bIdx;

                              return (
                                <div
                                  key={blk.id || bIdx}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelected({ rowIdx: rIdx, colIdx: cIdx, contentIdx: bIdx });
                                  }}
                                  className={`relative cursor-pointer transition ${
                                    isBlkSelected
                                      ? 'ring-2 ring-[#0D9488]'
                                      : 'hover:ring-1 hover:ring-[#0D9488]/50'
                                  }`}
                                  style={{ padding: blk.values.containerPadding || '10px' }}
                                >
                                  {isBlkSelected && (
                                    <div className="absolute -top-6 right-0 z-20 flex items-center gap-0.5 rounded bg-[#0F766E] px-1.5 py-0.5 text-white shadow">
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          moveBlock(rIdx, cIdx, bIdx, -1);
                                        }}
                                        className="p-0.5 hover:bg-teal-700"
                                      >
                                        <ArrowUp className="h-3 w-3" />
                                      </button>
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          moveBlock(rIdx, cIdx, bIdx, 1);
                                        }}
                                        className="p-0.5 hover:bg-teal-700"
                                      >
                                        <ArrowDown className="h-3 w-3" />
                                      </button>
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          duplicateBlock(rIdx, cIdx, bIdx);
                                        }}
                                        className="p-0.5 hover:bg-teal-700"
                                      >
                                        <Copy className="h-3 w-3" />
                                      </button>
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          deleteBlock(rIdx, cIdx, bIdx);
                                        }}
                                        className="p-0.5 hover:bg-red-600"
                                      >
                                        <Trash2 className="h-3 w-3" />
                                      </button>
                                    </div>
                                  )}

                                  <BlockPreview
                                    block={blk}
                                    onInlineChange={(patch) =>
                                      updateBlockAt(rIdx, cIdx, bIdx, patch)
                                    }
                                  />
                                </div>
                              );
                            })}
                          </DroppableColumn>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </main>

          {/* Right Inspector Panel (Content | Style | Settings) */}
          <aside className="flex w-[310px] shrink-0 flex-col border-l border-slate-200 bg-white">
            <div className="flex h-11 shrink-0 items-center justify-around border-b border-slate-200 px-3">
              {(['content', 'style', 'settings'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setRightTab(tab)}
                  className={`relative flex h-full items-center px-2 text-xs font-medium capitalize transition ${
                    rightTab === tab ? 'text-[#0D9488]' : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {tab}
                  {rightTab === tab && (
                    <span className="absolute bottom-0 left-0 right-0 h-[2px] rounded-full bg-[#0D9488]" />
                  )}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {!selectedBlock && !selectedRow && (
                <p className="text-xs text-slate-400">
                  Click any block or row on the canvas to edit its properties.
                </p>
              )}

              {selectedBlock && rightTab === 'content' && (
                <div className="space-y-4">
                  {(selectedBlock.type === 'heading' ||
                    selectedBlock.type === 'text' ||
                    selectedBlock.type === 'footer') && (
                    <>
                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-slate-600">
                          Text
                        </label>
                        <div className="overflow-hidden rounded-lg border border-slate-200">
                          <div className="flex items-center gap-1 border-b border-slate-200 bg-slate-50 px-2 py-1.5 text-slate-600">
                            <button
                              type="button"
                              onClick={() =>
                                updateSelectedBlock({
                                  text: `<b>${selectedBlock.values.text || ''}</b>`,
                                })
                              }
                              className="rounded p-1 hover:bg-slate-200"
                            >
                              <Bold className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateSelectedBlock({
                                  text: `<i>${selectedBlock.values.text || ''}</i>`,
                                })
                              }
                              className="rounded p-1 hover:bg-slate-200"
                            >
                              <Italic className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateSelectedBlock({
                                  text: `<u>${selectedBlock.values.text || ''}</u>`,
                                })
                              }
                              className="rounded p-1 hover:bg-slate-200"
                            >
                              <Underline className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateSelectedBlock({
                                  text: `${selectedBlock.values.text || ''} {{customer_name}}`,
                                })
                              }
                              className="ml-auto rounded bg-teal-50 px-1.5 py-0.5 text-[10px] font-medium text-[#0F766E]"
                            >
                              +Tag
                            </button>
                          </div>
                          <textarea
                            rows={4}
                            value={selectedBlock.values.text || ''}
                            onChange={(e) => updateSelectedBlock({ text: e.target.value })}
                            className="w-full p-2.5 text-xs text-slate-800 focus:outline-none"
                          />
                        </div>
                      </div>
                    </>
                  )}

                  {selectedBlock.type === 'table' && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <label className="text-xs font-medium text-slate-700">Table Structure</label>
                        <div className="flex flex-wrap gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              const rows = structuredClone(
                                (selectedBlock.values.tableRows as string[][]) || [['Col 1', 'Col 2']]
                              );
                              rows.push(Array(rows[0]?.length || 2).fill('Value'));
                              updateSelectedBlock({ tableRows: rows });
                            }}
                            className="rounded bg-teal-50 px-2 py-0.5 text-[11px] font-medium text-[#0F766E] hover:bg-teal-100"
                          >
                            + Row
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const rows = structuredClone(
                                (selectedBlock.values.tableRows as string[][]) || []
                              );
                              if (rows.length > 1) {
                                rows.pop();
                                updateSelectedBlock({ tableRows: rows });
                              }
                            }}
                            className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-200"
                          >
                            - Row
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const rows = structuredClone(
                                (selectedBlock.values.tableRows as string[][]) || [['Col 1']]
                              );
                              const next = rows.map((r, i) => [
                                ...r,
                                i === 0 ? `Col ${r.length + 1}` : 'Value',
                              ]);
                              updateSelectedBlock({ tableRows: next });
                            }}
                            className="rounded bg-teal-50 px-2 py-0.5 text-[11px] font-medium text-[#0F766E] hover:bg-teal-100"
                          >
                            + Col
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const rows = structuredClone(
                                (selectedBlock.values.tableRows as string[][]) || []
                              );
                              if ((rows[0]?.length || 0) > 1) {
                                updateSelectedBlock({ tableRows: rows.map((r) => r.slice(0, -1)) });
                              }
                            }}
                            className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-200"
                          >
                            - Col
                          </button>
                        </div>
                      </div>
                      <div className="space-y-1.5 overflow-x-auto">
                        {((selectedBlock.values.tableRows as string[][]) || []).map((row, rI) => (
                          <div key={rI} className="flex gap-1">
                            {row.map((cell, cI) => (
                              <input
                                key={cI}
                                value={cell}
                                onChange={(e) => {
                                  const rows = structuredClone(
                                    selectedBlock.values.tableRows as string[][]
                                  );
                                  rows[rI][cI] = e.target.value;
                                  updateSelectedBlock({ tableRows: rows });
                                }}
                                className={`min-w-[60px] flex-1 rounded border border-slate-200 px-1.5 py-1 text-[11px] ${
                                  rI === 0 ? 'bg-slate-50 font-semibold' : ''
                                }`}
                              />
                            ))}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedBlock.type === 'card' && (
                    <div className="space-y-2.5">
                      <div>
                        <label className="mb-1 block text-xs text-slate-600">Title</label>
                        <input
                          type="text"
                          value={String(selectedBlock.values.cardTitle || '')}
                          onChange={(e) => updateSelectedBlock({ cardTitle: e.target.value })}
                          className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-slate-600">Price (optional)</label>
                        <input
                          type="text"
                          value={String(selectedBlock.values.cardPrice || '')}
                          onChange={(e) => updateSelectedBlock({ cardPrice: e.target.value })}
                          className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-slate-600">Description</label>
                        <textarea
                          rows={2}
                          value={String(selectedBlock.values.cardBody || '')}
                          onChange={(e) => updateSelectedBlock({ cardBody: e.target.value })}
                          className="w-full rounded-lg border border-slate-200 p-2 text-xs"
                        />
                      </div>
                    </div>
                  )}

                  {selectedBlock.type === 'list' && (
                    <div>
                      <label className="mb-1 block text-xs text-slate-600">
                        List Items (one per line)
                      </label>
                      <textarea
                        rows={5}
                        value={((selectedBlock.values.listItems as string[]) || []).join('\n')}
                        onChange={(e) =>
                          updateSelectedBlock({ listItems: e.target.value.split('\n') })
                        }
                        className="w-full rounded-lg border border-slate-200 p-2 text-xs"
                      />
                    </div>
                  )}

                  {selectedBlock.type === 'header' && (
                    <div>
                      <label className="mb-1 block text-xs text-slate-600">Brand Name</label>
                      <input
                        type="text"
                        value={String(selectedBlock.values.brandName || '')}
                        onChange={(e) => updateSelectedBlock({ brandName: e.target.value })}
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  )}

                  {selectedBlock.type === 'button' && (
                    <div className="space-y-2.5">
                      <div>
                        <label className="mb-1 block text-xs text-slate-600">Button Label</label>
                        <input
                          type="text"
                          value={selectedBlock.values.text || ''}
                          onChange={(e) => updateSelectedBlock({ text: e.target.value })}
                          className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-slate-600">URL</label>
                        <input
                          type="text"
                          value={selectedBlock.values.href?.values?.href || ''}
                          onChange={(e) =>
                            updateSelectedBlock({
                              href: { name: 'web', values: { href: e.target.value, target: '_blank' } },
                            })
                          }
                          className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                        />
                      </div>
                    </div>
                  )}

                  {(selectedBlock.type === 'image' || selectedBlock.type === 'gif') && (
                    <div className="space-y-2.5">
                      <div>
                        <label className="mb-1 block text-xs text-slate-600">Image / GIF URL</label>
                        <input
                          type="text"
                          value={selectedBlock.values.src?.url || ''}
                          onChange={(e) =>
                            updateSelectedBlock({
                              src: { ...selectedBlock.values.src, url: e.target.value },
                            })
                          }
                          className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#0D9488] bg-teal-50/50 py-2 text-xs font-medium text-[#0F766E]">
                        <Upload className="h-3.5 w-3.5" />
                        {uploading ? 'Uploading...' : 'Upload to CDN'}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleUploadImage(f);
                          }}
                        />
                      </label>
                    </div>
                  )}

                  {selectedBlock.type === 'html' && (
                    <div>
                      <label className="mb-1 block text-xs text-slate-600">Raw HTML</label>
                      <textarea
                        rows={6}
                        value={selectedBlock.values.html || ''}
                        onChange={(e) => updateSelectedBlock({ html: e.target.value })}
                        className="w-full rounded-lg border border-slate-200 p-2 font-mono text-xs"
                      />
                    </div>
                  )}

                  {/* Font / Size / Color / Align rows matching reference screenshot */}
                  <div className="space-y-3 border-t border-slate-100 pt-3">
                    <div className="grid grid-cols-[64px_1fr] items-center gap-2">
                      <span className="text-xs text-slate-500">Font</span>
                      <select
                        value={selectedBlock.values.fontFamily?.label || 'Inter'}
                        onChange={(e) => {
                          const f = FONT_OPTIONS.find((x) => x.label === e.target.value);
                          if (f) updateSelectedBlock({ fontFamily: f });
                        }}
                        className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                      >
                        {FONT_OPTIONS.map((f) => (
                          <option key={f.label} value={f.label}>
                            {f.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-[64px_1fr] items-center gap-2">
                      <span className="text-xs text-slate-500">Size</span>
                      <div className="flex items-center rounded-lg border border-slate-200 px-2.5 py-1.5">
                        <input
                          type="text"
                          value={String(selectedBlock.values.fontSize || '15px').replace('px', '')}
                          onChange={(e) =>
                            updateSelectedBlock({
                              fontSize: `${e.target.value.replace(/[^0-9]/g, '') || '15'}px`,
                            })
                          }
                          className="w-full text-xs focus:outline-none"
                        />
                        <span className="text-xs text-slate-400">px</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-[64px_1fr] items-center gap-2">
                      <span className="text-xs text-slate-500">Color</span>
                      <div className="flex items-center gap-2 rounded-lg border border-slate-200 px-2 py-1">
                        <input
                          type="color"
                          value={selectedBlock.values.color || '#0F172A'}
                          onChange={(e) => updateSelectedBlock({ color: e.target.value })}
                          className="h-5 w-6 cursor-pointer rounded border-0 bg-transparent"
                        />
                        <input
                          type="text"
                          value={selectedBlock.values.color || '#0F172A'}
                          onChange={(e) => updateSelectedBlock({ color: e.target.value })}
                          className="w-full font-mono text-xs focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-[64px_1fr] items-center gap-2">
                      <span className="text-xs text-slate-500">Align</span>
                      <div className="flex rounded-lg border border-slate-200 p-0.5">
                        {(
                          [
                            { id: 'left', icon: AlignLeft },
                            { id: 'center', icon: AlignCenter },
                            { id: 'right', icon: AlignRight },
                            { id: 'justify', icon: AlignJustify },
                          ] as const
                        ).map((a) => {
                          const Icon = a.icon;
                          return (
                            <button
                              key={a.id}
                              onClick={() => updateSelectedBlock({ textAlign: a.id })}
                              className={`flex-1 rounded-md py-1 ${
                                selectedBlock.values.textAlign === a.id
                                  ? 'bg-[#ccfbf1] text-[#0F766E]'
                                  : 'text-slate-500 hover:text-slate-800'
                              }`}
                            >
                              <Icon className="mx-auto h-3.5 w-3.5" />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {selectedBlock && rightTab === 'style' && (
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs text-slate-600">Container Padding</label>
                    <input
                      type="text"
                      value={selectedBlock.values.containerPadding || '10px'}
                      onChange={(e) => updateSelectedBlock({ containerPadding: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  {selectedBlock.type === 'button' && (
                    <div>
                      <label className="mb-1 block text-xs text-slate-600">
                        Button Background
                      </label>
                      <input
                        type="color"
                        value={selectedBlock.values.buttonColors?.backgroundColor || '#0d9488'}
                        onChange={(e) =>
                          updateSelectedBlock({
                            buttonColors: {
                              ...selectedBlock.values.buttonColors,
                              backgroundColor: e.target.value,
                            },
                          })
                        }
                        className="h-8 w-full rounded-lg border border-slate-200"
                      />
                    </div>
                  )}
                  {selectedBlock.type === 'spacer' && (
                    <div>
                      <label className="mb-1 block text-xs text-slate-600">Spacer Height</label>
                      <input
                        type="text"
                        value={selectedBlock.values.height || '24px'}
                        onChange={(e) => updateSelectedBlock({ height: e.target.value })}
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  )}
                </div>
              )}

              {selectedBlock && rightTab === 'settings' && (
                <div className="space-y-4">
                  {/* Show on (Desktop | Tablet | Mobile) matching screenshot */}
                  <div className="grid grid-cols-[64px_1fr] items-center gap-2">
                    <span className="text-xs text-slate-500">Show on</span>
                    <div className="flex rounded-lg border border-slate-200 p-0.5">
                      {(
                        [
                          { id: 'desktop', icon: Monitor },
                          { id: 'tablet', icon: Tablet },
                          { id: 'mobile', icon: Smartphone },
                        ] as const
                      ).map((dev) => {
                        const Icon = dev.icon;
                        const hiddenOn =
                          (selectedBlock.values.hideOn as Record<string, boolean>) || {};
                        const isVisible = !hiddenOn[dev.id];
                        return (
                          <button
                            key={dev.id}
                            onClick={() =>
                              updateSelectedBlock({
                                hideOn: { ...hiddenOn, [dev.id]: isVisible },
                              })
                            }
                            className={`flex-1 rounded-md py-1.5 ${
                              isVisible
                                ? 'bg-[#ccfbf1] text-[#0F766E]'
                                : 'text-slate-400 hover:text-slate-700'
                            }`}
                          >
                            <Icon className="mx-auto h-3.5 w-3.5" />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="border-t border-slate-100 pt-3">
                    <label className="mb-1.5 block text-xs font-medium text-slate-700">
                      Display Condition
                    </label>
                    <input
                      type="text"
                      placeholder="Before (e.g. {% if vip %})"
                      value={selectedBlock.values.displayCondition?.before || ''}
                      onChange={(e) =>
                        updateSelectedBlock({
                          displayCondition: {
                            ...selectedBlock.values.displayCondition,
                            before: e.target.value,
                          },
                        })
                      }
                      className="mb-1.5 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-[11px]"
                    />
                    <input
                      type="text"
                      placeholder="After (e.g. {% endif %})"
                      value={selectedBlock.values.displayCondition?.after || ''}
                      onChange={(e) =>
                        updateSelectedBlock({
                          displayCondition: {
                            ...selectedBlock.values.displayCondition,
                            after: e.target.value,
                          },
                        })
                      }
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-[11px]"
                    />
                  </div>
                </div>
              )}

              {!selectedBlock && selectedRow && (
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-slate-700">Row Settings</p>
                  <div>
                    <label className="mb-1 block text-xs text-slate-600">Background</label>
                    <input
                      type="color"
                      value={selectedRow.values?.columnsBackgroundColor || '#ffffff'}
                      onChange={(e) =>
                        commitDesign((d) => {
                          const r = d.body.rows[selected!.rowIdx];
                          if (r) r.values = { ...r.values, columnsBackgroundColor: e.target.value };
                          return d;
                        })
                      }
                      className="h-8 w-full rounded-lg border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-600">Padding</label>
                    <input
                      type="text"
                      value={selectedRow.values?.padding || '16px 20px'}
                      onChange={(e) =>
                        commitDesign((d) => {
                          const r = d.body.rows[selected!.rowIdx];
                          if (r) r.values = { ...r.values, padding: e.target.value };
                          return d;
                        })
                      }
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>

        <DragOverlay>
          {activeDragType && (
            <div className="rounded-lg border border-[#0D9488] bg-white px-4 py-2 text-xs font-semibold text-[#0F766E] shadow-lg">
              Drop {activeDragType}
            </div>
          )}
        </DragOverlay>

        {importOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-xl rounded-xl bg-white p-5 shadow-xl">
              <h3 className="mb-2 text-sm font-bold">Import Unlayer Design JSON</h3>
              <textarea
                rows={10}
                placeholder='Paste Unlayer JSON here ({ "body": { "rows": [...] } })'
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-2 font-mono text-xs"
              />
              <div className="mt-3 flex justify-end gap-2">
                <button
                  onClick={() => setImportOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleImportJson}
                  className="rounded-lg bg-[#0F766E] px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Load Design
                </button>
              </div>
            </div>
          </div>
        )}

        {previewOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="flex h-[85vh] w-full max-w-4xl flex-col rounded-xl bg-white p-5 shadow-xl">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold">Compiled Email-Safe HTML</h3>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(previewHtml);
                      flash('Copied compiled HTML');
                    }}
                    className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-medium"
                  >
                    Copy HTML
                  </button>
                  <button
                    onClick={() => setPreviewOpen(false)}
                    className="rounded-lg bg-slate-900 px-3 py-1 text-xs font-semibold text-white"
                  >
                    Close
                  </button>
                </div>
              </div>
              <iframe
                title="Compiled HTML Preview"
                sandbox=""
                srcDoc={previewHtml}
                className="flex-1 rounded-lg border border-slate-200 bg-white"
              />
            </div>
          </div>
        )}

        {embedModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-2xl rounded-xl bg-white p-5 shadow-xl">
              <h3 className="mb-2 text-sm font-bold">Embed in Any Site (Unlayer-Compatible SDK)</h3>
              <pre className="overflow-x-auto rounded-lg bg-slate-900 p-4 text-xs text-slate-100">
{`<div id="editor-container" style="height: 720px;"></div>
<script src="https://editor.aeoral.com/embed.js"></script>
<script>
  unlayer.init({
    id: 'editor-container',
    projectId: 1,
    displayMode: 'email'
  });

  // unlayer.loadDesign(unlayerJson);
  // unlayer.exportHtml(({ design, html }) => console.log(design, html));
</script>`}
              </pre>
              <div className="mt-4 flex justify-end">
                <button
                  onClick={() => setEmbedModalOpen(false)}
                  className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DndContext>
  );
}

function InlineEditable({
  html,
  style,
  className,
  onCommit,
}: {
  html: string;
  style?: React.CSSProperties;
  className?: string;
  onCommit: (nextHtml: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={ref}
      contentEditable
      suppressContentEditableWarning
      onClick={(e) => e.stopPropagation()}
      onBlur={(e) => {
        const next = e.currentTarget.innerHTML;
        if (next !== html) onCommit(next);
      }}
      style={style}
      className={`outline-none focus:rounded focus:ring-1 focus:ring-[#0D9488]/60 ${className || ''}`}
      dangerouslySetInnerHTML={{ __html: sanitizePreviewHtml(html) }}
    />
  );
}

function BlockPreview({
  block,
  onInlineChange,
}: {
  block: UnlayerContent;
  onInlineChange: (patch: Record<string, unknown>) => void;
}) {
  const v = block.values || {};
  switch (block.type) {
    case 'heading':
      return (
        <InlineEditable
          html={v.text || 'Heading'}
          style={{
            fontSize: v.fontSize || '24px',
            fontWeight: 700,
            color: v.color || '#0f172a',
            textAlign: v.textAlign || 'left',
            lineHeight: v.lineHeight || '120%',
          }}
          onCommit={(text) => onInlineChange({ text })}
        />
      );
    case 'text':
      return (
        <InlineEditable
          html={v.text || 'Write text here...'}
          style={{
            fontSize: v.fontSize || '15px',
            color: v.color || '#475569',
            textAlign: v.textAlign || 'left',
            lineHeight: v.lineHeight || '160%',
          }}
          onCommit={(text) => onInlineChange({ text })}
        />
      );
    case 'image':
    case 'gif':
      return (
        <div style={{ textAlign: v.textAlign || 'center' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={v.src?.url || 'https://placehold.co/600x240'}
            alt={v.altText || ''}
            style={{
              maxWidth: '100%',
              display: 'inline-block',
              borderRadius: v.borderRadius || '8px',
            }}
          />
        </div>
      );
    case 'button':
      return (
        <div style={{ textAlign: v.textAlign || 'center' }}>
          <span
            contentEditable
            suppressContentEditableWarning
            onClick={(e) => e.stopPropagation()}
            onBlur={(e) => {
              const next = e.currentTarget.textContent || 'Button';
              if (next !== v.text) onInlineChange({ text: next });
            }}
            style={{
              display: 'inline-block',
              backgroundColor: v.buttonColors?.backgroundColor || '#0d9488',
              color: v.buttonColors?.color || '#ffffff',
              padding: v.padding || '12px 24px',
              borderRadius: v.borderRadius || '8px',
              fontSize: v.fontSize || '14px',
              fontWeight: 600,
              outline: 'none',
            }}
          >
            {v.text || 'Button'}
          </span>
        </div>
      );
    case 'table': {
      const rows = (v.tableRows as string[][]) || [];
      return (
        <table className="w-full border-collapse text-left text-xs">
          <tbody>
            {rows.map((r, rI) => (
              <tr key={rI} style={{ backgroundColor: rI === 0 ? String(v.headerBg || '#f1f5f9') : '#ffffff' }}>
                {r.map((cell, cI) => (
                  <td
                    key={cI}
                    contentEditable
                    suppressContentEditableWarning
                    onClick={(e) => e.stopPropagation()}
                    onBlur={(e) => {
                      const nextVal = e.currentTarget.textContent || '';
                      if (nextVal !== cell) {
                        const nextRows = structuredClone(rows);
                        nextRows[rI][cI] = nextVal;
                        onInlineChange({ tableRows: nextRows });
                      }
                    }}
                    className="border border-slate-200 px-2.5 py-2 outline-none focus:bg-teal-50/40"
                    style={{ fontWeight: rI === 0 ? 600 : 400 }}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      );
    }
    case 'card':
      return (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          {v.src?.url && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={v.src.url} alt={String(v.cardTitle || '')} className="w-full object-cover" />
          )}
          <div className="p-3">
            <div
              contentEditable
              suppressContentEditableWarning
              onClick={(e) => e.stopPropagation()}
              onBlur={(e) => onInlineChange({ cardTitle: e.currentTarget.textContent || '' })}
              className="text-sm font-bold text-slate-900 outline-none"
            >
              {String(v.cardTitle || 'Card')}
            </div>
            {v.cardPrice ? (
              <div
                contentEditable
                suppressContentEditableWarning
                onClick={(e) => e.stopPropagation()}
                onBlur={(e) => onInlineChange({ cardPrice: e.currentTarget.textContent || '' })}
                className="mt-0.5 text-sm font-semibold text-[#0D9488] outline-none"
              >
                {String(v.cardPrice)}
              </div>
            ) : null}
            <p
              contentEditable
              suppressContentEditableWarning
              onClick={(e) => e.stopPropagation()}
              onBlur={(e) => onInlineChange({ cardBody: e.currentTarget.textContent || '' })}
              className="mt-1 text-xs text-slate-600 outline-none"
            >
              {String(v.cardBody || '')}
            </p>
            <span className="mt-2.5 inline-block rounded-md border border-[#0D9488] px-3 py-1 text-xs font-semibold text-[#0D9488]">
              {String(v.buttonText || 'Shop now')}
            </span>
          </div>
        </div>
      );
    case 'list': {
      const items = (v.listItems as string[]) || [];
      return (
        <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1">
          {items.map((item, idx) => (
            <li
              key={idx}
              contentEditable
              suppressContentEditableWarning
              onClick={(e) => e.stopPropagation()}
              onBlur={(e) => {
                const next = [...items];
                next[idx] = e.currentTarget.textContent || '';
                onInlineChange({ listItems: next });
              }}
              className="outline-none"
            >
              {item}
            </li>
          ))}
        </ul>
      );
    }
    case 'header':
      return (
        <div
          contentEditable
          suppressContentEditableWarning
          onClick={(e) => e.stopPropagation()}
          onBlur={(e) => onInlineChange({ brandName: e.currentTarget.textContent || '' })}
          style={{
            textAlign: v.textAlign || 'center',
            color: v.color || '#0f766e',
            fontWeight: 700,
            fontSize: '13px',
            letterSpacing: '0.08em',
            outline: 'none',
          }}
        >
          {String(v.brandName || 'YOUR BRAND')}
        </div>
      );
    case 'footer':
      return (
        <InlineEditable
          html={v.text || ''}
          style={{
            textAlign: v.textAlign || 'center',
            color: v.color || '#64748b',
            fontSize: '12px',
          }}
          onCommit={(text) => onInlineChange({ text })}
        />
      );
    case 'divider':
      return (
        <hr
          style={{
            border: 'none',
            borderTop: `${v.borderTopWidth || '1px'} ${v.borderTopStyle || 'solid'} ${v.borderTopColor || '#e2e8f0'}`,
            width: v.width || '100%',
          }}
        />
      );
    case 'spacer':
      return (
        <div
          style={{ height: v.height || '24px' }}
          className="flex items-center justify-center bg-slate-50/70 text-[10px] text-slate-400"
        >
          Spacer ({v.height || '24px'})
        </div>
      );
    case 'html':
      return <div dangerouslySetInnerHTML={{ __html: sanitizePreviewHtml(v.html || '') }} />;
    default:
      return (
        <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3 text-center text-xs text-slate-600">
          {block.type} block
        </div>
      );
  }
}
