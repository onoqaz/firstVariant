import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { useProgress } from '../../store/useProgressStore';
import { isModuleUnlocked } from './courseSequence';
import { GLOSSARY_ENTRIES, type GlossaryEntry } from './glossaryData';

interface GlossaryTermProps {
  entry: GlossaryEntry;
  children: React.ReactNode;
}

export const GlossaryTerm: React.FC<GlossaryTermProps> = ({ entry, children }) => {
  const { state } = useProgress();
  const [open, setOpen] = useState(false);
  const unlocked = isModuleUnlocked(entry.moduleId, state);

  return (
    <span
      className="relative inline-block"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        className="font-semibold underline decoration-dotted decoration-sky-500/80 underline-offset-4 text-sky-700 dark:text-sky-300 hover:decoration-solid cursor-help"
      >
        {children}
      </button>
      {open && (
        <span
          role="tooltip"
          className="absolute z-40 left-1/2 -translate-x-1/2 bottom-full mb-2 w-72 max-w-[85vw] p-3 rounded-xl bg-slate-950 text-slate-100 border border-sky-500/50 shadow-2xl text-left text-xs font-normal leading-relaxed pointer-events-auto"
        >
          <span className="flex items-center justify-between gap-2 mb-1">
            <strong className="text-sky-400 font-extrabold">{entry.term}</strong>
            {entry.norm && (
              <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[11px] font-mono font-bold shrink-0">
                {entry.norm}
              </span>
            )}
          </span>
          <span className="block text-slate-200">{entry.definition}</span>
          {unlocked ? (
            <Link
              to={`/course/${entry.moduleId}`}
              onClick={() => setOpen(false)}
              className="mt-2 inline-flex items-center gap-1 text-[12px] font-extrabold text-amber-400 hover:underline"
            >
              Подробнее: Модуль {entry.moduleId} →
            </Link>
          ) : (
            <span className="mt-2 inline-flex items-center gap-1 text-[12px] font-bold text-slate-400">
              <Lock className="w-3 h-3" />
              Модуль {entry.moduleId} (закрыт)
            </span>
          )}
        </span>
      )}
    </span>
  );
};

// Precompile term patterns sorted longest-first
const MATCHERS: { entry: GlossaryEntry; regex: RegExp }[] = GLOSSARY_ENTRIES.flatMap((entry) =>
  [entry.term, ...entry.aliases].map((alias) => ({
    entry,
    pattern: alias,
    len: alias.length,
  }))
)
  .sort((a, b) => b.len - a.len)
  .map(({ entry, pattern }) => ({
    entry,
    regex: new RegExp(`(?<![a-zа-яё0-9])(${pattern})(?![a-zа-яё0-9])`, 'i'),
  }));

function annotateString(text: string, seenIds: Set<string>, keyPrefix: string): React.ReactNode {
  if (text.length < 3) return text;
  // Find earliest match among unseen glossary entries
  let bestMatch: { index: number; len: number; entry: GlossaryEntry } | null = null;
  for (const m of MATCHERS) {
    if (seenIds.has(m.entry.id)) continue;
    const hit = m.regex.exec(text);
    if (hit && hit.index !== undefined) {
      if (!bestMatch || hit.index < bestMatch.index) {
        bestMatch = { index: hit.index, len: hit[0].length, entry: m.entry };
      }
    }
  }
  if (!bestMatch) return text;
  seenIds.add(bestMatch.entry.id);
  const before = text.slice(0, bestMatch.index);
  const matched = text.slice(bestMatch.index, bestMatch.index + bestMatch.len);
  const after = text.slice(bestMatch.index + bestMatch.len);
  return (
    <React.Fragment key={keyPrefix}>
      {before}
      <GlossaryTerm entry={bestMatch.entry}>{matched}</GlossaryTerm>
      {annotateString(after, seenIds, `${keyPrefix}-n`)}
    </React.Fragment>
  );
}

export function highlightGlossaryInChildren(
  children: React.ReactNode,
  seenIds: Set<string>
): React.ReactNode {
  return React.Children.map(children, (child, idx) => {
    if (typeof child === 'string') {
      return annotateString(child, seenIds, `g-${idx}`);
    }
    return child;
  });
}
