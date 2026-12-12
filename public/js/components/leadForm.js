/* ============================================================
   components/leadForm.js — Formulario "Solicitar demostración"
   Es la conversión principal del plan de marketing (4.3, 4.6).
   Cada envío se guarda como lead con su origen (Meta, TikTok,
   orgánico…) para medir leads, conversión y CPA.
   ============================================================ */
(function (App) {
  const { $, esc, uid, toast, waLink } = App.utils;

  const BUSINESS_TYPES = ['Ferretería', 'Farmacia', 'Distribuidora', 'Minimarket / tienda de conveniencia', 'Otro'];
  const CITIES = ['San Pedro Sula', 'Tegucigalpa', 'Otra ciudad'];

  function render({ id = 'leadForm', segment = '', title = 'Solicita tu demostración gratuita', subtitle = 'Te mostramos el asistente funcionando con tus propios datos. Te contactamos por WhatsApp el mismo día hábil.' } = {}) {
    const typeOptions = BUSINESS_TYPES.map(t =>
      `<option ${segment && t.toLowerCase().startsWith(segment.slice(0, 5)) ? 'selected' : ''}>${t}</option>`).join('');
    return `
      <div class="lead-card" id="${id}-wrap">
        <div class="lead-card__head">
          <h3>${esc(title)}</h3>
          <p>${esc(subtitle)}</p>
        </div>
        <form class="lead-form" id="${id}" novalidate>
          <div class="field">
            <label for="${id}-nombre">Tu nombre *</label>
            <input id="${id}-nombre" name="nombre" autocomplete="name" required maxlength="80" placeholder="Ej. Carlos Martínez" />
          </div>
          <div class="field">
            <label for="${id}-negocio">Nombre del negocio *</label>
            <input id="${id}-negocio" name="negocio" autocomplete="organization" required maxlength="80" placeholder="Ej. Ferretería El Progreso" />
          </div>
          <div class="field-row">
            <div class="field">
              <label for="${id}-tipo">Tipo de negocio *</label>
              <select id="${id}-tipo" name="tipo" required>
                <option value="">Selecciona…</option>${typeOptions}
              </select>
            </div>
            <div class="field">
              <label for="${id}-ciudad">Ciudad</label>
              <select id="${id}-ciudad" name="ciudad">${CITIES.map(c => `<option>${c}</option>`).join('')}</select>
            </div>
          </div>
          <div class="field">
            <label for="${id}-telefono">WhatsApp *</label>
            <input id="${id}-telefono" name="telefono" type="tel" autocomplete="tel" required placeholder="Ej. 9876-5432" />
          </div>
          <details class="field-more">
            <summary>Agregar más datos (opcional)</summary>
            <div class="field">
              <label for="${id}-correo">Correo</label>
              <input id="${id}-correo" name="correo" type="email" autocomplete="email" placeholder="nombre@correo.com" />
            </div>
            <div class="field">
              <label for="${id}-productos">¿Cuántos productos distintos manejas?</label>
              <select id="${id}-productos" name="productos">
                <option value="">Prefiero no decir</option><option>Menos de 100</option><option>100 a 500</option><option>500 a 1,000</option><option>Más de 1,000</option>
              </select>
            </div>
            <div class="field">
              <label for="${id}-mensaje">¿Qué te gustaría resolver?</label>
              <textarea id="${id}-mensaje" name="mensaje" rows="3" maxlength="500" placeholder="Ej. Se me agotan productos y no sé cuánto pedir."></textarea>
            </div>
          </details>
          <label class="check">
            <input type="checkbox" name="acepto" required />
            <span>Acepto que me contacten por WhatsApp para agendar la demostración.</span>
          </label>
          <button class="btn btn--primary btn--block" type="submit">${App.icon('calendar', 18)} Solicitar demostración gratuita</button>
          <p class="form-note">Sin costo y sin compromiso. Tus datos solo se usan para contactarte.</p>
        </form>
      </div>`;
  }

  function validPhone(raw) {
    const digits = raw.replace(/\D/g, '');
    return digits.length === 8 || (digits.length === 11 && digits.startsWith('504'));
  }

  function setError(input, message) {
    const field = input.closest('.field') || input.closest('.check');
    field.classList.toggle('has-error', !!message);
    let msg = field.querySelector('.field-error');
    if (message) {
      if (!msg) { msg = document.createElement('span'); msg.className = 'field-error'; field.appendChild(msg); }
      msg.textContent = message;
    } else if (msg) msg.remove();
  }

  function bind(id = 'leadForm') {
    const form = $('#' + id);
    if (!form) return;

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form));
      let ok = true;
      const check = (name, cond, msg) => {
        const input = form.elements[name];
        setError(input, cond ? '' : msg);
        if (!cond) ok = false;
      };
      check('nombre', (data.nombre || '').trim().length >= 2, 'Escribe tu nombre.');
      check('negocio', (data.negocio || '').trim().length >= 2, 'Escribe el nombre de tu negocio.');
      check('tipo', !!data.tipo, 'Selecciona el tipo de negocio.');
      check('telefono', validPhone(data.telefono || ''), 'Escribe un número de 8 dígitos.');
      if (data.correo) check('correo', /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.correo), 'Revisa el correo.');
      check('acepto', !!data.acepto, 'Necesitamos tu permiso para contactarte.');
      if (!ok) { form.querySelector('.has-error input, .has-error select')?.focus(); return; }

      const lead = {
        id: uid(),
        fecha: new Date().toISOString(),
        nombre: data.nombre.trim(),
        negocio: data.negocio.trim(),
        tipo: data.tipo,
        ciudad: data.ciudad,
        telefono: data.telefono.trim(),
        correo: (data.correo || '').trim(),
        productos: data.productos || '',
        mensaje: (data.mensaje || '').trim(),
        origen: App.analytics.currentSource(),
        pagina: App.router.parse().path,
        estado: 'nuevo',
      };
      // Con servidor, el lead se guarda en la base del equipo; con doble clic, en este navegador
      const btn = form.querySelector('button[type=submit]');
      if (App.auth.online) {
        btn.disabled = true;
        try {
          await App.auth.api('/leads', { method: 'POST', body: lead });
        } catch (err) {
          btn.disabled = false;
          let box = form.querySelector('.form-error');
          if (!box) { box = document.createElement('div'); box.className = 'msg msg--error form-error'; btn.before(box); }
          box.textContent = err.status === 0 || !err.status ? 'No pudimos enviar tu solicitud. Escríbenos por WhatsApp.' : err.message;
          return;
        }
      } else {
        App.store.update('leads', [], list => [lead, ...list]);
      }

      const waText = `Hola, soy ${lead.nombre} de ${lead.negocio} (${lead.tipo}). Acabo de solicitar una demostración de Inventelligence.`;
      $('#' + id + '-wrap').innerHTML = `
        <div class="lead-success">
          <div class="lead-success__icon">${App.icon('check', 30)}</div>
          <h3>¡Listo, ${esc(lead.nombre.split(' ')[0])}!</h3>
          <p>Recibimos tu solicitud. Te escribiremos por WhatsApp el mismo día hábil para agendar tu demostración.</p>
          <a class="btn btn--wa btn--block" href="${waLink(waText)}" target="_blank" rel="noopener">${App.icon('chat', 18)} Escribirnos ahora por WhatsApp</a>
          <a class="btn btn--ghost btn--block" href="#/demo">Mientras tanto, prueba la demo</a>
        </div>`;
      toast('Solicitud enviada. ¡Gracias!');
    });

    form.addEventListener('input', e => {
      if (e.target.closest('.has-error')) setError(e.target, '');
    });
  }

  App.leadForm = { render, bind };
})(window.App = window.App || {});
