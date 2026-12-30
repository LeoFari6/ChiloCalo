// Crea elementi senza innerHTML: i testi (anche quelli dell'IA) non diventano mai codice.
const SVG = new Set(['svg', 'g', 'circle', 'path', 'rect', 'line', 'polyline', 'text', 'title']);
export function h(tag, props = {}, ...kids) {
  const el = SVG.has(tag) ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter(k => k != null && k !== false));
  return el;
}
export const $ = s => document.querySelector(s);
const nf = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 0, useGrouping: 'always' });
const nf1 = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 1 });
export const n0 = x => nf.format(Math.round(x) || 0);
export const n1 = x => nf1.format(x);
