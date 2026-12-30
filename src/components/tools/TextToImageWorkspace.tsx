import { useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  AlertCircle,
  Check,
  Copy,
  Download,
  Image as ImageIcon,
  RotateCcw,
  X,
} from 'lucide-react';
import { canvasToBlob, extForMime, loadImageFile, type LoadedImage } from '../../utils/imageEngine';
import { downloadBlob, formatBytes } from '../../utils/download';
import {
  renderTextToCanvas,
  sanitizeImageFilename,
  TEXT_IMAGE_FONTS,
  TEXT_IMAGE_PRESETS,
  TEXT_IMAGE_THEMES,
  type TextImageFont,
} from '../../utils/textToImageEngine';

const DEFAULT_TEXT = 'All your digital tools in one clean universe.';
const DEFAULT_SUBTITLE = 'Tools Universe';

export function TextToImageWorkspace() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bgFileInputRef = useRef<HTMLInputElement>(null);

  const [text, setText] = useState(DEFAULT_TEXT);
  const [subtitle, setSubtitle] = useState(DEFAULT_SUBTITLE);
  const [presetId, setPresetId] = useState('square');
  const [activeThemeId, setActiveThemeId] = useState('brand-red');

  const [bgMode, setBgMode] = useState<'solid' | 'gradient' | 'image'>('gradient');
  const [bgColor, setBgColor] = useState('#D71920');
  const [bgColor2, setBgColor2] = useState('#8B0B12');
  const [gradientAngle, setGradientAngle] = useState(135);
  const [textColor, setTextColor] = useState('#FFFFFF');
  const [accentColor, setAccentColor] = useState('#FFD6D8');
  const [showFrame, setShowFrame] = useState(true);
  const [overlayOpacity, setOverlayOpacity] = useState(0.45);
  const [bgLoaded, setBgLoaded] = useState<LoadedImage | null>(null);

  const [fontFamily, setFontFamily] = useState<TextImageFont>('Plus Jakarta Sans');
  const [fontSize, setFontSize] = useState(68);
  const [bold, setBold] = useState(true);
  const [lineHeight, setLineHeight] = useState(1.22);
  const [align, setAlign] = useState<'left' | 'center' | 'right'>('center');
  const [verticalAlign, setVerticalAlign] = useState<'top' | 'middle' | 'bottom'>('middle');
  const [padding, setPadding] = useState(96);

  const [format, setFormat] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/png');
  const [quality, setQuality] = useState(0.92);
  const [filename, setFilename] = useState('tools-universe-graphic');

  const [copied, setCopied] = useState(false);
  const [approxBytes, setApproxBytes] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fontsVersion, setFontsVersion] = useState(0);

  const preset = TEXT_IMAGE_PRESETS.find((p) => p.id === presetId) || TEXT_IMAGE_PRESETS[0];

  // Re-render once Google webfonts finish loading so the canvas uses the exact typeface.
  useEffect(() => {
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      let active = true;
      document.fonts.ready.then(() => {
        if (active) setFontsVersion((v) => v + 1);
      });
      return () => {
        active = false;
      };
    }
  }, []);

  // Revoke background image object URL on unmount.
  useEffect(() => {
    return () => {
      if (bgLoaded) URL.revokeObjectURL(bgLoaded.url);
    };
  }, [bgLoaded]);

  // Render live preview whenever any option changes.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderTextToCanvas(canvas, {
      text,
      subtitle,
      width: preset.width,
      height: preset.height,
      bgMode,
      bgColor,
      bgColor2,
      gradientAngle,
      textColor,
      accentColor,
      fontFamily,
      fontSize,
      bold,
      lineHeight,
      align,
      verticalAlign,
      padding,
      showFrame,
      overlayOpacity,
      bgImage: bgLoaded?.img || null,
    });

    const timer = window.setTimeout(() => {
      canvas.toBlob(
        (blob) => {
          if (blob) setApproxBytes(blob.size);
        },
        format,
        format === 'image/png' ? undefined : quality,
      );
    }, 120);
    return () => window.clearTimeout(timer);
  }, [
    text,
    subtitle,
    preset.width,
    preset.height,
    bgMode,
    bgColor,
    bgColor2,
    gradientAngle,
    textColor,
    accentColor,
    fontFamily,
    fontSize,
    bold,
    lineHeight,
    align,
    verticalAlign,
    padding,
    showFrame,
    overlayOpacity,
    bgLoaded,
    format,
    quality,
    fontsVersion,
  ]);

  function applyTheme(themeId: string) {
    const theme = TEXT_IMAGE_THEMES.find((t) => t.id === themeId);
    if (!theme) return;
    setActiveThemeId(theme.id);
    setBgMode(bgLoaded && bgMode === 'image' ? 'image' : theme.bgMode);
    setBgColor(theme.bgColor);
    setBgColor2(theme.bgColor2);
    setGradientAngle(theme.gradientAngle);
    setTextColor(theme.textColor);
    setAccentColor(theme.accentColor);
    setShowFrame(theme.showFrame);
  }

  async function handleBgUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    try {
      const img = await loadImageFile(file);
      setBgLoaded((prev) => {
        if (prev) URL.revokeObjectURL(prev.url);
        return img;
      });
      setBgMode('image');
      setTextColor('#FFFFFF');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load background image.');
    }
  }

  function removeBgImage() {
    setBgLoaded((prev) => {
      if (prev) URL.revokeObjectURL(prev.url);
      return null;
    });
    const theme = TEXT_IMAGE_THEMES.find((t) => t.id === activeThemeId) || TEXT_IMAGE_THEMES[0];
    setBgMode(theme.bgMode);
  }

  function handleReset() {
    setText(DEFAULT_TEXT);
    setSubtitle(DEFAULT_SUBTITLE);
    setPresetId('square');
    setActiveThemeId('brand-red');
    setBgMode('gradient');
    setBgColor('#D71920');
    setBgColor2('#8B0B12');
    setGradientAngle(135);
    setTextColor('#FFFFFF');
    setAccentColor('#FFD6D8');
    setShowFrame(true);
    setOverlayOpacity(0.45);
    setFontFamily('Plus Jakarta Sans');
    setFontSize(68);
    setBold(true);
    setLineHeight(1.22);
    setAlign('center');
    setVerticalAlign('middle');
    setPadding(96);
    setFormat('image/png');
    setQuality(0.92);
    setFilename('tools-universe-graphic');
    setError(null);
    setBgLoaded((prev) => {
      if (prev) URL.revokeObjectURL(prev.url);
      return null;
    });
  }

  async function handleDownload() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setError(null);
    try {
      const { blob } = await canvasToBlob(canvas, format, quality);
      const outName = `${sanitizeImageFilename(filename)}.${extForMime(format)}`;
      downloadBlob(blob, outName);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export image.');
    }
  }

  async function handleCopyImage() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setError(null);
    try {
      if (typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) {
        throw new Error('Your browser does not support copying images directly. Use Download instead.');
      }
      const { blob } = await canvasToBlob(canvas, 'image/png', 1);
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to copy image to clipboard.');
    }
  }

  const outFilename = `${sanitizeImageFilename(filename)}.${extForMime(format)}`;

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Controls column */}
      <div className="space-y-5 lg:col-span-7">
        {/* Text inputs */}
        <div className="rounded-xl bg-[#F5F5F5] p-5 space-y-4">
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="t2i-text" className="text-xs font-semibold text-[#1A1A1A]">
                Main Text
              </label>
              <button
                type="button"
                disabled={!text}
                onClick={() => setText('')}
                className="inline-flex min-h-[30px] items-center rounded-lg border border-[#DCDCDC] bg-white px-2.5 text-xs font-semibold text-[#595959] hover:border-[#D71920] hover:text-[#D71920] disabled:opacity-40"
              >
                Clear
              </button>
            </div>
            <textarea
              id="t2i-text"
              rows={3}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type your headline, quote, or message..."
              className="w-full rounded-lg border border-[#DCDCDC] bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[#1A1A1A] focus:border-[#D71920] focus:outline-none focus:ring-2 focus:ring-[#D71920]/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="t2i-subtitle" className="mb-1.5 block text-xs font-semibold text-[#595959]">
                Subtitle / Author (Optional)
              </label>
              <input
                id="t2i-subtitle"
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="e.g., Author name or website"
                className="w-full rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-sm text-[#1A1A1A] focus:border-[#D71920] focus:outline-none focus:ring-2 focus:ring-[#D71920]/20"
              />
            </div>
            <div>
              <label htmlFor="t2i-preset" className="mb-1.5 block text-xs font-semibold text-[#595959]">
                Canvas Size
              </label>
              <select
                id="t2i-preset"
                value={presetId}
                onChange={(e) => setPresetId(e.target.value)}
                className="w-full rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-sm text-[#1A1A1A] focus:border-[#D71920] focus:outline-none"
              >
                {TEXT_IMAGE_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label} — {p.width}×{p.height} ({p.ratio})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Style presets */}
        <div className="rounded-xl bg-[#F5F5F5] p-5 space-y-4">
          <p className="text-xs font-semibold text-[#1A1A1A]">Style Presets</p>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {TEXT_IMAGE_THEMES.map((theme) => {
              const active = activeThemeId === theme.id && bgMode !== 'image';
              const swatchBg =
                theme.bgMode === 'gradient'
                  ? `linear-gradient(${theme.gradientAngle}deg, ${theme.bgColor}, ${theme.bgColor2})`
                  : theme.bgColor;
              return (
                <button
                  key={theme.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => applyTheme(theme.id)}
                  className={`flex min-h-[42px] items-center gap-2.5 rounded-lg border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                    active
                      ? 'border-[#D71920] bg-white text-[#D71920] ring-2 ring-[#D71920]/20'
                      : 'border-[#DCDCDC] bg-white text-[#333333] hover:border-[#D71920]'
                  }`}
                >
                  <span
                    className="h-5 w-5 shrink-0 rounded-md border border-black/15"
                    style={{ background: swatchBg }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{theme.label}</span>
                </button>
              );
            })}
          </div>

          {/* Background mode & colors */}
          <div className="border-t border-[#E5E5E5] pt-4 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {(['solid', 'gradient', 'image'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={bgMode === mode}
                  onClick={() => {
                    if (mode === 'image' && !bgLoaded) {
                      bgFileInputRef.current?.click();
                      return;
                    }
                    setBgMode(mode);
                  }}
                  className={`min-h-[38px] rounded-lg px-3.5 text-xs font-semibold capitalize transition-colors ${
                    bgMode === mode
                      ? 'bg-[#D71920] text-white'
                      : 'border border-[#DCDCDC] bg-white text-[#333333] hover:border-[#D71920]'
                  }`}
                >
                  {mode === 'image' ? 'Background Photo' : `${mode} Color`}
                </button>
              ))}
              <input
                ref={bgFileInputRef}
                type="file"
                accept="image/*"
                onChange={handleBgUpload}
                className="hidden"
                aria-label="Upload background image"
              />
              {bgLoaded && (
                <button
                  type="button"
                  onClick={() => bgFileInputRef.current?.click()}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#DCDCDC] bg-white px-3 text-xs font-semibold text-[#333333] hover:border-[#D71920]"
                >
                  <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  Replace
                </button>
              )}
              {bgLoaded && (
                <button
                  type="button"
                  onClick={removeBgImage}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[#DCDCDC] bg-white px-3 text-xs font-semibold text-[#595959] hover:text-[#D71920]"
                  aria-label="Remove background photo"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Remove
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div>
                <label htmlFor="t2i-bg1" className="mb-1 block text-xs font-semibold text-[#595959]">
                  {bgMode === 'gradient' ? 'Color 1' : 'Background'}
                </label>
                <input
                  id="t2i-bg1"
                  type="color"
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                  className="h-9 w-full cursor-pointer rounded-lg border border-[#DCDCDC] bg-white p-0.5"
                />
              </div>
              {bgMode === 'gradient' && (
                <div>
                  <label htmlFor="t2i-bg2" className="mb-1 block text-xs font-semibold text-[#595959]">
                    Color 2
                  </label>
                  <input
                    id="t2i-bg2"
                    type="color"
                    value={bgColor2}
                    onChange={(e) => setBgColor2(e.target.value)}
                    className="h-9 w-full cursor-pointer rounded-lg border border-[#DCDCDC] bg-white p-0.5"
                  />
                </div>
              )}
              <div>
                <label htmlFor="t2i-text-color" className="mb-1 block text-xs font-semibold text-[#595959]">
                  Text Color
                </label>
                <input
                  id="t2i-text-color"
                  type="color"
                  value={textColor}
                  onChange={(e) => setTextColor(e.target.value)}
                  className="h-9 w-full cursor-pointer rounded-lg border border-[#DCDCDC] bg-white p-0.5"
                />
              </div>
              <div>
                <label htmlFor="t2i-accent" className="mb-1 block text-xs font-semibold text-[#595959]">
                  Accent / Frame
                </label>
                <input
                  id="t2i-accent"
                  type="color"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="h-9 w-full cursor-pointer rounded-lg border border-[#DCDCDC] bg-white p-0.5"
                />
              </div>
            </div>

            {bgMode === 'gradient' && (
              <div>
                <label htmlFor="t2i-angle" className="mb-1 block text-xs font-semibold text-[#595959]">
                  Gradient Angle ({gradientAngle}°)
                </label>
                <input
                  id="t2i-angle"
                  type="range"
                  min={0}
                  max={360}
                  value={gradientAngle}
                  onChange={(e) => setGradientAngle(Number(e.target.value))}
                  className="w-full accent-[#D71920]"
                />
              </div>
            )}

            {bgMode === 'image' && bgLoaded && (
              <div>
                <label htmlFor="t2i-overlay" className="mb-1 block text-xs font-semibold text-[#595959]">
                  Photo Dark Overlay ({Math.round(overlayOpacity * 100)}%)
                </label>
                <input
                  id="t2i-overlay"
                  type="range"
                  min={0}
                  max={0.85}
                  step={0.05}
                  value={overlayOpacity}
                  onChange={(e) => setOverlayOpacity(Number(e.target.value))}
                  className="w-full accent-[#D71920]"
                />
              </div>
            )}

            <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#333333]">
              <input
                type="checkbox"
                checked={showFrame}
                onChange={(e) => setShowFrame(e.target.checked)}
                className="h-4 w-4 accent-[#D71920]"
              />
              Show subtle inset border frame
            </label>
          </div>
        </div>

        {/* Typography controls */}
        <div className="rounded-xl bg-[#F5F5F5] p-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="t2i-font" className="mb-1 block text-xs font-semibold text-[#595959]">
                Font Family
              </label>
              <select
                id="t2i-font"
                value={fontFamily}
                onChange={(e) => setFontFamily(e.target.value as TextImageFont)}
                className="w-full rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-sm text-[#1A1A1A]"
              >
                {TEXT_IMAGE_FONTS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <span className="mb-1 block text-xs font-semibold text-[#595959]">Alignment &amp; Weight</span>
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'left' as const, icon: AlignLeft, label: 'Align left' },
                  { id: 'center' as const, icon: AlignCenter, label: 'Align center' },
                  { id: 'right' as const, icon: AlignRight, label: 'Align right' },
                ].map((item) => {
                  const Icon = item.icon;
                  const active = align === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-label={item.label}
                      aria-pressed={active}
                      onClick={() => setAlign(item.id)}
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
                        active
                          ? 'border-[#D71920] bg-[#D71920] text-white'
                          : 'border-[#DCDCDC] bg-white text-[#333333] hover:border-[#D71920]'
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </button>
                  );
                })}
                <button
                  type="button"
                  aria-pressed={bold}
                  onClick={() => setBold((b) => !b)}
                  className={`h-9 rounded-lg border px-3 text-xs font-bold transition-colors ${
                    bold
                      ? 'border-[#D71920] bg-[#D71920] text-white'
                      : 'border-[#DCDCDC] bg-white text-[#333333] hover:border-[#D71920]'
                  }`}
                >
                  Bold
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="t2i-size" className="mb-1 block text-xs font-semibold text-[#595959]">
                Font Size ({fontSize}px)
              </label>
              <input
                id="t2i-size"
                type="range"
                min={24}
                max={140}
                value={fontSize}
                onChange={(e) => setFontSize(Number(e.target.value))}
                className="w-full accent-[#D71920]"
              />
            </div>
            <div>
              <label htmlFor="t2i-lh" className="mb-1 block text-xs font-semibold text-[#595959]">
                Line Spacing ({lineHeight.toFixed(2)}×)
              </label>
              <input
                id="t2i-lh"
                type="range"
                min={1.05}
                max={1.9}
                step={0.05}
                value={lineHeight}
                onChange={(e) => setLineHeight(Number(e.target.value))}
                className="w-full accent-[#D71920]"
              />
            </div>
            <div>
              <label htmlFor="t2i-pad" className="mb-1 block text-xs font-semibold text-[#595959]">
                Padding ({padding}px)
              </label>
              <input
                id="t2i-pad"
                type="range"
                min={32}
                max={200}
                step={4}
                value={padding}
                onChange={(e) => setPadding(Number(e.target.value))}
                className="w-full accent-[#D71920]"
              />
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-semibold text-[#595959]">Vertical Position</span>
            <div className="flex flex-wrap gap-2">
              {(['top', 'middle', 'bottom'] as const).map((pos) => (
                <button
                  key={pos}
                  type="button"
                  aria-pressed={verticalAlign === pos}
                  onClick={() => setVerticalAlign(pos)}
                  className={`min-h-[36px] rounded-lg px-3.5 text-xs font-semibold capitalize transition-colors ${
                    verticalAlign === pos
                      ? 'bg-[#D71920] text-white'
                      : 'border border-[#DCDCDC] bg-white text-[#333333] hover:border-[#D71920]'
                  }`}
                >
                  {pos}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Export settings */}
        <div className="rounded-xl bg-[#F5F5F5] p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="t2i-format" className="mb-1 block text-xs font-semibold text-[#595959]">
                Output Format
              </label>
              <select
                id="t2i-format"
                value={format}
                onChange={(e) => setFormat(e.target.value as typeof format)}
                className="w-full rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-sm text-[#1A1A1A]"
              >
                <option value="image/png">PNG (Crisp text)</option>
                <option value="image/jpeg">JPG (Small file)</option>
                <option value="image/webp">WebP (Modern web)</option>
              </select>
            </div>
            <div>
              <label htmlFor="t2i-filename" className="mb-1 block text-xs font-semibold text-[#595959]">
                File Name
              </label>
              <input
                id="t2i-filename"
                type="text"
                value={filename}
                onChange={(e) => setFilename(e.target.value)}
                className="w-full rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-sm text-[#1A1A1A]"
              />
            </div>
            {format !== 'image/png' ? (
              <div>
                <label htmlFor="t2i-quality" className="mb-1 block text-xs font-semibold text-[#595959]">
                  Quality ({Math.round(quality * 100)}%)
                </label>
                <input
                  id="t2i-quality"
                  type="range"
                  min={0.4}
                  max={1}
                  step={0.05}
                  value={quality}
                  onChange={(e) => setQuality(Number(e.target.value))}
                  className="mt-2 w-full accent-[#D71920]"
                />
              </div>
            ) : (
              <div className="flex items-end">
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg border border-[#DCDCDC] bg-white px-3 text-xs font-semibold text-[#333333] hover:border-[#D71920] hover:text-[#D71920]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Reset Design
                </button>
              </div>
            )}
          </div>
          {format !== 'image/png' && (
            <button
              type="button"
              onClick={handleReset}
              className="mt-3 inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#DCDCDC] bg-white px-3 text-xs font-semibold text-[#333333] hover:border-[#D71920] hover:text-[#D71920]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset Design
            </button>
          )}
        </div>
      </div>

      {/* Live Preview column */}
      <div className="lg:col-span-5">
        <div className="sticky top-24 rounded-xl border border-[#E5E5E5] bg-white p-4 space-y-4">
          <div className="flex items-center justify-between gap-2 text-xs text-[#595959]">
            <span className="font-semibold text-[#1A1A1A]">Live Preview</span>
            <span className="tabular-nums">
              {preset.width} × {preset.height} px · {extForMime(format).toUpperCase()}
              {approxBytes !== null ? ` · ~${formatBytes(approxBytes)}` : ''}
            </span>
          </div>

          <div className="flex items-center justify-center overflow-hidden rounded-lg border border-[#E5E5E5] bg-[#F5F5F5] p-3">
            <canvas
              ref={canvasRef}
              aria-label="Live generated text image preview"
              className="h-auto max-h-[460px] w-full object-contain shadow-xs"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-[#D71920]/30 bg-[#FDF2F2] px-3.5 py-2.5 text-xs text-[#A50F17]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#D71920] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#A50F17]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Download {outFilename}
            </button>

            <button
              type="button"
              onClick={handleCopyImage}
              className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-[#DCDCDC] bg-white px-5 text-sm font-semibold text-[#1A1A1A] transition-colors hover:border-[#D71920] hover:text-[#D71920]"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                  Copied PNG to Clipboard
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  Copy Image
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
