import { useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  AlertCircle,
  Check,
  Copy,
  Download,
  FileUp,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { renderTextToPdf } from '../../utils/docEngine';
import { copyToClipboard, downloadBlob, formatBytes } from '../../utils/download';
import { analyzeText } from '../../utils/textEngine';
import { sanitizeImageFilename } from '../../utils/textToImageEngine';

const DEFAULT_TITLE = 'Tools Universe Notes';
const DEFAULT_BODY =
  'Convert any notes, essays, drafts, or plain text into a clean, printable PDF directly inside your browser.\n\n' +
  'Customize page size, orientation, font family, spacing, margins, alignment, and page numbers before downloading. ' +
  'All processing happens locally on your device—no software installation required.';

export function TextToPdfWorkspace() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState(DEFAULT_TITLE);
  const [text, setText] = useState(DEFAULT_BODY);
  const [pageSize, setPageSize] = useState<'a4' | 'letter'>('a4');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [fontFamily, setFontFamily] = useState<'helvetica' | 'times' | 'courier'>('helvetica');
  const [fontSize, setFontSize] = useState(11);
  const [lineSpacing, setLineSpacing] = useState(1.5);
  const [margin, setMargin] = useState(48);
  const [align, setAlign] = useState<'left' | 'center' | 'right'>('left');
  const [showPageNumbers, setShowPageNumbers] = useState(true);
  const [filename, setFilename] = useState('tools-universe-document');

  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [lastSummary, setLastSummary] = useState<{ filename: string; bytes: number } | null>(null);

  const stats = useMemo(() => analyzeText(text), [text]);

  const previewFontClass =
    fontFamily === 'times'
      ? 'font-serif'
      : fontFamily === 'courier'
        ? 'font-mono'
        : 'font-sans';

  const aspectRatioStyle =
    pageSize === 'letter'
      ? orientation === 'landscape'
        ? '11 / 8.5'
        : '8.5 / 11'
      : orientation === 'landscape'
        ? '297 / 210'
        : '210 / 297';

  async function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    try {
      const content = await file.text();
      setText(content);
      const cleanName = file.name.replace(/\.[^.]+$/, '');
      if (cleanName) {
        setTitle(cleanName);
        setFilename(sanitizeImageFilename(cleanName));
      }
    } catch {
      setError('Unable to read the selected text file.');
    }
  }

  function handleReset() {
    setTitle(DEFAULT_TITLE);
    setText(DEFAULT_BODY);
    setPageSize('a4');
    setOrientation('portrait');
    setFontFamily('helvetica');
    setFontSize(11);
    setLineSpacing(1.5);
    setMargin(48);
    setAlign('left');
    setShowPageNumbers(true);
    setFilename('tools-universe-document');
    setLastSummary(null);
    setError(null);
  }

  async function handleGeneratePdf() {
    if (!text.trim() && !title.trim()) {
      setError('Please enter some text or a title before generating the PDF.');
      return;
    }
    setGenerating(true);
    setError(null);
    try {
      const bytes = await renderTextToPdf(text, {
        title: title.trim() || undefined,
        pageSize,
        orientation,
        fontFamily,
        fontSize,
        lineSpacing,
        margin,
        align,
        showPageNumbers,
      });
      const outName = `${sanitizeImageFilename(filename)}.pdf`;
      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      downloadBlob(blob, outName);
      setLastSummary({ filename: outName, bytes: blob.size });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate PDF.');
    } finally {
      setGenerating(false);
    }
  }

  const outFilename = `${sanitizeImageFilename(filename)}.pdf`;
  const previewMarginPct = Math.round((margin / 595) * 100);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Left: Editor & formatting controls */}
      <div className="space-y-5 lg:col-span-7">
        <div className="rounded-xl bg-[#F5F5F5] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="t2p-title" className="text-xs font-semibold text-[#1A1A1A]">
              Document Title (Optional)
            </label>
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.md,.csv,.log,.json,text/plain"
                onChange={handleImportFile}
                className="hidden"
                aria-label="Import text file"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#DCDCDC] bg-white px-3 text-xs font-semibold text-[#333333] hover:border-[#D71920] hover:text-[#D71920]"
              >
                <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
                Import .txt / .md
              </button>
              <button
                type="button"
                disabled={!text}
                onClick={async () => {
                  if (await copyToClipboard(text)) {
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 1800);
                  }
                }}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#DCDCDC] bg-white px-3 text-xs font-semibold text-[#333333] hover:border-[#D71920] disabled:opacity-40"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-[#15803D]" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          <input
            id="t2p-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Meeting Summary or Study Notes"
            className="w-full rounded-lg border border-[#DCDCDC] bg-white px-3.5 py-2.5 text-sm text-[#1A1A1A] focus:border-[#D71920] focus:outline-none focus:ring-2 focus:ring-[#D71920]/20"
          />

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
              <label htmlFor="t2p-body" className="font-semibold text-[#1A1A1A]">
                Document Text
              </label>
              <div className="flex items-center gap-3">
                <span className="tabular-nums text-[#595959]">
                  {stats.words} words · {stats.characters} chars · {stats.lines} lines
                </span>
                <button
                  type="button"
                  disabled={!text}
                  onClick={() => setText('')}
                  className="inline-flex min-h-[30px] items-center rounded-lg border border-[#DCDCDC] bg-white px-2.5 text-xs font-semibold text-[#595959] hover:border-[#D71920] hover:text-[#D71920] disabled:opacity-40"
                >
                  Clear
                </button>
              </div>
            </div>
            <textarea
              id="t2p-body"
              rows={11}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type or paste your text here..."
              className="w-full rounded-lg border border-[#DCDCDC] bg-white p-3.5 text-sm leading-relaxed text-[#1A1A1A] focus:border-[#D71920] focus:outline-none focus:ring-2 focus:ring-[#D71920]/20"
            />
          </div>
        </div>

        {/* Page & typography settings */}
        <div className="rounded-xl bg-[#F5F5F5] p-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="t2p-size" className="mb-1 block text-xs font-semibold text-[#595959]">
                Page Size
              </label>
              <select
                id="t2p-size"
                value={pageSize}
                onChange={(e) => setPageSize(e.target.value as 'a4' | 'letter')}
                className="w-full rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-sm text-[#1A1A1A]"
              >
                <option value="a4">A4</option>
                <option value="letter">US Letter</option>
              </select>
            </div>
            <div>
              <label htmlFor="t2p-orientation" className="mb-1 block text-xs font-semibold text-[#595959]">
                Orientation
              </label>
              <select
                id="t2p-orientation"
                value={orientation}
                onChange={(e) => setOrientation(e.target.value as 'portrait' | 'landscape')}
                className="w-full rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-sm text-[#1A1A1A]"
              >
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </select>
            </div>
            <div>
              <label htmlFor="t2p-font" className="mb-1 block text-xs font-semibold text-[#595959]">
                Font Family
              </label>
              <select
                id="t2p-font"
                value={fontFamily}
                onChange={(e) => setFontFamily(e.target.value as typeof fontFamily)}
                className="w-full rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-sm text-[#1A1A1A]"
              >
                <option value="helvetica">Helvetica</option>
                <option value="times">Times Roman</option>
                <option value="courier">Courier</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="t2p-fontsize" className="mb-1 block text-xs font-semibold text-[#595959]">
                Font Size ({fontSize} pt)
              </label>
              <input
                id="t2p-fontsize"
                type="range"
                min={8}
                max={20}
                value={fontSize}
                onChange={(e) => setFontSize(Number(e.target.value))}
                className="w-full accent-[#D71920]"
              />
            </div>
            <div>
              <label htmlFor="t2p-spacing" className="mb-1 block text-xs font-semibold text-[#595959]">
                Line Spacing ({lineSpacing.toFixed(2)}×)
              </label>
              <input
                id="t2p-spacing"
                type="range"
                min={1.15}
                max={2.0}
                step={0.05}
                value={lineSpacing}
                onChange={(e) => setLineSpacing(Number(e.target.value))}
                className="w-full accent-[#D71920]"
              />
            </div>
            <div>
              <label htmlFor="t2p-margin" className="mb-1 block text-xs font-semibold text-[#595959]">
                Margins ({margin} pt)
              </label>
              <input
                id="t2p-margin"
                type="range"
                min={28}
                max={84}
                step={4}
                value={margin}
                onChange={(e) => setMargin(Number(e.target.value))}
                className="w-full accent-[#D71920]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E5E5E5] pt-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-[#595959]">Alignment</span>
              {[
                { id: 'left' as const, icon: AlignLeft, label: 'Align left' },
                { id: 'center' as const, icon: AlignCenter, label: 'Align center' },
                { id: 'right' as const, icon: AlignRight, label: 'Align right' },
              ].map((item) => {
                const Icon = item.icon;
                const active = align === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-label={item.label}
                    aria-pressed={active}
                    onClick={() => setAlign(item.id)}
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
                      active
                        ? 'border-[#D71920] bg-[#D71920] text-white'
                        : 'border-[#DCDCDC] bg-white text-[#333333] hover:border-[#D71920]'
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </button>
                );
              })}
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#333333]">
              <input
                type="checkbox"
                checked={showPageNumbers}
                onChange={(e) => setShowPageNumbers(e.target.checked)}
                className="h-4 w-4 accent-[#D71920]"
              />
              Add page numbers
            </label>
          </div>
        </div>

        {/* File name & reset */}
        <div className="flex flex-col gap-3 rounded-xl bg-[#F5F5F5] p-5 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label htmlFor="t2p-filename" className="mb-1 block text-xs font-semibold text-[#595959]">
              Output PDF File Name
            </label>
            <input
              id="t2p-filename"
              type="text"
              value={filename}
              onChange={(e) => setFilename(e.target.value)}
              className="w-full rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-sm text-[#1A1A1A]"
            />
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-[#DCDCDC] bg-white px-4 text-xs font-semibold text-[#333333] hover:border-[#D71920] hover:text-[#D71920]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>

      {/* Right: Live page preview & download */}
      <div className="lg:col-span-5">
        <div className="sticky top-24 space-y-4 rounded-xl border border-[#E5E5E5] bg-white p-4">
          <div className="flex items-center justify-between gap-2 text-xs text-[#595959]">
            <span className="font-semibold text-[#1A1A1A]">Document Preview</span>
            <span className="uppercase tabular-nums">
              {pageSize} · {orientation}
            </span>
          </div>

          <div className="flex justify-center rounded-lg border border-[#E5E5E5] bg-[#F5F5F5] p-4">
            <div
              className={`relative flex w-full max-w-[340px] flex-col overflow-hidden bg-white shadow-sm ${previewFontClass}`}
              style={{
                aspectRatio: aspectRatioStyle,
                padding: `${Math.max(4, previewMarginPct)}%`,
              }}
            >
              {title.trim() && (
                <div className="mb-3 border-b border-[#E5E5E5] pb-2">
                  <p
                    className="truncate text-[13px] font-bold text-[#D71920]"
                    style={{ textAlign: align }}
                  >
                    {title}
                  </p>
                </div>
              )}

              <div
                className="flex-1 overflow-hidden whitespace-pre-wrap break-words text-[#333333]"
                style={{
                  fontSize: `${Math.max(7.5, Math.min(13, fontSize * 0.72))}px`,
                  lineHeight: lineSpacing,
                  textAlign: align,
                }}
              >
                {text || (
                  <span className="text-[#9CA3AF]">Your text preview will appear here...</span>
                )}
              </div>

              {showPageNumbers && (
                <p className="mt-2 pt-1 text-center text-[8px] text-[#767676]">
                  Page 1
                </p>
              )}
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-[#D71920]/30 bg-[#FDF2F2] px-3.5 py-2.5 text-xs text-[#A50F17]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {lastSummary && (
            <p className="rounded-lg border border-[#16A34A]/30 bg-[#F0FDF4] px-3.5 py-2 text-xs text-[#166534]">
              Saved <strong>{lastSummary.filename}</strong> ({formatBytes(lastSummary.bytes)})
            </p>
          )}

          <button
            type="button"
            disabled={generating}
            onClick={handleGeneratePdf}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#D71920] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#A50F17] disabled:opacity-60"
          >
            {generating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Generating PDF...
              </>
            ) : (
              <>
                <Download className="h-4 w-4" aria-hidden="true" />
                Generate &amp; Download {outFilename}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
