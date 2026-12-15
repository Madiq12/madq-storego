/* Управление каталогом: GET / POST / DELETE /api/games. Токен хранится только в sessionStorage. */
window.Madq.ready.then(function () {
  const M = window.Madq, $ = s => document.querySelector(s), form = $('#game-form'), rows = $('#rows');
  const tokenKey = 'madq_admin_token';
  try { form.token.value = sessionStorage.getItem(tokenKey) || ''; } catch (e) {}
  const setErr = (name, msg) => {
    const f = form.elements[name].closest('.field'), h = f.querySelector('.field__help');
    if (h.dataset.orig === undefined) h.dataset.orig = h.textContent;
    f.classList.toggle('is-error', !!msg); h.textContent = msg || h.dataset.orig;
  };
  form.addEventListener('input', e => { if (e.target.name) setErr(e.target.name, ''); });

  async function fill() {
    try {
      const [p, g] = await Promise.all([M.api('/api/platforms', { silentLoader: true }), M.api('/api/genres', { silentLoader: true })]);
      form.platform.innerHTML = p.map(x => `<option>${M.esc(x)}</option>`).join('');
      form.genre.innerHTML = g.map(x => `<option>${M.esc(x)}</option>`).join('');
    } catch (e) { M.toastError(e.message); }
  }
  const row = g => `<tr data-id="${g.id}"><td>${g.id}</td><td>${M.esc(g.title)}</td><td>${M.esc(g.platform)}</td><td>${M.fmt(g.price)}</td><td><button class="btn btn--secondary btn--m" type="button" data-del="${g.id}" aria-label="Удалить: ${M.esc(g.title)}">Удалить</button></td></tr>`;
  const render = () => { rows.innerHTML = M.GAMES.map(row).join(''); };
  fill(); render();

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const token = form.token.value.trim(), price = parseInt(form.price.value.replace(/\s/g, ''), 10);
    if (!token) return setErr('token', 'Введите токен');
    if (!form.title.value.trim()) return setErr('title', 'Введите название');
    if (isNaN(price) || price < 0) return setErr('price', 'Введите цену числом');
    try { sessionStorage.setItem(tokenKey, token); } catch (e) {}
    try {
      const g = await M.api('/api/games', { method: 'POST', headers: { 'X-Admin-Token': token },
        body: { title: form.title.value.trim(), slug: form.slug.value.trim(), platform: form.platform.value, genres: [form.genre.value], label: form.genre.value, price } });
      M.GAMES.push(g); rows.insertAdjacentHTML('beforeend', row(g));
      form.title.value = form.slug.value = form.price.value = '';
      M.toast(`«${g.title}» добавлена (id ${g.id})`);
    } catch (err) {
      if (err.field && form.elements[err.field]) setErr(err.field, err.message);
      else if (err.status === 401) setErr('token', err.message);
      else M.toastError(err.message);
    }
  });

  rows.addEventListener('click', async e => {
    const b = e.target.closest('[data-del]'); if (!b) return;
    const token = form.token.value.trim();
    if (!token) { setErr('token', 'Введите токен для удаления'); form.token.focus(); return; }
    const id = +b.dataset.del, g = M.byId(id);
    if (!window.confirm(`Удалить «${g.title}»?`)) return;
    try {
      await M.api('/api/games/' + id, { method: 'DELETE', headers: { 'X-Admin-Token': token } });
      M.GAMES = M.GAMES.filter(x => x.id !== id); b.closest('tr').remove();
      M.toast(`«${g.title}» удалена`);
    } catch (err) { M.toastError(err.message); }
  });
});
