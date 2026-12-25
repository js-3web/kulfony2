// =====================================================================
// ARENY WALKI – tła zgodne z terenem: tratwa na morzu, jaskinia, plaża, wulkan…
// KTÓRE tło pokazać, decyduje src/logika/areny.js. Tu jest tylko rysowanie.
//
// Jak to działa („makieta” jak w teatrze):
//   • kamera patrzy lekko z góry, więc nad głowami Kulfonów widać tylko wąski pasek tła;
//   • dlatego ziemia kończy się tuż za areną (z ≈ −8), a góry, morze i chmury stoją za nią
//     NIŻEJ, niż stałyby naprawdę – dzięki temu mieszczą się w tym pasku;
//   • oś x: lewo–prawo, y: wysokość, z: w głąb (im mniejsze z, tym dalej od kamery).
//
// Wydajność: klocki jednego rodzaju trafiają do wspólnej „paczki”, a paczka to JEDNO wywołanie rysowania.
// W pamięci jest zawsze tylko jedna arena – starą zwalnia zwolnij().
//
// Nowe tło = nowa funkcja w TLA + nazwa w RODZAJE_AREN (logika/areny.js).
// Funkcja dostaje „scenografa” S (paczki klocków i pomocniki) i zwraca nastrój: niebo, mgłę i światło.
// =====================================================================
import * as THREE from '../../vendor/three/three.module.js';
import { MAPY } from '../dane/mapy.js';
import { szum } from './woksele.js';
import { bryly, kolorRGB, MATERIAL } from './ksztalty.js';

// Materiały są wspólne dla wszystkich aren (nie tworzymy ich przy każdej walce)
const MAT = {
  zwykly: MATERIAL.bryla,
  trawa: MATERIAL.trawa,
  swiecacy: new THREE.MeshBasicMaterial({ vertexColors: true }),                                              // lawa, lampy, chmury: kolor bez cieni
  woda: new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: '#8aa8b8' }),
  niebo: new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }),                                   // księżyc: mgła go nie przygasza
  szklo: new THREE.MeshPhongMaterial({ vertexColors: true, transparent: true, opacity: 0.55, shininess: 120 })   // lód, kapsuły
};
// Odcień koloru: r = 0…1, k = siła. Mnożymy jasność (a nie odejmujemy, jak odcien() z woksele.js),
// bo tu jest dużo ciemnych skał – po odjęciu robiłyby się całkiem czarne.
const odcien = (hex, r, k = 0.07) => '#' + new THREE.Color(hex).multiplyScalar(Math.max(0.3, 1 + (r - 0.5) * k * 2.6)).getHexString();
const kulka = new THREE.IcosahedronGeometry(0.62, 1), drobinka = new THREE.MeshBasicMaterial(), drobinkaMat = new THREE.MeshLambertMaterial();   // wspólny kształt i materiały wszystkich drobinek
// Zbieracz gładkich brył (ksztalty.js); build() oddaje jedną siatkę = jedno wywołanie rysowania
function paczka() { const P = bryly({ calosc: true }), zbuduj = P.build; P.build = ({ cien = true, material = MAT.zwykly } = {}) => { const m = zbuduj(material, { cien })[0]; m.matrixAutoUpdate = true; return m; }; return P; }
const losuj = (a, b) => a + Math.random() * (b - a);

// ---------------------------------------------------------------- scenograf: paczki klocków + gotowe elementy
function scenograf(dwa) {
  const S = {
    dwa,
    B: paczka(),        // zwykłe klocki (rzucają cień)
    D: paczka(),        // ozdoby i dalekie tło (bez cienia – taniej)
    L: paczka(),        // świecące
    G: paczka(),        // szklane
    T: paczka(),        // źdźbła trawy (widoczne z obu stron)
    chmury: paczka(),   // powoli płyną
    ruch: [],           // funkcje (czas, dt) wołane co klatkę
    dodatki: []         // osobne, ruszające się siatki
  };
  const { B, D, L, T } = S;

  // Ziemia pod walką: gładka płaszczyzna, na której kolory pól 1×1 przechodzą jeden w drugi. fn → null robi zagłębienie (np. na wodę).
  // ostre: osobne płytki albo deski (podłogi w budynkach)
  S.ziemia = (kolor, { z0 = -8, z1 = 6, x = 13, sila = 0.12, fn, ostre = false } = {}) => {
    const pole = (a, z) => { const r = szum(a, z), k = fn && fn(a, z, r); return k === null ? null : k || odcien(kolor, r, sila); };
    if (ostre) { for (let z = z0; z <= z1; z++) for (let a = -x; a <= x; a++) B.add(a, -0.5, z, 1, 1, 1, pole(a, z), { r: 0.025 }); return; }
    const G = 4, W = 2 * x + 1, H = z1 - z0 + 1, K = [], brzeg = kolorRGB(odcien(kolor, 0, 0.5));
    for (let z = 0; z < H; z++) for (let a = 0; a < W; a++) { const k = pole(a - x, z + z0); K.push(k ? [...kolorRGB(k), 0] : [...brzeg, 1]); }
    const probka = (u, v) => {   // u, v w polach; lekko „rozfalowane”, żeby plamy nie układały się w kratkę
      u += Math.sin(v * 1.7) * 0.25 + Math.sin(v * 4.1 + u) * 0.1; v += Math.sin(u * 1.3) * 0.25; u = Math.max(0, Math.min(W - 1.001, u)); v = Math.max(0, Math.min(H - 1.001, v));
      const i = Math.floor(u), j = Math.floor(v), g = t => t * t * (3 - 2 * t), a = g(u - i), b = g(v - j), q = j * W + i;
      return [0, 1, 2, 3].map(n => (K[q][n] * (1 - a) + K[q + 1][n] * a) * (1 - b) + (K[q + W][n] * (1 - a) + K[q + W + 1][n] * a) * b);
    };
    const P = [], T3 = [], w = (W - 1) * G + 1, h = (H - 1) * G + 1;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = probka(i / G, j / G), d = j < 3 ? (3 - j) / 3 : 0; P.push([i / G - x, -0.6 * k[3] - d * d * 0.7, j / G + z0, 0, 1, 0, k[0], k[1], k[2]]); }
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const q = j * w + i, dx = P[Math.min(q + 1, j * w + w - 1)][1] - P[Math.max(q - 1, j * w)][1], dz = P[Math.min(q + w, (h - 1) * w + i)][1] - P[Math.max(q - w, i)][1], l = Math.hypot(dx, 0.5, dz); P[q][3] = -dx / l; P[q][4] = 0.5 / l; P[q][5] = -dz / l;
      if (i < w - 1 && j < h - 1) T3.push(q, q + w, q + 1, q + 1, q + w, q + w + 1);
    }
    D.siatka(0, 0, P, T3);
  };
  // Podstawki pod Kulfonami: 1 na 1 dwie małe, 2 na 2 dwie szerokie
  S.podstawki = (jasny, ciemny) => {
    for (const [cx, cz, w, d] of dwa ? [[2.45, -2.15, 5, 2.5], [-2.35, 0.75, 5, 2.5]] : [[2.4, -2.2, 2.7, 1.9], [-2.5, 0.7, 2.7, 1.9]])
      for (let a = 0; a < 3; a++) { const r = 1 - a * 0.14; elipsa(D, cx, 0.03 + a * 0.02, cz, w / 2 * r, d / 2 * r, a % 2 ? jasny : ciemny); }
  };
  // Rozrzuca drobiazgi po arenie, omijając miejsca Kulfonów
  S.rozrzuc = (ile, ziarno, fn, { z0 = -7.4, z1 = 4, x = 9 } = {}) => {
    for (let i = 0; i < ile; i++) {
      const a = (szum(i * 3 + ziarno, 1) * 2 - 1) * x, z = z0 + szum(i * 5 + ziarno, 2) * (z1 - z0);
      if ((Math.abs(a - 2.4) < 2.9 && Math.abs(z + 2.2) < 1.7) || (Math.abs(a + 2.4) < 2.9 && Math.abs(z - 0.7) < 1.7)) continue;
      fn(a, z, szum(i, ziarno), szum(ziarno, i));
    }
  };
  S.trawka = (x, z, r, k = '#4a9a40') => { const g = '#' + new THREE.Color(k).lerp(new THREE.Color('#d8f080'), 0.35).getHexString(); for (let i = 0; i < 7; i++) { const a = szum(x + i, z), b = szum(z, x + i); T.zdzblo(x + (a - 0.5) * 0.4, 0, z + (b - 0.5) * 0.3, 0.2 + r * 0.16 + a * 0.08, 0.06, b * 6.3, 0.06 + a * 0.12, k, g); } };
  S.kwiatek = (x, z, r) => { const k = ['#ff6a6a', '#ffd83c', '#ff9ad2', '#ffffff'][Math.floor(r * 4) % 4], h = 0.22 + r * 0.1; T.zdzblo(x, 0, z, h, 0.04, r * 6, 0.03, '#2f7a34', '#4a9a40'); for (let q = 0; q < 5; q++) D.kula(x + Math.cos(q * 1.2566) * 0.065, h, z + Math.sin(q * 1.2566) * 0.065, 0.055, 0.03, 0.055, k, { detal: 1, cien: 0.1 }); D.kula(x, h + 0.025, z + 0.01, 0.042, 0.035, 0.042, k === '#ffd83c' ? '#e08020' : '#ffc830', { detal: 1 }); };
  const jasny = (k, q) => '#' + new THREE.Color(k).lerp(new THREE.Color('#ffffff'), q).getHexString();
  S.glaz = (x, z, s, kolor, y = 0) => { const r = szum(x, z); B.kula(x, y + 0.3 * s, z, 0.56 * s, 0.5 * s, 0.5 * s, odcien(kolor, r, 0.12), { gora: jasny(kolor, 0.25), guzy: 0.14, f: r * 9 }); B.kula(x + 0.42 * s, y + 0.12 * s, z + 0.24 * s, 0.24 * s, 0.2 * s, 0.22 * s, odcien(kolor, 1 - r, 0.16), { gora: jasny(kolor, 0.2), guzy: 0.12, f: r * 5, detal: 1 }); };
  S.drzewo = (x, z, s = 1, y = 0, k = ['#2c7d3c', '#33893a', '#86cf52']) => {
    const r = szum(x, z), f = r * 20, gora = k[2] === '#4a9a4a' ? '#86cf52' : jasny(k[2], 0.18);
    B.walec(x, y - 0.05, z, 0.85 * s, 0.16 * s, 0.1 * s, '#6e4529', { gora: '#8a5c38', boki: 9, denko: false });
    B.kula(x, y + 1.2 * s, z, 0.58 * s, 0.58 * s, 0.55 * s, k[0], { gora, guzy: 0.09, f, wiatr: 0.4, cien: 0.5 });
    for (let i = 0; i < 4; i++) { const t = f + i * 1.65, q = (0.32 + szum(x + i, z) * 0.1) * s; B.kula(x + Math.cos(t) * 0.38 * s, y + (1.02 + (i % 2) * 0.36) * s, z + Math.sin(t) * 0.36 * s, q, q * 0.92, q, k[1], { gora, detal: 1, guzy: 0.06, f: t, wiatr: 0.4, cien: 0.45 }); }
  };
  S.swierk = (x, z, s = 1, y = 0, snieg = true) => {
    B.walec(x, y, z, 0.4 * s, 0.13 * s, 0.1 * s, '#6a4228', { boki: 8, denko: false });
    for (let i = 0; i < 4; i++) B.walec(x, y + (0.3 + i * 0.42) * s, z, 0.76 * s, (0.66 - i * 0.13) * s, 0.02, odcien('#2a6a48', szum(x + i, z), 0.08), { gora: snieg ? '#f4f9fc' : '#5aa868', boki: 14, denko: false, wiatr: 0.15 + i * 0.2 });
  };
  // Góra: zielone wzgórze jest kopulaste, a skalista góra (z czapką śniegu albo lawy) strzelista
  S.gora = (x, z, y0, wys, szer, kolor, czapka) => {
    const r = szum(x, z);
    if (!czapka && wys < 3.85) { D.kula(x, y0, z, szer * 0.62, wys, szer * 0.4, odcien(kolor, r, 0.08), { gora: jasny(kolor, 0.18), guzy: 0.05, f: r * 9 }); return; }
    const K = kolorRGB(odcien(kolor, r, 0.08)), J = kolorRGB(jasny(kolor, 0.2)), C = czapka ? kolorRGB(czapka) : J, P = [], T3 = [], n = 22, m = 7;   // stożek z żebrami i postrzępioną granicą śniegu
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
      const a = i / n * Math.PI * 2, q = j / m, zeb = 1 + 0.16 * Math.sin(a * 5 + r * 20) + 0.09 * Math.sin(a * 9 + r * 7), R = (szer * 0.56 * Math.pow(1 - q, 0.85) + 0.12) * zeb, sn = q + 0.09 * Math.sin(a * 7 + r * 9) > 0.62, k = sn ? C : K.map((v, t) => v + (J[t] - v) * q);
      P.push([x + Math.cos(a) * R, y0 + wys * q, z + Math.sin(a) * R * 0.6, Math.cos(a) * 0.75 - Math.sin(a) * 0.5 * Math.cos(a * 5 + r * 20), 0.6, Math.sin(a) * 0.75, ...k]);
      if (i < n && j < m) { const b = j * (n + 1) + i; T3.push(b, b + n + 1, b + 1, b + 1, b + n + 1, b + n + 2); }
    }
    D.siatka(x, z, P, T3);
  };
  S.chmura = (x, y, z, s = 1, k = '#ffffff') => { const d = odcien(k, 0.2, 0.25); for (const [a, b, q] of [[0, 0, 0.62], [-0.8, -0.1, 0.46], [0.78, -0.08, 0.5], [-0.35, 0.24, 0.5], [0.38, 0.2, 0.46], [1.3, -0.2, 0.3], [-1.3, -0.2, 0.3]]) S.chmury.kula(x + a * s, y + b * s, z + q * 0.2, q * s * 1.15, q * s * 0.62, 0.4, d, { gora: k, detal: 2, cien: 0.06 }); };
  S.latarnia = (x, z) => { B.walec(x, 0, z, 0.16, 0.14, 0.09, '#39424a'); B.walec(x, 0.1, z, 1.7, 0.055, 0.04, '#39424a', { boki: 8 }); L.kula(x, 1.92, z, 0.17, 0.19, 0.17, '#ffe890', { gora: '#fff8d0', cien: 0 }); B.walec(x, 2.05, z, 0.16, 0.24, 0.03, '#39424a', { boki: 12 }); };
  S.pochodnia = (x, y, z) => { B.walec(x, y - 0.25, z, 0.5, 0.045, 0.075, '#6a4a2a', { boki: 8 }); S.plomien(x, y + 0.38, z, 1); };

  // Ruszająca się siatka klocków: lista [x, y, z, szer, wys, głęb, kolor]; fn(siatka, czas, dt) przesuwa ją w całości
  S.ruchome = (lista, fn, material = MAT.zwykly, cien = false) => {
    const P = paczka(); for (const [x, y, z, w, h, d, k, okragle] of lista) okragle ? P.kula(x, y, z, w / 2, h / 2, d / 2, k, { cien: 0.15 }) : P.add(x, y, z, w, h, d, k);   // ósma liczba 1 = kula zamiast klocka
    const m = P.build({ cien, material }); m.frustumCulled = false; S.dodatki.push(m); S.ruch.push((t, dt) => fn(m, t, dt)); return m;
  };
  S.plomien = (x, y, z, s = 1) => { S.plomienie = S.plomienie || []; S.plomienie.push([x, y, z, s]); };

  // Tafla wody (albo lawy) z falami. fn(x, z, czas) → wysokość. Kolor zależy od wysokości: doliny ciemne, grzbiety jasne.
  // To siatka punktów, którym co klatkę zmieniamy wysokość, kolor i normalną (kierunek, z którego liczy się światło).
  S.tafla = ({ x = 14, z0, z1, krok = 0.7, y = -0.4, fala = 0.1, kolory, fn, omin, material = MAT.woda }) => {
    const w = Math.ceil(2 * x / krok) + 1, h = Math.ceil((z1 - z0) / krok) + 1, N = w * h, P = new Float32Array(N * 3), Nn = new Float32Array(N * 3), C = new Float32Array(N * 3), T3 = [], amp = new Float32Array(N), H = new Float32Array(N);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const q = j * w + i, a = -x + i * krok, z = z0 + j * krok; P[q * 3] = a; P[q * 3 + 2] = z; amp[q] = typeof fala === 'function' ? fala(a, z) : fala;
      if (i < w - 1 && j < h - 1 && !(omin && [[0, 0], [1, 0], [0, 1], [1, 1]].every(([u, v]) => omin(a + u * krok, z + v * krok)))) T3.push(q, q + w, q + 1, q + 1, q + w, q + w + 1);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(Nn, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(C, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(T3);
    const m = new THREE.Mesh(g, material), K = kolory.map(k => new THREE.Color(k)), n = K.length - 1; m.receiveShadow = material !== MAT.swiecacy; m.frustumCulled = false;
    const fale = fn || ((a, z, t) => Math.sin(a * 0.7 + t * 1.3) * 0.5 + Math.sin(z * 1.1 - t * 1.7 + a * 0.25) * 0.5);
    S.dodatki.push(m);
    S.ruch.push(t => {
      for (let i = 0; i < N; i++) {
        const a = P[i * 3], z = P[i * 3 + 2], f0 = fale(a, z, t), q = Math.max(0, Math.min(1, f0 * 0.5 + 0.5 + Math.sin(a * 2.3 + z * 3.1 + t) * 0.05)) * n, j = Math.min(n - 1, Math.floor(q)), f = q - j, p = K[j], s = K[j + 1];
        H[i] = f0 * amp[i]; P[i * 3 + 1] = y + H[i]; C[i * 3] = p.r + (s.r - p.r) * f; C[i * 3 + 1] = p.g + (s.g - p.g) * f; C[i * 3 + 2] = p.b + (s.b - p.b) * f;
      }
      for (let i = 0; i < N; i++) { const dx = (H[i % w < w - 1 ? i + 1 : i] - H[i % w ? i - 1 : i]) / krok, dz = (H[i + w < N ? i + w : i] - H[i >= w ? i - w : i]) / krok, l = Math.hypot(dx, 1, dz); Nn[i * 3] = -dx / l; Nn[i * 3 + 1] = 1 / l; Nn[i * 3 + 2] = -dz / l; }
      for (const k of ['position', 'normal', 'color']) g.attributes[k].needsUpdate = true;
    });
  };

  // Drobinki w powietrzu (śnieg, iskry, liście…): wspólna siatka, każda drobinka po wyjściu z pudełka wraca z drugiej strony
  S.drobinki = (ile, kolory, { vy = -0.6, vx = 0.2, r = 0.07, y1 = 4, bujanie = 0.3, swieci = true } = {}) => {
    const l = [], m = new THREE.InstancedMesh(kulka, swieci ? drobinka : drobinkaMat, ile), M = m.instanceMatrix.array, c = new THREE.Color(), pol = new THREE.Matrix4().makeScale(r, r, r);
    for (let i = 0; i < ile; i++) { const d = { x: losuj(-9, 9), y: losuj(0, y1), z: losuj(-7.5, 3), v: losuj(0.6, 1.3), f: losuj(0, 6) }; l.push(d); m.setMatrixAt(i, pol); m.setColorAt(i, c.set(kolory[i % kolory.length])); }
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.receiveShadow = false;
    S.dodatki.push(m); m.userData.drobinki = ile;
    S.ruch.push((t, dt) => {
      l.forEach((d, i) => {
        d.y += vy * d.v * dt; d.x += vx * d.v * dt;
        if (d.y < 0) d.y += y1; else if (d.y > y1) d.y -= y1; if (d.x > 9) d.x -= 18; else if (d.x < -9) d.x += 18;
        M[i * 16 + 12] = d.x + Math.sin(t * 1.4 + d.f) * bujanie; M[i * 16 + 13] = d.y; M[i * 16 + 14] = d.z;
      });
      m.instanceMatrix.needsUpdate = true;
    });
  };
  return S;
}
// spłaszczone kółko na ziemi (podstawka pod Kulfonem)
function elipsa(D, x, y, z, rx, rz, kolor) { const K = kolorRGB(kolor), P = [[x, y + 0.012, z, 0, 1, 0, ...K]], T3 = [], n = 40; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); P.push([x + c * rx, y + 0.012, z + s * rz, 0, 1, 0, ...K], [x + c * (rx + 0.03), y - 0.05, z + s * (rz + 0.03), c * 0.7, 0.7, s * 0.7, ...K]); if (i < n) { const b = 1 + i * 2; T3.push(0, b + 2, b, b, b + 2, b + 1, b + 1, b + 2, b + 3); } } D.siatka(x, z, P, T3); }
// ptak: leci w poprzek nieba i macha skrzydłami
function ptak(S, y, z, kolor, predkosc, faza, s = 1) {
  S.ruchome([[0, 0, 0, 0.3 * s, 0.12 * s, 0.14 * s, kolor], [0.18 * s, 0.03, 0, 0.1 * s, 0.08 * s, 0.08 * s, '#f0b030'], [0, 0.05, 0.22 * s, 0.16 * s, 0.05, 0.36 * s, kolor], [0, 0.05, -0.22 * s, 0.16 * s, 0.05, 0.36 * s, kolor]],
    (m, t) => { const w = ((t * predkosc + faza) % 30) - 15; m.position.set(w, y + Math.sin(t * 1.7 + faza) * 0.15, z); m.scale.y = 1 + Math.sin(t * 9 + faza) * 0.5; m.rotation.x = Math.sin(t * 9 + faza) * 0.35; });
}
const niebo = (m, zapas) => (m && !m.wnetrze && m.niebo) || zapas;
const NIEBIESKIE = ['#1c5cae', '#2a78c8', '#3f94de', '#6cb8f0', '#e8f8ff'];

// ---------------------------------------------------------------- tła
const TLA = {
  laka(S, m) {
    S.ziemia('#80c868'); S.podstawki('#a8d890', '#6ab858');
    S.rozrzuc(40, 3, (x, z, r) => S.trawka(x, z, r, '#58a848')); S.rozrzuc(26, 11, S.kwiatek);
    for (let x = -12; x <= 12; x += 1.5) { const r = szum(x, 5); if (r > 0.25) S.drzewo(x + r * 0.5, -7 - r * 0.8, 0.8 + r * 0.35); }
    for (let i = 0; i < 9; i++) S.gora(-16 + i * 4, -15 - (i % 3), -3.4, 3.6 + szum(i, 4) * 1.1, 6, i % 2 ? '#78b868' : '#68a85c', null, 6);
    S.chmura(-5, 0.6, -21); S.chmura(4, 0.9, -21, 1.3); S.chmura(12, 0.4, -21);
    S.drobinki(10, ['#ffffff', '#fff0a0'], { vy: 0.12, vx: 0.3, r: 0.05 });
    return { niebo: niebo(m, '#bfe6f8') };
  },
  las(S, m) {
    S.ziemia('#68a854'); S.podstawki('#94c878', '#58984a');
    S.rozrzuc(60, 5, (x, z, r) => S.trawka(x, z, r, '#3f8a3a'));
    S.rozrzuc(12, 9, (x, z) => { S.D.walec(x, 0, z, 0.26, 0.07, 0.05, '#f0e8d8', { boki: 8 }); S.D.kula(x, 0.26, z, 0.18, 0.12, 0.18, '#d83a30', { gora: '#f05a48' }); for (const [a, b] of [[0.05, 0.08], [-0.09, 0.05], [0, -0.06], [0.11, -0.02]]) S.D.kula(x + a, 0.36 - Math.hypot(a, b) * 0.35, z + b, 0.026, 0.018, 0.026, '#ffffff', { detal: 1 }); });   // muchomory
    const k = ['#256a34', '#2f7a3a', '#3f8c44'];
    for (let z = -9; z <= -6; z += 1.1) for (let x = -12; x <= 12; x += 1.25) { const r = szum(x, z); if (r > 0.2) S.drzewo(x + r * 0.5, z, 0.95 + r * 0.4, 0, k); }
    for (const [x, z] of [[-6.6, -4], [-7.6, -2], [6.9, -4.2], [7.7, -1.4], [-7, 0.4]]) S.drzewo(x, z, 1.25, 0, k);
    S.B.add(0.1, 0.2, -5, 1.7, 0.4, 0.42, '#7a4a2a'); S.B.add(0.98, 0.2, -5, 0.08, 0.34, 0.36, '#d8b080');   // zwalony pień
    S.drobinki(16, ['#80c040', '#d0a030', '#60a838'], { vy: -0.35, vx: 0.25, r: 0.09, bujanie: 0.6, swieci: false });
    return { niebo: niebo(m, '#a8dcf0'), hemi: 1.8 };
  },
  pole(S, m) {
    S.ziemia('#a8c060', { fn: (x, z, r) => z <= -6 ? odcien('#c89a38', r, 0.1) : undefined }); S.podstawki('#e8d080', '#b89840');
    for (let z = -8.2; z <= -5.6; z += 0.36) for (let x = -12; x <= 12; x += 0.4) { const r = szum(x, z), r2 = szum(z, x); for (let q = 0; q < 3; q++) S.T.zdzblo(x + r * 0.2 + q * 0.12, 0, z + r2 * 0.2 + q * 0.07, 0.6 + szum(q, x) * 0.2, 0.08, r * 6 + q, 0.12, '#a8842c', '#f4d468'); S.D.kula(x + r * 0.2, 0.62 + r * 0.14, z + r2 * 0.2, 0.06, 0.17, 0.06, odcien('#e8b838', r2, 0.12), { gora: '#ffe488', detal: 1, wiatr: 0.8 }); }
    S.rozrzuc(40, 7, (x, z, r) => S.trawka(x, z, r, r > 0.5 ? '#88a840' : '#c8a838'), { z0: -5 });
    for (const [x, z] of [[-6.6, -3.6], [6.8, -3.9], [7.8, 0.2]]) { S.B.add(x, 0.45, z, 1.3, 0.9, 1.1, '#d8b048'); S.B.add(x, 0.98, z, 0.9, 0.2, 0.9, '#e8c460'); S.D.add(x, 0.45, z + 0.56, 1.32, 0.08, 0.02, '#a87830'); }   // snopy
    for (let i = 0; i < 8; i++) S.gora(-16 + i * 4.6, -16, -3.6, 3.6 + szum(i, 2) * 0.8, 6.5, i % 2 ? '#d0b050' : '#98b858', null, 5);
    for (let i = 0; i < 5; i++) { const w = 1.3 - i * 0.15; S.D.add(4.6, -1.7 + i * 0.5, -13, w, 0.51, w, i % 2 ? '#e8dcc0' : '#f4ecd8'); }   // wiatrak
    S.D.add(4.6, 0.75, -13, 0.8, 0.3, 0.8, '#8a5a3a'); S.D.add(4.6, 0.98, -13, 0.5, 0.2, 0.5, '#8a5a3a');
    S.ruchome([[0, 0, 0, 0.12, 2, 0.05, '#a88860'], [0, 0, 0, 2, 0.12, 0.05, '#a88860'], [0.15, 0.64, 0, 0.28, 0.68, 0.03, '#ffffff'], [-0.15, -0.64, 0, 0.28, 0.68, 0.03, '#ffffff'], [0.64, -0.15, 0, 0.68, 0.28, 0.03, '#ffffff'], [-0.64, 0.15, 0, 0.68, 0.28, 0.03, '#ffffff']], (x, t) => { x.position.set(4.6, 0.62, -12.3); x.rotation.z = -t * 0.7; });
    S.chmura(-3, 0.5, -21); S.chmura(11, 0.7, -21, 1.2);
    S.drobinki(14, ['#f8e080', '#ffffff'], { vy: 0.1, vx: 0.6, r: 0.05 });
    return { niebo: niebo(m, '#a8d8f0'), slonce: '#ffeec0' };
  },
  rzeka(S, m) {
    const nurt = z => z <= -5 && z >= -7;
    S.ziemia('#7cc466', { z0: -9, fn: (x, z, r) => nurt(z) ? null : z === -4 ? odcien('#d8c890', r, 0.08) : undefined }); S.podstawki('#a8d890', '#6ab858');
    S.tafla({ z0: -7.4, z1: -4.6, krok: 0.55, y: -0.18, fala: 0.07, kolory: NIEBIESKIE, fn: (x, z, t) => Math.sin(x * 1.3 - t * 2.4) * 0.6 + Math.sin(z * 2.5 + x * 0.4 - t * 1.6) * 0.4 });
    for (let i = 0; i < 6; i++) S.B.add(-0.2, 0.1, -4.4 - i * 0.6, 1.6, 0.12, 0.54, odcien('#a87848', szum(i, 1), 0.12));   // mostek
    for (const x of [-1.05, 0.65]) { S.B.add(x, 0.55, -5.9, 0.08, 0.08, 3.4, '#8a5a30'); for (const z of [-4.4, -5.9, -7.4]) S.B.add(x, 0.3, z, 0.1, 0.6, 0.1, '#7a4a2a'); }
    S.rozrzuc(34, 3, (x, z, r) => S.trawka(x, z, r, '#58a848'), { z0: -3.4 }); S.rozrzuc(16, 13, S.kwiatek, { z0: -3.4 });
    for (const [x, z, s] of [[-5.4, -4.2, 0.7], [4.6, -4.3, 0.6], [7.4, -4, 0.9], [-8, -6, 0.8], [3.4, -6.2, 0.6]]) S.glaz(x, z, s, '#a0a09a', z < -5 ? -0.3 : 0);
    for (let x = -12; x <= 12; x += 1.4) { const r = szum(x, 8); if (r > 0.25) S.drzewo(x, -8.6 - r * 0.5, 0.75 + r * 0.3); }
    for (let i = 0; i < 9; i++) S.gora(-16 + i * 4, -16, -3.6, 3.6 + szum(i, 9), 6, '#70b064', null, 6);
    S.chmura(3, 0.8, -21, 1.2); S.chmura(-7, 0.6, -21);
    return { niebo: niebo(m, '#a8dcf0') };
  },
  bagno(S, m) {
    const kaluza = (x, z) => z <= -4 || szum(Math.round(x / 2) * 3, Math.round(z / 2)) > 0.74 && !(Math.abs(x - 2.4) < 3 && Math.abs(z + 2.2) < 2) && !(Math.abs(x + 2.4) < 3 && Math.abs(z - 0.7) < 2);
    S.ziemia('#7a9a50', { z0: -8, fn: (x, z) => kaluza(x, z) ? null : undefined });
    S.tafla({ z0: -9, z1: 6, x: 13, krok: 1, y: -0.16, fala: 0.035, kolory: ['#2c5a54', '#3a7468', '#5a9484'], omin: (x, z) => !kaluza(x, z) && z > -8 });
    for (const [cx, cz] of [[2.45, -2.2], [-2.4, 0.7]]) for (let i = 0; i < 9; i++) S.B.add(cx - 2.4 + i * 0.6, 0.02, cz, 0.55, 0.12, 2.3, odcien('#a87848', szum(i, cx), 0.14));   // kładki
    const trzcina = (x, z, r) => { for (let i = 0; i < 4; i++) { const a = x + (szum(i, x) - 0.5) * 0.7, b = z + (szum(z, i) - 0.5) * 0.5, h = 1.1 + szum(a, b) * 0.9; S.D.add(a, h / 2 - 0.2, b, 0.07, h, 0.07, '#6a9a48'); if (i % 2) S.D.add(a, h - 0.15, b, 0.15, 0.4, 0.15, '#6a4020'); else S.D.add(a + 0.12, h * 0.6, b, 0.28, 0.06, 0.05, '#88b858'); } };
    for (let x = -11; x <= 11; x += 0.95) { const r = szum(x, 2); trzcina(x, -4.8 - r * 2.6, r); }
    for (const [x, z] of [[-6.6, -2], [-7.2, 1], [6.8, -3], [7.4, 0.6], [6.4, 2.4]]) trzcina(x, z, 0.5);
    for (const [x, z] of [[-3.6, -5.2], [0.3, -4.6], [1.4, -5.8], [4.4, -4.7], [-1.4, -6.4]]) { S.D.add(x, -0.06, z, 0.7, 0.05, 0.6, '#58a040'); S.D.add(x + 0.1, 0.03, z, 0.2, 0.14, 0.2, '#f8b0d8'); }   // grążele
    for (let x = -13; x <= 13; x += 1.6) S.drzewo(x, -11 - szum(x, 1), 1.1, -0.9, ['#4a7a54', '#5a8a5e', '#6a9a6a']);
    S.drobinki(18, ['#d8ff80', '#fff8a0'], { vy: 0.08, vx: 0.12, r: 0.06, bujanie: 0.8 });   // świetliki
    return { niebo: niebo(m, '#b8dce8'), mgla: [13, 27], hemi: 1.8 };
  },
  plaza(S, m) {
    S.ziemia('#ecdca4', { z0: -4, sila: 0.06 }); S.podstawki('#fff0c0', '#d8c080');
    S.B.add(0, -0.7, -5.2, 27, 1, 1.6, '#d0bc80');   // mokry piasek
    S.tafla({ x: 16, z0: -16, z1: -4.7, krok: 0.75, y: -0.14, fala: (x, z) => 0.05 + Math.min(0.2, (-4.7 - z) * 0.04), kolory: ['#1f6cc0', '#2f8cd8', '#4fb0e8', '#90daf4', '#ffffff'],
      fn: (x, z, t) => z > -6 ? Math.sin(t * 1.1 + x * 0.3) * 0.5 + 0.6 : Math.sin(z * 1.2 + t * 1.5 + Math.sin(x * 0.4) * 0.6) });   // fale idą do brzegu, przy piasku piana
    S.rozrzuc(26, 4, (x, z, r) => { S.D.add(x, 0.04, z, 0.16, 0.08, 0.12, r > 0.6 ? '#f8b8a0' : '#fff8f0'); S.D.add(x + 0.05, 0.08, z, 0.08, 0.05, 0.08, '#f0d8c8'); }, { z0: -3.8 });
    for (const [x, z] of [[-6.8, -2.4], [-7.6, -0.6], [7.2, -0.4], [8, 2]]) { S.B.add(x, 0.12, z, 2, 0.4, 1.4, '#e4d094'); for (let i = 0; i < 9; i++) S.D.add(x - 0.7 + szum(i, x) * 1.4, 0.55, z - 0.4 + szum(x, i) * 0.8, 0.06, 0.6, 0.06, '#98a850'); }   // wydmy z trawą
    S.B.add(5.9, 0.8, -3.3, 0.08, 1.6, 0.08, '#f8f8f8'); for (let i = 0; i < 4; i++) S.B.add(5.9, 1.55 + i * 0.14, -3.3, 2 - i * 0.5, 0.14, 2 - i * 0.5, i % 2 ? '#ffffff' : '#e84848'); S.D.add(5.7, 0.05, -2.5, 0.9, 0.05, 1.5, '#50a0e0');   // parasol i ręcznik
    S.B.add(-0.4, 0.2, -3.4, 0.8, 0.4, 0.6, '#e0c888'); for (const a of [-0.3, 0.3]) S.B.add(-0.4 + a, 0.5, -3.4, 0.24, 0.3, 0.24, '#e8d498'); S.D.add(-0.4, 0.75, -3.4, 0.04, 0.5, 0.04, '#7a4a2a'); S.D.add(-0.27, 0.92, -3.4, 0.24, 0.16, 0.03, '#e03838');   // zamek z piasku
    S.ruchome([[0, 0, 0, 1.7, 0.35, 0.6, '#a04028'], [0, 0.22, 0, 1.9, 0.12, 0.7, '#f0e0c8'], [0, 1.1, 0, 0.08, 1.8, 0.08, '#6a4a2a'], [0.36, 1.1, 0, 0.62, 1.4, 0.05, '#ffffff'], [-0.3, 0.95, 0, 0.44, 1, 0.05, '#f0f4ff']], (x, t) => { x.position.set(-1.6 + Math.sin(t * 0.08) * 3, -0.25 + Math.sin(t * 1.4) * 0.06, -12.4); x.rotation.z = Math.sin(t * 1.2) * 0.05; });   // żaglówka
    S.chmura(6, 0.4, -24, 1.3); S.chmura(-6, 0.1, -24); ptak(S, 1.7, -8, '#ffffff', 1.1, 4); ptak(S, 1.4, -10, '#ffffff', 0.9, 17);
    return { niebo: niebo(m, '#a0d8f8'), mgla: m && m.mgla ? [11, 27] : [22, 44], slonce: '#fff0cc', hemiZiemia: '#c0a878' };
  },
  morze(S, m) {
    const mgla = m && m.mgla, nadTratwa = (x, z) => Math.abs(x) < 5.6 && z > -4.4 && z < 2.9;
    // fale: im dalej od tratwy, tym wyższe; pod tratwą woda jest spokojna
    const daleko = (x, z) => Math.min(1, Math.max(0, Math.max(Math.abs(x) - 5.4, -4.2 - z, z - 2.8) / 3.5));
    S.tafla({ x: 16, z0: -15.4, z1: 6.4, krok: 0.8, y: -0.5, fala: (x, z) => 0.09 + 0.25 * daleko(x, z), kolory: mgla ? ['#2c5878', '#34647f', '#3c7090', '#5c90a8', '#80acc0', '#f0f8fc'] : ['#124a98', '#1857a6', '#1c62b4', '#2c80d0', '#4c9ce4', '#f4fcff'], omin: (x, z) => nadTratwa(x, z) && Math.abs(x) < 4.8 && z > -3.6 && z < 2.1,
      fn: (x, z, t) => { const a = Math.sin(z * 0.75 + t * 1.5 + Math.sin(x * 0.33 + t * 0.3) * 0.9), b = Math.sin(x * 0.9 - t * 1.1 + z * 0.3); return a * 0.62 + b * 0.3; } });
    // tratwa: grube bale, poprzeczki, liny, maszt z żaglem
    for (let i = 0; i < 9; i++) { const z = -3.75 + i * 0.75, r = szum(i, 6); S.B.add((r - 0.5) * 0.4, -0.2, z, 10.6 + r * 0.4, 0.44, 0.7, odcien('#a8743c', r, 0.14)); for (const s of [-1, 1]) S.B.add(s * 5.45 + (r - 0.5) * 0.4, -0.2, z, 0.08, 0.34, 0.56, '#e0b878'); }
    for (const x of [-4.5, 0, 4.5]) { S.B.add(x, 0.03, -0.75, 0.3, 0.06, 6.9, '#8a5a2c'); for (let i = 0; i < 9; i++) S.D.add(x, 0.05, -3.75 + i * 0.75, 0.42, 0.07, 0.16, '#e8dcb8'); }
    for (const [cx, cz] of S.dwa ? [] : [[2.4, -2.2], [-2.5, 0.7]]) { S.D.add(cx, 0.05, cz, 2.5, 0.04, 1.7, '#d8c088'); S.D.add(cx, 0.06, cz, 2.2, 0.05, 1.4, '#c0a468'); }   // maty
    S.B.add(-0.4, 1.5, -3.9, 0.18, 3, 0.18, '#6a4426'); S.B.add(-0.4, 2.35, -3.8, 3, 0.12, 0.12, '#7a5230'); S.B.add(-0.4, 0.72, -3.8, 3, 0.12, 0.12, '#7a5230');
    for (let i = 0; i < 6; i++) S.D.add(-1.65 + i * 0.5, 1.53, -3.76 + Math.sin((i + 0.5) / 6 * Math.PI) * 0.16, 0.5, 1.54, 0.05, i % 2 ? '#f8f4e8' : '#e05040');
    S.B.add(-4.6, 0.36, -3.2, 0.6, 0.7, 0.6, '#8a5a30'); S.D.add(-4.6, 0.5, -3.2, 0.64, 0.08, 0.64, '#404040'); S.D.add(-4.6, 0.2, -3.2, 0.64, 0.08, 0.64, '#404040');   // beczka
    S.B.add(4.7, 0.3, 1.7, 0.7, 0.55, 0.6, '#b07a40'); S.D.add(4.7, 0.3, 2.01, 0.72, 0.08, 0.02, '#7a4a20');                                        // skrzynia
    S.D.add(5.3, 0.25, -3.4, 0.12, 0.5, 0.12, '#6a4426'); for (const [a, b] of [[0, 0.24], [0, -0.24], [0.24, 0], [-0.24, 0]]) S.D.add(4.9 + a, 0.12, -0.2 + b, a ? 0.2 : 0.5, 0.14, a ? 0.5 : 0.2, a ? '#ffffff' : '#f04030');   // koło ratunkowe
    if (mgla) { for (const [x, w] of [[-9, 3], [7, 4], [13, 3]]) S.gora(x, -14, -2, 2.8, w, '#7890a0', null, 5); }
    else { S.gora(8, -20, -3, 3.4, 6, '#5a9a58', null, 5); S.gora(-12, -21, -3, 3, 7, '#6aa868', null, 5); S.chmura(2, 0, -25, 1.5); S.chmura(-7, 0.2, -25, 1.2); S.chmura(12, -0.3, -25); }
    S.ruchome([[0, 0, 0, 0.5, 0.45, 0.5, '#e03030'], [0, 0.32, 0, 0.36, 0.22, 0.36, '#ffffff'], [0, 0.55, 0, 0.12, 0.3, 0.12, '#e03030']], (x, t) => { x.position.set(5.4, -0.1 + Math.sin(t * 1.5) * 0.2, -8.6); x.rotation.z = Math.sin(t * 1.3) * 0.25; });   // boja
    ptak(S, 1.7, -8, '#ffffff', 1.2, 3); if (!mgla) ptak(S, 1.3, -11, '#ffffff', 0.9, 19);
    S.drobinki(22, ['#ffffff', '#c8ecff'], { vy: -0.5, vx: 1.3, r: 0.05, y1: 2.4 });   // bryza
    return { niebo: niebo(m, '#a0d8f8'), mgla: mgla ? [12, 25] : [22, 46], kolysanie: 1, hemiZiemia: '#4a80a8' };
  },
  skaly(S, m) {
    S.ziemia('#b0a48c', { sila: 0.1 }); S.podstawki('#d0c8b4', '#8c8272');
    for (let x = -12; x <= 12; x++) for (let i = 0; i < 2; i++) {   // ściana wąwozu z warstw
      const r = szum(x, i + 3), z = -6.6 - i * 1.1, h = 1.1 + r * 1.1 + i * 0.7, srodek = Math.abs(x + 0.3) < 1.6;
      if (srodek) continue;
      S.B.kula(x, h * 0.3, z, 0.78, h * 0.78, 0.75, odcien('#8f8374', r, 0.12), { gora: '#c4b8a4', guzy: 0.13, f: r * 9 });
    }
    for (const [x, z, s] of [[-7, -3.6, 1.5], [-7.8, -1, 1.2], [6.9, -4.2, 1.6], [7.9, -1, 1.3], [-6, -5, 0.9], [4.4, -5.2, 0.8], [7.4, 2, 1]]) S.glaz(x, z, s, '#9a9084');
    S.rozrzuc(34, 6, (x, z, r) => S.D.add(x, 0.06, z, 0.12 + r * 0.16, 0.12, 0.12 + r * 0.1, odcien('#8a8078', r, 0.2))); S.rozrzuc(12, 15, (x, z, r) => S.trawka(x, z, r, '#7a9a50'));
    for (let i = 0; i < 6; i++) S.gora(-13 + i * 5.2, -17 - i % 2, -3.6, 4 + szum(i, 1) * 0.8, 6, '#9aa0b0', null, 7);
    S.chmura(0.5, 0.4, -23, 1.2); ptak(S, 1.8, -8, '#4a3a30', 0.8, 6, 1.2);
    return { niebo: niebo(m, '#c8d8e8'), hemiZiemia: '#8a7a68' };
  },
  szczyty(S, m) {
    S.ziemia('#94b478', { z0: -6, fn: (x, z, r) => r > 0.72 || z < -4 ? odcien('#a8a298', szum(z, x), 0.1) : undefined }); S.podstawki('#d0ccc0', '#8c887e');
    for (let x = -12; x <= 12; x++) { const r = szum(x, 2); S.B.add(x, -1.4, -6.6, 1, 1.6, 1, odcien('#8c867c', r, 0.1)); if (r > 0.62) S.glaz(x, -6.1, 0.5 + r * 0.4, '#a09a90'); }
    for (let i = 0; i < 7; i++) S.gora(-15 + i * 5 + szum(i, 7), -17 - (i % 2) * 3, -4.5, 4.9 + szum(i, 3) * 1.2, 5.4, i % 2 ? '#7c8ca8' : '#8c9cb8', '#ffffff', 8);
    for (let i = 0; i < 12; i++) S.chmura(-14 + i * 2.7, -1.5 + szum(i, 5) * 0.5, -10.5 - (i % 3) * 1.6, 1.1 + szum(i, 6) * 0.5, i % 2 ? '#ffffff' : '#eef4fc');   // morze chmur pod szczytem
    for (const [x, k] of [[-6.8, '#e04848'], [6.9, '#4880e0']]) { S.B.add(x, 1.1, -4.6, 0.1, 2.2, 0.1, '#6a5a48'); S.ruchome([[0.45, 0, 0, 0.9, 0.5, 0.04, k]], (f, t) => { f.position.set(x, 1.9, -4.6); f.rotation.y = Math.sin(t * 4 + x) * 0.3; f.rotation.z = Math.sin(t * 3 + x) * 0.06; }); }
    S.rozrzuc(22, 5, (x, z, r) => S.trawka(x, z, r, '#7a9a58'), { z0: -3.6 }); for (const [x, z, s] of [[-7.6, -2, 1.2], [7.8, -1.6, 1.3]]) S.glaz(x, z, s, '#a09a90');
    ptak(S, 1.9, -7.6, '#7a4a28', 1.3, 2, 1.9); ptak(S, 1.5, -11, '#7a4a28', 1, 20, 1.6);
    S.drobinki(20, ['#ffffff'], { vy: -0.1, vx: 2.2, r: 0.045, bujanie: 0.1 });   // wiatr
    return { niebo: niebo(m, '#a8d0f8'), mgla: [20, 44] };
  },
  jaskinia(S, m) {
    S.ziemia('#6e5e4e', { sila: 0.12 }); S.podstawki('#94806a', '#54463a');
    for (let x = -12; x <= 12; x++) for (let j = 0; j < 7; j++) { const r = szum(x, j + 9), kt = Math.abs(x) / 12, z = -7.2 + kt * kt * 3.5 + (r - 0.5) * 0.9; S.B.kula(x + (r - 0.5) * 0.3, 0.3 + j * 0.7, z, 0.78, 0.72, 0.8, odcien(['#4c423e', '#5a4e47', '#443c3a'][(j + Math.abs(x)) % 3], r, 0.1), { gora: '#6e6058', guzy: 0.12, f: r * 9, detal: 1 }); }
    for (let i = 0; i < 26; i++) { const x = -9 + i * 0.72, r = szum(i, 21), h = 1 + r * 1.3, z = -4.2 - szum(21, i) * 1.8; S.D.walec(x, 3.35 - h, z, h, 0.02, 0.27, '#a08a74', { gora: odcien('#6e5c4c', r, 0.14), boki: 9, denko: false }); }   // stalaktyty
    for (const [x, z, h] of [[-6.4, -5, 1.2], [-7.4, -3, 1.6], [6.6, -5, 1.4], [7.4, -2.4, 1.7], [0.4, -5.8, 0.8], [-7.6, 1, 1.1], [7.8, 1.4, 1]]) S.B.walec(x, -0.05, z, h * 1.05, 0.34 * h, 0.04, odcien('#6a5848', szum(1, x), 0.12), { gora: '#a89078', boki: 12, denko: false });   // stalagmity
    for (const [x, y, z, k] of [[-3.6, 1.2, -6.2, '#60e0ff'], [-1.3, 0.5, -6.4, '#b070ff'], [1.7, 1.5, -6.3, '#ffd24a'], [5, 0.8, -5.8, '#60e0ff'], [3.3, 0.3, -6.2, '#ff80c0']]) { S.L.add(x, y, z, 0.2, 0.5, 0.2, k); S.L.add(x + 0.2, y - 0.1, z, 0.14, 0.32, 0.14, k); S.L.add(x - 0.18, y - 0.12, z, 0.12, 0.26, 0.12, k); }   // kryształy
    S.rozrzuc(40, 8, (x, z, r) => S.D.add(x, 0.06, z, 0.14 + r * 0.2, 0.12, 0.14 + r * 0.14, odcien('#5a4c40', r, 0.2)));
    if (m && m.id === 'kopalnia') {   // tory i wózek z rudą
      for (let i = 0; i < 26; i++) S.D.add(-8 + i * 0.64, 0.03, -4.4, 0.2, 0.06, 1.1, '#6a4a2c'); for (const a of [-0.32, 0.32]) S.D.add(0, 0.1, -4.4 + a, 17, 0.07, 0.07, '#a0a8b0');
      S.B.add(-0.7, 0.55, -4.4, 1.3, 0.6, 0.86, '#7a828c'); S.B.add(-0.7, 0.88, -4.4, 1.44, 0.1, 1, '#5a626c'); for (const a of [-1.1, -0.3]) S.B.add(a, 0.22, -4, 0.3, 0.3, 0.1, '#30343a'); for (let i = 0; i < 5; i++) S.L.add(-1.1 + i * 0.2, 1 + (i % 2) * 0.1, -4.4 + (i % 3 - 1) * 0.2, 0.26, 0.24, 0.26, i % 2 ? '#ffd24a' : '#f0a830');
    }
    S.pochodnia(-5.6, 1.6, -5.2); S.pochodnia(0.6, 1.9, -6.1); S.pochodnia(6, 1.7, -5);
    S.drobinki(12, ['#c8b890', '#a89878'], { vy: -0.12, vx: 0.05, r: 0.04 });
    for (const [y, f] of [[2, 5], [1.7, 21]]) S.ruchome([[0, 0, 0, 0.2, 0.18, 0.18, '#2a2028'], [0.28, 0.05, 0, 0.42, 0.05, 0.22, '#3a2c38'], [-0.28, 0.05, 0, 0.42, 0.05, 0.22, '#3a2c38']], (n, t) => { n.position.set(((t * 1.8 + f) % 26) - 13, y + Math.sin(t * 3 + f) * 0.25, -5); n.scale.y = 1 + Math.sin(t * 16) * 1.4; });   // nietoperze
    return { niebo: '#1c1612', mgla: [15, 34], hemi: 1.7, hemiNiebo: '#ffe8cc', hemiZiemia: '#5a4434', slonce: '#ffcf90', sila: 1.7 };
  },
  lodowa(S) {
    S.ziemia('#b4dcf2', { sila: 0.07, fn: (x, z, r) => r > 0.86 ? '#e4f6ff' : undefined }); S.podstawki('#f0faff', '#88c0e4');
    S.rozrzuc(26, 4, (x, z, r) => S.D.add(x, 0.006, z, 0.5 + r * 0.8, 0.012, 0.04, '#f8feff'));
    for (let x = -12; x <= 12; x++) for (let j = 0; j < 6; j++) { const r = szum(x, j + 4), kt = Math.abs(x) / 12, z = -7.2 + kt * kt * 3.5 + (r - 0.5) * 0.9; S.B.kula(x + (r - 0.5) * 0.3, 0.35 + j * 0.8, z, 0.78, 0.76, 0.8, odcien(['#6caad8', '#84bce6', '#5c98cc'][(j + Math.abs(x)) % 3], r, 0.1), { gora: '#c8ecff', guzy: 0.12, f: r * 9, detal: 1 }); }
    for (let i = 0; i < 30; i++) { const x = -9 + i * 0.62, r = szum(i, 5), h = 0.6 + r * 1.3, z = -4.6 - szum(5, i) * 1.8; S.G.walec(x, 3.35 - h, z, h, 0.01, 0.17, '#f4fdff', { gora: '#b8e4fa', boki: 8, denko: false }); }   // sople
    for (const [x, z, h] of [[-6.6, -5, 1.6], [-7.6, -2.6, 2], [6.7, -4.8, 1.8], [7.6, -2, 2.1], [0.3, -5.9, 1.1], [-7.8, 1.4, 1.3], [7.9, 1.6, 1.2]]) { S.G.add(x, h / 2, z, 0.55, h, 0.55, '#a0e0ff'); S.G.add(x + 0.45, h * 0.32, z + 0.1, 0.4, h * 0.64, 0.4, '#c0ecff'); S.G.add(x - 0.4, h * 0.24, z + 0.15, 0.32, h * 0.48, 0.32, '#90d0ff'); S.L.add(x, h * 0.4, z, 0.16, h * 0.6, 0.16, '#d0f6ff'); }   // lodowe kryształy
    for (const [x, z] of [[-4, -5.6], [3.8, -5.6]]) { S.B.add(x, 0.1, z, 2.2, 0.36, 1, '#f4faff'); S.B.add(x + 0.3, 0.34, z, 1.2, 0.2, 0.7, '#ffffff'); }
    S.drobinki(26, ['#ffffff', '#c8f0ff'], { vy: -0.25, vx: 0.1, r: 0.05 });
    return { niebo: '#3a5c84', mgla: [15, 34], hemi: 1.9, hemiNiebo: '#e4f4ff', hemiZiemia: '#5080b0', slonce: '#e0f0ff', sila: 1.7 };
  },
  snieg(S, m) {
    S.ziemia('#eaf1f7', { sila: 0.05 }); S.podstawki('#ffffff', '#b8d0e4');
    S.rozrzuc(16, 4, (x, z, r) => { S.B.add(x, 0.05, z, 0.7 + r, 0.16, 0.5 + r * 0.5, '#f8fcff'); });
    for (let x = -12; x <= 12; x += 1.5) { const r = szum(x, 3); if (Math.abs(x) > 1) S.swierk(x + r * 0.4, -6.6 - r * 1.2, 0.95 + r * 0.35); }
    for (const [x, z, s] of [[-7, -3.4, 1.2], [7.3, -3.4, 1.3], [8.2, -0.4, 1.1]]) S.swierk(x, z, s);
    const [bx, bz] = [0.2, -4.6]; for (const [y, r] of [[0.38, 0.5], [0.98, 0.36], [1.44, 0.26]]) S.B.kula(bx, y, bz, r, r * 0.92, r, '#e8f0f8', { gora: '#ffffff', cien: 0.15 }); S.B.walec(bx, 1.62, bz, 0.05, 0.3, 0.3, '#303038', { boki: 18 }); S.B.walec(bx, 1.66, bz, 0.3, 0.19, 0.2, '#303038', { boki: 18 }); S.D.kula(bx, 1.42, bz + 0.33, 0.04, 0.04, 0.15, '#f08030');
    for (const a of [-0.1, 0.1]) S.D.kula(bx + a, 1.52, bz + 0.235, 0.032, 0.036, 0.02, '#202020', { detal: 1 }); S.D.kula(bx, 1.21, bz, 0.29, 0.07, 0.28, '#d83838'); for (const s of [-1, 1]) S.D.add(bx + s * 0.55, 1.05, bz, 0.55, 0.06, 0.06, '#6a4228');   // bałwan
    for (let i = 0; i < 7; i++) S.gora(-15 + i * 5, -17 - (i % 2) * 2, -4, 4.6 + szum(i, 8), 6, i % 2 ? '#8aa0bc' : '#9ab0c8', '#ffffff', 8);
    S.drobinki(70, ['#ffffff', '#f0f8ff'], { vy: -0.8, vx: 0.35, r: 0.06 });
    return { niebo: niebo(m, '#d8e8f4'), mgla: [18, 38], hemiZiemia: '#a0b8d0', hemi: 1.8 };
  },
  wulkan(S, m) {
    const szczelina = (x, z) => z > -4 && szum(x * 2, z * 3) > 0.94 && !(Math.abs(x - 2.4) < 3 && Math.abs(z + 2.2) < 2) && !(Math.abs(x + 2.4) < 3 && Math.abs(z - 0.7) < 2);
    S.ziemia('#7c7068', { z0: -4, sila: 0.12 }); S.podstawki('#a89888', '#584c44');
    S.rozrzuc(46, 3, (x, z, r) => { if (r > 0.55) { S.L.add(x, 0.012, z, 0.5 + r * 0.7, 0.024, 0.07, '#ff7a20'); S.L.add(x + 0.3, 0.012, z + 0.18, 0.07, 0.024, 0.4, '#ff9a30'); } else S.D.add(x, 0.07, z, 0.16 + r * 0.2, 0.14, 0.16 + r * 0.2, odcien('#4a403a', r, 0.2)); }, { z0: -3.8 });
    S.tafla({ x: 14, z0: -8.6, z1: -4.8, krok: 0.6, y: -0.2, fala: 0.06, material: MAT.swiecacy, kolory: ['#b02808', '#e04a10', '#f87820', '#ffb030', '#fff090'], fn: (x, z, t) => Math.sin(x * 0.9 + t * 0.7 + Math.sin(z * 1.4 + t * 0.4)) * 0.7 + Math.sin(z * 2.1 - t * 0.9 + x * 0.3) * 0.3 });   // rzeka lawy
    for (let x = -12; x <= 12; x++) { const r = szum(x, 6); S.B.add(x, -0.35 + r * 0.12, -4.5, 1, 0.9, 0.5, odcien('#3e3430', r, 0.12)); S.B.add(x, -0.3, -9.2, 1, 1 + r * 0.7, 0.8, odcien('#463a34', r, 0.12)); }
    for (const [x, z, s] of [[-7, -2.6, 1.3], [7.2, -3, 1.4], [8, 0.6, 1], [-4.2, -7, 0.9], [3.2, -6.6, 1]]) S.glaz(x, z, s, '#564a44', z < -5 ? -0.35 : 0);
    S.gora(2, -17, -4, 4.9, 11, '#5e4c48', null, 9); S.gora(-9, -18, -4, 3.9, 8, '#6a5650', null, 7); S.gora(12, -18, -4, 3.9, 8, '#6a5650', null, 7);   // wulkan i sąsiednie góry
    for (let i = 0; i < 9; i++) S.L.add(2.1 + Math.sin(i * 1.4) * 0.25, 0.8 - i * 0.52, -14.9 + i * 0.12 - (8 - i) * 0.24, 0.5 + i * 0.05, 0.56, 0.3, i % 2 ? '#ff8a28' : '#f05a14'); S.L.add(2, 0.98, -17, 1.1, 0.2, 1, '#ffd040');
    S.chmura(0.6, 0.95, -19, 1.1, '#6a5a58'); S.chmura(4.4, 0.7, -20, 1.6, '#7a6864'); S.chmura(-6, 0.7, -21, 1.3, '#8a7670');
    S.drobinki(40, ['#ff9a30', '#ffd060', '#ff5a20'], { vy: 0.7, vx: 0.25, r: 0.06 });   // iskry
    return { niebo: niebo(m, '#c8a090'), mgla: [18, 42], hemiZiemia: '#c05828', slonce: '#ffd8b0', hemi: 1.8 };
  },
  kuznia(S, m) {
    sala(S, { sciana: '#6a5048', podloga: '#6a584c' }); S.podstawki('#a08a78', '#4a3c34');
    S.B.add(0, 1, -5.7, 3, 2, 1.2, '#4a3c38'); S.B.add(0, 2.4, -5.8, 1.6, 1.2, 1, '#54443e'); S.L.add(0, 0.75, -5.08, 1.5, 0.95, 0.06, '#ff8a28'); S.L.add(0, 0.6, -5.04, 0.9, 0.55, 0.06, '#ffd860'); for (const a of [-0.5, 0, 0.5]) S.D.add(a, 0.75, -4.98, 0.07, 1, 0.05, '#282020');   // piec
    for (const s of [-1, 1]) S.L.add(s * 7.4, 0.02, -1, 1.2, 0.05, 12, '#f87820');   // rowki z lawą
    S.B.add(-5, 0.28, -4.4, 0.5, 0.56, 0.5, '#6a4a2a'); S.B.add(-5, 0.68, -4.4, 1.2, 0.26, 0.5, '#50545c'); S.B.add(-4.3, 0.72, -4.4, 0.4, 0.14, 0.3, '#50545c');   // kowadło
    for (let i = 0; i < 5; i++) { S.D.add(3.2 + i * 0.6, 1.5, -6.35, 0.08, 1.1, 0.06, '#8a5a30'); S.D.add(3.2 + i * 0.6, 2.05, -6.32, 0.36, 0.22, 0.1, i % 2 ? '#a8b0b8' : '#788088'); }   // młoty na ścianie
    S.drobinki(34, ['#ff9a30', '#ffd060'], { vy: 0.8, vx: 0.1, r: 0.05 });
    return { ...WEWNATRZ, niebo: '#1e1210', hemiNiebo: '#ffd8b8', hemiZiemia: '#8a5038', slonce: '#ffd0a0', sila: 2 };
  },
  miasto(S, m) {
    const fabryka = m && m.id === 'fabryczna';
    S.ziemia('#b4b4ac', { sila: 0.05, fn: (x, z, r) => z <= -5 ? odcien('#5c6068', r, 0.05) : undefined }); S.podstawki('#d8d8d0', '#8a8a84');
    for (let z = -4; z <= 6; z++) S.D.add(0, 0.004, z + 0.5, 27, 0.01, 0.04, '#90908a'); for (let x = -12; x <= 12; x += 2) S.D.add(x, 0.005, 0.5, 0.04, 0.01, 10, '#90908a');
    S.B.add(0, 0.06, -4.5, 27, 0.16, 0.22, '#d0d0c8'); for (let x = -12; x <= 12; x += 2) S.D.add(x, 0.012, -6.5, 1.1, 0.02, 0.14, '#f4f4f0');   // krawężnik i pasy
    const okna = (x, z, w, y0, h, k, szyba) => { S.B.add(x, y0 + h / 2, z, w, h, 1.6, k); S.D.add(x, y0 + h + 0.06, z, w + 0.14, 0.14, 1.74, odcien(k, 0, 0.2)); for (let a = -w / 2 + 0.45; a < w / 2 - 0.2; a += 0.62) for (let b = y0 + 0.5; b < y0 + h - 0.2; b += 0.62) (szum(a + x, b) > 0.7 ? S.L : S.D).add(x + a, b, z + 0.82, 0.38, 0.4, 0.04, szum(a + x, b) > 0.7 ? '#ffe890' : szyba); };
    const K = fabryka ? ['#a07060', '#8a8c90', '#94685a', '#9a9ca0'] : ['#d8b090', '#90a8c0', '#e0d4b8', '#b888a0', '#a0b8a0', '#c89878'];
    for (let i = 0; i < 9; i++) { const r = szum(i, 31); okna(-11.6 + i * 2.9, -9, 2.6, -0.6, (fabryka ? 1.4 : 1.7) + Math.round(r * 2) * 0.45, K[i % K.length], fabryka ? '#d0c080' : '#6090b8'); }
    for (let i = 0; i < 8; i++) { const r = szum(i, 17); S.D.add(-14 + i * 4, -1.6, -17, 2.6, 4.4 + r * 1.2, 2, odcien('#8898ac', r, 0.1)); }
    if (fabryka) for (const [x, f] of [[-5, 0], [2.6, 3], [8, 5]]) { S.B.add(x, 0.6, -11, 0.7, 2.4, 0.7, '#8a5040'); S.D.add(x, 1.3, -11, 0.76, 0.2, 0.76, '#e8e0d8'); S.ruchome([[0, 0, 0, 0.8, 0.5, 0.6, '#c0c0c4'], [0.6, 0.35, 0, 1, 0.5, 0.6, '#ccccd0'], [1.4, 0.7, 0, 1.2, 0.5, 0.6, '#d8d8dc']], (d, t) => { const q = (t * 0.4 + f) % 1; d.position.set(x + q * 0.5, 1.75 + q * 0.3, -11); d.scale.setScalar(0.8 + q * 0.3); }, MAT.swiecacy); }
    S.latarnia(-6.4, -4.1); S.latarnia(6.6, -4.1); S.latarnia(0.2, -4.1);
    S.B.add(7.3, 0.35, -2.4, 1.6, 0.1, 0.5, '#a87040'); S.B.add(7.3, 0.7, -2.62, 1.6, 0.4, 0.08, '#a87040'); for (const a of [-0.6, 0.6]) S.B.add(7.3 + a, 0.16, -2.4, 0.1, 0.32, 0.4, '#404850');   // ławka
    for (const [x, z] of fabryka ? [[-7, -2.4], [-7.6, -0.6], [7.6, 1]] : [[-7, -2.4]]) { S.B.add(x, 0.04, z, 0.5, 0.08, 0.5, '#e06020'); S.B.add(x, 0.3, z, 0.3, 0.46, 0.3, '#f07028'); S.D.add(x, 0.34, z, 0.32, 0.12, 0.32, '#ffffff'); }
    const auto = (k, z, v, f) => S.ruchome([[0, 0.35, 0, 1.9, 0.4, 0.85, k], [-0.1, 0.72, 0, 1.05, 0.38, 0.75, '#c8e4f4'], [-0.1, 0.94, 0, 1.05, 0.08, 0.77, k], [0.96, 0.36, 0.25, 0.06, 0.14, 0.16, '#fff8b0'], [-0.6, 0.16, 0, 0.36, 0.32, 0.9, '#202428'], [0.6, 0.16, 0, 0.36, 0.32, 0.9, '#202428']], (a, t) => { a.position.set((((t * v + f) % 44) + 44) % 44 - 22, 0, z); a.rotation.y = v < 0 ? Math.PI : 0; });
    auto('#e04040', -5.7, 2.6, 18); auto(fabryka ? '#e0c040' : '#4080d0', -7.4, -2.2, 30);
    return { niebo: niebo(m, '#b8d8f0'), mgla: fabryka ? [16, 34] : [20, 42], hemiZiemia: '#8a8a90' };
  },
  laboratorium(S, m) {
    sala(S, { sciana: '#8e9aa8', podloga: '#bcc6d0', kratka: true }); S.podstawki('#e4ecf4', '#6c7884');
    for (const [x, k] of [[-6.2, '#80f0a0'], [-4.3, '#c090ff'], [-2.4, '#70d8ff'], [2.4, '#ffb060'], [4.3, '#80f0a0'], [6.2, '#c090ff']]) {   // kapsuły z bąbelkami
      S.B.add(x, 0.18, -5.6, 1.2, 0.36, 1.2, '#5c6874'); S.G.add(x, 1.25, -5.6, 0.92, 1.8, 0.92, k); S.B.add(x, 2.26, -5.6, 1.2, 0.24, 1.2, '#5c6874'); S.L.add(x, 0.38, -5, 0.6, 0.06, 0.06, k);
      S.ruchome([[-0.2, 0, 0.1, 0.12, 0.12, 0.12, '#ffffff'], [0.18, 0.5, 0, 0.1, 0.1, 0.1, '#ffffff'], [0, 1, 0.12, 0.14, 0.14, 0.14, '#ffffff']], (b, t) => { b.position.set(x, 0.5 + (t * 0.35 + Math.abs(x)) % 0.6, -5.5); }, MAT.swiecacy);
    }
    S.B.add(0, 1.55, -6.35, 2.9, 1.5, 0.16, '#28303a'); S.L.add(0, 1.55, -6.25, 2.6, 1.2, 0.04, '#2a1a40'); for (const a of [-0.36, 0.36]) S.L.add(a, 1.55, -6.21, 0.16, 0.8, 0.04, '#c080ff'); for (let i = 0; i < 4; i++) S.L.add(-0.24 + i * 0.16, 1.82 - i * 0.18, -6.21, 0.18, 0.2, 0.04, '#c080ff');   // ekran z literą N
    S.B.add(0, 0.45, -5.6, 2.2, 0.9, 0.7, '#6c7884'); for (let i = 0; i < 8; i++) S.L.add(-0.85 + i * 0.24, 0.92, -5.45, 0.12, 0.05, 0.12, ['#ff5060', '#50e080', '#ffd040'][i % 3]);
    for (const s of [-1, 1]) { S.B.add(s * 8, 1.4, -3, 0.35, 0.35, 9, '#a8783c'); S.B.add(s * 8, 2, -3, 0.25, 0.25, 9, '#5890b8'); }
    return { ...WEWNATRZ, niebo: '#141a22', hemiNiebo: '#eef4ff', hemiZiemia: '#6878a0', slonce: '#f0f6ff' };
  },
  palac(S, m) {
    const sciana = m ? m.sciany : '#e8e0f0', podloga = m ? m.podloga : '#d8c8a0';
    sala(S, { sciana, podloga, kratka: true }); S.podstawki('#f8e8a0', '#c89828');
    for (let z = -5; z <= 6; z++) S.D.add(0, 0.012, z, 2, 0.02, 1, z % 2 ? '#b82838' : '#c43444'); for (const s of [-1, 1]) S.D.add(s * 1.06, 0.014, 0.5, 0.12, 0.024, 12, '#f0c840');   // czerwony dywan
    for (const x of [-7.4, -4.9, 4.9, 7.4]) { S.B.add(x, 0.15, -5.4, 0.9, 0.3, 0.9, '#d0a830'); S.B.add(x, 1.6, -5.4, 0.6, 2.8, 0.6, '#f4f0e8'); S.B.add(x, 2.9, -5.4, 0.9, 0.3, 0.9, '#d0a830'); }
    for (const [x, k] of [[-6.15, '#3060c0'], [-3.5, '#c03048'], [3.5, '#c03048'], [6.15, '#3060c0']]) { S.D.add(x, 1.6, -6.36, 1, 1.7, 0.06, k); S.D.add(x, 0.72, -6.36, 0.5, 0.2, 0.06, k); S.D.add(x, 1.75, -6.3, 0.4, 0.4, 0.05, '#f8d850'); }   // sztandary
    S.B.add(0, 0.16, -5.6, 2.9, 0.32, 1.3, '#c89828'); S.B.add(0, 0.62, -5.7, 1.1, 0.6, 0.8, '#a02838'); S.B.add(0, 1.35, -6, 1.2, 1.4, 0.2, '#d0a830'); S.D.add(0, 1.3, -5.88, 0.8, 1, 0.06, '#b83044'); for (const a of [-0.4, 0, 0.4]) S.D.add(a, 2.14, -6, 0.2, 0.26, 0.2, '#f8d850');   // tron
    S.pochodnia(-2.2, 1.5, -6.1); S.pochodnia(2.2, 1.5, -6.1);
    S.drobinki(20, ['#fff0a0', '#ffffff'], { vy: 0.12, vx: 0.05, r: 0.045 });
    return { ...WEWNATRZ, niebo: '#1c1626' };
  },
  // Zwykłe wnętrze: ściany, podłoga i meble są takie jak na mapie, na której stoi gracz
  wnetrze(S, m) {
    sala(S, { sciana: m && m.sciany || '#e8d8b8', podloga: m && m.podloga || '#c89868', deski: true, okna: true }); S.podstawki('#e85858', '#b83838');
    const { B, D } = S, w = [...new Set((m ? m.kafle : ['rPt']).join(''))].filter(k => MEBLE[k]);
    [-7, -4.9, -2.9, 2.9, 4.9, 7].forEach((x, i) => { if (w.length) MEBLE[w[i % w.length]](B, D, x, -5.7, i); });
    return WEWNATRZ;
  },
  upiorne(S) {
    S.ziemia('#54526a', { sila: 0.1 }); S.podstawki('#8880b0', '#3c3850');
    S.rozrzuc(50, 6, (x, z, r) => S.trawka(x, z, r, r > 0.5 ? '#4a3a68' : '#382c54'));
    S.rozrzuc(16, 12, (x, z, r) => { S.D.walec(x, 0, z, 0.26, 0.05, 0.035, '#c8c0d8', { boki: 8 }); S.L.kula(x, 0.27, z, 0.14, 0.09, 0.14, r > 0.5 ? '#40b098' : '#70c850', { gora: r > 0.5 ? '#90f8d8' : '#c8ffa0' }); });
    const upior = (x, z, s) => { const r = szum(x, z), q = r > 0.5 ? 1 : -1; S.B.add(x, 0.8 * s, z, 0.4 * s, 1.6 * s, 0.4 * s, odcien('#3a3044', r, 0.1)); S.B.add(x + q * 0.1, 1.9 * s, z, 0.26 * s, 0.8 * s, 0.26 * s, '#443850'); S.B.add(x + q * 0.42 * s, 1.5 * s, z, 0.7 * s, 0.16 * s, 0.16 * s, '#443850'); S.B.add(x + q * 0.74 * s, 1.8 * s, z, 0.14 * s, 0.6 * s, 0.14 * s, '#443850'); S.B.add(x - q * 0.36 * s, 1.95 * s, z, 0.6 * s, 0.14 * s, 0.14 * s, '#4a3e58'); if (r > 0.35) for (const a of [-0.1, 0.1]) S.L.add(x + a * s, 1.05 * s, z + 0.21 * s, 0.1 * s, 0.13 * s, 0.03, '#d060ff'); };
    for (let x = -11; x <= 11; x += 1.7) if (Math.abs(x - 1.8) > 1) upior(x, -6.4 - szum(x, 4) * 1.2, 0.95 + szum(4, x) * 0.3);
    for (const [x, z] of [[-7, -3.2], [7.2, -3.4], [8, 0.4]]) upior(x, z, 1.1);
    for (const [x, z, w] of [[0.2, -4.7, 0.9], [-5.6, -4.6, 1.1], [5.8, -4.8, 1]]) { for (let i = -2; i <= 2; i++) S.B.kula(x + i * 0.16 * w, 0.3 * w, z, 0.22 * w, (0.34 - Math.abs(i) * 0.025) * w, (0.4 - Math.abs(i) * 0.05) * w, i % 2 ? '#e07a20' : '#ec8626', { gora: '#ffa848' }); S.B.walec(x, 0.58 * w, z, 0.2 * w, 0.06 * w, 0.045 * w, '#5a8a3a', { boki: 8 }); for (const q of [-0.17, 0.17]) S.L.add(x + q * w, 0.4 * w, z + 0.39 * w, 0.13 * w, 0.13 * w, 0.03, '#fff070'); S.L.add(x, 0.18 * w, z + 0.39 * w, 0.4 * w, 0.09 * w, 0.03, '#fff070'); }   // świecące dynie
    S.ruchome([[3.6, -0.3, -20, 2.2, 2.2, 0.3, '#f8f0cc', 1]], () => {}, MAT.niebo);   // księżyc
    S.chmura(-4, -0.4, -19, 1.4, '#4a4068'); S.chmura(9, -0.2, -19, 1.4, '#4a4068');
    S.drobinki(26, ['#a0f0e0', '#d080ff'], { vy: 0.15, vx: 0.15, r: 0.08, bujanie: 0.9 });   // błędne ogniki
    return { niebo: '#2c2444', mgla: [15, 34], hemi: 1.9, hemiNiebo: '#a898f0', hemiZiemia: '#5a4a88', slonce: '#a0b0f8', sila: 2 };
  }
};
const WEWNATRZ = { niebo: '#1a1410', mgla: [22, 46], hemi: 2.0, hemiZiemia: '#8a7060', slonce: '#fff0d8', sila: 2 };

// Sala pod dachem: podłoga, tylna ściana z listwą i boczne ściany
function sala(S, { sciana, podloga, kratka, deski, okna }) {
  S.ziemia(podloga, { z0: -6, ostre: true, fn: (x, z, r) => kratka ? odcien(podloga, (x + z) % 2 ? 0.15 : 0.85, 0.12) : deski ? odcien(podloga, 0.3 + szum(1, z) * 0.5, 0.12) : odcien(podloga, r, 0.1) });
  if (deski) for (let z = -6; z <= 6; z++) S.D.add(0, 0.003, z + 0.5, 27, 0.008, 0.03, odcien(podloga, 0, 0.3));
  for (let x = -12; x <= 12; x++) for (let j = 0; j < 4; j++) S.B.add(x, 0.5 + j, -7, 1, 1, 1, odcien(sciana, szum(x, j), 0.05), { r: 0.012 });
  S.D.add(0, 0.14, -6.46, 25, 0.28, 0.08, odcien(sciana, 0, 0.35)); S.D.add(0, 2.55, -6.46, 25, 0.12, 0.08, odcien(sciana, 0, 0.25));
  for (const s of [-1, 1]) S.B.add(s * 9.6, 1.5, -1, 1, 4, 13, odcien(sciana, 0.2, 0.1));
  if (okna) for (const x of [-3.9, 0, 3.9]) { S.D.add(x, 1.65, -6.47, 1.5, 1.3, 0.06, '#f8f4e8'); S.L.add(x, 1.65, -6.43, 1.26, 1.06, 0.04, '#a8dcf8'); S.D.add(x, 1.65, -6.4, 0.08, 1.1, 0.04, '#f8f4e8'); S.D.add(x, 1.65, -6.4, 1.3, 0.08, 0.04, '#f8f4e8'); S.L.add(x - 0.2, 1.35, -6.41, 0.7, 0.2, 0.03, '#e8f8ff'); }
}
// Meble pod ścianą – litery takie same jak kafle wnętrz w src/dane/mapy.js
const MEBLE = {
  r: (B, D, x, z, n) => { B.add(x, 1, z, 1.4, 2, 0.5, '#8a5a30'); for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) D.add(x - 0.5 + j * 0.25, 0.34 + i * 0.46, z + 0.24, 0.17, 0.34, 0.1, ['#d04040', '#4060c0', '#40a060', '#e0b040'][(i + j + n) % 4]); },
  s: (B, D, x, z) => { B.add(x, 1.1, z, 1.3, 2.2, 0.8, '#9a6a3a'); D.add(x, 1.1, z + 0.41, 0.04, 2, 0.02, '#5a3a18'); for (const a of [-0.12, 0.12]) D.add(x + a, 1.1, z + 0.43, 0.08, 0.12, 0.04, '#f8d040'); },
  P: (B, D, x, z) => { B.walec(x, 0, z, 0.5, 0.24, 0.34, '#c06030', { boki: 16, gora: '#d87848' }); for (const [a, b, q] of [[0, 0.95, 0.46], [-0.3, 0.8, 0.3], [0.3, 0.85, 0.32], [0.05, 1.4, 0.32]]) B.kula(x + a, b, z, q, q, q * 0.9, '#2f8a3a', { gora: '#7ccc54', guzy: 0.08, f: a * 9 }); D.add(x + 0.3, 1.2, z + 0.42, 0.16, 0.16, 0.1, '#f880b0'); D.add(x - 0.25, 0.9, z + 0.46, 0.16, 0.16, 0.1, '#f8e040'); },
  t: (B, D, x, z) => { B.add(x, 0.75, z, 1.7, 0.12, 0.9, '#a0703a'); for (const a of [-0.7, 0.7]) B.add(x + a, 0.36, z, 0.12, 0.72, 0.7, '#7a4a20'); D.add(x - 0.3, 0.92, z, 0.3, 0.22, 0.3, '#f0f0f8'); D.add(x + 0.35, 0.86, z, 0.5, 0.1, 0.34, '#d05050'); },
  l: (B, D, x, z) => { B.add(x, 0.3, z, 1.8, 0.6, 1, '#7a4a2a'); B.add(x + 0.2, 0.64, z, 1.4, 0.14, 0.9, '#5080d0'); B.add(x - 0.65, 0.68, z, 0.4, 0.2, 0.8, '#ffffff'); },
  q: (B, D, x, z) => { B.add(x, 0.55, z, 1.6, 1.1, 0.8, '#e8e8e8'); for (const a of [-0.4, 0.4]) D.add(x + a, 1.13, z, 0.44, 0.06, 0.44, '#303030'); D.add(x + 0.4, 1.3, z, 0.44, 0.3, 0.44, '#909098'); D.add(x, 0.5, z + 0.41, 0.9, 0.5, 0.03, '#404850'); },
  k: (B, D, x, z) => { B.add(x, 0.5, z, 1.8, 1, 0.7, '#c88850'); B.add(x, 1.04, z, 1.9, 0.1, 0.8, '#f0e0c0'); D.add(x + 0.4, 1.25, z, 0.4, 0.32, 0.34, '#d04848'); },
  h: (B, D, x, z) => { B.add(x, 0.6, z, 1.3, 1.2, 0.7, '#f4f4f4'); D.add(x, 1.26, z, 1, 0.12, 0.5, '#e03040'); for (let j = 0; j < 3; j++) D.add(x - 0.3 + j * 0.3, 1.4, z, 0.2, 0.2, 0.2, j % 2 ? '#e03030' : '#ffffff'); },
  w: (B, D, x, z) => { B.add(x, 0.5, z, 1.7, 1, 0.8, '#9a7048'); B.add(x, 1.03, z, 1.8, 0.08, 0.9, '#6a4a30'); D.add(x - 0.4, 1.14, z, 0.5, 0.12, 0.16, '#c0c0c0'); D.add(x + 0.4, 1.16, z, 0.16, 0.16, 0.4, '#e03030'); },
  R: (B, D, x, z) => { B.kula(x, 0.55, z, 0.8, 0.9, 0.55, '#8a8078', { gora: '#b8aea0', guzy: 0.14, f: x }); }
};

// ---------------------------------------------------------------- składanie areny
export function zbudujArene(rodzaj, { mapa = null, dwa = false } = {}) {
  const m = mapa && MAPY[mapa] || null, S = scenograf(dwa), nastroj = (TLA[rodzaj] || TLA.laka)(S, m), grupa = new THREE.Group();
  if (S.plomienie) for (const [x, y, z, s] of S.plomienie) S.ruchome([[0, 0, 0, 0.3 * s, 0.34 * s, 0.3 * s, '#ff7a20', 1], [0, 0.16 * s, 0.02, 0.2 * s, 0.34 * s, 0.24 * s, '#ffb030', 1], [0, 0.12 * s, 0.06, 0.12 * s, 0.24 * s, 0.24 * s, '#fff090', 1]], (p, t) => { p.position.set(x, y, z); p.scale.set(1, 1 + Math.sin(t * 9 + x * 3) * 0.18, 1); p.rotation.z = Math.sin(t * 5 + x) * 0.08; }, MAT.swiecacy);
  const dodaj = (p, opcje) => { if (!p.ile) return null; const s = p.build(opcje); if (opcje.material === MAT.swiecacy) s.receiveShadow = false; grupa.add(s); return s; };
  dodaj(S.B, { cien: true, material: MAT.zwykly }); dodaj(S.D, { cien: false, material: MAT.zwykly }); dodaj(S.L, { cien: false, material: MAT.swiecacy }); dodaj(S.G, { cien: false, material: MAT.szklo }); dodaj(S.T, { cien: false, material: MAT.trawa });
  const chmury = dodaj(S.chmury, { cien: false, material: MAT.swiecacy });
  if (chmury) S.ruch.push(t => { chmury.position.x = Math.sin(t * 0.05) * 2.5; });
  if (S.dodatki.length) grupa.add(...S.dodatki);
  for (const k in MAT) MAT[k].needsUpdate = true; drobinkaMat.needsUpdate = true;   // np. jakość (cienie) mogła się zmienić, gdy arena była schowana
  const klatka = (t, dt) => { for (const f of S.ruch) f(t, dt); };
  klatka(0, 0);
  return {
    rodzaj: TLA[rodzaj] ? rodzaj : 'laka', grupa, klatka,
    nastroj: { niebo: '#bfe6f8', mgla: [18, 40], hemi: 2, hemiNiebo: '#ffffff', hemiZiemia: '#6a8a58', slonce: '#fff4dd', sila: 2.2, kolysanie: 0, ...nastroj },
    // mniej drobinek (śniegu, iskier) przy niższej jakości grafiki
    gestosc(q) { for (const d of S.dodatki) if (d.userData.drobinki) d.count = Math.ceil(d.userData.drobinki * q); },
    // zwalniamy własne kształty; materiały i kształt drobinki są wspólne
    zwolnij() { grupa.traverse(o => { if (o.isInstancedMesh) o.dispose(); else if (o.isMesh) o.geometry.dispose(); }); }
  };
}
export const TLA_AREN = Object.keys(TLA);
