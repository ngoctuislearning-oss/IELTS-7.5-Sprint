import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileText,
  Layers,
  Smartphone,
  X,
} from 'lucide-react';
import { NotebookEntry } from '../types';
import {
  buildAnkiCsv,
  buildMarkdownNotes,
  buildPlainTextCards,
  triggerTextDownload,
} from '../utils/notebookExport';

interface NotebookExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  entries: NotebookEntry[];
}

export const NotebookExportModal: React.FC<NotebookExportModalProps> = ({
  isOpen,
  onClose,
  entries,
}) => {
  const [scope, setScope] = useState<'all' | 'needs_review'>('needs_review');
  const [copied, setCopied] = useState(false);

  const exportEntries = useMemo(() => {
    if (scope === 'needs_review') {
      const needs = entries.filter((e) => e.status === 'needs_review');
      return needs.length > 0 ? needs : entries;
    }
    return entries;
  }, [entries, scope]);

  if (!isOpen) return null;

  const needsReviewCount = entries.filter((e) => e.status === 'needs_review').length;

  const handleDownloadAnkiCsv = () => {
    const csv = buildAnkiCsv(exportEntries);
    triggerTextDownload('ielts-notebook-anki-quizlet.csv', csv, 'text/csv;charset=utf-8');
  };

  const handleDownloadMarkdown = () => {
    const md = buildMarkdownNotes(exportEntries);
    triggerTextDownload('ielts-notebook-notes.md', md, 'text/markdown;charset=utf-8');
  };

  const handleDownloadJson = () => {
    const json = JSON.stringify(exportEntries, null, 2);
    triggerTextDownload('ielts-notebook-cards.json', json, 'application/json;charset=utf-8');
  };

  const handleCopyPlainText = async () => {
    const text = buildPlainTextCards(exportEntries);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback ignored gracefully
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Export Notebook & Phone Flashcards</h2>
            <p className="mt-1 text-xs text-slate-600">
              Turn your saved words into phone flashcards or notes for automatic spaced-repetition reminders.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close export modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scope Selector */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
          <div className="text-xs">
            <span className="font-semibold text-slate-800">Items to export: </span>
            <span className="font-mono-tabular text-slate-600">{exportEntries.length} cards</span>
          </div>
          <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
            <button
              type="button"
              onClick={() => setScope('needs_review')}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                scope === 'needs_review' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Needs Review ({needsReviewCount})
            </button>
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                scope === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              All Entries ({entries.length})
            </button>
          </div>
        </div>

        {entries.length === 0 ? (
          <div className="mt-5 rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-600">
            Your Notebook is currently empty. Save phrases from Speaking, Writing, Reading, or Listening first, then export them here.
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {/* Method 1: Recommended Anki / Quizlet CSV */}
            <div className="rounded-lg border border-blue-200 bg-blue-50/40 p-4">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-blue-800">
                    <Layers className="h-4 w-4 text-blue-700" />
                    <span>Recommended: Anki / Quizlet Flashcard Deck (.csv)</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    UTF-8 CSV with Front (Term + IPA) and Back (Synonyms + Example). Best for automatic mobile reminders and home-screen widgets.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadAnkiCsv}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download .CSV</span>
                </button>
              </div>
            </div>

            {/* Method 2: Apple Notes / Notion / Copy */}
            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                    <FileText className="h-4 w-4 text-slate-600" />
                    <span>Apple Notes / Notion / Quick Copy</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    Clean study sheet with IPA, synonyms, and sample sentences. Download as Markdown or copy directly to your phone notes.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopyPlainText}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:border-blue-700 hover:text-blue-700 whitespace-nowrap"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copied ? 'Copied!' : 'Copy All'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadMarkdown}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:border-blue-700 hover:text-blue-700 whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Notes .MD</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadJson}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:border-slate-500 whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>.JSON</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Quick Phone Setup Guide */}
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                <Smartphone className="h-4 w-4 text-blue-700" />
                <span>3-Step Setup for Automatic Phone Vocab Notifications</span>
              </div>
              <ol className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-600 list-decimal pl-4">
                <li>
                  Click <span className="font-semibold text-slate-800">Download .CSV</span> above.
                </li>
                <li>
                  Open <span className="font-semibold text-slate-800">Anki / Mochi / Quizlet</span> on your phone or desktop and import the CSV file (Front = Column 1, Back = Column 2, Tags = Column 3).
                </li>
                <li>
                  Turn on daily review notifications in that app (or add its Lock/Home Screen widget) to review cards effortlessly without opening your browser.
                </li>
              </ol>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
