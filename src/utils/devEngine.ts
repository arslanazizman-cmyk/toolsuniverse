import { md5Hex } from './pdfEncrypt';

export interface JsonValidationResult {
  valid: boolean;
  error?: string;
  formatted?: string;
  stats?: { type: string; keys: number; depth: number; sizeBytes: number };
}

function measureJsonDepth(value: unknown): number {
  if (value === null || typeof value !== 'object') return 0;
  if (Array.isArray(value)) {
    return 1 + value.reduce((max, item) => Math.max(max, measureJsonDepth(item)), 0);
  }
  const vals = Object.values(value as Record<string, unknown>);
  return 1 + vals.reduce<number>((max, item) => Math.max(max, measureJsonDepth(item)), 0);
}

function countJsonKeys(value: unknown): number {
  if (value === null || typeof value !== 'object') return 0;
  if (Array.isArray(value)) return value.reduce((sum, item) => sum + countJsonKeys(item), 0);
  const entries = Object.entries(value as Record<string, unknown>);
  return entries.length + entries.reduce((sum, [, v]) => sum + countJsonKeys(v), 0);
}

export function validateJson(raw: string, indent: number | '\t' = 2): JsonValidationResult {
  if (!raw.trim()) return { valid: false, error: 'Please paste JSON data to validate.' };
  try {
    const parsed = JSON.parse(raw);
    const formatted = JSON.stringify(parsed, null, indent);
    const type = Array.isArray(parsed) ? 'Array' : parsed === null ? 'Null' : typeof parsed;
    return {
      valid: true,
      formatted,
      stats: {
        type: type.charAt(0).toUpperCase() + type.slice(1),
        keys: countJsonKeys(parsed),
        depth: measureJsonDepth(parsed),
        sizeBytes: new TextEncoder().encode(raw).length,
      },
    };
  } catch (err) {
    return {
      valid: false,
      error: err instanceof Error ? err.message : 'Invalid JSON syntax.',
    };
  }
}

export function minifyJson(raw: string): string {
  return JSON.stringify(JSON.parse(raw));
}

const VOID_HTML_TAGS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr',
]);

export function formatHtml(html: string, indentUnit = '  '): string {
  const tokens = html
    .replace(/>\s+</g, '><')
    .trim()
    .split(/(<[^>]+>)/g)
    .filter((t) => t.trim().length > 0);
  let level = 0;
  const lines: string[] = [];

  for (const raw of tokens) {
    const token = raw.trim();
    if (token.startsWith('</')) {
      level = Math.max(0, level - 1);
      lines.push(indentUnit.repeat(level) + token);
    } else if (token.startsWith('<')) {
      lines.push(indentUnit.repeat(level) + token);
      const tagMatch = token.match(/^<([a-zA-Z0-9-]+)/);
      const tagName = tagMatch?.[1].toLowerCase() || '';
      const isSelfClosing = token.endsWith('/>') || token.startsWith('<!') || token.startsWith('<?') || VOID_HTML_TAGS.has(tagName);
      if (!isSelfClosing) level++;
    } else {
      lines.push(indentUnit.repeat(level) + token);
    }
  }
  return lines.join('\n');
}

export function minifyHtml(html: string): string {
  return html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/>\s+</g, '><')
    .trim();
}

export function formatCss(css: string, indentUnit = '  '): string {
  let clean = css
    .replace(/\/\*[\s\S]*?\*\//g, (m) => `\n${m}\n`)
    .replace(/\s+/g, ' ')
    .replace(/\s*\{\s*/g, ' {\n')
    .replace(/\s*\}\s*/g, '\n}\n\n')
    .replace(/\s*;\s*/g, ';\n')
    .trim();

  let level = 0;
  const out: string[] = [];
  for (const rawLine of clean.split('\n')) {
    const line = rawLine.trim();
    if (!line) {
      if (out[out.length - 1] !== '') out.push('');
      continue;
    }
    if (line.startsWith('}')) level = Math.max(0, level - 1);
    out.push(indentUnit.repeat(level) + line);
    if (line.endsWith('{')) level++;
  }
  return out.join('\n').trim();
}

export function minifyCss(css: string): string {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,>+~])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();
}

export function formatJs(code: string, indentUnit = '  '): string {
  let out = '';
  let level = 0;
  let inStr: string | null = null;
  let escaped = false;

  const src = code.replace(/\r\n/g, '\n').trim();
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inStr) {
      out += ch;
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === inStr) inStr = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      inStr = ch;
      out += ch;
      continue;
    }
    if (ch === '{') {
      level++;
      out = out.trimEnd() + ' {\n' + indentUnit.repeat(level);
    } else if (ch === '}') {
      level = Math.max(0, level - 1);
      out = out.trimEnd() + '\n' + indentUnit.repeat(level) + '}';
      const next = src[i + 1];
      if (next && next !== ';' && next !== ',' && next !== ')' && next !== '\n') {
        out += '\n' + indentUnit.repeat(level);
      }
    } else if (ch === ';') {
      out += ';\n' + indentUnit.repeat(level);
    } else if (ch === '\n') {
      if (!out.endsWith('\n' + indentUnit.repeat(level)) && !out.endsWith('\n')) {
        out += '\n' + indentUnit.repeat(level);
      }
    } else {
      out += ch;
    }
  }
  return out
    .split('\n')
    .map((l) => l.trimEnd())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function minifyJs(code: string): string {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|\s)\/\/.*$/gm, '$1')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}();,=:+\-*/<>?&|])\s*/g, '$1')
    .trim();
}

export function encodeBase64Utf8(input: string, urlSafe = false): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  let encoded = btoa(binary);
  if (urlSafe) encoded = encoded.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return encoded;
}

export function decodeBase64Utf8(input: string): string {
  let clean = input.trim().replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  while (clean.length % 4 !== 0) clean += '=';
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

export function generatePassword(options: {
  length: number;
  upper: boolean;
  lower: boolean;
  numbers: boolean;
  symbols: boolean;
  excludeSimilar: boolean;
}): { password: string; entropyBits: number; strength: 'Weak' | 'Fair' | 'Strong' | 'Very Strong' } {
  let upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let lower = 'abcdefghijklmnopqrstuvwxyz';
  let numbers = '0123456789';
  let symbols = '!@#$%^&*()-_=+[]{}|;:,.<>?';

  if (options.excludeSimilar) {
    upper = upper.replace(/[IO]/g, '');
    lower = lower.replace(/[ilo]/g, '');
    numbers = numbers.replace(/[01]/g, '');
  }

  let pool = '';
  const guaranteed: string[] = [];
  const randomChar = (set: string) => {
    const arr = new Uint32Array(1);
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      crypto.getRandomValues(arr);
    } else {
      arr[0] = Math.floor(Math.random() * 0xffffffff);
    }
    return set[arr[0] % set.length];
  };

  if (options.upper) { pool += upper; guaranteed.push(randomChar(upper)); }
  if (options.lower) { pool += lower; guaranteed.push(randomChar(lower)); }
  if (options.numbers) { pool += numbers; guaranteed.push(randomChar(numbers)); }
  if (options.symbols) { pool += symbols; guaranteed.push(randomChar(symbols)); }

  if (!pool) throw new Error('Select at least one character type.');

  const len = Math.max(4, Math.min(128, options.length));
  const chars = [...guaranteed];
  while (chars.length < len) chars.push(randomChar(pool));

  // Fisher-Yates shuffle
  for (let i = chars.length - 1; i > 0; i--) {
    const arr = new Uint32Array(1);
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      crypto.getRandomValues(arr);
    } else {
      arr[0] = Math.floor(Math.random() * 0xffffffff);
    }
    const j = arr[0] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }

  const password = chars.slice(0, len).join('');
  const entropyBits = Math.round(len * Math.log2(pool.length));
  const strength =
    entropyBits < 40 ? 'Weak' : entropyBits < 60 ? 'Fair' : entropyBits < 85 ? 'Strong' : 'Very Strong';
  return { password, entropyBits, strength };
}

export function generateUuidV4(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function crc32Hex(input: Uint8Array): string {
  let crc = 0xffffffff;
  for (let i = 0; i < input.length; i++) {
    crc ^= input[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return ((crc ^ 0xffffffff) >>> 0).toString(16).padStart(8, '0');
}

export async function computeAllHashes(text: string): Promise<Record<string, string>> {
  const bytes = new TextEncoder().encode(text);
  const digestHex = async (algo: string) => {
    const buf = await crypto.subtle.digest(algo, bytes);
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  };
  const [sha1, sha256, sha384, sha512] = await Promise.all([
    digestHex('SHA-1'),
    digestHex('SHA-256'),
    digestHex('SHA-384'),
    digestHex('SHA-512'),
  ]);
  return {
    MD5: md5Hex(text),
    CRC32: crc32Hex(bytes),
    'SHA-1': sha1,
    'SHA-256': sha256,
    'SHA-384': sha384,
    'SHA-512': sha512,
  };
}

export function hexToColorModels(hexInput: string) {
  const clean = hexInput.trim().replace('#', '');
  const full = clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    throw new Error('Enter a valid 6-digit HEX color like #D71920.');
  }
  const num = parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;

  // HSL
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (d !== 0) {
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
  }

  // CMYK
  const k = 1 - Math.max(rn, gn, bn);
  const c = k === 1 ? 0 : (1 - rn - k) / (1 - k);
  const m = k === 1 ? 0 : (1 - gn - k) / (1 - k);
  const y = k === 1 ? 0 : (1 - bn - k) / (1 - k);

  // Relative luminance (WCAG 2.1)
  const lumChannel = (v: number) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  const L = 0.2126 * lumChannel(rn) + 0.7152 * lumChannel(gn) + 0.0722 * lumChannel(bn);
  const contrastWhite = (1.05) / (L + 0.05);
  const contrastDark = (L + 0.05) / (0.0331 + 0.05); // #333333 approx luminance

  return {
    hex: `#${full.toUpperCase()}`,
    rgb: `rgb(${r}, ${g}, ${b})`,
    hsl: `hsl(${Math.round(h)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`,
    cmyk: `cmyk(${Math.round(c * 100)}%, ${Math.round(m * 100)}%, ${Math.round(y * 100)}%, ${Math.round(k * 100)}%)`,
    contrastWhite: Number(contrastWhite.toFixed(2)),
    contrastDark: Number(contrastDark.toFixed(2)),
  };
}
