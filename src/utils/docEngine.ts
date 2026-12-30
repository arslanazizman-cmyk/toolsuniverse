import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import mammoth from 'mammoth';
import * as XLSX from 'xlsx';
import JSZip from 'jszip';
import { sanitizeWinAnsi } from './pdfEngine';

export interface TextPdfOptions {
  title?: string;
  pageSize?: 'a4' | 'letter';
  orientation?: 'portrait' | 'landscape';
  fontSize?: number;
  margin?: number;
  fontFamily?: 'helvetica' | 'times' | 'courier';
  lineSpacing?: number;
  align?: 'left' | 'center' | 'right';
  showPageNumbers?: boolean;
}

function wrapText(text: string, font: { widthOfTextAtSize: (t: string, s: number) => number }, fontSize: number, maxWidth: number): string[] {
  const paragraphs = text.replace(/\r\n/g, '\n').split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const clean = sanitizeWinAnsi(para);
    if (!clean.trim()) {
      lines.push('');
      continue;
    }
    const words = clean.split(' ');
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        // Handle extremely long unbroken words
        if (font.widthOfTextAtSize(word, fontSize) > maxWidth) {
          let chunk = '';
          for (const ch of word) {
            if (font.widthOfTextAtSize(chunk + ch, fontSize) > maxWidth && chunk) {
              lines.push(chunk);
              chunk = ch;
            } else {
              chunk += ch;
            }
          }
          current = chunk;
        } else {
          current = word;
        }
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

export async function renderTextToPdf(text: string, options: TextPdfOptions = {}): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const family = options.fontFamily ?? 'helvetica';
  const fontName =
    family === 'times'
      ? StandardFonts.TimesRoman
      : family === 'courier'
        ? StandardFonts.Courier
        : StandardFonts.Helvetica;
  const boldFontName =
    family === 'times'
      ? StandardFonts.TimesRomanBold
      : family === 'courier'
        ? StandardFonts.CourierBold
        : StandardFonts.HelveticaBold;

  const font = await pdfDoc.embedFont(fontName);
  const boldFont = await pdfDoc.embedFont(boldFontName);

  const base = options.pageSize === 'letter' ? [612, 792] : [595.28, 841.89];
  const pw = options.orientation === 'landscape' ? base[1] : base[0];
  const ph = options.orientation === 'landscape' ? base[0] : base[1];
  const margin = options.margin ?? 48;
  const fontSize = options.fontSize ?? 11;
  const lineHeight = fontSize * (options.lineSpacing ?? 1.48);
  const maxWidth = pw - margin * 2;
  const align = options.align ?? 'left';
  const footerReserve = options.showPageNumbers ? 22 : 0;

  let page = pdfDoc.addPage([pw, ph]);
  let y = ph - margin;

  if (options.title?.trim()) {
    const titleSafe = sanitizeWinAnsi(options.title.trim());
    const titleWidth = boldFont.widthOfTextAtSize(titleSafe, 16);
    const titleX =
      align === 'center'
        ? Math.max(margin, (pw - titleWidth) / 2)
        : align === 'right'
          ? Math.max(margin, pw - margin - titleWidth)
          : margin;
    page.drawText(titleSafe, {
      x: titleX,
      y: y - 16,
      size: 16,
      font: boldFont,
      color: rgb(0.843, 0.098, 0.125),
    });
    y -= 34;
    page.drawLine({
      start: { x: margin, y },
      end: { x: pw - margin, y },
      thickness: 0.75,
      color: rgb(0.88, 0.88, 0.88),
    });
    y -= 18;
  }

  const lines = wrapText(text, font, fontSize, maxWidth);
  for (const line of lines) {
    if (y < margin + footerReserve + lineHeight) {
      page = pdfDoc.addPage([pw, ph]);
      y = ph - margin;
    }
    if (line) {
      const lineWidth = font.widthOfTextAtSize(line, fontSize);
      const x =
        align === 'center'
          ? Math.max(margin, (pw - lineWidth) / 2)
          : align === 'right'
            ? Math.max(margin, pw - margin - lineWidth)
            : margin;
      page.drawText(line, {
        x,
        y: y - fontSize,
        size: fontSize,
        font,
        color: rgb(0.2, 0.2, 0.2),
      });
    }
    y -= lineHeight;
  }

  if (options.showPageNumbers) {
    const pages = pdfDoc.getPages();
    const total = pages.length;
    pages.forEach((p, idx) => {
      const label = `Page ${idx + 1} of ${total}`;
      const lw = font.widthOfTextAtSize(label, 9);
      p.drawText(label, {
        x: (pw - lw) / 2,
        y: Math.max(18, margin * 0.45),
        size: 9,
        font,
        color: rgb(0.45, 0.45, 0.45),
      });
    });
  }

  return pdfDoc.save();
}

export async function extractWordText(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer: buf });
  return result.value;
}

export async function convertWordToPdf(file: File, options: TextPdfOptions = {}): Promise<Uint8Array> {
  const text = await extractWordText(file);
  if (!text.trim()) {
    throw new Error('No readable text found inside this .docx file.');
  }
  return renderTextToPdf(text, {
    ...options,
    title: options.title ?? file.name.replace(/\.docx$/i, ''),
  });
}

export async function convertExcelToPdf(
  file: File,
  orientation: 'portrait' | 'landscape' = 'landscape',
): Promise<Uint8Array> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const pw = orientation === 'landscape' ? 841.89 : 595.28;
  const ph = orientation === 'landscape' ? 595.28 : 841.89;
  const margin = 36;
  const tableW = pw - margin * 2;
  const fontSize = 8.5;
  const rowH = 18;

  for (const sheetName of wb.SheetNames) {
    const sheet = wb.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1, defval: '' });
    if (rows.length === 0) continue;

    const maxCols = Math.min(Math.max(...rows.map((r) => r.length), 1), 10);
    const colW = tableW / maxCols;

    let page = pdfDoc.addPage([pw, ph]);
    let y = ph - margin;

    page.drawText(sanitizeWinAnsi(sheetName), {
      x: margin,
      y: y - 14,
      size: 13,
      font: bold,
      color: rgb(0.843, 0.098, 0.125),
    });
    y -= 28;

    for (let rIdx = 0; rIdx < rows.length; rIdx++) {
      if (y < margin + rowH) {
        page = pdfDoc.addPage([pw, ph]);
        y = ph - margin;
      }
      const row = rows[rIdx];
      const isHeader = rIdx === 0;
      if (isHeader) {
        page.drawRectangle({
          x: margin,
          y: y - rowH,
          width: tableW,
          height: rowH,
          color: rgb(0.96, 0.96, 0.96),
        });
      }
      for (let c = 0; c < maxCols; c++) {
        const rawVal = row[c] !== undefined ? String(row[c]) : '';
        let cell = sanitizeWinAnsi(rawVal).replace(/\n/g, ' ');
        while (cell.length > 0 && font.widthOfTextAtSize(cell, fontSize) > colW - 8) {
          cell = cell.slice(0, -1);
        }
        page.drawText(cell, {
          x: margin + c * colW + 4,
          y: y - rowH + 5,
          size: fontSize,
          font: isHeader ? bold : font,
          color: rgb(0.2, 0.2, 0.2),
        });
      }
      page.drawLine({
        start: { x: margin, y: y - rowH },
        end: { x: margin + tableW, y: y - rowH },
        thickness: 0.4,
        color: rgb(0.88, 0.88, 0.88),
      });
      y -= rowH;
    }
  }

  if (pdfDoc.getPageCount() === 0) {
    throw new Error('This spreadsheet contains no data rows.');
  }
  return pdfDoc.save();
}

export async function parseExcelSheets(file: File): Promise<{ sheetNames: string[]; preview: Record<string, string[][]>; workbook: XLSX.WorkBook }> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const preview: Record<string, string[][]> = {};
  for (const name of wb.SheetNames) {
    const sheet = wb.Sheets[name];
    preview[name] = XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1, defval: '' }).map((row) =>
      row.map((c) => String(c ?? '')),
    );
  }
  return { sheetNames: wb.SheetNames, preview, workbook: wb };
}

export function excelSheetToCsv(workbook: XLSX.WorkBook, sheetName: string): string {
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) throw new Error(`Worksheet "${sheetName}" not found.`);
  return XLSX.utils.sheet_to_csv(sheet);
}

export function csvTextToExcelBlob(csvText: string): { blob: Blob; rows: string[][] } {
  if (!csvText.trim()) throw new Error('Please upload or paste CSV data first.');
  const wb = XLSX.read(csvText, { type: 'string' });
  const firstSheet = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<string[]>(firstSheet, { header: 1, defval: '' }).map((r) =>
    r.map((c) => String(c ?? '')),
  );
  const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
  return {
    blob: new Blob([out], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
    rows,
  };
}

export function htmlToPlainText(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  // Remove script & style elements safely
  doc.querySelectorAll('script, style, noscript').forEach((el) => el.remove());
  const blockTags = new Set(['P', 'DIV', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LI', 'TR', 'BR', 'BLOCKQUOTE']);
  const lines: string[] = [];

  function walk(node: Node, buf: string[]) {
    if (node.nodeType === Node.TEXT_NODE) {
      const t = (node.textContent || '').replace(/\s+/g, ' ');
      if (t) buf.push(t);
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as Element;
    if (el.tagName === 'LI') buf.push('• ');
    if (el.tagName === 'BR') {
      lines.push(buf.join('').trim());
      buf.length = 0;
      return;
    }
    for (const child of Array.from(el.childNodes)) {
      walk(child, buf);
    }
    if (blockTags.has(el.tagName)) {
      const line = buf.join('').trim();
      if (line) lines.push(line);
      buf.length = 0;
    }
  }

  const rootBuf: string[] = [];
  walk(doc.body, rootBuf);
  if (rootBuf.join('').trim()) lines.push(rootBuf.join('').trim());
  return lines.join('\n\n');
}

export function rtfToPlainText(rtf: string): string {
  // Clean pure-TS RTF control-word stripper
  return rtf
    .replace(/\{\\(?:fonttbl|colortbl|stylesheet|info|pict|header|footer)[^{}]*(?:\{[^{}]*\}[^{}]*)*\}/g, '')
    .replace(/\\par[d]?\b/g, '\n')
    .replace(/\\line\b/g, '\n')
    .replace(/\\tab\b/g, '\t')
    .replace(/\\'([0-9a-fA-F]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/\\u(-?\d+)\??/g, (_, code) => {
      const n = parseInt(code, 10);
      return String.fromCharCode(n < 0 ? n + 65536 : n);
    })
    .replace(/\\[a-z]+-?\d*\s?/g, '')
    .replace(/[{}]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export async function convertPowerPointToPdf(file: File): Promise<Uint8Array> {
  const buf = await file.arrayBuffer();
  const zip = await JSZip.loadAsync(buf);
  const slideNames = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
    .sort((a, b) => {
      const na = parseInt(a.match(/\d+/)?.[0] || '0', 10);
      const nb = parseInt(b.match(/\d+/)?.[0] || '0', 10);
      return na - nb;
    });

  if (slideNames.length === 0) {
    throw new Error('No slides found inside this .pptx presentation.');
  }

  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const pw = 960;
  const ph = 540;
  const margin = 52;

  for (let i = 0; i < slideNames.length; i++) {
    const xmlStr = await zip.files[slideNames[i]].async('string');
    const xmlDoc = new DOMParser().parseFromString(xmlStr, 'application/xml');
    const paragraphs = Array.from(xmlDoc.getElementsByTagName('a:p'));
    const texts: string[] = [];
    for (const p of paragraphs) {
      const runs = Array.from(p.getElementsByTagName('a:t')).map((t) => t.textContent || '');
      const joined = runs.join('').trim();
      if (joined) texts.push(joined);
    }

    const page = pdfDoc.addPage([pw, ph]);
    page.drawRectangle({ x: 0, y: ph - 8, width: pw, height: 8, color: rgb(0.843, 0.098, 0.125) });
    page.drawText(`Slide ${i + 1} of ${slideNames.length}`, {
      x: pw - margin - 100,
      y: 24,
      size: 10,
      font,
      color: rgb(0.45, 0.45, 0.45),
    });

    let y = ph - 64;
    if (texts.length === 0) {
      page.drawText('(Slide contains visual elements without selectable text)', {
        x: margin,
        y: y - 20,
        size: 14,
        font,
        color: rgb(0.5, 0.5, 0.5),
      });
      continue;
    }

    // First paragraph styled as slide heading
    const headingLines = wrapText(texts[0], bold, 24, pw - margin * 2);
    for (const line of headingLines) {
      page.drawText(line, {
        x: margin,
        y: y - 24,
        size: 24,
        font: bold,
        color: rgb(0.12, 0.12, 0.12),
      });
      y -= 32;
    }
    y -= 12;

    for (let t = 1; t < texts.length; t++) {
      const bodyLines = wrapText(`• ${texts[t]}`, font, 15, pw - margin * 2);
      for (const line of bodyLines) {
        if (y < 52) break;
        page.drawText(line, {
          x: margin,
          y: y - 15,
          size: 15,
          font,
          color: rgb(0.22, 0.22, 0.22),
        });
        y -= 24;
      }
      y -= 6;
    }
  }

  return pdfDoc.save();
}
