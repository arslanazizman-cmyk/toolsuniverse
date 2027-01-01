import type { ToolItem } from '../data/toolsCatalog';

export interface ToolColorTheme {
  /** Dominant brand/format hex color for the card surface */
  bg: string;
  /** Slightly deeper hex shade for hover / bottom border depth */
  bgDark: string;
  /** Short format monogram displayed in the white logo tile (optional) */
  monogram?: string;
  /** Target format monogram for conversion pairs (optional, e.g., PDF -> DOC) */
  targetMonogram?: string;
  /** Accessible name describing the color source */
  brandLabel: string;
}

const PDF_RED: ToolColorTheme = {
  bg: '#C8161D',
  bgDark: '#9B0E14',
  monogram: 'PDF',
  brandLabel: 'PDF Red',
};

const WORD_BLUE: ToolColorTheme = {
  bg: '#185ABD',
  bgDark: '#103F85',
  monogram: 'DOC',
  brandLabel: 'Word Blue',
};

const EXCEL_GREEN: ToolColorTheme = {
  bg: '#107C41',
  bgDark: '#0A552C',
  monogram: 'XLS',
  brandLabel: 'Excel Green',
};

const PPT_ORANGE: ToolColorTheme = {
  bg: '#C2410C',
  bgDark: '#9A3412',
  monogram: 'PPT',
  brandLabel: 'PowerPoint Orange',
};

const JPG_AMBER: ToolColorTheme = {
  bg: '#C2410C',
  bgDark: '#9A3412',
  monogram: 'JPG',
  brandLabel: 'JPG Orange',
};

const PNG_BLUE: ToolColorTheme = {
  bg: '#0369A1',
  bgDark: '#075985',
  monogram: 'PNG',
  brandLabel: 'PNG Blue',
};

const WEBP_TEAL: ToolColorTheme = {
  bg: '#0F766E',
  bgDark: '#115E59',
  monogram: 'WEBP',
  brandLabel: 'WebP Teal',
};

const IMAGE_PURPLE: ToolColorTheme = {
  bg: '#6D28D9',
  bgDark: '#5B21B6',
  brandLabel: 'Image Purple',
};

const CSV_GREEN: ToolColorTheme = {
  bg: '#15803D',
  bgDark: '#166534',
  monogram: 'CSV',
  brandLabel: 'CSV Green',
};

const HTML_ORANGE: ToolColorTheme = {
  bg: '#C2410C',
  bgDark: '#9A3412',
  monogram: 'HTML',
  brandLabel: 'HTML5 Orange',
};

const CSS_BLUE: ToolColorTheme = {
  bg: '#264DE4',
  bgDark: '#1B38A8',
  monogram: 'CSS',
  brandLabel: 'CSS3 Blue',
};

const JS_GOLD: ToolColorTheme = {
  bg: '#A16207',
  bgDark: '#854D0E',
  monogram: 'JS',
  brandLabel: 'JavaScript Gold',
};

const JSON_SLATE: ToolColorTheme = {
  bg: '#1E293B',
  bgDark: '#0F172A',
  monogram: 'JSON',
  brandLabel: 'JSON Slate',
};

const TXT_SLATE: ToolColorTheme = {
  bg: '#334155',
  bgDark: '#1E293B',
  monogram: 'TXT',
  brandLabel: 'Text Slate',
};

const RTF_INDIGO: ToolColorTheme = {
  bg: '#4338CA',
  bgDark: '#3730A3',
  monogram: 'RTF',
  brandLabel: 'RTF Indigo',
};

const SLUG_THEMES: Record<string, ToolColorTheme> = {
  // PDF Tools — dominant source format is PDF (Red), except image/doc -> PDF which take their source logo color
  'pdf-to-word': { ...PDF_RED, targetMonogram: 'DOC' },
  'word-to-pdf': { ...WORD_BLUE, targetMonogram: 'PDF' },
  'pdf-to-excel': { ...PDF_RED, targetMonogram: 'XLS' },
  'excel-to-pdf': { ...EXCEL_GREEN, targetMonogram: 'PDF' },
  'pdf-to-jpg': { ...PDF_RED, targetMonogram: 'JPG' },
  'jpg-to-pdf': { ...JPG_AMBER, targetMonogram: 'PDF' },
  'pdf-to-png': { ...PDF_RED, targetMonogram: 'PNG' },
  'pdf-to-powerpoint': { ...PDF_RED, targetMonogram: 'PPT' },
  'merge-pdf': PDF_RED,
  'split-pdf': PDF_RED,
  'compress-pdf': PDF_RED,
  'rotate-pdf': PDF_RED,
  'unlock-pdf': PDF_RED,
  'protect-pdf': PDF_RED,
  'remove-pdf-pages': PDF_RED,
  'organize-pdf': PDF_RED,
  'add-watermark': PDF_RED,
  'watermark-add-in-pdf': { ...PDF_RED, targetMonogram: 'WM' },
  'sign-pdf': PDF_RED,
  'extract-pdf-text': PDF_RED,

  // Image Tools
  'image-compressor': IMAGE_PURPLE,
  'image-resizer': { bg: '#7C3AED', bgDark: '#5B21B6', brandLabel: 'Violet' },
  'image-cropper': { bg: '#6D28D9', bgDark: '#4C1D95', brandLabel: 'Deep Purple' },
  'jpg-to-png': { ...JPG_AMBER, targetMonogram: 'PNG' },
  'png-to-jpg': { ...PNG_BLUE, targetMonogram: 'JPG' },
  'webp-to-jpg': { ...WEBP_TEAL, targetMonogram: 'JPG' },
  'jpg-to-webp': { ...JPG_AMBER, targetMonogram: 'WEBP' },
  'image-to-pdf': { ...IMAGE_PURPLE, monogram: 'IMG', targetMonogram: 'PDF' },
  'background-remover': { bg: '#BE185D', bgDark: '#9D174D', brandLabel: 'Magenta' },
  'image-rotator': { bg: '#0369A1', bgDark: '#075985', brandLabel: 'Azure Blue' },
  'image-flipper': { bg: '#0E7490', bgDark: '#155E75', brandLabel: 'Cyan' },
  'image-enlarger': { bg: '#4338CA', bgDark: '#3730A3', brandLabel: 'Indigo' },
  'image-converter': IMAGE_PURPLE,
  'passport-photo-maker': { bg: '#0F766E', bgDark: '#115E59', brandLabel: 'Passport Teal' },
  'grayscale-converter': { bg: '#475569', bgDark: '#334155', brandLabel: 'Monochrome Slate' },
  'text-to-image': { bg: '#BE123C', bgDark: '#881337', monogram: 'TXT', targetMonogram: 'IMG', brandLabel: 'Text to Image Crimson' },

  // Document Tools
  'word-to-txt': { ...WORD_BLUE, targetMonogram: 'TXT' },
  'txt-to-pdf': { ...TXT_SLATE, targetMonogram: 'PDF' },
  'powerpoint-to-pdf': { ...PPT_ORANGE, targetMonogram: 'PDF' },
  'csv-to-excel': { ...CSV_GREEN, targetMonogram: 'XLS' },
  'excel-to-csv': { ...EXCEL_GREEN, targetMonogram: 'CSV' },
  'html-to-pdf': { ...HTML_ORANGE, targetMonogram: 'PDF' },
  'rtf-to-pdf': { ...RTF_INDIGO, targetMonogram: 'PDF' },

  // Text Tools
  'word-counter': { bg: '#1D4ED8', bgDark: '#1E40AF', brandLabel: 'Blue' },
  'character-counter': { bg: '#0369A1', bgDark: '#075985', brandLabel: 'Sky Blue' },
  'sentence-counter': { bg: '#4338CA', bgDark: '#3730A3', brandLabel: 'Indigo' },
  'paragraph-counter': { bg: '#334155', bgDark: '#1E293B', brandLabel: 'Slate' },
  'case-converter': { bg: '#6D28D9', bgDark: '#5B21B6', brandLabel: 'Purple' },
  'remove-extra-spaces': { bg: '#0F766E', bgDark: '#115E59', brandLabel: 'Teal' },
  'reverse-text': { bg: '#0E7490', bgDark: '#155E75', brandLabel: 'Cyan' },
  'text-sorter': { bg: '#1D4ED8', bgDark: '#1E3A8A', brandLabel: 'Cobalt' },
  'duplicate-line-remover': { bg: '#B45309', bgDark: '#92400E', brandLabel: 'Amber' },
  'text-to-speech': { bg: '#047857', bgDark: '#065F46', brandLabel: 'Emerald' },
  'speech-to-text': { bg: '#0F766E', bgDark: '#115E59', brandLabel: 'Teal' },
  'lorem-ipsum-generator': { bg: '#475569', bgDark: '#334155', brandLabel: 'Editorial Slate' },
  'text-diff-checker': { bg: '#BE123C', bgDark: '#9F1239', brandLabel: 'Diff Crimson' },
  'grammar-checker': { bg: '#15803D', bgDark: '#166534', brandLabel: 'Grammar Green' },
  'plagiarism-checker': { bg: '#9F1239', bgDark: '#881337', brandLabel: 'Audit Crimson' },
  'plagiarism-remover': { bg: '#0F766E', bgDark: '#115E59', monogram: 'CHK', targetMonogram: 'NEW', brandLabel: 'Originality Teal' },
  'text-to-pdf': { ...TXT_SLATE, targetMonogram: 'PDF' },
  'text-to-handwriting': { bg: '#1D4ED8', bgDark: '#1E3A8A', monogram: 'TXT', targetMonogram: 'PEN', brandLabel: 'Ink Blue' },

  // Calculators
  'age-calculator': { bg: '#6D28D9', bgDark: '#5B21B6', brandLabel: 'Violet' },
  'bmi-calculator': { bg: '#BE123C', bgDark: '#9F1239', brandLabel: 'Health Rose' },
  'percentage-calculator': { bg: '#0F766E', bgDark: '#115E59', brandLabel: 'Finance Teal' },
  'scientific-calculator': { bg: '#1E293B', bgDark: '#0F172A', brandLabel: 'Graphite' },
  'date-calculator': { bg: '#4338CA', bgDark: '#3730A3', brandLabel: 'Calendar Indigo' },
  'time-calculator': { bg: '#0369A1', bgDark: '#075985', brandLabel: 'Time Blue' },
  'discount-calculator': { bg: '#C8161D', bgDark: '#9B0E14', brandLabel: 'Sale Red' },
  'gst-calculator': { bg: '#047857', bgDark: '#065F46', brandLabel: 'Tax Green' },
  'loan-calculator': { bg: '#107C41', bgDark: '#0A552C', brandLabel: 'Banking Green' },
  'interest-calculator': { bg: '#15803D', bgDark: '#166534', brandLabel: 'Growth Green' },
  'salary-calculator': { bg: '#0F766E', bgDark: '#115E59', brandLabel: 'Payroll Teal' },
  'currency-converter': { bg: '#A16207', bgDark: '#854D0E', brandLabel: 'Currency Gold' },
  'unit-converter': { bg: '#1D4ED8', bgDark: '#1E40AF', brandLabel: 'Measurement Blue' },
  'gpa-calculator': { bg: '#185ABD', bgDark: '#103F85', brandLabel: 'Academic Blue' },
  'cgpa-calculator': { bg: '#3730A3', bgDark: '#312E81', brandLabel: 'Royal Indigo' },

  // Developer Tools
  'json-formatter': JSON_SLATE,
  'json-validator': JSON_SLATE,
  'html-formatter': HTML_ORANGE,
  'css-formatter': CSS_BLUE,
  'javascript-formatter': JS_GOLD,
  'base64-encoder': { bg: '#1D4ED8', bgDark: '#1E40AF', monogram: 'B64', brandLabel: 'Encoder Blue' },
  'base64-decoder': { bg: '#0369A1', bgDark: '#075985', monogram: 'B64', brandLabel: 'Decoder Blue' },
  'url-encoder': { bg: '#0E7490', bgDark: '#155E75', monogram: 'URL', brandLabel: 'Web Cyan' },
  'url-decoder': { bg: '#0F766E', bgDark: '#115E59', monogram: 'URL', brandLabel: 'Web Teal' },
  'qr-code-generator': { bg: '#18181B', bgDark: '#09090B', monogram: 'QR', brandLabel: 'QR Black' },
  'password-generator': { bg: '#047857', bgDark: '#065F46', brandLabel: 'Security Green' },
  'uuid-generator': { bg: '#4338CA', bgDark: '#3730A3', monogram: 'ID', brandLabel: 'UUID Indigo' },
  'hash-generator': { bg: '#334155', bgDark: '#1E293B', monogram: 'SHA', brandLabel: 'Hash Slate' },
  'color-picker': { bg: '#BE185D', bgDark: '#9D174D', brandLabel: 'Palette Magenta' },
  'markdown-editor': { bg: '#1F2937', bgDark: '#111827', monogram: 'MD', brandLabel: 'Markdown Charcoal' },
};

export function getToolColorTheme(tool: Pick<ToolItem, 'slug' | 'category'>): ToolColorTheme {
  const matched = SLUG_THEMES[tool.slug];
  if (matched) return matched;
  if (tool.category === 'pdf-tools') return PDF_RED;
  if (tool.category === 'image-tools') return IMAGE_PURPLE;
  if (tool.category === 'document-tools') return WORD_BLUE;
  if (tool.category === 'text-tools') return TXT_SLATE;
  if (tool.category === 'calculators') return { bg: '#0F766E', bgDark: '#115E59', brandLabel: 'Teal' };
  return JSON_SLATE;
}
