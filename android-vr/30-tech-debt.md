# Ревизия кода и технический долг

**Срез 31.12.2026, 10:07 Asia/Almaty:** точный main W127 `91217aa8f186983cf14edfe2c352cb1bea8ae233`, trusted game 52905583221 / course 52905583234 completed/success, budget-gate 163791887998 — 5/30 actual journeys, 4 Playwright cases. Pages 52906142478, deploy 163792510209, точный HTTPS подтверждён в 10:07:59; ревизия только чтение Git-дерева, исходников, существующих Actions, без отдельной сборки. 35 order/customer/vehicle records, 52 модуля; старый W67 срез 25 заказов не актуален.

| Файл | W67 (30.12), B | W127 (31.12), B |
|---|---:|---:|
| `model.ts` | 84890 | 153638 |
| `App.tsx` | 68613 | 105938 |
| `Workshop.tsx` | 67708 | 95126 |
| `saveCampaign.ts` | — | 5821 |
| `vehicleCommands.ts` | — | 2205 |

Рост связан в том числе с десятью заказами и новыми механиками. Размер — указатель для целевой декомпозиции, не измерение производительности. История доказательств в 29 и context-events.

## Правила ревизии

Статусы open / in-progress / done / deferred. P0 — риск прогресса/ложной диагностики/публикации, P1 — частые правки и рассинхронизация, P2 — по мере развития. Дата и SHA проверяются ежедневно; архивные доказательства не выдавать за свежие. Устранять или автоматизировать повторяемое и >30 с с реальными замерами. Не создавать отдельный CI ради MD. Браузерные сценарии ≤30 фактических, без обязательных unit/lint/action test, одна штатная сборка, exact SHA + HTTPS. Сырые user logs/saves вне Git.

## Реестр

| ID | Приоритет / статус | Факт и риск | Следующий шаг |
|---|---|---|---|
| TD-01 | P0 / done (UID/legacy) | `data/orderCatalog.ts`: счётчик 35 заказов, постоянная legacy seed/caseId/fault↔UID связь. W41 actual legacy/import/ownership; W127 normal reload green. Не утверждаем, что все старые saves вновь протестированы. | Не менять IDs. Новую миграцию проверять по затронутому сохранению; TD-11 остаток. |
| TD-02 | P1 / done | 35 order, customer, vehicle records в `data/entities`; отдельные fault/skills/model/engine/ignition/text; `orderCatalog.ts` проекция. Нет ручного массива имён NPC на каждом заказе. | Новые механики: scaffold/codegen и FK, текст/термин из канонического источника. |
| TD-03 | P1 / done | `shared/course-registry.mjs` auto-discovery и source hashes, authored `courseLinks`, `courseCoverage.ts` 15 строк. 52 модуля, 1030 Q/A; маршрут первого чтения КПК 30 отдельно от строгого Action 39. | Сохранять уникальные развилки и источники, не повторять отредактированные модули ради квоты. |
| TD-04 | P1 / in-progress | `orderWorkflow.ts` 35 современных заказов без обязательного dossier/diagnosis; legacy сохранён для старых карточек. `orderEvidence.ts`/`OrderEvidence.tsx` ещё содержат старые таблицы и условия; модель фактического ремонта и журнала должны оставаться разными. | Следующая правка одной семьи: убрать только реально мёртвый legacy путь после совместимой миграции, не возвращать mandatory proof. Оставить физические ограничения/работоспособность. |
| TD-05 | P1 / in-progress | `Workshop.tsx` всё ещё содержит inline geometry, markers и большой `targetList.filter`; shared `vehicleProfiles`, scene adapters и `vehicleCommands.ts` уже уменьшают дублирование. W125/127 exact native command proof. | По одному узлу: канонический TargetSpec (UID/intent/availability), разные координаты 2D/3D допустимы; графику проверять по существующим кадрам. |
| TD-06 | P1 / in-progress | `App.tsx` модальные пути/фокус и диспетчер, `Workshop.tsx` фильтрация/aim/HUD. Рост 68.6→105.9 KB App, 67.7→95.1 KB Workshop. W121–127 физические board/master, bag-only и единые HUD-команды; физические popups сохраняются. | Продолжить контекстные команды для двери/потребителей, общий профиль доступности и modal intent на одну семью. Не переписывать renderer. |
| TD-07 | P2 / deferred | NPC/vehicle/text/UID вынесены; из 35 заказов старые career модели остаются с authored contracts. Размер сам по себе не ошибка. | Извлекать данные при расширении, один источник и совместимые награды. |
| TD-08 | P1 / done (новый бюджет и exact reuse) | W66 исторический QA-only 5:48 vs 44:19, только при равном runtime. Действующие `ci/browser-budget.json`, `budgeted_proof.py`, actual normal + selected native ≤30; exact W127 5/30, 4 Playwright. Старые 92 не обязательны. `.github/workflows/ci.yml`: один Docker build, exact reuse на main; отдельный lint/unit/action test отсутствует. | Не прикрывать новый runtime старым proof; измерять реальное количество и время, не запускать CI ради MD. |
| TD-09 | P1 / open | В `style.css` `.steps span` #697f80 на #202e31, `.steps small` 8px: прежний axe сообщил 4 contrast issues; свежего axe не было. Это видимая потенциальная нечитаемость, не утверждение новой ошибки. | При реальной правке панели поднять контраст и размер, проверить mobile screenshot/axe в имеющемся smoke. |
| TD-10 | P1 / in-progress | SQLite FTS/index + context events, навыки и шаблоны работают; история старого audit 6m59 до CI против нынешнего W127 ~2m от начала до push. Старый и новый замеры разных задач; не коэффициент ускорения. Повторы остаются в ручной интеграции и настройке scenario allowlist. | Свести повторяемый выпуск к одним шаблонам/событиям без лишних проверок. Отдельно agent-side wall/CI/Pages. |
| TD-11 | P0 / in-progress (hot path simplified) | `saveCampaign.ts`: один JSON.stringify, byte-readback без повторного parse, cold decode только при boot/import/raw conflict/partial; две сырые копии/guard/lock сохранены. `model.ts` 153638 B, большой cold decoder, риск только при изменении схемы. Normal reload W127 green, не полный legacy прогон. | Не добавлять БД до отдельного этапа. При расширении сохранять cold decoder отдельно/узкий storage port; лога наличия/ошибки достаточно, не размножать контроль. |
| TD-12 | P1 / in-progress (новый конкретный разрыв логирования) | `tools/action_log_report.mjs` теперь в main, offline и ограничен; однако `kindNames.action` устарел относительно `model.ts Action`: отсутствуют `ignitionCrank`, `batteryWork`, `takeJumper`, `retryOrder`, `readCourseModule` и другие. `world:'interact'` без `interaction-miss`, report `choose` сводит в `other`. Источник `actionJournal.ts` уже пишет события. Потеря различимости в отчёте, не доказанная потеря сырых событий. | W128 подготовлен общий `data/actionLogNames.json`, action type checked компиляцией; отчёт различает HUD/popup/world, miss/retry и unknown строго bucket. Actual native body log + synthetic privacy fixture включены в обычный браузерный сценарий; закрыть после exact green. |

## Архитектурная договорённость: что должно переживать перестройку

- **Data/reference:** отдельные typed сущности Order/Case/NPC/Tool/Terminal/Skill/Course/source-links, стабильные ID и ссылка между ними, локализованные строки отдельно от физики. `terminalReference.ts` уже хороший leaf-модуль данных + поиск; `TerminalReference.tsx` отдельно. Не выносить его повторно просто ради каталога папок; позже использовать код клеммы из реестра в подписи узлов, источник S1 ≠ обмотка, OEM pin ≠ DIN.
- **Domain/simulation:** уже существуют `sensorModel`, `bodyModel`, `chargeModel`, `sleepModel`, `harnessModel`, `doorWork`, `ntcModel`, `advancedModel`, `labMeter`; сохранить pure детерминированные вычисления без React/Three/DOM и единый `GameState` lifecycle пока он нужен. Вход — semantic действия/измерительные точки и режим конкретной вымышленной системы; выход — наблюдение с единицей, условиями, source version. Не моделировать универсальные нормы реального авто.
- **Tools:** общий узкий интерфейс запрос/показание/режим/состояние подключения для мультиметра/клещей/осциллографа/сканера; использовать уже существующие meter, W39 scope и W40 опыт, не перестраивать их в один класс, если нет общего сценария. Архив хранит исходные доказательства, не оформление UI. `CircuitReadPort` уже есть; не дублировать.
- **Persistence:** `saveCampaign.ts` уже отдельно (Storage port, backup, Web Locks). Отдельный schema decoder/migration слой отделить от reducer; неизменяемая связь legacy seed↔caseId, сохранение ранее заработанного XP, история и старые активные дела. Любое новое расширение — явная совместимость с v1; не вводить новую версию до необходимости.
- **Presentation/world:** `ViewModel`/selectors возвращают фактические показания и доступные действия; React, Three и будущем Android VR — адаптеры. Asset manifest и typed hit targets; координаты/визуализация не владеют доказательствами/моделью. `movement.ts` уже pure и пригоден для переиспользования.
- **No overengineering:** не нужны отдельная БД сейчас, backend, микросервисы, глобальный event bus, общий graph engine для всех 44 глав, generic entity-component framework, новый движок вместо Three сейчас. Начать с простых файлов, typed IDs и маленьких адаптеров. Папки и границы вводить по мере реальной пользы.

## Решение автора по UID (29.12.2026, 09:23)

Каноническая сущность получает постоянный UID один раз при создании. Не
выводить его из массива, позиции, названия, уровня или отображаемого
кода; не генерировать заново при каждом запуске. Старые ID/seed/caseId
сохраняются в таблице соответствия legacy ID → UID, старые сохранения
читаются без потери прогресса. Номера клемм DIN 30/85, карточки L1-002 и
другие видимые отраслевые коды остаются понятными обозначениями/алиасами,
а не новыми случайными UID. При переносе сначала фиксируем legacy-связи
и проверяем отсутствие дубликатов/осиротевших ссылок. W41 использует
этот контракт; текущие W39/W40 не ломаем.


## Следующие малые пакеты по отдаче

1. TD-12: восстановить различимость новых игровых событий в offline-анализаторе (общая семантическая спецификация, приватный bucket для unknown).
2. TD-05/06: HUD команд потребителей/стеклоподъёмника и один общий contextual projection; только физические работы остаются в мире, панель информирует.
3. TD-09: читабельность маленьких неактивных шагов при UI-правке. TD-11: выделять decoder при новом save-поле, без усложнения горячего пути.

Следующая ревизия 01.01.2027. Не повторять historical full92/сценарии без изменения.
