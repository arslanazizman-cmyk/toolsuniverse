import { useEffect, useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import { PDFDocument } from 'pdf-lib';
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  FileUp,
  FolderArchive,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { downloadBlob } from '../../utils/download';
import { canvasToBlob } from '../../utils/imageEngine';
import { sanitizeImageFilename } from '../../utils/textToImageEngine';
import {
  clampLineCount,
  computePageGeometry,
  ensureHandwritingFontsLoaded,
  getFontMeta,
  getFontsForLanguage,
  getLanguageMeta,
  getPageSpec,
  HANDWRITING_LANGUAGES,
  HANDWRITING_PAGE_SIZES,
  INK_COLORS,
  isDefaultSampleText,
  layoutHandwritingPages,
  LINE_COLORS,
  MARGIN_RED_HEX,
  renderHandwritingPageToCanvas,
  type HandwritingFontId,
  type HandwritingLanguageId,
  type HandwritingPageSizeId,
  type InkColorId,
  type LineColorId,
  type MarginSides,
} from '../../utils/handwritingEngine';

const DEFAULT_LANGUAGE: HandwritingLanguageId = 'english';
const DEFAULT_LANG_META = getLanguageMeta(DEFAULT_LANGUAGE);

const FONT_SAMPLE_WORD: Record<HandwritingLanguageId, string> = {
  english: 'Hello Hand',
  urdu: 'اردو خطاطی',
  hindi: 'हिन्दी लेख',
  spanish: 'Hola Español',
  arabic: 'خط اليد',
};

export function HandwritingWorkspace() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [language, setLanguage] = useState<HandwritingLanguageId>(DEFAULT_LANGUAGE);
  const [text, setText] = useState(DEFAULT_LANG_META.sampleText);
  const [inkColor, setInkColor] = useState<InkColorId>('blue');
  const [pageSize, setPageSize] = useState<HandwritingPageSizeId>('a4');
  const [lineCountInput, setLineCountInput] = useState('28');
  const [lineColor, setLineColor] = useState<LineColorId>('blue');
  const [marginSides, setMarginSides] = useState<MarginSides>('one');
  const [fontFamily, setFontFamily] = useState<HandwritingFontId>(DEFAULT_LANG_META.defaultFont);
  const [naturalJitter, setNaturalJitter] = useState(true);
  const [paperTint, setPaperTint] = useState<'white' | 'cream'>('white');
  const [filename, setFilename] = useState('handwritten-notes');

  const [pages, setPages] = useState<string[][]>([['']]);
  const [currentPage, setCurrentPage] = useState(0);
  const [fontsVersion, setFontsVersion] = useState(0);
  const [loadingFonts, setLoadingFonts] = useState(false);
  const [exporting, setExporting] = useState<'png' | 'zip' | 'pdf' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fontMenuOpen, setFontMenuOpen] = useState(false);
  const [focusedFontIndex, setFocusedFontIndex] = useState(0);
  const fontDropdownRef = useRef<HTMLDivElement>(null);
  const fontTriggerRef = useRef<HTMLButtonElement>(null);
  const fontListRef = useRef<HTMLUListElement>(null);

  const numberOfLines = clampLineCount(Number(lineCountInput));
  const spec = getPageSpec(pageSize);
  const langMeta = getLanguageMeta(language);
  const availableFonts = useMemo(() => getFontsForLanguage(language), [language]);
  const activeFont = getFontMeta(fontFamily, language);
  const isRtl = langMeta.dir === 'rtl';

  // Dynamically load Google Fonts for the selected language & script subset.
  useEffect(() => {
    let active = true;
    setLoadingFonts(true);
    const probe = `${text.slice(0, 60)} ${langMeta.probeText}`;
    ensureHandwritingFontsLoaded(availableFonts, activeFont, probe)
      .catch(() => {
        // Ignore font-network errors and fall back to local serif/cursive stacks.
      })
      .finally(() => {
        if (active) {
          setLoadingFonts(false);
          setFontsVersion((v) => v + 1);
        }
      });

    return () => {
      active = false;
    };
  }, [language, fontFamily, availableFonts, activeFont, langMeta.probeText]);

  // Also ensure re-render once initial document fonts finish settling.
  useEffect(() => {
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      let active = true;
      document.fonts.ready.then(() => {
        if (active) setFontsVersion((v) => v + 1);
      });
      return () => {
        active = false;
      };
    }
  }, []);

  // Re-layout pages whenever text, language, font, or page geometry changes.
  useEffect(() => {
    const measureCanvas = document.createElement('canvas');
    const mctx = measureCanvas.getContext('2d');
    if (!mctx) return;

    const geom = computePageGeometry(spec, numberOfLines, marginSides, activeFont.id, language);
    mctx.direction = geom.dir;
    mctx.font = `${activeFont.weight ?? 400} ${geom.fontSize}px ${activeFont.stack}`;

    const nextPages = layoutHandwritingPages(
      text,
      geom.maxTextWidth,
      numberOfLines,
      (s) => mctx.measureText(s).width,
    );
    setPages(nextPages);
    setCurrentPage((prev) => Math.min(prev, Math.max(0, nextPages.length - 1)));
  }, [text, spec, numberOfLines, marginSides, activeFont, language, fontsVersion]);

  // Render active page preview on canvas.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const safeIndex = Math.min(currentPage, Math.max(0, pages.length - 1));
    renderHandwritingPageToCanvas(canvas, pages[safeIndex] || [''], {
      text,
      language,
      inkColor,
      pageSize,
      numberOfLines,
      lineColor,
      marginSides,
      fontFamily: activeFont.id,
      naturalJitter,
      paperTint,
      pageIndex: safeIndex,
    });
  }, [
    pages,
    currentPage,
    text,
    language,
    inkColor,
    pageSize,
    numberOfLines,
    lineColor,
    marginSides,
    activeFont,
    naturalJitter,
    paperTint,
    fontsVersion,
  ]);

  // Close font dropdown when clicking outside.
  useEffect(() => {
    if (!fontMenuOpen) return;
    function handleOutsideClick(e: MouseEvent) {
      if (fontDropdownRef.current && !fontDropdownRef.current.contains(e.target as Node)) {
        setFontMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [fontMenuOpen]);

  // Keep highlighted option visible when navigating the font dropdown with keyboard.
  useEffect(() => {
    if (!fontMenuOpen || !fontListRef.current) return;
    const activeEl = fontListRef.current.children[focusedFontIndex] as HTMLElement | undefined;
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [fontMenuOpen, focusedFontIndex]);

  function openFontMenu() {
    const idx = Math.max(0, availableFonts.findIndex((f) => f.id === activeFont.id));
    setFocusedFontIndex(idx);
    setFontMenuOpen(true);
  }

  function handleSelectFont(fontId: HandwritingFontId) {
    setFontFamily(fontId);
    setFontMenuOpen(false);
    fontTriggerRef.current?.focus();
  }

  function handleFontKeyDown(e: React.KeyboardEvent) {
    if (!fontMenuOpen) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openFontMenu();
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      setFontMenuOpen(false);
      fontTriggerRef.current?.focus();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setFocusedFontIndex((i) => (i + 1) % availableFonts.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setFocusedFontIndex((i) => (i - 1 + availableFonts.length) % availableFonts.length);
    } else if (e.key === 'Home') {
      e.preventDefault();
      setFocusedFontIndex(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setFocusedFontIndex(availableFonts.length - 1);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const target = availableFonts[focusedFontIndex];
      if (target) handleSelectFont(target.id);
    } else if (e.key === 'Tab') {
      setFontMenuOpen(false);
    }
  }

  function handleLanguageChange(nextLang: HandwritingLanguageId) {
    if (nextLang === language) return;
    const nextMeta = getLanguageMeta(nextLang);
    setLanguage(nextLang);
    setFontFamily(nextMeta.defaultFont);
    setFontMenuOpen(false);
    if (isDefaultSampleText(text)) {
      setText(nextMeta.sampleText);
    }
    setCurrentPage(0);
    setError(null);
  }

  async function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    try {
      const content = await file.text();
      setText(content);
      const base = file.name.replace(/\.[^.]+$/, '');
      if (base) setFilename(sanitizeImageFilename(base));
    } catch {
      setError('Unable to read the selected text file.');
    }
  }

  function handleReset() {
    setLanguage(DEFAULT_LANGUAGE);
    setText(DEFAULT_LANG_META.sampleText);
    setInkColor('blue');
    setPageSize('a4');
    setLineCountInput('28');
    setLineColor('blue');
    setMarginSides('one');
    setFontFamily(DEFAULT_LANG_META.defaultFont);
    setNaturalJitter(true);
    setPaperTint('white');
    setFilename('handwritten-notes');
    setCurrentPage(0);
    setFontMenuOpen(false);
    setError(null);
  }

  async function handleDownloadCurrentPng() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setExporting('png');
    setError(null);
    try {
      await ensureHandwritingFontsLoaded(availableFonts, activeFont, `${text.slice(0, 80)} ${langMeta.probeText}`);
      const safeIndex = Math.min(currentPage, Math.max(0, pages.length - 1));
      renderHandwritingPageToCanvas(canvas, pages[safeIndex] || [''], {
        text,
        language,
        inkColor,
        pageSize,
        numberOfLines,
        lineColor,
        marginSides,
        fontFamily: activeFont.id,
        naturalJitter,
        paperTint,
        pageIndex: safeIndex,
      });
      const { blob } = await canvasToBlob(canvas, 'image/png', 1);
      const safeName = sanitizeImageFilename(filename);
      const outName = pages.length > 1 ? `${safeName}-page-${safeIndex + 1}.png` : `${safeName}.png`;
      downloadBlob(blob, outName);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export PNG.');
    } finally {
      setExporting(null);
    }
  }

  async function handleDownloadAllZip() {
    setExporting('zip');
    setError(null);
    try {
      await ensureHandwritingFontsLoaded(availableFonts, activeFont, `${text.slice(0, 80)} ${langMeta.probeText}`);
      const zip = new JSZip();
      const offscreen = document.createElement('canvas');
      const safeName = sanitizeImageFilename(filename);

      for (let i = 0; i < pages.length; i++) {
        renderHandwritingPageToCanvas(offscreen, pages[i], {
          text,
          language,
          inkColor,
          pageSize,
          numberOfLines,
          lineColor,
          marginSides,
          fontFamily: activeFont.id,
          naturalJitter,
          paperTint,
          pageIndex: i,
        });
        const { blob } = await canvasToBlob(offscreen, 'image/png', 1);
        zip.file(`${safeName}-page-${i + 1}.png`, await blob.arrayBuffer());
      }

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      downloadBlob(zipBlob, `${safeName}-pages.zip`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export ZIP archive.');
    } finally {
      setExporting(null);
    }
  }

  async function handleDownloadPdf() {
    setExporting('pdf');
    setError(null);
    try {
      await ensureHandwritingFontsLoaded(availableFonts, activeFont, `${text.slice(0, 80)} ${langMeta.probeText}`);
      const pdfDoc = await PDFDocument.create();
      const offscreen = document.createElement('canvas');
      const safeName = sanitizeImageFilename(filename);

      for (let i = 0; i < pages.length; i++) {
        renderHandwritingPageToCanvas(offscreen, pages[i], {
          text,
          language,
          inkColor,
          pageSize,
          numberOfLines,
          lineColor,
          marginSides,
          fontFamily: activeFont.id,
          naturalJitter,
          paperTint,
          pageIndex: i,
        });
        const { blob } = await canvasToBlob(offscreen, 'image/jpeg', 0.92);
        const embedded = await pdfDoc.embedJpg(await blob.arrayBuffer());
        const page = pdfDoc.addPage([spec.pdfWidthPt, spec.pdfHeightPt]);
        page.drawImage(embedded, {
          x: 0,
          y: 0,
          width: spec.pdfWidthPt,
          height: spec.pdfHeightPt,
        });
      }

      const pdfBytes = await pdfDoc.save();
      downloadBlob(new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' }), `${safeName}.pdf`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export PDF.');
    } finally {
      setExporting(null);
    }
  }

  const safePageIndex = Math.min(currentPage, Math.max(0, pages.length - 1));
  const safeName = sanitizeImageFilename(filename);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Left column: Language, Text, Fonts & Notebook options */}
      <div className="space-y-5 lg:col-span-6">
        {/* Language & Handwriting Font Dropdowns */}
        <div className="rounded-xl bg-[#F5F5F5] p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)]">
            {/* Language Dropdown */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="hw-language" className="text-xs font-semibold text-[#1A1A1A]">
                  Language
                </label>
                <span className="text-[11px] text-[#595959]">
                  {isRtl ? 'RTL' : 'LTR'}
                </span>
              </div>
              <div className="relative">
                <select
                  id="hw-language"
                  value={language}
                  onChange={(e) => handleLanguageChange(e.target.value as HandwritingLanguageId)}
                  className="w-full min-h-[44px] appearance-none rounded-lg border border-[#DCDCDC] bg-white pl-3 pr-9 text-sm font-medium text-[#1A1A1A] hover:border-[#D71920] focus:border-[#D71920] focus:outline-none focus:ring-2 focus:ring-[#D71920]/20"
                >
                  {HANDWRITING_LANGUAGES.map((lang) => (
                    <option key={lang.id} value={lang.id}>
                      {lang.nativeLabel !== lang.label ? `${lang.label} (${lang.nativeLabel})` : lang.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#595959]"
                  aria-hidden="true"
                />
              </div>
            </div>

            {/* Handwriting Font Dropdown (custom menu showing real font previews) */}
            <div className="space-y-1.5" ref={fontDropdownRef}>
              <div className="flex items-center justify-between gap-2">
                <span id="hw-font-label" className="text-xs font-semibold text-[#1A1A1A]">
                  Handwriting Font
                </span>
                {loadingFonts ? (
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#595959]">
                    <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                    Loading…
                  </span>
                ) : (
                  <span className="text-[11px] text-[#595959]">
                    {availableFonts.length} styles
                  </span>
                )}
              </div>
              <div className="relative">
                <button
                  ref={fontTriggerRef}
                  id="hw-font"
                  type="button"
                  aria-haspopup="listbox"
                  aria-expanded={fontMenuOpen}
                  aria-labelledby="hw-font-label hw-font-value"
                  aria-controls={fontMenuOpen ? 'hw-font-listbox' : undefined}
                  onClick={() => (fontMenuOpen ? setFontMenuOpen(false) : openFontMenu())}
                  onKeyDown={handleFontKeyDown}
                  className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-lg border bg-white pl-3 pr-3 text-left transition-colors focus:border-[#D71920] focus:outline-none focus:ring-2 focus:ring-[#D71920]/20 ${
                    fontMenuOpen ? 'border-[#D71920] ring-2 ring-[#D71920]/20' : 'border-[#DCDCDC] hover:border-[#D71920]'
                  }`}
                >
                  <span id="hw-font-value" className="flex min-w-0 flex-1 items-center justify-between gap-2.5">
                    <span className="truncate text-sm font-medium text-[#1A1A1A]">
                      {activeFont.id}
                    </span>
                    <span
                      dir={langMeta.dir}
                      style={{ fontFamily: activeFont.stack }}
                      className="shrink-0 text-base leading-normal text-[#595959]"
                    >
                      {FONT_SAMPLE_WORD[language]}
                    </span>
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#595959] transition-transform ${fontMenuOpen ? 'rotate-180 text-[#D71920]' : ''}`}
                    aria-hidden="true"
                  />
                </button>

                {fontMenuOpen && (
                  <ul
                    ref={fontListRef}
                    id="hw-font-listbox"
                    role="listbox"
                    aria-labelledby="hw-font-label"
                    aria-activedescendant={`hw-font-opt-${availableFonts[focusedFontIndex]?.id ?? activeFont.id}`}
                    tabIndex={-1}
                    onKeyDown={handleFontKeyDown}
                    className="absolute left-0 right-0 z-30 mt-1.5 max-h-80 overflow-y-auto rounded-lg border border-[#DCDCDC] bg-white p-1.5 shadow-lg focus:outline-none"
                  >
                    {availableFonts.map((f, index) => {
                      const selected = activeFont.id === f.id;
                      const highlighted = focusedFontIndex === index;
                      return (
                        <li
                          key={f.id}
                          id={`hw-font-opt-${f.id}`}
                          role="option"
                          aria-selected={selected}
                          onMouseEnter={() => setFocusedFontIndex(index)}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            handleSelectFont(f.id);
                          }}
                          className={`flex cursor-pointer items-center justify-between gap-3 rounded-md px-3 py-1.5 transition-colors ${
                            selected
                              ? 'bg-[#FDF2F2] text-[#D71920]'
                              : highlighted
                                ? 'bg-[#F5F5F5] text-[#1A1A1A]'
                                : 'text-[#1A1A1A] hover:bg-[#F5F5F5]'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <span
                              dir={langMeta.dir}
                              style={{ fontFamily: f.stack }}
                              className={`block py-0.5 text-xl leading-relaxed ${
                                isRtl ? 'text-right' : 'text-left'
                              }`}
                            >
                              {FONT_SAMPLE_WORD[language]}
                            </span>
                            <bdi className={`block truncate text-[11px] font-medium leading-snug ${selected ? 'text-[#D71920]' : 'text-[#595959]'}`}>
                              {f.label}
                            </bdi>
                          </div>
                          {selected && <Check className="h-4 w-4 shrink-0 text-[#D71920]" aria-hidden="true" />}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Text Editor */}
        <div className="rounded-xl bg-[#F5F5F5] p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="hw-text" className="text-xs font-semibold text-[#1A1A1A]">
              Your Text ({langMeta.label})
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.md,.log,text/plain"
                onChange={handleImportFile}
                className="hidden"
                aria-label="Import text file"
              />
              <button
                type="button"
                onClick={() => setText(langMeta.sampleText)}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#DCDCDC] bg-white px-3 text-xs font-semibold text-[#333333] hover:border-[#D71920] hover:text-[#D71920]"
              >
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                Sample
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#DCDCDC] bg-white px-3 text-xs font-semibold text-[#333333] hover:border-[#D71920] hover:text-[#D71920]"
              >
                <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
                Import .txt
              </button>
              <button
                type="button"
                disabled={!text}
                onClick={() => setText('')}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#DCDCDC] bg-white px-3 text-xs font-semibold text-[#595959] hover:border-[#D71920] hover:text-[#D71920] disabled:opacity-40"
              >
                Clear
              </button>
            </div>
          </div>

          <textarea
            id="hw-text"
            dir={langMeta.dir}
            rows={7}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={langMeta.placeholder}
            className={`w-full rounded-lg border border-[#DCDCDC] bg-white p-3.5 text-sm leading-relaxed text-[#1A1A1A] focus:border-[#D71920] focus:outline-none focus:ring-2 focus:ring-[#D71920]/20 ${
              isRtl ? 'text-right' : 'text-left'
            }`}
          />
          <p className="text-xs text-[#595959] tabular-nums">
            Automatically paginated into <strong>{pages.length}</strong> page{pages.length === 1 ? '' : 's'} at <strong>{numberOfLines}</strong> lines per page.
          </p>
        </div>

        {/* Ink Color + Line Color + Margin Lines */}
        <div className="rounded-xl bg-[#F5F5F5] p-5 space-y-5">
          {/* Ink Color */}
          <div>
            <span className="mb-2 block text-xs font-semibold text-[#1A1A1A]">Ink Color</span>
            <div className="grid grid-cols-3 gap-2.5">
              {(['blue', 'black', 'red'] as InkColorId[]).map((id) => {
                const info = INK_COLORS[id];
                const active = inkColor === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setInkColor(id)}
                    className={`flex min-h-[42px] items-center justify-center gap-2 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                      active
                        ? 'border-[#D71920] bg-white text-[#D71920] ring-2 ring-[#D71920]/20'
                        : 'border-[#DCDCDC] bg-white text-[#333333] hover:border-[#D71920]'
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/15"
                      style={{ backgroundColor: info.hex }}
                      aria-hidden="true"
                    />
                    <span className="capitalize">{id}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Page Size + Number of Lines */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="hw-pagesize" className="mb-1.5 block text-xs font-semibold text-[#1A1A1A]">
                Page Size
              </label>
              <select
                id="hw-pagesize"
                value={pageSize}
                onChange={(e) => setPageSize(e.target.value as HandwritingPageSizeId)}
                className="w-full min-h-[42px] rounded-lg border border-[#DCDCDC] bg-white px-3 text-sm text-[#1A1A1A]"
              >
                {HANDWRITING_PAGE_SIZES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label} ({p.dimensionsLabel})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="hw-line-count" className="mb-1.5 block text-xs font-semibold text-[#1A1A1A]">
                Number of Lines (5–60)
              </label>
              <input
                id="hw-line-count"
                type="number"
                min={5}
                max={60}
                value={lineCountInput}
                onChange={(e) => setLineCountInput(e.target.value)}
                onBlur={() => setLineCountInput(String(clampLineCount(Number(lineCountInput))))}
                className="w-full min-h-[42px] rounded-lg border border-[#DCDCDC] bg-white px-3.5 text-sm text-[#1A1A1A] tabular-nums focus:border-[#D71920] focus:outline-none focus:ring-2 focus:ring-[#D71920]/20"
              />
            </div>
          </div>

          {/* Color of Lines */}
          <div>
            <span className="mb-2 block text-xs font-semibold text-[#1A1A1A]">Color of Lines</span>
            <div className="grid grid-cols-2 gap-2.5">
              {(['blue', 'black'] as LineColorId[]).map((id) => {
                const info = LINE_COLORS[id];
                const active = lineColor === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setLineColor(id)}
                    className={`flex min-h-[42px] items-center justify-center gap-2 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                      active
                        ? 'border-[#D71920] bg-white text-[#D71920] ring-2 ring-[#D71920]/20'
                        : 'border-[#DCDCDC] bg-white text-[#333333] hover:border-[#D71920]'
                    }`}
                  >
                    <span
                      className="h-0.5 w-6 shrink-0"
                      style={{ backgroundColor: info.hex }}
                      aria-hidden="true"
                    />
                    <span className="capitalize">{id} Lines</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Red Margin Lines */}
          <div>
            <span className="mb-2 block text-xs font-semibold text-[#1A1A1A]">
              Margin Lines (Red)
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              {([
                { id: 'one' as MarginSides, label: isRtl ? 'One Side (Right)' : 'One Side (Left)' },
                { id: 'two' as MarginSides, label: 'Two Sides (Left & Right)' },
              ]).map((item) => {
                const active = marginSides === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setMarginSides(item.id)}
                    className={`flex min-h-[42px] items-center justify-center gap-2 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                      active
                        ? 'border-[#D71920] bg-white text-[#D71920] ring-2 ring-[#D71920]/20'
                        : 'border-[#DCDCDC] bg-white text-[#333333] hover:border-[#D71920]'
                    }`}
                  >
                    <span
                      className="h-4 w-0.5 shrink-0"
                      style={{ backgroundColor: MARGIN_RED_HEX }}
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                    {item.id === 'two' && (
                      <span
                        className="h-4 w-0.5 shrink-0"
                        style={{ backgroundColor: MARGIN_RED_HEX }}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Paper tone, jitter & file name */}
        <div className="rounded-xl bg-[#F5F5F5] p-5 space-y-4">
          <div>
            <label htmlFor="hw-paper" className="mb-1.5 block text-xs font-semibold text-[#595959]">
              Paper Tone
            </label>
            <select
              id="hw-paper"
              value={paperTint}
              onChange={(e) => setPaperTint(e.target.value as 'white' | 'cream')}
              className="w-full min-h-[40px] rounded-lg border border-[#DCDCDC] bg-white px-3 text-sm text-[#1A1A1A]"
            >
              <option value="white">Bright White Paper</option>
              <option value="cream">Warm Notebook Paper</option>
            </select>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#333333]">
            <input
              type="checkbox"
              checked={naturalJitter}
              onChange={(e) => setNaturalJitter(e.target.checked)}
              className="h-4 w-4 accent-[#D71920]"
            />
            Natural handwriting variation (subtle slant &amp; baseline drift)
          </label>

          <div className="flex flex-col gap-3 border-t border-[#E5E5E5] pt-4 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label htmlFor="hw-filename" className="mb-1 block text-xs font-semibold text-[#595959]">
                File Name
              </label>
              <input
                id="hw-filename"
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
      </div>

      {/* Right column: Live lined notebook canvas preview & downloads */}
      <div className="lg:col-span-6">
        <div className="sticky top-24 space-y-4 rounded-xl border border-[#E5E5E5] bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#595959]">
            <span className="font-semibold text-[#1A1A1A]">
              Live Notebook Preview
            </span>
            <span className="tabular-nums">
              {langMeta.label} · {activeFont.id} · {spec.label} · {numberOfLines} lines
            </span>
          </div>

          <div className="flex items-center justify-center rounded-lg border border-[#E5E5E5] bg-[#F5F5F5] p-3">
            <canvas
              ref={canvasRef}
              aria-label="Live handwritten notebook page preview"
              className="h-auto max-h-[620px] w-full border border-[#DCDCDC] object-contain shadow-sm"
            />
          </div>

          {pages.length > 1 && (
            <div className="flex items-center justify-between gap-2 rounded-lg bg-[#F5F5F5] px-3 py-2">
              <button
                type="button"
                disabled={safePageIndex === 0}
                onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[#DCDCDC] bg-white px-2.5 text-xs font-semibold text-[#333333] hover:border-[#D71920] disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Prev
              </button>
              <span className="text-xs font-semibold text-[#1A1A1A] tabular-nums">
                Page {safePageIndex + 1} of {pages.length}
              </span>
              <button
                type="button"
                disabled={safePageIndex >= pages.length - 1}
                onClick={() => setCurrentPage((p) => Math.min(pages.length - 1, p + 1))}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[#DCDCDC] bg-white px-2.5 text-xs font-semibold text-[#333333] hover:border-[#D71920] disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-[#D71920]/30 bg-[#FDF2F2] px-3.5 py-2.5 text-xs text-[#A50F17]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              disabled={exporting !== null}
              onClick={handleDownloadPdf}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#D71920] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#A50F17] disabled:opacity-60"
            >
              {exporting === 'pdf' ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="h-4 w-4" aria-hidden="true" />
              )}
              Download PDF
            </button>

            <button
              type="button"
              disabled={exporting !== null}
              onClick={handleDownloadCurrentPng}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#DCDCDC] bg-white px-4 text-sm font-semibold text-[#1A1A1A] transition-colors hover:border-[#D71920] hover:text-[#D71920] disabled:opacity-60"
            >
              {exporting === 'png' ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="h-4 w-4" aria-hidden="true" />
              )}
              {pages.length > 1 ? `Page ${safePageIndex + 1} PNG` : 'Download PNG'}
            </button>
          </div>

          {pages.length > 1 && (
            <button
              type="button"
              disabled={exporting !== null}
              onClick={handleDownloadAllZip}
              className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-[#DCDCDC] bg-white px-4 text-sm font-semibold text-[#1A1A1A] transition-colors hover:border-[#D71920] hover:text-[#D71920] disabled:opacity-60"
            >
              {exporting === 'zip' ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <FolderArchive className="h-4 w-4" aria-hidden="true" />
              )}
              Download All {pages.length} Pages ({safeName}-pages.zip)
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
