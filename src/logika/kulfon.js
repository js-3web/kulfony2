// =====================================================================
// KULFON – tworzenie, statystyki, poziomy. Czysta logika: bez rysowania,
// dzięki temu da się to sprawdzić testem w Node (tests/logika.test.mjs).
// =====================================================================
import { aktywne } from './wydarzenia.js';
import { GATUNKI, RUCHY, PRZEDMIOTY } from '../dane/kulfony.js';

// Losowanie. Domyślnie Math.random, ale testy mogą podstawić „przewidywalne” losowanie.
let los = Math.random;
export function ustawLosowanie(fn) { los = fn || Math.random; }
export const rnd = () => los();
export const losInt = (a, b) => a + Math.floor(los() * (b - a + 1));

// Doświadczenie potrzebne do poziomu (tak samo jak w części 1): poziom³
export const pdNaPoziom = l => l * l * l;

// Bonusy z przedmiotu, który Kulfon trzyma (np. { atk: 1.15 }); bez przedmiotu – pusty obiekt.
const BEZ = {};
export const bonusy = m => (m.przedmiot && PRZEDMIOTY[m.przedmiot] && PRZEDMIOTY[m.przedmiot].trzymany) || BEZ;

// Statystyki liczymy z bazy gatunku i poziomu (wzór z części 1), a potem doliczamy trzymany przedmiot.
export function przelicz(m) {
  const b = GATUNKI[m.id].baza, t = bonusy(m);
  m.maxpz = Math.floor(b[0] * 2 * m.lvl / 100) + m.lvl + 10;
  m.atk = Math.floor((Math.floor(b[1] * 2 * m.lvl / 100) + 5) * (t.atk || 1));
  m.obr = Math.floor((Math.floor(b[2] * 2 * m.lvl / 100) + 5) * (t.obr || 1));
  m.szyb = Math.floor((Math.floor(b[3] * 2 * m.lvl / 100) + 5) * (t.szyb || 1));
  return m;
}

export function stworzKulfona(id, lvl) {
  const g = GATUNKI[id];
  if (!g) throw new Error('Nieznany Kulfon: ' + id);
  const m = { id, nazwa: g.nazwa, lvl, pd: pdNaPoziom(lvl), ruchy: [] };
  for (const [l, r] of g.ucz) if (l <= lvl && !m.ruchy.some(x => x.id === r)) m.ruchy.push({ id: r, pp: RUCHY[r].pp });
  while (m.ruchy.length > 4) m.ruchy.shift();   // zostają 4 najnowsze ruchy
  przelicz(m); m.pz = m.maxpz;
  return m;
}

export function wylecz(m) {
  przelicz(m); m.pz = m.maxpz;
  for (const r of m.ruchy) r.pp = RUCHY[r.id].pp;
}

// Ile PD dostaje zwycięzca (wzór z części 1; trener daje ×1,5)
export function pdZaWygrana(pokonany, trener) {
  return Math.max(1, Math.floor(GATUNKI[pokonany.id].pd * pokonany.lvl / 5 * (trener ? 1.5 : 1) * (aktywne('xp2') ? 2 : 1)));   // wydarzenie taty: 2× PD
}

// PD dla konkretnego Kulfona: MĄDRA KSIĄŻKA daje więcej
export const pdDla = (m, ile) => Math.floor(ile * (bonusy(m).pd || 1));

// Dodaje PD i zwraca listę zdarzeń: [{ typ: 'poziom', lvl }, { typ: 'ruch', id }]
// (samo pytanie „zapomnieć ruch?” zadaje walka, bo to wymaga gracza)
export function dodajPD(m, ile) {
  const zd = [];
  m.pd += ile;
  while (m.lvl < 100 && m.pd >= pdNaPoziom(m.lvl + 1)) {
    const staryMax = m.maxpz; m.lvl++; przelicz(m); m.pz = Math.min(m.maxpz, m.pz + (m.maxpz - staryMax));
    zd.push({ typ: 'poziom', lvl: m.lvl });
    for (const [l, r] of GATUNKI[m.id].ucz) if (l === m.lvl && !m.ruchy.some(x => x.id === r)) zd.push({ typ: 'ruch', id: r });
  }
  return zd;
}

export function ewolucjaGotowa(m) {
  const e = GATUNKI[m.id].ewo;
  return e && m.lvl >= e[0] && m.pz > 0 ? e[1] : null;
}
export function ewoluuj(m, doId) {
  const proc = m.pz / m.maxpz;
  m.id = doId; m.nazwa = GATUNKI[doId].nazwa; przelicz(m);
  m.pz = Math.max(1, Math.round(m.maxpz * proc));
}
