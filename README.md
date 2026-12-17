# Inventelligence: asistente inteligente de inventario

Proyecto de 774 Tecnologías Emergentes, CEUTEC San Pedro Sula, Grupo 4.

Inventelligence le dice a una pyme **qué comprar, cuánto y cuándo**, y le explica por qué con inteligencia artificial. La decisión siempre es del usuario.

- **Frontend:** HTML, CSS y JavaScript puro (carpeta `public/`).
- **Backend:** Node.js en funciones de **Vercel** (carpetas `api/` y `lib/`).
- **Base de datos:** **Google Firestore**.
- **IA:** **Ollama** (Ollama Cloud en Vercel; Ollama local en tu computadora).

La guía completa de configuración (Firebase, Ollama y Vercel) está en el documento que acompaña este proyecto. Abajo va el resumen.

---

## Correrlo en tu computadora

Requiere [Node.js](https://nodejs.org) 18 o superior.

```bash
npm install          # instala firebase-admin (solo hace falta una vez)
cp .env.example .env # luego edita .env con tus datos
npm run dev          # abre http://localhost:3000
```

- **Sin credenciales de Firebase**, el proyecto usa un archivo local (`.data/db.json`). Sirve para probar sin configurar nada.
- **Con credenciales de Firebase** en `.env`, usa Firestore, igual que en Vercel.
- **IA local:** con Ollama instalado y `ollama pull llama3.2`, deja `AI_PROVIDER=ollama`.
- **IA en la nube:** `AI_PROVIDER=ollama-cloud` y `OLLAMA_API_KEY=...` (la clave se crea en https://ollama.com/settings/keys).

Cuenta del equipo, que se crea la primera vez: `equipo@inventelligence.hn` / `Inventelligence2026`. Cámbiala con `ADMIN_PASSWORD` antes de publicar.

Abrir `public/index.html` con doble clic también funciona, pero solo para la landing y la vista previa de la demo.

---

## Desplegar en Vercel (resumen)

1. Sube el proyecto a un repositorio de GitHub (sin `.env` ni `node_modules`; ya están en `.gitignore`).
2. En Vercel: **Add New → Project**, importa el repositorio y deja el preset **Other**. `vercel.json` ya indica que el sitio está en `public/` y que la API es `api/index.js`.
3. En **Settings → Environment Variables** agrega:

| Variable | Valor |
|---|---|
| `FIREBASE_SERVICE_ACCOUNT` | El contenido completo del JSON de la cuenta de servicio de Firebase |
| `AI_PROVIDER` | `ollama-cloud` |
| `OLLAMA_API_KEY` | Tu clave de Ollama Cloud |
| `AI_MODEL` | Opcional (por defecto `gemma4:31b`) |
| `ADMIN_EMAIL` y `ADMIN_PASSWORD` | La cuenta del equipo |

4. Despliega. Abre `https://<tu-proyecto>.vercel.app/api/salud`: debe responder `"db":"firestore"` e `"iaDisponible":true`.

En Vercel no puede usarse Ollama local, porque no hay una computadora tuya detrás; por eso allí se usa **Ollama Cloud**.

---

## Estructura

```
public/                  Lo que ve el navegador (Vercel lo sirve tal cual)
  index.html
  css/                   Estilos por sección
  js/
    core/                utils, store, auth, router, seo, analytics
    data/                textos del sitio y datos de ejemplo
    inventory/           csv, forecast, explain, ai, ar (realidad aumentada)
    components/          íconos, gráficos, formulario, menú
    pages/               home, segment, blog, demo, history, admin, auth
    vendor/              qrcode.js (MIT) y jsQR.js (Apache-2.0)
  data/                  CSV de ejemplo y plantilla
api/index.js             Función de Vercel: recibe todas las rutas /api/*
lib/
  app.js                 La API: rutas, permisos, validaciones
  auth.js                Contraseñas, sesiones, invitaciones, límites de intentos
  ai.js                  Proveedores de IA (Ollama local, Ollama Cloud y otros)
  env.js                 Lee .env en tu computadora
  db/index.js            Elige Firestore o el archivo local
  db/firestore.js        Firestore (firebase-admin)
  db/local.js            Archivo .data/db.json para pruebas
server/dev.js            Servidor para tu computadora (npm run dev)
vercel.json              Configuración de Vercel
firestore.rules          Reglas de Firestore: bloquea el acceso directo desde navegadores
.env.example             Variables de configuración
```

### Qué guarda Firestore

| Colección | Contenido |
|---|---|
| `users` | Cuentas del equipo y de los clientes |
| `users/{id}/analyses` | Cada análisis (predicción): archivo, fecha, productos, parámetros, resultados y decisiones |
| `users/{id}/orders` | Órdenes de compra guardadas |
| `sessions` | Sesiones activas (solo el hash del token) |
| `invites` | Códigos de invitación |
| `leads` | Solicitudes de demostración |
| `kpis` | Datos de marketing por mes |
| `traffic` | Visitas del sitio por mes, origen y página |
| `limits` | Contadores de intentos (protección contra fuerza bruta) |

---

## Funciones principales

- **Landing y SEO:** página principal, páginas por segmento, blog, preguntas frecuentes, formulario de demostración y WhatsApp.
- **Asistente:** carga de CSV, validación, pronóstico, riesgos, explicación con IA, aprobar, ajustar o rechazar, y orden de compra (CSV e impresión).
- **Mis análisis (`#/historial`):** historial de cada predicción con archivo, fecha, resultados, decisiones y parámetros. Permite reabrir un análisis, descargar sus resultados o eliminarlo, y muestra las órdenes guardadas.
- **Modo bodega (realidad aumentada):** etiquetas QR y escáner con la cámara.
- **Cuentas por invitación:** el visitante solicita la demo, el equipo le da acceso desde el panel y el cliente activa su cuenta.
- **Panel de marketing:** KPIs del plan, leads, accesos, tráfico del sitio, propuesta publicitaria y plan de contenidos.

## Seguridad

- Contraseñas guardadas con scrypt y sal aleatoria.
- Cookie de sesión `HttpOnly` y `SameSite`, con `Secure` en HTTPS.
- Límite de intentos guardado en Firestore, para que funcione aunque Vercel ejecute varias copias de la función.
- Protección CSRF y permisos por rol revisados en el servidor.
- Reglas de Firestore que bloquean todo acceso directo; solo el servidor entra, con la cuenta de servicio.
- Las claves (Firebase, Ollama) solo viven en variables de entorno, nunca en el navegador.
