// =====================================================================
// POGODA I SŁOŃCE – rysowanie: światło o różnych porach dnia, promienie, deszcz, śnieg, liście,
// popiół, mgła, błyskawice, tęcza, lampy wieczorem, świetliki i dym z kominów.
// CO i KIEDY pokazać, decyduje src/logika/pogoda.js.
//
// Wydajność: krople i płatki liczy karta graficzna. Każdy ma stałą liczbę losową, a shader sam
// wylicza z niej i z zegara, gdzie teraz jest – procesor niczego nie przesuwa. Cały deszcz to jedno wywołanie rysowania.
// =====================================================================
import * as THREE from '../../vendor/three/three.module.js';
import { POKRETLA, MATERIAL } from './ksztalty.js';
import { pogodaDla, swiatloDla, OPISY, ZJAWISKA } from '../logika/pogoda.js';

const PUDLO = new THREE.Vector3(26, 11, 22);   // pudełko z opadem wokół gracza; kropla, która wyleci dołem, wraca górą

function opad(ile, { kolor, szer, dl, spadek, wiatr = 0, bujanie = 0, okragle = false, dodaje = false, wiruje = false, wys = PUDLO.y }) {
  const g = new THREE.InstancedBufferGeometry(), R = new Float32Array(ile * 4); for (let i = 0; i < R.length; i++) R[i] = Math.random();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('los', new THREE.InstancedBufferAttribute(R, 4)); g.instanceCount = ile;
  const kolory = [].concat(kolor), mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: dodaje ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { czas: POKRETLA.czas, srodek: { value: new THREE.Vector3() }, pudlo: { value: new THREE.Vector3(PUDLO.x, wys, PUDLO.z) }, sila: { value: 0 }, jasnosc: { value: 1 }, k1: { value: new THREE.Color(kolory[0]) }, k2: { value: new THREE.Color(kolory[1] || kolory[0]) }, k3: { value: new THREE.Color(kolory[2] || kolory[0]) } },
    vertexShader: `attribute vec4 los; uniform float czas, sila; uniform vec3 srodek, pudlo; varying vec2 vP; varying float vA, vK;
      void main() {
        vec3 v = vec3(${wiatr.toFixed(2)}, ${(-spadek).toFixed(2)}, 0.0) * (0.75 + 0.5 * los.w);
        vec3 p = los.xyz * pudlo + v * czas; p.x += ${bujanie.toFixed(2)} * sin(czas * (0.8 + los.w) + los.x * 40.0); p.z += ${bujanie.toFixed(2)} * cos(czas * (0.6 + los.w) + los.y * 40.0);
        vec3 od = vec3(srodek.x - pudlo.x * 0.5, 0.0, srodek.z - pudlo.z * 0.62); p = mod(p - od, pudlo) + od;
        vec4 q = viewMatrix * vec4(p, 1.0); vec2 r = position.xy; vK = los.w; vP = r;
        ${wiruje ? 'float a = czas * (1.0 + los.w * 3.0) + los.x * 6.3; r = vec2(r.x * cos(a) * (0.35 + 0.65 * abs(sin(czas * 2.0 + los.y * 9.0))) - r.y * sin(a), r.x * sin(a) + r.y * cos(a));' : ''}
        ${okragle || wiruje ? `q.xy += r * ${szer.toFixed(3)} * (0.6 + 0.8 * los.w);` : `vec2 kier = normalize((viewMatrix * vec4(v, 0.0)).xy); q.xy += vec2(-kier.y, kier.x) * r.x * ${szer.toFixed(3)} + kier * r.y * ${dl.toFixed(3)};`}
        vA = step(fract(los.w * 7.13), sila) * smoothstep(0.0, 0.5, p.y) * smoothstep(pudlo.y, pudlo.y - 1.5, p.y) * smoothstep(4.0, 8.0, -q.z);   // tuż przed kamerą znika, inaczej liść zasłaniałby pół ekranu
        gl_Position = vA > 0.0 ? projectionMatrix * q : vec4(2.0, 2.0, 2.0, 1.0);
      }`,
    fragmentShader: `uniform vec3 k1, k2, k3; uniform float jasnosc, czas; varying vec2 vP; varying float vA, vK;
      void main() { float a = ${okragle ? 'smoothstep(1.0, 0.25, length(vP))' : wiruje ? 'smoothstep(1.0, 0.85, length(vec2(vP.x * 1.7, vP.y)) + 0.15 * vP.y)' : '(1.0 - abs(vP.x)) * (0.5 - 0.5 * vP.y) * 0.75'};
        ${dodaje ? 'a *= 0.5 + 0.5 * sin(czas * (1.5 + vK * 2.0) + vK * 50.0);' : ''}
        vec3 k = vK < 0.34 ? k1 : vK < 0.67 ? k2 : k3; gl_FragColor = vec4(k * jasnosc, a * vA); #include <colorspace_fragment>
      }`.replace('#include', '\n#include')
  });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.visible = false; m.renderOrder = 5; return m;
}

// Nakładka na cały ekran: snopy światła, ciepły blask słońca, mgła, błysk, tęcza, lekkie przyciemnienie rogów
function nakladka() {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { czas: POKRETLA.czas, promienie: { value: 0 }, strona: { value: -1 }, kolor: { value: new THREE.Color() }, mgla: { value: 0 }, kMgly: { value: new THREE.Color() }, blysk: { value: 0 }, tecza: { value: 0 }, noc: { value: 0 }, format: { value: 1.6 }, srodek: { value: new THREE.Vector3() }, u_szum: POKRETLA.szum },
    vertexShader: 'varying vec2 v; void main() { v = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `varying vec2 v; uniform float czas, promienie, strona, mgla, blysk, tecza, noc, format; uniform vec3 kolor, kMgly, srodek; uniform sampler2D u_szum;
      void main() {
        vec2 z = vec2((v.x - strona * 1.15) * format, v.y - 1.35); float d = length(z), k = atan(z.x, -z.y);
        float sn = 0.5 + 0.28 * sin(k * 17.0 + czas * 0.10) + 0.22 * sin(k * 31.0 - czas * 0.16) + 0.16 * sin(k * 53.0 + czas * 0.23);
        float swiatlo = promienie * (0.30 * smoothstep(0.35, 0.95, sn) * smoothstep(3.0, 0.3, d) + 0.34 * exp(-d * 1.5));
        vec3 dod = kolor * swiatlo;
        float rog = dot(v, v); float ciem = 0.13 * smoothstep(0.7, 2.0, rog) + noc * 0.22 * smoothstep(0.2, 1.7, rog);
        // mgła: dwie wolno płynące warstwy, gęstsza u góry ekranu (dalej od gracza)
        vec2 p = v * vec2(format, 1.0) + srodek.xz * vec2(0.11, -0.11); float m1 = texture2D(u_szum, p * 0.09 + czas * vec2(0.006, 0.002)).r, m2 = texture2D(u_szum, p * 0.17 - czas * vec2(0.008, 0.0)).g;
        float mg = mgla * (0.35 + 0.5 * smoothstep(0.25, 0.8, m1 * 0.6 + m2 * 0.4)) * (0.6 + 0.4 * smoothstep(-0.6, 0.9, v.y)); mg *= 0.55 + 0.45 * smoothstep(0.1, 0.8, length(v));
        vec3 rgb = dod + kMgly * mg; float a = 1.0 - (1.0 - ciem) * (1.0 - mg);
        if (tecza > 0.0) { float r = (length(vec2(v.x * format - 0.25, v.y + 0.95)) - 1.62) / 0.2; if (r > 0.0 && r < 1.0) { float h = (1.0 - r) * 0.8; vec3 t = clamp(abs(fract(h + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); rgb += t * tecza * 0.24 * smoothstep(0.0, 0.2, r) * smoothstep(1.0, 0.8, r) * smoothstep(-0.3, 0.6, v.y); } }
        rgb += vec3(0.8, 0.85, 1.0) * blysk; gl_FragColor = vec4(rgb, a);
      }`
  });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 50; return m;
}

// Kółka światła pod lampami i oknami (wieczorem) oraz obłoczki dymu z kominów
function poswiata(lampy) {
  const L = lampy.filter(l => !l.dym); if (!L.length) return null;
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { sila: { value: 0 } }, vertexShader: 'varying vec2 v; varying vec3 k; void main() { v = uv * 2.0 - 1.0; k = instanceColor; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float sila; varying vec2 v; varying vec3 k; void main() { float d = 1.0 - min(1.0, length(v)); gl_FragColor = vec4(k, sila * d * d * 0.75); }' }), L.length * 2);
  const o = new THREE.Object3D(), c = new THREE.Color();
  L.forEach((l, i) => {
    const r = l.mala ? 2.6 : 4.4; o.rotation.set(-Math.PI / 2, 0, 0); o.position.set(l.x, 0.06, l.z + 0.3); o.scale.set(r, r, 1); o.updateMatrix(); m.setMatrixAt(i * 2, o.matrix); m.setColorAt(i * 2, c.set(l.kolor || '#ffb050'));
    o.rotation.set(-0.95, 0, 0); o.position.set(l.x, l.y, l.z + 0.12); o.scale.setScalar(l.mala ? 0.6 : 1.3); o.updateMatrix(); m.setMatrixAt(i * 2 + 1, o.matrix); m.setColorAt(i * 2 + 1, c.set(l.kolor || '#ffd080'));   // poświata wokół samej lampy
  });
  m.frustumCulled = false; m.renderOrder = 4; return m;
}
function dym(lampy) {
  const L = lampy.filter(l => l.dym); if (!L.length) return null;
  const N = 9, g = new THREE.InstancedBufferGeometry(), A = []; for (const l of L) for (let i = 0; i < N; i++) A.push(l.x, l.y, l.z, i / N);
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('skad', new THREE.InstancedBufferAttribute(new Float32Array(A), 4)); g.instanceCount = L.length * N;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { czas: POKRETLA.czas, wiatr: POKRETLA.wiatr, jasnosc: { value: 1 } },
    vertexShader: 'attribute vec4 skad; uniform float czas, wiatr; varying vec2 v; varying float t; void main() { t = fract(skad.w + czas * 0.11); v = position.xy; vec3 p = skad.xyz + vec3(t * (0.3 + wiatr * 9.0) + sin(t * 7.0 + skad.w * 20.0) * 0.1, t * 1.9, 0.0); vec4 q = viewMatrix * vec4(p, 1.0); q.xy += v * (0.12 + t * 0.42); gl_Position = projectionMatrix * q; }',
    fragmentShader: 'uniform float jasnosc; varying vec2 v; varying float t; void main() { gl_FragColor = vec4(vec3(0.9) * jasnosc, 0.34 * smoothstep(1.0, 0.1, length(v)) * (1.0 - t) * smoothstep(0.0, 0.1, t)); }' }));
  m.frustumCulled = false; m.renderOrder = 4; return m;
}

export function stworzPogode(scena, { hemi, slonce }) {
  const O = {
    deszcz: opad(1500, { kolor: ['#cfe4f4', '#b4d0e8', '#e4f2ff'], szer: 0.014, dl: 0.42, spadek: 15, wiatr: 2.2 }),
    snieg: opad(900, { kolor: '#ffffff', szer: 0.05, spadek: 1.2, wiatr: 0.5, bujanie: 0.5, okragle: true }),
    popiol: opad(420, { kolor: ['#6a605c', '#8a7e78', '#ff8a3c'], szer: 0.04, spadek: 0.6, wiatr: 0.4, bujanie: 0.6, okragle: true }),
    liscie: opad(70, { kolor: ['#7ab648', '#d8b040', '#e08038'], szer: 0.085, spadek: 0.9, wiatr: 3.4, bujanie: 0.7, wiruje: true }),
    pylki: opad(34, { kolor: ['#fff4c0', '#ffffff', '#ffe9a0'], szer: 0.028, spadek: 0.06, wiatr: 0.15, bujanie: 0.8, okragle: true, dodaje: true, wys: 3 }),   // drobinki w słońcu
    swietliki: opad(46, { kolor: ['#d8ff70', '#a8ff80', '#ffe860'], szer: 0.055, spadek: 0.03, wiatr: 0.05, bujanie: 1.1, okragle: true, dodaje: true, wys: 1.8 })
  }, N = nakladka(), n = N.material.uniforms, teraz = Object.fromEntries(ZJAWISKA.map(k => [k, 0]));
  for (const o of Object.values(O)) scena.add(o); scena.add(N);
  let mapa = null, upior = null, wlaczona = true, oszczednie = false, wymus = null, lampy = null, kominy = null, tecza = 0, blysk = 0, doGrzmotu = 6, grzmot = null, rodzaj = 'brak', godz = 12;
  const tlo = new THREE.Color(), kol = new THREE.Color(), szare = new THREE.Color('#9fb0bc'), bazaNieba = new THREE.Color();
  const cel = () => {
    if (!mapa) return { rodzaj: 'brak', godzina: 12, tecza: 0 };
    if (wymus) return { ...pogodaDla(mapa, Date.now(), { upior: !!upior }), ...wymus };
    if (!wlaczona) return { rodzaj: mapa.wnetrze || upior ? 'brak' : 'slonce', godzina: 11, tecza: 0 };   // wyłączone w OPCJACH: zawsze ładny dzień
    return pogodaDla(mapa, Date.now(), { upior: !!upior });
  };
  function ustawSwiatlo() {
    const S = swiatloDla(godz), sz = teraz.szaro * (1 - teraz.snieg * 0.3), dwor = mapa && !mapa.wnetrze && !upior;
    if (!dwor) {   // wnętrza i nawiedzone legowisko mają stałe światło
      hemi.color.set(upior ? '#a898e0' : '#fff6ea'); hemi.groundColor.set(upior ? '#4a4468' : '#9a8468'); hemi.intensity = upior ? 1.5 : 1.75;
      slonce.color.set(upior ? '#90a0f0' : '#ffe9c8'); slonce.intensity = upior ? 1.1 : 2.1; slonce.userData.kierunek = [-0.45, 0.95, 0.6];
      bazaNieba.set(upior ? upior.niebo : mapa && mapa.wnetrze ? (mapa.niebo || '#1a1410') : '#9fd8f0'); MATERIAL.szyba.emissiveIntensity = upior ? 0.8 : 0; n.promienie.value = 0; n.noc.value = upior ? 0.6 : 0.3;
    } else {
      slonce.color.setRGB(...S.slonce, THREE.SRGBColorSpace); slonce.intensity = S.silaSlonca * (1 - 0.72 * sz); slonce.userData.kierunek = S.kierunek;
      hemi.color.setRGB(...S.niebo, THREE.SRGBColorSpace).lerp(kol.set('#c4d0da'), sz * 0.5 * (1 - S.noc)); hemi.groundColor.setRGB(...S.ziemia, THREE.SRGBColorSpace); hemi.intensity = S.silaNieba * (1 + 0.22 * sz * (1 - S.noc)) + blysk * 1.6;
      bazaNieba.set(mapa.niebo || '#9fd8f0').lerp(szare, sz * 0.7); kol.setRGB(...S.niebo, THREE.SRGBColorSpace); if (godz < 8 || godz > 16.5) bazaNieba.lerp(kol, godz < 8 ? Math.min(1, (8 - godz) / 2) * 0.6 : Math.min(1, (godz - 16.5) / 2.5) * 0.6); bazaNieba.multiplyScalar(1 - 0.78 * S.noc);
      MATERIAL.szyba.emissiveIntensity = Math.max(S.okna, sz * 0.3) * 0.95;
      n.promienie.value = oszczednie ? 0 : (1 - sz) * (1 - S.noc) * (1 - teraz.mgla) * (0.42 + 0.75 * Math.max(0, 1 - S.wysokosc * 1.05)); n.noc.value = S.noc; n.strona.value = S.kierunek[0] < 0 ? -1 : 1; n.kolor.value.setRGB(...S.slonce);
    }
    const noc = dwor ? S.noc : 0;
    tlo.copy(bazaNieba); scena.background.copy(tlo); scena.fog.color.copy(tlo);
    n.mgla.value = teraz.mgla * 0.8; n.kMgly.value.set('#e8eef2').lerp(kol.set(teraz.popiol > 0.2 ? '#c09a84' : '#e8eef2'), 1).multiplyScalar(1 - 0.7 * noc);
    if (lampy) { lampy.material.uniforms.sila.value = Math.max(dwor ? S.okna : 0, 0); lampy.visible = lampy.material.uniforms.sila.value > 0.02; }
    const j = 1 - 0.55 * noc; for (const k of ['deszcz', 'snieg', 'popiol', 'liscie']) O[k].material.uniforms.jasnosc.value = j; if (kominy) kominy.material.uniforms.jasnosc.value = j;
    O.pylki.material.uniforms.sila.value = dwor && !oszczednie ? Math.max(0, (1 - sz) * (1 - noc) - teraz.snieg - teraz.popiol) : 0; O.swietliki.material.uniforms.sila.value = dwor && mapa.teren !== 'snieg' && mapa.teren !== 'popiol' && !mapa.morze ? noc * (1 - teraz.deszcz) * (1 - teraz.snieg) : 0;
  }
  function zmierzaj(do_, k) { const D = OPISY[do_.rodzaj]; for (const z of ZJAWISKA) teraz[z] += ((D[z] || 0) - teraz[z]) * k; tecza += (do_.tecza - tecza) * k; }
  return {
    // nowa mapa: od razu właściwa pogoda (bez powolnego przechodzenia)
    ustawMape(m, nawiedzenie, grupa) {
      mapa = m; upior = nawiedzenie; const c = cel(); rodzaj = c.rodzaj; godz = c.godzina; zmierzaj(c, 1);
      for (const o of [lampy, kominy]) if (o) { scena.remove(o); o.geometry.dispose(); o.material.dispose(); if (o.dispose) o.dispose(); }
      lampy = poswiata(grupa.userData.lampy || []); kominy = dym(grupa.userData.lampy || []); for (const o of [lampy, kominy]) if (o) scena.add(o);
      ustawSwiatlo();
    },
    klatka(dt, srodek, format) {
      const c = cel(); rodzaj = c.rodzaj; godz = c.godzina; zmierzaj(c, Math.min(1, dt * 0.35));   // zmiana pogody trwa kilka sekund
      if (teraz.grzmoty > 0.5) {   // łagodny, pojedynczy błysk co kilkanaście sekund (bez migotania – ze względu na oczy dzieci)
        doGrzmotu -= dt; if (doGrzmotu <= 0) { doGrzmotu = 9 + Math.random() * 14; blysk = 1; if (grzmot) grzmot(); }
      }
      blysk = Math.max(0, blysk - dt * 1.8);
      const P = POKRETLA; P.czas.value += dt; P.wiatr.value = teraz.wiatr; P.chmury.value = mapa && (mapa.wnetrze || upior) ? 0 : teraz.chmury; P.mokro.value = mapa && mapa.teren === 'popiol' ? 0 : teraz.mokro; P.deszcz.value = oszczednie ? 0 : teraz.deszcz; P.bialo.value = mapa && mapa.teren === 'snieg' ? 0 : teraz.bialo;
      const gest = oszczednie ? 0.45 : 1;
      O.deszcz.material.uniforms.sila.value = teraz.deszcz * gest; O.snieg.material.uniforms.sila.value = teraz.snieg * gest; O.popiol.material.uniforms.sila.value = teraz.popiol * gest; O.liscie.material.uniforms.sila.value = teraz.liscie;
      for (const o of Object.values(O)) { const u = o.material.uniforms; u.srodek.value.copy(srodek); o.visible = u.sila.value > 0.02; }
      n.blysk.value = blysk * blysk * 0.22; n.tecza.value = tecza; n.format.value = format; n.srodek.value.copy(srodek); N.visible = !oszczednie || teraz.mgla > 0.02;
      ustawSwiatlo();
    },
    ustaw({ wlaczona: w, oszczednie: o, naGrzmot } = {}) { if (w !== undefined) wlaczona = w; if (o !== undefined) oszczednie = o; if (naGrzmot) grzmot = naGrzmot; },
    // podczas walki: zegar płynie dalej (wiatr w trawie), ale śnieg i mokra ziemia zostają na mapie
    walka(dt) { const P = POKRETLA; P.czas.value += dt; P.wiatr.value = 0.06; P.bialo.value = 0; P.mokro.value = 0; P.chmury.value = 0; },
    // do testów i zrzutów: { rodzaj, godzina } na stałe; null = wróć do zegara
    wymus(o) { wymus = o; if (mapa) { const c = cel(); rodzaj = c.rodzaj; godz = c.godzina; zmierzaj(c, 1); ustawSwiatlo(); } },
    stan: () => ({ rodzaj, nazwa: OPISY[rodzaj].nazwa, godzina: godz, tecza, ...teraz })
  };
}
