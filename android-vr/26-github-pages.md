# Публикация Web-версии «Контакт» на GitHub Pages

Автор 28.12.2026 выбрал бесплатный GitHub Pages для публичной статической готовой игры, вместо Google Cloud/Firebase. Настройки репозитория → Pages → Source: GitHub Actions. Постоянный публичный адрес: https://onoqaz.github.io/firstVariant/. Первый деплой и R07 подтверждены.

## Как работает

- Сборка по-прежнему только Docker Compose, `.github/workflows/contact-ci.yml` проверяет игру и экспортирует именно собранный контейнер в `contact-playable`.
- `.github/workflows/contact-pages.yml` запускается после успешного Docker CI ветки main либо вручную на main. Проверяет текущий SHA main, успешный Docker QA и успешный CI курса того же SHA. Если main изменился, публикацию старой сборки пропускает; при красном курсе отказывает.
- Загружает только `contact-playable` по ID проверенного прогона (не QA-архив, не дерево репозитория), проверяет index/assets, записывает публичные SHA и номер прогона в `contact-build.json`. GitHub публикует статический артефакт официальным Pages action с правами только pages:write, id-token:write, проверяет HTTPS и точную версию. Не нужны Firebase, секреты или платный сервер.
- Vite использует относительную базу `./`, QA запускает настоящую сборку по `/firstVariant/` на строгом тестовом сервере (абсолютные `/assets/` отвергаются), проверяет JS/CSS, WebGL, принятие заказа и reload. Локальное использование `/` остаётся прежним.
- Если Pages ещё не включён или main движется, последний успешно опубликованный сайт остаётся доступным; повторить workflow вручную через вкладку Actions (понадобится неистёкший артефакт и зелёный exact main).

## Перенос сохранения

Сохранения привязаны к адресу браузера. При первом переходе с localhost на новый домен нажать «Скачать сохранение» на старом адресе, открыть постоянный сайт и «Загрузить сохранение». При следующих обновлениях домен не меняется, версия сейва и ключи сохраняются. На другом устройстве также нужен JSON; серверного аккаунта/синхронизации пока нет.

Публичная игра доступна по ссылке; сам репозиторий уже публичный. Не размещаются на Pages исходный курс целиком, логи/QA, личные данные или отдельные файлы, не нужные для Web-игры. Android VR и реальная аппаратная проверка впереди. [GitHub Docs — custom workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).


[первый деплой 52346779665](https://github.com/onoqaz/firstVariant/actions/runs/52346779665) подтвердил SHA `88542461`; [R07 Pages 52357499803](https://github.com/onoqaz/firstVariant/actions/runs/52357499803) завершился успешно. Постоянный адрес: [играть](https://onoqaz.github.io/firstVariant/).

W35: относительная база, E2E под /firstVariant/ и workflow публикации сохраняются. Кандидат мини-игр ещё не опубликован.

W35 опубликован: e59b15f291ddb4f4dbedf2af687a96427ec4cccc, [Docker 52365311739](https://github.com/onoqaz/firstVariant/actions/runs/52365311739) 217, [курс 52365311752](https://github.com/onoqaz/firstVariant/actions/runs/52365311752) 81, [Pages 52373223761](https://github.com/onoqaz/firstVariant/actions/runs/52373223761) success, [играть](https://onoqaz.github.io/firstVariant/). R08 — кандидат курса 20/42, без изменения карьерных заказов.
