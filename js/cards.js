/* Карточка игры + добавление в корзину (делегирование кликов). */
(function (M) {
  M.cardHTML = g => {
    const badge = g.badge ? `<span class="badge ${g.badge === 'NEW' ? 'badge--new' : 'badge--discount'}">${g.badge}</span>` : '';
    return `
<article class="game-card">
  <div class="game-card__cover" style="background:${M.cover(g)}">${badge}</div>
  <div class="game-card__body">
    <span class="caption muted">${M.esc(g.label)}</span>
    <h3 class="game-card__title">${M.esc(g.title)}</h3>
    <div class="game-card__row">
      <span class="game-card__price">${M.fmt(g.price)}</span>
      <button class="icon-btn icon-btn--primary" type="button" data-add="${g.id}" aria-label="Добавить в корзину: ${M.esc(g.title)}">${M.icon('cart')}</button>
    </div>
  </div>
</article>`;
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-add]');
    if (!b) return;
    const g = M.byId(+b.dataset.add);
    M.cart.add(g.id);
    M.toast(`«${g.title}» добавлена в корзину`, { href: 'cart.html', label: 'Открыть корзину' });
  });
})(window.Madq);
