import { useEffect, useState } from 'react';
import { AlertCircle, Download, FlipHorizontal, FlipVertical, Loader2, RotateCcw, RotateCw } from 'lucide-react';
import type { ToolItem } from '../../data/toolsCatalog';
import { FileDropzone } from '../FileDropzone';
import { downloadBlob, formatBytes, stripExtension } from '../../utils/download';
import {
  compressImage,
  convertImageFormat,
  cropImage,
  enlargeImage,
  extForMime,
  flipImage,
  generatePassportPhoto,
  grayscaleImage,
  loadImageFile,
  PASSPORT_PRESETS,
  removeSolidBackground,
  resizeImage,
  rotateImage,
  type LoadedImage,
} from '../../utils/imageEngine';
import { TextToImageWorkspace } from './TextToImageWorkspace';

interface ImageResult {
  blob: Blob;
  dataUrl: string;
  filename: string;
  width?: number;
  height?: number;
}

export function ImageToolWorkspace({ tool }: { tool: ToolItem }) {
  if (tool.slug === 'text-to-image') {
    return <TextToImageWorkspace />;
  }

  return <FileImageToolWorkspace tool={tool} />;
}

function FileImageToolWorkspace({ tool }: { tool: ToolItem }) {
  const [files, setFiles] = useState<File[]>([]);
  const [loaded, setLoaded] = useState<LoadedImage | null>(null);
  const [result, setResult] = useState<ImageResult | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Compressor / Format state
  const [quality, setQuality] = useState(0.75);
  const [maxWidth, setMaxWidth] = useState(0);
  const defaultTargetMime: 'image/jpeg' | 'image/png' | 'image/webp' =
    tool.slug === 'jpg-to-png'
      ? 'image/png'
      : tool.slug === 'jpg-to-webp'
        ? 'image/webp'
        : tool.slug === 'png-to-jpg' || tool.slug === 'webp-to-jpg'
          ? 'image/jpeg'
          : 'image/webp';
  const [targetMime, setTargetMime] = useState<'image/jpeg' | 'image/png' | 'image/webp'>(defaultTargetMime);
  const [bgColor, setBgColor] = useState('#FFFFFF');

  // Resize state
  const [resizeW, setResizeW] = useState(800);
  const [resizeH, setResizeH] = useState(600);
  const [lockAspect, setLockAspect] = useState(true);

  // Crop state (percentages)
  const [cropX, setCropX] = useState(10);
  const [cropY, setCropY] = useState(10);
  const [cropW, setCropW] = useState(80);
  const [cropH, setCropH] = useState(80);

  // Rotate / Flip / Enlarge / Grayscale
  const [angle, setAngle] = useState(90);
  const [flipH, setFlipH] = useState(true);
  const [flipV, setFlipV] = useState(false);
  const [enlargeFactor, setEnlargeFactor] = useState(2);
  const [sharpen, setSharpen] = useState(true);
  const [grayIntensity, setGrayIntensity] = useState(100);
  const [contrast, setContrast] = useState(105);

  // Background remover
  const [removeHex, setRemoveHex] = useState('#FFFFFF');
  const [tolerance, setTolerance] = useState(18);
  const [feather, setFeather] = useState(8);
  const [edgeOnly, setEdgeOnly] = useState(true);

  // Passport maker
  const [presetId, setPresetId] = useState('us');
  const [passZoom, setPassZoom] = useState(1);
  const [passX, setPassX] = useState(0);
  const [passY, setPassY] = useState(-5);
  const [sheet4x6, setSheet4x6] = useState(false);

  useEffect(() => {
    setTargetMime(defaultTargetMime);
  }, [defaultTargetMime]);

  useEffect(() => {
    let active = true;
    const f = files[0];
    if (!f) {
      setLoaded((prev) => {
        if (prev) URL.revokeObjectURL(prev.url);
        return null;
      });
      setResult(null);
      return;
    }
    setError(null);
    setResult(null);
    loadImageFile(f)
      .then((img) => {
        if (!active) {
          URL.revokeObjectURL(img.url);
          return;
        }
        setLoaded((prev) => {
          if (prev) URL.revokeObjectURL(prev.url);
          return img;
        });
        setResizeW(img.width);
        setResizeH(img.height);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load image.');
      });
    return () => {
      active = false;
    };
  }, [files]);

  function handleEyedrop(e: React.MouseEvent<HTMLImageElement>) {
    if (!loaded || tool.slug !== 'background-remover') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * loaded.width);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * loaded.height);
    const canvas = document.createElement('canvas');
    canvas.width = loaded.width;
    canvas.height = loaded.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(loaded.img, 0, 0);
    const px = ctx.getImageData(x, y, 1, 1).data;
    const hex = `#${[px[0], px[1], px[2]].map((c) => c.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
    setRemoveHex(hex);
  }

  async function process() {
    if (!loaded) return;
    setProcessing(true);
    setError(null);
    const base = stripExtension(loaded.name);
    try {
      switch (tool.slug) {
        case 'image-compressor': {
          const out = await compressImage(loaded, { quality, maxWidth, mime: targetMime });
          setResult({ ...out, filename: `${base}-compressed.${extForMime(targetMime)}` });
          break;
        }
        case 'image-resizer': {
          const out = await resizeImage(loaded, resizeW, resizeH, targetMime, 0.92);
          setResult({ ...out, filename: `${base}-${out.width}x${out.height}.${extForMime(targetMime)}` });
          break;
        }
        case 'image-cropper': {
          const out = await cropImage(loaded, { x: cropX, y: cropY, w: cropW, h: cropH }, targetMime, 0.92);
          setResult({ ...out, filename: `${base}-cropped.${extForMime(targetMime)}` });
          break;
        }
        case 'jpg-to-png': {
          const out = await convertImageFormat(loaded, 'image/png', 1, bgColor);
          setResult({ ...out, filename: `${base}.png` });
          break;
        }
        case 'png-to-jpg':
        case 'webp-to-jpg': {
          const out = await convertImageFormat(loaded, 'image/jpeg', quality, bgColor);
          setResult({ ...out, filename: `${base}.jpg` });
          break;
        }
        case 'jpg-to-webp': {
          const out = await convertImageFormat(loaded, 'image/webp', quality, bgColor);
          setResult({ ...out, filename: `${base}.webp` });
          break;
        }
        case 'image-converter': {
          const out = await convertImageFormat(loaded, targetMime, quality, bgColor);
          setResult({ ...out, filename: `${base}.${extForMime(targetMime)}` });
          break;
        }
        case 'image-rotator': {
          const out = await rotateImage(loaded, angle, bgColor, 'image/png');
          setResult({ ...out, filename: `${base}-rotated.png` });
          break;
        }
        case 'image-flipper': {
          const out = await flipImage(loaded, flipH, flipV, 'image/png');
          setResult({ ...out, width: loaded.width, height: loaded.height, filename: `${base}-flipped.png` });
          break;
        }
        case 'image-enlarger': {
          const out = await enlargeImage(loaded, enlargeFactor, sharpen);
          setResult({ ...out, filename: `${base}-${enlargeFactor}x.png` });
          break;
        }
        case 'grayscale-converter': {
          const out = await grayscaleImage(loaded, grayIntensity, contrast);
          setResult({ ...out, width: loaded.width, height: loaded.height, filename: `${base}-grayscale.png` });
          break;
        }
        case 'background-remover': {
          const out = await removeSolidBackground(loaded, {
            targetHex: removeHex,
            tolerance,
            feather,
            edgeOnly,
          });
          setResult({ ...out, width: loaded.width, height: loaded.height, filename: `${base}-no-bg.png` });
          break;
        }
        case 'passport-photo-maker': {
          const preset = PASSPORT_PRESETS.find((p) => p.id === presetId) || PASSPORT_PRESETS[0];
          const out = await generatePassportPhoto(loaded, preset, {
            bgColor,
            zoom: passZoom,
            offsetX: passX,
            offsetY: passY,
            sheet4x6,
          });
          setResult({
            ...out,
            filename: `${base}-${preset.id}${sheet4x6 ? '-4x6-sheet' : '-passport'}.jpg`,
          });
          break;
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image processing failed.');
    } finally {
      setProcessing(false);
    }
  }

  const savingsPct =
    loaded && result ? Math.round(((loaded.size - result.blob.size) / loaded.size) * 100) : null;

  return (
    <div className="space-y-6">
      <FileDropzone
        accept={tool.accepts || 'image/*'}
        files={files}
        onFilesChange={setFiles}
        title="Drop your image here or click to browse"
        hint={`Accepted: ${tool.accepts || 'JPG, PNG, WebP'} · Processed locally in your browser`}
        error={error}
      />

      {loaded && (
        <div className="space-y-6 border-t border-[#E5E5E5] pt-6">
          {/* Tool-specific controls */}
          <div className="rounded-xl bg-[#F5F5F5] p-5 space-y-4">
            {tool.slug === 'image-compressor' && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#595959]">Quality ({Math.round(quality * 100)}%)</label>
                  <input type="range" min={0.1} max={1} step={0.05} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-full accent-[#D71920]" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#595959]">Output Format</label>
                  <select value={targetMime} onChange={(e) => setTargetMime(e.target.value as typeof targetMime)} className="w-full rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-sm">
                    <option value="image/webp">WebP (Smallest)</option>
                    <option value="image/jpeg">JPG</option>
                    <option value="image/png">PNG (Lossless)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#595959]">Max Width (0 = original)</label>
                  <input type="number" min={0} step={100} value={maxWidth} onChange={(e) => setMaxWidth(Number(e.target.value) || 0)} className="w-full rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-sm tabular-nums" />
                </div>
              </div>
            )}

            {tool.slug === 'image-resizer' && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#595959]">Width (px)</label>
                  <input
                    type="number"
                    min={1}
                    max={8000}
                    value={resizeW}
                    onChange={(e) => {
                      const nextW = Math.max(1, Number(e.target.value) || 1);
                      setResizeW(nextW);
                      if (lockAspect) setResizeH(Math.max(1, Math.round((nextW * loaded.height) / loaded.width)));
                    }}
                    className="w-full rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#595959]">Height (px)</label>
                  <input
                    type="number"
                    min={1}
                    max={8000}
                    value={resizeH}
                    onChange={(e) => {
                      const nextH = Math.max(1, Number(e.target.value) || 1);
                      setResizeH(nextH);
                      if (lockAspect) setResizeW(Math.max(1, Math.round((nextH * loaded.width) / loaded.height)));
                    }}
                    className="w-full rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#595959]">Format</label>
                  <select value={targetMime} onChange={(e) => setTargetMime(e.target.value as typeof targetMime)} className="w-full rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-sm">
                    <option value="image/png">PNG</option>
                    <option value="image/jpeg">JPG</option>
                    <option value="image/webp">WebP</option>
                  </select>
                </div>
                <label className="flex cursor-pointer items-center gap-2 pt-5 text-sm">
                  <input type="checkbox" checked={lockAspect} onChange={(e) => setLockAspect(e.target.checked)} className="h-4 w-4 accent-[#D71920]" />
                  Lock aspect ratio
                </label>
              </div>
            )}

            {tool.slug === 'image-cropper' && (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  {[
                    ['Centered Square', () => { setCropX(15); setCropY(10); setCropW(70); setCropH(80); }],
                    ['Wide 16:9 Band', () => { setCropX(0); setCropY(20); setCropW(100); setCropH(56); }],
                    ['Reset Full', () => { setCropX(0); setCropY(0); setCropW(100); setCropH(100); }],
                  ].map(([lbl, fn]) => (
                    <button key={lbl as string} type="button" onClick={fn as () => void} className="rounded-lg border border-[#DCDCDC] bg-white px-3 py-1.5 text-xs font-semibold hover:border-[#D71920]">
                      {lbl as string}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <div>
                    <label className="text-xs font-semibold text-[#595959]">Left ({cropX}%)</label>
                    <input
                      type="range"
                      min={0}
                      max={90}
                      value={cropX}
                      onChange={(e) => {
                        const nextX = Number(e.target.value);
                        setCropX(nextX);
                        setCropW((w) => Math.min(w, Math.max(5, 100 - nextX)));
                      }}
                      className="w-full accent-[#D71920]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#595959]">Top ({cropY}%)</label>
                    <input
                      type="range"
                      min={0}
                      max={90}
                      value={cropY}
                      onChange={(e) => {
                        const nextY = Number(e.target.value);
                        setCropY(nextY);
                        setCropH((h) => Math.min(h, Math.max(5, 100 - nextY)));
                      }}
                      className="w-full accent-[#D71920]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#595959]">Width ({cropW}%)</label>
                    <input
                      type="range"
                      min={5}
                      max={Math.max(5, 100 - cropX)}
                      value={Math.min(cropW, Math.max(5, 100 - cropX))}
                      onChange={(e) => setCropW(Number(e.target.value))}
                      className="w-full accent-[#D71920]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#595959]">Height ({cropH}%)</label>
                    <input
                      type="range"
                      min={5}
                      max={Math.max(5, 100 - cropY)}
                      value={Math.min(cropH, Math.max(5, 100 - cropY))}
                      onChange={(e) => setCropH(Number(e.target.value))}
                      className="w-full accent-[#D71920]"
                    />
                  </div>
                </div>
              </div>
            )}

            {(tool.slug === 'png-to-jpg' || tool.slug === 'webp-to-jpg' || tool.slug === 'jpg-to-webp' || tool.slug === 'image-converter') && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {tool.slug === 'image-converter' && (
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#595959]">Target Format</label>
                    <select value={targetMime} onChange={(e) => setTargetMime(e.target.value as typeof targetMime)} className="w-full rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-sm">
                      <option value="image/png">PNG</option>
                      <option value="image/jpeg">JPG</option>
                      <option value="image/webp">WebP</option>
                    </select>
                  </div>
                )}
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#595959]">Quality ({Math.round(quality * 100)}%)</label>
                  <input type="range" min={0.1} max={1} step={0.05} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-full accent-[#D71920]" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#595959]">Transparent Fill Color</label>
                  <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="h-9 w-full rounded-lg border border-[#DCDCDC] bg-white p-0.5" />
                </div>
              </div>
            )}

            {tool.slug === 'image-rotator' && (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => setAngle((a) => (a - 90 + 360) % 360)} className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-xs font-semibold hover:border-[#D71920]">
                    <RotateCcw className="h-3.5 w-3.5" /> 90° Left
                  </button>
                  <button type="button" onClick={() => setAngle((a) => (a + 90) % 360)} className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-xs font-semibold hover:border-[#D71920]">
                    <RotateCw className="h-3.5 w-3.5" /> 90° Right
                  </button>
                  <button type="button" onClick={() => setAngle(180)} className="rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-xs font-semibold hover:border-[#D71920]">180°</button>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#595959]">Angle ({angle}°)</label>
                  <input type="range" min={0} max={360} value={angle} onChange={(e) => setAngle(Number(e.target.value))} className="w-full accent-[#D71920]" />
                </div>
              </div>
            )}

            {tool.slug === 'image-flipper' && (
              <div className="flex flex-wrap gap-3">
                <button type="button" onClick={() => setFlipH((v) => !v)} className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg px-4 text-sm font-semibold ${flipH ? 'bg-[#D71920] text-white' : 'bg-white border border-[#DCDCDC]'}`}>
                  <FlipHorizontal className="h-4 w-4" /> Horizontal Flip {flipH ? '(On)' : '(Off)'}
                </button>
                <button type="button" onClick={() => setFlipV((v) => !v)} className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg px-4 text-sm font-semibold ${flipV ? 'bg-[#D71920] text-white' : 'bg-white border border-[#DCDCDC]'}`}>
                  <FlipVertical className="h-4 w-4" /> Vertical Flip {flipV ? '(On)' : '(Off)'}
                </button>
              </div>
            )}

            {tool.slug === 'image-enlarger' && (
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex gap-2">
                  {[1.5, 2, 3, 4].map((f) => (
                    <button key={f} type="button" onClick={() => setEnlargeFactor(f)} className={`min-h-[38px] rounded-lg px-4 text-sm font-semibold ${enlargeFactor === f ? 'bg-[#D71920] text-white' : 'bg-white border border-[#DCDCDC]'}`}>
                      {f}×
                    </button>
                  ))}
                </div>
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <input type="checkbox" checked={sharpen} onChange={(e) => setSharpen(e.target.checked)} className="h-4 w-4 accent-[#D71920]" />
                  Apply gentle sharpening
                </label>
              </div>
            )}

            {tool.slug === 'grayscale-converter' && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div><label className="mb-1 block text-xs font-semibold text-[#595959]">Grayscale ({grayIntensity}%)</label><input type="range" min={0} max={100} value={grayIntensity} onChange={(e) => setGrayIntensity(Number(e.target.value))} className="w-full accent-[#D71920]" /></div>
                <div><label className="mb-1 block text-xs font-semibold text-[#595959]">Contrast ({contrast}%)</label><input type="range" min={60} max={160} value={contrast} onChange={(e) => setContrast(Number(e.target.value))} className="w-full accent-[#D71920]" /></div>
              </div>
            )}

            {tool.slug === 'background-remover' && (
              <div className="space-y-3">
                <p className="text-xs text-[#595959]">Tip: Click directly on the background color in the Original preview below to sample it.</p>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                  <div><label className="mb-1 block text-xs font-semibold text-[#595959]">Target Color</label><input type="color" value={removeHex} onChange={(e) => setRemoveHex(e.target.value)} className="h-9 w-full rounded-lg border border-[#DCDCDC] bg-white p-0.5" /></div>
                  <div><label className="mb-1 block text-xs font-semibold text-[#595959]">Tolerance ({tolerance}%)</label><input type="range" min={2} max={60} value={tolerance} onChange={(e) => setTolerance(Number(e.target.value))} className="w-full accent-[#D71920]" /></div>
                  <div><label className="mb-1 block text-xs font-semibold text-[#595959]">Edge Feather ({feather}%)</label><input type="range" min={0} max={30} value={feather} onChange={(e) => setFeather(Number(e.target.value))} className="w-full accent-[#D71920]" /></div>
                  <label className="flex cursor-pointer items-center gap-2 pt-4 text-sm"><input type="checkbox" checked={edgeOnly} onChange={(e) => setEdgeOnly(e.target.checked)} className="h-4 w-4 accent-[#D71920]" />Connected edges only</label>
                </div>
              </div>
            )}

            {tool.slug === 'passport-photo-maker' && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#595959]">Country / Size Standard</label>
                  <select value={presetId} onChange={(e) => setPresetId(e.target.value)} className="w-full rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-sm">
                    {PASSPORT_PRESETS.map((p) => <option key={p.id} value={p.id}>{p.label} — {p.physical}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#595959]">Background Color</label>
                  <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="h-9 w-full rounded-lg border border-[#DCDCDC] bg-white p-0.5" />
                </div>
                <label className="flex cursor-pointer items-center gap-2 pt-5 text-sm">
                  <input type="checkbox" checked={sheet4x6} onChange={(e) => setSheet4x6(e.target.checked)} className="h-4 w-4 accent-[#D71920]" />
                  Export 4×6″ printable sheet
                </label>
                <div><label className="mb-1 block text-xs font-semibold text-[#595959]">Zoom ({passZoom.toFixed(2)}×)</label><input type="range" min={1} max={2.5} step={0.05} value={passZoom} onChange={(e) => setPassZoom(Number(e.target.value))} className="w-full accent-[#D71920]" /></div>
                <div><label className="mb-1 block text-xs font-semibold text-[#595959]">Horizontal Shift ({passX}%)</label><input type="range" min={-50} max={50} value={passX} onChange={(e) => setPassX(Number(e.target.value))} className="w-full accent-[#D71920]" /></div>
                <div><label className="mb-1 block text-xs font-semibold text-[#595959]">Vertical Shift ({passY}%)</label><input type="range" min={-50} max={50} value={passY} onChange={(e) => setPassY(Number(e.target.value))} className="w-full accent-[#D71920]" /></div>
              </div>
            )}

            <div className="pt-2">
              <button
                type="button"
                disabled={processing}
                onClick={process}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#D71920] px-6 text-sm font-semibold text-white hover:bg-[#A50F17] disabled:opacity-50"
              >
                {processing && <Loader2 className="h-4 w-4 animate-spin" />}
                {processing ? 'Processing Image...' : `Process ${tool.name}`}
              </button>
            </div>
          </div>

          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-lg border border-[#D71920]/30 bg-[#FDF2F2] px-4 py-3 text-sm text-[#A50F17]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          {/* Side-by-side preview */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="rounded-xl border border-[#E5E5E5] bg-white p-4">
              <div className="mb-2 flex items-center justify-between text-xs text-[#595959]">
                <span className="font-semibold text-[#1A1A1A]">Original</span>
                <span className="tabular-nums">{loaded.width} × {loaded.height} px · {formatBytes(loaded.size)}</span>
              </div>
              <div className="flex max-h-96 items-center justify-center overflow-hidden rounded-lg bg-[#F5F5F5] p-2">
                <div className="relative inline-block max-h-88">
                  <img
                    src={loaded.url}
                    alt="Original uploaded preview"
                    onClick={handleEyedrop}
                    className={`block max-h-88 w-auto object-contain ${tool.slug === 'background-remover' ? 'cursor-crosshair' : ''}`}
                  />
                  {tool.slug === 'image-cropper' && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute border-2 border-[#D71920] bg-[#D71920]/10"
                      style={{
                        left: `${cropX}%`,
                        top: `${cropY}%`,
                        width: `${Math.min(cropW, 100 - cropX)}%`,
                        height: `${Math.min(cropH, 100 - cropY)}%`,
                      }}
                    />
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[#E5E5E5] bg-white p-4">
              <div className="mb-2 flex items-center justify-between text-xs text-[#595959]">
                <span className="font-semibold text-[#1A1A1A]">Processed Output</span>
                {result && (
                  <span className="tabular-nums">
                    {result.width && result.height ? `${result.width} × ${result.height} px · ` : ''}
                    {formatBytes(result.blob.size)}
                    {savingsPct !== null && tool.slug === 'image-compressor' ? ` (${savingsPct >= 0 ? `−${savingsPct}%` : `+${Math.abs(savingsPct)}%`})` : ''}
                  </span>
                )}
              </div>
              {result ? (
                <div className="space-y-4">
                  <div
                    className="flex max-h-96 items-center justify-center overflow-hidden rounded-lg p-2"
                    style={{
                      backgroundImage:
                        'repeating-conic-gradient(#EDEDED 0% 25%, #FFFFFF 0% 50%)',
                      backgroundSize: '16px 16px',
                    }}
                  >
                    <img src={result.dataUrl} alt="Processed result preview" className="max-h-88 w-auto object-contain" />
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadBlob(result.blob, result.filename)}
                    className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-[#D71920] px-5 text-sm font-semibold text-white hover:bg-[#A50F17]"
                  >
                    <Download className="h-4 w-4" />
                    Download {result.filename}
                  </button>
                </div>
              ) : (
                <div className="flex h-64 items-center justify-center rounded-lg bg-[#F5F5F5] text-sm text-[#595959]">
                  Adjust options and click Process to see your output.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
