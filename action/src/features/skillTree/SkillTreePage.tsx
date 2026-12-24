import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  Box,
  Cable,
  CheckCircle2,
  Circle,
  Clock,
  Compass,
  Cpu,
  Flame,
  Gauge,
  Layers,
  ShieldAlert,
  Sparkles,
  Wallet,
  Wrench,
  Zap,
} from 'lucide-react';
import { useProgress } from '../../store/useProgressStore';
import courseData from '../../data/courseData.json';
import quizzesData from '../../data/quizzes.json';
import blindCasesData from '../../data/blindCases.json';
import type { BlindCase, CourseModule, ModuleQuiz } from '../../types/course';

const modules = courseData as CourseModule[];
const quizzes = quizzesData as ModuleQuiz[];
const blindCases = blindCasesData as BlindCase[];

interface BranchConfig {
  id: string;
  title: string;
  subtitle: string;
  accent: string;
  badgeClass: string;
  moduleIds: string[];
  referenceIds?: string[];
}

const LEVEL_1_BRANCHES: BranchConfig[] = [
  {
    id: 'foundation',
    title: '1. Фундамент',
    subtitle: 'Физика цепей, АКБ, стартер, генератор и сборка домашнего стенда',
    accent: 'border-sky-500/40 bg-sky-500/5',
    badgeClass: 'bg-sky-500/15 text-sky-600 dark:text-sky-400',
    moduleIds: ['01', '02', '21'],
  },
  {
    id: 'systems',
    title: '2. Системы автомобиля',
    subtitle: 'Зажигание, впрыск, освещение, кузов, климат и датчики ЭБУ',
    accent: 'border-emerald-500/40 bg-emerald-500/5',
    badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
    moduleIds: ['03', '04', '05', '06', '07', '08'],
  },
  {
    id: 'schematics',
    title: '3. Чтение схем 3 школ',
    subtitle: 'DIN / VAG-BMW-Mercedes, Toyota-Honda-Hyundai и Ford-GM-Chrysler',
    accent: 'border-violet-500/40 bg-violet-500/5',
    badgeClass: 'bg-violet-500/15 text-violet-600 dark:text-violet-400',
    moduleIds: ['18', '22', '23', '24'],
  },
  {
    id: 'diagnostics',
    title: '4. Диагностика и практика',
    subtitle: 'Поиск неисправностей, ремонт проводки, проект, алгоритмы и справочники',
    accent: 'border-amber-500/40 bg-amber-500/5',
    badgeClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
    moduleIds: ['09', '15', '16', '20', '17', '19'],
    referenceIds: ['17', '19'],
  },
];

const LEVEL_2_IDS: { id: string; tag: string }[] = [
  { id: '10', tag: 'EV / ADAS / SRS / ABS' },
  { id: '11', tag: 'Иммобилайзеры' },
  { id: '12', tag: 'Сигнализации' },
  { id: '13', tag: 'Android ГУ' },
  { id: '14', tag: 'Мультирули / ЭУР' },
  { id: '17b', tag: 'Отраслевые лайфхаки' },
];

const LEVEL_3_IDS: { id: string; tag: string }[] = [
  { id: '25', tag: 'Наддув и опрессовка' },
  { id: '26', tag: 'Скрипты ElPower/CSS/Px' },
  { id: '27', tag: 'Катализатор и газоанализ' },
  { id: '28', tag: 'АКПП / DSG / Haldex' },
  { id: '29', tag: 'CAN-FD / DoIP / DTC Off' },
  { id: '30', tag: 'TSB и бизнес диагноста' },
  { id: '31', tag: 'Предпродажка и осмотр б/у' },
  { id: '32', tag: 'ТО после покупки' },
  { id: '33', tag: 'Сезонное и регламентное ТО' },
  { id: '34', tag: 'Электродвигатели и ремонт' },
];

const SIMULATORS = [
  {
    to: '/car-3d',
    title: '3D Автомобиль (Three.js)',
    desc: 'Интерактивный X-Ray авто: капот, преды, массы, щупы мультиметра и 5 ремонтов',
    icon: Box,
    color: 'text-blue-500 bg-blue-500/15',
  },
  {
    to: '/probe',
    title: 'Мультиметр на схеме',
    desc: 'Интерактивные замеры U, I, R и падения напряжения на реальных цепях',
    icon: Zap,
    color: 'text-amber-500 bg-amber-500/15',
  },
  {
    to: '/garage-sim',
    title: 'Симулятор бокса',
    desc: '15 слепых диагностических кейсов с бюджетом и ценой ошибок',
    icon: Wrench,
    color: 'text-sky-500 bg-sky-500/15',
  },
  {
    to: '/scope',
    title: 'Веб-осциллограф',
    desc: 'Сигналы ДПКВ/ДПРВ, CAN-шины, ШИМ, зажигания и форсунок',
    icon: Activity,
    color: 'text-emerald-500 bg-emerald-500/15',
  },
  {
    to: '/xray',
    title: 'Схемы X-Ray (3 школы)',
    desc: 'Сравнение чтения цепей по DIN, японской и американской нотации',
    icon: Cable,
    color: 'text-violet-500 bg-violet-500/15',
  },
  {
    to: '/mistakes',
    title: 'Полигон факапов',
    desc: 'Разбор критических ошибок: сгоревшие ЭБУ, переполюсовка, контрольки',
    icon: AlertTriangle,
    color: 'text-rose-500 bg-rose-500/15',
  },
  {
    to: '/fuel-trims',
    title: 'Тренажёр STFT / LTFT',
    desc: 'Топливные коррекции, подсосы воздуха и бедная/богатая смесь',
    icon: Gauge,
    color: 'text-cyan-500 bg-cyan-500/15',
  },
  {
    to: '/hunt',
    title: 'Охота: Утечка и CAN',
    desc: 'Поиск паразитного тока покоя и обрыва/КЗ в витой паре CAN',
    icon: Cpu,
    color: 'text-indigo-500 bg-indigo-500/15',
  },
  {
    to: '/workbench',
    title: 'Домашний стенд (М21)',
    desc: 'Сборка лабораторного БП, нагрузок и проверка реле на столе',
    icon: Flame,
    color: 'text-orange-500 bg-orange-500/15',
  },
  {
    to: '/tools',
    title: 'Полевой режим (PWA)',
    desc: 'Шпаргалки распиновок, калькулятор сечения, цвета DIN и чек-листы',
    icon: Award,
    color: 'text-teal-500 bg-teal-500/15',
  },
  {
    to: '/review',
    title: 'Разбор слабых мест',
    desc: 'Умная очередь повторения вопросов, где были ошибки и сомнения',
    icon: Sparkles,
    color: 'text-pink-500 bg-pink-500/15',
  },
];

export const SkillTreePage: React.FC = () => {
  const { state, rank } = useProgress();
  const [dailyIdx, setDailyIdx] = useState(0);

  const DAILY_CASES = [
    {
      missionId: 'm1-engine-ground',
      title: 'Задача в боксе №1: «АКБ новая, но стартер еле крутит»',
      badges: ['START → 0 об/мин', 'АКБ: 12.6 В', 'Тепловизор / ΔU'],
      desc: 'Войди в 3D-машину, поставь щупы мультиметра на двигатель и зачисти неисправный контакт за 2 минуты.',
      theoryModule: '01',
    },
    {
      missionId: 'm2-fuel-fuse',
      title: 'Задача в боксе №2: «Стартер крутит бодро, мотор не схватывает»',
      badges: ['START → 280 об/мин', 'Check IGN OK', 'Насос молчит'],
      desc: 'Открой крышку монтажного блока в 3D, вытащи сгоревший пред (его не видно снаружи!) и запусти двигатель.',
      theoryModule: '04',
    },
    {
      missionId: 'm3-fan-corrosion',
      title: 'Задача в боксе №3: «Кипит в пробке, пар из-под капота»',
      badges: ['Пар из радиатора', 'Тест Вент: тишина', 'Фан 0 об/мин'],
      desc: 'Включи тепловизор FLIR или замерь напряжение до и после разъёма вентилятора на 3D-стенде.',
      theoryModule: '07',
    },
    {
      missionId: 'm4-parasitic-bcm',
      title: 'Задача в боксе №4: «За 2 ночи новая АКБ садится в ноль»',
      badges: ['Режим Сон', 'Утечка > 400 мА', 'Замер в мВ!'],
      desc: 'Не вынимая преды, поймай утечку 2.31 мВ на блоке предохранителей и включи X-Ray кузова, чтобы найти нештатный трекер.',
      theoryModule: '02',
    },
    {
      missionId: 'm5-efi-relay',
      title: 'Задача в боксе №5: «Нет связи с ЭБУ, Check при IGN не горит»',
      badges: ['Check OFF', 'F1 целый', 'Реле K1 EFI'],
      desc: 'Проверь клеммы 30 и 87 главного реле в 3D и оживи блок управления двигателем.',
      theoryModule: '09',
    },
  ];
  const dailyCase = DAILY_CASES[dailyIdx % DAILY_CASES.length];

  const moduleMap = useMemo(() => {
    const map = new Map<string, CourseModule>();
    for (const m of modules) {
      map.set(m.id, m);
    }
    return map;
  }, []);

  const totalQuestions = useMemo(
    () => quizzes.reduce((acc, q) => acc + q.items.length, 0),
    []
  );

  const studiedQuestionsCount = useMemo(
    () => Object.keys(state.questionStats).length,
    [state.questionStats]
  );

  const weakCount = useMemo(
    () =>
      Object.values(state.questionStats).filter(
        (q) => q.rating === 'wrong' || q.rating === 'unsure'
      ).length,
    [state.questionStats]
  );

  const solvedCasesCount = useMemo(
    () => Object.values(state.solvedCases).filter((c) => c.solved).length,
    [state.solvedCases]
  );

  const level1Order = useMemo(
    () => LEVEL_1_BRANCHES.flatMap((b) => b.moduleIds),
    []
  );

  const nextLevel1ModuleId = useMemo(() => {
    const firstPending = level1Order.find(
      (id) => !state.completedModules.includes(id)
    );
    return firstPending || level1Order[0] || '01';
  }, [level1Order, state.completedModules]);

  const level1CompletedCount = useMemo(
    () =>
      level1Order.filter((id) => state.completedModules.includes(id)).length,
    [level1Order, state.completedModules]
  );

  const xpPercent = rank.nextXp
    ? Math.min(
        100,
        Math.round(((state.xp - rank.minXp) / (rank.nextXp - rank.minXp)) * 100)
      )
    : 100;

  const getQuizKnownCount = (moduleId: string) => {
    const q = quizzes.find((item) => item.moduleId === moduleId);
    if (!q) return { known: 0, total: 20 };
    const known = q.items.filter(
      (item) => state.questionStats[item.id]?.rating === 'known'
    ).length;
    return { known, total: q.items.length };
  };

  return (
    <div className="space-y-8">
      {/* Сначала практика: Задача дня в 3D-боксе */}
      <section className="rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-sky-950 border border-sky-500/40 p-5 md:p-6 text-white shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-amber-500 text-slate-950">
                Сначала практика · 3D-бокс
              </span>
              {dailyCase.badges.map((b) => (
                <span key={b} className="px-2 py-0.5 rounded-lg text-[11px] font-mono font-bold bg-white/10 text-sky-200">
                  {b}
                </span>
              ))}
            </div>
            <h2 className="text-lg md:text-2xl font-black tracking-tight">
              {dailyCase.title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {dailyCase.desc}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              to={`/car-3d?mission=${dailyCase.missionId}`}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-black text-sm bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-md transition-colors"
            >
              <Box className="w-4 h-4" />
              <span>Открыть капот в 3D</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to={`/course/${dailyCase.theoryModule}`}
              className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl font-bold text-xs bg-white/10 hover:bg-white/15 text-slate-100 border border-white/15 transition-colors"
            >
              <BookOpen className="w-4 h-4" />
              <span>Сначала теория (М{dailyCase.theoryModule})</span>
            </Link>
            <button
              type="button"
              onClick={() => setDailyIdx((i) => i + 1)}
              className="px-3 py-3 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
            >
              Другой кейс
            </button>
          </div>
        </div>
      </section>

      {/* Панель мастера */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <Compass className="w-3.5 h-3.5" />
              Карта навыков автоэлектрика-диагноста
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              Ранг: <span className="text-amber-500">{rank.title}</span>
            </h1>
            <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600 dark:text-slate-400">
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {state.xp} XP
              </span>
              {rank.nextXp !== null ? (
                <span>До следующего ранга: {rank.nextXp - state.xp} XP</span>
              ) : (
                <span>Максимальный ранг достигнут</span>
              )}
            </div>
            <div className="max-w-md h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-500 via-sky-500 to-emerald-500 transition-all duration-300"
                style={{ width: `${xpPercent}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to={`/course/${nextLevel1ModuleId}`}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-sm bg-sky-600 hover:bg-sky-500 text-white shadow-sm transition-colors"
            >
              <BookOpen className="w-4 h-4" />
              <span>Продолжить обучение (М{nextLevel1ModuleId})</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/review"
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl font-bold text-sm border border-slate-300 dark:border-slate-700 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors"
            >
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>Разбор слабых мест</span>
              {weakCount > 0 && (
                <span className="px-2 py-0.5 text-xs rounded-full bg-rose-500/20 text-rose-600 dark:text-rose-400">
                  {weakCount}
                </span>
              )}
            </Link>
          </div>
        </div>

        {/* Метрики мастера */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-6 pt-5 border-t border-slate-200 dark:border-slate-800">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <Layers className="w-4 h-4 text-sky-500" />
              Модули курса
            </div>
            <div className="mt-1 text-xl font-extrabold">
              {state.completedModules.length}
              <span className="text-sm font-semibold text-slate-400">
                /{modules.length}
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              Вопросы изучены
            </div>
            <div className="mt-1 text-xl font-extrabold">
              {studiedQuestionsCount}
              <span className="text-sm font-semibold text-slate-400">
                /{totalQuestions}
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <Wrench className="w-4 h-4 text-amber-500" />
              Слепые кейсы
            </div>
            <div className="mt-1 text-xl font-extrabold">
              {solvedCasesCount}
              <span className="text-sm font-semibold text-slate-400">
                /{blindCases.length}
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <Wallet className="w-4 h-4 text-violet-500" />
              Бюджет бокса
            </div>
            <div className="mt-1 text-xl font-extrabold">
              {state.garageBalance.toLocaleString('ru-RU')} ₽
            </div>
          </div>
        </div>
      </section>

      {/* Уровень 1 — Ядро профессии */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight">
              Уровень 1 — Ядро профессии
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              4 ключевые ветви, формирующие системного диагноста ({level1CompletedCount}/{level1Order.length} модулей закрыто)
            </p>
          </div>
          <Link
            to="/course"
            className="text-sm font-semibold text-sky-600 dark:text-sky-400 hover:underline inline-flex items-center gap-1"
          >
            Все модули списком <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {LEVEL_1_BRANCHES.map((branch) => {
            const doneInBranch = branch.moduleIds.filter((id) =>
              state.completedModules.includes(id)
            ).length;

            return (
              <div
                key={branch.id}
                className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-md text-xs font-bold ${branch.badgeClass}`}
                    >
                      {doneInBranch} / {branch.moduleIds.length} пройдено
                    </span>
                    <h3 className="text-lg font-extrabold mt-1.5">
                      {branch.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                      {branch.subtitle}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {branch.moduleIds.map((modId, idx) => {
                    const mod = moduleMap.get(modId);
                    if (!mod) return null;
                    const isDone = state.completedModules.includes(mod.id);
                    const isReference = branch.referenceIds?.includes(mod.id);
                    const { known, total } = getQuizKnownCount(mod.id);

                    return (
                      <Link
                        key={mod.id}
                        to={`/course/${mod.id}`}
                        className={`group relative flex flex-col justify-between p-3.5 rounded-xl border transition-all ${
                          isDone
                            ? 'border-emerald-500/50 bg-emerald-500/10 hover:bg-emerald-500/15'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:border-sky-500/60 hover:bg-sky-500/5'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className={`w-7 h-7 rounded-lg text-xs font-extrabold flex items-center justify-center shrink-0 ${
                                isDone
                                  ? 'bg-emerald-500 text-white'
                                  : 'bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100'
                              }`}
                            >
                              {mod.id}
                            </span>
                            <div className="flex flex-wrap gap-1">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                Шаг {idx + 1}
                              </span>
                              {isReference && (
                                <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-amber-500/20 text-amber-600 dark:text-amber-400">
                                  Справочник
                                </span>
                              )}
                            </div>
                          </div>
                          {isDone ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                          ) : (
                            <Circle className="w-5 h-5 text-slate-300 dark:text-slate-600 group-hover:text-sky-500 shrink-0" />
                          )}
                        </div>

                        <div className="mt-2.5 font-bold text-sm leading-snug group-hover:text-sky-600 dark:group-hover:text-sky-400">
                          {mod.shortTitle}
                        </div>

                        <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {mod.readingMinutes} мин
                          </span>
                          <span>
                            Тест: {known}/{total}
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Уровень 2 — Специализации */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-extrabold tracking-tight">
                Уровень 2 — Специализации
              </h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400">
                <ShieldAlert className="w-3.5 h-3.5" />
                Рекомендуется после Ядра
              </span>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Открыто всегда для свободного изучения: узкие направления от EV и ADAS до дооснащения
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {LEVEL_2_IDS.map(({ id, tag }) => {
            const mod = moduleMap.get(id);
            if (!mod) return null;
            const isDone = state.completedModules.includes(mod.id);
            const { known, total } = getQuizKnownCount(mod.id);

            return (
              <Link
                key={mod.id}
                to={`/course/${mod.id}`}
                className={`group flex flex-col justify-between p-4 rounded-xl border transition-all ${
                  isDone
                    ? 'border-emerald-500/50 bg-emerald-500/10 hover:bg-emerald-500/15'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:border-amber-500/60 hover:bg-amber-500/5'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-1 rounded-lg text-xs font-extrabold ${
                          isDone
                            ? 'bg-emerald-500 text-white'
                            : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        М{mod.id}
                      </span>
                      <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                        {tag}
                      </span>
                    </div>
                    {isDone ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-300 dark:text-slate-600 group-hover:text-amber-500 shrink-0" />
                    )}
                  </div>
                  <div className="mt-2.5 font-bold text-sm leading-snug group-hover:text-amber-600 dark:group-hover:text-amber-400">
                    {mod.shortTitle}
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-200/70 dark:border-slate-700/60 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span>{mod.images.length} схем · {mod.readingMinutes} мин</span>
                  <span>Тест: {known}/{total}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Уровень 3 — Профессиональный диагност */}
      <section className="bg-white dark:bg-slate-900 border border-emerald-500/30 dark:border-emerald-500/30 rounded-2xl p-5 md:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-extrabold tracking-tight">
                Уровень 3 — Профессиональный диагност
              </h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                <Gauge className="w-3.5 h-3.5" />
                Высшая лига (Модули 25–34)
              </span>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Переход от автоэлектрика к системному диагносту: турбонаддув, мотор-тестер, газоанализ, АКПП/AWD, CAN-FD/DoIP, TSB, предпродажный осмотр, ТО после покупки, профилактика и диагностика электродвигателей
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {LEVEL_3_IDS.map(({ id, tag }) => {
            const mod = moduleMap.get(id);
            if (!mod) return null;
            const isDone = state.completedModules.includes(mod.id);
            const { known, total } = getQuizKnownCount(mod.id);

            return (
              <Link
                key={mod.id}
                to={`/course/${mod.id}`}
                className={`group flex flex-col justify-between p-4 rounded-xl border transition-all ${
                  isDone
                    ? 'border-emerald-500/50 bg-emerald-500/10 hover:bg-emerald-500/15'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:border-emerald-500/60 hover:bg-emerald-500/5'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-1 rounded-lg text-xs font-extrabold ${
                          isDone
                            ? 'bg-emerald-500 text-white'
                            : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        М{mod.id}
                      </span>
                      <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                        {tag}
                      </span>
                    </div>
                    {isDone ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-300 dark:text-slate-600 group-hover:text-emerald-500 shrink-0" />
                    )}
                  </div>
                  <div className="mt-2.5 font-bold text-sm leading-snug group-hover:text-emerald-600 dark:group-hover:text-emerald-400">
                    {mod.shortTitle}
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-200/70 dark:border-slate-700/60 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span>{mod.images.length} схем · {mod.readingMinutes} мин</span>
                  <span>Тест: {known}/{total}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Быстрый доступ ко всем 10 интерактивным тренажёрам */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight">
            Интерактивные тренажёры и бокс (10 лабораторий)
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Отработка навыков диагностики на виртуальном стенде, осциллографе и слепых кейсах
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
          {SIMULATORS.map((sim) => {
            const Icon = sim.icon;
            return (
              <Link
                key={sim.to}
                to={sim.to}
                className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 hover:border-sky-500/60 transition-all flex flex-col justify-between"
              >
                <div>
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center ${sim.color}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="mt-3 font-bold text-sm group-hover:text-sky-600 dark:group-hover:text-sky-400">
                    {sim.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {sim.desc}
                  </p>
                </div>
                <div className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-sky-600 dark:text-sky-400">
                  Открыть <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
};
