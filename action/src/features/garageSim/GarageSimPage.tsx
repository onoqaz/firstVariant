import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  Award,
  CheckCircle2,
  Cpu,
  Eye,
  Gauge,
  HelpCircle,
  RotateCcw,
  ShieldAlert,
  Wallet,
  Wrench,
} from 'lucide-react';
import { useProgress } from '../../store/useProgressStore';
import { useBlindCases } from '../../shared/api/courseRepo';
import { PageSkeleton } from '../../components/PageSkeleton';

interface RepairOption {
  id: string;
  label: string;
  price: number;
  isCorrect: boolean;
  failReason: string;
}

const REPAIR_OPTIONS_BY_CASE: Record<string, RepairOption[]> = {
  'case-1': [
    {
      id: 'c1-a',
      label: 'Заменить стартер в сборе',
      price: 16500,
      isCorrect: false,
      failReason: 'Новый стартер также молчит в положении P — питание на клемму 50 не приходит.',
    },
    {
      id: 'c1-b',
      label: 'Отрегулировать трос / заменить ингибитор селектора АКПП (P/N)',
      price: 2800,
      isCorrect: true,
      failReason: '',
    },
    {
      id: 'c1-c',
      label: 'Заменить ЭБУ двигателя',
      price: 38000,
      isCorrect: false,
      failReason: 'После прошивки нового ЭБУ приборка всё так же не видит «P» и не крутит стартер.',
    },
    {
      id: 'c1-d',
      label: 'Заменить замок зажигания с контактной группой',
      price: 9500,
      isCorrect: false,
      failReason: 'В положении N заводилось и со старым замком — проблема осталась в паркинге.',
    },
  ],
  'case-2': [
    {
      id: 'c2-a',
      label: 'Заменить генератор в сборе',
      price: 22000,
      isCorrect: false,
      failReason: 'Новый генератор тоже выдал U0120 — сигнал LIN до фишки не доходит!',
    },
    {
      id: 'c2-b',
      label: 'Заменить новую АКБ на усиленную AGM',
      price: 14500,
      isCorrect: false,
      failReason: 'Свежая батарея разрядилась через 2 дня: зарядки 14.3 В как не было, так и нет.',
    },
    {
      id: 'c2-c',
      label: 'Восстановить оборванный провод LIN и перепиновать разъём генератора',
      price: 1800,
      isCorrect: true,
      failReason: '',
    },
    {
      id: 'c2-d',
      label: 'Заменить ЭБУ двигателя',
      price: 38000,
      isCorrect: false,
      failReason: 'С нового ЭБУ пакеты LIN выходят, но обрываются в жгуте возле кронштейна.',
    },
  ],
  'case-3': [
    {
      id: 'c3-a',
      label: 'Заменить датчик массового расхода воздуха (MAF / ДМРВ)',
      price: 11500,
      isCorrect: false,
      failReason: 'Новый MAF показывает те же 1.8 г/с — воздух идёт мимо датчика через дыру!',
    },
    {
      id: 'c3-b',
      label: 'Заменить первый лямбда-зонд (ДК1)',
      price: 9200,
      isCorrect: false,
      failReason: 'Новый зонд честно показывает те же 0.08 В бедной смеси и коррекцию +39%.',
    },
    {
      id: 'c3-c',
      label: 'Заменить мембрану клапана ВКГ и треснувшую гофру после ДМРВ',
      price: 3400,
      isCorrect: true,
      failReason: '',
    },
    {
      id: 'c3-d',
      label: 'Заменить топливный насос и комплект форсунок',
      price: 26000,
      isCorrect: false,
      failReason: 'Давление и так было 3.8 бар. Подсос воздуха никуда не делся.',
    },
  ],
  'case-4': [
    {
      id: 'c4-a',
      label: 'Заменить ЭБУ двигателя (перегрев платы)',
      price: 38000,
      isCorrect: false,
      failReason: 'Через 25 минут в пробке машина снова заглохла и показала 0 об/мин.',
    },
    {
      id: 'c4-b',
      label: 'Заменить датчик положения коленвала (ДПКВ)',
      price: 2900,
      isCorrect: true,
      failReason: '',
    },
    {
      id: 'c4-c',
      label: 'Заменить бензонасос в баке',
      price: 13500,
      isCorrect: false,
      failReason: 'Давление топлива 3.9 бар было в норме — на горячую пропадают импульсы ДПКВ.',
    },
    {
      id: 'c4-d',
      label: 'Заменить комплект катушек зажигания и свечи',
      price: 14000,
      isCorrect: false,
      failReason: 'Без сигнала оборотов ДПКВ ЭБУ всё равно отключает и искру, и форсунки.',
    },
  ],
  'case-5': [
    {
      id: 'c5-a',
      label: 'Заменить блок ABS / ESP',
      price: 34000,
      isCorrect: false,
      failReason: 'Новый блок не выходит на связь: на шине всё так же 121 Ом вместо 60 Ом.',
    },
    {
      id: 'c5-b',
      label: 'Заменить приборную панель (Gateway)',
      price: 24000,
      isCorrect: false,
      failReason: 'Приборка исправна — ошибки U0100/U0121 остались из-за разрыва витой пары.',
    },
    {
      id: 'c5-c',
      label: 'Заменить ЭБУ двигателя',
      price: 38000,
      isCorrect: false,
      failReason: 'Питание на старом ЭБУ было, а связи нет из-за физического обрыва проводов CAN.',
    },
    {
      id: 'c5-d',
      label: 'Восстановить витую пару CAN-H / CAN-L в жгуте под лонжероном',
      price: 2500,
      isCorrect: true,
      failReason: '',
    },
  ],
  'case-6': [
    {
      id: 'c6-a',
      label: 'Заменить диодный мост генератора',
      price: 4200,
      isCorrect: true,
      failReason: '',
    },
    {
      id: 'c6-b',
      label: 'Заменить блок кузовной электроники (BCM)',
      price: 27000,
      isCorrect: false,
      failReason: 'Ток утечки остался 420 мА — провод B+ генератора идёт в обход предохранителей и BCM.',
    },
    {
      id: 'c6-c',
      label: 'Поменять АКБ ещё раз (подозрение на саморазряд)',
      price: 12000,
      isCorrect: false,
      failReason: 'И вторая новая АКБ села за двое суток — её высаживает пробитый диод.',
    },
    {
      id: 'c6-d',
      label: 'Заменить стартер и силовой жгут',
      price: 18500,
      isCorrect: false,
      failReason: 'После откручивания B+ от стартера утечка не ушла — проблема была в генераторе.',
    },
  ],
  'case-7': [
    {
      id: 'c7-a',
      label: 'Заменить блок комфорта (BCM)',
      price: 27000,
      isCorrect: false,
      failReason: 'Плюсы от BCM приходили чётко, а задний фонарь всё так же мигает гирляндой.',
    },
    {
      id: 'c7-b',
      label: 'Заменить задний правый фонарь в сборе',
      price: 11800,
      isCorrect: false,
      failReason: 'Окисленный пин находится в ответной фишке проводки — новый фонарь мигает точно так же!',
    },
    {
      id: 'c7-c',
      label: 'Заменить подгоревший массовый пин (31) в разъёме фонаря и зачистить точку массы',
      price: 1200,
      isCorrect: true,
      failReason: '',
    },
    {
      id: 'c7-d',
      label: 'Заменить подрулевой переключатель поворотов',
      price: 8900,
      isCorrect: false,
      failReason: 'Переключатель корректно отправляет команды, но ток уходит через соседние лампы.',
    },
  ],
  'case-8': [
    {
      id: 'c8-a',
      label: 'Заменить комплект топливных форсунок',
      price: 24000,
      isCorrect: false,
      failReason: 'Давление в рампе не падало — старые форсунки не текли, а мотор заливало парами из бака.',
    },
    {
      id: 'c8-b',
      label: 'Заменить заклинивший клапан продувки адсорбера (EVAP Purge)',
      price: 2600,
      isCorrect: true,
      failReason: '',
    },
    {
      id: 'c8-c',
      label: 'Заменить топливный модуль в баке с регулятором',
      price: 15000,
      isCorrect: false,
      failReason: 'Давление было эталонным (3.6 бар). После первой же заправки проблема вернулась.',
    },
    {
      id: 'c8-d',
      label: 'Заменить датчик ДМРВ и лямбда-зонд',
      price: 14500,
      isCorrect: false,
      failReason: 'Коррекции -30% вернулись, так как пары бензина продолжают поступать мимо дросселя.',
    },
  ],
  'case-9': [
    {
      id: 'c9-a',
      label: 'Заменить ТНВД Common Rail в сборе',
      price: 45000,
      isCorrect: false,
      failReason: 'Новый ТНВД не может набрать 200 бар при прокрутке: всё давление сбрасывается в обратку!',
    },
    {
      id: 'c9-b',
      label: 'Заменить все 4 форсунки без дефектовки',
      price: 64000,
      isCorrect: false,
      failReason: 'Клиент возмущён переплатой — три форсунки были абсолютно исправны (1–2 мл)!',
    },
    {
      id: 'c9-c',
      label: 'Заменить датчик давления рампы и клапан-дозатор IMV',
      price: 16500,
      isCorrect: false,
      failReason: 'На горячую мотор всё так же крутит 15 секунд и не набирает пусковое давление.',
    },
    {
      id: 'c9-d',
      label: 'Отремонтировать/заменить форсунку №3 (сливающую в обратку) и прописать IMA-код',
      price: 9500,
      isCorrect: true,
      failReason: '',
    },
  ],
  'case-10': [
    {
      id: 'c10-a',
      label: 'Заменить блок комфорта (BCM)',
      price: 26000,
      isCorrect: false,
      failReason: 'BCM честно уходил в защиту от КЗ — предохранитель №18 снова сгорел при открытии крышки.',
    },
    {
      id: 'c10-b',
      label: 'Восстановить переломленный жгут в резиновой гофре крышки багажника',
      price: 2200,
      isCorrect: true,
      failReason: '',
    },
    {
      id: 'c10-c',
      label: 'Заменить замок крышки багажника и плафоны номера',
      price: 9800,
      isCorrect: false,
      failReason: 'КЗ происходило даже со снятыми фишками замка и плафонов при подъёме крышки!',
    },
    {
      id: 'c10-d',
      label: 'Заменить заднее стекло с нитями обогрева',
      price: 21000,
      isCorrect: false,
      failReason: 'Обогрев стекла цел, проблема в перетёртом участке жгута на сгибе.',
    },
  ],
  'case-11': [
    {
      id: 'c11-a',
      label: 'Заменить гидроблок ABS / ESP',
      price: 36000,
      isCorrect: false,
      failReason: 'Новый блок сразу выдал ту же ошибку C0035 по переднему левому колесу.',
    },
    {
      id: 'c11-b',
      label: 'Заменить ступичный подшипник с магнитным кольцом',
      price: 11500,
      isCorrect: false,
      failReason: 'Кольцо исправно: при повороте руля датчик ловил сигнал, пока не перегибался провод.',
    },
    {
      id: 'c11-c',
      label: 'Заменить повреждённый жгут/датчик ABS переднего левого колеса с укладкой в клипсы',
      price: 2700,
      isCorrect: true,
      failReason: '',
    },
    {
      id: 'c11-d',
      label: 'Заменить датчик угла поворота руля (SAS)',
      price: 13000,
      isCorrect: false,
      failReason: 'Ошибка C0035 относится к скорости левого колеса, а не к углу руля.',
    },
  ],
  'case-12': [
    {
      id: 'c12-a',
      label: 'Заменить штатный блок климата и приборную панель',
      price: 32000,
      isCorrect: false,
      failReason: 'Климат исправен — китайский переходник по-прежнему «вешает» шину комфорта и жрёт 680 мА.',
    },
    {
      id: 'c12-b',
      label: 'Заменить блок BCM',
      price: 27000,
      isCorrect: false,
      failReason: 'При снятой фишке Quadlock ошибки пропадали! Дело не в BCM, а в подключении магнитолы.',
    },
    {
      id: 'c12-c',
      label: 'Подключить ACC от Canbox/клеммы 15 и перепиновать CAN-H с CAN-L в переходнике',
      price: 1500,
      isCorrect: true,
      failReason: '',
    },
    {
      id: 'c12-d',
      label: 'Заменить аккумулятор и генератор',
      price: 24000,
      isCorrect: false,
      failReason: 'Новую АКБ точно так же высосал незасыпающий Android за выходные.',
    },
  ],
  'case-13': [
    {
      id: 'c13-a',
      label: 'Заменить электронный дроссельный узел в сборе',
      price: 19500,
      isCorrect: false,
      failReason: 'Разболтанные губки «мамы» остались в ответной фишке проводки — ошибка P2135 вернулась!',
    },
    {
      id: 'c13-b',
      label: 'Заменить электронную педаль газа',
      price: 11000,
      isCorrect: false,
      failReason: 'В Live Data каналы APP1/APP2 педали были идеально 2:1. Проблема в пине TPS2 дросселя.',
    },
    {
      id: 'c13-c',
      label: 'Установить ремкомплект разъёма дросселя (новые пины) и выполнить адаптацию',
      price: 1900,
      isCorrect: true,
      failReason: '',
    },
    {
      id: 'c13-d',
      label: 'Заменить ЭБУ двигателя',
      price: 38000,
      isCorrect: false,
      failReason: 'Фреттинг-коррозия контактов в подкапотной фишке дросселя никуда не исчезла.',
    },
  ],
  'case-14': [
    {
      id: 'c14-a',
      label: 'Заменить компрессор кондиционера с электромуфтой',
      price: 29000,
      isCorrect: false,
      failReason: 'Старая муфта щёлкала при тесте со сканера — новый компрессор тоже не включится в пустой системе.',
    },
    {
      id: 'c14-b',
      label: 'Заменить датчик давления хладагента и реле муфты',
      price: 6500,
      isCorrect: false,
      failReason: 'Датчик честно показал 0.4 бар — механический манометр подтвердил, что фреона нет.',
    },
    {
      id: 'c14-c',
      label: 'Заменить блок управления климат-контролем',
      price: 21000,
      isCorrect: false,
      failReason: 'ЭБУ и климат штатно защищают компрессор от запуска «на сухую».',
    },
    {
      id: 'c14-d',
      label: 'Отправить авто на опрессовку контура, устранение утечки фреона и заправку',
      price: 3800,
      isCorrect: true,
      failReason: '',
    },
  ],
  'case-15': [
    {
      id: 'c15-a',
      label: 'Заменить блок управления подушками (SRS)',
      price: 25000,
      isCorrect: false,
      failReason: 'Ошибка B1000 (высокое сопротивление подушки) осталась — цепь разорвана в рулевой колонке.',
    },
    {
      id: 'c15-b',
      label: 'Заменить подрулевой шлейф (Clock Spring) строго по метке «0» и откалибровать SAS',
      price: 4500,
      isCorrect: true,
      failReason: '',
    },
    {
      id: 'c15-c',
      label: 'Повторно заменить рулевую рейку',
      price: 35000,
      isCorrect: false,
      failReason: 'Рейка механически исправна — при её установке слесари провернули руль и порвали шлейф.',
    },
    {
      id: 'c15-d',
      label: 'Заменить приборную панель и кнопки руля',
      price: 24000,
      isCorrect: false,
      failReason: 'Сигнал от кнопок и клаксона обрывается внутри порванной ленты шлейфа.',
    },
  ],
};

function renderFormattedText(text: string) {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 mx-0.5 rounded bg-slate-200 dark:bg-slate-800 text-sky-700 dark:text-sky-300 font-mono text-[0.88em]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const GarageSimPage: React.FC = () => {
  const { state, recordCaseResult } = useProgress();
  const { data: blindCases, loading: casesLoading, error: casesError } = useBlindCases();
  const [selectedId, setSelectedId] = useState<string>('case-1');

  const [dtcOpen, setDtcOpen] = useState(false);
  const [liveDataOpen, setLiveDataOpen] = useState(false);
  const [openedMeasurements, setOpenedMeasurements] = useState<number[]>([]);
  const [triedWrongIds, setTriedWrongIds] = useState<string[]>([]);
  const [wastedSpent, setWastedSpent] = useState(0);
  const [statusBanner, setStatusBanner] = useState<{
    type: 'error' | 'success' | 'surrender';
    text: string;
  } | null>(null);
  const [surrendered, setSurrendered] = useState(false);
  const [solvedNow, setSolvedNow] = useState(false);

  const currentCase = useMemo(
    () => blindCases.find((c) => c.id === selectedId) ?? blindCases[0],
    [blindCases, selectedId]
  );

  const options = useMemo(
    () => (currentCase ? (REPAIR_OPTIONS_BY_CASE[currentCase.id] ?? []) : []),
    [currentCase]
  );

  if (casesLoading) {
    return <PageSkeleton />;
  }

  if (casesError || !currentCase) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-rose-500/40 rounded-2xl p-8 text-center space-y-3">
        <h1 className="text-xl font-extrabold">Кейсы симулятора не загрузились</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {casesError ?? 'Список слепых кейсов пуст.'}
        </p>
      </div>
    );
  }

  const selectCase = (id: string) => {
    setSelectedId(id);
    setDtcOpen(false);
    setLiveDataOpen(false);
    setOpenedMeasurements([]);
    setTriedWrongIds([]);
    setWastedSpent(0);
    setStatusBanner(null);
    setSurrendered(false);
    setSolvedNow(false);
  };

  const revealMeasurement = (idx: number) => {
    setOpenedMeasurements((prev) => (prev.includes(idx) ? prev : [...prev, idx]));
  };

  const handleChooseRepair = (option: RepairOption) => {
    if (solvedNow || surrendered || triedWrongIds.includes(option.id)) return;

    if (!option.isCorrect) {
      const nextWasted = wastedSpent + option.price;
      setWastedSpent(nextWasted);
      setTriedWrongIds((prev) => [...prev, option.id]);
      setStatusBanner({
        type: 'error',
        text: `Не помогло! Клиент вернулся с той же жалобой. Списано ${option.price.toLocaleString('ru-RU')} ₽. ${option.failReason}`,
      });
      return;
    }

    const cleanFix = triedWrongIds.length === 0;
    const rewardXp = cleanFix ? 80 : 35;
    const bonus = cleanFix ? 4000 : 1500;
    recordCaseResult(currentCase.id, { solved: true, cleanFix, spent: wastedSpent }, rewardXp);
    setSolvedNow(true);
    setStatusBanner({
      type: 'success',
      text: cleanFix
        ? `Точный ремонт с 1-й попытки! Премия +${bonus.toLocaleString('ru-RU')} ₽ и +${rewardXp} XP. Клиент доволен!`
        : `Проблема устранена! Премия +${bonus.toLocaleString('ru-RU')} ₽ (за вычетом ${wastedSpent.toLocaleString('ru-RU')} ₽ на лишние детали) и +${rewardXp} XP.`,
    });
  };

  const handleSurrender = () => {
    setDtcOpen(true);
    setLiveDataOpen(true);
    setOpenedMeasurements(currentCase.measurements.map((_, idx) => idx));
    setSurrendered(true);
    setStatusBanner({
      type: 'surrender',
      text: 'Вы открыли эталонный разбор кейса (без начисления премии и XP).',
    });
  };

  const savedResult = state.solvedCases[currentCase.id];
  const liveBalance = Math.max(0, state.garageBalance - (solvedNow ? 0 : wastedSpent));
  const solvedCount = Object.values(state.solvedCases).filter((r) => r.solved).length;
  const cleanCount = Object.values(state.solvedCases).filter((r) => r.cleanFix).length;
  const showFullExplanation = solvedNow || surrendered;

  return (
    <div className="space-y-6">
      {/* Header & garage KPIs */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2.5">
            <Wrench className="w-6 h-6 text-amber-500" />
            Симулятор автосервиса «Почини с минимальным бюджетом»
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Открывайте диагностику пошагово и ставьте точный диагноз — каждая лишняя деталь бьёт по кассе бокса.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="px-4 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center gap-2.5">
            <Wallet className="w-5 h-5 text-emerald-500" />
            <div>
              <div className="text-[12px] text-slate-500 dark:text-slate-400">Баланс сервиса</div>
              <div className="font-extrabold text-sm">{liveBalance.toLocaleString('ru-RU')} ₽</div>
            </div>
          </div>

          <div className="px-4 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-rose-500" />
            <div>
              <div className="text-[12px] text-slate-500 dark:text-slate-400">Лишние запчасти</div>
              <div className="font-extrabold text-sm text-rose-500">
                {wastedSpent.toLocaleString('ru-RU')} ₽
              </div>
            </div>
          </div>

          <div className="px-4 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center gap-2.5">
            <Award className="w-5 h-5 text-amber-500" />
            <div>
              <div className="text-[12px] text-slate-500 dark:text-slate-400">Закрыто кейсов</div>
              <div className="font-extrabold text-sm">
                {solvedCount}/15 <span className="text-xs text-emerald-500">({cleanCount} чисто)</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 15 Cases selector strip */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
        <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
          Выберите заказ-наряд (15 «слепых» кейсов)
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-15 gap-2">
          {blindCases.map((c) => {
            const active = c.id === currentCase.id;
            const res = state.solvedCases[c.id];
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => selectCase(c.id)}
                className={`py-2 px-2 rounded-xl border text-xs font-bold transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                  active
                    ? 'bg-sky-500 text-white border-sky-500 shadow-sm'
                    : res?.cleanFix
                      ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-600 dark:text-emerald-400'
                      : res?.solved
                        ? 'bg-amber-500/10 border-amber-500/40 text-amber-600 dark:text-amber-400'
                        : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 hover:border-sky-400'
                }`}
              >
                <span>#{c.number}</span>
                <span className="text-[11px] font-normal opacity-80">
                  {res?.cleanFix ? 'Чисто' : res?.solved ? 'Решён' : 'Новый'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active case workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Left 3 cols: Complaint + Step-by-step diagnostics */}
        <div className="lg:col-span-3 space-y-4">
          {/* Vehicle card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 text-xs font-bold">
                Заказ-наряд #{currentCase.number}
              </div>
              {savedResult?.solved && (
                <span className="text-xs font-semibold text-emerald-500">
                  {savedResult.cleanFix
                    ? 'Ранее решён с 1-й попытки'
                    : `Ранее решён (потери: ${savedResult.spent.toLocaleString('ru-RU')} ₽)`}
                </span>
              )}
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                Жалоба клиента
              </div>
              <p className="text-base font-medium leading-relaxed">
                {renderFormattedText(currentCase.complaint)}
              </p>
            </div>
          </div>

          {/* Коды DTC */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 font-bold text-sm">
                <Cpu className="w-4 h-4 text-sky-500" />
                Шаг 1. Диагностический сканер (DTC)
              </div>
              {!dtcOpen && (
                <button
                  type="button"
                  onClick={() => setDtcOpen(true)}
                  className="px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  1. Подключить сканер (DTC)
                </button>
              )}
            </div>
            {dtcOpen && (
              <div className="mt-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 text-sm leading-relaxed">
                {renderFormattedText(currentCase.dtc)}
              </div>
            )}
          </div>

          {/* Live Data */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 font-bold text-sm">
                <Activity className="w-4 h-4 text-emerald-500" />
                Шаг 2. Параметры в реальном времени (Live Data)
              </div>
              {!liveDataOpen && (
                <button
                  type="button"
                  onClick={() => setLiveDataOpen(true)}
                  className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  2. Открыть Live Data
                </button>
              )}
            </div>
            {liveDataOpen && (
              <div className="mt-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 text-sm leading-relaxed">
                {renderFormattedText(currentCase.liveData)}
              </div>
            )}
          </div>

          {/* Замеры */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold text-sm">
                <Gauge className="w-4 h-4 text-amber-500" />
                Шаг 3. Инструментальные замеры ({openedMeasurements.length}/{currentCase.measurements.length})
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Открывайте по одному замеру
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {currentCase.measurements.map((_, idx) => {
                const opened = openedMeasurements.includes(idx);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => revealMeasurement(idx)}
                    disabled={opened}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
                      opened
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-600 dark:text-emerald-400 cursor-default'
                        : 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/40 text-amber-600 dark:text-amber-400 cursor-pointer'
                    }`}
                  >
                    {opened ? `Замер №${idx + 1} выполнен ✓` : `Замерить №${idx + 1}`}
                  </button>
                );
              })}
            </div>

            {openedMeasurements.length > 0 && (
              <div className="space-y-2 pt-1">
                {currentCase.measurements.map((text, idx) =>
                  openedMeasurements.includes(idx) ? (
                    <div
                      key={idx}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 text-sm leading-relaxed"
                    >
                      <span className="font-bold text-amber-500 mr-2">Замер №{idx + 1}:</span>
                      {renderFormattedText(text)}
                    </div>
                  ) : null
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right 2 cols: Repair choices + Verdict */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold text-base">Выбрать ремонт и выставить счёт</h2>
              <button
                type="button"
                onClick={() => selectCase(currentCase.id)}
                className="text-xs text-slate-500 hover:text-sky-500 inline-flex items-center gap-1 cursor-pointer"
                title="Пройти кейс заново"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Сброс
              </button>
            </div>

            <div className="space-y-2.5">
              {options.map((opt) => {
                const triedWrong = triedWrongIds.includes(opt.id);
                const isWinnerHighlight = showFullExplanation && opt.isCorrect;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={triedWrong || showFullExplanation}
                    onClick={() => handleChooseRepair(opt)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all ${
                      isWinnerHighlight
                        ? 'bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                        : triedWrong
                          ? 'bg-rose-500/10 border-rose-500/40 text-slate-400 line-through cursor-not-allowed'
                          : showFullExplanation
                            ? 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 opacity-60 cursor-default'
                            : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 hover:border-sky-500 hover:bg-sky-500/5 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="text-sm font-semibold leading-snug">{opt.label}</span>
                      <span className="shrink-0 px-2 py-0.5 rounded-md bg-slate-200 dark:bg-slate-900 text-xs font-extrabold whitespace-nowrap">
                        {opt.price.toLocaleString('ru-RU')} ₽
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {statusBanner && (
              <div
                className={`p-3.5 rounded-xl border text-xs leading-relaxed flex items-start gap-2.5 ${
                  statusBanner.type === 'success'
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                    : statusBanner.type === 'error'
                      ? 'bg-rose-500/15 border-rose-500/40 text-rose-700 dark:text-rose-300'
                      : 'bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300'
                }`}
              >
                {statusBanner.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : statusBanner.type === 'error' ? (
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <HelpCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{statusBanner.text}</span>
              </div>
            )}

            {!showFullExplanation && (
              <button
                type="button"
                onClick={handleSurrender}
                className="w-full py-2.5 px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Eye className="w-4 h-4" />
                Сдаться и посмотреть разбор
              </button>
            )}
          </div>

          {showFullExplanation && (
            <div className="bg-white dark:bg-slate-900 border border-emerald-500/40 rounded-2xl p-5 space-y-3">
              <div className="font-extrabold text-sm text-emerald-500 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                Эталонный разбор диагноста
              </div>
              <div className="text-sm">
                <span className="font-bold text-slate-500 dark:text-slate-400">Диагноз: </span>
                {renderFormattedText(currentCase.diagnosis)}
              </div>
              <div className="text-sm leading-relaxed">
                <span className="font-bold text-slate-500 dark:text-slate-400">Логика отсечения: </span>
                {renderFormattedText(currentCase.logic)}
              </div>
              <div className="text-sm leading-relaxed p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25">
                <span className="font-bold text-emerald-600 dark:text-emerald-400">Первопричина: </span>
                {renderFormattedText(currentCase.rootCause)}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
