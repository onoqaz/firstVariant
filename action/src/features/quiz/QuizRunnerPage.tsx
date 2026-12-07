import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Flame,
  MousePointerClick,
  RotateCcw,
  Sparkles,
  Wrench,
  Zap,
} from 'lucide-react';
import { useProgress, type QuestionRating } from '../../store/useProgressStore';
import { VisualQuizChallenges, VISUAL_CHALLENGES } from './VisualQuizChallenges';
import { SmartQuizCard } from './SmartQuizCard';
import quizzesData from '../../data/quizzes.json';
import courseData from '../../data/courseData.json';
import type { CourseModule, ModuleQuiz } from '../../types/course';

const quizzes = quizzesData as ModuleQuiz[];
const modules = courseData as CourseModule[];

type QuizMode = 'all' | 'practical' | 'weak' | 'visual';

export const QuizRunnerPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { state, rateQuestion } = useProgress();

  const [mode, setMode] = useState<QuizMode>('all');
  const [weakIdsSnapshot, setWeakIdsSnapshot] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [showAnswer, setShowAnswer] = useState<boolean>(false);
  const [isFinished, setIsFinished] = useState<boolean>(false);
  const [sessionRatings, setSessionRatings] = useState<
    Record<string, QuestionRating>
  >({});

  const quiz = useMemo(
    () => quizzes.find((q) => q.moduleId === id),
    [id]
  );
  const mod = useMemo(
    () => modules.find((m) => m.id === id),
    [id]
  );

  const practicalItems = useMemo(
    () => (quiz ? quiz.items.filter((item) => item.isPractical) : []),
    [quiz]
  );

  const liveWeakItems = useMemo(() => {
    if (!quiz) return [];
    return quiz.items.filter((item) => {
      const r = state.questionStats[item.id]?.rating;
      return r === 'wrong' || r === 'unsure';
    });
  }, [quiz, state.questionStats]);

  const matchingVisualCount = useMemo(() => {
    if (!quiz) return 0;
    return VISUAL_CHALLENGES.filter((c) => c.modules.includes(quiz.moduleId)).length;
  }, [quiz]);

  const activeItems = useMemo(() => {
    if (!quiz) return [];
    if (mode === 'practical') return practicalItems;
    if (mode === 'weak') {
      const idSet = new Set(weakIdsSnapshot);
      return quiz.items.filter((item) => idSet.has(item.id));
    }
    return quiz.items;
  }, [quiz, mode, practicalItems, weakIdsSnapshot]);

  useEffect(() => {
    setMode('all');
    setWeakIdsSnapshot([]);
    setCurrentIndex(0);
    setShowAnswer(false);
    setIsFinished(false);
    setSessionRatings({});
  }, [id]);

  const handleModeChange = (nextMode: QuizMode) => {
    if (nextMode === 'weak') {
      const ids = liveWeakItems.map((item) => item.id);
      setWeakIdsSnapshot(ids);
    }
    setMode(nextMode);
    setCurrentIndex(0);
    setShowAnswer(false);
    setIsFinished(false);
    setSessionRatings({});
  };

  const handleRestart = () => {
    if (mode === 'weak') {
      setWeakIdsSnapshot(liveWeakItems.map((item) => item.id));
    }
    setCurrentIndex(0);
    setShowAnswer(false);
    setIsFinished(false);
    setSessionRatings({});
  };

  if (!quiz) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center space-y-4">
        <h1 className="text-2xl font-extrabold">Тест не найден</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Тест для модуля «{id}» отсутствует в базе.
        </p>
        <Link
          to="/quizzes"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm bg-sky-600 text-white hover:bg-sky-500"
        >
          <ArrowLeft className="w-4 h-4" />
          К списку тестов
        </Link>
      </div>
    );
  }

  const currentItem = activeItems[currentIndex];
  const totalCount = activeItems.length;
  const progressPct =
    totalCount > 0
      ? Math.round(
          ((isFinished ? totalCount : currentIndex + 1) / totalCount) * 100
        )
      : 0;

  const sessionStats = useMemo(() => {
    let known = 0;
    let unsure = 0;
    let wrong = 0;
    for (const item of activeItems) {
      const r = sessionRatings[item.id];
      if (r === 'known') known++;
      else if (r === 'unsure') unsure++;
      else if (r === 'wrong') wrong++;
    }
    return { known, unsure, wrong };
  }, [activeItems, sessionRatings]);

  const handleRate = (rating: QuestionRating) => {
    if (!currentItem) return;
    rateQuestion(currentItem.id, rating);
    setSessionRatings((prev) => ({ ...prev, [currentItem.id]: rating }));
    setShowAnswer(false);

    if (currentIndex + 1 < totalCount) {
      setCurrentIndex((i) => i + 1);
    } else {
      setIsFinished(true);
    }
  };

  const selectedInSession = currentItem
    ? sessionRatings[currentItem.id]
    : undefined;
  const savedBefore = currentItem
    ? state.questionStats[currentItem.id]?.rating
    : undefined;

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Верхняя панель */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-bold">
            <Link
              to="/quizzes"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Все тесты
            </Link>
            <span className="px-2.5 py-1.5 rounded-lg bg-sky-500/15 text-sky-600 dark:text-sky-400">
              Модуль {quiz.moduleId}
            </span>
          </div>

          <Link
            to={`/course/${quiz.moduleId}`}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-600 dark:text-sky-400 hover:underline"
          >
            <BookOpen className="w-3.5 h-3.5" />
            Открыть учебник модуля
          </Link>
        </div>

        <div>
          <h1 className="text-xl md:text-2xl font-extrabold">
            {mod ? mod.shortTitle : quiz.title}
          </h1>
        </div>

        {/* Переключатель режима */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleModeChange('all')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
                mode === 'all'
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              Все {quiz.items.length} вопросов
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('practical')}
              disabled={practicalItems.length === 0}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                mode === 'practical'
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              Практические ({practicalItems.length})
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('weak')}
              disabled={liveWeakItems.length === 0}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                mode === 'weak'
                  ? 'bg-rose-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              Слабые ({liveWeakItems.length})
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('visual')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
                mode === 'visual'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <MousePointerClick className="w-3.5 h-3.5" />
              Ткни в дефект ({VISUAL_CHALLENGES.length} SVG
              {matchingVisualCount > 0 ? ` · ${matchingVisualCount} по теме` : ''})
            </button>
          </div>

          {mode !== 'visual' && !isFinished && totalCount > 0 && (
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Вопрос {currentIndex + 1} из {totalCount}
            </div>
          )}
        </div>

        {/* Прогресс-бар */}
        {mode !== 'visual' && totalCount > 0 && (
          <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-sky-500 to-emerald-500 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        )}
      </div>

      {/* Тело вопроса или итог */}
      {mode === 'visual' ? (
        <VisualQuizChallenges moduleId={quiz.moduleId} />
      ) : totalCount === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center space-y-3">
          <div className="text-lg font-bold">
            {mode === 'weak'
              ? 'В этом модуле пока нет промахов или сомнений!'
              : 'В этом режиме нет вопросов'}
          </div>
          <button
            type="button"
            onClick={() => handleModeChange('all')}
            className="px-4 py-2 rounded-xl text-sm font-bold bg-sky-600 text-white hover:bg-sky-500"
          >
            Переключиться на все вопросы
          </button>
        </div>
      ) : isFinished ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 md:p-8 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-extrabold">Тест завершён!</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Пройдено вопросов в этой сессии: {totalCount}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-center">
              <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                Знал чётко
              </div>
              <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
                {sessionStats.known}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-center">
              <div className="text-xs font-bold text-amber-600 dark:text-amber-400">
                Сомневался
              </div>
              <div className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-1">
                {sessionStats.unsure}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-center">
              <div className="text-xs font-bold text-rose-600 dark:text-rose-400">
                Ошибся
              </div>
              <div className="text-2xl font-extrabold text-rose-600 dark:text-rose-400 mt-1">
                {sessionStats.wrong}
              </div>
            </div>
          </div>

          {liveWeakItems.length > 0 && (
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="text-sm">
                <span className="font-bold">Есть вопросы для закрепления:</span>{' '}
                {liveWeakItems.length} шт. в этом модуле ещё не доведены до уверенного уровня.
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleModeChange('weak')}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white"
                >
                  <Flame className="w-4 h-4" />
                  Добить промахи ({liveWeakItems.length})
                </button>
                <Link
                  to="/review"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950"
                >
                  <Sparkles className="w-4 h-4" />
                  Общая очередь долгов
                </Link>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-sky-600 hover:bg-sky-500 text-white"
            >
              <RotateCcw className="w-4 h-4" />
              Пройти заново
            </button>
            <Link
              to={`/course/${quiz.moduleId}`}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <BookOpen className="w-4 h-4" />
              Читать модуль {quiz.moduleId}
            </Link>
            <Link
              to="/quizzes"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              К списку тестов
            </Link>
          </div>
        </div>
      ) : (
        currentItem && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 md:p-8 space-y-6">
            <SmartQuizCard
              moduleId={quiz.moduleId}
              item={currentItem}
              showAnswer={showAnswer}
              onRevealAnswer={() => setShowAnswer(true)}
              onRate={handleRate}
              selectedInSession={selectedInSession}
              savedBefore={savedBefore}
            />

            {/* Навигация */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => {
                  setCurrentIndex((i) => Math.max(0, i - 1));
                  setShowAnswer(false);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Предыдущий
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowAnswer(false);
                  if (currentIndex + 1 < totalCount) {
                    setCurrentIndex((i) => i + 1);
                  } else {
                    setIsFinished(true);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {currentIndex + 1 < totalCount ? 'Пропустить' : 'Завершить'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )
      )}
    </div>
  );
};
