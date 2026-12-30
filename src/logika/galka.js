// =====================================================================
// GAŁKA – kółko do sterowania palcem na telefonie i tablecie. Czysta logika:
// dostaje wychylenie gałki i odpowiada, w którą stronę iść.
//
// Postać chodzi tylko w liniach prostych: w górę, w dół, w lewo albo w prawo.
// Gałka wychylona na skos wybiera ten kierunek, w który wychylona jest mocniej.
// =====================================================================
const MARTWE = 0.28;                 // mniejsze wychylenie = stój (palec prawie na środku kółka)
const STOPNIE = 180 / Math.PI;
const ZAPAS = 10;                    // o tyle stopni trzeba przekroczyć przekątną, żeby skręcić – bez tego palec trzymany na skos robiłby z drogi schodki
const KATY = { right: 0, down: 90, left: 180, up: 270 };   // zgodnie z ruchem wskazówek zegara

// x, y – wychylenie od -1 do 1 (y rośnie w dół, jak na ekranie); poprzedni – ostatni kierunek albo null.
// Zwraca 'up' / 'down' / 'left' / 'right' albo null (stój).
export function kierunekGalki(x, y, poprzedni = null) {
  if (Math.hypot(x, y) < MARTWE) return null;
  const kat = Math.atan2(y, x) * STOPNIE;
  const odchylenie = k => Math.abs((kat - KATY[k] + 540) % 360 - 180);   // o ile stopni palec mija się z kierunkiem k (0–180)
  if (poprzedni && odchylenie(poprzedni) <= 45 + ZAPAS) return poprzedni;
  return Object.keys(KATY).reduce((a, b) => odchylenie(b) < odchylenie(a) ? b : a);
}
