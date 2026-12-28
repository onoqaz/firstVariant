export type LabId = 'lab1' | 'lab2' | 'lab3' | 'lab4' | 'lab5' | 'lab6';

export interface LabMeta {
  id: LabId;
  storeId: string;
  shortTitle: string;
  title: string;
  goal: string;
}

export const LABS: LabMeta[] = [
  {
    id: 'lab1',
    storeId: 'm21-lab-1',
    shortTitle: 'Лаб 1: Закон Ома и H4',
    title: 'Лабораторная №1: Закон Ома и лампа H4 (холодная vs горячая нить)',
    goal: 'Увидеть, почему холодная нить звонится как ~0.4 Ом, а под током ограничивает ток до ~4.5 А.',
  },
  {
    id: 'lab2',
    storeId: 'm21-lab-2',
    shortTitle: 'Лаб 2: Плохая масса',
    title: 'Лабораторная №2: Имитация «плохой массы» (Voltage Drop)',
    goal: 'Понять, почему на плюсе лампы честные +12.4 В, но она горит вполнакала из-за падения ΔU = I·R на массе.',
  },
  {
    id: 'lab3',
    storeId: 'm21-lab-3',
    shortTitle: 'Лаб 3: High vs Low-Side',
    title: 'Лабораторная №3: High-Side vs Low-Side управление реле',
    goal: 'Разобраться, почему в штатной схеме ЭБУ (Low-Side) на управляющем проводе в покое висит +12 В.',
  },
  {
    id: 'lab4',
    storeId: 'm21-lab-4',
    shortTitle: 'Лаб 4: Реверс 5-pin реле',
    title: 'Лабораторная №4: Два 5-контактных реле (87/87a) и реверс мотора',
    goal: 'Понять, почему в покое на обоих проводах мотора масса, и что будет, если нажать Вверх и Вниз одновременно.',
  },
  {
    id: 'lab5',
    storeId: 'm21-lab-5',
    shortTitle: 'Лаб 5: Делитель и NTC',
    title: 'Лабораторная №5: Делитель напряжения и эмуляция датчика NTC',
    goal: 'Увидеть, как ЭБУ переводит сопротивление термистора в вольты (U_сигн) и температуру.',
  },
  {
    id: 'lab6',
    storeId: 'm21-lab-6',
    shortTitle: 'Лаб 6: Pull-Up +5 В',
    title: 'Лабораторная №6: Pull-Up вход ЭБУ (+5 В через 10 кОм)',
    goal: 'Запомнить эталонные реакции входа ЭБУ на нормальный датчик, обрыв (5.00 В) и КЗ на массу (0.00 В).',
  },
];

export interface ValidatorCheckResult {
  status: 'idle' | 'ok' | 'warn' | 'err';
  message: string;
}

export function parseNumericInput(raw: string): number | null {
  const normalized = raw.trim().replace(',', '.');
  if (!normalized) return null;
  const val = Number(normalized);
  return Number.isFinite(val) ? val : null;
}

export function checkULamp(raw: string): ValidatorCheckResult {
  const v = parseNumericInput(raw);
  if (v === null) return { status: 'idle', message: '' };
  if (v >= 11.2 && v <= 13.4) {
    return {
      status: 'ok',
      message: `Отлично! ${v.toFixed(2)} В — реальное напряжение на горящей лампе H4 под нагрузкой ~4.5 А.`,
    };
  }
  if (v > 100) {
    return {
      status: 'warn',
      message: 'Похоже, вы ввели значение в милливольтах (мВ) или перепутали разряд! На лампе должно быть около 12.2 В.',
    };
  }
  if (v >= 0.2 && v <= 1.2) {
    return {
      status: 'warn',
      message: 'Это похоже на сопротивление холодной нити в Омах (0.3–0.5 Ом) или падение на проводе, а не напряжение питания лампы!',
    };
  }
  return {
    status: 'err',
    message: 'Вне допуска (ожидается 11.2–13.4 В при работе от БП/АКБ 12 В). Проверьте режим 20V DC и питание цепи.',
  };
}

export function checkDeltaUGnd(raw: string): ValidatorCheckResult {
  const v = parseNumericInput(raw);
  if (v === null) return { status: 'idle', message: '' };
  if (v >= 2.8 && v <= 5.8) {
    return {
      status: 'ok',
      message: `Верно! ΔU = ${v.toFixed(2)} В на резисторе 1–1.5 Ом при горящей H4. Норма на исправном авто < 0.10 В.`,
    };
  }
  if (v >= 11.0 && v <= 13.5) {
    return {
      status: 'warn',
      message: 'Вы измерили плюс лампы относительно АКБ! Для замера плохой массы поставьте красный щуп на МИНУСОВОЙ контакт лампы, а чёрный на минус АКБ.',
    };
  }
  if (v > 50) {
    return {
      status: 'warn',
      message: 'Перепутали Вольты и мВ! На плохой массе с резистором 1–1.5 Ом падает 3–5 Вольт (В), а не милливольт.',
    };
  }
  if (v >= 0 && v < 0.2) {
    return {
      status: 'warn',
      message: 'Слишком мало (< 0.2 В). Либо тумблер лампы выключен (нет тока — нет падения!), либо резистор 1–1.5 Ом не включён в минусовую ветку.',
    };
  }
  return {
    status: 'err',
    message: 'Ожидается 2.8–5.8 В (при резисторе 1–1.5 Ом и токе H4 ~3 А). Проверьте включение лампы и щупы.',
  };
}

export function checkUDivider(raw: string): ValidatorCheckResult {
  const v = parseNumericInput(raw);
  if (v === null) return { status: 'idle', message: '' };
  if (v >= 5.5 && v <= 6.7) {
    return {
      status: 'ok',
      message: `Точно! При равных плечах 1 кОм / 1 кОм от 12 В на средней точке ровно половина питания (${v.toFixed(2)} В).`,
    };
  }
  if (v >= 2.2 && v <= 2.8) {
    return {
      status: 'ok',
      message: `Принято (${v.toFixed(2)} В) — половина от опорных +5 В при равных плечах делителя!`,
    };
  }
  if (v > 500) {
    return {
      status: 'warn',
      message: 'Кажется, записано в милливольтах (например 6000 мВ вместо 6.0 В). Переключите мультиметр в режим Вольт (20V DC).',
    };
  }
  return {
    status: 'err',
    message: 'При равных плечах делителя (1 кОм / 1 кОм от 12 В) ожидается 5.5–6.7 В (или ~2.5 В от шины 5 В).',
  };
}

export function checkDeltaUFuse(raw: string): ValidatorCheckResult {
  const v = parseNumericInput(raw);
  if (v === null) return { status: 'idle', message: '' };
  if (v >= 0.7 && v <= 1.5) {
    return {
      status: 'ok',
      message: `Идеально! ${v.toFixed(2)} мВ на пределе 200 mV на предохранителе ATO 10А соответствует утечке ~120 мА!`,
    };
  }
  if (v > 0 && v <= 0.01) {
    return {
      status: 'warn',
      message: 'Вы ввели значение в Вольтах (например 0.001 В = 1.0 мВ)! Поле ожидает милливольты (мВ) — переведите прибор на предел 200 mV.',
    };
  }
  if (v >= 80 && v <= 160) {
    return {
      status: 'warn',
      message: 'Это похоже на ток в миллиамперах (~124 мА через резистор 100 Ом), а не падение в мВ на самом предохранителе!',
    };
  }
  return {
    status: 'err',
    message: 'Для предохранителя ATO 10А с нагрузкой 100 Ом (124 мА) ожидается 0.7–1.5 мВ. Проверьте предел 200 mV DC.',
  };
}

