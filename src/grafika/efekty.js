// =====================================================================
// EFEKTY WALKI – iskry, krople, liście, kamienie, płatki śniegu, gwiazdki…
//
// Jak to działa: wszystkie cząstki to małe kostki narysowane JEDNYM
// wywołaniem rysowania (InstancedMesh – jedna siatka, wiele kopii).
// Każda cząstka ma pozycję, prędkość, grawitację i czas życia; co klatkę
// przesuwamy je i zmniejszamy, aż znikną. Dzięki temu nawet 900 cząstek
// prawie nie obciąża komputera (płynne 60 klatek na sekundę).
//
// Atak każdego typu wygląda inaczej (KOLORY i STYL niżej). Trzy poziomy:
//   słaby ruch (moc < 70)       – kilka iskier, jak zawsze,
//   mocny ruch (moc ≥ 70)       – więcej cząstek, błysk i trzęsienie kamery,
//   najmocniejszy w swoim typie – wielkie widowisko z popisowe.js.
// =====================================================================
import * as THREE from '../../vendor/three/three.module.js';
import { stworzPopisowe } from './popisowe.js';

const MAKS = 900;
export const KOLORY = {
  'NORMALNY': ['#ffffff', '#f8f0c0', '#e0e0e0'],
  'OGIEŃ': ['#ff5a1a', '#ffb020', '#fff060', '#e02010'],
  'WODA': ['#3a90f0', '#80c8ff', '#ffffff'],
  'TRAWA': ['#3aa040', '#80d050', '#c0f080'],
  'LATAJĄCY': ['#ffffff', '#d0e8ff', '#a0c8f0'],
  'ROBAL': ['#a0c020', '#e0f040', '#506010'],
  'ZIEMNY': ['#8a6038', '#b08850', '#604020'],
  'KAMIEŃ': ['#8a8a8a', '#b0a898', '#606060'],
  'LÓD': ['#c8f0ff', '#80d0f8', '#ffffff'],
  'MROK': ['#402060', '#201030', '#8040a0'],
  'WRÓŻKA': ['#ff80c0', '#ffd0f0', '#ffffff', '#ffe060'],
  'SMOK': ['#8040e0', '#ff7020', '#ffd040', '#4020a0']
};
const losuj = (a, b) => a + Math.random() * (b - a);
const wybierz = l => l[Math.floor(Math.random() * l.length)];

// gestosc() – ile cząstek w ruchach popisowych (1 = wszystkie; mniej przy niskiej jakości grafiki)
export function stworzEfekty(arena, animuj, gestosc = () => 1) {
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.92, depthWrite: false });
  const siatka = new THREE.InstancedMesh(geo, mat, MAKS);
  siatka.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  siatka.setColorAt(0, new THREE.Color('#fff'));
  siatka.frustumCulled = false; siatka.count = 0; siatka.renderOrder = 5;
  arena.add(siatka);
  const cz = [], o = new THREE.Object3D();
  const tlo = { baza: arena.background.clone(), cel: null, sila: 0, swiatlo: null };
  let wstrzas = 0, blysk = 0;

  // jedna cząstka: p – pozycja, v – prędkość, g – grawitacja, r – rozmiar, zycie – sekundy, obrot – czy się kręci
  function dodaj(p, v, kolor, { g = 0, r = 0.09, zycie = 0.6, obrot = true, tarcie = 0 } = {}) {
    if (cz.length >= MAKS) cz.shift();
    cz.push({ p: p.clone(), v: v.clone(), g, r, zycie, max: zycie, kolor: new THREE.Color(kolor), obr: obrot ? losuj(0, 6) : 0, wob: obrot ? losuj(-8, 8) : 0, tarcie });
  }
  // wybuch cząstek we wszystkie strony
  function wybuch(p, kolory, ile, { sila = 2.5, g = 4, r = 0.1, zycie = 0.6, w_gore = 0.6 } = {}) {
    for (let i = 0; i < ile; i++) {
      const v = new THREE.Vector3(losuj(-1, 1), losuj(-0.2, 1) + w_gore, losuj(-1, 1)).normalize().multiplyScalar(losuj(0.4, 1) * sila);
      dodaj(p, v, wybierz(kolory), { g, r: r * losuj(0.6, 1.4), zycie: zycie * losuj(0.6, 1.2), tarcie: 1.5 });
    }
  }
  // pierścień cząstek rozchodzący się po ziemi
  function pierscien(p, kolory, ile, sila = 3, r = 0.08) {
    for (let i = 0; i < ile; i++) { const a = i / ile * Math.PI * 2; dodaj(p, new THREE.Vector3(Math.cos(a) * sila, 0.3, Math.sin(a) * sila), wybierz(kolory), { r, zycie: 0.5, tarcie: 2 }); }
  }
  // pocisk z A do B; tor(k) może go wyginać; co klatkę zostawia ślad
  async function pocisk(A, B, kolory, { czas = 0.42, luk = 0.6, gestosc = 4, r = 0.12, rozrzut = 0.12, tor } = {}) {
    const p = new THREE.Vector3();
    await animuj(czas, k => {
      p.lerpVectors(A, B, k); p.y += Math.sin(k * Math.PI) * luk; if (tor) tor(p, k);
      for (let i = 0; i < gestosc; i++) dodaj(p.clone().add(new THREE.Vector3(losuj(-rozrzut, rozrzut), losuj(-rozrzut, rozrzut), losuj(-rozrzut, rozrzut))),
        new THREE.Vector3(losuj(-0.4, 0.4), losuj(-0.2, 0.6), losuj(-0.4, 0.4)), wybierz(kolory), { r: r * losuj(0.6, 1.3), zycie: 0.35 });
    });
  }
  // swiatlo (tylko ruchy popisowe): na jaki kolor zabarwić światło na arenie
  const przyciemnij = (kolor, sila, swiatlo = null) => { tlo.cel = (tlo.cel || new THREE.Color()).set(kolor); tlo.sila = sila; tlo.swiatlo = swiatlo && (tlo.swiatlo || new THREE.Color()).set(swiatlo); };
  const popisowe = stworzPopisowe(arena, { dodaj, wybuch, pierscien, animuj, przyciemnij, gestosc, blysk: x => { blysk = Math.max(blysk, x); }, wstrzas: x => { wstrzas = Math.max(wstrzas, x); } });

  // ---------------- atak według typu ----------------
  async function atak(typ, A, B, moc = 50) {
    const K = KOLORY[typ] || KOLORY.NORMALNY, mocny = moc >= 70, x = mocny ? 1.8 : 1;
    if (!moc) return;   // ruchy bez mocy (np. WARKNIĘCIE) – efekt pokazuje „status”
    if (mocny) blysk = 0.5;
    switch (typ) {
      case 'OGIEŃ':
        await pocisk(A, B, K, { gestosc: Math.round(5 * x), r: 0.14 * x, luk: 0.4 });
        wybuch(B, K, Math.round(40 * x), { sila: 3 * x, g: -1.5, r: 0.13, zycie: 0.7 });   // płomienie lecą w górę
        if (mocny) { pierscien(B.clone().setY(0.15), K, 30, 4); wstrzas = 0.5; }
        break;
      case 'WODA':
        await pocisk(A, B, K, { gestosc: Math.round(4 * x), r: 0.11 * x, luk: 1.0 });
        wybuch(B, K, Math.round(35 * x), { sila: 3, g: 9, r: 0.1, zycie: 0.8, w_gore: 1.2 });
        if (mocny) { for (let i = 0; i < 3; i++) pierscien(B.clone().setY(0.1 + i * 0.25), K, 24, 2.5 + i); wstrzas = 0.5; }
        break;
      case 'TRAWA':
        await pocisk(A, B, K, { gestosc: Math.round(3 * x), r: 0.12, luk: 0.3, rozrzut: 0.05, tor: (p, k) => { p.x += Math.cos(k * 18) * 0.35; p.y += Math.sin(k * 18) * 0.35; } });
        wybuch(B, K, Math.round(26 * x), { sila: 2, g: 1.2, r: 0.12, zycie: 0.9 });
        if (mocny) { pierscien(B.clone().setY(0.2), ['#c0f080', '#ffffff'], 30, 3.5); wstrzas = 0.5; }
        break;
      case 'LATAJĄCY':
        for (let i = 0; i < 3; i++) pocisk(A.clone().add(new THREE.Vector3(0, i * 0.3 - 0.3, 0)), B, K, { czas: 0.3, gestosc: 2, r: 0.07, luk: 0.2 + i * 0.2 });
        await animuj(0.3, () => {});
        wybuch(B, K, Math.round(24 * x), { sila: 3.5, g: 0, r: 0.07, zycie: 0.4, w_gore: 0 });
        if (mocny) wstrzas = 0.4;
        break;
      case 'ROBAL': {
        const roj = 22 * x;
        await animuj(0.65, k => { for (let i = 0; i < roj / 6; i++) { const a = losuj(0, 6.3), rr = 0.9 - k * 0.4; dodaj(B.clone().add(new THREE.Vector3(Math.cos(a) * rr, losuj(-0.4, 0.6), Math.sin(a) * rr)), new THREE.Vector3(-Math.sin(a) * 2, 0, Math.cos(a) * 2), wybierz(K), { r: 0.06, zycie: 0.25 }); } });
        wybuch(B, K, 16, { sila: 2, g: 2, r: 0.06 });
        break;
      }
      case 'ZIEMNY':
        wstrzas = mocny ? 0.9 : 0.4;
        for (let i = 0; i < 18 * x; i++) dodaj(B.clone().setY(0.05).add(new THREE.Vector3(losuj(-0.9, 0.9), 0, losuj(-0.6, 0.6))), new THREE.Vector3(losuj(-0.6, 0.6), losuj(3, 6), losuj(-0.6, 0.6)), wybierz(K), { g: 12, r: losuj(0.12, 0.24), zycie: 0.9 });
        pierscien(B.clone().setY(0.1), K, 20, 2.5, 0.1);
        await animuj(0.45, () => {});
        break;
      case 'KAMIEŃ':
        for (let i = 0; i < 8 * x; i++) dodaj(B.clone().add(new THREE.Vector3(losuj(-0.7, 0.7), losuj(2.5, 4), losuj(-0.5, 0.5))), new THREE.Vector3(0, losuj(-2, -1), 0), wybierz(K), { g: 14, r: losuj(0.2, 0.34), zycie: 0.55 });
        await animuj(0.5, () => {});
        wstrzas = mocny ? 0.8 : 0.4; wybuch(B.clone().setY(0.2), K, 20, { sila: 2.5, g: 8, r: 0.1 });
        break;
      case 'LÓD':
        await pocisk(A, B, K, { gestosc: Math.round(3 * x), r: 0.1, luk: 0.2, rozrzut: 0.2 });
        for (let i = 0; i < 14 * x; i++) { const a = losuj(0, 6.3); dodaj(B, new THREE.Vector3(Math.cos(a) * 2.2, losuj(-0.5, 2), Math.sin(a) * 2.2), wybierz(K), { r: 0.07, zycie: 0.6, obrot: false, tarcie: 2 }); }
        pierscien(B.clone().setY(0.1), K, 28, 2.2);
        if (mocny) { przyciemnij('#d8f0ff', 0.6); for (let i = 0; i < 40; i++) dodaj(new THREE.Vector3(losuj(-6, 6), losuj(3, 5), losuj(-4, 2)), new THREE.Vector3(losuj(1, 3), losuj(-3, -1), 0), '#ffffff', { r: 0.06, zycie: 1.2 }); }
        break;
      case 'MROK':
        przyciemnij('#302040', mocny ? 0.8 : 0.55);
        await animuj(0.55, k => { for (let i = 0; i < 4 * x; i++) { const a = losuj(0, 6.3), rr = (1 - k) * 1.3; dodaj(B.clone().add(new THREE.Vector3(Math.cos(a) * rr, losuj(-0.3, 0.9), Math.sin(a) * rr)), new THREE.Vector3(0, 0.3, 0), wybierz(K), { r: losuj(0.12, 0.22), zycie: 0.4 }); } });
        wybuch(B, ['#8040a0', '#ffffff'], 12, { sila: 2, g: 0, r: 0.06, zycie: 0.3 });
        break;
      case 'WRÓŻKA':
        await pocisk(A, B, K, { gestosc: 3, r: 0.09, luk: 0.8, tor: (p, k) => { p.z += Math.sin(k * 12) * 0.3; } });
        await animuj(0.4, k => { for (let i = 0; i < 3 * x; i++) { const a = k * 14 + i * 2.1; dodaj(B.clone().add(new THREE.Vector3(Math.cos(a) * 0.8, k * 1.5 - 0.3, Math.sin(a) * 0.8)), new THREE.Vector3(0, 0.6, 0), wybierz(K), { r: 0.08, zycie: 0.5 }); } });
        wybuch(B, K, 20 * x, { sila: 2.2, g: -0.5, r: 0.08, zycie: 0.8 });
        break;
      case 'SMOK':
        blysk = 0.6; przyciemnij('#402060', 0.5);
        await pocisk(A, B, K, { czas: 0.5, gestosc: Math.round(8 * x), r: 0.16 * x, luk: 0.3, rozrzut: 0.25 });
        wybuch(B, K, 50 * x, { sila: 4, g: 1, r: 0.14, zycie: 0.8 }); pierscien(B.clone().setY(0.15), K, 36, 4.5, 0.12);
        wstrzas = mocny ? 1 : 0.6;
        break;
      default:   // NORMALNY: uderzenie – biała gwiazdka
        wybuch(B, K, Math.round(18 * x), { sila: 3, g: 0, r: 0.08, zycie: 0.35, w_gore: 0 });
        if (mocny) { pierscien(B.clone().setY(0.2), K, 26, 4); wstrzas = 0.6; }
    }
  }

  return {
    atak, popisowy: popisowe.pokaz, kam: popisowe.kam,
    wybuch, pierscien,
    trafienie(B, typ, { e = 1, kryt = false } = {}) {
      const K = KOLORY[typ] || KOLORY.NORMALNY;
      wybuch(B, ['#ffffff', ...K], e > 1 || kryt ? 34 : 18, { sila: e > 1 ? 4 : 2.6, g: 3, r: 0.08, zycie: 0.45 });
      if (e > 1 || kryt) { wstrzas = Math.max(wstrzas, 0.6); blysk = 0.35; }
    },
    status(B, w_gore) {
      const K = w_gore ? ['#60e060', '#f8f060', '#ffffff'] : ['#6080f0', '#a0a0ff', '#ffffff'];
      for (let i = 0; i < 24; i++) { const a = losuj(0, 6.3); dodaj(B.clone().add(new THREE.Vector3(Math.cos(a) * 0.7, w_gore ? -0.5 : 1.3, Math.sin(a) * 0.7)), new THREE.Vector3(0, w_gore ? losuj(1.5, 3) : -losuj(1.5, 3), 0), wybierz(K), { r: 0.08, zycie: 0.7, obrot: false }); }
    },
    kurz(B) { wybuch(B.clone().setY(0.2), ['#c8b8a0', '#a09080', '#e0d8c8'], 26, { sila: 1.6, g: -0.6, r: 0.16, zycie: 0.9, w_gore: 0.2 }); },
    gwiazdki(B, ile = 30) { wybuch(B, ['#ffe040', '#ffffff', '#ffb0e0'], ile, { sila: 2.6, g: -0.3, r: 0.09, zycie: 0.9 }); },
    // ewolucja: słup światła, krążące iskry, a na koniec wielki błysk
    async ewolucja(B, czas, zmiana) {
      przyciemnij('#203060', 0.75);
      await animuj(czas, k => {
        for (let i = 0; i < 6; i++) { const a = losuj(0, 6.3), rr = losuj(0.2, 1.4) * (1 - k * 0.6); dodaj(B.clone().add(new THREE.Vector3(Math.cos(a) * rr, -0.4, Math.sin(a) * rr)), new THREE.Vector3(0, losuj(2, 5), 0), wybierz(['#ffffff', '#fff0a0', '#a0e0ff']), { r: 0.07, zycie: 0.7, obrot: false }); }
        const a = k * 30; for (let j = 0; j < 3; j++) dodaj(B.clone().add(new THREE.Vector3(Math.cos(a + j * 2.1) * 1.1, k * 2.2, Math.sin(a + j * 2.1) * 1.1)), new THREE.Vector3(0, 0, 0), '#ffe060', { r: 0.1, zycie: 0.4 });
        zmiana && zmiana(k);
      });
      blysk = 1; wstrzas = 0.6;
      wybuch(B.clone().setY(B.y + 0.6), ['#ffffff', '#ffe060', '#a0e0ff', '#ff90d0'], 80, { sila: 5, g: 1, r: 0.12, zycie: 1 });
      pierscien(B.clone().setY(0.15), ['#ffffff', '#ffe060'], 40, 5, 0.12);
    },
    get wstrzas() { return wstrzas; },
    get blysk() { return blysk; },
    get swiatlo() { return tlo.swiatlo; },
    // jak bardzo przygasić słońce: im ciemniejsze tło ataku, tym mocniej (noc, żar lawy); przy SŁONECZNYM PROMIENIU wcale
    get cien() { return tlo.swiatlo && tlo.cel ? tlo.sila * (1 - Math.min(1, (tlo.cel.r + tlo.cel.g + tlo.cel.b) / 1.6)) : 0; },
    get zmrok() { return tlo.swiatlo ? tlo.sila : 0; },   // 0…1: jak bardzo światło areny ustępuje kolorowi ataku
    wyczysc() { popisowe.wyczysc(); cz.length = 0; siatka.count = 0; tlo.cel = tlo.swiatlo = null; tlo.sila = 0; arena.background.copy(tlo.baza); arena.fog.color.copy(tlo.baza); wstrzas = 0; blysk = 0; },
    klatka(dt) {
      popisowe.klatka(dt);
      let n = 0;
      for (let i = cz.length - 1; i >= 0; i--) {
        const c = cz[i]; c.zycie -= dt;
        if (c.zycie <= 0) { cz.splice(i, 1); continue; }
        if (c.tarcie) c.v.multiplyScalar(Math.max(0, 1 - c.tarcie * dt));
        c.v.y -= c.g * dt; c.p.addScaledVector(c.v, dt); c.obr += c.wob * dt;
        const s = c.r * Math.min(1, c.zycie / c.max * 1.6);   // pod koniec życia cząstka maleje
        o.position.copy(c.p); o.rotation.set(c.obr, c.obr * 0.7, 0); o.scale.setScalar(s); o.updateMatrix();
        siatka.setMatrixAt(n, o.matrix); siatka.setColorAt(n, c.kolor); n++;
      }
      siatka.count = n; siatka.instanceMatrix.needsUpdate = true; if (siatka.instanceColor) siatka.instanceColor.needsUpdate = true;
      // tło: przyciemnienie (MROK, SMOK) albo rozjaśnienie, potem powolny powrót
      if (tlo.cel && tlo.sila > 0) { arena.background.copy(tlo.baza).lerp(tlo.cel, tlo.sila); arena.fog.color.copy(arena.background); tlo.sila = Math.max(0, tlo.sila - dt * 0.9); if (!tlo.sila) { arena.background.copy(tlo.baza); arena.fog.color.copy(tlo.baza); tlo.cel = tlo.swiatlo = null; } }
      wstrzas = Math.max(0, wstrzas - dt); blysk = Math.max(0, blysk - dt * 2.2);
    }
  };
}
