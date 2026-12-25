// =====================================================================
// STAN GRY I ZAPIS. Zapis lokalny w przeglądarce (localStorage).
//
// Zasady (lekcja z części 1, incydent 4.12):
//  • zapis ma numer wersji formatu – przyszłe wersje gry go rozpoznają i przerobią
//  • przy wczytaniu WSZYSTKO jest sprawdzane i naprawiane (nieznany Kulfon,
//    pozycja poza mapą, ujemne przedmioty…), zamiast zawieszać grę
//  • przed nadpisaniem zostaje kopia poprzedniego zapisu („_poprzedni”)
//  • zapis można pobrać do pliku i wczytać z pliku (kopia bezpieczeństwa)
// =====================================================================
import { GATUNKI, RUCHY, PRZEDMIOTY } from '../dane/kulfony.js';
import { MAPY, SOLIDNE, START, DOM, STROJE } from '../dane/mapy.js';
import { przelicz, pdNaPoziom } from './kulfon.js';
import { UKLAD, odtworzOdwiedzone } from './mapa-swiata.js';

export const WERSJA_ZAPISU = 1;
const PREFIKS = 'kulfony2_zapis_v1:';

export function nowyStan(imie) {
  return {
    wersja: WERSJA_ZAPISU, imie: (imie || 'GRACZ').toUpperCase().slice(0, 10),
    mapa: START.mapa, x: START.x, y: START.y, kier: START.kier,
    druzyna: [], skrzynka: [], plecak: { kula: 0, mikstura: 0, pierog: 0 }, kd: 500,
    stroj: 0, flagi: {}, odwiedzone: {}, leczenie: { mapa: DOM.mapa, x: DOM.x, y: DOM.y }, widziane: {}, zlapane: {},
    czasGry: 0, utworzono: Date.now(), zapisano: 0,
    zmiany: ''   // wersja gry, której listę zmian gracz już widział (okno CO NOWEGO?, 2.18.0)
  };
}

const poleOk = (mapa, x, y) => {
  const m = MAPY[mapa];
  return !!m && Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < m.w && y < m.h && !SOLIDNE.has(m.kafle[y][x]) && !m.npc.some(n => n.x === x && n.y === y);
};

export function naprawKulfona(m) {
  if (!m || typeof m !== 'object' || !GATUNKI[m.id]) return null;
  const lvl = Math.max(1, Math.min(100, Math.floor(+m.lvl) || 1));
  const k = { id: m.id, nazwa: GATUNKI[m.id].nazwa, lvl, pd: Math.max(pdNaPoziom(lvl), Math.floor(+m.pd) || 0), ruchy: [] };
  if (k.pd >= pdNaPoziom(lvl + 1)) k.pd = pdNaPoziom(lvl);
  for (const r of Array.isArray(m.ruchy) ? m.ruchy : []) if (r && RUCHY[r.id] && k.ruchy.length < 4 && !k.ruchy.some(x => x.id === r.id))
    k.ruchy.push({ id: r.id, pp: Math.max(0, Math.min(RUCHY[r.id].pp, Math.floor(+r.pp) || 0)) });
  if (!k.ruchy.length) k.ruchy.push({ id: 'szarza', pp: RUCHY.szarza.pp });
  if (PRZEDMIOTY[m.przedmiot] && PRZEDMIOTY[m.przedmiot].trzymany) k.przedmiot = m.przedmiot;
  przelicz(k);
  k.pz = Math.max(0, Math.min(k.maxpz, Math.floor(+m.pz)));
  if (Number.isNaN(k.pz)) k.pz = k.maxpz;
  return k;
}

// Sprawdza i naprawia stan wczytany z zapisu. Zwraca { G, uwagi: [...] }.
export function napraw(dane) {
  const uwagi = [];
  if (!dane || typeof dane !== 'object') throw new Error('To nie jest zapis gry KULFONY 2.');
  if (dane.wersja > WERSJA_ZAPISU) throw new Error('Ten zapis pochodzi z nowszej wersji gry. Odśwież stronę (Ctrl+F5).');
  const G = Object.assign(nowyStan(dane.imie), {});
  G.imie = String(dane.imie || 'GRACZ').toUpperCase().slice(0, 10);
  for (const k of ['czasGry', 'utworzono', 'zapisano']) G[k] = Math.max(0, +dane[k] || 0);
  G.kd = Math.max(0, Math.min(999999, Math.floor(+dane.kd) || 0));
  G.stroj = Math.max(0, Math.min(STROJE.length - 1, Math.floor(+dane.stroj) || 0));
  G.zmiany = /^\d+\.\d+\.\d+$/.test(dane.zmiany) ? dane.zmiany : '';
  G.flagi = dane.flagi && typeof dane.flagi === 'object' ? { ...dane.flagi } : {};
  G.widziane = { ...(dane.widziane || {}) }; G.zlapane = { ...(dane.zlapane || {}) };
  for (const s of [G.widziane, G.zlapane]) for (const k of Object.keys(s)) if (!GATUNKI[k]) delete s[k];
  for (const k of Object.keys(PRZEDMIOTY)) G.plecak[k] = Math.max(0, Math.min(PRZEDMIOTY[k].jedyna ? 1 : 999, Math.floor(+(dane.plecak || {})[k]) || 0));
  const dr = (Array.isArray(dane.druzyna) ? dane.druzyna : []).map(naprawKulfona);
  const sk = (Array.isArray(dane.skrzynka) ? dane.skrzynka : []).map(naprawKulfona);
  if (dr.includes(null) || sk.includes(null)) uwagi.push('Pominięto nieznanego Kulfona z zapisu.');
  G.druzyna = dr.filter(Boolean); G.skrzynka = sk.filter(Boolean);
  while (G.druzyna.length > 6) G.skrzynka.push(G.druzyna.pop());
  if (!G.druzyna.length && G.skrzynka.length) G.druzyna.push(G.skrzynka.shift());
  if (G.druzyna.length && !G.druzyna.some(m => m.pz > 0)) { for (const m of G.druzyna) m.pz = m.maxpz; uwagi.push('Kulfony odpoczęły.'); }
  G.kier = ['up', 'down', 'left', 'right'].includes(dane.kier) ? dane.kier : 'down';
  const l = dane.leczenie || {};
  G.leczenie = poleOk(l.mapa, l.x, l.y) ? { mapa: l.mapa, x: l.x, y: l.y } : { mapa: DOM.mapa, x: DOM.x, y: DOM.y };
  if (poleOk(dane.mapa, dane.x, dane.y)) { G.mapa = dane.mapa; G.x = dane.x; G.y = dane.y; }
  else { G.mapa = G.leczenie.mapa; G.x = G.leczenie.x; G.y = G.leczenie.y; uwagi.push('Gracz stał w złym miejscu – przeniesiono go w bezpieczne.'); }
  // MAPA ŚWIATA (2.16.0): odwiedzone miejsca; starsze zapisy – odtwarzane z postępu fabuły
  if (dane.odwiedzone && typeof dane.odwiedzone === 'object') { G.odwiedzone = {}; for (const k of Object.keys(dane.odwiedzone)) if (UKLAD[k]) G.odwiedzone[k] = 1; }
  else G.odwiedzone = odtworzOdwiedzone(G);
  return { G, uwagi };
}

// --- przechowywanie. `mag` to localStorage (albo jego podróbka w testach) ---
const klucz = imie => PREFIKS + String(imie).toUpperCase();

export function listaZapisow(mag) {
  const out = [];
  for (let i = 0; i < mag.length; i++) {
    const k = mag.key(i);
    if (!k || !k.startsWith(PREFIKS) || k.endsWith('_poprzedni')) continue;
    try { const d = JSON.parse(mag.getItem(k)); out.push({ imie: d.imie, zapisano: d.zapisano || 0, kulfony: (d.druzyna || []).length, czas: d.czasGry || 0 }); }
    catch (e) { out.push({ imie: k.slice(PREFIKS.length), uszkodzony: true }); }
  }
  return out.sort((a, b) => (b.zapisano || 0) - (a.zapisano || 0));
}

export function zapisz(G, mag) {
  G.zapisano = Date.now();
  const k = klucz(G.imie), stary = mag.getItem(k);
  if (stary) mag.setItem(k + '_poprzedni', stary);
  mag.setItem(k, JSON.stringify(G));
}

export function wczytaj(imie, mag) {
  const k = klucz(imie);
  for (const kk of [k, k + '_poprzedni']) {
    const s = mag.getItem(kk); if (!s) continue;
    try { const r = napraw(JSON.parse(s)); if (kk !== k) r.uwagi.push('Główny zapis był uszkodzony – wczytano poprzedni.'); return r; }
    catch (e) { if (kk !== k) throw e; }
  }
  throw new Error('Nie ma zapisu gracza ' + imie + '.');
}

export function usunZapis(imie, mag) { mag.removeItem(klucz(imie)); }   // kopia _poprzedni zostaje

export function doPliku(G) { return JSON.stringify({ gra: 'KULFONY 2', ...G }, null, 1); }
export function zPliku(tekst) {
  const d = JSON.parse(tekst);
  if (d.gra !== 'KULFONY 2') throw new Error('To nie jest plik zapisu KULFONY 2.');
  delete d.gra; return napraw(d);
}
