export interface TextStats {
  words: number;
  characters: number;
  charactersNoSpaces: number;
  sentences: number;
  paragraphs: number;
  lines: number;
  readingTimeSec: number;
  speakingTimeSec: number;
  avgWordsPerSentence: number;
  avgWordsPerParagraph: number;
  longestSentenceWords: number;
  topKeywords: { word: string; count: number; pct: number }[];
}

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with',
  'by', 'from', 'is', 'was', 'are', 'were', 'be', 'been', 'being', 'have', 'has', 'had',
  'do', 'does', 'did', 'will', 'would', 'shall', 'should', 'can', 'could', 'may', 'might',
  'this', 'that', 'these', 'those', 'it', 'its', 'as', 'if', 'not', 'so', 'we', 'you',
  'they', 'he', 'she', 'i', 'me', 'my', 'your', 'our', 'their', 'which', 'who', 'what',
]);

export function analyzeText(text: string): TextStats {
  const trimmed = text.trim();
  const characters = text.length;
  const charactersNoSpaces = text.replace(/\s+/g, '').length;
  const wordsArr = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];
  const words = wordsArr.length;
  const lines = text ? text.split(/\r?\n/).length : 0;
  const paragraphs = trimmed
    ? trimmed.split(/\r?\n\s*\r?\n/).filter((p) => p.trim().length > 0).length
    : 0;

  const sentenceArr = trimmed
    ? trimmed
        .split(/(?<=[.!?])\s+|\n+/)
        .map((s) => s.trim())
        .filter((s) => /[a-zA-Z0-9]/.test(s))
    : [];
  const sentences = sentenceArr.length;
  const longestSentenceWords = sentenceArr.reduce((max, s) => {
    const wc = s.split(/\s+/).filter(Boolean).length;
    return Math.max(max, wc);
  }, 0);

  const freq = new Map<string, number>();
  for (const raw of wordsArr) {
    const cleaned = raw.toLowerCase().replace(/[^a-z0-9'-]/g, '');
    if (cleaned.length < 3 || STOP_WORDS.has(cleaned)) continue;
    freq.set(cleaned, (freq.get(cleaned) || 0) + 1);
  }
  const topKeywords = Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([word, count]) => ({
      word,
      count,
      pct: words > 0 ? Number(((count / words) * 100).toFixed(1)) : 0,
    }));

  return {
    words,
    characters,
    charactersNoSpaces,
    sentences,
    paragraphs,
    lines,
    readingTimeSec: Math.ceil((words / 225) * 60),
    speakingTimeSec: Math.ceil((words / 140) * 60),
    avgWordsPerSentence: sentences > 0 ? Number((words / sentences).toFixed(1)) : 0,
    avgWordsPerParagraph: paragraphs > 0 ? Number((words / paragraphs).toFixed(1)) : 0,
    longestSentenceWords,
    topKeywords,
  };
}

export type CaseMode =
  | 'upper'
  | 'lower'
  | 'title'
  | 'sentence'
  | 'camel'
  | 'pascal'
  | 'snake'
  | 'kebab'
  | 'toggle';

export function convertCase(text: string, mode: CaseMode): string {
  switch (mode) {
    case 'upper':
      return text.toUpperCase();
    case 'lower':
      return text.toLowerCase();
    case 'title': {
      const small = new Set(['a', 'an', 'the', 'and', 'but', 'or', 'for', 'nor', 'on', 'at', 'to', 'by', 'of', 'in']);
      return text
        .toLowerCase()
        .replace(/\b[a-z']+/g, (word, idx: number) => {
          if (idx > 0 && small.has(word)) return word;
          return word.charAt(0).toUpperCase() + word.slice(1);
        });
    }
    case 'sentence':
      return text
        .toLowerCase()
        .replace(/(^\s*[a-z]|[.!?]\s+[a-z])/g, (ch) => ch.toUpperCase());
    case 'camel': {
      const words = text
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter(Boolean);
      return words
        .map((w, i) => (i === 0 ? w : w.charAt(0).toUpperCase() + w.slice(1)))
        .join('');
    }
    case 'pascal': {
      const words = text
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter(Boolean);
      return words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join('');
    }
    case 'snake':
      return text
        .replace(/([a-z])([A-Z])/g, '$1_$2')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');
    case 'kebab':
      return text
        .replace(/([a-z])([A-Z])/g, '$1-$2')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    case 'toggle':
      return Array.from(text)
        .map((ch) => (ch === ch.toUpperCase() ? ch.toLowerCase() : ch.toUpperCase()))
        .join('');
  }
}

export function removeExtraSpaces(
  text: string,
  options: { collapseSpaces: boolean; trimLines: boolean; removeBlankLines: boolean; singleLine: boolean },
): string {
  let out = text.replace(/\r\n/g, '\n');
  if (options.singleLine) {
    return out.replace(/\s+/g, ' ').trim();
  }
  const lines = out.split('\n').map((line) => {
    let next = line.replace(/\t/g, ' ');
    if (options.collapseSpaces) next = next.replace(/ {2,}/g, ' ');
    if (options.trimLines) next = next.trim();
    return next;
  });
  out = options.removeBlankLines ? lines.filter((l) => l.length > 0).join('\n') : lines.join('\n');
  return out;
}

export function reverseText(text: string, mode: 'chars' | 'words' | 'lines'): string {
  if (mode === 'chars') return Array.from(text).reverse().join('');
  if (mode === 'words') {
    return text
      .split(/\r?\n/)
      .map((line) => line.split(/(\s+)/).reverse().join(''))
      .join('\n');
  }
  return text.split(/\r?\n/).reverse().join('\n');
}

export function sortLines(
  text: string,
  mode: 'az' | 'za' | 'short' | 'long' | 'num-asc' | 'num-desc' | 'shuffle',
  caseSensitive = false,
): string {
  const lines = text.split(/\r?\n/).filter((l) => l.length > 0);
  const cmp = (a: string, b: string) =>
    caseSensitive ? a.localeCompare(b) : a.toLowerCase().localeCompare(b.toLowerCase());

  if (mode === 'az') lines.sort(cmp);
  else if (mode === 'za') lines.sort((a, b) => cmp(b, a));
  else if (mode === 'short') lines.sort((a, b) => a.length - b.length);
  else if (mode === 'long') lines.sort((a, b) => b.length - a.length);
  else if (mode === 'num-asc') lines.sort((a, b) => (parseFloat(a) || 0) - (parseFloat(b) || 0));
  else if (mode === 'num-desc') lines.sort((a, b) => (parseFloat(b) || 0) - (parseFloat(a) || 0));
  else {
    for (let i = lines.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [lines[i], lines[j]] = [lines[j], lines[i]];
    }
  }
  return lines.join('\n');
}

export function removeDuplicateLines(
  text: string,
  options: { caseSensitive: boolean; trim: boolean; keepEmpty: boolean },
): { output: string; removedCount: number; originalCount: number; uniqueCount: number } {
  const lines = text.split(/\r?\n/);
  const seen = new Set<string>();
  const kept: string[] = [];
  let removed = 0;

  for (const raw of lines) {
    const processed = options.trim ? raw.trim() : raw;
    if (!processed && !options.keepEmpty) {
      removed++;
      continue;
    }
    const key = options.caseSensitive ? processed : processed.toLowerCase();
    if (seen.has(key)) {
      removed++;
    } else {
      seen.add(key);
      kept.push(processed);
    }
  }
  return {
    output: kept.join('\n'),
    removedCount: removed,
    originalCount: lines.length,
    uniqueCount: kept.length,
  };
}

const LOREM_WORDS = [
  'lorem', 'ipsum', 'dolor', 'sit', 'amet', 'consectetur', 'adipiscing', 'elit', 'sed', 'do',
  'eiusmod', 'tempor', 'incididunt', 'ut', 'labore', 'et', 'dolore', 'magna', 'aliqua', 'enim',
  'ad', 'minim', 'veniam', 'quis', 'nostrud', 'exercitation', 'ullamco', 'laboris', 'nisi',
  'aliquip', 'ex', 'ea', 'commodo', 'consequat', 'duis', 'aute', 'irure', 'in', 'reprehenderit',
  'voluptate', 'velit', 'esse', 'cillum', 'fugiat', 'nulla', 'pariatur', 'excepteur', 'sint',
  'occaecat', 'cupidatat', 'non', 'proident', 'sunt', 'culpa', 'qui', 'officia', 'deserunt',
  'mollit', 'anim', 'id', 'est', 'laborum', 'integer', 'feugiat', 'scelerisque', 'varius',
  'morbi', 'nunc', 'faucibus', 'vitae', 'aliquet', 'nec', 'sagittis', 'orci', 'porta', 'bibendum',
];

function buildLoremSentence(wordCount: number, startClassic = false): string {
  const words: string[] = [];
  if (startClassic) {
    const lead = ['Lorem', 'ipsum', 'dolor', 'sit', 'amet,', 'consectetur', 'adipiscing', 'elit'];
    for (let i = 0; i < Math.min(wordCount, lead.length); i++) words.push(lead[i]);
  }
  let idx = 3;
  while (words.length < wordCount) {
    words.push(LOREM_WORDS[(idx * 7 + words.length * 13) % LOREM_WORDS.length]);
    idx++;
  }
  const sentence = words.join(' ');
  return sentence.charAt(0).toUpperCase() + sentence.slice(1) + '.';
}

export function generateLoremIpsum(
  type: 'paragraphs' | 'sentences' | 'words',
  count: number,
  startWithClassic = true,
): string {
  const safeCount = Math.max(1, Math.min(50, Math.round(count)));
  if (type === 'words') {
    const base = startWithClassic ? ['lorem', 'ipsum', 'dolor', 'sit', 'amet'] : [];
    const out = [...base];
    while (out.length < safeCount) {
      out.push(LOREM_WORDS[out.length % LOREM_WORDS.length]);
    }
    return out.slice(0, safeCount).join(' ');
  }
  if (type === 'sentences') {
    return Array.from({ length: safeCount }, (_, i) =>
      buildLoremSentence(11 + (i % 5) * 2, i === 0 && startWithClassic),
    ).join(' ');
  }
  return Array.from({ length: safeCount }, (_, p) => {
    const numS = 4 + (p % 2);
    return Array.from({ length: numS }, (_, s) =>
      buildLoremSentence(10 + ((p + s) % 6) * 2, p === 0 && s === 0 && startWithClassic),
    ).join(' ');
  }).join('\n\n');
}

export interface GrammarIssue {
  id: string;
  start: number;
  end: number;
  match: string;
  suggestion: string;
  category: 'Spelling' | 'Grammar' | 'Punctuation' | 'Style';
  message: string;
}

const SPELLING_MAP: Record<string, string> = {
  teh: 'the',
  adn: 'and',
  recieve: 'receive',
  beleive: 'believe',
  definately: 'definitely',
  seperate: 'separate',
  occured: 'occurred',
  untill: 'until',
  thier: 'their',
  wich: 'which',
  alot: 'a lot',
  wierd: 'weird',
  becuase: 'because',
  tommorow: 'tomorrow',
  goverment: 'government',
  enviroment: 'environment',
  accomodate: 'accommodate',
  neccessary: 'necessary',
  sucessful: 'successful',
  begining: 'beginning',
  adress: 'address',
  calender: 'calendar',
  arguement: 'argument',
  embarass: 'embarrass',
  existance: 'existence',
  freind: 'friend',
  guarentee: 'guarantee',
  independant: 'independent',
  knowlege: 'knowledge',
  maintenence: 'maintenance',
  occassion: 'occasion',
  publically: 'publicly',
  recomend: 'recommend',
  rythm: 'rhythm',
  succesful: 'successful',
  truely: 'truly',
  writen: 'written',
  dont: "don't",
  cant: "can't",
  wont: "won't",
  didnt: "didn't",
  doesnt: "doesn't",
  isnt: "isn't",
  arent: "aren't",
  wasnt: "wasn't",
  werent: "weren't",
  hasnt: "hasn't",
  havent: "haven't",
  couldnt: "couldn't",
  wouldnt: "wouldn't",
  shouldnt: "shouldn't",
  im: "I'm",
  ive: "I've",
};

function matchCase(source: string, replacement: string): string {
  if (source === source.toUpperCase() && source.length > 1) return replacement.toUpperCase();
  if (source[0] === source[0].toUpperCase()) return replacement.charAt(0).toUpperCase() + replacement.slice(1);
  return replacement;
}

export function checkGrammar(text: string): GrammarIssue[] {
  const issues: GrammarIssue[] = [];
  let seq = 0;

  // 1. Common misspellings & missing apostrophes
  const wordRegex = /\b([A-Za-z]+)\b/g;
  let m: RegExpExecArray | null;
  while ((m = wordRegex.exec(text)) !== null) {
    const raw = m[1];
    const lower = raw.toLowerCase();
    if (SPELLING_MAP[lower]) {
      issues.push({
        id: `g-${seq++}`,
        start: m.index,
        end: m.index + raw.length,
        match: raw,
        suggestion: matchCase(raw, SPELLING_MAP[lower]),
        category: 'Spelling',
        message: `Possible spelling or contraction issue: "${raw}" → "${matchCase(raw, SPELLING_MAP[lower])}"`,
      });
    } else if (raw === 'i') {
      issues.push({
        id: `g-${seq++}`,
        start: m.index,
        end: m.index + 1,
        match: 'i',
        suggestion: 'I',
        category: 'Grammar',
        message: 'The pronoun "I" should always be capitalized.',
      });
    }
  }

  // 2. Repeated consecutive words ("the the")
  const repeatRegex = /\b([A-Za-z]+)\s+\1\b/gi;
  while ((m = repeatRegex.exec(text)) !== null) {
    issues.push({
      id: `g-${seq++}`,
      start: m.index,
      end: m.index + m[0].length,
      match: m[0],
      suggestion: m[1],
      category: 'Grammar',
      message: `Repeated word "${m[1]}". Remove the duplicate.`,
    });
  }

  // 3. Indefinite article a/an mismatch (simple vowel/consonant heuristic)
  const aRegex = /\b([aA])\s+([aeiouAEIOU][a-z]+)\b/g;
  while ((m = aRegex.exec(text)) !== null) {
    const next = m[2].toLowerCase();
    if (/^(uni|use|eu|one|once)/.test(next)) continue;
    issues.push({
      id: `g-${seq++}`,
      start: m.index,
      end: m.index + m[0].length,
      match: m[0],
      suggestion: `${m[1]}n ${m[2]}`,
      category: 'Grammar',
      message: `Use "${m[1]}n" before the vowel sound in "${m[2]}".`,
    });
  }

  // 4. Double spaces inside sentences
  const doubleSpaceRegex = /[^\n ]( {2,})[^\n ]/g;
  while ((m = doubleSpaceRegex.exec(text)) !== null) {
    const start = m.index + 1;
    issues.push({
      id: `g-${seq++}`,
      start,
      end: start + m[1].length,
      match: m[1],
      suggestion: ' ',
      category: 'Punctuation',
      message: 'Multiple consecutive spaces detected.',
    });
  }

  // 5. Lowercase start of text or after sentence-ending punctuation
  const capRegex = /(?:^|[.!?]\s+)([a-z])/g;
  while ((m = capRegex.exec(text)) !== null) {
    const pos = m.index + m[0].length - 1;
    issues.push({
      id: `g-${seq++}`,
      start: pos,
      end: pos + 1,
      match: m[1],
      suggestion: m[1].toUpperCase(),
      category: 'Punctuation',
      message: 'Sentences should begin with a capital letter.',
    });
  }

  // 6. Common redundant phrases / style
  const styleChecks: [RegExp, string, string][] = [
    [/\bvery unique\b/gi, 'unique', '"Unique" is already absolute; consider removing "very".'],
    [/\bin order to\b/gi, 'to', 'Concise alternative: use "to" instead of "in order to".'],
    [/\bdue to the fact that\b/gi, 'because', 'Concise alternative: use "because".'],
    [/\bat this point in time\b/gi, 'now', 'Concise alternative: use "now".'],
  ];
  for (const [regex, replacement, message] of styleChecks) {
    while ((m = regex.exec(text)) !== null) {
      issues.push({
        id: `g-${seq++}`,
        start: m.index,
        end: m.index + m[0].length,
        match: m[0],
        suggestion: matchCase(m[0], replacement),
        category: 'Style',
        message,
      });
    }
  }

  // Sort by position and remove overlapping issues
  issues.sort((a, b) => a.start - b.start);
  const filtered: GrammarIssue[] = [];
  for (const issue of issues) {
    const prev = filtered[filtered.length - 1];
    if (!prev || issue.start >= prev.end) {
      filtered.push(issue);
    }
  }
  return filtered;
}

export function applyGrammarFixes(text: string, issues: GrammarIssue[]): string {
  const sorted = [...issues].sort((a, b) => b.start - a.start);
  let out = text;
  for (const issue of sorted) {
    out = out.slice(0, issue.start) + issue.suggestion + out.slice(issue.end);
  }
  return out;
}

export interface SimilarityResult {
  similarityPct: number;
  originalityPct: number;
  matchedPhrases: string[];
  repeatedSentences: string[];
  mode: 'reference' | 'internal';
}

function tokenizeNormalized(text: string): string[] {
  return text
    .replace(/\[[^\]]{0,24}\]/g, ' ')
    .replace(/[\u00A0\u2000-\u200B\u202F]/g, ' ')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

/**
 * Extracts up to 5 representative exact-phrase queries from user text so users can
 * verify copied passages directly on Google without relying on blocked client-side scraping.
 */
export function buildGoogleSearchPhrases(text: string, maxPhrases = 4): { phrase: string; url: string }[] {
  const cleaned = text
    .replace(/\[[^\]]{0,24}\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return [];

  const sentences = cleaned
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.replace(/^["'“”‘’]+|["'“”‘’]+$/g, '').trim())
    .filter((s) => s.split(/\s+/).length >= 5);

  const sourceList = sentences.length > 0 ? sentences : [cleaned];
  const seen = new Set<string>();
  const out: { phrase: string; url: string }[] = [];

  for (const s of sourceList) {
    if (out.length >= maxPhrases) break;
    const words = s.split(/\s+/).filter(Boolean);
    const snippet = words.slice(0, 12).join(' ').replace(/[.,;:!?]+$/, '');
    const key = snippet.toLowerCase();
    if (snippet.length < 18 || seen.has(key)) continue;
    seen.add(key);
    out.push({
      phrase: snippet,
      url: `https://www.google.com/search?q=${encodeURIComponent(`"${snippet}"`)}`,
    });
  }
  return out;
}

function buildShingles(tokens: string[], k = 4): Set<string> {
  const out = new Set<string>();
  if (tokens.length < k) {
    if (tokens.length > 0) out.add(tokens.join(' '));
    return out;
  }
  for (let i = 0; i <= tokens.length - k; i++) {
    out.add(tokens.slice(i, i + k).join(' '));
  }
  return out;
}

export function checkSimilarity(primaryText: string, referenceText = ''): SimilarityResult {
  const primaryTokens = tokenizeNormalized(primaryText);
  if (primaryTokens.length === 0) {
    return { similarityPct: 0, originalityPct: 100, matchedPhrases: [], repeatedSentences: [], mode: referenceText.trim() ? 'reference' : 'internal' };
  }

  if (referenceText.trim()) {
    const refTokens = tokenizeNormalized(referenceText);
    const k = Math.min(4, Math.max(2, Math.min(primaryTokens.length, refTokens.length)));
    const pShingles = buildShingles(primaryTokens, k);
    const rShingles = buildShingles(refTokens, k);

    let overlap = 0;
    const matched: string[] = [];
    for (const sh of pShingles) {
      if (rShingles.has(sh)) {
        overlap++;
        if (matched.length < 20) matched.push(sh);
      }
    }
    const similarityPct = pShingles.size > 0 ? Math.min(100, Math.round((overlap / pShingles.size) * 100)) : 0;
    return {
      similarityPct,
      originalityPct: Math.max(0, 100 - similarityPct),
      matchedPhrases: matched,
      repeatedSentences: [],
      mode: 'reference',
    };
  }

  // Internal duplication / self-plagiarism check using 4-word shingles & repeated sentences
  const seenShingles = new Map<string, number>();
  const k = Math.min(4, Math.max(2, primaryTokens.length));
  const totalShingles = Math.max(1, primaryTokens.length - k + 1);
  for (let i = 0; i <= primaryTokens.length - k; i++) {
    const sh = primaryTokens.slice(i, i + k).join(' ');
    seenShingles.set(sh, (seenShingles.get(sh) || 0) + 1);
  }
  const matchedPhrases = Array.from(seenShingles.entries())
    .filter(([, count]) => count > 1)
    .map(([phrase]) => phrase)
    .slice(0, 15);

  const dupCount = Array.from(seenShingles.values()).reduce((sum, c) => sum + (c > 1 ? c - 1 : 0), 0);
  const sentences = primaryText
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 8);
  const seenSent = new Set<string>();
  const repeatedSentences: string[] = [];
  for (const s of sentences) {
    const norm = s.toLowerCase().replace(/\s+/g, ' ');
    if (seenSent.has(norm) && !repeatedSentences.includes(s)) {
      repeatedSentences.push(s);
    }
    seenSent.add(norm);
  }

  const similarityPct = Math.min(100, Math.round((dupCount / totalShingles) * 100));
  return {
    similarityPct,
    originalityPct: Math.max(0, 100 - similarityPct),
    matchedPhrases,
    repeatedSentences,
    mode: 'internal',
  };
}
