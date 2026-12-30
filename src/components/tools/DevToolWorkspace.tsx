import { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  RefreshCw,
  Upload,
} from 'lucide-react';
import type { ToolItem } from '../../data/toolsCatalog';
import {
  computeAllHashes,
  decodeBase64Utf8,
  encodeBase64Utf8,
  formatCss,
  formatHtml,
  formatJs,
  generatePassword,
  generateUuidV4,
  hexToColorModels,
  minifyCss,
  minifyHtml,
  minifyJs,
  minifyJson,
  validateJson,
} from '../../utils/devEngine';
import { copyToClipboard, downloadDataUrl, downloadText } from '../../utils/download';

function CopyButton({ value, label = 'Copy' }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      disabled={!value}
      onClick={async () => {
        const ok = await copyToClipboard(value);
        if (ok) {
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        }
      }}
      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#DCDCDC] bg-white px-3 py-1.5 text-xs font-semibold text-[#333333] transition-colors hover:border-[#D71920] hover:text-[#D71920] disabled:opacity-40 whitespace-nowrap"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-[#16A34A]" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? 'Copied' : label}
    </button>
  );
}

function ClearBtn({ onClick, disabled = false }: { onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="inline-flex min-h-[34px] items-center rounded-lg border border-[#DCDCDC] bg-white px-3 py-1 text-xs font-semibold text-[#595959] transition-colors hover:border-[#D71920] hover:text-[#D71920] disabled:opacity-40 whitespace-nowrap"
    >
      Clear
    </button>
  );
}

// ---------- QR CODE GENERATOR ----------
function QrCodeTool() {
  const [mode, setMode] = useState<'text' | 'wifi' | 'email' | 'phone'>('text');
  const [text, setText] = useState('https://toolsuniverse.com');
  const [wifiSsid, setWifiSsid] = useState('');
  const [wifiPass, setWifiPass] = useState('');
  const [wifiEnc, setWifiEnc] = useState<'WPA' | 'WEP' | 'nopass'>('WPA');
  const [emailTo, setEmailTo] = useState('');
  const [emailSubj, setEmailSubj] = useState('');
  const [phone, setPhone] = useState('');

  const [size, setSize] = useState(320);
  const [fg, setFg] = useState('#1A1A1A');
  const [bg, setBg] = useState('#FFFFFF');
  const [ecc, setEcc] = useState<'L' | 'M' | 'Q' | 'H'>('M');
  const [svgOutput, setSvgOutput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const payload = useMemo(() => {
    if (mode === 'wifi') return wifiSsid ? `WIFI:T:${wifiEnc};S:${wifiSsid};P:${wifiPass};;` : '';
    if (mode === 'email') return emailTo ? `mailto:${emailTo}${emailSubj ? `?subject=${encodeURIComponent(emailSubj)}` : ''}` : '';
    if (mode === 'phone') return phone ? `tel:${phone}` : '';
    return text.trim();
  }, [mode, text, wifiSsid, wifiPass, wifiEnc, emailTo, emailSubj, phone]);

  useEffect(() => {
    if (!payload) {
      setError(null);
      setSvgOutput('');
      const ctx = canvasRef.current?.getContext('2d');
      if (ctx && canvasRef.current) ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        setError(null);
        if (canvasRef.current) {
          await QRCode.toCanvas(canvasRef.current, payload, {
            width: size,
            margin: 2,
            errorCorrectionLevel: ecc,
            color: { dark: fg, light: bg },
          });
          canvasRef.current.style.width = '';
          canvasRef.current.style.height = '';
        }
        const svg = await QRCode.toString(payload, {
          type: 'svg',
          width: size,
          margin: 2,
          errorCorrectionLevel: ecc,
          color: { dark: fg, light: bg },
        });
        if (!cancelled) setSvgOutput(svg);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Unable to generate QR code.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [payload, size, fg, bg, ecc]);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <div className="space-y-5 lg:col-span-7">
        <div className="flex flex-wrap gap-2">
          {([
            ['text', 'URL / Text'],
            ['wifi', 'Wi-Fi'],
            ['email', 'Email'],
            ['phone', 'Phone'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setMode(id)}
              className={`min-h-[40px] rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                mode === id
                  ? 'bg-[#D71920] text-white'
                  : 'bg-[#F5F5F5] text-[#333333] hover:bg-[#ECECEC]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {mode === 'text' && (
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="qr-text" className="text-sm font-semibold text-[#1A1A1A]">
                URL or Text Content
              </label>
              <ClearBtn disabled={!text} onClick={() => setText('')} />
            </div>
            <textarea
              id="qr-text"
              rows={4}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Enter a link, message, or code..."
              className="w-full rounded-xl border border-[#DCDCDC] bg-white px-4 py-3 text-sm focus:border-[#D71920] focus:outline-none focus:ring-2 focus:ring-[#D71920]/15"
            />
          </div>
        )}

        {mode === 'wifi' && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="wifi-ssid" className="mb-1.5 block text-sm font-semibold text-[#1A1A1A]">
                Network Name (SSID)
              </label>
              <input
                id="wifi-ssid"
                value={wifiSsid}
                onChange={(e) => setWifiSsid(e.target.value)}
                placeholder="Office_WiFi"
                className="w-full rounded-xl border border-[#DCDCDC] px-4 py-2.5 text-sm focus:border-[#D71920] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="wifi-pass" className="mb-1.5 block text-sm font-semibold text-[#1A1A1A]">
                Password
              </label>
              <input
                id="wifi-pass"
                value={wifiPass}
                onChange={(e) => setWifiPass(e.target.value)}
                placeholder="Password"
                className="w-full rounded-xl border border-[#DCDCDC] px-4 py-2.5 text-sm focus:border-[#D71920] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="wifi-enc" className="mb-1.5 block text-sm font-semibold text-[#1A1A1A]">
                Security
              </label>
              <select
                id="wifi-enc"
                value={wifiEnc}
                onChange={(e) => setWifiEnc(e.target.value as 'WPA' | 'WEP' | 'nopass')}
                className="w-full rounded-xl border border-[#DCDCDC] bg-white px-4 py-2.5 text-sm focus:border-[#D71920] focus:outline-none"
              >
                <option value="WPA">WPA / WPA2</option>
                <option value="WEP">WEP</option>
                <option value="nopass">None (Open)</option>
              </select>
            </div>
          </div>
        )}

        {mode === 'email' && (
          <div className="space-y-4">
            <div>
              <label htmlFor="qr-email" className="mb-1.5 block text-sm font-semibold text-[#1A1A1A]">
                Recipient Email
              </label>
              <input
                id="qr-email"
                type="email"
                value={emailTo}
                onChange={(e) => setEmailTo(e.target.value)}
                placeholder="hello@example.com"
                className="w-full rounded-xl border border-[#DCDCDC] px-4 py-2.5 text-sm focus:border-[#D71920] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="qr-subj" className="mb-1.5 block text-sm font-semibold text-[#1A1A1A]">
                Subject (optional)
              </label>
              <input
                id="qr-subj"
                value={emailSubj}
                onChange={(e) => setEmailSubj(e.target.value)}
                placeholder="Quick inquiry"
                className="w-full rounded-xl border border-[#DCDCDC] px-4 py-2.5 text-sm focus:border-[#D71920] focus:outline-none"
              />
            </div>
          </div>
        )}

        {mode === 'phone' && (
          <div>
            <label htmlFor="qr-phone" className="mb-1.5 block text-sm font-semibold text-[#1A1A1A]">
              Phone Number
            </label>
            <input
              id="qr-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1 555 234 5678"
              className="w-full rounded-xl border border-[#DCDCDC] px-4 py-2.5 text-sm focus:border-[#D71920] focus:outline-none"
            />
          </div>
        )}

        <div className="grid grid-cols-2 gap-4 rounded-xl bg-[#F5F5F5] p-4 sm:grid-cols-4">
          <div>
            <label htmlFor="qr-size" className="mb-1 block text-xs font-semibold text-[#595959]">
              Size ({size}px)
            </label>
            <input
              id="qr-size"
              type="range"
              min={160}
              max={640}
              step={20}
              value={size}
              onChange={(e) => setSize(Number(e.target.value))}
              className="w-full accent-[#D71920]"
            />
          </div>
          <div>
            <label htmlFor="qr-ecc" className="mb-1 block text-xs font-semibold text-[#595959]">
              Correction
            </label>
            <select
              id="qr-ecc"
              value={ecc}
              onChange={(e) => setEcc(e.target.value as 'L' | 'M' | 'Q' | 'H')}
              className="w-full rounded-lg border border-[#DCDCDC] bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="L">Low (7%)</option>
              <option value="M">Medium (15%)</option>
              <option value="Q">Quartile (25%)</option>
              <option value="H">High (30%)</option>
            </select>
          </div>
          <div>
            <label htmlFor="qr-fg" className="mb-1 block text-xs font-semibold text-[#595959]">
              Foreground
            </label>
            <input
              id="qr-fg"
              type="color"
              value={fg}
              onChange={(e) => setFg(e.target.value)}
              className="h-9 w-full cursor-pointer rounded-lg border border-[#DCDCDC] bg-white p-0.5"
            />
          </div>
          <div>
            <label htmlFor="qr-bg" className="mb-1 block text-xs font-semibold text-[#595959]">
              Background
            </label>
            <input
              id="qr-bg"
              type="color"
              value={bg}
              onChange={(e) => setBg(e.target.value)}
              className="h-9 w-full cursor-pointer rounded-lg border border-[#DCDCDC] bg-white p-0.5"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-col items-center justify-center rounded-xl border border-[#E5E5E5] bg-[#F5F5F5] p-6 lg:col-span-5">
        {error ? (
          <div role="alert" className="flex items-center gap-2 text-sm text-[#A50F17]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        ) : (
          <div className="rounded-xl bg-white p-4 shadow-xs">
            <canvas
              ref={canvasRef}
              data-testid="qr-canvas"
              className="h-auto max-w-[260px] w-full"
            />
          </div>
        )}
        {!payload && (
          <p className="mt-3 text-sm text-[#595959]">Enter content to generate your QR code.</p>
        )}
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            disabled={!payload || Boolean(error)}
            onClick={() => {
              if (canvasRef.current) downloadDataUrl(canvasRef.current.toDataURL('image/png'), 'tools-universe-qr.png');
            }}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#D71920] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#A50F17] disabled:opacity-40 whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            Download PNG
          </button>
          <button
            type="button"
            disabled={!svgOutput}
            onClick={() => downloadText(svgOutput, 'tools-universe-qr.svg', 'image/svg+xml;charset=utf-8')}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#DCDCDC] bg-white px-5 py-2.5 text-sm font-semibold text-[#333333] transition-colors hover:border-[#D71920] hover:text-[#D71920] disabled:opacity-40 whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            Download SVG
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------- JSON FORMATTER & VALIDATOR ----------
function JsonTool({ validatorOnly = false }: { validatorOnly?: boolean }) {
  const [input, setInput] = useState('{"name":"Tools Universe","tools":89,"categories":["PDF","Image","Document","Text","Calculators","Developer"],"free":true}');
  const [indent, setIndent] = useState<'2' | '4' | 'tab'>('2');
  const [output, setOutput] = useState('');
  const [validation, setValidation] = useState(() => validateJson(input, 2));

  useEffect(() => {
    const ind = indent === 'tab' ? '\t' : Number(indent);
    const res = validateJson(input, ind);
    setValidation(res);
    if (validatorOnly && res.valid && res.formatted) setOutput(res.formatted);
  }, [input, indent, validatorOnly]);

  function handleFormat() {
    const ind = indent === 'tab' ? '\t' : Number(indent);
    const res = validateJson(input, ind);
    setValidation(res);
    if (res.valid && res.formatted) setOutput(res.formatted);
  }

  function handleMinify() {
    const res = validateJson(input, 2);
    setValidation(res);
    if (res.valid) setOutput(minifyJson(input));
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleFormat}
            className="min-h-[40px] rounded-lg bg-[#D71920] px-4 py-2 text-sm font-semibold text-white hover:bg-[#A50F17] whitespace-nowrap"
          >
            {validatorOnly ? 'Validate JSON' : 'Format JSON'}
          </button>
          {!validatorOnly && (
            <button
              type="button"
              onClick={handleMinify}
              className="min-h-[40px] rounded-lg bg-[#F5F5F5] px-4 py-2 text-sm font-semibold text-[#333333] hover:bg-[#ECECEC] whitespace-nowrap"
            >
              Minify
            </button>
          )}
          <select
            aria-label="Indentation size"
            value={indent}
            onChange={(e) => setIndent(e.target.value as '2' | '4' | 'tab')}
            className="min-h-[40px] rounded-lg border border-[#DCDCDC] bg-white px-3 text-sm"
          >
            <option value="2">2 spaces</option>
            <option value="4">4 spaces</option>
            <option value="tab">Tab</option>
          </select>
        </div>
        <button
          type="button"
          onClick={() => {
            setInput('');
            setOutput('');
          }}
          className="text-sm font-medium text-[#595959] hover:text-[#D71920]"
        >
          Clear
        </button>
      </div>

      {input.trim() && (
        <div
          role="status"
          className={`flex flex-wrap items-center gap-2 rounded-lg border px-4 py-3 text-sm ${
            validation.valid
              ? 'border-[#16A34A]/30 bg-[#F0FDF4] text-[#166534]'
              : 'border-[#D71920]/30 bg-[#FDF2F2] text-[#A50F17]'
          }`}
        >
          {validation.valid ? (
            <>
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span className="font-semibold">Valid JSON</span>
              {validation.stats && (
                <span className="text-xs text-[#166534]/80 tabular-nums">
                  · Root: {validation.stats.type} · Keys: {validation.stats.keys} · Depth: {validation.stats.depth} · {validation.stats.sizeBytes} bytes
                </span>
              )}
            </>
          ) : (
            <>
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span className="font-semibold">Invalid JSON:</span>
              <span>{validation.error}</span>
            </>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div>
          <label htmlFor="json-input" className="mb-1.5 block text-sm font-semibold text-[#1A1A1A]">
            Input JSON
          </label>
          <textarea
            id="json-input"
            rows={14}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            spellCheck={false}
            placeholder='{"key": "value"}'
            className="w-full rounded-xl border border-[#DCDCDC] bg-white p-4 font-mono text-xs leading-relaxed focus:border-[#D71920] focus:outline-none focus:ring-2 focus:ring-[#D71920]/15 tu-scroll"
          />
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="json-output" className="text-sm font-semibold text-[#1A1A1A]">
              Output
            </label>
            <div className="flex items-center gap-2">
              <CopyButton value={output} />
              <button
                type="button"
                disabled={!output}
                onClick={() => downloadText(output, 'formatted.json', 'application/json')}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#DCDCDC] bg-white px-3 py-1.5 text-xs font-semibold text-[#333333] hover:border-[#D71920] hover:text-[#D71920] disabled:opacity-40"
              >
                <Download className="h-3.5 w-3.5" />
                Download
              </button>
            </div>
          </div>
          <textarea
            id="json-output"
            rows={14}
            readOnly
            value={output}
            placeholder="Formatted JSON output will appear here..."
            className="w-full rounded-xl border border-[#E5E5E5] bg-[#F5F5F5] p-4 font-mono text-xs leading-relaxed text-[#1A1A1A] tu-scroll"
          />
        </div>
      </div>
    </div>
  );
}

// ---------- CODE FORMATTERS (HTML / CSS / JS) ----------
function CodeFormatterTool({ lang }: { lang: 'html' | 'css' | 'js' }) {
  const sample =
    lang === 'html'
      ? '<div class="card"><h1>Tools Universe</h1><p>Fast browser utilities.</p><button>Explore</button></div>'
      : lang === 'css'
        ? '.btn{background:#D71920;color:#fff;padding:12px 20px;border-radius:8px;}.btn:hover{background:#A50F17;}'
        : 'function greet(name){if(name){return "Hello, "+name+"!";}return "Welcome";}console.log(greet("Universe"));';

  const [input, setInput] = useState(sample);
  const [indent, setIndent] = useState<'2' | '4' | 'tab'>('2');
  const [output, setOutput] = useState('');

  const indentUnit = indent === 'tab' ? '\t' : ' '.repeat(Number(indent));
  const ext = lang === 'js' ? 'js' : lang;

  function runFormat() {
    if (lang === 'html') setOutput(formatHtml(input, indentUnit));
    else if (lang === 'css') setOutput(formatCss(input, indentUnit));
    else setOutput(formatJs(input, indentUnit));
  }

  function runMinify() {
    if (lang === 'html') setOutput(minifyHtml(input));
    else if (lang === 'css') setOutput(minifyCss(input));
    else setOutput(minifyJs(input));
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={runFormat}
          className="min-h-[40px] rounded-lg bg-[#D71920] px-4 py-2 text-sm font-semibold text-white hover:bg-[#A50F17] whitespace-nowrap"
        >
          Format {lang.toUpperCase()}
        </button>
        <button
          type="button"
          onClick={runMinify}
          className="min-h-[40px] rounded-lg bg-[#F5F5F5] px-4 py-2 text-sm font-semibold text-[#333333] hover:bg-[#ECECEC] whitespace-nowrap"
        >
          Minify
        </button>
        <select
          aria-label="Indentation"
          value={indent}
          onChange={(e) => setIndent(e.target.value as '2' | '4' | 'tab')}
          className="min-h-[40px] rounded-lg border border-[#DCDCDC] bg-white px-3 text-sm"
        >
          <option value="2">2 spaces</option>
          <option value="4">4 spaces</option>
          <option value="tab">Tab</option>
        </select>
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="code-in" className="text-sm font-semibold text-[#1A1A1A]">
              Input {lang.toUpperCase()}
            </label>
            <ClearBtn disabled={!input && !output} onClick={() => { setInput(''); setOutput(''); }} />
          </div>
          <textarea
            id="code-in"
            rows={14}
            spellCheck={false}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="w-full rounded-xl border border-[#DCDCDC] bg-white p-4 font-mono text-xs leading-relaxed focus:border-[#D71920] focus:outline-none tu-scroll"
          />
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="code-out" className="text-sm font-semibold text-[#1A1A1A]">
              Formatted Output
            </label>
            <div className="flex items-center gap-2">
              <CopyButton value={output} />
              <button
                type="button"
                disabled={!output}
                onClick={() => downloadText(output, `formatted.${ext}`)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#DCDCDC] bg-white px-3 py-1.5 text-xs font-semibold text-[#333333] hover:border-[#D71920] hover:text-[#D71920] disabled:opacity-40"
              >
                <Download className="h-3.5 w-3.5" />
                Download
              </button>
            </div>
          </div>
          <textarea
            id="code-out"
            rows={14}
            readOnly
            value={output}
            placeholder="Click Format or Minify to process..."
            className="w-full rounded-xl border border-[#E5E5E5] bg-[#F5F5F5] p-4 font-mono text-xs leading-relaxed tu-scroll"
          />
        </div>
      </div>
    </div>
  );
}

// ---------- BASE64 & URL ENCODE/DECODE ----------
function EncodingTool({ mode }: { mode: 'b64-enc' | 'b64-dec' | 'url-enc' | 'url-dec' }) {
  const [input, setInput] = useState(
    mode === 'b64-dec'
      ? 'VG9vbHMgVW5pdmVyc2U='
      : mode === 'url-dec'
        ? 'https%3A%2F%2Ftoolsuniverse.com%2Ftools%3Fcategory%3Dpdf'
        : mode === 'url-enc'
          ? 'https://toolsuniverse.com/search?q=PDF to Word&free=true'
          : 'Tools Universe — All Your Digital Tools in One Universe',
  );
  const [urlSafe, setUrlSafe] = useState(false);
  const [componentMode, setComponentMode] = useState(true);
  const [dataUri, setDataUri] = useState('');

  const result = useMemo(() => {
    if (!input) return { output: '', error: null as string | null };
    try {
      if (mode === 'b64-enc') return { output: encodeBase64Utf8(input, urlSafe), error: null };
      if (mode === 'b64-dec') return { output: decodeBase64Utf8(input), error: null };
      if (mode === 'url-enc')
        return {
          output: componentMode ? encodeURIComponent(input) : encodeURI(input),
          error: null,
        };
      return { output: decodeURIComponent(input.replace(/\+/g, ' ')), error: null };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Invalid encoded input string.',
      };
    }
  }, [input, mode, urlSafe, componentMode]);

  function handleFileToBase64(file: File | undefined) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setDataUri(String(reader.result || ''));
    reader.readAsDataURL(file);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-4">
        {mode === 'b64-enc' && (
          <>
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-[#333333]">
              <input
                type="checkbox"
                checked={urlSafe}
                onChange={(e) => setUrlSafe(e.target.checked)}
                className="h-4 w-4 accent-[#D71920]"
              />
              URL-safe Base64
            </label>
            <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-lg border border-[#DCDCDC] bg-white px-3 py-1.5 text-xs font-semibold text-[#333333] hover:border-[#D71920]">
              <Upload className="h-3.5 w-3.5 text-[#D71920]" />
              Encode File to Data URI
              <input
                type="file"
                className="sr-only"
                onChange={(e) => handleFileToBase64(e.target.files?.[0])}
              />
            </label>
          </>
        )}
        {mode === 'url-enc' && (
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-[#333333]">
            <input
              type="checkbox"
              checked={componentMode}
              onChange={(e) => setComponentMode(e.target.checked)}
              className="h-4 w-4 accent-[#D71920]"
            />
            Encode full component (encodeURIComponent)
          </label>
        )}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="enc-in" className="text-sm font-semibold text-[#1A1A1A]">
              Input
            </label>
            <ClearBtn disabled={!input} onClick={() => setInput('')} />
          </div>
          <textarea
            id="enc-in"
            rows={10}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="w-full rounded-xl border border-[#DCDCDC] bg-white p-4 font-mono text-xs leading-relaxed focus:border-[#D71920] focus:outline-none tu-scroll"
          />
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="enc-out" className="text-sm font-semibold text-[#1A1A1A]">
              Result
            </label>
            <CopyButton value={result.output} />
          </div>
          {result.error ? (
            <div role="alert" className="flex items-start gap-2 rounded-xl border border-[#D71920]/30 bg-[#FDF2F2] p-4 text-sm text-[#A50F17]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{result.error}</span>
            </div>
          ) : (
            <textarea
              id="enc-out"
              rows={10}
              readOnly
              value={result.output}
              className="w-full rounded-xl border border-[#E5E5E5] bg-[#F5F5F5] p-4 font-mono text-xs leading-relaxed tu-scroll"
            />
          )}
        </div>
      </div>

      {dataUri && mode === 'b64-enc' && (
        <div className="rounded-xl border border-[#E5E5E5] bg-[#F5F5F5] p-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-semibold text-[#1A1A1A]">File Data URI Output</span>
            <CopyButton value={dataUri} label="Copy Data URI" />
          </div>
          <textarea
            rows={4}
            readOnly
            value={dataUri}
            className="w-full rounded-lg border border-[#DCDCDC] bg-white p-3 font-mono text-xs"
          />
        </div>
      )}
    </div>
  );
}

// ---------- PASSWORD GENERATOR ----------
function PasswordTool() {
  const [length, setLength] = useState(16);
  const [upper, setUpper] = useState(true);
  const [lower, setLower] = useState(true);
  const [numbers, setNumbers] = useState(true);
  const [symbols, setSymbols] = useState(true);
  const [excludeSimilar, setExcludeSimilar] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generated, setGenerated] = useState(() =>
    generatePassword({ length: 16, upper: true, lower: true, numbers: true, symbols: true, excludeSimilar: false }),
  );

  function regenerate(
    overrides?: Partial<{
      length: number;
      upper: boolean;
      lower: boolean;
      numbers: boolean;
      symbols: boolean;
      excludeSimilar: boolean;
    }>,
  ) {
    try {
      setError(null);
      setGenerated(
        generatePassword({
          length: overrides?.length ?? length,
          upper: overrides?.upper ?? upper,
          lower: overrides?.lower ?? lower,
          numbers: overrides?.numbers ?? numbers,
          symbols: overrides?.symbols ?? symbols,
          excludeSimilar: overrides?.excludeSimilar ?? excludeSimilar,
        }),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate password.');
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="rounded-xl border border-[#E5E5E5] bg-[#F5F5F5] p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            aria-label="Generated password"
            readOnly
            value={generated.password}
            className="min-w-0 flex-1 rounded-lg border border-[#DCDCDC] bg-white px-4 py-3 font-mono text-base font-semibold text-[#1A1A1A]"
          />
          <div className="flex items-center gap-2 shrink-0">
            <CopyButton value={generated.password} />
            <button
              type="button"
              onClick={() => regenerate()}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#D71920] px-4 py-2 text-xs font-semibold text-white hover:bg-[#A50F17] whitespace-nowrap"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Generate
            </button>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between text-xs text-[#595959]">
          <span>
            Strength: <strong className="text-[#1A1A1A]">{generated.strength}</strong>
          </span>
          <span className="tabular-nums">Entropy: {generated.entropyBits} bits</span>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-[#D71920]/30 bg-[#FDF2F2] px-4 py-3 text-sm text-[#A50F17]">
          {error}
        </div>
      )}

      <div className="space-y-4 rounded-xl border border-[#E5E5E5] bg-white p-5">
        <div>
          <div className="mb-1.5 flex items-center justify-between text-sm font-semibold text-[#1A1A1A]">
            <label htmlFor="pw-len">Password Length</label>
            <span className="tabular-nums text-[#D71920]">{length}</span>
          </div>
          <input
            id="pw-len"
            type="range"
            min={6}
            max={64}
            value={length}
            onChange={(e) => {
              const val = Number(e.target.value);
              setLength(val);
              regenerate({ length: val });
            }}
            className="w-full accent-[#D71920]"
          />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {([
            ['upper', 'Uppercase (A–Z)', upper, setUpper],
            ['lower', 'Lowercase (a–z)', lower, setLower],
            ['numbers', 'Numbers (0–9)', numbers, setNumbers],
            ['symbols', 'Symbols (!@#$...)', symbols, setSymbols],
            ['excludeSimilar', 'Exclude similar (i, l, 1, O, 0)', excludeSimilar, setExcludeSimilar],
          ] as const).map(([key, label, checked, setter]) => (
            <label key={key} className="flex cursor-pointer items-center gap-2.5 text-sm text-[#333333]">
              <input
                type="checkbox"
                checked={checked}
                onChange={(e) => {
                  const nextVal = e.target.checked;
                  setter(nextVal);
                  regenerate({ [key]: nextVal });
                }}
                className="h-4 w-4 accent-[#D71920]"
              />
              {label}
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}

// ---------- UUID GENERATOR ----------
function UuidTool() {
  const [count, setCount] = useState(5);
  const [uppercase, setUppercase] = useState(false);
  const [noHyphens, setNoHyphens] = useState(false);
  const [uuids, setUuids] = useState<string[]>(() => Array.from({ length: 5 }, () => generateUuidV4()));

  const formatted = useMemo(
    () =>
      uuids
        .map((u) => {
          let s = noHyphens ? u.replace(/-/g, '') : u;
          return uppercase ? s.toUpperCase() : s;
        })
        .join('\n'),
    [uuids, uppercase, noHyphens],
  );

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex flex-wrap items-end gap-4 rounded-xl bg-[#F5F5F5] p-4">
        <div>
          <label htmlFor="uuid-count" className="mb-1 block text-xs font-semibold text-[#595959]">
            Quantity (1–100)
          </label>
          <input
            id="uuid-count"
            type="number"
            min={1}
            max={100}
            value={count}
            onChange={(e) => setCount(Math.min(100, Math.max(1, Number(e.target.value) || 1)))}
            className="w-24 rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-sm tabular-nums"
          />
        </div>
        <label className="flex cursor-pointer items-center gap-2 pb-2 text-sm text-[#333333]">
          <input type="checkbox" checked={uppercase} onChange={(e) => setUppercase(e.target.checked)} className="h-4 w-4 accent-[#D71920]" />
          Uppercase
        </label>
        <label className="flex cursor-pointer items-center gap-2 pb-2 text-sm text-[#333333]">
          <input type="checkbox" checked={noHyphens} onChange={(e) => setNoHyphens(e.target.checked)} className="h-4 w-4 accent-[#D71920]" />
          Remove hyphens
        </label>
        <button
          type="button"
          onClick={() => setUuids(Array.from({ length: count }, () => generateUuidV4()))}
          className="ml-auto inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#D71920] px-5 py-2 text-sm font-semibold text-white hover:bg-[#A50F17] whitespace-nowrap"
        >
          <RefreshCw className="h-4 w-4" />
          Generate UUIDs
        </button>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-sm font-semibold text-[#1A1A1A]">Generated UUID v4 Values</span>
          <div className="flex gap-2">
            <CopyButton value={formatted} label="Copy All" />
            <button
              type="button"
              onClick={() => downloadText(formatted, 'uuids.txt')}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#DCDCDC] bg-white px-3 py-1.5 text-xs font-semibold text-[#333333] hover:border-[#D71920]"
            >
              <Download className="h-3.5 w-3.5" />
              Download
            </button>
          </div>
        </div>
        <textarea
          rows={Math.min(14, Math.max(5, count))}
          readOnly
          value={formatted}
          className="w-full rounded-xl border border-[#E5E5E5] bg-[#F5F5F5] p-4 font-mono text-sm leading-relaxed text-[#1A1A1A] tu-scroll"
        />
      </div>
    </div>
  );
}

// ---------- HASH GENERATOR ----------
function HashTool() {
  const [text, setText] = useState('Tools Universe');
  const [hashes, setHashes] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    computeAllHashes(text).then((res) => {
      if (active) setHashes(res);
    });
    return () => {
      active = false;
    };
  }, [text]);

  return (
    <div className="space-y-5">
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label htmlFor="hash-in" className="text-sm font-semibold text-[#1A1A1A]">
            Text to Hash
          </label>
          <ClearBtn disabled={!text} onClick={() => setText('')} />
        </div>
        <textarea
          id="hash-in"
          rows={4}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type or paste any text..."
          className="w-full rounded-xl border border-[#DCDCDC] bg-white p-4 text-sm focus:border-[#D71920] focus:outline-none"
        />
      </div>

      <div className="divide-y divide-[#E5E5E5] rounded-xl border border-[#E5E5E5] bg-white">
        {Object.entries(hashes).map(([algo, value]) => (
          <div key={algo} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:gap-4">
            <span className="w-20 shrink-0 text-xs font-bold text-[#D71920]">{algo}</span>
            <code className="min-w-0 flex-1 break-all font-mono text-xs text-[#1A1A1A]">{value}</code>
            <div className="shrink-0">
              <CopyButton value={value} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------- COLOR PICKER ----------
function ColorPickerTool() {
  const [hex, setHex] = useState('#D71920');
  const parsed = useMemo(() => {
    try {
      return { data: hexToColorModels(hex), error: null as string | null };
    } catch (err) {
      return { data: null, error: err instanceof Error ? err.message : 'Invalid color.' };
    }
  }, [hex]);

  return (
    <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
      <div className="space-y-4 md:col-span-5">
        <div
          className="flex h-48 w-full items-center justify-center rounded-xl border border-[#E5E5E5]"
          style={{ backgroundColor: parsed.data?.hex || '#D71920' }}
        >
          <span
            className="font-mono text-lg font-bold tracking-wide"
            style={{ color: (parsed.data?.contrastWhite ?? 5) >= 4.5 ? '#FFFFFF' : '#1A1A1A' }}
          >
            {parsed.data?.hex || hex}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <input
            aria-label="Pick a color"
            type="color"
            value={parsed.data?.hex || '#D71920'}
            onChange={(e) => setHex(e.target.value)}
            className="h-11 w-16 cursor-pointer rounded-lg border border-[#DCDCDC] bg-white p-0.5"
          />
          <input
            aria-label="HEX color code"
            value={hex}
            onChange={(e) => setHex(e.target.value)}
            placeholder="#D71920"
            className="flex-1 rounded-xl border border-[#DCDCDC] px-4 py-2.5 font-mono text-sm uppercase focus:border-[#D71920] focus:outline-none"
          />
        </div>
        {parsed.error && <p className="text-xs text-[#A50F17]">{parsed.error}</p>}
      </div>

      <div className="space-y-4 md:col-span-7">
        {parsed.data && (
          <>
            <div className="divide-y divide-[#E5E5E5] rounded-xl border border-[#E5E5E5] bg-white">
              {[
                ['HEX', parsed.data.hex],
                ['RGB', parsed.data.rgb],
                ['HSL', parsed.data.hsl],
                ['CMYK', parsed.data.cmyk],
              ].map(([label, val]) => (
                <div key={label} className="flex items-center justify-between gap-4 px-4 py-3.5">
                  <span className="w-16 text-xs font-bold text-[#595959]">{label}</span>
                  <code className="flex-1 font-mono text-sm text-[#1A1A1A]">{val}</code>
                  <CopyButton value={val} />
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-[#E5E5E5] bg-white p-4">
                <p className="text-xs text-[#595959]">Contrast on White (#FFFFFF)</p>
                <p className="mt-1 font-display text-2xl font-bold text-[#1A1A1A] tabular-nums">
                  {parsed.data.contrastWhite}:1
                </p>
                <p className="mt-1 text-xs font-medium text-[#595959]">
                  {parsed.data.contrastWhite >= 4.5 ? 'Passes WCAG AA normal text' : parsed.data.contrastWhite >= 3 ? 'Passes WCAG AA large text' : 'Low contrast for body text'}
                </p>
              </div>
              <div className="rounded-xl border border-[#E5E5E5] bg-[#1A1A1A] p-4 text-white">
                <p className="text-xs text-white/70">Contrast vs Dark Text (#333333)</p>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums">
                  {parsed.data.contrastDark}:1
                </p>
                <p className="mt-1 text-xs font-medium text-white/80">
                  {parsed.data.contrastDark >= 4.5 ? 'Passes WCAG AA normal text' : parsed.data.contrastDark >= 3 ? 'Passes WCAG AA large text' : 'Low contrast for body text'}
                </p>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ---------- MARKDOWN EDITOR ----------
function MarkdownTool() {
  const [md, setMd] = useState(
    `# Tools Universe

Write **clean Markdown** on the left and view a live, sanitized preview on the right.

## Highlights
- Fast browser-based utilities
- Red and white minimalist design
- Export as \`.md\` or \`.html\`

> Simple tools save hours every week.

| Category | Status |
| --- | --- |
| PDF Tools | Ready |
| Image Tools | Ready |
| Calculators | Ready |
`,
  );

  const renderedHtml = useMemo(() => {
    const raw = marked.parse(md, { async: false }) as string;
    return DOMPurify.sanitize(raw);
  }, [md]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium text-[#595959]">Live Markdown Editor & Sanitized Preview</span>
        <div className="flex flex-wrap gap-2">
          <CopyButton value={renderedHtml} label="Copy HTML" />
          <button
            type="button"
            onClick={() => downloadText(md, 'document.md', 'text/markdown;charset=utf-8')}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#DCDCDC] bg-white px-3 py-1.5 text-xs font-semibold text-[#333333] hover:border-[#D71920]"
          >
            <Download className="h-3.5 w-3.5" />
            Download .md
          </button>
          <button
            type="button"
            onClick={() =>
              downloadText(
                `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Exported Markdown</title></head><body>${renderedHtml}</body></html>`,
                'document.html',
                'text/html;charset=utf-8',
              )
            }
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#D71920] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#A50F17]"
          >
            <Download className="h-3.5 w-3.5" />
            Download .html
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="md-editor" className="text-sm font-semibold text-[#1A1A1A]">
              Markdown Source
            </label>
            <ClearBtn disabled={!md} onClick={() => setMd('')} />
          </div>
          <textarea
            id="md-editor"
            rows={18}
            value={md}
            onChange={(e) => setMd(e.target.value)}
            className="w-full rounded-xl border border-[#DCDCDC] bg-white p-4 font-mono text-xs leading-relaxed focus:border-[#D71920] focus:outline-none tu-scroll"
          />
        </div>
        <div>
          <span className="mb-1.5 block text-sm font-semibold text-[#1A1A1A]">Preview</span>
          <div
            className="tu-prose h-[412px] overflow-y-auto rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] p-6 tu-scroll"
            dangerouslySetInnerHTML={{ __html: renderedHtml }}
          />
        </div>
      </div>
    </div>
  );
}

export function DevToolWorkspace({ tool }: { tool: ToolItem }) {
  switch (tool.slug) {
    case 'qr-code-generator':
      return <QrCodeTool />;
    case 'json-formatter':
      return <JsonTool />;
    case 'json-validator':
      return <JsonTool validatorOnly />;
    case 'html-formatter':
      return <CodeFormatterTool lang="html" />;
    case 'css-formatter':
      return <CodeFormatterTool lang="css" />;
    case 'javascript-formatter':
      return <CodeFormatterTool lang="js" />;
    case 'base64-encoder':
      return <EncodingTool mode="b64-enc" />;
    case 'base64-decoder':
      return <EncodingTool mode="b64-dec" />;
    case 'url-encoder':
      return <EncodingTool mode="url-enc" />;
    case 'url-decoder':
      return <EncodingTool mode="url-dec" />;
    case 'password-generator':
      return <PasswordTool />;
    case 'uuid-generator':
      return <UuidTool />;
    case 'hash-generator':
      return <HashTool />;
    case 'color-picker':
      return <ColorPickerTool />;
    case 'markdown-editor':
      return <MarkdownTool />;
    default:
      return <JsonTool />;
  }
}
