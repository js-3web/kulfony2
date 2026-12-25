// =====================================================================
// ŚWIAT 3D – zamienia mapę (src/dane/mapy.js) na gładkie bryły (ksztalty.js) i ziemię (teren.js).
// Pole (x, y) mapy leży w świecie 3D w punkcie (x, 0, y): oś X w prawo, oś Z „w dół” mapy.
// Na dworze wokół mapy dorysowujemy pas krajobrazu (DAL pól), żeby świat nie kończył się nagle.
// =====================================================================
import * as THREE from '../../vendor/three/three.module.js';
import { odcien, szum } from './woksele.js';
import { bryly, kolorRGB, MATERIAL } from './ksztalty.js';
import { zbudujTeren, DAL } from './teren.js';
import { schowekNa, znaleziony } from '../logika/schowki.js';
import { kafelUkryty, nawiedzona } from '../logika/swiat.js';
import { korytarze, przezTrawe, DROGA } from '../logika/drogi.js';

const WYS_SCIANY = 1.5;

function kafelZ(m, x, y) {   // poza mapą: drogi/woda/piasek ciągną się dalej, reszta to las (albo skały)
  const u = kafelUkryty(m, x, y, F); if (u) return u;   // ścieżka, której jeszcze nie widać
  for (const z of m.zmiany || []) if (F[z.flaga] && z.kafle[x + ',' + y]) return z.kafle[x + ',' + y];   // np. nowy most po finale
  if (y >= 0 && y < m.h && x >= 0 && x < m.w) return m.kafle[y][x];
  if (KOR.has(x + ',' + y)) return KOR.get(x + ',' + y);   // droga za wyjściem z mapy
  const by = Math.max(0, Math.min(m.h - 1, y)), bx = Math.max(0, Math.min(m.w - 1, x)), k = kafelUkryty(m, bx, by, F) || m.kafle[by][bx];   // najbliższe pole na brzegu mapy
  return '=~p'.includes(k) ? k : (m.obrzeze || 'T');
}

// flagi gracza: zmieniają wygląd kilku kafli (rozbita skała, odgruzowana kopalnia)
let KOR = new Map();   // drogi za wyjściami z mapy (korytarze() z logika/drogi.js)
let TER, WESOLO = false;   // rodzaj terenu tej mapy ('upiorny' = nawiedzona); WESOLO: po odczarowaniu rośnie dużo więcej kwiatów
let F = {}, LW = null, SZ = null, LAMPY = [], OSZCZEDNIE = false, Y0 = () => 0;   // LW: bryły świecące, SZ: szyby, LAMPY: miejsca, w których wieczorem pali się światło, Y0(x, y): wysokość ziemi
export function zbudujMape(m, flagi = {}, { oszczednie = false } = {}) {
  F = flagi; KOR = korytarze(m, flagi);
  TER = nawiedzona(m.id, flagi) ? 'upiorny' : m.teren; WESOLO = !!m.nawiedzona && TER !== 'upiorny';
  const g = new THREE.Group(), B = bryly(), D = bryly(), W = bryly(); let teren = null;
  LW = bryly(); SZ = bryly(); LAMPY = []; OSZCZEDNIE = oszczednie;
  if (m.wnetrze) wnetrze(m, B, D, W);
  else {
    teren = zbudujTeren(m, (x, y) => kafelZ(m, x, y), { teren: TER || 'trawa', miasto: miasto(m), sciezkaWTrawie: (x, y) => przezTrawe(m, x, y) });
    Y0 = teren.wysokosc; g.add(teren.ziemia); if (teren.tafla) g.add(teren.tafla);
    dwor(m, B, D, W);
  }
  // B – rzuca cień, D – drobiazgi bez cienia, W – trawa i zboże, LW – świeci zawsze, SZ – szyby (świecą wieczorem)
  g.add(...B.build(MATERIAL.bryla, { cien: true }), ...D.build(MATERIAL.bryla), ...W.build(MATERIAL.trawa), ...LW.build(MATERIAL.swiecacy, { odbiera: false }), ...SZ.build(MATERIAL.szyba, { odbiera: false }));
  g.userData.lampy = LAMPY; g.userData.wysokosc = teren && teren.wysokosc;
  // zwalnianie pamięci karty graficznej: materiały są wspólne dla wszystkich map, więc usuwamy tylko kształty
  g.userData.zwolnij = () => { if (teren) teren.zwolnij(); for (const o of g.children) o.geometry.dispose(); };
  return g;
}
// Miasto poznajemy po długim chodniku: tam droga jest asfaltem
const miasto = m => !!((m.kafle[1] || '').includes('aaa') || (m.kafle[5] || '').includes('aaa'));

// SCHOWKI: złoty błysk (świeci i pulsuje jak lawa), dopóki gracz niczego tu nie znalazł.
// W domach błysku nie ma – szafy i półki trzeba sprawdzać samemu.
const blysk = (s, x, h, z) => { if (!znaleziony(F, s)) { LW.add(x, h, z, 0.26, 0.08, 0.06, '#ffe060'); LW.add(x, h, z, 0.08, 0.26, 0.06, '#ffe060'); } };
function dziwneDrzewo(s, B, D, x, y) {   // krzywy pień z dziuplą i fioletowe liście – z daleka widać, że inne niż wszystkie
  B.walec(x - 0.12, 0, y, 0.55, 0.22, 0.17, '#5a4668', { boki: 10 }); B.walec(x + 0.02, 0.45, y, 0.5, 0.17, 0.12, '#6a5478', { boki: 10 });
  D.kula(x - 0.12, 0.36, y + 0.17, 0.12, 0.16, 0.06, '#201828', { detal: 1 });
  B.kula(x + 0.1, 1.2, y, 0.52, 0.42, 0.5, '#7a40b4', { gora: '#c890f8', guzy: 0.1, f: 3, wiatr: 0.4 });
  for (const [a, h, b, q] of [[-0.32, 1.25, 0.12, 0.27], [0.42, 1.3, 0.1, 0.29], [0.06, 1.62, 0, 0.31], [0.1, 1.05, 0.34, 0.26]]) B.kula(x + a, h, y + b, q, q, q, '#8a50c0', { gora: '#d8a8ff', guzy: 0.07, f: a * 9, detal: 1, wiatr: 0.4 });
  blysk(s, x - 0.12, 0.36, y + 0.22);
}

// NAWIEDZONE legowisko (2.20): łyse, powykręcane drzewa z fioletowymi oczami w dziuplach, blade grzybki zamiast kwiatów, błędne ogniki
function upiorneOzdoby(ch, x, y, r, r2, B, D, daleko) {
  if (ch === 'T') {   // powykręcany pień z gołymi konarami
    const h = Y0(x, y), k = odcien('#3a3040', r, 0.1), s = r2 > 0.5 ? 1 : -1;
    if (daleko) { if ((x + y) % 2 === 0) { B.walec(x, h, y, 1.7, 0.2, 0.06, k, { boki: 6, denko: false }); for (const q of [-1, 1]) B.add(x + q * 0.25, h + 1.3, y, 0.07, 0.65, 0.07, '#4a3e58', { rz: -q * 0.9, r: 0.03 }); } return; }
    B.walec(x, h, y, 0.8, 0.19, 0.13, k, { boki: 9 }); B.walec(x + s * 0.03, h + 0.75, y, 0.75, 0.13, 0.05, '#443850', { boki: 8 }); B.kula(x, h + 0.78, y, 0.14, 0.12, 0.14, k, { detal: 1 });
    for (const [a, w, d, q] of [[s * 0.24, 1.15, 0.62, -s * 1.0], [-s * 0.22, 1.35, 0.55, s * 0.85], [s * 0.42, 1.52, 0.34, -s * 0.3], [-s * 0.42, 1.66, 0.3, s * 0.25]]) B.add(x + a, h + w, y, 0.075, d, 0.075, '#4a3e58', { rz: q, r: 0.03 });
    if (r > 0.6) for (const a of [-0.06, 0.06]) LW.kula(x + a, h + 0.82, y + 0.13, 0.035, 0.05, 0.02, '#d060ff', { detal: 1 });
  }
  if (ch === 'f') [[-0.2, -0.15], [0.2, 0.15], [-0.05, 0.28]].forEach(([a, b]) => { D.walec(x + a, 0, y + b, 0.2, 0.045, 0.03, '#c8c0d8', { boki: 7 }); LW.kula(x + a, 0.2, y + b, 0.12, 0.08, 0.12, '#40b098', { gora: '#90f8d8', detal: 1 }); });
  if (ch === '.' && r > 0.9) LW.kula(x + r2 - 0.5, 0.7 + r2 * 0.5, y, 0.06, 0.06, 0.06, '#a0f0e0', { detal: 1 });
}

// ---------------------------------------------------------------- rośliny i kamienie
const losowo = (x, y, i) => szum(x * 3.7 + i * 1.31, y * 2.9 - i * 0.77);
const LISCIE = [['#2c7d3c', '#86cf52'], ['#33893a', '#a0d64e'], ['#2a7446', '#6cc064'], ['#3f8c34', '#b8d850']];
function drzewo(B, x, y, daleko) {   // dwa rodzaje: liściaste (kilka zachodzących na siebie kul) i świerk (nakładające się stożki)
  const r = szum(x, y), r2 = szum(y + 7, x + 3), snieg = TER === 'snieg', s = (0.9 + r * 0.3) * (daleko ? 1.12 : 1);
  const a = x + (r - 0.5) * (daleko ? 0.5 : 0.16), b = y + (r2 - 0.5) * (daleko ? 0.5 : 0.16), h = Y0(a, b), f = r * 20, w = 0.55;
  if (snieg || r2 > 0.74) {
    B.walec(a, h, b, 0.4 * s, 0.13, 0.1, '#6a4630', { boki: 7, denko: false });
    const k = snieg ? ['#2f6a56', '#f2f8fc'] : ['#1f6242', '#4fa65c'], boki = daleko ? 8 : 12;
    for (let i = 0; i < 4; i++) B.walec(a, h + (0.28 + i * 0.4) * s, b, 0.72 * s, (0.62 - i * 0.12) * s, 0.02, k[0], { boki, gora: k[1], denko: false, wiatr: 0.2 + i * 0.25 });
    return;
  }
  const [c, g] = LISCIE[Math.floor(r * 4) % 4], d = daleko ? 1 : 2;
  if (!daleko) B.walec(a, h - 0.05, b, 0.8 * s, 0.17, 0.1, '#6e4529', { gora: '#8a5c38', boki: 8, denko: false });
  B.kula(a, h + 1.12 * s, b, 0.56 * s, 0.56 * s, 0.54 * s, c, { gora: g, detal: d, guzy: 0.09, f, wiatr: w, cien: 0.5 });
  if (daleko) return;
  for (let i = 0; i < 4; i++) {   // mniejsze kępy liści dookoła korony
    const t = f + i * 1.65, q = 0.3 + losowo(x, y, i) * 0.12, u = 0.36 * s;
    B.kula(a + Math.cos(t) * u, h + (0.98 + (i % 2) * 0.34 + losowo(y, x, i) * 0.16) * s, b + Math.sin(t) * u, q * s, q * s * 0.92, q * s, c, { gora: g, detal: 1, guzy: 0.06, f: t, wiatr: w, cien: 0.45 });
  }
  if (r > 0.86) for (let i = 0; i < 5; i++) { const t = i * 1.3 + f; B.kula(a + Math.cos(t) * 0.52 * s, h + (0.95 + losowo(x, y, i + 9) * 0.4) * s, b + Math.abs(Math.sin(t)) * 0.5 * s, 0.07, 0.07, 0.07, '#e03a30', { gora: '#ff7a5a', detal: 1, wiatr: w }); }   // jabłoń
}
function krzak(B, x, y, s = 1) {
  const r = szum(x, y), h = Y0(x, y), [c, g] = TER === 'snieg' ? ['#4a7a68', '#f4f9fc'] : LISCIE[Math.floor(r * 4) % 4];
  for (const [a, b, q] of [[0, 0.02, 0.36], [-0.27, 0.08, 0.26], [0.27, 0.04, 0.28]]) B.kula(x + a * s, h + 0.24 * s, y + b * s, q * s, q * s, q * s * 0.95, c, { gora: g, detal: 1, guzy: 0.08, f: r * 9 + a, wiatr: 0.15, cien: 0.5 });
  if (r > 0.5 && TER !== 'snieg') for (let i = 0; i < 4; i++) B.kula(x + (losowo(x, y, i) - 0.5) * 0.7 * s, h + 0.36 * s, y + 0.22 * s + losowo(y, x, i) * 0.08, 0.045, 0.045, 0.045, '#e04040', { detal: 1 });
}
function glaz(B, x, y, sx, sy, sz, kolor, gora, f, detal = 2) { B.kula(x, Y0(x, y) + sy * 0.55, y, sx, sy, sz, kolor, { gora, guzy: 0.14, f, detal, cien: 0.45 }); }
function skala(m, B, x, y, daleko, niska) {   // sąsiednie głazy zachodzą na siebie, więc wyglądają jak jeden skalny grzbiet
  const r = szum(x, y), r2 = szum(y + 7, x + 3), popiol = TER === 'popiol', szczyt = /orle|gniazdowo|droga_zw/.test(m.id);
  const k = odcien(popiol ? '#5c4c46' : '#8b7f74', r2, 0.12), g = popiol ? '#8c7468' : szczyt && r > 0.45 ? '#f4f8fc' : r > 0.6 ? '#a9b078' : '#bdb2a2', h = niska ? 0.3 + r * 0.1 : 0.7 + r * 0.45;
  glaz(B, x + (r2 - 0.5) * 0.14, y, 0.72, h * 1.05, 0.68, k, g, r * 9, daleko ? 1 : 2);
  if (!niska && !daleko && r > 0.35) glaz(B, x + (r - 0.5) * 0.7, y + 0.34, 0.27, 0.26, 0.25, odcien(k, r, 0.1), g, r2 * 7, 1);
}
const PLATKI = ['#ff6a6a', '#ffd83c', '#ff9ad2', '#ffffff', '#b088ff', '#ff9a3c'];
function kwiat(D, W, x, y, i) {
  const a = x + (losowo(x, y, i) - 0.5) * 0.86, b = y + (losowo(y, x, i) - 0.5) * 0.86, h = 0.17 + losowo(x, y, i + 5) * 0.12, k = PLATKI[Math.floor(szum(x * 2 + (i >> 1), y) * 6) % 6], w = h * 0.7;
  W.zdzblo(a, 0, b, h, 0.035, losowo(x, y, i + 2) * 6, 0.03, '#2f7a34', '#4a9a40');
  for (let q = 0; q < 5; q++) { const t = q * 1.2566 + i; D.kula(a + Math.cos(t) * 0.052, h, b + Math.sin(t) * 0.052 + 0.02, 0.042, 0.022, 0.042, k, { detal: 0, wiatr: w, cien: 0.1 }); }
  D.kula(a, h + 0.018, b + 0.02, 0.032, 0.026, 0.032, k === '#ffd83c' ? '#e08020' : '#ffc830', { detal: 0, wiatr: w });
}
function kepka(W, x, y, ile, wys, rozrzut, dol, gora, ziarno = 0) {   // 17.3: bez tego na polach z x = y źdźbła stałyby w jednej linii
  for (let i = 0; i < ile; i++) {
    const a = x + (losowo(x + ziarno, y, i) - 0.5) * rozrzut, b = y + (losowo(y + 17.3, x + ziarno, i) - 0.5) * rozrzut, q = losowo(x, y, i + 3);
    W.zdzblo(a, Y0(a, b) - 0.02, b, wys * (0.65 + q * 0.6), 0.05 + q * 0.035, q * 6.3, 0.06 + q * 0.14, dol, gora);
  }
}
const deski = (B, x, y, wzdluzX, kolor) => { for (let i = 0; i < 4; i++) { const p = -0.375 + i * 0.25, q = szum(x * 4 + i, y); if (wzdluzX) B.add(x + p, 0.0 + q * 0.015, y, 0.23, 0.1, 1.04, odcien(kolor, q, 0.14), { r: 0.03 }); else B.add(x, 0.0 + q * 0.015, y + p, 1.04, 0.1, 0.23, odcien(kolor, q, 0.14), { r: 0.03 }); } };

// ---------------------------------------------------------------- MIEJSCA Z NAGRODAMI (mapy-miejsca.js)
// Jaśniej lub ciemniej przez mnożenie: odcien() dodaje i odejmuje, więc z ciemnych kolorów robi czerń
const jasnosc = (hex, k) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
function palma(B, D, x, y, daleko) {   // wygięty pień z pierścieni, liście z trzech zwisających kawałków, orzechy kokosowe
  const r = szum(x, y), r2 = szum(y + 7, x + 3), k = (r - 0.5) * 0.36, h0 = Y0(x, y);
  for (let i = 0; i < 5; i++) B.walec(x + k * i * i * 0.1, h0 + i * 0.34, y, 0.37, 0.13 - i * 0.008, 0.105 - i * 0.008, i % 2 ? '#8e6638' : '#a67c48', { boki: daleko ? 6 : 10, denko: false });
  const tx = x + k * 1.9, ty = h0 + 1.72;
  for (let i = 0; i < 7; i++) {
    const t = i * 0.8976 + r * 6, c = Math.cos(t), s = Math.sin(t), z = odcien('#2f9440', losowo(x, y, i), 0.12);
    for (const [d, h, a, b] of daleko ? [[0.42, 0, 0.36, 0.14]] : [[0.2, 0.06, 0.2, 0.1], [0.46, 0.02, 0.2, 0.12], [0.7, -0.14, 0.17, 0.09]]) B.kula(tx + c * d, ty + h, y + s * d, a * Math.abs(c) + b * Math.abs(s), 0.055, a * Math.abs(s) + b * Math.abs(c), z, { gora: '#8ad450', detal: 1, wiatr: 0.7 });
  }
  if (!daleko && r2 > 0.35) for (const [a, b] of [[0.11, 0.1], [-0.1, 0.12], [0.01, 0.16]]) B.kula(tx + a, ty - 0.08, y + b, 0.085, 0.09, 0.085, '#6a4426', { gora: '#96683c', detal: 1 });
}
function kopiec(B, D, x, y, pusty) {   // usypany piasek z czerwonym krzyżykiem; rozkopany = dołek
  if (pusty) {
    D.kula(x, 0.0, y, 0.34, 0.05, 0.28, '#7a5a30', { detal: 1 }); for (const [a, b, q] of [[-0.36, 0, 0.17], [0.36, 0.05, 0.16], [0, -0.3, 0.18], [0.1, 0.33, 0.14]]) B.kula(x + a, 0.04, y + b, q, 0.12, q * 0.85, '#d8b870', { gora: '#f4e0a0', detal: 1, guzy: 0.08, f: a * 9 });
    return;
  }
  B.kula(x, 0.02, y, 0.48, 0.3, 0.44, '#cfa85c', { gora: '#f2dc9c', guzy: 0.05, f: x });
  for (const s of [-1, 1]) D.add(x, 0.33, y + 0.02, 0.56, 0.05, 0.12, '#e02c2c', { ry: s * 0.75, r: 0.02 });
}
function krysztal(B, x, y, r, kolor) {
  B.kula(x, 0.08, y, 0.46, 0.18, 0.4, '#5a5668', { gora: '#807c94', guzy: 0.1, f: r * 9, detal: 1 });
  for (const [a, b, w, h] of [[0, 0, 0.16, 0.95 + r * 0.3], [-0.24, 0.08, 0.11, 0.6], [0.24, 0.12, 0.11, 0.5 + r * 0.2], [0.1, -0.2, 0.1, 0.7]]) {   // sześciokątne słupki ze szpicem
    LW.walec(x + a, 0.1, y + b, h, w, w * 0.85, jasnosc(kolor, 0.55), { boki: 6, gora: kolor, denko: false }); LW.walec(x + a, 0.1 + h, y + b, w * 1.3, w * 0.85, 0, kolor, { boki: 6, gora: '#ffffff', denko: false });
  }
}
// Lustro stoi przy ścianie: w górnym rzędzie pokoju z tyłu pola, w dolnym z boku (żeby nie zasłaniało gracza).
// Oba lustra jednej pary mają ten sam kolor, więc można się nauczyć drogi.
const KOLORY_LUSTER = ['#58c8f0', '#f078b8', '#78e078', '#f0d048', '#b088f0', '#f09048', '#50e0c8', '#f06868', '#88a8f8', '#c8e858'];
function krysztalik(x, y, z, kolor) { for (const [a, h] of [[0, 0.2], [0.09, 0.13], [-0.08, 0.12]]) LW.walec(x + a, y, z, h, 0.045, 0, kolor, { boki: 6, gora: '#ffffff', denko: false }); }
function lustro(m, B, D, x, y) {
  const i = m.lustra.findIndex(l => l.includes(x + ',' + y)), zepsute = m.lustra[i][0] === m.lustra[i][1], kolor = zepsute ? '#9098a0' : KOLORY_LUSTER[i % KOLORY_LUSTER.length];
  D.add(x, 0.012, y, 0.82, 0.03, 0.82, kolor, { r: 0.01 });   // dywanik w kolorze lustra
  const tyl = m.kafle[y - 1][x] === '#', s = m.kafle[y][x - 1] === '#' ? -1 : 1;
  // P: a = wzdłuż ściany, g = odległość od ściany; ten sam opis dla lustra z tyłu i z boku
  const P = (S, a, h, g, w, wys, gl, k, o) => tyl ? S.add(x + a, h, y - 0.42 + g, w, wys, gl, k, o) : S.add(x + s * (0.42 - g), h, y + a, gl, wys, w, k, o);
  P(B, 0, 0.75, 0, 0.92, 1.5, 0.12, '#d8a830', { r: 0.05, gora: '#ffe080' }); P(LW, 0, 0.75, 0.05, 0.72, 1.26, 0.05, jasnosc(kolor, 0.8), { r: 0.02, gora: kolor });
  P(LW, -0.14, 0.95, 0.085, 0.07, 0.5, 0.01, '#ffffff', { r: 0.004 }); P(LW, 0.0, 1.05, 0.085, 0.04, 0.3, 0.01, '#ffffff', { r: 0.004 });
  if (tyl) B.kula(x, 1.55, y - 0.42, 0.12, 0.1, 0.08, '#e8b838', { gora: '#fff0a0', detal: 1 });
}
// ZŁOTA SKRZYNIA świeci, dopóki jest pełna; zwykła jest drewniana. Otwarta ma odchylone wieko i ciemny środek.
function skrzyniaWnetrza(m, B, D, x, y) {
  const s = m.skrzynie[x + ',' + y] || {}, pusta = !!F[s.flaga], zl = !!s.zlota, w = zl ? 0.84 : 0.72, [skrz, wieko, jasne, okucie] = zl ? ['#d89c20', '#f0bc38', '#fff0a0', '#fff4c0'] : ['#b0702e', '#8a5424', '#b87c3c', '#e0b040'];
  B.add(x, 0.23, y, w, 0.46, 0.54, skrz, { r: 0.05 });
  if (pusta) { B.add(x, 0.68, y - 0.3, w + 0.04, 0.44, 0.14, wieko, { r: 0.06, gora: jasne, rx: -0.2 }); D.add(x, 0.465, y, w - 0.14, 0.03, 0.4, '#30200c'); }
  else { B.add(x, 0.52, y, w + 0.05, 0.22, 0.6, wieko, { r: 0.1, gora: jasne }); D.add(x, 0.4, y + 0.3, 0.16, 0.2, 0.06, okucie, { r: 0.03 }); }
  for (const a of [-0.29, 0.29]) B.add(x + a, pusta ? 0.24 : 0.33, y, 0.09, pusta ? 0.49 : 0.62, pusta ? 0.57 : 0.63, okucie, { r: 0.03 });
  if (zl && !pusta) for (const [a, h, b] of [[-0.45, 0.8, 0.2], [0.42, 0.95, 0.1], [0, 1.1, 0], [-0.2, 0.95, -0.2]]) { LW.add(x + a, h, y + b, 0.16, 0.035, 0.03, '#ffe860'); LW.add(x + a, h, y + b, 0.035, 0.16, 0.03, '#fff4b0'); }   // iskierki
}

// ---------------------------------------------------------------- świat na dworze, pole po polu
function dwor(m, B, D, W) {
  const popiol = TER === 'popiol', snieg = TER === 'snieg', upior = TER === 'upiorny';
  const [t1, t2] = upior ? ['#3a3056', '#6a58a0'] : popiol ? ['#5a4c44', '#a08c74'] : snieg ? ['#7fa39a', '#f0f8fa'] : ['#3f9440', '#9fdc5c'];   // trawa: dół i czubek źdźbła
  for (let y = -DAL; y < m.h + DAL; y++) for (let x = -DAL; x < m.w + DAL; x++) {
    const ch = kafelZ(m, x, y), r = szum(x, y), r2 = szum(y + 7, x + 3), poza = Math.max(-x, x - m.w + 1, -y, y - m.h + 1), daleko = poza > 2 || (OSZCZEDNIE && poza > 0);
    if (ch === '~') {   // trzcina i lilie wodne przy brzegu (tylko na zwykłych, spokojnych wodach)
      if (poza > 0 || m.morze || popiol || snieg || upior || m.kafle.some(w => w.includes('p'))) continue;
      const brzeg = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => '.,f'.includes(kafelZ(m, x + a, y + b)));
      if (brzeg && r > 0.55) { kepka(W, x, y, 9, 0.75, 0.6, '#3f7a3c', '#a8c060', 2); for (let i = 0; i < 2; i++) { const a = x + (losowo(x, y, i) - 0.5) * 0.5, b = y + (r2 - 0.5) * 0.4; D.walec(a, -0.2, b, 0.75, 0.012, 0.012, '#6a8a40', { boki: 4 }); D.kula(a, 0.52, b, 0.045, 0.13, 0.045, '#7a4a28', { detal: 1 }); } }
      else if (r2 > 0.72) { D.walec(x + r - 0.5, -0.155, y, 0.02, 0.2, 0.2, '#3f9a4a', { gora: '#6cc060', boki: 12 }); if (r > 0.5) { for (let q = 0; q < 6; q++) D.kula(x + r - 0.5 + Math.cos(q) * 0.06, -0.09, y + Math.sin(q) * 0.06, 0.05, 0.04, 0.05, '#ffc0e0', { gora: '#ffffff', detal: 0 }); } }
      continue;
    }
    if (ch === 'm') { deski(B, x, y, false, '#b07c4a'); for (const s of [-1, 1]) if (!'m='.includes(kafelZ(m, x + s, y))) { B.add(x + s * 0.47, 0.42, y, 0.09, 0.09, 1.04, '#9a6a3c', { r: 0.03 }); B.walec(x + s * 0.47, -0.6, y - 0.45, 1.1, 0.06, 0.06, '#7a5230', { boki: 8 }); } continue; }
    if (ch === '=' || (ch === ',' && przezTrawe(m, x, y))) { sciezka(m, B, D, x, y, r); if (ch === ',') for (const b of [-0.4, 0.4]) kepka(W, x, y + b, 8, 0.38, 0.24, t1, t2, b * 10); continue; }
    if (ch === 'a') {   // chodnik rysuje teren.js; tu tylko latarnie
      if (x % 4 === 1 && kafelZ(m, x, y + 1) === '=') latarnia(B, x - 0.4, y + 0.38);
      continue;
    }
    if (ch === 'g') {   // grządki: kapusty i marchewki
      for (const dz of [-0.25, 0.25]) for (const dx of [-0.26, 0.22]) {
        if ((x + y) % 2) { D.kula(x + dx, 0.09, y + dz, 0.13, 0.11, 0.13, '#5fa848', { gora: '#c4e888', guzy: 0.16, f: dx * 9 + r, detal: 1 }); }
        else { D.kula(x + dx, 0.03, y + dz, 0.05, 0.06, 0.05, '#f08028', { detal: 1 }); kepka(W, x + dx, y + dz, 5, 0.26, 0.08, '#2f8a34', '#7acc4c', dx * 7); }
      }
      continue;
    }
    if (ch === 'd') { deski(B, x, y, true, '#a87445'); for (const [a, b] of [[-0.45, -0.45], [0.45, 0.45]]) B.walec(x + a, -0.65, y + b, 0.85, 0.07, 0.065, '#6a4a2a', { boki: 8, gora: '#8a6440' }); continue; }
    if (ch === 'b') { B.walec(x, -0.2, y, 0.3, 0.3, 0.26, '#e03a34', { boki: 14 }); B.walec(x, 0.1, y, 0.3, 0.24, 0.12, '#f8f8f4', { boki: 14 }); B.walec(x, 0.4, y, 0.25, 0.05, 0.05, '#e03a34', { boki: 8 }); LW.kula(x, 0.72, y, 0.09, 0.09, 0.09, '#ffe860', { detal: 1 }); continue; }
    const schowek = schowekNa(m.id, x, y);
    if (ch === 'R') {   // skała; tuż pod drogą niska, żeby nie zasłaniała drogi i gracza
      skala(m, daleko ? D : B, x, y, daleko, DROGA.has(kafelZ(m, x, y - 1)));
      if (schowek) { D.add(x, 0.35, y + 0.6, 0.3, 0.4, 0.06, '#2a2420'); blysk(schowek, x, 0.35, y + 0.68); }   // szczelina ze schowkiem
      continue;
    }
    if (ch === 'L') { if (r > 0.86) LW.kula(x + (r2 - 0.5) * 0.5, -0.19, y + (r - 0.93) * 5, 0.13, 0.07, 0.13, '#ffb030', { gora: '#fff0a0', detal: 1 }); continue; }
    if (ch === 'i') continue;
    if (ch === 'p') {   // muszelki, rozgwiazdy i kamyki
      if (r > 0.86) D.kula(x - 0.2, 0.03, y + 0.1, 0.08, 0.05, 0.07, '#f0d8c8', { gora: '#fff6ee', detal: 1, guzy: 0.1 });
      else if (r > 0.8) for (let q = 0; q < 5; q++) D.kula(x + Math.cos(q * 1.257) * 0.06, 0.02, y + Math.sin(q * 1.257) * 0.06, 0.055, 0.025, 0.055, '#f07048', { detal: 0 });
      continue;
    }
    if (ch === 'Y') { kepka(W, x, y, OSZCZEDNIE ? 16 : 30, 0.88, 1.0, '#a8842c', '#f6d468'); for (let i = 0; i < 9; i++) { const a = x + (losowo(x, y, i) - 0.5) * 0.9, b = y + (losowo(y, x, i) - 0.5) * 0.9; D.kula(a, 0.84 + losowo(x, y, i + 4) * 0.14, b, 0.04, 0.12, 0.04, '#e0a830', { gora: '#ffe488', detal: 0, wiatr: 0.9 }); } }   // wysokie zboże (z ODZNAKĄ KŁOSA da się przez nie przejść)
    if (ch === 'C') {   // pęknięta skała – po użyciu KILOFA zostaje tylko gruz
      if (F.kilof) for (let i = 0; i < 5; i++) glaz(D, x - 0.3 + losowo(x, y, i) * 0.6, y - 0.3 + losowo(y, x, i) * 0.6, 0.1, 0.07, 0.09, '#8a8078', '#b0a698', i, 1);
      else { glaz(B, x, y, 0.5, 0.62, 0.46, '#8c8178', '#bcb0a2', r * 9); for (const [a, b, q, z] of [[0, 0.5, 0.5, 0.15], [-0.1, 0.62, 0.3, 1.0], [0.12, 0.36, 0.26, -0.9]]) D.add(x + a, b, y + 0.475, 0.05, q, 0.05, '#3a322c', { rz: z }); }
    }
    if ('.fSKcFX'.includes(ch) && !upior && !daleko) {   // zwykła łąka: kępki trawy, czasem kwiatek albo kamyk
      if (r > 0.3) kepka(W, x + (r2 - 0.5) * 0.6, y + (r - 0.65) * 0.9, OSZCZEDNIE ? 3 : 6, 0.16 + r2 * 0.1, 0.28, t1, t2);
      if (ch === '.' && !popiol && !snieg && r2 > 0.88) kwiat(D, W, x, y, 0);
      if (ch === '.' && r2 < 0.05) glaz(D, x + r * 0.6 - 0.3, y + 0.2, 0.1, 0.07, 0.09, '#8a8078', snieg ? '#ffffff' : '#c0b8a8', r * 9, 1);
    }
    if (ch === ',') { kepka(W, x, y, OSZCZEDNIE ? 24 : 52, 0.52, 1.04, upior || popiol || snieg ? t1 : '#1f7a34', upior || popiol || snieg ? t2 : '#7cc83c'); if (r > 0.75 && !upior && !popiol) kwiat(D, W, x, y, 1); }   // wysoka trawa
    if (upior) upiorneOzdoby(ch, x, y, r, r2, daleko ? D : B, D, daleko);
    if ((ch === 'f' && !upior) || (WESOLO && ch === '.' && r2 > 0.55)) for (let i = 0; i < 6; i++) kwiat(D, W, x, y, i);
    if (ch === 'T' && upior) continue;   // narysowane w upiorneOzdoby
    if (ch === 'x') kopiec(B, D, x, y, F['kopiec_' + x + '_' + y]);
    if (ch === 'T' && schowek) dziwneDrzewo(schowek, B, D, x, y);
    else if (ch === 'T' && m.drzewa === 'palmy' && !DROGA.has(kafelZ(m, x, y - 1))) palma(daleko ? D : B, D, x, y, daleko);
    else if (ch === 'T' && DROGA.has(kafelZ(m, x, y - 1))) krzak(B, x, y);   // drzewo tuż pod drogą zasłaniałoby gracza – rośnie tam krzak
    else if (ch === 'T') drzewo(daleko ? D : B, x, y, daleko);
    if (ch === 'j') {   // kamienna pochodnia; po zapaleniu – płomień
      B.walec(x, 0, y, 0.25, 0.36, 0.3, '#5a524c', { gora: '#7a7068' }); B.walec(x, 0.25, y, 0.85, 0.17, 0.13, '#6a625a', { boki: 12 }); B.walec(x, 1.08, y, 0.18, 0.18, 0.3, '#3a3430', { boki: 12, gora: '#5a524c' });
      if (F['pochodnia_' + x + '_' + y]) { LW.kula(x, 1.46, y, 0.2, 0.32, 0.2, '#f05a14', { gora: '#ffb030' }); LW.kula(x, 1.42, y + 0.1, 0.12, 0.22, 0.12, '#ffe060', { gora: '#fff6b0', detal: 1 }); LAMPY.push({ x, y: 1.4, z: y, zawsze: true, kolor: '#ff8030' }); }
    }
    if (ch === 'S') { B.walec(x, 0, y, 0.72, 0.07, 0.055, '#7a5230', { boki: 8 }); B.add(x, 0.72, y + 0.02, 0.76, 0.46, 0.1, '#c08a50', { r: 0.05, gora: '#dcae70' }); for (const [a, b, q] of [[0, 0.8, 0.5], [-0.06, 0.7, 0.4], [0.02, 0.6, 0.46]]) D.add(x + a, b, y + 0.075, q, 0.035, 0.02, '#7a4a2a'); }
    if (ch === 'F') {   // płot: deski w poziomie albo w pionie – zależnie od sąsiadów
      const pion = kafelZ(m, x, y - 1) === 'F' || kafelZ(m, x, y + 1) === 'F', pozi = kafelZ(m, x - 1, y) === 'F' || kafelZ(m, x + 1, y) === 'F', px = !(pion && !pozi);
      for (const d of [-0.36, -0.12, 0.12, 0.36]) { const a = x + (px ? d : 0), b = y + (px ? 0 : d); B.add(a, 0.28, b, px ? 0.15 : 0.07, 0.56, px ? 0.07 : 0.15, '#efe6d6', { r: 0.035 }); B.kula(a, 0.56, b, px ? 0.075 : 0.035, 0.07, px ? 0.035 : 0.075, '#efe6d6', { detal: 1 }); }
      for (const h of [0.18, 0.4]) B.add(x, h, y, px ? 1 : 0.05, 0.07, px ? 0.05 : 1, '#ddd2be', { r: 0.02 });
    }
    if (ch === 'K' && schowek) blysk(schowek, x - 0.3, 0.16, y + 0.5);
    if (ch === 'K') { glaz(B, x, y, 0.44, 0.42, 0.4, odcien('#8e8e92', r, 0.12), snieg ? '#ffffff' : '#c8c8c4', r * 9); glaz(B, x + 0.28, y + 0.2, 0.2, 0.17, 0.18, '#9a9a9a', '#c8c8c4', r2 * 9, 1); }
    if (ch === 'c') { B.add(x, 0.22, y, 0.72, 0.44, 0.5, '#b0702e', { r: 0.05 }); B.add(x, 0.47, y, 0.76, 0.18, 0.54, '#8a5424', { r: 0.08, gora: '#b87c3c' }); for (const a of [-0.26, 0.26]) B.add(x + a, 0.33, y, 0.08, 0.5, 0.57, '#e0b040', { r: 0.03 }); D.add(x, 0.36, y + 0.28, 0.14, 0.17, 0.06, '#ffd850'); }
    if (ch === 'X') {   // zamknięte przejście: zwalone drzewo / połamany most z barierką
      if (m.id === 'kulfonowo') { B.add(x, 0.3, y, 1.1, 0.52, 0.52, '#7a4e2e', { r: 0.2, gora: '#96683e' }); B.add(x + 0.1, 0.55, y + 0.12, 0.09, 0.4, 0.09, '#7a4e2e', { rz: -0.6 }); B.kula(x + 0.25, 0.78, y + 0.12, 0.2, 0.17, 0.18, '#2f7a3a', { gora: '#86cf52', detal: 1, guzy: 0.1 }); }
      else {
        for (const dx of [-0.4, 0.4]) B.walec(x, 0, y + dx, 0.85, 0.06, 0.06, '#606468', { boki: 8 });
        for (let i = 0; i < 4; i++) B.add(x, 0.62, y - 0.375 + i * 0.25, 0.1, 0.16, 0.25, i % 2 ? '#f0f0f0' : '#e03030', { r: 0.03 });
      }
    }
  }
  for (const b of m.budynki || []) budynek(b, B, D);
}
function latarnia(B, x, z) { B.walec(x, 0, z, 0.12, 0.1, 0.07, '#39424a', { boki: 10 }); B.walec(x, 0.1, z, 1.2, 0.04, 0.03, '#39424a', { boki: 8 }); SZ.kula(x, 1.42, z, 0.13, 0.15, 0.13, '#fff2c0', { detal: 1 }); B.walec(x, 1.52, z, 0.12, 0.17, 0.02, '#39424a', { boki: 10 }); LAMPY.push({ x, y: 1.4, z }); }

// Ścieżkę maluje teren.js. Tu leżą na niej tylko kamyki przy brzegu, a w mieście białe pasy.
function sciezka(m, B, D, x, y, r) {
  const droga = (a, b) => { const k = kafelZ(m, a, b); return k === '=' || k === 'm' || k === 'd' || k === 'D' || k === 'X' || (k === ',' && przezTrawe(m, a, b)); };
  if (miasto(m)) {
    if (droga(x - 1, y) && droga(x + 1, y)) D.add(x, 0.005, y, 0.5, 0.02, 0.09, '#f0f0e8');
    else if (droga(x, y - 1) || droga(x, y + 1)) D.add(x, 0.005, y, 0.09, 0.02, 0.5, '#f0f0e8');
    return;
  }
  const k = TER === 'popiol' ? '#6a605a' : TER === 'upiorny' ? '#6a6480' : '#a89c8a';
  for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
    if (droga(x + dx, y + dy) || szum(x * 7 + dx, y * 5 + dy) < 0.5) continue;
    const a = (szum(x + dx * 3, y + dy * 9) - 0.5) * 0.7; glaz(D, x + dx * 0.45 + (dy ? a : 0), y + dy * 0.45 + (dx ? a : 0), 0.09 + r * 0.04, 0.06, 0.08, k, '#d0c8b8', r * 9 + dx, 1);
  }
}

function budynek(b, B, D) {
  const cx = b.x + (b.w - 1) / 2, cz = b.y + (b.h - 1) / 2, fz = b.y + b.h - 0.5, kolor = b.dach;
  const sciana = { warsztat: '#d8d0c0', stodola: '#a83a2a', kopalnia: '#7a6a58', stacja: '#b8c0c8', latarnia: '#f4f0e8', przystan: '#e0e8f0',
    nowokulf: '#58606c', liga: '#f0e8f8', kuznia: '#5a4c44', lodowisko: '#d8e8f4', arena: '#b8a890', galeria: '#f0e0e8', wiezowiec: '#c8d0d8', fabryka: '#a06850', magazyn: '#8a9098' }[b.rodzaj] || '#f0e8d0';
  if (MIASTO.includes(b.rodzaj)) return miejski(b, B, D, cx, cz, fz, sciana);
  if (b.rodzaj === 'jaskinia') return jaskinia(b, B, D, cx, cz, fz);
  if (b.rodzaj === 'wieza') return wieza(b, B, D, cx, cz, fz);
  if (b.rodzaj === 'lustra') return domLuster(b, B, D, cx, cz, fz);
  const okno = (x, z, bok) => {   // rama, szyba (wieczorem świeci), szprosy i parapet z kwiatami
    const P = (a, y, g, w, h, d, k, B2 = D) => bok ? B2.add(x + bok * g, y, z - a * bok, d, h, w, k, { r: 0.025 }) : B2.add(x + a, y, z + g, w, h, d, k, { r: 0.025 });
    P(0, 0.92, 0.02, 0.62, 0.58, 0.07, '#fbf6ea'); P(0, 0.92, 0.055, 0.48, 0.44, 0.03, '#78b4dc', SZ); P(0, 0.92, 0.075, 0.035, 0.46, 0.02, '#fbf6ea'); P(0, 0.94, 0.075, 0.5, 0.035, 0.02, '#fbf6ea');
    if (bok || !['dom', 'centrum', 'sklep', 'warsztat', 'przystan'].includes(b.rodzaj)) return;
    P(0, 0.6, 0.12, 0.62, 0.13, 0.17, '#9a6238'); for (let i = 0; i < 5; i++) D.kula(x - 0.22 + i * 0.11, 0.7 + (i % 2) * 0.03, z + 0.13, 0.065, 0.06, 0.06, i % 2 ? '#4a9a40' : PLATKI[(x + i) % 6], { detal: 1 });
  };
  B.add(cx, WYS_SCIANY / 2 - 0.02, cz, b.w - 0.08, WYS_SCIANY, b.h - 0.08, sciana, { r: 0.07, gora: '#' + new THREE.Color(sciana).lerp(new THREE.Color('#ffffff'), 0.25).getHexString() });
  B.add(cx, 0.1, cz, b.w + 0.06, 0.24, b.h + 0.06, '#a89c88', { r: 0.06, gora: '#c4b8a2' });   // kamienna podmurówka
  if (b.rodzaj === 'wiatrak') return wiatrak(b, B, D, cx, cz);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.add(cx + sx * (b.w / 2 - 0.05), WYS_SCIANY / 2, cz + sz * (b.h / 2 - 0.05), 0.14, WYS_SCIANY, 0.14, '#' + new THREE.Color(sciana).multiplyScalar(0.72).getHexString(), { r: 0.04 });   // narożne belki
  for (let x = b.x; x < b.x + b.w; x++) {
    if (b.drzwi && x === b.drzwi[0]) {
      if (b.rodzaj === 'warsztat') { D.add(x, 0.55, fz + 0.02, 0.82, 1.1, 0.08, '#8a939b'); for (let i = 0; i < 5; i++) D.add(x, 0.15 + i * 0.2, fz + 0.065, 0.78, 0.04, 0.03, '#5a646c'); }
      else {
        D.add(x, 0.49, fz, 0.66, 1.02, 0.1, '#fbf6ea', { r: 0.05 }); D.add(x, 0.46, fz + 0.05, 0.5, 0.9, 0.06, '#96602f', { r: 0.05, gora: '#b57a40' }); D.kula(x + 0.16, 0.46, fz + 0.1, 0.035, 0.035, 0.035, '#ffd850', { detal: 1 });
        SZ.add(x, 0.72, fz + 0.085, 0.24, 0.16, 0.02, '#78b4dc'); D.add(x, 0.03, fz + 0.2, 0.8, 0.07, 0.34, '#c0b4a0', { r: 0.03 });   // szybka i kamienny próg
        B.add(x, 1.1, fz + 0.2, 0.92, 0.07, 0.44, kolor, { r: 0.03, rx: 0.32 });   // daszek
        SZ.kula(x + 0.42, 0.92, fz + 0.1, 0.055, 0.07, 0.055, '#fff2c0', { detal: 1 }); LAMPY.push({ x: x + 0.42, y: 0.92, z: fz + 0.15, mala: true });
      }
    } else okno(x, fz, 0);
  }
  for (const s of [-1, 1]) okno(cx + s * (b.w / 2 - 0.03), cz, s);
  dach(B, cx, cz, b.w + 0.36, b.h + 0.5, kolor);
  if (b.komin) { const kx = cx + b.w / 2 - 0.8; B.add(kx, WYS_SCIANY + 0.95, cz - 0.5, 0.36, 1.1, 0.36, '#a8705c'); B.add(kx, WYS_SCIANY + 1.5, cz - 0.5, 0.46, 0.14, 0.46, '#7a5044'); LAMPY.push({ dym: true, x: kx, y: WYS_SCIANY + 1.6, z: cz - 0.5 }); }
  const dx = b.drzwi[0];
  if (b.rodzaj === 'centrum') { D.add(dx, 1.2, fz + 0.03, 0.5, 0.5, 0.04, '#ffffff'); D.add(dx, 1.2, fz + 0.06, 0.14, 0.4, 0.04, '#e03040'); D.add(dx, 1.2, fz + 0.06, 0.4, 0.14, 0.04, '#e03040'); }
  if (b.rodzaj === 'lab') { B.add(cx - b.w / 2 + 0.5, WYS_SCIANY + 0.8, cz, 0.12, 0.9, 0.12, '#909098'); B.add(cx - b.w / 2 + 0.5, WYS_SCIANY + 1.3, cz, 0.25, 0.25, 0.25, '#f0d040'); }
  if (b.rodzaj === 'sklep') { D.add(dx + 1, 1.25, fz + 0.04, 1.2, 0.3, 0.04, '#40a060'); D.add(dx + 1, 1.25, fz + 0.07, 1.0, 0.08, 0.02, '#ffffff'); }
  if (b.rodzaj === 'stodola') { for (let i = 0; i < b.w; i++) D.add(b.x + i, 0.75, fz + 0.015, 0.06, 1.4, 0.03, '#f0e0d0'); }
  if (b.rodzaj === 'kopalnia') { D.add(dx, 0.6, fz + 0.05, 1.1, 0.12, 0.1, '#5a3a20'); D.add(dx - 0.5, 0.3, fz + 0.05, 0.12, 0.6, 0.1, '#5a3a20'); D.add(dx + 0.5, 0.3, fz + 0.05, 0.12, 0.6, 0.1, '#5a3a20'); for (let i = 0; i < 3; i++) D.add(dx + 1.2, 0.08, fz + 0.4 + i * 0.3, 0.6, 0.05, 0.08, '#606060'); D.add(dx + 1.2, 0.3, fz + 0.7, 0.5, 0.35, 0.4, '#7a5a3a'); }
  if (b.rodzaj === 'latarnia') { B.add(cx, WYS_SCIANY + 1.6, cz, 1.4, 3.0, 1.4, '#f4f0e8'); for (let i = 0; i < 3; i++) B.add(cx, WYS_SCIANY + 0.4 + i * 1.0, cz, 1.46, 0.3, 1.46, '#e03030'); B.add(cx, WYS_SCIANY + 3.35, cz, 1.0, 0.5, 1.0, '#f8e870'); B.add(cx, WYS_SCIANY + 3.75, cz, 1.2, 0.3, 1.2, '#303030'); }
  if (b.rodzaj === 'stacja') { B.add(cx + 1, WYS_SCIANY + 1.4, cz, 0.15, 1.6, 0.15, '#606870'); B.add(cx + 1, WYS_SCIANY + 2.25, cz, 0.6, 0.3, 0.6, '#f040a0'); D.add(dx, 1.25, fz + 0.04, 1.6, 0.25, 0.04, '#303840'); D.add(dx, 1.25, fz + 0.07, 1.3, 0.08, 0.02, '#40e0a0'); }
  if (b.rodzaj === 'przystan') { D.add(dx, 1.25, fz + 0.04, 1.2, 0.3, 0.04, '#2a6a9a'); D.add(dx + 1.5, 0.6, fz + 0.1, 0.4, 0.4, 0.06, '#f0f0f0'); D.add(dx + 1.5, 0.6, fz + 0.14, 0.2, 0.2, 0.04, '#e03030'); }
  if (b.rodzaj === 'arena') {   // kamienna arena: dwa maszty z flagami i szyld z górą
    for (const s of [-1, 1]) { B.add(cx + s * (b.w / 2 - 0.3), WYS_SCIANY + 1.2, fz - 0.2, 0.1, 2.0, 0.1, '#606060'); D.add(cx + s * (b.w / 2 - 0.3) + 0.3, WYS_SCIANY + 1.9, fz - 0.2, 0.5, 0.35, 0.03, s < 0 ? '#e04040' : '#4080e0'); }
    D.add(dx, 1.25, fz + 0.04, 1.3, 0.35, 0.04, '#4a3a2a'); D.add(dx - 0.15, 1.25, fz + 0.07, 0.3, 0.22, 0.02, '#f0f0f0'); D.add(dx + 0.15, 1.22, fz + 0.07, 0.3, 0.16, 0.02, '#c0c0c0');
  }
  if (b.rodzaj === 'lodowisko') {   // szyld z płatkiem śniegu i sople pod dachem
    D.add(dx, 1.25, fz + 0.04, 1.4, 0.3, 0.04, '#2a5a9a'); D.add(dx, 1.25, fz + 0.07, 0.24, 0.06, 0.02, '#ffffff'); D.add(dx, 1.25, fz + 0.07, 0.06, 0.24, 0.02, '#ffffff');
    for (let x = b.x; x < b.x + b.w; x++) D.add(x + 0.2, WYS_SCIANY - 0.1, fz + 0.12, 0.08, 0.2 + szum(x, 3) * 0.2, 0.08, '#c8e8ff');
  }
  if (b.rodzaj === 'kuznia') {   // kowadło przed wejściem, szyld z młotem i żarzące się okienko pieca
    D.add(dx + 1.6, 0.2, fz + 0.55, 0.3, 0.4, 0.3, '#303030'); D.add(dx + 1.6, 0.45, fz + 0.55, 0.6, 0.15, 0.3, '#404040');
    D.add(dx, 1.25, fz + 0.04, 1.2, 0.3, 0.04, '#2a2020'); D.add(dx - 0.2, 1.25, fz + 0.07, 0.5, 0.1, 0.02, '#c0c0c0'); D.add(dx + 0.1, 1.25, fz + 0.07, 0.08, 0.25, 0.02, '#a07040');
    LW.add(dx - 1.5, 0.5, fz + 0.03, 0.5, 0.35, 0.04, '#f07020');
  }
  if (b.rodzaj === 'warsztat') { D.add(dx - 1.5, 0.3, fz + 0.3, 0.5, 0.6, 0.5, '#a0642a'); D.add(dx - 1.5, 0.62, fz + 0.3, 0.55, 0.06, 0.55, '#7a4a1a'); D.add(dx + 2, 0.2, fz + 0.35, 0.9, 0.12, 0.3, '#c8a070'); D.add(dx + 2, 0.32, fz + 0.35, 0.9, 0.12, 0.3, '#b89060'); }
}

// Budynki miejskie (Hrubieszawa): wysokie bryły o płaskim dachu, rzędy okien na każdym piętrze.
// Okna to cienkie płytki w paczce D (bez cieni), więc wieżowiec kosztuje tylko kilkadziesiąt pudełek.
const MIASTO = ['nowokulf', 'galeria', 'wiezowiec', 'fabryka', 'magazyn', 'liga'];
function miejski(b, B, D, cx, cz, fz, sciana) {
  const H = b.wys || WYS_SCIANY + 0.5, pieter = Math.max(1, Math.floor(H / 1.1));
  B.add(cx, H / 2, cz, b.w, H, b.h, sciana);
  B.add(cx, H + 0.08, cz, b.w + 0.12, 0.16, b.h + 0.12, b.dach);   // gzyms / płaski dach
  const dx = b.drzwi ? b.drzwi[0] : null, szyba = b.rodzaj === 'nowokulf' ? '#7040c0' : b.rodzaj === 'fabryka' ? '#d0c080' : '#80b0d8';
  for (let p = 0; p < pieter; p++) for (let x = b.x; x < b.x + b.w; x++) {
    if (p === 0 && x === dx) continue;
    D.add(x, 0.75 + p * 1.1, fz + 0.02, 0.6, 0.55, 0.04, szyba);
  }
  if (dx !== null) {
    if (b.rodzaj === 'galeria' || b.rodzaj === 'nowokulf') { D.add(dx, 0.5, fz + 0.03, 0.9, 1.0, 0.04, '#a0d0f0'); D.add(dx, 0.5, fz + 0.05, 0.04, 1.0, 0.03, '#606870'); }
    else if (b.rodzaj === 'magazyn') { D.add(dx, 0.6, fz + 0.02, 0.9, 1.2, 0.06, '#707880'); for (let i = 0; i < 6; i++) D.add(dx, 0.1 + i * 0.2, fz + 0.06, 0.88, 0.03, 0.02, '#505860'); D.add(dx + 0.7, 0.8, fz + 0.06, 0.2, 0.3, 0.03, F.kod_lab ? '#40c040' : '#e03030'); }
    else D.add(dx, 0.45, fz + 0.02, 0.52, 0.9, 0.06, '#505860');
  }
  if (b.rodzaj === 'nowokulf') {   // fioletowy szyld z literą N i antena na dachu
    D.add(cx, H - 0.45, fz + 0.04, 2.4, 0.6, 0.04, '#2a1a40'); D.add(cx - 0.4, H - 0.45, fz + 0.07, 0.12, 0.45, 0.03, '#c080ff'); D.add(cx + 0.4, H - 0.45, fz + 0.07, 0.12, 0.45, 0.03, '#c080ff'); D.add(cx, H - 0.45, fz + 0.07, 0.75, 0.1, 0.03, '#c080ff');
    B.add(cx + b.w / 2 - 1, H + 0.9, cz, 0.12, 1.6, 0.12, '#909098'); D.add(cx + b.w / 2 - 1, H + 1.75, cz, 0.2, 0.2, 0.2, '#ff4060');
  }
  if (b.rodzaj === 'galeria') { D.add(cx, 1.55, fz + 0.05, b.w - 1, 0.35, 0.04, '#e0a030'); for (let i = 0; i < b.w; i++) D.add(b.x + i, 1.25, fz + 0.3, 0.98, 0.06, 0.6, i % 2 ? '#f0f0f0' : '#e04060'); }
  if (b.rodzaj === 'fabryka') { B.add(cx + b.w / 2 - 1, H + 1.2, cz - 0.5, 0.6, 2.2, 0.6, '#8a5040'); B.add(cx + b.w / 2 - 1, H + 2.35, cz - 0.5, 0.7, 0.15, 0.7, '#5a3028'); for (let i = 0; i < b.w; i += 2) B.add(b.x + i + 0.5, H + 0.4, cz, 0.15, 0.5, b.h, '#7a4a3a'); }
  if (b.rodzaj === 'magazyn') D.add(cx, H - 0.35, fz + 0.04, 2, 0.35, 0.04, '#e0c040');
  if (b.rodzaj === 'liga') {   // Pałac Ligi: kolumny, złoty fronton z gwiazdą i dwie wieżyczki z flagami
    for (let x = b.x; x < b.x + b.w; x += 2) B.add(x + 0.5, H / 2, fz + 0.3, 0.3, H, 0.3, '#ffffff');
    B.add(cx, H + 0.5, fz - 0.2, b.w * 0.6, 0.8, 0.6, '#d0a830'); D.add(cx, H + 0.5, fz + 0.12, 0.5, 0.5, 0.04, '#fff8c0');
    for (const s of [-1, 1]) { const tx = cx + s * (b.w / 2 - 0.6); B.add(tx, H + 0.8, cz, 1.0, 1.6, 1.0, '#e8e0f0'); B.add(tx, H + 1.8, cz, 1.2, 0.4, 1.2, '#d0a830'); B.add(tx, H + 2.4, cz, 0.08, 0.8, 0.08, '#606060'); D.add(tx + 0.3, H + 2.6, cz, 0.5, 0.3, 0.03, s < 0 ? '#e03040' : '#3060c0'); }
  }
  if (b.rodzaj === 'wiezowiec') B.add(cx, H + 0.4, cz, 1.0, 0.6, 1.0, '#909aa4');   // maszynownia windy
}

function jaskinia(b, B, D, cx, cz, fz) {   // skalny pagórek z czarnym otworem (bez ścian domu)
  // b.ozdoba (miejsca z nagrodami): kolor skały z b.dach i świecące kryształy przy wejściu zamiast czapy śniegu
  const [skalny, szczyt, bok] = b.ozdoba ? [b.dach, jasnosc(b.dach, 1.7), jasnosc(b.dach, 1.35)] : ['#7e7e8a', '#f4f8fc', '#c8d0dc'];
  B.kula(cx, 0.6, cz - 0.1, b.w * 0.56, 2.1, b.h * 0.56, skalny, { gora: szczyt, guzy: 0.09, f: cx, detal: 3 }); for (const s of [-1, 1]) B.kula(cx + s * b.w * 0.42, 0.35, fz - 0.1, 0.6, 0.65, 0.5, b.ozdoba ? skalny : '#8a8a94', { gora: bok, guzy: 0.12, f: s });
  const dx = b.drzwi[0]; D.add(dx, 0.5, fz + 0.1, 0.9, 1.05, 0.12, '#101418', { r: 0.05 }); B.add(dx, 1.08, fz + 0.14, 1.2, 0.2, 0.2, '#9a9aa6'); for (const s of [-1, 1]) B.add(dx + s * 0.54, 0.5, fz + 0.12, 0.2, 1.1, 0.2, '#9a9aa6');
  if (b.ozdoba) { for (const [a, h, w] of [[-0.8, 0.75, 0.11], [0.8, 0.6, 0.11], [-1.0, 0.42, 0.09], [0.98, 0.85, 0.09]]) { LW.walec(dx + a, 0, fz + 0.3, h, w, w * 0.8, jasnosc(b.ozdoba, 0.6), { boki: 6, gora: b.ozdoba, denko: false }); LW.walec(dx + a, h, fz + 0.3, w * 1.3, w * 0.8, 0, b.ozdoba, { boki: 6, gora: '#ffffff', denko: false }); } LAMPY.push({ x: dx, y: 0.7, z: fz + 0.35, mala: true, kolor: b.ozdoba }); }
}

function wieza(b, B, D, cx, cz, fz) {   // WIEŻA WICHRÓW: okrągła, zwężana, z oknami, blankami i niebieskim proporcem
  const H = 4.6, R = 1.12, k = '#aeb9cd', w = 24;
  B.add(cx, 0.22, cz, b.w - 0.1, 0.5, b.h, '#8a94a8', { r: 0.12, gora: '#a4aec0' });
  for (let i = 0; i < 6; i++) { const r = R - i * 0.055; B.walec(cx, 0.3 + i * 0.72, cz, 0.74, r, r - 0.05, odcien(k, i / 6, 0.05), { boki: w, denko: false }); B.walec(cx, 0.98 + i * 0.72, cz, 0.08, r - 0.01, r - 0.01, '#8f9bb2', { boki: w }); }
  B.walec(cx, H - 0.02, cz, 0.28, 0.92, 1.12, '#8f9bb2', { boki: w }); B.walec(cx, H + 0.2, cz, 0.06, 1.12, 1.12, '#a4aec0', { boki: w });
  for (let i = 0; i < 10; i++) { const t = i * Math.PI / 5; B.add(cx + Math.cos(t) * 0.98, H + 0.42, cz + Math.sin(t) * 0.98, 0.3, 0.4, 0.22, '#9aa6bd', { r: 0.06, ry: -t + Math.PI / 2 }); }
  B.walec(cx, H + 0.2, cz, 2.0, 0.05, 0.035, '#5a4a3a', { boki: 8 }); LW.kula(cx, H + 2.24, cz, 0.08, 0.08, 0.08, '#ffe060', { detal: 1 });
  for (let i = 0; i < 4; i++) B.add(cx + 0.18 + i * 0.27, H + 1.9 + Math.sin(i * 1.4) * 0.05, cz + Math.sin(i * 1.7) * 0.06, 0.3, 0.52 - i * 0.1, 0.05, odcien(b.dach, i % 2, 0.12), { r: 0.02, wiatr: 0.3 + i * 0.3 });
  for (const [a, h] of [[-0.42, 1.9], [0.42, 2.65], [-0.3, 3.45]]) { const z = cz + Math.sqrt(0.92 * 0.92 - a * a); D.add(cx + a, h, z, 0.36, 0.52, 0.16, '#5c6880', { r: 0.05, ry: a * 0.9 }); SZ.add(cx + a, h, z + 0.07, 0.22, 0.38, 0.06, '#ffe08a', { r: 0.03, ry: a * 0.9 }); LAMPY.push({ x: cx + a, y: h, z: z + 0.1, mala: true }); }
  const dx = b.drzwi[0]; B.add(dx, 0.62, fz - 0.12, 0.92, 1.24, 0.36, '#8a94a8', { r: 0.1, gora: '#c4ccdc' }); D.add(dx, 0.5, fz + 0.06, 0.6, 1.0, 0.06, '#6a4226', { r: 0.03 }); for (const a of [-0.14, 0.14]) D.add(dx + a, 0.5, fz + 0.095, 0.02, 0.9, 0.01, '#4a2c16'); D.kula(dx + 0.2, 0.48, fz + 0.1, 0.04, 0.04, 0.04, '#f8d040', { detal: 1 });
}

function domLuster(b, B, D, cx, cz, fz) {   // DOM LUSTER: namiot z wesołego miasteczka w kolorowe pasy, z lustrami przy wejściu
  const H = 1.6;
  for (let i = 0; i < b.w * 2; i++) B.add(b.x - 0.25 + i * 0.5, H / 2, cz, 0.52, H, b.h - 0.1, i % 2 ? '#f8f0f8' : b.dach, { r: 0.05 });
  const N = 12, P = (i, r, h) => { const t = i / N * Math.PI * 2 + Math.PI / N; return [cx + Math.cos(t) * r * (b.w / 2 + 0.35), h, cz + Math.sin(t) * r * (b.h / 2 + 0.35)]; };   // dach: stożek z kolorowych klinów
  for (let i = 0; i < N; i++) {
    const K = kolorRGB(i % 2 ? '#f8dc50' : '#7048c0'), t = (i + 0.5) / N * Math.PI * 2 + Math.PI / N, n = [Math.cos(t) * 0.6, 0.8, Math.sin(t) * 0.6];
    const p = [P(i, 1.12, H - 0.08), P(i + 1, 1.12, H - 0.08), P(i, 0.5, H + 0.75), P(i + 1, 0.5, H + 0.75), [cx, H + 1.75, cz]].map(q => [...q, ...n, ...K]);
    B.siatka(cx, cz, p, [0, 2, 1, 1, 2, 3, 2, 4, 3]);
    const a = P(i, 1.12, H - 0.1); LW.kula(a[0], a[1], a[2], 0.08, 0.08, 0.08, ['#ffe060', '#60e0ff', '#ff80c0'][i % 3], { detal: 1 });   // lampki
  }
  B.walec(cx, H + 1.6, cz, 0.8, 0.04, 0.03, '#d8b040', { boki: 8 }); B.add(cx + 0.24, H + 2.24, cz, 0.44, 0.26, 0.04, '#40c0e0', { r: 0.02, wiatr: 0.6 });
  const dx = b.drzwi[0]; B.add(dx, 0.62, fz, 0.86, 1.24, 0.16, '#f0c848', { r: 0.06, gora: '#fff0a0' }); D.add(dx, 0.52, fz + 0.07, 0.62, 1.04, 0.06, '#301848', { r: 0.03 });
  for (const a of [-1.2, 0.9]) { B.add(dx + a, 0.72, fz + 0.01, 0.58, 1.14, 0.14, '#d8a830', { r: 0.05, gora: '#ffe080' }); LW.add(dx + a, 0.72, fz + 0.06, 0.42, 0.94, 0.05, '#70c8f0', { r: 0.02, gora: '#d0f4ff' }); LW.add(dx + a - 0.08, 0.86, fz + 0.09, 0.05, 0.4, 0.01, '#ffffff'); }
  LAMPY.push({ x: dx, y: 1.4, z: fz + 0.2 });
}

function wiatrak(b, B, D, cx, cz) {   // okrągła wieża z czterema skrzydłami (bez drzwi)
  B.walec(cx, 0, cz, 3.0, 1.3, 0.78, '#e4d8bc', { gora: '#fbf4e2', boki: 22 }); B.walec(cx, 0, cz, 0.35, 1.38, 1.32, '#a89c88', { boki: 22 }); B.walec(cx, 3.0, cz, 0.75, 0.95, 0.05, '#9a5a3a', { gora: '#c07a50', boki: 22 }); for (const [a, h] of [[-0.35, 1.1], [0.4, 1.9]]) SZ.add(cx + a, h, cz + 1.12 - h * 0.17, 0.32, 0.4, 0.08, '#78b4dc');
  const z = cz + 0.75;
  B.add(cx, 3.0, z, 0.3, 0.3, 0.3, '#5a3a20');
  B.add(cx, 3.0, z + 0.15, 0.25, 3.6, 0.06, '#c8b090'); B.add(cx, 3.0, z + 0.15, 3.6, 0.25, 0.06, '#c8b090');
  for (const [a, c] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) D.add(cx + a * 1.1, 3.0 + c * 1.1, z + 0.2, a ? 1.2 : 0.5, c ? 1.2 : 0.5, 0.03, '#f0e8e0');
}

const DZWIGNIA_FLAGA = { stacja: 'stacja_wylaczona', lab1: 'lab_drzwi' };   // które zadanie przełącza dźwignię na danej mapie
function wnetrze(m, B, D, W) {
  const naDachu = !!m.niebo;   // dach WIEŻY: zamiast ścian blanki, dookoła niebo
  const sc = m.sciany || '#e8d8b8', pd = m.podloga || '#c89868';
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const ch = m.kafle[y][x], r = szum(x, y), r2 = szum(y + 7, x + 3), dol = y === m.h - 1;
    if (ch === '#') {
      const wSrodku = m.niskie && x > 0 && y > 0 && x < m.w - 1 && !dol;
      const h = naDachu ? (dol ? 0.2 : (x + y) % 2 ? 0.45 : 0.85) : dol ? 0.25 : wSrodku ? 0.6 : 2.0;   // przednia ściana niska, żeby kamera widziała środek pokoju
      B.add(x, h / 2 - 0.02, y, 1.02, h, 1.02, sc, { r: 0.015, gora: odcien(sc, 0.9, 0.1) });   // ściany z sąsiednich pól łączą się w jedną
      if (!dol && y === 0 && !naDachu && !m.mech) {
        D.add(x, 0.12, y + 0.52, 1.02, 0.24, 0.05, odcien(sc, 0, 0.3), { r: 0.015 });   // listwa przy podłodze
        const pod = (m.kafle[1] || '')[x], obok = '_PtE'.includes(pod) && /^(dom|kulfocentrum|centrum|sklep|warsztat|lab$)/.test(m.id) && x % 2 === 1;
        if (obok) { D.add(x, 1.25, y + 0.51, 0.74, 0.8, 0.06, '#fbf6ea'); SZ.add(x, 1.25, y + 0.54, 0.58, 0.64, 0.04, '#a8d8f4'); D.add(x, 1.25, y + 0.565, 0.04, 0.66, 0.02, '#fbf6ea'); D.add(x, 1.25, y + 0.565, 0.6, 0.04, 0.02, '#fbf6ea'); D.add(x, 0.83, y + 0.56, 0.82, 0.07, 0.14, '#fbf6ea'); }   // okno
      }
      continue;
    }
    if (ch === 'u') {   // schody w dół: zamiast podłogi stopnie schodzące w ciemność
      B.add(x, -1.2, y, 1, 0.4, 1, '#30343a');
      for (let i = 0; i < 4; i++) B.add(x, -0.1 - i * 0.22, y - 0.375 + i * 0.25, 0.9, 0.2, 0.25, odcien('#808890', i / 4, 0.2));
      for (const a of [-0.47, 0.47]) B.add(x + a, 0.3, y, 0.06, 0.6, 1, '#505860');
      continue;
    }
    if (ch === '~') {   // podziemne jeziorko, świeci od dna
      B.add(x, -0.8, y, 1, 0.4, 1, '#2a4858'); LW.add(x, -0.24, y, 1.02, 0.3, 1.02, '#2a9cb8', { r: 0.005 }); if (r > 0.5) LW.kula(x + (r2 - 0.5) * 0.7, -0.08, y + (r - 0.75), 0.13, 0.015, 0.05, '#8af0f0', { detal: 1 });
      continue;
    }
    if (ch !== 'i' && ch !== 'L') {
      const c = kolorRGB(pd), drewno = c[0] > c[2] * 2.2 && !m.mech;   // ciepły brąz = deski, inne kolory = płytki
      if (drewno) for (let i = 0; i < 3; i++) B.add(x, -0.5, y - 0.333 + i * 0.333, 1.0, 1, 0.333, odcien(pd, szum(x + i * 5, y * 3 + i), 0.14), { r: 0.012 });
      else B.add(x, -0.5, y, 1, 1, 1, odcien(pd, r, 0.07), { r: 0.022 });
    }
    if (ch === 'E') { D.add(x, 0.02, y - 0.2, 0.8, 0.04, 0.5, '#c03030'); continue; }
    const mebel = {
      k: () => { B.add(x, 0.45, y, 1, 0.9, 0.8, '#c88850'); B.add(x, 0.92, y, 1.02, 0.06, 0.86, '#f0e0c0'); },
      t: () => { B.add(x, 0.5, y, 0.98, 0.08, 0.98, '#a0703a'); for (const [a, b] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]]) B.add(x + a, 0.25, y + b, 0.08, 0.5, 0.08, '#7a4a20'); },
      l: () => { B.add(x, 0.25, y, 0.9, 0.5, 0.95, '#7a4a2a'); B.add(x, 0.52, y + 0.1, 0.84, 0.1, 0.7, '#5080d0'); B.add(x, 0.55, y - 0.32, 0.6, 0.12, 0.25, '#ffffff'); },
      s: () => { B.add(x, 0.9, y, 0.9, 1.8, 0.7, '#8a5a30'); D.add(x, 0.9, y + 0.36, 0.02, 1.6, 0.02, '#5a3a18'); D.add(x - 0.08, 0.9, y + 0.37, 0.06, 0.06, 0.02, '#f8d040'); D.add(x + 0.08, 0.9, y + 0.37, 0.06, 0.06, 0.02, '#f8d040'); },
      q: () => { B.add(x, 0.45, y, 0.95, 0.9, 0.8, '#e0e0e0'); D.add(x - 0.2, 0.93, y, 0.25, 0.04, 0.25, '#303030'); D.add(x + 0.2, 0.93, y, 0.25, 0.04, 0.25, '#303030'); if (m.id === 'dom_babci') { D.add(x + 0.2, 1.05, y, 0.3, 0.2, 0.3, '#909090'); } },
      r: () => { B.add(x, 0.9, y, 0.95, 1.8, 0.5, '#8a5a30'); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) D.add(x - 0.33 + j * 0.22, 0.3 + i * 0.42, y + 0.2, 0.14, 0.3, 0.12, ['#d04040', '#4060c0', '#40a060', '#e0b040'][(i + j + x) % 4]); },
      h: () => { B.add(x, 0.5, y, 0.8, 1.0, 0.7, '#f0f0f0'); D.add(x, 1.05, y, 0.6, 0.1, 0.5, '#e03040'); for (let j = 0; j < 3; j++) D.add(x - 0.2 + j * 0.2, 1.15, y, 0.14, 0.14, 0.14, '#ffffff'); },
      w: () => { B.add(x, 0.45, y, 0.98, 0.9, 0.8, '#9a7048'); B.add(x, 0.93, y, 1, 0.06, 0.82, '#6a4a30'); D.add(x - 0.2, 1.0, y, 0.3, 0.08, 0.1, '#c0c0c0'); D.add(x + 0.25, 1.0, y + 0.1, 0.1, 0.1, 0.25, '#e03030'); },
      R: () => { if (m.teren === 'lod') { B.kula(x, 0.25, y, 0.56, 0.45, 0.54, odcien('#90a8bc', r, 0.12), { gora: '#f8fcff', guzy: 0.12, f: r * 9 }); return; }   // na lodzie: niski, ośnieżony głaz (nie zasłania)
        if (m.mech) {   // jaskinie z nagrodami: kolor skał z mapy; skała tuż pod ścieżką jest niska, żeby nie zasłaniała gracza
          const hh = '#R'.includes(m.kafle[y - 1][x]) ? 1.25 + r * 0.6 : 0.42 + r * 0.12, k = jasnosc(sc, 0.85 + r * 0.25);
          B.add(x, hh * 0.3, y, 1.0, hh * 0.6, 0.96, jasnosc(sc, 0.7), { r: 0.2 }); B.kula(x + (r2 - 0.5) * 0.14, hh * 0.5, y, 0.66, hh * 0.56, 0.62, k, { gora: jasnosc(sc, 1.5 + r2 * 0.4), guzy: 0.13, f: r * 9 });
          if (r2 > 0.82) krysztalik(x + (r - 0.5) * 0.6, hh * 0.35, y + 0.6, m.mech);
          return;
        }
        const h = 1.4 + r * 0.6; B.kula(x, h * 0.42, y, 0.72, h * 0.62, 0.7, odcien('#6a5a4a', r, 0.15), { gora: '#94806a', guzy: 0.13, f: r * 9 }); B.add(x, h * 0.25, y, 1, h * 0.5, 0.9, '#54463a', { r: 0.2 }); if (r > 0.6) for (const a of [-0.1, 0.06]) D.kula(x + a, h * 0.55 + a, y + 0.6, 0.09, 0.08, 0.05, '#f0d040', { gora: '#fff0a0', detal: 1 }); },
      Z: () => { const war = (m.warunki || {}).Z;
        if (war) {   // laserowa bariera (laboratorium): po wyłączeniu zostają tylko słupki
          for (const a of [-0.45, 0.45]) B.add(x + a, 0.5, y, 0.1, 1.0, 0.1, '#505860');
          if (!F[war]) for (let i = 0; i < 3; i++) D.add(x, 0.25 + i * 0.3, y, 0.9, 0.05, 0.05, '#ff3050');
          return;
        }
        if (!F.zawal_usuniety) for (let i = 0; i < 5; i++) B.add(x - 0.3 + szum(x + i, y) * 0.6, 0.2 + i * 0.12, y - 0.2 + szum(y + i, x) * 0.4, 0.5, 0.4, 0.5, odcien('#7a6a58', szum(i, x), 0.15)); else D.add(x, 0.04, y, 0.8, 0.08, 0.6, '#5a4a38'); },
      v: () => { const wl = F[DZWIGNIA_FLAGA[m.id] || 'zawal_usuniety']; B.add(x, 0.4, y, 0.5, 0.8, 0.4, '#707070'); B.add(x, 0.95, y + (wl ? -0.1 : 0.1), 0.08, 0.6, 0.08, '#c0c0c0'); D.add(x, 1.25, y + (wl ? -0.2 : 0.2), 0.16, 0.16, 0.16, wl ? '#40c040' : '#e03030'); },
      i: () => { B.add(x, -0.5, y, 1.01, 1.02, 1.01, '#b8e0f4', { r: 0.005 }); if (r > 0.6) D.add(x, 0.02, y, 0.7, 0.01, 0.04, '#f4fcff'); },
      L: () => { B.add(x, -0.6, y, 1, 0.2, 1, '#2a2020'); LW.add(x, -0.22, y, 1.02, 0.3, 1.02, odcien('#f06018', r, 0.1), { r: 0.01 }); if (r > 0.6) LW.kula(x + r - 0.8, -0.07, y, 0.16, 0.05, 0.14, '#ffc040', { detal: 1 }); },
      o: () => { B.add(x, 0.1, y, 0.8, 0.2, 0.8, '#606870'); B.walec(x, 0.2, y, 1.1, 0.3, 0.3, '#a0e0f0', { boki: 18, gora: '#d0f4ff' }); B.add(x, 1.35, y, 0.8, 0.15, 0.8, '#606870'); D.add(x, 0.75, y, 0.3, 0.3, 0.3, ['#c080ff', '#80e080', '#f0a040'][(x + y) % 3]); },
      ',': () => {   // świecący mech (na lawowej skale: suche krzaki)
        B.add(x, 0.02, y, 1.0, 0.06, 1.0, jasnosc(m.mech || '#4a9a5a', 0.55 + r * 0.1), { r: 0.012 });
        const k = m.mech || '#4a9a5a'; for (let i = 0; i < 26; i++) { const a = x + (losowo(x, y, i) - 0.5), b = y + (losowo(y + 17.3, x, i) - 0.5), q = losowo(x, y, i + 3); W.zdzblo(a, 0.03, b, 0.22 + q * 0.24, 0.06 + q * 0.03, q * 6.3, 0.05 + q * 0.12, jasnosc(k, 0.5), jasnosc(k, 1.35)); }
        for (let i = 0; i < 2; i++) LW.kula(x + (losowo(x, y, i + 31) - 0.5) * 0.8, 0.42 + losowo(y, x, i) * 0.12, y + (losowo(y, x, i + 31) - 0.5) * 0.8, 0.045, 0.045, 0.045, jasnosc(k, 1.5), { detal: 1 });
      },
      c: () => skrzyniaWnetrza(m, B, D, x, y),
      O: () => lustro(m, B, D, x, y),
      Q: () => krysztal(B, x, y, r, m.mech || '#80e0f0'),
      S: () => { B.walec(x, 0, y, 0.72, 0.07, 0.055, '#7a5230', { boki: 8 }); B.add(x, 0.72, y + 0.02, 0.76, 0.46, 0.1, '#c08a50', { r: 0.05, gora: '#dcae70' }); for (const [a, b, q] of [[0, 0.8, 0.5], [-0.06, 0.7, 0.4], [0.02, 0.6, 0.46]]) D.add(x + a, b, y + 0.075, q, 0.035, 0.02, '#7a4a2a'); },
      U: () => {   // schody w górę: niskie stopnie i ciemny otwór w ścianie za nimi
        D.add(x, 0.7, y - 0.49, 0.9, 1.4, 0.04, '#181420'); for (let i = 0; i < 4; i++) B.add(x, 0.05 + i * 0.1, y + 0.05 - i * 0.16, 0.86, 0.12, 0.2, odcien('#b0b0b8', i / 4, 0.2), { r: 0.03 });
        for (const a of [-0.47, 0.47]) B.add(x + a, 0.75, y - 0.42, 0.14, 1.5, 0.2, '#70707c', { r: 0.05 }); B.add(x, 1.52, y - 0.42, 1.1, 0.2, 0.22, '#80808c', { r: 0.07 });
      },
      P: () => { B.walec(x, 0, y, 0.36, 0.16, 0.23, '#c06030', { boki: 16, gora: '#d87848' }); for (const [a, h, b, q] of [[0, 0.62, 0, 0.29], [-0.18, 0.52, 0.08, 0.2], [0.18, 0.54, 0.06, 0.2], [0.02, 0.92, 0, 0.21]]) B.kula(x + a, h, y + b, q, q, q, '#2f8a3a', { gora: '#7ccc54', guzy: 0.08, f: a * 9 + x, detal: 2 }); }
    }[ch];
    if (mebel) mebel();
    const schowek = ch === 'R' && schowekNa(m.id, x, y);
    if (schowek) { D.add(x, 0.4, y + 0.505, 0.3, 0.36, 0.02, '#2a2420'); blysk(schowek, x, 0.4, y + 0.54); }   // szczelina w skale
  }
  // na stole w laboratorium leżą trzy kule, a u babci garnek z pierogami
  if (m.id === 'lab') for (let i = 0; i < 3; i++) { const x = 3 + i, y = 3; D.kula(x, 0.66, y, 0.13, 0.13, 0.13, '#f4f4f4', { gora: '#f8f8f8', cien: 0.1 }); D.kula(x, 0.675, y, 0.132, 0.128, 0.132, '#d02828', { gora: '#f04040', cien: 0.1 }); D.kula(x, 0.66, y + 0.125, 0.035, 0.035, 0.02, '#ffffff', { detal: 1 }); }
  if (m.id === 'dom_babci') { B.add(4, 0.66, 3.5, 0.5, 0.25, 0.5, '#b0b0b8'); for (let i = 0; i < 5; i++) D.add(3.3 + i * 0.35, 0.58, 3.2, 0.2, 0.08, 0.12, '#f4e4c0'); }
}

// Dwuspadowy dach z dachówek. Kalenica (grzbiet) biegnie wzdłuż osi x, więc kamera widzi cały przedni spadek.
function dach(B, cx, cz, szer, gl, kolor) {
  const wys = Math.min(1.35, 0.42 * gl), pol = gl / 2, kat = Math.atan2(wys, pol), L = Math.hypot(wys, pol), y0 = WYS_SCIANY - 0.06, rz = Math.max(3, Math.round(L / 0.36)), dl = L / rz, ile = Math.round(szer / 0.34), w = szer / ile;
  const jasny = '#' + new THREE.Color(kolor).lerp(new THREE.Color('#ffe0c0'), 0.07).getHexString();
  for (const s of [-1, 1]) for (let i = 0; i < rz; i++) {
    const a = (i + 0.5) * dl, z = cz + s * (pol - a * Math.cos(kat)), y = y0 + a * Math.sin(kat) + 0.05;
    if (s < 0) { B.add(cx, y, z, szer, 0.12, dl * 1.25, odcien(kolor, i / rz, 0.06), { rx: -kat - 0.08, r: 0.04 }); continue; }   // tył domu: same rzędy (prawie go nie widać)
    for (let j = 0; j < ile; j++) B.add(cx - szer / 2 + (j + 0.5) * w, y, z, w * 1.04, 0.12, dl * 1.3, odcien(szum(j * 3 + i, i * 7 + cx) > 0.8 ? jasny : kolor, szum(j, i + cx), 0.09), { rx: kat + 0.1, r: 0.055 });
  }
  B.add(cx, y0 + wys + 0.08, cz, szer + 0.06, 0.17, 0.24, jasny, { r: 0.075 });   // gąsior na grzbiecie
  // trójkątne ściany szczytowe pod dachem
  const K = kolorRGB('#e9dfc9'), p = [], t = [];
  for (const s of [-1, 1]) { const b = p.length, x = cx + s * (szer / 2 - 0.2); for (const [z, y] of [[-pol + 0.15, y0], [pol - 0.15, y0], [0, y0 + wys]]) p.push([x, y, cz + z, s, 0, 0, ...K]); if (s > 0) t.push(b, b + 2, b + 1); else t.push(b, b + 1, b + 2); }
  B.siatka(cx, cz, p, t);
}
