import test from 'node:test';
import assert from 'node:assert/strict';
import { PDFDocument } from 'pdf-lib';
import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import {
  addDaysToDate,
  calculateAge,
  calculateBmi,
  calculateDateDifference,
  calculateDiscount,
  calculateGpa,
  calculateGst,
  calculateInterest,
  calculateLoan,
  calculatePercentageChange,
  calculatePercentageOf,
  calculateSalary,
  calculateWhatPercent,
  convertUnit,
  evaluateScientific,
} from './calcEngine';
import {
  analyzeText,
  applyGrammarFixes,
  checkGrammar,
  checkSimilarity,
  convertCase,
  removeDuplicateLines,
  removeExtraSpaces,
  reverseText,
  sortLines,
} from './textEngine';
import {
  crc32Hex,
  decodeBase64Utf8,
  encodeBase64Utf8,
  formatCss,
  formatHtml,
  formatJs,
  generatePassword,
  generateUuidV4,
  hexToColorModels,
  minifyJson,
  validateJson,
} from './devEngine';
import { encryptPdfBytes, md5Hex } from './pdfEncrypt';
import { getToolBySlug, getToolsByCategory, searchTools, TOOLS } from '../data/toolsCatalog';
import { getToolColorTheme } from './toolColors';
import {
  buildDocxBlobFromModel,
  buildExcelBlobFromSheets,
  buildPptxBlobFromSlides,
  createSlidesFromPages,
  createWordModelFromPages,
  sheetRowsToCsv,
  wordModelToPlainText,
} from './editableDoc';
import { getPageSeo } from './seo';
import {
  parseRoute,
  resolveRouteFromLocation,
  shouldUseHashRouting,
  type RouteMatch,
} from './router';
import {
  sanitizeImageFilename,
  TEXT_IMAGE_PRESETS,
  TEXT_IMAGE_THEMES,
  wrapTextLines,
} from './textToImageEngine';
import {
  clampLineCount,
  computePageGeometry,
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
} from './handwritingEngine';
import {
  buildMatchSegments,
  removePlagiarismByRewriting,
  SAMPLE_PLAGIARISM_TEXT,
  SAMPLE_REFERENCE_SOURCE,
} from './plagiarismRewriter';
import { buildGoogleSearchPhrases, checkSimilarity as checkSimDirect } from './textEngine';

test('catalog contains all 6 categories with complete unique slugs', () => {
  const slugs = TOOLS.map((t) => t.slug);
  assert.equal(new Set(slugs).size, slugs.length, 'Tool slugs must be unique');
  assert.equal(getToolsByCategory('pdf-tools').length, 19);
  assert.equal(getToolsByCategory('image-tools').length, 16);
  assert.equal(getToolsByCategory('document-tools').length, 12);
  assert.equal(getToolsByCategory('text-tools').length, 18);
  assert.equal(getToolsByCategory('calculators').length, 15);
  assert.equal(getToolsByCategory('developer-tools').length, 15);
  assert.equal(searchTools('qr')[0]?.slug, 'qr-code-generator');
  assert.ok(!searchTools('qr').some((t) => t.slug === 'scientific-calculator'));
});

test('calculator engine: percentage, scientific, BMI, GST, loan, interest, salary, unit, GPA', () => {
  assert.equal(calculatePercentageOf(15, 200), 30);
  assert.equal(calculateWhatPercent(45, 180), 25);
  assert.equal(calculatePercentageChange(100, 125), 25);

  assert.equal(evaluateScientific('sin(30) + sqrt(16)', 'DEG'), 4.5);
  assert.equal(evaluateScientific('2^3 + 5!', 'DEG'), 128);
  assert.throws(() => evaluateScientific('1/0'));

  const age = calculateAge('2000-01-01', '2026-01-01');
  assert.equal(age.years, 26);

  const bmi = calculateBmi(70, 175);
  assert.equal(bmi.bmi, 22.9);
  assert.equal(bmi.category, 'Normal weight');

  assert.equal(calculateDateDifference('2026-01-01', '2026-01-08').totalDays, 7);
  assert.equal(addDaysToDate('2026-01-01', 10), '2026-01-11');

  assert.equal(calculateDiscount(100, 20, 10, 0).finalPrice, 72);
  assert.equal(calculateGst(1000, 18, 'exclusive').totalAmount, 1180);
  assert.equal(calculateGst(1180, 18, 'inclusive').baseAmount, 1000);

  const loan = calculateLoan(12000, 0, 12);
  assert.equal(loan.emi, 1000);
  assert.equal(loan.totalInterest, 0);

  assert.equal(calculateInterest(1000, 10, 2, 'simple').total, 1200);
  assert.equal(calculateInterest(1000, 10, 2, 'compound', 1).total, 1210);

  assert.equal(calculateSalary(1000, 'monthly', 40, 10).net.annual, 10800);
  assert.equal(convertUnit('temperature', 0, 'c', 'f'), 32);
  assert.equal(convertUnit('length', 1, 'km', 'm'), 1000);
  assert.equal(calculateGpa([{ credits: 3, gradePoint: 4 }, { credits: 3, gradePoint: 3 }]).gpa, 3.5);
});

test('text engine: stats, case, spaces, reverse, sort, dedupe, grammar, similarity', () => {
  const stats = analyzeText('Hello world. This is Tools Universe!\n\nSecond paragraph here.');
  assert.equal(stats.words, 9);
  assert.equal(stats.paragraphs, 2);
  assert.equal(stats.sentences, 3);

  assert.equal(convertCase('hello world', 'camel'), 'helloWorld');
  assert.equal(convertCase('hello world', 'kebab'), 'hello-world');
  assert.equal(convertCase('the lord of the rings', 'title'), 'The Lord of the Rings');
  assert.equal(removeExtraSpaces('  a   b \n\n  c  ', { collapseSpaces: true, trimLines: true, removeBlankLines: true, singleLine: false }), 'a b\nc');
  assert.equal(reverseText('abc', 'chars'), 'cba');
  assert.equal(sortLines('b\na\nc', 'az'), 'a\nb\nc');

  const dedup = removeDuplicateLines('A\na\nb\n', { caseSensitive: false, trim: true, keepEmpty: false });
  assert.equal(dedup.uniqueCount, 2);
  assert.equal(dedup.removedCount, 2);

  const issues = checkGrammar('this is teh the test.');
  assert.ok(issues.length >= 2);
  const fixed = applyGrammarFixes('this is teh the test.', issues);
  assert.ok(fixed.startsWith('This '));

  const sim = checkSimilarity('the quick brown fox jumps', 'the quick brown fox runs away');
  assert.ok(sim.similarityPct > 0);
});

test('developer engine: JSON, formatters, Base64 UTF-8, password, UUID, MD5, CRC32, color', () => {
  const v = validateJson('{"a":1,"b":{"c":2}}');
  assert.equal(v.valid, true);
  assert.equal(v.stats?.keys, 3);
  assert.equal(minifyJson('{\n  "a": 1\n}'), '{"a":1}');
  assert.equal(validateJson('{bad').valid, false);

  assert.ok(formatHtml('<div><p>hi</p></div>').includes('\n  <p>'));
  assert.ok(formatCss('.a{color:red;}').includes('color:red;'));
  assert.ok(formatJs('if(a){b();}').includes('{\n  b();'));

  const sample = 'Tools Universe ✓';
  assert.equal(decodeBase64Utf8(encodeBase64Utf8(sample)), sample);

  const pw = generatePassword({ length: 20, upper: true, lower: true, numbers: true, symbols: true, excludeSimilar: true });
  assert.equal(pw.password.length, 20);
  assert.match(generateUuidV4(), /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);

  assert.equal(md5Hex('abc'), '900150983cd24fb0d6963f7d28e17f72');
  assert.equal(crc32Hex(new TextEncoder().encode('123456789')), 'cbf43926');

  const color = hexToColorModels('#D71920');
  assert.equal(color.hex, '#D71920');
  assert.equal(color.rgb, 'rgb(215, 25, 32)');
  assert.ok(color.contrastWhite >= 5.0);
});

test('pdf encryption adds Standard Security Handler /Encrypt dictionary', async () => {
  const doc = await PDFDocument.create();
  const page = doc.addPage([200, 200]);
  page.drawText('Secret test');
  const raw = await doc.save();

  const encrypted = await encryptPdfBytes(raw, { userPassword: 'secret' });
  const ascii = new TextDecoder('latin1').decode(encrypted);
  assert.ok(ascii.includes('/Encrypt'), 'Encrypted PDF must contain /Encrypt dictionary');
  assert.ok(ascii.includes('/Filter /Standard'), 'Must declare Standard security handler');
  assert.ok(ascii.includes('/V 2'), 'Must declare V=2');
  assert.ok(ascii.includes('/R 3'), 'Must declare R=3 (128-bit RC4)');
});

test('tool color themes map upload formats to their dominant brand logo colors', () => {
  const hexRe = /^#[0-9A-Fa-f]{6}$/;
  for (const tool of TOOLS) {
    const theme = getToolColorTheme(tool);
    assert.match(theme.bg, hexRe, `${tool.slug} bg must be a valid 6-digit hex`);
    assert.match(theme.bgDark, hexRe, `${tool.slug} bgDark must be a valid 6-digit hex`);
  }

  const pdfToWord = getToolColorTheme(getToolBySlug('pdf-to-word')!);
  assert.equal(pdfToWord.bg, '#C8161D');
  assert.equal(pdfToWord.monogram, 'PDF');
  assert.equal(pdfToWord.targetMonogram, 'DOC');

  assert.equal(getToolColorTheme(getToolBySlug('word-to-pdf')!).bg, '#185ABD');
  assert.equal(getToolColorTheme(getToolBySlug('excel-to-pdf')!).bg, '#107C41');
  assert.equal(getToolColorTheme(getToolBySlug('powerpoint-to-pdf')!).bg, '#C2410C');
  assert.equal(getToolColorTheme(getToolBySlug('jpg-to-png')!).bg, '#C2410C');
  assert.equal(getToolColorTheme(getToolBySlug('png-to-jpg')!).bg, '#0369A1');
});

test('editable document builders persist user edits into valid docx, xlsx, csv, and pptx files', async () => {
  // Word (.docx)
  const wordModel = createWordModelFromPages('Contract', [
    { pageNumber: 1, lines: ['Original line', '- First bullet'] },
  ]);
  wordModel.blocks[1].text = 'Edited contract clause 2026';
  assert.ok(wordModelToPlainText(wordModel).includes('Edited contract clause 2026'));

  const docxBlob = await buildDocxBlobFromModel(wordModel);
  const docxZip = await JSZip.loadAsync(await docxBlob.arrayBuffer());
  const docXml = await docxZip.file('word/document.xml')!.async('string');
  assert.ok(docXml.includes('Edited contract clause 2026'), 'Edited text must appear inside word/document.xml');
  assert.ok(docXml.includes('First bullet'), 'Bullet text must appear inside word/document.xml');

  // Excel (.xlsx) & CSV
  const xlsxBlob = buildExcelBlobFromSheets([
    { name: 'Sales 2026', rows: [['Item', 'Price'], ['Notebook, A4', '14.99']] },
  ]);
  const wb = XLSX.read(await xlsxBlob.arrayBuffer(), { type: 'array' });
  assert.equal(wb.SheetNames[0], 'Sales 2026');
  const parsed = XLSX.utils.sheet_to_json<string[]>(wb.Sheets['Sales 2026'], { header: 1 });
  assert.equal(parsed[1][0], 'Notebook, A4');
  assert.equal(parsed[1][1], '14.99');
  assert.equal(sheetRowsToCsv([['Item', 'Note'], ['Pen', 'Blue, Fine']]), 'Item,Note\nPen,"Blue, Fine"');

  // PowerPoint (.pptx)
  const slides = createSlidesFromPages([{ pageNumber: 1, text: 'Initial slide body' }]);
  slides[0].title = 'Quarterly Review';
  slides[0].body = 'Updated slide takeaway';
  const pptxBlob = await buildPptxBlobFromSlides('Deck', slides);
  const pptxZip = await JSZip.loadAsync(await pptxBlob.arrayBuffer());
  const slideXml = await pptxZip.file('ppt/slides/slide1.xml')!.async('string');
  assert.ok(slideXml.includes('Quarterly Review'), 'Edited slide title must appear in slide1.xml');
  assert.ok(slideXml.includes('Updated slide takeaway'), 'Edited slide body must appear in slide1.xml');
});

test('SEO metadata stays within Google snippet length limits with valid Schema.org JSON-LD', () => {
  const routes: RouteMatch[] = [
    { page: 'home' },
    { page: 'tools' },
    { page: 'tools', category: 'pdf-tools' },
    { page: 'about' },
    { page: 'faq' },
    { page: 'contact' },
    { page: 'privacy' },
    { page: 'terms' },
    { page: 'disclaimer' },
    ...TOOLS.map((t) => ({ page: 'tool' as const, slug: t.slug })),
  ];

  for (const r of routes) {
    const seo = getPageSeo(r);
    assert.ok(seo.title.length >= 25 && seo.title.length <= 60, `Title length out of range (${seo.title.length}): "${seo.title}"`);
    assert.ok(seo.description.length >= 100 && seo.description.length <= 160, `Description length out of range (${seo.description.length}): "${seo.description}"`);
    assert.ok(seo.keywords.length > 10, `Keywords missing for route ${JSON.stringify(r)}`);
    assert.equal(seo.jsonLd['@context'], 'https://schema.org');
  }
});

test('router supports both clean root paths and GitHub Pages subpath/hash URLs', () => {
  assert.equal(shouldUseHashRouting('username.github.io', 'https:'), true);
  assert.equal(shouldUseHashRouting('localhost', 'http:'), false);

  assert.deepEqual(
    resolveRouteFromLocation('/tools-universe/', '', '', 'username.github.io', 'https:'),
    { page: 'home' },
  );
  assert.deepEqual(
    resolveRouteFromLocation('/tools-universe/', '', '#/tools/pdf-to-word', 'username.github.io', 'https:'),
    { page: 'tool', slug: 'pdf-to-word' },
  );
  assert.deepEqual(
    resolveRouteFromLocation('/tools-universe/', '', '#/tools?category=pdf-tools', 'username.github.io', 'https:'),
    { page: 'tools', category: 'pdf-tools' },
  );
  assert.deepEqual(
    parseRoute('/tools/word-to-pdf'),
    { page: 'tool', slug: 'word-to-pdf' },
  );
});

test('text-to-image engine wraps lines, handles long words, and validates presets & themes', () => {
  const tool = getToolBySlug('text-to-image');
  assert.ok(tool, 'text-to-image must exist in catalog');
  assert.equal(tool!.category, 'image-tools');
  assert.equal(tool!.engine, 'image');
  assert.ok(searchTools('text to image')[0]?.slug === 'text-to-image');

  const lines = wrapTextLines('Hello world from Tools Universe\nSecond line', 12, (s) => s.length);
  assert.deepEqual(lines, ['Hello world', 'from Tools', 'Universe', 'Second line']);

  const broken = wrapTextLines('Supercalifragilistic', 6, (s) => s.length);
  assert.ok(broken.every((l) => l.length <= 6));
  assert.equal(broken.join(''), 'Supercalifragilistic');

  assert.equal(sanitizeImageFilename('My Quote!! 2026'), 'my-quote-2026');
  assert.equal(sanitizeImageFilename('   '), 'tools-universe-text-image');

  assert.ok(TEXT_IMAGE_PRESETS.every((p) => p.width >= 200 && p.height >= 200));
  assert.ok(TEXT_IMAGE_THEMES.every((t) => /^#[0-9A-Fa-f]{6}$/.test(t.bgColor) && /^#[0-9A-Fa-f]{6}$/.test(t.textColor)));
});

test('text-to-pdf tool exists in text-tools with matching search ranking and color theme', () => {
  const tool = getToolBySlug('text-to-pdf');
  assert.ok(tool, 'text-to-pdf must exist in catalog');
  assert.equal(tool!.name, 'Text to PDF');
  assert.equal(tool!.category, 'text-tools');
  assert.equal(tool!.engine, 'text');
  assert.equal(searchTools('text to pdf')[0]?.slug, 'text-to-pdf');
  const theme = getToolColorTheme(tool!);
  assert.equal(theme.monogram, 'TXT');
  assert.equal(theme.targetMonogram, 'PDF');
});

test('text-to-handwriting engine supports required ink/line colors, page sizes, line counts, red margins, and pagination', () => {
  const tool = getToolBySlug('text-to-handwriting');
  assert.ok(tool, 'text-to-handwriting must exist in catalog');
  assert.equal(tool!.category, 'text-tools');
  assert.equal(searchTools('text to handwriting')[0]?.slug, 'text-to-handwriting');

  assert.deepEqual(Object.keys(INK_COLORS).sort(), ['black', 'blue', 'red']);
  assert.deepEqual(Object.keys(LINE_COLORS).sort(), ['black', 'blue']);
  assert.deepEqual(HANDWRITING_PAGE_SIZES.map((p) => p.id), ['a4', 'legal', 'letter']);
  assert.equal(MARGIN_RED_HEX, '#C8282E');

  assert.equal(clampLineCount(2), 5);
  assert.equal(clampLineCount(100), 60);
  assert.equal(clampLineCount(24), 24);

  const oneSide = computePageGeometry(getPageSpec('a4'), 25, 'one', 'Kalam');
  const twoSide = computePageGeometry(getPageSpec('a4'), 25, 'two', 'Kalam');
  assert.ok(twoSide.maxTextWidth < oneSide.maxTextWidth, 'Two-side red margins must narrow writing width');

  const legalSpec = getPageSpec('legal');
  assert.ok(legalSpec.heightPx > getPageSpec('letter').heightPx, 'Legal page must be taller than Letter');

  const sampleText = Array.from({ length: 14 }, (_, i) => `Line ${i + 1}`).join('\n');
  const paginated = layoutHandwritingPages(sampleText, 400, 6, (s) => s.length * 6);
  assert.equal(paginated.length, 3);
  assert.equal(paginated[0].length, 6);
  assert.equal(paginated[1].length, 6);
  assert.equal(paginated[2].length, 2);

  // Languages & multi-font coverage
  assert.deepEqual(
    HANDWRITING_LANGUAGES.map((l) => l.id),
    ['english', 'urdu', 'hindi', 'spanish', 'arabic'],
  );
  for (const lang of HANDWRITING_LANGUAGES) {
    const fonts = getFontsForLanguage(lang.id);
    assert.ok(fonts.length >= 5, `${lang.id} should provide at least 5 handwriting fonts`);
    assert.ok(fonts.some((f) => f.id === lang.defaultFont), `${lang.id} defaultFont must be in its font list`);
    assert.ok(isDefaultSampleText(lang.sampleText), `${lang.id} sample text should be recognized as default`);
  }
  assert.equal(isDefaultSampleText('Custom user essay text'), false);

  // RTL single-side margin sits on the right; LTR single-side margin sits on the left
  assert.equal(getLanguageMeta('urdu').dir, 'rtl');
  assert.equal(getLanguageMeta('arabic').dir, 'rtl');
  assert.equal(getLanguageMeta('hindi').dir, 'ltr');
  assert.equal(getLanguageMeta('spanish').dir, 'ltr');

  const urduOne = computePageGeometry(getPageSpec('a4'), 24, 'one', 'Noto Nastaliq Urdu', 'urdu');
  assert.equal(urduOne.dir, 'rtl');
  assert.equal(urduOne.drawLeftMargin, false);
  assert.equal(urduOne.drawRightMargin, true);

  const urduTwo = computePageGeometry(getPageSpec('a4'), 24, 'two', 'Noto Nastaliq Urdu', 'urdu');
  assert.equal(urduTwo.drawLeftMargin, true);
  assert.equal(urduTwo.drawRightMargin, true);
  assert.ok(urduTwo.maxTextWidth < urduOne.maxTextWidth);
});

test('plagiarism-remover reduces copied text, rare-word passages, and internal repeats below 10%', () => {
  const tool = getToolBySlug('plagiarism-remover');
  assert.ok(tool, 'plagiarism-remover must exist in catalog');
  assert.equal(tool!.category, 'text-tools');
  assert.equal(searchTools('remove plagiarism')[0]?.slug, 'plagiarism-remover');
  const theme = getToolColorTheme(tool!);
  assert.equal(theme.monogram, 'CHK');
  assert.equal(theme.targetMonogram, 'NEW');

  // 1. Sample copied passage against reference source
  const sampleRes = removePlagiarismByRewriting(SAMPLE_PLAGIARISM_TEXT, SAMPLE_REFERENCE_SOURCE, {
    strength: 'balanced',
    targetMaxPct: 9,
  });
  assert.ok(sampleRes.before.similarityPct >= 70, `Expected high initial similarity, got ${sampleRes.before.similarityPct}%`);
  assert.ok(sampleRes.after.similarityPct < 10, `Expected <10% after rewrite, got ${sampleRes.after.similarityPct}%`);
  assert.equal(sampleRes.achievedUnderTarget, true);
  assert.ok(sampleRes.reductionPct > 60);
  assert.ok(sampleRes.changes.length > 0);
  assert.ok(sampleRes.originalSegments.some((s) => s.matched));

  // 2. Stubborn verbatim sentence with technical/proper nouns not in synonym map
  const rare = 'Quantum chromodynamics explores gluon confinement inside exotic pentaquark hadrons across relativistic hadron colliders worldwide.';
  const rareRes = removePlagiarismByRewriting(rare, rare, {
    strength: 'strong',
    targetMaxPct: 9,
  });
  assert.equal(rareRes.before.similarityPct, 100);
  assert.ok(rareRes.after.similarityPct < 10, `Expected rare-word passage <10%, got ${rareRes.after.similarityPct}%`);

  // 3. Internal repetition / self-plagiarism (no reference source)
  const repeated =
    'Climate monitoring networks measure atmospheric carbon dioxide every week. ' +
    'Climate monitoring networks measure atmospheric carbon dioxide every week. ' +
    'Climate monitoring networks measure atmospheric carbon dioxide every week.';
  const internalRes = removePlagiarismByRewriting(repeated, '', {
    strength: 'balanced',
    targetMaxPct: 9,
  });
  assert.ok(internalRes.before.similarityPct >= 40);
  assert.ok(internalRes.after.similarityPct < 10, `Expected internal repetition <10%, got ${internalRes.after.similarityPct}%`);

  // 4. Empty input stays clean
  const emptyRes = removePlagiarismByRewriting('', SAMPLE_REFERENCE_SOURCE);
  assert.equal(emptyRes.after.similarityPct, 0);
  assert.equal(emptyRes.achievedUnderTarget, true);
  assert.deepEqual(buildMatchSegments('', SAMPLE_REFERENCE_SOURCE), []);

  // 5. Bracketed citations like [1] and non-breaking spaces don't hide copied text
  const wikiClean = 'Photosynthesis is the process used by plants and algae to turn sunlight into chemical energy.';
  const wikiCited = 'Photosynthesis is the process used by plants\u00A0and algae [1] to turn sunlight [2] into chemical energy.';
  assert.equal(checkSimDirect(wikiClean, wikiCited).similarityPct, 100);

  // 6. Google exact-phrase verification links generated properly
  const gLinks = buildGoogleSearchPhrases(SAMPLE_PLAGIARISM_TEXT, 3);
  assert.equal(gLinks.length, 3);
  assert.ok(gLinks.every((g) => g.url.startsWith('https://www.google.com/search?q=')));
  assert.deepEqual(buildGoogleSearchPhrases(''), []);
});

test('watermark-add-in-pdf exists in pdf-tools with search match and WM badge', () => {
  const tool = getToolBySlug('watermark-add-in-pdf');
  assert.ok(tool, 'watermark-add-in-pdf must exist in catalog');
  assert.equal(tool!.name, 'Watermark Add in PDF');
  assert.equal(tool!.category, 'pdf-tools');
  assert.equal(tool!.engine, 'pdf');
  assert.equal(searchTools('watermark add in pdf')[0]?.slug, 'watermark-add-in-pdf');
  const theme = getToolColorTheme(tool!);
  assert.equal(theme.targetMonogram, 'WM');
});




