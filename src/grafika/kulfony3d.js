// =====================================================================
// KULFONY 3D – wybiera model Kulfona, dokłada ozdobę ewolucji i pilnuje pamięci.
//
//  modelKulfona(szablon, paleta, rozmiar, { gatunek, dokladnie }) → gotowa siatka (1 polecenie rysowania)
//
// Jak dodać wygląd nowego Kulfona?
//  • nic nie rób  → powstanie „nadmuchany” model z jego obrazka 16×16 (funkcja zObrazka niżej),
//  • albo dopisz funkcję w modele-zwierzaki.js / modele-inne.js pod nazwą szablonu lub gatunku.
// =====================================================================
import * as THREE from '../../vendor/three/three.module.js';
import { TPL } from '../dane/szablony.js';
import { rzezba, materialKulfonow, mieszaj, ciemniej, jasniej } from './rzezba.js';
import { Z, plomyk, lisc } from './modele-zwierzaki.js';
import { I } from './modele-inne.js';

const o = 1, MODELE = { ...I, ...Z };
export const maModel = (szablon, gatunek) => !!(MODELE[gatunek] || MODELE[szablon.split('~')[0]]);

// ---------------------------------------------------------------- ozdoby ewolucji (na czubku głowy; forma 3 = większa)
const OZDOBY3D = {
  rogi(r, [x, y, z], duza, k) { const q = duza ? 1.5 : 1, k2 = ciemniej(k, 0.35); r.dStozek([x + 0.1, y - 0.045, z], [x + 0.17 * q, y + 0.09 * q, z - 0.02], 0.045 * q, k, { o }); r.dStozek([x + 0.155 * q, y + 0.055 * q, z - 0.016], [x + 0.15 * q, y + 0.2 * q, z + 0.03], 0.032 * q, k2, { o }); },
  korona(r, [x, y, z], duza, k, klejnot) {
    const R = duza ? 0.15 : 0.12, h = duza ? 0.15 : 0.1, zl = '#f8c830'; r.dPierscien([x, y + 0.01, z], R, 0.026, zl, { rot: [82, 0, 0], sw: 0.15 });
    for (let i = 0; i < 7; i++) { const u = i / 7 * Math.PI * 2 + Math.PI / 2, X = x + Math.cos(u) * R, Z0 = z + Math.sin(u) * R; r.dStozek([X, y, Z0], [x + Math.cos(u) * R * 1.22, y + h, z + Math.sin(u) * R * 1.22], 0.042, zl, { sw: 0.15 }); r.dKula([x + Math.cos(u) * R * 1.22, y + h, z + Math.sin(u) * R * 1.22], 0.021, i % 2 ? klejnot : '#ffffff', { sw: 0.3 }); }
    r.dKula([x, y + 0.03, z + R * 1.05 + 0.035], [0.034, 0.038, 0.02], '#e83050', { sw: 0.35 });
  },
  plomien(r, [x, y, z], duza, k) { plomyk(r, [x, y - 0.04, z], duza ? 0.42 : 0.32, k); for (const s of [-1, 1]) plomyk(r, [x + s * 0.1, y - 0.06, z - 0.02], duza ? 0.27 : 0.19, k, { kat: s * 0.03 }); if (duza) plomyk(r, [x, y - 0.12, z - 0.14], 0.3, k); },
  kolce(r, [x, y, z], duza, k) { const n = duza ? 6 : 4; for (let i = 0; i < n; i++) { const p = r.naGorze(x, z + 0.06 - i * 0.09); if (!p) continue; const w = (duza ? 0.17 : 0.12) * (1 - Math.abs(i - 1) * 0.1); for (const s of [0, 0.11]) { const q = s ? r.naGorze(x + s, z + 0.02 - i * 0.09) : p; if (q) r.dStozek([q[0], q[1] - 0.03, q[2]], [q[0] * 1.25, q[1] + w * (s ? 0.75 : 1), q[2] - w * 0.35], 0.04, i % 2 ? k : jasniej(k, 0.15), { o: s ? 1 : 0 }); } } },
  czulki(r, [x, y, z], duza, k) { const q = duza ? 1.35 : 1.1; r.dRurka([[x + 0.06, y - 0.03, z], [x + 0.1 * q, y + 0.13 * q, z + 0.03], [x + 0.2 * q, y + 0.2 * q, z + 0.09]], 0.014, '#38303c', { o }); r.dKula([x + 0.2 * q, y + 0.2 * q, z + 0.09], 0.042 * q, k, { o, sw: 0.35 }); },
  liscie(r, [x, y, z], duza, k) {
    if (duza) {   // małe drzewko na głowie
      r.dRurka([[x, y - 0.04, z], [x + 0.01, y + 0.13, z]], 0.032, '#7a5230', { n: 3 }); for (const [a, b, c, q] of [[0, 0.25, 0, 0.125], [0.11, 0.18, 0.03, 0.085], [-0.11, 0.19, 0, 0.09], [0.02, 0.2, 0.1, 0.075], [0, 0.2, -0.09, 0.08]]) r.dKula([x + a, y + b, z + c], q, a > 0.05 ? jasniej(k, 0.2) : k); for (const [a, b, c] of [[0.05, 0.31, 0.09], [-0.09, 0.25, 0.07], [0.14, 0.2, 0.09]]) r.dKula([x + a, y + b, z + c], 0.022, '#f05060', { sw: 0.2 });
    } else { r.dRurka([[x, y - 0.03, z], [x, y + 0.05, z]], 0.018, ciemniej(k), { n: 2 }); lisc(r, [x, y + 0.03, z], 0.2, k, 58); lisc(r, [x, y + 0.04, z], 0.17, jasniej(k, 0.12), 18); }
  },
  pletwa(r, [x, y, z], duza, k) { const n = duza ? 5 : 4; for (let i = 0; i < n; i++) { const h = [0.17, 0.2, 0.15, 0.1, 0.07][i] * (duza ? 1.3 : 1), p = r.naGorze(x, z + 0.07 - i * 0.075); if (p) r.dKula([p[0], p[1] + h * 0.35, p[2] - h * 0.18], [0.022, h * 0.62, 0.062], i % 2 ? jasniej(k, 0.25) : k, { rot: [-26 - i * 9, 0, 0], sw: 0.1 }); } },
  grzywa(r, [x, y, z], duza, k) { const L = [[0, 0.17, 0.06, 0], [0.055, 0.13, 0.04, 1], [-0.055, 0.13, 0.04, 1], [0, 0.15, -0.05, 0], [0.09, 0.09, -0.03, 1], [-0.09, 0.09, -0.03, 1]]; for (const [a, h, c, j] of L) { const p = r.naGorze(x + a, z + c); if (p) r.dStozek([p[0], p[1] - 0.04, p[2]], [p[0] + a * 0.9, p[1] + h * (duza ? 1.4 : 1), p[2] - 0.1], 0.052, j ? ciemniej(k, 0.15) : k); } }
};

// ---------------------------------------------------------------- model zapasowy: „nadmuchany” obrazek 16×16
// Im dalej piksel leży od brzegu obrazka, tym grubsza bryła w tym miejscu – z płaskiego rysunku robi się poduszka.
function zObrazka(r, tpl, pal) {
  const W = Math.max(...tpl.map(w => w.length)), H = Math.max(16, tpl.length), kol = { w: '#ffffff', a: pal[0], b: pal[1], c: pal[2], d: pal[3] || '#404060', h: pal[4] || '#583818' };
  const zn = (x, y) => (tpl[y] || '')[x] || '.', pelne = (x, y) => zn(x, y) !== '.', D = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let m = 9; if (pelne(x, y)) { for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) if (!pelne(x + i, y + j)) m = Math.min(m, Math.hypot(i, j)); } else { for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) if (pelne(x + i, y + j)) m = Math.min(m, Math.hypot(i, j)); m = 1 - m; } D.push(m); }
  const probka = (u, v) => { const x = Math.max(0, Math.min(W - 1.001, u)), y = Math.max(0, Math.min(H - 1.001, v)), i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, q = (m, n) => D[Math.min(H - 1, j + n) * W + Math.min(W - 1, i + m)]; const poza = Math.hypot(u - x, v - y); return (q(0, 0) * (1 - a) + q(1, 0) * a) * (1 - b) + (q(0, 1) * (1 - a) + q(1, 1) * a) * b - poza; };
  const doPx = (x, y) => [x * 16 + W / 2 - 0.5, H - 0.5 - y * 16];
  r.ksztalt((x, y, z) => { const d = probka(...doPx(x, y)) - 0.35; return d > 0 ? (Math.abs(z) - Math.sqrt(d) * 0.115) * 0.55 : Math.hypot(d / 16, z); }, pal[0], { s: 0 });
  const kolorPx = (x, y) => { for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [2, 0], [-2, 0], [0, 2]]) { const c = zn(x + i, y + j); if (kol[c] && c !== 'w') return kol[c]; } return pal[0]; };
  r.maluj((x, y, z) => { const [u, v] = doPx(x, y); return [z < -0.03 && zn(Math.round(u), Math.round(v)) !== 'a' && v > 4 ? mieszaj(pal[0], kolorPx(Math.round(u), Math.round(v)), 0.3) : kolorPx(Math.round(u), Math.round(v)), 1]; });
  // oczy: biały piksel w górnej części, obok (albo pod) czarnym
  for (let y = 0; y < H * 0.75; y++) for (let x = 0; x < W; x++) if (zn(x, y) === 'w' && zn(x - 1, y) !== 'w' && zn(x, y - 1) !== 'w' && [[1, 0], [-1, 0], [0, 1]].some(([i, j]) => zn(x + i, y + j) === 'k')) r.oczy((x + (x < W / 2 ? 0.5 : -0.5) - W / 2 + 0.5) / 16, (H - 1 - y) / 16, 0.05, { o: false });
  r.glowa = [0, 0];
}

// ---------------------------------------------------------------- budowanie siatki
const KOMORKA = { mapa: 0.04, walka: 0.027 };   // wielkość „ziarna”: na mapie Kulfon jest mały, więc wystarczy mniej trójkątów
export function zbudujSiatke(szablon, pal, gatunek, dokladnie = false) {
  const [baza, ozd] = szablon.split('~'), r = rzezba({ komorka: dokladnie ? KOMORKA.walka : KOMORKA.mapa });
  const m = ozd && ozd.match(/^(\D+)(\d)(\w)$/), forma = m ? +m[2] : 1, p = [pal[0], pal[1], pal[2], pal[3] || '#404060', pal[4]];
  if (forma > 1) { r.zly = 3 + forma * 4; r.powieka = ciemniej(pal[0], 0.12); }   // starsze formy marszczą brwi
  const buduj = MODELE[gatunek] || MODELE[baza];
  if (buduj) buduj(r, p, forma); else zObrazka(r, TPL[baza], pal);
  // wyrównanie wielkości: smukły kotek i szeroki krab mają zajmować podobnie dużo miejsca (mierzone bez ozdoby ewolucji)
  const [a, b] = r.granice(), skala = Math.max(1, Math.min(1.3, 1 / Math.max(b[0] - a[0] - 0.15, b[1] - 0.1)));
  if (m && r.ozdoba !== 'brak' && OZDOBY3D[m[1]]) {
    const [x, z, y] = r.glowa || [0, 0], t = y ? [x, y, z] : r.naGorze(x, z) || [x, 0.9, z];   // y podane tylko, gdy nad głową coś wystaje
    OZDOBY3D[m[1]](r, t, forma >= 3, m[3] === 'b' ? pal[1] : pal[2], pal[0]);
  }
  return r.siatka().scale(skala, skala, skala);
}

const pamiec = new Map(), material = materialKulfonow();   // siatkę liczymy raz; kolejne kopie Kulfona tylko z niej korzystają
export function modelKulfona(szablon, pal, rozmiar = 0.72, { gatunek, dokladnie } = {}) {
  const klucz = szablon + pal.join() + (MODELE[gatunek] ? gatunek : '') + (dokladnie ? '+' : '');
  if (!pamiec.has(klucz)) pamiec.set(klucz, zbudujSiatke(szablon, pal, gatunek, dokladnie));
  const s = new THREE.Mesh(pamiec.get(klucz), material); s.scale.setScalar(rozmiar); s.castShadow = s.receiveShadow = true; return s;
}

// Duch (PYSIEK, 2.20): ten sam model, ale półprzezroczysty i lekko świecący. Jeden wspólny materiał dla wszystkich duchów.
const duchMat = materialKulfonow({ transparent: true, opacity: 0.72, emissive: '#28406a' });
export function jakDuch(model) { model.material = duchMat; model.castShadow = false; return model; }
