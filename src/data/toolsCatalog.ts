export type ToolCategoryId =
  | 'pdf-tools'
  | 'image-tools'
  | 'document-tools'
  | 'text-tools'
  | 'calculators'
  | 'developer-tools';

export type ToolEngine = 'pdf' | 'image' | 'document' | 'text' | 'calculator' | 'developer';

export interface ToolItem {
  slug: string;
  name: string;
  shortDescription: string;
  category: ToolCategoryId;
  /** Some tools (e.g., Word to PDF) appear in both PDF Tools and Document Tools. */
  secondaryCategories?: ToolCategoryId[];
  engine: ToolEngine;
  icon: string;
  popular?: boolean;
  popularDescription?: string;
  keywords: string[];
  accepts?: string;
  steps: string[];
}

export interface ToolCategory {
  id: ToolCategoryId;
  name: string;
  shortName: string;
  description: string;
  icon: string;
}

export const CATEGORIES: ToolCategory[] = [
  {
    id: 'pdf-tools',
    name: 'PDF Tools',
    shortName: 'PDF Tools',
    description: 'Free online PDF tools to convert PDF to Word, merge, split, compress, rotate, unlock, protect, watermark, and sign PDF files.',
    icon: 'FileText',
  },
  {
    id: 'image-tools',
    name: 'Image Tools',
    shortName: 'Image Tools',
    description: 'Online image compressor, resizer, cropper, JPG to PNG and WebP converter, background remover, and passport photo maker.',
    icon: 'Image',
  },
  {
    id: 'document-tools',
    name: 'Document Tools',
    shortName: 'Document Tools',
    description: 'Convert and edit Word, Excel, PowerPoint, CSV, TXT, HTML, and RTF documents directly in your browser.',
    icon: 'Files',
  },
  {
    id: 'text-tools',
    name: 'Text Tools',
    shortName: 'Text Tools',
    description: 'Free word counter, character counter, case converter, duplicate line remover, text diff checker, grammar checker, and speech tools.',
    icon: 'Type',
  },
  {
    id: 'calculators',
    name: 'Calculators',
    shortName: 'Calculators',
    description: 'Fast online calculators for percentage, BMI, age, loan EMI, GST, salary, discount, currency, units, and GPA.',
    icon: 'Calculator',
  },
  {
    id: 'developer-tools',
    name: 'Developer Tools',
    shortName: 'Developer Tools',
    description: 'Format JSON, HTML, CSS, and JavaScript, encode Base64 or URLs, generate QR codes, UUIDs, passwords, hashes, and Markdown.',
    icon: 'Code2',
  },
];

export const TOOLS: ToolItem[] = [
  // ===================== 1. PDF TOOLS (18) =====================
  {
    slug: 'pdf-to-word',
    name: 'PDF to Word',
    shortDescription: 'Convert PDF documents into editable Word (.docx) files.',
    popular: true,
    popularDescription: 'Free online PDF to Word converter. Edit extracted text in your browser and download a clean .docx file.',
    category: 'pdf-tools',
    secondaryCategories: ['document-tools'],
    engine: 'pdf',
    icon: 'FileType2',
    keywords: ['pdf', 'word', 'docx', 'convert', 'editable', 'document'],
    accepts: '.pdf',
    steps: [
      'Upload the PDF file you want to convert.',
      'Review the extracted page text and layout structure.',
      'Click Convert to Word to generate an editable .docx file.',
      'Download your converted Word document.',
    ],
  },
  {
    slug: 'word-to-pdf',
    name: 'Word to PDF',
    shortDescription: 'Convert Word (.docx) documents into clean PDF files.',
    popular: true,
    popularDescription: 'Convert Word documents into professional PDF files.',
    category: 'pdf-tools',
    secondaryCategories: ['document-tools'],
    engine: 'document',
    icon: 'FileOutput',
    keywords: ['word', 'docx', 'pdf', 'convert', 'document'],
    accepts: '.docx',
    steps: [
      'Upload your .docx Word document.',
      'Select page size and margin preferences.',
      'Click Convert to PDF to render your pages.',
      'Download the finished PDF file.',
    ],
  },
  {
    slug: 'pdf-to-excel',
    name: 'PDF to Excel',
    shortDescription: 'Extract tabular text from PDFs into Excel (.xlsx) spreadsheets.',
    category: 'pdf-tools',
    secondaryCategories: ['document-tools'],
    engine: 'pdf',
    icon: 'FileSpreadsheet',
    keywords: ['pdf', 'excel', 'xlsx', 'spreadsheet', 'table', 'extract'],
    accepts: '.pdf',
    steps: [
      'Upload your PDF containing structured lines or tables.',
      'Click Convert to Excel to detect columns and rows.',
      'Download the generated .xlsx spreadsheet.',
    ],
  },
  {
    slug: 'excel-to-pdf',
    name: 'Excel to PDF',
    shortDescription: 'Turn Excel (.xlsx, .xls, .csv) sheets into printable PDF tables.',
    category: 'pdf-tools',
    secondaryCategories: ['document-tools'],
    engine: 'document',
    icon: 'Sheet',
    keywords: ['excel', 'xlsx', 'csv', 'pdf', 'table', 'convert'],
    accepts: '.xlsx,.xls,.csv',
    steps: [
      'Upload an Excel or CSV spreadsheet.',
      'Choose orientation (Landscape or Portrait).',
      'Generate and download your formatted PDF.',
    ],
  },
  {
    slug: 'pdf-to-jpg',
    name: 'PDF to JPG',
    shortDescription: 'Render every PDF page into high-resolution JPG images.',
    category: 'pdf-tools',
    engine: 'pdf',
    icon: 'FileImage',
    keywords: ['pdf', 'jpg', 'jpeg', 'image', 'render', 'convert'],
    accepts: '.pdf',
    steps: [
      'Upload the PDF document to convert.',
      'Choose image resolution scale and JPG quality.',
      'Download individual page images or all pages as a ZIP.',
    ],
  },
  {
    slug: 'jpg-to-pdf',
    name: 'JPG to PDF',
    shortDescription: 'Combine one or more JPG images into a single PDF document.',
    category: 'pdf-tools',
    engine: 'pdf',
    icon: 'Images',
    keywords: ['jpg', 'jpeg', 'image', 'pdf', 'combine', 'convert'],
    accepts: '.jpg,.jpeg,.png,.webp',
    steps: [
      'Select or drop one or multiple JPG images.',
      'Pick page size, orientation, and margin.',
      'Download your combined PDF file.',
    ],
  },
  {
    slug: 'pdf-to-png',
    name: 'PDF to PNG',
    shortDescription: 'Export PDF pages as crisp lossless PNG images.',
    category: 'pdf-tools',
    engine: 'pdf',
    icon: 'ImageDown',
    keywords: ['pdf', 'png', 'image', 'lossless', 'convert'],
    accepts: '.pdf',
    steps: [
      'Upload your PDF document.',
      'Choose output resolution scale.',
      'Download each PNG or grab all pages in one ZIP archive.',
    ],
  },
  {
    slug: 'merge-pdf',
    name: 'Merge PDF',
    shortDescription: 'Combine multiple PDF files in your preferred order into one.',
    category: 'pdf-tools',
    engine: 'pdf',
    icon: 'Merge',
    keywords: ['merge', 'combine', 'join', 'pdf'],
    accepts: '.pdf',
    steps: [
      'Upload two or more PDF files.',
      'Reorder files using the up and down controls.',
      'Click Merge PDFs and download the single combined file.',
    ],
  },
  {
    slug: 'split-pdf',
    name: 'Split PDF',
    shortDescription: 'Split a PDF by page ranges or extract every page separately.',
    category: 'pdf-tools',
    engine: 'pdf',
    icon: 'Split',
    keywords: ['split', 'extract', 'pages', 'range', 'pdf'],
    accepts: '.pdf',
    steps: [
      'Upload the PDF file you want to split.',
      'Choose custom page range (e.g., 1-3, 5) or split every page.',
      'Download the resulting PDF or ZIP archive.',
    ],
  },
  {
    slug: 'compress-pdf',
    name: 'Compress PDF',
    shortDescription: 'Reduce PDF file size using balanced raster compression levels.',
    category: 'pdf-tools',
    engine: 'pdf',
    icon: 'Minimize2',
    keywords: ['compress', 'shrink', 'reduce', 'size', 'optimize', 'pdf'],
    accepts: '.pdf',
    steps: [
      'Upload the PDF you want to shrink.',
      'Select compression level (Low, Medium, or Strong).',
      'Compare original and compressed size, then download.',
    ],
  },
  {
    slug: 'rotate-pdf',
    name: 'Rotate PDF',
    shortDescription: 'Rotate all pages or individual pages by 90°, 180°, or 270°.',
    category: 'pdf-tools',
    engine: 'pdf',
    icon: 'RotateCw',
    keywords: ['rotate', 'turn', 'orientation', 'pdf'],
    accepts: '.pdf',
    steps: [
      'Upload your PDF file to preview every page.',
      'Rotate individual pages or all pages at once.',
      'Download your corrected PDF document.',
    ],
  },
  {
    slug: 'unlock-pdf',
    name: 'Unlock PDF',
    shortDescription: 'Remove password protection from PDFs you are authorized to open.',
    category: 'pdf-tools',
    engine: 'pdf',
    icon: 'Unlock',
    keywords: ['unlock', 'decrypt', 'password', 'remove', 'pdf'],
    accepts: '.pdf',
    steps: [
      'Upload your password-protected PDF file.',
      'Enter the valid document password to decrypt.',
      'Download an unlocked copy with no password prompt.',
    ],
  },
  {
    slug: 'protect-pdf',
    name: 'Protect PDF',
    shortDescription: 'Encrypt a PDF with a password using standard 128-bit RC4 security.',
    category: 'pdf-tools',
    engine: 'pdf',
    icon: 'Lock',
    keywords: ['protect', 'encrypt', 'lock', 'password', 'security', 'pdf'],
    accepts: '.pdf',
    steps: [
      'Upload the PDF document you want to secure.',
      'Enter and confirm your open password.',
      'Download the encrypted PDF file.',
    ],
  },
  {
    slug: 'remove-pdf-pages',
    name: 'Remove PDF Pages',
    shortDescription: 'Delete unwanted pages visually or by entering page numbers.',
    category: 'pdf-tools',
    engine: 'pdf',
    icon: 'Trash2',
    keywords: ['remove', 'delete', 'pages', 'pdf'],
    accepts: '.pdf',
    steps: [
      'Upload your PDF to view thumbnails of all pages.',
      'Click the pages you want to remove (or enter page numbers).',
      'Download the trimmed PDF file.',
    ],
  },
  {
    slug: 'organize-pdf',
    name: 'Organize PDF',
    shortDescription: 'Reorder, rotate, duplicate, or remove pages inside a PDF.',
    category: 'pdf-tools',
    engine: 'pdf',
    icon: 'LayoutGrid',
    keywords: ['organize', 'reorder', 'arrange', 'sort', 'pages', 'pdf'],
    accepts: '.pdf',
    steps: [
      'Upload your PDF document to load page thumbnails.',
      'Move pages left/right, rotate, duplicate, or delete pages.',
      'Save and download your reorganized PDF.',
    ],
  },
  {
    slug: 'add-watermark',
    name: 'Add Watermark',
    shortDescription: 'Stamp custom diagonal or centered text watermarks onto PDF pages.',
    category: 'pdf-tools',
    engine: 'pdf',
    icon: 'Stamp',
    keywords: ['watermark', 'stamp', 'text', 'confidential', 'pdf'],
    accepts: '.pdf',
    steps: [
      'Upload your PDF document.',
      'Customize watermark text, color, opacity, font size, and angle.',
      'Generate and download the watermarked PDF.',
    ],
  },
  {
    slug: 'sign-pdf',
    name: 'Sign PDF',
    shortDescription: 'Draw, type, or upload a signature and place it onto any PDF page.',
    category: 'pdf-tools',
    engine: 'pdf',
    icon: 'PenTool',
    keywords: ['sign', 'signature', 'esign', 'pdf'],
    accepts: '.pdf',
    steps: [
      'Upload the PDF document that needs a signature.',
      'Draw your signature, type it, or upload a signature image.',
      'Select page, corner/position, and size, then download.',
    ],
  },
  {
    slug: 'extract-pdf-text',
    name: 'Extract PDF Text',
    shortDescription: 'Extract clean selectable text page-by-page from any PDF file.',
    category: 'pdf-tools',
    engine: 'pdf',
    icon: 'FileSearch',
    keywords: ['extract', 'text', 'copy', 'read', 'pdf'],
    accepts: '.pdf',
    steps: [
      'Upload your PDF file.',
      'View the extracted text organized by page.',
      'Copy to clipboard or download as a .txt file.',
    ],
  },

  // ===================== 2. IMAGE TOOLS (15) =====================
  {
    slug: 'image-compressor',
    name: 'Image Compressor',
    shortDescription: 'Reduce image file size while preserving visual clarity.',
    popular: true,
    popularDescription: 'Reduce image file size while maintaining image quality.',
    category: 'image-tools',
    engine: 'image',
    icon: 'Minimize',
    keywords: ['image', 'compress', 'reduce', 'optimize', 'size', 'jpg', 'webp'],
    accepts: 'image/*',
    steps: [
      'Upload a JPG, PNG, or WebP image.',
      'Adjust quality and optional max width.',
      'Compare original vs. compressed size and download.',
    ],
  },
  {
    slug: 'image-resizer',
    name: 'Image Resizer',
    shortDescription: 'Resize images to exact pixel dimensions with optional aspect lock.',
    category: 'image-tools',
    engine: 'image',
    icon: 'Maximize2',
    keywords: ['image', 'resize', 'dimensions', 'width', 'height', 'scale'],
    accepts: 'image/*',
    steps: [
      'Upload your image file.',
      'Enter target width and height (or select a preset).',
      'Download the resized image.',
    ],
  },
  {
    slug: 'image-cropper',
    name: 'Image Cropper',
    shortDescription: 'Crop images precisely with freeform or locked aspect ratios.',
    category: 'image-tools',
    engine: 'image',
    icon: 'Crop',
    keywords: ['image', 'crop', 'trim', 'cut', 'aspect ratio'],
    accepts: 'image/*',
    steps: [
      'Upload the image you want to crop.',
      'Adjust the crop box percentages or pick an aspect preset.',
      'Download the cropped image.',
    ],
  },
  {
    slug: 'jpg-to-png',
    name: 'JPG to PNG',
    shortDescription: 'Convert JPG photographs into lossless PNG format.',
    popular: true,
    popularDescription: 'Convert JPG images into PNG format.',
    category: 'image-tools',
    engine: 'image',
    icon: 'ArrowRightLeft',
    keywords: ['jpg', 'jpeg', 'png', 'convert', 'image'],
    accepts: '.jpg,.jpeg,image/jpeg',
    steps: [
      'Upload a JPG/JPEG image.',
      'Click Convert to PNG.',
      'Download your lossless PNG file.',
    ],
  },
  {
    slug: 'png-to-jpg',
    name: 'PNG to JPG',
    shortDescription: 'Convert PNG images into compact JPG files with background fill.',
    category: 'image-tools',
    engine: 'image',
    icon: 'RefreshCw',
    keywords: ['png', 'jpg', 'jpeg', 'convert', 'image'],
    accepts: '.png,image/png',
    steps: [
      'Upload a PNG image.',
      'Choose background fill color for transparent areas and quality.',
      'Download the converted JPG file.',
    ],
  },
  {
    slug: 'webp-to-jpg',
    name: 'WebP to JPG',
    shortDescription: 'Convert WebP images into widely compatible JPG format.',
    category: 'image-tools',
    engine: 'image',
    icon: 'ImagePlus',
    keywords: ['webp', 'jpg', 'jpeg', 'convert', 'image'],
    accepts: '.webp,image/webp',
    steps: [
      'Upload a WebP image.',
      'Set output JPG quality.',
      'Download the converted JPG file.',
    ],
  },
  {
    slug: 'jpg-to-webp',
    name: 'JPG to WebP',
    shortDescription: 'Convert JPG images into modern, lightweight WebP format.',
    category: 'image-tools',
    engine: 'image',
    icon: 'Zap',
    keywords: ['jpg', 'jpeg', 'webp', 'convert', 'web', 'image'],
    accepts: '.jpg,.jpeg,image/jpeg',
    steps: [
      'Upload a JPG image.',
      'Adjust compression quality.',
      'Download your lightweight WebP image.',
    ],
  },
  {
    slug: 'image-to-pdf',
    name: 'Image to PDF',
    shortDescription: 'Convert multiple PNG, JPG, or WebP images into one PDF file.',
    category: 'image-tools',
    engine: 'pdf',
    icon: 'FileImage',
    keywords: ['image', 'png', 'jpg', 'webp', 'pdf', 'convert'],
    accepts: 'image/*',
    steps: [
      'Upload one or more image files.',
      'Choose page format, orientation, and spacing.',
      'Download the generated PDF.',
    ],
  },
  {
    slug: 'background-remover',
    name: 'Background Remover',
    shortDescription: 'Remove solid or studio backgrounds into transparent PNGs locally.',
    category: 'image-tools',
    engine: 'image',
    icon: 'Eraser',
    keywords: ['background', 'remove', 'transparent', 'png', 'cutout', 'image'],
    accepts: 'image/*',
    steps: [
      'Upload an image with a uniform or light background.',
      'Click the background area on the canvas or adjust tolerance.',
      'Download the transparent PNG cutout.',
    ],
  },
  {
    slug: 'image-rotator',
    name: 'Image Rotator',
    shortDescription: 'Rotate images by 90°, 180°, 270°, or any custom angle.',
    category: 'image-tools',
    engine: 'image',
    icon: 'RotateCw',
    keywords: ['image', 'rotate', 'angle', 'turn'],
    accepts: 'image/*',
    steps: [
      'Upload your image.',
      'Choose a quick rotation or drag the fine-angle slider.',
      'Download the rotated image.',
    ],
  },
  {
    slug: 'image-flipper',
    name: 'Image Flipper',
    shortDescription: 'Mirror images horizontally or flip vertically in one click.',
    category: 'image-tools',
    engine: 'image',
    icon: 'FlipHorizontal',
    keywords: ['image', 'flip', 'mirror', 'horizontal', 'vertical'],
    accepts: 'image/*',
    steps: [
      'Upload your image.',
      'Toggle horizontal or vertical flip.',
      'Download the flipped image.',
    ],
  },
  {
    slug: 'image-enlarger',
    name: 'Image Enlarger',
    shortDescription: 'Upscale images by 1.5×, 2×, 3×, or 4× with bicubic smoothing.',
    category: 'image-tools',
    engine: 'image',
    icon: 'ZoomIn',
    keywords: ['image', 'enlarge', 'upscale', 'bigger', 'resolution'],
    accepts: 'image/*',
    steps: [
      'Upload the image to enlarge.',
      'Choose your scale multiplier (1.5× to 4×) and optional sharpening.',
      'Download the enlarged image.',
    ],
  },
  {
    slug: 'image-converter',
    name: 'Image Converter',
    shortDescription: 'Convert between PNG, JPG, and WebP with quality control.',
    category: 'image-tools',
    engine: 'image',
    icon: 'Repeat',
    keywords: ['image', 'convert', 'format', 'png', 'jpg', 'webp'],
    accepts: 'image/*',
    steps: [
      'Upload any browser-supported image.',
      'Choose target format (PNG, JPG, or WebP) and quality.',
      'Download the converted file.',
    ],
  },
  {
    slug: 'passport-photo-maker',
    name: 'Passport Photo Maker',
    shortDescription: 'Format passport photos for US, UK, EU, and custom sizes plus 4×6" sheets.',
    category: 'image-tools',
    engine: 'image',
    icon: 'UserSquare2',
    keywords: ['passport', 'id', 'visa', 'photo', 'print', 'sheet'],
    accepts: 'image/*',
    steps: [
      'Upload a front-facing portrait photo.',
      'Select country standard, background color, and zoom/position.',
      'Download a single passport photo or a printable 4×6" sheet.',
    ],
  },
  {
    slug: 'grayscale-converter',
    name: 'Grayscale Converter',
    shortDescription: 'Convert color images into crisp black-and-white tones.',
    category: 'image-tools',
    engine: 'image',
    icon: 'Contrast',
    keywords: ['grayscale', 'black and white', 'monochrome', 'filter', 'image'],
    accepts: 'image/*',
    steps: [
      'Upload your color image.',
      'Adjust grayscale intensity and contrast.',
      'Download the black-and-white image.',
    ],
  },
  {
    slug: 'text-to-image',
    name: 'Text to Image',
    shortDescription: 'Create styled PNG, JPG, or WebP graphics and quote cards from text.',
    category: 'image-tools',
    engine: 'image',
    icon: 'ImagePlus',
    keywords: ['text', 'image', 'quote', 'poster', 'banner', 'card', 'png', 'jpg', 'convert', 'generator'],
    steps: [
      'Type your headline, quote, or message and optional subtitle.',
      'Pick a style preset, canvas size, font, alignment, and colors or upload a background photo.',
      'Preview the live graphic instantly in your browser.',
      'Choose PNG, JPG, or WebP and download or copy your image.',
    ],
  },

  // ===================== 3. DOCUMENT TOOLS (12 — 4 shared with PDF) =====================
  {
    slug: 'word-to-txt',
    name: 'Word to TXT',
    shortDescription: 'Extract plain readable text from Word (.docx) files.',
    category: 'document-tools',
    engine: 'document',
    icon: 'FileText',
    keywords: ['word', 'docx', 'txt', 'text', 'extract'],
    accepts: '.docx',
    steps: [
      'Upload a .docx Word file.',
      'Review the extracted plain text preview.',
      'Copy to clipboard or download as .txt.',
    ],
  },
  {
    slug: 'txt-to-pdf',
    name: 'TXT to PDF',
    shortDescription: 'Turn plain text notes or .txt files into formatted PDF pages.',
    category: 'document-tools',
    engine: 'document',
    icon: 'FilePlus2',
    keywords: ['txt', 'text', 'pdf', 'convert', 'document'],
    accepts: '.txt,.md,.log',
    steps: [
      'Upload a .txt file or paste text directly.',
      'Set font size and page format.',
      'Generate and download your PDF.',
    ],
  },
  {
    slug: 'powerpoint-to-pdf',
    name: 'PowerPoint to PDF',
    shortDescription: 'Convert PowerPoint (.pptx) slide text and layout into a PDF deck.',
    category: 'document-tools',
    engine: 'document',
    icon: 'Presentation',
    keywords: ['powerpoint', 'pptx', 'slides', 'pdf', 'convert'],
    accepts: '.pptx',
    steps: [
      'Upload your .pptx presentation file.',
      'Slides are parsed cleanly in widescreen 16:9 layout.',
      'Download the exported PDF presentation.',
    ],
  },
  {
    slug: 'pdf-to-powerpoint',
    name: 'PDF to PowerPoint',
    shortDescription: 'Convert PDF pages into an editable PowerPoint (.pptx) slide deck.',
    category: 'document-tools',
    engine: 'pdf',
    icon: 'MonitorPlay',
    keywords: ['pdf', 'powerpoint', 'pptx', 'slides', 'convert'],
    accepts: '.pdf',
    steps: [
      'Upload your PDF document.',
      'Choose slide mode (high-res page images or editable text slides).',
      'Download the generated .pptx file.',
    ],
  },
  {
    slug: 'csv-to-excel',
    name: 'CSV to Excel',
    shortDescription: 'Convert CSV datasets into structured Excel (.xlsx) workbooks.',
    category: 'document-tools',
    engine: 'document',
    icon: 'Table',
    keywords: ['csv', 'excel', 'xlsx', 'spreadsheet', 'convert'],
    accepts: '.csv,.tsv,.txt',
    steps: [
      'Upload a CSV file or paste CSV rows.',
      'Preview parsed columns and rows in the table.',
      'Download as an Excel (.xlsx) workbook.',
    ],
  },
  {
    slug: 'excel-to-csv',
    name: 'Excel to CSV',
    shortDescription: 'Export Excel (.xlsx, .xls) sheets into clean CSV files.',
    category: 'document-tools',
    engine: 'document',
    icon: 'FileCode',
    keywords: ['excel', 'xlsx', 'xls', 'csv', 'export', 'convert'],
    accepts: '.xlsx,.xls',
    steps: [
      'Upload an Excel workbook.',
      'Select which worksheet you want to export.',
      'Preview and download as a .csv file.',
    ],
  },
  {
    slug: 'html-to-pdf',
    name: 'HTML to PDF',
    shortDescription: 'Convert clean HTML markup or .html files into a styled PDF.',
    category: 'document-tools',
    engine: 'document',
    icon: 'FileCode2',
    keywords: ['html', 'web', 'pdf', 'convert', 'markup'],
    accepts: '.html,.htm',
    steps: [
      'Upload an .html file or paste HTML code.',
      'Choose page size and margins.',
      'Click Convert to PDF and download your document.',
    ],
  },
  {
    slug: 'rtf-to-pdf',
    name: 'RTF to PDF',
    shortDescription: 'Convert Rich Text Format (.rtf) documents into PDF files.',
    category: 'document-tools',
    engine: 'document',
    icon: 'FileText',
    keywords: ['rtf', 'rich text', 'pdf', 'convert'],
    accepts: '.rtf',
    steps: [
      'Upload an .rtf file or paste RTF source.',
      'Preview the extracted formatted text.',
      'Generate and download the PDF file.',
    ],
  },

  // ===================== 4. TEXT TOOLS (15) =====================
  {
    slug: 'word-counter',
    name: 'Word Counter',
    shortDescription: 'Count words, reading time, speaking time, and keyword density live.',
    category: 'text-tools',
    engine: 'text',
    icon: 'Hash',
    keywords: ['word', 'counter', 'count', 'reading time', 'text'],
    steps: [
      'Paste or type your text into the editor.',
      'View live word, character, sentence, and paragraph counts.',
      'Review reading time and top frequent words.',
    ],
  },
  {
    slug: 'character-counter',
    name: 'Character Counter',
    shortDescription: 'Measure characters with and without spaces plus social platform limits.',
    category: 'text-tools',
    engine: 'text',
    icon: 'AlignLeft',
    keywords: ['character', 'letter', 'counter', 'length', 'limit'],
    steps: [
      'Enter or paste your text.',
      'Check exact character counts with and without spaces.',
      'Compare against standard SMS, meta title, and post limits.',
    ],
  },
  {
    slug: 'sentence-counter',
    name: 'Sentence Counter',
    shortDescription: 'Count total sentences, average sentence length, and readability.',
    category: 'text-tools',
    engine: 'text',
    icon: 'Pilcrow',
    keywords: ['sentence', 'counter', 'length', 'readability'],
    steps: [
      'Paste your draft into the text box.',
      'See sentence totals, average words per sentence, and longest sentence.',
    ],
  },
  {
    slug: 'paragraph-counter',
    name: 'Paragraph Counter',
    shortDescription: 'Count paragraphs, lines, and average words per paragraph.',
    category: 'text-tools',
    engine: 'text',
    icon: 'List',
    keywords: ['paragraph', 'counter', 'lines', 'structure'],
    steps: [
      'Paste your article or document text.',
      'Inspect paragraph count, line count, and block lengths.',
    ],
  },
  {
    slug: 'case-converter',
    name: 'Case Converter',
    shortDescription: 'Switch text between UPPERCASE, lowercase, Title Case, camelCase, and more.',
    category: 'text-tools',
    engine: 'text',
    icon: 'CaseSensitive',
    keywords: ['case', 'uppercase', 'lowercase', 'title case', 'camelcase', 'snake_case'],
    steps: [
      'Paste your text into the input area.',
      'Click any target case button to convert immediately.',
      'Copy or download the transformed text.',
    ],
  },
  {
    slug: 'remove-extra-spaces',
    name: 'Remove Extra Spaces',
    shortDescription: 'Clean redundant spaces, tabs, blank lines, and trailing whitespace.',
    category: 'text-tools',
    engine: 'text',
    icon: 'Space',
    keywords: ['spaces', 'whitespace', 'trim', 'clean', 'text'],
    steps: [
      'Paste messy text containing extra spaces or blank lines.',
      'Choose cleanup options and apply.',
      'Copy the cleaned output.',
    ],
  },
  {
    slug: 'reverse-text',
    name: 'Reverse Text',
    shortDescription: 'Reverse characters, word order, or line order instantaneously.',
    category: 'text-tools',
    engine: 'text',
    icon: 'Undo2',
    keywords: ['reverse', 'flip', 'backwards', 'text'],
    steps: [
      'Enter text to reverse.',
      'Switch between reversing characters, words, or lines.',
      'Copy the reversed output.',
    ],
  },
  {
    slug: 'text-sorter',
    name: 'Text Sorter',
    shortDescription: 'Sort lines alphabetically (A–Z, Z–A), by length, numerically, or randomly.',
    category: 'text-tools',
    engine: 'text',
    icon: 'ArrowUpDown',
    keywords: ['sort', 'lines', 'alphabetical', 'order', 'text'],
    steps: [
      'Paste a list with one item per line.',
      'Pick sorting method and optional case sensitivity.',
      'Copy or download the sorted list.',
    ],
  },
  {
    slug: 'duplicate-line-remover',
    name: 'Duplicate Line Remover',
    shortDescription: 'Remove repeated lines and view how many duplicates were filtered.',
    category: 'text-tools',
    engine: 'text',
    icon: 'ListFilter',
    keywords: ['duplicate', 'unique', 'dedupe', 'lines', 'remove'],
    steps: [
      'Paste your list of lines.',
      'Toggle case sensitivity or whitespace trimming.',
      'Copy the unique deduplicated result.',
    ],
  },
  {
    slug: 'text-to-speech',
    name: 'Text to Speech',
    shortDescription: 'Read text aloud using your browser speech synthesis voices.',
    category: 'text-tools',
    engine: 'text',
    icon: 'Volume2',
    keywords: ['tts', 'text to speech', 'voice', 'audio', 'read aloud'],
    steps: [
      'Enter or paste the text you want read aloud.',
      'Select a voice, speaking rate, and pitch.',
      'Click Speak, Pause, or Stop.',
    ],
  },
  {
    slug: 'speech-to-text',
    name: 'Speech to Text',
    shortDescription: 'Transcribe microphone speech directly into editable text.',
    category: 'text-tools',
    engine: 'text',
    icon: 'Mic',
    keywords: ['stt', 'speech to text', 'dictation', 'voice', 'transcribe'],
    steps: [
      'Select your language and allow microphone access.',
      'Click Start Listening and speak clearly.',
      'Edit, copy, or download the transcript.',
    ],
  },
  {
    slug: 'lorem-ipsum-generator',
    name: 'Lorem Ipsum Generator',
    shortDescription: 'Generate placeholder paragraphs, sentences, or words for layouts.',
    category: 'text-tools',
    engine: 'text',
    icon: 'TextQuote',
    keywords: ['lorem', 'ipsum', 'placeholder', 'dummy', 'text'],
    steps: [
      'Choose paragraphs, sentences, or words and enter a count.',
      'Click Generate to create clean placeholder copy.',
      'Copy or download the output.',
    ],
  },
  {
    slug: 'text-diff-checker',
    name: 'Text Diff Checker',
    shortDescription: 'Compare two texts side-by-side and highlight added or removed lines.',
    category: 'text-tools',
    engine: 'text',
    icon: 'GitCompare',
    keywords: ['diff', 'compare', 'difference', 'text', 'checker'],
    steps: [
      'Paste the original text on the left and the modified text on the right.',
      'Choose line or word comparison mode.',
      'Inspect highlighted additions and removals.',
    ],
  },
  {
    slug: 'grammar-checker',
    name: 'Grammar Checker',
    shortDescription: 'Catch common spelling, punctuation, capitalization, and article issues.',
    category: 'text-tools',
    engine: 'text',
    icon: 'SpellCheck',
    keywords: ['grammar', 'spelling', 'proofread', 'checker', 'writing'],
    steps: [
      'Paste or type your writing sample.',
      'Review detected spelling, punctuation, and style suggestions.',
      'Apply individual fixes or click Apply All Fixes.',
    ],
  },
  {
    slug: 'plagiarism-checker',
    name: 'Plagiarism Checker',
    shortDescription: 'Compare text against reference sources and detect internal duplication.',
    category: 'text-tools',
    engine: 'text',
    icon: 'ScanSearch',
    keywords: ['plagiarism', 'similarity', 'duplicate', 'originality', 'checker'],
    steps: [
      'Paste your document text in the primary editor.',
      'Optionally paste reference source text to compare against (or check internal repeats).',
      'Inspect similarity percentage and matched phrases.',
    ],
  },
  {
    slug: 'plagiarism-remover',
    name: 'Plagiarism Checker & Remover',
    shortDescription: 'Check similarity and automatically rewrite text to bring plagiarism below 10%.',
    category: 'text-tools',
    engine: 'text',
    icon: 'ShieldCheck',
    keywords: [
      'plagiarism',
      'remover',
      'remove plagiarism',
      'rewrite',
      'paraphrase',
      'rewriter',
      'checker',
      'similarity',
      'unique',
      'less than 10%',
    ],
    steps: [
      'Paste your text into the editor (or import a .txt file).',
      'Optionally paste a reference source to compare against, or leave empty to remove internal repetition.',
      'Choose a rewrite strength and target similarity (default less than 10%).',
      'Click Check & Remove Plagiarism to inspect highlights, edit freely, copy, or download your rewritten text.',
    ],
  },
  {
    slug: 'text-to-pdf',
    name: 'Text to PDF',
    shortDescription: 'Type or paste text and export a cleanly formatted multi-page PDF.',
    category: 'text-tools',
    engine: 'text',
    icon: 'FilePlus2',
    keywords: ['text', 'pdf', 'convert', 'notes', 'write', 'export', 'document'],
    steps: [
      'Type or paste your text (or import a .txt / .md file) and add an optional title.',
      'Choose page size, orientation, font family, size, spacing, margins, and alignment.',
      'Review the live formatted page preview.',
      'Click Generate & Download PDF to save your document.',
    ],
  },
  {
    slug: 'text-to-handwriting',
    name: 'Text to Handwriting',
    shortDescription: 'Convert typed text into realistic lined notebook handwriting pages.',
    category: 'text-tools',
    engine: 'text',
    icon: 'PenTool',
    keywords: ['handwriting', 'text', 'ruled', 'notebook', 'ink', 'margin', 'pdf', 'png'],
    steps: [
      'Type or paste your text (or import a .txt file).',
      'Choose ink color (blue, black, or red), page size (A4, Legal, or Letter), and number of ruled lines.',
      'Select line color (blue or black) and red margin lines (one side or two sides).',
      'Preview your handwritten pages and download as PNG, ZIP, or PDF.',
    ],
  },

  // ===================== 5. CALCULATORS (15) =====================
  {
    slug: 'age-calculator',
    name: 'Age Calculator',
    shortDescription: 'Calculate exact age in years, months, days, and next birthday countdown.',
    category: 'calculators',
    engine: 'calculator',
    icon: 'Calendar',
    keywords: ['age', 'birthday', 'years', 'months', 'days', 'calculator'],
    steps: [
      'Select your date of birth.',
      'Optionally adjust the "as of" target date.',
      'View exact age breakdown and next birthday countdown.',
    ],
  },
  {
    slug: 'bmi-calculator',
    name: 'BMI Calculator',
    shortDescription: 'Calculate Body Mass Index with metric or imperial units and healthy range.',
    category: 'calculators',
    engine: 'calculator',
    icon: 'HeartPulse',
    keywords: ['bmi', 'health', 'weight', 'height', 'body mass', 'calculator'],
    steps: [
      'Choose Metric (kg/cm) or Imperial (lb/ft/in).',
      'Enter your weight and height.',
      'See your BMI score, category, and healthy weight range.',
    ],
  },
  {
    slug: 'percentage-calculator',
    name: 'Percentage Calculator',
    shortDescription: 'Calculate percentages, ratios, increases, decreases, and reverse percentages.',
    popular: true,
    popularDescription: 'Calculate percentages quickly and accurately.',
    category: 'calculators',
    engine: 'calculator',
    icon: 'Percent',
    keywords: ['percentage', 'percent', 'ratio', 'increase', 'decrease', 'calculator'],
    steps: [
      'Choose any of the percentage formulas.',
      'Enter your numbers in the input fields.',
      'See exact calculated results immediately.',
    ],
  },
  {
    slug: 'scientific-calculator',
    name: 'Scientific Calculator',
    shortDescription: 'Full scientific calculator with trig, logs, powers, roots, and history.',
    category: 'calculators',
    engine: 'calculator',
    icon: 'Calculator',
    keywords: ['scientific', 'math', 'sin', 'cos', 'log', 'sqrt', 'calculator'],
    steps: [
      'Click buttons or type mathematical expressions.',
      'Toggle DEG or RAD mode for trigonometry.',
      'Review recent calculations in the history list.',
    ],
  },
  {
    slug: 'date-calculator',
    name: 'Date Calculator',
    shortDescription: 'Find days between two dates or add/subtract days, weeks, and months.',
    category: 'calculators',
    engine: 'calculator',
    icon: 'CalendarRange',
    keywords: ['date', 'days between', 'add days', 'difference', 'calculator'],
    steps: [
      'Choose Date Difference or Add/Subtract Days.',
      'Enter your dates or offset values.',
      'View total days, weekdays, and weeks.',
    ],
  },
  {
    slug: 'time-calculator',
    name: 'Time Calculator',
    shortDescription: 'Add or subtract hours, minutes, and seconds with decimal conversion.',
    category: 'calculators',
    engine: 'calculator',
    icon: 'Clock',
    keywords: ['time', 'hours', 'minutes', 'seconds', 'duration', 'calculator'],
    steps: [
      'Enter two durations or start and end clock times.',
      'Pick add or subtract.',
      'See formatted duration and total minutes/hours.',
    ],
  },
  {
    slug: 'discount-calculator',
    name: 'Discount Calculator',
    shortDescription: 'Calculate sale price, total savings, and optional stacked discount or tax.',
    category: 'calculators',
    engine: 'calculator',
    icon: 'Tag',
    keywords: ['discount', 'sale', 'price', 'savings', 'percent off', 'calculator'],
    steps: [
      'Enter the original price and discount percentage.',
      'Optionally add an extra coupon or sales tax.',
      'View final payable price and total savings.',
    ],
  },
  {
    slug: 'gst-calculator',
    name: 'GST Calculator',
    shortDescription: 'Add or remove GST/VAT and inspect exact CGST/SGST tax splits.',
    category: 'calculators',
    engine: 'calculator',
    icon: 'Receipt',
    keywords: ['gst', 'vat', 'tax', 'inclusive', 'exclusive', 'calculator'],
    steps: [
      'Choose GST Exclusive (add tax) or GST Inclusive (extract tax).',
      'Enter the amount and select or type the GST rate.',
      'View base price, GST amount, half splits, and grand total.',
    ],
  },
  {
    slug: 'loan-calculator',
    name: 'Loan Calculator',
    shortDescription: 'Compute monthly EMI, total interest, and an amortization breakdown.',
    category: 'calculators',
    engine: 'calculator',
    icon: 'Landmark',
    keywords: ['loan', 'emi', 'mortgage', 'payment', 'interest', 'calculator'],
    steps: [
      'Enter loan principal, annual interest rate, and tenure.',
      'See monthly payment, total interest, and total repayment.',
      'Inspect the year-by-year amortization schedule.',
    ],
  },
  {
    slug: 'interest-calculator',
    name: 'Interest Calculator',
    shortDescription: 'Calculate simple and compound interest with compounding frequency options.',
    category: 'calculators',
    engine: 'calculator',
    icon: 'TrendingUp',
    keywords: ['interest', 'simple', 'compound', 'investment', 'calculator'],
    steps: [
      'Switch between Simple Interest and Compound Interest.',
      'Enter principal, annual rate, time period, and frequency.',
      'Review final balance and total interest earned.',
    ],
  },
  {
    slug: 'salary-calculator',
    name: 'Salary Calculator',
    shortDescription: 'Convert hourly, daily, weekly, monthly, and annual pay with tax estimate.',
    category: 'calculators',
    engine: 'calculator',
    icon: 'Wallet',
    keywords: ['salary', 'pay', 'hourly', 'annual', 'net', 'income', 'calculator'],
    steps: [
      'Enter your pay amount and pay period.',
      'Specify hours per week and optional tax deduction percentage.',
      'See gross and net breakdown across all pay frequencies.',
    ],
  },
  {
    slug: 'currency-converter',
    name: 'Currency Converter',
    shortDescription: 'Convert major world currencies with reference rates and live refresh.',
    category: 'calculators',
    engine: 'calculator',
    icon: 'Coins',
    keywords: ['currency', 'exchange', 'usd', 'eur', 'gbp', 'pkr', 'inr', 'converter'],
    steps: [
      'Enter the amount and select source and target currencies.',
      'Click Refresh Rates when online or customize the rate manually.',
      'View the converted value instantly.',
    ],
  },
  {
    slug: 'unit-converter',
    name: 'Unit Converter',
    shortDescription: 'Convert length, weight, temperature, volume, area, speed, and data units.',
    category: 'calculators',
    engine: 'calculator',
    icon: 'Ruler',
    keywords: ['unit', 'convert', 'length', 'weight', 'temperature', 'data', 'converter'],
    steps: [
      'Choose a measurement category.',
      'Enter a value and select From and To units.',
      'View exact converted result and formula factor.',
    ],
  },
  {
    slug: 'gpa-calculator',
    name: 'GPA Calculator',
    shortDescription: 'Calculate semester GPA on a 4.0 scale from course grades and credits.',
    category: 'calculators',
    engine: 'calculator',
    icon: 'GraduationCap',
    keywords: ['gpa', 'semester', 'grades', 'credits', 'student', 'calculator'],
    steps: [
      'Add your courses with letter grades and credit hours.',
      'Edit or remove courses anytime.',
      'See total credits, grade points, and semester GPA.',
    ],
  },
  {
    slug: 'cgpa-calculator',
    name: 'CGPA Calculator',
    shortDescription: 'Calculate cumulative GPA across semesters and convert to percentage.',
    category: 'calculators',
    engine: 'calculator',
    icon: 'Award',
    keywords: ['cgpa', 'cumulative', 'gpa', 'semester', 'percentage', 'calculator'],
    steps: [
      'Enter each semester GPA and total credits.',
      'Add more semesters as needed.',
      'View weighted CGPA and approximate percentage.',
    ],
  },

  // ===================== 6. DEVELOPER TOOLS (15) =====================
  {
    slug: 'json-formatter',
    name: 'JSON Formatter',
    shortDescription: 'Beautify or minify JSON with indentation control and syntax validation.',
    category: 'developer-tools',
    engine: 'developer',
    icon: 'Braces',
    keywords: ['json', 'format', 'beautify', 'minify', 'pretty'],
    steps: [
      'Paste raw or minified JSON.',
      'Select indent spacing (2 spaces, 4 spaces, or tabs).',
      'Click Format or Minify, then copy or download.',
    ],
  },
  {
    slug: 'json-validator',
    name: 'JSON Validator',
    shortDescription: 'Validate JSON syntax and pinpoint exact line and error details.',
    category: 'developer-tools',
    engine: 'developer',
    icon: 'ShieldCheck',
    keywords: ['json', 'validate', 'syntax', 'lint', 'check'],
    steps: [
      'Paste your JSON payload.',
      'Review instant validation status, structure stats, and error location.',
    ],
  },
  {
    slug: 'html-formatter',
    name: 'HTML Formatter',
    shortDescription: 'Indent and clean HTML markup or minify it for compact delivery.',
    category: 'developer-tools',
    engine: 'developer',
    icon: 'Code',
    keywords: ['html', 'format', 'beautify', 'minify', 'indent'],
    steps: [
      'Paste your HTML markup.',
      'Choose indentation and click Format or Minify.',
      'Copy or download the formatted HTML.',
    ],
  },
  {
    slug: 'css-formatter',
    name: 'CSS Formatter',
    shortDescription: 'Beautify CSS stylesheets with clean rules or minify for production.',
    category: 'developer-tools',
    engine: 'developer',
    icon: 'Paintbrush',
    keywords: ['css', 'format', 'beautify', 'minify', 'stylesheet'],
    steps: [
      'Paste your CSS rules.',
      'Click Format to expand or Minify to compress.',
      'Copy or download the result.',
    ],
  },
  {
    slug: 'javascript-formatter',
    name: 'JavaScript Formatter',
    shortDescription: 'Format or minify JavaScript code with clean braces and indentation.',
    category: 'developer-tools',
    engine: 'developer',
    icon: 'FileJson',
    keywords: ['javascript', 'js', 'format', 'beautify', 'minify'],
    steps: [
      'Paste JavaScript code.',
      'Choose indentation level and format or minify.',
      'Copy or download the cleaned script.',
    ],
  },
  {
    slug: 'base64-encoder',
    name: 'Base64 Encoder',
    shortDescription: 'Encode UTF-8 text or uploaded files directly into Base64 strings.',
    category: 'developer-tools',
    engine: 'developer',
    icon: 'Binary',
    keywords: ['base64', 'encode', 'utf8', 'data uri', 'developer'],
    steps: [
      'Type text or upload a file to encode.',
      'Optionally toggle URL-safe Base64 or Data URI output.',
      'Copy the encoded string.',
    ],
  },
  {
    slug: 'base64-decoder',
    name: 'Base64 Decoder',
    shortDescription: 'Decode Base64 strings back into readable UTF-8 text.',
    category: 'developer-tools',
    engine: 'developer',
    icon: 'FileLock',
    keywords: ['base64', 'decode', 'utf8', 'developer'],
    steps: [
      'Paste a valid Base64 string (standard or URL-safe).',
      'View decoded output or clear error details if invalid.',
      'Copy or download the decoded text.',
    ],
  },
  {
    slug: 'url-encoder',
    name: 'URL Encoder',
    shortDescription: 'Percent-encode query strings and full URLs safely.',
    category: 'developer-tools',
    engine: 'developer',
    icon: 'Link',
    keywords: ['url', 'encode', 'uri', 'percent', 'query'],
    steps: [
      'Enter text or a URL.',
      'Choose component encoding or full URI encoding.',
      'Copy the encoded output.',
    ],
  },
  {
    slug: 'url-decoder',
    name: 'URL Decoder',
    shortDescription: 'Decode percent-encoded URLs and query parameters cleanly.',
    category: 'developer-tools',
    engine: 'developer',
    icon: 'Unlink',
    keywords: ['url', 'decode', 'uri', 'query', 'developer'],
    steps: [
      'Paste an encoded URL or query string.',
      'Inspect the decoded text and parsed parameters.',
      'Copy the result.',
    ],
  },
  {
    slug: 'qr-code-generator',
    name: 'QR Code Generator',
    shortDescription: 'Generate custom QR codes for links, text, Wi-Fi, and contact info.',
    popular: true,
    popularDescription: 'Create QR codes for text, links and other information.',
    category: 'developer-tools',
    engine: 'developer',
    icon: 'QrCode',
    keywords: ['qr', 'qrcode', 'barcode', 'link', 'wifi', 'generator'],
    steps: [
      'Enter a URL, text, email, phone number, or Wi-Fi credentials.',
      'Customize QR size, foreground/background colors, and error correction.',
      'Download as crisp PNG or scalable SVG.',
    ],
  },
  {
    slug: 'password-generator',
    name: 'Password Generator',
    shortDescription: 'Generate cryptographically strong passwords with custom character sets.',
    category: 'developer-tools',
    engine: 'developer',
    icon: 'KeyRound',
    keywords: ['password', 'random', 'strong', 'security', 'generator'],
    steps: [
      'Select password length and character types.',
      'Click Generate to create a secure password.',
      'Copy your password and review entropy strength.',
    ],
  },
  {
    slug: 'uuid-generator',
    name: 'UUID Generator',
    shortDescription: 'Generate single or bulk RFC 4122 UUID v4 identifiers instantly.',
    category: 'developer-tools',
    engine: 'developer',
    icon: 'Fingerprint',
    keywords: ['uuid', 'guid', 'v4', 'id', 'generator'],
    steps: [
      'Choose how many UUIDs to generate (1 to 100).',
      'Toggle uppercase or hyphen removal if needed.',
      'Copy all or download as a .txt file.',
    ],
  },
  {
    slug: 'hash-generator',
    name: 'Hash Generator',
    shortDescription: 'Compute MD5, CRC32, SHA-1, SHA-256, SHA-384, and SHA-512 digests.',
    category: 'developer-tools',
    engine: 'developer',
    icon: 'Shield',
    keywords: ['hash', 'md5', 'sha256', 'sha512', 'crc32', 'checksum'],
    steps: [
      'Enter text or upload a file to hash.',
      'All digests compute instantaneously in your browser.',
      'Copy any individual checksum.',
    ],
  },
  {
    slug: 'color-picker',
    name: 'Color Picker',
    shortDescription: 'Pick colors and convert between HEX, RGB, HSL, and CMYK with contrast check.',
    category: 'developer-tools',
    engine: 'developer',
    icon: 'Pipette',
    keywords: ['color', 'picker', 'hex', 'rgb', 'hsl', 'cmyk', 'contrast'],
    steps: [
      'Use the swatch picker or paste a HEX value.',
      'Copy exact HEX, RGB, HSL, or CMYK values.',
      'Verify WCAG contrast against white and dark text.',
    ],
  },
  {
    slug: 'markdown-editor',
    name: 'Markdown Editor',
    shortDescription: 'Write Markdown with live sanitized preview and HTML/MD export.',
    category: 'developer-tools',
    engine: 'developer',
    icon: 'FileEdit',
    keywords: ['markdown', 'md', 'editor', 'preview', 'html'],
    steps: [
      'Write or paste Markdown on the left pane.',
      'Inspect the live rendered preview on the right.',
      'Copy HTML or download as .md or .html.',
    ],
  },
];

export const POPULAR_TOOLS = TOOLS.filter((t) => t.popular);

export function getToolsByCategory(categoryId: ToolCategoryId): ToolItem[] {
  return TOOLS.filter(
    (t) => t.category === categoryId || t.secondaryCategories?.includes(categoryId),
  );
}

export function getToolBySlug(slug: string): ToolItem | undefined {
  return TOOLS.find((t) => t.slug === slug);
}

export function getCategoryById(id: ToolCategoryId): ToolCategory | undefined {
  return CATEGORIES.find((c) => c.id === id);
}

export function searchTools(query: string): ToolItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return TOOLS;

  const scored: { tool: ToolItem; score: number }[] = [];
  for (const t of TOOLS) {
    const name = t.name.toLowerCase();
    const desc = t.shortDescription.toLowerCase();
    const cat = t.category.replace('-', ' ');
    let score = 0;

    if (name === q) score = 100;
    else if (name.startsWith(q)) score = 80;
    else if (new RegExp(`\\b${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(name)) score = 70;
    else if (name.includes(q)) score = 50;
    else if (t.keywords.some((k) => k === q)) score = 45;
    else if (t.keywords.some((k) => k.startsWith(q))) score = 35;
    else if (q.length >= 3 && t.keywords.some((k) => k.includes(q))) score = 20;
    else if (q.length >= 3 && (desc.includes(q) || cat.includes(q))) score = 10;

    if (score > 0) scored.push({ tool: t, score });
  }

  return scored.sort((a, b) => b.score - a.score).map((s) => s.tool);
}

export const WHY_CHOOSE_ITEMS = [
  {
    title: 'Free and Easy to Use',
    description: 'Use every online PDF converter, image compressor, calculator, and developer tool free with no signup or account required.',
    icon: 'CheckCircle2',
  },
  {
    title: 'Fast Browser Processing',
    description: 'Files convert, compress, and calculate directly in your browser for instant downloads—and converted documents stay editable online.',
    icon: 'Zap',
  },
  {
    title: 'Secure and Privacy Focused',
    description: 'Your PDFs, images, and office documents are processed locally in browser memory, keeping sensitive files private on your device.',
    icon: 'ShieldCheck',
  },
  {
    title: 'No Software Installation',
    description: 'Convert PDF to Word, merge PDF files, resize images, and format JSON straight from Chrome, Safari, Edge, or Firefox.',
    icon: 'Globe',
  },
  {
    title: 'Mobile and Desktop Friendly',
    description: 'Fast, responsive web tools designed to work smoothly on Android, iPhone, tablets, laptops, and desktop computers.',
    icon: 'Smartphone',
  },
];

export const HOW_IT_WORKS_STEPS = [
  {
    step: 'Step 1',
    title: 'Choose Your Online Tool',
    description: 'Browse PDF, image, document, text, calculator, or developer categories, or search for the tool you need.',
  },
  {
    step: 'Step 2',
    title: 'Upload Your File or Enter Data',
    description: 'Drop in your PDF, Word, Excel, image, or text file directly in your browser—no registration needed.',
  },
  {
    step: 'Step 3',
    title: 'Convert, Edit & Process',
    description: 'Run the conversion or calculation, and edit converted Word, Excel, PowerPoint, or text outputs live on screen.',
  },
  {
    step: 'Step 4',
    title: 'Download Instantly',
    description: 'Save your finished editable .docx, .xlsx, .pptx, PDF, image, or CSV file in one click.',
  },
];

export const FAQ_ITEMS = [
  {
    question: 'What is Tools Universe?',
    answer:
      'Tools Universe is a free all-in-one online platform offering browser-based PDF converters, image compressors, editable document tools, text utilities, calculators, and developer tools.',
  },
  {
    question: 'Are the online tools free to use?',
    answer:
      'Yes. All available PDF, image, document, text, calculator, and developer tools on Tools Universe can be used free with no account required.',
  },
  {
    question: 'Can I edit documents after converting a PDF to Word?',
    answer:
      'Yes. After converting a PDF to Word, Excel, PowerPoint, or plain text, you can edit the content directly inside your browser and download the updated, fully editable .docx, .xlsx, .pptx, or .txt file.',
  },
  {
    question: 'Do I need to install any software?',
    answer:
      'No software installation is required. Every supported converter, editor, and calculator works directly inside your web browser on desktop and mobile.',
  },
  {
    question: 'Can I use Tools Universe on my mobile phone?',
    answer:
      'Yes. Tools Universe is mobile-friendly and works smoothly on smartphones, tablets, laptops, and desktop browsers.',
  },
  {
    question: 'Are my uploaded files secure and private?',
    answer:
      'Yes. Supported file conversions and edits run locally inside your browser session rather than on external servers, so closing or refreshing the tab clears processed files from memory.',
  },
  {
    question: 'How can I report an issue or suggest a new tool?',
    answer:
      'Send feedback, bug reports, or new tool requests anytime through our Contact Us page.',
  },
];
