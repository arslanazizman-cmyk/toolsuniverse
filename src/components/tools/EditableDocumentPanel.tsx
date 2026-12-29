import { useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Bold,
  Check,
  Columns,
  Copy,
  Download,
  Heading1,
  Heading2,
  Italic,
  List,
  Loader2,
  Plus,
  RotateCcw,
  Rows,
  Trash2,
  Type,
} from 'lucide-react';
import {
  buildDocxBlobFromModel,
  buildExcelBlobFromSheets,
  buildPptxBlobFromSlides,
  createEditorId,
  sheetRowsToCsv,
  wordModelToPlainText,
  type EditableSheet,
  type EditableSlide,
  type EditableWordBlock,
  type EditableWordDocument,
  type WordBlockType,
  type WordTextAlign,
} from '../../utils/editableDoc';
import { copyToClipboard, downloadBlob, downloadText } from '../../utils/download';

function AutoGrowTextarea({
  value,
  onChange,
  onFocus,
  placeholder,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  onFocus?: () => void;
  placeholder?: string;
  className?: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(el.scrollHeight, 32)}px`;
  }, [value]);

  return (
    <textarea
      ref={ref}
      rows={1}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onFocus={onFocus}
      placeholder={placeholder}
      className={className}
    />
  );
}

/* ========================= WORD (.DOCX) EDITOR ========================= */

export function WordDocumentEditor({
  initialDocument,
  filename,
  onReset,
}: {
  initialDocument: EditableWordDocument;
  filename: string;
  onReset?: () => void;
}) {
  const [doc, setDoc] = useState<EditableWordDocument>(initialDocument);
  const [activeBlockId, setActiveBlockId] = useState<string>(initialDocument.blocks[0]?.id || '');
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setDoc(initialDocument);
    setActiveBlockId(initialDocument.blocks[0]?.id || '');
    setDirty(false);
  }, [initialDocument]);

  const activeBlock = doc.blocks.find((b) => b.id === activeBlockId) || doc.blocks[0] || null;
  const wordCount = wordModelToPlainText(doc)
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  function updateBlock(id: string, patch: Partial<EditableWordBlock>) {
    setDirty(true);
    setDoc((prev) => ({
      ...prev,
      blocks: prev.blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    }));
  }

  function addBlock(type: WordBlockType) {
    const newBlock: EditableWordBlock = {
      id: createEditorId(type === 'paragraph' ? 'p' : 'h'),
      type,
      text: '',
      bold: type === 'heading1' || type === 'heading2',
      italic: false,
      align: 'left',
    };
    setDirty(true);
    setDoc((prev) => {
      const idx = prev.blocks.findIndex((b) => b.id === activeBlockId);
      const next = [...prev.blocks];
      if (idx >= 0) next.splice(idx + 1, 0, newBlock);
      else next.push(newBlock);
      return { ...prev, blocks: next };
    });
    setActiveBlockId(newBlock.id);
  }

  function moveBlock(id: string, dir: -1 | 1) {
    setDirty(true);
    setDoc((prev) => {
      const idx = prev.blocks.findIndex((b) => b.id === id);
      const target = idx + dir;
      if (idx < 0 || target < 0 || target >= prev.blocks.length) return prev;
      const next = [...prev.blocks];
      [next[idx], next[target]] = [next[target], next[idx]];
      return { ...prev, blocks: next };
    });
  }

  function deleteBlock(id: string) {
    setDirty(true);
    setDoc((prev) => {
      if (prev.blocks.length <= 1) {
        return { ...prev, blocks: [{ ...prev.blocks[0], text: '' }] };
      }
      const next = prev.blocks.filter((b) => b.id !== id);
      if (activeBlockId === id) setActiveBlockId(next[0]?.id || '');
      return { ...prev, blocks: next };
    });
  }

  async function handleDownloadDocx() {
    setSaving(true);
    try {
      const blob = await buildDocxBlobFromModel(doc);
      downloadBlob(blob, filename);
    } finally {
      setSaving(false);
    }
  }

  function toggleAlign(align: WordTextAlign) {
    if (!activeBlock) return;
    updateBlock(activeBlock.id, { align });
  }

  const txtFilename = filename.replace(/\.docx$/i, '') + '.txt';

  return (
    <div className="space-y-4 rounded-2xl border border-[#185ABD]/25 bg-[#F4F7FC] p-4 sm:p-5">
      {/* Header bar */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <p className="font-display text-base font-bold text-[#1A1A1A]">
            Editable Word Document — {filename}
          </p>
          <p className="text-xs text-[#595959] tabular-nums">
            {doc.blocks.length} blocks · {wordCount} words{dirty ? ' · Unsaved edits ready to download' : ' · Click any line to edit'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={async () => {
              if (await copyToClipboard(wordModelToPlainText(doc))) {
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
              }
            }}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#DCDCDC] bg-white px-3 text-xs font-semibold text-[#1A1A1A] hover:border-[#185ABD]"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#16A34A]" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy Text'}
          </button>
          <button
            type="button"
            onClick={() => downloadText(wordModelToPlainText(doc), txtFilename)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#DCDCDC] bg-white px-3 text-xs font-semibold text-[#1A1A1A] hover:border-[#185ABD]"
          >
            <Download className="h-3.5 w-3.5" />
            .txt
          </button>
          {dirty && onReset && (
            <button
              type="button"
              onClick={() => {
                setDoc(initialDocument);
                setDirty(false);
                onReset();
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#DCDCDC] bg-white px-3 text-xs font-semibold text-[#595959] hover:text-[#1A1A1A]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={handleDownloadDocx}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#185ABD] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#124694] disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
            Download Edited .docx
          </button>
        </div>
      </div>

      {/* Formatting Toolbar */}
      <div
        role="toolbar"
        aria-label="Document formatting toolbar"
        className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#DCE3EE] bg-white px-3 py-2"
      >
        <span className="mr-1 text-[11px] font-semibold uppercase tracking-wide text-[#767676]">Add</span>
        <button
          type="button"
          onClick={() => addBlock('heading1')}
          aria-label="Add Heading 1"
          className="inline-flex min-h-[32px] items-center justify-center rounded-md px-2 text-xs font-semibold text-[#333333] hover:bg-[#F0F4FA] hover:text-[#185ABD]"
          title="Add Heading 1"
        >
          <Heading1 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => addBlock('heading2')}
          aria-label="Add Heading 2"
          className="inline-flex min-h-[32px] items-center justify-center rounded-md px-2 text-xs font-semibold text-[#333333] hover:bg-[#F0F4FA] hover:text-[#185ABD]"
          title="Add Heading 2"
        >
          <Heading2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => addBlock('paragraph')}
          className="inline-flex min-h-[32px] items-center gap-1 rounded-md px-2 text-xs font-semibold text-[#333333] hover:bg-[#F0F4FA] hover:text-[#185ABD]"
          title="Add Paragraph"
        >
          <Type className="h-3.5 w-3.5" />
          Paragraph
        </button>
        <button
          type="button"
          onClick={() => addBlock('bullet')}
          className="inline-flex min-h-[32px] items-center gap-1 rounded-md px-2 text-xs font-semibold text-[#333333] hover:bg-[#F0F4FA] hover:text-[#185ABD]"
          title="Add Bullet"
        >
          <List className="h-3.5 w-3.5" />
          Bullet
        </button>

        {activeBlock && (
          <>
            <span className="mx-1 h-5 w-px bg-[#E5E5E5]" aria-hidden="true" />
            <span className="mr-1 text-[11px] font-semibold uppercase tracking-wide text-[#767676]">Style</span>
            <button
              type="button"
              onClick={() => updateBlock(activeBlock.id, { bold: !activeBlock.bold })}
              aria-pressed={Boolean(activeBlock.bold)}
              aria-label="Toggle Bold"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-md ${
                activeBlock.bold ? 'bg-[#185ABD] text-white' : 'text-[#333333] hover:bg-[#F0F4FA]'
              }`}
            >
              <Bold className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => updateBlock(activeBlock.id, { italic: !activeBlock.italic })}
              aria-pressed={Boolean(activeBlock.italic)}
              aria-label="Toggle Italic"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-md ${
                activeBlock.italic ? 'bg-[#185ABD] text-white' : 'text-[#333333] hover:bg-[#F0F4FA]'
              }`}
            >
              <Italic className="h-3.5 w-3.5" />
            </button>
            <span className="mx-1 h-5 w-px bg-[#E5E5E5]" aria-hidden="true" />
            <button
              type="button"
              onClick={() => toggleAlign('left')}
              aria-label="Align Left"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-md ${
                (activeBlock.align || 'left') === 'left' ? 'bg-[#185ABD] text-white' : 'text-[#333333] hover:bg-[#F0F4FA]'
              }`}
            >
              <AlignLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => toggleAlign('center')}
              aria-label="Align Center"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-md ${
                activeBlock.align === 'center' ? 'bg-[#185ABD] text-white' : 'text-[#333333] hover:bg-[#F0F4FA]'
              }`}
            >
              <AlignCenter className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => toggleAlign('right')}
              aria-label="Align Right"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-md ${
                activeBlock.align === 'right' ? 'bg-[#185ABD] text-white' : 'text-[#333333] hover:bg-[#F0F4FA]'
              }`}
            >
              <AlignRight className="h-3.5 w-3.5" />
            </button>
            <span className="mx-1 h-5 w-px bg-[#E5E5E5]" aria-hidden="true" />
            <select
              aria-label="Block type"
              value={activeBlock.type}
              onChange={(e) => updateBlock(activeBlock.id, { type: e.target.value as WordBlockType })}
              className="h-8 rounded-md border border-[#DCDCDC] bg-white px-2 text-xs font-medium text-[#333333]"
            >
              <option value="paragraph">Normal Text</option>
              <option value="heading1">Heading 1</option>
              <option value="heading2">Heading 2</option>
              <option value="bullet">Bullet Item</option>
            </select>
          </>
        )}
      </div>

      {/* Paper-styled Word canvas */}
      <div className="max-h-[540px] overflow-y-auto rounded-xl border border-[#DCE3EE] bg-white px-6 py-7 shadow-sm tu-scroll sm:px-10 sm:py-9">
        <div className="mx-auto max-w-3xl space-y-2">
          {doc.blocks.map((block, idx) => {
            const isActive = block.id === activeBlock?.id;
            const alignClass =
              block.align === 'center' ? 'text-center' : block.align === 'right' ? 'text-right' : 'text-left';
            const typeClass =
              block.type === 'heading1'
                ? 'font-display text-2xl font-extrabold text-[#1A1A1A]'
                : block.type === 'heading2'
                  ? 'font-display text-lg font-bold text-[#185ABD]'
                  : 'text-sm leading-relaxed text-[#262626]';
            const weightClass = block.bold ? 'font-bold' : block.type === 'paragraph' || block.type === 'bullet' ? 'font-normal' : '';
            const italicClass = block.italic ? 'italic' : '';

            return (
              <div
                key={block.id}
                className={`group flex items-start gap-2 rounded-lg px-2 py-1 transition-colors ${
                  isActive ? 'bg-[#F4F7FC] ring-1 ring-[#185ABD]/30' : 'hover:bg-[#FAFAFA]'
                }`}
              >
                {block.type === 'bullet' && (
                  <span className="mt-2 select-none text-sm font-bold text-[#185ABD]" aria-hidden="true">•</span>
                )}
                <AutoGrowTextarea
                  value={block.text}
                  onFocus={() => setActiveBlockId(block.id)}
                  onChange={(text) => updateBlock(block.id, { text })}
                  placeholder={block.type === 'paragraph' ? 'Type paragraph text...' : 'Type heading...'}
                  className={`w-full resize-none overflow-hidden bg-transparent focus:outline-none ${alignClass} ${typeClass} ${weightClass} ${italicClass}`}
                />
                <div className={`flex shrink-0 items-center gap-0.5 pt-1 ${isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'} transition-opacity`}>
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveBlock(block.id, -1)}
                    aria-label="Move block up"
                    className="rounded p-1 text-[#767676] hover:bg-white hover:text-[#185ABD] disabled:opacity-25"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === doc.blocks.length - 1}
                    onClick={() => moveBlock(block.id, 1)}
                    aria-label="Move block down"
                    className="rounded p-1 text-[#767676] hover:bg-white hover:text-[#185ABD] disabled:opacity-25"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteBlock(block.id)}
                    aria-label="Delete block"
                    className="rounded p-1 text-[#767676] hover:bg-white hover:text-[#D71920]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ========================= SPREADSHEET (.XLSX) EDITOR ========================= */

export function SpreadsheetEditor({
  initialSheets,
  filename,
}: {
  initialSheets: EditableSheet[];
  filename: string;
}) {
  const [sheets, setSheets] = useState<EditableSheet[]>(initialSheets);
  const [activeIdx, setActiveIdx] = useState(0);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setSheets(initialSheets);
    setActiveIdx(0);
    setDirty(false);
  }, [initialSheets]);

  const sheet = sheets[activeIdx] || { name: 'Sheet 1', rows: [['']] };
  const colCount = Math.max(1, ...sheet.rows.map((r) => r.length));

  function updateCell(rIdx: number, cIdx: number, value: string) {
    setDirty(true);
    setSheets((prev) =>
      prev.map((s, si) => {
        if (si !== activeIdx) return s;
        const rows = s.rows.map((row, ri) => {
          if (ri !== rIdx) return row;
          const nextRow = [...row];
          while (nextRow.length <= cIdx) nextRow.push('');
          nextRow[cIdx] = value;
          return nextRow;
        });
        return { ...s, rows };
      }),
    );
  }

  function addRow() {
    setDirty(true);
    setSheets((prev) =>
      prev.map((s, si) =>
        si === activeIdx
          ? { ...s, rows: [...s.rows, Array.from({ length: colCount }, () => '')] }
          : s,
      ),
    );
  }

  function addColumn() {
    setDirty(true);
    setSheets((prev) =>
      prev.map((s, si) =>
        si === activeIdx
          ? { ...s, rows: s.rows.map((r) => [...r, '']) }
          : s,
      ),
    );
  }

  function deleteRow(rIdx: number) {
    setDirty(true);
    setSheets((prev) =>
      prev.map((s, si) => {
        if (si !== activeIdx) return s;
        if (s.rows.length <= 1) return s;
        return { ...s, rows: s.rows.filter((_, idx) => idx !== rIdx) };
      }),
    );
  }

  const csvFilename = filename.replace(/\.xlsx$/i, '') + '.csv';

  return (
    <div className="space-y-4 rounded-2xl border border-[#107C41]/25 bg-[#F2F9F5] p-4 sm:p-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <p className="font-display text-base font-bold text-[#1A1A1A]">
            Editable Spreadsheet — {filename}
          </p>
          <p className="text-xs text-[#595959] tabular-nums">
            {sheets.length} sheet{sheets.length === 1 ? '' : 's'} · {sheet.rows.length} rows × {colCount} columns{dirty ? ' · Edited' : ' · Click any cell to edit'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={addRow}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#DCDCDC] bg-white px-3 text-xs font-semibold text-[#1A1A1A] hover:border-[#107C41]"
          >
            <Rows className="h-3.5 w-3.5" />
            Add Row
          </button>
          <button
            type="button"
            onClick={addColumn}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#DCDCDC] bg-white px-3 text-xs font-semibold text-[#1A1A1A] hover:border-[#107C41]"
          >
            <Columns className="h-3.5 w-3.5" />
            Add Column
          </button>
          <button
            type="button"
            onClick={() => downloadText(sheetRowsToCsv(sheet.rows), csvFilename)}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#DCDCDC] bg-white px-3 text-xs font-semibold text-[#1A1A1A] hover:border-[#107C41]"
          >
            <Download className="h-3.5 w-3.5" />
            .csv
          </button>
          <button
            type="button"
            onClick={() => downloadBlob(buildExcelBlobFromSheets(sheets), filename)}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#107C41] px-4 text-xs font-semibold text-white hover:bg-[#0B5C30]"
          >
            <Download className="h-3.5 w-3.5" />
            Download Edited .xlsx
          </button>
        </div>
      </div>

      {sheets.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {sheets.map((s, idx) => (
            <button
              key={`${s.name}-${idx}`}
              type="button"
              onClick={() => setActiveIdx(idx)}
              className={`min-h-[32px] rounded-lg px-3 text-xs font-semibold transition-colors ${
                idx === activeIdx
                  ? 'bg-[#107C41] text-white'
                  : 'border border-[#DCDCDC] bg-white text-[#333333] hover:border-[#107C41]'
              }`}
            >
              {s.name}
            </button>
          ))}
        </div>
      )}

      <div className="max-h-[440px] overflow-auto rounded-xl border border-[#CBE0D4] bg-white tu-scroll">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="sticky top-0 z-10 bg-[#E6F2EB] text-[#0B5C30]">
              <th className="w-10 border-b border-r border-[#CBE0D4] px-2 py-2 text-center font-semibold">#</th>
              {Array.from({ length: colCount }, (_, cIdx) => (
                <th key={cIdx} className="min-w-[140px] border-b border-r border-[#CBE0D4] px-3 py-2 font-semibold">
                  {String.fromCharCode(65 + (cIdx % 26))}{cIdx >= 26 ? Math.floor(cIdx / 26) : ''}
                </th>
              ))}
              <th className="w-9 border-b border-[#CBE0D4]" aria-label="Row actions" />
            </tr>
          </thead>
          <tbody>
            {sheet.rows.map((row, rIdx) => (
              <tr key={rIdx} className={rIdx === 0 ? 'bg-[#F8FCF9]' : 'hover:bg-[#FAFAFA]'}>
                <td className="border-b border-r border-[#E5EAE7] px-2 py-1 text-center text-[11px] font-medium text-[#767676] tabular-nums">
                  {rIdx + 1}
                </td>
                {Array.from({ length: colCount }, (_, cIdx) => (
                  <td key={cIdx} className="border-b border-r border-[#E5EAE7] p-0">
                    <input
                      type="text"
                      aria-label={`Row ${rIdx + 1} Column ${cIdx + 1}`}
                      value={row[cIdx] ?? ''}
                      onChange={(e) => updateCell(rIdx, cIdx, e.target.value)}
                      className={`w-full bg-transparent px-2.5 py-2 text-xs text-[#1A1A1A] focus:bg-[#EBF5EF] focus:outline-none ${
                        rIdx === 0 ? 'font-semibold' : ''
                      }`}
                    />
                  </td>
                ))}
                <td className="border-b border-[#E5EAE7] px-1 text-center">
                  <button
                    type="button"
                    disabled={sheet.rows.length <= 1}
                    onClick={() => deleteRow(rIdx)}
                    aria-label={`Delete row ${rIdx + 1}`}
                    className="rounded p-1 text-[#767676] hover:text-[#D71920] disabled:opacity-25"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ========================= PRESENTATION (.PPTX) EDITOR ========================= */

export function PresentationEditor({
  initialSlides,
  title,
  filename,
}: {
  initialSlides: EditableSlide[];
  title: string;
  filename: string;
}) {
  const [slides, setSlides] = useState<EditableSlide[]>(initialSlides);
  const [activeIdx, setActiveIdx] = useState(0);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setSlides(initialSlides);
    setActiveIdx(0);
  }, [initialSlides]);

  const activeSlide = slides[activeIdx] || slides[0];

  function updateSlide(id: string, patch: Partial<EditableSlide>) {
    setSlides((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }

  function addSlide() {
    const newSlide: EditableSlide = {
      id: createEditorId('slide'),
      title: `Slide ${slides.length + 1}`,
      body: '',
    };
    setSlides((prev) => [...prev, newSlide]);
    setActiveIdx(slides.length);
  }

  function deleteSlide(idx: number) {
    if (slides.length <= 1) return;
    setSlides((prev) => prev.filter((_, i) => i !== idx));
    setActiveIdx((curr) => Math.max(0, curr >= idx ? curr - 1 : curr));
  }

  async function handleDownloadPptx() {
    setSaving(true);
    try {
      const blob = await buildPptxBlobFromSlides(title, slides);
      downloadBlob(blob, filename);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4 rounded-2xl border border-[#C2410C]/25 bg-[#FFF7F3] p-4 sm:p-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <p className="font-display text-base font-bold text-[#1A1A1A]">
            Editable Presentation — {filename}
          </p>
          <p className="text-xs text-[#595959] tabular-nums">
            {slides.length} slide{slides.length === 1 ? '' : 's'} · Edit slide titles and text before downloading
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={addSlide}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#DCDCDC] bg-white px-3 text-xs font-semibold text-[#1A1A1A] hover:border-[#C2410C]"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Slide
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleDownloadPptx}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#C2410C] px-4 text-xs font-semibold text-white hover:bg-[#9A3412] disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
            Download Edited .pptx
          </button>
        </div>
      </div>

      {/* Slide selector strip */}
      <div className="flex flex-wrap gap-2">
        {slides.map((s, idx) => (
          <div key={s.id} className="inline-flex items-center">
            <button
              type="button"
              onClick={() => setActiveIdx(idx)}
              className={`min-h-[34px] rounded-lg px-3 text-xs font-semibold transition-colors ${
                idx === activeIdx
                  ? 'bg-[#C2410C] text-white'
                  : 'border border-[#DCDCDC] bg-white text-[#333333] hover:border-[#C2410C]'
              }`}
            >
              Slide {idx + 1}
            </button>
          </div>
        ))}
      </div>

      {/* 16:9 editable slide canvas */}
      {activeSlide && (
        <div className="relative rounded-xl border border-[#E7CFC3] bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-[#C2410C]">
              Slide {activeIdx + 1} of {slides.length}
            </span>
            <button
              type="button"
              disabled={slides.length <= 1}
              onClick={() => deleteSlide(activeIdx)}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-[#767676] hover:bg-[#FDF2F2] hover:text-[#D71920] disabled:opacity-30"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Slide
            </button>
          </div>
          <input
            type="text"
            aria-label="Slide title"
            value={activeSlide.title}
            onChange={(e) => updateSlide(activeSlide.id, { title: e.target.value })}
            placeholder="Slide title..."
            className="w-full border-b border-[#EFEFEF] pb-2 font-display text-xl font-bold text-[#D71920] focus:border-[#C2410C] focus:outline-none sm:text-2xl"
          />
          <textarea
            rows={8}
            aria-label="Slide body text"
            value={activeSlide.body}
            onChange={(e) => updateSlide(activeSlide.id, { body: e.target.value })}
            placeholder="Enter slide bullet points or body text..."
            className="mt-4 w-full resize-y bg-transparent text-sm leading-relaxed text-[#333333] focus:outline-none tu-scroll"
          />
        </div>
      )}
    </div>
  );
}
