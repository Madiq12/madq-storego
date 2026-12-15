/* Страница ждёт ответ GET /api/games (Madq.ready), затем рисуется. */
window.Madq.ready.then(function () {
(function (M) {
  const $ = s => document.querySelector(s);
  $('#popular').innerHTML = [1, 6, 5, 11].map(M.byId).map(M.cardHTML).join('');
  $('#fresh').innerHTML = [2, 3, 7, 8].map(M.byId).map(M.cardHTML).join('');

  const tiles = [['Экшен', '#7B5CFF', '#19D3E6'], ['RPG', '#FF9A3C', '#FF4D6D'], ['Стратегия', '#2DD4A0', '#19D3E6'], ['Инди', '#FF4D9A', '#7B5CFF']];
  $('#genres').innerHTML = tiles.map(([n, a, b]) => {
    const c = M.GAMES.filter(g => g.genres.includes(n)).length;
    return `<a class="genre-tile" href="catalog.html?genre=${encodeURIComponent(n)}">
      <span><span class="h3" style="display:block">${n}</span><span class="caption muted">${c} ${M.plural(c, ['игра', 'игры', 'игр'])}</span></span>
      <span class="genre-tile__accent" style="background:linear-gradient(135deg,${a},${b})"></span></a>`;
  }).join('');

  // Подписка
  const form = $('#newsletter-form'), field = form.querySelector('.field'), help = field.querySelector('.field__help');
  const original = help.textContent;
  form.addEventListener('submit', e => {
    e.preventDefault();
    const v = form.email.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { field.classList.add('is-error'); help.textContent = 'Введите корректный адрес почты'; return; }
    field.classList.remove('is-error'); help.textContent = 'Готово! Мы отправили письмо для подтверждения.'; form.reset();
  });
  form.email.addEventListener('input', () => { field.classList.remove('is-error'); help.textContent = original; });
})(window.Madq);
});
