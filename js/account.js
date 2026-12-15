/* Страница ждёт ответ GET /api/games (Madq.ready), затем рисуется. */
window.Madq.ready.then(function () {
/* Личный кабинет: профиль, библиотека ключей, заказы, настройки. */
(function (M) {
  const u = M.auth.user();
  if (!u) { location.replace('login.html?next=account.html'); return; }
  const $ = s => document.querySelector(s), main = $('#acc-main');
  const mask = k => k.slice(0, 4) + '-••••-••••';
  const date = iso => new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
  const empty = msg => `<div class="empty"><h2 class="h3">${msg}</h2><p class="muted">Купленные игры и ключи появятся здесь.</p><a class="btn btn--primary" href="catalog.html">Перейти в каталог</a></div>`;

  function libItem(l) {
    const g = M.byId(l.id), key = l.key;
    return `<article class="lib-item"><div class="lib-item__cover" style="background:${M.cover(g)}" aria-hidden="true"></div>
      <div class="lib-item__info"><h3 class="h3">${M.esc(g.title)}</h3><span class="caption muted">${M.esc(g.platform)} · <span data-key="${key}">${mask(key)}</span></span></div>
      <button class="btn btn--secondary btn--m" type="button" data-reveal>Показать ключ</button></article>`;
  }
  function stats() {
    const orders = M.orders.list(), spent = orders.reduce((s, o) => s + o.total, 0), lib = M.orders.library().length;
    return `<div class="stats stats--3">
      <div class="stat"><strong>${lib}</strong><span class="caption muted">${M.plural(lib, ['игра', 'игры', 'игр'])} в библиотеке</span></div>
      <div class="stat"><strong>${orders.length}</strong><span class="caption muted">${M.plural(orders.length, ['заказ', 'заказа', 'заказов'])} всего</span></div>
      <div class="stat"><strong>${M.fmt(Math.round(spent * 0.05))}</strong><span class="caption muted">бонусный баланс (5%)</span></div></div>`;
  }
  const PANELS = {
    profile() { const lib = M.orders.library(); return stats() + '<h2 class="h2">Мои игры</h2>' + (lib.length ? `<div class="library">${lib.slice(0, 3).map(libItem).join('')}</div>` + (lib.length > 3 ? '<a class="btn btn--ghost btn--m" href="#games">Все игры →</a>' : '') : empty('В библиотеке пока пусто')); },
    games() { const lib = M.orders.library(); return '<h2 class="h2">Мои игры</h2>' + (lib.length ? `<div class="library">${lib.map(libItem).join('')}</div>` : empty('В библиотеке пока пусто')); },
    orders() { const o = M.orders.list(); return '<h2 class="h2">Заказы</h2>' + (o.length ? o.map(x => `<article class="order"><div class="order__head"><b>${x.id}</b><span class="muted">${date(x.date)}</span></div><span class="muted">${x.items.map(i => M.esc(i.title) + (i.qty > 1 ? ' × ' + i.qty : '')).join(', ')}</span><b class="accent">${M.fmt(x.total)}</b></article>`).join('') : empty('Заказов пока нет')); },
    settings() { return `<h2 class="h2">Настройки</h2><form class="settings" id="settings-form" novalidate>
      <div class="field"><label for="s-name">Имя пользователя</label><div class="field__box"><input id="s-name" name="name" value="${M.esc(u.name)}" autocomplete="username"></div><p class="field__help">От 3 до 20 символов</p></div>
      <div class="field"><label for="s-email">Электронная почта</label><div class="field__box"><input id="s-email" value="${M.esc(u.email)}" disabled></div><p class="field__help">Почту изменить нельзя</p></div>
      <button class="btn btn--primary" type="submit">Сохранить</button></form>`; }
  };

  function render() {
    const tab = PANELS[location.hash.slice(1)] ? location.hash.slice(1) : 'profile';
    document.querySelectorAll('.tab').forEach(b => { const on = b.dataset.tab === tab; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', on); });
    main.innerHTML = PANELS[tab]();
  }
  $('#acc-avatar').textContent = u.name.charAt(0).toUpperCase(); $('#acc-name').textContent = u.name; $('#acc-email').textContent = u.email;
  document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => { location.hash = b.dataset.tab; }));
  window.addEventListener('hashchange', render);
  main.addEventListener('click', e => {
    const b = e.target.closest('[data-reveal]'); if (!b) return;
    const k = b.parentElement.querySelector('[data-key]'), open = b.dataset.open === '1';
    k.textContent = open ? mask(k.dataset.key) : k.dataset.key; b.dataset.open = open ? '0' : '1'; b.textContent = open ? 'Показать ключ' : 'Скрыть ключ';
  });
  main.addEventListener('submit', async e => {
    if (e.target.id !== 'settings-form') return; e.preventDefault();
    const f = e.target, field = f.querySelector('.field'), help = field.querySelector('.field__help'), v = f.name.value.trim();
    if (!/^[\wа-яё.\-]{3,20}$/i.test(v)) { field.classList.add('is-error'); help.textContent = 'От 3 до 20 символов: буквы, цифры, _ . -'; return; }
    try { await M.auth.rename(v); M.toast('Имя сохранено'); setTimeout(() => location.reload(), 600); }
    catch (err) { field.classList.add('is-error'); help.textContent = err.message; }
  });
  M.orders.fetch().then(render);
})(window.Madq);
});
