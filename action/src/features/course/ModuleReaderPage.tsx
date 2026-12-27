import React, { useEffect, useId, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  ExternalLink,
  Gamepad2,
  Image as ImageIcon,
  Lock,
  Maximize2,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  Wrench,
  X,
} from 'lucide-react';
import { useProgress } from '../../store/useProgressStore';
import { getModuleSequenceInfo, isModuleUnlocked } from './courseSequence';
import { getSubchapterPractice } from './subchapterPractice';
import { SubchapterInlineWidget } from './SubchapterInlineWidget';
import { ContextualSimulatorCard } from '../simulators/ContextualSimulatorCard';
import { SubchapterCheckBlock } from './SubchapterCheckBlock';
import { WarmupWidget } from './WarmupWidget';
import { highlightGlossaryInChildren } from './GlossaryTerm';
import {
  ModuleConnectionsStrip,
  RealWorkOrderPanel,
  SubchapterDeepDivesAccordion,
  SubchapterRiddleAnswer,
  SubchapterRiddleBanner,
} from './SubchapterExtras';
import { getModuleGame } from '../games/registry';
import { gameSfx } from '../games/gameSfx';
import { useCourseIndex, useModule } from '../../shared/api/courseRepo';
import { PageSkeleton } from '../../components/PageSkeleton';
import { InteractiveFigure } from '../simulators/embedded/InteractiveFigure';
import { SVG_REPLACEMENT_REGISTRY } from '../simulators/embedded/svgReplacementRegistry';
import type { SimulatorSpec } from '../simulators/embedded/types';

let mermaidPromise: Promise<typeof import('mermaid').default> | null = null;
function loadMermaid() {
  if (!mermaidPromise) {
    mermaidPromise = import('mermaid').then((m) => m.default);
  }
  return mermaidPromise;
}

interface LightboxImage {
  src: string;
  alt: string;
}

interface MermaidBlockProps {
  chart: string;
  theme: 'dark' | 'light';
}

const MermaidBlock: React.FC<MermaidBlockProps> = ({ chart, theme }) => {
  const reactId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const [svg, setSvg] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const renderId = `mermaid-${reactId}-${Date.now()}`;

    const renderDiagram = async () => {
      try {
        const mermaid = await loadMermaid();
        mermaid.initialize({
          startOnLoad: false,
          theme: theme === 'dark' ? 'dark' : 'default',
          securityLevel: 'loose',
        });
        const result = await mermaid.render(renderId, chart);
        if (!cancelled) {
          setSvg(result.svg);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Ошибка рендера схемы Mermaid');
          setSvg('');
        }
      }
    };

    void renderDiagram();

    return () => {
      cancelled = true;
    };
  }, [chart, reactId, theme]);

  if (error || !svg) {
    return (
      <div className="my-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-900 text-slate-100 p-4 overflow-x-auto">
        {error && (
          <div className="mb-2 text-xs font-semibold text-amber-400">
            Схема Mermaid отображена в текстовом виде ({error})
          </div>
        )}
        <pre className="!m-0 !p-0 !bg-transparent text-xs">
          <code>{chart}</code>
        </pre>
      </div>
    );
  }

  return (
    <div
      className="my-5 p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/60 overflow-x-auto flex justify-center"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
};

export const ModuleReaderPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { state, completeSubchapter } = useProgress();
  const [lightbox, setLightbox] = useState<LightboxImage | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [activeChIndex, setActiveChIndex] = useState<number>(0);
  const [justUnlockedGame, setJustUnlockedGame] = useState<boolean>(false);

  const { data: modules } = useCourseIndex();
  const { data: mod, loading: modLoading } = useModule(id);
  const seq = useMemo(
    () => (mod ? getModuleSequenceInfo(mod.id, state, modules) : undefined),
    [mod, modules, state]
  );
  const prevMod = seq?.prevMod;
  const nextMod = seq?.nextMod;

  const moduleGame = useMemo(() => (mod ? getModuleGame(mod.id) : undefined), [mod]);
  const subchapters = useMemo(() => mod?.subchapters ?? [], [mod]);
  const closedChapterIds = useMemo(
    () => (mod ? state.completedChapters[mod.id] || [] : []),
    [mod, state.completedChapters]
  );

  const firstOpenIdx = useMemo(() => {
    const idx = subchapters.findIndex((ch) => !closedChapterIds.includes(ch.id));
    return idx === -1 ? subchapters.length : idx;
  }, [subchapters, closedChapterIds]);

  const allChaptersClosed = subchapters.length > 0 && closedChapterIds.length >= subchapters.length;

  useEffect(() => {
    if (!mod) return;
    const savedClosed = state.completedChapters[mod.id] || [];
    const nextOpen = mod.subchapters.findIndex((ch) => !savedClosed.includes(ch.id));
    setActiveChIndex(nextOpen === -1 ? 0 : nextOpen);
    setJustUnlockedGame(false);
    setLightbox(null);
    setZoom(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    if (!lightbox) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightbox(null);
      } else if (e.key === '+' || e.key === '=') {
        setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))));
      } else if (e.key === '-') {
        setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))));
      } else if (e.key === '0') {
        setZoom(1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightbox]);

  // Сбрасываем набор показанных терминов словаря при смене подглавы
  const activeChapter = subchapters[activeChIndex] ?? subchapters[0];

  // Убираем дублирующийся заголовок h2/h3, если он повторяет название подглавы
  const renderedChapterContent = useMemo(() => {
    if (!activeChapter) return '';
    const norm = (s: string) => s.replace(/^#+\s*/, '').replace(/\s+/g, ' ').trim().toLowerCase();
    const targetTitle = norm(activeChapter.title);
    const lines = activeChapter.content.trimStart().split('\n');
    for (let i = 0; i < Math.min(lines.length, 10); i++) {
      const line = lines[i].trim();
      if (/^#{2,3}\s+/.test(line) && norm(line) === targetTitle) {
        return [...lines.slice(0, i), ...lines.slice(i + 1)].join('\n').trimStart();
      }
    }
    return activeChapter.content;
  }, [activeChapter]);
  const markdownComponents: Components = useMemo(() => {
    const seenGlossary = new Set<string>();
    return {
      p: ({ node: _node, children, ...props }) => {
        void _node;
        return <p {...props}>{highlightGlossaryInChildren(children, seenGlossary)}</p>;
      },
      li: ({ node: _node, children, ...props }) => {
        void _node;
        return <li {...props}>{highlightGlossaryInChildren(children, seenGlossary)}</li>;
      },
      pre: ({ node, children, ...props }) => {
        const firstChild = node?.children?.[0];
        if (firstChild && firstChild.type === 'element' && firstChild.tagName === 'code') {
          const cls = firstChild.properties?.className;
          const classes = Array.isArray(cls)
            ? cls.map(String)
            : cls != null
              ? String(cls).split(/\s+/)
              : [];
          if (classes.includes('language-mermaid') || classes.includes('language-sim')) {
            return <>{children}</>;
          }
        }
        return <pre {...props}>{children}</pre>;
      },
      code: ({ className, children, ...props }) => {
        if (className && className.includes('language-mermaid')) {
          const chartText = String(children).replace(/\n$/, '');
          return <MermaidBlock chart={chartText} theme={state.theme} />;
        }
        if (className && className.includes('language-sim')) {
          const rawJson = String(children).replace(/\n$/, '');
          try {
            const parsed = JSON.parse(rawJson) as SimulatorSpec & { fallbackSvg?: string };
            if (parsed && typeof parsed.engine === 'string') {
              return (
                <InteractiveFigure
                  spec={parsed}
                  fallbackSvg={parsed.fallbackSvg}
                  caption={parsed.title || 'Интерактивный симулятор'}
                  moduleId={mod?.id}
                />
              );
            }
          } catch {
            // Fall through to raw code block if JSON is invalid
          }
        }
        return (
          <code className={className} {...props}>
            {children}
          </code>
        );
      },
      img: ({ src, alt }) => {
        const imgSrc = src || '';
        const imgAlt = alt || 'Иллюстрация к модулю';
        const simSpec = SVG_REPLACEMENT_REGISTRY[imgSrc];
        if (simSpec) {
          return (
            <InteractiveFigure
              spec={simSpec}
              fallbackSvg={imgSrc}
              caption={imgAlt}
              moduleId={mod?.id}
              onZoomFallback={() => {
                setZoom(1);
                setLightbox({ src: imgSrc, alt: imgAlt });
              }}
            />
          );
        }
        return (
          <span className="block my-6">
            <span className="block bg-white p-2 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
              <button
                type="button"
                onClick={() => {
                  setZoom(1);
                  setLightbox({ src: imgSrc, alt: imgAlt });
                }}
                className="group relative block w-full text-left cursor-zoom-in focus:outline-none"
                title="Нажмите, чтобы увеличить схему"
              >
                <img
                  src={imgSrc}
                  alt={imgAlt}
                  className="w-full h-auto max-h-[540px] object-contain mx-auto rounded-lg"
                />
                <span className="mt-2 flex items-center justify-between gap-3 px-2 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs">
                  <span className="font-medium leading-snug">{imgAlt}</span>
                  <span className="inline-flex items-center gap-1 font-bold text-sky-700 shrink-0 group-hover:underline">
                    <Maximize2 className="w-3.5 h-3.5" />
                    Увеличить
                  </span>
                </span>
              </button>
            </span>
          </span>
        );
      },
      a: ({ href, children, ...props }) => {
        const targetHref = href || '';
        if (targetHref.startsWith('/course/')) {
          const linkModId = targetHref.replace(/^\/course\//, '').split(/[?#]/)[0];
          if (linkModId && !isModuleUnlocked(linkModId, state)) {
            return (
              <span
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 text-xs font-semibold cursor-not-allowed"
                title="Модуль откроется после изучения предыдущих модулей"
              >
                <Lock className="w-3 h-3" />
                {children}
              </span>
            );
          }
        }
        if (targetHref.startsWith('/quiz/')) {
          const linkModId = targetHref.replace(/^\/quiz\//, '').split(/[?#]/)[0];
          const linkMod = modules.find((m) => m.id === linkModId);
          const linkTotal = linkMod?.subchapterCount ?? 0;
          const linkClosed = (state.completedChapters[linkModId] || []).length;
          if (linkTotal === 0 || linkClosed < linkTotal) {
            return (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 text-xs font-semibold">
                <Lock className="w-3 h-3" />
                {children}
              </span>
            );
          }
        }
        if (
          targetHref.startsWith('/course/') ||
          targetHref.startsWith('/quiz/') ||
          (targetHref.startsWith('/') && !targetHref.startsWith('//'))
        ) {
          return (
            <Link
              to={targetHref}
              className="text-sky-600 dark:text-sky-400 font-semibold underline decoration-sky-500/40 hover:decoration-sky-500"
            >
              {children}
            </Link>
          );
        }
        return (
          <a
            href={targetHref}
            target={targetHref.startsWith('#') ? undefined : '_blank'}
            rel={targetHref.startsWith('#') ? undefined : 'noopener noreferrer'}
            className="text-sky-600 dark:text-sky-400 underline"
            {...props}
          >
            {children}
          </a>
        );
      },
    };
    // Пересоздаём набор терминов словаря при смене подглавы или темы
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChapter?.id, state.completedChapters, state.completedModules, state.theme]);

  if (modLoading) {
    return <PageSkeleton />;
  }

  if (!mod) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center space-y-4">
        <h1 className="text-2xl font-extrabold">Модуль не найден</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Модуль с идентификатором «{id}» отсутствует в базе курса.
        </p>
        <Link
          to="/course"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm bg-sky-600 text-white hover:bg-sky-500"
        >
          <ArrowLeft className="w-4 h-4" />
          Вернуться к учебнику
        </Link>
      </div>
    );
  }

  if (seq && !seq.unlocked && seq.blockingMod) {
    const blockingMod = seq.blockingMod;
    const prevDiffers = seq.prevMod && seq.prevMod.id !== blockingMod.id;
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-white dark:bg-slate-900 border border-amber-500/40 rounded-2xl p-6 md:p-8 text-center space-y-5 shadow-lg">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
            <Lock className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              Модуль {mod.id} · {mod.shortTitle}
            </div>
            <h1 className="text-2xl font-extrabold">Модуль {mod.id} пока закрыт</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-lg mx-auto">
              Курс проходится строго по порядку: чтобы открыть модуль {mod.id}, сначала нужно изучить модуль {blockingMod.id} «{blockingMod.shortTitle}»
              {prevDiffers && seq.prevMod ? ` и дойти до модуля ${seq.prevMod.id} «${seq.prevMod.shortTitle}»` : ''}.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              to={`/course/${blockingMod.id}`}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-extrabold bg-sky-600 hover:bg-sky-500 text-white transition-colors"
            >
              <BookOpen className="w-4 h-4" />
              <span>Перейти к модулю {blockingMod.id}</span>
            </Link>
            <Link
              to="/course"
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-bold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              К учебнику
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isActiveChapterClosed = activeChapter ? closedChapterIds.includes(activeChapter.id) : false;
  const gameResult = state.gameResults[mod.id];
  const situationalPractice = activeChapter
    ? getSubchapterPractice(mod.id, activeChapter.title, activeChapter.content)
    : [];

  const handleSelectChapter = (idx: number) => {
    if (idx > firstOpenIdx) return;
    setActiveChIndex(idx);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubchapterSolved = () => {
    if (!activeChapter) return;
    const wasLastRemaining =
      !closedChapterIds.includes(activeChapter.id) &&
      closedChapterIds.length + 1 >= subchapters.length;
    completeSubchapter(mod.id, activeChapter.id, subchapters.length);
    if (wasLastRemaining) {
      gameSfx.playVictory();
      setJustUnlockedGame(true);
    }
  };

  const nextChapter = activeChIndex + 1 < subchapters.length ? subchapters[activeChIndex + 1] : undefined;

  return (
    <div className="space-y-5">
      {/* Шапка модуля + связи + степпер */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6 space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <span className="px-2.5 py-1 rounded-lg bg-sky-500/15 text-sky-600 dark:text-sky-400">
            Модуль {mod.id}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
            Уровень {mod.level}: {mod.level === 1 ? 'Водитель' : mod.level === 2 ? 'Диагност' : mod.level === 3 ? 'Автоэлектрик' : 'Мастер-эксперт'}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
            {mod.track}
          </span>
          <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 ml-auto">
            <Clock className="w-3.5 h-3.5" />
            ~{mod.readingMinutes} мин
          </span>
          <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
            <ImageIcon className="w-3.5 h-3.5" />
            {mod.images.length} схем
          </span>
        </div>

        <div className={`rounded-xl border p-3 text-xs leading-relaxed ${mod.editorialReviewed ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-200'}`}>
          <strong>{mod.editorialReviewed ? 'Первичная редакторская ревизия выполнена.' : 'Редакторская ревизия этого модуля ещё продолжается.'}</strong>{' '}
          Учебные примеры не заменяют документацию конкретного автомобиля. Проверяйте условия, ограничения и допуск; критичные системы требуют профильной квалификации. Отметка не является профессиональной аттестацией.
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <BookOpen className="w-3.5 h-3.5" />
              <span>{mod.fullTitle}</span>
            </div>
            <div className="mt-1 text-xs font-bold text-slate-600 dark:text-slate-300">
              {allChaptersClosed
                ? `Все ${subchapters.length} подглавы подтверждены — игра открыта!`
                : `Закрыто подглав: ${closedChapterIds.length} из ${subchapters.length}`}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {allChaptersClosed && moduleGame ? (
              <Link
                to={`/quiz/${mod.id}`}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-extrabold bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm transition-colors"
              >
                <Gamepad2 className="w-4 h-4" />
                <span>
                  {gameResult?.completed
                    ? `Переиграть (${'★'.repeat(gameResult.stars)}${'☆'.repeat(3 - gameResult.stars)})`
                    : `Запустить игру: ${moduleGame.title}`}
                </span>
              </Link>
            ) : (
              <span
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 cursor-not-allowed"
                title="Закрой все подглавы подтверждением ответов, чтобы открыть игру"
              >
                <Lock className="w-4 h-4" />
                <span>
                  Игра модуля ({closedChapterIds.length}/{subchapters.length} подглав)
                </span>
              </span>
            )}
          </div>
        </div>

        <ModuleConnectionsStrip connections={mod.connections} />

        {/* Навигация по подглавам */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
          <div className="flex flex-wrap gap-2">
            {subchapters.map((ch, idx) => {
              const isClosed = closedChapterIds.includes(ch.id);
              const isLocked = idx > firstOpenIdx;
              const isActive = idx === activeChIndex;
              return (
                <button
                  key={ch.id}
                  type="button"
                  disabled={isLocked}
                  onClick={() => handleSelectChapter(idx)}
                  className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold border transition-all max-w-[260px] ${
                    isActive
                      ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                      : isClosed
                        ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20'
                        : isLocked
                          ? 'bg-slate-100/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 text-slate-400 cursor-not-allowed'
                          : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 hover:border-sky-500'
                  }`}
                >
                  {isClosed ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  ) : isLocked ? (
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <span className="w-4 h-4 rounded-full bg-white/20 text-[11px] font-black flex items-center justify-center shrink-0">
                      {ch.index}
                    </span>
                  )}
                  <span className="truncate">
                    {ch.index}. {ch.title}
                  </span>
                </button>
              );
            })}

            {allChaptersClosed && moduleGame ? (
              <Link
                to={`/quiz/${mod.id}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold border border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/25"
              >
                <Gamepad2 className="w-3.5 h-3.5" />
                <span>Игра модуля</span>
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border border-dashed border-slate-300 dark:border-slate-700 text-slate-400">
                <Lock className="w-3.5 h-3.5" />
                <span>Игра модуля</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Реальный заказ-наряд СТО этого модуля */}
      <RealWorkOrderPanel workOrder={mod.workOrder} />

      {/* Разминка по прошлым изученным модулям */}
      <WarmupWidget currentModuleId={mod.id} />

      {/* Содержимое активной подглавы */}
      {activeChapter && (
        <article className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-8 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <div className="text-[12px] font-extrabold uppercase tracking-wider text-sky-500">
                Подглава {activeChapter.index} из {subchapters.length} · ~{activeChapter.readingMinutes} мин
              </div>
              <h2 className="text-xl md:text-2xl font-extrabold mt-0.5">{activeChapter.title}</h2>
            </div>
            {isActiveChapterClosed && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-4 h-4" />
                Подглава подтверждена
              </span>
            )}
          </div>

          {/* Загадка у капота */}
          <SubchapterRiddleBanner riddle={activeChapter.riddle} />

          {/* Теория с интерактивным словарём, Mermaid и SVG */}
          <div className="course-markdown">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              rehypePlugins={[rehypeRaw]}
              components={markdownComponents}
            >
              {renderedChapterContent}
            </ReactMarkdown>
          </div>

          {/* Контекстная интерактивная схема к подглаве */}
          <SubchapterInlineWidget
            moduleId={mod.id}
            chapterIndex={activeChapter.index}
            chapterTitle={activeChapter.title}
            chapterContent={activeChapter.content}
          />

          {/* Контекстный вызов интерактивного симулятора (скрыт, если в подглаве уже есть встроенная замена SVG) */}
          {!Object.keys(SVG_REPLACEMENT_REGISTRY).some((svgPath) =>
            renderedChapterContent.includes(svgPath)
          ) && (
            <ContextualSimulatorCard
              key={`sim-${activeChapter.id}`}
              moduleId={mod.id}
              chapterIndex={activeChapter.index}
              chapterTitle={activeChapter.title}
              chapterContent={activeChapter.content}
            />
          )}

          {/* Разгадка загадки из начала подглавы */}
          <SubchapterRiddleAnswer riddle={activeChapter.riddle} />

          {/* Дополнительный разбор */}
          <SubchapterDeepDivesAccordion deepDives={activeChapter.deepDives} />
        </article>
      )}

      {/* Проверка подглавы + Ситуационная практика */}
      {activeChapter && (
        <section className="bg-white dark:bg-slate-900 border-2 border-sky-500/35 rounded-2xl p-5 md:p-6 space-y-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                <ShieldCheck className="w-4 h-4" />
                Проверка подглавы {activeChapter.index}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                {isActiveChapterClosed
                  ? 'Эта подглава уже подтверждена. Можешь перечитать материал или перейти к практике.'
                  : 'Выполни оба задания из этой подглавы — при ошибке разберём, в чём именно ловушка!'}
              </p>
            </div>
            <span
              className={`px-3 py-1 rounded-xl text-xs font-extrabold ${
                isActiveChapterClosed
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                  : 'bg-sky-500/15 text-sky-600 dark:text-sky-400'
              }`}
            >
              {isActiveChapterClosed
                ? `${activeChapter.questions.length}/${activeChapter.questions.length} ✓`
                : `Заданий: ${activeChapter.questions.length}`}
            </span>
          </div>

          <SubchapterCheckBlock
            key={activeChapter.id}
            questions={activeChapter.questions}
            isClosed={isActiveChapterClosed}
            onAllSolved={handleSubchapterSolved}
          />

          {/* Ситуационная практика открывается ТОЛЬКО после подтверждения подглавы */}
          {!isActiveChapterClosed ? (
            <div className="p-4 rounded-xl bg-slate-100/80 dark:bg-slate-800/40 border border-dashed border-slate-300 dark:border-slate-700 flex items-center gap-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <Lock className="w-4 h-4 shrink-0 text-amber-500" />
              <span>
                Ситуационная практика по теме «{activeChapter.title}» откроется сразу после подтверждения обоих заданий выше.
              </span>
            </div>
          ) : (
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                <Wrench className="w-4 h-4" />
                Ситуационная практика к подглаве {activeChapter.index}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {situationalPractice.map((item) => {
                  const cardBody = (
                    <>
                      <div className="space-y-1">
                        <span className="inline-flex px-2 py-0.5 rounded-md text-[11px] font-extrabold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                          {item.badge}
                        </span>
                        <div className="text-sm font-extrabold leading-snug">{item.title}</div>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          {item.reason}
                        </p>
                      </div>
                      <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-extrabold text-sky-600 dark:text-sky-400">
                        {item.external ? (
                          <>
                            Открыть 3D-разрез <ExternalLink className="w-3.5 h-3.5" />
                          </>
                        ) : (
                          <>
                            Открыть практику <ArrowRight className="w-3.5 h-3.5" />
                          </>
                        )}
                      </span>
                    </>
                  );

                  return item.external ? (
                    <a
                      key={item.id}
                      href={item.to}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/35 hover:border-emerald-500 transition-colors flex flex-col justify-between"
                    >
                      {cardBody}
                    </a>
                  ) : (
                    <Link
                      key={item.id}
                      to={item.to}
                      className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/35 hover:border-emerald-500 transition-colors flex flex-col justify-between"
                    >
                      {cardBody}
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          {isActiveChapterClosed && nextChapter && (
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => handleSelectChapter(activeChIndex + 1)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-extrabold bg-sky-600 hover:bg-sky-500 text-white transition-colors"
              >
                <span>Следующая подглава: {nextChapter.title}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {allChaptersClosed && moduleGame && (
            <div
              className={`rounded-2xl p-5 border-2 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                justUnlockedGame
                  ? 'bg-gradient-to-r from-emerald-500/20 via-sky-500/15 to-amber-500/20 border-emerald-500 shadow-lg'
                  : 'bg-emerald-500/10 border-emerald-500/40'
              }`}
            >
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 text-sm font-extrabold text-emerald-700 dark:text-emerald-300">
                  <Gamepad2 className="w-5 h-5" />
                  <span>Модуль прочитан — игра открыта</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {moduleGame.title} — {moduleGame.subtitle}
                </p>
              </div>
              <Link
                to={`/quiz/${mod.id}`}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-extrabold bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shrink-0 transition-colors"
              >
                <Gamepad2 className="w-4 h-4" />
                <span>{gameResult?.completed ? 'Переиграть' : 'Запустить игру'}</span>
              </Link>
            </div>
          )}
        </section>
      )}

      {/* Нижняя навигация по модулям */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex items-center justify-between gap-2">
        {prevMod ? (
          <Link
            to={`/course/${prevMod.id}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Модуль {prevMod.id}</span>
          </Link>
        ) : (
          <span className="px-3.5 py-2 text-xs text-slate-400">Начало курса</span>
        )}

        <Link
          to="/course"
          className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          Учебник
        </Link>

        {nextMod ? (
          isModuleUnlocked(nextMod.id, state) ? (
            <Link
              to={`/course/${nextMod.id}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <span>Модуль {nextMod.id}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          ) : (
            <span
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-800/40 text-slate-400 cursor-not-allowed"
              title="Откроется после изучения текущего модуля"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Модуль {nextMod.id}</span>
            </span>
          )
        ) : (
          <span className="px-3.5 py-2 text-xs text-slate-400">Финал курса</span>
        )}
      </div>

      {/* Просмотр схемы в полном размере */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex flex-col p-4 md:p-6"
          onClick={() => setLightbox(null)}
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.alt}
        >
          <div
            className="flex flex-wrap items-center justify-between gap-3 pb-3 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-sm font-bold truncate max-w-2xl">{lightbox.alt}</div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white"
                aria-label="Уменьшить"
                title="Уменьшить (-)"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(1)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white"
                title="Сбросить масштаб (0)"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white"
                aria-label="Увеличить"
                title="Увеличить (+)"
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setLightbox(null)}
                className="p-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white ml-2"
                aria-label="Закрыть просмотр"
                title="Закрыть (Esc)"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div
            className="flex-1 overflow-auto rounded-2xl bg-white p-4 md:p-6 border border-slate-200 flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={lightbox.src}
              alt={lightbox.alt}
              style={{
                width: zoom === 1 ? 'auto' : `${Math.round(zoom * 100)}%`,
                maxWidth: zoom === 1 ? '100%' : 'none',
                maxHeight: zoom === 1 ? '100%' : 'none',
              }}
              className="object-contain transition-all duration-150 m-auto"
            />
          </div>
        </div>
      )}
    </div>
  );
};
