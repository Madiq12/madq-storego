# Madq Store — магазин компьютерных игр

Fullstack-проект: клиент (HTML + CSS + JS, без сборки) + REST API (Python Flask + SQLite) по макету из Figma:
desktop 1440 и mobile 375, бургер-меню, каталог, корзина, вход, регистрация, личный кабинет, поддержка, «О нас».

## Деплой

- **Клиент:** https://YOUR-NAME.github.io/madq-store/  ← *вставьте ссылку после публикации (GitHub Pages)*
- **API:** https://YOUR-BACKEND.onrender.com/api/health  ← *ссылка на бэкенд (Render)*

## Быстрый запуск локально

```bash
# 1. Бэкенд (порт 5000)
cd server
python -m venv .venv && . .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                              # задайте ADMIN_TOKEN
python app.py                                     # БД madq.db создаётся и наполняется сама

# 2. Клиент (в другом терминале, из корня проекта)
python -m http.server 8000                        # http://localhost:8000
```

Адрес API задаётся в `js/config.js` (на localhost — `http://localhost:5000`, иначе — публичный URL бэкенда).
Если сервер недоступен, сайт показывает уведомление об ошибке и использует встроенные данные `js/data.js`.

## База данных (SQLite, `server/schema.sql`)

```
platforms (id PK, name UNIQUE)            genres (id PK, name UNIQUE)
      │ 1                                       │ N
      │ N                                       │
   games (id PK, slug UNIQUE, title, label, platform_id FK, price ≥ 0, badge, color1, color2, created_at)
      │ 1
      │ N        game_genres (game_id FK, genre_id FK, PK(game_id, genre_id))   ← связь M:N игры–жанры
tickets (id PK, public_id UNIQUE «MQ-40001», email, topic, message, created_at)

users (id PK, name, email UNIQUE, pass_hash, promo, created_at)           ← пароль только в виде хэша с солью
  ├─ sessions   (token_hash PK, user_id FK, expires_at)                    ← токен входа, в БД лежит его sha256
  ├─ cart_items (user_id FK, game_id FK, qty 1–10, PK(user_id, game_id))   ← корзина
  └─ orders (id PK, public_id «MQ-10001», user_id FK, total, created_at)
        └─ order_items (order_id FK, game_id FK→SET NULL, title, price, qty, license_key)  ← снимок цены и ключ

Начальные данные — `server/seed.sql`: 12 игр, 3 платформы, 5 жанров, 1 обращение.

## REST API

База: `http://localhost:5000`. Формат — JSON. Ошибки: `{"error": "текст", "field": "имя поля (необязательно)"}`.

| Метод | URL | Описание | Ответ |
|---|---|---|---|
| GET | `/api/health` | проверка сервера | 200 |
| GET | `/api/games` | список всех игр | 200 |
| GET | `/api/games/<id>` | одна игра по ID | 200 / 404 |
| POST | `/api/games` 🔒 | создать игру | 201 / 400 / 401 / 409 |
| DELETE | `/api/games/<id>` 🔒 | удалить игру | 204 / 401 / 404 |
| GET | `/api/genres`, `/api/platforms` | справочники | 200 |
| POST | `/api/tickets` | обращение в поддержку (можно гостю) | 201 / 400 |
| GET | `/api/tickets` 👤 | обращения вошедшего пользователя | 200 / 401 |
| POST | `/api/auth/register` | регистрация → `{token, user}` | 201 / 400 / 409 |
| POST | `/api/auth/login` | вход → `{token, user}` | 200 / 401 |
| POST | `/api/auth/logout` | выход (токен удаляется) | 204 |
| GET / PATCH | `/api/auth/me` 👤 | профиль / смена имени | 200 / 400 / 401 |
| GET | `/api/cart` 👤 | корзина: `items`, `promo`, `totals` | 200 |
| PUT / DELETE | `/api/cart/items/<id>` 👤 | задать количество (1–10) / удалить позицию | 200 / 400 / 404 |
| PUT | `/api/cart/promo` 👤 | применить промокод (`""` — снять) | 200 / 400 |
| POST | `/api/cart/merge` 👤 | слить корзину гостя после входа | 200 |
| GET | `/api/orders` 👤 | история заказов с ключами | 200 |
| POST | `/api/orders` 👤 | оформить заказ из серверной корзины | 201 / 400 |

🔒 — нужен заголовок `X-Admin-Token` со значением `ADMIN_TOKEN` из `.env`.
👤 — нужен заголовок `Authorization: Bearer <token>` (токен выдают `/api/auth/register` и `/api/auth/login`, живёт 30 дней).

Сумма заказа считается на сервере по ценам из БД — подменить её с клиента нельзя. Автотесты: `cd server && python -m unittest test_api -v`.

```bash
curl http://localhost:5000/api/games/5
curl -X POST http://localhost:5000/api/games -H "Content-Type: application/json" -H "X-Admin-Token: dev-token-123" \
     -d '{"title":"Hades II","slug":"hades-2","platform":"Steam","genres":["Инди"],"price":9990}'
curl -X DELETE http://localhost:5000/api/games/13 -H "X-Admin-Token: dev-token-123"
```

Секреты (`ADMIN_TOKEN`, список `CORS_ORIGINS`, путь к БД, необязательный `PROMO_CODE`) лежат в `server/.env` — он в `.gitignore`; образец — `.env.example`.
CORS разрешён только для адресов из `CORS_ORIGINS` (на проде — домен GitHub Pages).

## Публикация

1. **Бэкенд на Render.com:** New → Web Service → репозиторий, Root Directory `server`, Build `pip install -r requirements.txt`,
   Start `gunicorn app:app`. В Environment добавьте `ADMIN_TOKEN` и `CORS_ORIGINS=https://YOUR-NAME.github.io`.
   (На бесплатном плане файловая система временная: БД пересоздаётся из `seed.sql` при перезапуске.)
2. Впишите URL бэкенда в `js/config.js`.
3. **Клиент на GitHub Pages:** Settings → Pages → Branch `main`, папка `/ (root)`.

## Картинки игр

Картинки — сгенерированные оригинальные арты (не официальные обложки). В архив они не вложены:
1. Запустите `python scripts/download-images.py` — скачает 12 файлов в `assets/games/`
   (ссылки Figma временные, 7 дней с момента генерации), **или**
2. Экспортируйте их из Figma (страница «Game Art (AI placeholders)» → Export → JPG)
   и положите в `assets/games/<slug>.jpg` (имена — в `scripts/download-images.py`).

Без картинок карточки показывают градиент. Для боевого магазина замените арты официальными (пресс-киты издателей).

## Структура

```
madq-store/
├── index.html         Главная
├── catalog.html       Каталог (фильтры, поиск, сортировка, пагинация). ?sort=new — «Новинки», ?sort=discount — «Скидки»
├── cart.html          Корзина
├── login.html         Вход
├── register.html      Регистрация
├── forgot.html        Восстановление пароля (для вида)
├── account.html       Личный кабинет: профиль, мои игры (ключи), заказы, настройки
├── support.html       Поддержка: FAQ и форма обращения (для вида)
├── about.html         О нас
├── admin.html         Управление каталогом (POST/DELETE игр через API)
├── server/            Бэкенд: app.py, schema.sql, seed.sql, .env.example, requirements.txt, Procfile
├── assets/            favicon.svg, games/ (картинки игр)
├── scripts/download-images.py
├── css/
│   ├── tokens.css       Цвета, отступы, радиусы, сетка (= Variables в Figma)
│   ├── base.css         Сброс и типографика (= Text Styles в Figma)
│   ├── components.css   Button, Icon Button, Badge, Chip, Input, Checkbox, Select, Header, Mobile Menu, Game Card, Footer, Avatar, Toast
│   └── pages.css        Стили страниц и адаптив
└── js/
    ├── config.js · api.js   Адрес API, fetch-обёртка, лоадер, уведомления об ошибках
    ├── data.js          Встроенные данные-запасной вариант, форматирование
    ├── store.js         Аккаунт, корзина, заказы (через API, кэш в localStorage)
    ├── layout.js        Header, footer, бургер, счётчик корзины, toast
    ├── cards.js         Карточка игры, «в корзину»
    ├── home.js · catalog.js · cart-page.js · auth.js · forgot.js · account.js · support.js · admin.js
```

## Что работает

- **Регистрация и вход** с валидацией; после входа в шапке аватар, имя и «Выйти»; на mobile — аватар и блок в бургер-меню.
- **Восстановление пароля**: валидация почты и экран «Письмо отправлено» (письмо не отправляется).
- **Корзина**: добавление, количество 1–10, удаление, скидка по бейджам, промокод `MADQ10`, итог.
  «Оформить заказ» без входа ведёт на вход и возвращает в корзину; после входа создаёт заказ.
- **Личный кабинет** (только для вошедших): статистика, библиотека с ключами (показать/скрыть), история заказов, смена имени.
- **Каталог**: фильтры по жанру, платформе и цене, поиск, 5 сортировок, пагинация, ссылки `?genre=Инди`.
- **Поддержка**: FAQ (раскрывающиеся вопросы) и форма: валидация, номер обращения, экран «Обращение отправлено».
- **Адаптив**: от 1360 px меню в шапке, меньше — бургер на весь экран; зоны касания не меньше 44 px.

## Что работает через сервер

- **Аккаунты:** регистрация и вход через API; пароль хранится только как хэш с солью, браузер хранит лишь токен сессии. Выход удаляет токен на сервере.
- **Корзина:** у вошедшего лежит в БД и одинакова на всех устройствах; корзина гостя при входе сливается с аккаунтом. Промокод проверяет сервер.
- **Заказы и ключи:** `POST /api/orders` считает сумму, создаёт заказ и генерирует ключи; кабинет читает историю с сервера.
- **Каталог (GET):** главная, каталог, корзина и кабинет рисуются из `GET /api/games`; пока идёт запрос — спиннер.
- **Формы (POST):** «Напишите нам» → `POST /api/tickets`, список «Ваши обращения» обновляется без перезагрузки; `admin.html` добавляет и удаляет игры.
- **Ошибки:** нет сети, таймаут (15 с), 4xx/5xx, истёкшая сессия — выплывающее уведомление, интерфейс не ломается.

## Важно

Учебный проект: оплаты нет (заказ оформляется без платёжной системы), ключи в кабинете — случайные строки, а не настоящие.
Токен сессии хранится в `localStorage` — для учебной работы это допустимо; в боевом проекте лучше httpOnly-cookie и ограничение числа попыток входа.
Цены в ₸ и скидки выдуманы для макета. Шрифт Inter подключается с Google Fonts.
