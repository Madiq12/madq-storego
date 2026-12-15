/* Работа с REST API: fetch + async/await, индикатор загрузки, уведомления об ошибках сети. */
(function (M) {
  const BASE = (window.MADQ_API_URL || '').replace(/\/$/, '');
  let pending = 0, loaderEl = null;

  M.loader = {
    show() {
      if (++pending !== 1) return;
      loaderEl = loaderEl || Object.assign(document.createElement('div'), { className: 'loader', role: 'status', ariaLive: 'polite', innerHTML: '<span class="spinner" aria-hidden="true"></span><span class="sr-only">Загрузка…</span>' });
      document.body.appendChild(loaderEl);
    },
    hide() { if (--pending <= 0) { pending = 0; if (loaderEl) loaderEl.remove(); } }
  };

  class ApiError extends Error { constructor(msg, status, field, code) { super(msg); this.status = status; this.field = field; this.code = code; } }
  M.ApiError = ApiError;

  /* Запрос к API. Бросает ApiError с понятным текстом; loader показывается на время запроса. */
  M.api = async function (path, { method = 'GET', body, headers = {}, silentLoader = false } = {}) {
    if (!silentLoader) M.loader.show();
    try {
      let res;
      const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 15000);
      try {
        res = await fetch(BASE + path, {
          method, signal: ctrl.signal, keepalive: method !== 'GET',
          headers: Object.assign(body ? { 'Content-Type': 'application/json' } : {}, M.auth && M.auth.token() ? { Authorization: 'Bearer ' + M.auth.token() } : {}, headers),
          body: body ? JSON.stringify(body) : undefined
        });
      } catch (e) {
        throw new ApiError(e.name === 'AbortError' ? 'Сервер долго не отвечает. Попробуйте позже' : 'Нет соединения с сервером. Проверьте интернет и попробуйте ещё раз', 0);
      } finally { clearTimeout(timer); }
      if (res.status === 204) return null;
      let data = null;
      try { data = await res.json(); } catch (e) { /* не JSON */ }
      if (res.status === 401 && data && data.code === 'session') {
        M.auth.clear();
        throw new ApiError('Сессия истекла. Войдите снова', 401, null, 'session');
      }
      if (!res.ok) throw new ApiError((data && data.error) || (res.status >= 500 ? 'Ошибка сервера. Попробуйте позже' : 'Запрос не выполнен'), res.status, data && data.field, data && data.code);
      return data;
    } finally { if (!silentLoader) M.loader.hide(); }
  };

  M.toastError = msg => M.toast(msg, null, 'error');

  /* Загрузка каталога: GET /api/games. При ошибке остаёмся на встроенных данных и сообщаем об этом. */
  M.loadGames = async function () {
    try {
      const games = await M.api('/api/games');
      if (Array.isArray(games) && games.length) M.GAMES = games;
      M.apiOnline = true;
    } catch (e) {
      M.apiOnline = false;
      M.toastError(e.message + '. Показаны сохранённые данные каталога.');
    }
    document.dispatchEvent(new CustomEvent('madq:cart'));
  };
  /* Если пользователь вошёл: проверяем токен и берём актуальную корзину с сервера. */
  M.syncSession = async function () {
    if (!M.auth.token()) return;
    try {
      M.auth.set(await M.api('/api/auth/me', { silentLoader: true }));
      await M.cart.pull();
    } catch (e) {
      if (e.code === 'session') { M.toastError(e.message); setTimeout(() => location.reload(), 1500); }
    }
  };
  M.ready = Promise.all([M.loadGames(), M.syncSession()]);
})(window.Madq);
