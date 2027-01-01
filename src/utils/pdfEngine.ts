import { degrees, PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import pdfWorkerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import JSZip from 'jszip';
import PptxGenJS from 'pptxgenjs';
import { encryptPdfBytes } from './pdfEncrypt';
import {
  buildDocxBlobFromModel,
  buildExcelBlobFromSheets,
  buildPptxBlobFromSlides,
  createSlidesFromPages,
  createWordModelFromPages,
  type EditableSheet,
  type EditableSlide,
  type EditableWordDocument,
} from './editableDoc';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface PdfPagePreview {
  pageNumber: number;
  dataUrl: string;
  width: number;
  height: number;
}

export interface RenderedImageResult {
  pageNumber: number;
  blob: Blob;
  dataUrl: string;
  filename: string;
}

export function sanitizeWinAnsi(text: string): string {
  // Replace common smart Unicode punctuation with WinAnsi-safe equivalents so StandardFonts never throws
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2013/g, '-')
    .replace(/\u2014/g, '--')
    .replace(/\u2026/g, '...')
    .replace(/\u2022/g, '*')
    .replace(/\u00A0/g, ' ')
    .replace(/\t/g, '  ')
    .replace(/[^\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '?');
}

export function parsePageRange(input: string, totalPages: number): number[] {
  const clean = input.trim();
  if (!clean) return [];
  const pages = new Set<number>();
  const parts = clean.split(',');
  for (const raw of parts) {
    const part = raw.trim();
    if (!part) continue;
    if (part.includes('-')) {
      const [s, e] = part.split('-').map((n) => parseInt(n.trim(), 10));
      if (Number.isNaN(s) || Number.isNaN(e)) {
        throw new Error(`Invalid page range "${part}". Use format like 1-3, 5.`);
      }
      const start = Math.max(1, Math.min(s, e));
      const end = Math.min(totalPages, Math.max(s, e));
      for (let i = start; i <= end; i++) pages.add(i);
    } else {
      const num = parseInt(part, 10);
      if (Number.isNaN(num) || num < 1 || num > totalPages) {
        throw new Error(`Page "${part}" is out of range (1–${totalPages}).`);
      }
      pages.add(num);
    }
  }
  return Array.from(pages).sort((a, b) => a - b);
}

export async function loadPdfJsDocument(bytes: Uint8Array, password?: string) {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const task = pdfjsLib.getDocument({ data: copy, password });
  return task.promise;
}

export async function getPdfPageCount(bytes: Uint8Array): Promise<number> {
  const doc = await PDFDocument.load(bytes);
  return doc.getPageCount();
}

export async function renderPdfThumbnails(
  bytes: Uint8Array,
  maxWidth = 180,
): Promise<PdfPagePreview[]> {
  const pdf = await loadPdfJsDocument(bytes);
  const previews: PdfPagePreview[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const vp1 = page.getViewport({ scale: 1 });
    const scale = Math.min(maxWidth / vp1.width, 0.5);
    const viewport = page.getViewport({ scale: Math.max(scale, 0.15) });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;
    await page.render({ canvas, canvasContext: ctx, viewport }).promise;
    previews.push({
      pageNumber: i,
      dataUrl: canvas.toDataURL('image/jpeg', 0.72),
      width: vp1.width,
      height: vp1.height,
    });
  }
  return previews;
}

export async function renderPdfPagePreview(
  bytes: Uint8Array,
  pageNumber = 1,
  maxWidth = 760,
): Promise<PdfPagePreview> {
  const pdf = await loadPdfJsDocument(bytes);
  const clampedPage = Math.max(1, Math.min(pageNumber, pdf.numPages));
  const page = await pdf.getPage(clampedPage);
  const vp1 = page.getViewport({ scale: 1 });
  const scale = Math.min(maxWidth / Math.max(vp1.width, 1), 1.6);
  const viewport = page.getViewport({ scale: Math.max(scale, 0.25) });
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(viewport.width));
  canvas.height = Math.max(1, Math.floor(viewport.height));
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize canvas preview context.');
  }
  await page.render({ canvas, canvasContext: ctx, viewport }).promise;
  return {
    pageNumber: clampedPage,
    dataUrl: canvas.toDataURL('image/jpeg', 0.86),
    width: vp1.width,
    height: vp1.height,
  };
}

export async function extractTextFromPdf(
  bytes: Uint8Array,
  password?: string,
): Promise<{ pages: { pageNumber: number; text: string; lines: string[] }[]; fullText: string }> {
  const pdf = await loadPdfJsDocument(bytes, password);
  const pages: { pageNumber: number; text: string; lines: string[] }[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();

    // Group items by approximate Y coordinate to preserve lines & table rows
    const rowMap = new Map<number, { x: number; str: string }[]>();
    for (const rawItem of content.items) {
      const item = rawItem as { str?: string; transform?: number[] };
      if (!item.str || !item.transform) continue;
      const yKey = Math.round(item.transform[5] / 4) * 4;
      const x = item.transform[4];
      const existing = rowMap.get(yKey) || [];
      existing.push({ x, str: item.str });
      rowMap.set(yKey, existing);
    }

    const sortedRows = Array.from(rowMap.entries()).sort((a, b) => b[0] - a[0]);
    const lines = sortedRows
      .map(([, items]) =>
        items
          .sort((a, b) => a.x - b.x)
          .map((it) => it.str)
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim(),
      )
      .filter(Boolean);

    pages.push({ pageNumber: i, text: lines.join('\n'), lines });
  }

  const fullText = pages
    .map((p) => `--- Page ${p.pageNumber} ---\n${p.text}`)
    .join('\n\n');
  return { pages, fullText };
}

export async function convertPdfToImages(
  bytes: Uint8Array,
  format: 'jpeg' | 'png',
  scale = 1.6,
  quality = 0.88,
  baseName = 'page',
): Promise<RenderedImageResult[]> {
  const pdf = await loadPdfJsDocument(bytes);
  const results: RenderedImageResult[] = [];
  const mime = format === 'png' ? 'image/png' : 'image/jpeg';
  const ext = format === 'png' ? 'png' : 'jpg';

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Unable to initialize canvas rendering context.');
    if (format === 'jpeg') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    await page.render({ canvas, canvasContext: ctx, viewport }).promise;
    const dataUrl = canvas.toDataURL(mime, format === 'jpeg' ? quality : undefined);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Failed to export rendered image.'))),
        mime,
        format === 'jpeg' ? quality : undefined,
      );
    });
    results.push({
      pageNumber: i,
      blob,
      dataUrl,
      filename: `${baseName}-page-${i}.${ext}`,
    });
  }
  return results;
}

export async function zipBlobs(files: { filename: string; blob: Blob | Uint8Array }[]): Promise<Blob> {
  const zip = new JSZip();
  for (const f of files) {
    zip.file(f.filename, f.blob);
  }
  return zip.generateAsync({ type: 'blob' });
}

export async function convertImagesToPdf(
  files: File[],
  options: { pageSize: 'a4' | 'letter' | 'fit'; orientation: 'portrait' | 'landscape'; margin: number },
): Promise<Uint8Array> {
  if (files.length === 0) throw new Error('Please upload at least one image.');
  const pdfDoc = await PDFDocument.create();

  for (const file of files) {
    const imgUrl = URL.createObjectURL(file);
    let imgEl: HTMLImageElement;
    try {
      imgEl = await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error(`Unable to read image "${file.name}".`));
        img.src = imgUrl;
      });
    } finally {
      URL.revokeObjectURL(imgUrl);
    }

    let embed;
    const lower = file.name.toLowerCase();
    const raw = new Uint8Array(await file.arrayBuffer());
    if (file.type === 'image/png' || lower.endsWith('.png')) {
      embed = await pdfDoc.embedPng(raw);
    } else if (file.type === 'image/jpeg' || lower.endsWith('.jpg') || lower.endsWith('.jpeg')) {
      embed = await pdfDoc.embedJpg(raw);
    } else {
      // Convert WebP or other browser-supported image via canvas to JPEG/PNG
      const canvas = document.createElement('canvas');
      canvas.width = imgEl.naturalWidth;
      canvas.height = imgEl.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable.');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(imgEl, 0, 0);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
      const base64 = dataUrl.split(',')[1];
      const bin = atob(base64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      embed = await pdfDoc.embedJpg(bytes);
    }

    const { width: iw, height: ih } = embed.scale(1);
    let pw: number;
    let ph: number;
    if (options.pageSize === 'fit') {
      pw = iw + options.margin * 2;
      ph = ih + options.margin * 2;
    } else {
      const base = options.pageSize === 'a4' ? [595.28, 841.89] : [612, 792];
      pw = options.orientation === 'landscape' ? base[1] : base[0];
      ph = options.orientation === 'landscape' ? base[0] : base[1];
    }

    const page = pdfDoc.addPage([pw, ph]);
    const availW = Math.max(10, pw - options.margin * 2);
    const availH = Math.max(10, ph - options.margin * 2);
    const scale = Math.min(availW / iw, availH / ih, options.pageSize === 'fit' ? 1 : Infinity);
    const drawW = iw * scale;
    const drawH = ih * scale;
    page.drawImage(embed, {
      x: (pw - drawW) / 2,
      y: (ph - drawH) / 2,
      width: drawW,
      height: drawH,
    });
  }

  return pdfDoc.save();
}

export async function mergePdfs(fileBytesList: Uint8Array[]): Promise<Uint8Array> {
  if (fileBytesList.length < 2) throw new Error('Please upload at least two PDF files to merge.');
  const merged = await PDFDocument.create();
  for (const bytes of fileBytesList) {
    const src = await PDFDocument.load(bytes);
    const copied = await merged.copyPages(src, src.getPageIndices());
    copied.forEach((p) => merged.addPage(p));
  }
  return merged.save();
}

export async function splitPdf(
  bytes: Uint8Array,
  mode: 'range' | 'all',
  rangeStr = '',
  baseName = 'document',
): Promise<{ filename: string; bytes: Uint8Array }[]> {
  const src = await PDFDocument.load(bytes);
  const total = src.getPageCount();

  if (mode === 'all') {
    const out: { filename: string; bytes: Uint8Array }[] = [];
    for (let i = 0; i < total; i++) {
      const doc = await PDFDocument.create();
      const [page] = await doc.copyPages(src, [i]);
      doc.addPage(page);
      out.push({ filename: `${baseName}-page-${i + 1}.pdf`, bytes: await doc.save() });
    }
    return out;
  }

  const pageNumbers = parsePageRange(rangeStr, total);
  if (pageNumbers.length === 0) {
    throw new Error(`Enter a valid page range between 1 and ${total} (e.g., 1-3, 5).`);
  }
  const doc = await PDFDocument.create();
  const copied = await doc.copyPages(
    src,
    pageNumbers.map((n) => n - 1),
  );
  copied.forEach((p) => doc.addPage(p));
  return [{ filename: `${baseName}-split.pdf`, bytes: await doc.save() }];
}

export async function compressPdf(
  bytes: Uint8Array,
  level: 'low' | 'medium' | 'strong',
): Promise<Uint8Array> {
  const preset =
    level === 'low'
      ? { scale: 1.5, quality: 0.8 }
      : level === 'medium'
        ? { scale: 1.2, quality: 0.6 }
        : { scale: 0.9, quality: 0.42 };

  const pdf = await loadPdfJsDocument(bytes);
  const out = await PDFDocument.create();

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const vpOrig = page.getViewport({ scale: 1 });
    const vpRender = page.getViewport({ scale: preset.scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(vpRender.width));
    canvas.height = Math.max(1, Math.floor(vpRender.height));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable.');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvas, canvasContext: ctx, viewport: vpRender }).promise;
    const dataUrl = canvas.toDataURL('image/jpeg', preset.quality);
    const base64 = dataUrl.split(',')[1];
    const bin = atob(base64);
    const jpgBytes = new Uint8Array(bin.length);
    for (let k = 0; k < bin.length; k++) jpgBytes[k] = bin.charCodeAt(k);
    const embedded = await out.embedJpg(jpgBytes);
    const pdfPage = out.addPage([vpOrig.width, vpOrig.height]);
    pdfPage.drawImage(embedded, { x: 0, y: 0, width: vpOrig.width, height: vpOrig.height });
  }

  return out.save({ useObjectStreams: true });
}

export interface OrganizePageSpec {
  sourceIndex: number; // 0-based
  rotation: number; // 0, 90, 180, 270
}

export async function organizeOrRotatePdf(
  bytes: Uint8Array,
  specs: OrganizePageSpec[],
): Promise<Uint8Array> {
  if (specs.length === 0) throw new Error('At least one page must remain in the PDF.');
  const src = await PDFDocument.load(bytes);
  const out = await PDFDocument.create();
  for (const spec of specs) {
    const [page] = await out.copyPages(src, [spec.sourceIndex]);
    const current = page.getRotation().angle;
    page.setRotation(degrees((current + spec.rotation) % 360));
    out.addPage(page);
  }
  return out.save();
}

export async function unlockPdf(bytes: Uint8Array, password: string): Promise<Uint8Array> {
  let pdf;
  try {
    pdf = await loadPdfJsDocument(bytes, password);
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.toLowerCase().includes('password')) {
      throw new Error('Incorrect password. Please check your password and try again.');
    }
    throw new Error('Unable to open this PDF. Verify the file and password.');
  }

  // Re-render pages into a fresh unencrypted PDF document
  const out = await PDFDocument.create();
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const vpOrig = page.getViewport({ scale: 1 });
    const vpRender = page.getViewport({ scale: 2 });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(vpRender.width));
    canvas.height = Math.max(1, Math.floor(vpRender.height));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable.');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvas, canvasContext: ctx, viewport: vpRender }).promise;
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    const base64 = dataUrl.split(',')[1];
    const bin = atob(base64);
    const jpgBytes = new Uint8Array(bin.length);
    for (let k = 0; k < bin.length; k++) jpgBytes[k] = bin.charCodeAt(k);
    const embedded = await out.embedJpg(jpgBytes);
    const pdfPage = out.addPage([vpOrig.width, vpOrig.height]);
    pdfPage.drawImage(embedded, { x: 0, y: 0, width: vpOrig.width, height: vpOrig.height });
  }

  return out.save();
}

export async function protectPdf(bytes: Uint8Array, password: string): Promise<Uint8Array> {
  if (password.length < 1) throw new Error('Please enter a password.');
  return encryptPdfBytes(bytes, {
    userPassword: password,
    allowPrint: true,
    allowCopy: true,
    allowModify: false,
  });
}

function hexToRgb01(hex: string) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
  return rgb(((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255);
}

export async function watermarkPdf(
  bytes: Uint8Array,
  options: {
    text: string;
    fontSize: number;
    opacity: number;
    angle: number;
    color: string;
  },
): Promise<Uint8Array> {
  const text = sanitizeWinAnsi(options.text.trim());
  if (!text) throw new Error('Please enter watermark text.');
  const pdfDoc = await PDFDocument.load(bytes);
  const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const color = hexToRgb01(options.color || '#D71920');

  for (const page of pdfDoc.getPages()) {
    const { width, height } = page.getSize();
    const textW = font.widthOfTextAtSize(text, options.fontSize);
    const textH = options.fontSize;
    const rad = (options.angle * Math.PI) / 180;
    const cx = width / 2;
    const cy = height / 2;
    const x = cx - (textW * Math.cos(rad) - textH * Math.sin(rad)) / 2;
    const y = cy - (textW * Math.sin(rad) + textH * Math.cos(rad)) / 2;

    page.drawText(text, {
      x,
      y,
      size: options.fontSize,
      font,
      color,
      opacity: Math.min(1, Math.max(0.05, options.opacity)),
      rotate: degrees(options.angle),
    });
  }
  return pdfDoc.save();
}

export type ImageWatermarkPosition =
  | 'center'
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right'
  | 'tile';

export interface ImageWatermarkOptions {
  /** 0.05 to 1.0 */
  opacity: number;
  /** Percentage of page width (10 to 95) */
  scalePct: number;
  /** Visual clockwise angle in degrees (-90 to 90) */
  angle: number;
  position: ImageWatermarkPosition;
  pageScope?: 'all' | 'first';
}

export async function watermarkPdfWithImage(
  pdfBytes: Uint8Array,
  watermarkImageBytes: Uint8Array,
  mime: 'image/png' | 'image/jpeg',
  options: ImageWatermarkOptions,
): Promise<Uint8Array> {
  if (!pdfBytes || pdfBytes.byteLength === 0) {
    throw new Error('Please upload a PDF file first.');
  }
  if (!watermarkImageBytes || watermarkImageBytes.byteLength === 0) {
    throw new Error('Please upload a watermark image first.');
  }

  const pdfDoc = await PDFDocument.load(pdfBytes);
  const wmImg =
    mime === 'image/jpeg'
      ? await pdfDoc.embedJpg(watermarkImageBytes)
      : await pdfDoc.embedPng(watermarkImageBytes);

  const opacity = Math.min(1, Math.max(0.05, options.opacity));
  const scalePct = Math.min(95, Math.max(10, options.scalePct));
  // pdf-lib rotates counter-clockwise while UI/CSS shows clockwise angles
  const pdfAngle = -options.angle;
  const rad = (pdfAngle * Math.PI) / 180;
  const aspect = wmImg.height > 0 ? wmImg.width / wmImg.height : 1;

  const drawCenteredAt = (
    page: ReturnType<typeof pdfDoc.getPages>[number],
    cx: number,
    cy: number,
    w: number,
    h: number,
  ) => {
    const dx = (w / 2) * Math.cos(rad) - (h / 2) * Math.sin(rad);
    const dy = (w / 2) * Math.sin(rad) + (h / 2) * Math.cos(rad);
    page.drawImage(wmImg, {
      x: cx - dx,
      y: cy - dy,
      width: w,
      height: h,
      opacity,
      rotate: degrees(pdfAngle),
    });
  };

  const pages = pdfDoc.getPages();
  const targetPages = options.pageScope === 'first' ? pages.slice(0, 1) : pages;

  for (const page of targetPages) {
    const { width, height } = page.getSize();
    const targetW = width * (scalePct / 100);
    const targetH = targetW / aspect;
    const padX = width * 0.05;
    const padY = height * 0.05;

    if (options.position === 'tile') {
      const cols = 2;
      const rows = 3;
      const cellW = width / cols;
      const cellH = height / rows;
      const tileMaxW = cellW * (Math.min(85, Math.max(35, scalePct)) / 100);
      const tileMaxH = cellH * 0.72;
      let w = tileMaxW;
      let h = w / aspect;
      if (h > tileMaxH) {
        h = tileMaxH;
        w = h * aspect;
      }
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          drawCenteredAt(page, cellW * (c + 0.5), cellH * (r + 0.5), w, h);
        }
      }
    } else if (options.position === 'top-left') {
      drawCenteredAt(page, padX + targetW / 2, height - padY - targetH / 2, targetW, targetH);
    } else if (options.position === 'top-right') {
      drawCenteredAt(page, width - padX - targetW / 2, height - padY - targetH / 2, targetW, targetH);
    } else if (options.position === 'bottom-left') {
      drawCenteredAt(page, padX + targetW / 2, padY + targetH / 2, targetW, targetH);
    } else if (options.position === 'bottom-right') {
      drawCenteredAt(page, width - padX - targetW / 2, padY + targetH / 2, targetW, targetH);
    } else {
      drawCenteredAt(page, width / 2, height / 2, targetW, targetH);
    }
  }

  return pdfDoc.save();
}

export async function signPdf(
  bytes: Uint8Array,
  signaturePngDataUrl: string,
  options: {
    pageNumber: number; // 1-based or 0 for all pages
    position: 'bottom-right' | 'bottom-left' | 'bottom-center' | 'top-right';
    widthPct: number; // 10 - 50
  },
): Promise<Uint8Array> {
  if (!signaturePngDataUrl.startsWith('data:image/')) {
    throw new Error('Please draw, type, or upload a signature first.');
  }
  const pdfDoc = await PDFDocument.load(bytes);
  const base64 = signaturePngDataUrl.split(',')[1];
  const bin = atob(base64);
  const pngBytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) pngBytes[i] = bin.charCodeAt(i);
  const sigImg = signaturePngDataUrl.startsWith('data:image/jpeg')
    ? await pdfDoc.embedJpg(pngBytes)
    : await pdfDoc.embedPng(pngBytes);

  const pages = pdfDoc.getPages();
  const targetIndexes =
    options.pageNumber === 0
      ? pages.map((_, idx) => idx)
      : [Math.min(Math.max(options.pageNumber - 1, 0), pages.length - 1)];

  for (const idx of targetIndexes) {
    const page = pages[idx];
    const { width, height } = page.getSize();
    const targetW = (width * options.widthPct) / 100;
    const scale = targetW / sigImg.width;
    const targetH = sigImg.height * scale;
    const margin = 36;

    let x = width - targetW - margin;
    let y = margin;
    if (options.position === 'bottom-left') x = margin;
    else if (options.position === 'bottom-center') x = (width - targetW) / 2;
    else if (options.position === 'top-right') {
      x = width - targetW - margin;
      y = height - targetH - margin;
    }

    page.drawImage(sigImg, { x, y, width: targetW, height: targetH });
  }
  return pdfDoc.save();
}

export async function extractWordModelFromPdf(
  bytes: Uint8Array,
  title = 'Converted Document',
): Promise<EditableWordDocument> {
  const { pages } = await extractTextFromPdf(bytes);
  return createWordModelFromPages(title, pages);
}

export async function extractExcelSheetsFromPdf(bytes: Uint8Array): Promise<EditableSheet[]> {
  const { pages } = await extractTextFromPdf(bytes);
  return pages.map((page) => {
    const rows = page.lines.map((line) => line.split(/\s{2,}|\t|\s*\|\s*/));
    return {
      name: `Page ${page.pageNumber}`.slice(0, 31),
      rows: rows.length > 0 ? rows : [['']],
    };
  });
}

export async function extractSlidesFromPdf(bytes: Uint8Array): Promise<EditableSlide[]> {
  const { pages } = await extractTextFromPdf(bytes);
  return createSlidesFromPages(pages);
}

export async function convertPdfToWord(bytes: Uint8Array, title = 'Converted Document'): Promise<Blob> {
  const model = await extractWordModelFromPdf(bytes, title);
  return buildDocxBlobFromModel(model);
}

export async function convertPdfToExcel(bytes: Uint8Array): Promise<Blob> {
  const sheets = await extractExcelSheetsFromPdf(bytes);
  return buildExcelBlobFromSheets(sheets);
}

export async function convertPdfToPowerPoint(
  bytes: Uint8Array,
  mode: 'images' | 'text',
  title = 'Converted Presentation',
): Promise<Blob> {
  if (mode === 'images') {
    const pptx = new PptxGenJS();
    pptx.layout = 'LAYOUT_16x9';
    pptx.title = title;
    const imgs = await convertPdfToImages(bytes, 'jpeg', 1.4, 0.85, 'slide');
    for (const img of imgs) {
      const slide = pptx.addSlide();
      slide.addImage({ data: img.dataUrl, x: 0, y: 0, w: '100%', h: '100%' });
    }
    return (await pptx.write({ outputType: 'blob' })) as Blob;
  }

  const slides = await extractSlidesFromPdf(bytes);
  return buildPptxBlobFromSlides(title, slides);
}
