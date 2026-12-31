import { useEffect, useMemo, useRef, useState } from 'react';
import { diffLines, diffWords } from 'diff';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Mic,
  MicOff,
  Pause,
  Play,
  Square,
} from 'lucide-react';
import type { ToolItem } from '../../data/toolsCatalog';
import { ClearButton } from './ClearButton';
import { copyToClipboard, downloadText } from '../../utils/download';
import { getHref, navigateTo } from '../../utils/router';
import {
  analyzeText,
  applyGrammarFixes,
  buildGoogleSearchPhrases,
  checkGrammar,
  checkSimilarity,
  convertCase,
  generateLoremIpsum,
  removeDuplicateLines,
  removeExtraSpaces,
  reverseText,
  sortLines,
  type CaseMode,
} from '../../utils/textEngine';
import { TextToPdfWorkspace } from './TextToPdfWorkspace';
import { HandwritingWorkspace } from './HandwritingWorkspace';
import { PlagiarismRemoverWorkspace } from './PlagiarismRemoverWorkspace';

function CopyBtn({ text, label = 'Copy Text' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      disabled={!text}
      onClick={async () => {
        if (await copyToClipboard(text)) {
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        }
      }}
      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#DCDCDC] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#333333] hover:border-[#D71920] hover:text-[#D71920] disabled:opacity-40 whitespace-nowrap"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-[#16A34A]" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? 'Copied' : label}
    </button>
  );
}

function ClearBtn({ onClick, label = 'Clear' }: { onClick: () => void; disabled?: boolean; label?: string }) {
  return <ClearButton onClick={onClick} label={label} />;
}

function MetricCard({ label, value, highlight = false }: { label: string; value: string | number; highlight?: boolean }) {
  return (
    <div className={`rounded-xl p-4 ${highlight ? 'border border-[#D71920]/25 bg-[#FDF2F2]' : 'bg-[#F5F5F5]'}`}>
      <p className="text-xs font-medium text-[#595959]">{label}</p>
      <p className={`mt-1 font-display text-2xl font-bold tabular-nums ${highlight ? 'text-[#D71920]' : 'text-[#1A1A1A]'}`}>
        {value}
      </p>
    </div>
  );
}

function formatDuration(sec: number): string {
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return s ? `${m}m ${s}s` : `${m}m`;
}

// ---------- COUNTERS (WORD / CHAR / SENTENCE / PARAGRAPH) ----------
function CounterTool({ focus }: { focus: 'word' | 'character' | 'sentence' | 'paragraph' }) {
  const [text, setText] = useState('');
  const stats = useMemo(() => analyzeText(text), [text]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <MetricCard highlight={focus === 'word'} label="Words" value={stats.words} />
        <MetricCard highlight={focus === 'character'} label="Characters" value={stats.characters} />
        <MetricCard highlight={focus === 'sentence'} label="Sentences" value={stats.sentences} />
        <MetricCard highlight={focus === 'paragraph'} label="Paragraphs" value={stats.paragraphs} />
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label htmlFor="counter-input" className="text-sm font-semibold text-[#1A1A1A]">
            Type or paste your text
          </label>
          <div className="flex items-center gap-2">
            <CopyBtn text={text} />
            <ClearBtn disabled={!text} onClick={() => setText('')} />
          </div>
        </div>
        <textarea
          id="counter-input"
          rows={9}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Start typing or paste your article, essay, or post here..."
          className="w-full rounded-xl border border-[#DCDCDC] bg-white p-4 text-sm leading-relaxed focus:border-[#D71920] focus:outline-none focus:ring-2 focus:ring-[#D71920]/15"
        />
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <MetricCard label="No Spaces" value={stats.charactersNoSpaces} />
        <MetricCard label="Lines" value={stats.lines} />
        <MetricCard label="Reading Time" value={formatDuration(stats.readingTimeSec)} />
        <MetricCard label="Speaking Time" value={formatDuration(stats.speakingTimeSec)} />
      </div>

      {focus === 'character' && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            ['SMS Message', 160],
            ['Meta Description', 160],
            ['Short Social Post', 280],
          ].map(([label, limit]) => {
            const pct = Math.min(100, (stats.characters / Number(limit)) * 100);
            const over = stats.characters > Number(limit);
            return (
              <div key={label as string} className="rounded-xl border border-[#E5E5E5] bg-white p-4">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-[#1A1A1A]">{label}</span>
                  <span className={`tabular-nums ${over ? 'text-[#D71920]' : 'text-[#595959]'}`}>
                    {stats.characters} / {limit}
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#F0F0F0]">
                  <div
                    className={`h-full transition-all ${over ? 'bg-[#D71920]' : 'bg-[#333333]'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {(focus === 'sentence' || focus === 'paragraph') && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <MetricCard label="Avg Words / Sentence" value={stats.avgWordsPerSentence} />
          <MetricCard label="Longest Sentence" value={`${stats.longestSentenceWords} words`} />
          <MetricCard label="Avg Words / Paragraph" value={stats.avgWordsPerParagraph} />
        </div>
      )}

      {stats.topKeywords.length > 0 && (
        <div className="rounded-xl border border-[#E5E5E5] bg-white p-4">
          <h3 className="mb-3 text-sm font-semibold text-[#1A1A1A]">Top Keywords</h3>
          <div className="grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-4">
            {stats.topKeywords.map((kw) => (
              <div key={kw.word} className="flex items-center justify-between border-b border-[#F0F0F0] pb-1.5 text-xs">
                <span className="truncate font-medium text-[#1A1A1A]">{kw.word}</span>
                <span className="ml-2 shrink-0 text-[#595959] tabular-nums">
                  {kw.count} ({kw.pct}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- CASE CONVERTER ----------
function CaseConverterTool() {
  const [text, setText] = useState('All your digital tools in one universe');
  const modes: { id: CaseMode; label: string }[] = [
    { id: 'upper', label: 'UPPERCASE' },
    { id: 'lower', label: 'lowercase' },
    { id: 'title', label: 'Title Case' },
    { id: 'sentence', label: 'Sentence case' },
    { id: 'camel', label: 'camelCase' },
    { id: 'pascal', label: 'PascalCase' },
    { id: 'snake', label: 'snake_case' },
    { id: 'kebab', label: 'kebab-case' },
    { id: 'toggle', label: 'tOGGLE cASE' },
  ];

  return (
    <div className="space-y-4">
      <textarea
        aria-label="Text to convert case"
        rows={8}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Enter text here..."
        className="w-full rounded-xl border border-[#DCDCDC] bg-white p-4 text-sm focus:border-[#D71920] focus:outline-none"
      />
      <div className="flex flex-wrap gap-2">
        {modes.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setText((prev) => convertCase(prev, m.id))}
            className="min-h-[38px] rounded-lg bg-[#F5F5F5] px-3.5 text-sm font-medium text-[#1A1A1A] transition-colors hover:bg-[#D71920] hover:text-white"
          >
            {m.label}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2 pt-2">
        <CopyBtn text={text} />
        <ClearBtn disabled={!text} onClick={() => setText('')} />
        <button
          type="button"
          onClick={() => downloadText(text, 'converted-text.txt')}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#DCDCDC] bg-white px-3.5 text-xs font-semibold hover:border-[#D71920]"
        >
          <Download className="h-3.5 w-3.5" />
          Download .txt
        </button>
      </div>
    </div>
  );
}

// ---------- REMOVE EXTRA SPACES ----------
function ExtraSpacesTool() {
  const [input, setInput] = useState('Hello    world!\n\n\n   Too   many    spaces    here.   ');
  const [collapseSpaces, setCollapseSpaces] = useState(true);
  const [trimLines, setTrimLines] = useState(true);
  const [removeBlankLines, setRemoveBlankLines] = useState(true);
  const [singleLine, setSingleLine] = useState(false);

  const output = useMemo(
    () => removeExtraSpaces(input, { collapseSpaces, trimLines, removeBlankLines, singleLine }),
    [input, collapseSpaces, trimLines, removeBlankLines, singleLine],
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-4 rounded-xl bg-[#F5F5F5] p-4 text-sm">
        {[
          ['Collapse multiple spaces', collapseSpaces, setCollapseSpaces],
          ['Trim line edges', trimLines, setTrimLines],
          ['Remove blank lines', removeBlankLines, setRemoveBlankLines],
          ['Merge into single line', singleLine, setSingleLine],
        ].map(([label, checked, setter]) => (
          <label key={label as string} className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={checked as boolean}
              onChange={(e) => (setter as (v: boolean) => void)(e.target.checked)}
              className="h-4 w-4 accent-[#D71920]"
            />
            {label as string}
          </label>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="space-y-2">
          <textarea aria-label="Input text" rows={9} value={input} onChange={(e) => setInput(e.target.value)} className="w-full rounded-xl border border-[#DCDCDC] bg-white p-4 text-sm focus:border-[#D71920] focus:outline-none" />
          <ClearBtn disabled={!input} onClick={() => setInput('')} />
        </div>
        <div className="space-y-2">
          <textarea aria-label="Cleaned text" rows={9} readOnly value={output} className="w-full rounded-xl border border-[#E5E5E5] bg-[#F5F5F5] p-4 text-sm" />
          <div className="flex gap-2">
            <CopyBtn text={output} />
            <button type="button" onClick={() => downloadText(output, 'cleaned-text.txt')} className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#DCDCDC] bg-white px-3.5 text-xs font-semibold hover:border-[#D71920]">
              <Download className="h-3.5 w-3.5" />
              Download .txt
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------- REVERSE TEXT ----------
function ReverseTextTool() {
  const [input, setInput] = useState('Tools Universe makes tasks simple.');
  const [mode, setMode] = useState<'chars' | 'words' | 'lines'>('chars');
  const output = useMemo(() => reverseText(input, mode), [input, mode]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {([
          ['chars', 'Reverse Characters'],
          ['words', 'Reverse Word Order'],
          ['lines', 'Reverse Line Order'],
        ] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setMode(id)}
            className={`min-h-[38px] rounded-lg px-4 text-sm font-semibold ${
              mode === id ? 'bg-[#D71920] text-white' : 'bg-[#F5F5F5] text-[#333333]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="space-y-2">
          <textarea aria-label="Input text" rows={8} value={input} onChange={(e) => setInput(e.target.value)} className="w-full rounded-xl border border-[#DCDCDC] bg-white p-4 text-sm focus:border-[#D71920] focus:outline-none" />
          <ClearBtn disabled={!input} onClick={() => setInput('')} />
        </div>
        <div className="space-y-2">
          <textarea aria-label="Reversed text" rows={8} readOnly value={output} className="w-full rounded-xl border border-[#E5E5E5] bg-[#F5F5F5] p-4 text-sm" />
          <CopyBtn text={output} />
        </div>
      </div>
    </div>
  );
}

// ---------- TEXT SORTER ----------
function TextSorterTool() {
  const [input, setInput] = useState('Orange\nApple\nBanana\nCherry\nDate');
  const [output, setOutput] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);

  const modes: { id: Parameters<typeof sortLines>[1]; label: string }[] = [
    { id: 'az', label: 'A → Z' },
    { id: 'za', label: 'Z → A' },
    { id: 'short', label: 'Shortest First' },
    { id: 'long', label: 'Longest First' },
    { id: 'num-asc', label: 'Number Asc' },
    { id: 'num-desc', label: 'Number Desc' },
    { id: 'shuffle', label: 'Shuffle' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {modes.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setOutput(sortLines(input, m.id, caseSensitive))}
            className="min-h-[38px] rounded-lg bg-[#F5F5F5] px-3.5 text-sm font-medium hover:bg-[#D71920] hover:text-white"
          >
            {m.label}
          </button>
        ))}
        <label className="ml-2 flex cursor-pointer items-center gap-2 text-sm text-[#333333]">
          <input type="checkbox" checked={caseSensitive} onChange={(e) => setCaseSensitive(e.target.checked)} className="h-4 w-4 accent-[#D71920]" />
          Case-sensitive
        </label>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="space-y-2">
          <textarea aria-label="Lines to sort" rows={10} value={input} onChange={(e) => setInput(e.target.value)} className="w-full rounded-xl border border-[#DCDCDC] bg-white p-4 text-sm focus:border-[#D71920] focus:outline-none" />
          <ClearBtn disabled={!input && !output} onClick={() => { setInput(''); setOutput(''); }} />
        </div>
        <div className="space-y-2">
          <textarea aria-label="Sorted output" rows={10} readOnly value={output} placeholder="Click a sort mode above..." className="w-full rounded-xl border border-[#E5E5E5] bg-[#F5F5F5] p-4 text-sm" />
          <div className="flex gap-2">
            <CopyBtn text={output} />
            <button type="button" disabled={!output} onClick={() => downloadText(output, 'sorted-lines.txt')} className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#DCDCDC] bg-white px-3.5 text-xs font-semibold hover:border-[#D71920] disabled:opacity-40">
              <Download className="h-3.5 w-3.5" />
              Download .txt
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------- DUPLICATE LINE REMOVER ----------
function DuplicateRemoverTool() {
  const [input, setInput] = useState('alpha\nbeta\nAlpha\ngamma\nbeta\ndelta\n');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [trim, setTrim] = useState(true);
  const [keepEmpty, setKeepEmpty] = useState(false);

  const res = useMemo(
    () => removeDuplicateLines(input, { caseSensitive, trim, keepEmpty }),
    [input, caseSensitive, trim, keepEmpty],
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        <MetricCard label="Original Lines" value={res.originalCount} />
        <MetricCard highlight label="Duplicates Removed" value={res.removedCount} />
        <MetricCard label="Unique Lines" value={res.uniqueCount} />
      </div>
      <div className="flex flex-wrap gap-4 rounded-xl bg-[#F5F5F5] p-4 text-sm">
        <label className="flex cursor-pointer items-center gap-2"><input type="checkbox" checked={caseSensitive} onChange={(e) => setCaseSensitive(e.target.checked)} className="h-4 w-4 accent-[#D71920]" />Case-sensitive</label>
        <label className="flex cursor-pointer items-center gap-2"><input type="checkbox" checked={trim} onChange={(e) => setTrim(e.target.checked)} className="h-4 w-4 accent-[#D71920]" />Trim whitespace</label>
        <label className="flex cursor-pointer items-center gap-2"><input type="checkbox" checked={keepEmpty} onChange={(e) => setKeepEmpty(e.target.checked)} className="h-4 w-4 accent-[#D71920]" />Keep blank lines</label>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="space-y-2">
          <textarea aria-label="Input lines" rows={9} value={input} onChange={(e) => setInput(e.target.value)} className="w-full rounded-xl border border-[#DCDCDC] bg-white p-4 text-sm" />
          <ClearBtn disabled={!input} onClick={() => setInput('')} />
        </div>
        <div className="space-y-2">
          <textarea aria-label="Unique lines" rows={9} readOnly value={res.output} className="w-full rounded-xl border border-[#E5E5E5] bg-[#F5F5F5] p-4 text-sm" />
          <div className="flex gap-2">
            <CopyBtn text={res.output} />
            <button type="button" onClick={() => downloadText(res.output, 'unique-lines.txt')} className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#DCDCDC] bg-white px-3.5 text-xs font-semibold hover:border-[#D71920]">
              <Download className="h-3.5 w-3.5" />
              Download .txt
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------- TEXT TO SPEECH ----------
function TextToSpeechTool() {
  const [text, setText] = useState('Welcome to Tools Universe. All your digital tools in one place.');
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceUri, setVoiceUri] = useState('');
  const [rate, setRate] = useState(1);
  const [pitch, setPitch] = useState(1);
  const [speaking, setSpeaking] = useState(false);
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    if (!supported) return;
    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices();
      setVoices(list);
      if (list.length > 0) {
        setVoiceUri((prev) => prev || list[0].voiceURI);
      }
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
      window.speechSynthesis.cancel();
    };
  }, [supported]);

  function speak() {
    if (!supported || !text.trim()) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const selected = voices.find((v) => v.voiceURI === voiceUri);
    if (selected) utter.voice = selected;
    utter.rate = rate;
    utter.pitch = pitch;
    utter.onstart = () => setSpeaking(true);
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utter);
  }

  if (!supported) {
    return (
      <div role="alert" className="rounded-xl border border-[#D71920]/30 bg-[#FDF2F2] p-5 text-sm text-[#A50F17]">
        Your browser does not support the Web Speech Synthesis API. Try a modern desktop or mobile browser such as Chrome, Edge, or Safari.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <textarea aria-label="Text to read aloud" rows={7} value={text} onChange={(e) => setText(e.target.value)} className="w-full rounded-xl border border-[#DCDCDC] bg-white p-4 text-sm focus:border-[#D71920] focus:outline-none" />
      <div className="grid grid-cols-1 gap-4 rounded-xl bg-[#F5F5F5] p-4 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#595959]">Voice</label>
          <select value={voiceUri} onChange={(e) => setVoiceUri(e.target.value)} className="w-full rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-sm">
            {voices.length === 0 ? <option value="">System Default</option> : voices.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name} ({v.lang})</option>)}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#595959]">Speed ({rate.toFixed(1)}×)</label>
          <input type="range" min={0.5} max={2} step={0.1} value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-full accent-[#D71920]" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#595959]">Pitch ({pitch.toFixed(1)})</label>
          <input type="range" min={0.5} max={2} step={0.1} value={pitch} onChange={(e) => setPitch(Number(e.target.value))} className="w-full accent-[#D71920]" />
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={speak} className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#D71920] px-5 text-sm font-semibold text-white hover:bg-[#A50F17]">
          <Play className="h-4 w-4" />
          {speaking ? 'Restart Speech' : 'Speak'}
        </button>
        <button type="button" onClick={() => window.speechSynthesis.pause()} className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#DCDCDC] bg-white px-4 text-sm font-semibold hover:border-[#D71920]">
          <Pause className="h-4 w-4" />
          Pause
        </button>
        <button type="button" onClick={() => { window.speechSynthesis.cancel(); setSpeaking(false); }} className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#DCDCDC] bg-white px-4 text-sm font-semibold hover:border-[#D71920]">
          <Square className="h-4 w-4" />
          Stop
        </button>
        <ClearBtn
          disabled={!text}
          onClick={() => {
            window.speechSynthesis.cancel();
            setSpeaking(false);
            setText('');
          }}
        />
      </div>
    </div>
  );
}

// ---------- SPEECH TO TEXT ----------
interface SpeechRecLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function SpeechToTextTool() {
  const [transcript, setTranscript] = useState('');
  const [lang, setLang] = useState('en-US');
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<SpeechRecLike | null>(null);

  const SpeechCtor =
    typeof window !== 'undefined'
      ? (window as unknown as { SpeechRecognition?: new () => SpeechRecLike; webkitSpeechRecognition?: new () => SpeechRecLike }).SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecLike }).webkitSpeechRecognition
      : undefined;

  useEffect(() => {
    return () => {
      recRef.current?.stop();
    };
  }, []);

  function toggleListening() {
    if (!SpeechCtor) return;
    if (listening) {
      recRef.current?.stop();
      setListening(false);
      return;
    }
    setError(null);
    const rec = new SpeechCtor();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = lang;
    rec.onresult = (event) => {
      let finalChunk = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          finalChunk += event.results[i][0].transcript + ' ';
        }
      }
      if (finalChunk) setTranscript((prev) => (prev + finalChunk).trimStart());
    };
    rec.onerror = (ev) => {
      setError(`Microphone error: ${ev.error}. Ensure microphone permission is allowed.`);
      setListening(false);
    };
    rec.onend = () => setListening(false);
    recRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      setError('Unable to start microphone recognition.');
    }
  }

  if (!SpeechCtor) {
    return (
      <div role="alert" className="rounded-xl border border-[#D71920]/30 bg-[#FDF2F2] p-5 text-sm text-[#A50F17]">
        Live browser speech recognition is not supported in this browser. Open this tool in Chrome, Edge, or Safari to transcribe microphone input.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <select aria-label="Recognition language" value={lang} onChange={(e) => setLang(e.target.value)} className="min-h-[42px] rounded-lg border border-[#DCDCDC] bg-white px-3 text-sm">
          <option value="en-US">English (US)</option>
          <option value="en-GB">English (UK)</option>
          <option value="ur-PK">Urdu (Pakistan)</option>
          <option value="hi-IN">Hindi (India)</option>
          <option value="ar-SA">Arabic</option>
          <option value="es-ES">Spanish</option>
          <option value="fr-FR">French</option>
        </select>
        <button
          type="button"
          onClick={toggleListening}
          className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg px-5 text-sm font-semibold text-white ${
            listening ? 'bg-[#1A1A1A] hover:bg-[#333333]' : 'bg-[#D71920] hover:bg-[#A50F17]'
          }`}
        >
          {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          {listening ? 'Stop Listening' : 'Start Listening'}
        </button>
      </div>
      {error && <p role="alert" className="text-sm text-[#A50F17]">{error}</p>}
      <textarea
        aria-label="Speech transcript"
        rows={9}
        value={transcript}
        onChange={(e) => setTranscript(e.target.value)}
        placeholder="Click Start Listening and speak clearly. Your transcript will appear here..."
        className="w-full rounded-xl border border-[#DCDCDC] bg-white p-4 text-sm focus:border-[#D71920] focus:outline-none"
      />
      <div className="flex flex-wrap items-center gap-2">
        <CopyBtn text={transcript} />
        <ClearBtn disabled={!transcript} onClick={() => setTranscript('')} />
        <button type="button" disabled={!transcript} onClick={() => downloadText(transcript, 'transcript.txt')} className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#DCDCDC] bg-white px-3.5 text-xs font-semibold hover:border-[#D71920] disabled:opacity-40">
          <Download className="h-3.5 w-3.5" />
          Download .txt
        </button>
      </div>
    </div>
  );
}

// ---------- LOREM IPSUM ----------
function LoremTool() {
  const [type, setType] = useState<'paragraphs' | 'sentences' | 'words'>('paragraphs');
  const [count, setCount] = useState(3);
  const [classic, setClassic] = useState(true);
  const [output, setOutput] = useState(() => generateLoremIpsum('paragraphs', 3, true));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-4 rounded-xl bg-[#F5F5F5] p-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#595959]">Type</label>
          <select value={type} onChange={(e) => setType(e.target.value as typeof type)} className="rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-sm">
            <option value="paragraphs">Paragraphs</option>
            <option value="sentences">Sentences</option>
            <option value="words">Words</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#595959]">Count</label>
          <input type="number" min={1} max={50} value={count} onChange={(e) => setCount(Math.min(50, Math.max(1, Number(e.target.value) || 1)))} className="w-24 rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-sm tabular-nums" />
        </div>
        <label className="flex cursor-pointer items-center gap-2 pb-2 text-sm">
          <input type="checkbox" checked={classic} onChange={(e) => setClassic(e.target.checked)} className="h-4 w-4 accent-[#D71920]" />
          Start with “Lorem ipsum...”
        </label>
        <button
          type="button"
          onClick={() => setOutput(generateLoremIpsum(type, count, classic))}
          className="ml-auto min-h-[40px] rounded-lg bg-[#D71920] px-5 text-sm font-semibold text-white hover:bg-[#A50F17]"
        >
          Generate
        </button>
      </div>
      <textarea aria-label="Generated placeholder text" rows={10} readOnly value={output} className="w-full rounded-xl border border-[#E5E5E5] bg-[#F5F5F5] p-4 text-sm leading-relaxed" />
      <div className="flex gap-2">
        <CopyBtn text={output} />
        <button type="button" onClick={() => downloadText(output, 'lorem-ipsum.txt')} className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#DCDCDC] bg-white px-3.5 text-xs font-semibold hover:border-[#D71920]">
          <Download className="h-3.5 w-3.5" />
          Download .txt
        </button>
      </div>
    </div>
  );
}

// ---------- TEXT DIFF CHECKER ----------
function DiffTool() {
  const [original, setOriginal] = useState('Tools Universe helps you convert PDFs.\nIt runs directly in your browser.\nNo software installation required.');
  const [modified, setModified] = useState('Tools Universe helps you convert PDFs and images.\nIt runs directly in your browser.\nFast, free, and mobile friendly.');
  const [mode, setMode] = useState<'lines' | 'words'>('lines');

  const chunks = useMemo(
    () => (mode === 'lines' ? diffLines(original, modified) : diffWords(original, modified)),
    [original, modified, mode],
  );

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {(['lines', 'words'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`min-h-[38px] rounded-lg px-4 text-sm font-semibold capitalize ${
              mode === m ? 'bg-[#D71920] text-white' : 'bg-[#F5F5F5] text-[#333333]'
            }`}
          >
            Compare by {m}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="text-sm font-semibold text-[#1A1A1A]">Original Text</label>
            <ClearBtn disabled={!original} onClick={() => setOriginal('')} />
          </div>
          <textarea rows={6} value={original} onChange={(e) => setOriginal(e.target.value)} className="w-full rounded-xl border border-[#DCDCDC] bg-white p-3 font-mono text-xs" />
        </div>
        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="text-sm font-semibold text-[#1A1A1A]">Modified Text</label>
            <ClearBtn disabled={!modified} onClick={() => setModified('')} />
          </div>
          <textarea rows={6} value={modified} onChange={(e) => setModified(e.target.value)} className="w-full rounded-xl border border-[#DCDCDC] bg-white p-3 font-mono text-xs" />
        </div>
      </div>

      <div className="rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] p-4">
        <p className="mb-2 text-xs font-semibold text-[#595959]">Diff Output (Green = Added · Red = Removed)</p>
        <pre className="whitespace-pre-wrap break-words font-mono text-xs leading-relaxed">
          {chunks.map((part, idx) => (
            <span
              key={idx}
              className={
                part.added
                  ? 'bg-[#DCFCE7] text-[#166534]'
                  : part.removed
                    ? 'bg-[#FEE2E2] text-[#991B1B] line-through'
                    : 'text-[#333333]'
              }
            >
              {part.value}
            </span>
          ))}
        </pre>
      </div>
    </div>
  );
}

// ---------- GRAMMAR CHECKER ----------
function GrammarTool() {
  const [text, setText] = useState(
    'this is a example of teh grammar checker. i beleive it helps alot  when writing the the final draft.',
  );
  const issues = useMemo(() => checkGrammar(text), [text]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm text-[#595959]">
          Detected <strong className="text-[#1A1A1A] tabular-nums">{issues.length}</strong> suggestion{issues.length === 1 ? '' : 's'} using local English grammar & spelling rules.
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={issues.length === 0}
            onClick={() => setText(applyGrammarFixes(text, issues))}
            className="min-h-[38px] rounded-lg bg-[#D71920] px-4 text-xs font-semibold text-white hover:bg-[#A50F17] disabled:opacity-40"
          >
            Apply All Fixes
          </button>
          <CopyBtn text={text} />
          <ClearBtn disabled={!text} onClick={() => setText('')} />
        </div>
      </div>

      <textarea
        aria-label="Text to check grammar"
        rows={7}
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="w-full rounded-xl border border-[#DCDCDC] bg-white p-4 text-sm leading-relaxed focus:border-[#D71920] focus:outline-none"
      />

      {issues.length === 0 ? (
        <div className="flex items-center gap-2 rounded-xl border border-[#16A34A]/30 bg-[#F0FDF4] p-4 text-sm text-[#166534]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          No common spelling, capitalization, repeated-word, or article issues found.
        </div>
      ) : (
        <ul className="divide-y divide-[#E5E5E5] rounded-xl border border-[#E5E5E5] bg-white">
          {issues.map((issue) => (
            <li key={issue.id} className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-semibold text-[#D71920]">{issue.category}</p>
                <p className="mt-0.5 text-sm text-[#1A1A1A]">{issue.message}</p>
              </div>
              <button
                type="button"
                onClick={() => setText(applyGrammarFixes(text, [issue]))}
                className="min-h-[36px] shrink-0 rounded-lg border border-[#DCDCDC] bg-[#F5F5F5] px-3.5 text-xs font-semibold text-[#1A1A1A] hover:border-[#D71920] hover:bg-[#FDF2F2] hover:text-[#D71920]"
              >
                Replace with “{issue.suggestion}”
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ---------- PLAGIARISM / SIMILARITY CHECKER ----------
const DEFAULT_PLAG_TEXT =
  'Digital productivity tools save valuable time for students and professionals working across modern devices every single day.';
const DEFAULT_PLAG_REF =
  'Many online platforms help students and professionals working across modern devices complete daily document edits quickly.';

function PlagiarismTool() {
  const [text, setText] = useState(DEFAULT_PLAG_TEXT);
  const [reference, setReference] = useState(DEFAULT_PLAG_REF);
  const res = useMemo(() => checkSimilarity(text, reference), [text, reference]);
  const googleQueries = useMemo(() => buildGoogleSearchPhrases(text, 4), [text]);

  const isStaleSampleRef =
    text.trim() !== DEFAULT_PLAG_TEXT.trim() &&
    text.trim().length > 0 &&
    reference.trim() === DEFAULT_PLAG_REF.trim();
  const hasRealRef = Boolean(reference.trim()) && !isStaleSampleRef;

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-2.5 rounded-xl border border-[#F59E0B]/40 bg-[#FFFBEB] px-4 py-3 text-xs leading-relaxed text-[#78350F]">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" aria-hidden="true" />
        <span>
          <strong>Important:</strong> This tool runs offline inside your browser and <strong>cannot automatically search Google or the live web</strong>. If you copied a paragraph from Google, either paste the original webpage text into <strong>Reference Source</strong> below to calculate true similarity %, or click a <strong>Search Google</strong> button to verify exact phrases online.
        </span>
      </div>

      {isStaleSampleRef && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D71920]/35 bg-[#FDF2F2] px-4 py-3 text-xs text-[#991B1B]"
        >
          <span>
            <strong>Heads up:</strong> Reference Source still contains the default sample text, so your pasted paragraph is not being compared against its real source.
          </span>
          <button
            type="button"
            onClick={() => setReference('')}
            className="shrink-0 rounded-lg border border-[#D71920]/40 bg-white px-3 py-1.5 text-xs font-semibold text-[#D71920] hover:bg-[#D71920] hover:text-white"
          >
            Clear Sample Source
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="plag-your-text" className="text-sm font-semibold text-[#1A1A1A]">Your Text</label>
            <ClearBtn onClick={() => setText('')} />
          </div>
          <textarea
            id="plag-your-text"
            rows={7}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste your paragraph here..."
            className="w-full rounded-xl border border-[#DCDCDC] bg-white p-4 text-sm focus:border-[#D71920] focus:outline-none"
          />
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="plag-ref-text" className="text-sm font-semibold text-[#1A1A1A]">
              Reference Source <span className="font-normal text-[#595959]">(paste source to compare)</span>
            </label>
            <ClearBtn onClick={() => setReference('')} />
          </div>
          <textarea
            id="plag-ref-text"
            rows={7}
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder="Paste the source article/paragraph from Google or a website to check exact overlap..."
            className="w-full rounded-xl border border-[#DCDCDC] bg-white p-4 text-sm focus:border-[#D71920] focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard
          highlight={hasRealRef && res.similarityPct >= 10}
          label={hasRealRef ? 'Similarity vs Source' : isStaleSampleRef ? 'Source Mismatch' : 'Internal Repetition Only'}
          value={hasRealRef ? `${res.similarityPct}%` : isStaleSampleRef ? 'N/A' : `${res.similarityPct}%`}
        />
        <MetricCard
          label={hasRealRef ? 'Unique vs Source' : 'Web Originality'}
          value={hasRealRef ? `${res.originalityPct}%` : 'Not Checked'}
        />
        <MetricCard label="Matched Phrases" value={isStaleSampleRef ? '—' : res.matchedPhrases.length} />
      </div>

      {!hasRealRef && !isStaleSampleRef && (
        <p className="text-xs text-[#595959]">
          Leaving Reference Source blank only checks repeated phrases <strong>inside your own text</strong> — it does <strong>not</strong> confirm a paragraph is unique on Google.
        </p>
      )}

      {googleQueries.length > 0 && (
        <div className="rounded-xl border border-[#E5E5E5] bg-[#F5F5F5] p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#1A1A1A]">Verify Copied Phrases on Google</h3>
            <a
              href={getHref('/tools/plagiarism-remover')}
              onClick={(e) => {
                e.preventDefault();
                navigateTo('/tools/plagiarism-remover');
              }}
              className="text-xs font-semibold text-[#D71920] hover:underline"
            >
              Rewrite &amp; Remove Plagiarism (&lt; 10%) →
            </a>
          </div>
          <p className="text-xs text-[#595959]">
            Click any phrase to run an exact-match search on Google, then paste the matching source text into <strong>Reference Source</strong> above to measure exact similarity.
          </p>
          <div className="flex flex-col gap-2">
            {googleQueries.map((q, i) => (
              <a
                key={i}
                href={q.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-3 rounded-lg border border-[#DCDCDC] bg-white px-3.5 py-2 text-xs text-[#1A1A1A] transition-colors hover:border-[#D71920] hover:text-[#D71920]"
              >
                <span className="truncate font-mono">“{q.phrase}”</span>
                <span className="inline-flex shrink-0 items-center gap-1 font-semibold">
                  Search Google
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </a>
            ))}
          </div>
        </div>
      )}

      {res.matchedPhrases.length > 0 && !isStaleSampleRef && (
        <div className="rounded-xl border border-[#E5E5E5] bg-white p-4">
          <h3 className="mb-2 text-sm font-semibold text-[#1A1A1A]">Overlapping Phrases</h3>
          <ul className="space-y-1.5 text-sm text-[#595959]">
            {res.matchedPhrases.map((p, i) => (
              <li key={i} className="rounded bg-[#FDF2F2] px-3 py-1.5 font-mono text-xs text-[#A50F17]">
                “{p}”
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function TextToolWorkspace({ tool }: { tool: ToolItem }) {
  switch (tool.slug) {
    case 'word-counter':
      return <CounterTool focus="word" />;
    case 'character-counter':
      return <CounterTool focus="character" />;
    case 'sentence-counter':
      return <CounterTool focus="sentence" />;
    case 'paragraph-counter':
      return <CounterTool focus="paragraph" />;
    case 'case-converter':
      return <CaseConverterTool />;
    case 'remove-extra-spaces':
      return <ExtraSpacesTool />;
    case 'reverse-text':
      return <ReverseTextTool />;
    case 'text-sorter':
      return <TextSorterTool />;
    case 'duplicate-line-remover':
      return <DuplicateRemoverTool />;
    case 'text-to-speech':
      return <TextToSpeechTool />;
    case 'speech-to-text':
      return <SpeechToTextTool />;
    case 'lorem-ipsum-generator':
      return <LoremTool />;
    case 'text-diff-checker':
      return <DiffTool />;
    case 'grammar-checker':
      return <GrammarTool />;
    case 'plagiarism-checker':
      return <PlagiarismTool />;
    case 'plagiarism-remover':
      return <PlagiarismRemoverWorkspace />;
    case 'text-to-pdf':
      return <TextToPdfWorkspace />;
    case 'text-to-handwriting':
      return <HandwritingWorkspace />;
    default:
      return <CounterTool focus="word" />;
  }
}
