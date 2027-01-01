import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Image as ImageIcon,
  Loader2,
  Palette,
  RotateCw,
  Stamp,
} from 'lucide-react';
import { FileDropzone } from '../FileDropzone';
import { ClearButton } from './ClearButton';
import { downloadBytes, formatBytes, stripExtension } from '../../utils/download';
import {
  getPdfPageCount,
  renderPdfPagePreview,
  watermarkPdfWithImage,
  type ImageWatermarkPosition,
  type PdfPagePreview,
} from '../../utils/pdfEngine';

const POSITION_OPTIONS: { id: ImageWatermarkPosition; label: string }[] = [
  { id: 'center', label: 'Center' },
  { id: 'tile', label: 'Tile / Repeat' },
  { id: 'top-left', label: 'Top Left' },
  { id: 'top-right', label: 'Top Right' },
  { id: 'bottom-left', label: 'Bottom Left' },
  { id: 'bottom-right', label: 'Bottom Right' },
];

const ANGLE_PRESETS = [0, -30, -45, 45];

/**
 * Loads an image file into an HTMLImageElement and exports a PNG byte array
 * (plus data URL) in either original Color or grayscale Black & White mode,
 * preserving alpha transparency for PNG/WebP logos.
 */
async function prepareWatermarkImage(
  file: File,
  colorMode: 'color' | 'bw',
): Promise<{ bytes: Uint8Array; mime: 'image/png' | 'image/jpeg'; previewDataUrl: string }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read the uploaded watermark image.'));
      el.src = objectUrl;
    });

    const maxDim = 1600;
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const width = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
    const height = Math.max(1, Math.round((img.naturalHeight || 1) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is not available in this browser.');

    ctx.drawImage(img, 0, 0, width, height);

    if (colorMode === 'bw') {
      const imageData = ctx.getImageData(0, 0, width, height);
      const data = imageData.data;
      for (let i = 0; i < data.length; i += 4) {
        // Rec. 709 luminance preserving alpha channel in data[i + 3]
        const gray = Math.round(0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]);
        data[i] = gray;
        data[i + 1] = gray;
        data[i + 2] = gray;
      }
      ctx.putImageData(imageData, 0, 0);
    }

    const useJpeg = colorMode === 'color' && file.type === 'image/jpeg';
    const mime: 'image/png' | 'image/jpeg' = useJpeg ? 'image/jpeg' : 'image/png';
    const previewDataUrl = canvas.toDataURL(mime, useJpeg ? 0.92 : undefined);
    const base64 = previewDataUrl.split(',')[1];
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return { bytes, mime, previewDataUrl };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function WatermarkImagePdfWorkspace() {
  const [pdfFiles, setPdfFiles] = useState<File[]>([]);
  const [wmFiles, setWmFiles] = useState<File[]>([]);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [pagePreview, setPagePreview] = useState<PdfPagePreview | null>(null);
  const [loadingPdf, setLoadingPdf] = useState(false);

  const [wmRawUrl, setWmRawUrl] = useState<string | null>(null);
  const [wmAspect, setWmAspect] = useState<number>(1);

  // Watermark settings
  const [opacityPct, setOpacityPct] = useState(35);
  const [colorMode, setColorMode] = useState<'color' | 'bw'>('color');
  const [scalePct, setScalePct] = useState(45);
  const [angle, setAngle] = useState(0);
  const [position, setPosition] = useState<ImageWatermarkPosition>('center');
  const [pageScope, setPageScope] = useState<'all' | 'first'>('all');

  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [outputBytes, setOutputBytes] = useState<{ bytes: Uint8Array; filename: string } | null>(null);

  const previewUrlRef = useRef<string | null>(null);

  // Load PDF metadata & Page 1 preview when PDF changes
  useEffect(() => {
    let cancelled = false;
    setOutputBytes(null);
    setStatusMessage(null);
    setError(null);

    const file = pdfFiles[0];
    if (!file) {
      setPdfBytes(null);
      setPageCount(0);
      setPagePreview(null);
      return;
    }

    setLoadingPdf(true);
    (async () => {
      try {
        const buffer = new Uint8Array(await file.arrayBuffer());
        const [count, preview] = await Promise.all([
          getPdfPageCount(buffer),
          renderPdfPagePreview(buffer, 1, 760),
        ]);
        if (cancelled) return;
        setPdfBytes(buffer);
        setPageCount(count);
        setPagePreview(preview);
      } catch (e) {
        if (cancelled) return;
        setPdfBytes(null);
        setPageCount(0);
        setPagePreview(null);
        setError(e instanceof Error ? e.message : 'Unable to read this PDF file.');
      } finally {
        if (!cancelled) setLoadingPdf(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [pdfFiles]);

  // Create object URL for live watermark preview
  useEffect(() => {
    setOutputBytes(null);
    setStatusMessage(null);
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    const file = wmFiles[0];
    if (!file) {
      setWmRawUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    previewUrlRef.current = url;
    setWmRawUrl(url);

    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth && img.naturalHeight) {
        setWmAspect(img.naturalWidth / img.naturalHeight);
      }
    };
    img.src = url;

    return () => {
      if (previewUrlRef.current === url) {
        URL.revokeObjectURL(url);
        previewUrlRef.current = null;
      }
    };
  }, [wmFiles]);

  async function handleGenerate() {
    setError(null);
    setStatusMessage(null);
    setOutputBytes(null);

    const pdfFile = pdfFiles[0];
    const wmFile = wmFiles[0];
    if (!pdfFile || !pdfBytes) {
      setError('Please upload a PDF file first.');
      return;
    }
    if (!wmFile) {
      setError('Please upload an image to use as the watermark.');
      return;
    }

    setProcessing(true);
    try {
      const prepared = await prepareWatermarkImage(wmFile, colorMode);
      const out = await watermarkPdfWithImage(pdfBytes, prepared.bytes, prepared.mime, {
        opacity: opacityPct / 100,
        scalePct,
        angle,
        position,
        pageScope,
      });
      const filename = `${stripExtension(pdfFile.name)}-watermarked.pdf`;
      setOutputBytes({ bytes: out, filename });
      setStatusMessage(
        `${colorMode === 'bw' ? 'Black & white' : 'Color'} image watermark applied at ${opacityPct}% opacity to ${
          pageScope === 'all' ? `all ${pageCount} page${pageCount === 1 ? '' : 's'}` : 'page 1'
        }.`,
      );
      downloadBytes(out, filename, 'application/pdf');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to apply image watermark to PDF.');
    } finally {
      setProcessing(false);
    }
  }

  const positionCss: Record<ImageWatermarkPosition, string> = {
    center: 'left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2',
    'top-left': 'left-[5%] top-[5%]',
    'top-right': 'right-[5%] top-[5%]',
    'bottom-left': 'left-[5%] bottom-[5%]',
    'bottom-right': 'right-[5%] bottom-[5%]',
    tile: '',
  };

  return (
    <div className="space-y-6">
      {/* Dual File Upload Row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#1A1A1A]">1. Upload File (PDF)</h2>
            <ClearButton
              onClick={() => {
                setPdfFiles([]);
                setOutputBytes(null);
                setStatusMessage(null);
                setError(null);
              }}
            />
          </div>
          <FileDropzone
            accept=".pdf,application/pdf"
            multiple={false}
            files={pdfFiles}
            onFilesChange={setPdfFiles}
            title="Upload PDF file"
            hint="Select the PDF document you want to watermark · Max 50 MB"
          />
          {loadingPdf && (
            <p className="flex items-center gap-1.5 text-xs text-[#595959]">
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              Reading PDF pages…
            </p>
          )}
          {pageCount > 0 && !loadingPdf && (
            <p className="text-xs font-medium text-[#595959] tabular-nums">
              Detected {pageCount} page{pageCount === 1 ? '' : 's'}
            </p>
          )}
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#1A1A1A]">2. Upload Image as Watermark</h2>
            <ClearButton
              onClick={() => {
                setWmFiles([]);
                setOutputBytes(null);
                setStatusMessage(null);
                setError(null);
              }}
            />
          </div>
          <FileDropzone
            accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
            multiple={false}
            files={wmFiles}
            onFilesChange={setWmFiles}
            title="Upload watermark image"
            hint="PNG (supports transparent logos), JPG, or WebP · Max 50 MB"
          />
          {wmRawUrl && (
            <div className="flex items-center gap-3 rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] p-3">
              <div className="flex h-14 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#E5E5E5] bg-white p-1">
                <img
                  src={wmRawUrl}
                  alt="Watermark preview"
                  style={{
                    opacity: opacityPct / 100,
                    filter: colorMode === 'bw' ? 'grayscale(100%)' : 'none',
                  }}
                  className="max-h-full max-w-full object-contain"
                />
              </div>
              <div className="min-w-0 text-xs text-[#595959]">
                <p className="font-semibold text-[#1A1A1A] flex items-center gap-1.5">
                  <ImageIcon className="h-3.5 w-3.5 text-[#D71920]" aria-hidden="true" />
                  Watermark Ready
                </p>
                <p className="mt-0.5 tabular-nums">
                  Mode: <strong>{colorMode === 'bw' ? 'Black & White' : 'Color'}</strong> · Opacity:{' '}
                  <strong>{opacityPct}%</strong>
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Controls Panel */}
      <div className="rounded-xl border border-[#E5E5E5] bg-[#F5F5F5] p-4 sm:p-5 space-y-5">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {/* Opacity Slider Bar */}
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <label htmlFor="wm-opacity" className="text-sm font-semibold text-[#1A1A1A]">
                Watermark Opacity
              </label>
              <span className="rounded-md bg-white px-2.5 py-0.5 text-xs font-bold text-[#D71920] border border-[#E5E5E5] tabular-nums">
                {opacityPct}%
              </span>
            </div>
            <input
              id="wm-opacity"
              type="range"
              min={5}
              max={100}
              step={1}
              value={opacityPct}
              onChange={(e) => {
                setOpacityPct(Number(e.target.value));
                setOutputBytes(null);
              }}
              className="h-2.5 w-full cursor-pointer accent-[#D71920]"
            />
            <div className="mt-1 flex justify-between text-[11px] text-[#595959] tabular-nums">
              <span>5% (Subtle)</span>
              <span>50% (Balanced)</span>
              <span>100% (Solid)</span>
            </div>
          </div>

          {/* Color vs Black & White Toggle */}
          <div>
            <span className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-[#1A1A1A]">
              <Palette className="h-4 w-4 text-[#D71920]" aria-hidden="true" />
              Watermark Color Mode
            </span>
            <div
              role="group"
              aria-label="Watermark color mode"
              className="grid grid-cols-2 gap-2"
            >
              <button
                type="button"
                aria-pressed={colorMode === 'color'}
                onClick={() => {
                  setColorMode('color');
                  setOutputBytes(null);
                }}
                className={`min-h-[42px] rounded-lg border px-4 text-sm font-semibold transition-colors ${
                  colorMode === 'color'
                    ? 'border-[#D71920] bg-[#D71920] text-white'
                    : 'border-[#DCDCDC] bg-white text-[#1A1A1A] hover:border-[#D71920]'
                }`}
              >
                Color
              </button>
              <button
                type="button"
                aria-pressed={colorMode === 'bw'}
                onClick={() => {
                  setColorMode('bw');
                  setOutputBytes(null);
                }}
                className={`min-h-[42px] rounded-lg border px-4 text-sm font-semibold transition-colors ${
                  colorMode === 'bw'
                    ? 'border-[#1A1A1A] bg-[#1A1A1A] text-white'
                    : 'border-[#DCDCDC] bg-white text-[#1A1A1A] hover:border-[#1A1A1A]'
                }`}
              >
                Black &amp; White
              </button>
            </div>
          </div>
        </div>

        {/* Size, Rotation, Position, Page Scope */}
        <div className="grid grid-cols-1 gap-4 border-t border-[#E5E5E5] pt-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-[#595959]">
              <label htmlFor="wm-scale">Watermark Size</label>
              <span className="tabular-nums text-[#1A1A1A]">{scalePct}%</span>
            </div>
            <input
              id="wm-scale"
              type="range"
              min={15}
              max={90}
              step={1}
              value={scalePct}
              onChange={(e) => {
                setScalePct(Number(e.target.value));
                setOutputBytes(null);
              }}
              className="h-2 w-full cursor-pointer accent-[#D71920]"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-[#595959]">
              <label htmlFor="wm-angle" className="inline-flex items-center gap-1">
                <RotateCw className="h-3 w-3" aria-hidden="true" />
                Rotation
              </label>
              <span className="tabular-nums text-[#1A1A1A]">{angle}°</span>
            </div>
            <input
              id="wm-angle"
              type="range"
              min={-90}
              max={90}
              step={1}
              value={angle}
              onChange={(e) => {
                setAngle(Number(e.target.value));
                setOutputBytes(null);
              }}
              className="h-2 w-full cursor-pointer accent-[#D71920]"
            />
            <div className="mt-1.5 flex flex-wrap gap-1">
              {ANGLE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setAngle(preset);
                    setOutputBytes(null);
                  }}
                  className={`rounded px-2 py-0.5 text-[11px] font-semibold tabular-nums transition-colors ${
                    angle === preset
                      ? 'bg-[#1A1A1A] text-white'
                      : 'bg-white text-[#595959] border border-[#DCDCDC] hover:border-[#1A1A1A]'
                  }`}
                >
                  {preset}°
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="wm-position" className="mb-1.5 block text-xs font-semibold text-[#595959]">
              Position
            </label>
            <select
              id="wm-position"
              value={position}
              onChange={(e) => {
                setPosition(e.target.value as ImageWatermarkPosition);
                setOutputBytes(null);
              }}
              className="min-h-[40px] w-full rounded-lg border border-[#DCDCDC] bg-white px-3 text-sm font-medium text-[#1A1A1A] focus:border-[#D71920] focus:outline-none"
            >
              {POSITION_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="wm-scope" className="mb-1.5 block text-xs font-semibold text-[#595959]">
              Apply To
            </label>
            <select
              id="wm-scope"
              value={pageScope}
              onChange={(e) => {
                setPageScope(e.target.value as 'all' | 'first');
                setOutputBytes(null);
              }}
              className="min-h-[40px] w-full rounded-lg border border-[#DCDCDC] bg-white px-3 text-sm font-medium text-[#1A1A1A] focus:border-[#D71920] focus:outline-none"
            >
              <option value="all">All Pages{pageCount > 0 ? ` (${pageCount})` : ''}</option>
              <option value="first">First Page Only</option>
            </select>
          </div>
        </div>
      </div>

      {/* Live Preview */}
      {pagePreview && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#1A1A1A]">Live Preview (Page 1)</h3>
            <span className="text-xs text-[#595959] tabular-nums">
              {colorMode === 'bw' ? 'Black & White' : 'Color'} · {opacityPct}% opacity · {angle}°
            </span>
          </div>
          <div className="flex justify-center rounded-xl border border-[#E5E5E5] bg-[#EAEAEA] p-4 sm:p-6">
            <div
              className="relative w-full overflow-hidden rounded-sm bg-white shadow-md"
              style={{
                maxWidth: '480px',
                aspectRatio: `${pagePreview.width} / ${pagePreview.height}`,
              }}
            >
              <img
                src={pagePreview.dataUrl}
                alt="PDF page 1 preview"
                className="h-full w-full object-contain select-none"
              />
              {wmRawUrl && position !== 'tile' && (
                <img
                  src={wmRawUrl}
                  alt="Applied watermark preview"
                  style={{
                    width: `${scalePct}%`,
                    opacity: opacityPct / 100,
                    filter: colorMode === 'bw' ? 'grayscale(100%)' : 'none',
                    transform: `rotate(${angle}deg)`,
                    aspectRatio: wmAspect ? `${wmAspect}` : undefined,
                  }}
                  className={`pointer-events-none absolute object-contain ${positionCss[position]}`}
                />
              )}
              {wmRawUrl && position === 'tile' && (
                <div className="pointer-events-none absolute inset-0 grid grid-cols-2 grid-rows-3 place-items-center p-4 gap-4">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <img
                      key={idx}
                      src={wmRawUrl}
                      alt=""
                      style={{
                        width: `${Math.min(85, Math.max(35, scalePct))}%`,
                        opacity: opacityPct / 100,
                        filter: colorMode === 'bw' ? 'grayscale(100%)' : 'none',
                        transform: `rotate(${angle}deg)`,
                      }}
                      className="max-h-full object-contain"
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Alerts */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-[#D71920]/30 bg-[#FDF2F2] px-4 py-3 text-sm text-[#A50F17]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {statusMessage && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Primary Action Buttons */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleGenerate}
          disabled={processing || loadingPdf}
          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-[#D71920] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#A50F17] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {processing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Adding Watermark…
            </>
          ) : (
            <>
              <Stamp className="h-4 w-4" aria-hidden="true" />
              Add Watermark &amp; Download PDF
            </>
          )}
        </button>

        {outputBytes && (
          <button
            type="button"
            onClick={() => downloadBytes(outputBytes.bytes, outputBytes.filename, 'application/pdf')}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-[#DCDCDC] bg-white px-5 py-3 text-sm font-semibold text-[#1A1A1A] transition-colors hover:border-[#D71920] hover:text-[#D71920]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Download Again ({formatBytes(outputBytes.bytes.byteLength)})
          </button>
        )}
      </div>
    </div>
  );
}
