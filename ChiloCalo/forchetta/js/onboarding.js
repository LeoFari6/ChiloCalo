// Profilo iniziale: una domanda per pagina. Nulla viene salvato prima dell'ultima conferma.
import { h, n0 } from './dom.js';
import * as S from './store.js';
import { plan, mealGoals } from './calc.js';
import { pop, count } from './motion.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const Y = new Date().getFullYear();
const STEPS = [
  { key: 'goal', title: 'Qual è il tuo obiettivo?', text: 'Potrai cambiarlo quando vuoi.', options: [
    ['lose', 'Perdere peso', 'Con un taglio moderato, senza fretta'], ['keep', 'Mantenere il peso', 'Restare in equilibrio'], ['gain', 'Aumentare di peso', 'Con un piccolo surplus']] },
  { key: 'sex', title: 'Qual è il tuo sesso biologico?', text: 'Serve alla formula che stima il metabolismo.', options: [['f', 'Femmina'], ['m', 'Maschio']] },
  { key: 'year', title: 'In che anno sei nato o nata?', text: 'Con l’età il fabbisogno cambia.', min: Y - 110, max: Y - 14, from: Y - 80, start: 1990, step: 1, name: 'Anno di nascita', error: `Inserisci un anno tra ${Y - 110} e ${Y - 14}.` },
  { key: 'height', title: 'Quanto sei alto o alta?', text: 'Va bene anche una misura approssimata.', min: 100, max: 250, from: 130, to: 210, start: 168, step: 1, unit: 'cm', name: 'Altezza in centimetri', error: 'Inserisci un’altezza tra 100 e 250 cm.' },
  { key: 'weight', title: 'Quanto pesi oggi?', text: 'È il punto di partenza del tuo grafico.', min: 25, max: 400, from: 40, to: 160, start: 70, step: 0.5, unit: 'kg', name: 'Peso in chilogrammi', error: 'Inserisci un peso tra 25 e 400 kg.' },
  { key: 'activity', title: 'Quanto ti muovi di solito?', text: 'Nel dubbio, scegli il livello più basso.', options: [
    [1.2, 'Poco', 'Lavoro seduto, quasi nessun allenamento'], [1.375, 'Un po’', '1-3 allenamenti a settimana'],
    [1.55, 'Abbastanza', '3-5 allenamenti a settimana'], [1.725, 'Molto', '6-7 allenamenti a settimana']] },
];
const draft = {};
let at = 0;

// Piatto in miniatura: il bordo si completa a ogni risposta.
function rim(size, r, w, ...inner) {
  const L = 2 * Math.PI * r, c = size / 2;
  const arc = h('circle', { class: 'rim', cx: c, cy: c, r, fill: 'none', 'stroke-width': w, 'stroke-dasharray': L, 'stroke-dashoffset': L, transform: `rotate(-90 ${c} ${c})` });
  return { set: p => arc.style.strokeDashoffset = L * (1 - p), svg: h('svg', { viewBox: `0 0 ${size} ${size}`, 'aria-hidden': 'true' },
    h('circle', { class: 'dish', cx: c, cy: c, r: c - 1 }), h('circle', { class: 'track', cx: c, cy: c, r, fill: 'none', 'stroke-width': w }), arc, ...inner) };
}

export function onboarding(done) {
  let busy = false;
  const label = h('text', { x: 32, y: 38 }), mini = rim(64, 26, 6, label);
  const back = h('button', { class: 'ob-back', 'aria-label': 'Torna alla domanda precedente', onclick: () => go(-1) }, '‹');
  const body = h('div', { class: 'ob-body' });

  function go(n) {
    if (busy || at + n < 0) return;
    busy = true; at += n;
    body.className = `ob-body out ${n > 0 ? 'fwd' : 'bwd'}`;
    setTimeout(() => { busy = false; show(n > 0 ? 'fwd' : 'bwd'); }, calm.matches ? 0 : 160);
  }
  function show(dir = '') {
    const last = at === STEPS.length;
    back.style.visibility = at ? 'visible' : 'hidden';
    label.textContent = last ? '✓' : `${at + 1}/${STEPS.length}`;
    requestAnimationFrame(() => mini.set(at / STEPS.length));
    body.className = `ob-body in ${dir}`;
    body.replaceChildren(...(last ? summary() : question(STEPS[at])));
    scrollTo(0, 0);
    // Sul telefono il fuoco va al titolo, così la tastiera non copre la pagina.
    const input = matchMedia('(pointer: fine)').matches && body.querySelector('.ob-big input');
    if (dir) (input || body.querySelector('h1')).focus({ preventScroll: true });
  }
  const head = (title, text) => h('div', {}, h('h1', { tabindex: -1 }, title), h('p', { class: 'soft' }, text));

  function question(s) {
    if (s.options) {
      const btns = s.options.map(([v, t, sub], i) => h('button', { class: 'ob-card', style: `--i:${i}`, 'aria-pressed': String(draft[s.key] === v), onclick: e => {
        if (busy) return;
        draft[s.key] = v; btns.forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget)));
        busy = true; setTimeout(() => { busy = false; go(1); }, calm.matches ? 0 : 240);
      } }, h('span', {}, h('strong', {}, t), sub && h('span', { class: 'small soft' }, sub)), h('i', { class: 'ob-check', 'aria-hidden': 'true' }, '✓')));
      return [at === 0 && h('div', { class: 'ob-brand' }, h('img', { src: 'icons/icon-192.png', alt: '', width: 40, height: 40 }), 'ChiloCalo'),
        head(s.title, s.text), h('div', { class: 'stack' }, btns), at === 0 && restore()].filter(Boolean);
    }
    const num = h('input', { type: 'number', inputmode: s.step < 1 ? 'decimal' : 'numeric', step: 'any', 'aria-label': s.name, placeholder: s.start, value: draft[s.key] ?? '' });
    const slider = h('input', { type: 'range', min: s.from, max: s.to ?? s.max, step: s.step, 'aria-label': `${s.name}, cursore` });
    slider.value = draft[s.key] ?? s.start;
    const err = h('p', { class: 'err small', role: 'alert' }), next = h('button', { class: 'primary' }, 'Continua');
    const value = () => s.step === 1 ? Math.round(Number(num.value)) : Math.round(Number(num.value) * 10) / 10;
    const valid = () => num.value !== '' && value() >= s.min && value() <= s.max;
    const sync = () => { next.disabled = num.value === ''; err.textContent = ''; };
    const bump = n => { num.value = Math.min(s.max, Math.max(s.min, num.value === '' ? s.start : Math.round((Number(num.value) + n * s.step) * 10) / 10)); slider.value = num.value; sync(); pop(num); };
    num.addEventListener('input', () => { if (num.value !== '') slider.value = num.value; sync(); });
    slider.addEventListener('input', () => { num.value = slider.value; sync(); });
    sync();
    return [head(s.title, s.text), h('form', { class: 'stack', novalidate: true, onsubmit: e => {
      e.preventDefault();
      if (busy) return;
      if (!valid()) { err.textContent = s.error; num.focus(); return; }
      draft[s.key] = value(); go(1);
    } },
      h('div', { class: 'ob-num' }, h('button', { type: 'button', 'aria-label': 'Diminuisci', onclick: () => bump(-1) }, '−'),
        h('label', { class: 'ob-big' }, num, s.unit && h('span', { class: 'soft' }, s.unit)),
        h('button', { type: 'button', 'aria-label': 'Aumenta', onclick: () => bump(1) }, '+')),
      slider, err, next)];
  }

  function restore() {
    const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true }), msg = h('p', { class: 'small err', role: 'alert' });
    file.addEventListener('change', async () => {
      try { S.importData(await file.files[0].text()); done('Backup importato'); }
      catch { file.value = ''; msg.textContent = 'Questo file non è un backup di ChiloCalo valido.'; }
    });
    return h('div', { class: 'ob-restore' }, file, h('button', { onclick: () => file.click() }, 'Ho già un backup'), msg);
  }

  function summary() {
    const profile = S.cleanProfile(draft), t = plan(profile, draft.weight), meals = mealGoals(t.kcal);
    const big = h('text', { class: 'big', x: 150, y: 162 }, n0(t.kcal));
    const plate = rim(300, 132, 18, h('text', { class: 'lbl', x: 150, y: 116 }, 'Il tuo obiettivo'), big, h('text', { class: 'lbl', x: 150, y: 188 }, 'kcal al giorno'));
    plate.svg.setAttribute('class', 'plate ob-plate');
    count(big, 0, t.kcal, 1100);
    setTimeout(() => plate.set(1), 60);
    return [h('h1', { tabindex: -1, class: 'ob-center' }, 'Il tuo piatto è pronto'), plate.svg,
      h('p', { class: 'sr' }, `Obiettivo: ${n0(t.kcal)} kcal al giorno`),
      t.note && h('p', { class: 'small' }, t.note),
      h('div', { class: 'card ob-meals' }, Object.entries(S.MEALS).map(([m, name], i) => h('div', { class: 'row', style: `--i:${i}` },
        h('span', {}, h('i', { class: 'dot', style: `background:var(--${m})` }), name), h('span', { class: 'num' }, `circa ${n0(meals[m])} kcal`)))),
      h('button', { class: 'primary', onclick: () => {
        S.state.profile = profile; S.state.weights[S.dayKey()] = draft.weight; S.save();
        for (const k in draft) delete draft[k];
        at = 0; done('Profilo creato');
      } }, 'Inizia il diario'),
      h('p', { class: 'small soft' }, 'I dati restano su questo dispositivo. Le stime non sostituiscono un medico o un nutrizionista: in gravidanza, con patologie o disturbi alimentari, segui solo il loro piano. Se hai già un numero di calorie prescritto, puoi inserirlo nelle Impostazioni.'),
    ].filter(Boolean);
  }

  show();
  return h('div', { class: 'ob' }, h('div', { class: 'ob-top' }, back, h('div', { class: 'ob-mini', role: 'img', 'aria-label': 'Avanzamento del profilo' }, mini.svg), h('span')), body);
}
