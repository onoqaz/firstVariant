import React, { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  AlertCircle,
  BookOpen,
  Brain,
  CheckCircle2,
  Eye,
  HelpCircle,
  Image as ImageIcon,
  Lightbulb,
  Maximize2,
  Ruler,
  Scale,
  ShieldAlert,
  Sliders,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import type { QuestionRating } from '../../store/useProgressStore';
import type { QuizFormatTag, QuizItem } from '../../types/course';
import { InlineModuleLab } from '../course/InlineModuleLab';

const FORMAT_META: Record<
  QuizFormatTag,
  { label: string; badgeClass: string; Icon: React.FC<{ className?: string }> }
> = {
  'error-hunt': {
    label: 'Ошибка стажёра',
    badgeClass: 'bg-rose-500/15 text-rose-600 dark:text-rose-400',
    Icon: ShieldAlert,
  },
  contrast: {
    label: 'Контраст A vs B',
    badgeClass: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400',
    Icon: Scale,
  },
  case: {
    label: 'Практическая задача',
    badgeClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
    Icon: Wrench,
  },
  theory: {
    label: 'Теория с логикой',
    badgeClass: 'bg-sky-500/15 text-sky-600 dark:text-sky-400',
    Icon: BookOpen,
  },
};

const DEFAULT_RATING_LABELS: Record<QuestionRating, string> = {
  known: 'Знал чётко',
  unsure: 'Сомневался',
  wrong: 'Ошибся',
};

interface SmartQuizCardProps {
  moduleId: string;
  item: QuizItem;
  showAnswer: boolean;
  onRevealAnswer: () => void;
  onRate: (rating: QuestionRating) => void;
  selectedInSession?: QuestionRating;
  savedBefore?: QuestionRating;
  knowButtonLabel?: string;
  unsureButtonLabel?: string;
  wrongButtonLabel?: string;
  ratingPromptText?: string;
  headerExtra?: React.ReactNode;
}

export const SmartQuizCard: React.FC<SmartQuizCardProps> = ({
  moduleId,
  item,
  showAnswer,
  onRevealAnswer,
  onRate,
  selectedInSession,
  savedBefore,
  knowButtonLabel = 'Знал чётко',
  unsureButtonLabel = 'Сомневался',
  wrongButtonLabel = 'Ошибся',
  ratingPromptText = 'Оцените свой ответ (сохранится и откроет следующий вопрос):',
  headerExtra,
}) => {
  const [showHint, setShowHint] = useState(false);
  const [showDiagramHint, setShowDiagramHint] = useState(false);
  const [showLab, setShowLab] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);

  useEffect(() => {
    setShowHint(false);
    setShowDiagramHint(false);
    setShowLab(false);
    setZoomOpen(false);
  }, [item.id]);

  useEffect(() => {
    if (!zoomOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [zoomOpen]);

  const fmt = FORMAT_META[item.formatTag] || FORMAT_META.theory;
  const FormatIcon = fmt.Icon;

  return (
    <div className="space-y-5">
      {/* Верхние бейджи */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-1 rounded-lg text-xs font-extrabold bg-slate-100 dark:bg-slate-800">
            Вопрос #{item.number}
          </span>

          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold ${fmt.badgeClass}`}
          >
            <FormatIcon className="w-3.5 h-3.5" />
            {fmt.label}
          </span>

          {item.hasRichAnchors && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <Sparkles className="w-3.5 h-3.5" />
              4 якоря памяти
            </span>
          )}

          {headerExtra}
        </div>

        {(selectedInSession || savedBefore) && (
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Статус:{' '}
            <strong className="text-slate-800 dark:text-slate-200">
              {DEFAULT_RATING_LABELS[selectedInSession || savedBefore!]}
            </strong>
          </span>
        )}
      </div>

      {/* Текст вопроса */}
      <div className="course-markdown text-base md:text-lg font-semibold leading-relaxed">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{item.question}</ReactMarkdown>
      </div>

      {/* Инструменты активного вспоминания ДО ответа */}
      {!showAnswer ? (
        <div className="space-y-4 pt-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onRevealAnswer}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold bg-sky-600 hover:bg-sky-500 text-white shadow-sm transition-colors"
            >
              <Eye className="w-4 h-4" />
              Показать ответ и якоря памяти
            </button>

            {item.hint && (
              <button
                type="button"
                onClick={() => setShowHint((v) => !v)}
                className={`inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl text-xs font-bold border transition-colors ${
                  showHint
                    ? 'bg-amber-500/20 border-amber-500 text-amber-700 dark:text-amber-300'
                    : 'bg-amber-500/10 hover:bg-amber-500/20 border-amber-500/30 text-amber-700 dark:text-amber-300'
                }`}
              >
                <Lightbulb className="w-4 h-4" />
                {showHint ? 'Скрыть подсказку' : 'Подсказка (1 шаг)'}
              </button>
            )}

            {item.image && (
              <button
                type="button"
                onClick={() => setShowDiagramHint((v) => !v)}
                className={`inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl text-xs font-bold border transition-colors ${
                  showDiagramHint
                    ? 'bg-indigo-500/20 border-indigo-500 text-indigo-700 dark:text-indigo-300'
                    : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                <ImageIcon className="w-4 h-4" />
                {showDiagramHint ? 'Скрыть схему' : 'Схема-подсказка'}
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowLab((v) => !v)}
              className={`inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl text-xs font-bold border transition-colors ${
                showLab
                  ? 'bg-emerald-500/20 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                  : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              <Sliders className="w-4 h-4" />
              {showLab ? 'Скрыть инфографику' : 'Живая инфографика'}
            </button>
          </div>

          {showHint && item.hint && (
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/35 text-sm text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
              <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400 mb-0.5">
                  Наводка без спойлера
                </div>
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{item.hint}</ReactMarkdown>
              </div>
            </div>
          )}

          {showDiagramHint && item.image && (
            <div className="p-3.5 rounded-xl bg-indigo-500/5 border border-indigo-500/30 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5" />
                  Визуальная опора: {item.image.alt}
                </span>
                <button
                  type="button"
                  onClick={() => setZoomOpen(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 font-bold text-[11px]"
                >
                  <Maximize2 className="w-3 h-3" />
                  Увеличить
                </button>
              </div>
              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                className="block w-full bg-white rounded-xl p-2 border border-slate-200 hover:border-indigo-400 transition-colors"
                title="Нажмите, чтобы увеличить схему"
              >
                <img
                  src={item.image.src}
                  alt={item.image.alt}
                  className="w-full max-h-72 object-contain mx-auto"
                />
              </button>
            </div>
          )}

          {showLab && (
            <div className="pt-1">
              <InlineModuleLab moduleId={moduleId} />
            </div>
          )}
        </div>
      ) : (
        /* Блок открытого ответа и якорей */
        <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
          {/* 1. Вердикт */}
          <div className="p-4 md:p-5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
            <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-sky-600 dark:text-sky-400 mb-2">
              <CheckCircle2 className="w-4 h-4" />
              Вердикт и логика
            </div>
            <div className="course-markdown text-sm md:text-base">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{item.answer}</ReactMarkdown>
            </div>
          </div>

          {/* 2. Структурированные якоря памяти (если есть) */}
          {item.hasRichAnchors ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {item.norms && (
                <div className="p-4 rounded-xl bg-sky-500/10 border border-sky-500/30 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                    <Ruler className="w-3.5 h-3.5" />
                    Цифра-эталон
                  </div>
                  <div className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 course-markdown">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{item.norms}</ReactMarkdown>
                  </div>
                </div>
              )}

              {item.mnemonic && (
                <div className="p-4 rounded-xl bg-violet-500/10 border border-violet-500/30 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-violet-600 dark:text-violet-400">
                    <Brain className="w-3.5 h-3.5" />
                    Якорь памяти (на 3 сек)
                  </div>
                  <div className="text-xs sm:text-sm font-bold italic text-violet-900 dark:text-violet-200 course-markdown">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{item.mnemonic}</ReactMarkdown>
                  </div>
                </div>
              )}

              {item.trap && (
                <div
                  className={`p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 space-y-1.5 ${
                    !item.norms || !item.mnemonic ? 'md:col-span-2' : 'md:col-span-2'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    Ловушка новичка
                  </div>
                  <div className="text-xs sm:text-sm text-slate-800 dark:text-slate-100 course-markdown">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{item.trap}</ReactMarkdown>
                  </div>
                </div>
              )}

              {item.contrast && (
                <div className="md:col-span-2 p-4 rounded-xl bg-indigo-500/10 border border-indigo-500/30 space-y-2.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                    <Scale className="w-3.5 h-3.5" />
                    Контрастная развилка A vs B
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-stretch">
                    <div className="p-3 rounded-lg bg-white/80 dark:bg-slate-900/80 border border-indigo-500/25 text-xs sm:text-sm course-markdown">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {item.contrast.left}
                      </ReactMarkdown>
                    </div>
                    <div className="p-3 rounded-lg bg-white/80 dark:bg-slate-900/80 border border-indigo-500/25 text-xs sm:text-sm course-markdown">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {item.contrast.right}
                      </ReactMarkdown>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Фоллбек для вопросов без ручных 4 якорей: авто-чипсы цифр и кодов */
            item.extractedNorms.length > 0 && (
              <div className="p-3.5 rounded-xl bg-sky-500/10 border border-sky-500/30 space-y-2">
                <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                  <Ruler className="w-3.5 h-3.5" />
                  Ключевые цифры и ориентиры
                </div>
                <div className="flex flex-wrap gap-2">
                  {item.extractedNorms.map((norm) => (
                    <span
                      key={norm}
                      className="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-white dark:bg-slate-900 border border-sky-500/30 text-sky-700 dark:text-sky-300"
                    >
                      {norm}
                    </span>
                  ))}
                </div>
              </div>
            )
          )}

          {/* 3. Визуальный якорь (SVG из модуля + живая инфографика) */}
          <div className="p-3.5 rounded-xl bg-slate-100/80 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-sky-500" />
                {item.image
                  ? `Схема-якорь: ${item.image.alt}`
                  : `Интерактивная инфографика модуля ${moduleId}`}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {item.image && (
                  <button
                    type="button"
                    onClick={() => setZoomOpen(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-sky-500"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    На весь экран
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowLab((v) => !v)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                    showLab
                      ? 'bg-emerald-600 text-white border-emerald-500'
                      : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25'
                  }`}
                >
                  <Sliders className="w-3.5 h-3.5" />
                  {showLab ? 'Скрыть инфографику' : 'Покрутить на инфографике'}
                </button>
              </div>
            </div>

            {item.image && (
              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                className="block w-full bg-white rounded-xl p-2 border border-slate-200 hover:border-sky-400 transition-colors"
                title="Нажмите для увеличения"
              >
                <img
                  src={item.image.src}
                  alt={item.image.alt}
                  className="w-full max-h-60 object-contain mx-auto"
                />
              </button>
            )}

            {showLab && <InlineModuleLab moduleId={moduleId} />}
          </div>

          {/* 4. Самооценка */}
          <div className="pt-1">
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-2.5">
              {ratingPromptText}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => onRate('known')}
                className={`inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl text-sm font-bold border transition-colors ${
                  selectedInSession === 'known'
                    ? 'bg-emerald-600 text-white border-emerald-500'
                    : 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 border-emerald-500/40'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                {knowButtonLabel}
              </button>

              <button
                type="button"
                onClick={() => onRate('unsure')}
                className={`inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl text-sm font-bold border transition-colors ${
                  selectedInSession === 'unsure'
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 border-amber-500/40'
                }`}
              >
                <HelpCircle className="w-4 h-4" />
                {unsureButtonLabel}
              </button>

              <button
                type="button"
                onClick={() => onRate('wrong')}
                className={`inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl text-sm font-bold border transition-colors ${
                  selectedInSession === 'wrong'
                    ? 'bg-rose-600 text-white border-rose-500'
                    : 'bg-rose-500/15 hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 border-rose-500/40'
                }`}
              >
                <AlertCircle className="w-4 h-4" />
                {wrongButtonLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Полноэкранный лайтбокс для SVG-схемы */}
      {zoomOpen && item.image && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setZoomOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 text-slate-900">
              <span className="text-sm font-extrabold">{item.image.alt}</span>
              <button
                type="button"
                onClick={() => setZoomOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"
                aria-label="Закрыть"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 overflow-auto flex-1 flex items-center justify-center bg-white">
              <img
                src={item.image.src}
                alt={item.image.alt}
                className="max-w-full max-h-[75vh] object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
