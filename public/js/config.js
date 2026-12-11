/* ============================================================
   config.js — Configuración general del sitio
   Cambien aquí el número de WhatsApp Business y el correo reales.
   ============================================================ */
(function (App) {
  App.config = {
    brand: 'Inventelligence',
    shortBrand: 'Inventelligence',
    slogan: 'Controla mejor tu inventario, anticipa la demanda y toma decisiones inteligentes con ayuda de la inteligencia artificial.',

    // Número de WhatsApp Business en formato internacional, sin "+" ni espacios.
    // REEMPLAZAR por el número real del proyecto antes de publicar.
    whatsappNumber: '50400000000',
    email: 'contacto@ejemplo.com',
    cities: 'San Pedro Sula y Tegucigalpa',

    // Presupuesto mensual de pauta definido en el apartado 4.6 (US$)
    adBudget: 400,

    // Ruta de la API (servidor local con npm run dev, o función de Vercel)
    apiBase: '/api',
  };
})(window.App = window.App || {});
