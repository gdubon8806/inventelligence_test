/* ============================================================
   core/store.js — Persistencia en el navegador (localStorage)
   Si el navegador bloquea el almacenamiento, se usa memoria.
   ============================================================ */
(function (App) {
  const PREFIX = 'aii:';
  const memory = {};

  function get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) {
      return key in memory ? memory[key] : fallback;
    }
  }

  function set(key, value) {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch (e) {
      memory[key] = value;
    }
    return value;
  }

  function remove(key) {
    try { localStorage.removeItem(PREFIX + key); } catch (e) { /* sin acceso */ }
    delete memory[key];
  }

  function update(key, fallback, fn) {
    return set(key, fn(get(key, fallback)));
  }

  App.store = { get, set, remove, update };
})(window.App = window.App || {});
