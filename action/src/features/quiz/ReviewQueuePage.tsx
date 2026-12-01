import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Eye,
  Flame,
  HelpCircle,
  RefreshCw,
  Sparkles,
  Trophy,
  Wrench,
} from 'lucide-react';
import {
  useProgress,
  type QuestionProgress,
  type QuestionRating,
} from '../../store/useProgressStore';
import quizzesData from '../../data/quizzes.json';
import courseData from '../../data/courseData.json';
import type { CourseModule, ModuleQuiz, QuizItem } from '../../types/course';

const quizzes = quizzesData as ModuleQuiz[];
const modules = courseData as CourseModule[];

interface ReviewEntry {
  moduleId: string;
  moduleTitle: string;
  item: QuizItem;
  prevRating?: QuestionRating;
  updatedAt: number;
}

const moduleTitleMap = new Map<string, string>(
  modules.map((m) => [m.id, m.shortTitle])
);

function buildWeakQueue(
  questionStats: Record<string, QuestionProgress>
): ReviewEntry[] {
  const entries: ReviewEntry[] = [];

  for (const quiz of quizzes) {
    const moduleTitle = moduleTitleMap.get(quiz.moduleId) || quiz.title;
    for (const item of quiz.items) {
      const stat = questionStats[item.id];
      if (stat && (stat.rating === 'wrong' || stat.rating === 'unsure')) {
        entries.push({
          moduleId: quiz.moduleId,
          moduleTitle,
          item,
          prevRating: stat.rating,
          updatedAt: stat.updatedAt,
        });
      }
    }
  }

  entries.sort((a, b) => {
    if (a.prevRating !== b.prevRating) {
      return a.prevRating === 'wrong' ? -1 : 1;
    }
    return a.updatedAt - b.updatedAt;
  });

  return entries;
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildRandomWarmup(count = 10): ReviewEntry[] {
  const perModulePicked: ReviewEntry[] = [];
  const restPractical: ReviewEntry[] = [];

  for (const quiz of shuffleArray(quizzes)) {
    const moduleTitle = moduleTitleMap.get(quiz.moduleId) || quiz.title;
    const practicals = shuffleArray(
      quiz.items.filter((item) => item.isPractical)
    );
    if (practicals.length > 0) {
      perModulePicked.push({
        moduleId: quiz.moduleId,
        moduleTitle,
        item: practicals[0],
        updatedAt: 0,
      });
      for (let i = 1; i < practicals.length; i++) {
        restPractical.push({
          moduleId: quiz.moduleId,
          moduleTitle,
          item: practicals[i],
          updatedAt: 0,
        });
      }
    }
  }

  const combined = [
    ...shuffleArray(perModulePicked),
    ...shuffleArray(restPractical),
  ];
  return combined.slice(0, count);
}

export const ReviewQueuePage: React.FC = () => {
  const { state, rateQuestion } = useProgress();

  const liveWeakQueue = useMemo(
    () => buildWeakQueue(state.questionStats),
    [state.questionStats]
  );

  const [sessionQueue, setSessionQueue] = useState<ReviewEntry[]>(() =>
    buildWeakQueue(state.questionStats)
  );
  const [isWarmup, setIsWarmup] = useState<boolean>(false);
  const [queueIndex, setQueueIndex] = useState<number>(0);
  const [showAnswer, setShowAnswer] = useState<boolean>(false);
  const [resolvedKnownCount, setResolvedKnownCount] = useState<number>(0);

  const liveWrongCount = useMemo(
    () => liveWeakQueue.filter((e) => e.prevRating === 'wrong').length,
    [liveWeakQueue]
  );
  const liveUnsureCount = liveWeakQueue.length - liveWrongCount;

  const startDebtReview = () => {
    setIsWarmup(false);
    setSessionQueue(liveWeakQueue);
    setQueueIndex(0);
    setShowAnswer(false);
    setResolvedKnownCount(0);
  };

  const startWarmup = () => {
    setIsWarmup(true);
    setSessionQueue(buildRandomWarmup(10));
    setQueueIndex(0);
    setShowAnswer(false);
    setResolvedKnownCount(0);
  };

  const currentEntry = sessionQueue[queueIndex];
  const isPassDone = sessionQueue.length > 0 && queueIndex >= sessionQueue.length;

  const handleRate = (rating: QuestionRating) => {
    if (!currentEntry) return;
    rateQuestion(currentEntry.item.id, rating);
    if (rating === 'known') {
      setResolvedKnownCount((c) => c + 1);
    }
    setShowAnswer(false);
    setQueueIndex((i) => i + 1);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Шапка */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              <Sparkles className="w-4 h-4" />
              Умное повторение слабых мест
            </div>
            <h1 className="text-2xl font-extrabold mt-1">
              {isWarmup
                ? 'Разминка: 10 практических задач'
                : 'Очередь разбора долгов'}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Сначала идут вопросы с отметкой «Ошибся», затем «Сомневался» (от более старых к новым).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-500/15 text-rose-600 dark:text-rose-400">
              Ошибок: {liveWrongCount}
            </span>
            <span className="px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400">
              Сомнений: {liveUnsureCount}
            </span>
          </div>
        </div>
      </div>

      {/* Если очередь пуста или сессия завершена */}
      {sessionQueue.length === 0 || isPassDone ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 md:p-10 text-center space-y-5">
          {liveWeakQueue.length === 0 ? (
            <>
              <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
                <Trophy className="w-9 h-9" />
              </div>
              <div className="space-y-2 max-w-lg mx-auto">
                <h2 className="text-2xl font-extrabold">
                  {isWarmup
                    ? 'Разминка завершена, долгов нет!'
                    : 'Поздравляем! Долгов нет'}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {isWarmup
                    ? `Отличная тренировка! Уверенно закрыто в разминке: ${resolvedKnownCount} из ${sessionQueue.length}.`
                    : 'У вас нет вопросов со статусом «Ошибся» или «Сомневался». Поддерживайте форму на случайных практических задачах из разных модулей!'}
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={startWarmup}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors"
                >
                  <Flame className="w-4 h-4" />
                  Пройти случайную разминку (10 практических задач)
                </button>
                <Link
                  to="/quizzes"
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-bold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Все 25 тестов
                </Link>
              </div>
            </>
          ) : (
            <>
              <div className="w-14 h-14 mx-auto rounded-2xl bg-sky-500/15 text-sky-500 flex items-center justify-center">
                <RefreshCw className="w-7 h-7" />
              </div>
              <div className="space-y-2 max-w-lg mx-auto">
                <h2 className="text-2xl font-extrabold">Круг повторения завершён</h2>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Переведено в «Знал чётко»: {resolvedKnownCount}. В очереди ещё остаётся {liveWeakQueue.length} вопросов для закрепления.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={startDebtReview}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold bg-sky-600 hover:bg-sky-500 text-white transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />
                  Разобрать оставшиеся ({liveWeakQueue.length})
                </button>
                <button
                  type="button"
                  onClick={startWarmup}
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-bold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Flame className="w-4 h-4 text-amber-500" />
                  Случайная разминка (10 задач)
                </button>
              </div>
            </>
          )}
        </div>
      ) : (
        currentEntry && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 md:p-8 space-y-6">
            {/* Прогресс и бейджи */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg text-xs font-extrabold bg-sky-500/15 text-sky-600 dark:text-sky-400">
                    Модуль {currentEntry.moduleId}
                  </span>
                  {currentEntry.prevRating === 'wrong' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-500/15 text-rose-600 dark:text-rose-400">
                      <AlertCircle className="w-3.5 h-3.5" />
                      Была ошибка
                    </span>
                  )}
                  {currentEntry.prevRating === 'unsure' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400">
                      <HelpCircle className="w-3.5 h-3.5" />
                      Были сомнения
                    </span>
                  )}
                  {currentEntry.item.isPractical && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                      <Wrench className="w-3.5 h-3.5" />
                      Практическая задача
                    </span>
                  )}
                </div>

                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  Карточка {queueIndex + 1} из {sessionQueue.length}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>
                  {currentEntry.moduleTitle} · Вопрос #{currentEntry.item.number}
                </span>
                <Link
                  to={`/course/${currentEntry.moduleId}`}
                  className="inline-flex items-center gap-1 font-bold text-sky-600 dark:text-sky-400 hover:underline shrink-0"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Теория модуля
                </Link>
              </div>

              <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-emerald-500 transition-all duration-300"
                  style={{
                    width: `${Math.round(
                      ((queueIndex + 1) / sessionQueue.length) * 100
                    )}%`,
                  }}
                />
              </div>
            </div>

            {/* Вопрос */}
            <div className="course-markdown text-base md:text-lg font-semibold leading-relaxed">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {currentEntry.item.question}
              </ReactMarkdown>
            </div>

            {/* Ответ и самооценка */}
            {!showAnswer ? (
              <button
                type="button"
                onClick={() => setShowAnswer(true)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-sm font-bold bg-sky-600 hover:bg-sky-500 text-white transition-colors"
              >
                <Eye className="w-4 h-4" />
                Показать ответ и разбор логики
              </button>
            ) : (
              <div className="space-y-5 pt-4 border-t border-slate-200 dark:border-slate-800">
                <div className="p-4 md:p-5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-sky-600 dark:text-sky-400 mb-2">
                    Эталонный ответ
                  </div>
                  <div className="course-markdown text-sm md:text-base">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {currentEntry.item.answer}
                    </ReactMarkdown>
                  </div>
                </div>

                <div>
                  <div className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-2.5">
                    Как ответили сейчас?
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <button
                      type="button"
                      onClick={() => handleRate('known')}
                      className="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl text-sm font-bold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40 transition-colors"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Знал чётко (закрыть)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRate('unsure')}
                      className="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl text-sm font-bold bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 border border-amber-500/40 transition-colors"
                    >
                      <HelpCircle className="w-4 h-4" />
                      Сомневался (повторить)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRate('wrong')}
                      className="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl text-sm font-bold bg-rose-500/15 hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 border border-rose-500/40 transition-colors"
                    >
                      <AlertCircle className="w-4 h-4" />
                      Ошибся (повторить)
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )
      )}
    </div>
  );
};
