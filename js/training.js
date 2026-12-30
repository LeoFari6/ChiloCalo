// Sezione Sport: settimana, scelta dell'attività e scheda con i dettagli.
import { h, n0, n1 } from './dom.js';
import * as S from './store.js';
import { badge, icon } from './icons.js';
import { SPORTS, LEVELS, FIELDS, burned, byDistance, distance, speed, pace, length, details, vigorous } from './sport.js';
import { plan, ageOf } from './calc.js';
import { fresh, collapse, pop } from './motion.js';
import { openSheet, closeSheet, isClosing, toast, field, number, select, val, rowOf } from './ui.js';

const WEEK_GOAL = 150; // minuti a settimana di attività moderata, OMS per gli adulti
const monday = k => S.shift(k, -((S.fromKey(k).getDay() + 6) % 7));
const mins = m => m < 60 ? `${n0(m)} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`;

export function sportView(app) {
  const list = S.getDay(app.day).workouts, t = app.dayGoal(app.day);
  return [h('h1', {}, 'Sport'), weekCard(app),
    h('section', { class: 'card dayworkouts' }, h('h2', { class: 'cap' }, app.dayName(app.day)),
      h('p', { class: 'small soft' }, !list.length ? 'Nessun allenamento registrato.' : t.bonus ? `+${n0(t.bonus)} kcal all’obiettivo, che diventa ${n0(t.kcal)}.` : `${n0(t.burned)} kcal bruciate, obiettivo invariato.`),
      list.map(w => h('button', { class: 'item', 'data-id': w.id, onclick: () => workoutSheet(app, w.type, w) },
        h('span', { class: 'lead' }, badge(w.type), h('span', {}, SPORTS[w.type].name, h('span', { class: 'small soft block' }, details(w)), w.note && h('span', { class: 'small soft block' }, w.note))), h('span', { class: 'num' }, `${n0(w.kcal)} kcal`)))),
    h('section', { class: 'card' }, h('h2', {}, 'Aggiungi un allenamento'), h('div', { class: 'tiles' }, byUse().map(k =>
      h('button', { class: 'tile', onclick: () => workoutSheet(app, k) }, icon(k), h('span', {}, SPORTS[k].name)))))];
}
// Prima le attività che fai più spesso.
function byUse() {
  const n = {};
  for (const d of Object.values(S.state.days)) for (const w of d.workouts) n[w.type] = (n[w.type] || 0) + 1;
  return Object.keys(SPORTS).sort((a, b) => (n[b] || 0) - (n[a] || 0));
}

function weekCard(app) {
  const from = monday(app.day), now = S.dayKey(), kg = S.lastWeight(), keys = Array.from({ length: 7 }, (_, i) => S.shift(from, i));
  const per = keys.map(k => S.getDay(k).workouts.reduce((a, w) => a + w.min, 0)), all = keys.flatMap(k => S.getDay(k).workouts);
  const max = Math.max(60, ...per), total = per.reduce((a, b) => a + b, 0), eq = all.reduce((a, w) => a + w.min * (vigorous(w, kg) ? 2 : 1), 0);
  const adult = ageOf(S.state.profile) >= 18, pct = Math.min(100, Math.round(eq / WEEK_GOAL * 100)), day = d => S.fromKey(d).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' });
  const km = ['run', 'walk', 'hike', 'bike', 'swim'].map(k => [k, all.filter(w => w.type === k).reduce((a, w) => a + distance(w), 0)]).filter(x => x[1]);
  return h('section', { class: 'card' },
    h('div', { class: 'row daynav' }, h('button', { 'aria-label': 'Settimana precedente', onclick: () => app.setDay(S.shift(app.day, -7)) }, '‹'),
      h('h2', {}, from === monday(now) ? 'Questa settimana' : `${day(from)} – ${day(keys[6])}`),
      h('button', { 'aria-label': 'Settimana successiva', disabled: from >= monday(now), onclick: () => { const k = S.shift(app.day, 7); app.setDay(k > now ? now : k); } }, '›')),
    h('div', { class: 'week' }, keys.map((k, i) => {
      const p = Math.round(per[i] / max * 100), d = S.fromKey(k);
      return h('button', { 'aria-pressed': String(k === app.day), disabled: k > now, 'aria-label': `${d.toLocaleDateString('it-IT', { weekday: 'long' })}: ${per[i]} minuti`, onclick: () => k !== app.day && app.setDay(k) },
        h('span', { class: 'num' }, per[i] || ''), h('span', { class: 'col' }, h('i', { style: `height:${p}%`, 'data-key': `week-${i}`, 'data-kind': 'height', 'data-from': 0, 'data-to': p })),
        h('span', { class: 'small' }, d.toLocaleDateString('it-IT', { weekday: 'short' })));
    })),
    h('p', { class: 'weeksum' }, h('strong', { class: 'num' }, mins(total)), ` in ${all.length === 1 ? '1 allenamento' : `${all.length} allenamenti`}, ${n0(all.reduce((a, w) => a + w.kcal, 0))} kcal`),
    km.length ? h('p', { class: 'small soft' }, km.map(([k, d]) => `${SPORTS[k].name} ${n1(d)} km`).join(', ')) : null,
    adult && h('div', { class: 'bar mealbar', 'aria-hidden': 'true' }, h('i', { style: `width:${pct}%;background:var(--sport)`, 'data-key': 'who', 'data-kind': 'width', 'data-from': 0, 'data-to': pct })),
    adult && h('p', { class: 'small soft' }, eq >= WEEK_GOAL ? 'Hai raggiunto i 150 minuti a settimana consigliati dall’OMS.' : `${n0(eq)} dei 150 minuti a settimana consigliati dall’OMS. Quelli intensi valgono doppio.`));
}

/* ---------- scheda ---------- */
function askCount(app, next) {
  // Il livello di attività scelto all'inizio comprende già gli allenamenti: prima di sommarli va deciso come contarli.
  const p = S.state.profile, t = app.goal(), log = plan({ ...p, count: 'log' }, S.lastWeight()).kcal;
  const card = (count, title, text) => h('button', { class: 'ob-card choice', onclick: () => { S.state.profile = { ...p, count }; S.save(); app.render(); next(); } },
    h('span', {}, h('strong', {}, title), h('span', { class: 'small soft' }, text)));
  openSheet('Come conto gli allenamenti?', h('p', { class: 'soft' }, `Il tuo obiettivo di ${n0(t.kcal)} kcal ne comprende già una media. Per non contarli due volte, scegli:`),
    h('div', { class: 'stack' }, card('log', 'Giorno per giorno', `La base diventa ${n0(log)} kcal e ogni allenamento aggiunge le sue calorie.`),
      card('avg', 'Nella media, come ora', `L’obiettivo resta ${n0(t.kcal)} kcal ogni giorno. Gli allenamenti fanno solo da diario.`)),
    h('p', { class: 'small soft' }, 'Potrai cambiare idea nelle Impostazioni, in Modifica profilo.'));
}

function workoutSheet(app, type, old) {
  const p = S.state.profile, t = app.goal(), key = app.day, sp = SPORTS[type], kg = S.lastWeight();
  if (!p.count && !t.custom && p.activity > 1.2) return askCount(app, () => workoutSheet(app, type, old));
  let level = old?.level ?? 1, manual = !!old, pool = old?.pool || lastPool();
  const err = h('p', { class: 'small err', role: 'alert' }), out = h('p', { class: 'readout', role: 'status' });
  const min = number({ min: 1, max: 1440, step: 1, required: true, value: old?.min || 30, inputmode: 'numeric' });
  const kcal = number({ min: 1, max: 5000, step: 1, required: true, value: old?.kcal || '', inputmode: 'numeric' });
  const extra = Object.fromEntries(sp.fields.map(f => [f, number({ max: FIELDS[f][1], step: f === 'km' ? 'any' : 1, inputmode: f === 'km' ? 'decimal' : 'numeric', value: old?.[f] || '', placeholder: '0' })]));
  const kind = sp.kinds && select([['', 'Non specificato'], ...sp.kinds.map(k => [k, k])], old?.kind || '');
  const note = h('input', { maxlength: 200, value: old?.note || '', placeholder: 'es. gambe pesanti, buon ritmo' });

  const read = () => S.cleanWorkout({ type, level, pool, min: val(min), kcal: val(kcal), kind: kind?.value, note: note.value.trim(), ...Object.fromEntries(Object.entries(extra).map(([f, i]) => [f, val(i)])) });
  const update = () => {
    const w = read(), real = byDistance(w);
    if (!manual) kcal.value = w.min ? burned(w, kg) : '';
    const text = [type === 'swim' && length(w), pace(w)].filter(Boolean).join(', ');
    if (out.textContent !== text) { out.textContent = text; if (text) pop(out); }
    levelBox.classList.toggle('fold', real); levelBox.inert = real;
    err.textContent = '';
  };
  const change = () => { manual = false; update(); };
  const seg = (opts, cur, set) => { const bs = opts.map(([v, l]) => h('button', { type: 'button', 'aria-pressed': String(v === cur), onclick: () => { set(v); bs.forEach((b, i) => b.setAttribute('aria-pressed', String(opts[i][0] === v))); change(); } }, l)); return h('div', { class: 'seg' }, bs); };
  const levelBox = h('div', { class: 'levelbox' }, h('div', {}, h('div', { class: 'seglabel' }, 'Intensità'), seg(LEVELS.map((l, i) => [i, l]), level, v => { level = v; })));
  // Numero grande con − e +, più scorciatoie.
  const stepper = (input, step, quick, unit) => {
    const add = n => { input.value = Math.max(Number(input.min) || 0, Math.min(Number(input.max), Math.round((val(input) + n) * 100) / 100)); pop(input); change(); };
    return h('div', { class: 'stepper' }, h('div', { class: 'ob-num' }, h('button', { type: 'button', 'aria-label': 'Diminuisci', onclick: () => add(-step) }, '−'), h('label', { class: 'ob-big' }, input, h('span', { class: 'soft' }, unit)),
      h('button', { type: 'button', 'aria-label': 'Aumenta', onclick: () => add(step) }, '+')), h('div', { class: 'quick' }, quick.map(n => h('button', { type: 'button', onclick: () => add(n) }, `+${n1(n)}`))));
  };
  const main = { laps: () => [stepper(extra.laps, 1, [4, 10, 20], 'vasche'), h('div', {}, h('div', { class: 'seglabel' }, 'Lunghezza della vasca'), seg([[25, '25 m'], [50, '50 m']], pool, v => { pool = v; }))],
    km: () => [stepper(extra.km, type === 'bike' ? 1 : 0.5, type === 'bike' ? [5, 10, 20] : [1, 2, 5], 'km')], sets: () => [stepper(extra.sets, 1, [3, 5, 10], 'serie')], rounds: () => [stepper(extra.rounds, 1, [3, 5], 'round')] };
  [min, ...Object.values(extra)].forEach(i => i.addEventListener('input', change));
  kcal.addEventListener('input', () => { manual = true; });

  openSheet([badge(type), sp.name], h('form', { class: 'stack', onsubmit: e => {
    e.preventDefault();
    if (isClosing()) return;
    const w = { ...read(), ...(old && { id: old.id }) };
    if (sp.max && speed(w) > sp.max) { err.textContent = `${pace(w)} è troppo veloce per ${sp.name.toLowerCase()}: controlla distanza e durata.`; return; }
    if (!p.count && !t.custom) S.state.profile = { ...p, count: 'log', daily: 1.2 };
    S.editDay(key, d => { d.workouts = old ? d.workouts.map(x => x.id === old.id ? w : x) : [...d.workouts, w]; });
    closeSheet(); app.render(); fresh(rowOf(w)); rowOf(w)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    toast(old ? 'Allenamento aggiornato' : `${sp.name}: ${n0(w.kcal)} kcal registrate`);
  } }, sp.fields[0] && main[sp.fields[0]](), out, levelBox,
    h('div', { class: 'two' }, field('Durata (minuti)', min), field('Calorie bruciate', kcal)),
    extra.up && field(FIELDS.up[0], extra.up), kind && field(sp.label, kind), field('Nota (facoltativa)', note), err,
    h('p', { class: 'small soft' }, t.custom ? 'Il tuo obiettivo è quello indicato dal nutrizionista: l’allenamento viene registrato ma non lo modifica.' : p.count === 'avg' ? 'Gli allenamenti sono già compresi nella media: l’obiettivo non cambia.' : 'Le calorie sono una stima. Se hai un orologio, scrivi le sue calorie attive, non quelle totali.'),
    h('button', { class: 'primary' }, old ? 'Salva' : 'Aggiungi'),
    old && h('button', { type: 'button', class: 'danger', onclick: () => {
      const at = S.getDay(key).workouts.findIndex(x => x.id === old.id);
      if (at < 0) return;
      S.editDay(key, d => d.workouts.splice(at, 1)); closeSheet(); collapse(rowOf(old), app.render);
      toast('Allenamento eliminato', () => { S.editDay(key, d => d.workouts.splice(at, 0, old)); app.render(); fresh(rowOf(old)); });
    } }, 'Elimina')));
  update();
}
// Ricorda la vasca usata l'ultima volta.
function lastPool() {
  for (const k of Object.keys(S.state.days).sort().reverse()) { const w = S.state.days[k].workouts.findLast(x => x.type === 'swim'); if (w) return w.pool; }
  return 25;
}
