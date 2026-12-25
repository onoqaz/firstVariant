import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Flag,
  Play,
} from 'lucide-react';
import { gameSfx } from '../gameSfx';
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

export const SimulatorMissionEngine: React.FC<Props> = ({ config, onComplete }) => {
  const [checkedObjectives, setCheckedObjectives] = useState<boolean[]>(
    () => config.objectives.map(() => false)
  );
  const [answered, setAnswered] = useState<Record<string, boolean>>({});
  const [wrongPick, setWrongPick] = useState<Record<string, string>>({});
  const [mistakes, setMistakes] = useState(0);
  const [feedback, setFeedback] = useState<{ tone: 'ok' | 'bad'; text: string } | null>(null);
  const [showSim, setShowSim] = useState(true);

  const toggleObjective = (idx: number) => {
    gameSfx.playClick();
    setCheckedObjectives((prev) => prev.map((v, i) => (i === idx ? !v : v)));
  };

  const handleCheckAnswer = (qId: string, optId: string) => {
    if (answered[qId]) return;
    const q = config.checkQuestions.find((item) => item.id === qId);
    const opt = q?.options.find((o) => o.id === optId);
    if (!q || !opt) return;

    if (opt.isCorrect) {
      gameSfx.playSuccessStep();
      setFeedback({ tone: 'ok', text: opt.feedback });
      setAnswered((prev) => ({ ...prev, [qId]: true }));
    } else {
      gameSfx.playZapError();
      setMistakes((m) => m + 1);
      setWrongPick((prev) => ({ ...prev, [qId]: optId }));
      setFeedback({ tone: 'bad', text: opt.feedback });
    }
  };

  const allQuestionsCorrect = config.checkQuestions.every((q) => answered[q.id]);

  const handleFinish = () => {
    gameSfx.playVictory();
    const stars: 1 | 2 | 3 = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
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
            <button
              key={obj}
              type="button"
              onClick={() => toggleObjective(idx)}
              className={`p-2.5 rounded-xl border text-left text-xs font-semibold flex items-start gap-2 transition-colors ${
                checkedObjectives[idx]
                  ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-700 dark:text-emerald-300'
                  : 'bg-white/70 dark:bg-slate-900/70 border-slate-200 dark:border-slate-700'
              }`}
            >
              <CheckCircle2
                className={`w-4 h-4 shrink-0 mt-0.5 ${checkedObjectives[idx] ? 'text-emerald-500' : 'text-slate-400'}`}
              />
              <span>{obj}</span>
            </button>
          ))}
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
          <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800">
            Ошибок: {mistakes}
          </span>
        </div>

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
          {config.checkQuestions.map((q, idx) => (
            <div key={q.id} className="space-y-2">
              <div className="text-xs font-extrabold flex items-center gap-2">
                {answered[q.id] && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                <span>
                  {idx + 1}. {q.prompt}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                {q.options.map((opt) => {
                  const isOk = answered[q.id] && opt.isCorrect;
                  const isBad = wrongPick[q.id] === opt.id && !opt.isCorrect;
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
          ))}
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
      </div>
    </div>
  );
};
