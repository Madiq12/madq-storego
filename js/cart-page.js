/* Страница ждёт ответ GET /api/games (Madq.ready), затем рисуется. */
window.Madq.ready.then(function () {
(function (M) {
  const $ = s => document.querySelector(s);
  const root = $('#cart-root');

  function itemHTML(i) {
    const g = M.byId(i.id);
    return `<article class="cart-item" data-id="${g.id}">
      <div class="cart-item__cover" style="background:${M.cover(g)}" aria-hidden="true"></div>
      <div class="cart-item__info"><span class="caption muted">${M.esc(g.label)}</span><h2 class="h3">${M.esc(g.title)}</h2><span class="caption muted">Ключ ${M.esc(g.platform)} · мгновенная доставка</span></div>
      <div class="qty" role="group" aria-label="Количество: ${M.esc(g.title)}">
        <button type="button" data-dec aria-label="Уменьшить">−</button><output>${i.qty}</output><button type="button" data-inc aria-label="Увеличить">+</button>
      </div>
      <div class="cart-item__price">${M.fmt(g.price * i.qty)}</div>
      <button class="icon-btn cart-item__remove" type="button" data-remove aria-label="Удалить: ${M.esc(g.title)}">${M.icon('close')}</button>
    </article>`;
  }

  function render() {
    const items = M.cart.items(), t = M.cart.totals();
    $('#cart-count').textContent = `${t.count} ${M.plural(t.count, ['товар', 'товара', 'товаров'])}`;
    if (!items.length) {
      root.innerHTML = `<div class="empty"><h2 class="h3">В корзине пока пусто</h2><p class="muted">Выберите игры в каталоге — они появятся здесь.</p><a class="btn btn--primary" href="catalog.html">Перейти в каталог</a></div>`;
      return;
    }
    const promoOk = M.cart.promo() === M.PROMO.code;
    root.innerHTML = `<div class="cart">
      <div class="cart__list">${items.map(itemHTML).join('')}</div>
      <aside class="summary" aria-label="Ваш заказ">
        <h2 class="h3">Ваш заказ</h2>
        <div class="summary__row"><span>Товары (${t.count})</span><span>${M.fmt(t.sub)}</span></div>
        <div class="summary__row"><span>Скидка</span><span>${t.disc ? '−' + M.fmt(t.disc) : '0 ₸'}</span></div>
        ${t.promo ? `<div class="summary__row"><span>Промокод ${M.PROMO.code}</span><span>−${M.fmt(t.promo)}</span></div>` : ''}
        <div class="divider"></div>
        <div class="summary__row summary__row--total"><span>Итого</span><span>${M.fmt(t.total)}</span></div>
        <form class="promo-wrap" id="promo-form" novalidate>
          <div class="field${promoOk || !window.__promoErr ? '' : ' is-error'}">
            <div class="promo"><div class="field__box"><input name="code" placeholder="Промокод" aria-label="Промокод" value="${promoOk ? M.PROMO.code : ''}" autocomplete="off"></div><button class="btn btn--secondary btn--m" type="submit">Применить</button></div>
            <p class="field__help">${promoOk ? 'Промокод применён' : window.__promoErr ? 'Такого промокода нет' : 'Попробуйте MADQ10'}</p>
          </div>
        </form>
        <button class="btn btn--primary btn--block" type="button" id="checkout">Оформить заказ</button>
        <p class="caption muted">Ключи придут на почту сразу после оплаты</p>
      </aside></div>`;
    window.__promoErr = false;
  }

  root.addEventListener('click', async e => {
    const row = e.target.closest('.cart-item'), id = row && +row.dataset.id;
    if (e.target.closest('[data-inc]')) { const i = M.cart.items().find(x => x.id === id); M.cart.setQty(id, i.qty + 1); }
    else if (e.target.closest('[data-dec]')) { const i = M.cart.items().find(x => x.id === id); M.cart.setQty(id, i.qty - 1); }
    else if (e.target.closest('[data-remove]')) M.cart.remove(id);
    else if (e.target.closest('#checkout')) {
      const u = M.auth.user();
      if (!u) { location.href = 'login.html?next=cart.html'; return; }
      const btn = e.target.closest('#checkout'); btn.disabled = true;
      M.loader.show();
      try {
        const order = await M.orders.checkout();
        M.toast(`Заказ ${order.id} оформлен. Ключи отправлены на ${u.email}`, { href: 'account.html#games', label: 'Мои игры' });
      } catch (err) { M.toastError(err.message); await M.cart.pull(); }
      finally { M.loader.hide(); btn.disabled = false; }
    }
  });
  root.addEventListener('submit', e => {
    if (e.target.id !== 'promo-form') return;
    e.preventDefault();
    const code = e.target.code.value.trim().toUpperCase();
    if (code === M.PROMO.code) M.cart.setPromo(code);
    else { window.__promoErr = !!code; M.cart.setPromo(''); }
    render();
  });
  document.addEventListener('madq:cart', render);
  render();
})(window.Madq);
});
