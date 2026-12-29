// Source traceability for the 39 original Markdown modules plus M40–52. This records partial evidence, not certification.
export interface CourseModule{id:number;name:string;level:number;concepts:string;cases:string[];labs:string[];specializations?:string[];editorialReviewed?:boolean;next:string;file:string;sourceSha:string;question:string;questionSha:string}
export const COURSE_MODULES:CourseModule[]=[
  {
    "id": 1,
    "name": "Основы электричества",
    "level": 1,
    "concepts": "Закон Ома, последовательная цепь, падение под нагрузкой, подтяжка входа",
    "cases": [
      "L1-001",
      "L1-002",
      "L1-003",
      "L1-004"
    ],
    "labs": [],
    "next": "Стенд делителя, Pull-Up и выбор правильного режима прибора",
    "file": "Module_01_Основы_электричества.md",
    "sourceSha": "563e7071913b50cb7bd9f8f51d90da997f0f726f",
    "question": "Module_01_Основы_электричества_questions.md",
    "questionSha": "8759cd272afb9179a5b9cfeb07f4b096abb3eac8",
    "editorialReviewed": true
  },
  {
    "id": 2,
    "name": "Домашний стенд",
    "level": 1,
    "concepts": "Десять лабораторий: нить, масса, управление реле, делитель, подтяжка, ШИМ, скрытый обрыв, ток покоя",
    "cases": [
      "L1-001",
      "L1-002",
      "L1-004",
      "L1-018A",
      "L1-018B",
      "L1-015A",
      "L1-015B"
    ],
    "labs": [
      "scope"
    ],
    "next": "Учебная локализация скрытого обрыва в цепи и отдельный контроль нескольких путей.",
    "file": "Module_02_Домашний_стенд_и_лабораторные_работы.md",
    "sourceSha": "94a998943d91f5507135ef6af3c2f4428d899d0b",
    "question": "Module_02_Домашний_стенд_и_лабораторные_работы_questions.md",
    "questionSha": "771d1502bc1b24955826c0704e02404241c87b7f",
    "editorialReviewed": true
  },
  {
    "id": 3,
    "name": "Практические навыки и ремонт",
    "level": 3,
    "concepts": "Обжим и термоусадка, жгут, снятие компонентов, приёмка, документы и безопасность",
    "cases": [
      "L1-001",
      "L1-002",
      "L1-003"
    ],
    "labs": [],
    "next": "Виртуальный лоток ремонта разъёма, проверка после восстановления, согласование работ",
    "file": "Module_03_Практические_навыки_и_ремонт.md",
    "sourceSha": "cf6759c8c0e4f64f1239eb96574ab58f32459a9f",
    "question": "Module_03_Практические_навыки_и_ремонт_questions.md",
    "questionSha": "9914ad71241333008c5177140b3d1935141ef1d8",
    "editorialReviewed": true
  },
  {
    "id": 4,
    "name": "Эпичные ошибки",
    "level": 1,
    "concepts": "Ложная прозвонка, неплотный пин, неверный предохранитель, ненужная замена ЭБУ",
    "cases": [
      "L1-001",
      "L1-004",
      "L1-018A",
      "L1-018B"
    ],
    "labs": [],
    "next": "Слепой кейс: прозвонка в норме, под нагрузкой контакт неисправен",
    "file": "Module_04_Эпичные_ошибки_автоэлектриков.md",
    "sourceSha": "af68eb08ad3f3a37ab01477c5ad7c6703b21e25b",
    "question": "Module_04_Эпичные_ошибки_автоэлектриков_questions.md",
    "questionSha": "0ed06af374380e062c0b11f7a5baed2105f23b41",
    "editorialReviewed": true
  },
  {
    "id": 5,
    "name": "АКБ, пуск и зарядка",
    "level": 1,
    "concepts": "АКБ, нагрузочная характеристика, ток покоя и засыпание, генератор и пуск",
    "cases": [
      "L1-010",
      "L1-012",
      "L1-013",
      "L1-015A",
      "L1-015B",
      "L1-014A",
      "L1-014B"
    ],
    "labs": [],
    "next": "Учебная нагрузочная характеристика АКБ: заряд vs состояние",
    "file": "Module_05_Автомобильный_аккумулятор.md",
    "sourceSha": "518d615c0dbd5b925093428af0d96f19694eb090",
    "question": "Module_05_Автомобильный_аккумулятор_questions.md",
    "questionSha": "0f413fb39062774f31593debe71614d745e5b453",
    "editorialReviewed": true
  },
  {
    "id": 6,
    "name": "Освещение",
    "level": 1,
    "concepts": "Оптика, питание и масса, мерцание, реле, предохранитель",
    "cases": [
      "L1-001",
      "L1-002",
      "L1-003",
      "L1-004",
      "L1-018A",
      "L1-018B",
      "L1-014A",
      "L1-014B"
    ],
    "labs": [],
    "next": "Общая масса задних фонарей: взаимное мигание двух нагрузок",
    "file": "Module_06_Система_освещения.md",
    "sourceSha": "b30a68d7dd54f67a8149c9557b016f474c517871",
    "question": "Module_06_Система_освещения_questions.md",
    "questionSha": "44761f031cd674b3d57e50e012422d01281c942b"
  },
  {
    "id": 7,
    "name": "Электрооборудование кузова",
    "level": 1,
    "concepts": "Дворники и парковочный контакт, замки, жгуты дверей, стеклоподъёмники, BCM",
    "cases": [
      "L1-023",
      "L1-022B"
    ],
    "labs": [],
    "next": "Два одинаковых отказа стеклоподъёмника: провод в гофре и электрический мотор",
    "file": "Module_07_Электрооборудование_кузова.md",
    "sourceSha": "69a06ac7e03cac32fbe78ff59f1c81bb87551a6a",
    "question": "Module_07_Электрооборудование_кузова_questions.md",
    "questionSha": "0945f8685b27cc7f5c0ea4470255a081c1bf35b6"
  },
  {
    "id": 8,
    "name": "Электродвигатели",
    "level": 3,
    "concepts": "Противо-ЭДС, реверс, ток нагрузки, пульсации якоря, BLDC",
    "cases": [
      "L1-023",
      "L1-022B"
    ],
    "labs": [],
    "next": "Тест сравнительного тока: блокировка нагрузки vs потеря питания",
    "file": "Module_08_Электродвигатели_в_автомобиле_диагностика_и_ремонт.md",
    "sourceSha": "98c884325308eb6f1523db840c410b782bd07187",
    "question": "Module_08_Электродвигатели_в_автомобиле_диагностика_и_ремонт_questions.md",
    "questionSha": "037b40cb208f7ae73172edf0d8eddeef5a7f2f9d"
  },
  {
    "id": 9,
    "name": "Климат и вентиляция",
    "level": 3,
    "concepts": "Вентилятор, заслонки, датчики и условные контуры A/C",
    "cases": [],
    "labs": [],
    "next": "Вентилятор печки: пропавшая ступень vs мотор; давления только как модельные данные",
    "file": "Module_09_Кондиционирование_и_вентиляция.md",
    "sourceSha": "ffcf89b41c481396f704e8ee2213affb9d1ca86a",
    "question": "Module_09_Кондиционирование_и_вентиляция_questions.md",
    "questionSha": "e1cdb08da5216e07ecb5724ba50e7de69d47b6dd",
    "editorialReviewed": true
  },
  {
    "id": 10,
    "name": "Работа со схемами",
    "level": 3,
    "concepts": "Типы схем, DIN, разъёмы, питание/масса, цепочка от источника",
    "cases": [
      "L1-001",
      "L1-018A",
      "L1-023",
      "L1-022B"
    ],
    "labs": [],
    "next": "Интерактивный граф схемы с выбором пути и измерительных точек",
    "file": "Module_10_Работа_со_схемами.md",
    "sourceSha": "1af796e3760e66cfe04c88ad5b12b58c138843a7",
    "question": "Module_10_Работа_со_схемами_questions.md",
    "questionSha": "8da4a9703e95fdeebc0f99a251f729de215f46eb"
  },
  {
    "id": 11,
    "name": "Немецкая школа схем",
    "level": 3,
    "concepts": "DIN и вертикальные дорожки, узлы VAG, BMW, Mercedes",
    "cases": [],
    "labs": [],
    "next": "Одна вымышленная цепь в стиле дорожек и переходов между листами",
    "file": "Module_11_Схемы_немецкой_школы_VAG_BMW_Mercedes.md",
    "sourceSha": "a320ca2d3f99d542be06ccc6d011d889f3093dc8",
    "question": "Module_11_Схемы_немецкой_школы_VAG_BMW_Mercedes_questions.md",
    "questionSha": "0c4791c1c332fc2ffd2a3d3da89ec6a527b35acb"
  },
  {
    "id": 12,
    "name": "Японская и корейская школа схем",
    "level": 3,
    "concepts": "J/B, J/C, обозначения питания и массы, вид разъёма",
    "cases": [],
    "labs": [],
    "next": "Учебный разъём с зеркальным видом и ветвью общего питания",
    "file": "Module_12_Схемы_японской_и_корейской_школы_Toyota_Honda_Hyundai.md",
    "sourceSha": "b3ccde7050c6b35210962c6bd0f539ac043e6671",
    "question": "Module_12_Схемы_японской_и_корейской_школы_Toyota_Honda_Hyundai_questions.md",
    "questionSha": "b01a06b331650bff52fc7b767da1cce1deb60afd"
  },
  {
    "id": 13,
    "name": "Американская школа схем",
    "level": 3,
    "concepts": "Power Distribution, Circuit Number, спайки и массы",
    "cases": [],
    "labs": [],
    "next": "Найти общий участок двух ветвей по номеру цепи в условной схеме",
    "file": "Module_13_Схемы_американской_школы_Ford_GM_Chrysler.md",
    "sourceSha": "f5666fea1a016480bd5b8c8e9f0b8ff7c5f4045c",
    "question": "Module_13_Схемы_американской_школы_Ford_GM_Chrysler_questions.md",
    "questionSha": "1a9e2ed8ef8c53e2717a7774e367b22d43414b8f"
  },
  {
    "id": 14,
    "name": "Профилактика",
    "level": 1,
    "concepts": "Осенний аккумулятор, утечка, зарядка, весенний осмотр разъёмов",
    "cases": [],
    "labs": [],
    "next": "Предзимний чек-лист, отдельные статусы проверки и рекомендация",
    "file": "Module_14_Периодическое_обслуживание_и_профилактика.md",
    "sourceSha": "a1dba60580edd9f602d6662dfba4ad6c8a9457f7",
    "question": "Module_14_Периодическое_обслуживание_и_профилактика_questions.md",
    "questionSha": "30bdfe5460b95f5d62f342ac0d2c16d94ba59e6c"
  },
  {
    "id": 15,
    "name": "После покупки автомобиля",
    "level": 1,
    "concepts": "Аудит энергосистемы, прежние вмешательства, осмотр и план",
    "cases": [],
    "labs": [],
    "next": "Честный послепокупочный отчёт: источник, сон, свет, проводка; недоказанное пометить",
    "file": "Module_15_Обслуживание_после_покупки_автомобиля.md",
    "sourceSha": "8b5612cb6d94e349cdd25a78d41fa862d97536d0",
    "question": "Module_15_Обслуживание_после_покупки_автомобиля_questions.md",
    "questionSha": "43ead1f4e227ad1e75b1bbd9385ea7e4725ae388"
  },
  {
    "id": 16,
    "name": "Лайфхаки и советы",
    "level": 2,
    "concepts": "Проверка нагрузкой, половинное деление, данные freeze frame, минимум затрат",
    "cases": [
      "L1-001",
      "L1-002",
      "L1-003"
    ],
    "labs": [],
    "next": "Скрытый обрыв в длинной цепи с оценкой числа проверок",
    "file": "Module_16_Лайфхаки_и_советы.md",
    "sourceSha": "4742d312f83a4b18cff9349a143db0354de3e59f",
    "question": "Module_16_Лайфхаки_и_советы_questions.md",
    "questionSha": "f61dababd707db8e3042aac6f4e9e98d0b957af1",
    "editorialReviewed": true
  },
  {
    "id": 17,
    "name": "Android и мультимедиа",
    "level": 3,
    "concepts": "Постоянное питание/ACC, совместимость, декодер, сон",
    "cases": [
      "L1-015B"
    ],
    "labs": [],
    "next": "Условная магнитола разряжает батарею после выключения; проверка штатных функций",
    "file": "Module_17_Android_модули_и_мультимедиа.md",
    "sourceSha": "e2ac36c90ad559012acec7d550995dfb06eb836c",
    "question": "Module_17_Android_модули_и_мультимедиа_questions.md",
    "questionSha": "b1af3302519d5acec3f33ef6db2196374a40eecf"
  },
  {
    "id": 18,
    "name": "Мультируль и рулевая электроника",
    "level": 3,
    "concepts": "Питание EPS, SAS, шлейф, статусы",
    "cases": [],
    "labs": [],
    "next": "Только чтение учебных статусов, выявление причины и направление специалисту",
    "file": "Module_18_Мультирули_и_электроника_рулевого_управления.md",
    "sourceSha": "80da7624f39dac93847a1e9f6bf1936f095a2d94",
    "question": "Module_18_Мультирули_и_электроника_рулевого_управления_questions.md",
    "questionSha": "ad17caae0652667e45cf05b65519e77b107b5533",
    "editorialReviewed": true
  },
  {
    "id": 19,
    "name": "Иммобилайзеры и Keyless",
    "level": 3,
    "concepts": "Архитектура, штатная идентификация, питание/антенна, авторизация",
    "cases": [],
    "labs": [],
    "next": "Абстрактная диагностика питания и зарегистрированного состояния без ключей, PIN и обходов",
    "file": "Module_19_Иммобилайзеры_и_бесключевой_доступ.md",
    "sourceSha": "de77140740975928827d6a0eb2d0039a54392f16",
    "question": "Module_19_Иммобилайзеры_и_бесключевой_доступ_questions.md",
    "questionSha": "461d35c83b02389555fed08b74ef6ae1adfe31d2",
    "editorialReviewed": true
  },
  {
    "id": 20,
    "name": "Сигнализации",
    "level": 3,
    "concepts": "Питание, масса, датчики, влияние нештатной нагрузки на сон",
    "cases": [
      "L1-015B"
    ],
    "labs": [],
    "next": "Учебный нештатный потребитель не засыпает; не отключать защиту",
    "file": "Module_20_Сигнализации_и_охранные_системы.md",
    "sourceSha": "f76f76ab3e8963128a76a549a9d917bb07fa0ef0",
    "question": "Module_20_Сигнализации_и_охранные_системы_questions.md",
    "questionSha": "6df9aca8cedd7ef089f34655de9f424716e37055",
    "editorialReviewed": true
  },
  {
    "id": 21,
    "name": "Датчики и электронные модули",
    "level": 2,
    "concepts": "CKP/CMP, MAP/MAF, TPS, NTC, актуаторы, опорные цепи, CAN/LIN",
    "cases": [
      "L2-026",
      "L2-004",
      "L2-005",
      "L2-NTC-A",
      "L2-NTC-B"
    ],
    "labs": [
      "scope"
    ],
    "next": "NTC: два заказа с независимой температурой и отдельной проверкой датчика, общая опора и два входа уже в заказах.",
    "file": "Module_21_Датчики_и_электронные_модули.md",
    "sourceSha": "07de21cb22097f5eaf1b3e219512f469a64c1fca",
    "question": "Module_21_Датчики_и_электронные_модули_questions.md",
    "questionSha": "8f58722d3347f8b186ac319369051e9c3ee11885"
  },
  {
    "id": 22,
    "name": "Система зажигания",
    "level": 2,
    "concepts": "Низковольтное управление, признаки пропусков, форма сигнала, механические альтернативы",
    "cases": [
      "L2-026",
      "L2-030"
    ],
    "labs": [
      "motor",
      "scope"
    ],
    "next": "Две похожие учебные жалобы: команда катушки vs питающая цепь; без HV",
    "file": "Module_22_Система_зажигания.md",
    "sourceSha": "296b05dd4c592af8ad65d78d7ed9e05b28ea9e8e",
    "question": "Module_22_Система_зажигания_questions.md",
    "questionSha": "000c67d263eb4962cfbb69aa0fff64e69ace9cf3",
    "editorialReviewed": true
  },
  {
    "id": 23,
    "name": "Система питания",
    "level": 2,
    "concepts": "Коррекции, режимы, MPI/GDI, EVAP/PCV/EGR, подача топлива",
    "cases": [
      "L2-017",
      "L2-018"
    ],
    "labs": [
      "scanner",
      "smoke"
    ],
    "next": "Условный привод подачи или ошибочная температура; независимые проверки",
    "file": "Module_23_Система_питания.md",
    "sourceSha": "b00b52f0b592871bd69081bccd6f9c79d4be344c",
    "question": "Module_23_Система_питания_questions.md",
    "questionSha": "3a90fa2a2c4c1b64f24fb39566b31fd48404d58a",
    "editorialReviewed": true
  },
  {
    "id": 24,
    "name": "Вакуум",
    "level": 2,
    "concepts": "Герметичность, клапан и актуатор, две части проверки",
    "cases": [
      "L2-017",
      "L2-018"
    ],
    "labs": [
      "smoke"
    ],
    "next": "Вакуумный исполнитель: команда есть, отклик отсутствует; отделить электрическую/механическую часть",
    "file": "Module_24_Вакуумные_системы_и_диагностика_разрежения.md",
    "sourceSha": "49c2eec1c0e64eb434244fdf530285dc9fb185c7",
    "question": "Module_24_Вакуумные_системы_и_диагностика_разрежения_questions.md",
    "questionSha": "d96b2fa59146667076eb1b3a3861e646a37025d3",
    "editorialReviewed": true
  },
  {
    "id": 25,
    "name": "Диагностика",
    "level": 2,
    "concepts": "Системный алгоритм, сканер, клещи, осциллограф, дым, тепловизор",
    "cases": [
      "L2-017",
      "L2-018",
      "L2-026",
      "L2-030",
      "L1-015A",
      "L1-015B"
    ],
    "labs": [
      "scope",
      "motor",
      "smoke",
      "scanner"
    ],
    "next": "Сканер freeze frame и токовые клещи; сеть учебных блоков",
    "file": "Module_25_Диагностика_автомобильной_электрики.md",
    "sourceSha": "090a06f642668b792064cdb1da6d428b599a191b",
    "question": "Module_25_Диагностика_автомобильной_электрики_questions.md",
    "questionSha": "d8862d5d71f89fb16bbde5d6407e36f5ee447d91",
    "editorialReviewed": true
  },
  {
    "id": 26,
    "name": "Адаптации и калибровки",
    "level": 2,
    "concepts": "Когда адаптация нужна, штатное состояние, условия, не сбрасывать без причины",
    "cases": [],
    "labs": [
      "tuning"
    ],
    "next": "Штатная учебная адаптация стекла и регистрация условий; отказ при первичном дефекте",
    "file": "Module_26_Адаптации_калибровки_и_сервисные_процедуры.md",
    "sourceSha": "3519361de27e46141f9eebb8de9d90d61609bce4",
    "question": "Module_26_Адаптации_калибровки_и_сервисные_процедуры_questions.md",
    "questionSha": "13b6b4c474e2930f05485583c3f948868fc326e2",
    "editorialReviewed": true
  },
  {
    "id": 27,
    "name": "Алгоритмы диагностики",
    "level": 2,
    "concepts": "Известный и размытый дефект, общий отказ, воспроизводимость, слепые задачи",
    "cases": [
      "L2-017",
      "L2-018",
      "L2-026",
      "L2-030",
      "L2-004",
      "L2-005"
    ],
    "labs": [
      "scanner"
    ],
    "next": "Плавающий дефект в разных условиях, общая зависимость нескольких блоков и итоговый отчёт.",
    "file": "Module_27_Алгоритмы_диагностики_неисправностей.md",
    "sourceSha": "69a3b609b178b43f54ea42577e64c9997aff9e37",
    "question": "Module_27_Алгоритмы_диагностики_неисправностей_questions.md",
    "questionSha": "63d884f401fdb0fac2f94a635b2196096376fcf7",
    "editorialReviewed": true
  },
  {
    "id": 28,
    "name": "Турбонаддув и впуск",
    "level": 2,
    "concepts": "Абсолютное vs избыточное, заданное/фактическое, команда и отклик",
    "cases": [],
    "labs": [
      "smoke"
    ],
    "next": "Модельные логи: негерметичность vs отсутствие отклика привода; без реальных настроек",
    "file": "Module_28_Турбонаддув_и_системы_впуска.md",
    "sourceSha": "5e01ccb984165ce8a9870d9f56a8fe40a6bf1f70",
    "question": "Module_28_Турбонаддув_и_системы_впуска_questions.md",
    "questionSha": "394011fe4c0bc867acba58df3f3ffbd9ac33fd0e"
  },
  {
    "id": 29,
    "name": "Мотор-тестер",
    "level": 2,
    "concepts": "ElPower, CSS, Px, Dx, синхронизация: наблюдения в разных режимах",
    "cases": [
      "L2-026",
      "L2-030",
      "L1-014A",
      "L1-014B"
    ],
    "labs": [
      "motor",
      "scope"
    ],
    "next": "Синтетический ElPower и CSS: сравнить пусковые волны и условный выбег",
    "file": "Module_29_Мотор_тестер_и_скрипты_осциллографа.md",
    "sourceSha": "cb8ed1d2f930d9fd967319af51650c10c9c3f226",
    "question": "Module_29_Мотор_тестер_и_скрипты_осциллографа_questions.md",
    "questionSha": "7d82028a05dd725978af4ddeb9ecda63b242285f"
  },
  {
    "id": 30,
    "name": "Катализатор, лямбда и газоанализ",
    "level": 2,
    "concepts": "Сравнение ДК1/ДК2, вторичные причины, газовые индексы",
    "cases": [
      "L2-017",
      "L2-018"
    ],
    "labs": [
      "scanner"
    ],
    "next": "Условная «эффективность»: сначала проверить первичную смесь и выпуск, не отключать экологию",
    "file": "Module_30_Катализаторы_лямбда_и_газоанализ.md",
    "sourceSha": "21802e35e7a1d574beaaf6a74e2b60b92ec36e62",
    "question": "Module_30_Катализаторы_лямбда_и_газоанализ_questions.md",
    "questionSha": "80ea285cdaaaa08e71c4a56c853f63814c86da46"
  },
  {
    "id": 31,
    "name": "Трансмиссии и AWD",
    "level": 4,
    "concepts": "Сигналы скорости, температура, статус и команда, пневмоподвеска",
    "cases": [],
    "labs": [],
    "next": "Чтение параметров виртуального TCU, отказ из-за отсутствия условного разрешения",
    "file": "Module_31_Электроника_трансмиссий_и_полного_привода.md",
    "sourceSha": "8fb43a7f104b330b03e3093480f892171fa3d418",
    "question": "Module_31_Электроника_трансмиссий_и_полного_привода_questions.md",
    "questionSha": "326a07dedcf65e095ff70962a3e8967dba513ae3",
    "editorialReviewed": true
  },
  {
    "id": 32,
    "name": "Специальные системы",
    "level": 4,
    "concepts": "HV/HEV/EV, BMS, ADAS, SRS, тормозная электроника",
    "cases": [],
    "labs": [],
    "next": "Только распознавание рисков и чтение учебных статусов; направить к специалисту без процедур HV/SRS",
    "file": "Module_32_Специальные_системы.md",
    "sourceSha": "28e0a2c7ce52e388cfa832f36d9129a18d3adec9",
    "question": "Module_32_Специальные_системы_questions.md",
    "questionSha": "d03131fa0b072b14374f065699126c36792e05bf",
    "editorialReviewed": true
  },
  {
    "id": 33,
    "name": "Грузовая автоэлектрика 24 В",
    "level": 4,
    "concepts": "Две батареи и перекос, сеть J1939, прицеп",
    "cases": [],
    "labs": [],
    "next": "Сравнение двух условных АКБ и пары в отдельном виртуальном грузовом боксе",
    "file": "Module_33_Грузовая_автоэлектрика_24В_и_J1939.md",
    "sourceSha": "095dad5be3ad81496b55d6c55aad08b7b9141505",
    "question": "Module_33_Грузовая_автоэлектрика_24В_и_J1939_questions.md",
    "questionSha": "537887f3132df0574397ba9d8d4134ef72e4735e",
    "editorialReviewed": true
  },
  {
    "id": 34,
    "name": "Автономные отопители",
    "level": 4,
    "concepts": "Условная циклограмма, питание, модельные таблицы кодов, защитная остановка",
    "cases": [],
    "labs": [],
    "next": "Запись модельного запуска и выбор правильной таблицы; не обходить блокировку/продувку",
    "file": "Module_34_Автономные_отопители_и_системы_подогрева.md",
    "sourceSha": "826cda638c9ddd8d9bdefe27959c4ab4a214a416",
    "question": "Module_34_Автономные_отопители_и_системы_подогрева_questions.md",
    "questionSha": "cc5a762ec55eb05dc6a01dbbd9dbc68a1115eaf6",
    "editorialReviewed": true
  },
  {
    "id": 35,
    "name": "Продвинутые сети и прошивки",
    "level": 4,
    "concepts": "CAN-FD/FlexRay/DoIP/MOST, штатный доступ, признаки некорректной калибровки",
    "cases": [],
    "labs": [
      "tuning"
    ],
    "next": "Вымышленная топология сети, сравнение эталонных логов и отчёт; не обходить SGW/SFD",
    "file": "Module_35_Продвинутые_сети_кодирование_и_кривые_прошивки.md",
    "sourceSha": "096ef307b56588f2d091f281dd650b72346d41d0",
    "question": "Module_35_Продвинутые_сети_кодирование_и_кривые_прошивки_questions.md",
    "questionSha": "7aa129276475f99355eed5552383f350c44fd47b",
    "editorialReviewed": true
  },
  {
    "id": 36,
    "name": "Отраслевые лайфхаки",
    "level": 4,
    "concepts": "Выбирать недорогой доказательный тест, проверять штатные функции",
    "cases": [],
    "labs": [],
    "next": "Составной кузовной кейс с несколькими подсистемами без вмешательства в защиту",
    "file": "Module_36_Отраслевые_лайфхаки_по_системам.md",
    "sourceSha": "1081659a082808af7c93a9d8277eb6d9e12caac4",
    "question": "Module_36_Отраслевые_лайфхаки_по_системам_questions.md",
    "questionSha": "ea1fcab893a79c5d1a5168dfff6b5cfe28b6c287",
    "editorialReviewed": true
  },
  {
    "id": 37,
    "name": "Предпродажный осмотр",
    "level": 1,
    "concepts": "Идентичность блоков, история, ограничения, честный отчёт и признаки вмешательств",
    "cases": [],
    "labs": [],
    "next": "Три независимых осмотра: единицы, незавершённые проверки и стоп-фактор. Доказательный отчёт после 4 основных заказов и 400 XP.",
    "file": "Module_37_Предпродажная_подготовка_и_осмотр_перед_покупкой.md",
    "sourceSha": "7a55386515e90282443d58ac95c2fa794de4c155",
    "question": "Module_37_Предпродажная_подготовка_и_осмотр_перед_покупкой_questions.md",
    "questionSha": "7b819605875bd7ca8a5d53253bc6ef92d2886a8a",
    "editorialReviewed": true,
    "specializations": [
      "P-01",
      "P-02",
      "P-03"
    ]
  },
  {
    "id": 38,
    "name": "TSB и бизнес",
    "level": 4,
    "concepts": "Проверка контекста, условные бюллетени, плавающий дефект, согласование цены",
    "cases": [
      "L2-026"
    ],
    "labs": [
      "tuning"
    ],
    "next": "Личный архив, игровой TSB с совпадающей комплектацией, контроль повторного визита",
    "file": "Module_38_Методология_TSB_и_бизнес_диагноста.md",
    "sourceSha": "f4cee8d1eaad9631bedda5006183e5180ee8fce8",
    "question": "Module_38_Методология_TSB_и_бизнес_диагноста_questions.md",
    "questionSha": "bb1a1f5f9df88af9b3b64130087e60d5bb0bb999",
    "editorialReviewed": true
  },
  {
    "id": 39,
    "name": "Итоговый проект",
    "level": 4,
    "concepts": "План, замеры, доказательства, ремонт, контроль, отчёт и оценка",
    "cases": [
      "L2-017",
      "L2-018",
      "L2-026",
      "L2-030"
    ],
    "labs": [],
    "next": "Учебная защита с несколькими жалобами, отчётом и границами вывода",
    "file": "Module_39_Итоговый_проект.md",
    "sourceSha": "e10404c6178850b20cf140000bd331033400b211",
    "question": "Module_39_Итоговый_проект_questions.md",
    "questionSha": "4da1a31840ea8498eb939b3928e0dce89bc65a12",
    "editorialReviewed": true
  },
  {
    "id": 40,
    "name": "Колхозим по уму: взаимозаменяемость",
    "level": 4,
    "concepts": "OE-кроссы, точная конфигурация, паспорт совместимости, типы замены, донорские детали",
    "cases": [],
    "labs": [],
    "specializations": [
      "K-01",
      "K-02",
      "K-03"
    ],
    "next": "Расширять каталог документированных учебных доноров.",
    "file": "Module_40_Взаимозаменяемость_деталей.md",
    "sourceSha": "12b1842853a20ba8b9f655677bd6f597c9373a2c",
    "question": "Module_40_Взаимозаменяемость_деталей_questions.md",
    "questionSha": "1e355895cccf1072d5e10975a9813ab63ca0f1aa"
  },
  {
    "id": 41,
    "name": "Инженерная адаптация и экономика",
    "level": 4,
    "concepts": "Техническое задание, обратимое сопряжение, четыре испытания, полная стоимость, обоснованный отказ",
    "cases": [],
    "labs": [],
    "specializations": [
      "K-02",
      "K-03",
      "K-04",
      "K-05"
    ],
    "next": "Дополнительные стенды, разные бюджеты и повторная проверка после изменения конструкции.",
    "file": "Module_41_Инженерная_адаптация_и_экономика.md",
    "sourceSha": "04867f9fe3945b7d15e2473a4d6504e9a35ab2d7",
    "question": "Module_41_Инженерная_адаптация_и_экономика_questions.md",
    "questionSha": "35e867cd3d6a98683e6d6120f35382b7f4e5a902"
  },
  {
    "id": 42,
    "name": "Хитрости перекупов",
    "level": 4,
    "concepts": "48 признаков, сопоставимость пробега, Readiness, документы и независимый осмотр, стоп-факторы",
    "cases": [],
    "labs": [],
    "next": "Три независимых осмотра: единицы, незавершённые проверки и стоп-фактор. Доказательный отчёт после 4 основных заказов и 400 XP.",
    "file": "Module_42_Хитрости_перекупов.md",
    "sourceSha": "b0cefe7f657b4a059023b98d17f70a27ce49d974",
    "question": "Module_42_Хитрости_перекупов_questions.md",
    "questionSha": "8134b90cf570d59d51863cdf7ab95ab0c4a15895",
    "editorialReviewed": true,
    "specializations": [
      "P-01",
      "P-02",
      "P-03"
    ]
  },
  {
    "id": 43,
    "name": "Угол опережения зажигания",
    "level": 4,
    "concepts": "ВМТ, BTDC/ATDC, цель и событие, опора CKP/CMP, dwell, детонация и ограничения",
    "cases": [
      "L3-UOZ-A",
      "L3-UOZ-B"
    ],
    "labs": [],
    "next": "Два заказа: причина ограничения и рассогласование искры с независимой ВМТ.",
    "file": "Module_43_Угол_опережения_зажигания.md",
    "sourceSha": "b4c4373b8d5602a8c62dded7a56e6d2e9ee5aed5",
    "question": "Module_43_Угол_опережения_зажигания_questions.md",
    "questionSha": "a0b8a8dee32d55659c726c1396220adf860042db",
    "editorialReviewed": true
  },
  {
    "id": 44,
    "name": "Топливные коррекции",
    "level": 4,
    "concepts": "STFT/LTFT, контур, банк, множители, MAF/MAP, A/F, ложная бедность, независимая проверка",
    "cases": [
      "L2-017",
      "L2-018"
    ],
    "labs": [],
    "next": "Два углублённых заказа: поток после MAF и расхождение подачи с запросом; контроль A/B. Старый архив без новых PID не считается практикой М44; повторить можно без потери XP.",
    "file": "Module_44_Топливные_коррекции.md",
    "sourceSha": "e5cd284f9f11cfa767b2bddd166b6d2bdd0ea99a",
    "question": "Module_44_Топливные_коррекции_questions.md",
    "questionSha": "52752f0fb2c8dca04e343f71b9cd2df93a05ee5a",
    "editorialReviewed": true
  },
  {
    "id": 45,
    "name": "Пропуски воспламенения",
    "level": 4,
    "concepts": "CKP, Mode $06, счётчики пропусков, независимая проверка",
    "cases": [],
    "labs": [],
    "next": "Материал импортирован; предметная редактура и отдельный игровой сценарий запланированы.",
    "file": "Module_45_Пропуски_воспламенения.md",
    "sourceSha": "27cb49bfd956a58cc38befe208f8ed4662566d1f",
    "question": "Module_45_Пропуски_воспламенения_questions.md",
    "questionSha": "ee8cb96f319359e5cbb8d244195505f2ab7f3aef"
  },
  {
    "id": 46,
    "name": "Фазорегуляторы VVT и синхронизация ГРМ",
    "level": 4,
    "concepts": "VVT, OCV, CKP/CMP, цель и фактическая фаза",
    "cases": [],
    "labs": [],
    "next": "Материал импортирован; предметная редактура и отдельный игровой сценарий запланированы.",
    "file": "Module_46_Фазорегуляторы_VVT_и_синхронизация_ГРМ.md",
    "sourceSha": "f53de37c18158961cd79ba90d9fcb0262ea1f832",
    "question": "Module_46_Фазорегуляторы_VVT_и_синхронизация_ГРМ_questions.md",
    "questionSha": "c7d3c55bfe0b1ec82fc7b88aff5518d2c3f71c80"
  },
  {
    "id": 47,
    "name": "Объёмная эффективность и анализ логов",
    "level": 4,
    "concepts": "VE, MAF, BARO/IAT, контекст PID и частота записи",
    "cases": [],
    "labs": [],
    "next": "Материал импортирован; предметная редактура и отдельный игровой сценарий запланированы.",
    "file": "Module_47_Объёмная_эффективность_и_анализ_логов.md",
    "sourceSha": "af6d55ac4396fe377e10431ef6f7e0e7a2dcdc1b",
    "question": "Module_47_Объёмная_эффективность_и_анализ_логов_questions.md",
    "questionSha": "021a8330d8397cb1e359d67d68caa1ac0e0785c1"
  },
  {
    "id": 48,
    "name": "Токовое рампирование актуаторов",
    "level": 4,
    "concepts": "Токограмма, пульсации, клещи, нагрузка и механика",
    "cases": [],
    "labs": [],
    "next": "Материал импортирован; предметная редактура и отдельный игровой сценарий запланированы.",
    "file": "Module_48_Токовое_рампирование_актуаторов.md",
    "sourceSha": "7df348044814090c6eccd1d673d394df30a3c15e",
    "question": "Module_48_Токовое_рампирование_актуаторов_questions.md",
    "questionSha": "6db7ea6f064d8110b88be7ded644aef9a4336212"
  },
  {
    "id": 49,
    "name": "Стратегии ЭБУ и OBD-мониторы",
    "level": 4,
    "concepts": "Статусы DTC, Readiness, условия мониторов, подменные PID",
    "cases": [],
    "labs": [],
    "next": "Материал импортирован; предметная редактура и отдельный игровой сценарий запланированы.",
    "file": "Module_49_Стратегии_ЭБУ_и_OBD_мониторы.md",
    "sourceSha": "13312261ebd0ccd35274906418bd5fef223643d9",
    "question": "Module_49_Стратегии_ЭБУ_и_OBD_мониторы_questions.md",
    "questionSha": "9641b22f189694e9b5e0816de901940dced57fd0"
  },
  {
    "id": 50,
    "name": "Протокол SENT и сервисы UDS",
    "level": 4,
    "concepts": "SENT, временная опора, CRC, UDS и условия доступности",
    "cases": [],
    "labs": [],
    "next": "Материал импортирован; предметная редактура и отдельный игровой сценарий запланированы.",
    "file": "Module_50_Протокол_SENT_и_сервисы_UDS.md",
    "sourceSha": "9c3378e1f24ae5e3bcecf10578019dd0593ee3d9",
    "question": "Module_50_Протокол_SENT_и_сервисы_UDS_questions.md",
    "questionSha": "635a3dd903896fa84f5f6f023d4ba79ced0fb4df"
  },
  {
    "id": 51,
    "name": "Безразборная диагностика механики и NVH",
    "level": 4,
    "concepts": "Пневмотест, давление масла, NVH и независимая проверка",
    "cases": [],
    "labs": [],
    "next": "Материал импортирован; предметная редактура и отдельный игровой сценарий запланированы.",
    "file": "Module_51_Безразборная_диагностика_механики_и_NVH.md",
    "sourceSha": "06fac5ebc4c7450593b59d0134ab70b44279aaa0",
    "question": "Module_51_Безразборная_диагностика_механики_и_NVH_questions.md",
    "questionSha": "923e9e9aa0c0f2880f4a291930044c6be9070b9e"
  },
  {
    "id": 52,
    "name": "Современная экология, ГБО, 48 В и китайские авто",
    "level": 4,
    "concepts": "GPF/SAI, LPG/CNG, 48 В MHEV и архитектуры DHT/REEV",
    "cases": [],
    "labs": [],
    "next": "Материал импортирован; предметная редактура и отдельный игровой сценарий запланированы.",
    "file": "Module_52_Современная_экология_ГБО_48В_и_китайские_авто.md",
    "sourceSha": "1cccfd98157c19451e191f7e6b90afc3af3fc192",
    "question": "Module_52_Современная_экология_ГБО_48В_и_китайские_авто_questions.md",
    "questionSha": "abe898c24567fc8a0ad895c35b6a38b3d3e35d70"
  }
];export type CourseLabId='divider'|'pullup'|'pwm'|'reverse'|'schemeDe'|'schemeAsia'|'schemeUs';
export const COURSE_LAB_IDS:CourseLabId[]=['divider','pullup','pwm','reverse','schemeDe','schemeAsia','schemeUs'];
export const COURSE_LAB_LINKS:Record<number,CourseLabId[]>={1:['divider','pullup','pwm','reverse'],2:['divider','pullup','pwm','reverse'],21:['pullup'],10:['schemeDe','schemeAsia','schemeUs'],11:['schemeDe'],12:['schemeAsia'],13:['schemeUs']};
export function dividerVoltage(source:number,topOhms:number,bottomOhms:number):number{
 if(!Number.isFinite(source)||!Number.isFinite(topOhms)||!Number.isFinite(bottomOhms)||topOhms<=0||bottomOhms<0)return 0;
 return source*bottomOhms/(topOhms+bottomOhms);
}
export type PullupMode='normal'|'open'|'short';
export function pullupVoltage(mode:PullupMode):number{
 return mode==='open'?5:mode==='short'?0:dividerVoltage(5,10000,2500);
}
