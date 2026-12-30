// Pezzi comuni: finestra, messaggi e campi dei moduli.
import { h, $ } from './dom.js';
import { calm } from './motion.js';

export const sheet = $('#sheet');
let toastTimer;
export function toast(msg, undo) {
  const t = $('#toast');
  t.replaceChildren(h('span', {}, msg), ...(undo ? [h('button', { onclick: () => { undo(); t.className = ''; } }, 'Annulla')] : []));
  t.className = 'on'; clearTimeout(toastTimer); toastTimer = setTimeout(() => t.className = '', undo ? 6000 : 3500);
}
let closing = 0;
export const isClosing = () => !!closing;
export function openSheet(title, ...body) {
  sheet.replaceChildren(h('div', { class: 'row' }, h('h2', {}, title),
    h('button', { class: 'close', 'aria-label': 'Chiudi', onclick: () => closeSheet() }, '×')), h('div', { class: sheet.open && !closing ? 'pane' : null }, ...body));
  clearTimeout(closing); closing = 0; sheet.inert = false; sheet.classList.remove('closing');
  if (!sheet.open) sheet.showModal();
}
// La finestra scende prima di chiudersi; intanto è inerte, così un doppio tocco non ripete l'azione.
export function closeSheet() {
  if (closing || !sheet.open) return;
  if (calm()) return sheet.close();
  sheet.classList.add('closing'); sheet.inert = true;
  closing = setTimeout(() => { closing = 0; sheet.inert = false; sheet.close(); }, 200);
}
sheet.addEventListener('cancel', e => { e.preventDefault(); closeSheet(); });
sheet.addEventListener('click', e => { if (e.target === sheet) closeSheet(); });
sheet.addEventListener('close', () => { if (sheet.open) return; sheet.replaceChildren(); sheet.classList.remove('closing'); sheet.inert = false; });
export const field = (label, input) => h('label', {}, label, input);
export const number = (props = {}) => h('input', { type: 'number', inputmode: 'decimal', step: 'any', min: 0, ...props });
export const select = (opts, value, props = {}) => h('select', { ...props }, opts.map(([v, t]) => h('option', { value: v, selected: String(v) === String(value) }, t)));
export const val = i => Math.max(0, Number(i.value) || 0);
export const r1 = x => Math.round(x * 10) / 10;
// Due tocchi per le azioni che non si possono annullare.
export function sure(label, fn) {
  let armed;
  return h('button', { class: 'danger', type: 'button', onclick: e => {
    if (armed) return fn();
    armed = true; e.target.textContent = 'Tocca di nuovo per confermare';
    setTimeout(() => { armed = false; e.target.textContent = label; }, 4000);
  } }, label);
}
export const rowOf = i => document.querySelector(`[data-id="${i.id}"]`);
