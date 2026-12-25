// =====================================================================
// RZEŹBA – gładkie, zaokrąglone modele 3D (Kulfony od wersji z „nowym wyglądem”).
//
// Skąd bierze się kształt? Nie rysujemy ścianek ręcznie. Mówimy tylko: „tu kula, tu walec, sklej je miękko”.
//  1) POLE ODLEGŁOŚCI (ang. signed distance field): funkcja, która dla punktu mówi, jak daleko jest do
//     powierzchni (minus = w środku). Dwie kule łączymy „miękkim minimum” – wychodzi jak z plasteliny.
//  2) SIATKA: przestrzeń dzielimy na małe kostki i tam, gdzie pole zmienia znak, kładziemy ściankę
//     (metoda „surface nets”). Karta graficzna dostaje zwykłe trójkąty.
//  3) KOLOR siedzi w wierzchołkach: bierzemy go z najbliższego kształtu, a w zakamarkach przyciemniamy
//     (cień kontaktowy), dzięki czemu widać głębię nawet bez dodatkowych świateł.
// Drobne, ostre rzeczy (oczy, nos, pazurki, kolce) to osobne bryły dołożone do TEJ SAMEJ siatki,
// więc cały Kulfon to nadal jedno polecenie rysowania („draw call”).
//
// Osie: x w bok, y do góry (0 = ziemia), z do przodu (pyszczek patrzy w +z). Kulfon ma ok. 1 jednostkę.
// =====================================================================
import * as THREE from '../../vendor/three/three.module.js';

const RAD = Math.PI / 180;
const kolory = new Map();
const rgb = k => { if (Array.isArray(k)) return k; if (!kolory.has(k)) { const c = new THREE.Color(k); kolory.set(k, [c.r, c.g, c.b]); } return kolory.get(k); };
// mieszanka dwóch kolorów, q = 0…1; ciemniej/jasniej – to samo z czernią i bielą
export const mieszaj = (a, b, q) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), q).getHexString();
export const ciemniej = (a, q = 0.3) => mieszaj(a, '#181020', q);
export const jasniej = (a, q = 0.3) => mieszaj(a, '#ffffff', q);
const trzy = r => Array.isArray(r) ? r : [r, r, r];
const smin = (a, b, k) => { if (k <= 0) return Math.min(a, b); const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * k * 0.25; };

export function rzezba({ komorka = 0.032 } = {}) {
  const K = [], plamy = [], malarze = [];                 // kształty, plamy koloru, funkcje malujące
  const P = [], N = [], C = [], S = [], I = [];           // drobne bryły: punkty, normalne, kolory, świecenie, trójkąty

  // ---------------------------------------------------------------- kształty miękkie
  const obrot = rot => { if (!rot) return null; const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rot[0] * RAD, rot[1] * RAD, rot[2] * RAD)).transpose().elements; return [m[0], m[4], m[8], m[1], m[5], m[9], m[2], m[6], m[10]]; };
  const dodaj = (fn, kolor, o) => { K.push({ fn, kolor: rgb(kolor), o: !!o.o, s: o.s === undefined ? 0.05 : o.s, sw: o.sw || 0, minus: !!o.minus, mal: o.mal }); return r; };
  function elipsoida([cx, cy, cz], prom, rot) {
    const [a, b, c] = trzy(prom), m = obrot(rot), a1 = 1 / a, b1 = 1 / b, c1 = 1 / c, mini = Math.min(a, b, c);
    return (x, y, z) => {
      x -= cx; y -= cy; z -= cz;
      if (m) { const X = m[0] * x + m[1] * y + m[2] * z, Y = m[3] * x + m[4] * y + m[5] * z; z = m[6] * x + m[7] * y + m[8] * z; x = X; y = Y; }
      const u = x * a1, v = y * b1, w = z * c1, k0 = Math.sqrt(u * u + v * v + w * w); if (k0 < 0.02) return -mini;
      const uu = u * a1, vv = v * b1, ww = w * c1; return k0 * (k0 - 1) / Math.sqrt(uu * uu + vv * vv + ww * ww);
    };
  }
  function walec([ax, ay, az], [bx, by, bz], r1, r2) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, l = 1 / (dx * dx + dy * dy + dz * dz || 1e-9);
    return (x, y, z) => { x -= ax; y -= ay; z -= az; const t = Math.max(0, Math.min(1, (x * dx + y * dy + z * dz) * l)), u = x - t * dx, v = y - t * dy, w = z - t * dz; return Math.sqrt(u * u + v * v + w * w) - r1 - (r2 - r1) * t; };
  }
  function skrzynka([cx, cy, cz], [a, b, c], zaokr, rot) {
    const m = obrot(rot);
    return (x, y, z) => {
      x -= cx; y -= cy; z -= cz;
      if (m) { const X = m[0] * x + m[1] * y + m[2] * z, Y = m[3] * x + m[4] * y + m[5] * z; z = m[6] * x + m[7] * y + m[8] * z; x = X; y = Y; }
      const u = Math.abs(x) - a + zaokr, v = Math.abs(y) - b + zaokr, w = Math.abs(z) - c + zaokr, U = Math.max(u, 0), V = Math.max(v, 0), W = Math.max(w, 0);
      return Math.sqrt(U * U + V * V + W * W) + Math.min(Math.max(u, v, w), 0) - zaokr;
    };
  }
  const krzywa = (pkt, n) => { const c = new THREE.CatmullRomCurve3(pkt.map(p => new THREE.Vector3(...p))); return c.getPoints(n); };

  // Odległość od całej bryły. lista = tylko kształty, które mogą tu coś znaczyć (przyspieszenie).
  function pole(x, y, z, lista = K) {
    let d = 9; const ax = Math.abs(x);
    for (let i = 0; i < lista.length; i++) { const k = lista[i], q = k.fn(k.o ? ax : x, y, z); d = k.minus ? -smin(-d, q, k.s) : smin(d, q, k.s); }
    return d;
  }
  const normalna = (x, y, z, lista, e = 0.006) => {
    const a = pole(x + e, y - e, z - e, lista), b = pole(x - e, y - e, z + e, lista), c = pole(x - e, y + e, z - e, lista), d = pole(x + e, y + e, z + e, lista);
    const n = [a - b - c + d, -a - b + c + d, -a + b - c + d], l = Math.hypot(...n) || 1; return [n[0] / l, n[1] / l, n[2] / l];
  };

  // ---------------------------------------------------------------- drobne bryły
  const drobno = komorka < 0.035, gKula = drobno ? new THREE.SphereGeometry(1, 14, 10) : new THREE.SphereGeometry(1, 9, 6), gKulaDuza = drobno ? new THREE.SphereGeometry(1, 26, 14) : new THREE.SphereGeometry(1, 16, 8), gStozek = new THREE.ConeGeometry(1, 1, drobno ? 9 : 6).translate(0, 0.5, 0), gPudlo = new THREE.BoxGeometry(1, 1, 1);
  function wklej(geo, macierz, kolor, sw = 0, lustro = false) {
    const baza = P.length / 3, p = geo.attributes.position, n = geo.attributes.normal, nm = new THREE.Matrix3().getNormalMatrix(macierz), v = new THREE.Vector3(), c = rgb(kolor), z = lustro ? -1 : 1;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(macierz); P.push(v.x * z, v.y, v.z);
      v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x * z, v.y, v.z); C.push(...c); S.push(sw);
    }
    const ix = geo.index ? geo.index.array : [...Array(p.count).keys()];
    for (let i = 0; i < ix.length; i += 3) lustro ? I.push(baza + ix[i], baza + ix[i + 2], baza + ix[i + 1]) : I.push(baza + ix[i], baza + ix[i + 1], baza + ix[i + 2]);
  }
  const obie = (geo, m, kolor, o = {}) => { wklej(geo, m, kolor, o.sw); if (o.o) wklej(geo, m, kolor, o.sw, true); };
  const GORA = new THREE.Vector3(0, 1, 0), PRZOD = new THREE.Vector3(0, 0, 1);
  const W3 = p => new THREE.Vector3(...p);

  const r = {
    zly: 0, powieka: '#303030',   // ustawia je kulfony3d.js: starsze formy patrzą groźniej
    get ksztalty() { return K.length; }, pole,
    // kula/jajko: środek, promień (albo trzy promienie). Opcje: o = także lustrzane odbicie, rot = obrót w stopniach, s = jak miękko sklejać, sw = świeci (0…1), mal = funkcja koloru tylko dla tego kształtu
    kula: (c, prom, kolor, o = {}) => dodaj(elipsoida(c, prom, o.rot), kolor, o),
    walec: (a, b, r1, r2, kolor, o = {}) => dodaj(walec(a, b, r1, r2), kolor, o),
    pudlo: (c, pol, kolor, o = {}) => dodaj(skrzynka(c, pol, o.zaokr === undefined ? 0.03 : o.zaokr, o.rot), kolor, o),
    // wygięty walec przez kilka punktów (ogon, macka, trąba, róg); r1 → r2 = grubość na początku i końcu
    waz(pkt, r1, r2, kolor, o = {}) {
      const n = o.n || 5, L = krzywa(pkt, n), f = [];
      for (let i = 0; i < n; i++) f.push(walec(L[i].toArray(), L[i + 1].toArray(), r1 + (r2 - r1) * i / n, r1 + (r2 - r1) * (i + 1) / n));
      return dodaj((x, y, z) => { let d = 9; for (let i = 0; i < n; i++) { const q = f[i](x, y, z); if (q < d) d = q; } return d; }, kolor, o);
    },
    ksztalt: (fn, kolor, o = {}) => dodaj(fn, kolor, o),   // własna funkcja odległości (x, y, z) → liczba
    wytnij: (c, prom, kolor, o = {}) => dodaj(elipsoida(c, prom, o.rot), kolor, { s: 0.02, ...o, minus: true }),
    // plama = sam kolor (brzuszek, łatka, rumieniec); q = krycie, m = miękkość brzegu
    plama(c, prom, kolor, o = {}) { plamy.push({ fn: elipsoida(c, prom, o.rot), kolor: rgb(kolor), o: !!o.o, q: o.q === undefined ? 1 : o.q, m: o.m || 0.018, sw: o.sw }); return r; },
    maluj(fn) { malarze.push(fn); return r; },            // fn(x, y, z, normalna) → [kolor, krycie] albo null
    // punkt na powierzchni: patrząc od przodu (x, y) albo z góry (x, z)
    naPrzodzie(x, y, z0 = 1.1) { let z = z0; for (let i = 0; i < 90; i++) { const d = pole(x, y, z); if (d < 0.002) break; z -= Math.max(0.004, d * 0.7); if (z < -1) return null; } return [x, y, z]; },
    naGorze(x, z, y0 = 1.9) { let y = y0; for (let i = 0; i < 120; i++) { const d = pole(x, y, z); if (d < 0.002) break; y -= Math.max(0.004, d * 0.7); if (y < 0) return null; } return [x, y, z]; },
    granice,
    normalna: p => normalna(p[0], p[1], p[2], K),

    // ---- ostre drobiazgi (po kształtach, bo szukają powierzchni)
    dKula(c, prom, kolor, o = {}) { const e = o.rot ? new THREE.Euler(o.rot[0] * RAD, o.rot[1] * RAD, o.rot[2] * RAD) : new THREE.Euler(); obie(Math.max(...trzy(prom)) > 0.15 ? gKulaDuza : gKula, new THREE.Matrix4().compose(W3(c), new THREE.Quaternion().setFromEuler(e), W3(trzy(prom))), kolor, o); return r; },
    dStozek(a, b, grub, kolor, o = {}) { const v = W3(b).sub(W3(a)), l = v.length(); obie(gStozek, new THREE.Matrix4().compose(W3(a), new THREE.Quaternion().setFromUnitVectors(GORA, v.normalize()), new THREE.Vector3(grub, l, o.plaski ? grub * o.plaski : grub)), kolor, o); return r; },
    dPudlo(c, pol, kolor, o = {}) { const e = o.rot ? new THREE.Euler(o.rot[0] * RAD, o.rot[1] * RAD, o.rot[2] * RAD) : new THREE.Euler(); obie(gPudlo, new THREE.Matrix4().compose(W3(c), new THREE.Quaternion().setFromEuler(e), W3(trzy(pol).map(v => v * 2))), kolor, o); return r; },
    dRurka(pkt, grub, kolor, o = {}) { obie(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pkt.map(W3)), drobno ? o.n || 8 : Math.ceil((o.n || 8) * 0.6), grub, drobno ? 5 : 4), new THREE.Matrix4(), kolor, o); return r; },
    dPierscien(c, R, grub, kolor, o = {}) { const e = new THREE.Euler(...(o.rot || [90, 0, 0]).map(v => v * RAD)); obie(new THREE.TorusGeometry(R, grub, drobno ? 6 : 4, drobno ? 20 : 14), new THREE.Matrix4().compose(W3(c), new THREE.Quaternion().setFromEuler(e), new THREE.Vector3(1, 1, 1)), kolor, o); return r; },
    // naklejka: spłaszczona kula przyklejona do powierzchni od przodu
    naklejka(x, y, rx, ry, kolor, o = {}) {
      const p = r.naPrzodzie(x, y, o.z0); if (!p) return r; const n = W3(r.normalna(p)); if (o.prosto) n.lerp(PRZOD, o.prosto).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(PRZOD, n), m = new THREE.Matrix4().compose(W3(p).addScaledVector(n, o.wys || 0), q.multiply(new THREE.Quaternion().setFromAxisAngle(PRZOD, (o.kat || 0) * RAD)), new THREE.Vector3(rx, ry, o.gr || Math.min(rx, ry) * 0.5));
      obie(gKula, m, kolor, o); return r;
    },
    // okrągła łatka przyklejona do najbliższego miejsca na powierzchni (kropki biedronki, plamki)
    kropka(c, R, kolor, o = {}) {
      let p = c; for (let i = 0; i < 6; i++) { const d = pole(...p), n = normalna(...p, K); p = p.map((v, j) => v - n[j] * d); }
      obie(gKula, new THREE.Matrix4().compose(W3(p), new THREE.Quaternion().setFromUnitVectors(PRZOD, W3(normalna(...p, K))), new THREE.Vector3(R, R, o.gr || R * 0.22)), kolor, o); return r;
    },
    // Para oczu: ciemne, błyszczące, z kolorową tęczówką i dwoma refleksami. Opcje: teczowka, bialko (kolor białka), zly (skośna powieka), kat
    oczy(x, y, R, o = {}) {
      const p = r.naPrzodzie(x, y, o.z0); if (!p) return r;
      const n = W3(r.normalna(p)).lerp(PRZOD, o.prosto === undefined ? 0.45 : o.prosto).normalize(), q = new THREE.Quaternion().setFromUnitVectors(PRZOD, n), ry = R * (o.wysokie || 1.22), srodek = W3(p);
      const kawalek = (dx, dy, dz, a, b, c, kol, sw = 0) => obie(gKula, new THREE.Matrix4().compose(new THREE.Vector3(dx, dy, dz).applyQuaternion(q).add(srodek), q, new THREE.Vector3(a, b, c)), kol, { o: o.o !== false, sw });
      let g = 0;
      if (o.bialko) { kawalek(0, 0, 0, R * 1.35, ry * 1.25, R * 0.5, o.bialko, 0.1); g = R * 0.2; }
      kawalek(0, 0, g, R, ry, R * 0.55, o.kolor || '#16141f');
      if (o.teczowka) kawalek(0, -ry * 0.4, g + R * 0.2, R * 0.62, ry * 0.42, R * 0.34, o.teczowka, 0.3);
      kawalek(-R * 0.3, ry * 0.42, g + R * 0.4, R * 0.34, ry * 0.3, R * 0.2, '#ffffff', 0.8);
      kawalek(R * 0.34, -ry * 0.42, g + R * 0.42, R * 0.15, ry * 0.13, R * 0.12, '#ffffff', 0.7);
      const zly = o.zly === undefined ? r.zly : o.zly;
      if (zly) {   // starsze formy patrzą groźniej: powieka schodzi skośnie do nosa
        const m = new THREE.Matrix4().compose(new THREE.Vector3(0, ry * 0.92, R * 0.28).applyQuaternion(q).add(srodek), q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(PRZOD, zly * RAD)), new THREE.Vector3(R * 1.35, ry * 0.42, R * 0.62));
        obie(gKula, m, o.powieka || r.powieka, { o: o.o !== false });
      }
      return r;
    },
    // Kreska po powierzchni (uśmiech, brew, pręga): punkty [x, y] rzutowane od przodu
    kreska(pkt, grub, kolor, o = {}) {
      const L = new THREE.CatmullRomCurve3(pkt.map(p => new THREE.Vector3(p[0], p[1], 0))).getPoints(o.n || 8).map(v => r.naPrzodzie(v.x, v.y, o.z0)).filter(Boolean);
      return L.length > 1 ? r.dRurka(L, grub, kolor, { ...o, n: L.length * 2 }) : r;
    },
    usmiech(x, y, w, h, o = {}) { return r.kreska([[x - w, y + h], [x - w * 0.5, y + h * 0.15], [x, y], [x + w * 0.5, y + h * 0.15], [x + w, y + h]], o.gr || 0.009, o.kolor || '#2a1a24', o); },

    // ---------------------------------------------------------------- gotowa siatka
    siatka() {
      const p = [], nn = [], cc = [], ss = [], ix = [];
      if (K.length) powierzchnia(p, nn, cc, ss, ix);
      const baza = p.length / 3; for (const i of I) ix.push(i + baza);
      const g = new THREE.BufferGeometry(), F = (a, b) => { const t = new Float32Array(a.length + b.length); t.set(a); t.set(b, a.length); return t; };
      g.setAttribute('position', new THREE.BufferAttribute(F(p, P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(F(nn, N), 3));
      g.setAttribute('color', new THREE.BufferAttribute(F(cc, C), 3)); g.setAttribute('swiec', new THREE.BufferAttribute(F(ss, S), 1));
      g.setIndex(ix); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
    }
  };

  function granice() {   // sześcian zawierający bryłę: szukamy zgrubnie, gdzie pole jest blisko zera
    const m = [9, 9, 9], M = [-9, -9, -9], h = 0.1;
    for (let x = -1.5; x <= 1.5; x += h) for (let y = -0.2; y <= 2; y += h) for (let z = -1.6; z <= 1.6; z += h) if (pole(x, y, z) < h) { m[0] = Math.min(m[0], x); m[1] = Math.min(m[1], y); m[2] = Math.min(m[2], z); M[0] = Math.max(M[0], x); M[1] = Math.max(M[1], y); M[2] = Math.max(M[2], z); }
    return [m.map(v => v - h), M.map(v => v + h)];
  }

  function powierzchnia(p, nn, cc, ss, ix) {
    const h = komorka, B = 6, [m, M] = granice(), n = [0, 1, 2].map(i => Math.ceil((M[i] - m[i]) / h / B) * B);
    const sx = n[0] + 1, sy = n[1] + 1, sz = n[2] + 1, sxy = sx * sy, pol = new Float32Array(sxy * sz).fill(1);
    const przek = h * B * 0.87, listy = new Map();
    // kostki po B×B×B komórek: daleko od powierzchni nic nie liczymy, blisko – tylko z kształtami, które są w pobliżu
    for (let c = 0; c < n[2]; c += B) for (let b = 0; b < n[1]; b += B) for (let a = 0; a < n[0]; a += B) {
      const X = m[0] + (a + B / 2) * h, Y = m[1] + (b + B / 2) * h, Z = m[2] + (c + B / 2) * h, d = pole(X, Y, Z);
      if (Math.abs(d) > przek * 1.7 + 0.03) { if (d < 0) for (let k = 0; k <= B; k++) for (let j = 0; j <= B; j++) for (let i = 0; i <= B; i++) pol[(a + i) + (b + j) * sx + (c + k) * sxy] = -1; continue; }
      const L = K.filter(q => q.minus || q.fn(q.o ? Math.abs(X) : X, Y, Z) < Math.max(d, 0) + przek * 2.2 + q.s);
      listy.set((a / B) + (b / B) * 1000 + (c / B) * 1e6, L);
    }
    for (const [klucz, L] of listy) {
      const a = (klucz % 1000) * B, b = (Math.floor(klucz / 1000) % 1000) * B, c = Math.floor(klucz / 1e6) * B;
      for (let k = 0; k <= B; k++) for (let j = 0; j <= B; j++) for (let i = 0; i <= B; i++) pol[(a + i) + (b + j) * sx + (c + k) * sxy] = pole(m[0] + (a + i) * h, m[1] + (b + j) * h, m[2] + (c + k) * h, L);
    }
    // wierzchołek w każdej komórce, przez którą przechodzi powierzchnia
    const nr = new Int32Array(sxy * sz).fill(-1), rogi = [0, 1, sx, sx + 1, sxy, sxy + 1, sxy + sx, sxy + sx + 1], KR = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    for (const [klucz, L] of listy) {
      const a = (klucz % 1000) * B, b = (Math.floor(klucz / 1000) % 1000) * B, c = Math.floor(klucz / 1e6) * B;
      for (let k = c; k < c + B; k++) for (let j = b; j < b + B; j++) for (let i = a; i < a + B; i++) {
        const id = i + j * sx + k * sxy; let maska = 0; for (let q = 0; q < 8; q++) if (pol[id + rogi[q]] < 0) maska |= 1 << q;
        if (!maska || maska === 255) continue;
        let x = 0, y = 0, z = 0, ile = 0;
        for (const [e, f] of KR) { const u = pol[id + rogi[e]], v = pol[id + rogi[f]]; if ((u < 0) === (v < 0)) continue; const t = u / (u - v); x += (e & 1) + ((f & 1) - (e & 1)) * t; y += (e >> 1 & 1) + ((f >> 1 & 1) - (e >> 1 & 1)) * t; z += (e >> 2) + ((f >> 2) - (e >> 2)) * t; ile++; }
        x = m[0] + (i + x / ile) * h; y = m[1] + (j + y / ile) * h; z = m[2] + (k + z / ile) * h;
        const N0 = normalna(x, y, z, L), d = pole(x, y, z, L); if (Math.abs(d) < h) { x -= N0[0] * d; y -= N0[1] * d; z -= N0[2] * d; }   // dociągnij do powierzchni
        nr[id] = p.length / 3; p.push(x, y, z); nn.push(...N0); koloruj(x, y, z, N0, L, cc, ss);
      }
    }
    const sciana = (a, b, c, d, odwrot) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; odwrot ? ix.push(a, b, c, a, c, d) : ix.push(a, c, b, a, d, c); };
    for (let k = 1; k < n[2]; k++) for (let j = 1; j < n[1]; j++) for (let i = 1; i < n[0]; i++) {
      const id = i + j * sx + k * sxy, u = pol[id] < 0;
      if (nr[id] < 0 && nr[id - 1] < 0 && nr[id - sx] < 0 && nr[id - sxy] < 0) continue;
      if (u !== pol[id + 1] < 0) sciana(nr[id], nr[id - sx], nr[id - sx - sxy], nr[id - sxy], u);
      if (u !== pol[id + sx] < 0) sciana(nr[id], nr[id - sxy], nr[id - sxy - 1], nr[id - 1], u);
      if (u !== pol[id + sxy] < 0) sciana(nr[id], nr[id - 1], nr[id - 1 - sx], nr[id - sx], u);
    }
  }

  function koloruj(x, y, z, n, L, cc, ss) {
    const ax = Math.abs(x); let mini = 9; const D = L.map(k => { const d = k.minus ? Math.abs(k.fn(k.o ? ax : x, y, z)) : k.fn(k.o ? ax : x, y, z); if (d < mini) mini = d; return d; });
    let R = 0, G = 0, B = 0, W = 0, sw = 0;
    L.forEach((k, i) => { const w = Math.exp(-(D[i] - mini) / 0.007); if (w < 0.01) return; const q = k.mal ? rgb(k.mal(x, y, z)) : k.kolor; R += q[0] * w; G += q[1] * w; B += q[2] * w; sw += k.sw * w; W += w; });
    R /= W; G /= W; B /= W; sw /= W;
    const naloz = (k, q) => { R += (k[0] - R) * q; G += (k[1] - G) * q; B += (k[2] - B) * q; };
    for (const k of plamy) { const d = k.fn(k.o ? ax : x, y, z), q = Math.max(0, Math.min(1, 0.5 - d / k.m / 2)) * k.q; if (q > 0) { naloz(k.kolor, q); if (k.sw !== undefined) sw += (k.sw - sw) * q; } }
    for (const f of malarze) { const w = f(x, y, z, n); if (w) { naloz(rgb(w[0]), w[1] === undefined ? 1 : w[1]); if (w[2] !== undefined) sw += (w[2] - sw) * (w[1] === undefined ? 1 : w[1]); } }
    // cień kontaktowy: jeśli tuż nad powierzchnią znowu jest ciało, to zakamarek
    const c1 = pole(x + n[0] * 0.05, y + n[1] * 0.05, z + n[2] * 0.05, L), c2 = pole(x + n[0] * 0.13, y + n[1] * 0.13, z + n[2] * 0.13);
    let j = 1 - Math.max(0, 0.05 - c1) * 5 - Math.max(0, 0.13 - c2) * 2.6; j = Math.max(0.42, j) * (0.9 + 0.14 * Math.min(1, y)); j += (1 - j) * sw;
    cc.push(R * j, G * j, B * j); ss.push(sw);
  }
  return r;
}

// Wspólny materiał wszystkich Kulfonów: miękki połysk + jasna obwódka na krawędziach (jak światło zza pleców).
export function materialKulfonow(o = {}) {
  const m = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 28, specular: '#3a3a3a', ...o });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float swiec; varying float vSwiec;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSwiec = swiec;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vSwiec;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float brzeg = 1.0 - max(0.0, dot(normalize(normal), normalize(vViewPosition)));
        totalEmissiveRadiance += diffuseColor.rgb * vSwiec * 0.55 + mix(diffuseColor.rgb, vec3(1.0), 0.35) * brzeg * brzeg * brzeg * 0.28;`);
  };
  return m;
}
