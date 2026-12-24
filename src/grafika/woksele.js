// =====================================================================
// WOKSELE – klocki. Z pikselowych szablonów 16×16 robimy bryły 3D
// („wyciągamy” obrazek w głąb, jak z klocków). Pomysł z prototypu Kulfonowa.
//
// Wydajność: wszystkie klocki jednego obiektu idą do JEDNEGO InstancedMesh,
// czyli karta graficzna rysuje setki klocków jednym poleceniem (1 „draw call”).
// =====================================================================
import * as THREE from '../../vendor/three/three.module.js';
import { TPL, PLASTERKI } from '../dane/szablony.js';

export const KONTUR = '#282828';
export const kostka = new THREE.BoxGeometry(1, 1, 1);

// Zbieracz klocków: add(...) dla każdego klocka, na końcu build() → jedna siatka
export function paczka() {
  const L = [];
  return {
    get ile() { return L.length; },
    add(x, y, z, w, h, d, kolor) { L.push([x, y, z, w, h, d, kolor]); },
    build({ cien = true, material } = {}) {
      const m = new THREE.InstancedMesh(kostka, material || new THREE.MeshLambertMaterial(), Math.max(1, L.length));
      const o = new THREE.Object3D(), c = new THREE.Color();
      L.forEach(([x, y, z, w, h, d, col], i) => {
        o.position.set(x, y, z); o.scale.set(w, h, d); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(col));
      });
      m.count = L.length; m.castShadow = cien; m.receiveShadow = true;
      m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
      return m;
    }
  };
}

// Odcień koloru: r = 0…1 (losowe z pozycji), k = siła zmiany jasności
export const odcien = (hex, r, k = 0.07) => '#' + new THREE.Color(hex).offsetHSL(0, 0, (r - 0.5) * k).getHexString();
export const szum = (x, y) => { const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return s - Math.floor(s); };

// warstwy: [[szablon, paleta, bezOczu, kontur], ...] – kolejne plasterki od przodu do tyłu.
// kontur: true = zostaw czarny obrys także w środku bryły (np. oczy schowane za wystającym pyskiem)
function bryla(warstwy, rozmiar) {
  const B = paczka(), s = rozmiar / 16, n = warstwy.length;
  warstwy.forEach(([tpl, pal, bezOczu, kontur], li) => {
    const kol = { k: KONTUR, w: '#ffffff', a: pal[0], b: pal[1], c: pal[2], d: pal[3] || '#404060', h: pal[4] || '#583818' };
    const srodek = !kontur && li > 0 && li < n - 1, wzor = TPL[tpl], dol = Math.max(16, wzor.length) - 0.5;   // ostatni wiersz stoi na ziemi
    wzor.forEach((wiersz, y) => [...wiersz].forEach((ch, x) => {
      let c = bezOczu && ch === 'w' ? 'a' : ch;
      if (srodek && c === 'k') {   // w środku bryły kontur zamieniamy na kolor sąsiada (inaczej z boku widać czarne pasy)
        const q = i => /[a-hw]/.test(wiersz[i] || '') ? wiersz[i] : null;
        c = q(x + 1) || q(x - 1) || q(x + 2) || q(x - 2) || 'k'; if (c === 'w') c = 'a';
      }
      if (kol[c]) B.add((x - 7.5) * s, (dol - y) * s, ((n - 1) / 2 - li) * s, s, s, s, kol[c]);
    }));
  });
  return B.build();
}

const pamiec = new Map();   // te same modele budujemy raz i potem tylko klonujemy (oszczędność pamięci)
function zPamieci(klucz, fn) {
  if (!pamiec.has(klucz)) pamiec.set(klucz, fn());
  const wzor = pamiec.get(klucz), kopia = new THREE.InstancedMesh(wzor.geometry, wzor.material, wzor.count);
  kopia.instanceMatrix = wzor.instanceMatrix; kopia.instanceColor = wzor.instanceColor;
  kopia.castShadow = true; kopia.receiveShadow = true; return kopia;
}

// Człowiek: przód (hd + tył hu) i osobna bryła z profilu (hl), jak w prototypie
export function modelCzlowieka(pal) {
  const k = pal.join();
  const przod = zPamieci('cz-p' + k, () => bryla([['hd', pal], ['hd', pal], ['hd', pal], ['hd', pal], ['hd', pal], ['hu', pal]], 0.95));
  const bok = zPamieci('cz-b' + k, () => bryla(Array(6).fill(['hl', pal]), 0.95));
  return { przod, bok };
}

// Kulfon (albo zwierzę): 6 takich samych plasterków z oczami tylko z przodu; olbrzymy mają własną listę (PLASTERKI)
export function modelKulfona(szablon, pal, rozmiar = 0.72) {
  return zPamieci('k-' + szablon + pal.join() + rozmiar, () => {
    const L = [];
    if (PLASTERKI[szablon]) for (const [tpl, ile, kontur] of PLASTERKI[szablon]) for (let i = 0; i < ile; i++) L.push([tpl, pal, !kontur && tpl === szablon, kontur]);
    else for (let i = 0; i < 6; i++) L.push([szablon, pal, i > 0]);
    return bryla(L, rozmiar);
  });
}

// Duch (PYSIEK, 2.20): ten sam model, ale półprzezroczysty i lekko świecący. Jeden wspólny materiał dla wszystkich duchów.
const duchMat = new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.72, emissive: '#28406a' });
export function jakDuch(model) { model.material = duchMat; model.castShadow = false; return model; }

// Okrągły cień pod postacią (tani – bez liczenia prawdziwego cienia)
const cienGeo = new THREE.CircleGeometry(0.32, 20), cienMat = new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.22, depthWrite: false });
export function cienPod(r = 1) { const m = new THREE.Mesh(cienGeo, cienMat); m.rotation.x = -Math.PI / 2; m.position.y = 0.015; m.scale.setScalar(r); return m; }
