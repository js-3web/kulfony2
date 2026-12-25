// =====================================================================
// POGODA I PORA DNIA – czysta logika, bez rysowania (rysuje src/grafika/pogoda.js).
//
// Pogoda wynika z zegara, a nie z losowania: ta sama chwila + ta sama kraina = ta sama pogoda.
// Dlatego bracia grający online widzą to samo, choć nic o pogodzie do siebie nie wysyłają.
// Doba w grze trwa 24 minuty: 15 minut dnia, po 3 minuty świtu i zachodu, 3 minuty nocy.
// =====================================================================
export const DOBA = 24 * 60, ZMIANA = 4 * 60;   // sekundy: długość doby i co ile może się zmienić pogoda

// Ile czego (wagi). Kolejne rodzaje dopisuje się tutaj, a ich wygląd w OPISY.
const SZANSE = {
  trawa: { slonce: 46, wiatr: 14, chmury: 10, deszcz: 18, burza: 5, mgla: 7 },
  snieg: { slonce: 40, snieg: 45, zamiec: 15 },
  popiol: { slonce: 35, popiol: 65 }
};
// Siła zjawisk 0…1: chmury (cienie na ziemi), szaro (słońce za chmurami), deszcz, snieg, popiol, liscie, mgla, wiatr, grzmoty, bialo (śnieg na ziemi)
export const OPISY = {
  slonce: { nazwa: 'SŁONECZNIE', chmury: 0.32, wiatr: 0.05 },
  wiatr: { nazwa: 'WIETRZNIE', chmury: 0.4, wiatr: 0.17, liscie: 1 },
  chmury: { nazwa: 'POCHMURNO', chmury: 0.3, szaro: 0.55, wiatr: 0.08 },
  deszcz: { nazwa: 'DESZCZ', szaro: 0.75, deszcz: 0.7, mokro: 1, wiatr: 0.1, mgla: 0.15 },
  burza: { nazwa: 'BURZA', szaro: 1, deszcz: 1, mokro: 1, wiatr: 0.2, mgla: 0.2, grzmoty: 1 },
  mgla: { nazwa: 'MGŁA', szaro: 0.4, mgla: 0.8, wiatr: 0.03, mokro: 0.3 },
  snieg: { nazwa: 'PADA ŚNIEG', szaro: 0.35, snieg: 0.7, bialo: 0.8, wiatr: 0.05, mgla: 0.1 },
  zamiec: { nazwa: 'ZAMIEĆ', szaro: 0.7, snieg: 1, bialo: 0.9, wiatr: 0.2, mgla: 0.45 },
  popiol: { nazwa: 'POPIÓŁ Z WULKANU', szaro: 0.35, popiol: 1, wiatr: 0.06, mgla: 0.15 },
  brak: { nazwa: '', wiatr: 0.03 }
};
export const ZJAWISKA = ['chmury', 'szaro', 'deszcz', 'mokro', 'snieg', 'popiol', 'liscie', 'mgla', 'wiatr', 'grzmoty', 'bialo'];

const kosc = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const zima = ms => [11, 0, 1].includes(new Date(ms).getMonth());

function wylosuj(m, okres, ms) {
  const teren = SZANSE[m.teren] ? m.teren : 'trawa', S = SZANSE[teren], suma = Object.values(S).reduce((a, b) => a + b, 0);
  let k = kosc(okres, { trawa: 1, snieg: 2, popiol: 3 }[teren]) * suma, co = 'slonce';
  for (const [n, w] of Object.entries(S)) { if (k < w) { co = n; break; } k -= w; }
  return co === 'deszcz' && zima(ms) ? 'snieg' : co;   // od grudnia do lutego zamiast deszczu prószy śnieg
}

// → { rodzaj, godzina 0–24, tecza: 0…1 }. m.pogoda w danych mapy = stała pogoda (np. wiecznie mglista wyspa).
export function pogodaDla(m, ms, { upior = false } = {}) {
  const s = ms / 1000, godzina = godzinaGry(s);
  if (m.wnetrze || upior) return { rodzaj: 'brak', godzina: 12, tecza: 0 };
  if (m.pogoda) return { rodzaj: m.pogoda, godzina, tecza: 0 };
  const okres = Math.floor(s / ZMIANA), rodzaj = wylosuj(m, okres, ms), przed = wylosuj(m, okres - 1, ms), ile = s - okres * ZMIANA;
  const dzien = godzina > 7 && godzina < 18.5, tecza = dzien && (przed === 'deszcz' || przed === 'burza') && ['slonce', 'wiatr'].includes(rodzaj) ? Math.max(0, Math.min(1, ile / 10, (90 - ile) / 20)) : 0;
  return { rodzaj, godzina, tecza };
}

// Sekundy → godzina w grze. Noc jest krótka (3 minuty), żeby nie było długo ciemno.
export function godzinaGry(s) {
  const f = ((s % DOBA) + DOBA) % DOBA / 60;   // 0…24 prawdziwych minut
  for (const [od, ile, g0, ileG] of [[0, 3, 5, 3], [3, 15, 8, 10], [18, 3, 18, 3], [21, 3, 21, 8]]) if (f < od + ile) return (g0 + (f - od) / ile * ileG) % 24;
  return 5;
}

// Światło o danej godzinie: punkty na osi czasu, między nimi kolory płynnie przechodzą
// [godzina, słońce, siła, niebo (światło z góry), siła, odbicie od ziemi, wysokość słońca 0–1, okna 0–1, noc 0–1]
const SWIATLO = [
  [0, '#9ab4ff', 1.25, '#7c90e0', 1.6, '#48508a', 0.75, 1, 1], [4.5, '#9ab4ff', 1.25, '#7c90e0', 1.6, '#48508a', 0.7, 1, 1],
  [6, '#ffb078', 2.5, '#c0c0e8', 1.45, '#6a6a60', 0.42, 0.5, 0.25], [8, '#ffe0ae', 2.7, '#d8ecff', 1.45, '#7a9060', 0.62, 0, 0],
  [12, '#fff3d8', 3.0, '#e4f3ff', 1.55, '#7c9a60', 0.95, 0, 0], [16.5, '#ffe4b0', 2.8, '#dcecff', 1.45, '#7a9060', 0.68, 0, 0],
  [18.6, '#ffa860', 3.1, '#dcc0dc', 1.45, '#9a7c60', 0.42, 0.45, 0], [20, '#f08c78', 1.9, '#a098d8', 1.45, '#504a6a', 0.34, 0.9, 0.6],
  [21, '#9ab4ff', 1.25, '#7c90e0', 1.6, '#48508a', 0.6, 1, 1], [24, '#9ab4ff', 1.25, '#7c90e0', 1.6, '#48508a', 0.75, 1, 1]
];
const hex = k => [1, 3, 5].map(i => parseInt(k.slice(i, i + 2), 16) / 255);
export function swiatloDla(godzina) {
  let i = 0; while (i < SWIATLO.length - 2 && SWIATLO[i + 1][0] <= godzina) i++;
  const A = SWIATLO[i], B = SWIATLO[i + 1], k = Math.max(0, Math.min(1, (godzina - A[0]) / (B[0] - A[0])));
  const l = j => typeof A[j] === 'string' ? hex(A[j]).map((v, q) => v + (hex(B[j])[q] - v) * k) : A[j] + (B[j] - A[j]) * k;
  // w dzień słońce wędruje z prawej (wschód) na lewą (zachód); zawsze świeci trochę od strony kamery, żeby twarze były jasne,
  // a o zmierzchu światło płynnie przechodzi w księżycowe (stałe miejsce), żeby cienie nie przeskakiwały
  const nocne = Math.max(0, Math.min(1, (l(8) - 0.2) / 0.4)), strona = Math.cos(Math.max(0, Math.min(1, (godzina - 5) / 16)) * Math.PI) * (1 - nocne) + 0.35 * nocne;
  return { slonce: l(1), silaSlonca: l(2), niebo: l(3), silaNieba: l(4), ziemia: l(5), wysokosc: l(6), okna: l(7), noc: l(8), kierunek: [strona * 0.85, l(6), 0.68] };
}
