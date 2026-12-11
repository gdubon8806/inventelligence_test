/* ============================================================
   components/layout.js — Encabezado, menú móvil, pie de página,
   botón flotante de WhatsApp y animaciones de aparición.
   ============================================================ */
(function (App) {
  const { $, $$, waLink } = App.utils;

  function renderFooter() {
    const C = App.content;
    $('#footerSegments').innerHTML = C.segments.map(s => `<li><a href="#/${s.slug}">${s.name}</a></li>`).join('');
    $('#footerPosts').innerHTML = C.blog.slice(0, 3).map(p => `<li><a href="#/blog/${p.slug}">${p.title}</a></li>`).join('');
    $('#footerWa').href = waLink('Hola, quiero información sobre Inventelligence.');
    $('#footerMail').href = 'mailto:' + App.config.email;
    $('#footerMail').innerHTML = App.icon('mail', 16) + ' ' + App.config.email;
    $('#footerWa').innerHTML = App.icon('chat', 16) + ' WhatsApp Business';
    $('#footerCity').innerHTML = App.icon('pin', 16) + ' ' + App.config.cities;
    $('#year').textContent = new Date().getFullYear();
  }

  function initMenu() {
    $('#menuToggle').addEventListener('click', () => {
      const open = document.body.classList.toggle('menu-open');
      $('#menuToggle').setAttribute('aria-expanded', open);
    });
    window.addEventListener('scroll', () => {
      document.body.classList.toggle('scrolled', window.scrollY > 10);
    }, { passive: true });
  }

  function initWhatsapp() {
    const btn = $('#waFloat');
    btn.href = waLink('Hola, quiero información sobre Inventelligence.');
    btn.innerHTML = App.icon('chat', 26) + '<span>¿Dudas? Escríbenos</span>';
  }

  // Aparición suave de los bloques al hacer scroll
  let observer = null;
  function revealOnScroll() {
    if (!('IntersectionObserver' in window)) {
      $$('.reveal').forEach(el => el.classList.add('visible'));
      return;
    }
    if (!observer) {
      observer = new IntersectionObserver(entries => {
        entries.forEach(en => {
          if (en.isIntersecting) { en.target.classList.add('visible'); observer.unobserve(en.target); }
        });
      }, { threshold: 0.12 });
    }
    $$('.reveal:not(.visible)').forEach(el => observer.observe(el));
  }

  // Encabezado según la sesión: "Ingresar" o el menú del usuario
  function renderUser(user) {
    $('#navLogin').hidden = !!user;
    $('#userMenu').hidden = !user;
    const cta = $('#navCta');
    if (user) {
      cta.href = user.role === 'admin' ? '#/panel' : '#/demo';
      cta.textContent = user.role === 'admin' ? 'Panel de marketing' : 'Mi asistente';
      $('#userAvatar').textContent = user.name.trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
      $('#userName').textContent = user.name.split(' ')[0];
      $('#userMenuPanel').innerHTML = `
        <div class="user-menu__info"><strong>${App.utils.esc(user.name)}</strong><span>${App.utils.esc(user.email)}</span><span class="tag tag--sm">${user.role === 'admin' ? 'Equipo' : 'Cliente'}</span></div>
        <a href="#/demo" role="menuitem">${App.icon('chart', 16)} Mi asistente</a>
        <a href="#/historial" role="menuitem">${App.icon('clock', 16)} Mis análisis</a>
        ${user.role === 'admin' ? `<a href="#/panel" role="menuitem">${App.icon('target', 16)} Panel de marketing</a><a href="#/panel?tab=accesos" role="menuitem">${App.icon('user', 16)} Accesos de clientes</a>` : ''}
        <a href="#/cuenta" role="menuitem">${App.icon('shield', 16)} Mi cuenta</a>
        <button type="button" id="logoutBtn" role="menuitem">${App.icon('back', 16)} Cerrar sesión</button>`;
      $('#logoutBtn').onclick = async () => {
        closeUserMenu();
        await App.auth.logout();
        App.utils.toast('Sesión cerrada.', 'info');
        App.router.go('/');
      };
    } else {
      cta.href = '#/contacto';
      cta.textContent = 'Solicitar demo gratis';
    }
  }

  function closeUserMenu() {
    $('#userMenu').classList.remove('open');
    $('#userMenuBtn').setAttribute('aria-expanded', 'false');
  }

  function initUserMenu() {
    $('#userMenuBtn').addEventListener('click', e => {
      e.stopPropagation();
      const open = $('#userMenu').classList.toggle('open');
      $('#userMenuBtn').setAttribute('aria-expanded', open);
    });
    document.addEventListener('click', e => { if (!e.target.closest('#userMenu')) closeUserMenu(); });
    $('#userMenuPanel').addEventListener('click', e => { if (e.target.closest('a')) closeUserMenu(); });
    App.auth.onChange(renderUser);
    renderUser(App.auth.user);
  }

  function init() {
    renderFooter();
    initMenu();
    initWhatsapp();
    initUserMenu();
  }

  App.layout = { init, revealOnScroll };
})(window.App = window.App || {});
