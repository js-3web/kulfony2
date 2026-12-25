// =====================================================================
// KSZTAŁTY – gładkie, zaokrąglone bryły, z których zbudowany jest świat (od 2.23).
//
// Pomysł w skrócie: karta graficzna rysuje trójkąty, a każdy ich róg (wierzchołek) ma „normalną”,
// czyli strzałkę mówiącą, w którą stronę patrzy tu powierzchnia. Z niej liczy się jasność.
// Gdy sąsiednie strzałki łagodnie się obracają, oko widzi krągłość – nawet jeśli trójkątów jest mało.
// Dlatego zaokrąglony klocek ma tu tylko 24 wierzchołki, a drzewo kilkaset trójkątów.
//
// Wydajność: wszystko, co stoi na kawałku mapy 10×10 pól, trafia do JEDNEJ siatki
// (jedno polecenie rysowania), a kawałków poza ekranem karta w ogóle nie rysuje.
// =====================================================================
import * as THREE from '../../vendor/three/three.module.js';

export const KAWALEK = 10;   // bok kawałka mapy w polach

const pamiecKolorow = new Map();
export function kolorRGB(hex) {   // '#rrggbb' → [r, g, b] w przestrzeni liniowej (tak liczy światło)
  let k = pamiecKolorow.get(hex);
  if (!k) { const c = new THREE.Color(hex); pamiecKolorow.set(hex, k = [c.r, c.g, c.b]); }
  return k;
}

// ---------------------------------------------------------------- wzory brył (liczone raz)
const KLOCEK = (() => {   // 8 narożników × 3 ściany = 24 wierzchołki; ścianka + ścięte krawędzie + narożniki
  const w = [], t = [], id = (i, os) => i * 3 + os;
  for (let i = 0; i < 8; i++) for (let os = 0; os < 3; os++) w.push([i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1, os]);
  const poz = v => { const [x, y, z, os] = w[v]; return [x * (os === 0 ? 1 : 0.8), y * (os === 1 ? 1 : 0.8), z * (os === 2 ? 1 : 0.8)]; };
  const dodaj = (a, b, c) => {   // kolejność rogów tak, żeby trójkąt patrzył na zewnątrz
    const [A, B, C] = [poz(a), poz(b), poz(c)], u = B.map((v, i) => v - A[i]), q = C.map((v, i) => v - A[i]);
    const n = [u[1] * q[2] - u[2] * q[1], u[2] * q[0] - u[0] * q[2], u[0] * q[1] - u[1] * q[0]];
    if (n[0] * (A[0] + B[0] + C[0]) + n[1] * (A[1] + B[1] + C[1]) + n[2] * (A[2] + B[2] + C[2]) > 0) t.push(a, b, c); else t.push(a, c, b);
  };
  for (let os = 0; os < 3; os++) {
    const [p, q] = [0, 1, 2].filter(o => o !== os), bit = o => 1 << o;
    for (const s of [0, bit(os)]) { const r = [0, bit(p), bit(p) | bit(q), bit(q)].map(k => id(k | s, os)); dodaj(r[0], r[1], r[2]); dodaj(r[0], r[2], r[3]); }   // ściana
  }
  // Najpierw wszystkie 6 ścian (36 numerów), dopiero potem krawędzie: prosty klocek bierze tylko te pierwsze 36
  for (let os = 0; os < 3; os++) {
    const [p, q] = [0, 1, 2].filter(o => o !== os), bit = o => 1 << o;
    for (const s of [0, bit(p), bit(q), bit(p) | bit(q)]) {   // krawędź wzdłuż osi os
      const a = id(s, p), b = id(s | bit(os), p), c = id(s | bit(os), q), d = id(s, q); dodaj(a, b, c); dodaj(a, c, d);
    }
  }
  for (let i = 0; i < 8; i++) dodaj(id(i, 0), id(i, 1), id(i, 2));
  // same ściany (bez zaokrągleń): trójkąty, których wszystkie trzy rogi patrzą w tę samą stronę
  const sciany = []; for (let i = 0; i < t.length; i += 3) if (w[t[i]][3] === w[t[i + 1]][3] && w[t[i]][3] === w[t[i + 2]][3]) sciany.push(t[i], t[i + 1], t[i + 2]);
  return { w, t, sciany };
})();

// Niska jakość grafiki: mniej trójkątów w tych samych bryłach (kule z grubszych płatów, małe klocki bez zaokrągleń)
export const SZCZEGOLY = { malo: false };

const kule = {};
function kula(detal) {   // kula z podzielonego dwudziestościanu, ze wspólnymi wierzchołkami (gładkie cieniowanie)
  if (kule[detal]) return kule[detal];
  const g = new THREE.IcosahedronGeometry(1, detal), P = g.attributes.position.array, mapa = new Map(), w = [], t = [];
  for (let i = 0; i < P.length; i += 3) {
    const k = [P[i], P[i + 1], P[i + 2]].map(v => Math.round(v * 1000)).join();
    if (!mapa.has(k)) { mapa.set(k, w.length); w.push([P[i], P[i + 1], P[i + 2]]); }
    t.push(mapa.get(k));
  }
  g.dispose(); return kule[detal] = { w, t };
}

const mieszaj = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const guz = (x, y, z, f) => Math.sin(x * 3.1 + f) * Math.sin(y * 2.7 + f * 1.7) * Math.sin(z * 3.3 + f * 0.6) + 0.5 * Math.sin(x * 6.3 - f) * Math.sin(z * 5.7 + f * 2.1);

// ---------------------------------------------------------------- zbieracz brył
// add(...) ma te same argumenty co paczka() z woksele.js, więc stare opisy budynków i mebli działają bez zmian.
export function bryly({ calosc = false } = {}) {   // calosc: jedna siatka bez dzielenia na kawałki (postacie, przedmioty)
  const kawalki = new Map(); let ile = 0, odchylenie = null;
  function kaw(x, z) {
    ile++;
    const k = calosc ? 0 : Math.floor(x / KAWALEK) + ',' + Math.floor(z / KAWALEK);
    let c = kawalki.get(k); if (!c) kawalki.set(k, c = { p: [], n: [], k: [], w: [], t: [] });
    return c;
  }
  const S = {
    get ile() { return ile; },
    // Zaokrąglony klocek: środek, wymiary, kolor. o.r – promień zaokrąglenia, o.ry / o.rz / o.rx – obrót, o.gora – kolor u góry
    add(x, y, z, w, h, d, kolor, o = {}) {
      const c = kaw(x, z), b = c.p.length / 3, m = Math.min(w, h, d), r0 = Math.min(o.r === undefined ? 0.09 : o.r, m * 0.42), proste = r0 <= 0.012 || (SZCZEGOLY.malo && m < 0.3), r = proste ? 0 : r0;
      const K = kolorRGB(kolor), G = o.gora ? kolorRGB(o.gora) : null, wym = [w / 2, h / 2, d / 2];
      const obrot = o.ry || o.rz || o.rx ? new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0)).elements : null;
      for (const [sx, sy, sz, os] of KLOCEK.w) {
        let px = sx * (wym[0] - (os === 0 ? 0 : r)), py = sy * (wym[1] - (os === 1 ? 0 : r)), pz = sz * (wym[2] - (os === 2 ? 0 : r));
        let nx = os === 0 ? sx : 0, ny = os === 1 ? sy : 0, nz = os === 2 ? sz : 0;
        if (obrot) {
          const e = obrot;
          [px, py, pz] = [e[0] * px + e[4] * py + e[8] * pz, e[1] * px + e[5] * py + e[9] * pz, e[2] * px + e[6] * py + e[10] * pz];
          [nx, ny, nz] = [e[0] * nx + e[4] * ny + e[8] * nz, e[1] * nx + e[5] * ny + e[9] * nz, e[2] * nx + e[6] * ny + e[10] * nz];
        }
        c.p.push(x + px, y + py, z + pz); c.n.push(nx, ny, nz); const q = G && sy > 0 ? G : K; c.k.push(q[0], q[1], q[2]); c.w.push(o.wiatr || 0);
      }
      for (const i of proste ? KLOCEK.sciany : KLOCEK.t) c.t.push(b + i);
    },
    // Kula / jajko / kamień: guzy – jak bardzo nierówna, gora – kolor na szczycie, wiatr – jak mocno się buja
    kula(x, y, z, rx, ry, rz, kolor, { gora, detal = 2, guzy = 0, f = 0, wiatr = 0, cien = 0.35 } = {}) {
      const c = kaw(x, z), b = c.p.length / 3, W = kula(SZCZEGOLY.malo && detal > 1 ? detal - 1 : detal), K = kolorRGB(kolor), G = gora ? kolorRGB(gora) : K, D = mieszaj(K, [0, 0, 0], cien);
      const punkt = (a, q, e) => { const s = 1 + guzy * guz(a, q, e, f); return [a * rx * s, q * ry * s, e * rz * s]; };
      for (const [a, q, e] of W.w) {
        const p = punkt(a, q, e); let nx = a / rx, ny = q / ry, nz = e / rz;
        if (guzy) {   // normalna z dwóch kroków po powierzchni – uwzględnia guzy
          const u = Math.abs(q) < 0.9 ? [e, 0, -a] : [0, -e, q], v = [q * u[2] - e * u[1], e * u[0] - a * u[2], a * u[1] - q * u[0]], h = 0.12;
          const P1 = punkt(a + u[0] * h, q + u[1] * h, e + u[2] * h), P2 = punkt(a + v[0] * h, q + v[1] * h, e + v[2] * h), A = P1.map((t, i) => t - p[i]), B = P2.map((t, i) => t - p[i]);
          const n = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]], s = n[0] * nx + n[1] * ny + n[2] * nz < 0 ? -1 : 1; [nx, ny, nz] = n.map(t => t * s);
        }
        const l = Math.hypot(nx, ny, nz) || 1, k = q > 0 ? mieszaj(K, G, q) : mieszaj(K, D, -q);
        c.p.push(x + p[0], y + p[1], z + p[2]); c.n.push(nx / l, ny / l, nz / l); c.k.push(k[0], k[1], k[2]); c.w.push(wiatr);
      }
      for (const i of W.t) c.t.push(b + i);
    },
    // Walec / stożek o pionowej osi: od y0 w górę, promień r0 na dole i r1 na górze
    walec(x, y0, z, h, r0, r1, kolor, { boki = 10, gora, denko = true, wiatr = 0 } = {}) {
      if (SZCZEGOLY.malo && boki > 6) boki = Math.max(6, Math.round(boki * 0.7));
      const c = kaw(x, z), K = kolorRGB(kolor), G = gora ? kolorRGB(gora) : K, ny = (r0 - r1) / h, l = Math.hypot(1, ny); let b = c.p.length / 3;
      for (let i = 0; i <= boki; i++) for (const g of [0, 1]) {
        const a = i / boki * Math.PI * 2, r = g ? r1 : r0, k = g ? G : K;
        c.p.push(x + Math.cos(a) * r, y0 + g * h, z + Math.sin(a) * r); c.n.push(Math.cos(a) / l, ny / l, Math.sin(a) / l); c.k.push(k[0], k[1], k[2]); c.w.push(g ? wiatr : 0);
      }
      for (let i = 0; i < boki; i++) { const j = b + i * 2; c.t.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); }
      if (denko && r1 > 0.02) {
        b = c.p.length / 3; c.p.push(x, y0 + h, z); c.n.push(0, 1, 0); c.k.push(...G); c.w.push(wiatr);
        for (let i = 0; i <= boki; i++) { const a = i / boki * Math.PI * 2; c.p.push(x + Math.cos(a) * r1, y0 + h, z + Math.sin(a) * r1); c.n.push(0, 1, 0); c.k.push(...G); c.w.push(wiatr); }
        for (let i = 0; i < boki; i++) c.t.push(b, b + i + 2, b + i + 1);
      }
    },
    // Dowolne trójkąty: punkty [x,y,z,nx,ny,nz,r,g,b,wiatr] i numery rogów
    siatka(x, z, punkty, trojkaty) {
      const c = kaw(x, z), b = c.p.length / 3;
      for (const q of punkty) { c.p.push(q[0], q[1], q[2]); c.n.push(q[3], q[4], q[5]); c.k.push(q[6], q[7], q[8]); c.w.push(q[9] || 0); }
      for (const i of trojkaty) c.t.push(b + i);
    },
    // Źdźbło trawy: wygięty, zwężający się pasek. Normalna patrzy w górę, dlatego trawa ma jasność łąki, a nie czarne boki.
    zdzblo(x, y, z, h, szer, kat, wygiecie, dol, gora) {
      const c = kaw(x, z), b = c.p.length / 3, D = kolorRGB(dol), G = kolorRGB(gora), cx = Math.cos(kat) * szer / 2, cz = Math.sin(kat) * szer / 2, wx = -Math.sin(kat) * wygiecie, wz = Math.cos(kat) * wygiecie;
      const pkt = (a, s, k) => { const m = mieszaj(D, G, k); c.p.push(x + cx * s + wx * a * a, y + h * a, z + cz * s + wz * a * a); c.n.push(wx * 0.6, 0.95, wz * 0.6 + 0.2); c.k.push(m[0], m[1], m[2]); c.w.push(a * a * h * 1.6); };
      pkt(0, -1, 0); pkt(0, 1, 0); pkt(0.55, -0.75, 0.55); pkt(0.55, 0.75, 0.55); pkt(1, 0, 1);
      c.t.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b + 2, b + 3, b + 4);
    },
    // Wszystko dodane PO tym wywołaniu zostanie na końcu obrócone wokół osi x na wysokości os (np. zadarta głowa)
    odchyl(os, kat) { const c = kaw(0, 0); odchylenie = { od: c.p.length / 3, os, kat }; },
    build(material, { cien = false, odbiera = true } = {}) {
      const l = [];
      if (odchylenie) { const c = kaw(0, 0), { od, os, kat } = odchylenie, k = Math.cos(kat), q = Math.sin(kat); for (let i = od * 3; i < c.p.length; i += 3) for (const [T, o] of [[c.p, os], [c.n, 0]]) { const y = T[i + 1] - o, z = T[i + 2]; T[i + 1] = o + y * k - z * q; T[i + 2] = y * q + z * k; } }
      for (const c of kawalki.values()) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(c.p, 3));
        g.setAttribute('normal', new THREE.Int8BufferAttribute(new Int8Array(c.n.map(v => Math.round(Math.max(-1, Math.min(1, v)) * 127))), 3, true));
        g.setAttribute('color', new THREE.Uint16BufferAttribute(new Uint16Array(c.k.map(v => Math.round(Math.max(0, Math.min(1, v)) * 65535))), 3, true));
        g.setAttribute('wiatr', new THREE.Float32BufferAttribute(c.w, 1));
        g.setIndex(c.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(c.t, 1) : new THREE.Uint16BufferAttribute(c.t, 1));
        const m = new THREE.Mesh(g, material); m.castShadow = cien; m.receiveShadow = odbiera; m.matrixAutoUpdate = false; l.push(m);
      }
      return l;
    }
  };
  return S;
}

// ---------------------------------------------------------------- wspólne „pokrętła” wszystkich materiałów świata
// Zmiana jednej liczby (np. siły wiatru) działa od razu na całą mapę.
export const POKRETLA = {
  czas: { value: 0 }, wiatr: { value: 0.05 },
  chmury: { value: 0.35 },        // jak ciemne są cienie chmur płynące po ziemi
  mokro: { value: 0 },            // 0 sucho … 1 po deszczu (ciemniejsza ziemia, kałuże)
  deszcz: { value: 0 },           // kręgi od kropel na wodzie i kałużach
  bialo: { value: 0 },            // świeży śnieg na trawie
  slonce: { value: new THREE.Vector3(-0.4, 0.8, 0.5) }, slonceKolor: { value: new THREE.Color('#fff4dd') },
  szum: { value: null }
};

// Bezszwowa tekstura szumu: cztery różne wzory w kanałach R, G, B, A. Z niej shader bierze plamy trawy, chmury i fale.
export function teksturaSzumu() {
  if (POKRETLA.szum.value) return POKRETLA.szum.value;
  const N = 128, T = new Uint8Array(N * N * 4), los = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  const oktawa = (x, y, siatka, z) => {
    const u = x / N * siatka, v = y / N * siatka, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, s = t => t * t * (3 - 2 * t), w = (p, q) => los(((p % siatka) + siatka) % siatka + (((q % siatka) + siatka) % siatka) * 57 + z * 1013);
    const A = w(i, j) + (w(i + 1, j) - w(i, j)) * s(a), B = w(i, j + 1) + (w(i + 1, j + 1) - w(i, j + 1)) * s(a); return A + (B - A) * s(b);
  };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (let k = 0; k < 4; k++) {
    const g = [4, 5, 7, 16][k]; let v = 0, a = 0.55, suma = 0; for (let o = 0; o < 3; o++) { v += oktawa(x, y, g << o, k * 7 + o) * a; suma += a; a *= 0.5; }
    T[(y * N + x) * 4 + k] = Math.max(0, Math.min(255, (v / suma - 0.5) * 1.5 * 255 + 128));
  }
  const t = new THREE.DataTexture(T, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return POKRETLA.szum.value = t;
}

// Dokłada do zwykłego materiału Three.js kołysanie na wietrze i cienie chmur (kilka linijek GLSL w odpowiednich miejscach)
export function ozyw(material, klucz, dodatki) {
  teksturaSzumu();
  material.onBeforeCompile = s => {
    for (const k of Object.keys(POKRETLA)) s.uniforms['u_' + k] = POKRETLA[k];
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float wiatr; uniform float u_czas, u_wiatr; varying vec3 vSwiat; varying float vGora;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        if (wiatr > 0.0) { float fz = u_czas * 1.7 + position.x * 0.7 + position.z * 0.5; transformed.x += wiatr * u_wiatr * (0.7 + sin(fz) + 0.4 * sin(fz * 2.3 + position.z)); transformed.z += wiatr * u_wiatr * 0.5 * cos(fz * 0.8); }
        vSwiat = (modelMatrix * vec4(transformed, 1.0)).xyz; vGora = normal.y;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSwiat; varying float vGora; uniform sampler2D u_szum; uniform float u_czas, u_chmury, u_bialo, u_mokro, u_deszcz; uniform vec3 u_slonce, u_slonceKolor;\n' + CHMURY)
      .replace('#include <color_fragment>', '#include <color_fragment>\n#ifndef BEZ_SNIEGU\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.91, 0.96), u_bialo * smoothstep(0.45, 0.85, vGora) * step(0.08, vSwiat.y));\n#endif')
      .replace('#include <opaque_fragment>', 'outgoingLight *= cienChmur(vSwiat.xz);\n#include <opaque_fragment>');
    if (dodatki) dodatki(s);
  };
  material.customProgramCacheKey = () => 'k2-' + klucz;
  return material;
}
const CHMURY = `float cienChmur(vec2 p) { float c = texture2D(u_szum, p * 0.016 + vec2(u_czas * 0.006, u_czas * 0.0025)).r; return 1.0 - u_chmury * smoothstep(0.48, 0.72, c); }`;

export const MATERIAL = {
  bryla: ozyw(new THREE.MeshLambertMaterial({ vertexColors: true }), 'bryla', s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= 0.88 + 0.24 * texture2D(u_szum, vSwiat.xz * 0.55 + vSwiat.y * vec2(0.37, 0.61)).a;'); }),   // delikatna faktura: liście, tynk, kamień
  // źdźbło ma być jasne z obu stron, więc wyłączamy odwracanie normalnej na „tyle” trójkąta
  trawa: ozyw(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 'trawa', s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);'); }),
  swiecacy: new THREE.MeshBasicMaterial({ vertexColors: true }),
  szyba: new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#ffc060', emissiveIntensity: 0 })   // okna i lampy: wieczorem scena podnosi emissiveIntensity
};

// Kostka 1×1×1 o zaokrąglonych krawędziach – dla efektów walki, które rysują setki drobinek naraz (InstancedMesh)
export const KOSTKA = (() => { const B = bryly({ calosc: true }); B.add(0, 0, 0, 1, 1, 1, '#ffffff', { r: 0.2 }); const g = B.build(null)[0].geometry; g.deleteAttribute('color'); g.deleteAttribute('wiatr'); return g; })();
