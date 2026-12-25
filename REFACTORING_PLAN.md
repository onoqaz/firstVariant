# План рефакторинга «Автоэлектрик Лаб» (`action/`)

> Дата: 2026-12-25 · обновлён после коммита `48718dc` · Стек: React 19 + Vite 6 + Tailwind 4 + TS 5.8 (strict) · API: Node 22 `node:sqlite` · Деплой: Docker (nginx + api)

## Уже сделано (коммит `48718dc`)

- [x] **Мёртвый код:** удалены неиспользуемые редиректы `/quizzes`, `/review`, `NavItem.badge`, `--bg-surface`, `lastSavedAt`, `toggleModuleComplete`, поля игр `genreLabel`/`estimatedMinutes`/`wireLabels`/`scenarioTag`, ~160 строк хелперов в `sync-course.mjs`, лишние `export`.
- [x] **`tsconfig.json`:** включены `noUnusedLocals` и `noUnusedParameters` — часть проверок «линтера» уже работает в `tsc -b`.
- [x] **Объём JSON:** `quizzes.json` 1,4 МБ → **0,89 МБ** (убраны неиспользуемые поля); `courseData.json` −21 КБ (сейчас 3,9 МБ — главная проблема остаётся).
- [x] **Общие игровые утилиты:** `features/games/gameUtils.ts` (`calculateStars`, `isPassingStars`, `shuffleArray`, `PASS_MAX_MISTAKES`) — первый кандидат на unit-тесты.
- [x] **Нумерация модулей:** `01–39` без `17b`, 4 уровня (`10/10/10/9`); уровни вычисляются по диапазону номеров в `getModuleMeta()` вместо `Set` с id.
- [x] **Версионирование localStorage (частично):** ключ `-v2` + автомиграция из `-v1`. Полноценный `schemaVersion` — в этапе 3.

## 0. Текущее состояние — ключевые находки

| # | Проблема | Где | Влияние |
|---|----------|-----|---------|
| 1 | `courseData.json` (**3,9 МБ**) импортируется статически в `Layout.tsx` → попадает в главный бандл (`index-*.js` = **7,76 МБ / 1,90 МБ gzip**). Также `quizzes.json` (0,89 МБ) и `blindCases.json` (42 КБ) | `components/Layout.tsx`, `course/*`, `quiz/QuizRunnerPage.tsx`, `course/WarmupWidget.tsx`, `garageSim/GarageSimPage.tsx` | Медленная первая загрузка, огромный JS-чанк |
| 2 | Нет code-splitting: все 14 страниц импортируются eagerly в `App.tsx`; `three` и `mermaid` тоже в общем графе | `src/App.tsx` | Бандл тянет three.js + mermaid даже на странице курса |
| 3 | «Божьи компоненты» 800–1900 строк, данные + логика + UI в одном файле | `XRaySchematicsPage` (1908), `WorkbenchPage` (1343), `GarageToolsPage` (1324), `MultimeterProbePage` (1197), `OscilloscopePage` (1175), `HuntGamesPage` (1136), `Car3DRepairPage` (1090), `CarScene3D` (1050), `VisualQuizChallenges` (1037), `GarageSimPage` (868), `ModuleReaderPage` (796) | Сложно поддерживать, нельзя тестировать |
| 4 | Store (470 строк) — один контекст на всё: любое изменение (тема, чек-лист) ререндерит всех потребителей `useProgress()`; экшены пересоздаются каждый рендер; правила начисления XP/денег захардкожены внутри; миграция `v1→v2` смешана с остальной логикой | `store/useProgressStore.tsx` | Лишние ререндеры, бизнес-правила не тестируемы |
| 5 | Тип `ProgressState` и валидация дублируются вручную на клиенте и сервере | `useProgressStore.tsx` ↔ `server/index.mjs` | Рассинхрон при добавлении полей |
| 6 | Сервер сохраняет **весь** прогресс через DELETE + INSERT всех таблиц на каждый PUT (раз в 300 мс); нет миграций схемы; роутинг через if-цепочку | `server/index.mjs` | Нагрузка, риск потери данных при эволюции схемы |
| 7 | Нет тестов, линтера, форматтера, CI (из проверок — только `tsc` strict + `noUnused*`); локально нет `node_modules` — сборка/typecheck только через `docker compose build web` | весь проект | Рефакторинг «вслепую», медленный цикл обратной связи |
| 8 | 3 независимые реализации Web Audio (`AudioContext`) | `car3d/soundEngine.ts`, `games/gameSfx.ts`, `probe/MultimeterProbePage.tsx` | Дублирование, утечки контекстов |
| 9 | Хардкод метаданных курса в скрипте синхронизации (диапазоны уровней/треков в `getModuleMeta()`, id модуля слепых кейсов `'27'`) + банк обогащения 149 КБ в `.mjs` | `scripts/sync-course.mjs`, `scripts/courseEnrichmentBank.mjs` | Новые модули/перенумерация требуют правки кода |
| 9a | **Id модулей размазаны по коду:** при перенумерации пришлось править ~20 файлов (4 файла игр, `registry.ts`, `levelBossData.ts`, `glossaryData.ts`, `subchapterPractice.ts`, `simulatorsMeta.ts`, 7 инфографик и т.д.) | `features/games/data/*`, `features/course/*`, `features/simulators/*` | Любая реорганизация курса — дорогая и рискованная |
| 9b | Данные игр в TS-коде: `puzzleGames.ts` — 1290 строк | `features/games/data/*` | Контент смешан с кодом |
| 10 | Service Worker — ручной, версия кэша меняется вручную (`v9`), кэширует всё подряд cache-first | `public/sw.js` | Устаревший контент, раздувание кэша |
| 11 | Прочее: имя каталога с кириллицей и пробелами в Dockerfile/compose; `/api/health` светит `dbPath`; клиент не передаёт `profile`; `vite proxy` жёстко на `http://api:3001` (не работает вне Docker) | Docker, `server`, `vite.config.ts` | Хрупкость окружения |

---

## Этап 1. Страховочная сетка (1–2 дня) — *выполнено*

**Цель:** чтобы дальнейшие изменения были безопасными.

- [x] Добавить **ESLint** (flat config, `typescript-eslint`, `eslint-plugin-react-hooks`) + **Prettier**; скрипты `lint`, `format`, `typecheck`.
- [x] Добавить **Vitest** + `@testing-library/react` + `jsdom`.
- [x] Первые тесты (характеризационные, фиксируют текущее поведение — **8 файлов, 35 тестов зелёные**):
  - `games/gameUtils.ts` (звёзды, порог прохождения `< 2★`, перемешивание);
  - миграция localStorage `v1 → v2` (переименование id модулей);
  - редьюсеры прогресса (XP за подглаву/модуль/игру/кейс, ранги);
  - `sanitizeState` сервера (вынесен в `server/sanitizeState.mjs`);
  - чистые функции: `decodeWireCode`, `checkULamp`/`checkDeltaUGnd`/…, `circuitEngine.ts`, `courseSequence.ts`;
  - smoke-тест: каждый маршрут рендерится без ошибок.
- [x] `rollup-plugin-visualizer` — зафиксирован базовый размер бандла (метрика «до»): главный чанк `index-*.js` = **7 757,40 КБ (1 894,75 КБ gzip)**.
- [x] GitHub Actions: `npm ci → sync → lint → typecheck → test → build` (`.github/workflows/ci.yml`).
- [x] `vite.config.ts`: прокси из env `VITE_API_TARGET` (дефолт `http://localhost:3001`; в `docker-compose.yml` задано `http://api:3001`).
- [x] Запуск проверок через Docker: `docker compose run --rm --no-deps --entrypoint sh web-dev -c "npm run lint && npm run typecheck && npm test"`.
- [x] ~~`noUnusedLocals` / `noUnusedParameters`~~ — сделано.

**Критерий готовности:** CI-пайплайн настроен, все проверки зелёные (0 lint errors, 35/35 tests), есть отчёт `dist/stats.html` о размере бандла.

---

## Этап 2. Производительность загрузки (2–3 дня) — *выполнено*

### 2.1 Ленивые маршруты
- [x] Все страницы в `App.tsx` → `React.lazy` + `<Suspense fallback={<PageSkeleton/>}>` (`src/components/PageSkeleton.tsx`).
- [x] Вынесена таблица маршрутов в `src/app/routes.tsx` (один источник для роутера и навигации `Layout` `getNavGroups`).
- [x] `mermaid` — динамический `import('mermaid')` только при наличии диаграммы в модуле (`mermaid.core`: отдельный чанк **678,14 КБ / 166,03 КБ gzip**).
- [x] `three` — остаётся только в асинхронном чанке `Car3DRepairPage` (**639,95 КБ / 161,90 КБ gzip**).

### 2.2 Данные курса вне бандла
- [x] `sync-course.mjs` генерирует в `public/data/` (в `.gitignore` и `.dockerignore`, раздаётся nginx с gzip и `Cache-Control: public, must-revalidate`):
  - `course-index.json` — лёгкий индекс (**50,0 КБ** raw);
  - `search-index.json` — индекс для ленивого полнотекстового поиска в сайдбаре;
  - `modules/<id>.json` — полный контент модуля;
  - `quizzes/<id>.json`, `blind-cases.json`.
- [x] Слой доступа `src/shared/api/courseRepo.ts`: `getCourseIndex()`, `getSearchIndex()`, `getModule(id)`, `getQuiz(id)`, `getBlindCases()` с in-memory кэшем и дедупликацией запросов.
- [x] Хуки `useCourseIndex()`, `useModule(id)`, `useBlindCases()`.
- [x] Переведены `Layout`, `CourseListPage`, `ModuleReaderPage`, `QuizRunnerPage`, `WarmupWidget`, `GarageSimPage`, `courseSequence.ts`.
- [x] Статические импорты `src/data/*.json` полностью удалены; устаревшие монолитные файлы удаляются в `sync-course.mjs`.

**Критерий выполнен:** главный чанк `index-*.js` снижен с **7 757,40 КБ (1 894,75 КБ gzip)** → **322,11 КБ (102,91 КБ gzip)** (**−94,6 % gzip**, цель `< 300 КБ gzip` перевыполнена почти в 3 раза). `courseData` не попадает в JS.

---

## Этап 3. Состояние прогресса (2–3 дня)

```mermaid
flowchart LR
  UI["Компоненты"] -->|"dispatch(action)"| R["progressReducer (чистый)"]
  R --> S["ProgressState"]
  S --> P["persistence: localStorage + API (debounce, beacon)"]
  Rules["rewards.ts (XP/₽ правила)"] --> R
  Schema["shared/progressSchema (zod)"] --> R
  Schema --> Srv["server sanitize"]
```

- [ ] Вынести бизнес-правила в `src/features/progress/rewards.ts` (константы: `XP_SUBCHAPTER = 10`, `XP_MODULE = 50`, награды за игры/боссов/кейсы).
- [ ] `useState` + 12 экшенов → `useReducer(progressReducer)` — чистая функция, покрыта тестами.
- [ ] Разделить контексты: `ProgressStateContext` / `ProgressActionsContext` (стабильные экшены) или перейти на **Zustand** с селекторами (`useProgress(s => s.xp)`).
- [ ] Вынести синхронизацию в `progressSync.ts` (hydrate, миграция localStorage, debounce, `sendBeacon`, статус) — отдельный хук `useProgressSync`.
- [ ] Тема — отдельный маленький контекст/хук `useTheme` (не триггерит сохранение прогресса на сервер).
- [ ] Версионирование локального состояния (`schemaVersion` + цепочка функций миграции) вместо ключей `-v1`/`-v2`; перенести текущую миграцию `v1→v2` в `progressMigrations.ts`.

---

## Этап 4. Общая схема клиент ↔ сервер (1–2 дня)

- [ ] Каталог `shared/` (вне `src` и `server`), например `shared/progressSchema.ts` на **zod**: тип `ProgressState` выводится из схемы (`z.infer`), та же схема валидирует на сервере.
- [ ] Сервер на TypeScript (запуск через `node --experimental-strip-types` (Node 22.6+) или сборка `tsc`/`tsup`).

---

## Этап 5. Сервер API (2–3 дня)

- [ ] Разбить `server/index.mjs` на модули: `db.ts` (подключение, PRAGMA), `migrations/` (нумерованные SQL + таблица `schema_version`), `repo/progressRepo.ts`, `routes/progress.ts`, `http.ts` (sendJson, readJsonBody, ошибки).
- [ ] Минимальный роутер (или `Hono`/`Fastify` — по желанию; сейчас 0 зависимостей, это плюс).
- [ ] Инкрементальное сохранение: заменить «удалить всё и вставить» на diff/upsert либо **PATCH-события** (`POST /api/progress/events` — `chapterCompleted`, `questionRated`, …). Как промежуточный шаг — хранить снапшот в одной JSON-колонке + нормализованные таблицы только для аналитики.
- [ ] Оптимистическая конкуренция: клиент шлёт `updatedAt`, сервер отвечает `409` при конфликте (две вкладки).
- [ ] `/api/health` — убрать `dbPath`; добавить rate-limit на PUT.
- [ ] Тесты API (Vitest + реальная SQLite в `:memory:`).
- [ ] Профили: либо явно поддержать (`?profile=` с клиента + выбор профиля в UI), либо удалить мёртвую логику.

---

## Этап 6. Декомпозиция крупных компонентов (5–8 дней, итеративно)

**Шаблон для каждой фичи:**
```
features/<name>/
  data/        // статические таблицы, пресеты (без React)
  model/       // чистая логика + тесты
  hooks/       // состояние фичи
  components/  // UI-блоки (вкладки, карточки, SVG)
  <Name>Page.tsx  // < 200 строк: компоновка
```

| Приоритет | Файл | Что вынести |
|-----------|------|-------------|
| 1 | `xray/XRaySchematicsPage.tsx` (1976) | `SCHEMATICS` (~970 строк данных) → `data/schematics.ts`; `CONNECTORS`, `generateMirrorQuestion` → `model/`; вкладки `SchoolsTab`, `MirrorTab`; общий `<SvgSchematic nodes wires/>` |
| 2 | `tools/GarageToolsPage.tsx` (1403) | `FREE_*`, `FUSE_*`, `*_COLORS`, `CHECKLISTS` → `data/`; `decodeWireCode`, `getWireTrapNote` → `model/wireDecoder.ts`; секции `FuseSection`, `WireSection`, `ColorsSection`, `ChecklistsSection`, `ResourcesSection` |
| 3 | `workbench/WorkbenchPage.tsx` (1416) | `LABS` → `data/`; валидаторы `check*` → `model/validators.ts`; каждая лабораторная — отдельный компонент |
| 4 | `probe/MultimeterProbePage.tsx`, `scope/OscilloscopePage.tsx` | генераторы сигналов/измерений → `model/`; звук → общий `audio` |
| 5 | `car3d/CarScene3D.tsx`, `Car3DRepairPage.tsx` | сцена three.js → класс/хук `useThreeScene` с корректным `dispose()`; построение мешей по узлам; UI-панели отдельно |
| 6 | `hunt/HuntGamesPage.tsx`, `quiz/VisualQuizChallenges.tsx`, `garageSim`, `mistakes`, `fuelTrims` | по тому же шаблону |
| 7 | `course/infographics/*` + `OhmKirchhoffInfographic.tsx` | перенести `OhmKirchhoffInfographic` в `infographics/`; общий `InfographicFrame`; реестр `infographics/index.ts` с lazy-загрузкой |
| 8 | `games/engines/*` (`InteractivePuzzleEngine` 672) + `games/data/*` (`puzzleGames.ts` 1290) | каждый режим пазла (`SequenceView`, `WirePatchView`, `CalibrationView`, `ForensicView`) — отдельный файл; данные игр → JSON рядом с контентом курса (см. этап 8) |

---

## Этап 7. Общие модули `src/shared/` (1–2 дня)

- [ ] `shared/audio/audioEngine.ts` — единый ленивый `AudioContext` (resume по жесту пользователя), API `playTone`, `playSfx`; заменить 3 реализации.
- [ ] `shared/ui/` — повторяющиеся элементы (Card, Tabs, Badge, Button, Modal, ProgressBar) — сейчас дублируются Tailwind-классами по страницам.
- [ ] `shared/lib/` — `clamp`, `parseNumericInput`, форматирование чисел/рублей, `useLocalStorage` (заменит ручной код в `Layout`).
- [ ] Алиасы путей `@/` (`tsconfig paths` + `vite resolve.alias`) вместо `../../`.

---

## Этап 8. Конвейер контента (1–2 дня)

- [ ] Метаданные модуля (уровень, трек, краткое название, **стабильный slug**) — во **frontmatter** markdown-файлов вместо диапазонов в `getModuleMeta()`.
- [ ] **Стабильные идентификаторы модулей:** привязывать игры, боссов, глоссарий, практику, симуляторы и прогресс к slug (`vacuum-systems`), а не к порядковому номеру `24`. Порядок — отдельное поле. Тогда перестановка модулей = правка frontmatter, без миграции БД и ~20 файлов кода.
- [ ] Модуль слепых кейсов — флаг во frontmatter вместо `m.id === '27'`.
- [ ] `courseEnrichmentBank.mjs` (148 КБ) → данные в `курс по автоэлектрике/enrichment/*.json|yaml` рядом с модулями; скрипт только читает.
- [ ] Валидация результата синка (zod-схема `CourseModule`) — падение сборки при битом модуле, а также проверка, что каждый id/slug в данных игр/боссов/глоссария существует в курсе.
- [ ] Генерировать TS-типы из схемы, удалить ручной `types/course.ts`.
- [ ] Инкрементальный синк (хэш файла) — ускорит `predev`.

---

## Этап 9. Инфраструктура (1 день)

- [ ] Переименовать каталог `курс по автоэлектрике` → `course-content/` (или задать через env `COURSE_DIR`) — устраняет проблемы кодировки в Dockerfile/compose (сейчас там «кракозябры»).
- [ ] Service Worker → `vite-plugin-pwa` (Workbox): версия кэша из хэша сборки, `stale-while-revalidate` для `/data/*`, лимиты кэша.
- [ ] `public/models-3d/*.html` (по ~1 МБ) — вынести инлайн-ресурсы в отдельные файлы/`glb`, грузить по требованию.
- [ ] Dockerfile: `npm ci` с lock-файлом; отдельный Dockerfile для api (не монтировать исходники в `node:22-slim`); healthcheck в compose.

---

## Порядок и оценка

```mermaid
flowchart LR
  E1["1. Тесты/линт/CI"] --> E2["2. Lazy + данные вне бандла"]
  E1 --> E3["3. Store"]
  E3 --> E4["4. Общая схема"]
  E4 --> E5["5. Сервер"]
  E2 --> E6["6. Декомпозиция"]
  E6 --> E7["7. shared/"]
  E2 --> E8["8. Контент-пайплайн"]
  E5 --> E9["9. Инфраструктура"]
  E8 --> E9
```

| Этап | Оценка | Риск | Эффект |
|------|--------|------|--------|
| 1. Страховочная сетка | 1–2 д | низкий | основа для всего |
| 2. Производительность | 2–3 д | средний | ★★★ |
| 3. Store | 2–3 д | средний | ★★ |
| 4. Общая схема | 1–2 д | низкий | ★★ |
| 5. Сервер | 2–3 д | средний (данные!) | ★★ |
| 6. Декомпозиция | 5–8 д | низкий (итеративно) | ★★★ поддерживаемость |
| 7. shared/ | 1–2 д | низкий | ★ |
| 8. Контент (+ стабильные slug) | 2–3 д | средний (миграция прогресса) | ★★★ |
| 9. Инфраструктура | 1 д | средний | ★ |
| **Итого** | **~17–27 дней** | | |

## Правила проведения

1. Один этап/фича — один PR; без смешивания рефакторинга и новых функций.
2. Перед переносом кода — характеризационный тест, после — тот же тест зелёный.
3. Перед этапом 5 — бэкап `data/progress.db` и скрипт миграции с проверкой на копии реальной БД.
4. Метрики после каждого этапа: размер главного чанка, LCP на `/course`, число строк в крупнейшем файле.

## Целевые метрики

- Главный JS-чанк: **< 300 КБ gzip** (было **1,90 МБ gzip / 7,76 МБ**, стало **102,91 КБ gzip / 322,11 КБ** — выполнено на этапе 2).
- Ни одного файла компонента > **400 строк**.
- Покрытие тестами `model/` и редьюсера прогресса: **≥ 80 %**.
- 0 ручных дублирований типа `ProgressState`.
- 0 захардкоженных номеров модулей в коде фич (только slug из контента).
