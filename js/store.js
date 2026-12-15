/* Аккаунт, корзина и заказы. Источник правды — сервер (REST API).
   В localStorage лежит только токен сессии, имя/почта и кэш корзины (чтобы корзина работала у гостя и без задержки). */
(function (M) {
  const rd = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const rm = k => { try { localStorage.removeItem(k); } catch (e) {} };
  const emit = () => document.dispatchEvent(new CustomEvent('madq:cart'));
  const fail = e => ({ ok: false, field: e.field, error: e.message });

  M.auth = {
    user() { const s = rd('madq_session', null); return s ? { name: s.name, email: s.email } : null; },
    token() { const s = rd('madq_session', null); return (s && s.token) || ''; },
    set(user, token) { wr('madq_session', { name: user.name, email: user.email, token: token || this.token() }); },
    clear() { rm('madq_session'); wr('madq_cart', []); wr('madq_promo', ''); },
    async register({ name, email, password }) {
      try { return await this._enter(await M.api('/api/auth/register', { method: 'POST', body: { name, email, password } })); } catch (e) { return fail(e); }
    },
    async login(email, password) {
      try { return await this._enter(await M.api('/api/auth/login', { method: 'POST', body: { email, password } })); } catch (e) { return fail(e); }
    },
    async _enter(r) { this.set(r.user, r.token); await M.cart.merge(); return { ok: true }; },
    async rename(name) { const u = await M.api('/api/auth/me', { method: 'PATCH', body: { name } }); this.set(u); return u; },
    async logout() {
      try { await M.api('/api/auth/logout', { method: 'POST', silentLoader: true }); } catch (e) { /* токен всё равно забываем */ }
      this.clear();
    }
  };

  /* Корзина: изменения сразу пишутся в кэш (мгновенный отклик), а для вошедшего — ещё и на сервер по очереди. */
  let chain = Promise.resolve();
  const toServer = (path, opts) => {
    if (!M.auth.token()) return;
    chain = chain.then(() => M.api(path, Object.assign({ silentLoader: true }, opts))).catch(e => { M.toastError(e.message); return M.cart.pull(); });
  };
  const saveServerCart = c => { wr('madq_cart', c.items); wr('madq_promo', c.promo || ''); emit(); };

  M.cart = {
    items() { return rd('madq_cart', []).filter(i => M.byId(i.id)); },
    add(id, q = 1) {
      const items = this.items(), f = items.find(i => i.id === id);
      if (f) f.qty = Math.min(10, f.qty + q); else items.push({ id, qty: q });
      wr('madq_cart', items); emit();
      toServer('/api/cart/items/' + id, { method: 'PUT', body: { qty: items.find(i => i.id === id).qty } });
    },
    setQty(id, q) {
      const items = this.items(), f = items.find(i => i.id === id);
      if (!f) return;
      if (q < 1) return this.remove(id);
      f.qty = Math.min(10, q); wr('madq_cart', items); emit();
      toServer('/api/cart/items/' + id, { method: 'PUT', body: { qty: f.qty } });
    },
    remove(id) { wr('madq_cart', this.items().filter(i => i.id !== id)); emit(); toServer('/api/cart/items/' + id, { method: 'DELETE' }); },
    clear() { wr('madq_cart', []); wr('madq_promo', ''); emit(); },          // только кэш: сервер очищает корзину сам при заказе
    count() { return this.items().reduce((s, i) => s + i.qty, 0); },
    promo() { return rd('madq_promo', ''); },
    setPromo(code) { wr('madq_promo', code); emit(); toServer('/api/cart/promo', { method: 'PUT', body: { code } }); },
    totals() {
      let sub = 0, disc = 0;
      this.items().forEach(i => { const g = M.byId(i.id), line = g.price * i.qty; sub += line; disc += Math.round(line * M.discountPct(g) / 100); });
      const promo = this.promo() === M.PROMO.code ? Math.round((sub - disc) * M.PROMO.pct / 100) : 0;
      return { sub, disc, promo, total: sub - disc - promo, count: this.count() };
    },
    flush() { return chain; },                                               // дождаться отправки изменений на сервер
    async pull() {                                                           // взять корзину с сервера
      if (!M.auth.token()) return;
      try { saveServerCart(await M.api('/api/cart', { silentLoader: true })); } catch (e) { if (e.status !== 0) M.toastError(e.message); }
    },
    async merge() {                                                          // после входа: корзина гостя + корзина аккаунта
      try { saveServerCart(await M.api('/api/cart/merge', { method: 'POST', body: { items: rd('madq_cart', []), promo: this.promo() } })); } catch (e) { M.toastError(e.message); }
    }
  };

  /* Заказы и ключи — на сервере. Ключи генерирует сервер при оформлении заказа. */
  M.orders = {
    _list: [],
    list() { return this._list; },
    async fetch() {
      if (!M.auth.user()) return;
      try { this._list = await M.api('/api/orders'); } catch (e) { M.toastError(e.message); }
    },
    async checkout() {
      await M.cart.flush();
      const order = await M.api('/api/orders', { method: 'POST' });
      this._list.unshift(order); M.cart.clear();
      return order;
    },
    library() {                                                              // по одной записи на игру — первая покупка
      const seen = new Map();
      this._list.slice().reverse().forEach(o => o.items.forEach(i => { if (M.byId(i.id) && !seen.has(i.id)) seen.set(i.id, { id: i.id, orderId: o.id, date: o.date, key: i.key }); }));
      return [...seen.values()].reverse();
    }
  };
})(window.Madq);
