// =====================================================================
// PORTRETY – małe zdjęcia modeli 3D do menu, Kulfodeksu i kart Kulfonów.
// Osobny, mały „aparat” (drugi WebGLRenderer) robi każdemu gatunkowi JEDNO zdjęcie i chowa je do pamięci;
// potem menu tylko kopiuje gotowy obrazek. Zdjęcia robimy po jednym między klatkami gry, żeby nic nie przycinało.
// =====================================================================
import * as THREE from '../../vendor/three/three.module.js';
import { GATUNKI } from '../dane/kulfony.js';
import { zbudujSiatke, jakDuch } from './kulfony3d.js';
import { materialKulfonow } from './rzezba.js';

const BOK = 256, gotowe = new Map(), kolejka = [];
let aparat = null, dziala = false;

function przygotuj() {
  if (aparat !== null) return aparat;
  try {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.outputColorSpace = THREE.SRGBColorSpace; r.setPixelRatio(1); r.setSize(BOK, BOK, false); r.setClearColor(0, 0);
    const scena = new THREE.Scene(), slonce = new THREE.DirectionalLight('#fff4dd', 2.2); slonce.position.set(-4, 9, 7);
    scena.add(new THREE.HemisphereLight('#ffffff', '#a0a890', 2.1), slonce);
    aparat = { r, scena, kamera: new THREE.PerspectiveCamera(22, 1, 0.1, 40), material: materialKulfonow() };
  } catch (e) { aparat = false; }   // brak drugiego płótna 3D (stara karta) – w menu zostaną obrazki z pikseli
  return aparat;
}

function zdjecie(id) {
  if (gotowe.has(id)) return gotowe.get(id);
  const a = przygotuj(); if (!a) return null;
  const g = GATUNKI[id], siatka = zbudujSiatke(g.szablon, g.paleta, id), m = new THREE.Mesh(siatka, a.material);
  if (g.duch) jakDuch(m);
  m.rotation.y = -0.38; m.updateMatrixWorld(); a.scena.add(m);
  // kadr: cały Kulfon mieści się w kwadracie, bez względu na to, jak jest wysoki albo szeroki. Maluchy zajmują mniejszą część kadru
  // (najmniejsze około 3/4, olbrzymy cały) i stoją na jego dolnym brzegu, więc w KULFODEKSIE widać, kto jest mały, a kto wielki.
  const czesc = Math.min(1, 0.78 + 0.18 * Math.max(0, (g.skala || 1) - 0.5));
  const p = new THREE.Box3().setFromObject(m, true), s = p.getCenter(new THREE.Vector3()), w = p.getSize(new THREE.Vector3()), ciasno = Math.max(w.y * 1.04 + w.z * 0.12, w.x) * 1.06, bok = ciasno / czesc;
  s.y += (bok - ciasno) / 2;
  const d = bok / 2 / Math.tan(11 * Math.PI / 180) + w.z / 2; a.kamera.position.set(s.x, s.y + d * 0.24, s.z + d * 0.97); a.kamera.lookAt(s);
  a.r.render(a.scena, a.kamera); a.scena.remove(m);
  const c = document.createElement('canvas'); c.width = c.height = BOK; c.getContext('2d').drawImage(a.r.domElement, 0, 0);
  siatka.dispose(); gotowe.set(id, c); return c;
}

function pracuj() {
  const z = kolejka.shift(); if (!z) { dziala = false; return; }
  if (z.c.isConnected || z.proby++ > 2) z.rysuj(); else kolejka.push(z);   // okno zdążyło się zamknąć? po kilku próbach i tak robimy zdjęcie
  setTimeout(pracuj, gotowe.size && !kolejka.length ? 0 : 4);
}

// <canvas> z portretem gatunku; bok w pikselach strony, cien = sama ciemna sylwetka (widziany, ale niezłapany).
// zastepstwo() → obrazek z pikseli, gdyby 3D nie zadziałało
export function portret(id, bok, cien, zastepstwo) {
  const c = document.createElement('canvas'), skala = Math.min(2, window.devicePixelRatio || 1);
  c.className = 'portret'; c.width = c.height = Math.round(bok * skala); c.style.width = c.style.height = bok + 'px';
  const rysuj = () => {
    const x = c.getContext('2d'); let o = null; try { o = zdjecie(id); } catch (e) { console.error(e); }
    if (!o) o = zastepstwo();
    x.imageSmoothingQuality = 'high'; x.clearRect(0, 0, c.width, c.height); x.drawImage(o, 0, 0, c.width, c.height);
    if (cien) { x.globalCompositeOperation = 'source-in'; x.fillStyle = '#303848'; x.fillRect(0, 0, c.width, c.height); }
    c.dataset.gotowy = '1';
  };
  if (gotowe.has(id)) rysuj();
  else { kolejka.push({ c, rysuj, proby: 0 }); if (!dziala) { dziala = true; setTimeout(pracuj, 0); } }
  return c;
}
