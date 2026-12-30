// Tutto resta in localStorage. La chiave API sta in una voce separata, così non finisce nei backup.
import { SPORTS, FIELDS } from './sport.js';
const DATA = 'chilocalo.data', AI = 'chilocalo.ai';
// L'app prima si chiamava Forchetta: sposta una volta sola i dati già salvati.
for (const [old, now] of [['forchetta.data', DATA], ['forchetta.ai', AI]]) {
  const v = localStorage.getItem(old);
  if (v !== null) { if (localStorage.getItem(now) === null) localStorage.setItem(now, v); localStorage.removeItem(old); }
}
export const MEALS = { colazione: 'Colazione', pranzo: 'Pranzo', cena: 'Cena', spuntini: 'Spuntini' };
export const MODELS = {
  gemini: [['gemini-flash-latest', 'Gemini Flash (anche gratis)']],
  claude: [['claude-haiku-5-5', 'Claude Haiku 5.5 (economico)'], ['claude-opus-5-6', 'Claude Opus 5.6 (più potente, più caro)']],
};

export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const fromKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const shift = (k, n) => { const d = fromKey(k); d.setDate(d.getDate() + n); return dayKey(d); };

const num = (v, max = 10000) => { const x = Number(v); return Number.isFinite(x) ? Math.min(max, Math.max(0, x)) : 0; };
const DATE = /^\d{4}-\d{2}-\d{2}$/;
export function cleanWorkout(w) {
  const type = Object.hasOwn(SPORTS, w?.type) ? w.type : 'other', sp = SPORTS[type];
  const out = { id: crypto.randomUUID(), type, level: [0, 1, 2].includes(w?.level) ? w.level : 1, min: Math.round(num(w?.min, 1440)), kcal: Math.round(num(w?.kcal, 5000)) };
  for (const f of sp.fields) { const v = num(w?.[f], FIELDS[f][1]); if (v) out[f] = f === 'km' ? Math.round(v * 100) / 100 : Math.round(v); }
  if (type === 'swim') out.pool = w?.pool === 50 ? 50 : 25;
  if (sp.kinds?.includes(w?.kind)) out.kind = w.kind;
  if (w?.note) out.note = String(w.note).slice(0, 200);
  return out;
}
export const cleanItem = i => ({
  id: crypto.randomUUID(), name: String(i?.name || 'Alimento').slice(0, 120),
  g: num(i?.g), kcal: num(i?.kcal), c: num(i?.c, 2000), p: num(i?.p, 2000), f: num(i?.f, 2000),
});
export function cleanProfile(p) {
  if (!p || typeof p !== 'object') return null;
  const year = new Date().getFullYear();
  const out = {
    sex: p.sex === 'm' ? 'm' : 'f', year: num(p.year, year), height: num(p.height, 250),
    activity: [1.2, 1.375, 1.55, 1.725].includes(Number(p.activity)) ? Number(p.activity) : 1.375,
    goal: ['lose', 'keep', 'gain'].includes(p.goal) ? p.goal : 'keep', custom: num(p.custom, 6000), water: num(p.water, 5) >= 0.5 ? num(p.water, 5) : 0,
    // Allenamenti: 'avg' compresi nella media settimanale, 'log' contati giorno per giorno, '' da decidere.
    count: ['avg', 'log'].includes(p.count) ? p.count : '', daily: [1.2, 1.3, 1.45].includes(Number(p.daily)) ? Number(p.daily) : 1.2,
  };
  return out.year >= year - 110 && out.height >= 100 ? out : null;
}
function clean(raw) {
  const s = { v: 1, profile: cleanProfile(raw?.profile), days: {}, weights: {}, body: {} };
  for (const [k, d] of Object.entries(raw?.days || {})) {
    if (!DATE.test(k)) continue;
    const day = { water: num(d?.water, 40), workouts: Array.isArray(d?.workouts) ? d.workouts.slice(0, 20).map(cleanWorkout) : [] };
    for (const m in MEALS) day[m] = Array.isArray(d?.[m]) ? d[m].slice(0, 200).map(cleanItem) : [];
    s.days[k] = day;
  }
  for (const [k, w] of Object.entries(raw?.weights || {})) if (DATE.test(k) && num(w, 400) >= 25) s.weights[k] = num(w, 400);
  // Composizione corporea facoltativa: percentuale di grasso e chili di muscolo, legati al peso dello stesso giorno.
  for (const [k, b] of Object.entries(raw?.body || {})) if (s.weights[k]) {
    const fat = num(b?.fat, 75), muscle = num(b?.muscle, 150);
    if (fat || muscle) s.body[k] = { fat, muscle };
  }
  return s;
}
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };

export let state = clean(read(DATA));
export const save = () => localStorage.setItem(DATA, JSON.stringify(state));
export const emptyDay = () => ({ water: 0, workouts: [], colazione: [], pranzo: [], cena: [], spuntini: [] });
export const getDay = k => state.days[k] || emptyDay();
export const editDay = (k, fn) => { fn(state.days[k] ||= emptyDay()); save(); };
export const lastWeight = () => { const k = Object.keys(state.weights).sort().at(-1); return k ? state.weights[k] : null; };
export function setMeasure(k, weight, { fat = 0, muscle = 0 } = {}) {
  state.weights[k] = weight;
  if (fat || muscle) state.body[k] = { fat, muscle }; else delete state.body[k];
  save();
}
export function removeMeasure(k) { delete state.weights[k]; delete state.body[k]; save(); }
export const exportData = () => JSON.stringify(state, null, 2);
export function importData(text) {
  const raw = JSON.parse(text);
  if (!raw || raw.v !== 1 || typeof raw.days !== 'object') throw new Error('Il file non è un backup di ChiloCalo.');
  state = clean(raw); save();
}
export function wipe() { localStorage.removeItem(DATA); localStorage.removeItem(AI); state = clean(null); }

export function getAI() {
  const a = read(AI) || {};
  const provider = MODELS[a.provider] ? a.provider : 'gemini';
  const model = MODELS[provider].some(m => m[0] === a.model) ? a.model : MODELS[provider][0][0];
  return { provider, model, key: typeof a.key === 'string' ? a.key : '' };
}
export const setAI = a => localStorage.setItem(AI, JSON.stringify(a));
export const clearKey = () => localStorage.removeItem(AI);

// Alimenti già usati, dal più recente, riportati a 100 g.
export function recentFoods() {
  const seen = new Map();
  for (const k of Object.keys(state.days).sort().reverse())
    for (const m in MEALS) for (const i of state.days[k][m])
      if (i.g > 0 && !seen.has(i.name.toLowerCase())) {
        const r = 100 / i.g;
        seen.set(i.name.toLowerCase(), { name: i.name, portion: i.g, kcal: i.kcal * r, c: i.c * r, p: i.p * r, f: i.f * r });
      }
  return [...seen.values()].slice(0, 60);
}
