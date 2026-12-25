// =====================================================================
// SCENA 3D – wszystko, co rysuje Three.js: świat, postacie, arena walki,
// kamera, światło, jakość grafiki i licznik klatek (FPS).
// Logika gry tu NIE mieszka: scena dostaje tylko „gdzie kto stoi” i polecenia animacji.
// =====================================================================
import * as THREE from '../../vendor/three/three.module.js';
import { MAPY, WYGLAD } from '../dane/mapy.js';
import { GATUNKI } from '../dane/kulfony.js';
import { zbudujMape } from './swiat3d.js';
import { zbudujPrzejscia } from './przejscia3d.js';
import { cienPod } from './woksele.js';
import { modelKulfona, jakDuch } from './kulfony3d.js';
import { modelCzlowieka } from './ludzie3d.js';
import { stworzPogode } from './pogoda.js';
import { MATERIAL, SZCZEGOLY, bryly } from './ksztalty.js';
import { nawiedzona } from '../logika/swiat.js';
import { stworzEfekty } from './efekty.js';
import { zbudujArene } from './areny.js';

const KAT = { down: 0, up: Math.PI, left: -Math.PI / 2, right: Math.PI / 2 };
export const JAKOSCI = {
  wysoka: { pr: 2, cien: 2048, typ: THREE.PCFShadowMap, opis: 'WYSOKA' },
  srednia: { pr: 1, cien: 1024, typ: THREE.PCFShadowMap, opis: 'ŚREDNIA' },
  niska: { pr: 1, cien: 0, typ: THREE.PCFShadowMap, opis: 'NISKA' }
};
const KOLEJNOSC = ['wysoka', 'srednia', 'niska'];
const naMapie = g => 0.72 * Math.min(2, g.skala || 1);   // wielkość Kulfona na mapie w polach (największe lekko przycięte, żeby nie zasłaniały gracza)

export function stworzScene(canvas, { onJakosc } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  // Sprawdzanie każdego shadera wstrzymuje całą grę, aż karta graficzna go ułoży. W grze wyłączone; adres z ?shadery=1 włącza je (test pogody).
  renderer.debug.checkShaderErrors = /[?&]shadery=1/.test(location.search);
  const kamera = new THREE.PerspectiveCamera(38, 1.6, 0.1, 140);

  // ---------------- świat ----------------
  const swiat = new THREE.Scene();
  swiat.fog = new THREE.Fog('#9fd8f0', 24, 52);
  const hemi = new THREE.HemisphereLight('#ffffff', '#6a8a58', 1.9);
  const slonce = new THREE.DirectionalLight('#fff4dd', 2.4);
  slonce.castShadow = true;
  Object.assign(slonce.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 60 });
  slonce.shadow.bias = -0.0006; slonce.shadow.normalBias = 0.03; slonce.shadow.radius = 2.5; slonce.userData.kierunek = [-0.45, 0.95, 0.6];
  swiat.background = new THREE.Color('#9fd8f0');
  swiat.add(hemi, slonce, slonce.target);
  const pogoda = stworzPogode(swiat, { hemi, slonce });   // światło, pora dnia, deszcz, śnieg…

  let przejscia = null, flagiMapy = {}, sprawdzZamki = 0;   // strzałki, słupki i szyldy przy wyjściach z mapy
  let mapaGrupa = null, mapa = null, czas = 0, kulfonId = null;
  const postacie = new Map();   // id → model postaci w świecie
  const cel = new THREE.Vector3(), kam = { dyst: 15, dystCel: 15, pochylenie: 0.92 };

  function nowaPostac(opis) {
    const p = { root: new THREE.Group(), cialo: new THREE.Group(), x: 0, y: 0 };
    p.root.add(p.cialo, cienPod(opis.cien || (opis.kulfon ? 0.9 : 1)));
    if (opis.szablon) { p.model = modelKulfona(opis.szablon, opis.paleta, opis.rozmiar || 0.72, { gatunek: opis.gatunek, dokladnie: opis.rozmiar > 1.5 }); p.cialo.add(p.model); if (opis.duch) { jakDuch(p.model); p.duch = true; } }
    else { p.czlowiek = modelCzlowieka(opis.paleta); p.cialo.add(p.czlowiek); }
    swiat.add(p.root); return p;
  }

  // MILUCH (2.14): zielono-biała peleryna Franka – jeden płaski kawałek z teksturą pasów (1 wywołanie rysowania).
  // Grupa obraca się z kierunkiem postaci; płachta zaczepiona przy szyi, dół odchylony do tyłu i faluje (klatka()).
  let teksturaPeleryny = null, pelerynaGeo = null, pelerynaMat = null, pelerynaMamy = null;
  function peleryna(p, czerwona = false) {   // czerwona: superbohaterska peleryna mamy Ani (2.22)
    if (p.pel) return;
    if (!teksturaPeleryny) {
      const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d');
      for (let i = 0; i < 6; i++) { x.fillStyle = i % 2 ? '#f8f8f8' : '#30a848'; x.fillRect(i * 64 / 6, 0, 64 / 6 + 1, 64); }
      teksturaPeleryny = new THREE.CanvasTexture(c); teksturaPeleryny.colorSpace = THREE.SRGBColorSpace; teksturaPeleryny.magFilter = THREE.NearestFilter;
    }
    // jedna wspólna płachta i materiał dla wszystkich peleryn (2.15.2) – nowa postać gracza po każdej zmianie mapy nie tworzy nowych buforów
    if (!pelerynaGeo) { pelerynaGeo = new THREE.PlaneGeometry(0.62, 0.42); pelerynaMat = new THREE.MeshLambertMaterial({ map: teksturaPeleryny, side: THREE.DoubleSide }); }
    const g = new THREE.Group(), m = new THREE.Mesh(pelerynaGeo, czerwona ? pelerynaMamy || (pelerynaMamy = new THREE.MeshLambertMaterial({ color: '#e02030', side: THREE.DoubleSide })) : pelerynaMat);
    m.position.set(0, -0.21, 0); m.castShadow = true; if (czerwona) { m.scale.set(1.25, 1.5, 1); m.position.y = -0.3; } g.add(m); g.position.set(0, 0.5, 0); g.rotation.order = 'YXZ'; g.userData.z = -0.17;
    p.root.add(g); p.pel = g;
  }
  function bezPeleryny(p) { if (!p.pel) return; p.root.remove(p.pel); p.pel = null; }   // płachta i materiał są wspólne – nie zwalniamy

  // łódka pod graczem na mapach „morze”
  let wzorLodki = null;
  function lodka(p) {
    if (!mapa || !mapa.morze || p.lodka) return;
    if (!wzorLodki) {   // budujemy raz; każda łódka to kopia, która dzieli bryły i materiały (bez nowych buforów karty graficznej)
      const g = new THREE.Group(), B = bryly({ calosc: true });
      B.kula(0, 0.02, 0.05, 0.5, 0.26, 0.86, '#8a5426', { gora: '#b87840' }); B.kula(0, 0.17, 0.05, 0.4, 0.13, 0.72, '#6a4020', { gora: '#d09a5c', cien: 0 }); B.add(0, 0.2, -0.32, 0.72, 0.05, 0.18, '#c8884a');
      B.walec(0.2, 0.1, -0.2, 1.25, 0.03, 0.022, '#6a4a2a', { boki: 8 }); B.kula(0.2, 0.82, 0.08, 0.05, 0.42, 0.3, '#f8f8f0', { cien: 0.1 }); B.kula(0.2, 1.36, -0.2, 0.04, 0.04, 0.04, '#e03030', { detal: 1 });
      const m = B.build(new THREE.MeshLambertMaterial({ vertexColors: true }), { cien: true })[0]; g.add(m);
      g.position.y = -0.12; wzorLodki = g;
    }
    const g = wzorLodki.clone(); p.root.add(g); p.lodka = g;
  }

  function ustawPrzejscia() {
    if (przejscia) { swiat.remove(przejscia.grupa); przejscia.zwolnij(); }
    przejscia = zbudujPrzejscia(mapa, flagiMapy); swiat.add(przejscia.grupa);
  }

  function ustawMape(id, npcList, flagi) {
    if (mapaGrupa) { swiat.remove(mapaGrupa); mapaGrupa.userData.zwolnij(); }
    for (const p of postacie.values()) { swiat.remove(p.root); if (p.zzz) { p.zzz.material.map.dispose(); p.zzz.material.dispose(); } }
    postacie.clear(); kulfonId = null;
    for (const o of inni.values()) { swiat.remove(o.p.root); if (o.k) swiat.remove(o.k.root); }
    inni.clear();
    mapa = MAPY[id]; skupienie = null;
    mapaGrupa = zbudujMape(mapa, flagi, { oszczednie: jakosc === 'niska' }); swiat.add(mapaGrupa);
    flagiMapy = flagi || {}; ustawPrzejscia();
    const upior = nawiedzona(id, flagi) && mapa.nawiedzenie, mgla = upior ? upior.mgla : mapa.mgla;   // nawiedzone legowisko: ciemno i fioletowo
    pogoda.ustawMape(mapa, upior, mapaGrupa);   // kolory nieba i światła
    swiat.fog.near = mapa.wnetrze ? 30 : mgla ? mgla[0] : 24; swiat.fog.far = mapa.wnetrze ? 60 : mgla ? mgla[1] : 52;   // Wyspa Mgieł: gęsta mgła
    kam.dystCel = kam.dyst = mapa.wnetrze ? 11.5 : mapa.kamera || 15;   // mapa.kamera: dalej, gdy na mapie stoi olbrzym
    for (const n of npcList) {
      const g = n.legenda && GATUNKI[n.legenda[0]];   // legenda: wielki Kulfon na mapie
      const r = n.rozmiar || 0.8;   // np. ogromny śpiący CHRUMAS ma 3.6 (4 razy więcej niż gracz)
      const p = nowaPostac(g ? { gatunek: n.legenda[0], szablon: g.szablon, paleta: g.paleta, rozmiar: n.rozmiar || 1.2 * naMapie(g), cien: (n.rozmiar || 1.2 * naMapie(g)) * 1.2 } : n.szablon ? { szablon: n.szablon, paleta: n.paleta, rozmiar: r, cien: r > 1 ? r * 1.1 : 1, duch: n.duch } : { paleta: WYGLAD[n.wyglad] || WYGLAD.chlopiec });
      if (n.spi) { p.zzz = chmurka('z z Z'); p.zzzY = (n.szablon ? r : 1) * 0.95 + 0.35; p.zzz.scale.multiplyScalar(Math.max(1, r * 0.45)); p.root.add(p.zzz); }   // chmurka „zzz” nad śpiącym
      postacie.set('npc:' + n.id, p);
    }
    const gr = nowaPostac({ paleta: WYGLAD.gracz }); lodka(gr); postacie.set('gracz', gr);
    uloz(swiat, kamera);
  }

  // Postać tylko na chwilę sceny (np. KAMILEK, który podbiega i ucieka). Znika sama przy zmianie mapy.
  // wyglad = nazwa z WYGLAD albo { gatunek, rozmiar } (olbrzymi Kulfon; z lekki: true – zwykły, bez ciężkiego kroku) albo { wyglad, peleryna: true } (mama Ania w locie).
  function dodajPostac(id, wyglad) {
    usunPostac(id);
    const w = typeof wyglad === 'string' ? { wyglad } : wyglad || {}, g = GATUNKI[w.gatunek];
    const p = nowaPostac(g ? { gatunek: w.gatunek, szablon: g.szablon, paleta: g.paleta, rozmiar: w.rozmiar, cien: w.rozmiar * 1.2 } : { paleta: WYGLAD[w.wyglad] || WYGLAD.chlopiec });
    p.olbrzym = !!g && !w.lekki; if (w.peleryna) peleryna(p, true);
    postacie.set(id, p);
  }
  function usunPostac(id) { const p = postacie.get(id); if (p) { swiat.remove(p.root); postacie.delete(id); } }

  // Kulfon, który chodzi za graczem (zmienia się, gdy zmienia się pierwszy Kulfon w drużynie)
  function ustawKulfona(id) {
    if (id === kulfonId) return;
    const stary = postacie.get('kulfon'); if (stary) swiat.remove(stary.root);
    postacie.delete('kulfon'); kulfonId = id;
    if (id) { const g = GATUNKI[id]; postacie.set('kulfon', nowaPostac({ szablon: g.szablon, paleta: g.paleta, rozmiar: naMapie(g), cien: naMapie(g) * 1.3, kulfon: true, gatunek: id })); }
  }

  // Kamera w scence (2.22): patrzy na wskazane pole z podanej odległości; null = wraca do gracza
  let skupienie = null, dystPrzed = 0;
  function skupKamere(o) {
    if (o) { if (!skupienie) dystPrzed = kam.dystCel; skupienie = { fx: o.x, fy: o.y }; kam.dystCel = o.dyst || kam.dystCel; }
    else if (skupienie) { skupienie = null; kam.dystCel = dystPrzed; }
  }
  // stan = { id: { fx, fy, kier, idzie, widoczny } }; w locie także wys (wysokość) i lot (0…1 = jak bardzo leży w powietrzu)
  function ustawPostacie(stan) {
    for (const [id, s] of Object.entries(stan)) {
      const p = postacie.get(id); if (!p) continue;
      ustawJedna(p, s);
      if (s.paleta && p.paletaKlucz !== s.paleta.join()) {   // wygląd gracza (kolor stroju, tata); tak samo ubiera się jego SOBOWTÓR
        swiat.remove(p.root); const n = nowaPostac({ paleta: s.paleta }); n.paletaKlucz = s.paleta.join(); if (id === 'gracz') lodka(n); postacie.set(id, n); ustawJedna(n, s);
      }
      if (id === 'gracz') { const q = postacie.get('gracz'); if (s.peleryna && !q.pel) { peleryna(q); ustawJedna(q, s); } else if (!s.peleryna && q.pel) bezPeleryny(q); }
    }
    const g = skupienie || stan.gracz; if (g) { cel.x += (g.fx - cel.x) * 0.12; cel.z += (g.fy - cel.z) * 0.12; if (!cel.ok) { cel.set(g.fx, 0, g.fy); cel.ok = true; } }
  }
  // ---------------- inni gracze (online) ----------------
  // lista = [{ id, imie, paleta, fx, fy, kier, idzie, kulfon: { id, fx, fy, kier, idzie, widoczny } | null }]
  const inni = new Map();
  function etykieta(tekst, kolor = '#ffffff') {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64;
    const x = c.getContext('2d'); x.font = 'bold 34px "Courier New",monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const w = Math.min(250, x.measureText(tekst).width + 24);
    x.fillStyle = 'rgba(0,0,0,0.6)'; x.fillRect(128 - w / 2, 10, w, 44);
    x.fillStyle = kolor; x.fillText(tekst, 128, 33);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
    s.scale.set(1.6, 0.4, 1); s.position.y = 1.55; s.renderOrder = 10; return s;
  }
  // Biała chmurka z tekstem (komiksowa) – jeden sprite, jedno wywołanie rysowania
  function chmurka(tekst) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = '#ffffff'; x.strokeStyle = '#303040'; x.lineWidth = 5;
    const kolka = [[70, 70, 42], [128, 56, 52], [188, 70, 42], [100, 88, 34], [160, 88, 34]];
    for (const [a, b, r] of kolka) { x.beginPath(); x.arc(a, b, r, 0, Math.PI * 2); x.stroke(); }
    for (const [a, b, r] of kolka) { x.beginPath(); x.arc(a, b, r - 2, 0, Math.PI * 2); x.fill(); }
    x.beginPath(); x.arc(52, 118, 7, 0, Math.PI * 2); x.fill(); x.stroke();
    x.fillStyle = '#3050a0'; x.font = 'bold 44px "Courier New",monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(tekst, 128, 72);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
    s.scale.set(1.2, 0.6, 1); s.renderOrder = 9; return s;
  }
  function ustawInnych(lista) {
    const sa = new Set();
    for (const o of lista) {
      sa.add(o.id);
      let w = inni.get(o.id);
      if (!w || w.klucz !== o.paleta.join() + o.imie + !!o.peleryna) {
        if (w) { swiat.remove(w.p.root); if (w.k) swiat.remove(w.k.root); }
        w = { klucz: o.paleta.join() + o.imie + !!o.peleryna, p: nowaPostac({ paleta: o.paleta }), k: null, kId: null };
        if (o.peleryna) peleryna(w.p);
        w.p.root.add(etykieta(o.imie, o.kolorImienia)); inni.set(o.id, w);
      }
      const kid = o.kulfon ? o.kulfon.id : null;
      if (kid !== w.kId) {
        if (w.k) swiat.remove(w.k.root);
        w.k = null; w.kId = kid;
        if (kid && GATUNKI[kid]) { const g = GATUNKI[kid]; w.k = nowaPostac({ szablon: g.szablon, paleta: g.paleta, rozmiar: naMapie(g), cien: naMapie(g) * 1.3, kulfon: true, gatunek: kid }); }
      }
      ustawJedna(w.p, o);
      if (w.k) ustawJedna(w.k, o.kulfon);
    }
    for (const [id, w] of inni) if (!sa.has(id)) { swiat.remove(w.p.root); if (w.k) swiat.remove(w.k.root); inni.delete(id); }
  }
  function ustawJedna(p, s) {
    p.root.visible = s.widoczny !== false;
    p.root.position.set(s.fx, s.wys || 0, s.fy);
    p.root.rotation.z = (s.lot || 0) * (s.kier === 'left' ? 1.2 : -1.2);   // lot jak Superman: głową do przodu
    p.root.children[1].visible = !(s.wys > 0.2);                            // cień stóp nie lata razem z postacią
    p.cialo.position.y = p.olbrzym ? (s.idzie ? Math.abs(Math.sin(czas * 7)) * 0.35 : 0) : s.idzie && !s.lot ? Math.abs(Math.sin(czas * 13)) * 0.045 : Math.sin(czas * 2 + s.fx) * 0.01;
    if (p.duch) p.cialo.position.y = 0.35 + Math.sin(czas * 1.8) * 0.12;   // duch unosi się nad ziemią
    let kat = KAT[s.kier];
    if (s.ukos) { const k2 = KAT[s.ukos]; kat = Math.atan2(Math.sin(kat) + Math.sin(k2), Math.cos(kat) + Math.cos(k2)); }   // idzie na ukos: patrzy pomiędzy oba kierunki
    if (p.kat === undefined) p.kat = kat;
    p.kat += Math.atan2(Math.sin(kat - p.kat), Math.cos(kat - p.kat)) * 0.3; p.cialo.rotation.y = p.kat;   // płynny obrót najkrótszą drogą
    if (p.czlowiek) { const u = p.czlowiek.userData.krok, c = s.lot ? 0.35 : s.idzie ? Math.sin(czas * 13) * 0.75 : 0; u.value += (c - u.value) * 0.35; }   // wymach nóg i rąk
    if (p.pel) {   // peleryna za plecami: obracamy z kierunkiem, przy chodzeniu mocniej powiewa
      const k = p.kat; p.pel.rotation.y = k; p.pel.position.x = Math.sin(k) * p.pel.userData.z; p.pel.position.z = Math.cos(k) * p.pel.userData.z;
      p.pel.position.y = 0.5 + p.cialo.position.y; p.pel.rotation.x = (s.lot ? 0.35 : s.idzie ? 0.5 : 0.18) + Math.sin(czas * (s.idzie ? 9 : 2.5) + s.fx) * (s.idzie ? 0.15 : 0.06);
    }
  }
  // Emotka (serduszko, machanie…) nad głową postaci: id = 'gracz' albo id innego gracza
  async function emotka(id, znak) {
    const p = id === 'gracz' ? postacie.get('gracz') : (inni.get(id) || {}).p; if (!p) return;
    const e = etykieta(znak, '#ffe040'); e.position.y = 2.0; e.scale.set(1.2, 0.3, 1); p.root.add(e);
    await animuj(1.6, k => { e.position.y = 2.0 + k * 0.3; e.material.opacity = k < 0.8 ? 1 : (1 - k) * 5; });
    p.root.remove(e); e.material.map.dispose(); e.material.dispose();
  }

  function skokKamery(x, y) { cel.set(x, 0, y); cel.ok = true; }

  // ---------------- arena walki ----------------
  const arena = new THREE.Scene();
  arena.background = new THREE.Color('#bfe6f8'); arena.fog = new THREE.Fog('#bfe6f8', 18, 40);
  const aHemi = new THREE.HemisphereLight('#ffffff', '#6a8a58', 2.0), aSlonce = new THREE.DirectionalLight('#fff4dd', 2.2);
  aSlonce.position.set(-4, 10, 6); aSlonce.castShadow = true; aSlonce.shadow.mapSize.set(1024, 1024);
  Object.assign(aSlonce.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 });
  arena.add(aHemi, aSlonce);
  const aKam = new THREE.PerspectiveCamera(34, 1.6, 0.1, 80);
  // Tło walki (2.21): dopasowane do miejsca, w którym stoi gracz. W pamięci jest tylko jedno naraz.
  let tlo = null, tloKlucz = '';
  function ustawTloWalki(W) {
    // ciemne legowisko zawsze przy duchu; gdy nikt nie podał areny – łąka
    const a = W.duch || W.nawiedzone ? { rodzaj: 'upiorne' } : W.arena || { rodzaj: 'laka' }, klucz = [a.rodzaj, a.mapa, !!W.dwa].join();
    if (klucz !== tloKlucz) {
      if (tlo) { arena.remove(tlo.grupa); tlo.zwolnij(); }
      tlo = zbudujArene(a.rodzaj, { mapa: a.mapa, dwa: !!W.dwa }); tloKlucz = klucz; arena.add(tlo.grupa);
    }
    const n = tlo.nastroj;
    tlo.gestosc(jakosc === 'niska' ? 0.4 : 1);
    efekty.ustawTlo(n.niebo); arena.fog.near = n.mgla[0]; arena.fog.far = n.mgla[1];
    aSlonce.color.set(n.slonce); aHemi.groundColor.set(n.hemiZiemia);
  }
  const STAN1 = { e: new THREE.Vector3(2.4, 0.08, -2.2), p: new THREE.Vector3(-2.5, 0.08, 0.7) };
  // walka 2 na 2: dwa Kulfony trenera z tyłu, dwa nasze z przodu
  const STAN2 = { e: new THREE.Vector3(1.2, 0.08, -2.6), e2: new THREE.Vector3(3.7, 0.08, -1.7), p: new THREE.Vector3(-3.6, 0.08, 0.3), p2: new THREE.Vector3(-1.1, 0.08, 1.2) };
  let stanowisko = STAN1;
  const walczacy = { e: null, p: null, e2: null, p2: null };
  const STRONY = ['e', 'p', 'e2', 'p2'];
  const kula = new THREE.Group();
  {   // czerwono-biała kula z czarnym paskiem i guzikiem
    const B = bryly({ calosc: true }), pas = 0.012;
    B.kula(0, 0, 0, 0.15, 0.15, 0.15, '#f4f4f4', { detal: 3, cien: 0.2 }); B.kula(0, pas, 0, 0.152, 0.149, 0.152, '#e03030', { gora: '#ff6a5a', detal: 3, cien: 0 });
    B.walec(0, -0.018, 0, 0.036, 0.155, 0.155, '#202020', { boki: 28, denko: false }); B.kula(0, 0, 0.15, 0.04, 0.04, 0.025, '#202020'); B.kula(0, 0, 0.163, 0.026, 0.026, 0.02, '#ffffff', { cien: 0 });
    const m = B.build(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 90 }), { cien: true })[0];
    m.onBeforeRender = () => {}; kula.add(m);
  }
  kula.visible = false; arena.add(kula);
  let tryb = 'swiat', W = null, oddalenie = null;

  function modelWalczacego(m, strona) {
    const g = GATUNKI[m.id], grp = new THREE.Group(), model = modelKulfona(g.szablon, g.paleta, 1.5 * (g.skala || 1), { gatunek: m.id, dokladnie: true });
    if (g.duch) jakDuch(model);
    grp.add(model, cienPod(2.2 * (g.skala || 1))); grp.userData.skala = g.skala || 1; grp.userData.paleta = g.paleta; grp.position.copy(stanowisko[strona]);
    grp.rotation.y = strona.startsWith('e') ? -0.45 : 0.55;
    if (W && W.dwa) grp.scale.setScalar(0.85);   // oba Kulfony lekko zwrócone do siebie, ale twarzą do kamery
    return grp;
  }
  function podmienWalczacego(strona, mm) {
    const m = mm || (W.kto ? W.kto(strona) : strona === 'e' ? W.E : W.P);
    if (walczacy[strona]) arena.remove(walczacy[strona]);
    walczacy[strona] = modelWalczacego(m, strona); arena.add(walczacy[strona]);
    return walczacy[strona];
  }

  // ---------------- animacje (proste „tweeny”) ----------------
  const anim = [];
  function animuj(czasTrwania, fn) { return new Promise(res => anim.push({ t: 0, czas: czasTrwania, fn, res })); }
  const czekaj = s => animuj(s, () => {});
  const MALY = 0.55;   // wielkość LOGOKULFONA przed MEGA EWOLUCJĄ (część pełnej)
  const efekty = stworzEfekty(arena, animuj, () => jakosc === 'niska' ? 0.45 : 1);
  // środek Kulfona na danym stanowisku (wyżej dla dużych form)
  const srodek = strona => { const o = walczacy[strona], m = o && o.userData.skala || 1; return (o ? o.position : stanowisko[strona]).clone().setY(0.08 + 0.7 * m); };

  async function polecenie(typ, d = {}) {
    if (typ === 'start') { efekty.wyczysc(); W = d; tryb = 'walka'; oddalenie = null; ustawTloWalki(W); stanowisko = W.dwa ? STAN2 : STAN1; for (const s of STRONY) if (walczacy[s]) { arena.remove(walczacy[s]); walczacy[s] = null; } if (W.dziki) { const e = podmienWalczacego('e'); e.scale.setScalar(1); } uloz(arena, aKam); return czekaj(0.2); }
    if (typ === 'koniec') { tryb = 'swiat'; W = null; kula.visible = false; efekty.wyczysc(); return; }
    if (typ === 'wykrzyknik') {   // trener zauważył gracza: „!” nad głową
      const p = postacie.get(d.id); if (!p) return;
      const B = bryly({ calosc: true }); B.walec(0, 0.1, 0, 0.34, 0.045, 0.09, '#e03030'); B.kula(0, 0.43, 0, 0.09, 0.06, 0.09, '#e03030', { detal: 1 }); B.kula(0, 0, 0, 0.065, 0.065, 0.065, '#e03030', { detal: 1 });
      const w = B.build(MATERIAL.swiecacy, { odbiera: false })[0]; w.matrixAutoUpdate = true; w.position.y = 1.45; p.root.add(w);
      await animuj(0.8, k => { w.scale.setScalar(Math.min(1, k * 4)); });
      p.root.remove(w); w.geometry.dispose(); return;
    }
    if (typ === 'trzesienie') { wstrzas = 1.2; return czekaj(1.2); }   // trzęsienie ziemi: kamera drży
    if (typ === 'ryk') {   // olbrzym na mapie ryczy: nadyma się, kamera drży, nad głową wielki napis
      const p = postacie.get(d.id); if (!p) return;
      const e = etykieta('RRRAAARRR!', '#ff9030'), wys = d.wys || 5; e.position.y = wys; p.root.add(e); wstrzas = 1.6;
      await animuj(1.7, k => { const f = Math.sin(k * Math.PI); p.cialo.scale.setScalar(1 + 0.1 * f); p.cialo.rotation.x = -0.12 * f; e.scale.set(7 * (0.6 + 0.6 * f), 1.75 * (0.6 + 0.6 * f), 1); e.position.x = Math.sin(k * 70) * 0.08; e.material.opacity = Math.min(1, (1 - k) * 5); });
      p.cialo.scale.setScalar(1); p.cialo.rotation.x = 0; p.root.remove(e); e.material.map.dispose(); e.material.dispose(); return;
    }
    if (tryb !== 'walka' && typ !== 'nowyKulfon') return;
    const s = d.strona;
    if (typ === 'wyslij') { const o = podmienWalczacego(s, d.m), sk = W.dwa ? 0.85 : W.pokazowa ? MALY : 1; o.scale.setScalar(0.01); efekty.wybuch(srodek(s), ['#ff4040', '#ffffff', '#ffe060'], 26, { sila: 2.6, g: 2, r: 0.08, zycie: 0.5 }); return animuj(0.35, k => o.scale.setScalar(Math.max(0.01, sk * k * (1 + 0.15 * Math.sin(k * Math.PI))))); }
    if (typ === 'powrot') { const o = walczacy[s]; if (!o) return; return animuj(0.25, k => o.scale.setScalar(Math.max(0.01, 1 - k))); }
    if (typ === 'atak') {
      const o = walczacy[s]; if (!o) return; const sc = d.cel || (s.startsWith('p') ? 'e' : 'p');
      const swoi = STRONY.filter(x => x[0] === s[0] && x !== s && walczacy[x] && walczacy[x].visible).map(x => walczacy[x].position);
      return efekty.atak({ ruch: d.ruch, typ: d.typ, chybil: d.chybil, atak: o, cel: walczacy[sc], A: srodek(s), C: srodek(sc), swoi });
    }
    if (typ === 'trafienie') {
      const o = walczacy[s]; if (!o) return; const x0 = stanowisko[s].x;
      efekty.trafienie(srodek(s), d.typ, d);
      return animuj(d.e > 1 || d.kryt ? 0.6 : 0.45, k => { o.visible = Math.floor(k * 8) % 2 === 0; o.position.x = x0 + Math.sin(k * 40) * 0.08 * (1 - k); if (k >= 1) o.visible = true; });
    }
    if (typ === 'status') { const o = walczacy[s]; if (!o) return; efekty.status(srodek(s), d.w_gore); const sk = W.dwa ? 0.85 : 1; return animuj(0.4, k => o.scale.setScalar(sk * (1 + Math.sin(k * Math.PI * 2) * (d.w_gore ? 0.08 : -0.06)))); }
    if (typ === 'mdleje') { const o = walczacy[s]; if (!o) return; efekty.kurz(srodek(s)); const y0 = stanowisko[s].y; return animuj(0.5, k => { o.position.y = y0 - k * 1.6; o.scale.y = 1 - k * 0.5; }); }
    if (typ === 'mega') {   // MEGA EWOLUCJA: Kulfon wiruje w słupie światła i rośnie do pełnej wielkości
      const o = walczacy[s]; if (!o) return; const kat = o.rotation.y;
      await efekty.ewolucja(srodek(s).setY(0.6), 2.2, k => { o.rotation.y = kat + k * k * Math.PI * 6; o.scale.setScalar(MALY + (1 - MALY) * 0.5 * k); });
      return animuj(0.6, k => { o.rotation.y = kat; o.scale.setScalar(Math.min(1, MALY + (1 - MALY) * (0.5 + k)) * (1 + 0.15 * Math.sin(k * Math.PI))); });
    }
    if (typ === 'ucieka') {   // pokonany olbrzym odwraca się i ucieka w głąb areny (nie mdleje)
      const o = walczacy[s]; if (!o) return; const x0 = o.position.x, z0 = o.position.z, kat = o.rotation.y; let krok = 0;
      await animuj(0.5, k => { o.rotation.y = kat + k * (Math.PI * 0.8 - kat); });
      return animuj(1.5, k => { o.position.set(x0 + k * k * 9, 0.08 + Math.abs(Math.sin(k * Math.PI * 5)) * 0.5, z0 - k * k * 6); if (k * 5 > krok) { krok++; efekty.kurz(o.position); } if (k >= 1) o.visible = false; });
    }
    if (typ === 'kula') {
      const sk = d.strona && stanowisko[d.strona] ? d.strona : 'e';   // 2.17: w walce 2 na 2 kula leci w wybranego dzikiego
      const o = walczacy[sk], start = new THREE.Vector3(-3.5, 1.2, 3.5), koniec = stanowisko[sk].clone().add(new THREE.Vector3(0, 0.25, 0));
      kula.visible = true; kula.position.copy(start);
      await animuj(0.55, k => { kula.position.lerpVectors(start, koniec, k); kula.position.y += Math.sin(k * Math.PI) * 2.2; kula.rotation.z = -k * 10; });
      await animuj(0.25, k => o && o.scale.setScalar(Math.max(0.01, 1 - k)));
      for (let i = 0; i < d.potrzasniecia; i++) { await czekaj(0.25); await animuj(0.35, k => { kula.rotation.z = Math.sin(k * Math.PI * 2) * 0.5; }); }
      await czekaj(0.3);
      if (!d.zlapany) { const kon = W.dwa ? 0.85 : 1; kula.visible = false; await animuj(0.25, k => o && o.scale.setScalar(Math.max(0.01, kon * k))); }
      else { efekty.gwiazdki(koniec.clone(), 40); await animuj(0.5, k => { kula.position.y = koniec.y + Math.abs(Math.sin(k * Math.PI * 2)) * 0.15; }); }
      return;
    }
    if (typ === 'zabierz') {   // złapany w walce 2 na 2: kula i Kulfon znikają, walka trwa dalej
      kula.visible = false; if (walczacy[s]) { arena.remove(walczacy[s]); walczacy[s] = null; } return czekaj(0.2);
    }
    if (typ === 'ewolucja') {
      for (const x of STRONY) if (walczacy[x]) walczacy[x].visible = false; kula.visible = false;
      const stary = podmienWalczacego('p', d.m); stary.position.set(0, 0.08, -0.5); stary.rotation.y = 0.2;
      const g = GATUNKI[d.doId], nowy = new THREE.Group(); nowy.add(modelKulfona(g.szablon, g.paleta, 1.5 * (g.skala || 1), { gatunek: d.doId, dokladnie: true }), cienPod(2.2 * (g.skala || 1))); nowy.position.copy(stary.position); nowy.rotation.y = 0.2; nowy.visible = false; arena.add(nowy);
      nowy.userData.skala = g.skala || 1;
      // błyski coraz szybsze, stary i nowy na zmianę; dookoła słup światła i krążące iskry
      await efekty.ewolucja(stary.position.clone().setY(0.6), 2.8, k => { const szybko = Math.floor(k * k * 30) % 2 === 0; stary.visible = szybko; nowy.visible = !szybko; stary.rotation.y = nowy.rotation.y = 0.2 + k * k * 12; });
      stary.visible = false; nowy.visible = true; nowy.rotation.y = 0.2; arena.remove(stary); walczacy.p = nowy;
      return animuj(0.7, k => nowy.scale.setScalar(1 + Math.sin(k * Math.PI) * 0.25));
    }
    if (typ === 'poziom') { const p = walczacy.p; if (p && p.visible) efekty.gwiazdki(srodek('p'), 34); return czekaj(0.2); }
    if (typ === 'wygrana' || typ === 'pz') return;
  }

  // ---------------- jakość i FPS ----------------
  let jakosc = 'wysoka', reczna = false;
  const fps = { klatki: 0, okno: 0, wartosc: 0, niskie: 0 };
  function ustawJakosc(j, recznie) {
    jakosc = j; if (recznie) reczna = true;
    const q = JAKOSCI[j]; pogoda.ustaw({ oszczednie: j === 'niska' }); SZCZEGOLY.malo = j === 'niska';
    renderer.shadowMap.enabled = q.cien > 0; renderer.shadowMap.type = q.typ;
    if (q.cien) { slonce.shadow.mapSize.set(q.cien, q.cien); if (slonce.shadow.map) { slonce.shadow.map.dispose(); slonce.shadow.map = null; } }
    swiat.traverse(o => { if (o.material) [].concat(o.material).forEach(m => m.needsUpdate = true); });
    arena.traverse(o => { if (o.material) [].concat(o.material).forEach(m => m.needsUpdate = true); });
    // rozmiar obrazu zmieniamy dopiero, gdy nowe programy są gotowe – zmiana czyści ekran, więc wcześniej mignęłaby pustka
    const potem = () => { renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.pr)); rozmiar(); };
    if (tryb === 'walka') uloz(arena, aKam, potem); else uloz(swiat, kamera, potem);
  }
  function rozmiar() {
    const w = canvas.clientWidth || 640, h = canvas.clientHeight || 400;
    renderer.setSize(w, h, false);
    // Kąt kamery dobieramy do kształtu ekranu. 38° pasuje do komputera (16:10). W pionie na telefonie obraz jest wąski,
    // więc bierzemy szerszy kąt – inaczej w walce Kulfony wyszłyby poza brzegi. Na niskim ekranie (telefon poziomo) podjeżdżamy bliżej.
    const proporcje = w / h, kat = min => 2 * Math.atan(Math.tan(19 * Math.PI / 180) * Math.max(1, min / proporcje)) * 180 / Math.PI;
    kamera.fov = kat(0.85); aKam.fov = kat(1.35); kam.blizej = h < 460 ? 0.82 : 1;
    for (const k of [kamera, aKam]) { k.aspect = proporcje; k.updateProjectionMatrix(); }
  }
  new ResizeObserver(rozmiar).observe(canvas);

  let wstrzas = 0;
  // Karta graficzna potrzebuje osobnego programu (shadera) na każdy rodzaj materiału i układa go przy pierwszym użyciu.
  // Gdyby czekać na to w środku klatki, gra stałaby nawet kilka sekund. Dlatego prosimy o programy z wyprzedzeniem
  // i do czasu, aż będą gotowe, na ekranie zostaje ostatni obraz, a gra (ruch, dźwięk, sieć) działa dalej.
  let ukladane = 0, nrUkladania = 0;
  function uloz(sc, kamera, potem) {
    const nr = ukladane = ++nrUkladania; let raz = potem;
    const gotowe = () => { if (raz) { raz(); raz = null; } if (ukladane === nr) ukladane = 0; };
    renderer.compileAsync(sc, kamera).then(gotowe, gotowe); setTimeout(gotowe, 5000);   // najdłużej 5 s – potem rysujemy bez względu na wszystko
  }
  const rysuj = (sc, kamera, mozeCzekac) => { if (!mozeCzekac || !ukladane) renderer.render(sc, kamera); };
  // mozeCzekac: true w pętli gry; testy wołają klatka(dt) i dostają obraz od razu
  function klatka(dt, mozeCzekac = false) {
    czas += dt;
    for (let i = anim.length - 1; i >= 0; i--) {
      const a = anim[i]; a.t += dt; const k = Math.min(1, a.t / a.czas);
      try { a.fn(k); } catch (e) { console.error(e); }
      if (k >= 1) { anim.splice(i, 1); a.res(); }
    }
    // FPS: liczymy co 2 s; jeśli 3 razy z rzędu < 35, sami zmniejszamy jakość (chyba że gracz wybrał ręcznie)
    fps.klatki++; fps.okno += dt;
    if (fps.okno >= 2) {
      fps.wartosc = Math.round(fps.klatki / fps.okno); fps.klatki = 0; fps.okno = 0;
      fps.niskie = fps.wartosc < 35 && !document.hidden ? fps.niskie + 1 : 0;
      if (fps.niskie >= 3 && !reczna) {
        const i = KOLEJNOSC.indexOf(jakosc);
        if (i < KOLEJNOSC.length - 1) { ustawJakosc(KOLEJNOSC[i + 1]); fps.niskie = 0; onJakosc && onJakosc(jakosc, true); }
      }
    }
    if (tryb !== 'walka') for (const p of postacie.values()) if (p.zzz) {   // chmurka „zzz” kołysze się i lekko pulsuje
      p.zzz.position.set(0.25 * Math.sin(czas * 0.9), p.zzzY + 0.12 * Math.sin(czas * 1.6), 0); p.zzz.material.opacity = 0.75 + 0.25 * Math.sin(czas * 1.6);
    }
    if (tryb === 'walka') {
      for (const s of STRONY) { const o = walczacy[s]; if (o && o.visible) { const m = o.children[0], w = m.userData.skala || (m.userData.skala = m.scale.x), f = Math.sin(czas * 3 + STRONY.indexOf(s)); m.scale.set(w * (1 - f * 0.008), w * (1 + f * 0.018), w * (1 - f * 0.008)); } }   // oddech: Kulfon lekko rośnie i maleje, a łapy stoją na ziemi
      pogoda.walka(dt); efekty.klatka(dt); tlo.klatka(czas, dt);   // fale, płomienie, śnieg, ptaki
      const kk = efekty.kam;   // najazd kamery w ruchach popisowych (poza nimi same zera)
      const prog = W && W.dwa ? 1.2 : 1.45, cofnij = STRONY.reduce((m, s) => walczacy[s] ? Math.max(m, walczacy[s].userData.skala) : m, prog) - prog;   // olbrzymy: kamera staje dalej, żeby zmieściły się w kadrze (2 na 2 wcześniej, bo jest ciaśniej)
      const wielki = oddalenie = oddalenie === null ? cofnij : oddalenie + (cofnij - oddalenie) * Math.min(1, dt * 5);   // po zamianie Kulfona kamera przesuwa się płynnie
      aKam.position.set(0.2 + kk.x, 4.4 + kk.y + wielki * 2, 8.4 + kk.z + wielki * 6); aKam.lookAt(0.1 + kk.x * 0.8, 0.2 + kk.patrz + wielki * 1.3, -1.0);
      const w = efekty.wstrzas; if (w > 0) { aKam.position.x += Math.sin(czas * 61) * 0.14 * w; aKam.position.y += Math.cos(czas * 47) * 0.08 * w; }
      const n = tlo.nastroj;
      if (n.kolysanie) aKam.rotation.z += Math.sin(czas * 0.9) * 0.012 * n.kolysanie;   // na tratwie obraz lekko się kołysze
      const zm = efekty.zmrok, ci = efekty.cien; aHemi.color.set(n.hemiNiebo); if (zm) aHemi.color.lerp(efekty.swiatlo, zm);
      aHemi.intensity = n.hemi * (1 - 0.55 * ci) + efekty.blysk * 2.5; aSlonce.intensity = n.sila * (1 - 0.85 * ci);
      rysuj(arena, aKam, mozeCzekac);
      return;
    }
    kam.dyst += (kam.dystCel - kam.dyst) * Math.min(1, dt * 8);
    const dyst = kam.dyst * (kam.blizej || 1);
    kamera.position.set(cel.x, Math.sin(kam.pochylenie) * dyst, cel.z + Math.cos(kam.pochylenie) * dyst);
    kamera.lookAt(cel.x, 0.4, cel.z);
    pogoda.klatka(dt, cel, kamera.aspect);
    // środek cienia przesuwamy co całą kratkę, inaczej krawędzie cieni drżałyby przy chodzeniu
    const [sx, sy, sz] = slonce.userData.kierunek, sr = x => Math.round(x * 2) / 2;
    slonce.target.position.set(sr(cel.x), 0, sr(cel.z) - 1); slonce.position.set(sx, sy, sz).normalize().multiplyScalar(24).add(slonce.target.position);
    MATERIAL.swiecacy.color.setScalar(0.88 + 0.12 * Math.sin(czas * 2.2));   // lawa, płomienie i błyski schowków pulsują
    if (przejscia) {
      if ((sprawdzZamki += dt) > 0.5) { sprawdzZamki = 0; if (przejscia.nieaktualne()) ustawPrzejscia(); }   // np. po rozmowie szlaban się podnosi
      przejscia.klatka(czas, cel.x, cel.z);
    }
    if (wstrzas > 0) { wstrzas = Math.max(0, wstrzas - dt); kamera.position.x += Math.sin(czas * 60) * 0.12 * wstrzas; }
    rysuj(swiat, kamera, mozeCzekac);
  }

  // Które miejsce mapy wskazuje kursor? Z kamery przez kursor biegnie promień; szukamy, gdzie przecina
  // poziomą płaszczyznę na wysokości tułowia postaci (0,4 – tam patrzy kamera). Wynik: przesunięcie w polach
  // od środka kadru, czyli od gracza. Liczymy od kadru, a nie od samej postaci, bo kamera dogania gracza
  // z lekkim opóźnieniem i przy nieruchomym kursorze kierunek by skakał.
  const promien = new THREE.Raycaster(), tulow = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.4), trafienie = new THREE.Vector3(), kursor = new THREE.Vector2();
  function podKursorem(x, y) {
    promien.setFromCamera(kursor.set(x, y), kamera);
    return promien.ray.intersectPlane(tulow, trafienie) ? { dx: trafienie.x - cel.x, dy: trafienie.z - cel.z } : null;
  }

  function info() {
    const i = renderer.info.render;
    let gpu = 'nieznana';
    try { const gl = renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); if (e) gpu = gl.getParameter(e.UNMASKED_RENDERER_WEBGL); } catch (e) {}
    return { fps: fps.wartosc, wywolania: i.calls, trojkaty: i.triangles, jakosc, gpu };
  }

  ustawJakosc('wysoka');
  return {
    pogoda, ustawMape, dodajPostac, usunPostac, skupKamere, ustawPostacie, ustawKulfona, skokKamery, ustawInnych, emotka, polecenie, klatka, info,
    ustawJakosc, get jakosc() { return jakosc; }, get reczna() { return reczna; },
    przybliz(z) { kam.dystCel = Math.min(24, Math.max(8, kam.dystCel * (z > 0 ? 1.1 : 0.9))); },
    podKursorem,
    get tryb() { return tryb; },
    przejscia: () => przejscia ? przejscia.opis() : [],   // co stoi przy wyjściach z mapy (do testów)
    get arena() { return tlo && tlo.rodzaj; },   // które tło walki stoi na scenie (do testów)
    get kulfonId() { return kulfonId; }   // kto chodzi za graczem (do testów)
  };
}
