import { useState, useRef } from 'react';
import {
  Sparkles,
  Copy,
  Check,
  Trash2,
  AlertCircle,
  Loader2,
  BookOpen,
  Zap,
  Layers,
  History,
  ChevronDown,
  ChevronUp,
  X,
  Download,
  RefreshCw,
} from 'lucide-react';
import ExplanationFormatter from './components/ExplanationFormatter.jsx';

const MODES = [
  {
    id: 'simple',
    label: 'Simple',
    description: 'Everyday words & analogies',
    icon: Zap,
  },
  {
    id: 'beginner',
    label: 'Beginner',
    description: 'Step-by-step with key terms',
    icon: BookOpen,
  },
  {
    id: 'detailed',
    label: 'Detailed',
    description: 'Deep, structured breakdown',
    icon: Layers,
  },
];

const EXAMPLES = [
  {
    title: 'Artificial Intelligence',
    text: 'Modern artificial intelligence relies on deep neural networks trained through backpropagation and stochastic gradient descent, adjusting billions of weighted parameters across transformer attention layers to approximate high-dimensional probability distributions over sequential tokens and generalize across unseen patterns.',
  },
  {
    title: 'Blockchain',
    text: 'A blockchain is a cryptographically linked, append-only distributed ledger in which decentralized nodes reach Byzantine fault-tolerant consensus—typically via proof-of-work or proof-of-stake—to validate state transitions and prevent double-spending without relying on a central trusted intermediary.',
  },
  {
    title: 'Cloud Computing',
    text: 'Cloud computing abstracts physical compute, storage, and networking hardware into elastic, multi-tenant virtualized infrastructure orchestrated by hypervisors and container schedulers, enabling on-demand horizontal scaling, fault isolation, and metered resource allocation across geographically distributed data centers.',
  },
];

const HISTORY_STORAGE_KEY = 'snapexplain_recent_explanations';
const MAX_HISTORY_ITEMS = 5;

function loadHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item) =>
          item &&
          typeof item.id === 'string' &&
          typeof item.originalText === 'string' &&
          typeof item.explanation === 'string'
      )
      .slice(0, MAX_HISTORY_ITEMS);
  } catch {
    return [];
  }
}

function persistHistory(items) {
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota or privacy mode errors
  }
}

export default function App() {
  const [inputText, setInputText] = useState('');
  const [mode, setMode] = useState('simple');
  const [explanation, setExplanation] = useState('');
  const [explainedMode, setExplainedMode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState(() => loadHistory());
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const textareaRef = useRef(null);

  const handleExplain = async () => {
    const trimmed = inputText.trim();
    if (!trimmed || isLoading) return;

    setIsLoading(true);
    setError('');
    setCopied(false);

    try {
      const response = await fetch('/api/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: trimmed, mode }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Something went wrong. Please try again.');
      }

      const resolvedMode = data.mode || mode;
      setExplanation(data.explanation);
      setExplainedMode(resolvedMode);

      const newEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        originalText: trimmed,
        explanation: data.explanation,
        mode: resolvedMode,
        createdAt: Date.now(),
      };
      setHistory((prev) => {
        const next = [newEntry, ...prev].slice(0, MAX_HISTORY_ITEMS);
        persistHistory(next);
        return next;
      });
    } catch (err) {
      setError(
        err.message === 'Failed to fetch'
          ? 'Unable to reach the server. Make sure the backend is running.'
          : err.message
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleClear = () => {
    setInputText('');
    setExplanation('');
    setExplainedMode('');
    setError('');
    setCopied(false);
    textareaRef.current?.focus();
  };

  const handleCopy = async () => {
    if (!explanation) return;
    try {
      await navigator.clipboard.writeText(explanation);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Could not copy to clipboard. Please copy the text manually.');
    }
  };

  const handleDownloadTxt = () => {
    if (!explanation) return;
    const content = [
      'SnapExplain AI — Explanation',
      `Mode: ${activeModeLabel}`,
      '',
      'Original Text:',
      inputText.trim(),
      '',
      'Simplified Explanation:',
      explanation,
      '',
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'SnapExplain_Explanation.txt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleRestoreHistory = (item) => {
    setInputText(item.originalText);
    if (MODES.some((m) => m.id === item.mode)) {
      setMode(item.mode);
    }
    setExplanation(item.explanation);
    setExplainedMode(item.mode || 'simple');
    setError('');
    setCopied(false);
  };

  const handleDeleteHistory = (e, id) => {
    e.stopPropagation();
    setHistory((prev) => {
      const next = prev.filter((item) => item.id !== id);
      persistHistory(next);
      return next;
    });
  };

  const handleKeyDown = (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      handleExplain();
    }
  };

  const activeModeLabel =
    MODES.find((m) => m.id === explainedMode)?.label || 'Explanation';

  const trimmedInput = inputText.trim();
  const wordCount = trimmedInput ? trimmedInput.split(/\s+/).length : 0;
  const charCount = inputText.length;
  const readingTimeLabel =
    wordCount === 0
      ? '0 sec read'
      : wordCount < 200
        ? `${Math.max(1, Math.ceil((wordCount / 200) * 60))} sec read`
        : `${Math.ceil(wordCount / 200)} min read`;

  return (
    <div className="relative min-h-screen bg-white text-slate-900 overflow-x-hidden">
      {/* Subtle ambient blue & purple background accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[480px] overflow-hidden"
      >
        <div className="absolute left-1/2 top-[-140px] h-[380px] w-[680px] -translate-x-1/2 rounded-full bg-gradient-to-tr from-blue-100/70 via-indigo-100/60 to-purple-100/70 blur-3xl" />
      </div>

      {/* Minimal Header */}
      <header className="mx-auto flex max-w-4xl items-center justify-between px-4 py-5 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-purple-600 text-white shadow-sm shadow-indigo-500/20">
            <Sparkles className="h-4.5 w-4.5" />
          </div>
          <span className="text-base font-semibold tracking-tight text-slate-900">
            SnapExplain <span className="text-indigo-600">AI</span>
          </span>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-slate-50/80 px-3 py-1 text-xs font-medium text-slate-600">
          <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
          Powered by Gemini
        </span>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-3xl px-4 pt-6 pb-20 sm:px-6 sm:pt-10">
        {/* Hero */}
        <section className="text-center mb-8 sm:mb-10">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Complex ideas.{' '}
            <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent">
              Made simple.
            </span>
          </h1>
          <p className="mt-3 text-base text-slate-500 sm:text-lg">
            Paste anything. Understand everything.
          </p>
        </section>

        {/* Input Card */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm shadow-slate-200/50 transition-shadow focus-within:border-indigo-300 focus-within:shadow-md focus-within:shadow-indigo-100/60 sm:p-6">
          <div className="mb-2.5">
            <label
              htmlFor="source-text"
              className="text-xs font-semibold uppercase tracking-wider text-slate-400"
            >
              Source Text
            </label>
          </div>

          <textarea
            ref={textareaRef}
            id="source-text"
            rows={6}
            value={inputText}
            onChange={(e) => {
              setInputText(e.target.value);
              if (error) setError('');
            }}
            onKeyDown={handleKeyDown}
            placeholder="Paste an article excerpt, legal clause, scientific paper, code concept, or anything confusing..."
            className="w-full resize-y rounded-xl border border-slate-100 bg-slate-50/50 p-3.5 text-[15px] leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-indigo-200 focus:bg-white focus:outline-none transition-colors sm:p-4"
          />

          {/* Text Statistics */}
          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
            <span>
              <strong className="font-medium text-slate-600">{wordCount.toLocaleString()}</strong>{' '}
              {wordCount === 1 ? 'word' : 'words'}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="font-medium text-slate-600">{charCount.toLocaleString()}</strong>{' '}
              {charCount === 1 ? 'character' : 'characters'}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="font-medium text-slate-600">{readingTimeLabel}</strong>
            </span>
          </div>

          {/* Try an Example */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-400">
              Try an Example:
            </span>
            {EXAMPLES.map((example) => (
              <button
                key={example.title}
                type="button"
                onClick={() => {
                  setInputText(example.text);
                  setError('');
                }}
                className="rounded-full border border-slate-200/80 bg-slate-50/70 px-3 py-1 text-xs font-medium text-slate-600 transition-colors hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-700 cursor-pointer"
              >
                {example.title}
              </button>
            ))}
          </div>

          {/* Mode Selector */}
          <div className="mt-4">
            <span className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Explanation Mode
            </span>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {MODES.map((item) => {
                const Icon = item.icon;
                const isSelected = mode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setMode(item.id)}
                    aria-pressed={isSelected}
                    className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-indigo-500 bg-gradient-to-br from-blue-50/80 to-purple-50/80 shadow-xs'
                        : 'border-slate-200/80 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                        isSelected
                          ? 'bg-gradient-to-br from-blue-600 to-purple-600 text-white'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                    <div>
                      <div
                        className={`text-sm font-semibold ${
                          isSelected ? 'text-indigo-950' : 'text-slate-800'
                        }`}
                      >
                        {item.label}
                      </div>
                      <div className="text-xs text-slate-500 leading-snug">
                        {item.description}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Action Bar */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
            <span className="hidden text-xs text-slate-400 sm:inline">
              Press Ctrl+Enter to explain
            </span>

            <div className="flex items-center gap-2.5 ml-auto">
              <button
                type="button"
                onClick={handleClear}
                disabled={!inputText && !explanation && !error}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-600 transition-all hover:bg-slate-50 hover:text-slate-900 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
                Clear
              </button>

              <button
                type="button"
                onClick={handleExplain}
                disabled={!inputText.trim() || isLoading}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-500/25 transition-all hover:from-blue-700 hover:to-purple-700 hover:shadow-md hover:shadow-indigo-500/30 active:scale-[0.99] disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Explaining...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Explain
                  </>
                )}
              </button>
            </div>
          </div>
        </section>

        {/* Error Alert */}
        {error && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50/80 p-4 text-sm text-red-700 animate-fade-slide-up"
          >
            <AlertCircle className="h-5 w-5 shrink-0 text-red-500 mt-0.5" />
            <div className="flex-1">{error}</div>
          </div>
        )}

        {/* Loading Skeleton */}
        {isLoading && (
          <section
            aria-label="Generating explanation"
            className="mt-6 rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm sm:p-6 animate-fade-slide-up"
          >
            <div className="flex items-center gap-2.5 mb-4">
              <div className="h-2.5 w-2.5 rounded-full bg-indigo-500 animate-pulse" />
              <span className="text-sm font-medium text-indigo-700">
                Crafting a {mode} explanation...
              </span>
            </div>
            <div className="space-y-3">
              <div className="h-4 w-11/12 rounded-md animate-shimmer" />
              <div className="h-4 w-full rounded-md animate-shimmer" />
              <div className="h-4 w-4/5 rounded-md animate-shimmer" />
              <div className="h-4 w-9/12 rounded-md animate-shimmer" />
            </div>
          </section>
        )}

        {/* Output Card */}
        {!isLoading && explanation && (
          <section className="mt-6 rounded-2xl border border-indigo-100 bg-gradient-to-b from-white to-slate-50/40 p-5 shadow-sm shadow-indigo-100/40 sm:p-6 animate-fade-slide-up">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 mb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-blue-50 to-purple-50 border border-indigo-200/70 px-3 py-1 text-xs font-semibold text-indigo-700">
                  <Sparkles className="h-3 w-3" />
                  {activeModeLabel} Mode
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleExplain}
                  disabled={isLoading || !inputText.trim()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition-all hover:border-indigo-200 hover:text-indigo-700 disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                  <span>Regenerate</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadTxt}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition-all hover:border-indigo-200 hover:text-indigo-700 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download as TXT</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition-all hover:border-indigo-200 hover:text-indigo-700 cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      <span className="text-emerald-700">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <ExplanationFormatter content={explanation} />
          </section>
        )}

        {/* Recent Explanations */}
        {history.length > 0 && (
          <section className="mt-6 rounded-2xl border border-slate-200/90 bg-white shadow-sm shadow-slate-200/40">
            <button
              type="button"
              onClick={() => setIsHistoryOpen((prev) => !prev)}
              aria-expanded={isHistoryOpen}
              className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-slate-50/70 rounded-2xl sm:px-6 cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <History className="h-4 w-4 text-indigo-600" />
                <span className="text-sm font-semibold text-slate-800">
                  Recent Explanations
                </span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                  {history.length}
                </span>
              </div>
              {isHistoryOpen ? (
                <ChevronUp className="h-4 w-4 text-slate-400" />
              ) : (
                <ChevronDown className="h-4 w-4 text-slate-400" />
              )}
            </button>

            {isHistoryOpen && (
              <div className="border-t border-slate-100 divide-y divide-slate-100 px-4 py-2 sm:px-6 animate-fade-slide-up">
                {history.map((item) => {
                  const modeLabel =
                    MODES.find((m) => m.id === item.mode)?.label || 'Simple';
                  return (
                    <div
                      key={item.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => handleRestoreHistory(item)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleRestoreHistory(item);
                        }
                      }}
                      className="group flex items-start justify-between gap-3 py-3.5 text-left transition-colors hover:bg-slate-50/60 -mx-2 px-2 rounded-xl cursor-pointer"
                    >
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                            {modeLabel}
                          </span>
                        </div>
                        <p className="text-xs font-medium text-slate-500 line-clamp-2">
                          {item.originalText}
                        </p>
                        <p className="text-sm text-slate-700 line-clamp-2">
                          {item.explanation}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => handleDeleteHistory(e, item.id)}
                        aria-label="Delete explanation from history"
                        className="shrink-0 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
