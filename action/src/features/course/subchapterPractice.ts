import { matchContextualSimulator } from '../simulators/ContextualSimulatorCard';

export interface SubchapterPracticeItem {
  id: string;
  title: string;
  reason: string;
  badge: string;
  to: string;
  external?: boolean;
}

function withFromModule(route: string, moduleId: string): string {
  const sep = route.includes('?') ? '&' : '?';
  return `${route}${sep}fromModule=${encodeURIComponent(moduleId)}`;
}

export function getSubchapterPractice(
  moduleId: string,
  chapterTitle: string,
  chapterContent: string
): SubchapterPracticeItem[] {
  const text = `${chapterTitle} ${chapterContent}`.toLowerCase();
  const titleLow = chapterTitle.toLowerCase();
  const inlineSimTab = matchContextualSimulator(moduleId, chapterTitle, chapterContent)?.tab ?? null;
  const items: SubchapterPracticeItem[] = [];

  const push = (item: SubchapterPracticeItem) => {
    if (items.some((x) => x.id === item.id)) return;
    if (items.length >= 2) return;
    items.push({
      ...item,
      to: item.external ? item.to : withFromModule(item.to, moduleId),
    });
  };

  if(moduleId==='44') {
    push({id:'m44-trims',title:'Тренажёр STFT/LTFT: две записи',reason:'Сравни валидные данные, независимый отчёт и границы выводов.',badge:'STFT/LTFT',to:'/fuel-trims'});
    return items;
  }
  if(moduleId==='43') {
    push({id:'m43-scope',title:'Веб-осциллограф: чтение сигналов',reason:'Сопоставь тип сигнала, опору и временную разметку; не принимай индекс зубьев за ВМТ.',badge:'Осциллограф',to:'/scope'});
    return items;
  }
  if(moduleId==='45') {
    push({id:'m45-scope',title:'Веб-осциллограф: пропуски и компрессия',reason:'Сопоставь вторичку, ток и условия режима; не отключай защиту катализатора.',badge:'Осциллограф',to:'/scope'});
    return items;
  }
  if(moduleId==='46') {
    push({id:'m46-scope',title:'Веб-осциллограф: CKP + CMP + OCV',reason:'Проверяй базовую синхронизацию при подтверждённом OCV = 0%, затем активный отклик.',badge:'Осциллограф',to:'/scope'});
    return items;
  }
  if(moduleId==='47') {
    push({id:'m47-trims',title:'Тренажёр коррекций: связь VE и STFT',reason:'Сопоставь нагрузку, воздух и топливные коррекции в двух валидных режимах.',badge:'VE / STFT',to:'/fuel-trims'});
    return items;
  }
  if(moduleId==='48') {
    push({id:'m48-scope',title:'Веб-осциллограф: чтение фронтов тока',reason:'Отработай анализ наклона, пульсаций и масштабирования развёртки.',badge:'Осциллограф',to:'/scope'});
    return items;
  }
  if(moduleId==='49') {
    push({id:'m49-trims',title:'Тренажёр коррекций: режимы и валидность',reason:'Отделяй неактивный/замороженный параметр от нуля и проверяй статус контура.',badge:'OBD / Контур',to:'/fuel-trims'});
    return items;
  }
  if(moduleId==='50') {
    push({id:'m50-scope',title:'Веб-осциллограф: цифровые импульсы SENT',reason:'Оценивай микросекундные интервалы и фронты, не доверяя усреднению мультиметра.',badge:'Осциллограф',to:'/scope'});
    return items;
  }
  if(moduleId==='51') {
    push({id:'m51-scope',title:'Веб-осциллограф: анализ сигналов и частот',reason:'Связывай частоту пика с порядками вращения E0.5/E1/E2 и T1.',badge:'Осциллограф',to:'/scope'});
    return items;
  }
  if(moduleId==='52') {
    push({id:'m52-trims',title:'Тренажёр коррекций: влияние ГБО на LTFT',reason:'Отделяй сдвиг карты и утечку газа от бензиновых форсунок.',badge:'ГБО / LTFT',to:'/fuel-trims'});
    return items;
  }
  // Specific module-level high-precision matches first
  if (moduleId === '02' && /стартер|втягивающ|пуск/i.test(titleLow)) {
    push({
      id: 'starter-3d',
      title: '3D-разрез стартера и втягивающего реле',
      reason: 'Покрути разрез, сравни исправный пуск и «пулемётные щелчки» при севшей АКБ.',
      badge: '3D-разрез',
      to: '/models-3d/automotive-starter.html',
      external: true,
    });
  }
  if (moduleId === '02' && /генератор|система зарядки|регулятор/i.test(titleLow)) {
    push({
      id: 'alternator-3d',
      title: '3D-разрез генератора, диодного моста и LIN-регулятора',
      reason: 'Покрути разрез, сравни норму, пробой диода (пульсации AC) и режим «умного» LIN-регулятора.',
      badge: '3D-разрез',
      to: '/models-3d/automotive-alternator.html',
      external: true,
    });
  }

  // Contextual simulators (circuit, relay, 3-phase motor)
  if (
    inlineSimTab !== 'motor' &&
    ((moduleId === '34' && /физик|классифик|диагностик|практич/i.test(titleLow)) ||
      /электродвигател|bldc|скольжен|заклиниван|крутящ.*момент/i.test(titleLow))
  ) {
    push({
      id: 'sim-motor',
      title: 'Симулятор трёхфазного электродвигателя',
      reason: 'Покрути ток, КПД и обороты вала: сравни номинальный режим и заклинивание (0 об/мин).',
      badge: 'Симулятор',
      to: '/simulators?tab=motor',
    });
  }

  if (
    inlineSimTab !== 'relay' &&
    /реле|85[–-]86|30[–-]87|порог срабатыван|блокировк|обогрев.*стекл/i.test(titleLow)
  ) {
    push({
      id: 'sim-relay',
      title: 'Симулятор реле (85–86 → 30–87)',
      reason: 'Проверь порог срабатывания катушки, КЗ обмотки и переключение силовой цепи.',
      badge: 'Симулятор',
      to: '/simulators?tab=relay',
    });
  }

  if (
    inlineSimTab !== 'circuit' &&
    /сечени.*провод|падени.*напряж|предохранител|24\s*в|розжиг.*автоном|циклограмм.*запуск|стандарт.*монтаж|математик/i.test(
      titleLow
    )
  ) {
    push({
      id: 'sim-circuit',
      title: 'Симулятор автомобильной цепи (ΔU и пред)',
      reason: 'Задай длину, сечение провода и сопротивление — проверь падение напряжения и порог КЗ.',
      badge: 'Симулятор',
      to: '/simulators?tab=circuit',
    });
  }

  if (/утечк|ток покоя|паразитн|спящ|милливольт|мв.*пред/i.test(text)) {
    push({
      id: 'hunt-leak',
      title: 'Охота за утечкой тока по шунту предохранителя (мВ)',
      reason: 'Отработай поиск цепи-вампира без сброса блоков и снятия клеммы АКБ.',
      badge: 'Охота',
      to: '/hunt',
    });
    push({
      id: 'car3d-m4',
      title: '3D-бокс: Утечка тока в режиме сна (BCM)',
      reason: 'Переключи мультиметр в mV DC и локализуй нештатный потребитель на 3D-машине.',
      badge: '3D-бокс',
      to: '/car-3d?mission=m4-parasitic-bcm',
    });
  }

  if (/падени|voltage drop|косичк|плохая масса|просадк|стартер.*крутит/i.test(text)) {
    push({
      id: 'car3d-m1',
      title: '3D-бокс: Стартер еле крутит (масса ДВС ΔU)',
      reason: 'Померяй реальную просадку ΔU на окисленной массе двигателя под нагрузкой.',
      badge: '3D-бокс',
      to: '/car-3d?mission=m1-engine-ground',
    });
    push({
      id: 'probe-vdrop',
      title: 'Мультиметр на схеме: поиск плохой массы',
      reason: 'Сравни замер в покое и под нагрузкой на виртуальной цепи.',
      badge: 'Мультиметр',
      to: '/probe',
    });
  }

  if (/stft|ltft|коррекц|подсос|вкг|pcv|egr|бедн|богат|p0171|p0172/i.test(text)) {
    push({
      id: 'fuel-trims',
      title: 'Тренажёр STFT / LTFT: подсос vs бензонасос',
      reason: 'Сравни коррекции на холостом ходу и 3000 об/мин и распознай причину смеси.',
      badge: 'STFT/LTFT',
      to: '/fuel-trims',
    });
  }

  if (/can[- ]?[hl]|lin\b|терминатор|120\s*ом|60\s*ом|витая пара|u01\d{2}|can-fd|doip/i.test(text)) {
    push({
      id: 'hunt-can',
      title: 'Охота на неисправности CAN-шины',
      reason: 'Замерь сопротивление 60/120 Ом и найди блок, положивший дифференциальную пару.',
      badge: 'Охота CAN',
      to: '/hunt',
    });
    push({
      id: 'scope-can',
      title: 'Веб-осциллограф: сигналы CAN и LIN',
      reason: 'Посмотри зеркальность CAN-H / CAN-L и реакцию на КЗ или отсутствие терминатора.',
      badge: 'Осциллограф',
      to: '/scope',
    });
  }

  if (
    /осциллограф|вторичн|cop\b|dis\b|дпкв|дпрв|px\b|dx\b|css\b|elpower|катализатор|p0420|дк1|дк2|лямбд|компресс/i.test(
      text
    )
  ) {
    push({
      id: 'scope',
      title: 'Веб-осциллограф: живые сигналы и скрипты',
      reason: 'Закрепи чтение осциллограммы по текущей теме (искры, ГРМ, Px, ДК1+ДК2).',
      badge: 'Осциллограф',
      to: '/scope',
    });
  }

  if (/ошибк.*автоэлектр|факап|srs|пиропатрон|пьезо|жучок|30\s*а|24\s*в|clockspring|безопасност/i.test(titleLow) || moduleId === '19') {
    push({
      id: 'mistakes',
      title: 'Полигон ошибок: безопасный разбор ошибок',
      reason: 'Отработай безопасный протокол без риска спалить ЭБУ, проводку или подушку.',
      badge: 'Полигон',
      to: '/mistakes',
    });
  }

  if (/din\s*72552|elsawin|ewd|toyota|honda|hyundai|ford|chrysler|зеркал|распиновк|схем/i.test(titleLow) || ['18', '22', '23', '24'].includes(moduleId)) {
    push({
      id: 'xray',
      title: 'Схемы X-Ray: 3 школы и зеркало разъёма',
      reason: 'Сравни DIN, Toyota EWD и Ford Power Distribution и потренируй разворот фишки.',
      badge: 'X-Ray',
      to: '/xray',
    });
  }

  if (/вентилятор|кипит|охлажден|кондиционер|a\/c|перегрев/i.test(text)) {
    push({
      id: 'car3d-m3',
      title: '3D-бокс: Вентилятор молчит, мотор кипит',
      reason: 'Пройди цепочку питания и разъёма вентилятора на 3D-машине.',
      badge: '3D-бокс',
      to: '/car-3d?mission=m3-fan-corrosion',
    });
  }

  if (/бензонасос|не схватыва|половинн|half-split|6 шагов/i.test(text)) {
    push({
      id: 'car3d-m2',
      title: '3D-бокс: Крутит, но не схватывает (насос)',
      reason: 'Примени метод половинного деления к цепи предохранителя F3 и насоса.',
      badge: '3D-бокс',
      to: '/car-3d?mission=m2-fuel-fuse',
    });
  }

  if (/нет связи|главн.*реле|архитектур.*эбу|k1/i.test(text)) {
    push({
      id: 'car3d-m5',
      title: '3D-бокс: Нет связи с ЭБУ (реле K1)',
      reason: 'Проверь клеммы 30 и 87 главного реле и верни питание блоку управления.',
      badge: '3D-бокс',
      to: '/car-3d?mission=m5-efi-relay',
    });
  }

  if (/закон ома|кирхгоф|делител|pull-up|ntc|реле|стенд|лабораторн|мультиметр/i.test(text)) {
    push({
      id: 'workbench',
      title: 'Домашний стенд: опыты на столе (ЛБП + H4)',
      reason: 'Проверь теорию этой подглавы вживую на виртуальном стенде с приборами.',
      badge: 'Стенд',
      to: '/workbench',
    });
    push({
      id: 'probe',
      title: 'Мультиметр на схеме: замеры U, I, R',
      reason: 'Закрепи постановку щупов и интерпретацию показаний в разных режимах.',
      badge: 'Мультиметр',
      to: '/probe',
    });
  }

  if (/предпродаж|покупк|профилактик|сезонн|чек-лист|чеклист|осмотр б\/у/i.test(text) || ['31', '32', '33'].includes(moduleId)) {
    push({
      id: 'tools',
      title: 'Полевой режим (PWA): чек-листы и шпаргалки',
      reason: 'Потренируйся с интерактивными чек-листами ревизии и справочниками мастера.',
      badge: 'Полевой',
      to: '/tools',
    });
  }

  if (/кейс|алгоритм|проект|tsb|бизнес|турбо|наддув|опрессов/i.test(titleLow) || ['16', '20', '30'].includes(moduleId)) {
    push({
      id: 'garage-sim',
      title: 'Симулятор бокса: слепые диагностические кейсы',
      reason: 'Реши реальные жалобы клиентов с бюджетом и ценой лишних замен.',
      badge: 'Бокс',
      to: '/garage-sim',
    });
  }

  if (/фара|освещен|габарит|ближн|дальний/i.test(text)) {
    push({
      id: 'car3d-free',
      title: '3D-стенд: эксперименты с фарами и массой кузова',
      reason: 'Проверь работу освещения и влияние окисленного болта массы G100.',
      badge: '3D-стенд',
      to: '/car-3d?mission=free',
    });
  }

  // Fallback by module so EVERY confirmed subchapter always offers relevant hands-on practice
  if (items.length === 0) {
    const byModule: Record<string, SubchapterPracticeItem> = {
      '22': { id: 'fb-scope', title: 'Веб-осциллограф: зажигание COP', reason: 'Сравни исправную и пробитую катушку по форме сигнала.', badge: 'Осциллограф', to: '/scope' },
      '23': { id: 'fb-trims', title: 'Тренажёр STFT / LTFT', reason: 'Отработай диагностику бедной и богатой смеси.', badge: 'STFT/LTFT', to: '/fuel-trims' },
      '06': { id: 'fb-probe', title: 'Мультиметр на схеме: ближний свет', reason: 'Найди обрыв и падение напряжения в цепи фар.', badge: 'Мультиметр', to: '/probe' },
      '07': { id: 'fb-probe6', title: 'Мультиметр на схеме: цепи кузова', reason: 'Закрепи проверку питания и масс нагруженных цепей.', badge: 'Мультиметр', to: '/probe' },
      '09': { id: 'fb-m3', title: '3D-бокс: перегрев и вентилятор', reason: 'Проверь цепь охлаждения на 3D-машине.', badge: '3D-бокс', to: '/car-3d?mission=m3-fan-corrosion' },
      '32': { id: 'fb-mist', title: 'Полигон ошибок: безопасность SRS / HV', reason: 'Проверь правила безопасного обращения с высоковольтными и SRS-цепями.', badge: 'Полигон', to: '/mistakes' },
      '03': { id: 'fb-wb', title: 'Домашний стенд: проверка цепей и нагрузок', reason: 'Закрепи практические навыки замеров на столе.', badge: 'Стенд', to: '/workbench' },
      '28': { id: 'fb-trims25', title: 'Тренажёр STFT / LTFT: воздух и топливо', reason: 'Сравни показания MAF/MAP и коррекций под нагрузкой.', badge: 'STFT/LTFT', to: '/fuel-trims' },
      '29': { id: 'fb-scope26', title: 'Веб-осциллограф: скрипты Px и ГРМ', reason: 'Покрути пресеты мотор-тестера и найди дефект.', badge: 'Осциллограф', to: '/scope' },
      '30': { id: 'fb-scope27', title: 'Веб-осциллограф: ДК1 + ДК2 (P0420)', reason: 'Сравни живой и мёртвый катализатор на графике.', badge: 'Осциллограф', to: '/scope' },
      '08': { id: 'fb-motor34', title: 'Симулятор трёхфазного электродвигателя', reason: 'Сравни подводимую мощность, момент, скольжение и режим клина 0 об/мин.', badge: 'Симулятор', to: '/simulators?tab=motor' },
      '33': { id: 'fb-sim35', title: 'Симулятор автомобильной цепи (24 В)', reason: 'Проверь падение напряжения и загрузку предохранителя на длинных жгутах.', badge: 'Симулятор', to: '/simulators?tab=circuit' },
      '34': { id: 'fb-sim36', title: 'Симулятор реле (подогревы 12/24 В)', reason: 'Отработай схему подключения мощной нагрузки через контакты 30–87.', badge: 'Симулятор', to: '/simulators?tab=relay' },
      '26': { id: 'fb-tools37', title: 'Полевой режим: чек-листы адаптаций и ТО', reason: 'Используй шпаргалки и полевые чек-листы при обслуживании автомобиля.', badge: 'Полевой', to: '/tools' },
      '24': { id: 'fb-fuel38', title: 'Тренажёр коррекций STFT/LTFT и MAP', reason: 'Проверь, как подсос воздуха и падение разрежения двигают MAP и топливные коррекции.', badge: 'Тренажёр', to: '/fuel-trims' },
    };
    const fallback = byModule[moduleId] ?? {
      id: 'fb-garage',
      title: 'Симулятор бокса: слепые кейсы диагностики',
      reason: 'Примени логику подглавы на реальной диагностической ситуации.',
      badge: 'Бокс',
      to: '/garage-sim',
    };
    push(fallback);
  }

  return items;
}
