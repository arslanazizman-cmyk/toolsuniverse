import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Loader2,
  RotateCw,
  Trash2,
} from 'lucide-react';
import type { ToolItem } from '../../data/toolsCatalog';
import { FileDropzone } from '../FileDropzone';
import {
  copyToClipboard,
  downloadBlob,
  downloadBytes,
  downloadText,
  formatBytes,
  stripExtension,
} from '../../utils/download';
import {
  compressPdf,
  convertImagesToPdf,
  convertPdfToImages,
  convertPdfToPowerPoint,
  extractExcelSheetsFromPdf,
  extractSlidesFromPdf,
  extractTextFromPdf,
  extractWordModelFromPdf,
  getPdfPageCount,
  mergePdfs,
  organizeOrRotatePdf,
  parsePageRange,
  protectPdf,
  renderPdfThumbnails,
  signPdf,
  splitPdf,
  unlockPdf,
  watermarkPdf,
  zipBlobs,
  type PdfPagePreview,
  type RenderedImageResult,
} from '../../utils/pdfEngine';
import {
  convertExcelToPdf,
  convertPowerPointToPdf,
  csvTextToExcelBlob,
  excelSheetToCsv,
  extractWordText,
  htmlToPlainText,
  parseExcelSheets,
  renderTextToPdf,
  rtfToPlainText,
} from '../../utils/docEngine';
import type { EditableSheet, EditableSlide, EditableWordDocument } from '../../utils/editableDoc';
import {
  PresentationEditor,
  SpreadsheetEditor,
  WordDocumentEditor,
} from './EditableDocumentPanel';
import type * as XLSX from 'xlsx';

interface EditablePageItem {
  id: string;
  sourceIndex: number;
  pageNumber: number;
  dataUrl: string;
  rotation: number;
  removed: boolean;
}

export function PdfDocToolWorkspace({ tool }: { tool: ToolItem }) {
  const [files, setFiles] = useState<File[]>([]);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Outputs
  const [outputBytes, setOutputBytes] = useState<{ bytes: Uint8Array; filename: string; mime: string } | null>(null);
  const [outputBlob, setOutputBlob] = useState<{ blob: Blob; filename: string } | null>(null);
  const [outputText, setOutputText] = useState('');
  const [originalOutputText, setOriginalOutputText] = useState('');
  const [editableWord, setEditableWord] = useState<{ doc: EditableWordDocument; filename: string } | null>(null);
  const [editableSheets, setEditableSheets] = useState<{ sheets: EditableSheet[]; filename: string } | null>(null);
  const [editableSlides, setEditableSlides] = useState<{ slides: EditableSlide[]; title: string; filename: string } | null>(null);
  const [editableWordPdfText, setEditableWordPdfText] = useState<{ text: string; filename: string } | null>(null);
  const [rebuildingPdf, setRebuildingPdf] = useState(false);
  const [copied, setCopied] = useState(false);
  const [renderedImages, setRenderedImages] = useState<RenderedImageResult[]>([]);
  const [splitResults, setSplitResults] = useState<{ filename: string; bytes: Uint8Array }[]>([]);

  // Page preview / organize state
  const [pageCount, setPageCount] = useState(0);
  const [pages, setPages] = useState<EditablePageItem[]>([]);
  const [loadingPreviews, setLoadingPreviews] = useState(false);

  // Tool options
  const [pageSize, setPageSize] = useState<'a4' | 'letter' | 'fit'>('a4');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [margin, setMargin] = useState(24);
  const [splitMode, setSplitMode] = useState<'range' | 'all'>('range');
  const [splitRange, setSplitRange] = useState('1');
  const [compressLevel, setCompressLevel] = useState<'low' | 'medium' | 'strong'>('medium');
  const [imgScale, setImgScale] = useState(1.5);
  const [imgQuality, setImgQuality] = useState(0.88);
  const [pptxMode, setPptxMode] = useState<'images' | 'text'>('text');

  // Password tools
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Watermark
  const [wmText, setWmText] = useState('CONFIDENTIAL');
  const [wmSize, setWmSize] = useState(44);
  const [wmOpacity, setWmOpacity] = useState(0.28);
  const [wmAngle, setWmAngle] = useState(45);
  const [wmColor, setWmColor] = useState('#D71920');

  // Sign PDF
  const [sigMode, setSigMode] = useState<'draw' | 'type' | 'upload'>('draw');
  const [sigText, setSigText] = useState('Your Signature');
  const [sigColor, setSigColor] = useState('#1A1A1A');
  const [sigUploadUrl, setSigUploadUrl] = useState('');
  const [sigPage, setSigPage] = useState(1);
  const [sigPos, setSigPos] = useState<'bottom-right' | 'bottom-left' | 'bottom-center' | 'top-right'>('bottom-right');
  const [sigWidth, setSigWidth] = useState(24);
  const sigCanvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawingRef = useRef(false);
  const hasDrawnRef = useRef(false);
  const [removeRangeInput, setRemoveRangeInput] = useState('');

  // Text-based doc tools (TXT / HTML / RTF / CSV)
  const [rawTextInput, setRawTextInput] = useState('');
  const [fontSize, setFontSize] = useState(11);
  const [excelSheets, setExcelSheets] = useState<{ sheetNames: string[]; preview: Record<string, string[][]>; workbook: XLSX.WorkBook } | null>(null);
  const [activeSheet, setActiveSheet] = useState('');

  const isMultiFile = tool.slug === 'merge-pdf' || tool.slug === 'jpg-to-pdf' || tool.slug === 'image-to-pdf';
  const needsPagePreviews = ['rotate-pdf', 'remove-pdf-pages', 'organize-pdf'].includes(tool.slug);
  const allowsDirectPaste = ['txt-to-pdf', 'html-to-pdf', 'rtf-to-pdf', 'csv-to-excel'].includes(tool.slug);

  // Reset tool state when switching tools
  useEffect(() => {
    setFiles([]);
    setError(null);
    setStatusMessage(null);
    setOutputBytes(null);
    setOutputBlob(null);
    setOutputText('');
    setOriginalOutputText('');
    setEditableWord(null);
    setEditableSheets(null);
    setEditableSlides(null);
    setEditableWordPdfText(null);
    setRenderedImages([]);
    setSplitResults([]);
    setPages([]);
    setPageCount(0);
    setPassword('');
    setConfirmPassword('');
    setRemoveRangeInput('');
    hasDrawnRef.current = false;
    setExcelSheets(null);
    setActiveSheet('');
    setOrientation(tool.slug === 'excel-to-pdf' ? 'landscape' : 'portrait');
    if (tool.slug === 'html-to-pdf') {
      setRawTextInput('<h1>Project Summary</h1>\n<p>Tools Universe converts clean HTML documents into formatted PDF files directly in your browser.</p>\n<ul><li>Fast local processing</li><li>Clean typography</li></ul>');
    } else if (tool.slug === 'csv-to-excel') {
      setRawTextInput('Product,Category,Price,Stock\nNotebook,Stationery,12.50,140\nMetal Ruler,Tools,8.99,85\nSketch Pad,Paper,15.00,60');
    } else if (tool.slug === 'txt-to-pdf') {
      setRawTextInput('Tools Universe Document Export\n\nPaste or upload your plain text notes here to generate a neatly paginated PDF document.');
    } else if (tool.slug === 'rtf-to-pdf') {
      setRawTextInput('{\\rtf1\\ansi Tools Universe\\par\\par Clean Rich Text conversion to PDF.\\par}');
    } else {
      setRawTextInput('');
    }
  }, [tool.slug]);

  // Load page count / thumbnails or text content when a file is selected
  useEffect(() => {
    const f = files[0];
    if (!f) {
      setPages([]);
      setPageCount(0);
      setExcelSheets(null);
      return;
    }

    setError(null);
    setOutputBytes(null);
    setOutputBlob(null);
    setOutputText('');
    setOriginalOutputText('');
    setEditableWord(null);
    setEditableSheets(null);
    setEditableSlides(null);
    setEditableWordPdfText(null);
    setRenderedImages([]);
    setSplitResults([]);

    if (allowsDirectPaste && tool.slug !== 'excel-to-csv') {
      f.text()
        .then((txt) => setRawTextInput(txt))
        .catch(() => setError('Unable to read file contents.'));
      return;
    }

    if (tool.slug === 'excel-to-csv') {
      parseExcelSheets(f)
        .then((parsed) => {
          setExcelSheets(parsed);
          setActiveSheet(parsed.sheetNames[0] || '');
        })
        .catch((err) => setError(err instanceof Error ? err.message : 'Unable to parse Excel workbook.'));
      return;
    }

    if (tool.slug === 'unlock-pdf' || isMultiFile || tool.engine !== 'pdf') return;

    let cancelled = false;
    (async () => {
      try {
        const bytes = new Uint8Array(await f.arrayBuffer());
        const count = await getPdfPageCount(bytes);
        if (cancelled) return;
        setPageCount(count);
        setSplitRange(count > 1 ? `1-${Math.min(2, count)}` : '1');
        setSigPage(1);

        if (needsPagePreviews) {
          setLoadingPreviews(true);
          const thumbs: PdfPagePreview[] = await renderPdfThumbnails(bytes, 160);
          if (!cancelled) {
            setPages(
              thumbs.map((t, idx) => ({
                id: `p-${idx}-${t.pageNumber}`,
                sourceIndex: idx,
                pageNumber: t.pageNumber,
                dataUrl: t.dataUrl,
                rotation: 0,
                removed: false,
              })),
            );
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error && err.message.toLowerCase().includes('encrypted')
              ? 'This PDF is password-protected. Use Unlock PDF first.'
              : 'Unable to read this PDF file.',
          );
        }
      } finally {
        if (!cancelled) setLoadingPreviews(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [files, tool.slug, tool.engine, isMultiFile, needsPagePreviews, allowsDirectPaste]);

  // Signature canvas pointer handlers
  function getCanvasCoords(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = sigCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function clearSignature() {
    const canvas = sigCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    hasDrawnRef.current = false;
  }

  function buildSignatureDataUrl(): string {
    if (sigMode === 'upload') return sigUploadUrl;
    if (sigMode === 'draw') {
      if (!hasDrawnRef.current) return '';
      const c = sigCanvasRef.current;
      return c ? c.toDataURL('image/png') : '';
    }
    // Typed signature rendered onto crisp transparent PNG
    const c = document.createElement('canvas');
    c.width = 480;
    c.height = 140;
    const ctx = c.getContext('2d');
    if (!ctx) return '';
    ctx.fillStyle = sigColor;
    ctx.font = 'italic 54px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sigText || 'Signature', c.width / 2, c.height / 2);
    return c.toDataURL('image/png');
  }

  async function runAction() {
    setProcessing(true);
    setError(null);
    setStatusMessage(null);
    setOutputBytes(null);
    setOutputBlob(null);
    setOutputText('');
    setOriginalOutputText('');
    setEditableWord(null);
    setEditableSheets(null);
    setEditableSlides(null);
    setEditableWordPdfText(null);
    setRenderedImages([]);
    setSplitResults([]);

    try {
      const f = files[0];
      const baseName = f ? stripExtension(f.name) : 'tools-universe-output';

      // PDF tools
      if (tool.slug === 'merge-pdf') {
        const list = await Promise.all(files.map(async (file) => new Uint8Array(await file.arrayBuffer())));
        const bytes = await mergePdfs(list);
        setOutputBytes({ bytes, filename: 'merged-document.pdf', mime: 'application/pdf' });
        setStatusMessage(`Merged ${files.length} PDF files successfully.`);
      } else if (tool.slug === 'jpg-to-pdf' || tool.slug === 'image-to-pdf') {
        const bytes = await convertImagesToPdf(files, { pageSize, orientation, margin });
        setOutputBytes({ bytes, filename: `${baseName}-images.pdf`, mime: 'application/pdf' });
        setStatusMessage(`Created PDF from ${files.length} image${files.length === 1 ? '' : 's'}.`);
      } else if (tool.slug === 'split-pdf') {
        if (!f) throw new Error('Please upload a PDF file.');
        const bytes = new Uint8Array(await f.arrayBuffer());
        const res = await splitPdf(bytes, splitMode, splitRange, baseName);
        if (res.length === 1) {
          setOutputBytes({ bytes: res[0].bytes, filename: res[0].filename, mime: 'application/pdf' });
          setStatusMessage('Extracted selected pages into a new PDF.');
        } else {
          setSplitResults(res);
          setStatusMessage(`Split PDF into ${res.length} individual page files.`);
        }
      } else if (tool.slug === 'compress-pdf') {
        if (!f) throw new Error('Please upload a PDF file.');
        const bytes = new Uint8Array(await f.arrayBuffer());
        const compressed = await compressPdf(bytes, compressLevel);
        setOutputBytes({ bytes: compressed, filename: `${baseName}-compressed.pdf`, mime: 'application/pdf' });
        const pct = Math.round(((f.size - compressed.byteLength) / f.size) * 100);
        setStatusMessage(`Done: ${formatBytes(f.size)} → ${formatBytes(compressed.byteLength)} (${pct >= 0 ? `−${pct}%` : `+${Math.abs(pct)}%`}).`);
      } else if (tool.slug === 'rotate-pdf' || tool.slug === 'remove-pdf-pages' || tool.slug === 'organize-pdf') {
        if (!f) throw new Error('Please upload a PDF file.');
        const bytes = new Uint8Array(await f.arrayBuffer());
        const active = pages.filter((p) => !p.removed);
        const out = await organizeOrRotatePdf(
          bytes,
          active.map((p) => ({ sourceIndex: p.sourceIndex, rotation: p.rotation })),
        );
        setOutputBytes({ bytes: out, filename: `${baseName}-updated.pdf`, mime: 'application/pdf' });
        setStatusMessage(`Saved PDF with ${active.length} page${active.length === 1 ? '' : 's'}.`);
      } else if (tool.slug === 'unlock-pdf') {
        if (!f) throw new Error('Please upload a password-protected PDF.');
        const bytes = new Uint8Array(await f.arrayBuffer());
        const out = await unlockPdf(bytes, password);
        setOutputBytes({ bytes: out, filename: `${baseName}-unlocked.pdf`, mime: 'application/pdf' });
        setStatusMessage('PDF unlocked successfully. No password is required on the downloaded copy.');
      } else if (tool.slug === 'protect-pdf') {
        if (!f) throw new Error('Please upload a PDF file.');
        if (!password) throw new Error('Enter a password to protect this PDF.');
        if (password !== confirmPassword) throw new Error('Passwords do not match.');
        const bytes = new Uint8Array(await f.arrayBuffer());
        const out = await protectPdf(bytes, password);
        setOutputBytes({ bytes: out, filename: `${baseName}-protected.pdf`, mime: 'application/pdf' });
        setStatusMessage('PDF encrypted with 128-bit RC4 password protection.');
      } else if (tool.slug === 'add-watermark') {
        if (!f) throw new Error('Please upload a PDF file.');
        const bytes = new Uint8Array(await f.arrayBuffer());
        const out = await watermarkPdf(bytes, {
          text: wmText,
          fontSize: wmSize,
          opacity: wmOpacity,
          angle: wmAngle,
          color: wmColor,
        });
        setOutputBytes({ bytes: out, filename: `${baseName}-watermarked.pdf`, mime: 'application/pdf' });
        setStatusMessage('Watermark added to every page.');
      } else if (tool.slug === 'sign-pdf') {
        if (!f) throw new Error('Please upload a PDF file.');
        const sigData = buildSignatureDataUrl();
        const bytes = new Uint8Array(await f.arrayBuffer());
        const out = await signPdf(bytes, sigData, {
          pageNumber: sigPage,
          position: sigPos,
          widthPct: sigWidth,
        });
        setOutputBytes({ bytes: out, filename: `${baseName}-signed.pdf`, mime: 'application/pdf' });
        setStatusMessage('Signature applied to your PDF.');
      } else if (tool.slug === 'pdf-to-jpg' || tool.slug === 'pdf-to-png') {
        if (!f) throw new Error('Please upload a PDF file.');
        const bytes = new Uint8Array(await f.arrayBuffer());
        const imgs = await convertPdfToImages(
          bytes,
          tool.slug === 'pdf-to-png' ? 'png' : 'jpeg',
          imgScale,
          imgQuality,
          baseName,
        );
        setRenderedImages(imgs);
        setStatusMessage(`Rendered ${imgs.length} page image${imgs.length === 1 ? '' : 's'}.`);
      } else if (tool.slug === 'extract-pdf-text') {
        if (!f) throw new Error('Please upload a PDF file.');
        const bytes = new Uint8Array(await f.arrayBuffer());
        const { fullText } = await extractTextFromPdf(bytes);
        setOutputText(fullText);
        setOriginalOutputText(fullText);
        setStatusMessage('Text extracted successfully. You can edit it below before copying or downloading.');
      } else if (tool.slug === 'pdf-to-word') {
        if (!f) throw new Error('Please upload a PDF file.');
        const bytes = new Uint8Array(await f.arrayBuffer());
        const model = await extractWordModelFromPdf(bytes, baseName);
        setEditableWord({ doc: model, filename: `${baseName}.docx` });
        setStatusMessage('Converted PDF into an editable Word (.docx) document. Edit directly below, then download your updated file.');
      } else if (tool.slug === 'pdf-to-excel') {
        if (!f) throw new Error('Please upload a PDF file.');
        const bytes = new Uint8Array(await f.arrayBuffer());
        const sheets = await extractExcelSheetsFromPdf(bytes);
        setEditableSheets({ sheets, filename: `${baseName}.xlsx` });
        setStatusMessage('Extracted PDF into an editable Excel (.xlsx) workbook. Click any cell below to edit before downloading.');
      } else if (tool.slug === 'pdf-to-powerpoint') {
        if (!f) throw new Error('Please upload a PDF file.');
        const bytes = new Uint8Array(await f.arrayBuffer());
        if (pptxMode === 'text') {
          const slides = await extractSlidesFromPdf(bytes);
          setEditableSlides({ slides, title: baseName, filename: `${baseName}.pptx` });
          setStatusMessage('Converted PDF into editable PowerPoint (.pptx) slides. Edit titles and text below before downloading.');
        } else {
          const blob = await convertPdfToPowerPoint(bytes, 'images', baseName);
          setOutputBlob({ blob, filename: `${baseName}.pptx` });
          setStatusMessage('Generated image-based PowerPoint (.pptx) preserving original visual layout.');
        }
      }

      // Document tools
      else if (tool.slug === 'word-to-pdf') {
        if (!f) throw new Error('Please upload a .docx Word file.');
        const text = await extractWordText(f);
        if (!text.trim()) {
          throw new Error('No readable text found inside this .docx file.');
        }
        const out = await renderTextToPdf(text, {
          pageSize: pageSize === 'fit' ? 'a4' : pageSize,
          orientation,
          fontSize,
          title: baseName,
        });
        setOutputBytes({ bytes: out, filename: `${baseName}.pdf`, mime: 'application/pdf' });
        setEditableWordPdfText({ text, filename: `${baseName}.pdf` });
        setStatusMessage('Converted Word document to PDF. You can also edit the text below and regenerate the PDF.');
      } else if (tool.slug === 'word-to-txt') {
        if (!f) throw new Error('Please upload a .docx Word file.');
        const txt = await extractWordText(f);
        setOutputText(txt);
        setOriginalOutputText(txt);
        setStatusMessage('Extracted plain text from Word document. You can edit it below before downloading.');
      } else if (tool.slug === 'txt-to-pdf') {
        if (!rawTextInput.trim()) throw new Error('Upload a .txt file or paste text first.');
        const out = await renderTextToPdf(rawTextInput, {
          pageSize: pageSize === 'fit' ? 'a4' : pageSize,
          orientation,
          fontSize,
        });
        setOutputBytes({ bytes: out, filename: `${baseName}.pdf`, mime: 'application/pdf' });
        setStatusMessage('Converted plain text to PDF.');
      } else if (tool.slug === 'html-to-pdf') {
        if (!rawTextInput.trim()) throw new Error('Upload an .html file or paste HTML markup.');
        const plain = htmlToPlainText(rawTextInput);
        const out = await renderTextToPdf(plain, {
          pageSize: pageSize === 'fit' ? 'a4' : pageSize,
          orientation,
          fontSize,
        });
        setOutputBytes({ bytes: out, filename: `${baseName}.pdf`, mime: 'application/pdf' });
        setStatusMessage('Converted HTML content to PDF.');
      } else if (tool.slug === 'rtf-to-pdf') {
        if (!rawTextInput.trim()) throw new Error('Upload an .rtf file or paste RTF source.');
        const plain = rtfToPlainText(rawTextInput);
        const out = await renderTextToPdf(plain, {
          pageSize: pageSize === 'fit' ? 'a4' : pageSize,
          orientation,
          fontSize,
        });
        setOutputBytes({ bytes: out, filename: `${baseName}.pdf`, mime: 'application/pdf' });
        setStatusMessage('Converted RTF document to PDF.');
      } else if (tool.slug === 'excel-to-pdf') {
        if (!f) throw new Error('Please upload an Excel or CSV file.');
        const out = await convertExcelToPdf(f, orientation);
        setOutputBytes({ bytes: out, filename: `${baseName}.pdf`, mime: 'application/pdf' });
        setStatusMessage('Rendered spreadsheet sheets into a formatted PDF.');
      } else if (tool.slug === 'powerpoint-to-pdf') {
        if (!f) throw new Error('Please upload a .pptx PowerPoint file.');
        const out = await convertPowerPointToPdf(f);
        setOutputBytes({ bytes: out, filename: `${baseName}.pdf`, mime: 'application/pdf' });
        setStatusMessage('Converted PowerPoint slides into a widescreen PDF.');
      } else if (tool.slug === 'csv-to-excel') {
        const { rows } = csvTextToExcelBlob(rawTextInput);
        setEditableSheets({
          sheets: [{ name: 'Sheet 1', rows: rows.length > 0 ? rows : [['']] }],
          filename: `${baseName}.xlsx`,
        });
        setStatusMessage('Converted CSV data into an editable Excel (.xlsx) workbook. Edit cells below before downloading.');
      } else if (tool.slug === 'excel-to-csv') {
        if (!excelSheets || !activeSheet) throw new Error('Upload an Excel workbook first.');
        const csv = excelSheetToCsv(excelSheets.workbook, activeSheet);
        setOutputText(csv);
        setOriginalOutputText(csv);
        setStatusMessage(`Exported worksheet "${activeSheet}" as editable CSV.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred while processing.');
    } finally {
      setProcessing(false);
    }
  }

  function movePage(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= pages.length) return;
    setPages((prev) => {
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  }

  function duplicatePage(idx: number) {
    setPages((prev) => {
      const target = prev[idx];
      if (!target) return prev;
      const clone: EditablePageItem = {
        ...target,
        id: `${target.id}-copy-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        removed: false,
      };
      const next = [...prev];
      next.splice(idx + 1, 0, clone);
      return next;
    });
  }

  function applyRemoveRange() {
    if (!removeRangeInput.trim() || pageCount === 0) return;
    setError(null);
    try {
      const toRemove = new Set(parsePageRange(removeRangeInput, pageCount));
      setPages((prev) => prev.map((p) => ({ ...p, removed: toRemove.has(p.pageNumber) })));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid page numbers.');
    }
  }

  const canRun =
    allowsDirectPaste
      ? rawTextInput.trim().length > 0 || files.length > 0
      : needsPagePreviews
        ? files.length > 0 && !loadingPreviews && pages.length > 0
        : tool.slug === 'merge-pdf'
          ? files.length >= 2
          : files.length > 0;

  return (
    <div className="space-y-6">
      <FileDropzone
        accept={tool.accepts}
        multiple={isMultiFile}
        allowReorder={isMultiFile}
        files={files}
        onFilesChange={setFiles}
        title={isMultiFile ? 'Drop files here or click to browse (multiple allowed)' : 'Drop your file here or click to browse'}
        hint={`Accepted: ${tool.accepts || 'All supported files'} · Processed directly inside your browser`}
      />

      {allowsDirectPaste && (
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="doc-raw-input" className="text-sm font-semibold text-[#1A1A1A]">
              Or paste your {tool.slug.split('-')[0].toUpperCase()} content directly
            </label>
            <button
              type="button"
              disabled={!rawTextInput}
              onClick={() => setRawTextInput('')}
              className="inline-flex min-h-[32px] items-center rounded-lg border border-[#DCDCDC] bg-white px-3 text-xs font-semibold text-[#595959] hover:border-[#D71920] hover:text-[#D71920] disabled:opacity-40"
            >
              Clear
            </button>
          </div>
          <textarea
            id="doc-raw-input"
            rows={7}
            value={rawTextInput}
            onChange={(e) => setRawTextInput(e.target.value)}
            className="w-full rounded-xl border border-[#DCDCDC] bg-white p-4 font-mono text-xs leading-relaxed focus:border-[#D71920] focus:outline-none"
          />
        </div>
      )}

      {/* Sheet selector for Excel to CSV */}
      {tool.slug === 'excel-to-csv' && excelSheets && (
        <div className="rounded-xl bg-[#F5F5F5] p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-sm font-semibold text-[#1A1A1A]">Select Worksheet:</label>
            <select
              value={activeSheet}
              onChange={(e) => setActiveSheet(e.target.value)}
              className="rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-sm"
            >
              {excelSheets.sheetNames.map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>
          {excelSheets.preview[activeSheet] && (
            <div className="max-h-48 overflow-auto rounded-lg border border-[#E5E5E5] bg-white">
              <table className="w-full text-left text-xs">
                <tbody>
                  {excelSheets.preview[activeSheet].slice(0, 8).map((row, rIdx) => (
                    <tr key={rIdx} className={rIdx === 0 ? 'bg-[#F5F5F5] font-semibold' : 'border-t border-[#F0F0F0]'}>
                      {row.slice(0, 8).map((cell, cIdx) => (
                        <td key={cIdx} className="truncate px-3 py-1.5 max-w-[160px]">{cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tool-specific settings */}
      {(tool.slug === 'jpg-to-pdf' || tool.slug === 'image-to-pdf' || tool.slug === 'word-to-pdf' || tool.slug === 'txt-to-pdf' || tool.slug === 'html-to-pdf' || tool.slug === 'rtf-to-pdf' || tool.slug === 'excel-to-pdf') && (
        <div className="grid grid-cols-1 gap-4 rounded-xl bg-[#F5F5F5] p-4 sm:grid-cols-3">
          {tool.slug !== 'excel-to-pdf' && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#595959]">Page Size</label>
              <select value={pageSize} onChange={(e) => setPageSize(e.target.value as typeof pageSize)} className="w-full rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-sm">
                <option value="a4">A4</option>
                <option value="letter">US Letter</option>
                {(tool.slug === 'jpg-to-pdf' || tool.slug === 'image-to-pdf') && <option value="fit">Fit to Image</option>}
              </select>
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#595959]">Orientation</label>
            <select value={orientation} onChange={(e) => setOrientation(e.target.value as typeof orientation)} className="w-full rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-sm">
              <option value="portrait">Portrait</option>
              <option value="landscape">Landscape</option>
            </select>
          </div>
          {tool.slug === 'jpg-to-pdf' || tool.slug === 'image-to-pdf' ? (
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#595959]">Margin ({margin} pt)</label>
              <input type="range" min={0} max={72} value={margin} onChange={(e) => setMargin(Number(e.target.value))} className="w-full accent-[#D71920]" />
            </div>
          ) : tool.slug !== 'excel-to-pdf' ? (
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#595959]">Font Size ({fontSize} pt)</label>
              <input type="range" min={8} max={18} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} className="w-full accent-[#D71920]" />
            </div>
          ) : null}
        </div>
      )}

      {tool.slug === 'split-pdf' && pageCount > 0 && (
        <div className="space-y-3 rounded-xl bg-[#F5F5F5] p-4">
          <p className="text-xs font-semibold text-[#595959]">Detected {pageCount} page{pageCount === 1 ? '' : 's'}</p>
          <div className="flex flex-wrap gap-2">
            {([
              ['range', 'Extract Custom Range'],
              ['all', 'Split Every Page Separately'],
            ] as const).map(([m, lbl]) => (
              <button key={m} type="button" onClick={() => setSplitMode(m)} className={`min-h-[38px] rounded-lg px-4 text-sm font-semibold ${splitMode === m ? 'bg-[#D71920] text-white' : 'bg-white border border-[#DCDCDC]'}`}>
                {lbl}
              </button>
            ))}
          </div>
          {splitMode === 'range' && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#595959]">Pages (e.g., 1-3, 5)</label>
              <input value={splitRange} onChange={(e) => setSplitRange(e.target.value)} className="w-full max-w-xs rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-sm" />
            </div>
          )}
        </div>
      )}

      {tool.slug === 'compress-pdf' && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {([
            ['low', 'Light Compression', 'Best visual clarity'],
            ['medium', 'Balanced', 'Recommended size & quality'],
            ['strong', 'Strong Compression', 'Smallest file size'],
          ] as const).map(([id, title, sub]) => (
            <button
              key={id}
              type="button"
              onClick={() => setCompressLevel(id)}
              className={`rounded-xl border p-4 text-left transition-colors ${
                compressLevel === id ? 'border-[#D71920] bg-[#FDF2F2]' : 'border-[#E5E5E5] bg-[#F5F5F5]'
              }`}
            >
              <p className="text-sm font-semibold text-[#1A1A1A]">{title}</p>
              <p className="mt-0.5 text-xs text-[#595959]">{sub}</p>
            </button>
          ))}
        </div>
      )}

      {(tool.slug === 'pdf-to-jpg' || tool.slug === 'pdf-to-png') && (
        <div className="grid grid-cols-1 gap-4 rounded-xl bg-[#F5F5F5] p-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#595959]">Resolution Scale ({imgScale.toFixed(1)}×)</label>
            <input type="range" min={1} max={2.5} step={0.25} value={imgScale} onChange={(e) => setImgScale(Number(e.target.value))} className="w-full accent-[#D71920]" />
          </div>
          {tool.slug === 'pdf-to-jpg' && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#595959]">JPG Quality ({Math.round(imgQuality * 100)}%)</label>
              <input type="range" min={0.4} max={1} step={0.05} value={imgQuality} onChange={(e) => setImgQuality(Number(e.target.value))} className="w-full accent-[#D71920]" />
            </div>
          )}
        </div>
      )}

      {tool.slug === 'pdf-to-powerpoint' && (
        <div className="flex flex-wrap gap-2">
          {([
            ['text', 'Editable Text Slides'],
            ['images', 'Preserve Visual Layout (Image Slides)'],
          ] as const).map(([id, lbl]) => (
            <button key={id} type="button" onClick={() => setPptxMode(id)} className={`min-h-[40px] rounded-lg px-4 text-sm font-semibold ${pptxMode === id ? 'bg-[#D71920] text-white' : 'bg-[#F5F5F5] text-[#333333]'}`}>
              {lbl}
            </button>
          ))}
        </div>
      )}

      {(tool.slug === 'protect-pdf' || tool.slug === 'unlock-pdf') && (
        <div className="grid grid-cols-1 gap-4 rounded-xl bg-[#F5F5F5] p-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#595959]">
              {tool.slug === 'unlock-pdf' ? 'Current PDF Password' : 'New Open Password'}
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full rounded-lg border border-[#DCDCDC] bg-white px-3 py-2.5 text-sm"
            />
          </div>
          {tool.slug === 'protect-pdf' && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#595959]">Confirm Password</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full rounded-lg border border-[#DCDCDC] bg-white px-3 py-2.5 text-sm"
              />
            </div>
          )}
        </div>
      )}

      {tool.slug === 'add-watermark' && (
        <div className="grid grid-cols-2 gap-4 rounded-xl bg-[#F5F5F5] p-4 md:grid-cols-5">
          <div className="col-span-2 md:col-span-1">
            <label className="mb-1 block text-xs font-semibold text-[#595959]">Watermark Text</label>
            <input value={wmText} onChange={(e) => setWmText(e.target.value)} className="w-full rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#595959]">Size ({wmSize} pt)</label>
            <input type="range" min={14} max={96} value={wmSize} onChange={(e) => setWmSize(Number(e.target.value))} className="w-full accent-[#D71920]" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#595959]">Opacity ({Math.round(wmOpacity * 100)}%)</label>
            <input type="range" min={0.1} max={0.9} step={0.05} value={wmOpacity} onChange={(e) => setWmOpacity(Number(e.target.value))} className="w-full accent-[#D71920]" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#595959]">Angle ({wmAngle}°)</label>
            <input type="range" min={-60} max={60} value={wmAngle} onChange={(e) => setWmAngle(Number(e.target.value))} className="w-full accent-[#D71920]" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#595959]">Color</label>
            <input type="color" value={wmColor} onChange={(e) => setWmColor(e.target.value)} className="h-9 w-full rounded-lg border border-[#DCDCDC] bg-white p-0.5" />
          </div>
        </div>
      )}

      {tool.slug === 'sign-pdf' && (
        <div className="space-y-4 rounded-xl bg-[#F5F5F5] p-5">
          <div className="flex flex-wrap gap-2">
            {([
              ['draw', 'Draw Signature'],
              ['type', 'Type Signature'],
              ['upload', 'Upload Image'],
            ] as const).map(([m, lbl]) => (
              <button key={m} type="button" onClick={() => setSigMode(m)} className={`min-h-[38px] rounded-lg px-4 text-sm font-semibold ${sigMode === m ? 'bg-[#D71920] text-white' : 'bg-white border border-[#DCDCDC]'}`}>
                {lbl}
              </button>
            ))}
          </div>

          {sigMode === 'draw' && (
            <div className="space-y-2">
              <canvas
                ref={sigCanvasRef}
                width={520}
                height={150}
                onPointerDown={(e) => {
                  isDrawingRef.current = true;
                  hasDrawnRef.current = true;
                  const ctx = sigCanvasRef.current?.getContext('2d');
                  if (!ctx) return;
                  const { x, y } = getCanvasCoords(e);
                  ctx.strokeStyle = sigColor;
                  ctx.lineWidth = 2.8;
                  ctx.lineCap = 'round';
                  ctx.beginPath();
                  ctx.moveTo(x, y);
                }}
                onPointerMove={(e) => {
                  if (!isDrawingRef.current) return;
                  const ctx = sigCanvasRef.current?.getContext('2d');
                  if (!ctx) return;
                  const { x, y } = getCanvasCoords(e);
                  ctx.lineTo(x, y);
                  ctx.stroke();
                }}
                onPointerUp={() => { isDrawingRef.current = false; }}
                onPointerLeave={() => { isDrawingRef.current = false; }}
                className="w-full max-w-lg touch-none rounded-lg border border-[#DCDCDC] bg-white cursor-crosshair"
              />
              <button type="button" onClick={clearSignature} className="text-xs font-semibold text-[#595959] hover:text-[#D71920]">
                Clear Canvas
              </button>
            </div>
          )}

          {sigMode === 'type' && (
            <input value={sigText} onChange={(e) => setSigText(e.target.value)} placeholder="Type your name" className="w-full max-w-md rounded-lg border border-[#DCDCDC] bg-white px-4 py-3 font-serif text-2xl italic" />
          )}

          {sigMode === 'upload' && (
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => setSigUploadUrl(String(reader.result || ''));
                reader.readAsDataURL(file);
              }}
              className="block text-sm"
            />
          )}

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#595959]">Ink Color</label>
              <input type="color" value={sigColor} onChange={(e) => setSigColor(e.target.value)} className="h-9 w-full rounded-lg border border-[#DCDCDC] bg-white p-0.5" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#595959]">Page (0 = All)</label>
              <input type="number" min={0} max={Math.max(1, pageCount)} value={sigPage} onChange={(e) => setSigPage(Number(e.target.value) || 0)} className="w-full rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-sm tabular-nums" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#595959]">Position</label>
              <select value={sigPos} onChange={(e) => setSigPos(e.target.value as typeof sigPos)} className="w-full rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-sm">
                <option value="bottom-right">Bottom Right</option>
                <option value="bottom-left">Bottom Left</option>
                <option value="bottom-center">Bottom Center</option>
                <option value="top-right">Top Right</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#595959]">Size ({sigWidth}%)</label>
              <input type="range" min={12} max={48} value={sigWidth} onChange={(e) => setSigWidth(Number(e.target.value))} className="w-full accent-[#D71920]" />
            </div>
          </div>
        </div>
      )}

      {/* Visual page thumbnail grid for Rotate / Remove / Organize */}
      {needsPagePreviews && (loadingPreviews || pages.length > 0) && (
        <div className="space-y-3 rounded-xl bg-[#F5F5F5] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-[#1A1A1A]">
              {loadingPreviews ? 'Rendering page thumbnails...' : `${pages.filter((p) => !p.removed).length} of ${pages.length} pages kept`}
            </p>
            {tool.slug === 'rotate-pdf' && pages.length > 0 && (
              <button
                type="button"
                onClick={() => setPages((prev) => prev.map((p) => ({ ...p, rotation: (p.rotation + 90) % 360 })))}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCDCDC] bg-white px-3 py-1.5 text-xs font-semibold hover:border-[#D71920]"
              >
                <RotateCw className="h-3.5 w-3.5" />
                Rotate All +90°
              </button>
            )}
            {tool.slug === 'remove-pdf-pages' && pages.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={removeRangeInput}
                  onChange={(e) => setRemoveRangeInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') applyRemoveRange();
                  }}
                  placeholder={`Pages to remove (e.g., 1${pageCount > 2 ? `, 3-${pageCount}` : ''})`}
                  aria-label="Page numbers to remove"
                  className="w-56 rounded-lg border border-[#DCDCDC] bg-white px-3 py-1.5 text-xs focus:border-[#D71920] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={applyRemoveRange}
                  className="rounded-lg border border-[#DCDCDC] bg-white px-3 py-1.5 text-xs font-semibold hover:border-[#D71920] hover:text-[#D71920]"
                >
                  Mark Removed
                </button>
              </div>
            )}
          </div>
          {!loadingPreviews && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
              {pages.map((p, idx) => (
                <div
                  key={p.id}
                  className={`rounded-lg border p-2 transition-opacity ${
                    p.removed ? 'border-[#D71920]/40 bg-[#FDF2F2] opacity-55' : 'border-[#E5E5E5] bg-white'
                  }`}
                >
                  <div className="flex h-36 items-center justify-center overflow-hidden rounded bg-[#FAFAFA]">
                    <img
                      src={p.dataUrl}
                      alt={`Page ${p.pageNumber}`}
                      style={{ transform: `rotate(${p.rotation}deg)` }}
                      className="max-h-32 w-auto object-contain transition-transform"
                    />
                  </div>
                  <p className="mt-1.5 text-center text-xs font-medium text-[#595959]">
                    Page {p.pageNumber} {p.rotation > 0 ? `(${p.rotation}°)` : ''}
                  </p>
                  <div className="mt-1.5 flex items-center justify-center gap-1">
                    {tool.slug === 'organize-pdf' && (
                      <>
                        <button type="button" onClick={() => movePage(idx, -1)} disabled={idx === 0} aria-label={`Move page ${p.pageNumber} left`} className="rounded p-1 hover:bg-[#F5F5F5] disabled:opacity-30"><ArrowLeft className="h-3.5 w-3.5" /></button>
                        <button type="button" onClick={() => movePage(idx, 1)} disabled={idx === pages.length - 1} aria-label={`Move page ${p.pageNumber} right`} className="rounded p-1 hover:bg-[#F5F5F5] disabled:opacity-30"><ArrowRight className="h-3.5 w-3.5" /></button>
                        <button type="button" onClick={() => duplicatePage(idx)} aria-label={`Duplicate page ${p.pageNumber}`} title={`Duplicate page ${p.pageNumber}`} className="rounded p-1 hover:bg-[#F5F5F5]"><Copy className="h-3.5 w-3.5" /></button>
                      </>
                    )}
                    {(tool.slug === 'rotate-pdf' || tool.slug === 'organize-pdf') && (
                      <button type="button" onClick={() => setPages((prev) => prev.map((it) => (it.id === p.id ? { ...it, rotation: (it.rotation + 90) % 360 } : it)))} aria-label={`Rotate page ${p.pageNumber}`} className="rounded p-1 hover:bg-[#F5F5F5]"><RotateCw className="h-3.5 w-3.5" /></button>
                    )}
                    {(tool.slug === 'remove-pdf-pages' || tool.slug === 'organize-pdf') && (
                      <button type="button" onClick={() => setPages((prev) => prev.map((it) => (it.id === p.id ? { ...it, removed: !it.removed } : it)))} aria-label={p.removed ? `Restore page ${p.pageNumber}` : `Remove page ${p.pageNumber}`} className={`rounded p-1 ${p.removed ? 'text-[#16A34A]' : 'text-[#D71920] hover:bg-[#FDF2F2]'}`}><Trash2 className="h-3.5 w-3.5" /></button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Primary Action Button */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={!canRun || processing}
          onClick={runAction}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#D71920] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#A50F17] disabled:opacity-40"
        >
          {processing && <Loader2 className="h-4 w-4 animate-spin" />}
          {processing ? 'Processing...' : `Run ${tool.name}`}
        </button>
      </div>

      {/* Feedback */}
      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-lg border border-[#D71920]/30 bg-[#FDF2F2] px-4 py-3 text-sm text-[#A50F17]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {statusMessage && (
        <div role="status" className="flex items-start gap-2.5 rounded-lg border border-[#16A34A]/30 bg-[#F0FDF4] px-4 py-3 text-sm text-[#166534]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Download Results */}
      {outputBytes && (
        <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-[#E5E5E5] bg-[#F5F5F5] p-5 sm:flex-row sm:items-center">
          <div>
            <p className="font-semibold text-[#1A1A1A]">{outputBytes.filename}</p>
            <p className="text-xs text-[#595959] tabular-nums">{formatBytes(outputBytes.bytes.byteLength)}</p>
          </div>
          <button
            type="button"
            onClick={() => downloadBytes(outputBytes.bytes, outputBytes.filename, outputBytes.mime)}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#D71920] px-5 text-sm font-semibold text-white hover:bg-[#A50F17]"
          >
            <Download className="h-4 w-4" />
            Download File
          </button>
        </div>
      )}

      {outputBlob && (
        <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-[#E5E5E5] bg-[#F5F5F5] p-5 sm:flex-row sm:items-center">
          <div>
            <p className="font-semibold text-[#1A1A1A]">{outputBlob.filename}</p>
            <p className="text-xs text-[#595959] tabular-nums">{formatBytes(outputBlob.blob.size)}</p>
          </div>
          <button
            type="button"
            onClick={() => downloadBlob(outputBlob.blob, outputBlob.filename)}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#D71920] px-5 text-sm font-semibold text-white hover:bg-[#A50F17]"
          >
            <Download className="h-4 w-4" />
            Download File
          </button>
        </div>
      )}

      {splitResults.length > 0 && (
        <div className="space-y-3 rounded-xl border border-[#E5E5E5] bg-[#F5F5F5] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-[#1A1A1A]">{splitResults.length} Split PDF Files</p>
            <button
              type="button"
              onClick={async () => {
                const zip = await zipBlobs(splitResults.map((r) => ({ filename: r.filename, blob: r.bytes })));
                downloadBlob(zip, 'split-pages.zip');
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#D71920] px-4 text-xs font-semibold text-white hover:bg-[#A50F17]"
            >
              <Download className="h-3.5 w-3.5" />
              Download All as ZIP
            </button>
          </div>
          <ul className="divide-y divide-[#E5E5E5] rounded-lg border border-[#E5E5E5] bg-white">
            {splitResults.map((item) => (
              <li key={item.filename} className="flex items-center justify-between px-4 py-2.5 text-sm">
                <span className="truncate font-medium text-[#1A1A1A]">{item.filename}</span>
                <button
                  type="button"
                  onClick={() => downloadBytes(item.bytes, item.filename, 'application/pdf')}
                  className="text-xs font-semibold text-[#D71920] hover:underline whitespace-nowrap"
                >
                  Download ({formatBytes(item.bytes.byteLength)})
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {renderedImages.length > 0 && (
        <div className="space-y-4 rounded-xl border border-[#E5E5E5] bg-[#F5F5F5] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-[#1A1A1A]">Rendered Page Images</p>
            <button
              type="button"
              onClick={async () => {
                const zip = await zipBlobs(renderedImages.map((i) => ({ filename: i.filename, blob: i.blob })));
                downloadBlob(zip, 'pdf-pages.zip');
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#D71920] px-4 text-xs font-semibold text-white hover:bg-[#A50F17]"
            >
              <Download className="h-3.5 w-3.5" />
              Download All as ZIP
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {renderedImages.map((img) => (
              <div key={img.pageNumber} className="overflow-hidden rounded-lg border border-[#E5E5E5] bg-white p-3">
                <img src={img.dataUrl} alt={`Rendered page ${img.pageNumber}`} className="mb-3 max-h-60 w-full object-contain bg-[#FAFAFA]" />
                <div className="flex items-center justify-between text-xs">
                  <span className="truncate font-medium text-[#1A1A1A]">Page {img.pageNumber} · {formatBytes(img.blob.size)}</span>
                  <button type="button" onClick={() => downloadBlob(img.blob, img.filename)} className="font-semibold text-[#D71920] hover:underline whitespace-nowrap">
                    Download
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Editable Post-Conversion Document Editors */}
      {editableWord && (
        <WordDocumentEditor
          initialDocument={editableWord.doc}
          filename={editableWord.filename}
        />
      )}

      {editableSheets && (
        <SpreadsheetEditor
          initialSheets={editableSheets.sheets}
          filename={editableSheets.filename}
        />
      )}

      {editableSlides && (
        <PresentationEditor
          initialSlides={editableSlides.slides}
          title={editableSlides.title}
          filename={editableSlides.filename}
        />
      )}

      {/* Editable Word-to-PDF text panel */}
      {editableWordPdfText && (
        <div className="space-y-3 rounded-2xl border border-[#E5E5E5] bg-[#FAFAFA] p-4 sm:p-5">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-bold text-[#1A1A1A]">Edit Document Text Before Downloading</p>
              <p className="text-xs text-[#595959]">Make any edits below and regenerate your PDF instantly.</p>
            </div>
            <button
              type="button"
              disabled={rebuildingPdf}
              onClick={async () => {
                setRebuildingPdf(true);
                setError(null);
                try {
                  const title = editableWordPdfText.filename.replace(/\.pdf$/i, '');
                  const out = await renderTextToPdf(editableWordPdfText.text, {
                    pageSize: pageSize === 'fit' ? 'a4' : pageSize,
                    orientation,
                    fontSize,
                    title,
                  });
                  setOutputBytes({ bytes: out, filename: editableWordPdfText.filename, mime: 'application/pdf' });
                  setStatusMessage('PDF regenerated with your latest edits.');
                } catch (err) {
                  setError(err instanceof Error ? err.message : 'Unable to regenerate PDF.');
                } finally {
                  setRebuildingPdf(false);
                }
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#D71920] px-4 text-xs font-semibold text-white hover:bg-[#A50F17] disabled:opacity-50"
            >
              {rebuildingPdf && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Regenerate PDF
            </button>
            <button
              type="button"
              disabled={!editableWordPdfText.text}
              onClick={() => setEditableWordPdfText((prev) => (prev ? { ...prev, text: '' } : null))}
              className="inline-flex min-h-[38px] items-center rounded-lg border border-[#DCDCDC] bg-white px-3 text-xs font-semibold text-[#595959] hover:border-[#D71920] hover:text-[#D71920] disabled:opacity-40"
            >
              Clear
            </button>
          </div>
          <textarea
            rows={8}
            aria-label="Editable document text"
            value={editableWordPdfText.text}
            onChange={(e) =>
              setEditableWordPdfText((prev) => (prev ? { ...prev, text: e.target.value } : null))
            }
            className="w-full rounded-xl border border-[#DCDCDC] bg-white p-4 text-sm leading-relaxed text-[#262626] focus:border-[#D71920] focus:outline-none tu-scroll"
          />
        </div>
      )}

      {/* Editable Plain Text / CSV Output */}
      {outputText && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-sm font-semibold text-[#1A1A1A]">Editable Output</span>
              <span className="ml-2 text-xs text-[#595959] tabular-nums">
                {outputText.trim() ? outputText.trim().split(/\s+/).length : 0} words · {outputText.length} chars
                {outputText !== originalOutputText ? ' · Edited' : ''}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {outputText !== originalOutputText && (
                <button
                  type="button"
                  onClick={() => setOutputText(originalOutputText)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#DCDCDC] bg-white px-3 text-xs font-semibold text-[#595959] hover:text-[#1A1A1A]"
                >
                  Reset
                </button>
              )}
              <button
                type="button"
                onClick={async () => {
                  if (await copyToClipboard(outputText)) {
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1800);
                  }
                }}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#DCDCDC] bg-white px-3 text-xs font-semibold hover:border-[#D71920]"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-[#16A34A]" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={() => downloadText(outputText, tool.slug === 'excel-to-csv' ? 'sheet.csv' : 'extracted-text.txt')}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#D71920] px-3 text-xs font-semibold text-white hover:bg-[#A50F17]"
              >
                <Download className="h-3.5 w-3.5" />
                Download {tool.slug === 'excel-to-csv' ? '.csv' : '.txt'}
              </button>
            </div>
          </div>
          <textarea
            rows={10}
            aria-label="Editable extracted output"
            value={outputText}
            onChange={(e) => setOutputText(e.target.value)}
            className="w-full rounded-xl border border-[#DCDCDC] bg-white p-4 font-mono text-xs leading-relaxed text-[#262626] focus:border-[#D71920] focus:outline-none tu-scroll"
          />
        </div>
      )}
    </div>
  );
}
