// Fabbisogno con la formula di Mifflin-St Jeor. Deficit moderato e limiti minimi prudenti.
export const FLOOR = { f: 1200, m: 1500 };
export function plan(profile, weight) {
  const age = new Date().getFullYear() - profile.year;
  const bmr = 10 * weight + 6.25 * profile.height - 5 * age + (profile.sex === 'm' ? 5 : -161);
  const need = bmr * (profile.count === 'log' ? profile.daily : profile.activity);
  const bmi = weight / (profile.height / 100) ** 2;
  let custom = false, kcal = need * { lose: 0.85, keep: 1, gain: 1.1 }[profile.goal], note = '';
  if (profile.goal === 'lose' && age < 18) {
    kcal = need; note = 'Sotto i 18 anni l’app non propone tagli calorici: parlane con il pediatra o il medico.';
  } else if (profile.goal === 'lose' && bmi < 18.5) {
    kcal = need; note = 'Il tuo peso è già sotto l’intervallo di riferimento: l’app non propone un taglio calorico. Parlane con un medico.';
  } else if (profile.custom) {
    kcal = profile.custom; custom = true;
  }
  if (kcal < FLOOR[profile.sex]) { kcal = FLOOR[profile.sex]; note ||= `L’app non scende sotto ${kcal} kcal al giorno senza un medico.`; }
  kcal = Math.round(kcal / 10) * 10;
  const p = Math.min(weight * (profile.goal === 'keep' ? 1.3 : 1.6), kcal * 0.3 / 4);
  const f = kcal * 0.3 / 9;
  return { kcal, need: Math.round(need), p, f, c: (kcal - p * 4 - f * 9) / 4, note, custom };
}
// Obiettivo del giorno: con gli allenamenti contati uno per uno, le calorie bruciate si aggiungono alla base.
// Un piano del nutrizionista non viene mai modificato.
export function withWorkouts(t, profile, workouts) {
  const burned = workouts.reduce((a, w) => a + w.kcal, 0);
  const bonus = profile.count === 'log' && !t.custom ? Math.round(burned / 10) * 10 : 0;
  return { ...t, base: t.kcal, burned, bonus, kcal: t.kcal + bonus, c: t.c + bonus * 0.75 / 4, f: t.f + bonus * 0.25 / 9 };
}
export const sum = items => items.reduce((t, i) => ({ kcal: t.kcal + i.kcal, c: t.c + i.c, p: t.p + i.p, f: t.f + i.f }), { kcal: 0, c: 0, p: 0, f: 0 });
export function scale(base, g) {
  const r = base.g > 0 ? g / base.g : 1;
  return { ...base, g, kcal: base.kcal * r, c: base.c * r, p: base.p * r, f: base.f * r };
}

// Ripartizione indicativa della giornata; gli spuntini prendono il resto, così il totale torna.
const SHARE = { colazione: 0.2, pranzo: 0.4, cena: 0.3 };
export function mealGoals(kcal) {
  const out = Object.fromEntries(Object.entries(SHARE).map(([m, s]) => [m, Math.round(kcal * s / 10) * 10]));
  out.spuntini = kcal - out.colazione - out.pranzo - out.cena;
  return out;
}

// Fasce dell'indice di massa corporea (IMC) dell'OMS, valide per gli adulti.
export const BMI_BANDS = [[18.5, 'Sottopeso', 'under'], [25, 'Normopeso', 'ok'], [30, 'Sovrappeso', 'over'],
  [35, 'Obesità di I grado', 'ob'], [40, 'Obesità di II grado', 'ob'], [Infinity, 'Obesità di III grado', 'ob']];
export const ageOf = p => new Date().getFullYear() - p.year;
export function bmiInfo(height, weight) {
  const m2 = (height / 100) ** 2, bmi = Math.round(weight / m2 * 10) / 10;
  const [, label, tone] = BMI_BANDS.find(b => bmi < b[0]);
  return { bmi, label, tone, from: Math.ceil(18.5 * m2), to: Math.floor(24.9 * m2) };
}
// Intervalli indicativi di massa grassa per età e sesso (Gallagher et al., 2000).
export function fatRange(sex, age) {
  if (age < 20) return null;
  const i = age < 40 ? 0 : age < 60 ? 1 : 2;
  return { f: [[21, 32], [23, 33], [24, 35]], m: [[8, 19], [11, 21], [13, 24]] }[sex][i];
}

// Acqua da bere, in bicchieri da 200 ml: valori EFSA meno la quota del cibo, più mezzo litro per ora di allenamento.
export function waterGoal(profile, workouts) {
  const base = profile.sex === 'm' ? 2 : 1.6, extra = profile.water ? 0 : Math.min(2, workouts.reduce((a, w) => a + w.min, 0) / 60 * 0.5);
  return { base, extra, custom: !!profile.water, glasses: Math.max(1, Math.round((profile.water || base + extra) / 0.2)) };
}
