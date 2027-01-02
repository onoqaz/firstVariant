# Ревизия кода и технический долг

**Срез 02.01.2027, 10:20 Asia/Almaty:** точный main W232+A70 `ce7a06e10ef4cb9152f37fcee741d460aa4ede20`, branch game 53251960268 / CI 53251960313 completed/success, budget-gate 164912560857 — 13/30 actual journeys, 11 Playwright (normal2, KE campaign1, sandbox-ke2, focused5 с весом7, course-route1). Main 53252575155 / 53252575150 green; Pages 53252618766, deploy 164913310286 exact HTTPS. Ревизия read-only по совпавшим git blob SHA/исходникам/существующим Actions, без нового прогона. 53 заказа/customer/vehicle, 21 модель, 43 случая полигона (43 уникальных UID), 9 жалоб, 9 зон суммарно, 4 профиля; 52 модуля, 1030 Q/A. A71 source-only `01a4793a4cfd1f6201eb6bcc171fcb864ec132f8` пока только course branch. Не считать опубликованным.

| Файл | W67 (30.12), B | W127 (31.12), B | W174 (01.01), B | W232 (02.01), B |
|---|---:|---:|---:|---:|
| `model.ts` | 84890 | 153638 | 155245 | 193883 |
| `App.tsx` | 68613 | 105938 | 113247 | 135646 |
| `Workshop.tsx` | 67708 | 95126 | 98884 | 117784 |
| `SandboxVehicle.tsx` | — | — | 93798 | 115144 |
| `sandboxVehicle.ts` | — | — | 59603 | 77432 |
| `saveCampaign.ts` | — | 5821 | 5821 | 5821 |
| `actionJournal.ts` | — | — | 19981 | 28438 |
| `vehicleCommands.ts` | — | 2205 | 2205 | 11834 |

Рост в том числе из-за 43 случаев общего полигона, отдельных физических узлов и сценариев курса. Размер — указатель для целевой декомпозиции, не измерение времени выполнения. История в 29 и context-events.

**Текущая стоимость:** W232 activity старт 10:01:44, branch push около 10:05:56 (agent-side ≈4 мин 12 с включая подготовку); gate 10:10:47 (branch ≈4 мин 51 с); Pages подтверждён к 10:14:26. Cold браузер в Docker (164911058503): 2 618 281 encoded/decoded JS B, canvas 883 мс, против W174 2 232 112 B / 1232 мс. +17,3% переданных JS B в этом измерении, но более быстрый отдельный canvas sample не доказывает улучшение загрузки на телефоне. Vite index 2618,28 kB, gzip 707,81 kB; реальные gzip/HTTP в браузере здесь не измерены. Axe smoke вывод пустой; не доказательство всех экранов. 
**CI:** W175 TD-14 источник-only игнорируется в push, PR/manual доступны. A71 source-only 01a4793a4cfd1f6201eb6bcc171fcb864ec132f8: после ~5 мин 0 push Actions runs. Старые A25 12/30 journeys и 4:54 wall относятся к периоду до изменения, W232 13/30 qualified один пакет, точные main и Pages. Не приписывать экономию реального времени без сопоставимых условий.

## Правила ревизии

Статусы open / in-progress / done / deferred. P0 — риск прогресса/ложной диагностики/публикации, P1 — частые правки и рассинхронизация, P2 — по мере развития. Дата и SHA проверяются ежедневно; архивные доказательства не выдавать за свежие. Устранять или автоматизировать повторяемое и >30 с с реальными замерами. Не создавать отдельный CI ради MD. Браузерные сценарии ≤30 фактических, без обязательных unit/lint/action test, одна штатная сборка, exact SHA + HTTPS. Сырые user logs/saves вне Git.

## Реестр

| ID | Приоритет / статус | Факт и риск | Следующий шаг |
|---|---|---|---|
| TD-01 | P0 / done (UID/legacy) | `data/orderCatalog.ts`: 53 заказа, постоянные UID и legacy seed/caseId. W41 actual legacy/import/ownership, W232 normal reload green; полигон TD-13 отдельно. | Не менять IDs, миграция только конкретного затронутого сейва. |
| TD-02 | P1 / done | 53 order/customer/vehicle records; 21 модель, отдельные engine/transmission/fuel/ignition/ECU и text. W231/232 общая рендер/физика, разные данные и паспорт. | Новые машины через scaffold/codegen, FK и словари. TD-19 для различий конфигураций. |
| TD-03 | P1 / done | `shared/course-registry.mjs` auto-discovery и source hashes, authored `courseLinks`, `courseCoverage.ts` 15 строк. 52 модуля, 1030 Q/A; маршрут первого чтения КПК 30 отдельно от строгого Action 39. | Сохранять уникальные развилки и источники, не повторять отредактированные модули ради квоты. |
| TD-04 | P1 / in-progress | `orderWorkflow.ts` физические политики по family/UID (53 заказа в каталоге); legacy и старые таблицы `orderEvidence.ts`/UI остаются. Не проверена доступность каждого legacy пути. | При изменении семьи убрать только доказанно мёртвый legacy путь; сохранить старые saves и фактический ремонт, никакого mandatory dossier. |
| TD-05 | P1 / in-progress | Workshop 117784 B, inline targets/geometry; vehicleCommands 11834 B, scene adapters/TargetSpec постепенно дают общий интерфейс. W231/232 общий локальный KE вид, физический маркер, инструменты; длинный targetList.filter остаётся. | Канонический TargetSpec (UID/intent/availability) на новые узлы, отдельные координаты/визуал. Не переписывать renderer. |
| TD-06 | P1 / in-progress | App 135646 B, Workshop 117784 B; длинный dispatch/modal route и context focus. Общая сумка/HUD-команды; W231 перенесены key/load controls в контекст без копии. | Один modal intent на семью, профиль доступности, lazy boundary TD-17. |
| TD-07 | P2 / deferred | NPC/vehicle/text/UID вынесены; из 35 заказов старые career модели остаются с authored contracts. Размер сам по себе не ошибка. | Извлекать данные при расширении, один источник и совместимые награды. |
| TD-08 | P1 / done (budgeted exact reuse) | W66 прежний QA-only 5:48 vs 44:19 при равном runtime. W232 13/30 actual, 11 PW, exact main+Pages. `.github/workflows/ci.yml` и contact-ci.yml игнорируют source-only branches и exact reuse; W213 разовый эксперимент без проверок, не proof. | Не скрывать новые проверки в старом proof; не считать budgeted за full92, не запускать CI для MD. |
| TD-09 | P2 / open | W232 smoke axe пустой в охваченном состоянии. Реальные кадры KE 18446864294: стрелка исправлена, 12/61 и 0.00→14.00 В видно; узкие подписи и длинные секции надо улучшать по фактам. | При профильной правке реальные кадры и пользовательские логи, без отдельного axe run. |
| TD-10 | P1 / in-progress | FTS/context events, skills/templates; W232 agent-side ≈4:12, CI ≈4:51, Pages отдельно. W174/W127 отличались объёмом. Ручной повтор бюджетов и интеграции остаётся. | Декларативные профили, общие генераторы и краткий контекст; не плодить workflow. |
| TD-11 | P0 / in-progress (hot path simplified) | saveCampaign.ts 5821 B, одна сериализация и cold decode, backup/guard остаются. model.ts 193883 B, validSandbox одна строка 4024 символа + guards. W176 migration done, W232 normal reload green, не полный legacy прогон. | Выделять cold codec per component: необязательный state + capability guard и одна композиция validator; frozen UID/index. Не добавлять БД и повторный parse. |
| TD-12 | P1 / done (первоначальный словарь/отчёт; расширение TD-15) | W128 `5d94b2518f2b7f8b15da5c6db81eec8ce8a378e9`: `data/actionLogNames.json` 95 видов действий и 31 вкладка, `actionJournal.ts` compile-time contract; `tools/action_log_report.mjs` использует тот же источник, сводки HUD/popup/world, miss/retry и unknown bucket. Native body log и synthetic privacy fixture: game52909132320, gate163803282843 — 4/30, Pages52909622022 exact. | Добавлять семантические имена при новых действиях; обычная компиляция покажет отсутствующее имя. Сырые логи вне Git, только ручные выгрузки; дальнейшие улучшения по реальным прохождениям. |

| TD-13 | P0 / done | W176 c4c4a4602c7590d20dc1b4ab15df5991c86b2eaf: 33 исторических index→UID; реальный импорт legacy, ошибочная позиция нормализована, неизвестный UID отвергнут, разборка, reload, OL, ремонт, награда сохранены. gate164425876629 7/30, Pages53098599364 exact. | Сохранять неизменной таблицу legacy; новые кейсы по UID. |
| TD-14 | P1 / done | W175 f50858661f5d00c1e157c202fd83ac8bfd68914a — точный общий релиз прошёл game/main/Pages. A27 source-only 7198511b039e1b4bd78edcf1471c33f46bd49974: после 30 с 0 Actions runs вместо автоматической двойной квалификации A25. | PR/manual и game/main остаются; не выдавать отдельный source за проверенный релиз. |
| TD-15 | P1 / done | W177 aa1d8b918d627906231beed45c0d626e441c423a: реальный экспорт двух нормальных попыток и DEBUG OL, измерения и зоны, отдельные группы, legacy без ложного заказа, отсутствуют скрытые UID, обычный сейв неизменён. gate164435372654 6/30; Pages53101625218 exact. | Дополнять журнал по реальным отзывам, не передавать данные наружу. |
| TD-16 | P1 / in-progress | Sandbox reducer 77432 B / UI 115144 B, 32 строки guards по Open/supply, 72 leaf function/const declarations. W232 общий supplyParts/partSwap + SupplyPartChoices reused for KE relay; общий MONO_RPM/KE_TD pulseWork/PulseWorkView. Список действий/запретов и cold validity в нескольких местах. | Общий per-component lifecycle spec (state/default/open/capability/compatible) при следующем leaf, не вводить второй registry зависимостей. assembled и доступность из одного набора. |
| TD-17 | P1 / open | Стартовый JS 2.618 MB (+17,3% vs W174), App.tsx:1 статически импортирует SandboxVehicle 115144 B, хотя рендер только при tab=sandboxDrive; другие панели уже используют lazy+DeferredPanel. Часть зависимостей совместная, размер сэкономленного chunk неизвестен. actionJournal 1200 событий/512 KiB, synchronous localStorage read/merge/bounded stringify для append. | Первый отдельный UX-пакет: lazy SandboxVehicle через существующий DeferredPanel, сохранить focus caption, bag, close/recovery; cold smoke сравнивает bytes, actual sandbox journey открывает popup/ремонт. Журнал профилировать по длинному реальному логу перед изменением. |

| TD-18 | P1 / open (до TD dropout) | `sandboxVehicle.ts:278–329`: commandReachesStarter зависит от сохранённого command (ключ пуска/стопа); фактическая controlActive выключена при running, но kePumpOutput разрешается по commandReachesStarter OR rpmInput. W232 покрывает отказ силового контакта реле с нормальным TD; добавление TD-open как обычного crank/no-start на этом пути неверно, а при работающем моторе можно ошибочно оставить стартерное разрешение. | До нового KE TD-open развести пусковой вход и длительное разрешение по фазе запуска; источник MB 54/018 разрешает краткую поддержку при активном 50. Один engine state; отдельное наблюдение пуск/после отпускания. Не делать обход насоса и не переносить точные пины/время. |
| TD-19 | P1 / open | `SandboxVehicle.tsx:523` общий integratedCharge всё ещё выводит строку «Вариант Bosch 65 А для RP» и ETKA/source labels, `sandboxVehicle.ts` использует text.sandbox.charge.rp* для любого integrated profile. Сейчас RP единственный с этой capability; при добавлении W201 эти слова станут фактически ложными. | Перед вторым профилем перенести description/source label/spec в единый chargeSpec и общие feedback keys; тот же IntegratedChargeRepair, отдельная конфигурация, не копия JSX. Далее рассматривать прочие RP-specific текстовые ветви. |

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

1. TD-19 при W233: общий integrated charge view с каноническим model-specific описанием. Один new case, существующая физика/измерения. A71 соединяется с очередным game release, отдельно CI не запускать.
2. TD-17: статически импортированный экран полигона вынести за lazy boundary existing DeferredPanel; actual smoke bytes и реальный маршрут полигона. Не переписывать оболочку.
3. TD-18 до случая TD-open: развести краткий пусковой вход и разрешение насоса после отпускания. Одна физика/одно состояние.
4. TD-16/11: открытие/сборка/совместимость и cold decode per component по одному leaf. TD-13, TD-14, TD-15 закрыты; контролировать регрессии по фактам.

Следующая ревизия 03.01.2027. Не повторять historical full92/маршруты без изменения.
