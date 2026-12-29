# Профиль idle-цикла Workshop (предложение, без изменения runtime)

Основание — exact frozen `bd77e4bc9d52369bdf202d6719da6f2f2858c685`, Docker [52501560405](https://github.com/onoqaz/firstVariant/actions/runs/52501560405). Фактически проверен world artifact 18136642597, digest `313132ee31321a171e142dbff38539432a968e63b950de6e59ea4b9fcc20e0d4`; он содержит screenshot/report/result.json, но нет frame/RAF счётчиков. Нельзя выдать длительность E2E за скорость рендера.

## Наблюдение в исходнике

В `Workshop.tsx` при неизменных state/yaw/pitch и no forward/side каждая RAF callback, даже если `now-last<50`, всё равно запрашивает следующую. На условных 60 Hz это около 60 callback/s и до ~15–20 render/s, **расчёт, не измерение**. На фактическом CI/телефоне цифры неизвестны. Даже в неподвижном кадре текущий код меняет head.rotation.y всех NPC, а в радиусе 6 м постепенно поворачивает корпус. У автомобиля меняется y при работающем моторе/стартере; окно движется только при фактическом `bodyFixture(...).motion`. Поэтому «если игрок не нажал кнопку, остановить сцену» неприемлемо. Другие обязательные источники кадров: new stateRef (React props), pointer/mouse/touch/keyboard, touch-кнопки, pointer lock/blur, ResizeObserver, асинхронная загрузка GLB и visibility.

## Узкая процедура фактических измерений

Опциональный помощник `qa/system/idle-profile.mjs` только в существующем реальном world scenario; обычный CI не включает его и не добавляет самостоятельных тестов. Он перехватывает **в браузере теста**, без изменения приложения, RAF callbacks и WebGL clear именно canvas мастерской. Clear calls — proxy submit кадра, не GPU time; callback wall time — суммарное время исполнения всех document RAF callback, не GPU utilization. Состояние вкладки, фактический размер canvas и число доступных clear hooks записываются. Пустой clearHook означает неподдерживаемый профиль, не нулевой render. 1,5-сек наблюдения после готовности при начальном виде бокса, комнатном столе, остановке и мобильном начальном виде; дополнительно существующий короткий проход по СТО и задержка от настоящего drag mousemove до следующего clear. Результаты JSON прикрепляются к Playwright, timing assertions нет. Не добавлять искусственный sleep в обычный QA.

В текущем Docker Compose/CI, только при отдельном решении профилировать (не полный прогон):

```sh
cd android-vr
docker compose run --rm -e CONTACT_IDLE_PROFILE=1 qa sh -c 'cd /workspace/android-vr/qa && npx playwright test -c system.config.mjs --project=world'
```

Требуется уже запущенный web соответствующей точной сборки; сравнивать baseline/candidate в одинаковом runner/kernel, renderer backend, viewport и проекте. Тестовых результатов этой новой опции пока нет. Сначала фактический baseline; если выигрыша нет либо scene responsiveness ухудшается, **не менять runtime**.

## Минимальный следующий кандидат только после baseline

* Один scheduler requestFrame/dirty, без параллельных RAF. Tick на движении/камере, state update и активной анимации сохраняет текущий путь/частоту. Если нет движения, dirty и активной анимации, после последнего кадра не планирует следующий. Не использовать периодический опрос таймером.
* Консервативный animation gate: видимые NPC (camera-frustum по bounding sphere с запасом; occluded тоже считаются активными) и любые NPC в радиусе фактического поворота <6 м непрерывны; двигатель/стартер и bodyFixture.motion оставляют непрерывный режим независимо от frustum. При изменении взгляда сразу пересчитать видимость и абсолютную фазу head sine. Не оптимизировать ценой замерших людей/движущегося окна.
* Установить single wake ref из Workshop effect; вызвать из обработчиков реально принятых movement keys, touch pad press/release/cancel, dragging mouse/touch, pointerlockchange/blur, resize, отдельного эффекта смены state/presentation и on-settled GLB после изменения меша. Прежний pick, collision и библиотеки состояния не меняются. При resume после отменённого RAF сбросить timestamp, не сделать скачок позиции по накопленному dt. На последнем кадре перед idle опубликовать конечные position/yaw/pitch без старого acc=.3s, иначе существующий browser driver увидит устаревшие атрибуты.
* visibilitychange: при реально hidden очистить удерживаемые клавиши, отменить pending RAF, сохранять dirty; при visible восстановить один кадр. Не выдавать synthetic visibility за реальный background опыт.
* Сравнить profile A/B: idle truly static должен показать устойчивое сокращение callbacks и clear calls либо нулевой pending scheduling; real input→next clear не хуже исходника, движение/поворот/starter/window/NPC/GLB/resize/основные UI interactions сохраняются. Если значимое число кадров необходимо при видимых NPC, не обещать экономию на этой сцене. Потом обычная интегрированная browser qualification. Не менять пользовательское сохранение и не упрощать игровые механики ради FPS.

Это не реализованный scheduler. Профиль и описание оставлены отдельным обратимым QA-пакетом для решения после измерений; текущая frozen сборка не изменена.
