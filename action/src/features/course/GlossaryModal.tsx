import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookMarked, Lock, Search, X } from 'lucide-react';
import { useProgress } from '../../store/useProgressStore';
import { isModuleUnlocked } from './courseSequence';
import { GLOSSARY_ENTRIES } from './glossaryData';

interface GlossaryModalProps {
  open: boolean;
  onClose: () => void;
}

export const GlossaryModal: React.FC<GlossaryModalProps> = ({ open, onClose }) => {
  const { state } = useProgress();
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return GLOSSARY_ENTRIES;
    return GLOSSARY_ENTRIES.filter(
      (e) =>
        e.term.toLowerCase().includes(q) ||
        e.definition.toLowerCase().includes(q) ||
        e.aliases.some((a) => a.toLowerCase().includes(q)) ||
        (e.norm && e.norm.toLowerCase().includes(q))
    );
  }, [query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Словарь автоэлектрика"
    >
      <div
        className="w-full max-w-3xl max-h-[85vh] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-extrabold text-base">
            <BookMarked className="w-5 h-5 text-sky-500" />
            <span>Словарь автоэлектрика ({GLOSSARY_ENTRIES.length} терминов)</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Закрыть словарь"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 border-b border-slate-200 dark:border-slate-800">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="glossary-search"
              name="glossarySearch"
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Найти термин: STFT, Pull-Up, шина 15, Haldex, MOST..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-sky-500"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map((entry) => (
            <div
              key={entry.id}
              className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col justify-between gap-2"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-sky-700 dark:text-sky-300">
                    {entry.term}
                  </span>
                  {entry.norm && (
                    <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[11px] font-mono font-bold">
                      {entry.norm}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {entry.definition}
                </p>
              </div>
              {isModuleUnlocked(entry.moduleId, state) ? (
                <Link
                  to={`/course/${entry.moduleId}`}
                  onClick={onClose}
                  className="text-[12px] font-extrabold text-amber-600 dark:text-amber-400 hover:underline self-start"
                >
                  Открыть модуль {entry.moduleId} →
                </Link>
              ) : (
                <span className="inline-flex items-center gap-1 text-[12px] font-bold text-slate-400 self-start">
                  <Lock className="w-3 h-3" />
                  Модуль {entry.moduleId} (закрыт)
                </span>
              )}
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="col-span-full text-center text-sm text-slate-500 py-8">
              Термин не найден — попробуй другой запрос.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
