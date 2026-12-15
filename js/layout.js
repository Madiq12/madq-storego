/* Общие header / footer / бургер-меню / toast. Рендерятся на всех страницах. */
(function (M) {
  const ICONS = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    cart: '<circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    close: '<path d="M18 6 6 18M6 6l12 12"/>',
    chevron: '<path d="m9 18 6-6-6-6"/>'
  };
  M.icon = n => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;

  const page = document.body.dataset.page || '';
  const NAV = [
    ['Главная', 'index.html', 'home'], ['Каталог', 'catalog.html', 'catalog'],
    ['Новинки', 'catalog.html?sort=new', ''], ['Скидки', 'catalog.html?sort=discount', ''], ['Поддержка', 'support.html', 'support'], ['О нас', 'about.html', 'about']
  ];
  const logo = '<a class="logo" href="index.html" aria-label="Madq Store — на главную"><span class="logo__mark">M</span><span>Madq Store</span></a>';

  function authDesktop(u) {
    return u
      ? `<a class="user-chip" href="account.html" title="Личный кабинет"><span class="avatar">${M.esc(u.name.charAt(0).toUpperCase())}</span><span class="user-name">${M.esc(u.name)}</span></a><button class="btn btn--secondary btn--m" type="button" data-logout>Выйти</button>`
      : '<a class="btn btn--secondary btn--m" href="register.html">Регистрация</a><a class="btn btn--primary btn--m" href="login.html">Войти</a>';
  }
  function authMobile(u) {
    return u
      ? `<div class="user-chip user-chip--menu"><span class="avatar">${M.esc(u.name.charAt(0).toUpperCase())}</span><span><b class="user-name">${M.esc(u.name)}</b><span class="caption muted" style="display:block">${M.esc(u.email)}</span></span></div><a class="btn btn--primary btn--block" href="account.html">Личный кабинет</a><button class="btn btn--secondary btn--block" type="button" data-logout>Выйти</button>`
      : '<a class="btn btn--primary btn--block" href="login.html">Войти</a><a class="btn btn--secondary btn--block" href="register.html">Создать аккаунт</a>';
  }

  function headerHTML() {
    const u = M.auth.user();
    const links = NAV.map(([t, h, k]) => `<a class="nav__link${k === page ? ' is-active' : ''}" href="${h}"${k === page ? ' aria-current="page"' : ''}>${t}</a>`).join('');
    const mlinks = NAV.map(([t, h]) => `<a class="mobile-menu__link" href="${h}" data-menu-link>${t}${M.icon('chevron')}</a>`).join('');
    return `
<header class="header">
  <div class="container header__in">
    ${logo}
    <nav class="nav" aria-label="Основное меню">${links}</nav>
    <div class="header__actions">
      <a class="icon-btn header__search" href="catalog.html?focus=search" aria-label="Поиск игр">${M.icon('search')}</a>
      <a class="icon-btn" href="cart.html" aria-label="Корзина">${M.icon('cart')}<span class="cart-count" data-cart-count hidden>0</span></a>
      <div class="header__auth" data-auth>${authDesktop(u)}</div>
      ${u ? `<a class="avatar avatar--btn header__avatar" href="account.html" aria-label="Личный кабинет">${M.esc(u.name.charAt(0).toUpperCase())}</a>` : ''}
      <button class="icon-btn burger" type="button" aria-label="Открыть меню" aria-expanded="false" aria-controls="mobile-menu">${M.icon('menu')}</button>
    </div>
  </div>
</header>
<div class="mobile-menu" id="mobile-menu" role="dialog" aria-modal="true" aria-label="Меню">
  <div class="mobile-menu__bar">${logo}<button class="icon-btn" type="button" data-menu-close aria-label="Закрыть меню">${M.icon('close')}</button></div>
  <nav class="mobile-menu__list" aria-label="Мобильное меню">${mlinks}</nav>
  <div class="mobile-menu__actions" data-auth-mobile>${authMobile(u)}</div>
</div>`;
  }

  function footerHTML() {
    const col = (t, items) => `<div class="footer__col"><h3>${t}</h3>${items.map(([n, h]) => `<a href="${h}">${n}</a>`).join('')}</div>`;
    return `
<footer class="footer" id="footer">
  <div class="container">
    <div class="footer__top">
      <div class="footer__brand">${logo}<p class="muted">Магазин компьютерных игр: ключи Steam, Epic и GOG, мгновенная доставка и поддержка 24/7.</p></div>
      <div class="footer__cols">
        ${col('Магазин', [['Каталог', 'catalog.html'], ['Новинки', 'catalog.html?sort=new'], ['Скидки', 'catalog.html?sort=discount'], ['Предзаказы', 'catalog.html?sort=new']])}
        ${col('Компания', [['О нас', 'about.html'], ['Блог', 'about.html#history'], ['Вакансии', 'about.html#history'], ['Контакты', 'support.html#contact'], ['Каталог (админ)', 'admin.html']])}
        ${col('Поддержка', [['Помощь', 'support.html'], ['Возврат', 'support.html#faq'], ['Способы оплаты', 'support.html#faq'], ['FAQ', 'support.html#faq']])}
      </div>
    </div>
    <div class="footer__bottom caption muted"><span>© 2026 Madq Store. Все права защищены.</span><span>Политика конфиденциальности · Условия использования</span></div>
  </div>
</footer>`;
  }

  const h = document.getElementById('site-header'), f = document.getElementById('site-footer');
  if (h) h.outerHTML = headerHTML();
  if (f) f.outerHTML = footerHTML();

  // Бургер
  const menu = document.getElementById('mobile-menu'), burger = document.querySelector('.burger');
  function setMenu(open) {
    menu.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', String(open));
    if (open) menu.querySelector('[data-menu-close]').focus(); else burger.focus();
  }
  if (menu && burger) {
    burger.addEventListener('click', () => setMenu(true));
    menu.querySelector('[data-menu-close]').addEventListener('click', () => setMenu(false));
    menu.addEventListener('click', e => { if (e.target.closest('[data-menu-link]')) { menu.classList.remove('is-open'); document.body.classList.remove('menu-open'); } });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('is-open')) setMenu(false); });
    window.matchMedia('(min-width: 1360px)').addEventListener('change', e => { if (e.matches) { menu.classList.remove('is-open'); document.body.classList.remove('menu-open'); } });
  }

  // Выход
  document.addEventListener('click', e => { if (e.target.closest('[data-logout]')) { M.auth.logout().then(() => location.reload()); } });

  // Счётчик корзины
  function updateCount() {
    const n = M.cart.count();
    document.querySelectorAll('[data-cart-count]').forEach(el => { el.textContent = n > 9 ? '9+' : n; el.hidden = n === 0; });
  }
  document.addEventListener('madq:cart', updateCount);
  updateCount();

  // Toast
  let timer;
  M.toast = (msg, link, type) => {
    let t = document.getElementById('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; document.body.appendChild(t); }
    t.setAttribute('role', type === 'error' ? 'alert' : 'status'); t.classList.toggle('toast--error', type === 'error');
    t.innerHTML = `<span>${M.esc(msg)}</span>${link ? `<a href="${link.href}">${M.esc(link.label)}</a>` : ''}`;
    requestAnimationFrame(() => t.classList.add('is-visible'));
    clearTimeout(timer); timer = setTimeout(() => t.classList.remove('is-visible'), type === 'error' ? 7000 : 3500);
  };
})(window.Madq);
