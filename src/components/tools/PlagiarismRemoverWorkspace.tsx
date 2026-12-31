import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRightLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  FileText,
  FileUp,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { ClearButton } from './ClearButton';
import { copyToClipboard, downloadText } from '../../utils/download';
import { analyzeText, buildGoogleSearchPhrases, checkSimilarity } from '../../utils/textEngine';
import {
  buildMatchSegments,
  buildRewrittenSegments,
  removePlagiarismByRewriting,
  SAMPLE_PLAGIARISM_TEXT,
  SAMPLE_REFERENCE_SOURCE,
  type PlagiarismRewriteResult,
  type RewriteStrength,
} from '../../utils/plagiarismRewriter';

const STRENGTH_OPTIONS: { id: RewriteStrength; label: string; desc: string }[] = [
  { id: 'light', label: 'Light', desc: 'Minimal phrasing tweaks' },
  { id: 'balanced', label: 'Balanced', desc: 'Natural rewrite under target' },
  { id: 'strong', label: 'Deep (< 10%)', desc: 'Full paraphrase & restructure' },
];

export function PlagiarismRemoverWorkspace() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [text, setText] = useState(SAMPLE_PLAGIARISM_TEXT);
  const [reference, setReference] = useState(SAMPLE_REFERENCE_SOURCE);
  const [strength, setStrength] = useState<RewriteStrength>('balanced');
  const [targetMaxPct, setTargetMaxPct] = useState(9);
  const [variationSeed, setVariationSeed] = useState(0);

  const [result, setResult] = useState<PlagiarismRewriteResult | null>(null);
  const [editableOutput, setEditableOutput] = useState('');
  const [inputView, setInputView] = useState<'edit' | 'highlight'>('edit');
  const [outputView, setOutputView] = useState<'clean' | 'highlight'>('highlight');
  const [showChanges, setShowChanges] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const liveStats = useMemo(() => analyzeText(text), [text]);
  const liveBefore = useMemo(() => checkSimilarity(text, reference), [text, reference]);
  const liveOrigSegments = useMemo(() => buildMatchSegments(text, reference), [text, reference]);
  const googleQueries = useMemo(() => buildGoogleSearchPhrases(text, 4), [text]);

  const isStaleSampleRef =
    text.trim() !== SAMPLE_PLAGIARISM_TEXT.trim() &&
    text.trim().length > 0 &&
    reference.trim() === SAMPLE_REFERENCE_SOURCE.trim();
  const hasRealRef = Boolean(reference.trim()) && !isStaleSampleRef;

  // If user edits the rewritten output manually, keep similarity & highlight live!
  const activeOutputSim = useMemo(
    () => (editableOutput.trim() ? checkSimilarity(editableOutput, reference) : null),
    [editableOutput, reference],
  );
  const activeOutputSegments = useMemo(
    () => (editableOutput.trim() ? buildRewrittenSegments(text, editableOutput, reference) : []),
    [text, editableOutput, reference],
  );
  const activeOutputStats = useMemo(() => analyzeText(editableOutput), [editableOutput]);

  const underTen = activeOutputSim ? activeOutputSim.similarityPct < 10 : false;
  const underTarget = activeOutputSim ? activeOutputSim.similarityPct <= targetMaxPct : false;
  const reductionPct = activeOutputSim
    ? Math.max(0, liveBefore.similarityPct - activeOutputSim.similarityPct)
    : 0;

  function runRewrite(nextSeed = variationSeed) {
    setError(null);
    if (!text.trim()) {
      setError('Please enter or paste text first to check and remove plagiarism.');
      return;
    }
    const next = removePlagiarismByRewriting(text, reference, {
      strength,
      targetMaxPct,
      variationSeed: nextSeed,
    });
    setResult(next);
    setEditableOutput(next.rewrittenText);
    setOutputView('highlight');
    setCopied(false);
  }

  function handleReRewrite() {
    const nextSeed = variationSeed + 3;
    setVariationSeed(nextSeed);
    runRewrite(nextSeed);
  }

  function handleLoadSample() {
    setText(SAMPLE_PLAGIARISM_TEXT);
    setReference(SAMPLE_REFERENCE_SOURCE);
    setResult(null);
    setEditableOutput('');
    setInputView('edit');
    setError(null);
  }

  async function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    try {
      const content = await file.text();
      setText(content);
      setResult(null);
      setEditableOutput('');
      setInputView('edit');
    } catch {
      setError('Unable to read the selected text file.');
    }
  }

  async function handleCopyOutput() {
    if (!editableOutput) return;
    const ok = await copyToClipboard(editableOutput);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  }

  function handleUseOutputAsInput() {
    if (!editableOutput) return;
    setText(editableOutput);
    setInputView('edit');
    setResult(null);
    setEditableOutput('');
  }

  return (
    <div className="space-y-6">
      {/* Honest local-processing notice */}
      <div className="flex items-start gap-2.5 rounded-xl border border-[#F59E0B]/40 bg-[#FFFBEB] px-4 py-3 text-xs leading-relaxed text-[#78350F]">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" aria-hidden="true" />
        <span>
          <strong>Important:</strong> Runs 100% locally in your browser and <strong>cannot automatically search Google or the web</strong>. Paste the original source text into <strong>Reference Source</strong> to check real similarity and rewrite below 10%, or use the <strong>Search Google</strong> buttons below to find matching pages online.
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

      {/* Live pre-check summary strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div
          className={`rounded-xl p-4 ${
            hasRealRef && liveBefore.similarityPct >= 10
              ? 'border border-[#D71920]/25 bg-[#FDF2F2]'
              : hasRealRef
                ? 'border border-[#16A34A]/25 bg-[#F0FDF4]'
                : 'bg-[#F5F5F5]'
          }`}
        >
          <p className="text-xs font-medium text-[#595959]">
            {hasRealRef ? 'Similarity vs Source' : isStaleSampleRef ? 'Source Mismatch' : 'Internal Repeat Only'}
          </p>
          <p
            data-testid="plag-before-pct"
            className={`mt-1 font-display text-2xl font-bold tabular-nums ${
              hasRealRef && liveBefore.similarityPct >= 10
                ? 'text-[#D71920]'
                : hasRealRef
                  ? 'text-[#15803D]'
                  : 'text-[#1A1A1A]'
            }`}
          >
            {isStaleSampleRef ? 'N/A' : `${liveBefore.similarityPct}%`}
          </p>
        </div>

        <div className="rounded-xl bg-[#F5F5F5] p-4">
          <p className="text-xs font-medium text-[#595959]">
            {hasRealRef ? 'Unique vs Source' : 'Web Originality'}
          </p>
          <p className={`mt-1 font-display font-bold tabular-nums text-[#1A1A1A] ${hasRealRef ? 'text-2xl' : 'text-lg'}`}>
            {hasRealRef ? `${liveBefore.originalityPct}%` : 'Not Checked'}
          </p>
        </div>

        <div
          className={`rounded-xl p-4 ${
            activeOutputSim
              ? underTen
                ? 'border border-[#16A34A]/30 bg-[#F0FDF4]'
                : 'border border-[#C2410C]/30 bg-[#FFF7ED]'
              : 'bg-[#F5F5F5]'
          }`}
        >
          <p className="text-xs font-medium text-[#595959]">After Rewrite</p>
          <p
            data-testid="plag-after-pct"
            className={`mt-1 font-display text-2xl font-bold tabular-nums ${
              activeOutputSim
                ? underTen
                  ? 'text-[#15803D]'
                  : 'text-[#C2410C]'
                : 'text-[#595959]'
            }`}
          >
            {activeOutputSim ? `${activeOutputSim.similarityPct}%` : '—'}
          </p>
        </div>

        <div className="rounded-xl bg-[#F5F5F5] p-4">
          <p className="text-xs font-medium text-[#595959]">Plagiarism Removed</p>
          <p
            data-testid="plag-reduction-pct"
            className="mt-1 font-display text-2xl font-bold tabular-nums text-[#1A1A1A]"
          >
            {activeOutputSim ? `-${reductionPct}%` : '—'}
          </p>
        </div>
      </div>

      {/* Input Editors */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Primary Text */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="pr-text" className="text-sm font-semibold text-[#1A1A1A]">
              Your Text
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-[#DCDCDC] bg-[#F5F5F5] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setInputView('edit')}
                  className={`rounded-md px-2.5 py-1 font-semibold transition-colors ${
                    inputView === 'edit' ? 'bg-white text-[#1A1A1A] shadow-sm' : 'text-[#595959]'
                  }`}
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setInputView('highlight')}
                  className={`rounded-md px-2.5 py-1 font-semibold transition-colors ${
                    inputView === 'highlight' ? 'bg-white text-[#D71920] shadow-sm' : 'text-[#595959]'
                  }`}
                >
                  Highlights
                </button>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.md,.log,text/plain"
                onChange={handleImportFile}
                className="hidden"
                aria-label="Import text file"
              />
              <button
                type="button"
                onClick={handleLoadSample}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[#DCDCDC] bg-white px-2.5 text-xs font-semibold text-[#333333] hover:border-[#D71920] hover:text-[#D71920]"
              >
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                Sample
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[#DCDCDC] bg-white px-2.5 text-xs font-semibold text-[#333333] hover:border-[#D71920] hover:text-[#D71920]"
              >
                <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
                Import
              </button>
              <ClearButton
                onClick={() => {
                  setText('');
                  setInputView('edit');
                  setError(null);
                }}
              />
            </div>
          </div>

          {inputView === 'edit' ? (
            <textarea
              id="pr-text"
              rows={8}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste or type your essay, article, or notes here..."
              className="w-full rounded-xl border border-[#DCDCDC] bg-white p-4 text-sm leading-relaxed text-[#1A1A1A] focus:border-[#D71920] focus:outline-none focus:ring-2 focus:ring-[#D71920]/15"
            />
          ) : (
            <div
              aria-label="Highlighted matched text preview"
              className="min-h-[214px] w-full rounded-xl border border-[#DCDCDC] bg-white p-4 text-sm leading-relaxed text-[#1A1A1A]"
            >
              {text.trim() ? (
                liveOrigSegments.map((seg, idx) =>
                  seg.matched ? (
                    <mark key={idx} className="rounded bg-[#FEE2E2] px-0.5 text-[#991B1B]">
                      {seg.text}
                    </mark>
                  ) : (
                    <span key={idx}>{seg.text}</span>
                  ),
                )
              ) : (
                <span className="text-[#595959]">No text entered yet.</span>
              )}
            </div>
          )}

          <p className="text-xs text-[#595959] tabular-nums">
            {liveStats.words} words · {liveStats.sentences} sentences · {liveBefore.matchedPhrases.length} overlapping phrase{liveBefore.matchedPhrases.length === 1 ? '' : 's'}
          </p>
        </div>

        {/* Reference Source */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="pr-reference" className="text-sm font-semibold text-[#1A1A1A]">
              Reference Source <span className="font-normal text-[#595959]">(optional)</span>
            </label>
            <ClearButton onClick={() => setReference('')} />
          </div>

          <textarea
            id="pr-reference"
            rows={8}
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder="Paste original source text to detect & remove overlap against, or leave blank to rewrite repeated phrases inside your text..."
            className="w-full rounded-xl border border-[#DCDCDC] bg-white p-4 text-sm leading-relaxed text-[#1A1A1A] focus:border-[#D71920] focus:outline-none focus:ring-2 focus:ring-[#D71920]/15"
          />

          <p className="text-xs text-[#595959]">
            {isStaleSampleRef
              ? 'Default sample text is still loaded — replace it with the real source or click Clear Sample Source.'
              : reference.trim()
                ? 'Comparing & rewriting against pasted reference source.'
                : 'Internal repetition mode active (does not check Google or the live web).'}
          </p>
        </div>
      </div>

      {/* Rewrite Controls Bar */}
      <div className="rounded-xl bg-[#F5F5F5] p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-wrap items-end gap-4">
            {/* Strength */}
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-[#1A1A1A]">Rewrite Strength</span>
              <div className="inline-flex rounded-lg border border-[#DCDCDC] bg-white p-1" role="group" aria-label="Rewrite strength">
                {STRENGTH_OPTIONS.map((opt) => {
                  const active = strength === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      title={opt.desc}
                      onClick={() => setStrength(opt.id)}
                      className={`min-h-[36px] rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                        active ? 'bg-[#0F766E] text-white' : 'text-[#333333] hover:bg-[#F5F5F5]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Target Max Similarity */}
            <div>
              <label htmlFor="pr-target" className="mb-1.5 block text-xs font-semibold text-[#1A1A1A]">
                Target Max (%)
              </label>
              <select
                id="pr-target"
                value={targetMaxPct}
                onChange={(e) => setTargetMaxPct(Number(e.target.value))}
                className="min-h-[44px] rounded-lg border border-[#DCDCDC] bg-white px-3 text-sm font-medium text-[#1A1A1A] tabular-nums focus:border-[#D71920] focus:outline-none focus:ring-2 focus:ring-[#D71920]/20"
              >
                <option value={5}>Under 6% (≤ 5%)</option>
                <option value={9}>Less than 10% (≤ 9%)</option>
                <option value={15}>Under 16% (≤ 15%)</option>
                <option value={20}>Under 21% (≤ 20%)</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => runRewrite(variationSeed)}
              className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#D71920] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#A50F17] sm:flex-initial"
            >
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              Check &amp; Remove Plagiarism
            </button>

            {result && (
              <button
                type="button"
                onClick={handleReRewrite}
                className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-lg border border-[#DCDCDC] bg-white px-4 text-sm font-semibold text-[#1A1A1A] transition-colors hover:border-[#0F766E] hover:text-[#0F766E]"
              >
                <RefreshCw className="h-4 w-4 shrink-0" aria-hidden="true" />
                Try Another Variation
              </button>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-[#D71920]/30 bg-[#FDF2F2] px-4 py-3 text-sm text-[#A50F17]"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* One-click exact-phrase Google verification */}
      {googleQueries.length > 0 && (
        <div className="rounded-xl border border-[#E5E5E5] bg-[#F5F5F5] p-4 space-y-2.5">
          <h3 className="text-sm font-semibold text-[#1A1A1A]">Verify Copied Phrases on Google</h3>
          <p className="text-xs text-[#595959]">
            Click any phrase to check exact matches on Google, then paste the source text into <strong>Reference Source</strong> above so rewriting removes the real overlap.
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {googleQueries.map((q, i) => (
              <a
                key={i}
                href={q.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-2 rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-xs text-[#1A1A1A] transition-colors hover:border-[#D71920] hover:text-[#D71920]"
              >
                <span className="truncate font-mono">“{q.phrase}”</span>
                <span className="inline-flex shrink-0 items-center gap-1 font-semibold">
                  Google
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Rewritten Output Section */}
      {result && (
        <div className="space-y-4 rounded-xl border border-[#E5E5E5] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-base font-bold text-[#1A1A1A]">Rewritten Unique Text</h2>
              {activeOutputSim && (
                <span
                  data-testid="plag-status-badge"
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold ${
                    hasRealRef && underTarget
                      ? 'bg-[#DCFCE7] text-[#166534]'
                      : 'bg-[#FFEDD5] text-[#9A3412]'
                  }`}
                >
                  {hasRealRef && underTarget ? (
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {hasRealRef
                    ? underTen
                      ? `${activeOutputSim.similarityPct}% Similarity vs Source · Below 10%`
                      : `${activeOutputSim.similarityPct}% Similarity vs Source`
                    : `${activeOutputSim.similarityPct}% Internal Repeat · Not Checked vs Web`}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-[#DCDCDC] bg-[#F5F5F5] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setOutputView('highlight')}
                  className={`rounded-md px-2.5 py-1 font-semibold transition-colors ${
                    outputView === 'highlight' ? 'bg-white text-[#0F766E] shadow-sm' : 'text-[#595959]'
                  }`}
                >
                  Changes
                </button>
                <button
                  type="button"
                  onClick={() => setOutputView('clean')}
                  className={`rounded-md px-2.5 py-1 font-semibold transition-colors ${
                    outputView === 'clean' ? 'bg-white text-[#1A1A1A] shadow-sm' : 'text-[#595959]'
                  }`}
                >
                  Edit Clean
                </button>
              </div>
              <button
                type="button"
                onClick={handleCopyOutput}
                disabled={!editableOutput}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#DCDCDC] bg-white px-3 text-xs font-semibold text-[#1A1A1A] hover:border-[#D71920] hover:text-[#D71920] disabled:opacity-40"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-[#16A34A]" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={() => downloadText(editableOutput, 'rewritten-unique-text.txt')}
                disabled={!editableOutput}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#DCDCDC] bg-white px-3 text-xs font-semibold text-[#1A1A1A] hover:border-[#D71920] hover:text-[#D71920] disabled:opacity-40"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download .txt
              </button>
              <button
                type="button"
                onClick={handleUseOutputAsInput}
                disabled={!editableOutput}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#DCDCDC] bg-white px-3 text-xs font-semibold text-[#1A1A1A] hover:border-[#0F766E] hover:text-[#0F766E] disabled:opacity-40"
              >
                <ArrowRightLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Use as Input
              </button>
              <ClearButton onClick={() => setEditableOutput('')} />
            </div>
          </div>

          {outputView === 'highlight' ? (
            <div className="space-y-2">
              <div
                aria-label="Rewritten text with highlighted changes"
                className="min-h-[160px] w-full rounded-xl border border-[#DCDCDC] bg-[#FAFAFA] p-4 text-sm leading-relaxed text-[#1A1A1A]"
              >
                {editableOutput.trim() ? (
                  activeOutputSegments.map((seg, i) => {
                    if (seg.stillMatched) {
                      return (
                        <mark key={i} className="rounded bg-[#FEE2E2] px-0.5 text-[#991B1B]">
                          {seg.text}
                        </mark>
                      );
                    }
                    if (seg.changed) {
                      return (
                        <mark key={i} className="rounded bg-[#DCFCE7] px-0.5 text-[#166534]">
                          {seg.text}
                        </mark>
                      );
                    }
                    return <span key={i}>{seg.text}</span>;
                  })
                ) : (
                  <span className="text-[#595959]">Output cleared. Click “Check &amp; Remove Plagiarism” to generate again.</span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs text-[#595959]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#DCFCE7] border border-[#16A34A]/40" aria-hidden="true" />
                  Rewritten / Unique phrasing
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#FEE2E2] border border-[#DC2626]/40" aria-hidden="true" />
                  Remaining match ({activeOutputSim?.matchedPhrases.length ?? 0})
                </span>
              </div>
            </div>
          ) : (
            <textarea
              aria-label="Editable rewritten text"
              rows={7}
              value={editableOutput}
              onChange={(e) => setEditableOutput(e.target.value)}
              className="w-full rounded-xl border border-[#DCDCDC] bg-white p-4 text-sm leading-relaxed text-[#1A1A1A] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
            />
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E5E5] pt-3 text-xs text-[#595959] tabular-nums">
            <span>
              {activeOutputStats.words} words · {result.changes.length} phrasing update{result.changes.length === 1 ? '' : 's'} · {result.passesUsed} rewrite pass{result.passesUsed === 1 ? '' : 'es'}
            </span>
            {result.changes.length > 0 && (
              <button
                type="button"
                aria-expanded={showChanges}
                onClick={() => setShowChanges((s) => !s)}
                className="inline-flex items-center gap-1 font-semibold text-[#1A1A1A] hover:text-[#D71920]"
              >
                {showChanges ? 'Hide' : 'View'} changes log ({result.changes.length})
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showChanges ? 'rotate-180' : ''}`} aria-hidden="true" />
              </button>
            )}
          </div>

          {showChanges && result.changes.length > 0 && (
            <ul className="grid max-h-56 grid-cols-1 gap-2 overflow-y-auto rounded-lg bg-[#F5F5F5] p-3 text-xs sm:grid-cols-2">
              {result.changes.slice(0, 40).map((ch, idx) => (
                <li key={idx} className="flex items-center gap-1.5 rounded bg-white px-2.5 py-1.5">
                  <span className="truncate line-through text-[#991B1B]">{ch.from}</span>
                  <span className="shrink-0 text-[#595959]">→</span>
                  <span className="truncate font-semibold text-[#166534]">{ch.to}</span>
                </li>
              ))}
            </ul>
          )}

          {activeOutputSim && activeOutputSim.matchedPhrases.length > 0 && (
            <div className="rounded-lg border border-[#E5E5E5] bg-[#FAFAFA] p-3.5">
              <p className="mb-1.5 text-xs font-semibold text-[#1A1A1A]">
                Remaining Overlapping Phrases ({activeOutputSim.matchedPhrases.length})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {activeOutputSim.matchedPhrases.map((p, i) => (
                  <span key={i} className="rounded bg-[#FEE2E2] px-2 py-0.5 font-mono text-[11px] text-[#991B1B]">
                    “{p}”
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
