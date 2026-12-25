// =====================================================================
// GAŁKA – kółko do sterowania palcem na telefonie. Czysta logika: dostaje
// wychylenie gałki i odpowiada, w którą stronę iść – także na ukos.
//
// Świat gry jest zbudowany z pól, więc kierunków jest osiem: cztery proste
// i cztery ukośne. Ukos to jeden krok po przekątnej: o pole w bok i o pole w górę/dół.
// =====================================================================
import { KIER, kafel, moznaWejsc, przejscie } from './swiat.js';

const MARTWE = 0.28;                 // mniejsze wychylenie = stój (palec prawie na środku kółka)
const STOPNIE = 180 / Math.PI;
const ZAPAS = 7;                     // o tyle stopni trzeba przekroczyć granicę, żeby zmienić kierunek – bez tego postać drżałaby na granicy
const WYCINKI = [['right'], ['right', 'down'], ['down'], ['left', 'down'], ['left'], ['left', 'up'], ['up'], ['right', 'up']];   // co 45°, zgodnie z ruchem wskazówek zegara

// x, y – wychylenie od -1 do 1 (y rośnie w dół, jak na ekranie); poprzedni – ostatni wynik albo null.
// Zwraca null (stój) albo { kier, ukos }: kier – główny kierunek (w tę stronę postać patrzy), ukos – drugi kierunek albo null.
export function kierunekGalki(x, y, poprzedni = null) {
  if (Math.hypot(x, y) < MARTWE) return null;
  const kat = (Math.atan2(y, x) * STOPNIE + 360) % 360;
  if (poprzedni) {
    const nr = WYCINKI.findIndex(w => w.length === (poprzedni.ukos ? 2 : 1) && w.includes(poprzedni.kier) && (!poprzedni.ukos || w.includes(poprzedni.ukos)));
    const roznica = Math.abs((kat - nr * 45 + 540) % 360 - 180);
    if (roznica <= 22.5 + ZAPAS) return poprzedni;
  }
  const w = WYCINKI[Math.round(kat / 45) % 8];
  if (w.length === 1) return { kier: w[0], ukos: null };
  // na ukos postać patrzy tam, dokąd szła przed chwilą; gdy rusza z miejsca – tam, gdzie gałka wychylona jest mocniej
  const pierwszy = poprzedni && w.includes(poprzedni.kier) ? poprzedni.kier : Math.abs(x) >= Math.abs(y) ? w[0] : w[1];
  return { kier: pierwszy, ukos: w.find(k => k !== pierwszy) };
}

// Gałka na ukos na prawdziwej mapie: co zrobić z następnym krokiem?
//   { ukos: true }  – krok po przekątnej,
//   { kier }        – zwykły krok w tę stronę (po przekątnej się nie da, więc postać sunie wzdłuż przeszkody).
// Między dwiema przeszkodami stykającymi się rogami nie ma przejścia: oba pola obok muszą być wolne.
// Drzwi i lód działają tylko przy wychyleniu na wprost, żeby nie wejść tam przypadkiem.
export function krokNaUkos(G, kier, ukos) {
  const [ax, ay] = KIER[kier], [bx, by] = KIER[ukos];
  const lod = (x, y) => kafel(G.mapa, x, y) === 'i', wolne = (x, y) => moznaWejsc(G.mapa, x, y, G) && !lod(x, y);
  if (lod(G.x, G.y)) return { kier };
  const wyjscie = k => przejscie(G.mapa, G.x, G.y, k), drzwi = k => !!(wyjscie(k) || {}).drzwi;
  const glowny = !drzwi(kier) && wolne(G.x + ax, G.y + ay), boczny = !drzwi(ukos) && wolne(G.x + bx, G.y + by);
  if (glowny && boczny && wolne(G.x + ax + bx, G.y + ay + by)) return { ukos: true };
  for (const k of [kier, ukos]) if (wyjscie(k) && !drzwi(k)) return { kier: k };   // brzeg mapy: wychodzimy bez zatrzymania
  return { kier: glowny || !boczny ? kier : ukos };
}
