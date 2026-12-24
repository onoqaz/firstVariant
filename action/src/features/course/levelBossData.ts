export interface LevelBossStep {
  id: string;
  moduleTag: string;
  title: string;
  dataLines: { label: string; value: string; tone?: 'neutral' | 'bad' | 'warn' | 'good' }[];
  prompt: string;
  options: {
    id: string;
    label: string;
    isCorrect: boolean;
    feedback: string;
  }[];
}

export interface LevelBossCase {
  level: 1 | 2 | 3;
  title: string;
  car: string;
  modulesCovered: string[];
  story: string;
  rewardXp: number;
  rewardRub: number;
  steps: LevelBossStep[];
}

export const LEVEL_BOSS_CASES: Record<1 | 2 | 3, LevelBossCase> = {
  1: {
    level: 1,
    title: 'Комплексный экзамен Уровня 1: «После кузовного ремонта»',
    car: 'Skoda Octavia A7 1.6 MPI (2015) · 162 000 км',
    modulesCovered: ['М01', 'М02', 'М04', 'М22'],
    story:
      'Клиент забрал машину с покраски морды: стартер еле крутит, за 3 дня садится АКБ, горит P0171, а мастер-кузовщик утверждает, что «провода все прикрутил». Разбери все 4 проблемы за один визит!',
    rewardXp: 150,
    rewardRub: 7500,
    steps: [
      {
        id: 'b1-s1',
        moduleTag: 'М01 · Voltage Drop',
        title: 'Шаг 1: Просадка при пуске',
        dataLines: [
          { label: 'АКБ при прокрутке', value: '11.3 В', tone: 'good' },
          { label: 'ΔU АКБ(−) → ДВС', value: '3.6 В', tone: 'bad' },
          { label: 'Ток стартера', value: '190 А', tone: 'neutral' },
        ],
        prompt: 'Что вызвало вялый пуск после покраски лонжерона?',
        options: [
          { id: 'a', label: 'Шпильку массы G100 прикрутили поверх свежей краски — ΔU = 3.6 В!', isCorrect: true, feedback: 'Точно! 3.6 В × 190 А = 684 Вт нагрева. Зачисти посадочную площадку до металла и защити снаружи!' },
          { id: 'b', label: 'Умерла новая АКБ', isCorrect: false, feedback: 'На самой АКБ при прокрутке 11.3 В — батарея полностью живая!' },
          { id: 'c', label: 'Пора менять стартер', isCorrect: false, feedback: 'Новый стартер точно так же потеряет 3.6 В на окрашенной шпильке массы.' },
        ],
      },
      {
        id: 'b1-s2',
        moduleTag: 'М02 · Утечка тока',
        title: 'Шаг 2: Села батарея за 3 дня',
        dataLines: [
          { label: 'Ток покоя (машина спит)', value: '340 мА', tone: 'bad' },
          { label: 'ΔU на F12 (15 A Mini)', value: '1.88 мВ', tone: 'bad' },
          { label: 'Остальные преды', value: '0.00–0.02 мВ', tone: 'good' },
        ],
        prompt: 'Какой вывод без снятия клеммы АКБ?',
        options: [
          { id: 'a', label: 'Сбросить ошибки и зарядить АКБ', isCorrect: false, feedback: 'Через 3 дня батарея снова сядет от утечки 340 мА!' },
          { id: 'b', label: 'Утечка идёт именно по цепи F12 (после кузовщины не уснула подсветка/модуль)', isCorrect: true, feedback: 'В точку! 1.88 мВ на шунте Mini 15 A ≈ 340 мА — отключай потребители только этой ветви.' },
        ],
      },
      {
        id: 'b1-s3',
        moduleTag: 'М04 · STFT / LTFT',
        title: 'Шаг 3: Ошибка P0171',
        dataLines: [
          { label: 'STFT + LTFT на ХХ', value: '+23%', tone: 'bad' },
          { label: 'STFT + LTFT на 3000 об', value: '+2%', tone: 'good' },
          { label: 'MAP на ХХ', value: '45 кПа (норма 31)', tone: 'warn' },
        ],
        prompt: 'Где искать причину бедной смеси?',
        options: [
          { id: 'a', label: 'Подсос воздуха во впуск после MAF (не надели шланг ВКГ/резонатор)', isCorrect: true, feedback: 'Браво! Классика подсоса: высокий плюс на ХХ и норма на 3000 об/мин.' },
          { id: 'b', label: 'Умирающий бензонасос', isCorrect: false, feedback: 'Насос беднит сильнее именно под оборотами/нагрузкой, а не на ХХ.' },
        ],
      },
      {
        id: 'b1-s4',
        moduleTag: 'М22 · Схема DIN 72552',
        title: 'Шаг 4: Перепутанные провода на фаре VAG',
        dataLines: [
          { label: 'Провод A', value: 'br 1.5 (коричневый)', tone: 'good' },
          { label: 'Провод B', value: 'sw 1.0 (чёрный)', tone: 'warn' },
        ],
        prompt: 'Кузовщик прикрутил чёрный провод (sw) на кузов — и сгорел пред! Почему?',
        options: [
          { id: 'a', label: 'В немецкой школе DIN чёрный (sw) = плюс зажигания (шина 15), а масса = коричневый (br, шина 31)!', isCorrect: true, feedback: 'Идеально! Финальный экзамен Уровня 1 сдан блестяще — машина уезжает без единого возврата!' },
          { id: 'b', label: 'У VAG не бывает коричневых проводов массы', isCorrect: false, feedback: 'Как раз наоборот: в VAG/BMW/MB коричневый (br) — это ВСЕГДА шина 31 (масса).' },
        ],
      },
    ],
  },
  2: {
    level: 2,
    title: 'Комплексный экзамен Уровня 2: «Гибрид после гаражного дооснащения»',
    car: 'Toyota RAV4 Hybrid (2019) · 118 000 км',
    modulesCovered: ['М10', 'М12', 'М13', 'М14'],
    story:
      'На гибридном RAV4 в гараже поставили сигнализацию и Android-ГУ, а заодно снимали руль. Итог: машина не спит, радиостанции сбрасываются, горит SRS/ESP и нужно безопасно залезть в силовой контур HV.',
    rewardXp: 150,
    rewardRub: 7500,
    steps: [
      {
        id: 'b2-s1',
        moduleTag: 'М10 · Допуск HV',
        title: 'Шаг 1: Обесточивание высоковольтной батареи',
        dataLines: [
          { label: 'Напряжение HV-шины', value: '245–350 В DC', tone: 'bad' },
          { label: 'Пауза после MSD', value: '10–15 мин', tone: 'warn' },
        ],
        prompt: 'Что обязательно сделать ПЕРЕД касанием оранжевого разъёма после снятия чеки MSD?',
        options: [
          { id: 'a', label: 'Выждать 10–15 минут и замерить 0 В DC мультиметром CAT III/IV в перчатках 1000 В', isCorrect: true, feedback: 'Точно! Без паузы и проверки 0 В на конденсаторах инвертора остаётся опасный заряд.' },
          { id: 'b', label: 'Сразу начать работу — чеку же вытащили', isCorrect: false, feedback: 'Смертельная ошибка: конденсаторы инвертора держат напряжение несколько минут!' },
        ],
      },
      {
        id: 'b2-s2',
        moduleTag: 'М12 · Сигнализация',
        title: 'Шаг 2: Утечка и периодический глохнущий насос',
        dataLines: [
          { label: 'Ток покоя с GSM-блоком', value: '265 мА', tone: 'bad' },
          { label: 'Скрутка в разрыве насоса', value: 'ΔU = 2.2 В', tone: 'bad' },
        ],
        prompt: 'Лучшее инженерное решение?',
        options: [
          { id: 'a', label: 'Удалить скрученное силовое реле (обжать ГМЛ+ТУТ), проверить спящий режим GSM/CAN-подключения', isCorrect: true, feedback: 'Верно! Силовую цепь насоса нельзя рвать дешёвой скруткой на скотч.' },
          { id: 'b', label: 'Поставить второй аккумулятор в багажник', isCorrect: false, feedback: 'Это не устраняет ни утечку, ни риск остановки на обгоне!' },
        ],
      },
      {
        id: 'b2-s3',
        moduleTag: 'М13 · Android-ГУ',
        title: 'Шаг 3: Сброс памяти и разряд АКБ',
        dataLines: [
          { label: 'Жёлтый (B+) при IGN OFF', value: '0.0 В', tone: 'bad' },
          { label: 'Красный (ACC) при IGN OFF', value: '12.4 В', tone: 'bad' },
        ],
        prompt: 'Как правильно перепиновать ISO?',
        options: [
          { id: 'a', label: 'Поменять B+ и ACC местами: жёлтый на постоянные 12 В (шина 30), красный на зажигание (ACC)', isCorrect: true, feedback: 'Идеально! Станции сохраняются, ГУ засыпает при выключении ключа.' },
          { id: 'b', label: 'Скрутить жёлтый и красный вместе на шину 30', isCorrect: false, feedback: 'Так ГУ никогда не уснёт и будет стабильно высаживать АКБ на 400–600 мА.' },
        ],
      },
      {
        id: 'b2-s4',
        moduleTag: 'М14 · Clockspring & SAS',
        title: 'Шаг 4: Ошибки SRS и ESP после снятия руля',
        dataLines: [
          { label: 'Угол SAS при ровных колёсах', value: '+358°', tone: 'bad' },
          { label: 'Кнопки KEY1', value: 'OL (обрыв)', tone: 'bad' },
        ],
        prompt: 'Что случилось со шлейфом?',
        options: [
          { id: 'a', label: 'Улитку собрали со смещением на оборот и порвали шлейф — менять в строгом нуле (±2.5 об.) и калибровать SAS', isCorrect: true, feedback: 'Блестяще! Экзамен Уровня 2 пройден!' },
          { id: 'b', label: 'Заменить рулевую рейку в сборе', isCorrect: false, feedback: 'Рейка здесь ни при чём — смещён на 358° именно датчик/шлейф!' },
        ],
      },
    ],
  },
  3: {
    level: 3,
    title: 'Комплексный экзамен Уровня 3: «Скрытые дефекты после перепродажи (Passat B8)»',
    car: 'VW Passat B8 2.0 TSI (2017) · 89 000 км (на щитке)',
    modulesCovered: ['М25', 'М26', 'М29', 'М30', 'М31'],
    story:
      'Клиент привёз на финальную профи-диагностику машину «в идеале, ошибок нет!». Проверь её сканером, мотор-тестером, логом наддува и выдай честное заключение.',
    rewardXp: 150,
    rewardRub: 7500,
    steps: [
      {
        id: 'b3-s1',
        moduleTag: 'М31 · Осмотр б/у',
        title: 'Шаг 1: Read-Only проверка OBD',
        dataLines: [
          { label: 'DTC cleared distance', value: '3 км', tone: 'bad' },
          { label: 'Readiness CAT / EVAP', value: 'INCOMPLETE', tone: 'bad' },
          { label: 'Пробег в блоке DSG', value: '196 000 км', tone: 'bad' },
        ],
        prompt: 'О чём прямо говорят эти 3 строки?',
        options: [
          { id: 'a', label: 'Ошибки стёрли прямо перед показом, а пробег скручен более чем вдвое', isCorrect: true, feedback: 'Точно! Всегда сверяй дубли пробега и мониторы Readiness.' },
          { id: 'b', label: 'Просто машина стояла в гараже зимой', isCorrect: false, feedback: 'Простой не меняет пробег в блоке DSG с 89 000 на 196 000 км!' },
        ],
      },
      {
        id: 'b3-s2',
        moduleTag: 'М29 · DTC Off',
        title: 'Шаг 2: «Ошибок 0», но воняет выхлопом',
        dataLines: [
          { label: 'Память DTC', value: '0 ошибок', tone: 'good' },
          { label: 'ДК2 после катализатора', value: 'Пила 0.1–0.85 В', tone: 'bad' },
          { label: 'CVN прошивки', value: 'Не совпадает с OEM', tone: 'bad' },
        ],
        prompt: 'Какой вывод делает профи-диагност?',
        options: [
          { id: 'a', label: 'В ЭБУ залита кривая прошивка с вырезанной маской ошибок (DTC Off)', isCorrect: true, feedback: 'Браво! Живые данные ДК2 и нештатный CVN мгновенно выдают затёртые ошибки.' },
          { id: 'b', label: 'Катализатор новый и отлично работает', isCorrect: false, feedback: 'На живом катализаторе ДК2 стоит ровно ~0.70 В!' },
        ],
      },
      {
        id: 'b3-s3',
        moduleTag: 'М26 · Мотор-тестер Px и ГРМ',
        title: 'Шаг 3: Вскрытие без разборки',
        dataLines: [
          { label: 'ДПКВ + ДПРВ', value: 'Сдвиг вправо на +9°', tone: 'bad' },
          { label: 'Px выхлоп', value: '1.1 бар (норма ≤ 0.4)', tone: 'bad' },
        ],
        prompt: 'Какие две дорогие проблемы доказала осциллограмма?',
        options: [
          { id: 'a', label: 'Растянута цепь ГРМ (+9° запаздывания) И забитый выпуск / оплавленный катализатор', isCorrect: true, feedback: 'Идеально! Цепь всегда сдвигает ДПРВ вправо, а Px сразу видит противодавление.' },
          { id: 'b', label: 'Только севшая батарейка в ключе', isCorrect: false, feedback: 'Обе находки — тяжёлые механические ремонты на 100+ тысяч ₽!' },
        ],
      },
      {
        id: 'b3-s4',
        moduleTag: 'М30 · Честный отчёт',
        title: 'Шаг 4: Итоговый вердикт клиенту',
        dataLines: [
          { label: 'Скрытые вложения', value: '≈ 180 000 ₽', tone: 'bad' },
          { label: 'Прозрачность истории', value: 'Скрутка + DTC Off', tone: 'bad' },
        ],
        prompt: 'Как оформить профессиональное заключение?',
        options: [
          { id: 'a', label: 'Приложить доказательства (Readiness, скрины Px, ДПКВ+ДПРВ, пробег DSG) и рекомендовать отказ от покупки', isCorrect: true, feedback: 'Мастер-эксперт! Финальный экзамен всего курса Уровня 3 пройден на 100%!' },
          { id: 'b', label: 'Написать устно «ну вроде едет, бери»', isCorrect: false, feedback: 'Профессионал всегда опирается на зафиксированные факты и замеры.' },
        ],
      },
    ],
  },
};
