/* ============================================================
   server/ai.js — Proveedores de IA generativa
   ollama       → Llama u otro modelo local (gratis, sin internet)
   ollama-cloud → modelos en la nube de Ollama (requiere OLLAMA_API_KEY)
   groq         → Llama en la nube de Groq (requiere GROQ_API_KEY)
   openai       → cualquier API compatible con OpenAI (AI_BASE_URL + AI_API_KEY)
   anthropic    → Claude (requiere ANTHROPIC_API_KEY)
   ============================================================ */
const PROVIDER = (process.env.AI_PROVIDER || 'ollama').toLowerCase();
const API_KEY = process.env.ANTHROPIC_API_KEY || '';
const OLLAMA_KEY = process.env.OLLAMA_API_KEY || '';
const IS_OLLAMA = PROVIDER === 'ollama' || PROVIDER === 'ollama-cloud';
const OLLAMA_URL = (process.env.OLLAMA_URL || (PROVIDER === 'ollama-cloud' ? 'https://ollama.com' : 'http://localhost:11434')).replace(/\/$/, '');

// Proveedores con API compatible con OpenAI (Groq, OpenRouter, etc.)
const OPENAI_BASE = (process.env.AI_BASE_URL || (PROVIDER === 'groq' ? 'https://api.groq.com/openai/v1' : '')).replace(/\/$/, '');
const OPENAI_KEY = process.env.GROQ_API_KEY || process.env.AI_API_KEY || '';
const IS_OPENAI = PROVIDER === 'groq' || PROVIDER === 'openai';

const DEFAULT_MODEL = { ollama: 'llama3.2', 'ollama-cloud': 'gemma4:31b', groq: 'openai/gpt-oss-20b', anthropic: 'claude-haiku-5-5' };
let MODEL = process.env.AI_MODEL || DEFAULT_MODEL[PROVIDER] || '';
let warned = false; // los avisos se muestran una sola vez
const warn = msg => { if (!warned) console.log(msg); warned = true; };
let ready = PROVIDER === 'anthropic' ? Boolean(API_KEY) : IS_OPENAI ? Boolean(OPENAI_KEY && OPENAI_BASE && MODEL) : false;
const ollamaHeaders = () => ({ 'content-type': 'application/json', ...(OLLAMA_KEY ? { authorization: 'Bearer ' + OLLAMA_KEY } : {}) });

const SYSTEM_PROMPT = [
  'Eres Inventelligence, un asistente inteligente de inventario para dueños de pymes en Honduras (ferreterías, farmacias, distribuidoras y minimarkets).',
  'Tu tarea es explicar UNA recomendación de compra en español sencillo, con un tono cercano y práctico, tratando al usuario de "usted".',
  'Reglas obligatorias:',
  '- Usa SOLO las cifras que vienen en los datos. No inventes, no redondees de otra forma y no calcules cifras nuevas.',
  '- No uses fórmulas, términos estadísticos ni la palabra "algoritmo".',
  '- Escribe 2 o 3 párrafos cortos (máximo 110 palabras en total), separados por un salto de línea.',
  '- Explica por qué se recomienda (o no) comprar y qué pasaría si no se actúa.',
  '- Termina recordando que la decisión final es del usuario: puede aprobar, ajustar o rechazar.',
  '- No uses viñetas, títulos ni formato Markdown.',
].join('\n');

const userMessage = datos => 'Datos calculados por el sistema (JSON):\n' + JSON.stringify(datos, null, 2);

// Comprueba que Ollama esté abierto y usa el nombre exacto del modelo instalado
async function checkOllama() {
  if (PROVIDER === 'ollama-cloud' && !OLLAMA_KEY) {
    warn('  ⚠ Falta OLLAMA_API_KEY en .env (créala en https://ollama.com/settings/keys).');
    return false;
  }
  try {
    const res = await fetch(OLLAMA_URL + '/api/tags', { headers: ollamaHeaders() });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const { models = [] } = await res.json();
    const names = models.map(m => m.name);
    let found = names.find(n => n === MODEL || n === MODEL + ':latest');
    if (!found && !MODEL.includes(':')) found = names.find(n => n.split(':')[0] === MODEL);
    if (!found && PROVIDER === 'ollama-cloud') return true; // en la nube se confía en el nombre configurado
    if (!found) {
      warn(`  ⚠ Ollama está abierto, pero no tiene el modelo "${MODEL}". Ejecuta: ollama pull ${MODEL}\n    Modelos instalados: ${names.join(', ') || 'ninguno'}`);
      return false;
    }
    MODEL = found;
    return true;
  } catch (e) {
    if (PROVIDER === 'ollama-cloud') { warn(`  ⚠ No se pudo consultar Ollama Cloud (${e.message}). Revisa OLLAMA_API_KEY.`); return false; }
    warn(`  ⚠ No se pudo conectar con Ollama en ${OLLAMA_URL}. ¿Está abierto? (ejecuta: ollama serve)`);
    return false;
  }
}

async function init() {
  if (IS_OLLAMA) ready = await checkOllama();
  if (IS_OPENAI && !ready) console.log(`  ⚠ Faltan datos para ${PROVIDER}: ${PROVIDER === 'groq' ? 'GROQ_API_KEY' : 'AI_BASE_URL, AI_API_KEY y AI_MODEL'} en .env.`);
  return status();
}

async function ensureReady() {
  if (!ready && IS_OLLAMA) ready = await checkOllama();
  return ready;
}

function status() { return { provider: PROVIDER, ready, model: ready ? MODEL : null }; }

async function explainOllama(datos) {
  const res = await fetch(OLLAMA_URL + '/api/chat', {
    method: 'POST',
    headers: ollamaHeaders(),
    body: JSON.stringify({
      model: MODEL, stream: false, options: { temperature: 0.3 },
      messages: [{ role: 'system', content: SYSTEM_PROMPT }, { role: 'user', content: userMessage(datos) }],
    }),
  });
  if (!res.ok) throw new Error(`Ollama ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const json = await res.json();
  return ((json.message && json.message.content) || '').trim();
}

async function explainAnthropic(datos) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': API_KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: MODEL, max_tokens: 400, system: SYSTEM_PROMPT, messages: [{ role: 'user', content: userMessage(datos) }] }),
  });
  if (!res.ok) throw new Error(`API ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const json = await res.json();
  return (json.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
}

// Modelos que "piensan" antes de responder (gpt-oss, qwen3…): se les pide
// razonar poco, se oculta el razonamiento y se les da más espacio de salida.
function reasoningOptions() {
  const m = MODEL.toLowerCase();
  if (m.includes('gpt-oss')) return { max_tokens: 2000, reasoning_effort: 'low', include_reasoning: false };
  if (m.includes('qwen3') || m.includes('deepseek-r1')) return { max_tokens: 2000, reasoning_format: 'hidden' };
  return {};
}

async function explainOpenAI(datos) {
  const res = await fetch(OPENAI_BASE + '/chat/completions', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: 'Bearer ' + OPENAI_KEY },
    body: JSON.stringify(Object.assign({
      model: MODEL, temperature: 0.3, max_tokens: 400,
      messages: [{ role: 'system', content: SYSTEM_PROMPT }, { role: 'user', content: userMessage(datos) }],
    }, reasoningOptions())),
  });
  if (!res.ok) throw new Error(`${PROVIDER} ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const json = await res.json();
  const text = (json.choices && json.choices[0] && json.choices[0].message && json.choices[0].message.content) || '';
  return text.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
}

const explain = datos => (IS_OLLAMA ? explainOllama(datos) : IS_OPENAI ? explainOpenAI(datos) : explainAnthropic(datos));
const PROVIDER_NAME = { ollama: 'Ollama', 'ollama-cloud': 'Ollama Cloud', groq: 'Groq', openai: 'API compatible con OpenAI', anthropic: 'Claude' };

module.exports = { init, ensureReady, status, explain, providerName: () => PROVIDER_NAME[PROVIDER] || PROVIDER };
