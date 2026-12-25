// =====================================================================
// ARANŻ – zamienia zapis z src/dane/piosenki.js na listę zdarzeń „kto, co, kiedy i jak głośno gra”.
// Tu nie ma dźwięku ani przeglądarki, więc wszystko da się sprawdzić testami w Node.
// =====================================================================
import { BRZMIENIA } from '../dane/piosenki.js';

export const KROKI_TAKTU = 4;
const POLTON = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const AKORD = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 10], sus2: [0, 2, 7], dim: [0, 3, 6] };   // odległości w półtonach od dźwięku podstawowego
const DOL = 55;   // akompaniament mieści się między G3 a F#4 – pod melodią, nad basem

// 'C5' → 72. Numer nuty (MIDI): o 1 więcej = o pół tonu wyżej, 69 = A4 = 440 Hz
export function numer(s) {
  const m = /^([A-G])(#|b)?(\d)$/.exec(s); if (!m) throw new Error('zła nuta: ' + s);
  return POLTON[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] + 1) * 12;
}
export const czestotliwosc = n => 440 * Math.pow(2, (n - 69) / 12);

const czytaj = (str, wartosc, domyslnie) => {
  let k = 0;
  return str.replace(/\|/g, ' ').trim().split(/\s+/).map(t => { const [n, l] = t.split(':'), o = { k, dl: +(l || domyslnie), n: wartosc(n) }; k += o.dl; return o; });
};
export const nuty = str => czytaj(str, n => n === '-' ? null : numer(n), 1);

// 'Am' → trzy numery nut z przedziału DOL…DOL+11, od najniższej. Sąsiednie akordy leżą blisko siebie, więc przejścia są łagodne.
export function akord(s) {
  const m = /^([A-G])(#|b)?(m|7|sus2|dim)?$/.exec(s); if (!m) throw new Error('zły akord: ' + s);
  const pods = POLTON[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  return AKORD[m[3] || ''].map(o => DOL + ((pods + o - DOL) % 12 + 12) % 12).sort((a, b) => a - b);
}
export const akordy = str => czytaj(str, akord, KROKI_TAKTU);   // bez liczby = cały takt

// Wzory akompaniamentu w jednym takcie: [krok, które dźwięki akordu (3 = najniższy oktawę wyżej), długość, siła]
const WSZYSTKIE = [0, 1, 2];
const WZORY = {
  fala: [[0, [0], 2, 1], [1, [1], 2, 0.75], [2, [2], 2, 0.85], [3, [1], 1, 0.75]],
  plynie: [[0, [0], 2, 1], [0.5, [1], 2, 0.6], [1, [2], 2, 0.7], [1.5, [3], 2, 0.75], [2, [2], 2, 0.85], [2.5, [1], 1.5, 0.6], [3, [2], 1, 0.7], [3.5, [1], 0.5, 0.55]],
  brzdak: [[1, WSZYSTKIE, 0.9, 0.8], [2.5, WSZYSTKIE, 0.4, 0.45], [3, WSZYSTKIE, 0.9, 0.75]],
  galop: [[0, WSZYSTKIE, 0.45, 1], [1, WSZYSTKIE, 0.4, 0.7], [1.5, WSZYSTKIE, 0.4, 0.6], [2, WSZYSTKIE, 0.45, 0.9], [3, WSZYSTKIE, 0.4, 0.7], [3.5, WSZYSTKIE, 0.4, 0.6]]
};
const akcent = k => k % KROKI_TAKTU === 0 ? 1 : k % KROKI_TAKTU === 2 ? 0.93 : 0.86;

// → { kroki, przebiegi: [[{ k, i, n, dl, v }]] }: k krok, i instrument, n numer nuty, dl długość w krokach, v głośność
export function rozpisz(p, miejsce = 'laka') {
  const b = BRZMIENIA[miejsce] || BRZMIENIA.laka, mel = nuty(p.melodia), bas = nuty(p.bas), ak = akordy(p.akordy);
  const kroki = Math.max(...[mel, bas, ak].map(l => l[l.length - 1].k + l[l.length - 1].dl));
  const akordW = k => ak.find(a => k >= a.k && k < a.k + a.dl).n;
  const przebiegi = p.przebiegi.map(s => {
    const lista = [], gra = (cz, k, n, dl, v = 1) => lista.push({ k, i: b.zamien[cz[0]] || cz[0], n, dl, v: cz[1] * v });
    for (const cz of [s.mel, s.mel2]) if (cz) for (const o of mel) if (o.n !== null) gra(cz, o.k, o.n, o.dl, akcent(o.k));
    if (s.druga) for (const o of mel) if (o.n !== null) { const n = drugiGlos(o.n, akordW(o.k)); if (n !== null) gra(s.druga, o.k, n, o.dl, akcent(o.k)); }
    if (s.bas) for (const o of bas) if (o.n !== null) gra(s.bas, o.k, o.n, o.dl, akcent(o.k));
    if (s.tlo) for (const o of ak) for (const n of o.n) gra(s.tlo, o.k, n, o.dl);
    if (s.akomp) for (let t = 0; t < kroki; t += KROKI_TAKTU) for (const [k, ktore, dl, v] of WZORY[s.akomp[2]]) {
      const a = akordW(t + k), d = Math.min(dl, kroki - t - k);
      ktore.forEach((j, nr) => gra(s.akomp, t + k + (ktore.length > 1 && s.akomp[2] === 'brzdak' ? nr * 0.05 : 0), j === 3 ? a[0] + 12 : a[j], d, v));   // brzdęk: struny jedna po drugiej
    }
    if (s.bebny) for (let k = 0; k < kroki; k += 0.5) {
      const takt = Math.floor(k / KROKI_TAKTU), ost = kroki / KROKI_TAKTU - 1;
      const wzor = takt === 0 && s.wejscie || takt === ost && s.zakonczenie || s.bebny, z = wzor[(k * 2) % wzor.length];
      if (z !== '.') lista.push({ k, i: z, n: null, dl: 0.5, v: b.bebny * (k % 1 ? 0.7 : 1) });
    }
    return lista.sort((x, y) => x.k - y.k);
  });
  return { kroki, przebiegi, poglos: p.poglos || b.poglos };
}

// Drugi głos: najbliższy dźwięk akordu co najmniej 3 półtony pod melodią (tercja, kwarta… – zawsze zgodny z akordem)
function drugiGlos(n, a) {
  for (let d = 3; d <= 9; d++) if (a.some(x => (n - d - x) % 12 === 0)) return n - d;
  return null;
}

// Jakie brzmienie pasuje do mapy: pole `brzmienie` w danych mapy albo wniosek z terenu i tła walki
export function miejsceMapy(m) {
  if (m.brzmienie) return m.brzmienie;
  if (m.morze) return 'morze';
  if (m.teren === 'snieg' || m.teren === 'lod' || m.arena === 'lodowa') return 'snieg';
  if (m.teren === 'popiol' || m.arena === 'wulkan' || m.arena === 'kuznia') return 'ogien';
  return m.arena === 'jaskinia' ? 'jaskinia' : 'laka';
}
