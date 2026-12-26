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
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Code2,
  Columns,
  Copy,
  Download,
  Eye,
  Heading,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Link2,
  Menu as MenuIcon,
  Minus,
  Monitor,
  MousePointerClick,
  Palette,
  Plus,
  Redo2,
  Share2,
  Smartphone,
  Space,
  Sparkles,
  Timer,
  Trash2,
  Type,
  Undo2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { createBlock, createDefaultDesign, createRow } from '@/lib/default-design';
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

const CONTENT_TILES = [
  { type: 'heading', label: 'Heading', icon: Heading },
  { type: 'text', label: 'Text', icon: Type },
  { type: 'image', label: 'Image', icon: ImageIcon },
  { type: 'button', label: 'Button', icon: MousePointerClick },
  { type: 'divider', label: 'Divider', icon: Minus },
  { type: 'html', label: 'HTML', icon: Code2 },
  { type: 'menu', label: 'Menu', icon: MenuIcon },
  { type: 'social', label: 'Social', icon: Share2 },
  { type: 'video', label: 'Video', icon: Video },
  { type: 'timer', label: 'Timer', icon: Timer },
  { type: 'spacer', label: 'Spacer', icon: Space },
];

const ROW_LAYOUTS = [
  { label: '1 Column', cells: [1] },
  { label: '2 Columns (50/50)', cells: [1, 1] },
  { label: '2 Columns (33/67)', cells: [1, 2] },
  { label: '2 Columns (67/33)', cells: [2, 1] },
  { label: '3 Columns', cells: [1, 1, 1] },
  { label: '4 Columns', cells: [1, 1, 1, 1] },
];

const DEFAULT_MERGE_TAGS: Record<string, MergeTagDefinition> = {
  customer_name: { name: 'Customer Name', value: '{{customer_name}}' },
  tracking_number: { name: 'Tracking Number', value: '{{tracking_number}}' },
  order_id: { name: 'Order ID', value: '{{order_id}}' },
  company_name: { name: 'Company Name', value: '{{company_name}}' },
};

function sanitizePreviewHtml(dirty: string): string {
  if (typeof window === 'undefined') return '';
  return DOMPurify.sanitize(dirty, {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'form'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'onfocus'],
  });
}

function DraggableContentTile({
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
      className={`group flex h-[86px] cursor-grab flex-col items-center justify-center gap-2 rounded border bg-white p-2 text-[12px] font-medium text-slate-700 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition active:cursor-grabbing ${
        isCustom
          ? 'border-purple-200 hover:border-purple-400 hover:shadow-sm'
          : 'border-slate-200/90 hover:border-[#0088ff] hover:shadow-sm'
      } ${isDragging ? 'opacity-40' : ''}`}
    >
      <Icon className="h-5 w-5 text-slate-600 transition group-hover:text-[#0088ff]" />
      <span className="truncate">{label}</span>
    </button>
  );
}

function DroppableColumn({
  id,
  widthPct,
  children,
  onClick,
}: {
  id: string;
  widthPct: string;
  children: React.ReactNode;
  onClick: (e: React.MouseEvent) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div
      ref={setNodeRef}
      onClick={onClick}
      style={{ width: widthPct }}
      className={`min-h-[54px] transition ${
        isOver ? 'bg-blue-50/70 outline-2 outline-dashed outline-[#0088ff]' : ''
      }`}
    >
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
  const [selected, setSelected] = useState<SelectedRef | null>(null);
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [railTab, setRailTab] = useState<'content' | 'blocks' | 'body' | 'images'>('content');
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
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
  );

  const flash = useCallback((msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), 2800);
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
    const blockType = event.active.data.current?.blockType as string | undefined;
    setActiveDragType(blockType || null);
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

  const updateSelectedBlock = (patch: Record<string, unknown>) => {
    if (!selected || selected.colIdx === undefined || selected.contentIdx === undefined) return;
    const { rowIdx, colIdx, contentIdx } = selected;
    commitDesign((d) => {
      const blk = d.body.rows[rowIdx]?.columns[colIdx]?.contents[contentIdx];
      if (!blk) return d;
      blk.values = { ...blk.values, ...patch };
      return d;
    });
  };

  const handleUploadImage = async (file: File, applyToSelected = false) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/assets/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      if (applyToSelected && selectedBlock?.type === 'image') {
        updateSelectedBlock({ src: { ...selectedBlock.values.src, url: data.url } });
      }
      await navigator.clipboard?.writeText(data.url).catch(() => {});
      flash(`Uploaded to ${data.storage.toUpperCase()} CDN (URL copied)`);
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
      flash('Failed to compile MJML');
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

  return (
    <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="flex h-screen flex-col bg-[#f0f1f3] text-slate-900 select-none">
        {/* Top bar (shown in standalone mode) */}
        {!embedMode && (
          <header className="flex h-12 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#0088ff] text-xs font-bold text-white">
                A
              </div>
              <span className="text-sm font-semibold text-slate-900">Aeoral Email Studio</span>
              {statusMsg && (
                <span className="ml-2 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                  {statusMsg}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setImportOpen(true)}
                className="flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Upload className="h-3.5 w-3.5" /> Import JSON
              </button>
              <button
                onClick={handleExportJson}
                className="flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" /> Export JSON
              </button>
              <button
                onClick={handlePreviewHtml}
                className="flex items-center gap-1.5 rounded-md bg-[#0088ff] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0077e6]"
              >
                <Eye className="h-3.5 w-3.5" /> Preview HTML
              </button>
              <button
                onClick={() => setEmbedModalOpen(true)}
                className="flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <Code2 className="h-3.5 w-3.5" /> Embed SDK
              </button>
            </div>
          </header>
        )}

        {/* Unlayer Workspace: Canvas (Left) + Drawer (Right) + Icon Rail (Far Right) */}
        <div className="relative flex min-h-0 flex-1">
          {/* Canvas Area */}
          <main
            className="relative flex-1 overflow-y-auto px-8 py-10"
            style={{
              backgroundColor: design.body.values.backgroundColor || '#f0f1f3',
              backgroundImage:
                'radial-gradient(rgba(148,163,184,0.22) 1px, transparent 1px)',
              backgroundSize: '16px 16px',
            }}
            onClick={() => setSelected(null)}
          >
            {embedMode && statusMsg && (
              <div className="fixed left-4 top-3 z-30 rounded-full bg-slate-900 px-3 py-1 text-xs font-medium text-white shadow">
                {statusMsg}
              </div>
            )}

            <div
              className="mx-auto transition-all duration-200"
              style={{
                width:
                  viewport === 'mobile' ? '375px' : design.body.values.contentWidth || '600px',
                maxWidth: '100%',
              }}
            >
              {design.body.rows.length === 0 && (
                <div className="rounded-lg border-2 border-dashed border-slate-300 bg-white/90 p-14 text-center">
                  <p className="text-sm font-medium text-slate-600">No content here yet</p>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      addRowAt([1]);
                    }}
                    className="mt-3 inline-flex items-center gap-1.5 rounded bg-[#0088ff] px-3 py-1.5 text-xs font-semibold text-white"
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
                        ? 'ring-2 ring-[#0088ff]'
                        : 'hover:ring-1 hover:ring-[#0088ff]/70'
                    }`}
                    style={{
                      backgroundColor:
                        row.values?.columnsBackgroundColor ||
                        row.values?.backgroundColor ||
                        '#ffffff',
                      padding: row.values?.padding || '16px 20px',
                    }}
                  >
                    {/* Unlayer-style Row Tag & Add Row (+) triggers */}
                    <div className="pointer-events-none absolute -right-12 top-0 hidden flex-col gap-1 group-hover/row:pointer-events-auto group-hover/row:flex">
                      <span className="rounded bg-[#0088ff] px-1.5 py-0.5 text-[10px] font-semibold text-white shadow">
                        Row
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteRow(rIdx);
                        }}
                        className="rounded bg-white p-1 text-red-600 shadow ring-1 ring-slate-200 hover:bg-red-50"
                        title="Delete Row"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        addRowAt([1], rIdx + 1);
                      }}
                      className="absolute -bottom-3 left-1/2 z-20 hidden -translate-x-1/2 items-center justify-center rounded-full bg-[#0088ff] p-1 text-white shadow group-hover/row:flex"
                      title="Insert Row Below"
                    >
                      <Plus className="h-3 w-3" />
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
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelected({ rowIdx: rIdx, colIdx: cIdx });
                            }}
                          >
                            {col.contents.length === 0 && (
                              <div className="m-1 rounded border border-dashed border-slate-300 bg-slate-50/70 p-5 text-center text-[11px] text-slate-400">
                                Drag a block here or click to select column
                              </div>
                            )}

                            {col.contents.map((blk, bIdx) => {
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
                                  className={`group/blk relative cursor-pointer transition ${
                                    isBlkSelected
                                      ? 'ring-2 ring-[#0088ff]'
                                      : 'hover:ring-1 hover:ring-[#0088ff]/60'
                                  }`}
                                  style={{ padding: blk.values.containerPadding || '10px' }}
                                >
                                  {isBlkSelected && (
                                    <div className="absolute -top-6 right-0 z-20 flex items-center gap-0.5 rounded bg-[#0088ff] px-1.5 py-0.5 text-white shadow">
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          moveBlock(rIdx, cIdx, bIdx, -1);
                                        }}
                                        className="p-0.5 hover:bg-blue-700"
                                        title="Move Up"
                                      >
                                        <ArrowUp className="h-3 w-3" />
                                      </button>
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          moveBlock(rIdx, cIdx, bIdx, 1);
                                        }}
                                        className="p-0.5 hover:bg-blue-700"
                                        title="Move Down"
                                      >
                                        <ArrowDown className="h-3 w-3" />
                                      </button>
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          duplicateBlock(rIdx, cIdx, bIdx);
                                        }}
                                        className="p-0.5 hover:bg-blue-700"
                                        title="Duplicate"
                                      >
                                        <Copy className="h-3 w-3" />
                                      </button>
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          deleteBlock(rIdx, cIdx, bIdx);
                                        }}
                                        className="p-0.5 hover:bg-red-600"
                                        title="Delete"
                                      >
                                        <Trash2 className="h-3 w-3" />
                                      </button>
                                    </div>
                                  )}

                                  <BlockPreview block={blk} />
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

            {/* Unlayer-style Floating Bottom-Left Controls */}
            <div className="fixed bottom-4 left-4 z-30 flex items-center gap-1 rounded-lg border border-slate-200 bg-white/95 p-1 shadow-md backdrop-blur">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  undo();
                }}
                disabled={history.length === 0}
                className="rounded p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                title="Undo"
              >
                <Undo2 className="h-4 w-4" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  redo();
                }}
                disabled={redoStack.length === 0}
                className="rounded p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                title="Redo"
              >
                <Redo2 className="h-4 w-4" />
              </button>
              <div className="mx-1 h-4 w-px bg-slate-200" />
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setViewport('desktop');
                }}
                className={`rounded p-1.5 ${
                  viewport === 'desktop'
                    ? 'bg-[#0088ff] text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
                title="Desktop View"
              >
                <Monitor className="h-4 w-4" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setViewport('mobile');
                }}
                className={`rounded p-1.5 ${
                  viewport === 'mobile'
                    ? 'bg-[#0088ff] text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
                title="Mobile View"
              >
                <Smartphone className="h-4 w-4" />
              </button>
              <div className="mx-1 h-4 w-px bg-slate-200" />
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handlePreviewHtml();
                }}
                className="rounded p-1.5 text-slate-600 hover:bg-slate-100"
                title="Preview Compiled HTML"
              >
                <Eye className="h-4 w-4" />
              </button>
            </div>
          </main>

          {/* Right Drawer: Property Inspector OR Active Rail Tab */}
          <aside className="flex w-[336px] shrink-0 flex-col border-l border-slate-200 bg-[#f9fafb]">
            {selectedBlock ? (
              <div className="flex h-full flex-col bg-white">
                <div className="flex h-11 items-center justify-between border-b border-slate-200 px-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    {selectedBlock.type}
                  </span>
                  <button
                    onClick={() => setSelected(null)}
                    className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    title="Close Inspector"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {(selectedBlock.type === 'heading' || selectedBlock.type === 'text') && (
                    <InspectorSection title="Text">
                      <textarea
                        rows={4}
                        value={selectedBlock.values.text || ''}
                        onChange={(e) => updateSelectedBlock({ text: e.target.value })}
                        className="w-full rounded border border-slate-300 p-2 text-xs focus:border-[#0088ff] focus:outline-none"
                      />
                      <div className="mt-2 flex flex-wrap gap-1">
                        {Object.entries(mergeTags).map(([k, t]) => (
                          <button
                            key={k}
                            onClick={() =>
                              updateSelectedBlock({
                                text: `${selectedBlock.values.text || ''} ${t.value}`,
                              })
                            }
                            className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700 hover:bg-blue-100"
                          >
                            +{t.name}
                          </button>
                        ))}
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <div>
                          <label className="mb-1 block text-[11px] text-slate-500">Font Size</label>
                          <input
                            type="text"
                            value={selectedBlock.values.fontSize || '14px'}
                            onChange={(e) => updateSelectedBlock({ fontSize: e.target.value })}
                            className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] text-slate-500">Color</label>
                          <input
                            type="color"
                            value={selectedBlock.values.color || '#111827'}
                            onChange={(e) => updateSelectedBlock({ color: e.target.value })}
                            className="h-7 w-full rounded border border-slate-300"
                          />
                        </div>
                      </div>
                    </InspectorSection>
                  )}

                  {selectedBlock.type === 'button' && (
                    <InspectorSection title="Button & Action">
                      <label className="mb-1 block text-[11px] text-slate-500">Label</label>
                      <input
                        type="text"
                        value={selectedBlock.values.text || ''}
                        onChange={(e) => updateSelectedBlock({ text: e.target.value })}
                        className="mb-2 w-full rounded border border-slate-300 px-2 py-1.5 text-xs"
                      />
                      <label className="mb-1 block text-[11px] text-slate-500">Link URL</label>
                      <input
                        type="text"
                        value={selectedBlock.values.href?.values?.href || ''}
                        onChange={(e) =>
                          updateSelectedBlock({
                            href: {
                              name: 'web',
                              values: { href: e.target.value, target: '_blank' },
                            },
                          })
                        }
                        className="mb-2 w-full rounded border border-slate-300 px-2 py-1.5 text-xs"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="mb-1 block text-[11px] text-slate-500">
                            Background
                          </label>
                          <input
                            type="color"
                            value={selectedBlock.values.buttonColors?.backgroundColor || '#2563eb'}
                            onChange={(e) =>
                              updateSelectedBlock({
                                buttonColors: {
                                  ...selectedBlock.values.buttonColors,
                                  backgroundColor: e.target.value,
                                },
                              })
                            }
                            className="h-7 w-full rounded border border-slate-300"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] text-slate-500">Text</label>
                          <input
                            type="color"
                            value={selectedBlock.values.buttonColors?.color || '#ffffff'}
                            onChange={(e) =>
                              updateSelectedBlock({
                                buttonColors: {
                                  ...selectedBlock.values.buttonColors,
                                  color: e.target.value,
                                },
                              })
                            }
                            className="h-7 w-full rounded border border-slate-300"
                          />
                        </div>
                      </div>
                    </InspectorSection>
                  )}

                  {selectedBlock.type === 'image' && (
                    <InspectorSection title="Image">
                      <label className="mb-1 block text-[11px] text-slate-500">Image URL</label>
                      <input
                        type="text"
                        value={selectedBlock.values.src?.url || ''}
                        onChange={(e) =>
                          updateSelectedBlock({
                            src: { ...selectedBlock.values.src, url: e.target.value },
                          })
                        }
                        className="mb-2 w-full rounded border border-slate-300 px-2 py-1.5 text-xs"
                      />
                      <label className="mb-2 flex cursor-pointer items-center justify-center gap-1.5 rounded border border-dashed border-[#0088ff] bg-blue-50/50 py-2 text-xs font-medium text-[#0088ff] hover:bg-blue-50">
                        <Upload className="h-3.5 w-3.5" />
                        {uploading ? 'Uploading...' : 'Upload Image to CDN'}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleUploadImage(f, true);
                          }}
                        />
                      </label>
                      <label className="mb-1 block text-[11px] text-slate-500">Alt Text</label>
                      <input
                        type="text"
                        value={selectedBlock.values.altText || ''}
                        onChange={(e) => updateSelectedBlock({ altText: e.target.value })}
                        className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs"
                      />
                    </InspectorSection>
                  )}

                  {selectedBlock.type === 'html' && (
                    <InspectorSection title="Custom HTML">
                      <textarea
                        rows={7}
                        value={selectedBlock.values.html || ''}
                        onChange={(e) => updateSelectedBlock({ html: e.target.value })}
                        className="w-full rounded border border-slate-300 p-2 font-mono text-xs"
                      />
                    </InspectorSection>
                  )}

                  {selectedBlock.type === 'spacer' && (
                    <InspectorSection title="Height">
                      <input
                        type="text"
                        value={selectedBlock.values.height || '24px'}
                        onChange={(e) => updateSelectedBlock({ height: e.target.value })}
                        className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs"
                      />
                    </InspectorSection>
                  )}

                  <InspectorSection title="Spacing & Alignment">
                    <div className="mb-2 flex gap-1">
                      {(['left', 'center', 'right'] as const).map((align) => (
                        <button
                          key={align}
                          onClick={() => updateSelectedBlock({ textAlign: align })}
                          className={`flex-1 rounded border py-1.5 ${
                            selectedBlock.values.textAlign === align
                              ? 'border-[#0088ff] bg-blue-50 text-[#0088ff]'
                              : 'border-slate-200 text-slate-600'
                          }`}
                        >
                          {align === 'left' && <AlignLeft className="mx-auto h-3.5 w-3.5" />}
                          {align === 'center' && <AlignCenter className="mx-auto h-3.5 w-3.5" />}
                          {align === 'right' && <AlignRight className="mx-auto h-3.5 w-3.5" />}
                        </button>
                      ))}
                    </div>
                    <label className="mb-1 block text-[11px] text-slate-500">
                      Container Padding
                    </label>
                    <input
                      type="text"
                      value={selectedBlock.values.containerPadding || '10px'}
                      onChange={(e) => updateSelectedBlock({ containerPadding: e.target.value })}
                      className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs"
                    />
                  </InspectorSection>

                  <InspectorSection title="Display Condition" defaultOpen={false}>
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
                      className="mb-1.5 w-full rounded border border-slate-300 px-2 py-1 font-mono text-[11px]"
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
                      className="w-full rounded border border-slate-300 px-2 py-1 font-mono text-[11px]"
                    />
                  </InspectorSection>
                </div>
              </div>
            ) : selectedRow ? (
              <div className="flex h-full flex-col bg-white">
                <div className="flex h-11 items-center justify-between border-b border-slate-200 px-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Row Properties
                  </span>
                  <button
                    onClick={() => setSelected(null)}
                    className="rounded p-1 text-slate-400 hover:bg-slate-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="space-y-4 p-4">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Content Background
                    </label>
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
                      className="h-8 w-full rounded border border-slate-300"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Padding
                    </label>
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
                      className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex h-full flex-col">
                <div className="flex h-11 items-center border-b border-slate-200 bg-white px-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    {railTab === 'content' && 'Content'}
                    {railTab === 'blocks' && 'Row Layouts'}
                    {railTab === 'body' && 'Body Settings'}
                    {railTab === 'images' && 'Images & CDN'}
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto p-3.5">
                  {railTab === 'content' && (
                    <div className="grid grid-cols-3 gap-2">
                      {CONTENT_TILES.map((tile) => (
                        <DraggableContentTile
                          key={tile.type}
                          type={tile.type}
                          label={tile.label}
                          Icon={tile.icon}
                          onClick={() => addBlockToSelectedColumn(tile.type)}
                        />
                      ))}
                      {customTools.map((tool) => (
                        <DraggableContentTile
                          key={tool.name}
                          type={tool.name}
                          label={tool.label}
                          Icon={Sparkles}
                          isCustom
                          onClick={() => addBlockToSelectedColumn(tool.name)}
                        />
                      ))}
                    </div>
                  )}

                  {railTab === 'blocks' && (
                    <div className="space-y-2.5">
                      {ROW_LAYOUTS.map((layout) => {
                        const sum = layout.cells.reduce((a, b) => a + b, 0);
                        return (
                          <button
                            key={layout.label}
                            onClick={() => addRowAt(layout.cells)}
                            className="w-full rounded border border-slate-200 bg-white p-2.5 text-left transition hover:border-[#0088ff]"
                          >
                            <div className="mb-1.5 flex gap-1">
                              {layout.cells.map((c, i) => (
                                <div
                                  key={i}
                                  style={{ width: `${(c / sum) * 100}%` }}
                                  className="h-5 rounded-sm bg-slate-200/80"
                                />
                              ))}
                            </div>
                            <span className="text-[11px] font-medium text-slate-600">
                              {layout.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {railTab === 'body' && (
                    <div className="space-y-4 rounded border border-slate-200 bg-white p-3.5">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">
                          Background Color
                        </label>
                        <input
                          type="color"
                          value={design.body.values.backgroundColor || '#f0f1f3'}
                          onChange={(e) =>
                            commitDesign((d) => {
                              d.body.values.backgroundColor = e.target.value;
                              return d;
                            })
                          }
                          className="h-8 w-full rounded border border-slate-300"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">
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
                          className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">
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
                          className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs"
                        />
                      </div>
                    </div>
                  )}

                  {railTab === 'images' && (
                    <div className="space-y-3">
                      <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-300 bg-white p-5 text-center text-xs font-medium text-slate-600 hover:border-[#0088ff]">
                        <Upload className="h-5 w-5 text-[#0088ff]" />
                        <span>{uploading ? 'Uploading...' : 'Upload Image to CDN'}</span>
                        <span className="text-[10px] text-slate-400">
                          PNG, JPG, WEBP, GIF (max 5 MB)
                        </span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleUploadImage(f, false);
                          }}
                        />
                      </label>
                      <button
                        onClick={handleMirrorImages}
                        className="flex w-full items-center justify-center gap-1.5 rounded border border-slate-200 bg-white py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Link2 className="h-3.5 w-3.5" /> Mirror Unlayer CDN Images
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </aside>

          {/* Unlayer-style Far-Right Vertical Icon Rail */}
          <nav className="flex w-[64px] shrink-0 flex-col items-center border-l border-slate-200 bg-white py-2">
            {[
              { id: 'content', label: 'Content', icon: LayoutGrid },
              { id: 'blocks', label: 'Blocks', icon: Layers },
              { id: 'body', label: 'Body', icon: Palette },
              { id: 'images', label: 'Images', icon: ImageIcon },
            ].map((item) => {
              const Icon = item.icon;
              const active = !selectedBlock && !selectedRow && railTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setSelected(null);
                    setRailTab(item.id as typeof railTab);
                  }}
                  className={`flex w-full flex-col items-center gap-1 py-3 text-[10px] font-medium transition ${
                    active
                      ? 'border-l-2 border-[#0088ff] bg-blue-50/50 text-[#0088ff]'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Drag Overlay */}
        <DragOverlay>
          {activeDragType && (
            <div className="rounded border border-[#0088ff] bg-white px-4 py-2 text-xs font-semibold text-[#0088ff] shadow-lg">
              Drop {activeDragType}
            </div>
          )}
        </DragOverlay>

        {/* Modals */}
        {importOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-xl rounded-xl bg-white p-5 shadow-xl">
              <h3 className="mb-2 text-sm font-bold">Import Unlayer Design JSON</h3>
              <textarea
                rows={10}
                placeholder='Paste Unlayer JSON here ({ "body": { "rows": [...] } })'
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                className="w-full rounded border border-slate-300 p-2 font-mono text-xs"
              />
              <div className="mt-3 flex justify-end gap-2">
                <button
                  onClick={() => setImportOpen(false)}
                  className="rounded border border-slate-200 px-3 py-1.5 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleImportJson}
                  className="rounded bg-[#0088ff] px-3 py-1.5 text-xs font-semibold text-white"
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
                <h3 className="text-sm font-bold">Compiled Email-Safe HTML (MJML)</h3>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(previewHtml);
                      flash('Copied compiled HTML');
                    }}
                    className="rounded border border-slate-200 px-3 py-1 text-xs font-medium"
                  >
                    Copy HTML
                  </button>
                  <button
                    onClick={() => setPreviewOpen(false)}
                    className="rounded bg-slate-900 px-3 py-1 text-xs font-semibold text-white"
                  >
                    Close
                  </button>
                </div>
              </div>
              <iframe
                title="Compiled HTML Preview"
                sandbox=""
                srcDoc={previewHtml}
                className="flex-1 rounded border border-slate-200 bg-white"
              />
            </div>
          </div>
        )}

        {embedModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-2xl rounded-xl bg-white p-5 shadow-xl">
              <h3 className="mb-2 text-sm font-bold">Embed in Any Site (Just Like Unlayer)</h3>
              <pre className="overflow-x-auto rounded-lg bg-slate-900 p-4 text-xs text-slate-100">
{`<div id="editor-container" style="height: 700px;"></div>
<script src="https://editor.aeoral.com/embed.js"></script>
<script>
  unlayer.init({
    id: 'editor-container',
    projectId: 1,
    displayMode: 'email',
    mergeTags: {
      customer_name: { name: 'Customer Name', value: '{{customer_name}}' }
    }
  });
</script>`}
              </pre>
              <div className="mt-4 flex justify-end">
                <button
                  onClick={() => setEmbedModalOpen(false)}
                  className="rounded bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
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

function InspectorSection({
  title,
  children,
  defaultOpen = true,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-slate-200 pb-3">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="mb-2 flex w-full items-center justify-between text-xs font-semibold text-slate-700"
      >
        <span>{title}</span>
        {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
      </button>
      {open && <div>{children}</div>}
    </div>
  );
}

function BlockPreview({ block }: { block: UnlayerContent }) {
  const v = block.values || {};
  switch (block.type) {
    case 'heading':
      return (
        <div
          style={{
            fontSize: v.fontSize || '22px',
            fontWeight: 700,
            color: v.color || '#111827',
            textAlign: v.textAlign || 'left',
          }}
          dangerouslySetInnerHTML={{ __html: sanitizePreviewHtml(v.text || 'Heading') }}
        />
      );
    case 'text':
      return (
        <div
          style={{
            fontSize: v.fontSize || '14px',
            color: v.color || '#374151',
            textAlign: v.textAlign || 'left',
            lineHeight: v.lineHeight || '150%',
          }}
          dangerouslySetInnerHTML={{ __html: sanitizePreviewHtml(v.text || '') }}
        />
      );
    case 'image':
      return (
        <div style={{ textAlign: v.textAlign || 'center' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={v.src?.url || 'https://placehold.co/600x220'}
            alt={v.altText || ''}
            style={{ maxWidth: '100%', display: 'inline-block' }}
          />
        </div>
      );
    case 'button':
      return (
        <div style={{ textAlign: v.textAlign || 'center' }}>
          <span
            style={{
              display: 'inline-block',
              backgroundColor: v.buttonColors?.backgroundColor || '#2563eb',
              color: v.buttonColors?.color || '#ffffff',
              padding: v.padding || '12px 24px',
              borderRadius: v.borderRadius || '6px',
              fontSize: v.fontSize || '14px',
              fontWeight: 600,
            }}
          >
            {v.text || 'Button'}
          </span>
        </div>
      );
    case 'divider':
      return (
        <hr
          style={{
            border: 'none',
            borderTop: `${v.borderTopWidth || '1px'} ${v.borderTopStyle || 'solid'} ${v.borderTopColor || '#e5e7eb'}`,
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
        <div className="rounded border border-dashed border-slate-300 bg-slate-50 p-3 text-center text-xs text-slate-600">
          {block.type} block
        </div>
      );
  }
}
