/* ============================================================
   pages/auth.js — Ingresar, activar cuenta con invitación y
   cambiar contraseña
   ============================================================ */
(function (App) {
  const { $, esc, toast } = App.utils;
  const I = App.icon;

  const offlineNotice = () => (App.auth.online ? '' : `
    <div class="msg msg--warn">${I('alert', 18)} <span>Estás abriendo el sitio con doble clic. Para iniciar sesión, inicia el servidor con <code>npm run dev</code> y entra a <strong>http://localhost:3000</strong>.</span></div>`);

  const shell = (title, subtitle, body) => `
    <section class="auth">
      <div class="auth__side">
        <a href="#/" class="brand brand--light"><span class="brand__logo" aria-hidden="true"><svg viewBox="0 0 32 32" width="38" height="38"><rect width="32" height="32" rx="9" fill="currentColor"/><path d="M9 21l5-6 4 3 5-7" stroke="#22c3a6" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span class="brand__name">Inventelligence<small>Asistente inteligente de inventario</small></span></a>
        <h2>Qué comprar, cuánto y cuándo.</h2>
        <ul>
          <li>${I('chart', 18)} Pronóstico y alertas con tus propios datos</li>
          <li>${I('sparkles', 18)} Explicaciones con inteligencia artificial</li>
          <li>${I('eye', 18)} Modo bodega con realidad aumentada</li>
          <li>${I('shield', 18)} Tus cálculos se hacen en tu navegador</li>
        </ul>
      </div>
      <div class="auth__main">
        <div class="auth-card">
          <h1>${title}</h1>
          <p class="muted">${subtitle}</p>
          ${offlineNotice()}
          ${body}
        </div>
      </div>
    </section>`;

  function setBusy(form, busy, label) {
    const btn = form.querySelector('button[type=submit]');
    btn.disabled = busy;
    if (label) btn.dataset.label = btn.dataset.label || btn.innerHTML;
    btn.innerHTML = busy ? `<span class="spinner"></span> ${label || 'Procesando…'}` : (btn.dataset.label || btn.innerHTML);
  }
  const showError = (id, msg) => { const el = $(id); el.hidden = !msg; el.innerHTML = msg ? `${I('alert', 18)} <span>${esc(msg)}</span>` : ''; };

  const safeNext = n => (n && n.startsWith('/') && !n.startsWith('//') && !/^\/(ingresar|activar)/.test(n) ? n : null);
  const homeFor = user => (user.role === 'admin' ? '/panel' : '/demo');

  /* ---------------- Ingresar ---------------- */
  App.pages.login = {
    render(view, { query }) {
      const next = safeNext(query.next);
      if (App.auth.user && query.motivo !== 'permiso') { setTimeout(() => App.router.go(next || homeFor(App.auth.user))); return {}; }
      const reason = query.motivo === 'permiso'
        ? `<div class="msg msg--warn">${I('shield', 18)} <span>Tu cuenta no tiene acceso a esa sección. Ingresa con una cuenta del equipo.</span></div>`
        : query.motivo === 'sesion' ? `<div class="msg msg--info">${I('user', 18)} <span>Inicia sesión para continuar.</span></div>` : '';

      view.innerHTML = shell('Ingresar', 'Accede a tu asistente de inventario.', `
        ${reason}
        <form class="auth-form" id="loginForm" novalidate>
          <div class="field"><label for="lgEmail">Correo</label><input id="lgEmail" type="email" autocomplete="username" required placeholder="nombre@correo.com" /></div>
          <div class="field"><label for="lgPass">Contraseña</label><input id="lgPass" type="password" autocomplete="current-password" required /></div>
          <div class="msg msg--error" id="lgError" hidden></div>
          <button class="btn btn--primary btn--block btn--lg" type="submit">Ingresar</button>
        </form>
        <div class="auth-links">
          <a href="#/activar">${I('check', 16)} ¿Recibiste un código de invitación? Activa tu cuenta</a>
          <a href="#/contacto">${I('calendar', 16)} ¿Aún no tienes acceso? Solicita tu demostración</a>
          <a href="#/demo">${I('play', 16)} Ver la vista previa sin cuenta</a>
        </div>`);

      $('#loginForm').addEventListener('submit', async e => {
        e.preventDefault();
        const form = e.target;
        const email = $('#lgEmail').value.trim();
        const pass = $('#lgPass').value;
        if (!email || !pass) return showError('#lgError', 'Escribe tu correo y tu contraseña.');
        showError('#lgError', '');
        setBusy(form, true, 'Ingresando…');
        try {
          const user = await App.auth.login(email, pass);
          toast(`¡Hola, ${user.name.split(' ')[0]}!`);
          App.router.go(next || homeFor(user));
        } catch (err) {
          showError('#lgError', err.message);
          setBusy(form, false);
        }
      });
      $('#lgEmail').focus();
      return { title: 'Ingresar', description: 'Ingresa a Inventelligence.' };
    },
  };

  /* ---------------- Activar cuenta con invitación ---------------- */
  App.pages.activate = {
    render(view, { query }) {
      if (App.auth.user) { setTimeout(() => App.router.go(homeFor(App.auth.user))); return {}; }
      view.innerHTML = shell('Activa tu cuenta', 'Usa el código que te enviamos por WhatsApp después de tu solicitud de demostración.', `
        <form class="auth-form" id="actForm" novalidate>
          <div class="field"><label for="acCode">Código de invitación</label><input id="acCode" required placeholder="INV-XXXXXX" value="${esc(query.codigo || '')}" autocomplete="off" class="mono-input" /></div>
          <div class="field"><label for="acEmail">Correo al que se envió la invitación</label><input id="acEmail" type="email" autocomplete="username" required value="${esc(query.correo || '')}" /></div>
          <div class="field"><label for="acName">Tu nombre</label><input id="acName" autocomplete="name" required /></div>
          <div class="field-row">
            <div class="field"><label for="acPass">Crea una contraseña</label><input id="acPass" type="password" autocomplete="new-password" required minlength="8" /></div>
            <div class="field"><label for="acPass2">Repítela</label><input id="acPass2" type="password" autocomplete="new-password" required /></div>
          </div>
          <p class="form-note left">Mínimo 8 caracteres.</p>
          <div class="msg msg--error" id="acError" hidden></div>
          <button class="btn btn--primary btn--block btn--lg" type="submit">Activar y entrar</button>
        </form>
        <div class="auth-links"><a href="#/ingresar">${I('user', 16)} ¿Ya tienes cuenta? Ingresa</a></div>`);

      $('#acCode').addEventListener('input', e => { e.target.value = e.target.value.toUpperCase(); });
      $('#actForm').addEventListener('submit', async e => {
        e.preventDefault();
        const form = e.target;
        const data = { codigo: $('#acCode').value.trim(), email: $('#acEmail').value.trim(), nombre: $('#acName').value.trim(), password: $('#acPass').value };
        if (!data.codigo || !data.email || !data.nombre) return showError('#acError', 'Completa todos los campos.');
        if (data.password.length < 8) return showError('#acError', 'La contraseña debe tener al menos 8 caracteres.');
        if (data.password !== $('#acPass2').value) return showError('#acError', 'Las contraseñas no coinciden.');
        showError('#acError', '');
        setBusy(form, true, 'Activando…');
        try {
          const user = await App.auth.activate(data);
          toast(`¡Bienvenido, ${user.name.split(' ')[0]}! Tu cuenta está lista.`);
          App.router.go('/demo');
        } catch (err) {
          showError('#acError', err.message);
          setBusy(form, false);
        }
      });
      (query.codigo ? $('#acName') : $('#acCode')).focus();
      return { title: 'Activar cuenta', description: 'Activa tu cuenta de Inventelligence con tu código de invitación.' };
    },
  };

  /* ---------------- Mi cuenta ---------------- */
  App.pages.account = {
    requires: 'cliente',
    render(view) {
      const u = App.auth.user;
      view.innerHTML = shell('Mi cuenta', `${esc(u.name)} · ${esc(u.email)}${u.business ? ' · ' + esc(u.business) : ''}`, `
        <p><span class="tag">${u.role === 'admin' ? 'Equipo (administrador)' : 'Cliente'}</span></p>
        <form class="auth-form" id="pwForm" novalidate>
          <h3>Cambiar contraseña</h3>
          <div class="field"><label for="pwOld">Contraseña actual</label><input id="pwOld" type="password" autocomplete="current-password" required /></div>
          <div class="field-row">
            <div class="field"><label for="pwNew">Nueva contraseña</label><input id="pwNew" type="password" autocomplete="new-password" required /></div>
            <div class="field"><label for="pwNew2">Repítela</label><input id="pwNew2" type="password" autocomplete="new-password" required /></div>
          </div>
          <div class="msg msg--error" id="pwError" hidden></div>
          <button class="btn btn--primary btn--block" type="submit">Guardar nueva contraseña</button>
        </form>
        <div class="auth-links">
          <a href="#/demo">${I('chart', 16)} Ir a mi asistente</a>
          ${u.role === 'admin' ? `<a href="#/panel">${I('target', 16)} Panel de marketing</a>` : ''}
        </div>`);
      $('#pwForm').addEventListener('submit', async e => {
        e.preventDefault();
        const form = e.target;
        const nueva = $('#pwNew').value;
        if (nueva.length < 8) return showError('#pwError', 'La nueva contraseña debe tener al menos 8 caracteres.');
        if (nueva !== $('#pwNew2').value) return showError('#pwError', 'Las contraseñas no coinciden.');
        showError('#pwError', '');
        setBusy(form, true, 'Guardando…');
        try {
          await App.auth.changePassword($('#pwOld').value, nueva);
          toast('Contraseña actualizada.');
          form.reset();
        } catch (err) { showError('#pwError', err.message); }
        setBusy(form, false);
      });
      return { title: 'Mi cuenta' };
    },
  };
})(window.App = window.App || {});
