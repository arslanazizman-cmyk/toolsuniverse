import { wrapTextLines } from './textToImageEngine';

export type InkColorId = 'blue' | 'black' | 'red';
export type LineColorId = 'blue' | 'black';
export type HandwritingPageSizeId = 'a4' | 'legal' | 'letter';
export type MarginSides = 'one' | 'two';
export type HandwritingFontId = 'Caveat' | 'Kalam' | 'Patrick Hand' | 'Indie Flower';

export interface HandwritingPageSpec {
  id: HandwritingPageSizeId;
  label: string;
  dimensionsLabel: string;
  widthPx: number;
  heightPx: number;
  pdfWidthPt: number;
  pdfHeightPt: number;
}

export interface HandwritingRenderOptions {
  text: string;
  inkColor: InkColorId;
  pageSize: HandwritingPageSizeId;
  numberOfLines: number;
  lineColor: LineColorId;
  marginSides: MarginSides;
  fontFamily: HandwritingFontId;
  naturalJitter: boolean;
  paperTint: 'white' | 'cream';
  pageIndex?: number;
}

export const INK_COLORS: Record<InkColorId, { label: string; hex: string }> = {
  blue: { label: 'Blue Ink', hex: '#1B3FA0' },
  black: { label: 'Black Ink', hex: '#1C1F26' },
  red: { label: 'Red Ink', hex: '#B91C1C' },
};

export const LINE_COLORS: Record<LineColorId, { label: string; hex: string; rgba: string }> = {
  blue: { label: 'Blue Lines', hex: '#4F86C6', rgba: 'rgba(79, 134, 198, 0.58)' },
  black: { label: 'Black Lines', hex: '#2D3748', rgba: 'rgba(45, 55, 72, 0.48)' },
};

export const MARGIN_RED_HEX = '#C8282E';

export const HANDWRITING_PAGE_SIZES: HandwritingPageSpec[] = [
  {
    id: 'a4',
    label: 'A4',
    dimensionsLabel: '210 × 297 mm',
    widthPx: 1240,
    heightPx: 1754,
    pdfWidthPt: 595.28,
    pdfHeightPt: 841.89,
  },
  {
    id: 'legal',
    label: 'Legal',
    dimensionsLabel: '8.5 × 14 in',
    widthPx: 1275,
    heightPx: 2100,
    pdfWidthPt: 612,
    pdfHeightPt: 1008,
  },
  {
    id: 'letter',
    label: 'Letter',
    dimensionsLabel: '8.5 × 11 in',
    widthPx: 1275,
    heightPx: 1650,
    pdfWidthPt: 612,
    pdfHeightPt: 792,
  },
];

export const HANDWRITING_FONTS: { id: HandwritingFontId; label: string; stack: string; sizeMultiplier: number }[] = [
  { id: 'Kalam', label: 'Kalam (Neat Pen)', stack: '"Kalam", "Comic Sans MS", cursive', sizeMultiplier: 0.62 },
  { id: 'Caveat', label: 'Caveat (Flowing Cursive)', stack: '"Caveat", "Brush Script MT", cursive', sizeMultiplier: 0.84 },
  { id: 'Patrick Hand', label: 'Patrick Hand (Print)', stack: '"Patrick Hand", "Comic Sans MS", cursive', sizeMultiplier: 0.68 },
  { id: 'Indie Flower', label: 'Indie Flower (Casual)', stack: '"Indie Flower", "Comic Sans MS", cursive', sizeMultiplier: 0.66 },
];

export function clampLineCount(raw: number): number {
  if (!Number.isFinite(raw)) return 28;
  return Math.max(5, Math.min(60, Math.round(raw)));
}

export function getPageSpec(id: HandwritingPageSizeId): HandwritingPageSpec {
  return HANDWRITING_PAGE_SIZES.find((p) => p.id === id) || HANDWRITING_PAGE_SIZES[0];
}

export interface PageGeometry {
  width: number;
  height: number;
  topHeaderY: number;
  bottomMargin: number;
  lineSpacing: number;
  leftMarginX: number;
  rightMarginX: number;
  textStartX: number;
  textEndX: number;
  maxTextWidth: number;
  fontSize: number;
}

export function computePageGeometry(
  spec: HandwritingPageSpec,
  numberOfLines: number,
  marginSides: MarginSides,
  fontFamily: HandwritingFontId,
): PageGeometry {
  const lines = clampLineCount(numberOfLines);
  const width = spec.widthPx;
  const height = spec.heightPx;
  const topHeaderY = Math.round(height * 0.095);
  const bottomMargin = Math.round(height * 0.045);
  const usableHeight = Math.max(120, height - topHeaderY - bottomMargin);
  const lineSpacing = usableHeight / lines;

  const leftMarginX = Math.round(width * 0.135);
  const rightMarginX = Math.round(width * (marginSides === 'two' ? 0.885 : 0.955));
  const textStartX = leftMarginX + 26;
  const textEndX = marginSides === 'two' ? rightMarginX - 24 : width - Math.round(width * 0.045);
  const maxTextWidth = Math.max(120, textEndX - textStartX);

  const fontMeta = HANDWRITING_FONTS.find((f) => f.id === fontFamily) || HANDWRITING_FONTS[0];
  const fontSize = Math.max(14, Math.min(64, Math.round(lineSpacing * fontMeta.sizeMultiplier)));

  return {
    width,
    height,
    topHeaderY,
    bottomMargin,
    lineSpacing,
    leftMarginX,
    rightMarginX,
    textStartX,
    textEndX,
    maxTextWidth,
    fontSize,
  };
}

/** Deterministic PRNG (Mulberry32) so preview & downloads render identically. */
function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Splits wrapped lines into fixed-capacity notebook pages of `linesPerPage` lines. */
export function paginateLines(lines: string[], linesPerPage: number): string[][] {
  const perPage = clampLineCount(linesPerPage);
  if (lines.length === 0) return [['']];
  const pages: string[][] = [];
  for (let i = 0; i < lines.length; i += perPage) {
    pages.push(lines.slice(i, i + perPage));
  }
  return pages;
}

export function layoutHandwritingPages(
  text: string,
  maxTextWidth: number,
  linesPerPage: number,
  measureWidth: (s: string) => number,
): string[][] {
  const wrapped = wrapTextLines(text, maxTextWidth, measureWidth);
  return paginateLines(wrapped, linesPerPage);
}

/**
 * Renders a single lined notebook page with realistic ink handwriting and red
 * single- or double-sided margin lines onto the target HTML5 canvas.
 */
export function renderHandwritingPageToCanvas(
  canvas: HTMLCanvasElement,
  pageLines: string[],
  options: HandwritingRenderOptions,
): PageGeometry {
  const spec = getPageSpec(options.pageSize);
  const count = clampLineCount(options.numberOfLines);
  const geom = computePageGeometry(spec, count, options.marginSides, options.fontFamily);

  canvas.width = geom.width;
  canvas.height = geom.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return geom;

  // 1. Paper surface
  ctx.fillStyle = options.paperTint === 'cream' ? '#FCF9F2' : '#FFFFFF';
  ctx.fillRect(0, 0, geom.width, geom.height);

  // Subtle top paper sheen / shadow tint
  const sheen = ctx.createLinearGradient(0, 0, 0, geom.height);
  sheen.addColorStop(0, 'rgba(0, 0, 0, 0.015)');
  sheen.addColorStop(0.08, 'rgba(255, 255, 255, 0)');
  sheen.addColorStop(1, 'rgba(0, 0, 0, 0.018)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, geom.width, geom.height);

  // 2. Horizontal ruled lines (exact count = numberOfLines)
  const lineStyle = LINE_COLORS[options.lineColor];
  ctx.strokeStyle = lineStyle.rgba;
  ctx.lineWidth = count > 38 ? 1.15 : 1.5;

  // Crisp double header rule at the top margin (classic notebook style)
  ctx.save();
  ctx.strokeStyle = 'rgba(200, 40, 46, 0.65)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, geom.topHeaderY - 5);
  ctx.lineTo(geom.width, geom.topHeaderY - 5);
  ctx.moveTo(0, geom.topHeaderY);
  ctx.lineTo(geom.width, geom.topHeaderY);
  ctx.stroke();
  ctx.restore();

  for (let i = 1; i <= count; i++) {
    const y = Math.round(geom.topHeaderY + i * geom.lineSpacing) + 0.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(geom.width, y);
    ctx.stroke();
  }

  // 3. Vertical red margin line(s) — one side or two sides
  ctx.save();
  ctx.strokeStyle = MARGIN_RED_HEX;
  ctx.globalAlpha = 0.72;
  ctx.lineWidth = 1.9;

  // Left margin (double rule for authentic notebook feel)
  ctx.beginPath();
  ctx.moveTo(geom.leftMarginX - 5, 0);
  ctx.lineTo(geom.leftMarginX - 5, geom.height);
  ctx.moveTo(geom.leftMarginX, 0);
  ctx.lineTo(geom.leftMarginX, geom.height);
  ctx.stroke();

  if (options.marginSides === 'two') {
    ctx.beginPath();
    ctx.moveTo(geom.rightMarginX, 0);
    ctx.lineTo(geom.rightMarginX, geom.height);
    ctx.moveTo(geom.rightMarginX + 5, 0);
    ctx.lineTo(geom.rightMarginX + 5, geom.height);
    ctx.stroke();
  }
  ctx.restore();

  // 4. Handwriting text rendered onto the ruled lines
  const fontMeta = HANDWRITING_FONTS.find((f) => f.id === options.fontFamily) || HANDWRITING_FONTS[0];
  const ink = INK_COLORS[options.inkColor].hex;
  const rng = makeRng(1337 + (options.pageIndex ?? 0) * 97 + count * 13);

  ctx.font = `500 ${geom.fontSize}px ${fontMeta.stack}`;
  ctx.fillStyle = ink;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';

  const baselineOffset = Math.max(4, Math.round(geom.lineSpacing * 0.19));

  for (let i = 0; i < Math.min(pageLines.length, count); i++) {
    const line = pageLines[i];
    if (!line) continue;

    const lineY = geom.topHeaderY + (i + 1) * geom.lineSpacing - baselineOffset;
    if (!options.naturalJitter) {
      ctx.globalAlpha = 0.94;
      ctx.fillText(line, geom.textStartX, lineY, geom.maxTextWidth);
      continue;
    }

    // Draw word-by-word with gentle baseline drift, tilt, and ink density variation
    const words = line.split(' ');
    let cursorX = geom.textStartX + (rng() - 0.5) * 4;
    const spaceW = ctx.measureText(' ').width;

    for (const word of words) {
      if (!word) {
        cursorX += spaceW;
        continue;
      }
      const wordW = ctx.measureText(word).width;
      const jitterY = (rng() - 0.5) * Math.min(3.5, geom.lineSpacing * 0.08);
      const tilt = (rng() - 0.5) * 0.022;
      const alpha = 0.88 + rng() * 0.12;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(cursorX, lineY + jitterY);
      ctx.rotate(tilt);
      ctx.fillText(word, 0, 0);
      ctx.restore();

      cursorX += wordW + spaceW * (0.94 + rng() * 0.16);
    }
  }
  ctx.globalAlpha = 1;

  return geom;
}
