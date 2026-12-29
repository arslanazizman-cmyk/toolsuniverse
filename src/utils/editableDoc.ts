import {
  AlignmentType,
  Document as DocxDocument,
  HeadingLevel,
  Packer,
  Paragraph,
  TextRun,
} from 'docx';
import * as XLSX from 'xlsx';
import PptxGenJS from 'pptxgenjs';

export type WordBlockType = 'heading1' | 'heading2' | 'paragraph' | 'bullet';
export type WordTextAlign = 'left' | 'center' | 'right';

export interface EditableWordBlock {
  id: string;
  type: WordBlockType;
  text: string;
  bold?: boolean;
  italic?: boolean;
  align?: WordTextAlign;
}

export interface EditableWordDocument {
  title: string;
  blocks: EditableWordBlock[];
}

export interface EditableSheet {
  name: string;
  rows: string[][];
}

export interface EditableSlide {
  id: string;
  title: string;
  body: string;
}

let blockCounter = 0;
export function createEditorId(prefix = 'blk'): string {
  blockCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${blockCounter}`;
}

export function createWordModelFromPages(
  title: string,
  pages: { pageNumber: number; lines: string[] }[],
): EditableWordDocument {
  const blocks: EditableWordBlock[] = [];
  for (const page of pages) {
    blocks.push({
      id: createEditorId('h'),
      type: 'heading2',
      text: `Page ${page.pageNumber}`,
    });
    if (page.lines.length === 0) {
      blocks.push({
        id: createEditorId('p'),
        type: 'paragraph',
        text: '(No selectable text found on this page — click to type your content.)',
        italic: true,
      });
    } else {
      for (const line of page.lines) {
        const isBullet = /^[-*•]\s+/.test(line);
        blocks.push({
          id: createEditorId('p'),
          type: isBullet ? 'bullet' : 'paragraph',
          text: isBullet ? line.replace(/^[-*•]\s+/, '') : line,
        });
      }
    }
  }
  return { title, blocks };
}

export function wordModelToPlainText(model: EditableWordDocument): string {
  const out: string[] = [];
  for (const b of model.blocks) {
    if (b.type === 'bullet') out.push(`• ${b.text}`);
    else out.push(b.text);
  }
  return out.join('\n\n');
}

function toDocxAlign(align?: WordTextAlign) {
  if (align === 'center') return AlignmentType.CENTER;
  if (align === 'right') return AlignmentType.RIGHT;
  return AlignmentType.LEFT;
}

export async function buildDocxBlobFromModel(model: EditableWordDocument): Promise<Blob> {
  const children: Paragraph[] = [];

  for (const block of model.blocks) {
    const align = toDocxAlign(block.align);
    if (block.type === 'heading1') {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_1,
          alignment: align,
          spacing: { before: 280, after: 140 },
          children: [
            new TextRun({
              text: block.text,
              bold: block.bold ?? true,
              italics: block.italic ?? false,
            }),
          ],
        }),
      );
    } else if (block.type === 'heading2') {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          alignment: align,
          spacing: { before: 220, after: 110 },
          children: [
            new TextRun({
              text: block.text,
              bold: block.bold ?? true,
              italics: block.italic ?? false,
            }),
          ],
        }),
      );
    } else if (block.type === 'bullet') {
      children.push(
        new Paragraph({
          bullet: { level: 0 },
          alignment: align,
          spacing: { after: 60 },
          children: [
            new TextRun({
              text: block.text,
              bold: block.bold ?? false,
              italics: block.italic ?? false,
            }),
          ],
        }),
      );
    } else {
      // Support multi-line paragraphs entered inside a block textarea
      const lines = block.text.split(/\r?\n/);
      for (const line of lines) {
        children.push(
          new Paragraph({
            alignment: align,
            spacing: { after: 80 },
            children: [
              new TextRun({
                text: line,
                bold: block.bold ?? false,
                italics: block.italic ?? false,
              }),
            ],
          }),
        );
      }
    }
  }

  if (children.length === 0) {
    children.push(new Paragraph({ children: [new TextRun('')] }));
  }

  const doc = new DocxDocument({
    title: model.title,
    sections: [{ properties: {}, children }],
  });
  return Packer.toBlob(doc);
}

export function buildExcelBlobFromSheets(sheets: EditableSheet[]): Blob {
  const wb = XLSX.utils.book_new();
  const safeList = sheets.length > 0 ? sheets : [{ name: 'Sheet1', rows: [['']] }];
  for (let i = 0; i < safeList.length; i++) {
    const sheet = safeList[i];
    const cleanRows = sheet.rows.length > 0 ? sheet.rows : [['']];
    const ws = XLSX.utils.aoa_to_sheet(cleanRows);
    const name = (sheet.name || `Sheet ${i + 1}`).replace(/[\\/?*[\]:]/g, ' ').slice(0, 31) || `Sheet ${i + 1}`;
    XLSX.utils.book_append_sheet(wb, ws, name);
  }
  const arr = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
  return new Blob([arr], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

export function sheetRowsToCsv(rows: string[][]): string {
  const ws = XLSX.utils.aoa_to_sheet(rows.length > 0 ? rows : [['']]);
  return XLSX.utils.sheet_to_csv(ws);
}

export function createSlidesFromPages(
  pages: { pageNumber: number; text: string }[],
): EditableSlide[] {
  return pages.map((page) => ({
    id: createEditorId('slide'),
    title: `Page ${page.pageNumber}`,
    body: page.text || '',
  }));
}

export async function buildPptxBlobFromSlides(
  title: string,
  slides: EditableSlide[],
): Promise<Blob> {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9';
  pptx.title = title || 'Converted Presentation';

  const list = slides.length > 0 ? slides : [{ id: 'empty', title: 'Slide 1', body: '' }];
  for (const s of list) {
    const slide = pptx.addSlide();
    slide.addText(s.title || '', {
      x: 0.6,
      y: 0.4,
      w: 8.8,
      h: 0.55,
      fontSize: 22,
      bold: true,
      color: 'D71920',
    });
    slide.addText(s.body || '', {
      x: 0.6,
      y: 1.1,
      w: 8.8,
      h: 4.1,
      fontSize: 13,
      color: '333333',
      valign: 'top',
    });
  }

  return (await pptx.write({ outputType: 'blob' })) as Blob;
}
