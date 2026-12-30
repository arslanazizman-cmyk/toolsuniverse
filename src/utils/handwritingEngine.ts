import { wrapTextLines } from './textToImageEngine';

export type InkColorId = 'blue' | 'black' | 'red';
export type LineColorId = 'blue' | 'black';
export type HandwritingPageSizeId = 'a4' | 'legal' | 'letter';
export type MarginSides = 'one' | 'two';
export type HandwritingLanguageId = 'english' | 'urdu' | 'hindi' | 'spanish' | 'arabic';

export type HandwritingFontId =
  | 'Kalam'
  | 'Caveat'
  | 'Dancing Script'
  | 'Great Vibes'
  | 'Sacramento'
  | 'Allura'
  | 'Homemade Apple'
  | 'Reenie Beanie'
  | 'Shadows Into Light'
  | 'Indie Flower'
  | 'Marck Script'
  | 'Courgette'
  | 'Yellowtail'
  | 'Amita'
  | 'Dekko'
  | 'Tillana'
  | 'Yatra One'
  | 'Modak'
  | 'Noto Nastaliq Urdu'
  | 'Gulzar'
  | 'Aref Ruqaa'
  | 'Katibeh'
  | 'Marhey'
  | 'Alkalami'
  | 'Qahiri'
  | 'Lemonada'
  | 'Vibes';

export interface HandwritingFontMeta {
  id: HandwritingFontId;
  label: string;
  googleQuery: string;
  stack: string;
  sizeMultiplier: number;
  weight?: number;
  /** Extra upward shift fraction of lineSpacing so tall ascenders/descenders fit on ruled lines. */
  baselineOffsetRatio?: number;
  languages: HandwritingLanguageId[];
}

export interface HandwritingLanguageMeta {
  id: HandwritingLanguageId;
  label: string;
  nativeLabel: string;
  dir: 'ltr' | 'rtl';
  defaultFont: HandwritingFontId;
  placeholder: string;
  sampleText: string;
  probeText: string;
}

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
  language: HandwritingLanguageId;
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

export const HANDWRITING_LANGUAGES: HandwritingLanguageMeta[] = [
  {
    id: 'english',
    label: 'English',
    nativeLabel: 'English',
    dir: 'ltr',
    defaultFont: 'Caveat',
    placeholder: 'Type or paste English text to write on ruled notebook paper...',
    sampleText:
      'Tools Universe makes everyday digital tasks simple and fast.\n\n' +
      'Write or paste your assignment, essay, or notes here to turn them into clean handwritten pages on ruled notebook paper.\n\n' +
      'Customize the ink color, page size, exact number of lines, ruled line color, and one-side or two-side red margins, then download as PNG, ZIP, or PDF.',
    probeText: 'Hello World ABCabc 123',
  },
  {
    id: 'urdu',
    label: 'Urdu',
    nativeLabel: 'اردو',
    dir: 'rtl',
    defaultFont: 'Noto Nastaliq Urdu',
    placeholder: 'یہاں اردو متن لکھیں یا پیسٹ کریں...',
    sampleText:
      'ٹولز یونیورس آپ کے روزمرہ ڈیجیٹل کاموں کو آسان اور تیز بناتا ہے۔\n\n' +
      'اپنا مضمون، سبق، یا نوٹس یہاں لکھیں تاکہ وہ خوبصورت خطاطی اور لکیروں والے کاپی صفحے پر تبدیل ہو جائیں۔\n\n' +
      'آپ سیاہی کا رنگ، صفحے کا سائز، سطروں کی تعداد، اور سرخ حاشیہ آسانی سے منتخب کر سکتے ہیں۔',
    probeText: 'اردو خوشخطی پاکستان ۱۲۳',
  },
  {
    id: 'hindi',
    label: 'Hindi',
    nativeLabel: 'हिन्दी',
    dir: 'ltr',
    defaultFont: 'Amita',
    placeholder: 'यहाँ हिन्दी पाठ लिखें या पेस्ट करें...',
    sampleText:
      'टूल्स यूनिवर्स आपके रोज़मर्रा के डिजिटल कामों को सरल और तेज़ बनाता है।\n\n' +
      'अपना निबंध, गृहकार्य, या नोट्स यहाँ लिखें और उन्हें सुंदर हस्तलेखन के रूप में लाइनदार कॉपी के पन्नों पर बदलें।\n\n' +
      'स्याही का रंग, पृष्ठ का आकार, लाइनों की संख्या और लाल हाशिया अपनी पसंद से चुनें।',
    probeText: 'हिन्दी हस्तलेख नमस्ते १२३',
  },
  {
    id: 'spanish',
    label: 'Spanish',
    nativeLabel: 'Español',
    dir: 'ltr',
    defaultFont: 'Dancing Script',
    placeholder: 'Escribe o pega tu texto en español aquí...',
    sampleText:
      'Tools Universe hace que las tareas digitales diarias sean rápidas y sencillas.\n\n' +
      '¡Escribe o pega tus apuntes, tareas o cartas aquí! Convierte fácilmente cualquier texto con tildes y eñes (á, é, í, ó, ú, ñ) en páginas escritas a mano.\n\n' +
      'Personaliza el color de tinta, el tamaño de página, la cantidad de líneas y los márgenes rojos antes de descargar en PNG o PDF.',
    probeText: '¡Hola Español! áéíóúüñ ¿Cómo estás?',
  },
  {
    id: 'arabic',
    label: 'Arabic',
    nativeLabel: 'العربية',
    dir: 'rtl',
    defaultFont: 'Aref Ruqaa',
    placeholder: 'اكتب أو الصق النص العربي هنا...',
    sampleText:
      'يجعل موقع تولز يونيفرس المهام الرقمية اليومية سهلة وسريعة للجميع.\n\n' +
      'اكتب أو الصق واجباتك أو ملاحظاتك هنا لتحويلها إلى صفحات بخط اليد على ورق دفتر مسطّر وأنيق.\n\n' +
      'اختر لون الحبر، حجم الصفحة، عدد الأسطر، ولون الخطوط والهامش الأحمر ثم قم بالتنزيل بصيغة PNG أو PDF.',
    probeText: 'خط اليد العربي جميل ١٢٣',
  },
];

export const HANDWRITING_FONTS: HandwritingFontMeta[] = [
  // English & Spanish (genuine handwritten, cursive, calligraphy & ballpoint scripts)
  {
    id: 'Caveat',
    label: 'Caveat (Flowing Cursive)',
    googleQuery: 'Caveat:wght@500;600;700',
    stack: '"Caveat", "Brush Script MT", cursive',
    sizeMultiplier: 0.84,
    weight: 500,
    baselineOffsetRatio: 0.22,
    languages: ['english', 'spanish'],
  },
  {
    id: 'Kalam',
    label: 'Kalam (Neat Pen / हस्तलेख कलम)',
    googleQuery: 'Kalam:wght@400;700',
    stack: '"Kalam", "Comic Sans MS", cursive',
    sizeMultiplier: 0.62,
    weight: 400,
    baselineOffsetRatio: 0.2,
    languages: ['english', 'spanish', 'hindi'],
  },
  {
    id: 'Dancing Script',
    label: 'Dancing Script (Stylish Cursive)',
    googleQuery: 'Dancing+Script:wght@500;700',
    stack: '"Dancing Script", "Brush Script MT", cursive',
    sizeMultiplier: 0.72,
    weight: 500,
    baselineOffsetRatio: 0.24,
    languages: ['english', 'spanish'],
  },
  {
    id: 'Great Vibes',
    label: 'Great Vibes (Elegant Calligraphy)',
    googleQuery: 'Great+Vibes',
    stack: '"Great Vibes", "Brush Script MT", cursive',
    sizeMultiplier: 0.78,
    weight: 400,
    baselineOffsetRatio: 0.26,
    languages: ['english', 'spanish'],
  },
  {
    id: 'Sacramento',
    label: 'Sacramento (Thin Loop Cursive)',
    googleQuery: 'Sacramento',
    stack: '"Sacramento", "Brush Script MT", cursive',
    sizeMultiplier: 0.76,
    weight: 400,
    baselineOffsetRatio: 0.24,
    languages: ['english', 'spanish'],
  },
  {
    id: 'Allura',
    label: 'Allura (Smooth Flowing Script)',
    googleQuery: 'Allura',
    stack: '"Allura", "Brush Script MT", cursive',
    sizeMultiplier: 0.78,
    weight: 400,
    baselineOffsetRatio: 0.24,
    languages: ['english', 'spanish'],
  },
  {
    id: 'Homemade Apple',
    label: 'Homemade Apple (Ballpoint Hand)',
    googleQuery: 'Homemade+Apple',
    stack: '"Homemade Apple", cursive',
    sizeMultiplier: 0.46,
    weight: 400,
    baselineOffsetRatio: 0.28,
    languages: ['english'],
  },
  {
    id: 'Reenie Beanie',
    label: 'Reenie Beanie (Fast Sketch Pen)',
    googleQuery: 'Reenie+Beanie',
    stack: '"Reenie Beanie", cursive',
    sizeMultiplier: 0.88,
    weight: 400,
    baselineOffsetRatio: 0.22,
    languages: ['english'],
  },
  {
    id: 'Shadows Into Light',
    label: 'Shadows Into Light (Airy Marker)',
    googleQuery: 'Shadows+Into+Light',
    stack: '"Shadows Into Light", cursive',
    sizeMultiplier: 0.68,
    weight: 400,
    baselineOffsetRatio: 0.2,
    languages: ['english'],
  },
  {
    id: 'Indie Flower',
    label: 'Indie Flower (Casual Notebook)',
    googleQuery: 'Indie+Flower',
    stack: '"Indie Flower", cursive',
    sizeMultiplier: 0.66,
    weight: 400,
    baselineOffsetRatio: 0.2,
    languages: ['english'],
  },
  {
    id: 'Marck Script',
    label: 'Marck Script (Pluma Inclinada)',
    googleQuery: 'Marck+Script',
    stack: '"Marck Script", cursive',
    sizeMultiplier: 0.68,
    weight: 400,
    baselineOffsetRatio: 0.22,
    languages: ['spanish'],
  },
  {
    id: 'Courgette',
    label: 'Courgette (Caligráfica Cálida)',
    googleQuery: 'Courgette',
    stack: '"Courgette", cursive',
    sizeMultiplier: 0.6,
    weight: 400,
    baselineOffsetRatio: 0.22,
    languages: ['spanish'],
  },
  {
    id: 'Yellowtail',
    label: 'Yellowtail (Pincel Retro)',
    googleQuery: 'Yellowtail',
    stack: '"Yellowtail", cursive',
    sizeMultiplier: 0.72,
    weight: 400,
    baselineOffsetRatio: 0.24,
    languages: ['spanish'],
  },

  // Hindi (Devanagari — genuinely handwritten, cursive, brush & marker fonts)
  {
    id: 'Amita',
    label: 'Amita (सुंदर घुमावदार)',
    googleQuery: 'Amita:wght@400;700',
    stack: '"Amita", "Kalam", cursive',
    sizeMultiplier: 0.58,
    weight: 400,
    baselineOffsetRatio: 0.24,
    languages: ['hindi'],
  },
  {
    id: 'Dekko',
    label: 'Dekko (कॉपी लिखावट)',
    googleQuery: 'Dekko',
    stack: '"Dekko", "Kalam", cursive',
    sizeMultiplier: 0.62,
    weight: 400,
    baselineOffsetRatio: 0.21,
    languages: ['hindi'],
  },
  {
    id: 'Tillana',
    label: 'Tillana (अभिव्यक्तिपूर्ण कलम)',
    googleQuery: 'Tillana:wght@400;600;700',
    stack: '"Tillana", "Kalam", cursive',
    sizeMultiplier: 0.62,
    weight: 400,
    baselineOffsetRatio: 0.23,
    languages: ['hindi'],
  },
  {
    id: 'Yatra One',
    label: 'Yatra One (ब्रश लिखावट)',
    googleQuery: 'Yatra+One',
    stack: '"Yatra One", "Kalam", cursive',
    sizeMultiplier: 0.58,
    weight: 400,
    baselineOffsetRatio: 0.23,
    languages: ['hindi'],
  },
  {
    id: 'Modak',
    label: 'Modak (मोटा मार्कर)',
    googleQuery: 'Modak',
    stack: '"Modak", "Kalam", cursive',
    sizeMultiplier: 0.6,
    weight: 400,
    baselineOffsetRatio: 0.22,
    languages: ['hindi'],
  },

  // Urdu & Arabic (RTL — Nastaliq, Ruqaa, reed pen, scribe & playful handwritten styles)
  {
    id: 'Noto Nastaliq Urdu',
    label: 'Noto Nastaliq Urdu (کلاسک نستعلیق)',
    googleQuery: 'Noto+Nastaliq+Urdu:wght@400;600;700',
    stack: '"Noto Nastaliq Urdu", "Gulzar", serif',
    sizeMultiplier: 0.5,
    weight: 400,
    baselineOffsetRatio: 0.28,
    languages: ['urdu'],
  },
  {
    id: 'Gulzar',
    label: 'Gulzar (گلزار نستعلیق)',
    googleQuery: 'Gulzar',
    stack: '"Gulzar", "Noto Nastaliq Urdu", serif',
    sizeMultiplier: 0.52,
    weight: 400,
    baselineOffsetRatio: 0.3,
    languages: ['urdu'],
  },
  {
    id: 'Aref Ruqaa',
    label: 'Aref Ruqaa (خط الرقعة)',
    googleQuery: 'Aref+Ruqaa:wght@400;700',
    stack: '"Aref Ruqaa", "Katibeh", serif',
    sizeMultiplier: 0.64,
    weight: 400,
    baselineOffsetRatio: 0.22,
    languages: ['urdu', 'arabic'],
  },
  {
    id: 'Katibeh',
    label: 'Katibeh (خط الكاتب)',
    googleQuery: 'Katibeh',
    stack: '"Katibeh", "Aref Ruqaa", cursive',
    sizeMultiplier: 0.68,
    weight: 400,
    baselineOffsetRatio: 0.24,
    languages: ['urdu', 'arabic'],
  },
  {
    id: 'Marhey',
    label: 'Marhey (خط يدوي مرح)',
    googleQuery: 'Marhey:wght@400;600;700',
    stack: '"Marhey", cursive',
    sizeMultiplier: 0.56,
    weight: 400,
    baselineOffsetRatio: 0.26,
    languages: ['urdu', 'arabic'],
  },
  {
    id: 'Alkalami',
    label: 'Alkalami (القلم / سرکنڈہ قلم)',
    googleQuery: 'Alkalami',
    stack: '"Alkalami", "Aref Ruqaa", serif',
    sizeMultiplier: 0.56,
    weight: 400,
    baselineOffsetRatio: 0.24,
    languages: ['urdu', 'arabic'],
  },
  {
    id: 'Qahiri',
    label: 'Qahiri (قاهري / فرشاة)',
    googleQuery: 'Qahiri',
    stack: '"Qahiri", "Aref Ruqaa", cursive',
    sizeMultiplier: 0.72,
    weight: 400,
    baselineOffsetRatio: 0.24,
    languages: ['arabic'],
  },
  {
    id: 'Lemonada',
    label: 'Lemonada (ليمونادة / خط يدوي)',
    googleQuery: 'Lemonada:wght@400;600',
    stack: '"Lemonada", cursive',
    sizeMultiplier: 0.52,
    weight: 400,
    baselineOffsetRatio: 0.26,
    languages: ['arabic'],
  },
  {
    id: 'Vibes',
    label: 'Vibes (خط زخرفي يدوي)',
    googleQuery: 'Vibes',
    stack: '"Vibes", "Aref Ruqaa", cursive',
    sizeMultiplier: 0.72,
    weight: 400,
    baselineOffsetRatio: 0.24,
    languages: ['arabic'],
  },
];

export function getLanguageMeta(id: HandwritingLanguageId): HandwritingLanguageMeta {
  return HANDWRITING_LANGUAGES.find((l) => l.id === id) || HANDWRITING_LANGUAGES[0];
}

export function getFontsForLanguage(language: HandwritingLanguageId): HandwritingFontMeta[] {
  return HANDWRITING_FONTS.filter((f) => f.languages.includes(language));
}

export function getFontMeta(fontId: HandwritingFontId, language?: HandwritingLanguageId): HandwritingFontMeta {
  const direct = HANDWRITING_FONTS.find((f) => f.id === fontId);
  if (direct && (!language || direct.languages.includes(language))) return direct;
  if (language) {
    const langFonts = getFontsForLanguage(language);
    if (langFonts.length > 0) return langFonts[0];
  }
  return direct || HANDWRITING_FONTS[0];
}

export function isDefaultSampleText(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  return HANDWRITING_LANGUAGES.some((l) => l.sampleText.trim() === trimmed);
}

/**
 * Loads the Google Fonts stylesheet for a set of handwriting fonts on demand
 * and triggers script-specific glyph loading via document.fonts.load().
 */
export async function ensureHandwritingFontsLoaded(
  fonts: HandwritingFontMeta[],
  activeFont: HandwritingFontMeta,
  probeText: string,
): Promise<void> {
  if (typeof document === 'undefined') return;

  const queries = [...new Set(fonts.map((f) => f.googleQuery))];
  if (queries.length > 0) {
    const url = `https://fonts.googleapis.com/css2?${queries.map((q) => `family=${q}`).join('&')}&display=swap`;
    if (!document.querySelector(`link[data-tu-hw-href="${url}"]`)) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = url;
      link.setAttribute('data-tu-hw-href', url);
      document.head.appendChild(link);

      await new Promise<void>((resolve) => {
        const timer = window.setTimeout(resolve, 3000);
        link.addEventListener('load', () => {
          window.clearTimeout(timer);
          resolve();
        }, { once: true });
        link.addEventListener('error', () => {
          window.clearTimeout(timer);
          resolve();
        }, { once: true });
      });
    }
  }

  if (document.fonts?.load) {
    const weight = activeFont.weight ?? 400;
    const sample = probeText.slice(0, 60) || 'Aa';
    await Promise.race([
      Promise.allSettled([
        document.fonts.load(`${weight} 32px "${activeFont.id}"`, sample),
        ...fonts.map((f) => document.fonts.load(`${f.weight ?? 400} 24px "${f.id}"`, sample)),
      ]),
      new Promise<void>((resolve) => window.setTimeout(resolve, 3000)),
    ]);
  }
}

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
  dir: 'ltr' | 'rtl';
  topHeaderY: number;
  bottomMargin: number;
  lineSpacing: number;
  leftMarginX: number;
  rightMarginX: number;
  drawLeftMargin: boolean;
  drawRightMargin: boolean;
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
  language: HandwritingLanguageId = 'english',
): PageGeometry {
  const lines = clampLineCount(numberOfLines);
  const langMeta = getLanguageMeta(language);
  const dir = langMeta.dir;
  const width = spec.widthPx;
  const height = spec.heightPx;
  const topHeaderY = Math.round(height * 0.095);
  const bottomMargin = Math.round(height * 0.045);
  const usableHeight = Math.max(120, height - topHeaderY - bottomMargin);
  const lineSpacing = usableHeight / lines;

  const drawLeftMargin = marginSides === 'two' || dir === 'ltr';
  const drawRightMargin = marginSides === 'two' || dir === 'rtl';

  const leftMarginX = drawLeftMargin ? Math.round(width * 0.135) : Math.round(width * 0.045);
  const rightMarginX = drawRightMargin ? Math.round(width * 0.865) : Math.round(width * 0.955);

  const textStartX = drawLeftMargin ? leftMarginX + 26 : Math.round(width * 0.045);
  const textEndX = drawRightMargin ? rightMarginX - 26 : Math.round(width * 0.955);
  const maxTextWidth = Math.max(120, textEndX - textStartX);

  const fontMeta = getFontMeta(fontFamily, language);
  const fontSize = Math.max(14, Math.min(64, Math.round(lineSpacing * fontMeta.sizeMultiplier)));

  return {
    width,
    height,
    dir,
    topHeaderY,
    bottomMargin,
    lineSpacing,
    leftMarginX,
    rightMarginX,
    drawLeftMargin,
    drawRightMargin,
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
 * Renders a single lined notebook page with realistic ink handwriting, native
 * LTR/RTL direction, and red single- or double-sided margin lines.
 */
export function renderHandwritingPageToCanvas(
  canvas: HTMLCanvasElement,
  pageLines: string[],
  options: HandwritingRenderOptions,
): PageGeometry {
  const spec = getPageSpec(options.pageSize);
  const count = clampLineCount(options.numberOfLines);
  const geom = computePageGeometry(spec, count, options.marginSides, options.fontFamily, options.language);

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

  // 3. Vertical red margin line(s) — one side (matches script direction) or two sides
  ctx.save();
  ctx.strokeStyle = MARGIN_RED_HEX;
  ctx.globalAlpha = 0.72;
  ctx.lineWidth = 1.9;

  if (geom.drawLeftMargin) {
    ctx.beginPath();
    ctx.moveTo(geom.leftMarginX - 5, 0);
    ctx.lineTo(geom.leftMarginX - 5, geom.height);
    ctx.moveTo(geom.leftMarginX, 0);
    ctx.lineTo(geom.leftMarginX, geom.height);
    ctx.stroke();
  }

  if (geom.drawRightMargin) {
    ctx.beginPath();
    ctx.moveTo(geom.rightMarginX, 0);
    ctx.lineTo(geom.rightMarginX, geom.height);
    ctx.moveTo(geom.rightMarginX + 5, 0);
    ctx.lineTo(geom.rightMarginX + 5, geom.height);
    ctx.stroke();
  }
  ctx.restore();

  // 4. Handwriting text rendered onto the ruled lines (preserving cursive shaping)
  const fontMeta = getFontMeta(options.fontFamily, options.language);
  const ink = INK_COLORS[options.inkColor].hex;
  const rng = makeRng(1337 + (options.pageIndex ?? 0) * 97 + count * 13);
  const isRtl = geom.dir === 'rtl';

  ctx.direction = geom.dir;
  ctx.font = `${fontMeta.weight ?? 400} ${geom.fontSize}px ${fontMeta.stack}`;
  ctx.fillStyle = ink;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = isRtl ? 'right' : 'left';

  const baselineOffset = Math.max(4, Math.round(geom.lineSpacing * (fontMeta.baselineOffsetRatio ?? 0.2)));

  for (let i = 0; i < Math.min(pageLines.length, count); i++) {
    const line = pageLines[i];
    if (!line) continue;

    const lineY = geom.topHeaderY + (i + 1) * geom.lineSpacing - baselineOffset;
    if (!options.naturalJitter) {
      ctx.globalAlpha = 0.94;
      ctx.fillText(line, isRtl ? geom.textEndX : geom.textStartX, lineY, geom.maxTextWidth);
      continue;
    }

    // Draw word-by-word so RTL Arabic/Urdu cursive ligatures stay intact inside each word.
    const words = line.split(' ');
    let cursorX = isRtl
      ? geom.textEndX + (rng() - 0.5) * 4
      : geom.textStartX + (rng() - 0.5) * 4;
    const rawSpaceW = ctx.measureText(' ').width;
    const spaceW = isRtl ? Math.max(rawSpaceW * 1.15, geom.fontSize * 0.32) : rawSpaceW;
    const maxTilt = isRtl ? 0.008 : 0.018;

    for (const word of words) {
      if (!word) {
        cursorX += isRtl ? -spaceW : spaceW;
        continue;
      }
      const wordW = ctx.measureText(word).width;
      const jitterY = (rng() - 0.5) * Math.min(isRtl ? 2.2 : 3.5, geom.lineSpacing * 0.07);
      const tilt = (rng() - 0.5) * maxTilt;
      const alpha = 0.89 + rng() * 0.11;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(cursorX, lineY + jitterY);
      ctx.rotate(tilt);
      ctx.fillText(word, 0, 0);
      ctx.restore();

      const step = wordW + spaceW * (isRtl ? 0.98 + rng() * 0.12 : 0.94 + rng() * 0.16);
      cursorX += isRtl ? -step : step;
    }
  }
  ctx.globalAlpha = 1;
  ctx.direction = 'ltr';

  return geom;
}
