import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Flag,
  Lock,
  Play,
} from 'lucide-react';
import { useProgress, type ProgressState } from '../../../store/useProgressStore';
import { gameSfx } from '../gameSfx';
import { calculateStars, PASS_MAX_MISTAKES, shuffleArray } from '../gameUtils';
import { FuelTrimsPage } from '../../fuelTrims/FuelTrimsPage';
import { HuntGamesPage } from '../../hunt/HuntGamesPage';
import { Car3DRepairPage } from '../../car3d/Car3DRepairPage';
import { GarageSimPage } from '../../garageSim/GarageSimPage';
import { XRaySchematicsPage } from '../../xray/XRaySchematicsPage';
import { MistakesLabPage } from '../../mistakes/MistakesLabPage';
import { WorkbenchPage } from '../../workbench/WorkbenchPage';
import { OscilloscopePage } from '../../scope/OscilloscopePage';
import type { SimulatorMissionConfig } from '../types';

interface Props {
  config: SimulatorMissionConfig;
  onComplete: (stars: 1 | 2 | 3, mistakes: number) => void;
}

function getPracticeStatus(
  config: SimulatorMissionConfig,
  state: ProgressState
): { done: boolean; label: string; detail: string } {
  switch (config.simulator) {
    case 'fuel-trims': {
      const done = state.completedMissions.includes('fuel-trim-exam');
      return {
        done,
        label: done ? 'Экзамен STFT/LTFT пройден' : 'Нужен экзамен STFT/LTFT',
        detail: 'Решите минимум 1 скрытый сценарий в режиме «Экзамен» на тренажёре выше.',
      };
    }
    case 'hunt-can': {
      const done = state.completedMissions.some((id) => id.startsWith('hunt-can-'));
      return {
        done,
        label: done ? 'Неисправность CAN локализована' : 'Нужна локализация CAN',
        detail: 'Локализуйте минимум 1 неисправность CAN-шины на тренажёре выше.',
      };
    }
    case 'car-3d': {
      const done = state.completedMissions.includes('car3d-m2-fuel-fuse');
      return {
        done,
        label: done ? '3D-кейс «Бензонасос» пройден' : 'Нужен ремонт в 3D',
        detail: 'Найдите и устраните обрыв бензонасоса в 3D-миссии «Кейс 2».',
      };
    }
    case 'garage-sim': {
      const done = Object.values(state.solvedCases).some((c) => c.solved);
      return {
        done,
        label: done ? 'Слепой кейс в боксе решён' : 'Нужен 1 решённый кейс',
        detail: 'Решите минимум 1 «слепой» кейс в Симуляторе бокса выше.',
      };
    }
    case 'xray': {
      const done = state.completedMissions.includes('xray-connector-mirror');
      return {
        done,
        label: done ? 'Зеркало разъёма пройдено' : 'Нужна практика X-Ray',
        detail: 'Решите задание в тренажёре «Зеркальный разворот разъёма» выше.',
      };
    }
    case 'mistakes': {
      const count = state.completedMissions.filter((id) => id.startsWith('mistake-')).length;
      const done = count >= 3;
      return {
        done,
        label: done ? '3+ сценария безопасности пройдены' : `Сценарии Полигона: ${Math.min(count, 3)}/3`,
        detail: `Выполните безопасный протокол минимум в 3 сценариях Полигона (${Math.min(count, 3)}/3).`,
      };
    }
    case 'workbench': {
      const done = state.completedMissions.includes('workbench-verified-2');
      return {
        done,
        label: done ? 'Замеры валидатором подтверждены' : 'Нужны 2 замера в валидаторе',
        detail: 'Введите и подтвердите минимум 2 корректных замера в «Валидаторе замеров» (внизу стенда).',
      };
    }
    case 'oscilloscope': {
      if (config.initialProps?.preset === 'cat_o2') {
        const done = state.completedMissions.includes('scope-cat-lab');
        return {
          done,
          label: done ? 'Осциллограмма ДК1/ДК2 изучена' : 'Нужно проверить мёртвый катализатор',
          detail: 'Переключите в осциллографе режим «Мёртвый катализатор» и сравните волны ДК1/ДК2.',
        };
      }
      const done = state.completedMissions.includes('scope-timing-lab');
      return {
        done,
        label: done ? 'Режимы ГРМ и Px/Компрессия изучены' : 'Нужно проверить ГРМ и Px/Компрессию',
        detail: 'Проверьте растяжение цепи (> 0 зуб.) на пресете ГРМ, затем изучите неисправность в пресете Px или Компрессия.',
      };
    }
  }
}

export const SimulatorMissionEngine: React.FC<Props> = ({ config, onComplete }) => {
  const { state } = useProgress();
  const [shuffledOptionsByQ] = useState(() =>
    Object.fromEntries(config.checkQuestions.map((q) => [q.id, shuffleArray(q.options)]))
  );
  const [answered, setAnswered] = useState<Record<string, boolean>>({});
  const [wrongPicks, setWrongPicks] = useState<Record<string, string[]>>({});
  const [mistakes, setMistakes] = useState(0);
  const [feedback, setFeedback] = useState<{ tone: 'ok' | 'bad'; text: string } | null>(null);
  const [showSim, setShowSim] = useState(true);

  const practiceStatus = getPracticeStatus(config, state);

  const handleCheckAnswer = (qId: string, optId: string) => {
    if (!practiceStatus.done || answered[qId]) return;
    const q = config.checkQuestions.find((item) => item.id === qId);
    const opt = q?.options.find((o) => o.id === optId);
    if (!q || !opt) return;

    if (opt.isCorrect) {
      gameSfx.playSuccessStep();
      setFeedback({ tone: 'ok', text: opt.feedback });
      setAnswered((prev) => ({ ...prev, [qId]: true }));
    } else {
      gameSfx.playZapError();
      const prevWrong = wrongPicks[qId] ?? [];
      if (!prevWrong.includes(optId)) {
        setMistakes((m) => m + 1);
        setWrongPicks((prev) => ({ ...prev, [qId]: [...prevWrong, optId] }));
      }
      setFeedback({ tone: 'bad', text: opt.feedback });
    }
  };

  const allQuestionsCorrect = config.checkQuestions.every((q) => answered[q.id]);

  const handleFinish = () => {
    gameSfx.playVictory();
    const stars = calculateStars(mistakes);
    onComplete(stars, mistakes);
  };

  const renderSimulator = () => {
    const p = config.initialProps ?? {};
    switch (config.simulator) {
      case 'fuel-trims':
        return <FuelTrimsPage initialMode={(p.mode as 'study' | 'exam') || 'exam'} />;
      case 'hunt-can':
        return <HuntGamesPage initialTab={(p.tab as 'leak' | 'can') || 'can'} />;
      case 'car-3d':
        return (
          <Car3DRepairPage
            initialMission={
              (p.mission as 'free' | 'm1-engine-ground' | 'm2-fuel-fuse' | 'm3-fan-corrosion' | 'm4-parasitic-bcm' | 'm5-efi-relay') ||
              'm2-fuel-fuse'
            }
          />
        );
      case 'garage-sim':
        return <GarageSimPage />;
      case 'xray':
        return (
          <XRaySchematicsPage
            initialTab={(p.tab as 'schools' | 'mirror') || 'mirror'}
            initialSchool={(p.school as 'vag' | 'toyota' | 'ford') || 'vag'}
          />
        );
      case 'mistakes':
        return <MistakesLabPage />;
      case 'workbench':
        return <WorkbenchPage />;
      case 'oscilloscope':
        return (
          <OscilloscopePage
            initialPreset={
              (p.preset as
                | 'ignition'
                | 'timing'
                | 'can'
                | 'compression'
                | 'pwm_lin'
                | 'px_pressure'
                | 'cat_o2') || 'timing'
            }
          />
        );
    }
  };

  return (
    <div className="space-y-4">
      {/* Mission Briefing & Objectives Card */}
      <div className="bg-gradient-to-br from-sky-500/10 via-slate-900/5 to-emerald-500/10 border border-sky-500/35 rounded-2xl p-4 md:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-sky-600 dark:text-sky-400">
            <Flag className="w-4 h-4" />
            Задания миссии на тренажёре
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowSim((v) => !v)}
              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700"
            >
              {showSim ? 'Свернуть тренажёр' : 'Показать тренажёр'}
            </button>
            <Link
              to={
                config.fullPageRoute.includes('fromModule=')
                  ? config.fullPageRoute
                  : `${config.fullPageRoute}${config.fullPageRoute.includes('?') ? '&' : '?'}fromModule=${encodeURIComponent(config.moduleId)}`
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white"
            >
              <span>{config.fullPageLabel}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          {config.objectives.map((obj, idx) => (
            <div
              key={obj}
              className="p-2.5 rounded-xl border text-left text-xs font-semibold flex items-start gap-2 bg-white/70 dark:bg-slate-900/70 border-slate-200 dark:border-slate-700"
            >
              <span className="w-5 h-5 rounded-md bg-sky-500/15 text-sky-600 dark:text-sky-400 text-[11px] font-black flex items-center justify-center shrink-0">
                {idx + 1}
              </span>
              <span>{obj}</span>
            </div>
          ))}
        </div>

        <div
          className={`p-3 rounded-xl border text-xs font-bold flex items-start gap-2 ${
            practiceStatus.done
              ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-700 dark:text-emerald-300'
              : 'bg-amber-500/10 border-amber-500/40 text-amber-800 dark:text-amber-300'
          }`}
        >
          {practiceStatus.done ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-500" />
          ) : (
            <Lock className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
          )}
          <span>
            {practiceStatus.done
              ? `Практика на тренажёре подтверждена ✓ (${practiceStatus.label})`
              : `Сначала выполните практику в тренажёре выше: ${practiceStatus.detail}`}
          </span>
        </div>
      </div>

      {/* Embedded Real Simulator */}
      {showSim && (
        <div className="rounded-2xl border border-slate-300 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/30 p-3 md:p-4 overflow-hidden">
          {renderSimulator()}
        </div>
      )}

      {/* Turn-in Check Questions */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 md:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-sm font-extrabold">Сдать работу мастеру</div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Подтверди выводы, которые ты получил прямо в тренажёре выше.
            </p>
          </div>
          <span className={`text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 ${mistakes > PASS_MAX_MISTAKES ? 'text-rose-500' : ''}`}>
            Ошибок: {mistakes} / {PASS_MAX_MISTAKES}
          </span>
        </div>

        {mistakes > PASS_MAX_MISTAKES && (
          <div className="rounded-xl px-4 py-2.5 border border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 text-xs font-bold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Превышен лимит ошибок ({'>'} {PASS_MAX_MISTAKES}): можно закончить для тренировки, но миссию придётся пересдать.</span>
          </div>
        )}

        {!practiceStatus.done ? (
          <div className="rounded-2xl border border-dashed border-amber-500/50 bg-amber-500/5 p-6 text-center space-y-2">
            <Lock className="w-8 h-8 text-amber-500 mx-auto" />
            <div className="text-sm font-extrabold">Контрольные вопросы откроются после практики в тренажёре</div>
            <p className="text-xs text-slate-600 dark:text-slate-400 max-w-lg mx-auto">
              {practiceStatus.detail}
            </p>
          </div>
        ) : (
          <>
            {feedback && (
              <div
                className={`rounded-xl px-4 py-3 border text-xs font-semibold flex items-start gap-2 ${
                  feedback.tone === 'ok'
                    ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/40 text-rose-700 dark:text-rose-300'
                }`}
              >
                {feedback.tone === 'ok' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            <div className="space-y-4">
              {config.checkQuestions.map((q, idx) => {
                const options = shuffledOptionsByQ[q.id] ?? q.options;
                return (
                  <div key={q.id} className="space-y-2">
                    <div className="text-xs font-extrabold flex items-center gap-2">
                      {answered[q.id] && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                      <span>
                        {idx + 1}. {q.prompt}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {options.map((opt) => {
                        const isOk = answered[q.id] && opt.isCorrect;
                        const isBad = (wrongPicks[q.id] ?? []).includes(opt.id) && !opt.isCorrect;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={answered[q.id]}
                            onClick={() => handleCheckAnswer(q.id, opt.id)}
                            className={`p-3 rounded-xl border text-left text-xs font-bold transition-colors ${
                              isOk
                                ? 'bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                                : isBad
                                  ? 'bg-rose-500/15 border-rose-500 text-rose-700 dark:text-rose-300'
                                  : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 hover:border-sky-500'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              disabled={!allQuestionsCorrect}
              onClick={handleFinish}
              className="w-full py-3 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-extrabold flex items-center justify-center gap-2 transition-colors"
            >
              <Play className="w-4 h-4" />
              <span>Завершить миссию и забрать звёзды</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
};
