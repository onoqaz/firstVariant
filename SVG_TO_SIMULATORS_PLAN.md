# Замена статичных SVG-схем интерактивными симуляторами («Автоэлектрик Lab»)

> Дата: 2026-12-25 · Связан с [REFACTORING_PLAN.md](./REFACTORING_PLAN.md) · Охват: 202 SVG в 39 модулях (`курс по автоэлектрике/images/`)

---

## 1. Как устроено сейчас

Сейчас в проекте есть три параллельных механизма визуализации:

1. **Статичные SVG внутри Markdown (`202 файла`):**
   - `action/scripts/sync-course.mjs` копирует `курс по автоэлектрике/images/module_XX/*.svg` → `action/public/course-images/module_XX/*.svg` и переписывает ссылки в тексте модулей.
   - `action/src/features/course/ModuleReaderPage.tsx` рендерит их через `ReactMarkdown` (`components.img`) в карточке с увеличением в Lightbox.
2. **Контекстные виджеты под текстом подглавы:**
   - `SubchapterInlineWidget.tsx` — 18 инфографик (`src/features/course/infographics/*`), 2 встраиваемых 3D-разреза (`public/models-3d/automotive-starter.html` и `automotive-alternator.html`) и 2 мини-виджета (метод половинного деления, ползунок катализатора P0420).
   - `ContextualSimulatorCard.tsx` — 3 симулятора (`AutomotiveCircuitSimulator`, `RelaySimulator`, `ElectricMotorSimulator`), которые подбираются по regex заголовка подглавы.
3. **Отдельные страницы-лаборатории:**
   - `OscilloscopePage`, `MultimeterProbePage`, `XRaySchematicsPage`, `FuelTrimsPage`, `WorkbenchPage`, `Car3DRepairPage`, `SimulatorsPage`.

### Проблемы текущего подхода
- **Отрыв от контекста:** студент читает про падение напряжения в середине подглавы, видит статичную SVG-картинку, а живой симулятор оказывается в самом низу страницы (или на отдельной вкладке).
- **Дублирование:** в одной подглаве одновременно показана статичная SVG-схема, ниже — инфографика на ту же тему, ещё ниже — карточка симулятора.
- **Хрупкая привязка:** `ContextualSimulatorCard` и `SubchapterInlineWidget` используют regex по русским заголовкам подглав и захардкоженные номера модулей.

---

## 2. Три способа заменить SVG на симуляторы (и какой выбрать)

Лучшее решение для этого проекта — **комбинация Способа А (для существующих 202 SVG) + Способа Б (для новых блоков в Markdown) + Способа В (быстрое «оживление» сложных распиновок)**.

### Способ А (рекомендуемый для миграции): Прозрачный реестр-перехватчик в `ReactMarkdown` (`components.img`)

В `ModuleReaderPage.tsx` уже есть кастомный рендерер `img`. Если перед выводом `<img>` проверять `src` в реестре `SVG_REPLACEMENT_REGISTRY`, то прямо на месте картинки в тексте подставится интерактивный симулятор.

```tsx
// В ModuleReaderPage.tsx (components.img)
img: ({ src, alt }) => {
  const imgSrc = src || '';
  const imgAlt = alt || 'Иллюстрация к модулю';
  const simSpec = SVG_REPLACEMENT_REGISTRY[imgSrc];

  if (simSpec) {
    return (
      <InteractiveFigure
        spec={simSpec}
        fallbackSvg={imgSrc}
        caption={imgAlt}
        moduleId={mod.id}
      />
    );
  }

  return <StaticSvgFigure src={imgSrc} alt={imgAlt} onZoom={openLightbox} />;
}
```

**Почему это оптимально для текущего курса:**
- **Не нужно ломать 39 Markdown-файлов** в `курс по автоэлектрике/` — на GitHub, в Obsidian и при экспорте в PDF остаются полноценные SVG-иллюстрации.
- **Бесплатный фоллбэк и тумблер:** внутри `<InteractiveFigure>` есть переключатель **«Интерактив / Статичная схема»** (удобно для быстрого просмотра, печати или если в браузере отключён WebGL) + `ErrorBoundary`, откатывающийся на исходный SVG при сбое.
- **Плавная миграция по одной схеме:** заменили 5 ключевых схем в модуле 01 → выкатили → проверили → перешли дальше.

> После выполнения Этапа 8 из [REFACTORING_PLAN.md](./REFACTORING_PLAN.md) ключом реестра станет стабильный идентификатор схемы (по `slug` модуля), а не номер `module_XX`.

---

### Способ Б (для новых интерактивных вставок): Fenced-блок ```` ```sim ```` в Markdown

Точно так же, как сейчас в `ModuleReaderPage.tsx` перехватывается ```` ```mermaid ```` (в `components.pre` и `components.code`), добавляется блок ```` ```sim ````:

````markdown
```sim
{
  "engine": "circuit",
  "caption": "Падение напряжения ΔU на окисленной массе фары",
  "task": "Увеличь длину провода до 6 м и снизь сечение до 0.5 мм² — оцени падение на лампе.",
  "fallbackSvg": "/course-images/module_01/fig_02_voltage_drop_ground.svg",
  "config": {
    "batteryV": 12.6,
    "loadResistanceOhm": 2.6,
    "wireLengthM": 6,
    "wireAreaMm2": 0.5
  }
}
```
````

**Когда использовать Способ Б:**
- когда для темы **вообще не нужно рисовать статичный SVG**;
- когда автор курса хочет задавать параметры поломки/задания прямо в тексте модуля без правки TypeScript-кода.

---

### Способ В (быстрый апгрейд сложных схем): «Оживлённый SVG» (`HotspotSvg`)

Некоторые схемы (распиновка OBD-II, разъёмы ЭБУ/LSU 4.9, зоны утопленника, карта жгутов) не нуждаются в физическом симуляторе — им нужна **интерактивность поверх готового рисунка**:
- **Вариант В1 (оверлей координат):** существующий `.svg` рендерится как фон, а поверх по координатам `x%/y%` из JSON накладываются кликабельные точки-пины (показывают эталонное напряжение/сопротивление, цвет провода, типичную неисправность или мини-вопрос «Куда поставить чёрный щуп?»).
- **Вариант В2 (inline SVG с `data-sim-node`):** загружаем `.svg` как текст, вешаем обработчики на элементы с `data-node="pin-16"`, подсвечиваем ветки цепи CSS-классами в зависимости от включённого тумблера (зажигание OFF / IGN / START).

---

## 3. Главный принцип: 7 параметризуемых движков вместо 202 отдельных симуляторов

Писать 202 уникальных React-компонента — антипаттерн: это раздует бандл и сделает поддержку невозможной. Анализ всех **202 SVG** курса показывает, что ~85 % схем сводятся к **7 переиспользуемым движкам**, настраиваемым JSON-пресетами (Data-Driven Architecture), а ~15 % лучше оставить статичными SVG.

| # | Движок (`engine`) | Что уже есть в проекте | Охват (SVG) | Примеры реальных SVG курса |
|---|-------------------|------------------------|-------------|----------------------------|
| 1 | **`circuit`** — электрическая цепь и реле | `AutomotiveCircuitSimulator.tsx`, `RelaySimulator.tsx`, `circuitEngine.ts` | ~35 | `module_01/fig_02,03,04,06`, `module_02/fig_02..05`, `module_04/fig_02,03`, `module_05/fig_05,06`, `module_06/fig_02,04`, `module_07/fig_01,03`, `module_10/fig_02,04,05`, `module_20/fig_02,04`, `module_25/fig_05`, `module_33/fig_01`, `module_34/fig_03,05` |
| 2 | **`scope`** — осциллограф и сигналы | `OscilloscopePage.tsx` (вынести генератор сигналов + `<MiniScopeCanvas />`) | ~28 | `module_01/fig_05`, `module_05/fig_04`, `module_08/fig_03`, `module_21/fig_01..05`, `module_22/fig_03,04`, `module_25/fig_02,03`, `module_29/fig_01..05`, `module_30/fig_01,04` |
| 3 | **`probe-trace`** — трассировка жгута / щуп мультиметра | `MultimeterProbePage.tsx`, `XRaySchematicsPage.tsx`, виджет половинного деления в `SubchapterInlineWidget.tsx` | ~25 | `module_04/fig_01`, `module_11/fig_01,03,04`, `module_12/fig_02..04`, `module_13/fig_02,05`, `module_16/fig_02,03`, `module_25/fig_04`, `module_32/fig_04`, `module_35/fig_02`, `module_39/fig_05` |
| 4 | **`fluid-pressure`** — вакуум, топливо, турбо, кондиционер, пневма | Новый движок (ползунки оборотов/нагрузки/утечки + манометры + анимированные стрелки потока) | ~22 | `module_09/fig_01..03`, `module_23/fig_01,03,04,06,07`, `module_24/fig_01..04`, `module_28/fig_01..05`, `module_31/fig_05` |
| 5 | **`motor-3d`** — электромеханика и 3D-разрезы узлов | `ElectricMotorSimulator.tsx`, `public/models-3d/automotive-starter.html`, `automotive-alternator.html` | ~15 | `module_05/fig_02,03`, `module_08/fig_02,04`, `module_09/fig_04`, `module_18/fig_01,02`, `module_21/fig_06`, `module_31/fig_03,04`, `module_32/fig_01` |
| 6 | **`calc-matrix`** — интерактивные таблицы, калькуляторы, матрицы | `FuelTrimsPage.tsx`, `OhmKirchhoffInfographic`, `ThreeSchoolTranslatorInfographic`, `BatteryWinterInfographic` | ~25 | `module_01/fig_01`, `module_05/fig_01`, `module_10/fig_03`, `module_11/fig_05`, `module_12/fig_05`, `module_23/fig_02`, `module_26/fig_01`, `module_30/fig_05`, `module_33/fig_02`, `module_34/fig_02` |
| 7 | **`hotspot-svg`** — интерактивные точки/пины поверх готового SVG | Новый лёгкий компонент (~120 строк) | ~27 | `module_22/fig_02`, `module_25/fig_01`, `module_30/fig_03`, `module_33/fig_03`, `module_35/fig_03`, `module_37/fig_03`, карты датчиков и разъёмов |
| — | **Оставить статичным SVG** | Уже работает | ~25 | Чек-листы, ТБ, регламенты ТО, бизнес-воронки и постеры (`module_03/fig_05`, `module_14/fig_03`, `module_15/fig_05`, `module_38/fig_01,04,05`, `module_39/fig_01..04`) |

> **Правило отбора:** заменять SVG симулятором стоит только там, где есть **причинно-следственная зависимость** («покрутил параметр / внёс неисправность → увидел изменение на приборах или осциллограмме»). Для статичных памяток, чек-листов и схем бизнес-процессов SVG с Lightbox работает лучше и быстрее.

---

## 4. Архитектура в `action/src/`

```mermaid
flowchart TD
  MD["Markdown подглавы<br/>(![alt](/course-images/...) или ```sim)"] --> MR["ModuleReaderPage<br/>(ReactMarkdown components)"]
  MR -->|"src найден в реестре<br/>или блок sim"| IF["InteractiveFigure<br/>(ErrorBoundary + тумблер SVG/Sim + мини-задание)"]
  MR -->|"обычная картинка"| SVG["StaticSvgFigure + Lightbox"]
  IF -->|"IntersectionObserver<br/>(только в viewport)"| REG["simulatorRegistry.ts<br/>(React.lazy по engine)"]
  REG --> E1["circuit / relay"]
  REG --> E2["scope (MiniScopeCanvas)"]
  REG --> E3["probe-trace"]
  REG --> E4["fluid-pressure"]
  REG --> E5["motor / 3D (Click-to-Activate)"]
  REG --> E6["calc-matrix / infographics"]
  REG --> E7["hotspot-svg"]
```

### Предлагаемая структура файлов

```text
action/src/features/simulators/
  embedded/
    types.ts                  # EmbeddedSimulatorProps, SimulatorSpec, EngineId
    InteractiveFigure.tsx     # Обёртка: заголовок, мини-задание, тумблер «Интерактив / SVG», fullscreen, ErrorBoundary
    useViewportActive.ts      # IntersectionObserver: ленивый маунт + пауза rAF вне экрана
    svgReplacementRegistry.ts # Маппинг '/course-images/module_XX/fig_YY.svg' -> SimulatorSpec
    engineLoaders.ts          # React.lazy(() => import(...)) для каждого из 7 движков
    HotspotSvgViewer.tsx      # Интерактивный оверлей точек поверх существующего SVG
    MiniScopeViewer.tsx       # Встраиваемый осциллограф на базе model/ из OscilloscopePage
    presets/
      circuitPresets.ts
      scopePresets.ts
      hotspotPresets.ts
      fluidPresets.ts
```

### Единый контракт встраиваемого движка

```ts
export type EngineId =
  | 'circuit'
  | 'relay'
  | 'motor'
  | 'scope'
  | 'probe-trace'
  | 'fluid-pressure'
  | 'calc-matrix'
  | 'hotspot-svg'
  | 'model-3d';

export interface SimulatorSpec<TConfig = Record<string, unknown>> {
  engine: EngineId;
  title?: string;
  task?: string;               // Короткое задание «Попробуй сам» (1–2 предложения)
  activationMode?: 'auto' | 'click'; // 'click' для тяжёлых 3D / WebGL сцен
  fullscreenUrl?: string;      // Ссылка на полноэкранный режим (/simulators?tab=... или /scope?preset=...)
  config: TConfig;             // Пресет параметров и неисправностей
}

export interface EmbeddedSimulatorProps<TConfig = Record<string, unknown>> {
  config: TConfig;
  compact: boolean;            // Упрощённая панель для чтения внутри статьи
  paused: boolean;             // true, когда блок вне viewport или вкладка скрыта
  fallbackSvg?: string;        // Нужен для hotspot-svg и 3D-постера
  onGoalReached?: () => void;  // Опциональный колбэк выполнения мини-задания
}
```

### Пример записи в `svgReplacementRegistry.ts`

```ts
export const SVG_REPLACEMENT_REGISTRY: Record<string, SimulatorSpec> = {
  '/course-images/module_01/fig_02_voltage_drop_ground.svg': {
    engine: 'circuit',
    task: 'Выставь провод 6 м и сечение 0.5 мм², затем сравни падение ΔU на проводе с нормой < 0.1 В.',
    fullscreenUrl: '/simulators?tab=circuit',
    config: { batteryV: 12.6, loadResistanceOhm: 2.6, wireLengthM: 6, wireAreaMm2: 0.75 },
  },
  '/course-images/module_05/fig_02_starter_circuit.svg': {
    engine: 'model-3d',
    activationMode: 'click', // Показываем SVG-схему + кнопку «Запустить 3D-разрез»
    fullscreenUrl: '/models-3d/automotive-starter.html',
    config: { iframeSrc: '/models-3d/automotive-starter.html' },
  },
  '/course-images/module_21/fig_01_ckp_cmp_sync_scope.svg': {
    engine: 'scope',
    task: 'Сдвинь фазу ДПРВ на +1 зуб ремня ГРМ и посмотри, как смещается фронт относительно пропуска ДПКВ.',
    fullscreenUrl: '/scope?preset=ckp-cmp',
    config: { preset: 'ckp-cmp', faultControl: 'phaseShiftTeeth' },
  },
};
```

---

## 5. Производительность, UX и подводные камни

1. **Не раздуть главный JS-чанк (сохранить выигрыш Этапа 2 — `102,91 КБ gzip`):**
   - Каждый движок в `engineLoaders.ts` подключается строго через `React.lazy`.
   - Файлы пресетов (`presets/*.ts`) лежат внутри чанка своего движка (или вообще грузятся как JSON из `public/data/sim-presets/`), поэтому открытый Модуль 01 не тянет код осциллографа, Three.js или вакуумного движка.
2. **Несколько симуляторов в одной подглаве:**
   - `useViewportActive` (`IntersectionObserver` с `rootMargin: '200px'`) откладывает загрузку чанка до приближения скролла и выставляет `paused={true}`, когда симулятор ушёл с экрана → `requestAnimationFrame` и `setInterval` полностью останавливаются.
   - Для `model-3d` (`automotive-starter.html`, `automotive-alternator.html`, WebGL) **всегда** использовать `activationMode: 'click'`: до клика студент видит лёгкий исходный SVG и кнопку «Запустить 3D-разрез» (в браузере жёсткий лимит на число WebGL-контекстов).
3. **Устранить дубли с `SubchapterInlineWidget` и `ContextualSimulatorCard`:**
   - Как только SVG в подглаве заменён через `SVG_REPLACEMENT_REGISTRY`, соответствующую ветку в `ContextualSimulatorCard.tsx` и `SubchapterInlineWidget.tsx` удаляем — в статье остаётся один чистый интерактивный блок ровно в том месте текста, где о нём идёт речь.
4. **Адаптивность, доступность и офлайн:**
   - Компактный режим (`compact={true}`) для встраивания в ширину колонки учебника (`max-w-4xl`), на мобильных — вертикальный стек контролов и крупные touch-слайдеры.
   - Уважать `prefers-reduced-motion` (отключать бегущие частицы тока, оставляя стрелки и цифры).
   - Кнопка **«Показать статичную схему»** внутри `InteractiveFigure` нужна всегда: для быстрого копирования/скринов, печати и на слабых устройствах.
5. **Защита от битых ссылок при перенумерации модулей:**
   - Добавить Vitest-тест (или проверку в `sync-course.mjs`), который сверяет все ключи `SVG_REPLACEMENT_REGISTRY` с реальными файлами в `курс по автоэлектрике/images/`. Если схему переименовали — сборка упадёт сразу, а не молча откатится на картинку.

---

## 6. Поэтапная дорожная карта внедрения (4 волны)

Дорожная карта напрямую стыкуется с [REFACTORING_PLAN.md](./REFACTORING_PLAN.md) (особенно с Этапом 6 — декомпозицией `OscilloscopePage`, `XRaySchematicsPage`, `MultimeterProbePage` на `model/` и UI):

### Волна 0 — Инфраструктура (1 день) — *выполнено*
- [x] Создать `InteractiveFigure.tsx` (ErrorBoundary, тумблер «Интерактив / SVG», мини-задание, кнопка «На весь экран»), `useViewportActive.ts`, `engineLoaders.ts`, `svgReplacementRegistry.ts`.
- [x] Подключить перехват в `ModuleReaderPage.tsx` для `components.img` (Способ А) и fenced-блока ```` ```sim ```` (Способ Б).
- [x] Добавить `compact` пропс в 6 новых симуляторов; подключить ленивую загрузку всех 9 вкладок в `SimulatorsPage.tsx` и единый каталог лабораторий + 3D-разрезов.
- [x] Добавить тест-проверку записей `SVG_REPLACEMENT_REGISTRY` и сверку существования файлов `.svg` в `курс по автоэлектрике/images/`.

### Волна 1 — Быстрый выигрыш на готовых движках (1–2 дня, 18 SVG) — *выполнено*
- [x] Зарегистрированы 18 ключевых SVG в `svgReplacementRegistry.ts` (`circuit`, `relay`, `motor`, `can-lin`, `vacuum`, `sensor`, `charging`, `ignition`, `pwm`, и 2 готовых 3D-разреза `model-3d` для `module_05/fig_02` и `fig_03` в режиме Click-to-Activate).
- [x] Добавлены 6 новых симуляторов двойного назначения (`CanLinSimulator`, `VacuumBoostSimulator`, `SensorDividerSimulator`, `ChargingBatterySimulator`, `IgnitionLabSimulator`, `PwmHBridgeSimulator`).
- [x] Подавлено дублирование `<ContextualSimulatorCard />` в `ModuleReaderPage.tsx`, если в подглаве уже есть встроенная замена SVG.

### Волна 2 — Осциллограф и «оживлённые» SVG (2–3 дня) — *выполнено*
- [x] Реализован ленивый встраиваемый осциллограф `MiniScopeViewer.tsx` (10 пресетов: `ckp-cmp`, `maf-map-tps`, `lambda-o2`, `cat-p0420`, `rel-compression`, `current-ripple`, `px-pressure`, `dx-cranking`, `attenuator-dc-ac`, `fuel-cut-o2`).
- [x] Реализован `HotspotSvgViewer.tsx` с режимом проверки (18 пресетов распиновок и карт: `OBD-II`, `COP`, `LSU 4.9`, `Deutsch 9`, `24N/24S`, `DoIP/SGW`, `BMW ISTA`, `SRS`, `HV`, утопленник и др.).

### Волна 3 — Доменные движки (3–5 дней) — *выполнено (итого **104 SVG** из 202)*
- [x] Реализован `ProbeTraceViewer.tsx` (8 пресетов трассировки: половинное деление, `VAG/DIN`, `Toyota EWD`, `US Power`, общая масса, `CAN Joint`, оптическое кольцо `MOST`, стартер `50/30/G102`).
- [x] Реализован `FluidPressureViewer.tsx` (4 режима: `A/C LP/HP`, `Common Rail`, `EVAP/PCV/EGR`, пневмоподвеска).
- [x] Реестр `svgReplacementRegistry.ts` расширен до **104 проверенных SVG** (0 отсутствующих файлов на диске).

---

## Чек-лист при замене каждой SVG-схемы

1. **Есть ли интерактивная ценность?** Студент может изменить ≥ 1 параметр или внести неисправность и увидеть живую реакцию приборов.
2. **Есть ли мини-задание (`task`)?** 1–2 конкретных действия («увеличь сечение / сдвинь фазу / найди обрыв»), без спойлера ответа.
3. **Работает ли тумблер «Статичная схема»?** Исходный SVG доступен в один клик и открывается в Lightbox.
4. **Не вырос ли главный чанк?** Новый движок грузится через `React.lazy`, `index-*.js` остаётся `< 150 КБ gzip`.
5. **Останавливается ли анимация вне экрана?** `paused={true}` снимает `requestAnimationFrame` / таймеры.
