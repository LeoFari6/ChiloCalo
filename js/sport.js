// Attività: nome, MET per intensità leggera/media/intensa (arrotondati dal Compendium of Physical Activities;
// padel e "Altro" sono approssimati), campi in più, tipo.
export const SPORTS = {
  walk: { name: 'Camminata', met: [3, 3.5, 4.8], fields: ['km'], max: 10 },
  run: { name: 'Corsa', met: [6, 8.3, 11], fields: ['km'], max: 25 },
  bike: { name: 'Bicicletta', met: [4, 6.8, 10], fields: ['km'], max: 60 },
  swim: { name: 'Nuoto', met: [4.8, 5.8, 9.8], fields: ['laps'], max: 7.5, kinds: ['Stile libero', 'Rana', 'Dorso', 'Farfalla', 'Misto'], label: 'Stile' },
  gym: { name: 'Pesi', met: [3.5, 5, 6], fields: ['sets'], kinds: ['Tutto il corpo', 'Parte alta', 'Gambe', 'Addome'], label: 'Zona' },
  cardio: { name: 'Cardio', met: [4, 5.5, 8], fields: ['km'], max: 60, kinds: ['Tapis roulant', 'Ellittica', 'Cyclette', 'Vogatore', 'Scale'], label: 'Macchina' },
  hiit: { name: 'Circuito o HIIT', met: [4.3, 6, 8], fields: ['rounds'] },
  hike: { name: 'Escursione', met: [5.3, 6, 7.8], fields: ['km', 'up'], max: 10 },
  foot: { name: 'Calcio', met: [5, 7, 10], fields: [] },
  tennis: { name: 'Racchetta', met: [5, 6.5, 8], fields: [], kinds: ['Tennis', 'Padel', 'Altro'], label: 'Sport' },
  ball: { name: 'Basket o pallavolo', met: [4, 6.5, 8], fields: [], kinds: ['Basket', 'Pallavolo'], label: 'Sport' },
  dance: { name: 'Danza', met: [4, 5.5, 7.5], fields: [] },
  yoga: { name: 'Yoga o pilates', met: [2.3, 2.8, 4], fields: [], kinds: ['Yoga', 'Pilates'], label: 'Disciplina' },
  other: { name: 'Altro', met: [3, 5, 7], fields: [] },
};
export const LEVELS = ['Leggera', 'Media', 'Intensa'];
export const FIELDS = { km: ['Distanza (km)', 500], up: ['Dislivello in salita (m)', 9000], laps: ['Vasche', 1000], sets: ['Serie totali', 200], rounds: ['Round', 200] };

export const distance = w => w.type === 'swim' ? (w.laps || 0) * (w.pool || 25) / 1000 : w.km || 0; // km
export const speed = w => w.min > 0 ? distance(w) / (w.min / 60) : 0; // km/h
// Con la distanza la stima usa il percorso reale invece dell'intensità scelta.
export const byDistance = w => distance(w) > 0 && ['walk', 'run', 'bike', 'swim', 'hike'].includes(w.type);

// Calorie oltre quelle a riposo, che sono già nell'obiettivo (per questo si toglie 1 MET).
export function burned(w, kg) {
  const km = distance(w), v = speed(w);
  if (byDistance(w)) {
    // Costo netto del movimento (equazioni ACSM): corsa 1 kcal per kg per km, cammino circa la metà, salita 9 kcal per kg ogni 1000 m.
    if (w.type === 'run') return Math.round(km * kg);
    if (w.type === 'walk') return Math.round(km * kg * 0.5);
    if (w.type === 'hike') return Math.round((km * 0.6 + (w.up || 0) * 0.009) * kg);
    const steps = w.type === 'bike' ? [[16, 4], [19.3, 6.8], [22.5, 8], [25.7, 10], [Infinity, 12]] : [[1.8, 4.8], [2.5, 5.8], [3.6, 8.3], [Infinity, 10]];
    return Math.round((steps.find(s => v < s[0])[1] - 1) * kg * w.min / 60);
  }
  return Math.round((SPORTS[w.type].met[w.level] - 1) * kg * w.min / 60);
}
const nf = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 2 });
const clock = min => { const s = Math.round(min * 60); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const length = w => { const km = distance(w); return !km ? '' : w.type === 'swim' && km < 1 ? `${nf.format(km * 1000)} m` : `${nf.format(km)} km`; };
export function pace(w) {
  const v = speed(w);
  if (!v) return '';
  if (w.type === 'swim') return `${clock(6 / v)} ogni 100 m`;
  return w.type === 'run' ? `${clock(60 / v)} al km` : `${nf.format(Math.round(v * 10) / 10)} km/h`;
}
export function details(w) {
  const plural = (n, one, many) => n && `${n} ${n === 1 ? one : many}`;
  return [w.kind, plural(w.laps, 'vasca', 'vasche'), length(w), w.up && `${nf.format(w.up)} m di salita`, plural(w.sets, 'serie', 'serie'), plural(w.rounds, 'round', 'round'), `${w.min} min`].filter(Boolean).map(x => x.replace(/(\d) /g, '$1\u00a0')).join(', ');
}
// Attività vigorosa: almeno 6 MET. Nelle indicazioni OMS vale il doppio.
export const vigorous = (w, kg) => w.min > 0 && w.kcal / (kg * w.min / 60) + 1 >= 6;
