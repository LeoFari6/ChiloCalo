// Animazioni: partono dal valore precedente e arrivano al nuovo. Il valore finale è sempre già nella pagina,
// quindi se un'animazione non parte (o l'utente ha scelto "Riduci movimento") nulla resta a metà.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
export const calm = () => reduced.matches || document.hidden;
export const EASE = 'cubic-bezier(.22,.9,.3,1)';
const last = new Map();
export const forget = () => last.clear();

function play(el, frames, opts) { if (!calm() && el?.animate) return el.animate(frames, { duration: 300, easing: EASE, ...opts }); }

// Per ogni elemento segnato con data-key confronta il valore di prima con quello di adesso.
export function morph(root) {
  for (const el of root.querySelectorAll('[data-key]')) {
    const { key, kind } = el.dataset, now = el.dataset.to, was = last.get(key) ?? el.dataset.from;
    last.set(key, now);
    if (was === now) continue;
    if (kind === 'width') play(el, [{ width: `${was}%` }, { width: `${now}%` }], { duration: 650 });
    if (kind === 'height') play(el, [{ height: `${was}%` }, { height: `${now}%` }], { duration: 650 });
    if (kind === 'slide') play(el, [{ transform: `translateX(${was - now}px)` }, { transform: 'none' }], { duration: 650 });
    if (kind === 'arc') {
      const f = v => { const [len, off, full] = v.split(' '); return { strokeDasharray: `${len}px, ${full}px`, strokeDashoffset: `${off}px` }; };
      play(el, [f(was), f(now)], { duration: 750 });
    }
    if (kind === 'count') count(el, Number(was), Number(now));
  }
}
const nf = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 0, useGrouping: 'always' });
export function count(el, from, to, ms = 650) {
  if (calm()) return;
  const t0 = performance.now();
  const tick = t => {
    const p = Math.min(1, Math.max(0, (t - t0) / ms));
    el.textContent = nf.format(Math.abs(Math.round(from + (to - from) * (1 - (1 - p) ** 3))));
    if (p < 1 && el.isConnected) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

export const slideIn = (els, dx, dy = 0) => [...els].forEach((el, i) =>
  play(el, [{ opacity: 0, transform: `translate(${dx}px,${dy}px)` }, { opacity: 1, transform: 'none' }], { duration: 320, delay: Math.min(i, 5) * 35, fill: 'backwards' }));
export const pop = el => play(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' });
export const fresh = el => {
  play(el, [{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }], { duration: 380 });
};
// Bicchiere d'acqua: cade la goccia, il livello sale e oscilla, il vetro dondola.
export function pour(el) {
  if (!el) return;
  play(el.querySelector('.drop'), [{ opacity: 0, transform: 'translateY(-14px)' }, { opacity: 1, offset: 0.3 }, { opacity: 1, transform: 'translateY(26px) scale(1)', offset: 0.9 }, { opacity: 0, transform: 'translateY(30px) scale(1.6,.3)' }],
    { duration: 420, delay: 100, easing: 'cubic-bezier(.5,0,.9,.6)' });
  play(el.querySelector('.water-in'), [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1.12)', offset: 0.5 }, { transform: 'scaleY(.93)', offset: 0.7 }, { transform: 'scaleY(1.04)', offset: 0.86 }, { transform: 'scaleY(1)' }],
    { duration: 800, delay: 440, easing: 'ease-out', fill: 'backwards' });
  play(el, [{ rotate: '0deg' }, { rotate: '-7deg' }, { rotate: '5deg' }, { rotate: '-2deg' }, { rotate: '0deg' }], { duration: 700, delay: 480, easing: 'ease-in-out' });
}
// Obiettivo raggiunto: i bicchieri saltellano uno dopo l'altro.
export const cheer = els => els.forEach((el, i) => play(el, [{ translate: '0 0' }, { translate: '0 -9px' }, { translate: '0 0' }, { translate: '0 -3px' }, { translate: '0 0' }], { duration: 520, delay: 1250 + i * 45, easing: 'ease-in-out' }));
export function empty(el, then) {
  if (!el || calm()) return then();
  play(el.querySelector('.water-in'), [{ transform: 'scaleY(1)' }, { transform: 'scaleY(0)' }], { duration: 180, fill: 'forwards' });
  setTimeout(then, 180);
}
// Chiude lo spazio di una riga eliminata, poi esegue il resto.
export function collapse(el, then) {
  if (!el || calm()) return then();
  el.style.overflow = 'hidden'; el.style.minHeight = '0';
  play(el, [{ height: `${el.offsetHeight}px`, opacity: 1 }, { height: 0, paddingBlock: 0, opacity: 0, borderTopColor: 'transparent' }], { duration: 220, fill: 'forwards', easing: 'ease-in-out' });
  setTimeout(then, 220);
}
// I grafici si disegnano quando entrano nello schermo.
export function reveal(root) {
  if (calm()) return;
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('run'); io.unobserve(e.target); } }), { threshold: 0.3 });
  root.querySelectorAll('.chart').forEach(c => { c.classList.add('draw'); io.observe(c); });
}
