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
Новая квалификация release и первый reuse на main ещё должны пройти
фактическую проверку; не называем их уже измеренными.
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
открытая задача UX, не скрытый сбой. Отчёт хранится в smoke artifact.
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
3. При обычном push в `main` preflight использует только такой полный
   proof из доверенной исходной ветки, исключая сам текущий run. Если
   proof отсутствует, срок истёк, API/загрузка/контроль manifest сломались,
   выполняется **полная Docker QA** в main. Ручной `workflow_dispatch`
   в main всегда полный, это способ восстановить потерянный артефакт.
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
