"""Madq Store — REST API (Flask + SQLite).

Запуск:  python app.py   (порт и ключи берутся из .env)
"""
import os
import hashlib
import re
import secrets
import sqlite3
from functools import wraps
from pathlib import Path

from flask import Flask, g, jsonify, request
from werkzeug.security import check_password_hash, generate_password_hash

BASE = Path(__file__).resolve().parent


def load_env(path=BASE / ".env"):
    """Мини-загрузчик .env (без внешних зависимостей). Уже заданные переменные не перезаписывает."""
    if path.exists():
        for line in path.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))


load_env()

EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
TOPICS = {"Вопрос по заказу", "Оплата", "Возврат", "Ключ не подошёл", "Другое"}
BADGE_RE = re.compile(r"^(NEW|-\d{1,2}%)$")
SLUG_RE = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")
COLOR_RE = re.compile(r"^#[0-9A-Fa-f]{6}$")
NAME_RE = re.compile(r"^[\w.\-]{3,20}$")
PROMO_CODE = os.environ.get("PROMO_CODE", "MADQ10")
PROMO_PCT = 10
SESSION_DAYS = 30
KEY_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"

GAME_SQL = """
SELECT g.id, g.slug, g.title, g.label, p.name AS platform, g.price, g.badge, g.color1, g.color2,
       (SELECT group_concat(ge.name, '|') FROM game_genres gg
          JOIN genres ge ON ge.id = gg.genre_id WHERE gg.game_id = g.id) AS genres
FROM games g JOIN platforms p ON p.id = g.platform_id
"""


def create_app(db_path=None):
    app = Flask(__name__)
    app.json.ensure_ascii = False
    app.config["DB_PATH"] = db_path or os.environ.get("DATABASE_PATH", str(BASE / "madq.db"))
    origins = [o.strip() for o in os.environ.get("CORS_ORIGINS", "*").split(",") if o.strip()]
    admin_token = os.environ.get("ADMIN_TOKEN", "")

    # ---------- БД ----------
    def db():
        if "db" not in g:
            g.db = sqlite3.connect(app.config["DB_PATH"])
            g.db.row_factory = sqlite3.Row
            g.db.execute("PRAGMA foreign_keys = ON")
        return g.db

    @app.teardown_appcontext
    def close_db(_):
        conn = g.pop("db", None)
        if conn:
            conn.close()

    def init_db():
        conn = sqlite3.connect(app.config["DB_PATH"])
        conn.executescript((BASE / "schema.sql").read_text(encoding="utf-8"))
        if conn.execute("SELECT COUNT(*) FROM games").fetchone()[0] == 0:
            conn.executescript((BASE / "seed.sql").read_text(encoding="utf-8"))
        conn.commit()
        conn.close()

    init_db()

    # ---------- CORS ----------
    @app.after_request
    def cors(resp):
        origin = request.headers.get("Origin")
        if origin and ("*" in origins or origin in origins):
            resp.headers["Access-Control-Allow-Origin"] = "*" if "*" in origins else origin
            resp.headers["Vary"] = "Origin"
            resp.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, PATCH, DELETE, OPTIONS"
            resp.headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization, X-Admin-Token"
            resp.headers["Access-Control-Max-Age"] = "600"
        return resp

    @app.before_request
    def preflight():
        if request.method == "OPTIONS":
            return "", 204

    # ---------- утилиты ----------
    def err(msg, code=400, field=None, kind=None):
        body = {"error": msg}
        if field:
            body["field"] = field
        if kind:
            body["code"] = kind
        return jsonify(body), code

    def game_dict(r):
        return {"id": r["id"], "slug": r["slug"], "title": r["title"], "label": r["label"],
                "genres": r["genres"].split("|") if r["genres"] else [], "platform": r["platform"],
                "price": r["price"], "badge": r["badge"], "c": [r["color1"], r["color2"]]}

    def is_admin():
        return bool(admin_token) and request.headers.get("X-Admin-Token") == admin_token

    @app.errorhandler(404)
    def nf(_):
        return err("Не найдено", 404)

    @app.errorhandler(405)
    def na(_):
        return err("Метод не поддерживается", 405)

    @app.errorhandler(500)
    def boom(_):
        return err("Внутренняя ошибка сервера", 500)

    # ---------- эндпоинты ----------
    @app.get("/api/health")
    def health():
        return jsonify({"status": "ok"})

    @app.get("/api/games")
    def list_games():
        rows = db().execute(GAME_SQL + " ORDER BY g.id").fetchall()
        return jsonify([game_dict(r) for r in rows])

    @app.get("/api/games/<int:gid>")
    def get_game(gid):
        r = db().execute(GAME_SQL + " WHERE g.id = ?", (gid,)).fetchone()
        return jsonify(game_dict(r)) if r else err("Игра не найдена", 404)

    @app.post("/api/games")
    def create_game():
        if not is_admin():
            return err("Нужен правильный X-Admin-Token", 401)
        d = request.get_json(silent=True)
        if not isinstance(d, dict):
            return err("Ожидается JSON-объект")
        title = str(d.get("title", "")).strip()
        slug = str(d.get("slug", "")).strip().lower()
        label = str(d.get("label", "")).strip()
        platform = str(d.get("platform", "")).strip()
        genres = d.get("genres") or []
        badge = d.get("badge") or None
        price = d.get("price")
        c = d.get("c") or ["#7B5CFF", "#19D3E6"]
        if not 1 <= len(title) <= 80:
            return err("Название: от 1 до 80 символов", field="title")
        if not SLUG_RE.match(slug):
            return err("slug: латиница, цифры и дефисы (например my-game)", field="slug")
        if isinstance(price, bool) or not isinstance(price, int) or price < 0:
            return err("Цена — целое число ≥ 0", field="price")
        if badge and not BADGE_RE.match(badge):
            return err("Бейдж: NEW или -N%", field="badge")
        if not (isinstance(c, list) and len(c) == 2 and all(isinstance(x, str) and COLOR_RE.match(x) for x in c)):
            return err("Цвета: два значения вида #RRGGBB", field="c")
        if not isinstance(genres, list):
            return err("genres — список", field="genres")
        conn = db()
        p = conn.execute("SELECT id FROM platforms WHERE name = ?", (platform,)).fetchone()
        if not p:
            return err("Неизвестная платформа", field="platform")
        gids = []
        for name in genres:
            row = conn.execute("SELECT id FROM genres WHERE name = ?", (name,)).fetchone()
            if not row:
                return err(f"Неизвестный жанр: {name}", field="genres")
            gids.append(row["id"])
        try:
            cur = conn.execute(
                "INSERT INTO games(slug,title,label,platform_id,price,badge,color1,color2) VALUES(?,?,?,?,?,?,?,?)",
                (slug, title, label or title, p["id"], price, badge, c[0], c[1]))
            for x in set(gids):
                conn.execute("INSERT INTO game_genres(game_id,genre_id) VALUES(?,?)", (cur.lastrowid, x))
            conn.commit()
        except sqlite3.IntegrityError:
            conn.rollback()
            return err("Игра с таким slug уже существует", 409, "slug")
        r = conn.execute(GAME_SQL + " WHERE g.id = ?", (cur.lastrowid,)).fetchone()
        return jsonify(game_dict(r)), 201

    @app.delete("/api/games/<int:gid>")
    def delete_game(gid):
        if not is_admin():
            return err("Нужен правильный X-Admin-Token", 401)
        conn = db()
        cur = conn.execute("DELETE FROM games WHERE id = ?", (gid,))
        conn.commit()
        return ("", 204) if cur.rowcount else err("Игра не найдена", 404)

    @app.get("/api/genres")
    def genres():
        return jsonify([r["name"] for r in db().execute("SELECT name FROM genres ORDER BY id")])

    @app.get("/api/platforms")
    def platforms():
        return jsonify([r["name"] for r in db().execute("SELECT name FROM platforms ORDER BY id")])

    def ticket_dict(r):
        return {"id": r["public_id"], "email": r["email"], "topic": r["topic"],
                "message": r["message"], "date": r["created_at"].replace(" ", "T") + "Z"}


    # ---------- аккаунты и сессии ----------
    def user_dict(u):
        return {"name": u["name"], "email": u["email"]}

    def token_hash(t):
        return hashlib.sha256(t.encode()).hexdigest()

    def current_user():
        h = request.headers.get("Authorization", "")
        if not h.startswith("Bearer ") or len(h) < 20:
            return None
        return db().execute(
            "SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id "
            "WHERE s.token_hash = ? AND s.expires_at > datetime('now')", (token_hash(h[7:]),)).fetchone()

    def login_required(fn):
        @wraps(fn)
        def wrapper(*a, **kw):
            u = current_user()
            if not u:
                return err("Нужно войти в аккаунт", 401, kind="session")
            g.user = u
            return fn(*a, **kw)
        return wrapper

    def start_session(uid):
        token = secrets.token_urlsafe(32)
        db().execute("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,datetime('now',?))",
                     (token_hash(token), uid, f"+{SESSION_DAYS} days"))
        db().execute("DELETE FROM sessions WHERE expires_at <= datetime('now')")
        db().commit()
        return token

    @app.post("/api/auth/register")
    def register():
        d = request.get_json(silent=True)
        if not isinstance(d, dict):
            return err("Ожидается JSON-объект")
        name, email, password = str(d.get("name", "")).strip(), str(d.get("email", "")).strip(), str(d.get("password", ""))
        if not NAME_RE.match(name):
            return err("От 3 до 20 символов: буквы, цифры, _ . -", field="name")
        if not EMAIL_RE.match(email) or len(email) > 120:
            return err("Введите корректный адрес почты", field="email")
        if not 8 <= len(password) <= 128:
            return err("Пароль: от 8 символов", field="password")
        conn = db()
        try:
            cur = conn.execute("INSERT INTO users(name,email,pass_hash) VALUES(?,?,?)",
                               (name, email.lower(), generate_password_hash(password)))
            conn.commit()
        except sqlite3.IntegrityError:
            return err("Эта почта уже зарегистрирована. Войдите в аккаунт", 409, "email")
        u = conn.execute("SELECT * FROM users WHERE id = ?", (cur.lastrowid,)).fetchone()
        return jsonify({"token": start_session(u["id"]), "user": user_dict(u)}), 201

    @app.post("/api/auth/login")
    def login():
        d = request.get_json(silent=True)
        if not isinstance(d, dict):
            return err("Ожидается JSON-объект")
        email, password = str(d.get("email", "")).strip().lower(), str(d.get("password", ""))
        u = db().execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
        if not u or not check_password_hash(u["pass_hash"], password):
            return err("Неверная почта или пароль", 401)
        return jsonify({"token": start_session(u["id"]), "user": user_dict(u)})

    @app.post("/api/auth/logout")
    def logout():
        h = request.headers.get("Authorization", "")
        if h.startswith("Bearer "):
            db().execute("DELETE FROM sessions WHERE token_hash = ?", (token_hash(h[7:]),))
            db().commit()
        return "", 204

    @app.get("/api/auth/me")
    @login_required
    def me():
        return jsonify(user_dict(g.user))

    @app.patch("/api/auth/me")
    @login_required
    def rename():
        d = request.get_json(silent=True) or {}
        name = str(d.get("name", "")).strip()
        if not NAME_RE.match(name):
            return err("От 3 до 20 символов: буквы, цифры, _ . -", field="name")
        db().execute("UPDATE users SET name = ? WHERE id = ?", (name, g.user["id"]))
        db().commit()
        return jsonify({"name": name, "email": g.user["email"]})

    # ---------- корзина ----------
    def cart_json(uid):
        conn = db()
        rows = conn.execute("SELECT c.game_id AS id, c.qty, gm.price, gm.badge FROM cart_items c "
                            "JOIN games gm ON gm.id = c.game_id WHERE c.user_id = ? ORDER BY c.rowid", (uid,)).fetchall()
        promo = conn.execute("SELECT promo FROM users WHERE id = ?", (uid,)).fetchone()["promo"]
        t = totals(rows, promo)
        return {"items": [{"id": r["id"], "qty": r["qty"]} for r in rows], "promo": promo, "totals": t}

    def totals(rows, promo):
        sub = disc = 0
        for r in rows:
            line = r["price"] * r["qty"]
            m = re.match(r"^-(\d+)%$", r["badge"] or "")
            sub += line
            disc += (line * int(m.group(1)) + 50) // 100 if m else 0
        pr = ((sub - disc) * PROMO_PCT + 50) // 100 if promo == PROMO_CODE else 0
        return {"sub": sub, "disc": disc, "promo": pr, "total": sub - disc - pr, "count": sum(r["qty"] for r in rows)}

    def clamp_qty(v):
        return v if isinstance(v, int) and not isinstance(v, bool) and 1 <= v <= 10 else None

    @app.get("/api/cart")
    @login_required
    def get_cart():
        return jsonify(cart_json(g.user["id"]))

    @app.put("/api/cart/items/<int:gid>")
    @login_required
    def set_cart_item(gid):
        qty = clamp_qty((request.get_json(silent=True) or {}).get("qty"))
        if qty is None:
            return err("Количество: целое от 1 до 10", field="qty")
        conn = db()
        if not conn.execute("SELECT 1 FROM games WHERE id = ?", (gid,)).fetchone():
            return err("Игра не найдена", 404)
        conn.execute("INSERT INTO cart_items(user_id,game_id,qty) VALUES(?,?,?) "
                     "ON CONFLICT(user_id,game_id) DO UPDATE SET qty = excluded.qty", (g.user["id"], gid, qty))
        conn.commit()
        return jsonify(cart_json(g.user["id"]))

    @app.delete("/api/cart/items/<int:gid>")
    @login_required
    def del_cart_item(gid):
        db().execute("DELETE FROM cart_items WHERE user_id = ? AND game_id = ?", (g.user["id"], gid))
        db().commit()
        return jsonify(cart_json(g.user["id"]))

    @app.put("/api/cart/promo")
    @login_required
    def set_promo():
        code = str((request.get_json(silent=True) or {}).get("code", "")).strip().upper()
        if code and code != PROMO_CODE:
            return err("Такого промокода нет", field="code")
        db().execute("UPDATE users SET promo = ? WHERE id = ?", (code, g.user["id"]))
        db().commit()
        return jsonify(cart_json(g.user["id"]))

    @app.post("/api/cart/merge")
    @login_required
    def merge_cart():
        """После входа: добавляет в серверную корзину то, что гость набрал до входа."""
        d = request.get_json(silent=True) or {}
        conn = db()
        for i in d.get("items") or []:
            if not isinstance(i, dict):
                continue
            gid, qty = i.get("id"), clamp_qty(i.get("qty"))
            if qty is None or not isinstance(gid, int) or not conn.execute("SELECT 1 FROM games WHERE id = ?", (gid,)).fetchone():
                continue
            conn.execute("INSERT INTO cart_items(user_id,game_id,qty) VALUES(?,?,?) "
                         "ON CONFLICT(user_id,game_id) DO UPDATE SET qty = MIN(10, qty + excluded.qty)", (g.user["id"], gid, qty))
        if str(d.get("promo", "")).upper() == PROMO_CODE and not g.user["promo"]:
            conn.execute("UPDATE users SET promo = ? WHERE id = ?", (PROMO_CODE, g.user["id"]))
        conn.commit()
        return jsonify(cart_json(g.user["id"]))

    # ---------- заказы ----------
    def new_key():
        return "-".join("".join(secrets.choice(KEY_ALPHABET) for _ in range(4)) for _ in range(3))

    def order_dict(conn, o):
        items = conn.execute("SELECT game_id AS id, title, price, qty, license_key AS key FROM order_items WHERE order_id = ? ORDER BY id", (o["id"],)).fetchall()
        return {"id": o["public_id"], "date": o["created_at"].replace(" ", "T") + "Z", "total": o["total"], "items": [dict(i) for i in items]}

    @app.get("/api/orders")
    @login_required
    def list_orders():
        conn = db()
        rows = conn.execute("SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC", (g.user["id"],)).fetchall()
        return jsonify([order_dict(conn, o) for o in rows])

    @app.post("/api/orders")
    @login_required
    def create_order():
        """Заказ собирается из серверной корзины: цены и скидки берутся из БД, а не от клиента."""
        conn = db()
        uid = g.user["id"]
        rows = conn.execute("SELECT c.game_id, c.qty, gm.title, gm.price, gm.badge FROM cart_items c "
                            "JOIN games gm ON gm.id = c.game_id WHERE c.user_id = ? ORDER BY c.rowid", (uid,)).fetchall()
        if not rows:
            return err("Корзина пуста", 400)
        t = totals(rows, g.user["promo"])
        cur = conn.execute("INSERT INTO orders(user_id,total) VALUES(?,?)", (uid, t["total"]))
        oid = cur.lastrowid
        conn.execute("UPDATE orders SET public_id = ? WHERE id = ?", (f"MQ-{10000 + oid}", oid))
        for r in rows:
            conn.execute("INSERT INTO order_items(order_id,game_id,title,price,qty,license_key) VALUES(?,?,?,?,?,?)",
                         (oid, r["game_id"], r["title"], r["price"], r["qty"], new_key()))
        conn.execute("DELETE FROM cart_items WHERE user_id = ?", (uid,))
        conn.execute("UPDATE users SET promo = '' WHERE id = ?", (uid,))
        conn.commit()
        return jsonify(order_dict(conn, conn.execute("SELECT * FROM orders WHERE id = ?", (oid,)).fetchone())), 201

    @app.get("/api/tickets")
    @login_required
    def list_tickets():
        rows = db().execute("SELECT * FROM tickets WHERE lower(email) = ? ORDER BY id DESC LIMIT 20", (g.user["email"],)).fetchall()
        return jsonify([ticket_dict(r) for r in rows])

    @app.post("/api/tickets")
    def create_ticket():
        d = request.get_json(silent=True)
        if not isinstance(d, dict):
            return err("Ожидается JSON-объект")
        email = str(d.get("email", "")).strip()
        topic = str(d.get("topic", "")).strip()
        message = str(d.get("message", "")).strip()
        if not EMAIL_RE.match(email) or len(email) > 120:
            return err("Введите корректный адрес почты", field="email")
        if topic not in TOPICS:
            return err("Неизвестная тема обращения", field="topic")
        if not 10 <= len(message) <= 2000:
            return err("Сообщение: от 10 до 2000 символов", field="message")
        conn = db()
        cur = conn.execute("INSERT INTO tickets(public_id,email,topic,message) VALUES('tmp',?,?,?)", (email, topic, message))
        pid = f"MQ-{40000 + cur.lastrowid}"
        conn.execute("UPDATE tickets SET public_id = ? WHERE id = ?", (pid, cur.lastrowid))
        conn.commit()
        r = conn.execute("SELECT * FROM tickets WHERE id = ?", (cur.lastrowid,)).fetchone()
        return jsonify(ticket_dict(r)), 201

    @app.get("/api/admin/overview")
    def admin_overview():
        if not is_admin():
            return err("Неверный ключ администратора", 401)
        conn = db()
        result = jsonify({
            "users": [dict(r) for r in conn.execute("SELECT id, name, email, created_at FROM users ORDER BY id DESC")],
            "orders": [dict(r) for r in conn.execute("SELECT o.id, o.public_id, u.name, o.total, o.created_at FROM orders o JOIN users u ON u.id = o.user_id ORDER BY o.id DESC")],
            "games": [game_dict(r) for r in conn.execute(GAME_SQL + " ORDER BY g.id")]
        })
        result.headers["Cache-Control"] = "no-store"
        return result

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 5000)), debug=os.environ.get("FLASK_DEBUG") == "1")
