/* Восстановление пароля — для вида: письмо не отправляется. */
(function (M) {
  if (M.auth.user()) { location.replace('index.html'); return; }
  const form = document.getElementById('forgot-form'), sent = document.getElementById('forgot-sent');
  const field = form.querySelector('.field'), help = field.querySelector('.field__help'), orig = help.textContent;
  form.addEventListener('input', () => { field.classList.remove('is-error'); help.textContent = orig; });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const v = form.email.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { field.classList.add('is-error'); help.textContent = 'Введите корректный адрес почты'; form.email.focus(); return; }
    document.getElementById('sent-email').textContent = v;
    form.hidden = true; sent.hidden = false;
  });
  document.getElementById('resend').addEventListener('click', () => M.toast('Письмо отправлено повторно'));
})(window.Madq);
