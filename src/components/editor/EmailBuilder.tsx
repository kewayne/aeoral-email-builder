'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Code2,
  Columns,
  Copy,
  Download,
  Eye,
  Heading,
  Image as ImageIcon,
  Link2,
  Menu as MenuIcon,
  Minus,
  Monitor,
  MousePointerClick,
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

const STANDARD_BLOCKS = [
  { type: 'heading', label: 'Heading', icon: Heading },
  { type: 'text', label: 'Text', icon: Type },
  { type: 'image', label: 'Image', icon: ImageIcon },
  { type: 'button', label: 'Button', icon: MousePointerClick },
  { type: 'divider', label: 'Divider', icon: Minus },
  { type: 'spacer', label: 'Spacer', icon: Space },
  { type: 'html', label: 'HTML', icon: Code2 },
  { type: 'social', label: 'Social', icon: Share2 },
  { type: 'menu', label: 'Menu', icon: MenuIcon },
  { type: 'video', label: 'Video', icon: Video },
  { type: 'timer', label: 'Timer', icon: Timer },
];

const ROW_LAYOUTS = [
  { label: '1 Column', cells: [1] },
  { label: '2 Columns (50/50)', cells: [1, 1] },
  { label: '2 Columns (33/67)', cells: [1, 2] },
  { label: '3 Columns', cells: [1, 1, 1] },
];

const DEFAULT_MERGE_TAGS: Record<string, MergeTagDefinition> = {
  customer_name: { name: 'Customer Name', value: '{{customer_name}}' },
  tracking_number: { name: 'Tracking Number', value: '{{tracking_number}}' },
  order_id: { name: 'Order ID', value: '{{order_id}}' },
  company_name: { name: 'Company Name', value: '{{company_name}}' },
};

export default function EmailBuilder({ embedMode = false, initialDesign }: EmailBuilderProps) {
  const [design, setDesign] = useState<UnlayerDesign>(
    () => initialDesign || createDefaultDesign()
  );
  const [history, setHistory] = useState<UnlayerDesign[]>([]);
  const [redoStack, setRedoStack] = useState<UnlayerDesign[]>([]);
  const [selected, setSelected] = useState<SelectedRef | null>({
    rowIdx: 0,
    colIdx: 0,
    contentIdx: 0,
  });
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [leftTab, setLeftTab] = useState<'blocks' | 'rows' | 'custom'>('blocks');
  const [mergeTags, setMergeTags] = useState<Record<string, MergeTagDefinition>>(
    DEFAULT_MERGE_TAGS
  );
  const [customTools, setCustomTools] = useState<CustomToolDefinition[]>([]);
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewHtml, setPreviewHtml] = useState('');
  const [embedModalOpen, setEmbedModalOpen] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const designRef = useRef(design);
  designRef.current = design;
  const customToolsRef = useRef(customTools);
  customToolsRef.current = customTools;

  const flash = useCallback((msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), 2600);
  }, []);

  const commitDesign = useCallback((updater: (prev: UnlayerDesign) => UnlayerDesign) => {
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
  }, [embedMode]);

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
    if (!res.ok) {
      throw new Error('Compile request failed');
    }
    return (await res.json()) as { html: string; mjml: string; errors: unknown[] };
  }, []);

  // Bridge for embed.js
  useEffect(() => {
    if (!embedMode) return;
    const onMessage = async (event: MessageEvent) => {
      const data = event.data;
      if (!data || data.source !== 'aeoral-host') return;

      switch (data.type) {
        case 'INIT': {
          const p = data.payload || {};
          if (p.mergeTags && typeof p.mergeTags === 'object') {
            setMergeTags(p.mergeTags);
          }
          if (Array.isArray(p.customTools)) {
            setCustomTools(p.customTools);
          }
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

  const addBlockToSelectedColumn = (type: string) => {
    const newBlock = createBlock(type);
    commitDesign((d) => {
      if (d.body.rows.length === 0) {
        d.body.rows.push(createRow([1]));
      }
      const rIdx = selected ? Math.min(selected.rowIdx, d.body.rows.length - 1) : d.body.rows.length - 1;
      const row = d.body.rows[rIdx];
      const cIdx = selected?.colIdx !== undefined ? Math.min(selected.colIdx, row.columns.length - 1) : 0;
      const col = row.columns[cIdx];
      const insertAt =
        selected?.contentIdx !== undefined ? selected.contentIdx + 1 : col.contents.length;
      col.contents.splice(insertAt, 0, newBlock);
      setSelected({ rowIdx: rIdx, colIdx: cIdx, contentIdx: insertAt });
      return d;
    });
  };

  const addRow = (cells: number[]) => {
    commitDesign((d) => {
      const row = createRow(cells);
      d.body.rows.push(row);
      setSelected({ rowIdx: d.body.rows.length - 1, colIdx: 0 });
      return d;
    });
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
        flash(`Mirrored ${data.mirroredCount || 0} image(s) to editor CDN`);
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
      flash('Imported Unlayer JSON');
    } catch (e) {
      flash(e instanceof Error ? e.message : 'Invalid JSON');
    }
  };

  return (
    <div className="flex h-screen flex-col bg-slate-100 text-slate-900">
      {/* Top Toolbar */}
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4">
        <div className="flex items-center gap-3">
          <span className="text-sm font-bold tracking-tight text-slate-900">
            Aeoral Email Builder
          </span>
          <span className="rounded bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700">
            Unlayer-Compatible
          </span>
          {statusMsg && (
            <span className="rounded bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
              {statusMsg}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={undo}
            disabled={history.length === 0}
            className="rounded p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
            title="Undo"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            onClick={redo}
            disabled={redoStack.length === 0}
            className="rounded p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
            title="Redo"
          >
            <Redo2 className="h-4 w-4" />
          </button>

          <div className="mx-2 h-5 w-px bg-slate-200" />

          <button
            onClick={() => setViewport('desktop')}
            className={`rounded p-1.5 ${
              viewport === 'desktop' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
            title="Desktop"
          >
            <Monitor className="h-4 w-4" />
          </button>
          <button
            onClick={() => setViewport('mobile')}
            className={`rounded p-1.5 ${
              viewport === 'mobile' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
            title="Mobile"
          >
            <Smartphone className="h-4 w-4" />
          </button>

          <div className="mx-2 h-5 w-px bg-slate-200" />

          <button
            onClick={() => setImportOpen(true)}
            className="flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1 text-xs font-medium hover:bg-slate-50"
          >
            <Upload className="h-3.5 w-3.5" /> Import JSON
          </button>
          <button
            onClick={handleMirrorImages}
            className="flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1 text-xs font-medium hover:bg-slate-50"
            title="Download external CDN images into editor storage"
          >
            <Link2 className="h-3.5 w-3.5" /> Mirror Images
          </button>
          <button
            onClick={handleExportJson}
            className="flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1 text-xs font-medium hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" /> Export JSON
          </button>
          <button
            onClick={handlePreviewHtml}
            className="flex items-center gap-1 rounded bg-blue-600 px-3 py-1 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Eye className="h-3.5 w-3.5" /> Compile &amp; Preview HTML
          </button>
          {!embedMode && (
            <button
              onClick={() => setEmbedModalOpen(true)}
              className="flex items-center gap-1 rounded bg-slate-900 px-3 py-1 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Code2 className="h-3.5 w-3.5" /> Embed SDK
            </button>
          )}
        </div>
      </header>

      {/* Main 3-Pane Workspace */}
      <div className="flex min-h-0 flex-1">
        {/* Left Palette */}
        <aside className="flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white">
          <div className="grid grid-cols-3 border-b border-slate-200 text-xs font-semibold">
            <button
              onClick={() => setLeftTab('blocks')}
              className={`py-2.5 ${leftTab === 'blocks' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-slate-500'}`}
            >
              Blocks
            </button>
            <button
              onClick={() => setLeftTab('rows')}
              className={`py-2.5 ${leftTab === 'rows' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-slate-500'}`}
            >
              Rows
            </button>
            <button
              onClick={() => setLeftTab('custom')}
              className={`py-2.5 ${leftTab === 'custom' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-slate-500'}`}
            >
              Tags
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3">
            {leftTab === 'blocks' && (
              <div className="grid grid-cols-2 gap-2">
                {STANDARD_BLOCKS.map((b) => {
                  const Icon = b.icon;
                  return (
                    <button
                      key={b.type}
                      onClick={() => addBlockToSelectedColumn(b.type)}
                      className="flex flex-col items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50/50 p-3 text-xs font-medium text-slate-700 transition hover:border-blue-400 hover:bg-blue-50/50"
                    >
                      <Icon className="h-4 w-4 text-slate-600" />
                      {b.label}
                    </button>
                  );
                })}
                {customTools.map((tool) => (
                  <button
                    key={tool.name}
                    onClick={() => addBlockToSelectedColumn(tool.name)}
                    className="flex flex-col items-center justify-center gap-1.5 rounded-lg border border-purple-200 bg-purple-50/40 p-3 text-xs font-medium text-purple-800 hover:border-purple-400"
                  >
                    <Sparkles className="h-4 w-4" />
                    {tool.label}
                  </button>
                ))}
              </div>
            )}

            {leftTab === 'rows' && (
              <div className="space-y-2">
                {ROW_LAYOUTS.map((layout) => (
                  <button
                    key={layout.label}
                    onClick={() => addRow(layout.cells)}
                    className="flex w-full items-center justify-between rounded-lg border border-slate-200 p-3 text-xs font-medium hover:border-blue-400 hover:bg-blue-50/40"
                  >
                    <span className="flex items-center gap-2">
                      <Columns className="h-4 w-4 text-slate-500" />
                      {layout.label}
                    </span>
                    <Plus className="h-3.5 w-3.5 text-slate-400" />
                  </button>
                ))}
              </div>
            )}

            {leftTab === 'custom' && (
              <div className="space-y-2">
                <p className="text-[11px] text-slate-500">
                  Click a merge tag to copy it into your clipboard:
                </p>
                {Object.entries(mergeTags).map(([key, tag]) => (
                  <button
                    key={key}
                    onClick={() => {
                      navigator.clipboard?.writeText(tag.value);
                      flash(`Copied ${tag.value}`);
                    }}
                    className="flex w-full items-center justify-between rounded border border-slate-200 px-2.5 py-2 text-left text-xs hover:bg-slate-50"
                  >
                    <span className="font-medium text-slate-700">{tag.name}</span>
                    <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-blue-700">
                      {tag.value}
                    </code>
                  </button>
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* Center Canvas */}
        <main
          className="flex-1 overflow-y-auto p-6"
          style={{ backgroundColor: design.body.values.backgroundColor || '#f3f4f6' }}
          onClick={() => setSelected(null)}
        >
          <div
            className="mx-auto transition-all"
            style={{
              width: viewport === 'mobile' ? '375px' : design.body.values.contentWidth || '600px',
              maxWidth: '100%',
            }}
          >
            {design.body.rows.length === 0 && (
              <div className="rounded-lg border-2 border-dashed border-slate-300 bg-white/80 p-12 text-center text-sm text-slate-500">
                No rows yet. Add a row from the <strong>Rows</strong> tab or click a block to start.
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
                  className={`group relative mb-1 transition ${
                    isRowSelected ? 'ring-2 ring-blue-500' : 'hover:ring-1 hover:ring-blue-300'
                  }`}
                  style={{
                    backgroundColor:
                      row.values?.columnsBackgroundColor || row.values?.backgroundColor || '#ffffff',
                    padding: row.values?.padding || '16px 20px',
                  }}
                >
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteRow(rIdx);
                    }}
                    className="absolute -right-7 top-1 hidden rounded bg-red-600 p-1 text-white shadow group-hover:block"
                    title="Delete Row"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>

                  <div className="flex flex-wrap">
                    {row.columns.map((col, cIdx) => {
                      const pct = ((row.cells[cIdx] || 1) / totalCells) * 100;
                      return (
                        <div
                          key={col.id || cIdx}
                          style={{ width: viewport === 'mobile' ? '100%' : `${pct}%` }}
                          className="min-h-[48px]"
                        >
                          {col.contents.length === 0 && (
                            <div
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelected({ rowIdx: rIdx, colIdx: cIdx });
                              }}
                              className="m-1 rounded border border-dashed border-slate-300 p-4 text-center text-xs text-slate-400"
                            >
                              Empty column — click to target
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
                                className={`group/blk relative cursor-pointer ${
                                  isBlkSelected
                                    ? 'ring-2 ring-blue-600'
                                    : 'hover:ring-1 hover:ring-blue-400'
                                }`}
                                style={{ padding: blk.values.containerPadding || '10px' }}
                              >
                                {isBlkSelected && (
                                  <div className="absolute -top-6 right-0 z-10 flex items-center gap-0.5 rounded bg-blue-600 px-1 py-0.5 text-white shadow">
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        moveBlock(rIdx, cIdx, bIdx, -1);
                                      }}
                                      className="p-0.5 hover:bg-blue-700"
                                    >
                                      <ArrowUp className="h-3 w-3" />
                                    </button>
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        moveBlock(rIdx, cIdx, bIdx, 1);
                                      }}
                                      className="p-0.5 hover:bg-blue-700"
                                    >
                                      <ArrowDown className="h-3 w-3" />
                                    </button>
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        duplicateBlock(rIdx, cIdx, bIdx);
                                      }}
                                      className="p-0.5 hover:bg-blue-700"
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

                                <BlockPreview block={blk} />
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </main>

        {/* Right Property Inspector */}
        <aside className="w-72 shrink-0 overflow-y-auto border-l border-slate-200 bg-white p-4">
          {selectedBlock ? (
            <div className="space-y-4">
              <div className="border-b border-slate-200 pb-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  {selectedBlock.type} Properties
                </p>
              </div>

              {(selectedBlock.type === 'heading' || selectedBlock.type === 'text') && (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Content (HTML / Merge Tags)
                    </label>
                    <textarea
                      rows={4}
                      value={selectedBlock.values.text || ''}
                      onChange={(e) => updateSelectedBlock({ text: e.target.value })}
                      className="w-full rounded border border-slate-300 p-2 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        Font Size
                      </label>
                      <input
                        type="text"
                        value={selectedBlock.values.fontSize || '14px'}
                        onChange={(e) => updateSelectedBlock({ fontSize: e.target.value })}
                        className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        Text Color
                      </label>
                      <input
                        type="color"
                        value={selectedBlock.values.color || '#111827'}
                        onChange={(e) => updateSelectedBlock({ color: e.target.value })}
                        className="h-7 w-full rounded border border-slate-300"
                      />
                    </div>
                  </div>
                </>
              )}

              {selectedBlock.type === 'button' && (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Button Label
                    </label>
                    <input
                      type="text"
                      value={selectedBlock.values.text || ''}
                      onChange={(e) => updateSelectedBlock({ text: e.target.value })}
                      className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Action URL
                    </label>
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
                      className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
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
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        Text Color
                      </label>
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
                </>
              )}

              {selectedBlock.type === 'image' && (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Image URL
                    </label>
                    <input
                      type="text"
                      value={selectedBlock.values.src?.url || ''}
                      onChange={(e) =>
                        updateSelectedBlock({
                          src: { ...selectedBlock.values.src, url: e.target.value },
                        })
                      }
                      className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Alt Text
                    </label>
                    <input
                      type="text"
                      value={selectedBlock.values.altText || ''}
                      onChange={(e) => updateSelectedBlock({ altText: e.target.value })}
                      className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs"
                    />
                  </div>
                </>
              )}

              {selectedBlock.type === 'html' && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Raw HTML
                  </label>
                  <textarea
                    rows={6}
                    value={selectedBlock.values.html || ''}
                    onChange={(e) => updateSelectedBlock({ html: e.target.value })}
                    className="w-full rounded border border-slate-300 p-2 font-mono text-xs"
                  />
                </div>
              )}

              {selectedBlock.type === 'spacer' && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Height (e.g. 24px)
                  </label>
                  <input
                    type="text"
                    value={selectedBlock.values.height || '24px'}
                    onChange={(e) => updateSelectedBlock({ height: e.target.value })}
                    className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs"
                  />
                </div>
              )}

              {/* Alignment */}
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Alignment
                </label>
                <div className="flex gap-1">
                  {(['left', 'center', 'right'] as const).map((align) => (
                    <button
                      key={align}
                      onClick={() => updateSelectedBlock({ textAlign: align })}
                      className={`flex-1 rounded border py-1.5 text-xs ${
                        selectedBlock.values.textAlign === align
                          ? 'border-blue-600 bg-blue-50 text-blue-700'
                          : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      {align === 'left' && <AlignLeft className="mx-auto h-3.5 w-3.5" />}
                      {align === 'center' && <AlignCenter className="mx-auto h-3.5 w-3.5" />}
                      {align === 'right' && <AlignRight className="mx-auto h-3.5 w-3.5" />}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Container Padding
                </label>
                <input
                  type="text"
                  value={selectedBlock.values.containerPadding || '10px'}
                  onChange={(e) => updateSelectedBlock({ containerPadding: e.target.value })}
                  className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs"
                />
              </div>

              {/* Display Condition */}
              <div className="border-t border-slate-200 pt-3">
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Display Condition (Liquid/Handlebars)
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
              </div>
            </div>
          ) : selectedRow ? (
            <div className="space-y-4">
              <p className="border-b border-slate-200 pb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                Row Properties
              </p>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Row Background
                </label>
                <input
                  type="color"
                  value={selectedRow.values?.columnsBackgroundColor || '#ffffff'}
                  onChange={(e) =>
                    commitDesign((d) => {
                      const r = d.body.rows[selected!.rowIdx];
                      if (r) {
                        r.values = { ...r.values, columnsBackgroundColor: e.target.value };
                      }
                      return d;
                    })
                  }
                  className="h-8 w-full rounded border border-slate-300"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Row Padding
                </label>
                <input
                  type="text"
                  value={selectedRow.values?.padding || '16px 20px'}
                  onChange={(e) =>
                    commitDesign((d) => {
                      const r = d.body.rows[selected!.rowIdx];
                      if (r) {
                        r.values = { ...r.values, padding: e.target.value };
                      }
                      return d;
                    })
                  }
                  className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="border-b border-slate-200 pb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                Body Settings
              </p>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Canvas Background
                </label>
                <input
                  type="color"
                  value={design.body.values.backgroundColor || '#f3f4f6'}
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
                  className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs"
                />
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
                  className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs"
                />
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Import Unlayer JSON Modal */}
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
                className="rounded bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white"
              >
                Load Design
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Compiled HTML Preview Modal */}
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
              srcDoc={previewHtml}
              className="flex-1 rounded border border-slate-200 bg-white"
            />
          </div>
        </div>
      )}

      {/* Embed SDK Instructions Modal */}
      {embedModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-2xl rounded-xl bg-white p-5 shadow-xl">
            <h3 className="mb-2 text-sm font-bold">Use in Any External Site (Just Like Unlayer)</h3>
            <p className="mb-3 text-xs text-slate-600">
              Drop this snippet into ParcelPortal, Postal, or any other web app:
            </p>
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

  // Load existing Unlayer JSON
  // unlayer.loadDesign(savedJson);

  // Export MJML-compiled HTML + JSON
  // unlayer.exportHtml(({ design, html }) => console.log(design, html));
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
          dangerouslySetInnerHTML={{ __html: v.text || 'Heading' }}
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
          dangerouslySetInnerHTML={{ __html: v.text || '' }}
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
      return <div dangerouslySetInnerHTML={{ __html: v.html || '' }} />;
    default:
      return (
        <div className="rounded border border-dashed border-slate-300 bg-slate-50 p-3 text-center text-xs text-slate-600">
          {block.type} block
        </div>
      );
  }
}
