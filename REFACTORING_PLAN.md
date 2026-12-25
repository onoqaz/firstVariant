# План рефакторинга «Автоэлектрик Лаб» (`action/`)

> Дата: 2026-12-25 · Стек: React 19 + Vite 6 + Tailwind 4 + TS 5.8 (strict) · API: Node 22 `node:sqlite` · Деплой: Docker (nginx + api)

## 0. Текущее состояние — ключевые находки

| # | Проблема | Где | Влияние |
|---|----------|-----|---------|
| 1 | `courseData.json` (**3,9 МБ**) импортируется статически в `Layout.tsx` → попадает в главный бандл. Также `quizzes.json` (1,4 МБ) и `blindCases.json` | `components/Layout.tsx`, `course/*`, `quiz/QuizRunnerPage.tsx`, `course/WarmupWidget.tsx`, `garageSim/GarageSimPage.tsx` | Медленная первая загрузка, огромный JS-чанк |
| 2 | Нет code-splitting: все 14 страниц импортируются eagerly в `App.tsx`; `three` и `mermaid` тоже в общем графе | `src/App.tsx` | Бандл тянет three.js + mermaid даже на странице курса |
| 3 | «Божьи компоненты» 900–2000 строк, данные + логика + UI в одном файле | `XRaySchematicsPage` (1976), `WorkbenchPage` (1416), `GarageToolsPage` (1403), `MultimeterProbePage` (1281), `OscilloscopePage` (1245), `HuntGamesPage` (1201), `CarScene3D` (1160), `Car3DRepairPage` (1151), `VisualQuizChallenges` (1077) | Сложно поддерживать, нельзя тестировать |
| 4 | Store — один контекст на всё: любое изменение (тема, чек-лист) ререндерит всех 20 потребителей `useProgress()`; экшены пересоздаются каждый рендер; правила начисления XP/денег захардкожены внутри | `store/useProgressStore.tsx` | Лишние ререндеры, бизнес-правила не тестируемы |
| 5 | Тип `ProgressState` и валидация дублируются вручную на клиенте и сервере | `useProgressStore.tsx` ↔ `server/index.mjs` | Рассинхрон при добавлении полей |
| 6 | Сервер сохраняет **весь** прогресс через DELETE + INSERT всех таблиц на каждый PUT (раз в 300 мс); нет миграций схемы; роутинг через if-цепочку | `server/index.mjs` | Нагрузка, риск потери данных при эволюции схемы |
| 7 | Нет тестов, линтера, форматтера, CI | весь проект | Рефакторинг «вслепую» |
| 8 | 3 независимые реализации Web Audio (`AudioContext`) | `car3d/soundEngine.ts`, `games/gameSfx.ts`, `probe/MultimeterProbePage.tsx` | Дублирование, утечки контекстов |
| 9 | Хардкод метаданных курса в скрипте синхронизации (уровни модулей — `Set` с id) + банк обогащения 148 КБ в `.mjs` | `scripts/sync-course.mjs`, `scripts/courseEnrichmentBank.mjs` | Новые модули требуют правки кода |
| 10 | Service Worker — ручной, версия кэша меняется вручную (`v9`), кэширует всё подряд cache-first | `public/sw.js` | Устаревший контент, раздувание кэша |
| 11 | Прочее: имя каталога с кириллицей и пробелами в Dockerfile/compose; `/api/health` светит `dbPath`; клиент не передаёт `profile`; `vite proxy` жёстко на `http://api:3001` (не работает вне Docker) | Docker, `server`, `vite.config.ts` | Хрупкость окружения |

---

## Этап 1. Страховочная сетка (1–2 дня) — *делать первым*

**Цель:** чтобы дальнейшие изменения были безопасными.

- [ ] Добавить **ESLint** (flat config, `typescript-eslint`, `eslint-plugin-react-hooks`) + **Prettier**; скрипты `lint`, `format`, `typecheck`.
- [ ] Добавить **Vitest** + `@testing-library/react` + `jsdom`.
- [ ] Первые тесты (характеризационные, фиксируют текущее поведение):
  - редьюсеры прогресса (XP за подглаву/модуль/игру/кейс, ранги);
  - `sanitizeState` сервера;
  - чистые функции: `decodeWireCode`, `checkULamp`/`checkDeltaUGnd`/…, `circuitEngine.ts`, `courseSequence.ts`;
  - smoke-тест: каждый маршрут рендерится без ошибок.
- [ ] `rollup-plugin-visualizer` — зафиксировать базовый размер бандла (метрика «до»).
- [ ] GitHub Actions: `npm ci → lint → typecheck → test → build`.
- [ ] `vite.config.ts`: прокси из env `VITE_API_TARGET` (дефолт `http://localhost:3001`).

**Критерий готовности:** CI зелёный, есть отчёт о размере бандла.

---

## Этап 2. Производительность загрузки (2–3 дня) — *наибольший эффект*

### 2.1 Ленивые маршруты
- [ ] Все страницы в `App.tsx` → `React.lazy` + `<Suspense fallback={<PageSkeleton/>}>`.
- [ ] Вынести таблицу маршрутов в `src/app/routes.tsx` (один источник для роутера и навигации `Layout` `NAV_GROUPS`).
- [ ] `mermaid` — динамический `import('mermaid')` только при наличии диаграммы в модуле.
- [ ] `three` — остаётся только в чанке `car3d`.

### 2.2 Данные курса вне бандла
- [ ] `sync-course.mjs` генерирует в `public/data/`:
  - `course-index.json` — лёгкий индекс (id, заголовки, уровень, трек, минуты, кол-во подглав) — **десятки КБ**;
  - `modules/<id>.json` — полный контент модуля;
  - `quizzes/<id>.json`, `blind-cases.json`.
- [ ] Слой доступа `src/shared/api/courseRepo.ts`: `getIndex()`, `getModule(id)`, `getQuiz(id)` с in-memory кэшем.
- [ ] Хук `useCourseIndex()` / `useModule(id)` (Suspense или `{data, loading, error}`).
- [ ] Перевести `Layout`, `CourseListPage`, `ModuleReaderPage`, `QuizRunnerPage`, `WarmupWidget`, `GarageSimPage`, `courseSequence.ts`.
- [ ] Убрать `src/data/*.json` из импортов полностью.

**Критерий:** главный чанк < 300 КБ gzip; `courseData` не попадает в JS.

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
- [ ] Версионирование локального состояния (`schemaVersion` + функции миграции) вместо ключа `-v1`.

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

---

## Этап 7. Общие модули `src/shared/` (1–2 дня)

- [ ] `shared/audio/audioEngine.ts` — единый ленивый `AudioContext` (resume по жесту пользователя), API `playTone`, `playSfx`; заменить 3 реализации.
- [ ] `shared/ui/` — повторяющиеся элементы (Card, Tabs, Badge, Button, Modal, ProgressBar) — сейчас дублируются Tailwind-классами по страницам.
- [ ] `shared/lib/` — `clamp`, `parseNumericInput`, форматирование чисел/рублей, `useLocalStorage` (заменит ручной код в `Layout`).
- [ ] Алиасы путей `@/` (`tsconfig paths` + `vite resolve.alias`) вместо `../../`.

---

## Этап 8. Конвейер контента (1–2 дня)

- [ ] Метаданные модуля (уровень, трек, краткое название) — во **frontmatter** markdown-файлов вместо `Set` в `sync-course.mjs`.
- [ ] `courseEnrichmentBank.mjs` (148 КБ) → данные в `курс по автоэлектрике/enrichment/*.json|yaml` рядом с модулями; скрипт только читает.
- [ ] Валидация результата синка (zod-схема `CourseModule`) — падение сборки при битом модуле.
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
| 8. Контент | 1–2 д | низкий | ★★ |
| 9. Инфраструктура | 1 д | средний | ★ |
| **Итого** | **~16–26 дней** | | |

## Правила проведения

1. Один этап/фича — один PR; без смешивания рефакторинга и новых функций.
2. Перед переносом кода — характеризационный тест, после — тот же тест зелёный.
3. Перед этапом 5 — бэкап `data/progress.db` и скрипт миграции с проверкой на копии реальной БД.
4. Метрики после каждого этапа: размер главного чанка, LCP на `/course`, число строк в крупнейшем файле.

## Целевые метрики

- Главный JS-чанк: **< 300 КБ gzip** (сейчас — замерить на этапе 1; только `courseData.json` + `quizzes.json` дают ~5,3 МБ несжатого JSON в бандле).
- Ни одного файла компонента > **400 строк**.
- Покрытие тестами `model/` и редьюсера прогресса: **≥ 80 %**.
- 0 ручных дублирований типа `ProgressState`.
