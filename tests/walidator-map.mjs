// =====================================================================
// WALIDATOR MAP – uruchom:  node tests/walidator-map.mjs
// Sprawdza, czy mapy są poprawne, zanim ktokolwiek w nie zagra:
//  • każdy wiersz ma tę samą długość, znane kafle
//  • budynki pokrywają się z kaflami B/D, drzwi prowadzą do istniejących wnętrz
//  • każde przejście ląduje na polu, po którym da się chodzić, i ma drogę powrotną
//  • postacie i skrzynie stoją na mapie, w dobrym miejscu
//  • z pola startowego da się dojść do każdego przejścia, NPC, skrzyni i tabliczki
//  • schowki leżą na szafach, kamieniach, drzewach…, mają inne id i da się przed nimi stanąć
//  • każdy Kulfon z etapu da się zdobyć (starter, dzika trawa albo ewolucja)
// Kończy się kodem 1 przy pierwszym błędzie listy (żeby test w CI był czerwony).
// =====================================================================
import { MAPY, SOLIDNE, START, DOM } from '../src/dane/mapy.js';
import { GATUNKI, RUCHY, PRZEDMIOTY, ZLAPALNE } from '../src/dane/kulfony.js';
import { SCHOWKI, GDZIE, PUSTE } from '../src/dane/schowki.js';
import { drugieLustro } from '../src/logika/swiat.js';
import { DROGA } from '../src/logika/drogi.js';
import { celLiny } from '../src/logika/lina.js';
import { TPL } from '../src/dane/szablony.js';
import { STARTERY, PREZENTY_FABULY, JESZCZE_NIEDOSTEPNE } from '../src/logika/fabula-dane.js';

const bledy = [], ok = (w, opis) => { if (!w) bledy.push(opis); };
const ZNANE = new Set('.,=f~mTSBDFKXcg_#Eklstqrhw PpRdbYCZvaouLjiUOQx'.split('').filter(c => c !== ' '));
const DIR = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

const kafel = (m, x, y) => (y >= 0 && y < m.h && x >= 0 && x < m.w) ? m.kafle[y][x] : null;
// zapora = postać, która znika po zdobyciu flagi (np. śpiący CHRUMAS) – przez nią da się przejść
const npcNa = (m, x, y) => m.npc.find(n => n.x === x && n.y === y && !n.zapora);
// zboże / pęknięta skała / zawał traktujemy jako przejezdne (flagę da się zdobyć – sprawdzają to testy fabuły);
// po wodzie da się płynąć tylko na mapach „morze”
const chodliwe = (m, x, y) => { const k = kafel(m, x, y); return k !== null && (k === '~' ? !!m.morze : !SOLIDNE.has(k)) && !npcNa(m, x, y); };

for (const [id, m] of Object.entries(MAPY)) {
  m.kafle.forEach((r, y) => {
    ok(r.length === m.w, `${id}: wiersz ${y} ma ${r.length} znaków zamiast ${m.w}`);
    [...r].forEach((c, x) => ok(ZNANE.has(c), `${id}: nieznany kafel "${c}" na (${x},${y})`));
  });
  // budynki
  for (const b of m.budynki || []) {
    for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) {
      const k = kafel(m, x, y), drzwi = b.drzwi && x === b.drzwi[0] && y === b.drzwi[1];
      ok(k === (drzwi ? 'D' : 'B'), `${id}: budynek ${b.do} – na (${x},${y}) jest "${k}", a powinno być ${drzwi ? 'D' : 'B'}`);
    }
    if (!b.do) continue;   // budynek bez drzwi (wiatrak)
    ok(b.drzwi[1] === b.y + b.h - 1, `${id}: drzwi budynku ${b.do} nie są w dolnej ścianie`);
    ok(MAPY[b.do] && MAPY[b.do].wnetrze, `${id}: drzwi prowadzą do nieistniejącego wnętrza ${b.do}`);
  }
  // każdy kafel B/D należy do jakiegoś budynku
  m.kafle.forEach((r, y) => [...r].forEach((c, x) => {
    if (c === 'B' || c === 'D') ok((m.budynki || []).some(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h), `${id}: kafel ${c} na (${x},${y}) bez budynku`);
  }));
  // przejścia
  for (const p of m.przejscia) {
    const cel = MAPY[p.do];
    ok(cel, `${id}: przejście do nieistniejącej mapy ${p.do}`); if (!cel) continue;
    ok(chodliwe(m, p.x, p.y), `${id}: przejście stoi na polu, na które nie da się wejść (${p.x},${p.y})`);
    ok(chodliwe(cel, p.tx, p.ty), `${id} → ${p.do}: lądowanie na złym polu (${p.tx},${p.ty}) "${kafel(cel, p.tx, p.ty)}"`);
    const [dx, dy] = DIR[p.kier], nx = p.x + dx, ny = p.y + dy;
    ok(p.drzwi || p.przeprawa || kafel(m, nx, ny) === null, `${id}: przejście (${p.x},${p.y}) nie prowadzi poza mapę`);
    ok(cel.przejscia.some(q => q.do === id && q.x === p.tx && q.y === p.ty), `${id} → ${p.do}: brak drogi powrotnej z (${p.tx},${p.ty})`);
  }
  // NPC
  for (const n of m.npc) {
    ok(kafel(m, n.x, n.y) !== null && (!SOLIDNE.has(kafel(m, n.x, n.y)) || (n.legenda && kafel(m, n.x, n.y) === '~')), `${id}: ${n.id} stoi na złym polu (${n.x},${n.y})`);
    ok(n.mowi || n.skrypt || n.trener || n.legenda, `${id}: ${n.id} nic nie mówi`);
    if (n.legenda) ok(GATUNKI[n.legenda[0]], `${id}: nieznana legenda ${n.legenda[0]}`);
    ok(!n.szablon || TPL[n.szablon], `${id}: ${n.id} ma nieznany szablon`);
    if (n.trener) for (const [g, l] of n.trener.druzyna) ok(GATUNKI[g] && l >= 1 && l <= 100, `${id}: trener ${n.id} ma złego Kulfona ${g}/${l}`);
    ok(!m.przejscia.some(p => p.tx === n.x && p.ty === n.y), `${id}: ${n.id} stoi na polu lądowania`);
  }
  // skrzynie z kilkoma nagrodami, lustra w parach, kopce ze skarbem
  for (const [k, s] of Object.entries(m.skrzynie)) if (s.nagroda) ok(s.nagroda.kd > 0 && Object.entries(s.nagroda.przedmioty).every(([p, ile]) => PRZEDMIOTY[p] && ile > 0), `${id}: skrzynia ${k} ma złą nagrodę`);
  m.kafle.forEach((r, y) => [...r].forEach((c, x) => { if (c === 'O') ok(drugieLustro(id, x, y), `${id}: lustro (${x},${y}) bez pary`); }));
  for (const l of m.lustra || []) for (const k of l) { const [x, y] = k.split(',').map(Number); ok(kafel(m, x, y) === 'O', `${id}: w ${k} powinno stać lustro`); }
  if (m.skarb) { const [x, y] = m.skarb.split(',').map(Number); ok(kafel(m, x, y) === 'x', `${id}: skarb nie leży pod kopcem`); }
  for (const k of Object.keys(m.skrzynie)) { const [x, y] = k.split(',').map(Number); ok(kafel(m, x, y) === 'c', `${id}: skrzynia bez kafla c na ${k}`); }
  m.kafle.forEach((r, y) => [...r].forEach((c, x) => { if (c === 'c') ok(m.skrzynie[x + ',' + y], `${id}: kafel skrzyni bez zawartości (${x},${y})`); if (c === 'S') ok(m.tabliczki[x + ',' + y], `${id}: tabliczka bez napisu (${x},${y})`); }));
  for (const [k, s] of Object.entries(m.skrzynie)) ok(!s.przedmiot || PRZEDMIOTY[s.przedmiot], `${id}: skrzynia ${k} ma nieznany przedmiot ${s.przedmiot}`);
  if (m.spotkania) for (const [g, a, b] of m.spotkania.lista) { ok(GATUNKI[g] && a <= b, `${id}: złe spotkanie ${g}`); ok(m.kafle.some(r => r.includes(m.spotkania.woda ? '~' : ',')), `${id}: spotkania bez wysokiej trawy`); }
}

// osiągalność całego świata (z drzwiami i przejściami), poczynając od startu
const odw = new Set([START.mapa + ':' + START.x + ',' + START.y]), kol = [[START.mapa, START.x, START.y]];
while (kol.length) {
  const [id, x, y] = kol.pop(), m = MAPY[id];
  const zLustra = drugieLustro(id, x, y);   // DOM LUSTER: wejście w lustro przenosi do jego pary
  for (const [k, [dx, dy]] of [...Object.entries(DIR), ...(zLustra ? [['lustro', [zLustra[0] - x, zLustra[1] - y]]] : [])]) {
    const p = m.przejscia.find(q => q.x === x && q.y === y && q.kier === k);
    const [nid, nx, ny] = p ? [p.do, p.tx, p.ty] : [id, x + dx, y + dy];
    const key = nid + ':' + nx + ',' + ny;
    if (!odw.has(key) && chodliwe(MAPY[nid], nx, ny)) { odw.add(key); kol.push([nid, nx, ny]); }
  }
}
const sasiad = (id, x, y) => Object.values(DIR).some(([dx, dy]) => odw.has(id + ':' + (x + dx) + ',' + (y + dy)) ||
  (MAPY[id].npc.length && odw.has(id + ':' + (x + 2 * dx) + ',' + (y + 2 * dy))));   // przez ladę
for (const [id, m] of Object.entries(MAPY)) {
  ok(m.przejscia.every(p => odw.has(id + ':' + p.x + ',' + p.y)), `${id}: nie da się dojść do któregoś przejścia`);
  for (const n of m.npc) ok(sasiad(id, n.x, n.y), `${id}: nie da się podejść do ${n.id}`);
  for (const k of [...Object.keys(m.skrzynie), ...Object.keys(m.tabliczki)]) { const [x, y] = k.split(',').map(Number); ok(sasiad(id, x, y), `${id}: nie da się podejść do ${k}`); }
}
// LINA AWARYJNA: wychodzi na wolne, osiągalne pole na mapie, z której już nie trzeba uciekać
for (const [id, m] of Object.entries(MAPY)) {
  if (!m.lina) continue;
  const c = celLiny(id);
  ok(c && MAPY[c.mapa], `${id}: lina prowadzi donikąd (lina: true działa tylko we wnętrzu z drzwiami)`); if (!c || !MAPY[c.mapa]) continue;
  ok(odw.has(c.mapa + ':' + c.x + ',' + c.y), `${id}: lina wyprowadza na złe pole ${c.mapa} (${c.x},${c.y})`);
  ok(!MAPY[c.mapa].lina && !MAPY[c.mapa].wnetrze, `${id}: lina nie wyprowadza na zewnątrz (${c.mapa})`);
}
ok(odw.has(DOM.mapa + ':' + DOM.x + ',' + DOM.y), 'pole DOM (powrót po przegranej) jest nieosiągalne');

// schowki z ukrytymi przedmiotami – gracz musi stanąć tuż obok (nie przez ladę)
const idSchowkow = new Set();
for (const [id, l] of Object.entries(SCHOWKI)) {
  const m = MAPY[id]; ok(m, `schowki: nie ma mapy ${id}`); if (!m) continue;
  for (const [k, s] of Object.entries(l)) {
    const [x, y] = k.split(',').map(Number), c = kafel(m, x, y);
    ok(GDZIE[c] && PUSTE[c] && SOLIDNE.has(c), `${id}: schowek ${s.id} leży na złym kaflu "${c}" (${k})`);
    ok(!idSchowkow.has(s.id), `${id}: powtórzone id schowka ${s.id}`); idSchowkow.add(s.id);
    ok(s.kd > 0 || (PRZEDMIOTY[s.przedmiot] && s.ile > 0), `${id}: schowek ${s.id} ma złą zawartość`);
    ok(!m.tabliczki[k] && !m.skrzynie[k], `${id}: schowek ${s.id} zasłania tabliczka albo skrzynia`);
    ok(c !== 'R' || odw.has(id + ':' + x + ',' + (y + 1)), `${id}: szczeliny schowka ${s.id} nie widać (skała musi mieć wolne pole od dołu)`);
    ok(c !== 'T' || !DROGA.has((m.kafle[y - 1] || '')[x]), `${id}: dziwne drzewo ${s.id} zasłania drogę (przesuń je z pola tuż pod drogą)`);
    ok(Object.values(DIR).some(([dx, dy]) => odw.has(id + ':' + (x + dx) + ',' + (y + dy))), `${id}: nie da się stanąć przed schowkiem ${s.id} (${k})`);
  }
}

// czy każdy Kulfon da się zdobyć
const zdobywalne = new Set([...STARTERY, ...PREZENTY_FABULY, ...JESZCZE_NIEDOSTEPNE]);
for (const m of Object.values(MAPY)) { if (m.spotkania) for (const [g] of m.spotkania.lista) zdobywalne.add(g); for (const n of m.npc) if (n.legenda) zdobywalne.add(n.legenda[0]); }
let zmiana = true;
while (zmiana) { zmiana = false; for (const g of [...zdobywalne]) { const e = GATUNKI[g].ewo; if (e && !zdobywalne.has(e[1])) { zdobywalne.add(e[1]); zmiana = true; } } }
for (const g of ZLAPALNE) ok(zdobywalne.has(g), `Kulfona ${g} nie da się zdobyć`);
for (const [g, d] of Object.entries(GATUNKI)) {
  ok(TPL[d.szablon], `${g}: brak szablonu ${d.szablon}`);
  for (const [, r] of d.ucz) ok(RUCHY[r], `${g}: nieznany ruch ${r}`);
  ok(!d.ewo || GATUNKI[d.ewo[1]], `${g}: ewoluuje w nieistniejącego Kulfona`);
}

// tymczasowe mapy (regaty) są osiągane skryptem – nie liczymy ich do „nieosiągalnych”
const pola = odw.size;
if (bledy.length) { console.error('WALIDATOR MAP: ' + bledy.length + ' błędów'); for (const b of bledy) console.error(' ✗ ' + b); process.exit(1); }
console.log(`WALIDATOR MAP: OK – ${Object.keys(MAPY).length} map, ${pola} osiągalnych pól, ${ZLAPALNE.length} Kulfonów do zdobycia, ${idSchowkow.size} schowków.`);
