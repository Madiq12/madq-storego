/* Данные каталога. Названия игр реальные, цены и скидки — учебные (не реальные цены магазинов).
   Картинки лежат в assets/games/<slug>.jpg; если файла нет, показывается градиент c. */
window.Madq = window.Madq || {};
(function (M) {
  M.GENRES = ['Экшен', 'RPG', 'Стратегия', 'Инди', 'Гонки'];
  M.PLATFORMS = ['Steam', 'Epic Games', 'GOG'];
  M.GAMES = [
    { id: 1,  slug: 'arc-raiders',     title: 'ARC Raiders',                 label: 'Шутер · Экшен',        genres: ['Экшен'],             platform: 'Steam',      price: 19990, c: ['#C2622D', '#2B1A12'], badge: null },
    { id: 2,  slug: 'forza-horizon-6', title: 'Forza Horizon 6',             label: 'Гонки',                genres: ['Гонки'],             platform: 'Steam',      price: 29990, c: ['#FF9A3C', '#2B5BFF'], badge: 'NEW' },
    { id: 3,  slug: 'resident-evil-requiem', title: 'Resident Evil Requiem', label: 'Хоррор · Экшен',       genres: ['Экшен'],             platform: 'Steam',      price: 29990, c: ['#B0203A', '#1A0B10'], badge: 'NEW' },
    { id: 4,  slug: 'battlefield-6',   title: 'Battlefield 6',               label: 'Шутер · Экшен',        genres: ['Экшен'],             platform: 'Epic Games', price: 29990, c: ['#FF7A2D', '#1F2638'], badge: '-20%' },
    { id: 5,  slug: 'baldurs-gate-3',  title: "Baldur's Gate 3",             label: 'RPG · Стратегия',      genres: ['RPG', 'Стратегия'],  platform: 'GOG',        price: 24990, c: ['#7B5CFF', '#1B1230'], badge: '-10%' },
    { id: 6,  slug: 'cyberpunk-2077',  title: 'Cyberpunk 2077',              label: 'Экшен · RPG',          genres: ['Экшен', 'RPG'],      platform: 'GOG',        price: 14990, c: ['#FF4D9A', '#19D3E6'], badge: '-50%' },
    { id: 7,  slug: 'clair-obscur-expedition-33', title: 'Clair Obscur: Expedition 33', label: 'RPG',     genres: ['RPG'],               platform: 'Epic Games', price: 22990, c: ['#FF9A8A', '#2B5BFF'], badge: null },
    { id: 8,  slug: 'slay-the-spire-2', title: 'Slay the Spire 2',           label: 'Инди · Стратегия',     genres: ['Инди', 'Стратегия'], platform: 'Steam',      price: 11990, c: ['#19D3E6', '#0E2A2E'], badge: null },
    { id: 9,  slug: 'stardew-valley',  title: 'Stardew Valley',              label: 'Инди · Симулятор',     genres: ['Инди'],              platform: 'GOG',        price: 4990,  c: ['#B8E63C', '#2DD4A0'], badge: '-15%' },
    { id: 10, slug: 'palworld',        title: 'Palworld',                    label: 'Выживание · Экшен',    genres: ['Экшен'],             platform: 'Steam',      price: 14990, c: ['#FFB347', '#19D3E6'], badge: '-25%' },
    { id: 11, slug: 'elden-ring',      title: 'Elden Ring',                  label: 'Экшен · RPG',          genres: ['Экшен', 'RPG'],      platform: 'Steam',      price: 24990, c: ['#E3B341', '#1F2330'], badge: '-30%' },
    { id: 12, slug: 'balatro',         title: 'Balatro',                     label: 'Инди · Карточная',     genres: ['Инди'],              platform: 'Steam',      price: 7990,  c: ['#FF4D6D', '#2DD4A0'], badge: null }
  ];
  M.PROMO = { code: 'MADQ10', pct: 10 };

  M.byId = id => M.GAMES.find(g => g.id === id);
  M.fmt = n => n.toLocaleString('ru-RU') + ' ₸';
  M.discountPct = g => { const m = /^-(\d+)%$/.exec(g.badge || ''); return m ? +m[1] : 0; };
  M.gradient = g => `linear-gradient(135deg, ${g.c[0]}, ${g.c[1]})`;
  M.cover = g => `url('assets/games/${g.slug}.jpg') center / cover no-repeat, ${M.gradient(g)}`;
  M.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  M.plural = (n, f) => { const a = Math.abs(n) % 100, b = a % 10; return a > 10 && a < 20 ? f[2] : b > 1 && b < 5 ? f[1] : b === 1 ? f[0] : f[2]; };
})(window.Madq);
