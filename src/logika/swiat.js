// =====================================================================
// ŚWIAT – zasady poruszania się: kolizje, przejścia, postacie, trenerzy,
// spotkania w trawie. Czysta logika na danych z src/dane/mapy.js.
// =====================================================================
import { GATUNKI } from '../dane/kulfony.js';
import { MAPY, SOLIDNE, PRZEZ_LADE, WARUNKOWE } from '../dane/mapy.js';
import { stworzKulfona, rnd, losInt } from './kulfon.js';
import { aktywne } from './wydarzenia.js';
import { schowekNa } from './schowki.js';

export const KIER = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
export const ODWROTNIE = { up: 'down', down: 'up', left: 'right', right: 'left' };

export function kafel(mapa, x, y) {
  const m = MAPY[mapa];
  return (y >= 0 && y < m.h && x >= 0 && x < m.w) ? m.kafle[y][x] : null;
}

// NAWIEDZONA mapa (2.20): m.nawiedzona = flaga, która zdejmuje czar. Do tego czasu mapa jest ciemna, a dzikie świnki agresywne.
export const nawiedzona = (mapa, flagi) => { const m = MAPY[mapa]; return !!(m && m.nawiedzona && !(flagi && flagi[m.nawiedzona])); };

// Ukryta ścieżka (2.20): wpis { bez: 'flaga', kafle } w m.zmiany – dopóki flagi nie ma, te pola wyglądają i działają inaczej.
export function kafelUkryty(m, x, y, flagi) {
  for (const z of m.zmiany || []) if (z.bez && !flagi[z.bez] && z.kafle[x + ',' + y]) return z.kafle[x + ',' + y];
  return null;
}

// npc.ukryj: 'flaga' – znika, gdy flaga ustawiona; npc.wymaga: 'flaga' – pojawia się dopiero z flagą
// ukryteNpc: postacie schowane „z zewnątrz” – np. NPC taty znika, gdy prawdziwy tata gra online
export const ukryteNpc = new Set();
// legenda (n.legenda = [gatunek, poziom]) znika po złapaniu, a po nieudanej walce „śpi” do wizyty w Kulfocentrum
export const npcWidoczny = (n, G) => !ukryteNpc.has(n.id) && !(n.ukryj && G.flagi[n.ukryj]) && !(n.wymaga && !G.flagi[n.wymaga]) &&
  !(n.legenda && (G.flagi['zlapany_' + n.id] || G.flagi['spi_' + n.id]));
export const npcNa = (mapa, x, y, G) => MAPY[mapa].npc.find(n => n.x === x && n.y === y && npcWidoczny(n, G));

export function moznaWejsc(mapa, x, y, G) {
  const k = kafelUkryty(MAPY[mapa], x, y, G.flagi) || kafel(mapa, x, y);
  if (k === null || npcNa(mapa, x, y, G)) return false;
  if (k === '~') return !!MAPY[mapa].morze;              // po morzu pływa się łódką
  const war = (MAPY[mapa].warunki || {})[k] || WARUNKOWE[k];
  if (war) return !!G.flagi[war];                         // zboże, pęknięta skała, zawał, drzwi laboratorium
  return !SOLIDNE.has(k);
}

// Lód (kafel „i”): kto na niego wejdzie, jedzie dalej w tę samą stronę, aż trafi na zwykły grunt albo przeszkodę.
export const slizgaSie = (G) => kafel(G.mapa, G.x, G.y) === 'i' && moznaWejsc(G.mapa, G.x + KIER[G.kier][0], G.y + KIER[G.kier][1], G);
// Gdzie zatrzyma się gracz, który rusza z (x, y) w stronę kier? (do testów i walidatora zagadek lodowych)
export function dokadDojedzie(mapa, x, y, kier, G) {
  const [dx, dy] = KIER[kier];
  if (!moznaWejsc(mapa, x + dx, y + dy, G)) return null;
  do { x += dx; y += dy; } while (kafel(mapa, x, y) === 'i' && moznaWejsc(mapa, x + dx, y + dy, G));
  return [x, y];
}

// DOM LUSTER: kto stanie na lustrze (kafel „O”), wychodzi z drugiego lustra tej samej pary. Zwraca [x, y] albo null.
export function drugieLustro(mapa, x, y) {
  const k = x + ',' + y, para = (MAPY[mapa].lustra || []).find(l => l.includes(k));
  return para ? (para[0] === k ? para[1] : para[0]).split(',').map(Number) : null;
}

export function przejscie(mapa, x, y, kier) {
  return MAPY[mapa].przejscia.find(p => p.x === x && p.y === y && p.kier === kier) || null;
}

// Co jest przed graczem? Zwraca { typ: 'npc'|'skrzynia'|'tabliczka'|'schowek'|'kafel', ... } albo null
export function coPrzedGraczem(G) {
  const [dx, dy] = KIER[G.kier], x = G.x + dx, y = G.y + dy, m = MAPY[G.mapa], k = kafel(G.mapa, x, y);
  let n = npcNa(G.mapa, x, y, G);
  if (!n && PRZEZ_LADE.has(k)) n = npcNa(G.mapa, x + dx, y + dy, G);
  if (n) return { typ: 'npc', npc: n };
  const klucz = x + ',' + y;
  if (m.skrzynie[klucz]) return { typ: 'skrzynia', klucz, skrzynia: m.skrzynie[klucz] };
  if (m.tabliczki[klucz]) return { typ: 'tabliczka', klucz, tekst: m.tabliczki[klucz] };
  const s = schowekNa(G.mapa, x, y);
  if (s) return { typ: 'schowek', schowek: s, kafel: k };
  if (k) return { typ: 'kafel', kafel: k, x, y };
  return null;
}

// Trener widzi gracza, jeśli stoi w linii jego wzroku, bez przeszkód po drodze.
export function trenerWidzi(G) {
  for (const n of MAPY[G.mapa].npc) {
    if (!n.trener || !npcWidoczny(n, G) || G.flagi['pokonany_' + n.id]) continue;
    const [dx, dy] = KIER[n.kier];
    for (let i = 1; i <= n.trener.wzrok; i++) {
      const x = n.x + dx * i, y = n.y + dy * i;
      if (x === G.x && y === G.y) return { npc: n, odleglosc: i };
      if (!moznaWejsc(G.mapa, x, y, G)) break;
    }
  }
  return null;
}

// Krok w wysokiej trawie: czy wyskoczył dziki Kulfon? Zwraca Kulfona albo null.
export function losujSpotkanie(G) {
  const m = MAPY[G.mapa];
  const k = kafelUkryty(m, G.x, G.y, G.flagi) || kafel(G.mapa, G.x, G.y), trawa = k === ',' || (m.spotkania && m.spotkania.woda && k === '~');
  if (!m.spotkania || !trawa || !G.druzyna.some(k => k.pz > 0)) return null;
  if (rnd() >= (nawiedzona(G.mapa, G.flagi) && m.spotkania.szansaDuch || m.spotkania.szansa)) return null;
  return losujZListy(m.spotkania.lista);
}
function losujZListy(lista0) {
  // wydarzenie taty „rzadkie”: waga odwrócona – najrzadsze gatunki wyskakują najczęściej
  const lista = aktywne('rzadkie') ? lista0.map(([id, a, b, w]) => [id, a, b, 100 / w]) : lista0, suma = lista.reduce((s, e) => s + e[3], 0);
  let r = rnd() * suma;
  for (const [id, a, b, w] of lista) { if ((r -= w) < 0) return stworzKulfona(id, losInt(a, b)); }
  const [id, a, b] = lista[lista.length - 1]; return stworzKulfona(id, losInt(a, b));
}

// 2.17: drużyna braci w trawie – wyskakuje DRUGI dziki Kulfon z tej samej listy co pierwszy.
// Bez wybrednych Kulfonów (z przysmakiem, np. CHRUMAS) – ich zagadka działa tylko w walce 1 na 1.
export function drugiDziki(G, pierwszy) {
  const m = MAPY[G.mapa], lista = ((m.spotkania && m.spotkania.lista) || []).filter(([id]) => !GATUNKI[id].przysmak);
  if (!lista.length) return stworzKulfona(pierwszy.id, pierwszy.lvl);
  return losujZListy(lista);
}

// Pierwszy sprawny Kulfon – chodzi za graczem po świecie
export const prowadzacy = G => G.druzyna.find(k => k.pz > 0) || null;

// TOWARZYSZ (2.13, życzenie dla Tymka): CHRUMAS chodzi za graczem na stałe, niezależnie od drużyny.
// Opcja jest tylko na koncie TYMKA i dopiero, gdy ma złapanego CHRUMASA. Wybór siedzi w G.flagi.towarzysz
// (flagi zapisują się same – nie trzeba zmieniać formatu zapisu).
export const TOWARZYSZE = ['chrumas'];
export const towarzyszDostepny = G => String(G.imie).toUpperCase() === 'TYMEK' && TOWARZYSZE.some(id => G.zlapane[id]);
export function kulfonZaGraczem(G) {
  const t = G.flagi.towarzysz;
  if (t && TOWARZYSZE.includes(t) && G.zlapane[t] && towarzyszDostepny(G)) return t;
  const k = prowadzacy(G); return k ? k.id : null;
}

// Najbliższe pole, na które gracz może wejść (szukanie wszerz od (x, y)). Do przywołania przez tatę (2.15.1):
// tata w podglądzie chodzi przez ściany, więc jego pole może być w ścianie albo w wodzie.
export function najblizszeWolne(mapa, x, y, G, bez = []) {
  const m = MAPY[mapa]; if (!m) return null;
  const wolne = (a, b) => moznaWejsc(mapa, a, b, G) && !bez.some(([c, d]) => c === a && d === b);
  x = Math.max(0, Math.min(m.w - 1, x | 0)); y = Math.max(0, Math.min(m.h - 1, y | 0));
  const byl = new Set([x + ',' + y]), kolejka = [[x, y]];
  while (kolejka.length) {
    const [a, b] = kolejka.shift();
    if (wolne(a, b)) return [a, b];
    for (const [dx, dy] of Object.values(KIER)) {
      const c = a + dx, d = b + dy, k = c + ',' + d;
      if (c < 0 || d < 0 || c >= m.w || d >= m.h || byl.has(k)) continue;
      byl.add(k); kolejka.push([c, d]);
    }
  }
  return null;
}
