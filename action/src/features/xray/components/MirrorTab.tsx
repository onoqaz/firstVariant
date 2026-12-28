import React, { useState } from 'react';
import { FlipHorizontal2, Lightbulb, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import {
  CONNECTORS,
  generateMirrorQuestion,
  getPinNumberAt,
  type ConnectorId,
  type ConnectorPreset,
  type ConnectorSide,
  type MirrorQuestion,
} from '../model/mirrorQuiz';

interface ConnectorGridProps {
  preset: ConnectorPreset;
  side: ConnectorSide;
  interactive: boolean;
  hideNumbers: boolean;
  highlightPin?: number | null;
  errorPin?: number | null;
  onPinClick: (pinNumber: number) => void;
}

const ConnectorGrid: React.FC<ConnectorGridProps> = ({
  preset,
  side,
  interactive,
  hideNumbers,
  highlightPin,
  errorPin,
  onPinClick,
}) => {
  const isWire = side === 'wire';
  const isObd = preset.id === 'obd16';

  return (
    <div className="flex flex-col items-center">
      <div className="px-4 py-1 rounded-t-lg bg-slate-300 dark:bg-slate-700 border border-b-0 border-slate-400 dark:border-slate-600 text-[12px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
        Защёлка сверху (ключ)
      </div>

      <div
        className={`relative p-4 sm:p-5 rounded-2xl border-2 transition-all duration-300 shadow-inner ${
          isWire
            ? 'bg-slate-800 border-amber-500/60 text-slate-100'
            : 'bg-slate-200 dark:bg-slate-900 border-sky-500/60 text-slate-900 dark:text-slate-100'
        }`}
        style={{
          clipPath: isObd ? 'polygon(3% 0%, 97% 0%, 91% 100%, 9% 100%)' : undefined,
        }}
      >
        <div
          className="grid gap-2.5 sm:gap-3"
          style={{ gridTemplateColumns: `repeat(${preset.cols}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: preset.rows }).map((_, rowIdx) =>
            Array.from({ length: preset.cols }).map((__, visualColIdx) => {
              const pinNumber = getPinNumberAt(preset.cols, rowIdx, visualColIdx, side);
              const wireColor = preset.wireColors[pinNumber - 1] ?? '#64748b';
              const isTarget = highlightPin === pinNumber;
              const isWrong = errorPin === pinNumber;

              return (
                <button
                  key={`${rowIdx}-${visualColIdx}`}
                  type="button"
                  disabled={!interactive}
                  onClick={() => onPinClick(pinNumber)}
                  title={`Пин ${pinNumber}: ${preset.pinNames[pinNumber - 1]}`}
                  className={`relative flex flex-col items-center justify-center rounded-xl border-2 transition-all ${
                    preset.cols === 8 ? 'w-10 h-12 sm:w-12 sm:h-14' : 'w-14 h-14 sm:w-16 sm:h-16'
                  } ${
                    interactive ? 'cursor-pointer hover:scale-105 active:scale-95' : 'cursor-default'
                  } ${
                    isTarget
                      ? 'border-emerald-400 bg-emerald-500/25 ring-2 ring-emerald-400'
                      : isWrong
                        ? 'border-rose-500 bg-rose-500/25 ring-2 ring-rose-500'
                        : isWire
                          ? 'border-slate-600 bg-slate-900/90 hover:border-amber-400'
                          : 'border-slate-400 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-sky-400'
                  }`}
                >
                  {isWire ? (
                    <span
                      className="w-4 h-4 sm:w-5 sm:h-5 rounded-full border-2 border-white/60 shadow"
                      style={{ backgroundColor: wireColor }}
                    />
                  ) : (
                    <span className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-sm bg-gradient-to-br from-amber-200 to-amber-500 border border-amber-700/60 shadow-inner" />
                  )}

                  <span
                    className={`mt-1 text-xs font-extrabold ${
                      hideNumbers ? 'opacity-25 select-none' : ''
                    }`}
                  >
                    {hideNumbers ? '?' : pinNumber}
                  </span>

                  {!hideNumbers && preset.cols <= 4 && (
                    <span className="text-[10px] leading-none opacity-75 truncate max-w-full px-1">
                      {preset.pinNames[pinNumber - 1]}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className="mt-2.5 flex items-center gap-2 text-xs font-semibold">
        <span
          className={`px-2.5 py-1 rounded-full ${
            isWire
              ? 'bg-amber-500/20 text-amber-600 dark:text-amber-400'
              : 'bg-sky-500/20 text-sky-600 dark:text-sky-400'
          }`}
        >
          {isWire
            ? 'Со стороны проводов (Wire Harness Side): отсчёт СПРАВА НАЛЕВО'
            : 'Со стороны пинов (Terminal Side): отсчёт СЛЕВА НАПРАВО'}
        </span>
      </div>
    </div>
  );
};

interface MirrorTabProps {
  streak: number;
  onStreakChange: (next: number) => void;
  mirrorMissionDone: boolean;
  onCompleteMirrorMission: () => void;
}

export const MirrorTab: React.FC<MirrorTabProps> = ({
  streak,
  onStreakChange,
  mirrorMissionDone,
  onCompleteMirrorMission,
}) => {
  const [connectorId, setConnectorId] = useState<ConnectorId>('6pin');
  const [viewSide, setViewSide] = useState<ConnectorSide>('terminal');
  const [quizActive, setQuizActive] = useState(false);
  const [question, setQuestion] = useState<MirrorQuestion>(() => generateMirrorQuestion('6pin'));
  const [quizFeedback, setQuizFeedback] = useState<{
    ok: boolean;
    clickedPin: number;
    message: string;
  } | null>(null);

  const activeConnector = CONNECTORS.find((c) => c.id === connectorId) ?? CONNECTORS[0];

  const startQuiz = () => {
    const q = generateMirrorQuestion(connectorId);
    setQuestion(q);
    setViewSide(q.viewSide);
    setQuizFeedback(null);
    setQuizActive(true);
  };

  const handlePinClick = (pinNumber: number) => {
    if (!quizActive) return;
    if (pinNumber === question.targetPin) {
      const nextStreak = streak + 1;
      onStreakChange(nextStreak);
      setQuizFeedback({
        ok: true,
        clickedPin: pinNumber,
        message: `Точно! Пин №${pinNumber} (${activeConnector.pinNames[pinNumber - 1]}) найден верно при взгляде ${
          viewSide === 'terminal' ? 'со стороны пинов' : 'со стороны проводов'
        }.`,
      });
      if (nextStreak >= 5 && !mirrorMissionDone) {
        onCompleteMirrorMission();
      }
    } else {
      onStreakChange(0);
      setQuizFeedback({
        ok: false,
        clickedPin: pinNumber,
        message: `Ошибка: вы нажали на пин №${pinNumber}, а нужен пин №${question.targetPin}! Запомните: при взгляде ${
          viewSide === 'terminal' ? 'со стороны пинов' : 'со стороны проводов'
        } нумерация идёт ${viewSide === 'terminal' ? 'слева направо' : 'справа налево'}.`,
      });
    }
  };

  const nextQuizQuestion = () => {
    const q = generateMirrorQuestion(connectorId);
    setQuestion(q);
    setViewSide(q.viewSide);
    setQuizFeedback(null);
  };

  return (
    <div className="space-y-5">
      {/* Controls */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {CONNECTORS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setConnectorId(c.id);
                if (quizActive) {
                  const q = generateMirrorQuestion(c.id);
                  setQuestion(q);
                  setViewSide(q.viewSide);
                  setQuizFeedback(null);
                }
              }}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-colors ${
                connectorId === c.id
                  ? 'bg-sky-500 text-white border-sky-500'
                  : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              {c.title}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={quizActive}
            onClick={() => setViewSide((v) => (v === 'terminal' ? 'wire' : 'terminal'))}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 disabled:opacity-50 transition-colors"
          >
            <FlipHorizontal2 className="w-4 h-4" />
            Перевернуть разъём
          </button>

          {!quizActive ? (
            <button
              type="button"
              onClick={startQuiz}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              Запустить мини-викторину
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setQuizActive(false);
                setQuizFeedback(null);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
            >
              <RotateCcw className="w-4 h-4" />
              Режим осмотра
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Interactive Connector Stage */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-col items-center justify-center">
          <div className="text-center mb-4">
            <h2 className="text-lg font-extrabold">{activeConnector.title}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">{activeConnector.subtitle}</p>
          </div>

          {quizActive && (
            <div className="w-full mb-5 p-4 rounded-xl bg-amber-500/10 border border-amber-500/40 text-center">
              <div className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                Задание · Серия верных ответов: {streak}/5
              </div>
              <p className="text-sm sm:text-base font-bold mt-1">
                На схеме указан вид{' '}
                <span className="underline decoration-sky-500">
                  {question.schemeSide === 'wire'
                    ? 'со стороны проводов (Wire Harness Side)'
                    : 'со стороны пинов (Terminal Side)'}
                </span>
                . Сейчас перед вами разъём{' '}
                <span className="text-amber-600 dark:text-amber-400">
                  {question.viewSide === 'terminal'
                    ? 'со стороны пинов (Terminal Side)'
                    : 'со стороны проводов (Wire Harness Side)'}
                </span>{' '}
                — кликните на нужный{' '}
                <span className="text-sky-500 font-extrabold">пин №{question.targetPin}</span>!
              </p>
            </div>
          )}

          <ConnectorGrid
            preset={activeConnector}
            side={viewSide}
            interactive={quizActive && !quizFeedback}
            hideNumbers={quizActive && !quizFeedback}
            highlightPin={quizFeedback ? question.targetPin : null}
            errorPin={quizFeedback && !quizFeedback.ok ? quizFeedback.clickedPin : null}
            onPinClick={handlePinClick}
          />

          {quizFeedback && (
            <div
              className={`w-full mt-5 p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                quizFeedback.ok
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                  : 'bg-rose-500/15 border-rose-500/40 text-rose-700 dark:text-rose-300'
              }`}
            >
              <span className="text-sm font-semibold">{quizFeedback.message}</span>
              <button
                type="button"
                onClick={nextQuizQuestion}
                className="px-4 py-2 rounded-lg text-xs font-extrabold bg-slate-900 text-white dark:bg-white dark:text-slate-900 shrink-0"
              >
                Следующий пин →
              </button>
            </div>
          )}
        </div>

        {/* Theory / Mirror rule explanation */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <h3 className="font-extrabold text-base flex items-center gap-2">
            <Lightbulb className="w-5 h-5 text-amber-500" />
            Правило зеркальности (Модуль 23)
          </h3>

          <div className="space-y-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            <p>
              Когда вы держите снятую фишку «лицом к себе» (<strong>Terminal Side</strong>),
              верхний ряд идёт <strong>слева направо (1 → {activeConnector.cols})</strong>.
            </p>
            <p>
              Стоит зайти с тыльной стороны — проколоть провод иголкой на нерасстыкованном разъёме (
              <strong>Wire Harness Side</strong>) — крайний левый пин №1 оказывается{' '}
              <strong>справа</strong>!
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
            <div className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">
              Шпаргалка по цветам выбранного разъёма
            </div>
            <div className="grid grid-cols-2 gap-2">
              {activeConnector.pinNames.map((name, idx) => (
                <div key={name + idx} className="flex items-center gap-2 text-xs">
                  <span
                    className="w-3 h-3 rounded-full shrink-0 border border-black/20"
                    style={{ backgroundColor: activeConnector.wireColors[idx] }}
                  />
                  <span className="font-bold">#{idx + 1}</span>
                  <span className="truncate text-slate-600 dark:text-slate-400">{name}</span>
                </div>
              ))}
            </div>
          </div>

          {mirrorMissionDone && (
            <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
              <Trophy className="w-4 h-4 shrink-0" />
              Миссия «Зеркальность разъёма» пройдена (+40 XP)! Вы не перепутаете пины у машины.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
