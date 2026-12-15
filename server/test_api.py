"""Автотесты API:  python -m unittest test_api -v"""
import os, tempfile, unittest
from app import create_app

ADMIN = {"X-Admin-Token": os.environ.get("ADMIN_TOKEN", "")}


class Api(unittest.TestCase):
    def setUp(self):
        self.c = create_app(os.path.join(tempfile.mkdtemp(), "t.db")).test_client()

    def reg(self, name="player1", email="p@x.kz"):
        r = self.c.post("/api/auth/register", json={"name": name, "email": email, "password": "secret123"})
        return r, {"Authorization": "Bearer " + r.json["token"]} if r.status_code == 201 else None

    def test_games_crud(self):
        self.assertEqual(len(self.c.get("/api/games").json), 12)
        self.assertEqual(self.c.get("/api/games/5").json["title"], "Baldur's Gate 3")
        self.assertEqual(self.c.get("/api/games/999").status_code, 404)
        self.assertEqual(self.c.post("/api/games", json={}).status_code, 401)
        if ADMIN["X-Admin-Token"]:
            r = self.c.post("/api/games", headers=ADMIN, json={"title": "T", "slug": "t-1", "platform": "Steam", "price": 1, "genres": ["Инди"]})
            self.assertEqual(r.status_code, 201)
            self.assertEqual(self.c.delete(f"/api/games/{r.json['id']}", headers=ADMIN).status_code, 204)

    def test_auth(self):
        r, h = self.reg()
        self.assertEqual(r.status_code, 201)
        self.assertEqual(self.reg()[0].status_code, 409)
        self.assertEqual(self.c.get("/api/auth/me", headers=h).json["name"], "player1")
        self.assertEqual(self.c.get("/api/auth/me").status_code, 401)
        self.assertEqual(self.c.post("/api/auth/login", json={"email": "P@X.kz", "password": "secret123"}).status_code, 200)
        self.assertEqual(self.c.post("/api/auth/login", json={"email": "p@x.kz", "password": "wrong"}).status_code, 401)
        self.assertEqual(self.c.patch("/api/auth/me", headers=h, json={"name": "newname"}).json["name"], "newname")
        self.c.post("/api/auth/logout", headers=h)
        self.assertEqual(self.c.get("/api/auth/me", headers=h).status_code, 401)

    def test_cart_and_order(self):
        _, h = self.reg()
        self.c.put("/api/cart/items/6", headers=h, json={"qty": 2})   # Cyberpunk 14990, -50%
        cart = self.c.put("/api/cart/items/9", headers=h, json={"qty": 1}).json  # Stardew 4990, -15%
        self.assertEqual(cart["totals"]["sub"], 14990 * 2 + 4990)
        self.assertEqual(cart["totals"]["disc"], 14990 + 749)
        self.assertEqual(self.c.put("/api/cart/items/6", headers=h, json={"qty": 99}).status_code, 400)
        self.assertEqual(self.c.put("/api/cart/promo", headers=h, json={"code": "BAD"}).status_code, 400)
        cart = self.c.put("/api/cart/promo", headers=h, json={"code": "madq10"}).json
        self.assertGreater(cart["totals"]["promo"], 0)
        o = self.c.post("/api/orders", headers=h)
        self.assertEqual(o.status_code, 201)
        self.assertEqual(o.json["total"], cart["totals"]["total"])
        self.assertRegex(o.json["items"][0]["key"], r"^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$")
        self.assertEqual(self.c.get("/api/cart", headers=h).json["items"], [])
        self.assertEqual(len(self.c.get("/api/orders", headers=h).json), 1)
        self.assertEqual(self.c.post("/api/orders", headers=h).status_code, 400)   # корзина пуста

    def test_users_are_isolated(self):
        _, a = self.reg("alice", "a@x.kz"); _, b = self.reg("bobby", "b@x.kz")
        self.c.put("/api/cart/items/1", headers=a, json={"qty": 1})
        self.assertEqual(self.c.get("/api/cart", headers=b).json["items"], [])
        self.c.post("/api/orders", headers=a)
        self.assertEqual(self.c.get("/api/orders", headers=b).json, [])

    def test_merge_and_tickets(self):
        _, h = self.reg()
        c = self.c.post("/api/cart/merge", headers=h, json={"items": [{"id": 1, "qty": 2}, {"id": 999, "qty": 1}], "promo": "MADQ10"}).json
        self.assertEqual(c["items"], [{"id": 1, "qty": 2}]); self.assertEqual(c["promo"], "MADQ10")
        t = self.c.post("/api/tickets", json={"email": "p@x.kz", "topic": "Оплата", "message": "Помогите, пожалуйста"})
        self.assertEqual(t.status_code, 201)
        self.assertEqual(len(self.c.get("/api/tickets", headers=h).json), 1)
        self.assertEqual(self.c.get("/api/tickets").status_code, 401)   # чужие обращения без входа не видны


if __name__ == "__main__":
    unittest.main()
