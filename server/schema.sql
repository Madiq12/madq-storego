-- Схема БД Madq Store (SQLite)
-- platforms 1—N games, genres N—M games (через game_genres)
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS platforms (
  id   INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS genres (
  id   INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS games (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  slug        TEXT    NOT NULL UNIQUE,            -- имя файла картинки assets/games/<slug>.jpg
  title       TEXT    NOT NULL,
  label       TEXT    NOT NULL DEFAULT '',         -- подпись в карточке («Шутер · Экшен»)
  platform_id INTEGER NOT NULL REFERENCES platforms(id),
  price       INTEGER NOT NULL CHECK (price >= 0), -- в тенге
  badge       TEXT,                                -- 'NEW' или '-20%'
  color1      TEXT    NOT NULL DEFAULT '#7B5CFF',  -- градиент-заглушка
  color2      TEXT    NOT NULL DEFAULT '#19D3E6',
  created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS game_genres (
  game_id  INTEGER NOT NULL REFERENCES games(id)  ON DELETE CASCADE,
  genre_id INTEGER NOT NULL REFERENCES genres(id) ON DELETE CASCADE,
  PRIMARY KEY (game_id, genre_id)
);

CREATE TABLE IF NOT EXISTS tickets (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  public_id  TEXT NOT NULL UNIQUE,                 -- номер вида MQ-40001
  email      TEXT NOT NULL,
  topic      TEXT NOT NULL,
  message    TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ===== Пользователи, сессии, корзина, заказы =====
CREATE TABLE IF NOT EXISTS users (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT NOT NULL,
  email      TEXT NOT NULL UNIQUE COLLATE NOCASE,
  pass_hash  TEXT NOT NULL,                       -- werkzeug (scrypt/pbkdf2 + соль), не открытый пароль
  promo      TEXT NOT NULL DEFAULT '',            -- применённый промокод корзины
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,                    -- sha256 токена (сам токен в БД не хранится)
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS cart_items (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  game_id INTEGER NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  qty     INTEGER NOT NULL CHECK (qty BETWEEN 1 AND 10),
  PRIMARY KEY (user_id, game_id)
);

CREATE TABLE IF NOT EXISTS orders (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  public_id  TEXT UNIQUE,                         -- MQ-10001
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  total      INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS order_items (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id    INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  game_id     INTEGER REFERENCES games(id) ON DELETE SET NULL, -- история остаётся, даже если игру удалили
  title       TEXT NOT NULL,                      -- снимок названия и цены на момент покупки
  price       INTEGER NOT NULL,
  qty         INTEGER NOT NULL,
  license_key TEXT NOT NULL
);
