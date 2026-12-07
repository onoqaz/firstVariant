import React, { useEffect, useId, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import mermaid from 'mermaid';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CheckSquare,
  Clock,
  Image as ImageIcon,
  Maximize2,
  Minus,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import { useProgress } from '../../store/useProgressStore';
import { InlineModuleLab } from './InlineModuleLab';
import courseData from '../../data/courseData.json';
import quizzesData from '../../data/quizzes.json';
import type { CourseModule, ModuleQuiz } from '../../types/course';

const modules = courseData as CourseModule[];
const quizzes = quizzesData as ModuleQuiz[];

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
  const { state, toggleModuleComplete } = useProgress();
  const [lightbox, setLightbox] = useState<LightboxImage | null>(null);
  const [zoom, setZoom] = useState<number>(1);

  const currentIndex = useMemo(
    () => modules.findIndex((m) => m.id === id),
    [id]
  );

  const mod = currentIndex >= 0 ? modules[currentIndex] : undefined;
  const prevMod = currentIndex > 0 ? modules[currentIndex - 1] : undefined;
  const nextMod =
    currentIndex >= 0 && currentIndex < modules.length - 1
      ? modules[currentIndex + 1]
      : undefined;

  const moduleQuiz = useMemo(
    () => (mod ? quizzes.find((q) => q.moduleId === mod.id) : undefined),
    [mod]
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setLightbox(null);
    setZoom(1);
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

  const markdownComponents: Components = useMemo(
    () => ({
      pre: ({ node, children, ...props }) => {
        const firstChild = node?.children?.[0];
        if (
          firstChild &&
          firstChild.type === 'element' &&
          firstChild.tagName === 'code'
        ) {
          const cls = firstChild.properties?.className;
          const classes = Array.isArray(cls)
            ? cls.map(String)
            : cls != null
              ? String(cls).split(/\s+/)
              : [];
          if (classes.includes('language-mermaid')) {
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
        return (
          <code className={className} {...props}>
            {children}
          </code>
        );
      },
      img: ({ src, alt }) => {
        const imgSrc = src || '';
        const imgAlt = alt || 'Иллюстрация к модулю';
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
    }),
    [state.theme]
  );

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
          Вернуться к списку модулей
        </Link>
      </div>
    );
  }

  const isCompleted = state.completedModules.includes(mod.id);
  const questionCount = moduleQuiz?.items.length ?? 20;

  const renderActionBar = () => (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => toggleModuleComplete(mod.id)}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-colors ${
            isCompleted
              ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
              : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>
            {isCompleted
              ? 'Изучено ✓'
              : 'Отметить модуль изученным (+50 XP)'}
          </span>
        </button>

        <Link
          to={`/quiz/${mod.id}`}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-sky-600 hover:bg-sky-500 text-white transition-colors"
        >
          <CheckSquare className="w-4 h-4" />
          <span>Пройти тест ({questionCount} вопросов)</span>
        </Link>
      </div>

      <div className="flex items-center justify-between lg:justify-end gap-2">
        {prevMod ? (
          <Link
            to={`/course/${prevMod.id}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>М{prevMod.id}</span>
          </Link>
        ) : (
          <span className="px-3.5 py-2 text-xs text-slate-400">Начало курса</span>
        )}

        <Link
          to="/course"
          className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          Все модули
        </Link>

        {nextMod ? (
          <Link
            to={`/course/${nextMod.id}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <span>М{nextMod.id}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        ) : (
          <span className="px-3.5 py-2 text-xs text-slate-400">Финал курса</span>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Шапка модуля */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6">
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <span className="px-2.5 py-1 rounded-lg bg-sky-500/15 text-sky-600 dark:text-sky-400">
            Модуль {mod.id}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
            Уровень {mod.level}: {mod.level === 1 ? 'Ядро' : mod.level === 2 ? 'Специализация' : 'Профи-диагност'}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
            {mod.track}
          </span>
          <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 ml-auto">
            <Clock className="w-3.5 h-3.5" />
            ~{mod.readingMinutes} мин чтения
          </span>
          <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
            <ImageIcon className="w-3.5 h-3.5" />
            {mod.images.length} схем
          </span>
        </div>

        <div className="mt-3 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <BookOpen className="w-3.5 h-3.5" />
          <span>{mod.fullTitle}</span>
        </div>
      </div>

      {/* Верхняя панель действий */}
      {renderActionBar()}

      {/* Интерактивная микро-лаборатория прямо внутри урока */}
      <InlineModuleLab moduleId={mod.id} />

      {/* Контент учебника */}
      <article className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-8 shadow-sm">
        <div className="course-markdown">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            rehypePlugins={[rehypeRaw]}
            components={markdownComponents}
          >
            {mod.content}
          </ReactMarkdown>
        </div>
      </article>

      {/* Нижняя панель действий */}
      {renderActionBar()}

      {/* Lightbox */}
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
            <div className="text-sm font-bold truncate max-w-2xl">
              {lightbox.alt}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))
                }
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
                onClick={() =>
                  setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))
                }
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
