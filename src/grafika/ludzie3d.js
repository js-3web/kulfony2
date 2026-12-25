// =====================================================================
// LUDZIE – gładkie figurki trenerów, mieszkańców i graczy (od 2.23).
//
// Cała figurka to JEDNA siatka. Każdy wierzchołek nogi i ręki ma numer (1–4), a shader
// obraca te wierzchołki wokół biodra albo barku. Dzięki temu postać macha rękami i nogami,
// a karta graficzna nadal rysuje ją jednym poleceniem.
// Paleta jak dawniej: [skóra, koszulka, czapka albo włosy, spodnie, buty i włosy z boku].
// =====================================================================
import * as THREE from '../../vendor/three/three.module.js';
import { bryly } from './ksztalty.js';
import { WYGLAD, STROJE } from '../dane/mapy.js';

// Kto jak wygląda: czapka, kapelusz, kask, dlugie (włosy), kucyki, kok, okulary, broda, fartuch (długi biały kitel), suknia
const CECHY = {
  gracz: 'czapka', mama: 'dlugie suknia', tata: 'czapka broda', prof: 'okulary fartuch wasy', pielegniarka: 'czepek dlugie fartuch', sprzedawca: 'czapka', babcia: 'kok okulary suknia',
  jacek: 'czapka wasy', chlopiec: 'czapka', dziewczynka: 'kucyki suknia', kamilek: '', rybak: 'kapelusz broda', dziadek: 'wasy okulary', bartus: 'czapka', agent: 'czapka okulary', halina: 'dlugie kapelusz',
  gornik: 'kask', bosman: 'czapka broda', wanda: 'dlugie fartuch', mlody_jarek: '', policjant: 'czapka', klonowski: 'okulary fartuch', asystentka: 'kok fartuch okulary', bogdan: 'broda', ola: 'czepek dlugie',
  babcia_jola: 'kok suknia', zenon: 'kapelusz wasy', wiktoria: 'dlugie suknia', lilianna: 'dlugie suknia'
};
const klucz = p => p.join();
const cechyPalety = new Map(Object.entries(WYGLAD).map(([n, p]) => [klucz(p), (CECHY[n] || '').split(' ')]));
for (const s of STROJE) cechyPalety.set(klucz(s.paleta), ['czapka']);

const jasniej = (k, x) => '#' + new THREE.Color(k).lerp(new THREE.Color(x < 0 ? '#000000' : '#ffffff'), Math.abs(x)).getHexString();
const NOGA_L = 1, NOGA_P = 2, REKA_L = 3, REKA_P = 4;

function zbuduj(pal) {
  const [skora, bluza, glowa, spodnie, buty] = pal, c = new Set(cechyPalety.get(klucz(pal)) || []), B = bryly({ calosc: true });
  const wlosy = c.has('czapka') || c.has('kask') || c.has('kapelusz') || c.has('czepek') ? buty : glowa, suknia = c.has('suknia');
  for (const [s, noga, reka] of [[-1, NOGA_L, REKA_L], [1, NOGA_P, REKA_P]]) {
    B.kula(s * 0.095, 0.06, 0.03, 0.085, 0.065, 0.125, wlosy === buty ? jasniej(buty, -0.25) : buty, { gora: jasniej(buty, 0.15), wiatr: noga });
    B.walec(s * 0.09, 0.07, 0, 0.27, 0.07, 0.088, suknia ? skora : spodnie, { boki: 12, wiatr: noga, denko: false });
    B.kula(s * 0.225, 0.47, 0, 0.068, 0.15, 0.075, c.has('fartuch') ? '#f4f4f2' : bluza, { gora: jasniej(bluza, 0.15), wiatr: reka });
    B.kula(s * 0.24, 0.33, 0.015, 0.058, 0.058, 0.058, skora, { wiatr: reka, cien: 0.15 });
  }
  // tułów
  if (suknia) B.walec(0, 0.17, 0, 0.3, 0.235, 0.14, spodnie, { boki: 18, gora: jasniej(spodnie, 0.12), denko: false }); else B.kula(0, 0.34, 0, 0.175, 0.11, 0.135, spodnie);
  B.kula(0, 0.48, 0, 0.19, 0.185, 0.145, bluza, { gora: jasniej(bluza, 0.18) });
  if (c.has('fartuch')) { B.walec(0, 0.2, -0.012, 0.34, 0.215, 0.185, '#f4f4f2', { boki: 18, denko: false }); B.kula(0, 0.52, -0.018, 0.2, 0.16, 0.148, '#fafaf8'); B.add(0, 0.42, 0.165, 0.07, 0.36, 0.05, bluza === '#f8f8f8' || bluza === '#f0f0f0' ? '#4a80c0' : bluza, { r: 0.02, rx: -0.12 }); }
  // głowa: twarz patrzy w stronę +Z
  B.odchyl(0.62, -0.42);   // lekko zadarta – kamera patrzy z góry i bez tego spod czapki nie byłoby widać twarzy
  B.kula(0, 0.8, 0, 0.235, 0.22, 0.215, skora, { gora: jasniej(skora, 0.1), cien: 0.12 });
  for (const s of [-1, 1]) {
    B.kula(s * 0.082, 0.79, 0.203, 0.03, 0.045, 0.02, '#2a2230', { cien: 0 }); B.kula(s * 0.082 + 0.01, 0.807, 0.221, 0.011, 0.014, 0.007, '#ffffff', { detal: 1, cien: 0 });
    B.kula(s * 0.142, 0.735, 0.165, 0.036, 0.024, 0.02, '#f0907c', { detal: 1, cien: 0 }); B.kula(s * 0.232, 0.785, 0, 0.032, 0.05, 0.035, skora, { detal: 1 });
  }
  B.kula(0, 0.755, 0.218, 0.021, 0.018, 0.017, jasniej(skora, -0.12), { detal: 1, cien: 0 }); for (let i = -2; i <= 2; i++) B.kula(i * 0.017, 0.697 + i * i * 0.0045, 0.193 - i * i * 0.001, 0.012, 0.009, 0.009, '#a03c34', { detal: 0, cien: 0 });   // uśmiech
  // włosy: czapa z tyłu głowy i grzywka
  const wl = { gora: jasniej(wlosy, 0.18), guzy: 0.03, cien: 0.3 };
  B.kula(0, 0.835, -0.05, 0.255, 0.225, 0.215, wlosy, wl);
  if (wlosy === glowa) { B.kula(0, 0.93, 0.045, 0.215, 0.105, 0.17, wlosy, wl); for (const [x, z, r] of [[-0.12, 0.17, 0.075], [0.02, 0.2, 0.08], [0.13, 0.16, 0.07]]) B.kula(x, 0.925, z, r, 0.055, 0.05, wlosy, { ...wl, detal: 1 }); }
  if (c.has('dlugie')) { B.kula(0, 0.68, -0.13, 0.215, 0.24, 0.11, wlosy, wl); for (const s of [-1, 1]) B.kula(s * 0.2, 0.7, 0.0, 0.055, 0.17, 0.085, wlosy, { ...wl, detal: 1 }); }
  if (c.has('kucyki')) for (const s of [-1, 1]) { B.kula(s * 0.3, 0.77, -0.06, 0.075, 0.15, 0.075, wlosy, wl); B.kula(s * 0.25, 0.88, -0.05, 0.045, 0.045, 0.045, bluza, { detal: 1 }); }
  if (c.has('kok')) B.kula(0, 1.05, -0.1, 0.11, 0.1, 0.11, wlosy, wl);
  // nakrycia głowy
  if (c.has('czapka')) { B.kula(0, 0.935, -0.04, 0.262, 0.155, 0.245, glowa, { gora: jasniej(glowa, 0.2), cien: 0.15 }); B.kula(0, 0.93, 0.185, 0.165, 0.026, 0.115, jasniej(glowa, -0.18), { gora: glowa }); B.kula(0, 1.085, -0.04, 0.03, 0.02, 0.03, jasniej(glowa, -0.2), { detal: 1 }); B.kula(0, 0.995, 0.172, 0.06, 0.045, 0.02, '#fff6e8', { detal: 1, cien: 0 }); }
  if (c.has('kapelusz')) { B.kula(0, 0.95, -0.05, 0.36, 0.035, 0.31, '#d8b060', { gora: '#f0d488' }); B.kula(0, 1.02, -0.05, 0.22, 0.13, 0.21, '#d8b060', { gora: '#f4dc98' }); B.walec(0, 0.965, -0.05, 0.05, 0.226, 0.216, glowa === '#e0c060' ? '#a03828' : glowa, { boki: 18, denko: false }); }
  if (c.has('kask')) { B.kula(0, 0.93, -0.01, 0.265, 0.18, 0.26, glowa, { gora: jasniej(glowa, 0.3) }); B.kula(0, 0.9, 0.02, 0.29, 0.026, 0.3, glowa); B.kula(0, 0.985, 0.235, 0.06, 0.06, 0.035, '#fffbe0', { cien: 0 }); }
  if (c.has('czepek')) { B.kula(0, 0.975, 0.02, 0.2, 0.1, 0.19, '#ffffff', { cien: 0.1 }); }
  if (c.has('broda')) B.kula(0, 0.685, 0.115, 0.165, 0.09, 0.105, buty, { gora: jasniej(buty, 0.15), guzy: 0.06 });
  if (c.has('broda')) for (let i = -2; i <= 2; i++) B.kula(i * 0.017, 0.705 + i * i * 0.0045, 0.216 - i * i * 0.001, 0.012, 0.01, 0.01, '#c85a4a', { detal: 0, cien: 0 });
  if (c.has('wasy')) for (const s of [-1, 1]) B.kula(s * 0.045, 0.728, 0.212, 0.055, 0.02, 0.022, buty, { detal: 1 });
  if (c.has('okulary')) for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; B.kula(s * 0.084 + Math.cos(a) * 0.062, 0.79 + Math.sin(a) * 0.06, 0.225, 0.013, 0.013, 0.013, '#2a2a34', { detal: 0, cien: 0 }); }
  return B.build(null)[0].geometry;
}

const pamiec = new Map(), RUCH = `
  if (wiatr > 0.5) { float reka = step(2.5, wiatr), strona = mod(wiatr, 2.0) * 2.0 - 1.0; float kat = u_krok * strona * mix(1.0, -0.8, reka), os = mix(0.34, 0.56, reka); float ck = cos(kat), sk = sin(kat); vec2 q = vec2(transformed.y - os, transformed.z); transformed.y = os + q.x * ck - q.y * sk; transformed.z = q.x * sk + q.y * ck; }`;
// Zwraca siatkę; siatka.userData.krok.value to kąt wymachu nóg i rąk (0 = stoi)
export function modelCzlowieka(pal) {
  const k = klucz(pal); if (!pamiec.has(k)) pamiec.set(k, zbuduj(pal));
  const krok = { value: 0 }, wstaw = s => { s.uniforms.u_krok = krok; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float wiatr; uniform float u_krok;').replace('#include <begin_vertex>', '#include <begin_vertex>' + RUCH); };
  const mat = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 24, specular: '#2a2620' }); mat.onBeforeCompile = wstaw; mat.customProgramCacheKey = () => 'k2-czlowiek';
  const m = new THREE.Mesh(pamiec.get(k), mat); m.castShadow = m.receiveShadow = true; m.scale.setScalar(0.98); m.userData.krok = krok; return m;
}
