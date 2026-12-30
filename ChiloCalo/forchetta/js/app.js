import { h, $, n0, n1 } from './dom.js';
import * as S from './store.js';
import { sheet, toast, openSheet, closeSheet, isClosing, field, number, select, val, r1, sure, rowOf } from './ui.js';
import { icon } from './icons.js';
import { sportView } from './training.js';
import { plan, withWorkouts, sum, scale, mealGoals, waterGoal, bmiInfo, fatRange, ageOf, FLOOR } from './calc.js';
import { search } from './foods.js';
import { plate, glass, weekChart, lineChart, bmiScale } from './charts.js';
import { onboarding } from './onboarding.js';
import { morph, slideIn, pop, fresh, collapse, pour, empty, cheer, reveal, forget } from './motion.js';
import { analyze, shrink, testKey } from './ai.js';

const { MEALS } = S;
let view = 'today', day = S.dayKey(), seenToday = day;
const goal = () => plan(S.state.profile, S.lastWeight());
const dayGoal = k => withWorkouts(goal(), S.state.profile, S.getDay(k).workouts);
const ready = () => S.state.profile && S.lastWeight();

/* ---------- navigazione ---------- */
// move: 'left'/'right' quando si cambia sezione o giorno; senza, la pagina si aggiorna sul posto.
function render(move, only) {
  const ok = ready(), main = $('#view');
  $('#tabs').hidden = !ok;
  document.querySelectorAll('#tabs button').forEach(b => b.dataset.view === view ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  main.replaceChildren(...(!ok ? welcome() : { today, sport, progress, settings }[view]()));
  if (!ok) return;
  movePill(); morph(main);
  if (move) { slideIn(only ? main.querySelectorAll(only) : main.children, move === 'left' ? -28 : move === 'right' ? 28 : 0, move === 'up' ? 24 : 0); reveal(main); }
}
function movePill() {
  const b = $('#tabs [aria-current]'), p = $('#pill');
  if (!b) return;
  const first = !p.style.width; // la prima volta compare già al suo posto
  if (first) p.style.transition = 'none';
  p.style.width = `${b.offsetWidth}px`; p.style.transform = `translateX(${b.offsetLeft}px)`;
  if (first) { p.offsetWidth; p.style.transition = ''; }
}
addEventListener('resize', movePill);
const TABS = ['today', 'sport', 'progress', 'settings'];
function open(v) {
  const move = v === view ? null : TABS.indexOf(v) < TABS.indexOf(view) ? 'left' : 'right';
  view = v; render(move); scrollTo(0, 0);
}
$('#tabs').addEventListener('click', e => { const v = e.target.closest('button')?.dataset.view; if (v) open(v); });
document.querySelectorAll('#tabs button').forEach(b => b.prepend(icon(b.dataset.view)));
const dayName = (k, now = S.dayKey()) => k === now ? 'Oggi' : k === S.shift(now, -1) ? 'Ieri' : S.fromKey(k).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
const sport = () => sportView({ day, dayName, goal, dayGoal, render, setDay: k => { const move = k < day ? 'left' : 'right'; day = k; render(move, '.dayworkouts'); } });

/* ---------- profilo ---------- */
const welcome = () => [onboarding(msg => { view = 'today'; forget(); render('up'); scrollTo(0, 0); toast(msg); })];
function profileForm(cta) {
  const p = S.state.profile || {}, y = new Date().getFullYear();
  const sex = select([['f', 'Femmina'], ['m', 'Maschio']], p.sex), year = number({ value: p.year || '', min: y - 110, max: y - 14, step: 1, required: true, placeholder: 'es. 1990' });
  const height = number({ value: p.height || '', min: 100, max: 250, required: true, placeholder: 'cm' });
  const weight = number({ value: S.lastWeight() || '', min: 25, max: 400, required: true, placeholder: 'kg' });
  const act = select([[1.2, 'Sedentaria'], [1.375, 'Leggera (1-3 allenamenti)'], [1.55, 'Moderata (3-5 allenamenti)'], [1.725, 'Intensa (6-7 allenamenti)']], p.activity || 1.375);
  const count = select([['avg', 'Compresi nella media settimanale'], ['log', 'Contati quando li registro']], p.count || 'avg');
  const daily = select([[1.2, 'Sto quasi sempre seduto o seduta'], [1.3, 'Sto in piedi o cammino spesso'], [1.45, 'Faccio un lavoro fisico']], p.daily || 1.2);
  const actBox = h('div'), syncAct = () => actBox.replaceChildren(count.value === 'log' ? field('Movimento quotidiano, senza allenamenti', daily) : field('Attività settimanale', act));
  count.addEventListener('change', syncAct); syncAct();
  const g = select([['lose', 'Perdere peso gradualmente'], ['keep', 'Mantenere il peso'], ['gain', 'Aumentare di peso']], p.goal || 'keep');
  const custom = number({ value: p.custom || '', min: FLOOR.f, max: 6000, placeholder: 'calcolo automatico' });
  const water = number({ value: p.water || '', min: 0.5, max: 5, placeholder: 'calcolo automatico' });
  return h('form', { class: 'stack', onsubmit: e => {
    e.preventDefault();
    S.state.profile = S.cleanProfile({ water: water.value, sex: sex.value, year: year.value, height: height.value, activity: act.value, goal: g.value, custom: custom.value,
      count: count.value === 'avg' && !p.count ? '' : count.value, daily: daily.value });
    if (val(weight) !== S.lastWeight()) S.state.weights[S.dayKey()] = val(weight);
    S.save(); render(); toast('Obiettivo aggiornato');
  } },
    h('div', { class: 'two' }, field('Sesso biologico', sex), field('Anno di nascita', year)),
    h('div', { class: 'two' }, field('Altezza (cm)', height), field('Peso (kg)', weight)),
    field('Obiettivo', g), field('Allenamenti', count), actBox,
    field('Calorie indicate dal tuo nutrizionista (facoltativo)', custom),
    field('Litri d’acqua al giorno indicati dal medico (facoltativo)', water),
    h('button', { class: 'primary' }, cta),
    h('p', { class: 'small soft' }, 'Le stime non sostituiscono un medico o un nutrizionista. In gravidanza, con patologie o disturbi alimentari, segui solo il loro piano.'));
}

/* ---------- oggi ---------- */
function today() {
  const d = S.getDay(day), t = dayGoal(day), all = Object.keys(MEALS).flatMap(m => d[m]), s = sum(all), now = S.dayKey(), quota = mealGoals(t.kcal);
  const label = dayName(day), wg = waterGoal(S.state.profile, d.workouts);
  const go = n => { day = S.shift(day, n); render(n < 0 ? 'left' : 'right', 'h1, .card:not(.macros)'); };
  const macro = (name, v, g, w = r1(Math.min(100, v / g * 100))) => h('div', {}, h('div', { class: 'small soft' }, name), h('div', { class: 'num' }, `${n0(v)} / ${n0(g)} g`),
    h('div', { class: 'bar' }, h('i', { style: `width:${w}%`, 'data-key': name, 'data-kind': 'width', 'data-from': 0, 'data-to': w })));
  const water = n => {
    const before = S.getDay(day).water, k = day;
    S.editDay(k, x => x.water = Math.max(0, Math.min(40, x.water + n)));
    const drunk = S.getDay(k).water, done = () => { render(); pop($('.water .num')); }, glasses = () => document.querySelectorAll('.glass');
    if (n < 0) return empty(glasses()[before - 1], done);
    done();
    if (drunk > before) pour(glasses()[drunk - 1]);
    if (drunk === wg.glasses && before < drunk) { cheer([...glasses()].slice(0, drunk)); toast('Obiettivo d’acqua raggiunto'); }
  };
  return [
    h('div', { class: 'row daynav' }, h('button', { 'aria-label': 'Giorno precedente', onclick: () => go(-1) }, '‹'), h('h1', {}, label),
      h('button', { 'aria-label': 'Giorno successivo', disabled: day >= now, onclick: () => go(1) }, '›')),
    plate(d, t.kcal, t.bonus),
    h('section', { class: 'card macros' }, macro('Carboidrati', s.c, t.c), macro('Proteine', s.p, t.p), macro('Grassi', s.f, t.f)),
    ...Object.entries(MEALS).map(([m, name], _, __, w = r1(Math.min(100, sum(d[m]).kcal / quota[m] * 100))) => h('section', { class: 'card' },
      h('div', { class: 'row' }, h('div', {}, h('h2', {}, h('i', { class: 'dot', style: `background:var(--${m})` }), name),
          h('div', { class: 'small soft quota' }, d[m].length ? `${n0(sum(d[m]).kcal)} di circa ${n0(quota[m])} kcal` : `Circa ${n0(quota[m])} kcal`)),
        h('button', { class: 'add', 'aria-label': `Aggiungi a ${name}`, onclick: () => addSheet(m) }, 'Aggiungi')),
      h('div', { class: 'bar mealbar', 'aria-hidden': 'true' }, h('i', { style: `width:${w}%;background:var(--${m})`, 'data-key': m, 'data-kind': 'width', 'data-from': 0, 'data-to': w })),
      d[m].length ? d[m].map(i => h('button', { class: 'item', 'data-id': i.id, onclick: () => editSheet(m, i) },
        h('span', {}, i.name, i.g ? h('span', { class: 'soft small' }, `  ${n0(i.g)} g`) : null), h('span', { class: 'num' }, `${n0(i.kcal)} kcal`))) : null)),
    h('button', { class: 'card row link', onclick: () => open('sport') }, h('span', {}, h('span', { class: 'h2' }, h('i', { class: 'dot', style: 'background:var(--sport)' }), 'Allenamenti'),
      h('span', { class: 'small soft quota' }, !d.workouts.length ? 'Nessuno registrato' : `${d.workouts.length === 1 ? '1 attività' : `${d.workouts.length} attività`}, ${t.bonus ? `+${n0(t.bonus)} kcal all’obiettivo` : `${n0(t.burned)} kcal, obiettivo invariato`}`)), h('span', { class: 'chev', 'aria-hidden': 'true' }, '›')),
    h('section', { class: 'card' }, h('div', { class: 'row' }, h('div', {}, h('h2', {}, h('i', { class: 'dot', style: 'background:var(--aqua)' }), 'Acqua'), h('div', { class: 'small soft quota' }, `${n1(d.water * 0.2)} di ${n1(wg.glasses * 0.2)} litri`)),
      h('div', { class: 'water' }, h('button', { 'aria-label': 'Togli un bicchiere', disabled: !d.water, onclick: () => water(-1) }, '−'),
        h('span', { class: 'num' }, `${d.water} / ${wg.glasses}`), h('button', { 'aria-label': 'Aggiungi un bicchiere', disabled: d.water >= 40, onclick: () => water(1) }, '+'))),
      h('div', { class: 'glasses', style: `--n:${wg.glasses > 10 ? Math.ceil(wg.glasses / 2) : Math.max(8, wg.glasses)}`, 'aria-hidden': 'true' }, Array.from({ length: Math.max(d.water, wg.glasses) }, (_, i) => glass(i < d.water))),
      h('p', { class: 'small' }, waterHint(d.water, wg.glasses, day === now)),
      h('details', {}, h('summary', { class: 'small' }, 'Come è calcolato'), h('p', { class: 'small soft' }, wg.custom ? 'È la quantità che hai indicato nel profilo.' :
        `Le indicazioni europee (EFSA) sono 2 litri al giorno per le donne e 2,5 per gli uomini, cibo compreso. Tolta la parte che arriva dal cibo, circa un quinto, restano ${n1(wg.base)} litri da bere.${wg.extra ? ` Gli allenamenti di questa giornata aggiungono circa ${n1(wg.extra)} litri.` : ' Ogni ora di allenamento aggiunge circa mezzo litro.'}`),
        h('p', { class: 'small soft' }, 'Ogni bicchiere è da 200 ml; valgono anche tè e tisane. Con il caldo ne serve di più. In gravidanza o allattamento, o con problemi di cuore o reni, segui il medico: puoi inserire la sua quantità in Modifica profilo.'))),
  ];
}
function waterHint(drunk, target, isToday) {
  const left = target - drunk, some = left === 1 ? 'Manca 1 bicchiere' : `Mancano ${left} bicchieri`;
  if (left <= 0) return drunk - target >= 8 ? 'Hai bevuto molto più del necessario: fermati e segui la sete.' : 'Obiettivo raggiunto. Da qui in poi segui la sete.';
  if (!isToday) return `${left === 1 ? 'Mancava 1 bicchiere' : `Mancavano ${left} bicchieri`} all’obiettivo.`;
  const d = new Date(), hour = Math.max(8, d.getHours() + d.getMinutes() / 60), every = Math.round((21 - hour) * 60 / left / 15) * 15;
  if (every < 30) return `${some}. Bevi poco per volta: non serve recuperare tutto insieme.`;
  if (left === 1) return `${some}: bevilo con calma entro le 21.`;
  const hrs = Math.floor(every / 60), min = every % 60;
  return `${some}: circa uno ogni ${[hrs && (hrs === 1 ? 'ora' : `${hrs} ore`), min && `${min} minuti`].filter(Boolean).join(' e ')}, fino alle 21.`;
}
function addItems(meal, items) {
  if (isClosing()) return;
  const added = items.map(S.cleanItem);
  S.editDay(day, d => d[meal].push(...added));
  closeSheet(); render(); added.forEach(i => fresh(rowOf(i))); toast(`Aggiunto a ${MEALS[meal].toLowerCase()}`);
}

// Riga modificabile: cambiando i grammi si ricalcola tutto in proporzione.
function editor(item, onremove) {
  let base = { ...item }, ref = base; // ref: valori di partenza mentre si riscrivono le kcal
  const name = h('input', { value: item.name, 'aria-label': 'Nome', required: true, maxlength: 120 });
  const g = number({ value: Math.round(item.g) || '', placeholder: '–' }), k = number({ value: Math.round(item.kcal) });
  const macros = h('div', { class: 'small soft' });
  const show = () => macros.textContent = `Carboidrati ${n0(base.c)} g, proteine ${n0(base.p)} g, grassi ${n0(base.f)} g`;
  g.addEventListener('input', () => { if (val(g) > 0) { base = ref = scale(base, val(g)); k.value = Math.round(base.kcal); show(); } });
  k.addEventListener('input', () => {
    const r = ref.kcal > 0 && val(k) > 0 ? val(k) / ref.kcal : 1;
    base = { ...ref, kcal: val(k), c: ref.c * r, p: ref.p * r, f: ref.f * r }; show();
  });
  show();
  return { get: () => ({ ...base, name: name.value.trim() || item.name }), el: h('div', { class: 'review' }, name,
    h('div', { class: 'fields' }, field('Grammi', g), field('kcal', k),
      onremove && h('button', { type: 'button', class: 'danger', 'aria-label': `Togli ${item.name}`, onclick: onremove }, 'Togli')), macros) };
}
function editSheet(meal, item) {
  const ed = editor(item), key = day;
  openSheet('Modifica', ed.el, h('div', { class: 'stack' },
    h('button', { class: 'primary', onclick: () => {
      S.editDay(key, d => d[meal] = d[meal].map(i => i.id === item.id ? { ...ed.get(), id: item.id } : i)); closeSheet(); render();
    } }, 'Salva'),
    h('button', { class: 'danger', onclick: () => {
      const at = S.getDay(key)[meal].findIndex(i => i.id === item.id);
      if (at < 0) return;
      S.editDay(key, d => d[meal].splice(at, 1)); closeSheet(); collapse(rowOf(item), render);
      toast('Alimento eliminato', () => { S.editDay(key, d => d[meal].splice(at, 0, item)); render(); fresh(rowOf(item)); });
    } }, 'Elimina')));
}

/* ---------- aggiungi ---------- */
function addSheet(meal, mode = S.getAI().key ? 'photo' : 'search') {
  const modes = { photo: ['Foto', photoPane], search: ['Cerca', searchPane], manual: ['A mano', manualPane] };
  openSheet(MEALS[meal], h('div', { class: 'seg' }, Object.entries(modes).map(([k, [t]]) =>
    h('button', { 'aria-pressed': String(k === mode), onclick: () => addSheet(meal, k) }, t))), modes[mode][1](meal));
}
function searchPane(meal) {
  const recent = S.recentFoods(), box = h('div', { class: 'results' });
  const q = h('input', { type: 'search', placeholder: 'es. petto di pollo', 'aria-label': 'Cerca un alimento' });
  const pick = f => {
    const ed = editor(scale({ ...f, g: 100 }, f.portion));
    openSheet(f.name, ed.el, h('div', { class: 'stack' }, h('button', { class: 'primary', onclick: () => addItems(meal, [ed.get()]) }, 'Aggiungi'),
      h('button', { onclick: () => addSheet(meal, 'search') }, 'Torna alla ricerca')));
  };
  const list = () => {
    const r = search(q.value, recent);
    box.replaceChildren(...(r.length ? r.map(f => h('button', { class: 'item', onclick: () => pick(f) }, h('span', {}, f.name),
      h('span', { class: 'soft small' }, `${n0(f.kcal)} kcal / 100 g`))) : [h('p', { class: 'soft' }, 'Nessun risultato. Puoi inserirlo con “A mano”.')]));
  };
  q.addEventListener('input', list); list();
  return h('div', { class: 'stack' }, q, box);
}
function manualPane(meal) {
  const name = h('input', { required: true, maxlength: 120 }), [g, k, c, p, f] = [{}, { required: true }, {}, {}, {}].map(number);
  return h('form', { class: 'stack', onsubmit: e => { e.preventDefault(); addItems(meal, [{ name: name.value.trim(), g: val(g), kcal: val(k), c: val(c), p: val(p), f: val(f) }]); } },
    field('Nome', name), h('div', { class: 'two' }, field('Calorie (kcal)', k), field('Grammi (facoltativo)', g)),
    h('div', { class: 'macros' }, field('Carboid. (g)', c), field('Proteine (g)', p), field('Grassi (g)', f)), h('button', { class: 'primary' }, 'Aggiungi'));
}
function photoPane(meal) {
  const ai = S.getAI();
  if (!ai.key) return h('div', { class: 'stack' }, h('p', {}, 'Per stimare un piatto da una foto serve la tua chiave API personale. Il resto dell’app funziona anche senza.'),
    h('button', { class: 'primary', onclick: () => { closeSheet(); view = 'settings'; render('right'); $('#ai').scrollIntoView(); } }, 'Inserisci la chiave'));
  const root = h('div', { class: 'stack' });
  const start = err => {
    const file = cam => { const i = h('input', { type: 'file', accept: 'image/*', capture: cam && 'environment', hidden: true });
      i.addEventListener('change', async () => { if (i.files[0]) try { chosen(await shrink(i.files[0])); } catch (e) { start(e.message); } }); return i; };
    const cam = file(true), lib = file(false);
    root.replaceChildren(...(err ? [h('p', { class: 'err', role: 'alert' }, err)] : []), cam, lib,
      h('button', { class: 'primary', onclick: () => cam.click() }, 'Scatta una foto'), h('button', { class: 'secondary', onclick: () => lib.click() }, 'Scegli dalla galleria'),
      h('p', { class: 'small soft' }, `La foto viene inviata a ${ai.provider === 'claude' ? 'Anthropic' : 'Google'} per la stima e non viene salvata nell’app.`));
  };
  const chosen = (img, err, old = '') => {
    const hint = h('input', { value: old, maxlength: 300, placeholder: 'es. 2 cucchiai d’olio, porzione piccola' });
    const go = h('button', { class: 'primary', onclick: async () => {
      go.disabled = true; go.textContent = 'Sto analizzando il piatto…'; pic.classList.add('scan');
      try { const r = await analyze(ai, img, hint.value.trim()); if (root.isConnected) review(img, r); }
      catch (e) { chosen(img, e.message, hint.value); }
    } }, 'Stima le calorie');
    const pic = h('div', { class: 'pic' }, h('img', { class: 'photo', src: img, alt: 'Il tuo piatto' }));
    root.replaceChildren(pic, ...(err ? [h('p', { class: 'err', role: 'alert' }, err)] : []),
      field('Dettagli utili (facoltativo)', hint), go, h('button', { onclick: () => start() }, 'Cambia foto'));
  };
  const review = (img, r) => {
    if (!r.items.length) return start(r.note || 'Non ho riconosciuto cibo in questa foto.');
    const eds = r.items.map(i => { const e = editor(i, () => { if (!eds.includes(e)) return; eds.splice(eds.indexOf(e), 1); collapse(e.el, () => e.el.remove()); save.disabled = !eds.length; }); return e; });
    const save = h('button', { class: 'primary', onclick: () => addItems(meal, eds.map(e => e.get())) }, 'Salva nel diario');
    root.replaceChildren(h('img', { class: 'photo', src: img, alt: 'Il tuo piatto' }), h('div', {}, h('h3', {}, 'Controlla la stima'),
      h('p', { class: 'small soft' }, r.note || 'Le quantità da foto sono approssimative: correggile se sai il peso.')), h('div', {}, eds.map(e => e.el)), save,
      h('button', { onclick: () => start() }, 'Rifai la foto'));
    slideIn(eds.map(e => e.el), 0, 16);
  };
  start(); return root;
}

/* ---------- progressi ---------- */
function progress() {
  const t = goal(), wk = weekChart(k => dayGoal(k).kcal);
  return [h('h1', {}, 'Progressi'),
    h('section', { class: 'card' }, h('h2', {}, 'Calorie, ultimi 7 giorni'),
      h('p', { class: 'small soft' }, wk.days ? `Media ${n0(wk.avg)} kcal nei giorni registrati. La linea tratteggiata è l’obiettivo, ${n0(t.kcal)}${wk.varies ? ' più gli allenamenti' : ''}.` : 'Registra il primo pasto per vedere l’andamento.'), wk.svg),
    statusCard(), bodyCard(), measureCard(), historyCard()].filter(Boolean);
}
const lastBody = f => { const k = Object.keys(S.state.body).filter(k => S.state.body[k][f]).sort().at(-1); return k && [k, S.state.body[k][f]]; };
const shortDay = k => S.fromKey(k).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' });

function statusCard() {
  const p = S.state.profile, kg = S.lastWeight(), age = ageOf(p), i = bmiInfo(p.height, kg), chart = lineChart(Object.entries(S.state.weights), 'Peso', 'kg');
  const trend = chart || h('p', { class: 'small soft' }, 'Dalla seconda misura compare il grafico.');
  if (age < 18) return h('section', { class: 'card' }, h('h2', {}, 'Peso'), h('p', {}, `${n1(kg)} kg`),
    h('p', { class: 'small soft' }, 'Sotto i 18 anni le fasce degli adulti non valgono: servono le curve di crescita del pediatra.'), trend);
  const fat = lastBody('fat'), r = fatRange(p.sex, age), notes = [];
  const lean = i.tone === 'over' && fat && r && fat[1] <= r[1];
  notes.push(`Per la tua altezza il normopeso va da ${n0(i.from)} a ${n0(i.to)}\u00a0kg.`);
  if (i.tone === 'under') notes.push('Se il peso è calato senza volerlo, o ti senti debole, parlane con un medico.');
  else if (lean) notes.push('La tua massa grassa non è alta: il peso in più potrebbe dipendere dai muscoli.');
  else if (i.tone !== 'ok') notes.push('Anche un calo del 5-10% può portare benefici: valuta il percorso con un medico.');
  if (i.tone === 'ok' && fat && r && fat[1] > r[1]) notes.push('Il peso rientra nella norma, ma la massa grassa è sopra l’intervallo indicativo.');
  return h('section', { class: 'card' }, h('h2', {}, 'Peso'),
    h('div', { class: 'row status' }, h('div', {}, h('div', { class: 'num statuslabel' }, i.label), h('div', { class: 'small soft' }, `IMC ${n1(i.bmi)}`)), h('div', { class: 'num statuskg' }, `${n1(kg)} kg`)),
    bmiScale(i), notes.map(n => h('p', { class: 'small' }, n)), trend,
    h('p', { class: 'small soft' }, 'L’IMC confronta peso e altezza, ma non distingue muscoli e grasso. È poco indicativo per chi ha molta massa muscolare, in gravidanza e in età avanzata.'));
}
function bodyCard() {
  const fat = lastBody('fat'), mus = lastBody('muscle');
  if (!fat && !mus) return null;
  const p = S.state.profile, r = fatRange(p.sex, ageOf(p)), b = S.state.body;
  const series = f => Object.keys(b).filter(k => b[k][f]).map(k => [k, b[k][f]]), out = [];
  if (fat) {
    const kg = S.state.weights[fat[0]], fkg = kg * fat[1] / 100;
    const pos = r && (fat[1] < r[0] ? 'sotto' : fat[1] > r[1] ? 'sopra' : 'dentro');
    out.push(h('div', { class: 'row' }, h('h3', {}, 'Massa grassa'), h('span', { class: 'num' }, `${n1(fat[1])}%`)),
      h('p', { class: 'small soft' }, `${shortDay(fat[0])}: circa ${n1(fkg)} kg di grasso e ${n1(kg - fkg)} kg di massa magra.`),
      r && h('p', { class: 'small' }, `Sei ${pos} l’intervallo indicativo per la tua età e il tuo sesso (${r[0]}-${r[1]}%).`), lineChart(series('fat'), 'Massa grassa', '%'));
  }
  if (mus) out.push(h('div', { class: 'row', style: fat && 'margin-top:18px' }, h('h3', {}, 'Massa muscolare'), h('span', { class: 'num' }, `${n1(mus[1])} kg`)),
    h('p', { class: 'small soft' }, `${shortDay(mus[0])}: il ${n0(mus[1] / S.state.weights[mus[0]] * 100)}% del peso.`), lineChart(series('muscle'), 'Massa muscolare', 'kg'));
  return h('section', { class: 'card' }, h('h2', { style: 'margin-bottom:10px' }, 'Composizione corporea'), out,
    h('p', { class: 'small soft' }, 'Le bilance domestiche sono imprecise: misurati nelle stesse condizioni e guarda la tendenza.'));
}
function measureCard() {
  const now = S.dayKey(), date = h('input', { type: 'date', value: now, max: now, required: true });
  const w = number({ min: 25, max: 400, required: true, placeholder: 'kg' }), f = number({ min: 2, max: 75, placeholder: '%' }), m = number({ min: 5, max: 150, placeholder: 'kg' });
  const fill = () => { const b = S.state.body[date.value]; w.value = S.state.weights[date.value] || ''; f.value = b?.fat || ''; m.value = b?.muscle || ''; };
  const err = h('p', { class: 'small err', role: 'alert' });
  date.addEventListener('change', fill); fill();
  return h('section', { class: 'card' }, h('h2', {}, 'Nuova misura'),
    h('form', { class: 'stack', style: 'margin-top:12px', onsubmit: e => {
      e.preventDefault();
      if (val(w) * (1 - val(f) / 100) < val(m)) { err.textContent = 'La massa muscolare non può superare il peso senza il grasso. Controlla i valori.'; return; }
      S.setMeasure(date.value, r1(val(w)), { fat: r1(val(f)), muscle: r1(val(m)) }); render(); toast('Misura registrata');
    } }, h('div', { class: 'two' }, field('Giorno', date), field('Peso (kg)', w)),
      h('div', { class: 'two' }, field('Massa grassa (%)', f), field('Muscoli (kg)', m)),
      h('p', { class: 'small soft', style: 'margin:0' }, 'Le due masse sono facoltative: le trovi sulle bilance smart o nel referto del nutrizionista.'), err,
      h('button', { class: 'secondary' }, 'Registra')));
}
const openHistory = () => { const d = $('#view .history'); if (d) d.open = true; }; // resta aperto dopo un'eliminazione
function historyCard() {
  const keys = Object.keys(S.state.weights).sort().reverse();
  if (keys.length < 2) return null; // il profilo ha sempre bisogno di almeno un peso
  return h('section', { class: 'card' }, h('details', { class: 'history' }, h('summary', {}, `Storico delle misure (${keys.length})`), keys.map(k => {
    const b = S.state.body[k], kg = S.state.weights[k], extra = [b?.fat && `grasso ${n1(b.fat)}%`, b?.muscle && `muscoli ${n1(b.muscle)} kg`].filter(Boolean).join(', ');
    return h('div', { class: 'item' }, h('span', {}, shortDay(k), h('span', { class: 'small soft', style: 'display:block' }, `${n1(kg)} kg${extra && ', ' + extra}`)),
      h('button', { class: 'danger', 'aria-label': `Elimina la misura del ${shortDay(k)}`, onclick: e => {
        S.removeMeasure(k); e.target.disabled = true; collapse(e.target.closest('.item'), () => { render(); openHistory(); }); toast('Misura eliminata', () => { S.setMeasure(k, kg, b); render(); openHistory(); });
      } }, 'Elimina'));
  })));
}

/* ---------- impostazioni ---------- */
function settings() {
  const t = goal();
  return [h('h1', {}, 'Impostazioni'),
    h('section', { class: 'card' }, h('h2', {}, 'Profilo e obiettivo'), h('p', {}, `Obiettivo: ${n0(t.kcal)} kcal al giorno${S.state.profile.count === 'log' && !t.custom ? ', più gli allenamenti' : ''}. Fabbisogno stimato: ${n0(t.need)} kcal.`),
      h('p', { class: 'small soft' }, 'Divisione indicativa: colazione 20%, pranzo 40%, cena 30%, spuntini 10%. Conta il totale della giornata, non il singolo pasto.'),
      t.note && h('p', { class: 'small' }, t.note), h('details', {}, h('summary', {}, 'Modifica profilo'), profileForm('Salva profilo'))),
    aiCard(), dataCard()];
}
function aiCard() {
  const a = S.getAI(), out = h('p', { class: 'small', role: 'status' });
  const prov = select([['gemini', 'Google Gemini'], ['claude', 'Claude (Anthropic)']], a.provider), modelBox = h('div'), help = h('p', { class: 'small soft' });
  let model;
  const key = h('input', { type: 'password', autocomplete: 'off', spellcheck: 'false', placeholder: a.key ? 'Chiave salvata' : 'Incolla qui la chiave' });
  const sync = () => {
    model = select(S.MODELS[prov.value], a.model); modelBox.replaceChildren(field('Modello', model));
    const g = prov.value === 'gemini';
    help.replaceChildren('Crea la chiave su ', h('a', { href: g ? 'https://aistudio.google.com/apikey' : 'https://platform.claude.com/keys/api-keys', target: '_blank', rel: 'noopener noreferrer' }, g ? 'Google AI Studio' : 'Claude Console'),
      g ? '. Nel piano gratuito Google può usare le foto per migliorare i suoi prodotti.' : '. Il consumo viene addebitato sul tuo account.');
  };
  prov.addEventListener('change', sync); sync();
  const save = h('button', { class: 'primary', onclick: async () => {
    const k = key.value.trim() || (prov.value === a.provider ? a.key : '');
    out.className = 'small';
    if (!k) { out.className = 'small err'; out.textContent = 'Incolla prima la chiave.'; return; }
    const next = { provider: prov.value, model: model.value, key: k };
    save.disabled = true; out.textContent = 'Controllo la chiave…';
    try { await testKey(next); S.setAI(next); render(); toast('Chiave attiva: ora puoi usare le foto'); }
    catch (e) { out.className = 'small err'; out.textContent = `${e.message} Le impostazioni precedenti restano invariate.`; save.disabled = false; }
  } }, 'Controlla e salva');
  return h('section', { class: 'card stack', id: 'ai' }, h('div', {}, h('h2', {}, 'Foto con l’IA'),
      h('p', { class: 'small soft' }, a.key ? 'Attiva. La chiave è salvata solo in questo browser.' : 'Non attiva. Inserisci la tua chiave personale: resta in questo browser e viene inviata solo al fornitore scelto.')),
    field('Fornitore', prov), modelBox, field('Chiave API', key), help, save, out,
    a.key && sure('Rimuovi chiave', () => { S.clearKey(); render(); toast('Chiave rimossa'); }),
    h('p', { class: 'small soft' }, 'Usala solo su dispositivi tuoi e imposta un limite di spesa sul sito del fornitore.'));
}
function dataCard() {
  const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true });
  const load = sure('Importa e sostituisci i dati attuali', () => file.click());
  file.addEventListener('change', async () => {
    try { S.importData(await file.files[0].text()); render(); toast('Backup importato'); }
    catch { file.value = ''; toast('Questo file non è un backup di ChiloCalo valido.'); }
  });
  return h('section', { class: 'card stack' }, h('div', {}, h('h2', {}, 'I tuoi dati'), h('p', { class: 'small soft' }, 'Sono salvati solo in questo browser. Esporta ogni tanto un backup; la chiave API non viene inclusa.')),
    h('button', { class: 'secondary', onclick: () => {
      const url = URL.createObjectURL(new Blob([S.exportData()], { type: 'application/json' }));
      h('a', { href: url, download: `chilocalo-${S.dayKey()}.json` }).click(); setTimeout(() => URL.revokeObjectURL(url), 5000);
    } }, 'Esporta backup'), file, load,
    sure('Cancella tutti i dati e la chiave', () => { S.wipe(); view = 'today'; render(); }));
}

// Se l'app resta aperta oltre mezzanotte, torna al giorno nuovo.
document.addEventListener('visibilitychange', () => {
  const now = S.dayKey();
  if (!document.hidden && now !== seenToday) { if (day === seenToday) day = now; seenToday = now; if (!sheet.open) render(); }
});
render(); // al primo avvio niente dissolvenza: il contenuto deve vedersi subito
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
