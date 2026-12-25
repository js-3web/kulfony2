// =====================================================================
// ŚWIAT 3D – zamienia mapę (src/dane/mapy.js) na klocki.
// Pole (x, y) mapy leży w świecie 3D w punkcie (x, 0, y): oś X w prawo, oś Z „w dół” mapy.
// Na dworze wokół mapy dorysowujemy pas drzew (OBRZEZE), żeby świat nie kończył się nagle.
// =====================================================================
import * as THREE from '../../vendor/three/three.module.js';
import { paczka, odcien, szum } from './woksele.js';
import { schowekNa, znaleziony } from '../logika/schowki.js';
import { kafelUkryty, nawiedzona } from '../logika/swiat.js';
import { korytarze, przezTrawe, DROGA, ZA_MAPA } from '../logika/drogi.js';

// Jaśniej lub ciemniej przez mnożenie: odcien() dodaje i odejmuje, więc z ciemnych kolorów robi czerń
const jasnosc = (hex, k) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
const OBRZEZE = ZA_MAPA, WYS_SCIANY = 1.5;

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
let F = {}, LW = null;   // LW: klocki lawy (osobna, świecąca siatka)
export function zbudujMape(m, flagi = {}) {
  F = flagi; KOR = korytarze(m, flagi);
  TER = nawiedzona(m.id, flagi) ? 'upiorny' : m.teren; WESOLO = !!m.nawiedzona && TER !== 'upiorny';
  const g = new THREE.Group(), B = paczka(), D = paczka(), W = paczka();
  LW = paczka();
  if (m.wnetrze) wnetrze(m, B, D, W); else dwor(m, B, D, W);
  g.add(B.build({ cien: true }), D.build({ cien: false }));
  if (W.ile) {
    const woda = W.build({ cien: false, material: new THREE.MeshPhongMaterial({ transparent: true, opacity: 0.78, shininess: 90 }) });
    woda.receiveShadow = true; g.add(woda); g.userData.woda = woda;
  }
  if (LW.ile) {   // lawa świeci sama (materiał bez cieniowania) – scena lekko ją „pulsuje”
    const lawa = LW.build({ cien: false, material: new THREE.MeshBasicMaterial() });
    lawa.receiveShadow = false; g.add(lawa); g.userData.lawa = lawa;
  }
  // duża płaszczyzna pod spodem (horyzont)
  if (!m.wnetrze) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshLambertMaterial({ color: TER === 'upiorny' ? '#2a2638' : m.teren === 'popiol' ? '#5a504a' : m.teren === 'snieg' ? '#d8e4ec' : '#4a8a3e' }));
    p.rotation.x = -Math.PI / 2; p.position.set(m.w / 2, -1.05, m.h / 2); p.receiveShadow = true; g.add(p);
  }
  return g;
}

// SCHOWKI: złoty błysk (świeci i pulsuje jak lawa), dopóki gracz niczego tu nie znalazł.
// W domach błysku nie ma – szafy i półki trzeba sprawdzać samemu.
const blysk = (s, x, h, z) => { if (!znaleziony(F, s)) { LW.add(x, h, z, 0.26, 0.08, 0.06, '#ffe060'); LW.add(x, h, z, 0.08, 0.26, 0.06, '#ffe060'); } };
function dziwneDrzewo(s, B, D, x, y) {   // krzywy pień z dziuplą i fioletowe liście – z daleka widać, że inne niż wszystkie
  B.add(x - 0.12, 0.25, y, 0.36, 0.5, 0.34, '#5a4668'); B.add(x + 0.06, 0.7, y, 0.3, 0.5, 0.3, '#6a5478');
  D.add(x - 0.12, 0.36, y + 0.18, 0.26, 0.32, 0.02, '#201828');
  B.add(x + 0.12, 1.15, y, 0.95, 0.4, 0.9, '#8a50c0'); B.add(x - 0.1, 1.5, y, 0.7, 0.36, 0.68, '#a068d8'); B.add(x + 0.16, 1.8, y, 0.36, 0.28, 0.36, '#b888e8');
  blysk(s, x - 0.12, 0.36, y + 0.22);
}

// NAWIEDZONE legowisko (2.20): łyse, powykręcane drzewa z fioletowymi oczami w dziuplach, blade grzybki zamiast kwiatów, błędne ogniki
function upiorneOzdoby(ch, x, y, r, r2, B, D) {
  if (ch === 'T') {
    B.add(x, 0.6, y, 0.3, 1.2, 0.3, odcien('#3a3040', r, 0.1)); B.add(x + (r - 0.5) * 0.2, 1.45, y, 0.2, 0.7, 0.2, '#443850');
    const s = r2 > 0.5 ? 1 : -1;
    B.add(x + s * 0.28, 1.25, y, 0.5, 0.12, 0.12, '#443850'); B.add(x + s * 0.5, 1.5, y, 0.1, 0.45, 0.1, '#443850'); B.add(x - s * 0.24, 1.6, y, 0.4, 0.1, 0.1, '#4a3e58'); B.add(x - s * 0.4, 1.8, y, 0.08, 0.35, 0.08, '#4a3e58');
    if (r > 0.6) for (const a of [-0.07, 0.07]) LW.add(x + a, 0.85, y + 0.16, 0.07, 0.09, 0.02, '#d060ff');
  }
  if (ch === 'f') [[-0.2, -0.15], [0.2, 0.15], [-0.05, 0.28]].forEach(([a, b]) => { D.add(x + a, 0.1, y + b, 0.07, 0.2, 0.07, '#c8c0d8'); LW.add(x + a, 0.23, y + b, 0.2, 0.08, 0.2, '#70e0c0'); });
  if (ch === '.' && r > 0.9) LW.add(x + r2 - 0.5, 0.7 + r2 * 0.5, y, 0.1, 0.1, 0.1, '#a0f0e0');
}

// MIEJSCA Z NAGRODAMI (mapy-miejsca.js): palma, kopiec z krzyżykiem, świecący kryształ, lustro
function palma(B, D, x, y, r, r2) {
  const k = (r - 0.5) * 0.3;   // każda palma przechyla się trochę inaczej
  for (let i = 0; i < 4; i++) B.add(x + k * i * 0.5, 0.2 + i * 0.4, y, 0.24 - i * 0.02, 0.42, 0.24 - i * 0.02, i % 2 ? '#9a7040' : '#b08850');
  const tx = x + k * 1.6;
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]]) {   // liście: dwa klocki, dalszy zwisa niżej
    const zielen = odcien('#3aa048', szum(x + a, y + b), 0.14);
    B.add(tx + a * 0.3, 1.78, y + b * 0.3, 0.34, 0.1, 0.34, zielen); B.add(tx + a * 0.62, 1.62, y + b * 0.62, 0.28, 0.1, 0.28, zielen);
  }
  B.add(tx, 1.86, y, 0.3, 0.12, 0.3, '#4ab858');
  if (r2 > 0.4) { D.add(tx + 0.14, 1.6, y + 0.16, 0.17, 0.17, 0.17, '#6a4426'); D.add(tx - 0.13, 1.58, y + 0.14, 0.17, 0.17, 0.17, '#7a5030'); }
}
function kopiec(B, D, x, y, pusty) {
  if (pusty) {   // rozkopany: dołek i piasek dookoła
    D.add(x, 0.015, y, 0.6, 0.03, 0.5, '#8a6a3a'); for (const [a, b] of [[-0.36, 0], [0.36, 0.05], [0, -0.32], [0.1, 0.33]]) B.add(x + a, 0.08, y + b, 0.26, 0.16, 0.22, '#d8bc78');
    return;
  }
  B.add(x, 0.1, y, 0.9, 0.2, 0.8, '#d0b068'); B.add(x, 0.26, y, 0.64, 0.14, 0.56, '#dcc080');
  for (let i = -2; i <= 2; i++) { D.add(x + i * 0.1, 0.345, y + i * 0.09, 0.11, 0.03, 0.1, '#e03030'); if (i) D.add(x + i * 0.1, 0.345, y - i * 0.09, 0.11, 0.03, 0.1, '#e03030'); }
}
function krysztal(B, x, y, r, kolor) {
  B.add(x, 0.1, y, 0.8, 0.2, 0.7, '#5a5668');
  for (const [a, b, w, h] of [[0, 0, 0.26, 1.0 + r * 0.3], [-0.24, 0.08, 0.18, 0.6], [0.24, 0.12, 0.18, 0.5 + r * 0.2], [0.1, -0.2, 0.16, 0.7]]) { LW.add(x + a, 0.15 + h / 2, y + b, w, h, w, kolor); LW.add(x + a, 0.2 + h, y + b, w * 0.55, 0.14, w * 0.55, '#ffffff'); }
}
// Lustro stoi przy ścianie: w górnym rzędzie pokoju z tyłu pola, w dolnym z boku (żeby nie zasłaniało gracza).
// Oba lustra jednej pary mają ten sam kolor, więc można się nauczyć drogi.
const KOLORY_LUSTER = ['#58c8f0', '#f078b8', '#78e078', '#f0d048', '#b088f0', '#f09048', '#50e0c8', '#f06868', '#88a8f8', '#c8e858'];
function lustro(m, B, D, x, y) {
  const i = m.lustra.findIndex(l => l.includes(x + ',' + y)), zepsute = m.lustra[i][0] === m.lustra[i][1], kolor = zepsute ? '#9098a0' : KOLORY_LUSTER[i % KOLORY_LUSTER.length];
  D.add(x, 0.012, y, 0.8, 0.02, 0.8, kolor);
  if (m.kafle[y - 1][x] === '#') {
    B.add(x, 0.72, y - 0.42, 0.9, 1.44, 0.1, '#d8b040'); LW.add(x, 0.72, y - 0.36, 0.7, 1.22, 0.04, kolor); LW.add(x - 0.14, 0.95, y - 0.33, 0.08, 0.5, 0.02, '#ffffff'); LW.add(x + 0.02, 1.05, y - 0.33, 0.05, 0.3, 0.02, '#ffffff');
  } else {
    const s = m.kafle[y][x - 1] === '#' ? -1 : 1;
    B.add(x + s * 0.42, 0.72, y, 0.1, 1.44, 0.9, '#d8b040'); LW.add(x + s * 0.36, 0.72, y, 0.04, 1.22, 0.7, kolor); LW.add(x + s * 0.33, 0.95, y - 0.14, 0.02, 0.5, 0.08, '#ffffff');
  }
}
// ZŁOTA SKRZYNIA świeci, dopóki jest pełna; zwykła jest drewniana. Otwarta ma odchylone wieko i ciemny środek.
function skrzyniaWnetrza(m, B, D, x, y) {
  const s = m.skrzynie[x + ',' + y] || {}, pusta = !!F[s.flaga], [skrz, wieko, okucie] = s.zlota ? ['#e0a828', '#f8d050', '#fff4b0'] : ['#a0642a', '#7a4a1a', '#f8d040'], w = s.zlota ? 0.86 : 0.7;
  B.add(x, 0.25, y, w, 0.5, 0.56, skrz);
  if (pusta) { B.add(x, 0.72, y - 0.3, w + 0.04, 0.46, 0.1, wieko); D.add(x, 0.505, y, w - 0.14, 0.02, 0.42, '#30200c'); }
  else { B.add(x, 0.56, y, w + 0.04, 0.16, 0.6, wieko); D.add(x, 0.4, y + 0.3, 0.16, 0.2, 0.04, okucie); }
  if (s.zlota) for (const a of [-0.3, 0.3]) D.add(x + a, 0.25, y + 0.285, 0.08, 0.5, 0.02, okucie);
  if (s.zlota && !pusta) for (const [a, h, b] of [[-0.45, 0.8, 0.2], [0.42, 0.95, 0.1], [0, 1.1, 0], [-0.2, 0.95, -0.2]]) LW.add(x + a, h, y + b, 0.07, 0.07, 0.07, '#ffe860');
}

function dwor(m, B, D, W) {
  for (let y = -OBRZEZE; y < m.h + OBRZEZE; y++) for (let x = -OBRZEZE; x < m.w + OBRZEZE; x++) {
    const ch = kafelZ(m, x, y), r = szum(x, y), r2 = szum(y + 7, x + 3);
    if (ch === '~') { B.add(x, -0.8, y, 1, 0.5, 1, odcien('#c8b078', r)); W.add(x, -0.32, y, 1, 0.36, 1, odcien('#3a86d8', r, 0.05)); continue; }
    if (ch === 'm') {   // most: woda pod spodem i deski na górze
      B.add(x, -0.8, y, 1, 0.5, 1, '#c8b078'); W.add(x, -0.32, y, 1, 0.36, 1, '#3a86d8');
      for (let i = 0; i < 4; i++) B.add(x, -0.02, y - 0.375 + i * 0.25, 1, 0.1, 0.22, odcien('#a87848', szum(x + i, y), 0.12));
      continue;
    }
    if (ch === '=') { sciezka(m, B, D, x, y); continue; }
    if (ch === 'a') {   // miejski chodnik: szare płyty z fugą
      B.add(x, -0.52, y, 1, 1, 1, odcien('#b8b8b0', r, 0.05)); D.add(x, -0.015, y + 0.49, 1, 0.01, 0.03, '#909088'); D.add(x + 0.49, -0.015, y, 0.03, 0.01, 1, '#909088');
      if (x % 4 === 1 && kafelZ(m, x, y + 1) === '=') { B.add(x - 0.4, 0.6, y + 0.4, 0.08, 1.2, 0.08, '#404850'); D.add(x - 0.4, 1.25, y + 0.4, 0.22, 0.12, 0.22, '#f8f0a0'); }   // latarnia przy jezdni, w rogu płyty
      continue;
    }
    if (ch === 'g') {   // grządki z warzywami
      B.add(x, -0.5, y, 1, 1, 1, '#7a5a3a');
      for (const dz of [-0.25, 0.25]) { D.add(x, 0.03, y + dz, 0.9, 0.06, 0.14, '#5a3a22'); D.add(x - 0.2, 0.12, y + dz, 0.12, 0.16, 0.12, '#58b048'); D.add(x + 0.2, 0.12, y + dz, 0.12, 0.16, 0.12, '#58b048'); }
      continue;
    }
    if (ch === 'd' || ch === 'b') {   // pomost (deski na palach) / boja na wodzie
      B.add(x, -0.8, y, 1, 0.5, 1, '#c8b078'); W.add(x, -0.32, y, 1, 0.36, 1, odcien('#3a86d8', r, 0.05));
      if (ch === 'd') { for (let i = 0; i < 4; i++) B.add(x - 0.375 + i * 0.25, -0.02, y, 0.22, 0.1, 1, odcien('#9a6a3a', szum(x, y + i), 0.12)); B.add(x - 0.45, -0.3, y - 0.45, 0.1, 0.6, 0.1, '#6a4a2a'); B.add(x + 0.45, -0.3, y + 0.45, 0.1, 0.6, 0.1, '#6a4a2a'); }
      else { B.add(x, 0.05, y, 0.5, 0.3, 0.5, '#e03030'); B.add(x, 0.3, y, 0.4, 0.2, 0.4, '#ffffff'); B.add(x, 0.5, y, 0.1, 0.3, 0.1, '#e03030'); D.add(x, 0.7, y, 0.14, 0.14, 0.14, '#f8e040'); }
      continue;
    }
    const schowek = schowekNa(m.id, x, y);
    if (ch === 'R') {   // skała: nierówne bloki szarego kamienia; tuż pod drogą niska, żeby nie zasłaniała drogi i gracza
      if (schowek) { D.add(x, 0.35, y + 0.505, 0.3, 0.36, 0.02, '#2a2420'); blysk(schowek, x, 0.35, y + 0.54); }   // szczelina ze schowkiem
      const h = DROGA.has(kafelZ(m, x, y - 1)) ? 0.3 + r * 0.15 : 0.9 + r * 0.7; B.add(x, h / 2 - 0.5, y, 1, h + 0.5, 1, odcien('#8a8078', r2, 0.12)); B.add(x + (r - 0.5) * 0.3, h, y, 0.6, 0.3, 0.6, odcien('#a09890', r, 0.1));
      continue;
    }
    if (ch === 'L') {   // lawa: ciemne skalne brzegi i świecąca, pomarańczowa tafla
      B.add(x, -0.8, y, 1, 0.5, 1, '#3a2a24'); LW.add(x, -0.3, y, 1, 0.3, 1, odcien(r > 0.8 ? '#f8c040' : '#f06018', r2, 0.12));
      if (r > 0.9) LW.add(x + (r2 - 0.5) * 0.5, -0.1, y + (r - 0.9) * 4 - 0.2, 0.25, 0.12, 0.25, '#fff080');   // bąbel
      continue;
    }
    if (ch === 'i') {   // lód: gładka, jasnoniebieska tafla z białymi rysami
      B.add(x, -0.5, y, 1, 1, 1, odcien('#a8d8f0', r, 0.05));
      if (r > 0.5) D.add(x - 0.1, 0.005, y + (r2 - 0.5) * 0.6, 0.6, 0.01, 0.04, '#f0faff');
      continue;
    }
    const popiol = m.teren === 'popiol', snieg = m.teren === 'snieg', upior = TER === 'upiorny';
    const grunt = ch === 'p' ? odcien('#e8d8a0', r, 0.06) : upior ? odcien('#5c5a70', r, 0.1) : popiol ? odcien('#9a9088', r, 0.1) : snieg ? odcien('#eef4f8', r, 0.04) : odcien('#80c868', r, 0.12);
    B.add(x, -0.5, y, 1, 1, 1, grunt);   // trawa albo piasek
    if (ch === 'p' && r > 0.85) D.add(x - 0.2, 0.02, y + 0.1, 0.16, 0.05, 0.12, '#f8f0e0');   // muszelka
    if (ch === 'Y') {   // wysokie zboże: złote kłosy (z ODZNAKĄ KŁOSA da się przez nie przejść)
      for (let i = 0; i < 8; i++) { const a = szum(x * 5 + i, y), b = szum(y * 5 + i, x); D.add(x - 0.38 + a * 0.76, 0.42, y - 0.38 + b * 0.76, 0.08, 0.84, 0.08, '#c8a030'); D.add(x - 0.38 + a * 0.76, 0.9, y - 0.38 + b * 0.76, 0.12, 0.2, 0.12, '#f0c840'); }
      B.add(x, 0.15, y, 0.94, 0.3, 0.94, odcien('#d8b048', r, 0.1));
    }
    if (ch === 'C') {   // pęknięta skała – po użyciu KILOFA zostaje tylko gruz
      if (F.kilof) for (let i = 0; i < 4; i++) D.add(x - 0.3 + szum(x + i, y) * 0.6, 0.06, y - 0.3 + szum(y, x + i) * 0.6, 0.18, 0.12, 0.16, '#8a8078');
      else { B.add(x, 0.45, y, 0.9, 0.9, 0.85, odcien('#9a9088', r, 0.1)); D.add(x, 0.5, y + 0.44, 0.06, 0.7, 0.02, '#403830'); D.add(x - 0.15, 0.6, y + 0.44, 0.3, 0.05, 0.02, '#403830'); D.add(x + 0.15, 0.35, y + 0.44, 0.25, 0.05, 0.02, '#403830'); }
    }
    if (ch === '.' && r > 0.62) for (let i = 0; i < 3; i++) D.add(x - 0.3 + szum(x + i, y) * 0.6, 0.07, y - 0.3 + szum(y, x + i) * 0.6, 0.06, 0.14 + r2 * 0.08, 0.06, upior ? '#454058' : popiol ? '#6a605a' : snieg ? '#c8d8e4' : '#5aa848');
    if (ch === ',' && przezTrawe(m, x, y)) {   // trawa w poprzek drogi: wydeptana ścieżka i kępki po bokach
      const k1 = upior ? '#4a3a68' : popiol ? '#7a6a60' : snieg ? '#a8c0b8' : '#3f9a3a';
      D.add(x, 0.01, y, 1, 0.03, 0.7, odcien(KOLORY_DROGI[TER] ? KOLORY_DROGI[TER][0] : KOLORY_DROGI.trawa[0], r, 0.06));
      for (let i = 0; i < 6; i++) { const a = szum(x * 3 + i, y), b = szum(y * 3 + i, x); D.add(x - 0.4 + a * 0.8, 0.17, y + (i % 2 ? 0.42 : -0.42) + (b - 0.5) * 0.14, 0.1, 0.32 + a * 0.16, 0.1, i % 3 ? k1 : upior ? '#382c54' : '#2f8030'); }
    } else if (ch === ',') {   // wysoka trawa: gęste źdźbła
      const k1 = upior ? '#4a3a68' : popiol ? '#7a6a60' : snieg ? '#a8c0b8' : '#3f9a3a', k2 = upior ? '#382c54' : popiol ? '#5a4c44' : snieg ? '#e8f0f4' : '#2f8030';   // na popiele: suche, szare krzaki
      for (let i = 0; i < 9; i++) { const a = szum(x * 3 + i, y), b = szum(y * 3 + i, x); D.add(x - 0.4 + a * 0.8, 0.2, y - 0.4 + b * 0.8, 0.1, 0.4 + a * 0.2, 0.1, i % 2 ? k1 : k2); }
      B.add(x, 0.1, y, 0.92, 0.2, 0.92, odcien(k1, r, 0.1));
    }
    if (upior) upiorneOzdoby(ch, x, y, r, r2, B, D);
    if (ch === 'x') kopiec(B, D, x, y, F['kopiec_' + x + '_' + y]);
    if ((ch === 'f' && !upior) || (WESOLO && ch === '.' && r2 > 0.55)) [[-0.22, -0.2, '#f86060'], [0.2, 0.15, '#f8e040'], [-0.1, 0.25, '#f8a0d0'], [0.25, -0.25, '#ffffff']].forEach(([a, b, c]) => { D.add(x + a, 0.1, y + b, 0.05, 0.2, 0.05, '#3a8a3a'); D.add(x + a, 0.22, y + b, 0.14, 0.1, 0.14, c); });
    if (ch === 'T' && upior) continue;   // narysowane w upiorneOzdoby
    if (ch === 'T' && schowek) dziwneDrzewo(schowek, B, D, x, y);
    else if (ch === 'T' && DROGA.has(kafelZ(m, x, y - 1))) {   // drzewo tuż pod drogą zasłaniałoby gracza – rośnie tam krzak
      B.add(x, 0.3, y + 0.05, 0.9, 0.6, 0.8, odcien('#2f7a3a', r2, 0.12)); B.add(x, 0.62, y + 0.05, 0.6, 0.2, 0.5, odcien('#3a8a42', r, 0.1));
      if (r > 0.5) D.add(x - 0.2, 0.66, y + 0.3, 0.1, 0.1, 0.1, '#e04040');
    } else if (ch === 'T' && m.drzewa === 'palmy') palma(B, D, x, y, r, r2);
    else if (ch === 'T') {
      const s = 0.9 + r * 0.25; B.add(x, 0.35, y, 0.28, 0.7, 0.28, '#7a4a2a');
      B.add(x, 0.95, y, 0.98 * s, 0.55, 0.98 * s, odcien('#2f7a3a', r2, 0.1)); B.add(x, 1.4, y, 0.72 * s, 0.42, 0.72 * s, odcien('#3a8a42', r)); B.add(x, 1.74, y, 0.4 * s, 0.3, 0.4 * s, snieg ? '#f4f8fc' : '#4a9a4a');
      if (snieg) { D.add(x, 1.2, y, 0.9 * s, 0.06, 0.9 * s, '#f4f8fc'); D.add(x, 1.62, y, 0.66 * s, 0.06, 0.66 * s, '#f4f8fc'); }
    }
    if (ch === 'j') {   // kamienna pochodnia; po zapaleniu – płomień (żółty środek w świecącej siatce)
      B.add(x, 0.15, y, 0.6, 0.3, 0.6, '#5a524c'); B.add(x, 0.7, y, 0.3, 0.9, 0.3, '#6a625a'); B.add(x, 1.2, y, 0.5, 0.15, 0.5, '#3a3430');
      if (F['pochodnia_' + x + '_' + y]) { LW.add(x, 1.45, y, 0.36, 0.4, 0.36, '#f06018'); LW.add(x, 1.6, y, 0.2, 0.4, 0.2, '#f8e040'); }
    }
    if (ch === 'S') { B.add(x, 0.35, y, 0.1, 0.7, 0.1, '#7a4a2a'); B.add(x, 0.72, y, 0.7, 0.42, 0.08, '#c89050'); D.add(x, 0.74, y + 0.05, 0.5, 0.04, 0.02, '#7a4a2a'); D.add(x - 0.05, 0.66, y + 0.05, 0.4, 0.04, 0.02, '#7a4a2a'); }
    if (ch === 'F') {   // płot: deski w poziomie albo w pionie – zależnie od sąsiadów
      const pion = kafelZ(m, x, y - 1) === 'F' || kafelZ(m, x, y + 1) === 'F', pozi = kafelZ(m, x - 1, y) === 'F' || kafelZ(m, x + 1, y) === 'F';
      const [sx, sz] = pion && !pozi ? [0.06, 1] : [1, 0.06];
      for (const d of [-0.35, 0.35]) B.add(x + (sx === 1 ? d : 0), 0.3, y + (sz === 1 ? d : 0), 0.12, 0.6, 0.12, '#e8e0d0');
      B.add(x, 0.42, y, sx, 0.08, sz, '#e8e0d0'); B.add(x, 0.22, y, sx, 0.08, sz, '#e8e0d0');
    }
    if (ch === 'K' && schowek) blysk(schowek, x - 0.3, 0.16, y + 0.4);
    if (ch === 'K') { B.add(x, 0.25, y, 0.8, 0.5, 0.7, odcien('#9a9a9a', r, 0.15)); B.add(x + 0.1, 0.55, y - 0.05, 0.5, 0.2, 0.45, odcien('#b0b0b0', r2, 0.1)); }
    if (ch === 'c') { B.add(x, 0.25, y, 0.7, 0.5, 0.5, '#a0642a'); B.add(x, 0.52, y, 0.74, 0.08, 0.54, '#7a4a1a'); D.add(x, 0.3, y + 0.27, 0.12, 0.14, 0.04, '#f8d040'); }
    if (ch === 'X') {   // zamknięte przejście: zwalone drzewo / połamany most z barierką
      if (m.id === 'kulfonowo') { B.add(x, 0.3, y, 1, 0.55, 0.55, '#7a4a2a'); B.add(x, 0.62, y, 0.9, 0.12, 0.4, '#8a5a32'); D.add(x - 0.3, 0.75, y, 0.3, 0.3, 0.3, '#2f7a3a'); }
      else {
        for (const dx of [-0.4, 0.4]) B.add(x, 0.4, y + dx, 0.12, 0.8, 0.12, '#606060');
        for (let i = 0; i < 4; i++) B.add(x, 0.62, y - 0.375 + i * 0.25, 0.1, 0.14, 0.25, i % 2 ? '#f0f0f0' : '#e03030');
      }
    }
  }
  for (const b of m.budynki || []) budynek(b, B, D);
}

// Ścieżka: [środek, ciemny brzeg, kamyki]. Brzeg jest tylko tam, gdzie droga się kończy – dzięki niemu
// widać ją także na piasku i na śniegu. W mieście (dużo chodnika) droga to asfalt z białymi kreskami.
const KOLORY_DROGI = { trawa: ['#e2b878', '#9a6c3c', '#c8bca8'], snieg: ['#c09468', '#7a5638', '#a8b0b8'], popiol: ['#e8cc94', '#54443a', '#6a605a'], upiorny: ['#a89cb8', '#3c3450', '#6a6480'], miasto: ['#6c7078', '#d8d8d0', '#d8d8d0'] };
function sciezka(m, B, D, x, y) {
  const r = szum(x, y), miasto = m.kafle[1].includes('aaa') || m.kafle[5].includes('aaa');
  const [srodek, brzeg, kamyk] = KOLORY_DROGI[miasto ? 'miasto' : TER || 'trawa'] || KOLORY_DROGI.trawa;
  B.add(x, -0.53, y, 1, 1, 1, odcien(srodek, r, 0.05));
  const droga = (a, b) => { const k = kafelZ(m, a, b); return k === '=' || k === 'm' || k === 'd' || k === 'D' || k === 'X' || (k === ',' && przezTrawe(m, a, b)); };
  for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
    if (droga(x + dx, y + dy)) continue;
    D.add(x + dx * 0.45, 0.0, y + dy * 0.45, dx ? 0.1 : 1, 0.05, dy ? 0.1 : 1, brzeg);
    if (!miasto && szum(x * 7 + dx, y * 5 + dy) > 0.5) { const a = (szum(x + dx * 3, y + dy * 9) - 0.5) * 0.7; D.add(x + dx * 0.42 + (dy ? a : 0), 0.04, y + dy * 0.42 + (dx ? a : 0), 0.16, 0.1, 0.14, odcien(kamyk, r, 0.12)); }
  }
  if (miasto) {   // przerywana linia środkiem jezdni
    if (droga(x - 1, y) && droga(x + 1, y)) D.add(x, -0.02, y, 0.5, 0.012, 0.08, '#f0f0e8');
    else if (droga(x, y - 1) || droga(x, y + 1)) D.add(x, -0.02, y, 0.08, 0.012, 0.5, '#f0f0e8');
  } else if (r > 0.6) D.add(x + (r - 0.8) * 1.6, -0.02, y + (szum(y, x) - 0.5) * 0.5, 0.12, 0.03, 0.1, odcien(kamyk, r, 0.1));
}

function budynek(b, B, D) {
  const cx = b.x + (b.w - 1) / 2, cz = b.y + (b.h - 1) / 2, fz = b.y + b.h - 0.5, kolor = b.dach;
  const sciana = { warsztat: '#d8d0c0', stodola: '#a83a2a', kopalnia: '#7a6a58', stacja: '#b8c0c8', latarnia: '#f4f0e8', przystan: '#e0e8f0',
    nowokulf: '#58606c', liga: '#f0e8f8', kuznia: '#5a4c44', lodowisko: '#d8e8f4', arena: '#b8a890', galeria: '#f0e0e8', wiezowiec: '#c8d0d8', fabryka: '#a06850', magazyn: '#8a9098' }[b.rodzaj] || '#f0e8d0';
  if (MIASTO.includes(b.rodzaj)) return miejski(b, B, D, cx, cz, fz, sciana);
  if (b.rodzaj === 'jaskinia') return jaskinia(b, B, D, cx, cz, fz);
  if (b.rodzaj === 'wieza') return wieza(b, B, D, cx, cz, fz);
  if (b.rodzaj === 'lustra') return domLuster(b, B, D, cx, cz, fz);
  B.add(cx, WYS_SCIANY / 2, cz, b.w, WYS_SCIANY, b.h, sciana);
  B.add(cx, 0.08, cz, b.w + 0.06, 0.16, b.h + 0.06, '#b0a890');
  if (b.rodzaj === 'wiatrak') return wiatrak(b, B, D, cx, cz);
  for (let x = b.x; x < b.x + b.w; x++) {
    if (b.drzwi && x === b.drzwi[0]) {
      if (b.rodzaj === 'warsztat') { D.add(x, 0.55, fz + 0.02, 0.8, 1.1, 0.06, '#707880'); for (let i = 0; i < 5; i++) D.add(x, 0.15 + i * 0.2, fz + 0.06, 0.78, 0.03, 0.02, '#505860'); }
      else { D.add(x, 0.45, fz + 0.02, 0.52, 0.9, 0.06, '#8a5a30'); D.add(x + 0.15, 0.45, fz + 0.06, 0.06, 0.06, 0.04, '#f8d040'); }
    } else { D.add(x, 0.9, fz + 0.01, 0.56, 0.5, 0.04, '#305070'); D.add(x, 0.9, fz + 0.03, 0.46, 0.4, 0.04, '#6090c0'); }
  }
  for (const s of [-1, 1]) { D.add(cx + s * (b.w / 2 + 0.01), 0.9, cz, 0.04, 0.45, 0.5, '#305070'); D.add(cx + s * (b.w / 2 + 0.03), 0.9, cz, 0.04, 0.35, 0.4, '#6090c0'); }
  const n = 6; for (let i = 0; i < n; i++) B.add(cx, WYS_SCIANY + 0.1 + i * 0.18, cz, b.w + 0.3, 0.18, (b.h + 0.4) * (1 - i / n), i % 2 ? odcien(kolor, 0.2, 0.25) : kolor);
  if (b.komin) B.add(cx + b.w / 2 - 0.6, WYS_SCIANY + 0.9, cz - 0.3, 0.3, 0.8, 0.3, '#8a6a5a');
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
  // b.ozdoba (miejsca z nagrodami): kolor świecących kryształów przy wejściu zamiast śniegu i sopli
  for (let i = 0; i < 4; i++) { const s = 1 - i * 0.2; B.add(cx, 0.4 + i * 0.6, cz - i * 0.15, b.w * s, 0.7, b.h * s, odcien(b.ozdoba ? b.dach : '#8a8a94', i / 4, 0.15)); }
  if (!b.ozdoba || TER === 'snieg') B.add(cx, 2.55, cz - 0.5, b.w * 0.35, 0.25, b.h * 0.35, '#f4f8fc');
  const dx = b.drzwi[0]; D.add(dx, 0.5, fz + 0.03, 0.9, 1.0, 0.04, '#101418'); D.add(dx, 1.05, fz + 0.04, 1.1, 0.12, 0.04, b.ozdoba || '#c8e8ff');
  if (b.ozdoba) for (const [a, h, w] of [[-0.66, 0.7, 0.16], [0.66, 0.55, 0.16], [-0.86, 0.4, 0.13], [0.84, 0.85, 0.13]]) LW.add(dx + a, h / 2, fz + 0.12, w, h, w, b.ozdoba);
}

function wieza(b, B, D, cx, cz, fz) {   // WIEŻA WICHRÓW: smukła, z oknami, blankami i wielkim niebieskim proporcem
  const H = 4.6, w = b.w - 1, g = b.h - 0.2;
  B.add(cx, 0.35, cz, b.w, 0.9, b.h, '#8a94a8');
  for (let i = 0; i < 5; i++) B.add(cx, 1.2 + i * 0.75, cz, w - i * 0.12, 0.76, g - i * 0.06, i % 2 ? '#a8b4c8' : '#b8c4d8');
  B.add(cx, H + 0.1, cz, w + 0.3, 0.3, g + 0.3, '#7a88a4');
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) B.add(cx - w / 2 + i * (w / 3), H + 0.42, cz + s * (g / 2), 0.36, 0.36, 0.3, '#8a98b4');
  B.add(cx, H + 1.2, cz, 0.1, 2.0, 0.1, '#5a4a3a'); D.add(cx + 0.55, H + 1.9, cz, 1.0, 0.46, 0.05, b.dach); D.add(cx + 1.2, H + 1.98, cz, 0.4, 0.22, 0.05, odcien(b.dach, 1, 0.25));
  for (const [a, h] of [[-0.6, 1.9], [0.6, 2.6], [-0.5, 3.4]]) { D.add(cx + a, h, fz - 0.03, 0.34, 0.5, 0.08, '#283858'); D.add(cx + a, h, fz - 0.02, 0.2, 0.36, 0.1, '#f8e080'); }
  const dx = b.drzwi[0]; D.add(dx, 0.5, fz + 0.02, 0.62, 1.0, 0.06, '#5a3a22'); D.add(dx, 1.06, fz + 0.03, 0.8, 0.14, 0.08, '#e0e8f0'); D.add(dx + 0.18, 0.48, fz + 0.06, 0.07, 0.07, 0.04, '#f8d040');
}

function domLuster(b, B, D, cx, cz, fz) {   // DOM LUSTER: namiot z wesołego miasteczka w kolorowe pasy, z lustrami przy wejściu
  const H = 1.7;
  for (let x = b.x; x < b.x + b.w; x++) B.add(x, H / 2, cz, 1, H, b.h, (x - b.x) % 2 ? '#f8f0f8' : b.dach);
  for (let i = 0; i < 5; i++) B.add(cx, H + 0.1 + i * 0.26, cz, (b.w + 0.4) * (1 - i * 0.19), 0.28, (b.h + 0.3) * (1 - i * 0.19), i % 2 ? '#f8e060' : '#7048c0');
  B.add(cx, H + 1.7, cz, 0.08, 0.7, 0.08, '#606060'); D.add(cx + 0.25, H + 1.9, cz, 0.45, 0.25, 0.03, '#40c0e0');
  for (let x = b.x; x < b.x + b.w; x += 0.5) LW.add(x, H + 0.02, fz + 0.24, 0.12, 0.12, 0.12, ['#ffe060', '#60e0ff', '#ff80c0'][(x * 2) % 3]);   // lampki
  const dx = b.drzwi[0]; D.add(dx, 0.5, fz + 0.02, 0.62, 1.0, 0.06, '#301848'); D.add(dx, 1.12, fz + 0.03, 0.9, 0.16, 0.08, '#f8e060');
  for (const a of [-1.2, 0.85]) { D.add(dx + a, 0.72, fz + 0.03, 0.56, 1.1, 0.06, '#d8b040'); LW.add(dx + a, 0.72, fz + 0.07, 0.42, 0.94, 0.03, '#a0e0f8'); LW.add(dx + a - 0.08, 0.86, fz + 0.09, 0.06, 0.4, 0.02, '#ffffff'); }
}

function wiatrak(b, B, D, cx, cz) {   // okrągła wieża z czterema skrzydłami (bez drzwi)
  for (let i = 0; i < 5; i++) { const s = 2.4 - i * 0.3; B.add(cx, 0.4 + i * 0.6, cz, s, 0.6, s, i % 2 ? '#e8dcc0' : '#f0e8d0'); }
  B.add(cx, 3.3, cz, 1.0, 0.5, 1.0, '#8a6a4a');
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
      B.add(x, h / 2 - 0.02, y, 1, h, 1, odcien(sc, r, 0.04));
      if (!dol && y === 0 && !naDachu && !m.mech) D.add(x, 1.1, y + 0.51, 1, 0.08, 0.02, odcien(sc, 0.1, 0.3));
      continue;
    }
    if (ch === 'u') {   // schody w dół: zamiast podłogi stopnie schodzące w ciemność
      B.add(x, -1.2, y, 1, 0.4, 1, '#30343a');
      for (let i = 0; i < 4; i++) B.add(x, -0.1 - i * 0.22, y - 0.375 + i * 0.25, 0.9, 0.2, 0.25, odcien('#808890', i / 4, 0.2));
      for (const a of [-0.47, 0.47]) B.add(x + a, 0.3, y, 0.06, 0.6, 1, '#505860');
      continue;
    }
    if (ch === '~') {   // podziemne jeziorko, świeci od dna
      B.add(x, -0.8, y, 1, 0.4, 1, '#2a4858'); W.add(x, -0.3, y, 1, 0.34, 1, odcien('#38c0d8', r, 0.08)); if (r > 0.6) LW.add(x + r2 - 0.5, -0.5, y + r - 0.8, 0.16, 0.12, 0.16, '#a0fff0');
      continue;
    }
    if (ch !== 'i' && ch !== 'L') B.add(x, -0.5, y, 1, 1, 1, x % 2 ? odcien(pd, r, 0.06) : odcien(pd, 0.3 + r * 0.3, 0.1));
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
      R: () => { if (m.teren === 'lod') { B.add(x, 0.3, y, 0.9, 0.6, 0.9, odcien('#90a8bc', r, 0.12)); B.add(x, 0.65, y, 0.7, 0.12, 0.7, '#f4f8fc'); return; }   // na lodzie: niski, ośnieżony głaz (nie zasłania)
        if (m.mech) {   // jaskinie z nagrodami: kolor skał z mapy; skała tuż pod ścieżką jest niska, żeby nie zasłaniała gracza
          const nad = m.kafle[y - 1][x], hh = '#R'.includes(nad) ? 1.3 + r * 0.7 : 0.45 + r * 0.15;
          B.add(x, hh / 2 - 0.02, y, 1, hh, 1, jasnosc(sc, 0.85 + r * 0.3)); B.add(x + (r2 - 0.5) * 0.4, hh, y, 0.6, 0.2, 0.6, jasnosc(sc, 1.1 + r2 * 0.4));
          if (r2 > 0.82) LW.add(x + r - 0.5, hh * 0.55, y + 0.51, 0.12, 0.2, 0.06, m.mech);
          return;
        }
        const h = 1.4 + r * 0.6; B.add(x, h / 2 - 0.02, y, 1, h, 1, odcien('#6a5a4a', r, 0.15)); if (r > 0.6) D.add(x, h * 0.6, y + 0.51, 0.2, 0.15, 0.02, '#f0d040'); },
      Z: () => { const war = (m.warunki || {}).Z;
        if (war) {   // laserowa bariera (laboratorium): po wyłączeniu zostają tylko słupki
          for (const a of [-0.45, 0.45]) B.add(x + a, 0.5, y, 0.1, 1.0, 0.1, '#505860');
          if (!F[war]) for (let i = 0; i < 3; i++) D.add(x, 0.25 + i * 0.3, y, 0.9, 0.05, 0.05, '#ff3050');
          return;
        }
        if (!F.zawal_usuniety) for (let i = 0; i < 5; i++) B.add(x - 0.3 + szum(x + i, y) * 0.6, 0.2 + i * 0.12, y - 0.2 + szum(y + i, x) * 0.4, 0.5, 0.4, 0.5, odcien('#7a6a58', szum(i, x), 0.15)); else D.add(x, 0.04, y, 0.8, 0.08, 0.6, '#5a4a38'); },
      v: () => { const wl = F[DZWIGNIA_FLAGA[m.id] || 'zawal_usuniety']; B.add(x, 0.4, y, 0.5, 0.8, 0.4, '#707070'); B.add(x, 0.95, y + (wl ? -0.1 : 0.1), 0.08, 0.6, 0.08, '#c0c0c0'); D.add(x, 1.25, y + (wl ? -0.2 : 0.2), 0.16, 0.16, 0.16, wl ? '#40c040' : '#e03030'); },
      i: () => { B.add(x, -0.5, y, 1, 1.02, 1, odcien('#b8e0f4', r, 0.05)); if (r > 0.6) D.add(x, 0.02, y, 0.7, 0.01, 0.04, '#f4fcff'); },
      L: () => { B.add(x, -0.6, y, 1, 0.2, 1, '#2a2020'); LW.add(x, -0.25, y, 0.9, 0.3, 0.9, odcien('#f06018', r, 0.15)); },
      o: () => { B.add(x, 0.1, y, 0.8, 0.2, 0.8, '#606870'); B.add(x, 0.75, y, 0.6, 1.1, 0.6, '#a0e0f0'); B.add(x, 1.35, y, 0.8, 0.15, 0.8, '#606870'); D.add(x, 0.75, y, 0.3, 0.3, 0.3, ['#c080ff', '#80e080', '#f0a040'][(x + y) % 3]); },
      ',': () => {   // świecący mech (na lawowej skale: żarzące się krzaki)
        B.add(x, 0.04, y, 0.96, 0.08, 0.96, odcien(m.mech || '#4a9a5a', r, 0.12));
        for (let i = 0; i < 7; i++) { const a = szum(x * 3 + i, y), b = szum(y * 3 + i, x); D.add(x - 0.4 + a * 0.8, 0.17, y - 0.4 + b * 0.8, 0.09, 0.26 + a * 0.18, 0.09, odcien(m.mech || '#4a9a5a', b, 0.3)); }
        for (let i = 0; i < 2; i++) { const a = szum(x + i * 5, y * 2), b = szum(y + i * 5, x * 2); LW.add(x - 0.36 + a * 0.72, 0.4 + b * 0.1, y - 0.36 + b * 0.72, 0.09, 0.09, 0.09, odcien(m.mech || '#4a9a5a', 1, 0.5)); }
      },
      c: () => skrzyniaWnetrza(m, B, D, x, y),
      O: () => lustro(m, B, D, x, y),
      Q: () => krysztal(B, x, y, r, m.mech || '#80e0f0'),
      S: () => { B.add(x, 0.35, y, 0.1, 0.7, 0.1, '#7a4a2a'); B.add(x, 0.72, y, 0.7, 0.42, 0.08, '#c89050'); D.add(x, 0.74, y + 0.05, 0.5, 0.04, 0.02, '#7a4a2a'); D.add(x - 0.05, 0.66, y + 0.05, 0.4, 0.04, 0.02, '#7a4a2a'); },
      U: () => {   // schody w górę: niskie stopnie i ciemny otwór w ścianie za nimi
        D.add(x, 0.7, y - 0.49, 0.9, 1.4, 0.03, '#181420'); for (let i = 0; i < 4; i++) B.add(x, 0.05 + i * 0.1, y + 0.05 - i * 0.16, 0.86, 0.1 + i * 0.02, 0.18, odcien('#b0b0b8', i / 4, 0.2));
        for (const a of [-0.47, 0.47]) B.add(x + a, 0.75, y - 0.42, 0.1, 1.5, 0.16, '#70707c'); B.add(x, 1.5, y - 0.42, 1.04, 0.14, 0.16, '#70707c');
      },
      P: () => { B.add(x, 0.2, y, 0.4, 0.4, 0.4, '#c06030'); B.add(x, 0.6, y, 0.6, 0.5, 0.6, '#3a9a42'); B.add(x, 0.95, y, 0.35, 0.3, 0.35, '#4aaa4a'); }
    }[ch];
    if (mebel) mebel();
    const schowek = ch === 'R' && schowekNa(m.id, x, y);
    if (schowek) { D.add(x, 0.4, y + 0.505, 0.3, 0.36, 0.02, '#2a2420'); blysk(schowek, x, 0.4, y + 0.54); }   // szczelina w skale
  }
  // na stole w laboratorium leżą trzy kule, a u babci garnek z pierogami
  if (m.id === 'lab') for (let i = 0; i < 3; i++) { const x = 3 + i, y = 3; D.add(x, 0.62, y, 0.22, 0.11, 0.22, '#e03030'); D.add(x, 0.73, y, 0.22, 0.11, 0.22, '#f8f8f8'); }
  if (m.id === 'dom_babci') { B.add(4, 0.66, 3.5, 0.5, 0.25, 0.5, '#b0b0b8'); for (let i = 0; i < 5; i++) D.add(3.3 + i * 0.35, 0.58, 3.2, 0.2, 0.08, 0.12, '#f4e4c0'); }
}
