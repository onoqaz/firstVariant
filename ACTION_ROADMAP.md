# Дорожная карта «Автоэлектрик Лаб» (`action/`)

> Обновлено: 2026-12-28 · Единый документ (объединяет бывшие `REFACTORING_PLAN.md` и `SVG_TO_SIMULATORS_PLAN.md`).
> Стек: React 19 + Vite 6 + Tailwind 4 + TS 5.8 (strict) · API: Node 22 `node:sqlite` · Деплой: Docker (nginx + api).
> **Фактический масштаб:** **44 модуля** (`01`–`44`), **214 SVG** в `курс по автоэлектрике/images/`, **111 интерактивных замен** (51,9 %) в `svgReplacementRegistry.ts`, **3** автономных 3D-разреза в `public/models-3d/` (`automotive-starter.html`, `automotive-alternator.html`, `automotive-wiper-park.html`).
> **Локальные проверки:** `action/node_modules` установлен, `npm run lint`, `npm run typecheck`, `npm test` запускаются напрямую.

---

## Текущий статус (кратко)

| Направление | Статус | Ключевая метрика |
|-------------|--------|------------------|
| Рефакторинг · Этап 1 (страховочная сетка) | Готово | ESLint (0 errors, 0 warnings) + Prettier + Vitest (16 файлов, 73 теста) + CI (`.github/workflows/ci.yml`) |
| Рефакторинг · Этап 2 (производительность) | Готово | `index-*.js`: **322,72 КБ / 102,96 КБ gzip** (−94,6 % к исходным 1,90 МБ gzip); `ModuleReaderPage`: **538,39 КБ / 151,56 КБ gzip** |
| Замена SVG · Волны 0–3+ | Готово | **125 / 206 SVG** (60,7 %) в реестре + disk-check тест `svgRegistry.test.mjs` + fenced-блоки ```` ```sim ```` |
| Рефакторинг · Этап 3 (store прогресса) | Готово | `features/progress/` (`rewards`, `progressReducer`, `progressMigrations`, `progressSync`, `useTheme`); 65/65 тестов зелёные |
| Рефакторинг · Этап 4 (общая схема zod) | Не начато | `shared/progressSchema.ts` отсутствует |
| Рефакторинг · Этап 5 (API-сервер) | В работе | Модули `db.mjs`, `progressRepo.mjs`, `app.mjs`, `index.mjs` + `schema_version` + rate-limit + тесты `:memory:` SQLite; остались upsert и `409` |
| Рефакторинг · Этап 6 (декомпозиция) | В работе | Разбиты `XRaySchematicsPage` (1908 → 132), `WorkbenchPage` (1426 → 110) и `GarageToolsPage` (1403 → 78); крупнейшие оставшиеся страницы: `MultimeterProbePage` / `OscilloscopePage` (~1175) |
| Рефакторинг · Этап 7 (`shared/`) | В работе | Готов `shared/audio/audioEngine.ts` (единый `AudioContext`); остались `shared/ui`, `shared/lib`, алиасы `@/` |
| Рефакторинг · Этап 8 (контент-пайплайн) | Не начато | `courseEnrichmentBank.mjs` (1384 строки), числовые ID модулей |
| Рефакторинг · Этап 9 (инфраструктура) | Не начато | Ручной `public/sw.js` (`autoelectric-lab-v11`), кириллический путь контента |

---

## Часть I. Архитектура и рефакторинг

### Этап 0. Уже сделано ранее (коммит `48718dc` и последующие)
- [x] Удалён мёртвый код (`/quizzes`, `/review`, `NavItem.badge`, `--bg-surface`, `lastSavedAt`, `toggleModuleComplete`, лишние поля игр и хелперы `sync-course.mjs`).
- [x] `tsconfig.json`: включены `noUnusedLocals` и `noUnusedParameters`.
- [x] Объём `quizzes.json` сокращён (1,4 МБ → 0,89 МБ), далее данные полностью вынесены из JS-бандла в `public/data/`.
- [x] Вынесены общие игровые утилиты `features/games/gameUtils.ts`.
- [x] Убрана `17b`, диапазонная нумерация модулей (сейчас `01`–`44`, `public/data/modules/`).

### Этап 1. Страховочная сетка — *выполнено*
- [x] ESLint (flat config, `typescript-eslint`, `eslint-plugin-react-hooks`) + Prettier (`lint`, `format`, `typecheck`).
- [x] Vitest + `@testing-library/react` + `jsdom` (расширено до **16 тест-файлов, 73 теста**).
- [x] `rollup-plugin-visualizer` (`npm run analyze`), зафиксирована базовая метрика (`7 757,40 КБ / 1 894,75 КБ gzip`).
- [x] GitHub Actions CI: `.github/workflows/ci.yml`.
- [x] `vite.config.ts`: прокси из `VITE_API_TARGET` (дефолт `http://localhost:3001`; в Docker `http://api:3001`).
- [x] Вынесена и протестирована серверная санитизация `server/sanitizeState.mjs`.

### Этап 2. Производительность загрузки — *выполнено*
- [x] Ленивые маршруты в `src/app/routes.tsx` (`React.lazy` + `<Suspense fallback={<PageSkeleton/>}>`).
- [x] Динамический `import('mermaid')` (отдельный чанк `mermaid.core` ~662 КБ raw) и `three` внутри `Car3DRepairPage` (~625 КБ raw).
- [x] Данные курса вынесены в `public/data/` (`course-index.json`, `search-index.json`, `modules/<id>.json`, `quizzes/<id>.json`, `blind-cases.json`) через `sync-course.mjs`.
- [x] Слой доступа `src/shared/api/courseRepo.ts` с кэшем и дедупликацией; удалены статические импорты `src/data/*.json`.
- [x] Главный бандл: **319,8 КБ / 101,84 КБ gzip** (цель `< 300 КБ gzip` выполнена).
- [x] **Чанк `ModuleReaderPage-*.js` разгружен:** **672,1 КБ / 178,87 КБ gzip → 528,99 КБ / 149,34 КБ gzip** (−143,1 КБ raw / −29,53 КБ gzip) за счёт `React.lazy` для 19 инфографик в `SubchapterInlineWidget.tsx` и 3 симуляторов в `ContextualSimulatorCard.tsx`. При желании вынести `svgReplacementRegistry.ts` в `public/data/` на следующем шаге.

### Этап 3. Состояние прогресса — *выполнено*
- [x] Вынесены бизнес-правила и константы XP/денег/рангов в `src/features/progress/rewards.ts`.
- [x] Вынесен чистый `progressReducer` в `src/features/progress/progressReducer.ts` + типы в `src/features/progress/types.ts`.
- [x] Вынесены миграции с `schemaVersion` (цепочка `v1 → v2 raw → v2 versioned`) в `src/features/progress/progressMigrations.ts`.
- [x] Вынесена синхронизация с `/api/progress` (`hydrate`, debounce `PUT`, `sendBeacon`, `resetRemote`) в `src/features/progress/progressSync.ts`.
- [x] Тема вынесена в отдельный `src/features/progress/useTheme.tsx` (не триггерит `PUT /api/progress` и не ререндерит потребителей прогресса).
- [x] `src/store/useProgressStore.tsx` разделён на `ProgressStateContext` и `ProgressActionsContext` (стабильные memoized экшены) с сохранением обратной совместимости `useProgress()`.
- [x] Unit-тесты для `progressReducer`, `rewards` и `progressMigrations`.

### Этап 4. Общая схема клиент ↔ сервер (1–2 дня)
- [ ] Каталог `shared/progressSchema.ts` на `zod`: тип `ProgressState` выводится через `z.infer`, одна схема валидирует клиент и сервер (устранить дублирование между `features/progress/types.ts` и `server/sanitizeState.mjs`).
- [ ] Перевод сервера на TypeScript (`node --experimental-strip-types` в Node 22.6+ или сборка `tsc`/`tsup`).

### Этап 5. Сервер API — *в работе*
- [x] Разбит `server/index.mjs` (433 → 26 строк) на модули: `db.mjs`, `progressRepo.mjs`, `app.mjs`, `index.mjs`, `sanitizeState.mjs`.
- [x] Добавлена таблица `schema_version` (инициализация версией `1`).
- [ ] Инкрементальное сохранение: заменить «удалить всё и вставить» на diff/upsert либо PATCH-события (`POST /api/progress/events`).
- [ ] Оптимистическая конкуренция (`updatedAt` → `409 Conflict` при правках из нескольких вкладок).
- [x] `/api/health` — убран `dbPath`; добавлен sliding-window rate-limit (`429`) на `PUT`/`POST`.
- [x] Тесты API на Vitest + реальная SQLite `:memory:` (`server/api.test.mjs`).
- [ ] Определиться с `profile`: поддержать на клиенте либо удалить мёртвую логику.

### Этап 6. Декомпозиция крупных компонентов (5–8 дней, итеративно)

Шаблон для каждой фичи: `data/` (без React) → `model/` (чистая логика + тесты) → `hooks/` → `components/` → `<Name>Page.tsx` (`< 200` строк).

| Приоритет | Файл | Строк | Что вынести |
|-----------|------|------:|-------------|
| 1 | `xray/XRaySchematicsPage.tsx` | ~~1908~~ → ~130 | **Готово:** `data/schematics.ts`, `model/mirrorQuiz.ts` (+ тесты), `components/SchoolsTab.tsx`, `components/MirrorTab.tsx` |
| 2 | `workbench/WorkbenchPage.tsx` | ~~1426~~ → 110 | **Готово:** `model/workbenchModel.ts` (+ тесты), `components/PowerRelayLabs.tsx`, `components/ControlSensorLabs.tsx`, `components/BenchValidatorSection.tsx` |
| 3 | `tools/GarageToolsPage.tsx` | ~~1403~~ → 78 | **Готово:** `data/toolsData.ts`, `model/wireDecoder.ts` (+ тесты калькуляторов), `components/CalcToolsSections.tsx`, `components/ReferenceToolsSections.tsx` |
| 4 | `games/data/puzzleGames.ts` | 1290 | данные игр → JSON рядом с контентом курса (см. Этап 8) |
| 5 | `probe/MultimeterProbePage.tsx` | 1197 | генераторы замеров → `model/`; звук → `shared/audio` |
| 6 | `scope/OscilloscopePage.tsx` | 1175 | генераторы сигналов → `model/`; переиспользовать общий движок с `MiniScopeViewer.tsx` |
| 7 | `hunt/HuntGamesPage.tsx` | 1136 | сценарии → `data/`; движок проверки → `model/`; карточки UI |
| 8 | `car3d/Car3DRepairPage.tsx` + `CarScene3D.tsx` | 1090 + 1050 | сцена Three.js → `useThreeScene` с корректным `dispose()`; починить lint-warning `cameraPreset` в `CarScene3D.tsx:1157` |
| 9 | `quiz/VisualQuizChallenges.tsx` | 1037 | разбить по типам заданий |
| 10 | `garageSim/GarageSimPage.tsx` | 881 | вынести UI-шаги и расчёт бюджета |
| 11 | `course/ModuleReaderPage.tsx` + `infographics/*` | 853 | разгрузить чанк (**672 КБ**): lazy-реестр инфографик + перенос `OhmKirchhoffInfographic` в `infographics/` |

**Дополнительный мелкий долг (lint warnings):**
- [x] `CarScene3D.tsx:1157`: убрана лишняя зависимость `cameraPreset` в mount `useEffect`.
- [x] `HotspotSvgViewer.tsx:130`: `pins` обёрнут в `useMemo`.
- [x] `engineLoaders.ts`: убраны все 13 приведений `as unknown as`, добавлен строгий `lazyStandaloneSim<TState>`.

### Этап 7. Общие модули `src/shared/` (1–2 дня)
- [x] `shared/audio/audioEngine.ts` — единый ленивый `AudioContext` + `playTone` + тесты; все 3 потребителя (`soundEngine.ts`, `gameSfx.ts`, `MultimeterProbePage.tsx`) переведены.
- [ ] `shared/ui/` — базовые `Card`, `Tabs`, `Badge`, `Button`, `Modal`, `ProgressBar`.
- [ ] `shared/lib/` — `clamp`, `parseNumericInput`, форматирование чисел/рублей, `useLocalStorage`.
- [ ] Алиасы путей `@/` в `tsconfig.json` и `vite.config.ts`.

### Этап 8. Контент-пайплайн (2–3 дня)
- [ ] Метаданные модуля (уровень, трек, краткое имя, **стабильный `slug`**, флаг слепых кейсов) перенести во **frontmatter** markdown-файлов вместо диапазонов в `getModuleMeta()`.
- [ ] Привязать игры, боссов, глоссарий, практику, симуляторы, реестр SVG и прогресс к `slug`, а не к числовым ID модулей.
- [ ] Вынести `scripts/courseEnrichmentBank.mjs` (1384 строки) и `scripts/editorialDistractors.mjs` (962 строки) в JSON/YAML рядом с контентом.
- [ ] Валидация синка через `zod` (падение сборки при битом модуле или несуществующем `slug`).
- [ ] Генерация TS-типов из схемы вместо ручного `types/course.ts`; инкрементальный синк по хэшу файла.

### Этап 9. Инфраструктура (1 день)
- [ ] Переименовать `курс по автоэлектрике/` → `course-content/` (или задать через env `COURSE_DIR`).
- [ ] Заменить ручной `public/sw.js` (сейчас `autoelectric-lab-v11`) на `vite-plugin-pwa` (Workbox): версия из хэша сборки, `stale-while-revalidate` для `/data/*`, лимиты кэша.
- [ ] Облегчить `public/models-3d/*.html` (~1 МБ каждый) — вынести общие ресурсы или грузить только по клику (уже click-to-activate внутри модулей).
- [ ] Docker: `npm ci`, отдельный Dockerfile для `api`, `healthcheck` в compose.

---

## Часть II. Замена статичных SVG интерактивными симуляторами

### Что уже сделано (Волны 0–3 — *выполнено*)
- [x] **Способ А (реестр-перехватчик):** в `ModuleReaderPage.tsx` `components.img` проверяет `SVG_REPLACEMENT_REGISTRY` и рендерит `<InteractiveFigure>` с тумблером **«Интерактив / Статичная схема»**, `ErrorBoundary` и `IntersectionObserver` (`useViewportActive.ts` ставит анимации на паузу вне экрана).
- [x] **Способ Б (fenced-блок ```` ```sim ````):** поддержан в `ModuleReaderPage.tsx` для новых интерактивных вставок прямо в Markdown без правки TS.
- [x] **Встраиваемые движки** (`action/src/features/simulators/embedded/`): `InteractiveFigure`, `MiniScopeViewer`, `HotspotSvgViewer`, `ProbeTraceViewer`, `FluidPressureViewer`, `engineLoaders` (все через `React.lazy`), `useViewportActive`.
- [x] **9 автономных симуляторов** (`action/src/features/simulators/`): `AutomotiveCircuitSimulator`, `RelaySimulator`, `ElectricMotorSimulator`, `CanLinSimulator`, `VacuumBoostSimulator`, `SensorDividerSimulator`, `ChargingBatterySimulator`, `IgnitionLabSimulator`, `PwmHBridgeSimulator`.
- [x] **Подавление дублей:** `ContextualSimulatorCard` скрывается в `ModuleReaderPage.tsx`, если в подглаве уже есть встроенная замена SVG.
- [x] **Автотесты:** `src/features/simulators/simulators.test.ts` (13 тестов) и `src/features/simulators/embedded/svgRegistry.test.mjs` (сверяет уникальность и реальное наличие всех **125** SVG-файлов на диске в `курс по автоэлектрике/images/`).

### Текущее покрытие реестра: **125 из 206 SVG (60,7 %)**

| Движок (`engine`) | Замен | Примечание |
|-------------------|------:|------------|
| `hotspot-svg` | 20 | Интерактивные пины/распиновки поверх SVG (добавлен `iso7638-ebs`) |
| `probe-trace` | 19 | Трассировка жгута / щуп мультиметра |
| `scope` | 15 | Встраиваемый `MiniScopeViewer` |
| `charging` | 12 | Генератор, АКБ, LIN, просадки |
| `pwm` | 12 | ШИМ и H-мост |
| `fluid-pressure` | 9 | A/C LP/HP, Common Rail, EVAP/PCV/EGR, пневма |
| `circuit` | 7 | Цепь, ΔU, предохранитель |
| `vacuum` | 7 | Вакуум / наддув |
| `can-lin` | 6 | Дифференциальная пара, терминаторы |
| `relay` | 5 | Реле 85–86 → 30–87 |
| `sensor` | 4 | Делитель датчиков / NTC / момент ЭУР |
| `ignition` | 4 | Зажигание COP/DIS |
| `model-3d` | 3 | Click-to-activate (`starter`, `alternator`, `wiper-park`) |
| `motor` | 2 | Электродвигатель |
| **Итого** | **125** | Остальные 81 SVG — в основном чек-листы, регламенты ТО, бизнес-воронки и памятки ТБ |

### Что осталось улучшить по SVG → симуляторам
- [ ] Проверить оставшиеся 103 SVG (включая М40–44, статические схемы могут остаться намеренно): заменять только там, где есть живая причинно-следственная связь («покрутил параметр → изменились приборы»); чек-листы/ТБ/воронки оставить статичными SVG.
- [ ] Вынести переиспользуемую генерацию сигналов из `OscilloscopePage.tsx` в общий `model/` и объединить с `MiniScopeViewer.tsx` (стыкуется с Этапом 6).
- [ ] Убрать дублирующие ветки в `SubchapterInlineWidget.tsx` там, где SVG уже покрыт реестром.
- [ ] После Этапа 8 перевести ключи `svgReplacementRegistry.ts` с числовых путей `module_XX/` на стабильные `slug` модулей.

### Чек-лист при добавлении новой замены SVG
1. Есть ли живая зависимость (≥ 1 параметр или неисправность с реакцией приборов)?
2. Задано ли мини-задание (`task`) в 1–2 действия без спойлера ответа?
3. Работает ли тумблер «Статичная схема» и Lightbox?
4. Грузится ли движок через `React.lazy`, а главный `index-*.js` остаётся `< 150 КБ gzip`?
5. Останавливается ли анимация при `paused={true}` (вне viewport)?

---

## Целевые метрики
- Главный JS-чанк `index-*.js`: **< 300 КБ gzip** (сейчас **102,97 КБ gzip** — выполнено).
- Крупнейший ленивый UI-чанк (`ModuleReaderPage`): снижен с **178,87 КБ gzip → 149,34 КБ gzip**.
- Ни одного файла компонента **> 400 строк**.
- Покрытие тестами `model/` и редьюсера прогресса **≥ 80 %**.
- **0** ручных дублирований типа `ProgressState`.
- **0** захардкоженных номеров модулей в коде фич (только `slug`).
