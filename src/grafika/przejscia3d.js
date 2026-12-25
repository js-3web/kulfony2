// =====================================================================
// PRZEJŚCIA – po czym gracz poznaje, że tędy wyjdzie z mapy i dokąd:
//  • biała strzałka na ziemi, która „podjeżdża” w stronę wyjścia,
//  • dwa słupki z lampami: zielone = otwarte, czerwone = zamknięte,
//  • czerwony X na ziemi i biało-czerwony szlaban, dopóki przejście jest zamknięte (nie tylko kolor – także kształt),
//  • szyld z nazwą miejsca, gdy gracz jest blisko (kłódka = zamknięte).
// Drzwi domów dostają tylko szyld, a wyjścia z domów – strzałkę i szyld.
// =====================================================================
import * as THREE from '../../vendor/three/three.module.js';
import { bryly, MATERIAL } from './ksztalty.js';
import { opisPrzejsc } from '../logika/drogi.js';

const OBROT = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
// kształty znaków (grot w górę, w polach mapy); rysujemy je dwa razy: szerzej ciemnym konturem i węziej kolorem
const STRZALKA = [[0, 0.42], [0.4, 0.02], [0.17, 0.02], [0.17, -0.36], [-0.17, -0.36], [-0.17, 0.02], [-0.4, 0.02]];
const ZAKAZ = [[0, 0.12], [0.24, 0.36], [0.36, 0.24], [0.12, 0], [0.36, -0.24], [0.24, -0.36], [0, -0.12], [-0.24, -0.36], [-0.36, -0.24], [-0.12, 0], [-0.36, 0.24], [-0.24, 0.36]];
const matZnaku = { k: new THREE.MeshBasicMaterial({ color: '#18284a' }), w: new THREE.MeshBasicMaterial({ color: '#ffffff' }), r: new THREE.MeshBasicMaterial({ color: '#f03838' }) };
const plaski = (wzor, gruby) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(wzor.map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.02, bevelEnabled: true, bevelThickness: 0.02, bevelSize: gruby, bevelSegments: 3, curveSegments: 1 }); g.rotateX(-Math.PI / 2); return g; };
const ZNAKI = {};   // cztery wspólne kształty dla wszystkich map
const ksztaltZnaku = wzor => { const n = wzor === ZAKAZ ? 'zakaz' : 'strzalka'; return ZNAKI[n] || (ZNAKI[n] = [plaski(wzor, 0.085), plaski(wzor, 0.02)]); };
const WIDAC_SZYLD = 6.5, WIDAC_DRZWI = 1.8;   // z ilu pól widać szyld wyjścia / drzwi

function znak(wzor, kier) {   // płaski znak na ziemi, obrócony w stronę wyjścia
  const [dx, dy] = OBROT[kier], g = new THREE.Group(), [kontur, srodek] = ksztaltZnaku(wzor), s = new THREE.Mesh(srodek, wzor === ZAKAZ ? matZnaku.r : matZnaku.w);
  s.position.y = 0.025; g.add(new THREE.Mesh(kontur, matZnaku.k), s); g.rotation.y = Math.atan2(-dx, -dy); return g;
}

function szyld(p) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), czcionka = 'bold 40px "Courier New",monospace';
  x.font = czcionka;
  const klodka = p.zamkniete ? 44 : 0, w = Math.ceil(x.measureText(p.nazwa).width) + 40 + klodka, h = 68;
  c.width = w; c.height = h;   // zmiana rozmiaru czyści ustawienia rysowania
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.fillStyle = p.zamkniete ? '#7a2028' : '#18284a'; x.fillRect(5, 5, w - 10, h - 10);
  if (klodka) {
    x.strokeStyle = '#ffffff'; x.lineWidth = 5; x.beginPath(); x.arc(38, 30, 9, Math.PI, 0); x.stroke();
    x.fillStyle = '#ffffff'; x.fillRect(24, 30, 28, 22); x.fillStyle = '#7a2028'; x.fillRect(35, 37, 6, 9);
  }
  x.font = czcionka; x.fillStyle = '#ffffff'; x.textBaseline = 'middle'; x.fillText(p.nazwa, 20 + klodka, h / 2 + 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, fog: false }));
  s.scale.set(w / 150, h / 150, 1); s.renderOrder = 8; return s;
}

export function zbudujPrzejscia(mapa, flagi) {
  const grupa = new THREE.Group(), lista = opisPrzejsc(mapa, flagi), B = bryly({ calosc: true }), L = bryly({ calosc: true }), ruchome = [];
  for (const p of lista) {
    const [dx, dy] = OBROT[p.kier], wMapie = p.ax >= 0 && p.ay >= 0 && p.ax < mapa.w && p.ay < mapa.h;
    const [sx, sy] = !mapa.wnetrze || (wMapie && mapa.kafle[p.ay][p.ax] === 'E') ? [p.ax, p.ay] : [p.x, p.y];   // w budynku: na wycieraczce, a przy schodach i drzwiach w ścianie – przed nimi
    const wejscie = p.drzwi && !mapa.wnetrze;   // drzwi domu od strony ulicy
    const zx = sx + (p.drzwi ? 0 : dx * 0.3), zy = sy + (p.drzwi ? 0 : dy * 0.3);   // za słupkami, żeby ich lampy nie zasłaniały znaku
    if (!wejscie) {
      const s = znak(p.zamkniete ? ZAKAZ : STRZALKA, p.kier); s.position.set(zx, 0.1, zy); grupa.add(s);
      if (!p.zamkniete) ruchome.push({ s, x: zx, y: zy, dx, dy });
    }
    for (const [x, y] of p.strzalki) { const s = znak(STRZALKA, p.kier); s.position.set(x, 0.1, y); grupa.add(s); ruchome.push({ s, x, y, dx, dy }); }   // dodatkowe strzałki na ścieżce, daleko przed wyjściem
    if (!p.drzwi) {
      const kx = p.x + dx * 0.44, ky = p.y + dy * 0.44;   // słupki stoją na krawędzi mapy, po obu stronach drogi
      for (const b of [-0.45, 0.45]) {
        const x = kx + dy * b, y = ky + dx * b;
        B.walec(x, 0, y, 0.92, 0.075, 0.055, '#f4f0e8', { boki: 12 }); B.walec(x, 0.24, y, 0.16, 0.078, 0.074, '#18284a', { boki: 12, denko: false });
        L.kula(x, 1.0, y, 0.12, 0.12, 0.12, p.zamkniete ? '#e02020' : '#28c860', { gora: p.zamkniete ? '#ff7060' : '#90ffb0', cien: 0.1 });
      }
      if (p.zamkniete) for (let i = 0; i < 5; i++) { const b = (i - 2) * 0.17; B.add(kx + dy * b, 0.62, ky + dx * b, dx ? 0.08 : 0.17, 0.16, dx ? 0.17 : 0.08, i % 2 ? '#ffffff' : '#e03030'); }
    }
    const wDol = mapa.wnetrze && p.kier === 'down';   // w domu szyld wisi pod strzałką, żeby jej nie zasłaniał
    p.szx = sx; p.szy = wDol ? mapa.h - 0.05 : sy; p.wys = wDol ? 0 : 1.75;
  }
  const slupki = []; if (B.ile) slupki.push(...B.build(MATERIAL.bryla, { cien: true })); if (L.ile) slupki.push(...L.build(MATERIAL.swiecacy, { odbiera: false })); if (slupki.length) grupa.add(...slupki);

  const zamki = l => l.map(p => +p.zamkniete + 2 * p.zastawione).join(''), stan = zamki(lista);
  return {
    grupa,
    // czy fabuła otworzyła jakieś przejście od czasu narysowania? (wtedy scena buduje je od nowa)
    nieaktualne: () => zamki(opisPrzejsc(mapa, flagi)) !== stan,
    klatka(czas, gx, gy) {
      const k = (czas * 0.9) % 1, wysun = Math.sin(Math.min(1, k * 1.6) * Math.PI) * 0.16;
      for (const r of ruchome) r.s.position.set(r.x + r.dx * wysun, 0.1, r.y + r.dy * wysun);
      for (const p of lista) {
        const widac = !p.zastawione && Math.hypot(p.x - gx, p.y - gy) < (p.drzwi ? WIDAC_DRZWI : WIDAC_SZYLD);
        if (widac && !p.szyld) { p.szyld = szyld(p); p.szyld.position.set(p.szx, p.wys, p.szy); grupa.add(p.szyld); }   // szyld powstaje dopiero, gdy jest potrzebny
        if (p.szyld) p.szyld.visible = widac;
      }
    },
    opis: () => lista.map(p => ({ do: p.do, nazwa: p.nazwa, zamkniete: p.zamkniete, szyld: !!(p.szyld && p.szyld.visible) })),   // do testów
    zwolnij() {   // pamięć karty graficznej; kształty strzałek i materiały są wspólne, własne są tylko słupki i szyldy
      for (const o of slupki) o.geometry.dispose(); for (const p of lista) if (p.szyld) { p.szyld.material.map.dispose(); p.szyld.material.dispose(); }
    }
  };
}
