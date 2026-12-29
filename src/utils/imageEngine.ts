export interface LoadedImage {
  img: HTMLImageElement;
  url: string;
  width: number;
  height: number;
  size: number;
  name: string;
  type: string;
}

export async function loadImageFile(file: File): Promise<LoadedImage> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please upload a valid image file (JPG, PNG, WebP, GIF, or BMP).');
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Unable to decode image "${file.name}".`));
      el.src = url;
    });
    return {
      img,
      url,
      width: img.naturalWidth,
      height: img.naturalHeight,
      size: file.size,
      name: file.name,
      type: file.type,
    };
  } catch (err) {
    URL.revokeObjectURL(url);
    throw err;
  }
}

export async function canvasToBlob(
  canvas: HTMLCanvasElement,
  mime: 'image/jpeg' | 'image/png' | 'image/webp',
  quality = 0.85,
): Promise<{ blob: Blob; dataUrl: string }> {
  const q = mime === 'image/png' ? undefined : Math.min(1, Math.max(0.05, quality));
  const dataUrl = canvas.toDataURL(mime, q);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Failed to export image.'))),
      mime,
      q,
    );
  });
  return { blob, dataUrl };
}

export function extForMime(mime: string): string {
  if (mime === 'image/png') return 'png';
  if (mime === 'image/webp') return 'webp';
  return 'jpg';
}

export async function compressImage(
  loaded: LoadedImage,
  options: { quality: number; maxWidth: number; mime: 'image/jpeg' | 'image/webp' | 'image/png' },
): Promise<{ blob: Blob; dataUrl: string; width: number; height: number }> {
  const scale = options.maxWidth > 0 && loaded.width > options.maxWidth ? options.maxWidth / loaded.width : 1;
  const width = Math.max(1, Math.round(loaded.width * scale));
  const height = Math.max(1, Math.round(loaded.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable.');
  if (options.mime === 'image/jpeg') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(loaded.img, 0, 0, width, height);
  const res = await canvasToBlob(canvas, options.mime, options.quality);
  return { ...res, width, height };
}

export async function resizeImage(
  loaded: LoadedImage,
  width: number,
  height: number,
  mime: 'image/jpeg' | 'image/png' | 'image/webp',
  quality = 0.92,
): Promise<{ blob: Blob; dataUrl: string; width: number; height: number }> {
  const w = Math.max(1, Math.min(8000, Math.round(width)));
  const h = Math.max(1, Math.min(8000, Math.round(height)));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable.');
  if (mime === 'image/jpeg') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(loaded.img, 0, 0, w, h);
  const res = await canvasToBlob(canvas, mime, quality);
  return { ...res, width: w, height: h };
}

export async function cropImage(
  loaded: LoadedImage,
  cropPct: { x: number; y: number; w: number; h: number },
  mime: 'image/jpeg' | 'image/png' | 'image/webp',
  quality = 0.92,
): Promise<{ blob: Blob; dataUrl: string; width: number; height: number }> {
  const sx = Math.round((cropPct.x / 100) * loaded.width);
  const sy = Math.round((cropPct.y / 100) * loaded.height);
  const sw = Math.max(1, Math.round((cropPct.w / 100) * loaded.width));
  const sh = Math.max(1, Math.round((cropPct.h / 100) * loaded.height));
  const canvas = document.createElement('canvas');
  canvas.width = sw;
  canvas.height = sh;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable.');
  if (mime === 'image/jpeg') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, sw, sh);
  }
  ctx.drawImage(loaded.img, sx, sy, sw, sh, 0, 0, sw, sh);
  const res = await canvasToBlob(canvas, mime, quality);
  return { ...res, width: sw, height: sh };
}

export async function convertImageFormat(
  loaded: LoadedImage,
  targetMime: 'image/jpeg' | 'image/png' | 'image/webp',
  quality = 0.9,
  bgColor = '#FFFFFF',
): Promise<{ blob: Blob; dataUrl: string }> {
  const canvas = document.createElement('canvas');
  canvas.width = loaded.width;
  canvas.height = loaded.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable.');
  if (targetMime === 'image/jpeg') {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(loaded.img, 0, 0);
  return canvasToBlob(canvas, targetMime, quality);
}

export async function rotateImage(
  loaded: LoadedImage,
  angleDeg: number,
  bgColor = '#FFFFFF',
  mime: 'image/png' | 'image/jpeg' = 'image/png',
): Promise<{ blob: Blob; dataUrl: string; width: number; height: number }> {
  const rad = (angleDeg * Math.PI) / 180;
  const sin = Math.abs(Math.sin(rad));
  const cos = Math.abs(Math.cos(rad));
  const w = Math.max(1, Math.round(loaded.width * cos + loaded.height * sin));
  const h = Math.max(1, Math.round(loaded.width * sin + loaded.height * cos));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable.');
  if (mime === 'image/jpeg') {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.translate(w / 2, h / 2);
  ctx.rotate(rad);
  ctx.drawImage(loaded.img, -loaded.width / 2, -loaded.height / 2);
  const res = await canvasToBlob(canvas, mime, 0.92);
  return { ...res, width: w, height: h };
}

export async function flipImage(
  loaded: LoadedImage,
  flipH: boolean,
  flipV: boolean,
  mime: 'image/png' | 'image/jpeg' = 'image/png',
): Promise<{ blob: Blob; dataUrl: string }> {
  const canvas = document.createElement('canvas');
  canvas.width = loaded.width;
  canvas.height = loaded.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable.');
  if (mime === 'image/jpeg') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.translate(flipH ? canvas.width : 0, flipV ? canvas.height : 0);
  ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
  ctx.drawImage(loaded.img, 0, 0);
  return canvasToBlob(canvas, mime, 0.92);
}

export async function enlargeImage(
  loaded: LoadedImage,
  factor: number,
  sharpen: boolean,
): Promise<{ blob: Blob; dataUrl: string; width: number; height: number }> {
  const w = Math.min(6000, Math.round(loaded.width * factor));
  const h = Math.min(6000, Math.round(loaded.height * factor));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable.');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(loaded.img, 0, 0, w, h);

  if (sharpen) {
    // Mild unsharp mask convolution kernel
    const imgData = ctx.getImageData(0, 0, w, h);
    const src = new Uint8ClampedArray(imgData.data);
    const dst = imgData.data;
    const kernel = [0, -0.4, 0, -0.4, 2.6, -0.4, 0, -0.4, 0];
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = (y * w + x) * 4;
        for (let c = 0; c < 3; c++) {
          let sum = 0;
          sum += src[((y - 1) * w + (x - 1)) * 4 + c] * kernel[0];
          sum += src[((y - 1) * w + x) * 4 + c] * kernel[1];
          sum += src[((y - 1) * w + (x + 1)) * 4 + c] * kernel[2];
          sum += src[(y * w + (x - 1)) * 4 + c] * kernel[3];
          sum += src[idx + c] * kernel[4];
          sum += src[(y * w + (x + 1)) * 4 + c] * kernel[5];
          sum += src[((y + 1) * w + (x - 1)) * 4 + c] * kernel[6];
          sum += src[((y + 1) * w + x) * 4 + c] * kernel[7];
          sum += src[((y + 1) * w + (x + 1)) * 4 + c] * kernel[8];
          dst[idx + c] = Math.min(255, Math.max(0, Math.round(sum)));
        }
      }
    }
    ctx.putImageData(imgData, 0, 0);
  }
  const res = await canvasToBlob(canvas, 'image/png');
  return { ...res, width: w, height: h };
}

export async function grayscaleImage(
  loaded: LoadedImage,
  intensity = 100,
  contrast = 100,
): Promise<{ blob: Blob; dataUrl: string }> {
  const canvas = document.createElement('canvas');
  canvas.width = loaded.width;
  canvas.height = loaded.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable.');
  ctx.filter = `grayscale(${intensity}%) contrast(${contrast}%)`;
  ctx.drawImage(loaded.img, 0, 0);
  return canvasToBlob(canvas, 'image/png');
}

export async function removeSolidBackground(
  loaded: LoadedImage,
  options: {
    targetHex: string;
    tolerance: number; // 0 - 100
    feather: number; // 0 - 30
    edgeOnly: boolean;
  },
): Promise<{ blob: Blob; dataUrl: string }> {
  const canvas = document.createElement('canvas');
  // Limit very huge images slightly for snappy processing
  const maxDim = 1800;
  const scale = Math.max(loaded.width, loaded.height) > maxDim ? maxDim / Math.max(loaded.width, loaded.height) : 1;
  const w = Math.max(1, Math.round(loaded.width * scale));
  const h = Math.max(1, Math.round(loaded.height * scale));
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable.');
  ctx.drawImage(loaded.img, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  const cleanHex = options.targetHex.replace('#', '');
  const hexNum = parseInt(cleanHex, 16);
  const tr = (hexNum >> 16) & 255;
  const tg = (hexNum >> 8) & 255;
  const tb = hexNum & 255;
  const maxDist = (options.tolerance / 100) * 441.67; // sqrt(255^2 * 3)
  const featherRange = Math.max(1, (options.feather / 100) * 200);

  const colorDist = (idx: number) => {
    const dr = data[idx] - tr;
    const dg = data[idx + 1] - tg;
    const db = data[idx + 2] - tb;
    return Math.sqrt(dr * dr + dg * dg + db * db);
  };

  if (options.edgeOnly) {
    // BFS flood fill from the 4 corners & image border
    const visited = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);
    let head = 0;
    let tail = 0;

    const push = (x: number, y: number) => {
      if (x < 0 || x >= w || y < 0 || y >= h) return;
      const p = y * w + x;
      if (visited[p]) return;
      visited[p] = 1;
      const d = colorDist(p * 4);
      if (d <= maxDist + featherRange) {
        queue[tail++] = p;
      }
    };

    for (let x = 0; x < w; x++) {
      push(x, 0);
      push(x, h - 1);
    }
    for (let y = 0; y < h; y++) {
      push(0, y);
      push(w - 1, y);
    }

    while (head < tail) {
      const p = queue[head++];
      const idx = p * 4;
      const d = colorDist(idx);
      if (d <= maxDist) {
        data[idx + 3] = 0;
      } else {
        const alphaScale = (d - maxDist) / featherRange;
        data[idx + 3] = Math.min(data[idx + 3], Math.round(alphaScale * 255));
      }
      const x = p % w;
      const y = (p - x) / w;
      if (d <= maxDist) {
        push(x + 1, y);
        push(x - 1, y);
        push(x, y + 1);
        push(x, y - 1);
      }
    }
  } else {
    for (let i = 0; i < data.length; i += 4) {
      const d = colorDist(i);
      if (d <= maxDist) {
        data[i + 3] = 0;
      } else if (d <= maxDist + featherRange) {
        const alphaScale = (d - maxDist) / featherRange;
        data[i + 3] = Math.min(data[i + 3], Math.round(alphaScale * 255));
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvasToBlob(canvas, 'image/png');
}

export interface PassportPreset {
  id: string;
  label: string;
  widthPx: number; // at 300 DPI
  heightPx: number;
  physical: string;
}

export const PASSPORT_PRESETS: PassportPreset[] = [
  { id: 'us', label: 'US Passport / Visa', widthPx: 600, heightPx: 600, physical: '2 × 2 in (51 × 51 mm)' },
  { id: 'eu', label: 'UK / EU / Schengen', widthPx: 413, heightPx: 531, physical: '35 × 45 mm' },
  { id: 'pk', label: 'Pakistan / India', widthPx: 413, heightPx: 531, physical: '35 × 45 mm' },
  { id: 'ca', label: 'Canada Passport', widthPx: 591, heightPx: 827, physical: '50 × 70 mm' },
  { id: 'jp', label: 'Japan / China', widthPx: 390, heightPx: 567, physical: '33 × 48 mm' },
];

export async function generatePassportPhoto(
  loaded: LoadedImage,
  preset: PassportPreset,
  options: {
    bgColor: string;
    zoom: number; // 1.0 - 2.5
    offsetX: number; // -50 to 50 %
    offsetY: number; // -50 to 50 %
    sheet4x6: boolean;
  },
): Promise<{ blob: Blob; dataUrl: string; width: number; height: number }> {
  const single = document.createElement('canvas');
  single.width = preset.widthPx;
  single.height = preset.heightPx;
  const sctx = single.getContext('2d');
  if (!sctx) throw new Error('Canvas unavailable.');

  sctx.fillStyle = options.bgColor;
  sctx.fillRect(0, 0, single.width, single.height);

  // Cover-fit with zoom and user offset
  const baseScale = Math.max(single.width / loaded.width, single.height / loaded.height);
  const scale = baseScale * options.zoom;
  const drawW = loaded.width * scale;
  const drawH = loaded.height * scale;
  const dx = (single.width - drawW) / 2 + (options.offsetX / 100) * single.width * 0.5;
  const dy = (single.height - drawH) / 2 + (options.offsetY / 100) * single.height * 0.5;
  sctx.imageSmoothingEnabled = true;
  sctx.imageSmoothingQuality = 'high';
  sctx.drawImage(loaded.img, dx, dy, drawW, drawH);

  if (!options.sheet4x6) {
    const res = await canvasToBlob(single, 'image/jpeg', 0.95);
    return { ...res, width: single.width, height: single.height };
  }

  // Printable 4×6 inch sheet at 300 DPI = 1800 × 1200 px
  const sheet = document.createElement('canvas');
  sheet.width = 1800;
  sheet.height = 1200;
  const ctx = sheet.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable.');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, sheet.width, sheet.height);

  const gap = 30;
  const cols = Math.max(1, Math.floor((sheet.width - gap) / (preset.widthPx + gap)));
  const rows = Math.max(1, Math.floor((sheet.height - gap) / (preset.heightPx + gap)));
  const totalW = cols * preset.widthPx + (cols - 1) * gap;
  const totalH = rows * preset.heightPx + (rows - 1) * gap;
  const startX = (sheet.width - totalW) / 2;
  const startY = (sheet.height - totalH) / 2;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = startX + c * (preset.widthPx + gap);
      const y = startY + r * (preset.heightPx + gap);
      ctx.drawImage(single, x, y);
      ctx.strokeStyle = '#CCCCCC';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, preset.widthPx, preset.heightPx);
    }
  }

  const res = await canvasToBlob(sheet, 'image/jpeg', 0.95);
  return { ...res, width: sheet.width, height: sheet.height };
}
