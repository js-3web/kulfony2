// =====================================================================
// RUCHY POPISOWE – wielkie widowisko dla NAJMOCNIEJSZEGO ruchu każdego typu
// (RZEKA LAWY = ocean ognia, WIELKA FALA, SMOCZY ODDECH…) oraz „silnik”
// rysowania klocków, z którego korzystają też zwykłe ataki (ataki.js).
// Które ruchy są najmocniejsze, mówi czyPopisowy() w dane/kulfony.js.
//
// Jak to działa („rysuj od nowa co klatkę”):
//   zwykłe obiekty 3D trzeba tworzyć i kasować. Tutaj mamy tylko dwie
//   stałe siatki klocków: STAŁE (oświetlone: woda, skały, lód) i ŚWIECĄCE
//   (ogień, promienie). W każdej klatce animacja mówi „tu klocek, tu klocek”,
//   a my wpisujemy je do tych siatek i na końcu klatki czyścimy listę.
//   Efekt: nawet 1000 klocków to nadal 2 polecenia dla karty graficznej,
//   a po ataku nic nie zostaje w pamięci.
//
// Układ współrzędnych ataku: u = ile metrów od atakującego W STRONĘ celu,
// v = ile w bok. Dzięki temu ten sam ocean płynie w obie strony areny.
//
// Bez szybkiego migotania całego ekranu (jeden łagodny błysk na atak) –
// ze względu na dzieci wrażliwe na błyski.
// =====================================================================
import * as THREE from '../../vendor/three/three.module.js';
import { szum } from './woksele.js';
import { KOSTKA as kostka } from './ksztalty.js';
import { PI2, V, losuj, wybierz, obetnij, gladko, odcinek, luk, garb, zSkali, kol, OGNISTE, WODNE, ZIEMNE, LODOWE, SKALNE, TECZA, GLAZ } from './pomoc3d.js';
import { zwykleAtaki, ZASTEPCZY } from './ataki.js';

const MAKS_KLOCKOW = 1400;
// Tło i kolor światła w czasie ataku oraz barwy ładowania mocy
const NASTROJ = {
  'OGIEŃ': ['#481008', '#ffa060', ['#ff5a1a', '#ffb020', '#fff060']],
  'WODA': ['#1c4c80', '#a0d0ff', ['#3a90f0', '#80c8ff', '#ffffff']],
  'TRAWA': ['#fff0a8', '#fff4b0', ['#ffe860', '#c0f080', '#ffffff']],
  'LATAJĄCY': ['#7898b8', '#e0f0ff', ['#ffffff', '#d0e8ff', '#a0c8f0']],
  'ROBAL': ['#586020', '#e8f0a0', ['#a0c020', '#e0f040', '#ffe060']],
  'ZIEMNY': ['#5a4028', '#f0d0a0', ['#8a6038', '#b08850', '#e0c090']],
  'KAMIEŃ': ['#50505c', '#d8d4d0', ['#8a8a8a', '#b0a898', '#e0e0e0']],
  'LÓD': ['#6898c0', '#c8ecff', ['#c8f0ff', '#80d0f8', '#ffffff']],
  'MROK': ['#120820', '#9070d0', ['#402060', '#8040a0', '#c080ff']],
  'WRÓŻKA': ['#603880', '#ffc8f0', ['#ff80c0', '#ffd0f0', '#ffe060']],
  'SMOK': ['#1c0c40', '#c090ff', ['#8040e0', '#ff7020', '#ffd040']],
  'NORMALNY': ['#58607c', '#fff4d0', ['#ffffff', '#f8f0c0', '#ffe060']]
};

// Głowy zbudowane z klocków [x, y, z, szer, wys, głęb, kolor, świeci]; patrzą w stronę +z. „szczeka” osobno – otwiera się.
const SMOCZA = {
  glowa: [[0, 0, -0.2, 1, 0.8, 0.95, '#6030b8'], [0, 0.3, -0.3, 0.8, 0.4, 0.9, '#7840d8'], [0, -0.02, 0.65, 0.72, 0.36, 0.95, '#6a34c8'], [0, 0.2, 0.95, 0.5, 0.14, 0.3, '#8a50e8'],
    [-0.22, 0.2, 1.08, 0.12, 0.1, 0.1, '#201040'], [0.22, 0.2, 1.08, 0.12, 0.1, 0.1, '#201040'],
    [-0.42, 0.24, 0.3, 0.2, 0.18, 0.2, '#ffe040', 1], [0.42, 0.24, 0.3, 0.2, 0.18, 0.2, '#ffe040', 1], [-0.44, 0.38, 0.26, 0.26, 0.1, 0.34, '#40208c'], [0.44, 0.38, 0.26, 0.26, 0.1, 0.34, '#40208c'],
    [-0.36, 0.62, -0.55, 0.2, 0.5, 0.2, '#ffd890'], [0.36, 0.62, -0.55, 0.2, 0.5, 0.2, '#ffd890'], [-0.42, 0.92, -0.75, 0.14, 0.4, 0.14, '#fff0c0'], [0.42, 0.92, -0.75, 0.14, 0.4, 0.14, '#fff0c0'],
    [0, 0.6, -0.1, 0.14, 0.3, 0.24, '#ff7020'], [0, 0.62, -0.45, 0.14, 0.4, 0.24, '#ff7020'], [0, 0.5, -0.8, 0.14, 0.4, 0.24, '#ff7020'],
    [-0.28, -0.24, 1.0, 0.1, 0.18, 0.1, '#ffffff'], [0.28, -0.24, 1.0, 0.1, 0.18, 0.1, '#ffffff'], [-0.28, -0.24, 0.65, 0.09, 0.14, 0.09, '#ffffff'], [0.28, -0.24, 0.65, 0.09, 0.14, 0.09, '#ffffff'],
    [0, -0.35, -0.75, 0.75, 0.75, 0.6, '#5428a4'], [0, -0.9, -1.0, 0.7, 0.8, 0.6, '#4a2294'], [0, -1.6, -1.1, 0.66, 0.9, 0.56, '#401c84']],
  szczeka: [[0, -0.06, 0.5, 0.62, 0.18, 1.0, '#5a2cae'], [0, 0.05, 0.5, 0.36, 0.06, 0.8, '#ff5060'], [-0.24, 0.1, 0.9, 0.09, 0.16, 0.09, '#ffffff'], [0.24, 0.1, 0.9, 0.09, 0.16, 0.09, '#ffffff']]
};
const WILCZA = {
  glowa: [[0, 0, -0.1, 1.05, 0.85, 0.85, '#3c2866'], [0, 0.05, 0.25, 0.85, 0.6, 0.3, '#543a88'], [0, -0.12, 0.7, 0.46, 0.34, 0.8, '#4a3278'], [0, 0.02, 1.1, 0.24, 0.16, 0.14, '#080410'],
    [-0.36, 0.62, -0.15, 0.3, 0.5, 0.2, '#3c2866'], [0.36, 0.62, -0.15, 0.3, 0.5, 0.2, '#3c2866'], [-0.38, 0.94, -0.15, 0.16, 0.24, 0.16, '#3c2866'], [0.38, 0.94, -0.15, 0.16, 0.24, 0.16, '#3c2866'],
    [-0.36, 0.6, -0.04, 0.14, 0.32, 0.06, '#6a3a90'], [0.36, 0.6, -0.04, 0.14, 0.32, 0.06, '#6a3a90'],
    [-0.26, 0.16, 0.42, 0.24, 0.12, 0.06, '#ff3048', 1], [0.26, 0.16, 0.42, 0.24, 0.12, 0.06, '#ff3048', 1],
    [-0.62, -0.2, -0.1, 0.24, 0.6, 0.6, '#543a88'], [0.62, -0.2, -0.1, 0.24, 0.6, 0.6, '#543a88'],
    [-0.17, -0.34, 1.0, 0.08, 0.16, 0.08, '#ffffff'], [0.17, -0.34, 1.0, 0.08, 0.16, 0.08, '#ffffff'],
    [0, -0.8, -0.3, 0.95, 0.9, 0.7, '#302054'], [0, -1.6, -0.4, 1.1, 0.9, 0.7, '#281a48']],
  szczeka: [[0, -0.05, 0.42, 0.4, 0.14, 0.75, '#3c2866'], [0, 0.03, 0.42, 0.24, 0.05, 0.6, '#a02848'], [-0.14, 0.08, 0.7, 0.07, 0.14, 0.07, '#ffffff'], [0.14, 0.08, 0.7, 0.07, 0.14, 0.07, '#ffffff']]
};

export function stworzPopisowe(arena, T) {
  // ---------------- dwie siatki klocków ----------------
  const siatka = mat => {
    const m = new THREE.InstancedMesh(kostka, mat, MAKS_KLOCKOW);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, kol('#ffffff'));
    m.frustumCulled = false; m.count = 0; m.userData.n = 0; arena.add(m); return m;
  };
  const stale = siatka(new THREE.MeshLambertMaterial());
  const swiecace = siatka(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.82, depthWrite: false }));
  swiecace.renderOrder = 4;
  const o = new THREE.Object3D(), M = new THREE.Matrix4();
  function wpisz(m, macierz, kolor) { if (m.userData.n >= MAKS_KLOCKOW) return; m.setMatrixAt(m.userData.n, macierz); m.setColorAt(m.userData.n++, kolor); }
  function klocek(m, x, y, z, w, h, d, kolor, rx = 0, ry = 0, rz = 0) {
    o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(w, h, d); o.updateMatrix(); wpisz(m, o.matrix, kolor);
  }
  // belka (promień, smuga) z punktu P do Q
  function belka(m, P, Q, grubosc, kolor) {
    const dl = P.distanceTo(Q); if (dl < 0.01) return;
    o.position.addVectors(P, Q).multiplyScalar(0.5); o.lookAt(Q); o.scale.set(grubosc, grubosc, dl); o.updateMatrix(); wpisz(m, o.matrix, kolor);
  }
  // grupa klocków przesuwana i obracana razem (głaz, głowa smoka)
  function grupa(lista, rodzic, paleta) {
    for (const [x, y, z, w, h, d, k, swieci] of lista) {
      o.position.set(x, y, z); o.rotation.set(0, 0, 0); o.scale.set(w, h, d); o.updateMatrix();
      M.multiplyMatrices(rodzic, o.matrix); wpisz(swieci ? swiecace : stale, M, paleta ? paleta[k] : kol(k));
    }
  }
  const macierz = (p, rx, ry, rz, s) => { o.position.copy(p); o.rotation.set(rx, ry, rz, 'YXZ'); o.scale.setScalar(Math.max(0.001, s)); o.updateMatrix(); o.rotation.order = 'XYZ'; return o.matrix.clone(); };

  let proba = 0;   // numer „przedstawienia”: gdy walka się skończy, stare animacje przestają rysować
  const kam = { x: 0, y: 0, z: 0, patrz: 0 }, kamCel = { x: 0, y: 0, z: 0, patrz: 0 };
  let wBok = 0;   // w walce 2 na 2 Kulfony stoją szerzej – kamera przesuwa się w stronę skrajnego, żeby najazd go nie uciął
  const kamera = (x, y, z, patrz = 0) => Object.assign(kamCel, { x: x || wBok, y, z, patrz });

  // graj(czas, fn): fn(t, dt) co klatkę; t w sekundach. dt pozwala wypuszczać tyle samo iskier przy 30 i 144 FPS.
  function graj(czas, fn) {
    const nr = proba; let bylo = 0;
    return T.animuj(czas, k => { if (nr !== proba) return; const t = k * czas, dt = t - bylo; bylo = t; fn(t, dt); });
  }
  const ile = (naSekunde, dt) => { const n = naSekunde * dt * T.gestosc(); return Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); };
  // zdarzenie, które ma zajść raz, gdy zegar minie chwilę t0
  const raz = () => { const byly = new Set(); return (nazwa, warunek, fn) => { if (warunek && !byly.has(nazwa)) { byly.add(nazwa); fn(); } }; };

  // Powierzchnia z klocków na całej arenie: fn(u, v, s) → [wysokość, kolor] albo null; s = stały szum danego pola
  const KROK = 0.42;
  function pole(S, m, fn) {
    for (let z = -6.3; z <= 3.9; z += KROK) for (let x = -7.4; x <= 7.4; x += KROK) {
      const dx = x - S.A.x, dz = z - S.A.z, w = fn(dx * S.D.x + dz * S.D.z, dx * S.B.x + dz * S.B.z, szum(Math.round(x * 50), Math.round(z * 50)));
      if (!w || w[0] < 0.03) continue;
      let h = w[0];
      for (const p of S.swoi) h *= gladko(Math.hypot(x - p.x, z - p.z) / 1.1 - 0.35);   // własnej drużyny nie zalewamy
      if (h >= 0.03) klocek(m, x, h / 2, z, KROK, h, KROK, w[1]);
    }
  }
  // Ściana wody szeroka na 2·szer: za czołem spokojna woda, na czole stromy wał, a na górze zawinięty grzbiet z piany,
  // który pochyla się w stronę przeciwnika – dzięki temu od razu widać, dokąd fala płynie
  function fala(S, front, wal, reszta, t, szer) {
    pole(S, stale, (u, v, s) => {
      const brzeg = gladko((szer - Math.abs(v)) / 1.0) * gladko((u - 0.2) / 0.9); if (!brzeg) return null;
      const d = front - u, h = (wal * garb(d, d > 0 ? 0.42 * wal + 0.05 : 0.4) + (d > 0 ? reszta * (0.3 + 0.09 * Math.sin(u * 2 - t * 8) + 0.07 * Math.sin(v * 2.6 + t * 5)) : 0)) * brzeg * (0.92 + 0.16 * s);
      return [h, zSkali(WODNE, h / (wal + 0.4) * 0.8 + 0.08 * s)];
    });
    if (wal > 0.3) for (let v = -szer + 0.5; v < szer - 0.4; v += 0.3) {
      const b = gladko((szer - Math.abs(v)) / 1.0) * gladko((front - 0.1) / 0.9), H = wal * b, f = 0.1 * Math.sin(v * 5 + t * 12); if (H < 0.25) continue;
      for (let i = 0; i < 6; i++) { const w = i / 5, p = S.poz(front - 0.1 + w * 0.34 * wal, v, H * (1.02 + 0.1 * Math.sin(w * Math.PI) - 0.42 * w * w) + f * w), g = (0.34 - 0.1 * w) * Math.min(1, wal); klocek(stale, p.x, p.y, p.z, g, g, g, WODNE[i < 2 ? 5 : 6], 0, v * 7, w); }
    }
  }
  const glowa = (wzor, p, kat, rozmiar, otwarcie, pochyl = 0) => {
    const R = macierz(p, pochyl, kat, 0, rozmiar); grupa(wzor.glowa, R);
    const Z = new THREE.Matrix4().makeRotationX(otwarcie); Z.setPosition(0, wzor === SMOCZA ? -0.26 : -0.32, 0.15);
    grupa(wzor.szczeka, new THREE.Matrix4().multiplyMatrices(R, Z));
  };
  const gwiazda = (p, r, kolor, obrot) => { klocek(swiecace, p.x, p.y, p.z, r, r * 0.34, r * 0.34, kolor, 0, 0, obrot); klocek(swiecace, p.x, p.y, p.z, r * 0.34, r, r * 0.34, kolor, 0, 0, obrot); klocek(swiecace, p.x, p.y, p.z, r * 0.5, r * 0.5, r * 0.4, kol('#ffffff'), 0, 0, obrot + 0.78); };
  // Skok i pchnięcie trafionego Kulfona (wraca na miejsce, gdy q dojdzie do 1)
  const podrzuc = (S, q, wys, obroty = 0, pchniecie = 0) => {
    if (!S.cel) return; const f = Math.sin(obetnij(q) * Math.PI);
    S.cel.position.set(S.cel0.x + S.D.x * pchniecie * f, S.cel0.y + wys * f, S.cel0.z + S.D.z * pchniecie * f); S.cel.rotation.y = S.celKat + gladko(q) * obroty * PI2;
  };

  // ---------------- widowiska ----------------
  const WIELKIE = {
    // RZEKA LAWY: ocean ognia płynie przez arenę, pod celem wybucha słup płomieni
    async lawa(S) {
      const r = raz(); kamera(0, 0.7, 1.2, 0.3);
      const jezyki = t => { for (const [u, v, h, s] of S.jezyki) { const p = S.poz(u, v, 0), w = h * (0.5 + 0.6 * Math.abs(Math.sin(t * 9 + s * 60))) + 0.15; klocek(swiecace, p.x, h + w * 0.3, p.z, 0.24, w * 0.6, 0.24, OGNISTE[4]); klocek(swiecace, p.x, h + w * 0.7, p.z, 0.12, w * 0.5, 0.12, OGNISTE[6]); } S.jezyki.length = 0; };
      S.jezyki = [];
      const morze = (front, sila, t) => pole(S, swiecace, (u, v, s) => {
        const brzeg = gladko((2.2 + Math.max(0, u) * 1.5 - Math.abs(v)) / 1.2); if (u < 0.1 || u > front || !brzeg) return null;
        const h = (0.26 + 0.13 * Math.sin(u * 2.4 - t * 9) + 0.1 * Math.sin(v * 3 + t * 6) + 0.14 * s + 1.5 * garb(front - u - 0.4, 0.8) * (1 - odcinek(front, S.L + 1.2, S.L + 3.5))) * brzeg * sila * gladko(u / 0.8);
        if (s > 0.8 && h > 0.2) S.jezyki.push([u, v, h, s]);   // co piąte pole ma strzelający w górę język ognia
        return [h, zSkali(OGNISTE, h / 2.1 + 0.3 * Math.sin(t * 7 + s * 20) * s)];
      });
      await graj(1.6, (t, dt) => {
        S.nastroj(1); const front = gladko(odcinek(t, 0, 0.95)) * (S.L + 0.6) + odcinek(t, 0.9, 1.6) * 3.4; morze(front, 1, t); jezyki(t);
        for (let i = ile(260, dt); i > 0; i--) { const u = losuj(0.5, Math.max(0.6, front)), v = losuj(-1, 1) * (1.6 + u * 1.2); T.dodaj(S.poz(u, v, losuj(0.2, 0.9)), V(losuj(-0.4, 0.4), losuj(1, 3), losuj(-0.4, 0.4)), wybierz(['#ff5a1a', '#ffb020', '#fff060', '#ffffff']), { g: -1.5, r: losuj(0.08, 0.2), zycie: losuj(0.4, 0.8) }); }
        r('wybuch', t > 0.85, () => { T.blysk(0.5); T.wstrzas(0.9); T.wybuch(S.C, ['#ff5a1a', '#ffb020', '#fff060', '#e02010'], 90, { sila: 5, g: -1, r: 0.18, zycie: 0.9 }); });
        const q = Math.sin(odcinek(t, 0.8, 1.6) * Math.PI);   // wirujący słup ognia
        if (q > 0) for (let i = 0; i < 54; i++) { const y = i / 54, a = i * 2.4 + t * 11, rr = (0.95 - y * 0.55) * q, b = (0.46 - y * 0.26) * (0.8 + 0.3 * Math.sin(t * 20 + i)); klocek(swiecace, S.C.x + Math.cos(a) * rr, y * 3.3 * q, S.C.z + Math.sin(a) * rr, b, b * 1.5, b, zSkali(OGNISTE, 0.25 + 0.75 * szum(i, 3)), 0, a, 0); }
      });
      graj(0.7, (t, dt) => { morze(S.L + 4, 1 - gladko(t / 0.7), t + 1.6); jezyki(t + 1.6); for (let i = ile(60, dt); i > 0; i--) T.dodaj(S.poz(losuj(1, S.L + 2), losuj(-3, 3), 0.3), V(0, losuj(0.8, 1.6), 0), wybierz(['#403838', '#605858', '#302828']), { g: -0.5, r: losuj(0.12, 0.24), zycie: 0.9 }); });
    },

    // WIELKA FALA: ściana wody przetacza się przez całą arenę
    async tsunami(S) {
      const r = raz(); kamera(0, 0.9, 1.6, 0.4);
      const morze = (front, wal, reszta, t) => fala(S, front, wal, reszta, t, 4.6);
      await graj(1.6, (t, dt) => {
        S.nastroj(1); const front = -0.2 + gladko(odcinek(t, 0, 1.6) * 0.92) * (S.L + 4.4), wal = 2.7 * gladko(odcinek(t, 0, 0.5)) * (1 - 0.6 * odcinek(t, 1.15, 1.6));
        morze(front, wal, 1, t);
        for (let i = ile(230, dt); i > 0; i--) T.dodaj(S.poz(front + 0.1, losuj(-4, 4), wal * losuj(0.8, 1.05)), V(S.D.x * losuj(1, 3), losuj(0.5, 2.4), S.D.z * losuj(1, 3)), wybierz(['#ffffff', '#c8ecff', '#80c8ff']), { g: 8, r: losuj(0.06, 0.15), zycie: 0.7 });
        r('chlust', front > S.L - 0.5, () => { T.blysk(0.35); T.wstrzas(0.9); T.wybuch(S.C, ['#ffffff', '#80c8ff', '#3a90f0'], 110, { sila: 6, g: 9, r: 0.15, zycie: 1.1, w_gore: 1.3 }); S.t0 = t; });
        if (S.t0) podrzuc(S, (t - S.t0) / (1.6 - S.t0), 1.0, 1, 0.5);
      });
      graj(0.8, (t, dt) => { morze(S.L + 7, 0, 1 - gladko(t / 0.8), t + 1.6); for (let i = ile(80, dt); i > 0; i--) T.dodaj(V(losuj(-5, 5), 4.2, losuj(-4, 3)), V(0, -7, 0), '#a0d8ff', { r: 0.06, zycie: 0.6, obrot: false }); });
    },

    // SŁONECZNY PROMIEŃ: nad Kulfonem rośnie małe słońce, strzela promieniem, a wokół celu zakwita łąka
    async promien(S) {
      const r = raz(), slonce = S.A.clone().setY(2.75 + 0.35 * (S.skala - 1)); kamera(0, 0.6, 1.4, 0.7);
      const kwiaty = Array.from({ length: 46 }, (_, i) => ({ a: losuj(0, PI2), r: losuj(0.7, 2.9), h: losuj(0.3, 0.75), k: kol(wybierz(['#ff80c0', '#ffe040', '#ffffff', '#ff7050', '#b080ff'])), op: losuj(0, 0.25) }));
      const laka = q => kwiaty.forEach(f => { const w = gladko(q * 1.4 - f.op) * f.h; if (w < 0.03) return; const x = S.C.x + Math.cos(f.a) * f.r, z = S.C.z + Math.sin(f.a) * f.r * 0.8; klocek(stale, x, w / 2, z, 0.09, w, 0.09, kol('#3aa040')); klocek(stale, x + 0.1, w * 0.45, z, 0.2, 0.06, 0.12, kol('#58c050')); klocek(stale, x, w + 0.05, z, 0.24, 0.12, 0.24, f.k, 0, f.a, 0); klocek(stale, x, w + 0.12, z, 0.1, 0.08, 0.1, kol('#ffb020')); });
      const kula = (R, t) => { for (let i = 0; i < 16; i++) { const a = i / 16 * PI2 + t * 1.5, d = R * (1.35 + 0.35 * (i % 2) + 0.12 * Math.sin(t * 14 + i)); klocek(swiecace, slonce.x + Math.cos(a) * d, slonce.y + Math.sin(a) * d, slonce.z, 0.5 * R, 0.13 * R, 0.13 * R, kol(i % 2 ? '#ffd030' : '#fff080'), 0, 0, a); }
        klocek(swiecace, slonce.x, slonce.y, slonce.z, 1.5 * R, 1.5 * R, 1.5 * R, kol('#ffc828'), t, t * 1.3, 0); klocek(swiecace, slonce.x, slonce.y, slonce.z, 1.25 * R, 1.25 * R, 1.25 * R, kol('#fff0a0'), -t, 0, t * 1.6); };
      await graj(1.75, (t, dt) => {
        S.nastroj(0.55); const R = 0.8 * gladko(odcinek(t, 0, 0.6)) * (1 - 0.35 * odcinek(t, 1.3, 1.75)); kula(R, t);
        if (t < 0.6) for (let i = ile(130, dt); i > 0; i--) { const a = losuj(0, PI2), b = V(Math.cos(a) * 2, Math.sin(a) * 1.4, losuj(-1, 1)); T.dodaj(slonce.clone().add(b), b.multiplyScalar(-2.6), wybierz(['#ffffff', '#ffe860', '#ffc030']), { r: 0.08, zycie: 0.36 }); }
        const q = gladko(odcinek(t, 0.62, 0.74)), p = 1 - gladko(odcinek(t, 1.45, 1.7));
        if (q > 0 && p > 0) { const K = slonce.clone().lerp(S.C, q), dr = 1 + 0.12 * Math.sin(t * 45); belka(swiecace, slonce, K, 1.0 * p * dr, kol('#ffd838')); belka(swiecace, slonce, K, 0.66 * p * dr, kol('#fff290')); belka(swiecace, slonce, K, 0.34 * p, kol('#ffffff'));
          if (q >= 1) for (let i = ile(170, dt); i > 0; i--) T.dodaj(S.C.clone(), V(losuj(-1, 1), losuj(-0.1, 1), losuj(-1, 1)).normalize().multiplyScalar(losuj(2, 5)), wybierz(['#ffffff', '#fff080', '#a0f060', '#ffd030']), { g: 1, r: losuj(0.06, 0.15), zycie: 0.5 }); }
        r('blask', t > 0.72, () => { T.blysk(0.6); T.wstrzas(0.6); T.pierscien(S.C.clone().setY(0.2), ['#fff080', '#a0f060', '#ffffff'], 44, 5, 0.12); });
        laka(odcinek(t, 0.8, 1.6));
      });
      graj(0.8, t => laka(1 - gladko(t / 0.8)));
    },

    // SMOCZY ODDECH: za Kulfonem wyrasta głowa smoka i zieje fioletowo-pomarańczowym ogniem
    async oddech(S) {
      const r = raz(), stoi = S.poz(-0.5, 0, 2.55 + 0.5 * (S.skala - 1)).add(V(0, 0, -0.9)), kat = S.kat * 0.72; kamera(0, 0.8, 1.8, 0.8);   // głowa lekko zwrócona do kamery, żeby było widać pysk
      const pysk = stoi.clone().add(V(Math.sin(kat) * 1.7, -0.4, Math.cos(kat) * 1.7));
      await graj(1.9, (t, dt) => {
        S.nastroj(1); const wzrost = gladko(odcinek(t, 0, 0.4)) * (1 - gladko(odcinek(t, 1.65, 1.9))), otw = gladko(odcinek(t, 0.35, 0.6)) * (1 - gladko(odcinek(t, 1.45, 1.6)));
        glowa(SMOCZA, stoi, kat, 1.55 * wzrost, 0.6 * otw, 0.12 - 0.3 * Math.sin(odcinek(t, 0.2, 0.6) * Math.PI));
        const q = odcinek(t, 0.55, 0.8), p = 1 - odcinek(t, 1.4, 1.6);
        if (q > 0 && p > 0) {
          const K = pysk.clone().lerp(S.C, q); belka(swiecace, pysk, K, 0.34 * p, kol('#ffb030')); belka(swiecace, pysk, K, 0.16 * p, kol('#fff8d0'));
          for (let i = 0; i < 72; i++) { const w = i / 72; if (w > q) break; const g = i % 2 * Math.PI + w * 9 - t * 16, R = (0.15 + w * 0.8) * p, c = pysk.clone().lerp(S.C, w), b = (0.24 + w * 0.36) * p;
            klocek(swiecace, c.x + S.B.x * Math.cos(g) * R, c.y + Math.sin(g) * R, c.z + S.B.z * Math.cos(g) * R, b, b, b, kol(i % 2 ? (i % 4 === 1 ? '#8040e0' : '#b070ff') : (i % 4 ? '#ff7020' : '#ffd040')), g, g, 0); }
          if (q >= 1) for (let i = ile(210, dt); i > 0; i--) T.dodaj(S.C.clone(), V(losuj(-1, 1) + S.D.x, losuj(0, 1.2), losuj(-1, 1) + S.D.z).multiplyScalar(losuj(1.5, 4)), wybierz(['#8040e0', '#ff7020', '#ffd040', '#c080ff']), { g: -1, r: losuj(0.09, 0.22), zycie: 0.6 });
        }
        r('zar', t > 0.8, () => { T.blysk(0.5); T.wstrzas(1.1); T.pierscien(S.C.clone().setY(0.15), ['#8040e0', '#ff7020'], 44, 5, 0.14); });
        r('final', t > 1.42, () => { T.wstrzas(0.9); T.wybuch(S.C, ['#8040e0', '#ff7020', '#ffd040', '#ffffff'], 120, { sila: 6, g: 1, r: 0.2, zycie: 1 }); });
      });
    },

    // NURKOWANIE Z NIEBA: Kulfon wzbija się poza ekran, spada jak strzała i zostawia po sobie tornado
    async nurkowanie(S) {
      const r = raz(), gora = S.poz(S.L - 3.2, 0, 6), przy = S.poz(S.L - 0.7, 0, S.a0.y), start = S.a0, w = V(0, 0, 0); kamera(0, 0.6, 1.4, 0.6);
      const chmury = Array.from({ length: 12 }, () => [losuj(-5, 5), losuj(2, 3.6), losuj(-5, 0), losuj(0.6, 1.4), losuj(2, 5)]);
      await graj(1.85, (t, dt) => {
        S.nastroj(0.75); const a = S.atak;
        chmury.forEach(([x, y, z, s, p]) => klocek(swiecace, ((x + t * p + 6) % 12) - 6, y, z, s * 1.8 * odcinek(t, 0, 0.2), 0.06, 0.06, kol('#ffffff')));
        if (t < 0.4) { a.position.set(start.x, start.y + 7 * Math.pow(odcinek(t, 0, 0.4), 2), start.z); for (let i = ile(90, dt); i > 0; i--) T.dodaj(a.position.clone().add(V(losuj(-0.5, 0.5), 0.2, 0)), V(losuj(-1, 1), -2, losuj(-1, 1)), wybierz(['#ffffff', '#d0e8ff']), { r: 0.1, zycie: 0.5, g: 1 }); }
        else if (t < 0.78) { const q = Math.pow(odcinek(t, 0.45, 0.78), 2); a.position.lerpVectors(gora, przy, q); w.copy(a.position); w.y += 0.6;
          for (let i = 0; i < 5; i++) { const b = V((i - 2) * 0.24, Math.abs(i - 2) * 0.16, 0); belka(swiecace, w.clone().add(b), w.clone().add(b).lerp(gora.clone().add(b), 0.55), i === 2 ? 0.34 : 0.12, kol(i === 2 ? '#ffffff' : '#b0dcff')); } }
        else { const q = odcinek(t, 0.82, 1.3); a.position.lerpVectors(przy, start, gladko(q)); a.position.y = start.y + Math.sin(q * Math.PI) * 1.6; }
        r('bum', t > 0.76, () => { T.blysk(0.5); T.wstrzas(1); T.wybuch(S.C, ['#ffffff', '#d0e8ff', '#a0c8f0'], 70, { sila: 6, g: 2, r: 0.12, zycie: 0.7 }); T.pierscien(S.C.clone().setY(0.15), ['#ffffff', '#c0e0ff'], 48, 6, 0.12); });
        const f = gladko(odcinek(t, 0.78, 1.0)) * (1 - gladko(odcinek(t, 1.6, 1.85)));   // tornado: 13 pierścieni, wyżej szersze
        if (f > 0) for (let j = 0; j < 13; j++) for (let i = 0; i < 9; i++) { const R = (0.4 + j * 0.12) * f, k = i / 9 * PI2 + t * (13 - j * 0.4) + j * 0.5, b = 0.17 + j * 0.012; klocek(swiecace, S.C.x + Math.cos(k) * R + Math.sin(t * 5 + j * 0.4) * 0.14, 0.1 + j * 0.27 * f, S.C.z + Math.sin(k) * R, b * 1.7, b * 0.7, b * 0.7, kol(['#ffffff', '#d0e8ff', '#a8cdf0', '#8cb8e4'][(i + j) % 4]), 0, -k + 1.57, 0); }
        podrzuc(S, odcinek(t, 0.85, 1.8), 1.3, 4);
      });
    },

    // ZAMIEĆ: ziemia zamarza, z lodu wyrastają kryształy, cel zostaje zamknięty w bryle, która pęka
    async zamiec(S) {
      const r = raz(); kamera(0, 0.7, 1.2, 0.3);
      const kolce = [...Array.from({ length: 11 }, (_, i) => ({ u: 1.1 + i * (S.L - 2.1) / 10, v: (i % 2 ? 1 : -1) * losuj(0.25, 0.8), h: losuj(0.7, 1.3) })), ...Array.from({ length: 11 }, (_, i) => { const a = i / 11 * PI2; return { u: S.L + Math.cos(a) * 1.35, v: Math.sin(a) * 1.35, h: losuj(1.1, 2.1) }; })].map(k => ({ ...k, p: S.poz(k.u, k.v, 0), rx: losuj(-0.28, 0.28), rz: losuj(-0.28, 0.28), ry: losuj(0, 3) }));
      const krysztaly = (front, f) => kolce.forEach((k, i) => { const w = gladko((front - k.u) * 1.6) * k.h * f; if (w < 0.03) return; const g = 0.2 + k.h * 0.13; klocek(stale, k.p.x, w * 0.4, k.p.z, g, w, g, LODOWE[i % 3], k.rx, k.ry, k.rz); klocek(stale, k.p.x - Math.sin(k.rz) * w * 0.55, w * 0.95, k.p.z + Math.sin(k.rx) * w * 0.55, g * 0.55, w * 0.5, g * 0.55, LODOWE[3], k.rx, k.ry, k.rz); });
      const lod = (front, f) => pole(S, stale, (u, v, s) => { const b = gladko((1.4 + Math.max(0, u) * 0.6 - Math.abs(v)) / 0.7); return u < 0.4 || u > front || !b ? null : [(0.08 + 0.1 * s) * f * b, zSkali(LODOWE, s)]; });
      const snieg = (n, dt) => { for (let i = ile(n, dt); i > 0; i--) T.dodaj(V(losuj(-7, 4), losuj(0.3, 4), losuj(-5, 3)), V(losuj(5, 9), losuj(-1.5, 0), losuj(-0.5, 0.5)), wybierz(['#ffffff', '#e0f4ff']), { r: losuj(0.05, 0.12), zycie: 0.8 }); };
      await graj(1.75, (t, dt) => {
        S.nastroj(0.9); const front = gladko(odcinek(t, 0, 1.0)) * (S.L + 2.4); lod(front, 1); krysztaly(front, 1); snieg(260, dt);
        const q = gladko(odcinek(t, 0.85, 1.05)), b = (1.5 + 0.35 * (S.skalaCelu - 1)) * q;
        if (q > 0 && t < 1.42) { klocek(swiecace, S.C.x, b * 0.62, S.C.z, b * 1.05, b * 1.25, b * 1.05, kol('#a0dcfc'), 0, 0.35, 0); if (t > 1.2) S.cel && (S.cel.position.x = S.cel0.x + Math.sin(t * 70) * 0.05); }
        r('pek', t > 1.42, () => { if (S.cel) S.cel.position.x = S.cel0.x; T.blysk(0.5); T.wstrzas(0.9); T.wybuch(S.C, ['#ffffff', '#c8f0ff', '#80d0f8'], 120, { sila: 6, g: 7, r: 0.17, zycie: 0.9 }); T.pierscien(S.C.clone().setY(0.1), ['#ffffff', '#a8def8'], 40, 5, 0.1); });
      });
      graj(0.7, (t, dt) => { const f = 1 - gladko(t / 0.7); lod(S.L + 2.4, f); krysztaly(S.L + 6, f); snieg(90, dt); });
    },

    // TRZĘSIENIE ZIEMI: Kulfon tupie, a ziemia faluje i pęka aż do przeciwnika
    async trzesienie(S) {
      const r = raz(), glazy = Array.from({ length: 16 }, () => ({ v: V(losuj(-2.4, 2.4), losuj(4.5, 8), losuj(-1.8, 1.8)), s: losuj(0.25, 0.55), o: losuj(3, 9) })); kamera(0, 0.6, 1, 0.2);
      const ziemia = (front, wal, f) => pole(S, stale, (u, v, s) => {
        const b = gladko((1.5 + Math.max(0, u) * 0.3 - Math.abs(v + 0.3 * Math.sin(u * 2))) / 0.6); if (u < 0.5 || u > front + 0.4 || !b) return null;
        if (Math.abs(v + 0.3 * Math.sin(u * 2)) < 0.24 && u < front - 0.8) return [0.05 * f, kol('#241208')];   // szczelina
        const h = (wal * garb(front - u, 0.75) * (0.45 + 0.8 * s) + 0.38 * s * s) * b * f; return [h, h > 0.5 || s < 0.75 ? ZIEMNE[Math.floor(s * 4)] : ZIEMNE[4]];
      });
      await graj(1.7, (t, dt) => {
        S.nastroj(0.6);
        if (t < 0.34) S.atak.position.y = S.a0.y + Math.sin(odcinek(t, 0, 0.34) * Math.PI) * 1.3; else S.atak.position.y = S.a0.y;
        r('tup', t > 0.33, () => { T.wstrzas(1.5); T.pierscien(S.a0.clone().setY(0.1), ['#b08850', '#8a6038', '#e0c090'], 36, 4, 0.13); });
        const front = gladko(odcinek(t, 0.34, 1.05)) * (S.L + 0.3) + odcinek(t, 1.0, 1.6) * 2; if (t > 0.34) ziemia(front, 1.5 * (1 - odcinek(t, 1.15, 1.6)), 1);
        if (t > 0.4 && t < 1.3) for (let i = ile(130, dt); i > 0; i--) T.dodaj(S.poz(front, losuj(-1.6, 1.6), 0.4), V(losuj(-1, 1), losuj(2, 5), losuj(-1, 1)), wybierz(['#8a6038', '#b08850', '#604020', '#6aa850']), { g: 11, r: losuj(0.08, 0.2), zycie: 0.8 });
        r('wyrzut', t > 0.98, () => { T.blysk(0.3); T.wstrzas(1.4); T.wybuch(S.C.clone().setY(0.2), ['#8a6038', '#b08850', '#d8c0a0'], 70, { sila: 5, g: 8, r: 0.18, zycie: 1 }); });
        if (t > 0.98) { const q = t - 0.98; glazy.forEach((g, i) => { const y = 0.2 + g.v.y * q - 9 * q * q; if (y > 0) grupa(GLAZ, macierz(V(S.C.x + g.v.x * q, y, S.C.z + g.v.z * q), q * g.o, q * g.o, 0, g.s), ZIEMNE); }); }
        podrzuc(S, odcinek(t, 0.98, 1.6), 1.3, 1);
      });
      graj(0.7, t => ziemia(S.L + 2.3, 0, 1 - gladko(t / 0.7)));
    },

    // LAWINA KAMIENI: głazy toczą się i skaczą po arenie, a na koniec spada największy
    async lawina(S) {
      const r = raz(), glazy = Array.from({ length: 18 }, (_, i) => ({ od: S.poz(losuj(-0.5, 1.8), losuj(-2.2, 2.2), losuj(4.5, 6)), do: S.poz(S.L + Math.cos(i * 2.4) * losuj(1, 1.7), Math.sin(i * 2.4) * losuj(1, 1.9), 0), t0: i * 0.045, s: losuj(0.4, 0.85), o: losuj(5, 10) })); kamera(0, 0.7, 1.4, 0.5);
      const wielki = S.C.clone().setY(0), lezy = (g, i, f) => grupa(GLAZ, macierz(g.do.clone().setY(g.s * 0.35 * f), i, i * 2, 0, g.s * f), SKALNE);
      await graj(1.7, (t, dt) => {
        S.nastroj(0.65);
        glazy.forEach((g, i) => { const q = odcinek(t, g.t0, g.t0 + 0.75); if (q <= 0) return; if (q >= 1) { lezy(g, i, 1); r('g' + i, true, () => { T.wstrzas(0.35); T.wybuch(g.do.clone().setY(0.2), ['#8a8a8a', '#b0a898', '#d8d0c8'], 7, { sila: 3, g: 8, r: 0.12, zycie: 0.6 }); }); return; }
          const p = g.od.clone().lerp(g.do, q), skok = q < 0.5 ? g.od.y * (1 - q * q * 4) : Math.abs(Math.sin((q - 0.5) * PI2)) * 1.3; p.y = skok + g.s * 0.5; grupa(GLAZ, macierz(p, t * g.o, S.kat, t * 2, g.s), SKALNE);
          if (Math.random() < dt * 14) T.dodaj(p, V(losuj(-0.5, 0.5), 0.5, losuj(-0.5, 0.5)), '#c8c0b4', { g: -0.4, r: 0.18, zycie: 0.6 }); });
        const q = Math.pow(odcinek(t, 0.95, 1.28), 2); if (t > 0.95 && t < 1.3) grupa(GLAZ, macierz(V(wielki.x, 7 - 5.9 * q, wielki.z), t * 3, t * 2, 0, 1.9), SKALNE);
        r('bum', t > 1.29, () => { T.blysk(0.35); T.wstrzas(1.3); T.wybuch(S.C, ['#8a8a8a', '#b0a898', '#606060', '#e0d8d0'], 120, { sila: 6, g: 9, r: 0.22, zycie: 1 }); T.pierscien(S.C.clone().setY(0.15), ['#d8d0c8', '#b0a898'], 44, 5, 0.16); });
        if (S.cel) S.cel.scale.y = S.celSkala * (1 - 0.45 * Math.sin(odcinek(t, 1.28, 1.65) * Math.PI));   // spłaszczony jak w kreskówce
      });
      graj(0.6, t => glazy.forEach((g, i) => lezy(g, i, 1 - gladko(t / 0.6))));
    },

    // WILCZY PAZUREK: noc, księżyc, cień wielkiego wilka i trzy świetliste cięcia
    async pazurek(S) {
      const r = raz(), stoi = S.poz(-0.5, 0, 2.45 + 0.5 * (S.skala - 1)).add(V(0, 0, -1.1)), ks = V(-S.D.x * 0.6, 3.1, -6.4); kamera(0, 0.6, 1.6, 0.9);
      await graj(1.7, (t, dt) => {
        S.nastroj(1); const f = gladko(odcinek(t, 0, 0.4)) * (1 - gladko(odcinek(t, 1.45, 1.7)));
        for (let y = -3; y <= 3; y++) { const w = Math.round(Math.sqrt(12.5 - y * y)) * 2 + 1; klocek(swiecace, ks.x, ks.y - 1.5 * (1 - f) + y * 0.27, ks.z, w * 0.27 * f, 0.27, 0.1, kol('#fff4c8')); }
        klocek(swiecace, ks.x - 0.35, ks.y + 0.3, ks.z + 0.1, 0.4 * f, 0.4 * f, 0.05, kol('#e0d098')); klocek(swiecace, ks.x + 0.4, ks.y - 0.35, ks.z + 0.1, 0.28 * f, 0.28 * f, 0.05, kol('#e0d098'));
        const wycie = Math.sin(odcinek(t, 0.2, 0.7) * Math.PI); glowa(WILCZA, stoi, S.kat * 0.38, 1.6 * f, 0.55 * wycie + 0.1, -0.55 * wycie);
        for (let i = ile(90, dt); i > 0; i--) T.dodaj(S.poz(losuj(-1.5, S.L + 1), losuj(-2.5, 2.5), 0.1), V(0, losuj(0.4, 1.2), 0), wybierz(['#402060', '#201030', '#6030a0']), { r: losuj(0.12, 0.26), zycie: 0.8 });
        for (let c = 0; c < 3; c++) { const q = odcinek(t, 0.75 + c * 0.17, 0.89 + c * 0.17), z = 1 - gladko(odcinek(t, 1.15 + c * 0.1, 1.45 + c * 0.05)); if (q <= 0 || z <= 0) continue;
          const kier = c % 2 ? -1 : 1;
          for (let j = -1; j <= 1; j++) for (let i = 0; i < 20; i++) { const w = i / 19; if (w > q) break; const x = (w - 0.5) * 2.5 * kier + j * 0.42, y = 1.95 - w * 1.8 + 0.3 * Math.sin(w * Math.PI) + j * 0.12, g = (0.05 + 0.16 * Math.sin(w * Math.PI)) * z; klocek(swiecace, S.C.x + x, y, S.C.z + 0.75, 0.2, g * 1.9, 0.08, kol('#a040f0'), 0, 0, -0.62 * kier); klocek(swiecace, S.C.x + x, y, S.C.z + 0.82, 0.2, g * 0.8, 0.08, kol('#ffffff'), 0, 0, -0.62 * kier); }
          r('ciecie' + c, true, () => { T.wstrzas(0.6); T.wybuch(S.C, ['#c080ff', '#ffffff', '#8040a0'], 24, { sila: 4, g: 1, r: 0.1, zycie: 0.5 }); }); }
        r('blysk', t > 1.15, () => T.blysk(0.4));
      });
    },

    // CZAR GWIAZD: tęcza, magiczny krąg i deszcz spadających gwiazd
    async czar(S) {
      const r = raz(), gw = Array.from({ length: 13 }, (_, i) => { const a = i / 13 * PI2; return { od: S.C.clone().add(V(Math.cos(a) * 1.5 - 2.2, 4.6, Math.sin(a) - 0.5)), do: S.C.clone().add(V(Math.cos(a) * losuj(0.1, 1), losuj(-0.5, 0.2), Math.sin(a) * 0.8)), t0: 0.55 + i * 0.055, k: TECZA[i % 6], s: losuj(0.75, 1.15) }; }); kamera(0, 0.6, 1.2, 0.5);
      await graj(1.85, (t, dt) => {
        S.nastroj(0.8); const f = gladko(odcinek(t, 0.1, 0.5)) * (1 - gladko(odcinek(t, 1.55, 1.85))), q = gladko(odcinek(t, 0, 0.6)), zn = odcinek(t, 1.4, 1.8);
        for (let i = 0; i < 40; i++) { const w = i / 39; if (w > q || w < zn) continue; const p = S.A.clone().lerp(S.C, w); const y = p.y + Math.sin(w * Math.PI) * 1.75; TECZA.forEach((k, j) => klocek(swiecace, p.x, y + 0.3 - j * 0.11, p.z, 0.2, 0.11, 0.2, k)); }
        const x0 = S.C.x, z0 = S.C.z, pkt = i => V(x0 + Math.cos(i * PI2 / 5 + t * 1.6) * 1.5 * f, 0.14, z0 + Math.sin(i * PI2 / 5 + t * 1.6) * 1.5 * f);
        if (f > 0.02) { for (let i = 0; i < 36; i++) { const a = i / 36 * PI2 - t * 1.6; klocek(swiecace, x0 + Math.cos(a) * 1.7 * f, 0.14, z0 + Math.sin(a) * 1.7 * f, 0.2, 0.06, 0.12, kol(i % 3 ? '#ff90d0' : '#ffe060'), 0, -a + 1.57, 0); } for (let i = 0; i < 5; i++) belka(swiecace, pkt(i), pkt(i + 2), 0.09, kol('#ffd0f0')); }
        gw.forEach((g, i) => { const w = odcinek(t, g.t0, g.t0 + 0.42); if (w > 0 && w < 1) { const p = g.od.clone().lerp(g.do, w * w); gwiazda(p, g.s, g.k, t * 7 + i); for (let n = ile(60, dt); n > 0; n--) T.dodaj(p, V(losuj(-0.4, 0.4), losuj(0, 0.8), 0), wybierz(['#ffffff', '#ffe060', '#ffb0e0']), { r: 0.07, zycie: 0.45 }); } r('g' + i, w >= 1, () => { T.wstrzas(0.3); T.wybuch(g.do, ['#ff80c0', '#ffd0f0', '#ffffff', '#ffe060', '#80d0ff'], 13, { sila: 3.4, g: 1, r: 0.1, zycie: 0.7 }); }); });
        r('final', t > 1.5, () => { T.blysk(0.45); T.wybuch(S.C, ['#ff80c0', '#ffffff', '#ffe060', '#a0e0ff'], 80, { sila: 5, g: -0.4, r: 0.13, zycie: 1 }); });
      });
    },

    // RÓJ: chmara robaczków leci od Kulfona i wiruje wokół celu
    async roj(S) {
      const r = raz(), roj = Array.from({ length: 130 }, (_, i) => ({ op: losuj(0, 0.4), a: losuj(0, PI2), p: losuj(6, 11) * (i % 3 ? 1 : -1), y: losuj(-0.6, 1.5), r: losuj(0.8, 2), f: losuj(0, 6), v: losuj(-1.4, 1.4), w: losuj(0.2, 1.9), s: losuj(1.2, 2) })); kamera(0.3, -0.1, -0.4, 0.2);
      const rysuj = (t, sciska, ucieczka) => roj.forEach((b, i) => {
        const q = gladko(odcinek(t, b.op, b.op + 0.55)); if (q <= 0) return;
        const a = b.a + t * b.p, R = b.r * sciska + ucieczka * 5, x = S.C.x + Math.cos(a) * R, y = Math.max(0.1, S.C.y + b.y + ucieczka * 2.5 * b.s), z = S.C.z + Math.sin(a) * R * 0.8;
        const zr = S.poz(q * S.L, b.v * Math.sin(q * Math.PI), 0.5 + b.w * Math.sin(q * Math.PI) + 0.15 * Math.sin(t * 20 + b.f)), px = zr.x + (x - zr.x) * q, py = zr.y + (y - zr.y) * q, pz = zr.z + (z - zr.z) * q, s = b.s * (1 - ucieczka * 0.8);
        klocek(stale, px, py, pz, 0.17 * s, 0.13 * s, 0.13 * s, kol(i % 4 === 0 ? '#404818' : i % 2 ? '#e8e040' : '#a8c828'), 0, -a, 0); klocek(stale, px, py, pz, 0.06 * s, 0.14 * s, 0.14 * s, kol('#202010'), 0, -a, 0);
        klocek(swiecace, px, py + 0.1 * s, pz, 0.1 * s, 0.03, (0.3 + 0.12 * Math.sin(t * 45 + b.f)) * s, kol('#ffffff'), Math.sin(t * 45 + b.f) * 0.6, -a, 0);
      });
      await graj(1.65, t => {
        S.nastroj(0.6); rysuj(t, 1 - 0.4 * gladko(odcinek(t, 1.0, 1.55)), 0);
        for (let i = 0; i < 4; i++) r('zadlo' + i, t > 0.85 + i * 0.2, () => { T.wstrzas(0.35); T.wybuch(S.C, ['#e0f040', '#ffffff', '#a0c020'], 16, { sila: 3, g: 2, r: 0.08, zycie: 0.4 }); });
        if (S.cel && t > 0.85) S.cel.position.x = S.cel0.x + Math.sin(t * 38) * 0.06;
        r('final', t > 1.55, () => { T.blysk(0.35); T.wstrzas(0.7); T.wybuch(S.C, ['#e0f040', '#ffffff', '#a0c020', '#ffe060'], 50, { sila: 5, g: 2, r: 0.1, zycie: 0.7 }); });
      });
      graj(0.5, t => rysuj(t + 1.65, 0.6, gladko(t / 0.5)));
    },

    // HIPERSZARŻA: rozbieg, smugi prędkości i zderzenie z wielką gwiazdą uderzenia
    async hiperszarza(S) {
      const r = raz(), przy = S.poz(S.L - 0.9, 0, S.a0.y), tyl = S.poz(-0.9, 0, S.a0.y), smugi = Array.from({ length: 20 }, () => [losuj(-1.2, 1.2), losuj(0.1, 2.1), losuj(0.5, 1.8)]); kamera(0, 0.5, 0.8, 0.2);
      const plyty = Array.from({ length: 18 }, (_, i) => ({ a: i / 18 * PI2, v: losuj(3, 6), r: losuj(1.5, 3.2), s: losuj(0.25, 0.5) }));
      await graj(1.55, (t, dt) => {
        S.nastroj(0.7); const a = S.atak;
        if (t < 0.35) { a.position.lerpVectors(S.a0, tyl, gladko(odcinek(t, 0, 0.3))); a.position.x += Math.sin(t * 90) * 0.04; for (let i = ile(90, dt); i > 0; i--) T.dodaj(a.position.clone().setY(0.15), V(-S.D.x * 3 + losuj(-1, 1), losuj(0.5, 1.5), -S.D.z * 3 + losuj(-1, 1)), wybierz(['#e0d8c8', '#c8b8a0']), { r: 0.16, zycie: 0.5 }); }
        else if (t < 0.62) { const q = odcinek(t, 0.35, 0.6); a.position.lerpVectors(tyl, przy, q * q); smugi.forEach(([v, y, dl], i) => { const u = q * q * S.L - 0.4; belka(swiecace, S.poz(u - dl * 1.6, v, y), S.poz(u, v * 0.7, y), 0.05 + 0.05 * (i % 3), kol(i % 3 ? '#ffffff' : '#ffe880')); }); }
        else { const q = odcinek(t, 0.75, 1.3); a.position.lerpVectors(przy, S.a0, gladko(q)); a.position.y = S.a0.y + Math.sin(q * Math.PI) * 0.9; }
        r('bum', t > 0.6, () => { T.blysk(0.6); T.wstrzas(1.3); T.wybuch(S.C, ['#ffffff', '#f8f0c0', '#ffe060'], 90, { sila: 7, g: 2, r: 0.14, zycie: 0.7 }); T.pierscien(S.C.clone().setY(0.15), ['#ffffff', '#ffe880'], 48, 6, 0.14); });
        const q = odcinek(t, 0.6, 1.05);
        if (q > 0 && q < 1) { const R = Math.sin(Math.sqrt(q) * Math.PI) * 2.1; for (let i = 0; i < 14; i++) { const k = i / 14 * PI2 + 0.2, d = R * (i % 2 ? 0.75 : 1.1), K = V(S.C.x + Math.cos(k) * d, S.C.y + Math.sin(k) * d, S.C.z + 0.5), P = S.C.clone(); P.z += 0.5; belka(swiecace, P, K, 0.2 * (1 - q) + 0.05, kol(i % 2 ? '#ffd840' : '#ffffff')); } }
        for (let j = 0; j < 3; j++) { const w = odcinek(t, 0.62 + j * 0.13, 1.15 + j * 0.13); if (w > 0 && w < 1) for (let i = 0; i < 34; i++) { const k = i / 34 * PI2, R = w * 3.6, b = 0.24 * (1 - w); klocek(swiecace, S.C.x + Math.cos(k) * R, 0.12 + b, S.C.z + Math.sin(k) * R * 0.8, b, b * 2, b, kol('#ffffff'), 0, -k, 0); } }
        if (t > 0.6) { const s = t - 0.6; plyty.forEach(p => { const y = p.v * s - 7.5 * s * s; if (y > 0) klocek(stale, S.C.x + Math.cos(p.a) * p.r * (0.3 + s), y, S.C.z + Math.sin(p.a) * p.r * (0.3 + s), p.s, 0.14, p.s, ZIEMNE[2 + Math.floor(p.s * 10) % 3], s * 7, p.a, s * 5); }); }
        podrzuc(S, odcinek(t, 0.6, 1.3), 1.0, 1, 1.0);
      });
    }
  };

  const Z = { T, stale, swiecace, klocek, belka, grupa, macierz, gwiazda, podrzuc, graj, ile, raz, pole, kamera, fala };
  const POKAZY = { ...zwykleAtaki(Z), ...WIELKIE };   // id ruchu → animacja

  // wspólny wstęp: energia zbiera się wokół Kulfona, a kamera podjeżdża bliżej
  function ladowanie(S) {
    kamera(S.A.x * 0.35, -0.35, -1.5, 0.15);
    const barwy = NASTROJ[S.typ][2];
    return graj(0.5, (t, dt) => {
      S.nastroj(gladko(t / 0.5));
      for (let i = ile(150, dt); i > 0; i--) { const k = V(losuj(-1, 1), losuj(-0.5, 1), losuj(-1, 1)).normalize().multiplyScalar(losuj(1.4, 2.2)); T.dodaj(S.A.clone().add(k), k.multiplyScalar(-2.7), wybierz(barwy), { r: losuj(0.07, 0.13), zycie: 0.36 }); }
      for (let j = 0; j < 2; j++) for (let i = 0; i < 16; i++) { const a = i / 16 * PI2 + t * (j ? -9 : 9), R = (1.5 - t * 1.2) * (j ? 0.75 : 1); klocek(swiecace, S.A.x + Math.cos(a) * R, 0.15 + j * 0.35 + t, S.A.z + Math.sin(a) * R, 0.16, 0.1, 0.1, kol(barwy[(i + j) % barwy.length]), 0, -a, 0); }
      S.atak.position.x = S.a0.x + Math.sin(t * 75) * 0.05 * odcinek(t, 0.15, 0.5);
    });
  }

  return {
    // Animacja jednego ruchu. ruch = id z RUCHY; atak, cel – modele Kulfonów; A, C – ich środki;
    // swoi – pozycje własnej drużyny; chybil – przeciwnik uskakuje, a atak przelatuje obok
    async pokaz({ ruch, typ, atak, cel, A, C, swoi, chybil }) {
      if (!Object.hasOwn(POKAZY, ruch || '')) ruch = ZASTEPCZY[typ] || 'szarza';
      const wielki = Object.hasOwn(WIELKIE, ruch), D = V(C.x - A.x, 0, C.z - A.z), L = D.length(), nr = proba; D.normalize();
      const B = V(-D.z, 0, D.x), [tlo, swiatlo] = NASTROJ[typ] || NASTROJ.NORMALNY, stan = [atak, cel].filter(Boolean).map(m => [m, m.position.clone(), m.rotation.clone(), m.scale.clone()]);
      const S = { typ: NASTROJ[typ] ? typ : 'NORMALNY', atak, cel: chybil ? null : cel, A, C, D, B, L, swoi, kier: D.x < 0 ? -1 : 1, kat: Math.atan2(D.x, D.z), skala: atak.userData.skala || 1, skalaCelu: cel && cel.userData.skala || 1,
        paleta: atak.userData.paleta || ['#c0a080', '#ffffff', '#ffe060'], a0: atak.position.clone(), aKat: atak.rotation.y, atakSkala: atak.scale.x, cel0: cel && cel.position.clone(), celKat: cel && cel.rotation.y, celSkala: cel && cel.scale.y,
        poz: (u, v, y) => V(A.x + D.x * u + B.x * v, y, A.z + D.z * u + B.z * v), nastroj: s => T.przyciemnij(tlo, 0.85 * s, swiatlo) };
      const bok = B.z > 0 ? -1 : 1, unik = q => { cel.position.set(S.cel0.x + B.x * bok * 1.5 * q, S.cel0.y + 0.6 * luk(q), S.cel0.z + B.z * bok * 1.5 * q); };   // uskok w głąb areny
      wBok = [A, C].reduce((w, m) => w + (Math.abs(m.x) > 3 ? m.x * 0.28 : 0), 0);
      try {
        if (wielki) await ladowanie(S);
        if (nr !== proba) return;
        atak.position.copy(S.a0);
        if (chybil && cel) { const od = wielki ? 0.35 : 0.12; graj(od + 0.3, t => unik(gladko(odcinek(t, od, od + 0.3)))); }
        await POKAZY[ruch](S);
        if (chybil && cel) await graj(0.25, t => unik(1 - gladko(t / 0.25)));
      } finally {   // cokolwiek się stanie, oba Kulfony wracają dokładnie na swoje miejsca
        for (const [m, p, o, sk] of stan) { m.position.copy(p); m.rotation.copy(o); m.scale.copy(sk); }
        wBok = 0; kamera(0, 0, 0);
      }
    },
    ruchy: Object.keys(POKAZY), wielkie: Object.keys(WIELKIE), kam,
    wyczysc() { proba++; for (const m of [stale, swiecace]) m.count = m.userData.n = 0; wBok = 0; kamera(0, 0, 0); Object.assign(kam, kamCel); },
    klatka(dt) {
      for (const m of [stale, swiecace]) {
        m.count = m.userData.n; m.userData.n = 0;
        if (m.count) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
      }
      const q = Math.min(1, dt * 5); for (const k in kam) kam[k] += (kamCel[k] - kam[k]) * q;   // kamera płynnie dojeżdża i wraca
    }
  };
}
