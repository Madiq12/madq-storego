/* Обращение в поддержку: POST /api/tickets, список обращений обновляется без перезагрузки. */
(function (M) {
  const form = document.getElementById('contact');
  const u = M.auth.user(); if (u) form.email.value = u.email;
  function setError(field, msg) {
    const help = field.querySelector('.field__help');
    if (help.dataset.orig === undefined) help.dataset.orig = help.textContent;
    field.classList.toggle('is-error', !!msg); help.textContent = msg || help.dataset.orig;
  }
  form.addEventListener('input', e => { const f = e.target.closest('.field'); if (f) setError(f, ''); });
  const btn = form.querySelector('button[type=submit]');
  const list = document.createElement('section');
  list.className = 'sent-list'; list.setAttribute('aria-live', 'polite'); form.after(list);
  const when = iso => new Date(iso).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  const item = t => `<article class="sent-item"><b>${M.esc(t.id)} · ${M.esc(t.topic)}</b><span class="muted">${M.esc(t.message)}</span><span class="caption muted">${when(t.date)} · Принято в работу</span></article>`;
  const title = '<h3 class="h3">Ваши обращения</h3>';

  async function loadMine() {
    if (!M.auth.user()) return;                                   // свои обращения видны только после входа
    try {
      const rows = await M.api('/api/tickets', { silentLoader: true });
      list.innerHTML = rows.length ? title + rows.map(item).join('') : '';
    } catch (e) { /* список необязателен — ошибку покажет отправка */ }
  }
  loadMine();

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const email = form.email.value.trim(), msg = form.message.value.trim();
    const okE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), okM = msg.length >= 10;
    setError(form.email.closest('.field'), okE ? '' : 'Введите корректный адрес почты');
    setError(form.message.closest('.field'), okM ? '' : 'Опишите вопрос подробнее (от 10 символов)');
    if (!okE || !okM) { (okE ? form.message : form.email).focus(); return; }
    btn.disabled = true; const label = btn.textContent; btn.innerHTML = '<span class="spinner spinner--sm" aria-hidden="true"></span> Отправка…';
    try {
      const t = await M.api('/api/tickets', { method: 'POST', body: { email, topic: form.topic.value, message: msg } });
      list.innerHTML = title + item(t) + list.innerHTML.replace(title, '');
      document.getElementById('t-id').textContent = t.id;
      document.getElementById('t-topic').textContent = t.topic;
      document.getElementById('support-body').hidden = true;
      document.getElementById('support-sent').hidden = false;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (err.field && form.elements[err.field]) setError(form.elements[err.field].closest('.field'), err.message);
      else M.toastError(err.message);
    } finally { btn.disabled = false; btn.textContent = label; }
  });
  if (location.hash === '#contact') setTimeout(() => form.email.focus({ preventScroll: true }), 0);
})(window.Madq);
