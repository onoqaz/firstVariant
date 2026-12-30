# 29. Пайплайн разработки и публикации «Контакт»

## Зачем

На 29.12.2026 основной пакет проходит 84–86 браузерных сценариев в одном
состоянии кампании, включая реальный экспорт сохранения, импорт в новый
контекст, блокировку вкладок и контрольный проход под вложенным URL Pages.
Они используют Playwright/Chromium в Docker. Повторять весь набор на каждом
черновом изменении и снова после fast-forward того же SHA дорого.

Измерения **реальных** шагов GitHub Actions `Typecheck, unit and browser tests in Docker`
до оптимизации:

| workflow run | длительность шага |
|---|---:|
| [52438943028](https://github.com/onoqaz/firstVariant/actions/runs/52438943028) | 17,9 мин |
| [52433639607](https://github.com/onoqaz/firstVariant/actions/runs/52433639607) | 37,7 мин |
| [52428443574](https://github.com/onoqaz/firstVariant/actions/runs/52428443574) | 37,7 мин |
| [52422145827](https://github.com/onoqaz/firstVariant/actions/runs/52422145827) | 28,6 мин |
| [52406613326](https://github.com/onoqaz/firstVariant/actions/runs/52406613326) | 26,4 мин |

Медиана 28,6 мин, не обещание времени каждого GitHub runner.

**Фактическая проба новой схемы:** draft SHA `a6fa5456481654fb52f8b03f2f1833eeb2f26a6b`,
[быстрый Docker 52448285046](https://github.com/onoqaz/firstVariant/actions/runs/52448285046)
зелёный, 2 реальных Playwright сценария за 12,0 секунд, весь Docker job 85 секунд
(23 с сборка/старт web, 54 с шаг smoke вместе с QA-образом и typecheck).
[Курс 52448284948](https://github.com/onoqaz/firstVariant/actions/runs/52448284948)
зелёный, без обязательной unit suite. Артефакт только `contact-smoke-qa`
18114855834 (226 379 B); `contact-playable` нет, workflow-run Pages для
этого SHA нет. Это около 20× быстрее исторической медианы полного QA
для черновой проверки, не эквивалентный полный регресс. Два первых draft
пробы были красными: настройки Playwright mobile fixture и ожидание
первого реального WebGL кадра исправлены в обычной черновой итерации.
Полная **standalone квалификация** SHA `ab86a77075dabcf56700a3e114b8dcc5bdb162ab`:
[Docker 52448703668](https://github.com/onoqaz/firstVariant/actions/runs/52448703668)
84 браузерных отметки, e2e passed=true/errors=[], no mandatory units;
весь job 1780 с (29m40), шаг browser/typecheck 28m46.
[Курс 52448703733](https://github.com/onoqaz/firstVariant/actions/runs/52448703733)
sync/44/870, точные source hashes, 132 reviewed SVG, lint/types/build
и wiper functional — зелёные.
Playable 18115539394 независимо прочитан через GitHub artifact: 4 файла
совпадают с SHA256 manifest, SHA/run/attempt точны, SHA256 самого ZIP
совпал с GitHub artifact digest. После объединения с W40 должен пройти
один новый exact full браузерный релиз; первый reuse на main ещё не
измерен. Не обещаем уже состоявшийся production reuse.
 Отдельно
построение образов, загрузка артефактов, ожидание runner и публикация.
Критический путь — один большой браузерный walkthrough, а не Vitest.
По просьбе автора 29.12 обязательные юнит-тесты убраны из команд CI
игры и курса: код тестов остаётся в истории/репозитории для добровольного
использования, не является воротами каждого изменения. Проверка типов и
сборка остались. В курсе сохраняются sync, целостность источников/хешей,
SVG XML, lint/typecheck/build и точечный функциональный smoke авторской
модели стеклоочистителя. Это не новый «счётчик юнитов».

## Два профиля проверок

| Профиль | Как выбрать | Что даёт |
| --- | --- | --- |
| Быстрый черновик | Push `contact/draft/**` или PR с изменениями игры | Docker web, типы, **2 самостоятельных Playwright Test сценария**: живой старт/движение/доказательство/измерение/reload, мобильный touch/КПК и автоматический axe-core WCAG baseline. Никакого `contact-playable`, никакой публикации и претензии на полный регресс. |
| Квалификация релиза | Push или workflow_dispatch в `contact/web-first-mvp`, `contact/course-editorial`, `contact/ci-optimization`, `main` | Полный актуальный E2E walkthrough в том же Docker, реальные проверки блокировки/импорта/выдачи заказа; артефакт `contact-playable` с точным SHA, run/attempt и хешами файлов. Курс отдельно проходит свою CI. |

В черновом режиме Playwright Test управляет автоожиданиями, независимыми
контекстами, HTML/JSON отчётом и trace/screenshot *на ошибке*. axe-core
проверяет реальный DOM мобильного справочника и прикладывает JSON; это
**информативный baseline существующих проблем**, не ложное обещание
соответствия WCAG. Первый реальный мобильный draft smoke на SHA b43df42
прошёл touch и справочник, выявил `color-contrast` на 4 узлах — это
открытая задача UX, не скрытый сбой. Отчёт хранится в smoke artifact. Фактически прочитан axe JSON:
четыре inactive-этапа «Измерения», «Ремонт», «Контроль», «Выдача» —
`span[title] > small`, 8px #697f80 на #202e31, отношение контраста
3,3:1 вместо требуемых 4,5:1. Исправить в следующем обычном UI-пакете,
не запускать отдельный полный релиз.
Не добавляем вручную десятки хрупких проверок
элементов, которые заменены этими инструментами. В release оставляем
существующий stateful E2E, пока не будет осмысленного измеренного переноса
на стандартный Playwright runner: шаги кампании, мобильные проверки
из реальных сохранений и secure import зависимы друг от друга; делить по
строкам и пересоздавать фальшивое состояние нельзя.

Обычная итерация агента: работа в отдельной черновой ветке `contact/draft/game`
или `contact/draft/course`, быстрый профиль, устранение ошибок, затем
**тот же готовый immutable SHA** FF в разрешённую ветку для полной
квалификации. Не force-push; если ветки разошлись, объединить корректно,
проверить заново результирующий SHA. Пользовательские ветки
`contact/web-first-mvp` и `contact/course-editorial` по-прежнему
квалифицируются автоматически. PR smoke не релиз.

## Доказательство, а не повторение

1. Доверенный полный workflow того же репозитория, точно того же SHA,
   допустимая ветка и событие push/workflow_dispatch, успешный итог,
   текущий run attempt, реальный job `docker-qa` и все ключевые **выполненные**
   steps. Не принимать PR/fork/red/cancelled/skipped или smoke.
2. Ровно один неистёкший `contact-playable` этого run, с метаданными
   SHA/repo/branch и digest, время создания соответствует upload шага
   текущего attempt. Скачать встроенным GitHub Actions download-artifact.
   Сверить manifest точного SHA/repo/run/attempt и все SHA256 файлов;
   относительные JS/CSS, нет ссылок на корень, symlinks или лишних файлов.
3. При обычном push в любую разрешённую release-ветку preflight использует
   только такой полный proof из доверенной ветки (включая main), исключая
   сам текущий run. Это также устраняет дубли после FF синхронизации
   рабочих веток с уже доказанным main. Новый SHA без proof всегда проходит
   полную квалификацию. Если
   proof отсутствует, срок истёк, API/загрузка/контроль manifest сломались,
   выполняется **полная Docker QA** в этой ветке. Ручной `workflow_dispatch`
   в доверенной ветке всегда полный, это способ восстановить потерянный артефакт.
   Пропущенные full steps не дают нового proof, нет цепочек повторного use.
4. Workflow Pages запускается только по успешному main workflow или
   явному dispatch main, отдельно проверяет текущий SHA и успешный
   главный workflow, заново выбирает полный proof, ждёт успешную CI
   курса **на текущем main**, скачивает только проверенный статический
   артефакт, сверяет manifest. Перед upload/deploy ещё раз сверяет main.
   Удаляет внутренний manifest, пишет публичный `contact-build.json` с
   SHA/run/attempt/course run/artifact ID. Проверка по HTTPS неизменна.
   Если артефакт между preflight и deploy истёк или удалён — без публикации;
   нужен полный main dispatch, не обход.
5. Скрипт `ci/release_proof.py`, маленькие функциональные fixtures
   `ci/test_release_proof.py` покрывают отказ при другом SHA/workflow,
   PR/fork/ветке, cancelled/red, skipped шаге, старом attempt,
   отсутствии/истечении артефакта и изменённом manifest. Это охрана
   ворот публикации, а не обязательные юниты игровой логики.

После изменения свой первый qualified run создаёт новый manifest. К
старому артефакту без manifest повторное использование не применяется:
полный безопасный fallback. Для проверки самого нового main fast-path
нужен действительный перенос уже проверенного SHA; **не имитировать**
реальный main из черновой ветки. Сначала проверяем настоящий full
кандидат и черновой smoke с тем же деревом, затем root проверяет факт
reuse и HTTPS deployment на разрешённом main.

## Правило времени работы (решение автора 29.12, 09:53)

Задача, шаг, ритуал или ручная операция, занимающая **больше 30 секунд
и/или регулярно повторяющаяся**, должна получить решение: удалить,
объединить, автоматически переиспользовать доказанный результат,
вынести в изменяемый versioned script/config/template, оптимизировать
или выполнять асинхронно. Если медленная операция необходима
(настоящая непрерывная кампания, экспорт/импорт, проверка меры безопасности),
фиксируем причину и сохраняем её при осмысленной квалификации; это не
лимит времени, который заставляет отменять полезную проверку.

`ci/timing_report.py` добавляет в существующий GitHub job summary и QA
artifact короткую таблицу фактических **завершённых** steps (partial
snapshot; последний upload/deploy виден только после завершения run).
`>30s` отмечается, ошибка получения этой вспомогательной статистики
не ломает качество релиза. Для завершённого лога `python3
ci/timing_report.py --log ...` выделяет интервалы между реальными
`[browser QA ...]` checkpoints >30 с. Не отдельный профиль CI и не SaaS.
Ежедневный аудит 30 сверяет фактические времена и повторяемость:
приоритет примерно частота × стоимость времени (в том числе ожидание
runner и повторные прогоны; не только миллисекунды выполнения кода).

Пример измеренных интервалов W38 (run 52428443574): реальное движение
shop→café и диалог 129 с; два analog-sensor заказа 109/104 с, NTC
94/84 с; путь до разборки/донор 83 с; разъём X2 77 с; secure portable
save import 51 с. Это **интервалы между отметками**, не точный
изолированный benchmark теста. Они привязаны к действительной кампании,
поэтому первая экономия — не повторять всю кампанию в draft/alignment/main.
Следующая — независимые семейные проекты, устойчивые входные хеши и
декларативные маршруты состояния по P2. Долги описываются в MD с
идентификатором и измерением, не повторными ручными списками успехов.

## Фаза 2A: полный browser proof для идентичных входов между SHA (кандидат)

Фаза 1 подтверждена на W40: `6c2a94dffc6f1d4b426e4f7183d976d9e28b1966`,
[полная Docker 52453342351](https://github.com/onoqaz/firstVariant/actions/runs/52453342351)
90 браузерных отметок, 1401 с (23m21), без обязательных product units.
Main [52456670186](https://github.com/onoqaz/firstVariant/actions/runs/52456670186)
проверил то же доказательство за 8 с; выравнивание ветки
[52456698327](https://github.com/onoqaz/firstVariant/actions/runs/52456698327) за 11 с.
[Pages 52456706081](https://github.com/onoqaz/firstVariant/actions/runs/52456706081)
опубликовал точный W40 из оригинального trust artifact после main course CI;
публичный HTTPS marker независимо сверён. Это **не** означало reuse между разными SHA.

Новый консервативный шаг реализует `input_proof.py` и schema 2:
* Канонический SHA256 списка (path, mode, SHA256 **реального содержимого**)
  всех tracked файлов, кроме независимого action/, `android-vr/assets-lab/`,
  root ACTION_ROADMAP, непосредственных MD-планов `android-vr/*.md`,
  независимых локальных `android-vr/tools/source_index.py`, `context_log.py`
  и только `android-vr/context-events/event.<32 hex>.json` (не любые файлы
  в этом каталоге). С W42 курс
  **весь включён** в runtime fingerprint, как и shared/*, root .dockerignore,
  генератор карты и источники/metadata: game/QA root context потребляет их.
  Курсовая CI остаётся обязательна. **Неизвестный путь
  включается по умолчанию.** Игровые assets, game source, оба Dockerfile,
  game lockfile, QA e2e/Playwright fixtures, все CI/workflow и общие
  конфиги входят. Если возникает новая реальная зависимость от
  исключённого пространства, её экспорт в игру/конфиг должен быть
  tracked; изменение closure либо свежего output не может молча
  получить cache hit. Незакоммиченный runtime input блокирует reuse.
* Образы Node, nginx и Playwright закреплены по digest, наблюдавшемуся в
  действительном W41 Docker run. В fingerprint v2 семантический ключ
  включает Docker/Compose, runner OS/image/arch, kernel ABI major.minor,
  Node/npm/Chromium/Playwright, SHA256 установленных зависимостей,
  действительный WebGL2 vendor/renderer/software SwiftShader,
  GLSL/version, precision и texture limit под фиксированными launch args.
  Точное имя host kernel (cloud suffix/patch) сохраняем отдельным
  observed полем в отчёте и receipt, не в ключе. Разные ABI/backend
  invalidate; неизвестный renderer/ABI не получает cache hit. Pinned
  контейнер, одинаковый software renderer, byte-identical новый static
  output и реальный fresh smoke — узкие условия такой эквивалентности.
  Не считать перенос доказанным до первого реального hit.
  Даже transitive npm drift изменяет ключ. Смена образа — явная обычная
  правка, требует полной квалификации; не оставлять digest навсегда
  без проверки security updates. 
* Реальная full release записывает schema 2 manifest и маленький
  индекс `contact-full-input-<input_hash>`. Индекс лишь ускоряет поиск:
  проверяем GitHub workflow/branch/SHA/attempt/job/steps, unexpired
  artifact metadata, скачиваем original full ZIP через gh, сверяем ZIP
  digest, content hashes и receipt. Никогда не используем дымовой
  результат или цепочку content-reused как исходную full проверку.
* Новый SHA строит **новый** web/QA, вычисляет key и сравнивает
  все файлы нового статического output с оригинальным full artifact.
  Hit требует **и одинаковый complete input hash, и byte-identical
  output**. Затем выполняется современный реальный 2-case
  Playwright smoke, typecheck и текущая course CI. Новый playable
  имеет собственные exact SHA/run/attempt, `proof_mode:
  content-reused` и `original_full`. Это reuse уже доказанного поведения,
  **не новый полный E2E run**. Любой miss по ключу, окружению, статике,
  истёкшему или отсутствующему доказательству — полный browser E2E.
  Ручной workflow_dispatch принудительно full и может обновить index.
* Exact FF в main или доверенную ветку повторно проверяет receipt,
  в том числе оригинальный полный source при content-reused.
  Pages заново подтверждает original full source и current exact
  release manifest, текущую course CI и актуальный main. Публичный
  marker показывает `proof_mode`, original_full_run и input_hash,
  без выдачи старого artifact за новый SHA. Если proof исчез в
  промежутке после smoke — отказ с безопасным восстановлением full dispatch.

Фактический пилот: SHA `22188f2eab90560dfe80b1bf089e042a573e54e5`, Docker
[52461774002](https://github.com/onoqaz/firstVariant/actions/runs/52461774002)
зелёный, 91 браузерная отметка, errors=[], passed=true, browser 1484 с,
job 1568 с; курс 52461774004 зелёный. Оригинальный playable 18121815592,
full index 18121750776, input hash `9245024cab163bdec7a1d0529e3ae3e40caf67fb63cce6b34871393752e688ea`.
Draft того же SHA 52461380820 прошёл 2 smoke за 20,2 с; 125 tracked
inputs, fingerprint за 1 с. Хеши содержимого и зависимостей совпали,
но GitHub выделил разные ядра Linux (AWS и Azure), поэтому полный ключ
отличается. Это намеренный консервативный miss для отличающегося
runtime environment; не считать его доказанной эквивалентностью.
Changed-runtime draft `0e73519c`, [52465701966](https://github.com/onoqaz/firstVariant/actions/runs/52465701966):
изменён только комментарий в CSS. 2 браузерных сценария за 19,1 с,
тот же Azure kernel и те же фактические зависимости, tracked hash
f3eeda… → 228163…, полный key 4e2983… → 2d5aff…; фактический miss,
только smoke-артефакт 18121965913, не playable. Docs-only SHA `9b260c6a` [52465674865](https://github.com/onoqaz/firstVariant/actions/runs/52465674865) без изменения game/runtime вошёл в full fallback 40m52. Подтверждён Azure key 4e2983… (такой же, как draft), отличный от AWS original full 9245024c…; первоначальный строгий fingerprint не нашёл эквивалентного полного источника. Архив не был выбран. Не выдаём этот результат за cache hit.
Это не per-family/state-machine P2.2: монолитная кампания всё ещё
нужна для изменённых runtime inputs.

## Фаза 2: проверка изменившихся входов, а не числа коммитов (решение 29.12, 09:49)

Запрос автора: один раз доказать поведение, затем не прогонять одинаковое
повторно, если его входы не изменились. Уже реализована точная проверка
SHA и reuse готового полного артефакта при FF. **Повторное использование
результатов отдельных сценариев между разными SHA пока не реализовано.**
Текущая длинная последовательность E2E хранит общий progress и portable
export; нельзя отрезать произвольную группу, присвоить ей зелёный статус
или подменить реальный архив синтетической строкой.

### Порядок внедрения

1. **P2.1 — каталоги и контракт состояния (после W40/W41).** Стабильные UID
   и legacy aliases заказов; отдельные deterministic rules, evidence и
   save schema, общие instrument/input adapters. Сначала два семейства
   простого света и реле. Каждая группа использует самостоятельный
   Playwright project/контекст с проверяемым исходным состоянием,
   независимо от номера теста. Полная кампания с реальным portable
   export/import остаётся одним отдельным системным сценарием.
2. **P2.2 — явный граф affected inputs.** Не заводим отдельную ручную глобальную карту: используем вложенные
   системные capability contracts, fixture inputs и программно выводимые
   imports/замыкание. Возможный производный manifest:
   `{uid, project, dependsOn:[source groups], inputs:[paths], fixtures:[uid], invalidates:[...], kind}`.
   Пример производной группы: `relay` зависит от relay family rules, circuit spec, meter
   UI, evidence, save/catalog common; `pda-reference` зависит от
   справочника, навигации и UI shell; `secure-save` зависит от storage,
   decoder/migration, order catalog, XP/evidence для архива . Из
   TypeScript import graph/ручных общих зависимостей строить транзитивное
   замыкание, не доверять одному git diff пути. Автоматическая проверка
   полноты manifest; новый/неизвестный runtime путь либо изменение общего
   core => консервативно invalidate всех затронутых (при неизвестности —
   всех) проектов. Не оптимизировать молчанием.
3. **P2.3 — ключ кэша успешной проверки:**
   `sha256(canonical{schemaVersion, groupUID, filePath+sha256(sorted
   closure), fixtures/sourceVersions, shared state/cache contract,
   tool versions, package lock, test/config files, exact resolved
   Docker base digests, browser binary/version, engine build inputs,
   asset hashes})`. Никакой ключ от имени группы, статуса UI, порядка
   тестов или branch; не переносить результат между разными runtime
   окружениями. Для начала самый безопасный эксперимент — выделить
   чисто документные изменения (никакого runtime/QA/lock/workflow
   input changed), только после pin/record container/tool identity.
   Стадия после отделения проектов: результат конкретной группы, а не
   весь набор, с неизменяемым artifact/proof (same repository, workflow,
   trusted ref, full success, run/attempt, input hash manifest и
   SHA256 результат). Не принимать failure, cancelled, skipped, expiry,
   неизвестный ключ, неполную транзитивную зависимость, PR/fork output.
4. **P2.4 — выбор сценариев и новые релизы.** Для каждого candidate
   собираем новую точную web build и делаем короткий живой smoke.
   Изменившиеся key — запускаем соответствующий Playwright project,
   неизменившиеся — reuse прошлый immutable green proof. Отчёт показывает
   что **выполнено**, что **переиспользовано** с каким hash/run, что
   требует полной квалификации. Для полного обхода графа, save migration,
   common lifecycle, major update/периодической сверки — полный
   системный E2E на актуальном build. На каждом новом SHA публикуем
   только новый build с полным набором обязательных доказательств,
   никогда старый архив под новым SHA. P2A уже добавляет exact complete input/output reuse; P2.2–P2.5
   (выбор отдельных групп) остаются планом, без произвольного skip.
5. **P2.5 — state machine как источник маршрутов, а не ещё 100 unit.**
   Декларативная таблица переходов
   `accept → measure → evidence confirmed → diagnose → isolate →
   repair → reconnect → independent retest → complete` с guards /
   unavailable operations; используем один набор representative
   переходов и forbidden transition cases по семейной модели,
   а не вручную повторяем каждый guard в каждом клиенте. Разные
   физические причины и save/import получают собственные минимальные
   browser paths. Не менять формат сохранения ради новой библиотеки;
   сначала таблица переходов и probe count, затем при реальной выгоде
   XState graph или Nx affected для сложного графа, без преждевременных
   зависимостей и подписок.

**Приёмка P2:** корректный negative test invalidation при изменении
общего core, lockfile/tool/config и одной семейной схемы; повтор
идентичных inputs приводит к реальному cache hit, не запускаются
неизменившиеся сценарии; отчёт различает reuse и execution; при
неизвестном/истёкшем proof — реальное выполнение; новый SHA имеет
проверенный точный build и HTTPS marker. Замеряем runner time и число
**прошедших действий**, цель меньше повторений, не максимальный
счётчик проверок. Не объявлять P2 готовой по одному скрипту или плану.

Документация для дальнейшего выбора:
[Playwright projects](https://playwright.dev/docs/test-projects),
[Nx named inputs/cache](https://nx.dev/docs/reference/inputs),
[XState graph](https://stately.ai/docs/xstate/v5/graph).

## Пайплайн ассетов — следующий отдельный этап, без платных API

Blender MCP не обнаружен в подключаемом каталоге Dot; сторонний сервер
с произвольным кодом Blender не выставляем наружу. Meshy подключён,
но текущий лимит выгрузок равен нулю. Не тратить кредиты в надежде на
экспорт. Для автономности полезнее воспроизводимый headless Blender:
отдельный Docker Compose профиль `assets` с фиксированной версией образа,
не активный в каждом game CI.

Предложенная структура (пока **план**, не заявляется как установленный
Blender):
* `asset-pipeline/source/*.py` или исходный .blend + фиксированный seed;
  `asset-pipeline/manifest.json`: стабильный ID, оригинальный источник
  и лицензия, версия генератора, размер, origin, именованные подвижные
  объекты/оси, бюджет, SHA256 GLB.
* Выделенный контейнер запускает `blender --background --python ...`
  и экспортирует GLB с применёнными трансформациями, метрами, нативной
  glTF системой осей, согласованной ориентацией Three.js; модель с
  pivot на функциональном шарнире — не искусственно у основания.
* Для статичного реквизита начало: 300–1500 треугольников/ассет, атлас
  512–1024 px; для интерактивного узла 1500–6000, разделить на
  реальные взаимодействующие части. Это **бюджеты проекта**, не
  достоверные размеры реального автомобиля; размеры и геометрические
  ограничения задаются паспортом вымышленной модели.
* Автоматический GLB validator проверяет структуру, finite transforms,
  отсутствие внешних URL, triangle budget, размер/ориентацию/pivot,
  материалы и лицензии. В PR ассетов — быстрый validator и один
  вид Three.js/Playwright; полноценный Blender build отдельно на
  изменении источника, не при исправлении текста.
* Первый пилот: оригинальная крышка блока предохранителей и два
  подписанных разъёма, один маленький GLB, именованные meshes, реальное
  открытие и выделение в существующем Workshop. Не замена физического
  диагностического состояния декоративной картинкой.

Официальная документация:
[GitHub REST workflows](https://docs.github.com/en/rest/actions/workflow-runs),
[jobs](https://docs.github.com/en/rest/actions/workflow-jobs),
[artifacts](https://docs.github.com/en/rest/actions/artifacts),
[store/download artifacts](https://docs.github.com/en/actions/tutorials/store-and-share-data),
[Playwright Test configuration](https://playwright.dev/docs/test-configuration),
[Playwright traces](https://playwright.dev/docs/trace-viewer),
[axe-core Playwright](https://github.com/dequelabs/axe-core-npm/tree/develop/packages/playwright),
[Blender headless Python](https://docs.blender.org/api/current/info_tips_and_tricks.html),
[Blender glTF export](https://docs.blender.org/manual/en/latest/addons/scene_gltf2.html).

## Время до CI (уточнение автора 29.12.2026)

Главная метрика автора — время **работы агента до отправки кандидата**,
не ожидание GitHub. Замеряем публичные milestones без записи внутреннего
хода рассуждений: запрос → прочитан baseline/branch diff → готовая правка
→ исправления и проверка diff → commit/push и запуск CI. Отдельно, если
измеримо, отмечаем внешнее tool wait / agent handoff; не придумываем доли
активного времени и не смешиваем их с CI/Pages. Пример (объединение
denis-29122026, 29.12 локальное время):

| Интервал | Факт |
|---|---:|
| Запрос 11:20:08 → первый полный branch compare 11:20:51 | 43 с |
| Compare → candidate CI создан 11:27:07 | 6 мин 16 с |
| Весь pre-CI | 6 мин 59 с |

Внутри второй строки отдельных надёжных отметок нет. Впоследствии
отмечаем только полезные границы и измеряем >30 с/повтор. Причины
проверяем по фактам: повторное восстановление контекста, несколько
connector read/write на одно действие, ручные сдублированные реестры,
лишние согласования и повторная ревизия, rework. Решения:
единый краткий versioned checkpoint проекта с SHA и владельцами
пакетов; batch read/diff и один атомарный commit вместо множества
последовательных запросов; детерминированная генерация повторяющихся
данных из канонического реестра UID; явные границы задач и один gate
объединения. Не устраиваем дополнительные проверки ради секундомера.
Цель обычной локальной по смыслу правки — 2–5 мин до отправки, не
гарантия и не причина скрывать риски или сложность.

### Отдельно: инфраструктурный critical path, не время агента

| Реальный run | Queue | Docker job | Дорогой шаг |
|---|---:|---:|---|
| W39 52443947474 | — | 1824 с | 1774 с старый unit + browser |
| W40 52453342351 | — | 1401 с | 1349 с typecheck + browser |
| W41 52456885093 | 6 с | 1383 с | 1333 с typecheck + QA container + browser (96,4%) |
| Phase2A 52461774002 | — | 1568 с | 1484 с typecheck + browser |
| W40 main exact reuse 52456670186 | — | 8 с | ранее доказанный SHA |
| W40 alignment 52456698327 | — | 11 с | ранее доказанный SHA |

W41: web build/start 24 с, остальное 26 с; первый/последний browser
marker 05:31:25–05:52:50, 91 проверка, 25 последовательных заказов.
Интервалы между маркерами (не самостоятельное измерение теста):
shop→cafe 70 с, signal 46 57 с, signal 47 50 с, mixture 28 48 с,
salvage 65 47 с, NTC 49 46 с. В P2.2 раздельные Playwright проекты могут
измерять настоящий независимый scenario duration; пока длинный
stateful walkthrough требует целостного прохода. W41 Pages
52460090428 wall 74 с, jobs 46 + 12 с; Denis course 52464441670 job
49 с параллельно с Docker. Эти цифры не суммируются с pre-CI и не
добавляются одна к другой при параллельных действиях.

### Ассеты: дополнительный вариант для измеряемого пилота

Sculta (v0.6.0) и Bob (v1.3.3) — предложенные автором альтернативы
Blender. План сравнить в отдельном Docker профиле с закреплёнными
версиями/SHA, MIT provenance, GLB export, нейтральным generator adapter,
без установки на компьютер автора, платных API, runtime сети и secrets.
Одинаковые три props (разъём, корпус реле, реквизит СТО), time-to-valid
GLB, размеры/triangle/texture/pivot и удобство редактирования; не менять
игровой runtime или current CI ради отдельного эксперимента.

### W42: реальный build-time dependency graph важнее удобного исключения

Новый game и QA Docker root context читает `shared/course-registry.mjs`,
модульные MD и metadata; `game/scripts/generate-course-map.mjs`
собирает derived JSON до build/typecheck. Поэтому course subtree больше
не исключается из P2A fingerprint. Даже учебная правка может менять
игровую карту; пока не выделены независимые P2.2 проекты, это намеренный
full miss. `action/` остаётся отдельной сборкой и CI. Shared registry,
root .dockerignore и все неизвестные файлы включаются. 

## Фактический независимый поздний сценарий W44 (черновая проверка)

W43 внедряет узкие DI-порты MeterReadState/CircuitReadPort/TextReadPort,
реляционные UID/FK и словари. Вместо новой рукописной карты зависимостей
дальнейший scope выводится из actual imports, injected tool capabilities,
fixture inputs и потребляемых данных. Неизвестный общий input invalidates
консервативно. W44 opt-in debug сценарий с отдельным ephemeral state
позволяет загружать конкретный order UID без прохода предыдущих заказов,
но не даёт поддельного доказательства: реальный browser NTC path от
измерения до ремонта/повторного контроля, неверные действия отклонены,
XP/cash=0, нормальный save и backup byte-identical. Без debug параметра
обычного публичного API нет. Отладочный контекст не годится как доказательство
реальной полной кампании/портативного импорта; те проверки пока сохраняются.

Точный draft W43/W44 `14224945b37582b32341c5d2b60804385e97acff`, Docker
[52473265762](https://github.com/onoqaz/firstVariant/actions/runs/52473265762),
курс [52473265722](https://github.com/onoqaz/firstVariant/actions/runs/52473265722)
зелёные: 3 browser smoke за 48,5 с, реальный validator UID/FK и TypeScript.
Это **не** full release qualification. Следующий шаг — вынести independent
scenario в стандартный Playwright project/fixture и переиспользовать
доказательство только при эквивалентных фактических входах. Не проверять
весь путь снова только потому, что сменился текст; не обещать per-family
кэш, пока нет реального hit. W42 draft 52470266557 прошёл 2 smoke за 14,6 с,
99 с весь job, реальный software renderer probe schema2 (584 inputs,
key a2318d7938…), course52470266500; точный доверенный full52470673321
в процессе на момент подготовки этой записи.

### Реальный P2 cross-SHA hit (29.12, отдельный draft)

W42 exact full [52470673321](https://github.com/onoqaz/firstVariant/actions/runs/52470673321)
91 browser, errors=[], passed=true, browser 33m22, job 35m01, course52470673382;
index18124867972, playable18125701121. Main exact reuse
[52476155068](https://github.com/onoqaz/firstVariant/actions/runs/52476155068)
11 с, полная браузерная проверка не повторена; Pages52476195250 success.

Изолированный **только MD** SHA `2da89e0738e567365404bffed9478759f5735e8d`,
[Docker 52478568128](https://github.com/onoqaz/firstVariant/actions/runs/52478568128),
course52478567918 зелёные. Реальный runtime fingerprint
`a2318d79388431ca935da4df2f0ed01c8012340a1c4d43af266b3b09d0945bf8`
(584 inputs) совпал с W42. В 08:08:23 UTC вычислен key, в 08:08:27
actual lookup сообщил **Identical complete input and fresh static output;
original full run 52470673321 SHA 7481533a…**. Проверены genuine GitHub
artifact ZIP digest, исходный receipt/provenance и byte-identical fresh
static files. Lookup ≈4,5 с, 2 Playwright smoke 19,7 с, весь job 120 с,
только smoke artifact18127036029. Это реальный hit между разными SHA,
но **не** content-reused release receipt/Pages: draft не публикуется.
Следующий обычный пакет nonruntime (scene-lab/docs/context) может пройти
release path с новым exact артефактом, если исходный full ещё действителен.
Не запускать дополнительные synthetic benchmark full; при любом miss
безопасный полный fallback. Пер-семейная выборка ещё не реализована.

## P2.2 / W45: самостоятельные браузерные семейства вместо повторной кампании

Фактический P2 release (не synthetic): `dad50e79`, Docker
[52483120907](https://github.com/onoqaz/firstVariant/actions/runs/52483120907)
2m58, content-reused, новый exact artifact18129066433, 3 реальных smoke
1,4m; оригинальный полный W43/W44 52476375447 (43m20, 91 browser).
Новый static output byte-identical и исходный trusted proof проверен.
Main 52483783164/52483783193 green; Pages52483829065: 08:42:29 UTC
HTTPS exact SHA, receipt mode content-reused и original full run
52476375447 подтверждены. Реальное ускорение release job ≈14,6×;
не путать с proof при изменившемся runtime.

Четыре уровня: (1) build/typecheck и структура UID/FK/contract, не
обязательные game unit; (2) изолированные браузерные семейства с
реальными щупами/проверками/ремонтом; (3) короткий обычный E2E с
XP, save/reload и stale ownership; (4) полная система для общей модели,
неизвестного влияния, рискованного сохранения и периодического
контрольного прохода. Пока миграция не завершена, не удалять 91
проверку молча. W45 — первый actual slice, не обещание готовой выборочной
публикации всех 25 заказов.

- `qa/family/projects.json` — **один** фактический Playwright project
  config и UID fixtures, читается самим runner и CI (не ручная карта
  зависимостей). light L1-004, ntc L2-NTC-A/B, timing L3-UOZ-A/B:
  пять независимых реальных сценариев. Debug fixture только задаёт UID
  и пустое ephemeral состояние; все доказательства получены UI,
  XP/cash остаются 0, реальные save slots не изменяются. Обычная
  smoke отдельно проверяет настоящее сохранение/награду.
- `family-plan` + параллельная GitHub Actions matrix в том же Docker
  Compose: один project на runner, отдельные standard JSON/trace
  и артефакты. Workflow общий: failure любого project блокирует
  qualification. Exact prior immutable SHA с настоящим проверенным
  artifact не повторяет matrix на main/alignment.
- `ci/family_proof.py`: ключ группы из фактического semantic browser
  identity, всех общих tracked source/asset/lock/CI/fixture inputs и
  своего scenario entrypoint. Только отдельные sibling specs можно
  исключить по **тому же project config**; если QA module ссылается
  на sibling spec, он опять общий. Не исключаем произвольный runtime
  или созданную вручную карту. Неизвестный/common change инвалидирует.
  Результат содержит actual Playwright JSON с точными order-uid
  annotations, не skipped/flaky/failure, exact repo/SHA/run/attempt,
  immutable artifact digest. Reuse ищет только подлинный успешный
  browser job, не цепочки повторных reuse. Trusted release не берёт
  draft/PR evidence; draft может reuse same-repo trusted/draft proof,
  но не выдаёт playable release. При miss — фактический affected project.
- W45 initial trusted full baseline квалифицирует изменившийся CI/QA
  и впервые seed-ит independent receipts. Дальше разнести остальные
  семейства из stateful монолита, используя injected narrow circuit/tool
  contracts и UID fixtures; common lifecycle/save/unknown/high risk
  остаются full. Пока group key включает весь runtime, кроме
  sibling spec-only: это намеренно безопасный первый срез, не заявляем
  selective runtime game release до покрытия нужных семей.
  Следующая ступень — classifying scoped isolated entity/circuit data
  из фактического contract/UID refs, не из отдельной ручной карты.
  Измерить project durations, реальные cache hits и короткий normal
  save E2E; переносить только решения с фактическими результатами.

### W45 pilot — actual independent group evidence

Exact draft `495a8282`, [Docker 52484920891](https://github.com/onoqaz/firstVariant/actions/runs/52484920891), course52484920781 green; wall 4m08 (parallel, not sum).
Light 1 browser 23,8 с (job101 с); timing 2 browser 1,2m (job146 с);
NTC 2 browser 2,4m (job234 с); normal 2 smoke 1,6m (job188 с).
Actual family proof artifacts 18129451458,18129192023,18128759863;
all receipt annotations checked, no playable/no deploy on draft.

### W46: complete direct coverage and narrow scoped gate (candidate)

Current project registry lists **13 independent projects, 25 distinct
order UID**, actual canonical alias set compared (no missing cases).
Visible legacy case IDs are derived from the canonical alias table,
not authored twice in project config. Each family drives real UI
measurements, evidence gates, repairs/retest; generic projection check
uses canonical source text/vehicle color, not game's own API. Some
system-wide persistence and walking remain in real normal/campaign
paths; isolated ephemeral tests do not pretend to prove full history.
Draft actual matrix must pass all cases; no claim green until observed.

Scoped release rule: original trusted full baseline receipt with
`scope` snapshot, same semantic environment and common hash.
Per-project hash from canonical order UID → customer/vehicle/text
references and actual independent spec. Only customer/vehicle names,
order complaint/quote, vehicle color wholly owned by covered order
groups, and independent spec entrypoint changes are local. All shared,
uncovered, diagnostic/fault text, UID/FK/progression/alias, source
registry, runtime code, common helper, lock/build/config, unknown
inputs remain common. Unknown/common/high-risk/periodic dispatch
requires full. No duplicated manual dependency map.
A common hash is computed once and data/own spec per project combined;
unchanged groups reuse immutable actual family proofs, changed group
runs real browser. New release builds exact current files and performs
normal XP/save smoke; scoped manifest names original full source and
affected groups. Final workflow gate verifies all current actual or
reused family receipts, exact JSON/ZIP digest and original source
(no chain reuse, no trusted draft evidence), before overall green.
Pages independently repeats receipt provenance and publishes exact
current SHA + scoped_groups, never claims full browser for new input.
If scope or any proof is absent/untrusted/expired, fail closed or
full fallback before qualification; no scope published on missing
family receipts. Initial W46 full baseline seeds these inputs; actual
release-path scoped hit still **unproven until ordinary next change**.
Full 91 historical campaign remains deliberate common/high-risk/
periodic qualification, not default for proven local scoped edits.

### W46 actual scoped release and sprint first cut

Exact W46 draft 7714af01 [52488679570](https://github.com/onoqaz/firstVariant/actions/runs/52488679570):
25/25 actual UI case variants, 13 separate projects, wall4m37,
normal 2 smoke. All group keys from independent Docker jobs exactly
matched the common snapshot; no full campaign. Trusted baseline
52490062865: 91 browser marks, full30m57/job32m51, 13 genuine
family receipts, course52490062864 green; common d8f3a896…

Ordinary actual NTC quote update + roadmap `5cea201a`,
[52496006674](https://github.com/onoqaz/firstVariant/actions/runs/52496006674):
**scoped release wall3m29**, common unchanged, changed groups only
ntc. 12 actual original family receipts reused (23 orders), NTC
2 actual scenarios 1.6m, normal XP/save smoke2 55.1s, full skipped.
Final gate independently verified all13 current actual/reused receipts
in 18s, new exact playable18133173813, course52496006684 green.
Main exact reuse/course green, Pages52496833888 independently verified
all13 again, proof_mode scoped/original full52490062865, HTTPS exact
5cea 10:03:42 UTC. This is real ordinary scoped publication, not
synthetic benchmark. 13 small build jobs remain an optimization
candidate for future source-only preplan; during the content sprint
do not add another proof framework just to optimize a rare path.

First frozen product draft `23513958`
[52499812701](https://github.com/onoqaz/firstVariant/actions/runs/52499812701)
green (course52499812661), wall5m21: all25 family, normal2 smoke,
normal system story 6 real orders/four systems/final report/both
endings/v1 reload 1.3m, world actual GLB3/workbench→street→home
journal→exit→bus/notice/mobile 2.9m. Previous draft80c world test
timed out only on redundant final long backtracking; fix removed
that duplicate, not geometry/time limit. Actual world/story artifacts
18134868897/18136435280. Exact first trusted qualification pending
at preparation of next cut; no claim released before evidence.

System specs discovered from actual files (story, world, subsequent
compatibility/hints/tuning), independent project jobs in parallel;
normal smoke remains 2. Keep periodic/shared-high-risk full campaign
for common model/save/feature unions, batch actual features instead
of a separate full per small branch. Source-only role of local
developer tools merge_scope/scaffold explicitly excluded; unknown
new tool paths still included by default. Generated game data remain
tracked/validated.


### Sprint product2 draft and remaining pipeline cost

First trusted `23513958` run [52500993177](https://github.com/onoqaz/firstVariant/actions/runs/52500993177)
was cancelled at 10:46:28 UTC in its full browser step;
all 13 families and both system jobs had passed, but cancellation is
**not** a release qualification. Owner confirmed manual cancellation
because the newer candidate had already passed draft checks.
The superseding
product2 descendant `bd77e4bc` has actual draft
[52501560405](https://github.com/onoqaz/firstVariant/actions/runs/52501560405)
and course52501560412 green, wall5m10, 25 direct/13 groups, normal2,
five system projects (story, world, compatibility, hints, tuning).
The trusted qualification52505498712 is separate and pending at
this snapshot. Do not repeat a cancelled obsolete build merely to
release an ancestor: qualify the actual current descendant instead.

Independent job preparation measured sum946s across15 Docker
builds (~15m46 runner work), critical path ~63s, not 15m wall.
Course sync1s/job38s: do not overengineer job parallelism there.
QA Playwright deps now have a real lock generated inside pinned
Docker (generator52503635302, artifact18136923495, SHA256
2b43e5543298e0cd1a205c3e3a5f36d2f846882a11009033bb38bd471891d811).
`npm ci` is before frequently changed game/course COPY, keeping
that layer stable for future cache work. Developer build retains
prebuild, verified CI build runs Vite after explicit sync/integrity,
lint and typecheck; no double prebuild. Cache speed not claimed
until actual comparable cold/warm observations.

Course-only **draft** push route: merge-base with origin/main,
complete no-renames path diff. At least one actual course/action
path, everything else known nonruntime. Unknown/shared/game/QA/
workflow changes => ordinary matrix; explicit dispatch/PR ordinary
matrix. Course-only draft builds exact web in Docker and runs normal
browser XP/save + actual course card source/question SHA and review
status/count, independent course CI remains. No unrelated family
or world/story replay; no publication or trusted release evidence.
Trusted qualification remains unchanged until an actual course-only
release proof is designed and demonstrated.

Next performance draft records actual cold/demand-load browser
resources vs product2 Vite entry 1572.82kB JS / gzip435.53kB,
optional story genuine save archive benchmark, and world idle RAF/
WebGL clear count/response proxy. Profiling is not a production
scheduler or save-format change. No standalone full solely for
these measurements.


### Итоговая интеграция Web, 29.12.2026

Финальный точный `bc52abb8`:
[Docker52537207422](https://github.com/onoqaz/firstVariant/actions/runs/52537207422)
**92 actual browser markers, errors=[], passed=true**, 28:05 browser
step (14:06:22–14:34:27 UTC), 29:44 overall; 13 independent
families/25 cases, 6 system projects (world/story/hints/tuning/
compatibility/course-labs), course52537207237 green. Playable exact
18152224008 SHA256 7eba7402ab8f275ac2e7ed9adb383d0853a94869677d54b95bcfb6102bbc7a97.
[Pages52543424867](https://github.com/onoqaz/firstVariant/actions/runs/52543424867)
verified actual HTTPS exact SHA at 14:39:51 UTC. No obsolete product3/
product4 full after successor draft; main only after exact green.

Observed release bottleneck: three stale legacy assertions after
intentional UX changes caused full retries (mentor graduated levels
1–3, lazy CourseLabs readiness, fresh mobile arrival moved from old
workshop coordinates to bus). All corrected **without dropping the
assertion**: actual independent starter, 27s real focused CourseLabs
delayed reload/persisted badge, shared mobile arrival flow exercised
first in existing world system and then same full #82; final #64
verified all four lab badges, #83–92 actual remaining touch, subpath,
alias/import/ownership coverage. Source-only draft routing now skips
unrelated matrix only for classified draft changes (not a trusted
release proof); do not claim measured course-only release until
actual run. The useful next improvement is to share precise real
test contracts and focused continuation paths before replaying one
long campaign, not more mandatory product unit tests.

Other actual measurements: entry bundle 1509.42kB gzip417.43 versus
1572.82/435.53 (-4.0%/-4.2%), exact lazy mounting verified; no claim
of controlled end-user performance. Real save benchmark 17
equivalence, reads2→1/writes6→4, median .522→.390ms, p95
.606→.664ms; adopted only tested identical-buffer dedup. RAF idle
profile mobile/desktop captured; no scheduler change (uncertain
benefit). Desktop scroll defect root1542→900 for viewport900,
diagnostic panel scroll1509/client775, hidden upload correctly
contained, mobile root scrolling preserved. See [sprint acceptance](39-sprint-web-release.md)
for product result and limits; no extra CI solely for this record.

### P2: аудит монолита после фактического полного прохода (29.12)

Trusted product2 `bd77e4bc` [52505498712](https://github.com/onoqaz/firstVariant/actions/runs/52505498712),
[docker-qa job 162437940196](https://github.com/onoqaz/firstVariant/actions/runs/52505498712/job/162437940196):
92 browser marks, полный шаг Typecheck + browser **2436 с / 40m36**;
full и публикация P2 подтверждены. Это датированный P2 замер, не метрика финального `bc52abb8` (его фактический полный шаг 28:05 указан выше).

По фактическим UTC-маркерам, не таймерам предположений:

| Группа старого `qa/e2e.mjs` | Маркеры | Интервал |
|---|---:|---:|
| От первой сцены до общего архива основной карьеры | 1–54 | 26m48 |
| Повторные семейства (после магазина; частично уникальная normal-проверка) | 12–53 | 21m59 |
| В том числе: проводка/четыре заказа и save | 12–20 | 3m06 |
| Стартер/реле; смесь; сигнал | 20–35 | 6m06 |
| Сон/зарядка/дверь | 35–46 | 5m28 |
| Датчики/NTC/угол | 46–53 | 7m20 |
| После основной карьеры: лаборатории, специализации, мир, mobile, import | 54–92 | 13m30 |

В том же trusted run фактически прошли **13 family projects / 25
вариантов**, суммарное браузерное время 1170 с, самая длинная sensor
223 с; **5 system projects / 6 тестов** (story, world, compatibility,
hints, tuning), самый длинный world 292 с. Независимые браузерные
работы занимают 10:56:59–11:02:09 UTC (≈5m10 параллельного интервала);
монолит заканчивается 11:37:40. Exact P2 draft
[52501560405](https://github.com/onoqaz/firstVariant/actions/runs/52501560405):
actual normal smoke 2 теста 123 с browser / 139 с с typecheck.
21m59 — зона кандидатов на устранение повтора, **не** подтверждённая
экономия: в ней ещё есть проверки нормального прогресса и восстановления.

**Что переносить, не выкидывать.** Варианты и реальные доказательства
L1/L2/L3 уже выполняются family specs: starter/charge включают физические
3D точки, signal — реальный CDP touch drag осциллографа, relay — DIN,
wire/body — физические ремонты; проверка нормальных наград, выбора
следующей карточки и раннего сохранения всё равно остаётся normal.
Story доказывает шесть реальных заказов / четыре системы, финальный
отчёт, обе концовки и импорт. Оставить уникальные проверки монолита
(`qa/e2e.mjs` P2, ориентиры строк, не новая карта зависимостей):

- 141–210: 3D ручной прибор, keyboard record/clear, точка ремонта,
  следующая карточка, магазин и Лена; 244–260: четыре заказа,
  corrupt-primary и 400 XP.
- 544–648: архив и practice без потери карьеры, отдельные приборы,
  PWM/реле/схемы курса, добровольный заказ кафе и два tuning-контракта
  (P2 tuning system проверяет только интерактивный график).
- 650–722: normal порог доступа/награды K01–K05 и P01–P03;
  P2 compatibility system проверяет K02/K05 в debug и отказ,
  не нормальную награду. Следующий buyer system может покрыть часть.
- 724–982: подлинный экспорт 25 заказов и 3 pre-purchase отчётов,
  legacy без UID, отказ несовместимого alias без повреждения копий,
  stale-tab reset/import/ownership, отдельное восстановление 400 XP,
  Pages project subpath. Mobile scope уже повторяет family, но mobile
  wire/X2/NTC/trim/timing checkpoint restore ещё требует отдельного
  настоящего touch-прохода. Один непрерывный маршрут мира обязателен;
  повторные коридоры заменять только изолированными взаимодействиями,
  сохраняя реальные магазин/кафе/донорские действия.

**Следующий пакет после спринта (план, не внедрено).** На очередном
необходимом trusted полном проходе опубликовать genuine normal export
(сейчас `actual-export.json` создаётся во временной директории и
удаляется в finally) и реальные промежуточные checkpoint raw saves:
4/19/20 заказов и необходимые состояния wire/X2/NTC/trim/timing.
Для каждого — source repo, точный SHA/run/attempt, UID и phase,
SHA256 raw, подтверждённое происхождение из реального UI, неизменяемый
artifact/receipt. Не создавать историю/XP/доказательства вручную,
не превращать debug fixture в нормальную карьеру. Старые подлинные
архивы использовать явно как historical migration fixtures, загружать
обычным import/restore. Новая normal story остаётся коротким доказательством
текущего lifecycle; сохранения и правдивые пороги проверяются отдельно.

Разнести оставшиеся независимые проверки в проекты: normal progression
и rewards, portable/legacy/concurrency/subpath, labs/optional careers,
mobile touch/restore, world. Перед выводом монолита — один уже
необходимый exact trusted full **и** новая partition на том же SHA:
сопоставить каждый из 92 исходных marker/assertion с фактически
пройденным тестом, указать обоснованные устранённые дубли, перекрытие
UID/действий/сохранений, проверить реальные receipts. Это разовая
миграционная матрица покрытия, не ручной граф зависимостей. Отсутствие
уникальной проверки, недоступный архив или неизвестный/common риск —
не публиковать по новой схеме; оставить full fallback и периодическую
контрольную квалификацию. Никакого второго standalone full только
ради этого аудита.

Ориентир **8–12 минут** критического пути после переразбиения — оценка
(факт: ≈5m10 существующего независимого browser span, остаточные
проекты ещё не измерены). Не обещать ускорение до реального parity
run, отдельно учитывать Docker setup/runner work и wall-time.


### Первый шаг после спринта: настоящие checkpoints (кандидат)

`qa/family/campaignFixtures.mjs` — маленький необязательный QA-collector
в существующем `qa/e2e.mjs`. Включается только в уже необходимом полном
trusted Docker шаге через `CONTACT_CAPTURE_FIXTURES=1`; новых проходов
и сценариев нет. В обычном локальном запуске collector выключен.
11 именованных handles:

- `career-04/19/20/25`: после фактической выдачи заказа и настоящих
  записей о 4/19/20/25 завершённых заказах (400/1900/2000/2500 XP).
- `mobile-wire/scope/x2/ntc/trim/timing`: те же настоящие in-progress
  primary bytes, которые уже использует текущий мобильный E2E.
- `portable-25-purchase-3`: оригинальный файл, скачанный штатной
  кнопкой после 25 заказов + 3 реальных отчётов осмотра (4520 XP),
  до его удаления из временной директории.

Только две именованные QA campaign slots, без пользовательского
профиля, cookies, аккаунтов и произвольного содержимого storage.
Обе копии обязаны совпасть байт-в-байт; мобильный снимок сверяется
со своим существующим checkpoint, оригинальный download — с объектом
из обеих копий. После успешных **всех** исходных проверок текущий
production `loadSave` загружается в QA Vite SSR и валидирует каждый
raw, canonical order UID/case alias, фазу, completed/history,
конкретный XP/число отчётов там, где это часть handle. Ничего не
генерируется вручную, не изменяется в игре или не начисляется.

В `artifacts/campaign-fixtures/<run>-<attempt>-<sha-prefix>/` атомарно
появляется новый комплект raw JSON + manifest: точный repo/SHA/run/
attempt/job, метод получения, UID, caseId, phase, XP, число отчётов,
дата снимка, размер и SHA256 каждого файла. При отсутствии/
несовпадении любого handle, неверном CI identity или отклонении
model validator нового manifest **не будет**; optional capture не
меняет existing test assertions, число marks или решение о релизе.
Отдельный небольшой `contact-campaign-fixtures` artifact с 30-дневным
хранением (не обязательный для release) избавляет от скачивания
огромного trace ZIP; текущий общий QA artifact остаётся как прежде.
Manifest не является release receipt. Последующий потребитель должен
проверять успешность exact source workflow/attempt, artifact digest,
каждый SHA256, alias/schema/фазу; отсутствие/истёкший или недоверенный
source => не использовать, full fallback. Повторное использование
пока **не подключено**, метрики сокращения wall-time не заявлены.
Первый actual комплект ожидается только в следующем уже необходимом
полном прогоне. Не запускать отдельный full для получения fixture.


### После спринта: C01 и закрытая панель — реальные проверки и задержки

C01 exact draft 9f4b [52548826072](https://github.com/onoqaz/firstVariant/actions/runs/52548826072) green, wall 7:41; course52548826028 green. Separate course Compose browser reuses built pinned Contact QA image (no second QA package install); actual course reading step47s including app build, real browser marks3.45s, artifact18156227392. M27 exact reader link to garage's 15-case archive, actual complaint/DTC/live/measurements/diagnosis/logic/root cause without reward, M42 native collapse/open 48 rows, actual quiz route and stable 40 quiz IDs. The first red check selected an earlier generic link, corrected to actual new exact label. Course-browser route skips unchanged course/action/shared/test inputs and no trusted exact-reuse repeat; unknown diff runs the actual check. No broad new course click-through.

Immersive 0dd draft52548554407: actual story missing a visible panel toggle waited **720s** (903 unsuccessful locator attempts). Fixed legitimate openPanel + bounded15s, not reducing the story checks. Follow-up a8f actual screenshot proved epilogue visible but expected old story-panel ID; epilogue uses story-complete. Normal desktop trace reached all assertions at123.392s (two inactive overlapping tab attribute waits 32.139s +15.841s). Final 26ba isolated draft52554891829 passed all jobs, normal2 browser1.1m in same 120s budget, story 2.3m. Fewer overlapping WebGL tabs with foreground ownership at real conflict, exact assertions unchanged. Browser action timeout separate from long legitimate scenario timeout is future QA housekeeping; do not introduce blanket sleeps or retries. Actual screenshot of held meter with closed panel is added to existing smoke sequence in the next ordinary union.


**Первый actual полный capture (9f4b, 52550629117):** все 92 browser marks прошли, errors=[], 11 реальных handles прошли production loadSave и точные UID/phase/history проверки. Однако общий Upload QA evidence был красным из-за EACCES: `mkdtemp` внутри Docker root создаёт 0700 и host runner не мог прочитать каталог. Отдельный fixture artifact не появился; несмотря на созданный playable, workflow **не квалифицировал релиз**, никаких валидных reusable fixture пока нет. Исправление в следующем объединённом кандидате: закрытый stage до окончания записи, chmod 0755 каталога / 0644 файлов перед atomic rename, отдельный fixture artifact исключён из общего QA ZIP. Маленький changed-input-only draft scratch probe проверяет тот же helper и реальное чтение файла хостом (не создаёт save или manifest). Следующий необходимый trusted full соберёт реальные fixtures заново; не воспроизводить их вручную и не считать red provenance валидной.


**Actual postrelease 4a674.** Exact [Docker52561374033](https://github.com/onoqaz/firstVariant/actions/runs/52561374033) green, 92 browser marks/errors=[]/passed=true, browser27:34, run29:55, all13 families+6 systems. Actual course browser step38s and all marks green; course CI52561374313 green. Draft scratch mode probe actual successful and subsecond. General QA upload and separate fixture upload both successful. Fixture artifact18163602296, 42,411B ZIP SHA256 `23b0ad31a23619f9bf1b7d1740b01de4a7b4512f0b79fbf0ba01aa77407c20b7` (30-day retention). Independent read-only in-memory verification (0.68s): exact ZIP digest, one manifest, 11 raw JSONs, exact source repo/SHA/run52561374033/attempt1/job docker-qa, all raw lengths/SHA256 and UID/phase/history/XP. Manifest `fullBrowserPassed=true`, `markers=92`, production loadSave at source SHA, `notReleaseReceipt=true`. Genuine handles career04/19/20/25 (400/1900/2000/2500 XP), mobile wire/scope/X2/NTC/trim/timing, portable25+3 purchase reports (4520 XP). No manufactured saves, no user progress. Use only as historical migration source after independent trusted workflow/artifact/manifest/raw digest checks and current production validation; reuse and partition parity **not yet implemented**. No extra full just for fixtures. Playable18164690355 digest `f55351d8bf4200a114a4e03f0ad3dce5a1930319241d1a18f3396eba22769fa7`. [Pages52567748196](https://github.com/onoqaz/firstVariant/actions/runs/52567748196) exact HTTPS verified16:50:24 UTC, 29.12.2026.

Next small partition probe: portable-25-purchase-3 historical artifact, actual UI import/reload and legacy optional UID removal, 4520 XP/25 archive/3 reports; invalid alias must reject and leave both slots byte-identical. This covers specific existing marker91/part of92, *not* current lifecycle/nagрада/stale-owner/reset or remaining portion. Keep full until real parity (one existing necessary full and independent partition on same SHA), do not relabel missing proof as passed.


Consumer prototype: canonical pin `ci/campaign-fixture-source.json`, exact trusted source workflow/attempt and successful unskipped full/upload steps, artifact identity/digest/expiry and bounded ZIP, manifest + raw hashes before atomic staging. Read-only local probe with actual GitHub metadata and downloaded ZIP passed (0.76s), 11 files, manifest SHA256 `acd04d759eed24f8370ae42c5caa7f13e8791aa2e707e90ff4594aa172b0e89d`; five negative metadata/ZIP cases rejected (wrong SHA, failed run, expired artifact, skipped full, mutated ZIP). Actual CI stage and current loadSave/browser parity still pending. Experimental save-compat only if its own QA/provenance inputs changed or explicit dispatch and pinned source still available; if unavailable/expired, planner omits the project explicitly as **NONQUALIFIED**; selected/changed unavailable source in trusted routing forces current full, disallows exact/content/scoped reuse for that run, retains existing full policy; no skipped green test/receipt. Selected system job stages only verified raw files, actual validation failure is red, no substitution. Existing required full defaults capture off with available approved pin; explicit dispatch or missing/expired/unavailable pin enables capture on that already-required full only. Separate upload only if capture actually requested; renew approved pin after genuine new source verification. No raw save in Git.


### Next independent partition: actual first save proof, mobile restore candidate

Exact W54/C02 draft `5b9dae4f` [Docker52572125108](https://github.com/onoqaz/firstVariant/actions/runs/52572125108) green, wall7:37, course52572125132 green. First actual historical save-compat on e7a [job162660768178](https://github.com/onoqaz/firstVariant/actions/runs/52570385566/job/162660768178): remote source provenance/stage5s, real independent Chromium UI11.0s, current production loadSave validated 11 actual inputs, original portable25+3/4520XP normal import/reload, legacy v1 optional UID removed, inconsistent alias rejected and both slots byte-identical. Same scenario actual green exact5b9 artifact18166537691. This proves marker91 and bounded subset92, not normal progression or stale/reset/ownership. C02 actual browser artifact18166573098 maintains C01 plus M14/M15 6+6 rows/18-item native references and conditions, 80 quiz IDs/40 checks. W54 actual physical tracer family artifact18166872370: 2 scenarios1.8m, 11 genuine closed-drawer interact targets ~11.6s, 0.502–2.467s per target, former total180s timeout corrected by bounded actual drag + observed pose (no timer increase). All previous exact evidence gates kept.

Mobile restore next separate actual system candidate: 6 genuine in-progress handles, same verified pin/manifest, current-model batch validation once, actual UI import/reload and 390×844 touch checks; no manufactured saves. Stage only selected `save-compat` / `mobile-restore` projects with independent real proof, common provenance availability checked once per planner call. Specific changed test inputs or explicit dispatch, unavailability marked NONQUALIFIED (no selected job/receipt), trusted changed-unavailable route forces current full. Existing full retained; no assumption of parity/retirement until actual full + independent scope comparison. Capture stays off with valid pin, renew only on existing required full if unavailable or explicit dispatch.


**Actual W54 + W55 parity checkpoints (29.12 UTC).** W54 `5b9dae4f` trusted Docker52573629885/course52573629613 green, full92/errors=[]/passed=true, browser23:49/job26:15, live Pages52578554094 exact17:49:10.660Z. W55 `7dc09776` trusted [Docker52583413020](https://github.com/onoqaz/firstVariant/actions/runs/52583413020)/course52583413024 green, full92/errors=[]/passed=true, browser38:47/job41:50, live [Pages52591111034](https://github.com/onoqaz/firstVariant/actions/runs/52591111034) exact18:58:35.500Z. Both already-required fulls capture OFF (valid original 4a674 pin), no duplicate fixture. W55 actual isolated [draft52582441919](https://github.com/onoqaz/firstVariant/actions/runs/52582441919) 4:41, all25/13 families +8 systems, independent historical save-compat and mobile-restore6/6; genuine 390×844 imports/reloads and touch across scope, wire, X2, NTC, M44 and M43, no altered evidence or generated history. On first exact W55 draft mobile6 passed31.9s, save-compat13.8s; trusted artifacts18171826591 and18169524882. Partial old mobile markers83–89 and portable marker91/subset92 overlap proven; neither replaces normal career progression, stale/reset/ownership or all remaining marks. Old full retained. World draft failure trace18171086260 established 268.55s in110 mouse.move calls (10 samples/drag), 63.10s movement waits and24.31s screenshots; same route/assertions/visual proof/360s budget using real single pointer delta + observed pose yielded desktop2:31, mobile20s and actual world2.9m. This is local QA path improvement, not a claimed speedup of the old monolith.

Next historical partition `career-purchase`: one original genuine career04 (4 orders/400XP), verify locked fresh player, actual import/reload, physical buyer/condition and all three normal purchase reports, exact rewards once, debrief/course mapping. Shares canonical PROBE_PROJECTS and one source availability check; only planner-selected historical jobs stage the pin, no fixtures for other system jobs. The common planner change rechecks existing two once; later unaffected historical jobs not selected, no false proof if missing/expired (trusted force-full retained). Actual career-purchase qualified in final W57 (see below); no full retirement.


### W57: остаток parity и отдельная проверка владения сохранением (план)

Дополнение к аудиту P2 выше, не новая карта зависимостей. На точном
draft `b0015b785` [Docker52601605565](https://github.com/onoqaz/firstVariant/actions/runs/52601605565)
normal career-compatibility фактически зелёный (3,9m,
artifact18179426074): настоящий порог 19→20/2000 XP, донорский двор,
K01–05, реальные награды/отказ/архив. В W56 draft career-purchase
1,8m зелёный, W55 mobile6/6 и save-compat ранее зелёные. Это
перекрывает основную часть markers66–72,74–78,83–89,91 и часть92.
Не считать W57 полным parity-доказательством: в этом draft mixture
job162768750636 красный, trusted exact ещё не завершён; старый
монолит и условия release остаются. W56 полный проход остановлен
таймаутом после marker88, не квалификация.

| Ещё уникальные/частично покрытые проверки монолита | Что переносить |
|---|---|
| 5–6 | Реальные raycast на точках фары, 3D точка ремонта, Q очистка; normal HUD/R и семейные схемы уже есть. |
| 11–13 | Физический магазин/Лена, приобретение и сохранение контрольной лампы, независимая нагрузка. |
| 18,20,42 | Повторная загрузка после **только что** записанного промежуточного ремонта wire/X2; corrupt-primary recovery четырёх заказов. Mobile уже проверяет импорт подлинного старого состояния, но не весь новый цикл записи. |
| 54–56 | Полная новая normal progression/архив 25; практика ранее выполненного заказа без награды или перезаписи, проверка diegetic labels. Story6 и normal порог20 не равны всем25. |
| 57–65,73 | Независимые стенды U/I/защиты, пять приборов, два normal tuning-контракта, кафе, Pull-Up/PWM/reverse, три школы схем. Divider lazy badge и tuning graph уже отдельно. |
| 80–81 | Двор: физические механик/клиент и совпадающий UID/диалог; однократное восстановление 400 XP без выдуманного архива, portable export/import. |
| 90,92 | Настоящий Pages subpath (JS/CSS/WebGL/reload без root assets); настоящий Web Locks reset/reimport stale tabs и передача владения. |

Следующий малый `save-ownership` использует тот же approved artifact,
проверенный pin/manifest/raw/current production loadSave, один подлинный
portable25+3, три настоящие вкладки A/B/C secure localhost без WebGL
(как прежний panel-only финал). A импортирует через UI, B не может
писать, C читается с 4520 XP/25 архивом/3 отчётами; A reset до 0 и
повторный импорт, оба раза сырые слоты не меняются от действия B.
C reload подтверждает значения; A закрывается, реальный
`navigator.locks.query()` доказывает освобождение lock, B нажимает
«Активировать вкладку» и становится owner с теми же байтами.
Shared localhost proxy вынесен из `save-compat`, не новая реализация
замка. Нет DEBUG, искусственных XP/истории и удаления old markers.

Фактический W55 full [job162705950765](https://github.com/onoqaz/firstVariant/actions/runs/52583413020/job/162705950765):
marker90 35,651 с, marker91 (вместе с secure setup) 46,427 с,
marker92 после уже открытых вкладок 3,127 с. Новая независимая
ownership проверка с собственным setup предположительно 10–30 с,
не экономия CPU; полезна тем, что критичный ownership proof не зависит
от длинной кампании, оборванной поздним таймаутом. Реальную длительность
записать только после обычного интегрированного CI. Новая проверка
не позволяет удалить full до совокупной проверенной parity.


**W57 actual released.** Final exact `d6b4fc6d` [draft52603185201](https://github.com/onoqaz/firstVariant/actions/runs/52603185201) wall6:23 and all25/13 +10 systems/normal/course green. The earlier W56 trusted52592976086 was canceled by the 50-minute job cap after88 marks, no qualifying artifact; not separately promoted/retried. W57 descendant raised only the Docker job cap to65m (no test or proof thresholds changed) and fixed actual smoke record button pointer interception. [Trusted Docker52604458465](https://github.com/onoqaz/firstVariant/actions/runs/52604458465)/course52604458664 SUCCESS, full92/errors=[]/passed=true, browser28:27/job31:06, capture OFF valid pin. Genuine historical career-purchase18179357798 and career-compatibility18180458356 (actual normal19→20 and K01–05), mobile18180786487/save-compat18180136453, real downloadable action log + 3D smoke evidence actual green (mixture18180081822). [Pages52611806829](https://github.com/onoqaz/firstVariant/actions/runs/52611806829) deploy162803909590 exact verified20:55:28.598Z. This establishes additional parity for specific historic workflows, not whole-suite replacement. Independent save-ownership is next; source valid pin and localhost helper change explicitly reselect affected partitions, all original checks and trusted fallback remain.

### W59: остаток save parity — backup и восстановление старого прогресса

W58 isolated save-ownership actual зелёный 6 с, artifact18184635445:
три настоящие вкладки, reset/reimport, stale write и передача
реального Web Lock; marker92 уже имеет независимую проверку.
W59 exact live `cbc0be56`, [trusted Docker52620476894](https://github.com/onoqaz/firstVariant/actions/runs/52620476894)
job162833418568: full92 зелёный, Typecheck+browser 1708 с / 28m28.
По исходному логу marker20 (4 заказа, закрытие/повторное открытие,
повреждённая primary, восстановление backup) 6,285 с; marker81
(явное восстановление 400 XP, portable export/import/reopen без
выдуманного архива) 16,865 с. Всего 23,150 с внутри монолита.

Следующий независимый `save-recovery` — два настоящих browser теста,
same verified historical pin/stage/current loadSave:

- Реальный `career-04` через normal file import, закрыть и снова
  открыть вкладку: 400 XP, четыре исходных отчёта и точные dual slots.
  В изолированном QA (не данные игрока) испортить **только primary**,
  reload должен показать восстановление из backup, её сырые байты
  не меняются. Действие игрока «Следующий заказ» штатно восстанавливает
  обе валидные копии с теми же четырьмя отчётами, XP/cash, новым
  canonical order.0005; ещё reload проверяет результат.
- Новая пустая normal карьера, штатная кнопка и подтверждение
  восстановления 4 вводных: 400 XP / 6000 ₽, completed четырёх
  карточек, `history:[]`, правильный следующий клиент/автомобиль.
  Кнопка одноразовая. Настоящий downloaded JSON от кнопки экспорта
  сверяется со слотами и импортируется тем же файлом после закрытия/
  повторного открытия; история остаётся пустой, ревизия действительно
  увеличивается, второй награды нет. В отличие от старого сценария,
  файл берётся из реального download, а не из переименованной строки
  localStorage.

Две исходные проверки marker20/81 не удаляются. Профиль с подлинным
backup не смешивается с отдельной предусмотренной пользователем
компенсацией потерянного прогресса. Новые tests не утверждают
сохранение чужих данных или существование измерений до компенсации.
Ориентир 15–35 с отдельного browser-проекта — оценка, не измеренный
speedup; фактические доказательства ждут следующего обычного
интегрированного CI. При отсутствии проверенного source project
не квалифицируется, прежний full fallback сохраняется.


**W58/W59 actual releases.** W58 exact `8d79194f` draft52612427005 wall5:31, real secure save-ownership1/1 in6.0s, artifact18183797295; trusted [Docker52613616713](https://github.com/onoqaz/firstVariant/actions/runs/52613616713)/course52613616705 green, full92/errors=[]/passed=true, browser28:11/job30:46; owner artifact18184635445; Humanizer actual reader preserves C02 structure/safety. Pages52620075480 exact21:44:02.098Z. W59 exact `cbc0be56` draft52614940777 wall5:53; signed DC clamp ZERO/refusal/direction and real desktop/mobile schematic verified, old historic save decoder/ownership actual green. Trusted [Docker52620476894](https://github.com/onoqaz/firstVariant/actions/runs/52620476894)/course52620476912 green, full92/errors=[]/passed=true, browser28:28/job30:07; Pages52625860829 exact22:18:58.865Z. Both capture OFF existing valid pin. Owner partition now actual parity for the specific Web Locks reset/reimport/transfer path, still not a whole-suite substitute. Next `save-recovery` is explicitly selected by the same canonical PROBE_PROJECTS when its QA/provenance inputs change.

### W60: normal practice — сохранения и настоящий replay

W60 draft `8306b300` [52627013243](https://github.com/onoqaz/firstVariant/actions/runs/52627013243)
[job162855726185](https://github.com/onoqaz/firstVariant/actions/runs/52627013243/job/162855726185)
фактически прошёл два save-recovery теста за 17,3 с, artifact18188889934.
Это отдельная actual parity для marker20/81; trusted exact
52628531794 ещё выполняется, отдельный релиз не утверждаем.

Следующий малый `career-practice` переносит marker55 и ограниченную
часть56. На подтверждённом W59 full52620476894 фактический marker55
занял 13,416 с после предыдущего маркера. Same verified source
`career-04`, normal file import и reload, настоящий выбор уже закрытого
`order.0001` в КПК. Повторение проходит с нуля: реальные щупы
3,20 В, доказанная масса, осмотр/очистка контакта, запрещённая
преждевременная выдача, отдельный контроль 12,40 В. Это практика
игрока, не DEBUG и не искусственное завершение.

Сравниваются **байты обеих** normal campaign slots до/после и на
каждом ключевом этапе, не только XP: 400 XP, деньги, все четыре
исторических отчёта и текущий order.0004 остаются неизменны. После
выхода из практики и reload исходные состояние/архив возвращаются.
Смежная проверка одной реальной карточки без «учебн» и отдельного
«УЧЕБНЫЙ СТЕНД» сохраняет контекст marker56, но не заменяет проверку
копирайта всех25 семейных карточек. Независимый browser ориентир
12–30 секунд (оценка; новых реальных замеров ещё нет). Старый
монолит и release fallback не изменены; Pages subpath, системный
инструментальный/мировой путь и остальные лаборатории ещё уникальны.


### Next parity: Pages project-prefix and controlled release tiers (design, not active policy)

W60 exact trusted52628531794 actual full92/errors=[]/passed=true, browser52:21/job54:14; draft52627013243 wall7:17. Pages52637772021 exact23:34:42.254Z, valid original pin capture OFF. Inter-marker intervals from actual full, **not isolated test timings**: 1–20 9:37, 21–54 24:09 (mainly direct25 case evidence repeated within normal progression), 55–65 5:10, 66–78 5:20, 79–92 7:39; first→last marker51:55. Largest remaining unique gaps #11 shop→cafe149.16s, #42 current X2 mid-repair84.07s, #18 current wire reload62.20s, #90 project-prefix62.30s, #62 PWM57.87s. Existing historical practice, recovery, owner, buyer/compat, mobile and portable checks have specific actual parity, not complete normal progression.

**Independent Pages subpath candidate.** `qa/system/pages-subpath.spec.mjs` serves the exact normal Compose web build through the existing secure-localhost proxy with a strict `/firstVariant/` prefix; root-negative 404, actual JS/CSS resources only under project path, WebGL ready, normal first order, both real saved slots identical on reload, no browser/resource errors, visual+resource report. No extra image/build, fake save, protected fixture, or actual request to deployed public site. Existing marker90 retained, actual parity pending integrated CI; 62.30s is old inter-marker interval, not a promised saving. Shared proxy defaults remain unchanged; independent secure ownership/save checks reselect if this helper changes. This does not replace actual deployment's own exact SHA/HTTPS receipt.

**Remaining release-proof milestones.**

1. Finish and actually qualify normal shared-risk partitions: physical economy/lamp/cafe/NPC identity (#5–6,11–13,80), current mid-repair writes+reload wire/X2 (#18,42), remaining narrow real bench/lab/tuning/diagram workflows (#57–65,73), normal practice/recovery/ownership and new Pages prefix. Keep all original 92 until an explicit coverage audit confirms each unique assertion or intentional periodic-only scope. Existing direct25 family tests cover diagnostic proofs, not XP/history across 25 successive normal jobs; do not call them equivalent. Preserve actual representative normal order+reward/archive, 6-order story and career-threshold cases; retain the longitudinal 25-job full as scheduled and on actual shared lifecycle/save/reward/evidence changes at minimum.
2. Before any new release tier: explicit immutable system receipt contract (same repo, expected workflow/jobs/attempt/SHA/artifact digest and actual Playwright JSON selected project+test count, original trusted source pin/current model where historical, no assumed skipped proof). Existing family proof stays unchanged. New build exact SHA + fresh normal smoke; system receipts selected and verified using actual inputs and conservative common-scope invalidation, no manual dependency map. Changed or missing/expired/untrusted proof falls back to actual applicable test/full; no synthetic proof and no direct deployment from draft. Pages independently verifies exact selected playable artifact and current main.
3. First narrow candidate tier after actual coverage, not yet enabled: CSS-only/strict known nonsemantic presentation/decoration changes can use fresh actual build + full independent family matrix + all applicable system/normal checks, only if domain/schema/evidence/physics/fixtures/runner/unknown inputs unchanged. Do not allow arbitrary TSX or scene interaction changes by extension alone. Course-main-text-only candidates may later use exact course integrity and real course reader, fresh normal gameplay smoke, and previous genuine game-behavior proof **only** after a verified invariant that generated game registry IDs/status/mapping and all game executable/safety inputs are unchanged except source revision metadata; changes to question/evidence/game-linked structure invalidate conservatively. No silent bypass of current shared-course full rule.
4. After actual baseline+negative provenance tests, deliberate release tier for broader independent coverage can be reviewed against remaining full assertions. Shared reducer/save/import/proof/reward/unknown changes still trigger full until specific parity demonstrates otherwise. Keep periodic current full and one normal campaign longitudinal path; if any parity gap is found, restore applicable full automatically. Measure actual wall/runner timings after implementation, not inferred savings. New paths/logic default conservative. No policy change in this detached packet, no additional standalone full solely for docs.

### W61: закрытый drawer, нормальная экономика и физические NPC

W61 exact draft `0426f1f6` [52634247259](https://github.com/onoqaz/firstVariant/actions/runs/52634247259)
job162880074891: actual career-practice1/1 за 26,6 с; trusted
52638157962 ещё идёт, отдельный release не утверждаем.

Длительность уникальных прежних проверок по UTC-маркерам W60:

| Маркеры | Фактический интервал |
|---|---:|
| 11: магазин→кафе и физическая Лена | 149,161 с |
| 12: reload и купленная контролька | 7,787 с |
| 13: отдельная нагрузка контрольки | 7,917 с |
| 80: двор, Дима, клиент и UID | 41,635 с |
| 61: самостоятельная задача Лены | 29,165 с |

Всего 235,665 с разделённых участков старого монолита (из них
206,500 с физический путь/контролька). Новый `world-economy`
кандидат один свежий normal browser, без исторической fixture:
career04 уже имеет контрольку, поэтому eё импорт не доказывает
покупку. Реальный путь от остановки до мастера без shortcut,
реальный Дима/Валентина и активный order.0001, затем обычный
первый заказ даёт 100 XP/1500 ₽. Закрытый drawer, native
pointer/keyboard и уже проверенный observed-pose spatial helper
ведут по двору/улице в магазин к Сергею; покупка ровно 450 ₽,
повторный контроль disabled, cash1050, inventory/отчёт сохранены.
Реальный непрерывный проход в кафе, Лена и clearance ≥0,64 м,
предложение её задачи сохраняется через reload.

Далее настоящий order.0002, независимая лампа в двух условиях
с подтверждённым флагом основной нагрузки; без voltage proof
диагноз отвергается, журнал не подменяется. Уже обнаруженная
задача Лены доступна из КПК: ручные щупы в 5 В модели, неверное
обоснование/неполный контроль отвергаются, реальные до/после
наблюдения, ровно +80 XP/+500 ₽ один раз, reopen/reload без
нового XP. Остаются одна исходная main history и активный
order.0002, купленный прибор и закрытая side задача. Это
перенос marker11–13,61,80 и необходимого normal budget path,
не замена независимому world arrival/home/map или всех25.

Независимый browser ориентир 2–4 минуты (оценка, не измеренный
speedup), bounded 360 с. Проверить в обычном integrated CI;
старые marks и full release policy не тронуты. После этой
parity очередные уникальные блоки: реальное 3D подключение лампы
и ремонтная точка/keyboard Q (5–6), newly-written mid-repair
reload wire/X2 (18/42), отдельные приборы/стенды/тюнинг и
PWM/reverse/школы схем (57–65,73), Pages project subpath (90).
Полная новая normal 25-order progression и системная проверка
customer wording остаются отдельным обязательством, не DEBUG
или исторической подстановкой.


### Следующий пакет: новый промежуточный save ремонта жгута и X2

На базе замороженного W62 `569fd9264ca0bed9cd63791d6a75c5d531979530` расширяются ровно два имеющихся сценария `qa/system/mobile-restore.spec.mjs`, без нового проекта, копий сохранений, DEBUG или изменения release policy. Уже проверенный исторический источник даёт **начальное** состояние: жгут до вырезания, X2 с извлечённым контактом и подобранной деталью. Реальный игрок делает новое действие (вырезает участок и зачищает левый стык; зачищает и обжимает X2), обе текущие normal-ячейки должны совпасть и содержать изменённую структуру ремонта при неизменных XP/деньгах/архивах. Вкладка действительно закрывается, новая в том же профиле получает normal writer, восстанавливает весь текущий GameState (кроме монотонной служебной ревизии), UID, фазу и конкретный результат операции. Дальше игрок физически завершает стыки/термоусадку/осмотр или X2/фиксатор/четыре измерения, проходит запрет питания разъединённой цепи и фактический повторный контроль с выдачей. +100 XP/+1500 только после выдачи, прежний архив идентичен, новая запись содержит данные ремонта. Другие четыре mobile-restore сценария и все 92 маркера полного E2E остаются.

Измерено на W60 trusted run 52628531794, job 162860705544: #18 62.203 с, #19 5.029 с; #42 84.066 с, #43 32.173 с (#44 одновременно) = 183.471 с последовательного полного блока, включая диагностику и операции до checkpoint. Оценка двух расширенных независимых сценариев 60–120 с суммарно, **не фактический замер**; часть диагностики уже имеет независимое family-доказательство. Источник, digest/pin, production loadSave и fail-closed неизменны. До прохождения exact Docker browser proof разделённую проверку не считаем пройденной и не заменяем ею полный E2E.


### W64 next remaining bench/course-lab parity (candidate)

W61 exact `0426f1f6` trusted52638157962/course52638157772 actual full92 errors=[] passed=true, browser52:01/job55:01; H02 course reader green, actual normal career-practice26.6s. Pages52646610288 exact30.12 00:33:23.974Z. W62 exact `569fd926` trusted52646969499/course52646969498 full92/errors=[]/passed=true, browser28:37/job30:29, Pages52651774468 exact01:08:09.732Z. Independent actual draft world-economy4.8m (235.665s old marker intervals, not comparable isolated) and Pages prefix11.7s; trusted artifacts18197707173/18197047825. W63 final `89ee7539` draft52651414126 wall6:24 all applicable green, six historical mobile restores1.1m including actual newly written wire/X2 intermediate saves, real close/reopen and one completion reward; artifact18199513453. W63 trusted/public still pending at this source note. All old full assertions retained.

Remaining lab parity from exact W60 full run52628531794 **inter-marker intervals, not isolated times**: #57 voltage/real SVG19.19s + #58 protection28.54s + #59 five specialist credentials52.36s =100.09s; #62 PWM57.87s + #63 reverse45.87s + #64 map/divider/Pull-Up6.71s + #65 three schematic schools21.25s =131.70s. Existing course-labs previously checked only divider/lazy badge; current tuning project only graph drag/one result/restore. No duplicate real tests for previously fully covered scenarios.

Extend existing `course-labs` project with actual manual source-vs-divider distinction, Pull-Up all3, PWM all4 and wrong equivalence, reverse all4 signed states and wrong isolation conclusion, 4 earned badges across actual lazy reload, 3 schematic schools wrong branch. One new `bench-tools` project covers real SVG voltage/signed polarity/one-vs-pair clamp, protection isolate/resistance/wrong source or paired clamp proof, F2 fixed/verified, and actual five specialist independent lab credentials including refused unsafe calibration and accepted bounded model, real keyboard variation, earned specialization persistence without XP. Shared `labActions` uses actual meter controls and the same real tuning badge-admission sequence for the bench and normal career (necessary independent preconditions, not duplicated source); no fixtures/hidden state. Existing graph drag coverage remains in tuning. Two projects run in parallel in the matrix; estimate 2–4m each pending real CI, not a promised saving or retirement. Existing full remains until actual parity; normal tuning contracts and longitudinal progression still separate work. No policy change, no separate full just for this candidate.


### Следующий пакет: независимый normal career-tuning

На точном W63 `89ee7539bce4ad08c2f593310990e73a1603c1fd` подготовлен `qa/system/career-tuning.spec.mjs`, для отдельной реальной проверки #60 и части #59. Использует только проверенный исторический `career-25` (25 настоящих архивов, 2500 XP, до специализированных лабораторий) через существующий pin/loader/импорт; без DEBUG, записи прогресса напрямую или копий save в Git. Реальный допуск требует ≥900 XP **и** зачёт «Чип-тюнинг»: при 2500 XP без зачёта ветка закрыта; зачёт выполняется на вымышленных относительных шкалах, с эталоном, тремя испытаниями, отрицательным результатом рискованного кандидата и корректным возвратом/контролем. Зачёт переживает reload. В K-01 обычный игрок согласует цель, исходное состояние, три эталона, три испытания; отвергаются отсутствие испытаний, безопасный но неподходящий кандидат и устаревшие испытания после изменения. Корректный результат/архив +200 XP/2500 игровых рублей один раз. В K-02 до проверки нет возможности направления, после подтверждённого первичного дефекта нет редактирования карты, честное направление на диагностику сохраняет штатный вид и даёт +120 XP/1200 один раз. Оба отчёта и исходный 25-архив сохраняются в исходном normal профиле и после reload, повторный платёж недоступен. Это не проверка реальных прошивок; все параметры условные игровые. Графический drag/reset отдельно уже доказан `tuning`, остальные четыре инструмента #59 не считаются покрытыми этим сценарием.

В W60 trusted run 52628531794/job162860705544 #60 занял 22.871 с, #59 целиком (пять разных приборов, из них калибровка лишь часть) 52.362 с. Не приписываем все 52.362 с только тюнингу. Оценка независимого теста 25–65 с, не замер. Для planner требуется только добавить `career-tuning` к уже проверяемым fixture-projects; до фактического exact Docker proof не объявлять зелёным. Полный 92-marker E2E и release policy не изменяются.


### W64 draft: фактическая независимая проверка, не замена кампании

Точный SHA `99747a5d91bacc03398cd21d1903ef1b5fc87528`: Docker draft [52653935467](https://github.com/onoqaz/firstVariant/actions/runs/52653935467) и курс [52653935306](https://github.com/onoqaz/firstVariant/actions/runs/52653935306) оба green, wall 7:53. Аналоговый сигнал A и вход ЭБУ раздельно, реальные щупы. course-labs 1 фактический сценарий 1.3m, bench-tools 2/2 1.1m, career-tuning настоящий исторический импорт и два заказа; доказательства относятся к exact draft, не к релизу. Полный обычный 25-заказный путь пока не объявляется эквивалентным прямым семействам.

### Следующий узкий release-tier: QA-equivalent (кандидат, ещё не квалифицирован)

Цель: не повторять длинный 92-marker обычный E2E на коммите, меняющем только независимый QA scenario, когда физически тот же runtime уже прошёл настоящий full. Не распространять это на курс, оформление, модель, сохранение или новый игровой инструмент. 
- Точный Git ancestor + регулярные blob/tree rows **всех** путей; допускаются лишь добавление/правка настоящего `qa/system/<name>.spec.mjs`, канонического family entrypoint без ссылок из других QA модулей и известных проектных MD/event. Удаление/rename/mode, общий helper, e2e, новый unknown path, shared/course, frontend/runtime/lock/Compose/CI — отказ, normal full. Отдельный reviewed anchor W64 фиксирует реальный `node e2e.mjs` и весь non-entrypoint QA (включая Docker/Compose, lock, registry). Проверены импорты fitmentFlow/shortFlow/mobileArrivalFlow/campaignFixtures, course-registry и literal Vite SSR; нет discovery независимых spec в этом full. Изменение этих входов требует нового явного audit anchor даже после fresh full. Это не ручной dependency graph.
- Текущий trusted push строит exact SHA заново, снимает настоящий runner/Chromium/SwiftShader и hashes всех static files. Только полное равенство фактического output и semantic environment с исходным **действительно full** indexed artifact, точной веткой/repo/workflow/run/attempt/digest/expiry/success. Reused proof может указать только на первичный full, не на цепочку. Main exact SHA transfer сохраняет существующую проверку; Pages повторно сверяет Git/manifest/original и фактический post-gate.
- Текущий typecheck и real normal smoke обязательны. Все изменённые семейства выполняются фактически, не family cache; все изменённые системы имеют отдельный маленький standard JSON receipt только для выбранных проектов. Проверка job/step/attempt/ZIP/digest, actual passes, отсутствие skipped/flaky/retry/errors, канонические UID для family; для historical дополнительно действующий verified fixture pin и фактическая стадия загрузки. Workflow не является зелёным доказательством до отдельного post-matrix gate. Отсутствие/просрочка источника и unknown diff дают full; отсутствие фактически обязательного результата не даёт публикацию. Обычный независимый матричный контроль пока сохраняется, это не обещание сократить все system jobs.
- `workflow_dispatch` по-прежнему настоящий full. Первый коммит самого policy меняет защищённый CI-код и потому должен пройти полный точный обычный workflow. Реальную экономию засчитывать только после одного следующего естественного QA-only изменения с подтверждённым `qa-equivalent` mode, exact Pages и фактическим временем. Никакого искусственного запуска исключительно ради цифры.
- Изолированные небольшие policy-проверки: eligible add/modify spec, unknown/core/shared/lock/workflow/course/deletion/mode/anchor mismatch, wrong project/retry/skipped/flaky. Это контроль безопасности маршрутизации, не возврат обязательного game unit suite. Оригинальные 92 проверки не удалены; normal 25 progression не считается доказанным независимыми debug-заказами.


### Независимая 3D-проверка фары и фактического инструмента (следующий QA-only пакет)

На базе отдельного policy-кандидата `40fc6c376ae5007268ebe84787cea4f8174ec9a0` подготовлено изменение **только** существующего `qa/family/ground.spec.mjs` (и этой записи). Не добавляем тестовый сценарий и не меняем production/helper/config. Ранее тот же L1-001 доказывал схему, неверный вывод, unloaded/loaded F1, независимые доказательства и ремонт через панель. Вместо дополнительного панельного замера массы выполняется реальное Q, проверка снятых щупов, native pointer drag/raycast на физическую клемму фары, второй щуп на АКБ− через текущую панель, закрытый КПК/панель, показание 3.20 В на экранном приборе и фактическое R с увеличением журнала на 1. Доступ к согласованной операции после безопасного отключения через *физическую* цель ремонта с отдельной видимой репликой, затем прежние отрицательные проверки выбора инструмента/метода, осмотр/очистка и нагруженный retest 12.40 В. Испытание нормального сохранения остаётся отдельно в smoke/world/story и других real normal системах; независимый family здесь использует только пустое DEBUG начальное состояние, не подставляет доказательства/XP и проверяет отсутствие normal slots. Гарантия последовательного fresh-normal 25-архивного прохождения остаётся в периодическом полном E2E.

W60 trusted run 52628531794/job162860705544 измерил #5 38.809 с, #6 26.215 с, #7 15.439 с (суммарно 80.463 с включают соседние действия). Новый cost — оценивается в дополнительные 5–20 с к одному существующему family, не замер; цель не повторять полный цикл. Не активировать новую release policy и не заявлять parity до actual exact scoped browser evidence. Полный старый E2E не изменяется.

**W65 первая обязательная квалификация policy:** точный `c706d976644efbd30829215986b04a7a58e2c7a9`, trusted [52664803773](https://github.com/onoqaz/firstVariant/actions/runs/52664803773) full 92 markers, errors=[], passed=true, browser40:59/job44:15, 23 routing checks 0.099s, capture=0; course52664803771 success. Actual Pages52671085682 HTTPS exact 30.12.2026 03:28:44Z. Реальная мобильная и 3D проверка сохранения первого вывода кабельного трекера была green. Это первый настоящий full baseline нового policy, **не** измеренный QA-equivalent hit. Следующий ground-only QA коммит должен получить конкретный фактический проект и smoke, gate и Pages, иначе full/непубликация.

**W66 actual первая QA-only экономия:** `23c48296ceaae31003a9817be24b5c588ffcf96a`, trusted [52672622792](https://github.com/onoqaz/firstVariant/actions/runs/52672622792), course52672622795 success. Exact 18 fresh static files == original W65 real full52664803773; protected tree и semantic runner равны, changed только ground.spec+MD. Реальные 2 normal smoke 58.6s, ground actual1/55.3s (job163007427641, artifact18208059639, reuse skipped), post-gate163009693783 success17s, full step skipped. Docker2:32 vs W65 44:15 (17.47×), workflow wall5:48 vs44:19 (7.64×), это ускорение для **неизменного runtime**, не для новых игровых функций. Pages52673644612 повторно подтвердил qa-equivalent и original full52664803773; deploy163010866535 exact HTTPS 30.12.2026 03:47:22Z. Обычные parallel system/family матрицы всё ещё идут; normal 25 campaign не заменена.

**W67 новый reviewed runner anchor:** точный `7174aebaa7a80cc208a940dc4480718147e46b8a`; проверен diff full e2e (inline физический ground target/modal close), spatial (два UI helper), smoke (импорт spatial и тот же реальный контакт), других non-entrypoint QA/Compose/lock/shared registry нет. Никакого discovery независимых spec не добавлено. В объединённом пакете также actual ground variant, story, career-practice/world-economy используют тот же физический модальный контакт; последние два меняют только свои spec, сохранены XP/history/cash/байтовые проверки. Protected runtime/CI/course изменения **требуют fresh full**, новый anchor не разрешает reuse старой кампании. Anchor выбирается только после проверки равенства всех runner_rows финальному exact этому reviewed ancestor (сама policy не входит в runner_rows, но защищена целым tree). При любом следующем неизвестном runner/helper изменении equivalence снова fail-closed до явного review.

**W68 reviewed runner delta** (candidate, no CI claim): exact `6dd21657d1b7ca6308458595bd911fabcc7e4331`, e2e imports existing spatial helper `openNtcInspection/closeNtcInspection` and routes actual ECT popup PC/touch/reload; spatial adds ordinary observed camera/crosshair/tap helper, no spec import/discovery, no fixture state mutation. Other non-entrypoint QA/Compose/lock/registry unchanged. Final merged runner rows must exactly equal this reviewed ancestor before updating anchor. Runtime/user-response changes still require actual fresh full. The local optional action-log report utility processes each provided local log independently; no raw user log is tracked, no automatic upload or new mandatory test suite. Contact observed/checked state and NTC contextual workflow are product scope, not proof reuse.

**W68 measured isolated correction:** exact `809199977b01d704b7d0e1cd7bb8782a6b395ebc` draft52679668152/course52679668199 both green. NTC actual2/2 6.1m job163030560355: A powered42s/resistance65s/four missing102s/repair110.5s/retest174.5s; B powered55.6s/resistance84.5s/repair90.1s/retest171.2s. Previous real full B pass and later total180s timeout (without specific locator failure) justify only NTC per-scenario total240s; no per-action timeouts or evidence changed, phase logs retained. This is runner variance, not a product speed improvement. W67 actual full92 browser26:01, job28:36, Pages52679162007 exact HTTPS 30.12.2026 04:29:27Z.

**W69 reviewed runner anchor** exact detached `745f973004ba117412c3eda20877609c011b6c7d` (combined user history, before anchor-only child). Compared 30 non-entrypoint runner rows against W68 reviewed6dd: exactly two changed, `smoke.spec.mjs` (focused schematic hides irrelevant phase/footer; same existing actual smoke) and `course-reading.mjs` (explicit pinned SwiftShader + same real course browser with M52 click activation, iframe/WebGL/canvas, public virtual telemetry/layer/preset/retained LTFT and incompatible archive condition, actual SVG fallback, visible screenshots, CSP/three MIT marker; no new independent spec discovery or runtime proof injection). Other runner rows incl e2e/shared helpers/Compose/locks/registry unchanged. One actual ordinary draft, this source review is not test result. New runtime/course/runner require true full; no claim of QA-equivalent for W69. Project skill and daily audit remain docs/tools, user M52 author history preserved; raw playtest log not committed.

W69 draft52681202199 course browser не дошёл до 3D: actual M52 chapter2 selector timed out (предшествующие chapter IDs отсутствовали в test-only unlocked reader). Узкая корректировка runner anchor `5bb7a4768942045fe59f0abfe9912b92daa52bea`: actual M52 generated preceding IDs, exact visible chapter label and enabled button, actual iframe/model checks unchanged, полезные ошибки выводятся только при failure. Без изменения user HTML/геометрии/ценностей/прогресса. Reviewed non-entrypoint delta только course-reading.mjs; final anchor child должен иметь те же runner rows. Не считать модель проверенной пока actual browser green.

W69 corrective draft52682518047 exposed actual pre-existing course crash, not chapter selector: pageerror `Cannot read properties of undefined (reading 'toLocaleString')`, empty reader. Source audit: 12 work-order archives (23,24,43–52) omit rewardRub; both course list and reader had unconditional formatting. Fix actual data contract to optional reward, one shared truthful formatter preserving explicitly valid sums (including zero), absent → «Разбор без начисления», no invented rewards/XP and no source geometry changes. Existing actual course browser visits all four level lists, compares absent counts from generated data, representative explicit amounts and actual M52 reader/iframe. New reviewed anchor exact `ec10bc4746741986bfe0959428e3b5c9a3346ca2`: only course-reading non-entrypoint delta, no independent discovery, final identical runner rows. Actual result pending.

W69 actual draft52683694487 подтвердил 12 архивных work orders без вознаграждения в четырёх уровнях, реальные суммы сохранены, M52 reader/iframe/WebGL context/CSP/Three MIT and normal status/pressure reached. QA then incorrectly clicked Tune already open by Interactive, hid layer range; correction checks actual aria-pressed before opening, no asset/product change or skipped layer/archive/fallback controls. Reviewed anchor `edd4bbc1cdeb1efc5bd66272f1438be5fcbb30c6` only course-reading delta; actual final runner rows unchanged from it. Final visual pass pending.

W69 draft52684689416 actual M52 reached layer1→4, gas/leak pressure/status, petrol archive−20%/0.00 and explicitly incomparable adjusted temperature. Same already-selected preset deliberately retains adjustment, so QA restores real condition via native temperature range End→ArrowLeft, exact 85 and unchanged LTFT; no product/asset change. Reviewed anchor `ef42e4475ec296b0ba34917ef4c58cf1d84664b6` only course-reading actual control change. W68 actual full92 browser28:39/job30:26, Pages52685077738 exact HTTPS 30.12.2026 05:15:15Z. Final M52 course browser still required.


## 30.12.2026 — новое поручение владельца: не более 30 реальных сценариев

W69 `f49c8f648f21720ce9200ebba2d5d2ce5edbe558` обычный старый draft (запущен до нового правила, не выпускался): Docker52685628886 и course52685628834 actual success. Course browser job163049927514: 12 архивных заказов без суммы видимы на четырёх уровнях, заданные суммы сохранены; M52 real click→WebGL→layers 1→4, virtual gas/leak/petrol status, LTFT −20 сохранён, несопоставимые условия обозначены, SVG fallback, CSP и MIT marker, actual visual artifact18214720326. Не запускать прежний 92-marker маршрут на новом кандидате.

**Новый режим `budgeted` (кандидат, не full):** конфигурация `ci/browser-budget.json`, выбранные реальные UID/алиасы и веса в exact manifest. W69 план 28/30: 13 представителей семейств (ground .0001, light .0003, wire .0004, starter .0005, charge .0016, relay .0008, body .0018, sensor .0021, mixture .0010, sleep .0015, signal .0013, NTC .0022, timing .0024), normal smoke desktop/mobile 2, save-compat1, save-ownership1, save-recovery2, Pages-prefix1, normal story SIX действительно выполненных заказов=6 (не выдаём их за один), M52 list и reader/model=2. Итого 21 реальный Playwright test, 2 course-browser эпизода, с учётом 6 заказов story — 28 самостоятельных сценариев. Остальные 12 вариантов кампании и специализированные system не заявлены как новая текущая проверка; прежние результаты исторические.
- До браузера точный `--list --grep` проверяет реальные identities/count; family alias имеет границы токена и actual report обязателен с тем же UID. Нет retry/flaky/skipped. Story annotation только после фактического six-order archive. M52 scope не запускает прежние reference/quiz/прочие browser сценарии.
- Fresh Docker runtime build и настоящий браузер; одна intrinsic game build проверяет TypeScript/catalog/sync, самостоятельный повтор typecheck исключён. Course CI только действительная Docker Compose сборка (однократный внутренний install/sync/tsc+Vite), без обязательных lint, отдельного typecheck, course-integrity, wiper, SVG-validation; скрипты остаются для ручной диагностики. Общий браузер проверяет выбранные реальные course screens, не утверждает всё остальное.
- Точный manifest содержит план/вес и input fingerprint, post-budget gate повторно проверяет текущие actual artifact/run/attempt/digest/steps и все выбранные identities; нет пропусков/неизвестных результатов или веса >30. Pages re-verifies. Публичный marker `budgeted` с фактическим browser count, `original_full_run:null`; этот результат никогда не является full или complete-family index. Exact prior qualified artifact можно проверить и не запускать браузер повторно. Cross-SHA complete/full-derived routes остаются исторически проверяемыми, но не выполняют новый 92-marker маршрут и не скрывают более слабую приёмку.
- Изменённые отдельные варианты выбираются по фактическому изменению в следующем явном плане; превышение hard cap — разделить независимые пакеты или отложить непроверенную область, не имитировать green. Независимые настоящие proof по стабильным exact inputs сохранять и переиспользовать только при доказанной эквивалентности их выбранной области; первичный budgeted baseline не выдаёт новые полные семейные receipts. Источник historical pin для выбранных save jobs действителен и фактически staged либо квалификация прекращается, не заменяется старым full.
- Опосредованный флаг — фактически построенный/открытый экран без ошибок, реальная работа инструмента, запись/контроль/reload на выбранном пути; не гарантия непосещённых экранов. Проектные правила в AGENTS.md и навыках, старые срезы 92 остаются историей.

Оставшийся измеримый долг: отдельные изолированные matrix runners пока каждый строят одинаковый web image; не утверждаем одну глобальную сборку. Следующий небольшой шаг после M52 — один exact static build с манифестом/хешами, безопасное использование того же Docker web output в независимых job, измерить фактическую экономию; внутри job повторного typecheck/sync нет.

### W69 опубликован; W70 — только затронутые сценарии

W69 `440924d7855dcee45be2fe97519a45f9216c15c2`: trusted Docker52689565322 / course52689565238, gate163064658697, actual 28/30, 21 Playwright cases, 2 course journeys and six normal story orders, wall 4:59. Pages52690360334 independently revalidated the exact budget artifact18214882786; actual HTTPS 30.12 05:55:56.515 UTC. После фактического timeout старого desktop >120s исключили дублированные stale/fresh WebGL tabs, в том же W69 бюджете их функцию уже проверил отдельный save-ownership. Новый desktop 38.853s, обе normal smoke 53.4s, при прежнем лимите120s. Сохранились реальная диагностика, ремонт, повторный контроль, выдача100XP, reload/archive, lazy course и экспорт журнала.

Новое поручение владельца 10:55: W70 проверяет 7 реальных путей (wire .0002/.0004, NTC .0022/.0023, ground .0001, normal desktop/mobile). H04/H05 — только действительная course Docker build; `course:none`, нет повторного M52. Нет обязательных специализированных save-compat, save-ownership и mobile-restore, ни complex dual-slot byte comparison в normal; остаётся текущий нормальный путь с доступным JSON, правильным XP после reload и реальным журналом. Исторические проверки/резервные файлы не удалены, их можно использовать при конкретной диагностике; это не доказательство текущих всех архивов или полной совместимости. W70 ожидает actual qualification, не выдаётся за full/all25.

### W70 actual release / W71 scope

W70 first trusted b480 exact all seven actual paths and course build green but budget gate163069523202 rejected a literal GitHub empty matrix (`system-qa (${{ matrix.item.name }})`, skipped, steps[], no runner). No publication from this red run. Precise correction 3d77 accepts only a literal unexecuted placeholder for a planned-empty group, rejects actual/unplanned/duplicate job and report. Trusted Docker52691893497 / course52691893519 / gate163073249633 actual 7/30, no course browser or story; wall6:50 (two real NTC variants sequential, runner variance). Main Pages52692950441 exact HTTPS 30.12.2026 06:15:20.388 UTC. No claim all25/full.

W71: пользователь одобрил облегчение текущей записи JSON. На обычном подтверждённом reducer output — один stringify и точное сравнение записанных строк; cold boot/import/malformed/foreign change восстанавливаются через прежний строгий decoder; старые файлы/резервный ключ не удаляем. Горячая запись не требует многократного полного decode одного и того же состояния. Actual normal browser budget2 (desktop finish/readable JSON/reload/archive and mobile), no standalone save stress. Любая новая проверка только по конкретной неисправности, не обязательный общий прогон.

Course CI exact reuse: фактический W69 main повторный job51s/build44s после trusted job61s/build56s на том же SHA. На main push допускается только оригинальная завершённая успешная фактическая Docker course build той же SHA в доверенной ветке/репозитории/workflow, точно до текущего main. Main подтверждает и публикует receipt current main run/attempt + original build run/attempt/job; при отсутствии точного источника реально собирает. Pages независимо перепроверяет current main receipt, upload/digest и исходную actual build; `course_ci_run` и `course_build_run` различены. Не рекурсивный reuse, не skip по имени ветки, не подмена новой сборки старым SHA. Фактическая экономия только после первого успешного proof; web artifact fanout — отдельно.
