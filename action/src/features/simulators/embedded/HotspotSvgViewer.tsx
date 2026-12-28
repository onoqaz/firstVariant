import React, { useMemo, useState } from 'react';
import { CheckCircle2, Crosshair, HelpCircle, XCircle } from 'lucide-react';

export interface HotspotPin {
  id: string;
  x: number; // percent 0..100
  y: number; // percent 0..100
  label: string;
  norm: string;
  probeMode: string;
  faultHint: string;
}

export const HOTSPOT_PRESETS: Record<string, HotspotPin[]> = {
  'obd2-pinout': [
    { id: 'pin4', x: 35, y: 40, label: 'Pin 4 — Масса кузова (CGND)', norm: '< 0.1 В / < 0.5 Ω', probeMode: 'VDC / Ω', faultHint: 'Обрыв не даст сканеру включиться.' },
    { id: 'pin5', x: 43, y: 40, label: 'Pin 5 — Сигнальная масса (SGND)', norm: '< 0.05 В', probeMode: 'VDC', faultHint: 'Плохая масса даёт помехи на K-Line/CAN.' },
    { id: 'pin6', x: 51, y: 40, label: 'Pin 6 — CAN High (500 кбит/с)', norm: '2.5→3.5 В · 60 Ω с Pin 14', probeMode: 'Ω / Scope', faultHint: 'Если 120 Ω — обрыв одного терминатора.' },
    { id: 'pin14', x: 51, y: 63, label: 'Pin 14 — CAN Low', norm: '2.5→1.5 В · 60 Ω с Pin 6', probeMode: 'Ω / Scope', faultHint: 'При КЗ на Pin 6 омметр покажет ~1 Ω.' },
    { id: 'pin16', x: 70, y: 63, label: 'Pin 16 — Постоянный +12 В (кл. 30)', norm: '12.2–12.7 В всегда', probeMode: 'VDC', faultHint: 'Сначала проверь пред прикуривателя/OBD!' },
  ],
  'cop-pinouts': [
    { id: 'p1', x: 24, y: 49, label: 'Возможная функция — питание', norm: 'По OEM-схеме', probeMode: 'Архив питания', faultHint: 'Число контактов не задаёт назначение и пределы.' },
    { id: 'p2', x: 50, y: 49, label: 'Возможная функция — команда', norm: 'По OEM-схеме', probeMode: 'Архив команды', faultHint: 'Не подавать напряжение на неизвестный вход.' },
    { id: 'p3', x: 76, y: 49, label: 'Возможная функция — опора', norm: 'По OEM-схеме', probeMode: 'Архив опоры', faultHint: 'Силовая и сигнальная опоры могут различаться.' },
  ],
  'lsu49-pinout': [
    { id: 'ip', x: 22, y: 45, label: 'Pin 1 — Ток накачки (Ip)', norm: '−2…+2 мА', probeMode: 'Live Data', faultHint: 'По нему ЭБУ считает точную λ.' },
    { id: 'vm', x: 40, y: 45, label: 'Pin 2 — Вирт. масса (Vm)', norm: '~2.5 В', probeMode: 'VDC', faultHint: 'Обрыв сбивает всю калибровку.' },
    { id: 'htr', x: 60, y: 45, label: 'Pin 3/4 — Подогрев (ШИМ)', norm: '3–9 Ω холодный', probeMode: 'Ω / Scope', faultHint: 'Частая причина ошибок P0135/P0030.' },
    { id: 'trim', x: 78, y: 45, label: 'Pin 5 — Калибр. резистор', norm: 'Встроен в разъём!', probeMode: 'Ω', faultHint: 'Нельзя отрезать разъём и скручивать провода.' },
  ],
  'deutsch9-j1939': [
    { id: 'a', x: 32, y: 50, label: 'Pin A — Масса (GND)', norm: '0 В', probeMode: 'VDC', faultHint: 'Питание адаптера 24 В.' },
    { id: 'b', x: 50, y: 30, label: 'Pin B — +24 В (кл. 30)', norm: '24–28 В', probeMode: 'VDC', faultHint: 'Часто горит пред диагностического порта.' },
    { id: 'cd', x: 66, y: 55, label: 'Pin C / D — CAN J1939 (Y/G)', norm: '60 Ω между C и D', probeMode: 'Ω / Scope', faultHint: 'Скрутка жёлтого и зелёного проводов.' },
  ],
  'trailer-24n-24s': [
    { id: 'gnd', x: 30, y: 45, label: 'Pin 1 (белый) — Масса прицепа', norm: 'ΔU < 0.3 В', probeMode: 'mV ΔU', faultHint: 'Отвал вызывает «цветомузыку» в фонарях.' },
    { id: 'stop', x: 52, y: 45, label: 'Pin 4 (красный) — Стоп-сигналы', norm: '24 В при нажатии', probeMode: 'Контролька', faultHint: 'Проверяй в розетке тягача и на колодке прицепа.' },
    { id: 'abs', x: 72, y: 55, label: 'ISO 7638 — Силовой ABS прицепа', norm: '24 В / 30–40 А', probeMode: 'VDC', faultHint: 'Окисленные пины вешают EBS прицепа.' },
  ],
  'iso7638-ebs': [
    { id: 'pin1', x: 24, y: 36, label: 'Pin 1 — Силовой +24 В модуляторов (30 А)', norm: '24–28 В под нагрузкой', probeMode: 'VDC + тест лампой 21 Вт', faultHint: 'Окисление клеммы валит EBS при торможении.' },
    { id: 'pin2', x: 42, y: 28, label: 'Pin 2 — Питание ЭБУ прицепа (+24 В IGN)', norm: '24 В при зажигании', probeMode: 'VDC', faultHint: 'Нет питания — прицеп не выходит на связь.' },
    { id: 'pin3', x: 60, y: 36, label: 'Pin 3/4 — Масса ЭБУ и силовых клапанов (31)', norm: '< 0.3 В под нагрузкой', probeMode: 'ΔU (VDC)', faultHint: 'Подгоревшая масса вызывает ошибки всех клапанов.' },
    { id: 'pin5', x: 34, y: 66, label: 'Pin 5 — Контрольная лампа неисправности ABS', norm: 'Управляется массой', probeMode: 'VDC / контролька', faultHint: 'Обрыв оставит водителя без предупреждения.' },
    { id: 'pin6', x: 64, y: 66, label: 'Pin 6/7 — CAN ISO 11992 (CAN-H / CAN-L)', norm: '24 В дифф. шина прицепа', probeMode: 'Scope / Ω', faultHint: 'Не путать уровни ISO 11992 с обычным 5 В J1939!' },
  ],
  'doip-sgw': [
    { id: 'sgw', x: 40, y: 45, label: 'Шлюз SGW (Security Gateway)', norm: 'Фильтрует команды записи', probeMode: 'Scanner', faultHint: 'Ошибки читаются, но сброс/адаптация заблокированы.' },
    { id: 'eth', x: 68, y: 45, label: 'DoIP (Ethernet 100 Мбит/с)', norm: 'Пины 3, 11, 12, 13 OBD', probeMode: 'RJ45/ENET', faultHint: 'Используется для прошивки современных блоков.' },
  ],
  'headunit-pinout': [
    { id: 'bplus', x: 25, y: 45, label: 'B+ (жёлтый) — Постоянные 12 В', norm: '12.4 В всегда', probeMode: 'VDC', faultHint: 'При перепутывании с ACC сбрасываются настройки.' },
    { id: 'acc', x: 45, y: 45, label: 'ACC (красный) — Зажигание', norm: '12 В в ACC/IGN', probeMode: 'VDC', faultHint: 'Нельзя скручивать с B+ — высадит АКБ!' },
    { id: 'gnd', x: 62, y: 45, label: 'GND (чёрный) — Масса', norm: 'ΔU < 0.1 В', probeMode: 'mV ΔU', faultHint: 'Плохая масса даёт фон/писк в динамиках.' },
    { id: 'can', x: 79, y: 45, label: 'CAN-Box (UART/TX/RX)', norm: 'Пакеты кнопок руля', probeMode: 'Scanner/MCU', faultHint: 'Проверь профиль модели авто в настройках ГУ.' },
  ],
  'bmw-ista-connector': [
    { id: 'lock', x: 28, y: 42, label: 'Фиксатор и уплотнитель', norm: 'Цел, без влаги', probeMode: 'Осмотр', faultHint: 'Зелень в пинах — следствие треснутой резинки.' },
    { id: 'num', x: 55, y: 42, label: 'Нумерация пинов (сзади vs спереди)', norm: 'Зеркальная проверка', probeMode: 'Визуально', faultHint: 'Всегда уточняй вид в ISTA: со стороны проводов!' },
    { id: 'latch', x: 76, y: 58, label: 'Защёлка контакта (вторичный замок)', norm: 'Выдвигается до щелчка', probeMode: 'Экстрактор', faultHint: 'Не выдирай пин без снятия стопора.' },
  ],
  'connector-mirror': [
    { id: 'wire', x: 28, y: 48, label: 'Вид со стороны проводов', norm: 'Back-probe безопасно', probeMode: 'Игла', faultHint: 'Используй тонкий щуп со стороны резинки.' },
    { id: 'pin', x: 72, y: 48, label: 'Вид со стороны пинов (лицом)', norm: 'Зеркало к виду сзади', probeMode: 'Схема', faultHint: '90 % ошибок прозвонки — перепутано зеркало!' },
  ],
  'pushed-out-pin': [
    { id: 'back', x: 38, y: 48, label: 'Утопленный контакт («мама»)', norm: 'Заподлицо с остальными', probeMode: 'Осмотр / Pull-test', faultHint: 'Тестер упирается и звонит, а ответный «папа» не достаёт!' },
    { id: 'drag', x: 66, y: 48, label: 'Тест на разжим («Drag Test»)', norm: 'Упругое усилие удержания', probeMode: 'Тестовый пин', faultHint: 'Ослабленную ламель менять, а не мазать смазкой.' },
  ],
  'wire-colors-de-en': [
    { id: 'de', x: 30, y: 48, label: 'DIN/VAG (SW, BR, WS, GE, BL)', norm: 'BR = масса!', probeMode: 'Таблица', faultHint: 'В VAG коричневый — всегда масса, чёрный — +15.' },
    { id: 'jp', x: 52, y: 48, label: 'Asia (W-B, L, R, B)', norm: 'W-B = масса Toyota!', probeMode: 'Таблица', faultHint: 'Буква L означает синий (Blue), а не светлый.' },
    { id: 'us', x: 75, y: 48, label: 'USA (BLK, RED, DK BLU)', norm: 'BLK = масса', probeMode: 'Таблица', faultHint: 'DK = тёмный, LT = светлый оттенок.' },
  ],
  'drain-flood-risk': [
    { id: 'cowl', x: 35, y: 38, label: 'Дренаж жабо под стеклом', norm: 'Сухо, листвы нет', probeMode: 'Осмотр', faultHint: 'Забитый сток топит салонный блок и ЭБУ.' },
    { id: 'sunroof', x: 66, y: 48, label: 'Трубки люка и разъёмы в стойке', norm: 'Проход воды свободен', probeMode: 'Осмотр', faultHint: 'Следы солей и окисления в порогах.' },
  ],
  'hv-insulation': [
    { id: 'orange', x: 32, y: 48, label: 'Граница допуска HV', norm: 'Квалификация / процедура', probeMode: 'Учебное наблюдение', faultHint: 'Маркировка и выключение не доказывают отсутствие энергии. Не касаться HV и не измерять без допуска.' },
    { id: 'meg', x: 68, y: 48, label: 'Изоляция от корпуса', norm: 'Только OEM-условия', probeMode: 'Анализ отчёта', faultHint: 'Не использовать произвольное испытательное напряжение. Ом/В и кОм/В различаются в 1000 раз.' },
  ],
  'srs-airbag': [
    { id: 'yellow', x: 32, y: 48, label: 'SRS: критичные исполнительные элементы', norm: 'Нет универсального R', probeMode: 'Анализ статуса', faultHint: 'Не измерять пиропатрон, не подавать питание и не использовать имитаторы.' },
    { id: 'clock', x: 66, y: 48, label: 'Вращающееся соединение', norm: 'Процедура конкретной кассеты', probeMode: 'Учебная архитектура', faultHint: 'Не центрировать неизвестный шлейф и не проверять произвольные контакты SRS.' },
  ],
  'immo-bypass-zones': [
    { id: 'coil', x: 35, y: 48, label: 'Распознавание ключа', norm: 'Отчёт штатной функции', probeMode: 'Учебное наблюдение', faultHint: 'Нет распознавания не доказывает отказ конкретной детали; проверяются общие условия.' },
    { id: 'can', x: 68, y: 48, label: 'Подтверждение полномочий', norm: 'Право и согласованный объём', probeMode: 'Анализ отчёта', faultHint: 'Защищённые операции только уполномоченным сервисом. Без подтверждения — стоп.' },
  ],
  'tap-point-cheatsheet': [
    { id: 'p30', x: 25, y: 45, label: 'Клемма 30 (+12 В постоянно)', norm: 'Только через свой пред!', probeMode: 'VDC', faultHint: 'Пред ставь в 10–15 см от АКБ/источника.' },
    { id: 'p15', x: 52, y: 45, label: 'Клемма 15 (Зажигание)', norm: '12 В в IGN и START', probeMode: 'VDC', faultHint: 'Проверь, не пропадает ли при прокрутке стартера.' },
    { id: 'p31', x: 78, y: 45, label: 'Клемма 31 (Чистая масса)', norm: 'Штатный болт кузова', probeMode: 'mV ΔU', faultHint: 'Не вешай мощную массу на саморез в пластик!' },
  ],
  'srs-fake-resistor': [
    { id: 'res', x: 40, y: 48, label: 'Подозрение на имитацию SRS', norm: 'Лампа тухнет, но подушки нет!', probeMode: 'Осмотр жгута', faultHint: 'Не измерять инициаторы самостоятельно; направить на предусмотренный контроль.' },
    { id: 'lamp', x: 70, y: 48, label: 'Подозрение на маскировку статуса SRS', norm: 'Нет доказательства готовности', probeMode: 'Наблюдение', faultHint: 'Порядок самопроверки зависит от авто. Отсутствие лампы не доказывает безопасность.' },
  ],
  'flood-car-zones': [
    { id: 'seat', x: 32, y: 55, label: 'Болты и салазки под сиденьями', norm: 'Без рыжего налёта и ила', probeMode: 'Фонарик', faultHint: 'Свежая ржавчина на некрашеных кронштейнах.' },
    { id: 'sill', x: 66, y: 55, label: 'Жгуты и блоки в порогах / нише запаски', norm: 'Нет белых солей окисла', probeMode: 'Осмотр', faultHint: 'Зелень в клеммах блоков комфорта.' },
  ],
};

export function evaluateHotspotPick(
  presetId: string,
  targetId: string,
  pickedId: string
): { correct: boolean; message: string } {
  const pins = HOTSPOT_PRESETS[presetId] ?? [];
  const target = pins.find((p) => p.id === targetId);
  if (!target) return { correct: false, message: 'Точка не найдена.' };
  if (pickedId === targetId) {
    return { correct: true, message: `Верно! ${target.label} · ${target.norm}` };
  }
  return { correct: false, message: `Не то! Подсказка: ищи «${target.label}».` };
}

export interface HotspotSvgViewerProps {
  initialState?: Record<string, unknown>;
  fallbackSvg?: string;
  compact?: boolean;
}

export const HotspotSvgViewer: React.FC<HotspotSvgViewerProps> = ({
  initialState,
  fallbackSvg,
}) => {
  const presetId =
    typeof initialState?.preset === 'string' && initialState.preset in HOTSPOT_PRESETS
      ? initialState.preset
      : 'obd2-pinout';
  const pins = useMemo(() => HOTSPOT_PRESETS[presetId] ?? [], [presetId]);

  const [selectedId, setSelectedId] = useState<string>(pins[0]?.id ?? '');
  const [quizMode, setQuizMode] = useState(false);
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizResult, setQuizResult] = useState<{ correct: boolean; message: string } | null>(null);

  const selectedPin = useMemo(
    () => pins.find((p) => p.id === selectedId) ?? pins[0],
    [pins, selectedId]
  );
  const targetPin = pins[quizIdx % Math.max(1, pins.length)];

  const handlePinClick = (pinId: string) => {
    setSelectedId(pinId);
    if (quizMode && targetPin) {
      const res = evaluateHotspotPick(presetId, targetPin.id, pinId);
      setQuizResult(res);
      if (res.correct) {
        setTimeout(() => {
          setQuizIdx((i) => (i + 1) % pins.length);
          setQuizResult(null);
        }, 1100);
      }
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-sky-600 dark:text-sky-400">
          <Crosshair className="w-4 h-4" />
          <span>Интерактивная карта точек ({pins.length} шт.) — кликай по маркерам</span>
        </div>
        <button
          type="button"
          onClick={() => {
            setQuizMode((v) => !v);
            setQuizResult(null);
          }}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-extrabold border ${
            quizMode
              ? 'bg-amber-500 text-slate-950 border-amber-400'
              : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
          }`}
        >
          <HelpCircle className="w-3.5 h-3.5" />
          {quizMode ? 'Выйти из проверки' : 'Режим проверки'}
        </button>
      </div>

      {quizMode && targetPin && (
        <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/35 text-xs font-bold flex items-center justify-between gap-2">
          <span>
            Найди на схеме: <strong>{targetPin.label}</strong>
          </span>
          <span className="font-mono text-amber-600 dark:text-amber-400">
            {quizIdx + 1}/{pins.length}
          </span>
        </div>
      )}

      <div className="relative rounded-xl bg-white border border-slate-200 dark:border-slate-700 overflow-hidden">
        {fallbackSvg && (
          <img
            src={fallbackSvg}
            alt="Интерактивная схема с контрольными точками"
            className="w-full h-auto max-h-[460px] object-contain mx-auto block select-none"
          />
        )}
        {pins.map((pin, idx) => {
          const active = pin.id === selectedId;
          return (
            <button
              key={pin.id}
              type="button"
              onClick={() => handlePinClick(pin.id)}
              style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
              title={quizMode ? `Точка ${idx + 1}` : pin.label}
              className={`absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full text-xs font-black border-2 shadow-lg transition-transform ${
                active
                  ? 'bg-amber-500 text-slate-950 border-white scale-115 z-20'
                  : 'bg-sky-600/95 text-white border-white hover:scale-110 z-10'
              }`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>

      {quizResult && (
        <div
          className={`p-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 ${
            quizResult.correct
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/35 text-rose-700 dark:text-rose-300'
          }`}
        >
          {quizResult.correct ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <XCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{quizResult.message}</span>
        </div>
      )}

      {selectedPin && !quizMode && (
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-1.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-extrabold text-sm text-slate-900 dark:text-slate-100">
              {selectedPin.label}
            </span>
            <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-700 dark:text-sky-300 font-mono font-bold">
              {selectedPin.probeMode} · {selectedPin.norm}
            </span>
          </div>
          <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
            <strong>Подсказка диагноста:</strong> {selectedPin.faultHint}
          </p>
        </div>
      )}
    </div>
  );
};
