// =====================================================================
// MYSZKA – w którą stronę ma iść gracz, gdy trzymamy przycisk myszy.
// Czysta logika: dostaje przesunięcie kursora względem gracza (w polach mapy)
// i odpowiada kierunkiem 'up'/'down'/'left'/'right' albo null (stój).
// Zamianę piksela na ekranie na pole mapy robi scena.podKursorem().
// =====================================================================
import { KIER, kafel, moznaWejsc, przejscie, coPrzedGraczem } from './swiat.js';

const MARTWE = 0.5;      // kursor na samym graczu (pół pola w każdą stronę) – gracz stoi
const PRZEWAGA = 1.3;    // zmieniamy oś dopiero, gdy druga jest wyraźnie dłuższa – bez tego przy ruchu na ukos postać by się trzęsła
const BOK = 0.6;         // o tyle pól kursor musi być w bok, żeby gracz sam obszedł przeszkodę

// dx, dy – gdzie jest kursor względem gracza; poprzedni – kierunek z ostatniego kroku (albo null);
// wolne(k) – czy w stronę k da się iść; wolneBokiem(k) – czy wolno tam skręcić, omijając przeszkodę
export function kierunekZaKursorem(dx, dy, poprzedni, wolne, wolneBokiem = wolne) {
  const ax = Math.abs(dx), ay = Math.abs(dy);
  if (ax < MARTWE && ay < MARTWE) return null;
  const poziom = dx > 0 ? 'right' : 'left', pion = dy > 0 ? 'down' : 'up';
  let wPoziomie = ax > ay;
  if (poprzedni === poziom && ax >= MARTWE && ay < ax * PRZEWAGA) wPoziomie = true;
  if (poprzedni === pion && ay >= MARTWE && ax < ay * PRZEWAGA) wPoziomie = false;
  const glowny = wPoziomie ? poziom : pion, boczny = wPoziomie ? pion : poziom, bok = wPoziomie ? ay : ax;
  if (!wolne(glowny) && bok >= BOK && wolneBokiem(boczny)) return boczny;
  return glowny;   // także gdy droga zamknięta: gracz odwraca się w tę stronę (np. do postaci, z którą chce porozmawiać)
}

// To samo dla prawdziwej mapy. Omijając przeszkodę, gracz nie wchodzi przypadkiem w drzwi ani na lód:
// tam trzeba wskazać kierunek wprost.
export function kierunekMyszy(G, dx, dy, poprzedni) {
  const pole = k => [G.x + KIER[k][0], G.y + KIER[k][1]];
  const wejdzie = k => moznaWejsc(G.mapa, ...pole(k), G), drzwi = k => !!przejscie(G.mapa, G.x, G.y, k);
  return kierunekZaKursorem(dx, dy, poprzedni, k => drzwi(k) || wejdzie(k),
    k => !drzwi(k) && wejdzie(k) && kafel(G.mapa, ...pole(k)) !== 'i' && kafel(G.mapa, G.x, G.y) !== 'i');
}

// Kliknięcie osoby albo skrzyni TUŻ OBOK gracza działa jak odwrócenie się i SPACJA. Zwraca kierunek,
// w którym stoi kliknięta rzecz, albo null (wtedy to zwykłe chodzenie za kursorem).
// innyGracz(x, y) – czy na tym polu stoi brat albo tata (gra online).
// „Obok” liczy tak samo jak SPACJA (coPrzedGraczem), więc działa też rozmowa przez ladę w sklepie.
const TRAFIENIE = 0.6;   // kliknięcie do tylu pól od środka też się liczy (głowa postaci wystaje ponad jej pole)
export function kierunekKliku(G, dx, dy, innyGracz = () => false) {
  const blisko = (x, y, r = TRAFIENIE) => Math.max(Math.abs(G.x + dx - x), Math.abs(G.y + dy - y)) <= r;
  for (const kier of Object.keys(KIER)) {
    const x = G.x + KIER[kier][0], y = G.y + KIER[kier][1];
    if (innyGracz(x, y)) { if (blisko(x, y)) return kier; continue; }
    const co = coPrzedGraczem({ ...G, kier }), n = co && co.typ === 'npc' && co.npc;
    if (!n && !(co && co.typ === 'skrzynia')) continue;
    if (blisko(x, y) || (n && (blisko(n.x, n.y) || blisko(n.x, n.y + (n.dy || 0), Math.max(TRAFIENIE, (n.rozmiar || 1) / 2))))) return kier;   // olbrzym jest narysowany większy i dalej niż jego pole
  }
  return null;
}
