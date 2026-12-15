/* Регистрация и вход: валидация + localStorage (демо). */
(function (M) {
  const next = (() => { const n = new URLSearchParams(location.search).get('next'); return ['index.html', 'catalog.html', 'cart.html', 'account.html', 'support.html'].includes(n) ? n : 'index.html'; })();
  if (M.auth.user()) { location.replace(next); return; }

  const RULES = {
    name: v => /^[\wа-яё.\-]{3,20}$/i.test(v) || 'От 3 до 20 символов: буквы, цифры, _ . -',
    email: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || 'Введите корректный адрес почты',
    password: v => v.length >= 8 || 'Минимум 8 символов',
    loginPassword: v => v.length > 0 || 'Введите пароль'
  };
  function setError(field, msg) {
    const help = field.querySelector('.field__help');
    if (help && help.dataset.orig === undefined) help.dataset.orig = help.textContent;
    field.classList.toggle('is-error', !!msg);
    if (help) help.textContent = msg || help.dataset.orig;
  }
  function check(form, name, rule) {
    const input = form.elements[name];
    const value = (name === 'password' || name === 'confirm') ? input.value : input.value.trim();
    const r = rule(value);
    setError(input.closest('.field'), r === true ? '' : r);
    return r === true;
  }
  function banner(form, msg) {
    let b = form.querySelector('.form-error');
    if (!msg) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('div'); b.className = 'form-error'; b.setAttribute('role', 'alert'); form.prepend(b); }
    b.textContent = msg;
  }
  function liveClear(form) {
    form.addEventListener('input', e => { const f = e.target.closest('.field'); if (f) setError(f, ''); banner(form, ''); const c = e.target.closest('.check'); if (c) c.classList.remove('is-error'); });
  }

  const reg = document.getElementById('register-form');
  if (reg) {
    liveClear(reg);
    reg.addEventListener('submit', async e => {
      e.preventDefault();
      const ok = [check(reg, 'name', RULES.name), check(reg, 'email', RULES.email), check(reg, 'password', RULES.password),
        check(reg, 'confirm', v => v === reg.password.value || 'Пароли не совпадают')].every(Boolean);
      const terms = reg.terms.checked; reg.querySelector('.check').classList.toggle('is-error', !terms);
      if (!terms) banner(reg, 'Примите условия использования, чтобы создать аккаунт');
      if (!ok || !terms) { const bad = reg.querySelector('.is-error input'); if (bad) bad.focus(); return; }
      const r = await M.auth.register({ name: reg.name.value, email: reg.email.value, password: reg.password.value });
      if (!r.ok) { if (r.field && reg.elements[r.field]) { setError(reg.elements[r.field].closest('.field'), r.error); reg.elements[r.field].focus(); } else banner(reg, r.error); return; }
      location.href = next;
    });
  }

  const log = document.getElementById('login-form');
  if (log) {
    liveClear(log);
    log.addEventListener('submit', async e => {
      e.preventDefault();
      const ok = [check(log, 'email', RULES.email), check(log, 'password', RULES.loginPassword)].every(Boolean);
      if (!ok) { const bad = log.querySelector('.is-error input'); if (bad) bad.focus(); return; }
      const r = await M.auth.login(log.email.value, log.password.value);
      if (!r.ok) { banner(log, r.error); return; }
      location.href = next;
    });
  }
})(window.Madq);
