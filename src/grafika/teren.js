// =====================================================================
// TEREN – gładka ziemia pod całą mapą: trawa, ścieżki, piasek, brzegi wody, śnieg, chodniki.
//
// Mapa gry to siatka pól, ale nie widać już kwadratów. Robimy to tak:
//   1. MASKI – małe obrazki, w których zapisane jest „ile tu ścieżki / piasku / wody” (0…1), lekko rozmyte.
//   2. SHADER (mały program na karcie graficznej) dla każdego punktu ekranu czyta maski i miesza kolory.
//      Granica wypada tam, gdzie rozmyta maska ma wartość 0,5 – dlatego zakręty same wychodzą okrągłe.
//   3. Ta sama maska wody mówi, jak głęboko opuścić ziemię, więc brzegi łagodnie schodzą pod taflę.
// Pola, po których się chodzi, zostają na wysokości 0 – logika gry niczego nie zauważa.
// =====================================================================
import * as THREE from '../../vendor/three/three.module.js';
import { POKRETLA, SZCZEGOLY, ozyw } from './ksztalty.js';
import { szum } from './woksele.js';

const G = 4;               // tyle punktów maski na jedno pole
export const DAL = 10;     // tyle pól za krawędzią mapy rysujemy jeszcze krajobraz
const POZIOM_WODY = -0.17, DNO = 0.62;
const WODA = '~mdb', DROGI = '=';

const KOLORY = {   // [ciemniejszy, jaśniejszy, skarpa/dno]
  trawa: ['#5fae4c', '#93d468', '#d9c48c'], snieg: ['#d3e2ee', '#f6fafd', '#b9c9d6'], popiol: ['#7d726b', '#a89c90', '#4a3c36'],
  upiorny: ['#454360', '#69668a', '#34304c'], lod: ['#a8c8dc', '#e0f0f8', '#90b0c8']
};
const SCIEZKI = { trawa: ['#e6c088', '#b98a54'], snieg: ['#cba47a', '#8d6a4a'], popiol: ['#e2c698', '#6a564a'], upiorny: ['#a89cb8', '#50466a'] };

const gladko = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

// kafel(x, y) – znak pola (także poza mapą); opis: { teren, miasto, sciezkaWTrawie(x, y), lawa }
export function zbudujTeren(m, kafel, opis) {
  const x0 = -DAL, y0 = -DAL, W = m.w + 2 * DAL, H = m.h + 2 * DAL, w = W * G, h = H * G, N = w * h;
  const pola = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => kafel(x + x0, y + y0)));
  const lawa = pola.some(r => r.includes('L'));
  const jest = {
    sciezka: (k, x, y) => DROGI.includes(k) && !opis.miasto || (k === ',' && opis.sciezkaWTrawie(x, y)),
    piasek: k => k === 'p', woda: k => WODA.includes(k) || k === 'L',
    cien: (k, x, y) => k === 'T' ? 0.8 : k === 'R' || k === 'B' || k === 'K' || k === 'D' ? 0.75 : k === ',' && !opis.sciezkaWTrawie(x, y) ? 0.62 : k === 'Y' ? 0.4 : 0,
    chodnik: k => k === 'a', ziemia: k => k === 'g', lod: k => k === 'i', asfalt: k => DROGI.includes(k) && opis.miasto
  };
  const kern = [0.06, 0.12, 0.2, 0.24, 0.2, 0.12, 0.06];   // rozmycie szerokości ok. jednego pola
  function maska(fn) {
    let a = new Float32Array(N), b = new Float32Array(N), cos = false;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = +fn(pola[y][x], x + x0, y + y0); if (!v) continue; cos = true; for (let j = 0; j < G; j++) a.fill(v, (y * G + j) * w + x * G, (y * G + j) * w + x * G + G); }
    if (!cos) return a;
    for (const krok of [1, w]) {
      const n = krok === 1 ? w : h;
      for (let i = 0; i < N; i++) { const p = krok === 1 ? i % w : Math.floor(i / w); let s = 0; for (let k = -3; k <= 3; k++) s += a[i + (Math.max(0, Math.min(n - 1, p + k)) - p) * krok] * kern[k + 3]; b[i] = s; }
      [a, b] = [b, a];
    }
    return a;
  }
  const M = Object.fromEntries(Object.entries(jest).map(([k, f]) => [k, maska(f)]));
  // naturalny, falisty brzeg: przesuwamy granicę wody i ścieżki tam, gdzie maska jest „w połowie” (środki pól zostają bez zmian)
  const fala = (x, y) => Math.sin(x * 1.9 + Math.sin(y * 1.3) * 1.4) * 0.5 + Math.sin(y * 2.3 + Math.sin(x * 1.1) * 1.7) * 0.5;
  for (const [k, ile] of [['woda', 0.6], ['sciezka', 0.35]]) for (let i = 0; i < N; i++) { const v = M[k][i]; if (v > 0.02 && v < 0.98) M[k][i] = Math.max(0, Math.min(1, v + fala((i % w) / G + x0, Math.floor(i / w) / G + y0) * ile * v * (1 - v))); }
  const tekstura = klucze => {
    const T = new Uint8Array(N * 4); klucze.forEach((k, i) => { const z = M[k]; for (let j = 0; j < N; j++) T[j * 4 + i] = z[j] * 255; });
    const t = new THREE.DataTexture(T, w, h, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
  };
  const mA = tekstura(['sciezka', 'piasek', 'woda', 'cien']), mB = tekstura(['chodnik', 'ziemia', 'lod', 'asfalt']);

  // Wzgórza: poza mapą teren łagodnie się podnosi (z tyłu i po bokach) – ale nie tam, gdzie wychodzi droga albo woda.
  const wzg = new Float32Array(W * H);
  if (!m.morze) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const X = x + x0, Y = y + y0, d = Math.max(-X, X - m.w + 1, -Y) - 1; if (d <= 0 || Y > m.h + 1) continue;
    let blisko = 9; for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const k = (pola[y + b] || [])[x + a]; if (k && (k === '=' || k === 'p' || WODA.includes(k) || k === 'L')) blisko = Math.min(blisko, Math.hypot(a, b)); }
    wzg[y * W + x] = gladko(0, 7, d) * 2.2 * (0.6 + 0.4 * Math.sin(X * 0.5) * Math.cos(Y * 0.4)) * gladko(1.5, 4, blisko) * gladko(m.h + 2, m.h - 4, Y);
  }
  const zSiatki = (T, sz, wy, u, v) => {   // odczyt z wygładzeniem między sąsiednimi punktami
    u = Math.max(0, Math.min(sz - 1.001, u)); v = Math.max(0, Math.min(wy - 1.001, v)); const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = j * sz + i;
    return (T[q] * (1 - a) + T[q + 1] * a) * (1 - b) + (T[q + sz] * (1 - a) + T[q + sz + 1] * a) * b;
  };
  const maskaW = (T, x, z) => zSiatki(T, w, h, (x - x0 + 0.5) * G - 0.5, (z - y0 + 0.5) * G - 0.5);
  const wysokosc = (x, z) => zSiatki(wzg, W, H, x - x0, z - y0) - DNO * gladko(0.3, 0.85, maskaW(M.woda, x, z));

  // ---- siatka ziemi: płaskie pola to 1 kwadrat, brzegi wody i wzgórza – 16 małych (4×4)
  const nierowne = (x, y) => { for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const r = pola[y + b], k = r && r[x + a]; if (k === undefined) continue; if (WODA.includes(k) || k === 'L') return true; if (wzg[(y + b) * W + x + a] > 0) return true; } return false; };
  const p = [], n = [], t = [], wp = [], wt = [], numery = new Map(), nw = new Map();
  const daleko = (v, od, ile) => v <= od ? od - 60 : v >= od + ile ? od + ile + 60 : v;   // skraj rozciągamy aż po horyzont
  const rog = (X, Z) => {
    const k = Math.round(X * 4) + ',' + Math.round(Z * 4); if (numery.has(k)) return numery.get(k);
    const i = p.length / 3, e = 0.12, y = wysokosc(X, Z); p.push(daleko(X, x0 - 0.5, W), y, daleko(Z, y0 - 0.5, H));
    const dx = wysokosc(X + e, Z) - wysokosc(X - e, Z), dz = wysokosc(X, Z + e) - wysokosc(X, Z - e), l = Math.hypot(dx, 2 * e, dz); n.push(-dx / l, 2 * e / l, -dz / l);
    numery.set(k, i); return i;
  };
  const rogW = (X, Z) => { const k = X + ',' + Z; if (nw.has(k)) return nw.get(k); const i = wp.length / 3; wp.push(daleko(X, x0 - 0.5, W), 0, daleko(Z, y0 - 0.5, H)); nw.set(k, i); return i; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const X = x + x0 - 0.5, Z = y + y0 - 0.5, c = nierowne(x, y) ? 4 : 1;
    for (let j = 0; j < c; j++) for (let i = 0; i < c; i++) { const a = rog(X + i / c, Z + j / c), b = rog(X + (i + 1) / c, Z + j / c), d = rog(X + i / c, Z + (j + 1) / c), e = rog(X + (i + 1) / c, Z + (j + 1) / c); t.push(a, d, b, b, d, e); }
    let mokro = false; for (let b = -1; b <= 1 && !mokro; b++) for (let a = -1; a <= 1; a++) { const k = (pola[y + b] || [])[x + a]; if (k && (WODA.includes(k) || k === 'L')) { mokro = true; break; } }
    if (mokro) { const a = rogW(X, Z), b = rogW(X + 1, Z), d = rogW(X, Z + 1), e = rogW(X + 1, Z + 1); wt.push(a, d, b, b, d, e); }
  }
  const geo = (P, T, Nn) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (Nn) g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('wiatr', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3), 1)); g.setIndex(new THREE.Uint32BufferAttribute(T, 1)); return g; };

  const K = KOLORY[opis.teren] || KOLORY.trawa, SC = SCIEZKI[opis.teren] || SCIEZKI.trawa, kol = c => ({ value: new THREE.Color(c) });
  const wspolne = { u_mA: { value: mA }, u_mB: { value: mB }, u_obszar: { value: new THREE.Vector4(x0 - 0.5, y0 - 0.5, 1 / W, 1 / H) } };
  const uz = { ...wspolne, u_k1: kol(K[0]), u_k2: kol(K[1]), u_k3: kol(lawa ? '#2c211d' : K[2]), u_s1: kol(SC[0]), u_s2: kol(SC[1]), u_trawa: { value: opis.teren === 'trawa' ? 1 : 0 } };
  const prosty = SZCZEGOLY.malo;   // niska jakość: mniej odczytów tekstury na każdy piksel ziemi
  const matZ = ozyw(new THREE.MeshLambertMaterial(), prosty ? 'teren-prosty' : 'teren', s => {
    Object.assign(s.uniforms, uz);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n#define BEZ_SNIEGU\n' + (prosty ? '#define PROSTY\n' : '') + 'uniform sampler2D u_mA, u_mB; uniform vec4 u_obszar; uniform vec3 u_k1, u_k2, u_k3, u_s1, u_s2; uniform float u_trawa;\n' + KREGI)
      .replace('#include <color_fragment>', KOLOR_ZIEMI);
  });
  const ziemia = new THREE.Mesh(geo(p, t, n), matZ); ziemia.receiveShadow = true; ziemia.matrixAutoUpdate = false;
  ziemia.renderOrder = 1;   // ziemię rysujemy po drzewach i domach: pikseli, które one zasłaniają, karta już nie liczy

  let tafla = null;
  if (wt.length) {
    const mat = lawa ? matLawy(wspolne) : matWody(wspolne, opis.teren);
    tafla = new THREE.Mesh(geo(wp, wt), mat); tafla.position.y = lawa ? -0.2 : POZIOM_WODY; tafla.receiveShadow = !lawa; tafla.renderOrder = 1;
  }
  // Materiałów celowo NIE zwalniamy: razem z ostatnim materiałem znika jego program (shader) i przy każdej zmianie mapy
  // karta graficzna musiałaby układać go od nowa – a to widać jako przycięcie. Pamięć zajmują bryły i tekstury, i te zwalniamy.
  return { ziemia, tafla, lawa, wysokosc, zwolnij() { mA.dispose(); mB.dispose(); for (const o of [ziemia, tafla]) if (o) o.geometry.dispose(); } };
}

// Rozchodzące się kręgi po kroplach deszczu: przestrzeń dzielimy na kratki, w każdej co chwilę spada jedna kropla
const KREGI = `
float los(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float kregi(vec2 p, float t) { float s = 0.0; for (int i = 0; i < 2; i++) { vec2 q = p * (1.7 + float(i) * 0.6) + float(i) * 3.7, c = floor(q), f = fract(q) - 0.5; float r = los(c + float(i) * 9.0), k = fract(t * 1.1 + r); r = los(c + floor(t * 1.1 + r)); f -= (vec2(r, fract(r * 7.0)) - 0.5) * 0.5; float d = length(f); s += smoothstep(0.05, 0.0, abs(d - k * 0.36)) * (1.0 - k); } return s; }`;

const KOLOR_ZIEMI = `
  vec2 uvM = (vSwiat.xz - u_obszar.xy) * u_obszar.zw;
  vec4 A = texture2D(u_mA, uvM), Bm = texture2D(u_mB, uvM);
  vec4 sz = texture2D(u_szum, vSwiat.xz * 0.045), drobny = texture2D(u_szum, vSwiat.xz * 0.31);
  #ifdef PROSTY
    vec4 mikro = drobny; float kamyki = 0.0;
  #else
    vec4 mikro = texture2D(u_szum, vSwiat.xz * vec2(0.9, 0.5)); float kamyki = texture2D(u_szum, vSwiat.xz * 0.62).a;
  #endif
  float nier = (drobny.g - 0.5) * 0.26 + (mikro.a - 0.5) * 0.1;
  vec3 K = mix(u_k1, u_k2, smoothstep(0.2, 0.8, sz.r * 0.6 + drobny.r * 0.4));
  K *= 0.93 + 0.14 * mikro.a;
  if (u_trawa > 0.5) K = mix(K, vec3(0.62, 0.66, 0.16), 0.22 * smoothstep(0.55, 0.85, sz.b));        // cieplejsze, żółtawe plamy
  // piasek z drobnymi zmarszczkami od wiatru
  float pias = smoothstep(0.44, 0.56, A.g + nier);
  vec3 kp = mix(vec3(0.80, 0.63, 0.36), vec3(0.93, 0.80, 0.53), drobny.r) * (0.96 + 0.05 * sin((vSwiat.x * 0.5 + vSwiat.z + drobny.g * 1.6) * 9.0));
  K = mix(K, kp, pias);
  // ścieżka: jasny środek, ciemniejszy, miękki brzeg i kamyki
  float sc = A.r + nier, sciez = smoothstep(0.43, 0.52, sc);
  vec3 ks = mix(u_s2, u_s1, smoothstep(0.46, 0.8, sc)) * (0.92 + 0.16 * drobny.a);
  float kam = smoothstep(0.74, 0.79, kamyki); ks = mix(ks, ks * 0.8 + 0.12, kam * 0.8);
  K = mix(K, ks, sciez);
  K *= 1.0 - 0.16 * smoothstep(0.3, 0.45, sc) * (1.0 - sciez);                                       // cień trawy przy krawędzi
  // grządka: ciemna ziemia w bruzdach
  if (Bm.g > 0.01) { float gr = smoothstep(0.42, 0.52, Bm.g + nier * 0.7); K = mix(K, mix(vec3(0.13, 0.062, 0.028), vec3(0.26, 0.135, 0.065), 0.5 + 0.5 * sin(vSwiat.z * 12.566)) * (0.85 + 0.3 * drobny.a), gr); }
  // miasto: płyty chodnika i asfalt z krawężnikiem
  float asf = 0.0;
  if (Bm.r + Bm.a > 0.01) { vec2 pl = abs(fract(vSwiat.xz + 0.0) - 0.5); float fuga = smoothstep(0.03, 0.012, min(pl.x, pl.y)); vec2 nrP = floor(vSwiat.xz);
  float ch = smoothstep(0.47, 0.53, Bm.r); K = mix(K, vec3(0.50, 0.50, 0.47) * (0.9 + 0.2 * los(nrP)) * (0.94 + 0.12 * drobny.a) * (1.0 - 0.38 * fuga), ch);
  asf = smoothstep(0.48, 0.52, Bm.a); K = mix(K, vec3(0.14, 0.15, 0.17) * (0.85 + 0.3 * mikro.a), asf);
  K = mix(K, vec3(0.72, 0.72, 0.68), smoothstep(0.38, 0.41, Bm.a) * (1.0 - smoothstep(0.49, 0.52, Bm.a))); }
  // lód z białymi rysami
  float ld = 0.0; if (Bm.b > 0.01) { ld = smoothstep(0.42, 0.52, Bm.b + nier * 0.6); K = mix(K, mix(vec3(0.36, 0.66, 0.86), vec3(0.68, 0.88, 0.97), drobny.r) + 0.25 * smoothstep(0.02, 0.0, abs(sz.g - 0.5)), ld); }
  // brzeg wody: najpierw mokry piasek, głębiej dno
  float brz = smoothstep(0.2, 0.36, A.b + nier * 0.8); K = mix(K, u_k3 * (0.86 + 0.28 * drobny.r), brz); K *= 1.0 - 0.45 * smoothstep(0.42, 0.8, A.b);
  // świeży śnieg i mokra ziemia po deszczu
  float wolne = (1.0 - brz) * (1.0 - ld);
  K = mix(K, vec3(0.86, 0.91, 0.96), u_bialo * wolne * smoothstep(0.15, 0.55, 0.55 + drobny.r * 0.5 - sciez * 0.35 - A.a * 0.3));
  float kaluza = u_mokro * wolne * smoothstep(0.71, 0.76, sz.a * 0.5 + sz.g * 0.5 + 0.10 * max(sciez, asf));
  K *= 1.0 - 0.3 * u_mokro; K = mix(K, mix(vec3(0.16, 0.26, 0.34), vec3(0.42, 0.56, 0.66), drobny.g), kaluza * 0.8);
  if (u_deszcz > 0.01) K += u_deszcz * kregi(vSwiat.xz * 1.3, u_czas) * mix(0.05, 0.35, kaluza);
  // miękki cień pod drzewami, skałami i domami
  K *= 1.0 - 0.5 * smoothstep(0.05, 0.95, A.a);
  diffuseColor.rgb = K;`;

function matWody(wspolne, teren) {
  const mat = ozyw(new THREE.MeshPhongMaterial({ transparent: true, shininess: 140, specular: '#ffffff', depthWrite: false }), 'woda', s => {
    Object.assign(s.uniforms, wspolne);
    s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n#define BEZ_SNIEGU\nuniform sampler2D u_mA; uniform vec4 u_obszar; float blik;\n' + KREGI)
      .replace('#include <color_fragment>', `
        float gl = texture2D(u_mA, (vSwiat.xz - u_obszar.xy) * u_obszar.zw).b;
        vec4 f1 = texture2D(u_szum, vSwiat.xz * 0.085 + vec2(u_czas * 0.016, u_czas * 0.011)), f2 = texture2D(u_szum, vSwiat.xz * 0.19 - vec2(u_czas * 0.013, -u_czas * 0.018));
        float fala = f1.b + f2.g;
        vec3 K = mix(vec3(0.16, 0.62, 0.70), vec3(0.035, 0.25, 0.58), smoothstep(0.42, 0.98, gl));
        K *= 0.88 + 0.28 * smoothstep(0.7, 1.3, fala);
        vec4 f3 = texture2D(u_szum, vSwiat.xz * 0.3 + f1.rg * 0.12 + vec2(0.0, u_czas * 0.012)); float siatka = smoothstep(0.07, 0.0, abs(f3.b - 0.5)) * smoothstep(0.35, 0.65, f1.g); K += vec3(0.10, 0.16, 0.17) * siatka;                     // świetlna siatka na fali
        float pian = gl + (f1.a - 0.5) * 0.1, przyb = 0.5 + 0.035 * sin(u_czas * 1.3 + f1.r * 6.0);
        float piana = smoothstep(0.045, 0.0, abs(pian - przyb)) * 0.9 + 0.35 * smoothstep(0.03, 0.0, abs(pian - przyb - 0.12 - 0.03 * sin(u_czas * 0.9)));
        K = mix(K, vec3(0.95, 0.99, 1.0), clamp(piana, 0.0, 1.0));
        float kr = u_deszcz > 0.01 ? u_deszcz * kregi(vSwiat.xz * 1.2, u_czas) : 0.0; K += kr * 0.5;
        diffuseColor.rgb = K; diffuseColor.a = clamp(mix(0.45, 0.9, smoothstep(0.42, 0.8, gl)) + piana * 0.5, 0.0, 0.96) * smoothstep(0.36, 0.44, gl);`)
      .replace('#include <normal_fragment_maps>', 'vec3 nw = normalize(vec3((f1.a + f2.r - 1.0) * 0.5, 1.0, (f1.g + f2.a - 1.0) * 0.5)); normal = normalize((viewMatrix * vec4(nw, 0.0)).xyz);');
  });
  return mat;
}

function matLawy(wspolne) {   // świeci sama: jasne, płynące pęknięcia między ciemną, stygnącą skorupą
  return ozyw(new THREE.MeshBasicMaterial({ transparent: true }), 'lawa', s => {
    Object.assign(s.uniforms, wspolne);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n#define BEZ_SNIEGU\nuniform sampler2D u_mA; uniform vec4 u_obszar;')
      .replace('#include <color_fragment>', `
        float gl = texture2D(u_mA, (vSwiat.xz - u_obszar.xy) * u_obszar.zw).b; vec2 pr = vec2(u_czas * 0.008, u_czas * 0.005);
        float a = texture2D(u_szum, vSwiat.xz * 0.09 + pr).b, b = texture2D(u_szum, vSwiat.xz * 0.16 - pr * 1.4 + a * 0.12).g, zar = 1.0 - smoothstep(0.0, 0.3, abs(b - 0.5));
        vec3 K = mix(vec3(0.20, 0.03, 0.015), vec3(0.95, 0.20, 0.01), smoothstep(0.15, 0.75, zar)); K = mix(K, vec3(1.0, 0.72, 0.16), smoothstep(0.8, 1.0, zar) * (0.75 + 0.25 * sin(u_czas * 2.0 + a * 12.0)));
        K = mix(K, vec3(1.0, 0.7, 0.2), smoothstep(0.6, 0.45, gl) * 0.7);
        diffuseColor.rgb = K; diffuseColor.a = smoothstep(0.36, 0.44, gl);`);
  });
}
