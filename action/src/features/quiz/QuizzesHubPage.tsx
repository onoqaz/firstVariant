import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  CheckSquare,
  HelpCircle,
  Play,
  Sparkles,
} from 'lucide-react';
import { useProgress } from '../../store/useProgressStore';
import quizzesData from '../../data/quizzes.json';
import courseData from '../../data/courseData.json';
import type { CourseModule, ModuleQuiz } from '../../types/course';

const quizzes = quizzesData as ModuleQuiz[];
const modules = courseData as CourseModule[];

export const QuizzesHubPage: React.FC = () => {
  const { state } = useProgress();

  const moduleMap = useMemo(() => {
    const map = new Map<string, CourseModule>();
    for (const m of modules) {
      map.set(m.id, m);
    }
    return map;
  }, []);

  const summary = useMemo(() => {
    let total = 0;
    let known = 0;
    let unsure = 0;
    let wrong = 0;

    for (const quiz of quizzes) {
      for (const item of quiz.items) {
        total++;
        const rating = state.questionStats[item.id]?.rating;
        if (rating === 'known') known++;
        else if (rating === 'unsure') unsure++;
        else if (rating === 'wrong') wrong++;
      }
    }

    return { total, known, unsure, wrong, remaining: total - known - unsure - wrong };
  }, [state.questionStats]);

  const debtCount = summary.unsure + summary.wrong;

  return (
    <div className="space-y-6">
      {/* Общая сводка по тестам */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              <CheckSquare className="w-4 h-4" />
              Контроль знаний и практических задач
            </div>
            <h1 className="text-2xl font-extrabold mt-1">
              Тесты по всем {quizzes.length} модулям ({summary.total} вопросов)
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Используйте пошаговые подсказки, схемы и 4 якоря памяти (цифра-эталон, мнемоника, ловушка новичка и контраст A vs B). Промахи автоматически попадут в очередь повторения.
            </p>
          </div>

          {debtCount > 0 && (
            <Link
              to="/review"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors shrink-0"
            >
              <Sparkles className="w-4 h-4" />
              <span>Отработать долги ({debtCount})</span>
            </Link>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-5 border-t border-slate-200 dark:border-slate-800">
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
            <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              Знал чётко
            </div>
            <div className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">
              {summary.known}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30">
            <div className="text-xs font-semibold text-amber-700 dark:text-amber-400">
              Сомневался
            </div>
            <div className="text-xl font-extrabold text-amber-600 dark:text-amber-400 mt-0.5">
              {summary.unsure}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30">
            <div className="text-xs font-semibold text-rose-700 dark:text-rose-400">
              Ошибся
            </div>
            <div className="text-xl font-extrabold text-rose-600 dark:text-rose-400 mt-0.5">
              {summary.wrong}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Не пройдено
            </div>
            <div className="text-xl font-extrabold mt-0.5">
              {summary.remaining}
            </div>
          </div>
        </div>
      </div>

      {/* Сетка тестов по всем модулям */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {quizzes.map((quiz) => {
          const mod = moduleMap.get(quiz.moduleId);
          const total = quiz.items.length;
          const hasAnchors = quiz.items.some((item) => item.hasRichAnchors);
          let known = 0;
          let unsure = 0;
          let wrong = 0;
          let practicalCount = 0;

          for (const item of quiz.items) {
            if (item.isPractical) practicalCount++;
            const rating = state.questionStats[item.id]?.rating;
            if (rating === 'known') known++;
            else if (rating === 'unsure') unsure++;
            else if (rating === 'wrong') wrong++;
          }

          const knownPct = total > 0 ? (known / total) * 100 : 0;
          const unsurePct = total > 0 ? (unsure / total) * 100 : 0;
          const wrongPct = total > 0 ? (wrong / total) * 100 : 0;

          return (
            <div
              key={quiz.moduleId}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="px-2.5 py-1 rounded-lg text-xs font-extrabold bg-sky-500/15 text-sky-600 dark:text-sky-400">
                      Модуль {quiz.moduleId}
                    </span>
                    {hasAnchors && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                        <Sparkles className="w-3 h-3" />4 якоря
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {total} вопр. · {practicalCount} задач
                  </span>
                </div>

                <h2 className="mt-3 text-base font-extrabold leading-snug">
                  {mod ? mod.shortTitle : quiz.title}
                </h2>

                {/* Сегментированный прогресс-бар */}
                <div className="mt-4 h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden flex">
                  {knownPct > 0 && (
                    <div
                      className="h-full bg-emerald-500 transition-all duration-300"
                      style={{ width: `${knownPct}%` }}
                      title={`Знал чётко: ${known}`}
                    />
                  )}
                  {unsurePct > 0 && (
                    <div
                      className="h-full bg-amber-500 transition-all duration-300"
                      style={{ width: `${unsurePct}%` }}
                      title={`Сомневался: ${unsure}`}
                    />
                  )}
                  {wrongPct > 0 && (
                    <div
                      className="h-full bg-rose-500 transition-all duration-300"
                      style={{ width: `${wrongPct}%` }}
                      title={`Ошибся: ${wrong}`}
                    />
                  )}
                </div>

                {/* Счётчики */}
                <div className="mt-3 grid grid-cols-3 gap-2 text-xs font-bold">
                  <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{known}/{total}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                    <HelpCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{unsure}/{total}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{wrong}/{total}</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2">
                <Link
                  to={`/quiz/${quiz.moduleId}`}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white transition-colors"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Начать тест</span>
                </Link>
                <Link
                  to={`/course/${quiz.moduleId}`}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  title="Открыть теорию модуля"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
