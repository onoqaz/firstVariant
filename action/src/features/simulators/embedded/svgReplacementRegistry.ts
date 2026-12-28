import type { SimulatorSpec } from './types';

export const SVG_REPLACEMENT_REGISTRY: Record<string, SimulatorSpec> = {
  // === Модуль 01: Основы электричества ===
  '/course-images/module_01/fig_01_ohm_power_triangle.svg': {
    engine: 'circuit',
    title: 'Интерактив: Закон Ома и мощность нагрузки',
    task: 'Меняй напряжение и сопротивление нагрузки — сравни расчёт тока I = U / R и мощности P = U × I.',
    fullscreenUrl: '/simulators?tab=circuit',
    config: { batteryV: 12.6, loadResistanceOhm: 3.0, wireLengthM: 1, wireAreaMm2: 1.5 },
  },
  '/course-images/module_01/fig_02_voltage_drop_ground.svg': {
    engine: 'circuit',
    title: 'Интерактив: Падение напряжения ΔU на проводе и массе',
    task: 'Увеличь длину провода до 6 м и снизь сечение до 0.5 мм² — увидишь, сколько вольт «съедает» провод до нагрузки.',
    fullscreenUrl: '/simulators?tab=circuit',
    config: { wireLengthM: 6, wireAreaMm2: 0.75 },
  },
  '/course-images/module_01/fig_03_voltage_divider_pullup.svg': {
    engine: 'sensor',
    title: 'Интерактив: Делитель напряжения и Pull-Up (NTC)',
    task: 'Оборви массу датчика — посмотри, почему сканер показывает −40 °C и ошибку P0118.',
    fullscreenUrl: '/simulators?tab=sensor',
    config: { sensorType: 'ntc', physicalValue: 85 },
  },
  '/course-images/module_01/fig_04_high_low_side_hbridge.svg': {
    engine: 'pwm',
    title: 'Интерактив: H-мост и направление вращения',
    task: 'Переключи «Вперёд → Реверс → Тормоз», затем сымитируй обрыв ключа Q2.',
    fullscreenUrl: '/simulators?tab=pwm',
    config: { dutyPct: 70, command: 'forward' },
  },
  '/course-images/module_01/fig_05_pwm_duty_cycle.svg': {
    engine: 'pwm',
    title: 'Интерактив: Скважность ШИМ (Duty Cycle)',
    task: 'Плавно меняй скважность от 10 % до 95 % — следи за средним напряжением и током.',
    fullscreenUrl: '/simulators?tab=pwm',
    config: { dutyPct: 40, freqHz: 500 },
  },
  '/course-images/module_01/fig_06_relays_and_fuses.svg': {
    engine: 'relay',
    title: 'Интерактив: Реле 85–86 / 30–87',
    task: 'Снизь напряжение катушки ниже 9 В и сравни ток управления с силовой цепью.',
    fullscreenUrl: '/simulators?tab=relay',
  },

  // === Модуль 02: Домашний стенд ===
  '/course-images/module_02/fig_02_voltage_drop_lab.svg': {
    engine: 'circuit',
    title: 'Лабораторная работа: Падение ΔU на плохой массе',
    task: 'Снизь сечение провода до 0.5 мм² и сравни напряжение на АКБ и нагрузке.',
    fullscreenUrl: '/simulators?tab=circuit',
    config: { wireLengthM: 4, wireAreaMm2: 0.5 },
  },
  '/course-images/module_02/fig_03_pull_up_lab.svg': {
    engine: 'sensor',
    title: 'Лабораторная работа: Подтяжка Pull-Up на столе',
    task: 'Проверь изменение напряжения сигнала при изменении температуры NTC и обрыве массы.',
    fullscreenUrl: '/simulators?tab=sensor',
    config: { sensorType: 'ntc', physicalValue: 25 },
  },
  '/course-images/module_02/fig_04_relay_reverse_lab.svg': {
    engine: 'relay',
    title: 'Лабораторная работа: Проверка реле 85–86 / 30–87',
    task: 'Проверь порог срабатывания катушки и КЗ цепи нагрузки.',
    fullscreenUrl: '/simulators?tab=relay',
  },
  '/course-images/module_02/fig_05_fuse_mv_leak_lab.svg': {
    engine: 'charging',
    title: 'Лабораторная работа: Утечка в мВ на предохранителе',
    task: 'Переключай номинал предохранителя (5–30 А) и смотри мВ-падение от утечки 180 мА.',
    fullscreenUrl: '/simulators?tab=charging',
    config: { engineRunning: false, fault: 'parasitic-bcm', fuseRatingA: 10 },
  },

  // === Модуль 04: Эпичные ошибки ===
  '/course-images/module_04/fig_01_pushed_out_pin_trap.svg': {
    engine: 'hotspot-svg',
    title: 'Ловушка утопленного пина (разбор зон)',
    task: 'Кликни по маркерам и проверь правило Drag Test для клеммы «мама».',
    config: { preset: 'pushed-out-pin' },
  },
  '/course-images/module_04/fig_02_painted_ground_bolt.svg': {
    engine: 'circuit',
    title: 'Ловушка крашеного болта массы',
    task: 'Посмотри, как плохой контакт сжигает падение напряжения под нагрузкой.',
    fullscreenUrl: '/simulators?tab=circuit',
    config: { wireLengthM: 5, wireAreaMm2: 0.5 },
  },
  '/course-images/module_04/fig_03_rotten_wire_load_test.svg': {
    engine: 'probe-trace',
    title: 'Тест «гнилого» провода под нагрузкой',
    task: 'Сравни замеры при выключенном питании и под нагрузкой (VDC / mV ΔU).',
    config: { preset: 'shared-ground', fault: 'bad-ground' },
  },
  '/course-images/module_04/fig_04_can_swap_and_oversized_fuse.svg': {
    engine: 'can-lin',
    title: 'КЗ и ошибки на CAN-шине',
    task: 'Проверь показания омметра и дифференциального сигнала при КЗ CAN-H ↔ CAN-L.',
    fullscreenUrl: '/simulators?tab=can-lin',
    config: { busMode: 'can-hs', terminators: 2, fault: 'short-h-l' },
  },

  // === Модуль 05: АКБ, пуск и зарядка ===
  '/course-images/module_05/fig_01_ocv_soc_load_test.svg': {
    engine: 'charging',
    title: 'Интерактив: НРЦ (OCV), заряд SOC и мороз',
    task: 'Выключи условный двигатель, измени температуру и SOC. Это синтетическая кривая, не характеристика батареи.',
    fullscreenUrl: '/simulators?tab=charging',
    config: { engineRunning: false, socPct: 60, tempC: -15 },
  },
  '/course-images/module_05/fig_02_starter_circuit.svg': {
    engine: 'model-3d',
    title: '3D-разрез: Стартер и втягивающее реле',
    task: 'Запусти условный 3D-разрез и сравни пуск, щелчки и влияние сопротивления. Пороги заданы моделью.',
    activationMode: 'click',
    fullscreenUrl: '/models-3d/automotive-starter.html',
    config: { iframeSrc: '/models-3d/automotive-starter.html' },
  },
  '/course-images/module_05/fig_03_alternator_schematic.svg': {
    engine: 'model-3d',
    title: '3D-разрез: Генератор 12 В, диодный мост и LIN',
    task: 'Запусти условный 3D-разрез и сравни работу выпрямителя, без применения чисел к реальному авто.',
    activationMode: 'click',
    fullscreenUrl: '/models-3d/automotive-alternator.html',
    config: { iframeSrc: '/models-3d/automotive-alternator.html' },
  },
  '/course-images/module_05/fig_04_alternator_ripple.svg': {
    engine: 'charging',
    title: 'Интерактив: Пробой диода и пульсации AC',
    task: 'Сравни заданные пульсации AC (мВ) в двух вариантах модели. Реальному диагнозу нужна форма и протокол.',
    fullscreenUrl: '/simulators?tab=charging',
    config: { engineRunning: true, fault: 'diode-short' },
  },
  '/course-images/module_05/fig_05_24v_truck_imbalance.svg': {
    engine: 'charging',
    title: 'Интерактив: Перекос пары АКБ 24 В',
    task: 'Сравни напряжения A, B и их сумму в условном сценарии дисбаланса.',
    fullscreenUrl: '/simulators?tab=charging',
    config: { systemV: '24v', engineRunning: false, fault: '24v-imbalance' },
  },
  '/course-images/module_05/fig_06_fuse_mv_leak_test.svg': {
    engine: 'charging',
    title: 'Интерактив: Поиск утечки по падению мВ на предохранителе',
    task: 'Переключай условные сопротивления вставки и сравни ΔU при 180 мА. Номинал сам по себе R не определяет.',
    fullscreenUrl: '/simulators?tab=charging',
    config: { engineRunning: false, fault: 'parasitic-bcm', fuseRatingA: 10 },
  },

  // === Модуль 06: Освещение ===
  '/course-images/module_06/fig_02_headlight_relay_ground_drop.svg': {
    engine: 'circuit',
    title: 'Интерактив: Тусклые фары и падение ΔU на массе',
    task: 'Сымитируй тонкий провод фары 0.75 мм² и сравни потерю напряжения на лампе.',
    fullscreenUrl: '/simulators?tab=circuit',
    config: { loadResistanceOhm: 2.6, wireLengthM: 4, wireAreaMm2: 0.75 },
  },
  '/course-images/module_06/fig_04_turn_signal_relay_vs_bcm.svg': {
    engine: 'relay',
    title: 'Интерактив: Реле поворотников / нагрузка ламп',
    task: 'Проверь разделение цепи управления и силовой цепи 30–87.',
    fullscreenUrl: '/simulators?tab=relay',
  },

  // === Модуль 07: Кузовная электрика ===
  '/course-images/module_07/fig_01_wiper_park_switch.svg': {
    engine: 'model-3d',
    title: '3D-разрез: Редуктор стеклоочистителя и концевик парковки',
    task: 'Запусти 3D-разрез и сравни доводку по медной дорожке 53a → 53e, торможение на массу 31 и остановку посреди стекла при обрыве парковки.',
    activationMode: 'click',
    fullscreenUrl: '/models-3d/automotive-wiper-park.html',
    config: { iframeSrc: '/models-3d/automotive-wiper-park.html' },
  },
  '/course-images/module_07/fig_03_window_reverse_door_boot.svg': {
    engine: 'pwm',
    title: 'Интерактив: Реверс стеклоподъёмника (H-мост)',
    task: 'Переключай подъём/опускание и проверь срабатывание защиты при клине стекла.',
    fullscreenUrl: '/simulators?tab=pwm',
    config: { dutyPct: 100, command: 'forward', fault: 'mechanical-jam' },
  },
  '/course-images/module_07/fig_04_central_lock_switches.svg': {
    engine: 'pwm',
    title: 'Интерактив: Полярность приводов центрального замка',
    task: 'Переключи «Вперёд → Реверс» и проследи открытые ключи Q1–Q4.',
    fullscreenUrl: '/simulators?tab=pwm',
    config: { dutyPct: 100, command: 'reverse' },
  },
  '/course-images/module_07/fig_05_bcm_door_can_lin.svg': {
    engine: 'can-lin',
    title: 'Интерактив: Дверные модули по шине LIN',
    task: 'Проверь обрыв ветки LIN и КЗ на массу.',
    fullscreenUrl: '/simulators?tab=can-lin',
    config: { busMode: 'lin', terminators: 0, fault: 'none' },
  },

  // === Модуль 08: Электродвигатели ===
  '/course-images/module_08/fig_03_current_ripple_diagnostics.svg': {
    engine: 'scope',
    title: 'Осциллограмма: Пульсации тока коллекторного мотора',
    task: 'Двигай ползунок дефекта — увидишь провал на выгоревшей ламели коллектора.',
    fullscreenUrl: '/scope',
    config: { preset: 'current-ripple', faultLevel: 35 },
  },
  '/course-images/module_08/fig_04_bldc_and_stepper_testing.svg': {
    engine: 'motor',
    title: 'Интерактив: Трёхфазный электродвигатель',
    task: 'Попробуй пресет «Заклинивание» и сравни мощность, момент и скольжение.',
    fullscreenUrl: '/simulators?tab=motor',
  },

  // === Модуль 09: Кондиционер и климат ===
  '/course-images/module_09/fig_01_ac_refrigeration_cycle.svg': {
    engine: 'fluid-pressure',
    title: 'Интерактив: Контур кондиционера LP / HP',
    task: 'Сравни условные записи недостаточной/избыточной массы: не определяй массу по двум давлениям.',
    config: { mode: 'ac', loadPct: 50, fault: 'none' },
  },
  '/course-images/module_09/fig_03_lp_hp_pressure_chart.svg': {
    engine: 'fluid-pressure',
    title: 'Манометрическая станция LP / HP',
    task: 'Сравни синтетическую запись недостаточного обдува с опорой; назови независимые доказательства.',
    config: { mode: 'ac', loadPct: 70, fault: 'fault-c' },
  },
  '/course-images/module_09/fig_04_blower_resistor_vs_pwm.svg': {
    engine: 'pwm',
    title: 'Интерактив: Регулятор скорости печки (ШИМ)',
    task: 'Снизь скважность ШИМ до 25 % и подними до 95 % — следи за средним током и потерями.',
    fullscreenUrl: '/simulators?tab=pwm',
    config: { dutyPct: 35, freqHz: 1000 },
  },

  // === Модуль 10: Чтение схем (DIN 72552) ===
  '/course-images/module_10/fig_02_din72552_terminals_relay.svg': {
    engine: 'relay',
    title: 'Интерактив: Клеммы реле DIN 72552 (85, 86, 30, 87)',
    task: 'Снизь напряжение катушки ниже порога срабатывания 9 В.',
    fullscreenUrl: '/simulators?tab=relay',
  },
  '/course-images/module_10/fig_03_wire_colors_de_vs_en.svg': {
    engine: 'hotspot-svg',
    title: 'Интерактив: Школы цветовой маркировки DE / Asia / USA',
    task: 'Кликни по маркерам и проверь ловушки BR, W-B и L.',
    config: { preset: 'wire-colors-de-en' },
  },
  '/course-images/module_10/fig_04_splice_and_shared_ground.svg': {
    engine: 'probe-trace',
    title: 'Интерактив: Скрутка и общая масса (паразитный плюс)',
    task: 'Включи нагрузку и ткни щупом в скрутку S1 и болт G102.',
    config: { preset: 'shared-ground', fault: 'bad-ground' },
  },
  '/course-images/module_10/fig_05_power_window_circuit_trace.svg': {
    engine: 'probe-trace',
    title: 'Интерактив: Трассировка цепи стеклоподъёмника',
    task: 'Найди обрыв в середине жгута с помощью виртуального щупа.',
    config: { preset: 'half-split', fault: 'open-mid' },
  },

  // === Модуль 11: Немецкая школа (VAG/BMW/MB) ===
  '/course-images/module_11/fig_01_vag_current_flow.svg': {
    engine: 'probe-trace',
    title: 'Интерактив: Чтение вертикальной схемы VAG/DIN',
    task: 'Пройди щупом сверху вниз от шины 30 через реле J17 до массы 31.',
    config: { preset: 'vag-flow', fault: 'open-mid' },
  },
  '/course-images/module_11/fig_02_vag_ecu_fuel_pump.svg': {
    engine: 'probe-trace',
    title: 'Интерактив: Цепь бензонасоса VAG (реле J17)',
    task: 'Переключай VDC и mV ΔU, чтобы локализовать плохой контакт.',
    config: { preset: 'vag-flow', fault: 'bad-ground' },
  },
  '/course-images/module_11/fig_03_bmw_ista_connector.svg': {
    engine: 'hotspot-svg',
    title: 'Интерактив: Анатомия разъёма BMW ISTA',
    task: 'Изучи контрольные зоны разъёма и проверь себя в режиме проверки.',
    config: { preset: 'bmw-ista-connector' },
  },
  '/course-images/module_11/fig_04_mercedes_sam_splice.svg': {
    engine: 'probe-trace',
    title: 'Интерактив: Скрутка и масса модуля SAM',
    task: 'Сравни замеры под нагрузкой при исправной и окисленной скрутке.',
    config: { preset: 'shared-ground', fault: 'bad-ground' },
  },

  // === Модуль 12: Азиатская школа (Toyota/Hyundai) ===
  '/course-images/module_12/fig_01_asian_ignition_buses.svg': {
    engine: 'probe-trace',
    title: 'Интерактив: Шины питания Toyota/Hyundai (+B, AM1, IG2)',
    task: 'Пройди щупом по узлам питания от +B до массы E1.',
    config: { preset: 'toyota-efi', fault: 'none' },
  },
  '/course-images/module_12/fig_02_jb_and_jc_anatomy.svg': {
    engine: 'probe-trace',
    title: 'Интерактив: Распредколодка JB / JC',
    task: 'Найди обрыв ветки внутри распределительной коробки.',
    config: { preset: 'toyota-efi', fault: 'open-mid' },
  },
  '/course-images/module_12/fig_03_connector_mirror_rule.svg': {
    engine: 'hotspot-svg',
    title: 'Интерактив: Правило зеркала разъёмов',
    task: 'Сравни вид со стороны проводов и со стороны пинов.',
    config: { preset: 'connector-mirror' },
  },
  '/course-images/module_12/fig_04_toyota_efi_copn.svg': {
    engine: 'probe-trace',
    title: 'Интерактив: Цепь Toyota EFI Main и C/OPN',
    task: 'Определи участок обрыва между реле EFI Main и массой E1.',
    config: { preset: 'toyota-efi', fault: 'open-mid' },
  },

  // === Модуль 13: Американская школа (Ford/GM/Chrysler) ===
  '/course-images/module_13/fig_01_us_power_distribution.svg': {
    engine: 'probe-trace',
    title: 'Интерактив: Распределение питания Ford/GM',
    task: 'Проверь цепь B+ Bus → Fuse → Splice S104 → GND G201.',
    config: { preset: 'us-power', fault: 'none' },
  },
  '/course-images/module_13/fig_03_ford_bcm_headlight.svg': {
    engine: 'probe-trace',
    title: 'Интерактив: Цепь света Ford BCM',
    task: 'Найди обрыв после скрутки S104 с помощью щупа.',
    config: { preset: 'us-power', fault: 'open-mid' },
  },
  '/course-images/module_13/fig_04_gm_coil_splice.svg': {
    engine: 'probe-trace',
    title: 'Интерактив: Общая скрутка питания катушек GM',
    task: 'Включи плохую массу и проверь падение mV ΔU.',
    config: { preset: 'us-power', fault: 'bad-ground' },
  },
  '/course-images/module_13/fig_05_chrysler_star_connector.svg': {
    engine: 'probe-trace',
    title: 'Интерактив: Звезда CAN Chrysler (Star Connector)',
    task: 'Изолируй неисправный отвод шины поочерёдной проверкой.',
    config: { preset: 'can-joint', fault: 'open-mid' },
  },

  // === Модуль 15: Осмотр после покупки ===
  '/course-images/module_15/fig_04_drain_channels_ecu_flood_risk.svg': {
    engine: 'hotspot-svg',
    title: 'Интерактив: Зоны затопления ЭБУ и дренажей',
    task: 'Проверь дренаж жабо и трубки люка на схеме.',
    config: { preset: 'drain-flood-risk' },
  },

  // === Модуль 16: Методика диагностики ===
  '/course-images/module_16/fig_02_half_split_harness.svg': {
    engine: 'probe-trace',
    title: 'Интерактив: метод половинного деления в линейной модели',
    task: 'Сравни середину C и следующую точку при одной опоре и режиме. Это локализация области, не доказательство точного контакта.',
    config: { preset: 'half-split', fault: 'open-mid' },
  },
  '/course-images/module_16/fig_04_parasitic_draw_diode_vs_ecu.svg': {
    engine: 'charging',
    title: 'Интерактив: Утечка покоя — не уснувший ЭБУ',
    task: 'Сравни заданный ток сна и падение на вставке с известным модельным сопротивлением.',
    fullscreenUrl: '/simulators?tab=charging',
    config: { engineRunning: false, fault: 'parasitic-bcm', fuseRatingA: 10 },
  },

  // === Модуль 17: Мультимедиа и Android ГУ ===
  '/course-images/module_17/fig_02_headunit_power_pinout.svg': {
    engine: 'hotspot-svg',
    title: 'Интерактив: Распиновка питания магнитолы (B+ / ACC / GND)',
    task: 'Кликни по каждой точке и запомни, почему нельзя скручивать ACC с B+.',
    config: { preset: 'headunit-pinout' },
  },

  // === Модуль 18: Рулевое управление и ЭУР ===
  // М18: схема EPS остаётся статической; generic H-мост не является архитектурой EPS.

  // === Модуль 20: Сигнализации ===
  '/course-images/module_20/fig_01_can_alarm_wiring.svg': {
    engine: 'can-lin',
    title: 'Интерактив: Учебная CAN-сеть',
    task: 'Сравни связь в абстрактной сети; не схема монтажа охраны.',
    fullscreenUrl: '/simulators?tab=can-lin',
    config: { busMode: 'can-hs', terminators: 2, fault: 'none' },
  },
  '/course-images/module_20/fig_02_blocking_relay_diode.svg': {
    engine: 'relay',
    title: 'Интерактив: Отдельная учебная нагрузка и реле',
    task: 'Наблюдай состояние контактов в абстрактном стенде, не цепь автомобиля.',
    fullscreenUrl: '/simulators?tab=relay',
  },
  '/course-images/module_20/fig_04_parasitic_drain_alarm.svg': {
    engine: 'charging',
    title: 'Интерактив: Учебное потребление в покое',
    task: 'Сравни модельные значения; реальные условия определяет изготовитель.',
    fullscreenUrl: '/simulators?tab=charging',
    config: { engineRunning: false, fault: 'parasitic-bcm', fuseRatingA: 5 },
  },

  // === Модуль 21: Датчики и шины ===
  '/course-images/module_21/fig_01_ckp_cmp_sync_scope.svg': {
    engine: 'scope',
    title: 'Интерактив: Осциллограмма синхронизации ДПКВ 60-2 + ДПРВ',
    task: 'Сдвинь фазу ползунком на +1…+2 зуба и посмотри ошибку P0016.',
    fullscreenUrl: '/scope',
    config: { preset: 'ckp-cmp', faultLevel: 0 },
  },
  '/course-images/module_21/fig_02_maf_map_tps_signals.svg': {
    engine: 'scope',
    title: 'Интерактив: Отклик ДМРВ / MAP при резком газе',
    task: 'Загрязни датчик ползунком — сравни фронт сигнала с эталоном.',
    fullscreenUrl: '/scope',
    config: { preset: 'maf-map-tps', faultLevel: 20 },
  },
  '/course-images/module_21/fig_03_lambda_narrow_vs_wideband.svg': {
    engine: 'scope',
    title: 'Интерактив: Сигнал узкополосной лямбды (0.1–0.9 В)',
    task: 'Увеличь «отравление» датчика — увидишь сужение амплитуды и замедление фронта.',
    fullscreenUrl: '/scope',
    config: { preset: 'lambda-o2', faultLevel: 0 },
  },
  '/course-images/module_21/fig_04_can_bus_physical_layer.svg': {
    engine: 'can-lin',
    title: 'Интерактив: Физический уровень CAN-шины',
    task: 'Убери один терминатор (120 Ом) и попробуй КЗ CAN-H ↔ CAN-L — смотри омметр и карту блоков.',
    fullscreenUrl: '/simulators?tab=can-lin',
    config: { busMode: 'can-hs', terminators: 2, fault: 'none' },
  },
  '/course-images/module_21/fig_05_lin_bus_waveform.svg': {
    engine: 'can-lin',
    title: 'Интерактив: Однопроводная шина LIN',
    task: 'Сымитируй КЗ линии LIN на массу и на +12 В — проверь размах напряжения.',
    fullscreenUrl: '/simulators?tab=can-lin',
    config: { busMode: 'lin', terminators: 0, fault: 'none' },
  },
  '/course-images/module_21/fig_06_etc_hbridge_tps.svg': {
    engine: 'pwm',
    title: 'Интерактив: Электродроссель (H-мост + ШИМ)',
    task: 'Проверь работу реверса и защиту по току при клине заслонки.',
    fullscreenUrl: '/simulators?tab=pwm',
    config: { dutyPct: 50, freqHz: 1000, command: 'forward' },
  },

  // === Модуль 22: Система зажигания ===
  '/course-images/module_22/fig_01_dis_vs_cop.svg': {
    engine: 'ignition',
    title: 'Интерактив: Сравнение DIS и COP (3-pin / 2-pin)',
    task: 'Переключай топологии и меняй время накопления (dwell).',
    fullscreenUrl: '/simulators?tab=ignition',
    config: { topology: 'dis', fault: 'none' },
  },
  '/course-images/module_22/fig_02_cop_pinouts.svg': {
    engine: 'hotspot-svg',
    title: 'Интерактив: Возможные функции COP (не распиновка)',
    task: 'Кликни по функциям на условной схеме; порядок реальных пинов по OEM.',
    config: { preset: 'cop-pinouts' },
  },
  '/course-images/module_22/fig_03_ignition_waveform_good.svg': {
    engine: 'ignition',
    title: 'Интерактив: Эталонная осциллограмма зажигания',
    task: 'Измени параметры условной модели зазора/dwell и сравни формы; не настройки реального зажигания.',
    fullscreenUrl: '/simulators?tab=ignition',
    config: { topology: 'cop-3pin', fault: 'none' },
  },
  '/course-images/module_22/fig_04_ignition_waveform_faults.svg': {
    engine: 'ignition',
    title: 'Интерактив: Неисправности катушек и ВВ-части',
    task: 'Сравни заданные синтетические сценарии; объясни, почему число колебаний не доказывает конкретный дефект.',
    fullscreenUrl: '/simulators?tab=ignition',
    config: { topology: 'cop-3pin', fault: 'boot-short' },
  },

  // === Модуль 23: Топливная, EVAP, PCV, EGR ===
  '/course-images/module_23/fig_03_evap_system.svg': {
    engine: 'fluid-pressure',
    title: 'Интерактив: Клапан продувки EVAP и смесь',
    task: 'Сымитируй зависание клапана продувки — смотри STFT и MAP.',
    config: { mode: 'evap-pcv-egr', loadPct: 30, fault: 'fault-a' },
  },
  '/course-images/module_23/fig_04_common_rail_arch.svg': {
    engine: 'fluid-pressure',
    title: 'Интерактив: Давление в рампе Common Rail',
    task: 'Подними обороты и сравни исправный ТНВД с износом и клином SCV.',
    config: { mode: 'common-rail', loadPct: 40, fault: 'none' },
  },
  '/course-images/module_23/fig_05_cr_leakback_piezo.svg': {
    engine: 'fluid-pressure',
    title: 'Интерактив: Тест слива форсунок в обратку',
    task: 'Включи слив форсунки — увидишь, почему давление падает ниже пусковых 250 бар.',
    config: { mode: 'common-rail', loadPct: 10, fault: 'fault-a' },
  },
  '/course-images/module_23/fig_06_pcv_vs_egr_flow.svg': {
    engine: 'fluid-pressure',
    title: 'Интерактив: Потоки PCV и EGR на холостом ходу',
    task: 'Сравни заклинивший EGR и забитый PCV по показаниям MAP и STFT.',
    config: { mode: 'evap-pcv-egr', loadPct: 20, fault: 'fault-b' },
  },
  '/course-images/module_23/fig_07_pcv_egr_diagnostics.svg': {
    engine: 'fluid-pressure',
    title: 'Интерактив: Диагностика PCV / EGR / EVAP',
    task: 'Попереключай дефекты и проследи реакцию топливных коррекций.',
    config: { mode: 'evap-pcv-egr', loadPct: 40, fault: 'fault-c' },
  },

  // === Модуль 24: Вакуумные системы ===
  '/course-images/module_24/fig_01_vacuum_physics_and_sources.svg': {
    engine: 'vacuum',
    title: 'Интерактив: Вакуум, MAP и коррекции топлива',
    task: 'Включи подсос на впуске и дымогенератор — посмотри, как подскакивают MAP и STFT.',
    fullscreenUrl: '/simulators?tab=vacuum',
    config: { engineType: 'na', throttlePct: 0, fault: 'none' },
  },
  '/course-images/module_24/fig_02_brake_booster_and_checks.svg': {
    engine: 'vacuum',
    title: 'Интерактив: Проверка ВУТ насосом Mityvac',
    task: 'Включи тест насосом Mityvac на исправной системе и при порванной мембране ВУТ.',
    fullscreenUrl: '/simulators?tab=vacuum',
    config: { engineType: 'na', fault: 'booster-torn', mityvacTest: true },
  },
  '/course-images/module_24/fig_03_vacuum_solenoids_and_mityvac.svg': {
    engine: 'vacuum',
    title: 'Интерактив: Вакуумные соленоиды (N75/VNT) и Mityvac',
    task: 'Проверь удержание вакуума при утечке на шланге клапана N75.',
    fullscreenUrl: '/simulators?tab=vacuum',
    config: { engineType: 'turbo', throttlePct: 70, fault: 'vnt-stuck-open', mityvacTest: true },
  },
  '/course-images/module_24/fig_04_vacuum_gauge_patterns_and_smoke.svg': {
    engine: 'vacuum',
    title: 'Интерактив: Стрелка вакуумметра и дымогенератор',
    task: 'Сравни подсос на впуске, рваный ВУТ и забитый катализатор.',
    fullscreenUrl: '/simulators?tab=vacuum',
    config: { engineType: 'na', throttlePct: 40, fault: 'clogged-exhaust', smokeTestOn: true },
  },

  // === Модуль 25: Приборы и диагностика ===
  '/course-images/module_25/fig_01_obd2_pinout.svg': {
    engine: 'hotspot-svg',
    title: 'Интерактив: Распиновка OBD-II (DLC J1962)',
    task: 'Изучи пины 4, 5, 6, 14, 16 и проверь себя в режиме проверки.',
    config: { preset: 'obd2-pinout' },
  },
  '/course-images/module_25/fig_02_scope_attenuator_dc_ac.svg': {
    engine: 'scope',
    title: 'Интерактив: Режим входа DC / AC и делитель 10:1',
    task: 'Переключи DC ↔ AC и подними выброс сигнала до 80 %.',
    fullscreenUrl: '/scope',
    config: { preset: 'attenuator-dc-ac', faultLevel: 50 },
  },
  '/course-images/module_25/fig_03_relative_compression_scope.svg': {
    engine: 'scope',
    title: 'Интерактив: Относительная компрессия по току стартера',
    task: 'Опусти компрессию в цилиндре #3 — увидишь провал пика тока.',
    fullscreenUrl: '/scope',
    config: { preset: 'rel-compression', faultLevel: 55 },
  },
  '/course-images/module_25/fig_04_can_joint_connector_fault.svg': {
    engine: 'probe-trace',
    title: 'Интерактив: Поиск отвода в распредколодке CAN',
    task: 'Проверь точки колодки Joint JC и найди отвалившийся блок.',
    config: { preset: 'can-joint', fault: 'open-mid' },
  },
  '/course-images/module_25/fig_05_fuse_mv_parasitic_draw.svg': {
    engine: 'charging',
    title: 'Интерактив: Утечка тока в мВ на предохранителях',
    task: 'Меняй номинал преда (5–30 А) — смотри пересчёт мВ ↔ мА.',
    fullscreenUrl: '/simulators?tab=charging',
    config: { engineRunning: false, fault: 'parasitic-bcm', fuseRatingA: 15 },
  },

  // === Модуль 28: Турбонаддув ===
  '/course-images/module_28/fig_01_turbo_wastegate_vs_vnt.svg': {
    engine: 'vacuum',
    title: 'Интерактив: Наддув турбины (VNT vs норма)',
    task: 'Меняй открытие дросселя от 0 до 100 % и следи за стрелкой манометра.',
    fullscreenUrl: '/simulators?tab=vacuum',
    config: { engineType: 'turbo', throttlePct: 60, fault: 'none' },
  },
  '/course-images/module_28/fig_03_boost_pressure_diagnostics.svg': {
    engine: 'vacuum',
    title: 'Интерактив: Наддув турбины и недодув P0299',
    task: 'Подними дроссель выше 60 % и сравни норму наддува с утечкой на клапане N75 / VNT.',
    fullscreenUrl: '/simulators?tab=vacuum',
    config: { engineType: 'turbo', throttlePct: 80, fault: 'vnt-stuck-open', mityvacTest: true },
  },
  '/course-images/module_28/fig_04_pressure_smoke_test.svg': {
    engine: 'vacuum',
    title: 'Интерактив: Опрессовка дымогенератором',
    task: 'Включи дымогенератор при подсосе и при утечке на N75.',
    fullscreenUrl: '/simulators?tab=vacuum',
    config: { engineType: 'turbo', throttlePct: 10, fault: 'intake-leak', smokeTestOn: true },
  },

  // === Модуль 29: Мотор-тестер (Px / Dx / CSS) ===
  '/course-images/module_29/fig_01_elpower_starter_battery.svg': {
    engine: 'scope',
    title: 'Интерактив: Тест пускового тока (ElPower)',
    task: 'Сравни ровные пики сжатия с просадкой одного цилиндра.',
    fullscreenUrl: '/scope',
    config: { preset: 'rel-compression', faultLevel: 20 },
  },
  '/course-images/module_29/fig_02_css_cylinder_efficiency.svg': {
    engine: 'scope',
    title: 'Интерактив: Эффективность цилиндров (CSS / ДПКВ)',
    task: 'Смоделируй потерю компрессии в цил. #3.',
    fullscreenUrl: '/scope',
    config: { preset: 'rel-compression', faultLevel: 65 },
  },
  '/course-images/module_29/fig_03_px_cylinder_pressure.svg': {
    engine: 'scope',
    title: 'Интерактив: Датчик давления Px в цилиндре',
    task: 'Увеличь подпор выпуска — на такте выпуска появится «ступенька» > 0.5 бар.',
    fullscreenUrl: '/scope',
    config: { preset: 'px-pressure', faultLevel: 45 },
  },
  '/course-images/module_29/fig_04_dx_intake_vacuum_cranking.svg': {
    engine: 'scope',
    title: 'Интерактив: Датчик разрежения Dx на прокрутке',
    task: 'Сымитируй подгорание клапана и посмотри асимметрию пиков.',
    fullscreenUrl: '/scope',
    config: { preset: 'dx-cranking', faultLevel: 45 },
  },
  '/course-images/module_29/fig_05_ckp_cmp_phase_shift.svg': {
    engine: 'scope',
    title: 'Интерактив: Уход фаз ГРМ на осциллограмме',
    task: 'Сдвинь фазу ДПРВ на +1…+2 зуба относительно пропуска 60-2.',
    fullscreenUrl: '/scope',
    config: { preset: 'ckp-cmp', faultLevel: 55 },
  },

  // === Модуль 30: Катализатор и лямбда ===
  '/course-images/module_30/fig_01_cat_o2_oscillograms.svg': {
    engine: 'scope',
    title: 'Интерактив: ДК1 vs ДК2 (проверка P0420)',
    task: 'Доведи износ катализатора до 80 % — увидишь, как ДК2 повторяет ДК1.',
    fullscreenUrl: '/scope',
    config: { preset: 'cat-p0420', faultLevel: 65 },
  },
  '/course-images/module_30/fig_03_wideband_lsu49_pinout.svg': {
    engine: 'hotspot-svg',
    title: 'Интерактив: Распиновка широкополосника LSU 4.9',
    task: 'Кликни по пину 5 и запомни, почему разъём нельзя обрезать.',
    config: { preset: 'lsu49-pinout' },
  },
  '/course-images/module_30/fig_04_fuel_cut_enrichment_test.svg': {
    engine: 'scope',
    title: 'Интерактив: Тест отклика ДК при обогащении / сбросе газа',
    task: 'Увеличь запаздывание датчика и оцени время отклика (> 180 мс).',
    fullscreenUrl: '/scope',
    config: { preset: 'fuel-cut-o2', faultLevel: 25 },
  },

  // === Модуль 31: АКПП, полный привод, пневма ===
  '/course-images/module_31/fig_05_air_suspension_diagram.svg': {
    engine: 'fluid-pressure',
    title: 'Интерактив: Пневмоподвеска (утечка / компрессор)',
    task: 'Сымитируй утечку пневмобаллона и сравни давление ресивера.',
    config: { mode: 'air-susp', loadPct: 50, fault: 'fault-a' },
  },

  // === Модуль 32: EV, HV, SRS, ADAS ===
  // М32: архитектура EV остаётся статической, моторный симулятор не является HV-стендом.
  '/course-images/module_32/fig_02_hv_insulation_test.svg': {
    engine: 'hotspot-svg',
    title: 'Интерактив: границы допуска и изоляция HV',
    task: 'Изучи две области неопределённости. Никаких процедур измерения реального HV.',
    config: { preset: 'hv-insulation' },
  },
  '/course-images/module_32/fig_04_srs_airbag_circuit.svg': {
    engine: 'hotspot-svg',
    title: 'Интерактив: SRS и границы допуска',
    task: 'Изучи, почему нельзя измерять реальные пиропатроны и шлейф без допуска.',
    config: { preset: 'srs-airbag' },
  },

  // === Модуль 33: Грузовая автоэлектрика 24 В ===
  '/course-images/module_33/fig_01_24v_dual_battery_imbalance.svg': {
    engine: 'charging',
    title: 'Интерактив: Перекос двух АКБ в сети 24 В',
    task: 'Посмотри, как подключение нагрузки 12 В к одной батарее убивает пару 24 В.',
    fullscreenUrl: '/simulators?tab=charging',
    config: { systemV: '24v', engineRunning: false, fault: '24v-imbalance' },
  },
  '/course-images/module_33/fig_02_j1939_deutsch9_spn_fmi.svg': {
    engine: 'hotspot-svg',
    title: 'Интерактив: Разъём Deutsch 9-pin (J1939)',
    task: 'Найди пины питания 24 В и шины CAN J1939.',
    config: { preset: 'deutsch9-j1939' },
  },
  '/course-images/module_33/fig_03_trailer_connectors_24n_24s_15pin.svg': {
    engine: 'hotspot-svg',
    title: 'Интерактив: Розетки прицепа 24N / 24S / ISO 7638',
    task: 'Кликни по массе и силовой линии ABS прицепа.',
    config: { preset: 'trailer-24n-24s' },
  },

  // === Модуль 34: Автономные отопители ===
  '/course-images/module_34/fig_03_heater_glowpin_pump_fuel_diag.svg': {
    engine: 'circuit',
    title: 'Интерактив: Просадка напряжения на розжиге автономки',
    task: 'Увеличь длину провода до 5 м и сечение 0.75 мм² — увидишь потерю > 1.5 В на пике розжига!',
    fullscreenUrl: '/simulators?tab=circuit',
    config: { batteryV: 12.6, fuseRatingA: 20, loadResistanceOhm: 1.5, wireLengthM: 5, wireAreaMm2: 0.75 },
  },

  // === Модуль 35: Современные сети (MOST / DoIP / SGW) ===
  '/course-images/module_35/fig_02_most_optical_ring_loop.svg': {
    engine: 'probe-trace',
    title: 'Интерактив: Оптическое кольцо MOST (поиск обрыва)',
    task: 'Проверь, какой блок гасит кольцо, и вспомни правило оптической перемычки.',
    config: { preset: 'most-ring', fault: 'open-mid' },
  },
  '/course-images/module_35/fig_03_obd2_doip_and_sgw.svg': {
    engine: 'hotspot-svg',
    title: 'Интерактив: Шлюз SGW и линии DoIP Ethernet',
    task: 'Разберись, какие команды блокирует SGW.',
    config: { preset: 'doip-sgw' },
  },

  // === Модуль 36: Установка доп. оборудования ===
  '/course-images/module_36/fig_01_immo_bypass_zones.svg': {
    engine: 'hotspot-svg',
    title: 'Интерактив: Границы диагностики защиты',
    task: 'Выбери распознавание и проверку полномочий; не точки подключения.',
    config: { preset: 'immo-bypass-zones' },
  },
  '/course-images/module_36/fig_05_tap_point_cheatsheet.svg': {
    engine: 'hotspot-svg',
    title: 'Интерактив: Безопасные точки подключения 30 / 15 / 31',
    task: 'Изучи требования к предохранителю и штатной массе.',
    config: { preset: 'tap-point-cheatsheet' },
  },

  // === Модуль 37: Автоподбор ===
  '/course-images/module_37/fig_02_srs_fake_lamp_and_resistor.svg': {
    engine: 'hotspot-svg',
    title: 'Интерактив: предупреждения и неизвестная готовность SRS',
    task: 'Изучи признаки неопределённости и границы допуска; не вмешиваться в SRS.',
    config: { preset: 'srs-fake-resistor' },
  },
  '/course-images/module_37/fig_03_flood_car_zones.svg': {
    engine: 'hotspot-svg',
    title: 'Интерактив: Зоны проверки авто-утопленника',
    task: 'Сравни условные признаки влаги и запланируй независимый осмотр, без демонтажа.',
    config: { preset: 'flood-car-zones' },
  },

  // === Модуль 39: Итоговый проект ===
  '/course-images/module_39/fig_05_starter_trace_example.svg': {
    engine: 'probe-trace',
    title: 'Интерактив: Трасса запуска стартера (50 / 30 / G102)',
    task: 'Проверь падение напряжения под нагрузкой на косичке массы блока ДВС.',
    config: { preset: 'starter-trace', fault: 'bad-ground' },
  },

  // === Дополнительная партия (22 SVG): расширение интерактивного покрытия до 125/206 ===
  '/course-images/module_03/fig_04_alternator_diode_brush_check.svg': {
    engine: 'charging',
    title: 'Интерактив: Проверка диодного моста и щёток генератора',
    task: 'Сравни пульсации AC при пробое диода и просадку напряжения при износе щёток.',
    fullscreenUrl: '/simulators?tab=charging',
    config: { systemV: '12v', engineRunning: true, socPct: 80, tempC: 20, loadA: 45, fault: 'diode-short' },
  },
  '/course-images/module_08/fig_02_pmdc_cutaway_and_wear.svg': {
    engine: 'motor',
    title: 'Интерактив: Износ щёток и заклинивание коллекторного двигателя',
    task: 'Снизь обороты вала к 0 (заклинивание) и оцени рост тока и падение КПД.',
    fullscreenUrl: '/simulators?tab=motor',
    config: { voltageV: 12, currentA: 18, efficiencyPct: 72, speedRpm: 2600, syncRpm: 3000 },
  },
  '/course-images/module_09/fig_02_compressor_clutch_vs_pwm.svg': {
    engine: 'pwm',
    title: 'Интерактив: Электромагнитная муфта vs ШИМ-клапан компрессора A/C',
    task: 'На модели резистивной нагрузки сравни средний ток при 20% и 90%; это не параметры компрессора.',
    fullscreenUrl: '/simulators?tab=pwm',
    config: { dutyPct: 55, freqHz: 400, command: 'forward', supplyV: 13.8, loadOhm: 1.8, fault: 'none' },
  },
  '/course-images/module_13/fig_02_us_diagram_anatomy.svg': {
    engine: 'probe-trace',
    title: 'Интерактив: Анатомия американской схемы (Fuse Box → Splice → Load)',
    task: 'Пройди ветку от Fuse Box через Splice S104 до нагрузки и локализуй обрыв.',
    fullscreenUrl: '/xray',
    config: { preset: 'us-power', fault: 'open-mid' },
  },
  '/course-images/module_14/fig_01_winter_prep_electrical.svg': {
    engine: 'charging',
    title: 'Интерактив: Зимняя просадка АКБ при морозе',
    task: 'Опусти температуру до −25 °C при SOC 60% и сравни просадку с заряженной АКБ.',
    fullscreenUrl: '/simulators?tab=charging',
    config: { systemV: '12v', engineRunning: false, socPct: 65, tempC: -20, loadA: 60, fault: 'none' },
  },
  '/course-images/module_14/fig_02_summer_prep_radiator_ac.svg': {
    engine: 'fluid-pressure',
    title: 'Интерактив: Влияние грязного радиатора на давление A/C',
    task: 'Сравни давление HP при забитом конденсоре или неработающем вентиляторе с нормой.',
    config: { mode: 'ac', loadPct: 80, fault: 'fault-c' },
  },
  '/course-images/module_15/fig_01_postpurchase_power_audit.svg': {
    engine: 'charging',
    title: 'Интерактив: Аудит силовой линии B+ после покупки',
    task: 'Включи нагрузку 60 А и оцени разницу между генератором и клеммой АКБ при окисленном B+.',
    fullscreenUrl: '/simulators?tab=charging',
    config: { systemV: '12v', engineRunning: true, socPct: 75, tempC: 20, loadA: 60, fault: 'oxidized-bplus' },
  },
  '/course-images/module_17/fig_03_canbox_signal_flow.svg': {
    engine: 'can-lin',
    title: 'Интерактив: Обмен CAN-Box с автомобильной шиной CAN',
    task: 'Сымитируй обрыв ветки к адаптеру и проверь, что происходит с обменом на шине.',
    fullscreenUrl: '/simulators?tab=can-lin',
    config: { busMode: 'can-hs', terminators: 2, fault: 'none', busLoadPct: 35 },
  },
  '/course-images/module_17/fig_04_ground_loop_aux_noise.svg': {
    engine: 'probe-trace',
    title: 'Интерактив: Петля массы и фон в AUX под нагрузкой',
    task: 'Включи режим mV под нагрузкой и посмотри смещение потенциала общей массы.',
    config: { preset: 'shared-ground', fault: 'bad-ground' },
  },
  '/course-images/module_18/fig_02_torque_sensor_signals.svg': {
    engine: 'sensor',
    title: 'Интерактив: Двойной сигнал датчика момента ЭУР',
    task: 'Внеси просадку опоры или КЗ сигнала на массу и посмотри реакцию блока ЭУР.',
    fullscreenUrl: '/simulators?tab=sensor',
    config: { sensorType: 'tps', physicalValue: 50, vrefV: 5, pullUpOhm: 1000, fault: 'none' },
  },
  '/course-images/module_18/fig_04_steering_buttons_wiring.svg': {
    engine: 'sensor',
    title: 'Интерактив: Резистивные кнопки руля и обрыв массы шлейфа',
    task: 'Проверь, как обрыв массы подтягивает напряжение делителя кнопок руля к +5 В.',
    fullscreenUrl: '/simulators?tab=sensor',
    config: { sensorType: 'ntc', physicalValue: 25, vrefV: 5, pullUpOhm: 2200, fault: 'open-ground' },
  },
  '/course-images/module_22/fig_05_timing_advance_knock.svg': {
    engine: 'ignition',
    title: 'Интерактив: Горение искры на высоких оборотах и бедной смеси',
    task: 'Сравни напряжение пробоя и длительность горения искры при бедной смеси.',
    fullscreenUrl: '/simulators?tab=ignition',
    config: { topology: 'cop-3pin', dwellMs: 2.8, sparkGapMm: 1.0, rpm: 3200, fault: 'lean-mixture' },
  },
  '/course-images/module_28/fig_02_n75_and_electric_actuator.svg': {
    engine: 'pwm',
    title: 'Интерактив: ШИМ-управление клапаном N75 и электроактуатором турбины',
    task: 'Измени скважность ШИМ актуатора турбины и сымитируй механический клин геометрии.',
    fullscreenUrl: '/simulators?tab=pwm',
    config: { dutyPct: 65, freqHz: 300, command: 'forward', supplyV: 13.5, loadOhm: 14, fault: 'none' },
  },
  '/course-images/module_28/fig_05_swirl_flaps_and_imrc.svg': {
    engine: 'pwm',
    title: 'Интерактив: Токовая защита (OCP) при клине вихревых заслонок',
    task: 'Проверь срабатывание защиты по току при механическом заклинивании заслонок.',
    fullscreenUrl: '/simulators?tab=pwm',
    config: { dutyPct: 50, freqHz: 200, command: 'forward', supplyV: 12.6, loadOhm: 4.5, fault: 'mechanical-jam' },
  },
  '/course-images/module_30/fig_02_false_p0420_causes.svg': {
    engine: 'scope',
    title: 'Интерактив: Сравнение ДК1 и ДК2 при подозрении на P0420',
    task: 'Сравни амплитуду ДК2 при живом катализаторе и при потере ёмкости / подсосе в выпуске.',
    fullscreenUrl: '/scope',
    config: { preset: 'cat-p0420', faultLevel: 65, coupling: 'DC' },
  },
  '/course-images/module_31/fig_03_haldex_awd_coupling.svg': {
    engine: 'pwm',
    title: 'Интерактив: ШИМ-управление насосом и клапаном муфты Haldex',
    task: 'Увеличь скважность ШИМ и проверь рост среднего тока муфты полного привода.',
    fullscreenUrl: '/simulators?tab=pwm',
    config: { dutyPct: 45, freqHz: 1000, command: 'forward', supplyV: 13.8, loadOhm: 2.2, fault: 'none' },
  },
  '/course-images/module_31/fig_04_xdrive_transfer_case_servo.svg': {
    engine: 'pwm',
    title: 'Интерактив: H-мост сервопривода раздатки xDrive',
    task: 'Переключи направление H-моста и посмотри токовый бросок при клине шестерни.',
    fullscreenUrl: '/simulators?tab=pwm',
    config: { dutyPct: 70, freqHz: 500, command: 'reverse', supplyV: 13.5, loadOhm: 1.6, fault: 'mechanical-jam' },
  },
  '/course-images/module_32/fig_05_abs_sensors_comparison.svg': {
    engine: 'scope',
    title: 'Интерактив: Сигнал датчика частоты вращения колеса и биение кольца',
    task: 'Сравни форму сигнала и искажение фронтов при увеличенном зазоре / повреждении кольца.',
    fullscreenUrl: '/scope',
    config: { preset: 'ckp-cmp', faultLevel: 25, coupling: 'AC' },
  },
  '/course-images/module_32/fig_06_epb_service_mode.svg': {
    engine: 'pwm',
    title: 'Интерактив: Реверс H-моста суппорта электроручника EPB',
    task: 'Переключи команду H-моста forward ↔ reverse и проверь активные ключи Q1–Q4.',
    fullscreenUrl: '/simulators?tab=pwm',
    config: { dutyPct: 80, freqHz: 250, command: 'reverse', supplyV: 12.6, loadOhm: 1.2, fault: 'none' },
  },
  '/course-images/module_33/fig_04_truck_abs_ebs_iso7638.svg': {
    engine: 'hotspot-svg',
    title: 'Интерактив: Распиновка разъёма ABS/EBS прицепа ISO 7638 (24 В)',
    task: 'Кликни по силовому +24 В модуляторов, массе клапанов и дифференциальной шине ISO 11992.',
    config: { preset: 'iso7638-ebs' },
  },
  '/course-images/module_34/fig_01_parking_heater_startup_cycle.svg': {
    engine: 'circuit',
    title: 'Интерактив: Падение напряжения на штифте накала при розжиге автономки',
    task: 'Увеличь сечение провода с 0.75 до 2.5 мм² и сравни напряжение на нагрузке при розжиге.',
    fullscreenUrl: '/simulators?tab=circuit',
    config: { batteryV: 12.4, fuseRatingA: 20, loadResistanceOhm: 1.4, wireLengthM: 5, wireAreaMm2: 0.75, switchOn: true },
  },
  '/course-images/module_36/fig_03_android_hu_canbox_wiring.svg': {
    engine: 'hotspot-svg',
    title: 'Интерактив: Колодка питания и CAN-адаптера Android-магнитолы',
    task: 'Проверь постоянный +12 В (B+), ACC, массу и линии CAN-адаптера.',
    config: { preset: 'headunit-pinout' },
  },
};
