/* Адрес REST API. После деплоя бэкенда замените на публичный URL (например https://madq-api.onrender.com). */
window.MADQ_API_URL = (location.hostname === 'localhost' || location.hostname === '127.0.0.1' || location.protocol === 'file:')
  ? 'http://localhost:5000'
  : 'https://YOUR-BACKEND.onrender.com';
  