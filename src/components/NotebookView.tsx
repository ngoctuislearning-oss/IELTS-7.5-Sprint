import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Download,
  Eye,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Volume2,
} from 'lucide-react';
import { NotebookEntry } from '../types';
import { enrichNotebookTerm } from '../utils/api';
import { NotebookExportModal } from './NotebookExportModal';

interface NotebookViewProps {
  entries: NotebookEntry[];
  onAddEntry: (entry: Omit<NotebookEntry, 'id' | 'status' | 'createdAt'>) => void;
  onUpdateStatus: (id: string, status: 'needs_review' | 'mastered') => void;
  onDeleteEntry: (id: string) => void;
  initialReviewMode?: boolean;
}

export const NotebookView: React.FC<NotebookViewProps> = ({
  entries,
  onAddEntry,
  onUpdateStatus,
  onDeleteEntry,
  initialReviewMode = false,
}) => {
  const [mode, setMode] = useState<'browse' | 'flashcards'>(initialReviewMode ? 'flashcards' : 'browse');
  const [statusFilter, setStatusFilter] = useState<'all' | 'needs_review' | 'mastered'>('all');
  const [tagFilter, setTagFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Manual Entry Form State
  const [showAddForm, setShowAddForm] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [term, setTerm] = useState('');
  const [tag, setTag] = useState('Speaking / Writing');
  const [ipa, setIpa] = useState('');
  const [synonymsInput, setSynonymsInput] = useState('');
  const [example, setExample] = useState('');
  const [isEnriching, setIsEnriching] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Flashcard Quiz State
  const [cardIndex, setCardIndex] = useState(0);
  const [isRevealed, setIsRevealed] = useState(false);

  const uniqueTags = useMemo(() => {
    const set = new Set<string>();
    entries.forEach((e) => {
      const base = e.tag.split('·')[0].trim();
      if (base) set.add(base);
    });
    return ['all', ...Array.from(set)];
  }, [entries]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (tagFilter !== 'all' && !item.tag.toLowerCase().includes(tagFilter.toLowerCase())) return false;
      if (q) {
        const hay = `${item.term} ${item.ipa} ${item.synonyms.join(' ')} ${item.example} ${item.tag}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [entries, statusFilter, tagFilter, searchQuery]);

  const reviewDeck = useMemo(() => {
    const needs = entries.filter((e) => e.status === 'needs_review');
    return needs.length > 0 ? needs : entries;
  }, [entries]);

  const currentCard = reviewDeck[cardIndex % Math.max(reviewDeck.length, 1)];

  const speakText = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-GB';
      utterance.rate = 0.92;
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleEnrichAndFill = async () => {
    if (!term.trim()) {
      setFormError('Enter a word, collocation, or sentence pattern first.');
      return;
    }
    setIsEnriching(true);
    setFormError(null);
    try {
      const enriched = await enrichNotebookTerm({ term: term.trim(), context: tag.trim() });
      setTag(enriched.tag || tag);
      setIpa(enriched.ipa);
      setSynonymsInput(enriched.synonyms.join(', '));
      setExample(enriched.example);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to generate IPA and synonyms.');
    } finally {
      setIsEnriching(false);
    }
  };

  const handleSaveManualEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!term.trim()) {
      setFormError('Please provide a word or phrase.');
      return;
    }
    setFormError(null);

    let finalTag = tag.trim() || 'Custom Entry';
    let finalIpa = ipa.trim();
    let finalSynonyms = synonymsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    let finalExample = example.trim();

    // Auto-generate via Gemini if IPA, synonyms, or example were left blank
    if (!finalIpa || finalSynonyms.length === 0 || !finalExample) {
      setIsEnriching(true);
      try {
        const enriched = await enrichNotebookTerm({ term: term.trim(), context: finalTag });
        if (!finalIpa) finalIpa = enriched.ipa;
        if (finalSynonyms.length === 0) finalSynonyms = enriched.synonyms;
        if (!finalExample) finalExample = enriched.example;
        if (!tag.trim()) finalTag = enriched.tag;
      } catch (err) {
        setFormError(
          err instanceof Error
            ? `Could not auto-fill missing fields: ${err.message}`
            : 'Could not auto-fill missing IPA/synonyms.'
        );
        setIsEnriching(false);
        return;
      } finally {
        setIsEnriching(false);
      }
    }

    onAddEntry({
      term: term.trim(),
      tag: finalTag,
      ipa: finalIpa,
      synonyms: finalSynonyms,
      example: finalExample,
      lessonContext: 'Added manually',
    });

    setTerm('');
    setIpa('');
    setSynonymsInput('');
    setExample('');
    setShowAddForm(false);
  };

  const handleFlashcardDecision = (newStatus: 'needs_review' | 'mastered') => {
    if (!currentCard) return;
    onUpdateStatus(currentCard.id, newStatus);
    setIsRevealed(false);
    setCardIndex((prev) => (prev + 1) % Math.max(reviewDeck.length, 1));
  };

  const needsReviewCount = entries.filter((e) => e.status === 'needs_review').length;
  const masteredCount = entries.filter((e) => e.status === 'mastered').length;

  return (
    <div className="space-y-6">
      {/* Header & Mode Switch */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
              <span className="font-mono-tabular">{entries.length} total items</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular text-amber-700">{needsReviewCount} needs review</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular text-emerald-700">{masteredCount} mastered</span>
            </div>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">Vocabulary & Phrase Notebook</h1>
            <p className="mt-1 text-sm text-slate-600">
              Collect Band 7.5+ expressions from lessons or add custom patterns with IPA, synonyms, and context examples.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setMode('browse')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  mode === 'browse' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Browse Notebook
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('flashcards');
                  setIsRevealed(false);
                  setCardIndex(0);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  mode === 'flashcards' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Self-Test Flashcards
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsExportOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 transition-colors hover:border-blue-700 hover:text-blue-700 whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              <span>Export / Flashcards</span>
            </button>

            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>Add Entry</span>
            </button>
          </div>
        </div>

        {/* Add Custom Entry Form */}
        {showAddForm && (
          <form onSubmit={handleSaveManualEntry} className="mt-6 border-t border-slate-100 pt-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900">Add New Word, Phrase, or Sentence Pattern</h2>
              <button
                type="button"
                onClick={handleEnrichAndFill}
                disabled={isEnriching}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-700 hover:text-blue-700 disabled:opacity-60 whitespace-nowrap"
              >
                {isEnriching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                <span>Auto-Fill IPA, Synonyms & Example</span>
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-700">Term / Phrase / Sentence Pattern *</label>
                <input
                  type="text"
                  value={term}
                  onChange={(e) => setTerm(e.target.value)}
                  placeholder="e.g., mitigate the adverse effects of"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Context Tag / Skill</label>
                <input
                  type="text"
                  value={tag}
                  onChange={(e) => setTag(e.target.value)}
                  placeholder="e.g., Writing Task 2 · Collocation"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  IPA <span className="text-slate-400">(auto-filled if blank)</span>
                </label>
                <input
                  type="text"
                  value={ipa}
                  onChange={(e) => setIpa(e.target.value)}
                  placeholder="/ˈmɪt.ɪ.ɡeɪt/"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-700">
                  Synonyms (comma-separated) <span className="text-slate-400">(auto-filled if blank)</span>
                </label>
                <input
                  type="text"
                  value={synonymsInput}
                  onChange={(e) => setSynonymsInput(e.target.value)}
                  placeholder="alleviate, lessen, cushion the impact of"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                />
              </div>
              <div className="md:col-span-3">
                <label className="block text-xs font-medium text-slate-700">
                  Example Usage <span className="text-slate-400">(auto-filled if blank)</span>
                </label>
                <input
                  type="text"
                  value={example}
                  onChange={(e) => setExample(e.target.value)}
                  placeholder="Expanding urban green spaces can mitigate the adverse effects of rising summer temperatures."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                />
              </div>
            </div>

            {formError && (
              <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-800">
                {formError}
              </div>
            )}

            <div className="mt-4 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isEnriching}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {isEnriching && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Save to Notebook</span>
              </button>
            </div>
          </form>
        )}
      </section>

      {mode === 'flashcards' ? (
        /* Flashcard Active Recall Mode */
        <section className="mx-auto max-w-2xl rounded-xl border border-slate-200 bg-white p-6 md:p-8">
          {reviewDeck.length === 0 ? (
            <div className="py-10 text-center">
              <BookOpen className="mx-auto h-8 w-8 text-slate-300" />
              <h2 className="mt-3 text-base font-semibold text-slate-900">Your Review Deck is Empty</h2>
              <p className="mt-1 text-sm text-slate-600">
                Save phrases from Speaking, Writing, Reading, or Listening feedback, or add your first entry above.
              </p>
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>
                  Active Recall Deck ({needsReviewCount > 0 ? 'Needs Review Priority' : 'All Entries'})
                </span>
                <span className="font-mono-tabular">
                  Card {(cardIndex % reviewDeck.length) + 1} / {reviewDeck.length}
                </span>
              </div>

              <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-6 text-center md:p-8">
                <div className="text-xs font-medium text-slate-500">{currentCard.tag}</div>
                <div className="mt-2 flex items-center justify-center gap-2">
                  <h2 className="text-2xl font-bold text-slate-900">{currentCard.term}</h2>
                  <button
                    type="button"
                    onClick={() => speakText(currentCard.term)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-blue-700"
                    aria-label={`Listen to ${currentCard.term}`}
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>

                {!isRevealed ? (
                  <div className="mt-6">
                    <p className="text-xs text-slate-500">
                      Say it aloud, recall its IPA, 2 synonyms, and build 1 IELTS sentence before revealing.
                    </p>
                    <button
                      type="button"
                      onClick={() => setIsRevealed(true)}
                      className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800"
                    >
                      <Eye className="h-4 w-4" />
                      <span>Reveal IPA, Synonyms & Example</span>
                    </button>
                  </div>
                ) : (
                  <div className="mt-6 space-y-4 border-t border-slate-200 pt-5 text-left">
                    <div>
                      <span className="text-xs font-semibold text-slate-500">IPA Transcription</span>
                      <div className="mt-0.5 font-mono-tabular text-base text-slate-900">{currentCard.ipa}</div>
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-slate-500">Synonyms / Paraphrases</span>
                      <div className="mt-0.5 text-sm text-slate-800">{currentCard.synonyms.join(' · ')}</div>
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-slate-500">Example Usage</span>
                      <p className="mt-0.5 text-sm leading-relaxed text-slate-800">{currentCard.example}</p>
                      {currentCard.lessonContext && (
                        <p className="mt-1 text-xs text-slate-500">Source: {currentCard.lessonContext}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
                      <button
                        type="button"
                        onClick={() => handleFlashcardDecision('needs_review')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Still Needs Review</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleFlashcardDecision('mastered')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Mark Mastered</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      ) : (
        /* Browse & Filter Mode */
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 lg:flex-row lg:items-center">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search phrase, IPA, synonym, or example..."
                className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                {(['all', 'needs_review', 'mastered'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      statusFilter === st ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {st === 'all' ? 'All' : st === 'needs_review' ? 'Needs Review' : 'Mastered'}
                  </button>
                ))}
              </div>

              <select
                value={tagFilter}
                onChange={(e) => setTagFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-700 focus:outline-none"
                aria-label="Filter by skill or tag"
              >
                {uniqueTags.map((t) => (
                  <option key={t} value={t}>
                    {t === 'all' ? 'All Tags / Skills' : t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filteredEntries.length === 0 ? (
            <div className="py-12 text-center">
              <BookOpen className="mx-auto h-8 w-8 text-slate-300" />
              <h2 className="mt-3 text-base font-semibold text-slate-900">
                {entries.length === 0 ? 'No Notebook Entries Yet' : 'No Matching Entries'}
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                {entries.length === 0
                  ? 'Save upgraded phrases from Speaking, Writing, Reading, or Listening evaluations, or click Add Entry above.'
                  : 'Try clearing your search query or switching filters.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredEntries.map((item) => (
                <article key={item.id} className="flex flex-col justify-between gap-4 py-5 sm:flex-row sm:items-start">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-slate-900">{item.term}</h3>
                      <span className="font-mono-tabular text-xs text-slate-500">{item.ipa}</span>
                      <button
                        type="button"
                        onClick={() => speakText(item.term)}
                        className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-blue-700"
                        aria-label={`Pronounce ${item.term}`}
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                      <span className="text-xs text-slate-400">· {item.tag}</span>
                    </div>

                    <div className="text-xs text-slate-600">
                      <span className="font-semibold text-slate-700">Synonyms:</span>{' '}
                      {item.synonyms.join(', ')}
                    </div>

                    <p className="text-sm leading-relaxed text-slate-800">
                      <span className="font-medium text-slate-600">Example:</span> {item.example}
                    </p>

                    {item.lessonContext && (
                      <div className="text-xs text-slate-400">Saved from: {item.lessonContext}</div>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateStatus(item.id, item.status === 'mastered' ? 'needs_review' : 'mastered')
                      }
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        item.status === 'mastered'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                          : 'border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100'
                      }`}
                    >
                      {item.status === 'mastered' ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Mastered</span>
                        </>
                      ) : (
                        <>
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Needs Review</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteEntry(item.id)}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-400 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                      aria-label={`Delete ${item.term}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      <NotebookExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        entries={entries}
      />
    </div>
  );
};
