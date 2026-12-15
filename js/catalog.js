/* Страница ждёт ответ GET /api/games (Madq.ready), затем рисуется. */
window.Madq.ready.then(function () {
(function (M) {
  const PER = 6, $ = s => document.querySelector(s);
  const qs = new URLSearchParams(location.search);
  const st = { genres: new Set(qs.get('genre') ? [qs.get('genre')] : []), platforms: new Set(), min: null, max: null, sort: qs.get('sort') || 'popular', q: qs.get('q') || '', page: 1 };

  const uniq = key => [...new Set(M.GAMES.flatMap(g => [].concat(g[key])))];
  const checks = (name, values) => values.map(v => `<label class="check"><input type="checkbox" name="${name}" value="${M.esc(v)}"${st[name === 'genre' ? 'genres' : 'platforms'].has(v) ? ' checked' : ''}><span class="check__box"></span><span>${M.esc(v)}</span></label>`).join('');
  $('#f-genres').innerHTML = checks('genre', M.GENRES);
  $('#f-platforms').innerHTML = checks('platform', M.PLATFORMS);
  $('#sort').value = ['popular', 'price-asc', 'price-desc', 'new', 'discount'].includes(st.sort) ? st.sort : 'popular';
  $('#q').value = st.q;

  const num = v => { const n = parseInt(String(v).replace(/\D/g, ''), 10); return isNaN(n) ? null : n; };
  const sorters = {
    popular: (a, b) => a.id - b.id,
    'price-asc': (a, b) => a.price - b.price,
    'price-desc': (a, b) => b.price - a.price,
    new: (a, b) => (b.badge === 'NEW') - (a.badge === 'NEW') || a.id - b.id,
    discount: (a, b) => M.discountPct(b) - M.discountPct(a) || a.id - b.id
  };

  function filtered() {
    const q = st.q.trim().toLowerCase();
    return M.GAMES.filter(g =>
      (!st.genres.size || g.genres.some(x => st.genres.has(x))) &&
      (!st.platforms.size || st.platforms.has(g.platform)) &&
      (st.min == null || g.price >= st.min) && (st.max == null || g.price <= st.max) &&
      (!q || g.title.toLowerCase().includes(q))
    ).sort(sorters[st.sort]);
  }

  function render() {
    const all = filtered(), pages = Math.max(1, Math.ceil(all.length / PER));
    st.page = Math.min(st.page, pages);
    const slice = all.slice((st.page - 1) * PER, st.page * PER);
    $('#count').textContent = `Найдено ${all.length} ${M.plural(all.length, ['игра', 'игры', 'игр'])}`;
    $('#results').innerHTML = slice.length
      ? `<div class="cards">${slice.map(M.cardHTML).join('')}</div>`
      : '<div class="empty"><h2 class="h3">Ничего не найдено</h2><p class="muted">Измените фильтры или поисковый запрос.</p><button class="btn btn--secondary btn--m" type="button" data-reset>Сбросить фильтры</button></div>';
    let p = '';
    if (pages > 1) {
      for (let i = 1; i <= pages; i++) p += `<button class="btn btn--m ${i === st.page ? 'btn--primary' : 'btn--secondary'}" type="button" data-pg="${i}" aria-label="Страница ${i}"${i === st.page ? ' aria-current="page"' : ''}>${i}</button>`;
      if (st.page < pages) p += `<button class="btn btn--m btn--secondary" type="button" data-pg="${st.page + 1}" aria-label="Следующая страница">→</button>`;
    }
    $('#pagination').innerHTML = p;
  }

  function readForm() {
    st.genres = new Set([...document.querySelectorAll('input[name=genre]:checked')].map(i => i.value));
    st.platforms = new Set([...document.querySelectorAll('input[name=platform]:checked')].map(i => i.value));
    st.min = num($('#min').value); st.max = num($('#max').value);
    st.sort = $('#sort').value; st.q = $('#q').value; st.page = 1;
    render();
  }
  function reset() {
    document.querySelectorAll('.filters input[type=checkbox]').forEach(i => (i.checked = false));
    $('#min').value = ''; $('#max').value = ''; $('#q').value = ''; readForm();
  }

  document.querySelector('.filters').addEventListener('input', readForm);
  $('#sort').addEventListener('change', readForm);
  $('#q').addEventListener('input', readForm);
  $('#reset').addEventListener('click', reset);
  $('#apply').addEventListener('click', () => { readForm(); $('#filters').classList.remove('is-open'); $('#filters-toggle').setAttribute('aria-expanded', 'false'); });
  $('#filters-toggle').addEventListener('click', e => { const o = $('#filters').classList.toggle('is-open'); e.currentTarget.setAttribute('aria-expanded', String(o)); });
  document.addEventListener('click', e => {
    const pg = e.target.closest('[data-pg]');
    if (pg) { st.page = +pg.dataset.pg; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    if (e.target.closest('[data-reset]')) reset();
  });
  const TITLES = { new: ['Новинки', 'Свежие релизы и предзаказы'], discount: ['Скидки', 'Игры со скидкой до 50%'] };
  if (TITLES[st.sort]) { document.title = TITLES[st.sort][0] + ' — Madq Store'; $('#page-h1').textContent = TITLES[st.sort][0]; $('#crumb').textContent = 'Главная / ' + TITLES[st.sort][0]; }
  if (qs.get('focus') === 'search') $('#q').focus();
  render();
})(window.Madq);
});
