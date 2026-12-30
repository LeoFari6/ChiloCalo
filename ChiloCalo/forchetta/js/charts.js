import { h, n0, n1 } from './dom.js';
import { MEALS, dayKey, shift, fromKey, getDay, state } from './store.js';
import { sum } from './calc.js';

// Il piatto: il bordo si riempie con un colore per ogni pasto.
export function plate(day, goal, bonus = 0) {
  const R = 132, L = 2 * Math.PI * R, parts = Object.keys(MEALS).map(m => [m, sum(day[m]).kcal]);
  const tot = parts.reduce((a, b) => a + b[1], 0), full = Math.max(goal, tot, 1), left = Math.round(goal) - Math.round(tot);
  let at = 0;
  const arcs = parts.map(([m, k]) => {
    const len = k / full * L, show = k > 0 ? Math.max(len - 2, 1) : 0, el = h('circle', { cx: 150, cy: 150, r: R, fill: 'none', 'stroke-width': 18, style: `stroke:var(--${m})`,
      'stroke-dasharray': `${show} ${L}`, 'stroke-dashoffset': -at,
      'data-key': `arc-${m}`, 'data-kind': 'arc', 'data-from': `0 0 ${L}`, 'data-to': `${show} ${-at} ${L}`, transform: 'rotate(-90 150 150)' });
    at += len; return el;
  });
  return h('svg', { class: 'plate', viewBox: '0 0 300 300', role: 'img', 'aria-label': `${n0(tot)} kcal su ${n0(goal)}` },
    h('circle', { class: 'dish', cx: 150, cy: 150, r: 146 }),
    h('circle', { class: 'track', cx: 150, cy: 150, r: R, fill: 'none', 'stroke-width': 18 }), arcs,
    h('circle', { class: 'well', cx: 150, cy: 150, r: 104 }),
    h('text', { class: 'lbl', x: 150, y: 116 }, left >= 0 ? 'Restano' : 'Oltre l’obiettivo di'),
    h('text', { class: 'big', x: 150, y: 162, 'data-key': 'left', 'data-kind': 'count', 'data-from': goal, 'data-to': left }, n0(Math.abs(left))),
    h('text', { class: 'lbl', x: 150, y: 188 }, bonus ? `kcal su ${n0(goal - bonus)} + ${n0(bonus)}` : `kcal su ${n0(goal)}`));
}

// Un bicchiere per ogni 200 ml bevuti.
export const glass = full => h('svg', { class: full ? 'glass' : 'glass off', viewBox: '0 0 26 32' },
  h('path', { class: 'water-in', d: 'M4.4 9h17.2l-2 19.5H6.400z' }), h('path', { class: 'rimline', d: 'M3 3h20l-2.700 26.500H5.700z' }),
  h('path', { class: 'drop', d: 'M13 -16c3 4 4.500 6 4.500 8a4.500 4.500 0 0 1-9 0c0-2 1.500-4 4.500-8z' }));

export function weekChart(goalOf) {
  const keys = Array.from({ length: 7 }, (_, i) => shift(dayKey(), i - 6));
  const vals = keys.map(k => sum(Object.keys(MEALS).flatMap(m => getDay(k)[m])).kcal);
  const goals = keys.map(goalOf), max = Math.max(Math.max(...goals) * 1.15, ...vals), y = v => 150 - v / max * 120;
  const logged = vals.filter(Boolean), avg = logged.length ? logged.reduce((a, b) => a + b) / logged.length : 0;
  return { avg, varies: new Set(goals).size > 1, days: logged.length, svg: h('svg', { class: 'chart', viewBox: '0 16 350 160', role: 'img', 'aria-label': 'Calorie degli ultimi 7 giorni: ' + vals.map(n0).join(', ') },
    vals.map((v, i) => [
      v > 0 && h('rect', { class: 'b', x: i * 50 + 9, y: y(v), width: 32, height: 150 - y(v), rx: 4 }),
      v > 0 && (150 - y(v) > 22 // numero dentro la barra, così la linea dell'obiettivo non lo copre
        ? h('text', { class: 'in', x: i * 50 + 25, y: 143, 'text-anchor': 'middle' }, n0(v))
        : h('text', { class: 'val', x: i * 50 + 25, y: y(v) - 5, 'text-anchor': 'middle' }, n0(v))),
      h('text', { x: i * 50 + 25, y: 170, 'text-anchor': 'middle' }, fromKey(keys[i]).toLocaleDateString('it-IT', { weekday: 'short' })),
    ]).flat(),
    goals.map((g, i) => h('line', { class: 'goal', x1: i * 50, x2: i * 50 + 50, y1: y(g), y2: y(g) }))) };
}

// Andamento nel tempo di una misura: riceve coppie [giorno, valore].
export function lineChart(all, name, unit) {
  const pts = [...all].sort((a, b) => a[0] < b[0] ? -1 : 1).slice(-60);
  if (pts.length < 2) return null;
  const t = pts.map(p => +fromKey(p[0])), w = pts.map(p => p[1]);
  const lo = Math.min(...w) - 0.5, hi = Math.max(...w) + 0.5;
  const x = i => 14 + (t[i] - t[0]) / (t.at(-1) - t[0]) * 322, y = v => 92 - (v - lo) / (hi - lo) * 64;
  const d = k => fromKey(k).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' }), end = pts.length - 1;
  return h('svg', { class: 'chart', viewBox: '0 6 350 114', role: 'img', 'aria-label': `${name}: da ${n1(w[0])} a ${n1(w[end])} ${unit}` },
    h('polyline', { class: 'ln', pathLength: 1, points: w.map((v, i) => `${x(i)},${y(v)}`).join(' ') }),
    pts.map((p, i) => h('circle', { class: 'pt', cx: x(i), cy: y(p[1]), r: 4 }, h('title', {}, `${d(p[0])}: ${n1(p[1])} ${unit}`))),
    h('text', { class: 'val', x: 4, y: y(w[0]) - 10 }, n1(w[0])),
    h('text', { class: 'val', x: 346, y: y(w[end]) - 10, 'text-anchor': 'end' }, n1(w[end])),
    h('text', { x: 4, y: 116 }, d(pts[0][0])), h('text', { x: 346, y: 116, 'text-anchor': 'end' }, d(pts[end][0])));
}

// Scala dell'IMC da 15 a 40 con il segnaposto sulla tua posizione.
export function bmiScale(info) {
  const X = b => (Math.min(40, Math.max(15, b)) - 15) / 25 * 350, stops = [15, 18.5, 25, 30, 40], tones = ['under', 'ok', 'over', 'ob'];
  const at = Math.min(342, Math.max(8, X(info.bmi)));
  return h('svg', { class: 'chart bmi', viewBox: '0 0 350 52', role: 'img', 'aria-label': `Indice di massa corporea ${n1(info.bmi)}: ${info.label}` },
    tones.map((t, i) => h('rect', { x: X(stops[i]) + (i ? 1.5 : 0), y: 16, width: X(stops[i + 1]) - X(stops[i]) - (i ? 1.5 : 0), height: 12, rx: 3, style: `fill:var(--bmi-${t})` })),
    h('path', { class: 'mark', 'data-key': 'bmi', 'data-kind': 'slide', 'data-from': 8, 'data-to': at, d: `M${at - 7} 2h14l-7 11z` }),
    [18.5, 25, 30].map(b => h('text', { x: X(b), y: 46, 'text-anchor': 'middle' }, n1(b))));
}
