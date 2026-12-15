/* ============================================================
   core/auth.js — Sesión del usuario y llamadas a la API
   Las cuentas viven en el servidor (API en lib/app.js). Si el sitio
   se abre con doble clic (file://), no hay servidor: el visitante
   solo ve la landing y la vista previa de la demo.
   ============================================================ */
(function (App) {
  const online = /^https?:/.test(location.protocol);
  let user = null;
  let checked = false;
  let pending = null;
  const listeners = [];

  async function api(path, { method = 'GET', body } = {}) {
    if (!online) {
      const err = new Error('Para esta acción, abre el sitio con el servidor (npm run dev).');
      err.status = 0;
      throw err;
    }
    const res = await fetch(App.config.apiBase + path, {
      method,
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : {},
      body: body !== undefined ? JSON.stringify(body) : undefined,
      credentials: 'same-origin',
    });
    let data = {};
    try { data = await res.json(); } catch (e) { /* sin cuerpo */ }
    if (!res.ok) {
      const err = new Error(data.error || `Error ${res.status}`);
      err.status = res.status;
      if (res.status === 401 && user) { user = null; emit(); }
      throw err;
    }
    return data;
  }

  function emit() { listeners.forEach(fn => { try { fn(user); } catch (e) { console.error(e); } }); }
  function onChange(fn) { listeners.push(fn); }

  async function check(force = false) {
    if (!online) { checked = true; return null; }
    if (checked && !force) return user;
    if (!pending) {
      pending = api('/auth/me')
        .then(d => { user = d.user; })
        .catch(() => { user = null; })
        .finally(() => { checked = true; pending = null; emit(); });
    }
    await pending;
    return user;
  }

  async function login(email, password) {
    const d = await api('/auth/login', { method: 'POST', body: { email, password } });
    user = d.user; emit();
    return user;
  }

  async function activate(data) {
    const d = await api('/auth/activar', { method: 'POST', body: data });
    user = d.user; emit();
    return user;
  }

  async function logout() {
    try { await api('/auth/logout', { method: 'POST', body: {} }); } catch (e) { /* igual se cierra */ }
    user = null; emit();
  }

  const changePassword = (actual, nueva) => api('/auth/password', { method: 'POST', body: { actual, nueva } });

  // "cliente" incluye al equipo; "admin" solo al equipo
  function can(role) {
    if (!role) return true;
    if (!user) return false;
    return role === 'admin' ? user.role === 'admin' : true;
  }

  App.auth = { online, api, check, login, activate, logout, changePassword, can, onChange, get user() { return user; } };
})(window.App = window.App || {});
