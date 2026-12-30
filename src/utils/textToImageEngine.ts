export interface TextImagePreset {
  id: string;
  label: string;
  ratio: string;
  width: number;
  height: number;
}

export interface TextImageTheme {
  id: string;
  label: string;
  bgMode: 'solid' | 'gradient';
  bgColor: string;
  bgColor2: string;
  gradientAngle: number;
  textColor: string;
  accentColor: string;
  showFrame: boolean;
}

export type TextImageFont =
  | 'Plus Jakarta Sans'
  | 'DM Sans'
  | 'Georgia'
  | 'JetBrains Mono';

export interface TextToImageOptions {
  text: string;
  subtitle: string;
  width: number;
  height: number;
  bgMode: 'solid' | 'gradient' | 'image';
  bgColor: string;
  bgColor2: string;
  gradientAngle: number;
  textColor: string;
  accentColor: string;
  fontFamily: TextImageFont;
  fontSize: number;
  bold: boolean;
  lineHeight: number;
  align: 'left' | 'center' | 'right';
  verticalAlign: 'top' | 'middle' | 'bottom';
  padding: number;
  showFrame: boolean;
  overlayOpacity: number;
  bgImage?: HTMLImageElement | null;
}

export const TEXT_IMAGE_PRESETS: TextImagePreset[] = [
  { id: 'square', label: 'Square Post', ratio: '1:1', width: 1080, height: 1080 },
  { id: 'social-og', label: 'Social Card', ratio: '1.9:1', width: 1200, height: 630 },
  { id: 'wide', label: 'Wide Banner', ratio: '16:9', width: 1280, height: 720 },
  { id: 'portrait', label: 'Portrait', ratio: '4:5', width: 1080, height: 1350 },
  { id: 'story', label: 'Vertical Story', ratio: '9:16', width: 1080, height: 1920 },
  { id: 'header', label: 'Compact Header', ratio: '2:1', width: 800, height: 400 },
];

export const TEXT_IMAGE_THEMES: TextImageTheme[] = [
  {
    id: 'brand-red',
    label: 'Brand Red',
    bgMode: 'gradient',
    bgColor: '#D71920',
    bgColor2: '#8B0B12',
    gradientAngle: 135,
    textColor: '#FFFFFF',
    accentColor: '#FFD6D8',
    showFrame: true,
  },
  {
    id: 'editorial-white',
    label: 'Editorial White',
    bgMode: 'solid',
    bgColor: '#FFFFFF',
    bgColor2: '#F5F5F5',
    gradientAngle: 135,
    textColor: '#1A1A1A',
    accentColor: '#D71920',
    showFrame: true,
  },
  {
    id: 'midnight',
    label: 'Midnight Slate',
    bgMode: 'gradient',
    bgColor: '#1E293B',
    bgColor2: '#0F172A',
    gradientAngle: 145,
    textColor: '#F8FAFC',
    accentColor: '#F87171',
    showFrame: false,
  },
  {
    id: 'ocean',
    label: 'Ocean Blue',
    bgMode: 'gradient',
    bgColor: '#0369A1',
    bgColor2: '#0F172A',
    gradientAngle: 135,
    textColor: '#FFFFFF',
    accentColor: '#7DD3FC',
    showFrame: false,
  },
  {
    id: 'warm-sunset',
    label: 'Warm Sunset',
    bgMode: 'gradient',
    bgColor: '#EA580C',
    bgColor2: '#BE123C',
    gradientAngle: 135,
    textColor: '#FFFFFF',
    accentColor: '#FED7AA',
    showFrame: false,
  },
  {
    id: 'mint-fresh',
    label: 'Clean Forest',
    bgMode: 'gradient',
    bgColor: '#0F766E',
    bgColor2: '#064E3B',
    gradientAngle: 135,
    textColor: '#FFFFFF',
    accentColor: '#99F6E4',
    showFrame: true,
  },
];

export const TEXT_IMAGE_FONTS: { id: TextImageFont; label: string; stack: string }[] = [
  { id: 'Plus Jakarta Sans', label: 'Plus Jakarta Sans (Display)', stack: '"Plus Jakarta Sans", system-ui, sans-serif' },
  { id: 'DM Sans', label: 'DM Sans (Clean Body)', stack: '"DM Sans", system-ui, sans-serif' },
  { id: 'Georgia', label: 'Georgia (Classic Serif)', stack: 'Georgia, "Times New Roman", serif' },
  { id: 'JetBrains Mono', label: 'JetBrains Mono (Code)', stack: '"JetBrains Mono", ui-monospace, monospace' },
];

/**
 * Word-wraps multi-paragraph text deterministically within maxWidth using the
 * supplied text measurement callback. Handles explicit newlines and breaks
 * single words that exceed maxWidth.
 */
export function wrapTextLines(
  text: string,
  maxWidth: number,
  measureWidth: (s: string) => number,
): string[] {
  const safeMax = Math.max(1, maxWidth);
  const paragraphs = text.replace(/\r\n/g, '\n').split('\n');
  const lines: string[] = [];

  for (const rawPara of paragraphs) {
    const para = rawPara.trimEnd();
    if (!para.trim()) {
      lines.push('');
      continue;
    }

    const words = para.split(/\s+/);
    let current = '';

    for (const word of words) {
      if (!word) continue;
      const candidate = current ? `${current} ${word}` : word;
      if (measureWidth(candidate) <= safeMax) {
        current = candidate;
        continue;
      }

      if (current) {
        lines.push(current);
        current = '';
      }

      if (measureWidth(word) <= safeMax) {
        current = word;
        continue;
      }

      // Break unusually long word character-by-character so it never clips
      let chunk = '';
      for (const ch of word) {
        const nextChunk = chunk + ch;
        if (chunk && measureWidth(nextChunk) > safeMax) {
          lines.push(chunk);
          chunk = ch;
        } else {
          chunk = nextChunk;
        }
      }
      current = chunk;
    }

    if (current) {
      lines.push(current);
    }
  }

  return lines.length > 0 ? lines : [''];
}

export function sanitizeImageFilename(name: string): string {
  const cleaned = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'tools-universe-text-image';
}

function getFontStack(fontFamily: TextImageFont): string {
  return TEXT_IMAGE_FONTS.find((f) => f.id === fontFamily)?.stack || '"Plus Jakarta Sans", system-ui, sans-serif';
}

export function renderTextToCanvas(
  canvas: HTMLCanvasElement,
  options: TextToImageOptions,
): void {
  const width = Math.max(200, Math.min(4096, Math.round(options.width)));
  const height = Math.max(200, Math.min(4096, Math.round(options.height)));
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // 1. Background fill
  if (options.bgMode === 'image' && options.bgImage) {
    ctx.fillStyle = options.bgColor;
    ctx.fillRect(0, 0, width, height);
    const img = options.bgImage;
    const scale = Math.max(width / img.naturalWidth, height / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, (width - dw) / 2, (height - dh) / 2, dw, dh);

    if (options.overlayOpacity > 0) {
      const clamped = Math.max(0, Math.min(0.92, options.overlayOpacity));
      ctx.fillStyle = `rgba(15, 23, 42, ${clamped})`;
      ctx.fillRect(0, 0, width, height);
    }
  } else if (options.bgMode === 'gradient') {
    const rad = ((options.gradientAngle - 90) * Math.PI) / 180;
    const cx = width / 2;
    const cy = height / 2;
    const halfLen = (Math.abs(width * Math.cos(rad)) + Math.abs(height * Math.sin(rad))) / 2;
    const grad = ctx.createLinearGradient(
      cx - Math.cos(rad) * halfLen,
      cy - Math.sin(rad) * halfLen,
      cx + Math.cos(rad) * halfLen,
      cy + Math.sin(rad) * halfLen,
    );
    grad.addColorStop(0, options.bgColor);
    grad.addColorStop(1, options.bgColor2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  } else {
    ctx.fillStyle = options.bgColor;
    ctx.fillRect(0, 0, width, height);
  }

  // 2. Optional crisp inset border frame
  const pad = Math.max(24, Math.min(Math.min(width, height) * 0.25, options.padding));
  if (options.showFrame) {
    const inset = Math.max(18, Math.round(pad * 0.42));
    ctx.save();
    ctx.strokeStyle = options.accentColor;
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = Math.max(2, Math.round(Math.min(width, height) * 0.004));
    ctx.strokeRect(inset, inset, width - inset * 2, height - inset * 2);
    ctx.restore();
  }

  // 3. Measure & wrap text + optional subtitle
  const maxTextWidth = Math.max(80, width - pad * 2);
  const stack = getFontStack(options.fontFamily);
  const weight = options.bold ? 800 : 500;
  const fontSize = Math.max(18, Math.min(200, options.fontSize));
  const linePx = fontSize * Math.max(1.05, Math.min(2.2, options.lineHeight));

  ctx.font = `${weight} ${fontSize}px ${stack}`;
  const mainText = options.text.trim().length > 0 ? options.text : 'Your text appears here';
  const mainLines = wrapTextLines(mainText, maxTextWidth, (s) => ctx.measureText(s).width);

  const subText = options.subtitle.trim();
  const subFontSize = Math.max(14, Math.round(fontSize * 0.42));
  const subLinePx = subFontSize * 1.4;
  let subLines: string[] = [];
  if (subText) {
    ctx.font = `600 ${subFontSize}px ${stack}`;
    subLines = wrapTextLines(subText, maxTextWidth, (s) => ctx.measureText(s).width);
  }

  const barGap = subLines.length > 0 ? Math.max(20, Math.round(fontSize * 0.45)) : 0;
  const barHeight = subLines.length > 0 ? Math.max(4, Math.round(fontSize * 0.08)) : 0;
  const subGap = subLines.length > 0 ? Math.max(18, Math.round(fontSize * 0.35)) : 0;

  const mainBlockH = mainLines.length * linePx;
  const subBlockH = subLines.length * subLinePx;
  const totalBlockH = mainBlockH + barGap + barHeight + subGap + subBlockH;

  let startY: number;
  if (options.verticalAlign === 'top') {
    startY = pad;
  } else if (options.verticalAlign === 'bottom') {
    startY = Math.max(pad, height - pad - totalBlockH);
  } else {
    startY = Math.max(pad, (height - totalBlockH) / 2);
  }

  const anchorX =
    options.align === 'left'
      ? pad
      : options.align === 'right'
        ? width - pad
        : width / 2;

  ctx.textAlign = options.align;
  ctx.textBaseline = 'top';
  ctx.fillStyle = options.textColor;
  ctx.font = `${weight} ${fontSize}px ${stack}`;

  let y = startY;
  for (const line of mainLines) {
    if (line) {
      ctx.fillText(line, anchorX, y, maxTextWidth);
    }
    y += linePx;
  }

  // 4. Optional accent divider & subtitle
  if (subLines.length > 0) {
    y += barGap;
    const barW = Math.min(maxTextWidth * 0.28, 96);
    const barX =
      options.align === 'left'
        ? pad
        : options.align === 'right'
          ? width - pad - barW
          : (width - barW) / 2;
    ctx.fillStyle = options.accentColor;
    ctx.fillRect(barX, y, barW, barHeight);
    y += barHeight + subGap;

    ctx.fillStyle = options.textColor;
    ctx.globalAlpha = 0.85;
    ctx.font = `600 ${subFontSize}px ${stack}`;
    for (const line of subLines) {
      ctx.fillText(line, anchorX, y, maxTextWidth);
      y += subLinePx;
    }
    ctx.globalAlpha = 1;
  }
}
