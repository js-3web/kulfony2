// =====================================================================
// TEST W PRZEGLĄDARCE (Playwright) – przechodzi cały etap 1 jak gracz:
//   nowa gra → mama → laboratorium i starter → wyjście z miasta → trener MAREK
//   → Radzyniowo → babcia Danusia → warsztat i walka z wujkiem Jackiem → koniec etapu
//   → odświeżenie strony i wczytanie zapisu.
// Do tego mierzy klatki/s i liczbę wywołań rysowania na każdej mapie.
// Uruchom:  node tests/e2e.mjs        (zrzuty ekranu lądują w tests/zrzuty/)
// =====================================================================
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const KORZEN = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ZRZUTY = path.join(KORZEN, 'tests', 'zrzuty');
fs.mkdirSync(ZRZUTY, { recursive: true });

// mały serwer plików (moduły JS nie działają z file://)
const TYPY = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png' };
const serwer = http.createServer((req, res) => {
  const p = path.join(KORZEN, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  const plik = p.endsWith('/') ? p + 'index.html' : p;
  if (!plik.startsWith(KORZEN) || !fs.existsSync(plik)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPY[path.extname(plik)] || 'application/octet-stream' }); fs.createReadStream(plik).pipe(res);
}).listen(0);
const URL_GRY = 'http://localhost:' + serwer.address().port + '/';

let bledy = 0;
const ok = (w, opis) => { console.log((w ? '  ✓ ' : '  ✗ ') + opis); if (!w) bledy++; };

const przegladarka = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const strona = await przegladarka.newPage({ viewport: { width: 1280, height: 860 } });
const bledyStrony = [];
strona.on('pageerror', e => bledyStrony.push(e.message));
strona.on('console', m => { if (m.type() === 'error') bledyStrony.push(m.text()); });

const czekaj = ms => strona.waitForTimeout(ms);
const K = () => strona.evaluate(() => { const k = window.KULFONY2; return k && k.G ? { mapa: k.G.mapa, x: k.G.x, y: k.G.y, zajety: k.zajety, okna: k.okna, idzie: k.idzie, scena: k.scena, flagi: k.G.flagi, druzyna: k.G.druzyna.map(m => m.id + ':' + m.lvl), plecak: k.G.plecak } : null; });
async function klawisz(k, ile = 1, przerwa = 120) { for (let i = 0; i < ile; i++) { await strona.keyboard.press(k); await czekaj(przerwa); } }
// „Klikaj A”, aż wszystkie okna się zamkną i skrypt się skończy (pierwsza opcja w menu = TAK / WALCZ / pierwszy ruch)
async function klikajA(maks = 400) {
  for (let i = 0; i < maks; i++) {
    const s = await K(); if (s && !s.zajety && !s.okna && !s.idzie) return true;
    await strona.keyboard.press('Space'); await czekaj(90);
  }
  return false;
}
async function krok(kier, ile = 1) {
  const KL = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' }[kier];
  for (let i = 0; i < ile; i++) {
    await strona.keyboard.down(KL); await czekaj(60); await strona.keyboard.up(KL);
    for (let j = 0; j < 50; j++) { const s = await K(); if (!s.idzie) break; await czekaj(30); }
    await czekaj(80);
    const s = await K(); if (s.zajety || s.okna) return s;
  }
  return K();
}
const teleport = (m, x, y) => strona.evaluate(([m, x, y]) => window.KULFONY2.teleport(m, x, y), [m, x, y]);
const zrzut = n => strona.screenshot({ path: path.join(ZRZUTY, n + '.png') });

console.log('KULFONY 2 – test w przeglądarce');
await strona.goto(URL_GRY);
await strona.waitForFunction(() => window.KULFONY2 && window.KULFONY2.okna, null, { timeout: 30000 });
await zrzut('01-tytul');

// --- nowa gra (bez internetu) ---
await klawisz('ArrowDown'); await klawisz('Space', 1, 300); await klawisz('Space'); await strona.waitForSelector('#imie-forma:not([hidden])');
await strona.fill('#imie', 'TESTER'); await strona.click('#imie-forma button[type=submit]');
await strona.waitForFunction(() => window.KULFONY2.G);
await strona.evaluate(() => window.KULFONY2.ustawLosowanie(() => 0.99));   // bez dzikich Kulfonów po drodze, zawsze trafiamy
await klikajA();
let s = await K();
ok(s.mapa === 'dom_gracza' && s.x === 3 && s.y === 2, 'nowa gra zaczyna się w domu');

// --- mama (6,3): podejdź do (5,3) i porozmawiaj ---
await krok('right', 2); await krok('down', 1); await krok('right', 1); await klawisz('Space'); await czekaj(300);
await zrzut('02-mama'); await klikajA();
// --- wyjście z domu: drzwi na (3,5) ---
await krok('down', 2); await krok('left', 2); await krok('down', 1); await czekaj(700);   // stół omijamy dołem
s = await K(); ok(s.mapa === 'kulfonowo' && s.x === 3 && s.y === 6, 'wyjście z domu na ulicę Kulfonowa');
await zrzut('03-kulfonowo');
// --- próba wyjścia z miasta bez Kulfona ---
await teleport('kulfonowo', 19, 7); await czekaj(300); await krok('right', 1); await czekaj(200);
s = await K(); ok(s.mapa === 'kulfonowo' && s.okna, 'bez Kulfona nie da się wyjść z miasta (mama woła)'); await klikajA();
// --- laboratorium: drzwi (16,5), wejście z (16,6) ---
await teleport('kulfonowo', 16, 6); await czekaj(300); await krok('up', 1); await czekaj(500);
s = await K(); ok(s.mapa === 'lab', 'wejście do laboratorium');
await krok('up', 2); await krok('left', 1); await krok('up', 1);   // (4,4) patrzy na stół, za nim profesor
await klawisz('Space'); await czekaj(200);
for (let i = 0; i < 12; i++) { await klawisz('Space', 1, 150); }
await zrzut('04-wybor-startera');
await klikajA();
s = await K(); ok(s.druzyna.length === 1 && s.flagi.starter, 'profesor daje startera: ' + s.druzyna.join(', '));
ok(s.plecak.kula === 5, 'i 5 KULFOKUL');
await zrzut('05-lab-z-kulfonem');
// wzmacniamy startera do testu przejścia (balans sprawdza test logiki, tu sprawdzamy przebieg gry)
await strona.evaluate(() => { const G = window.KULFONY2.G; const m = G.druzyna[0]; m.lvl = 14; m.pd = 14 ** 3; });
await strona.evaluate(() => window.KULFONY2.wylecz());

// --- na wschód: droga, trener MAREK na (12,5) patrzy w dół na drogę ---
await teleport('kulfonowo', 18, 7); await czekaj(300); await krok('right', 2); await czekaj(500);
s = await K(); ok(s.mapa === 'droga' && s.x === 0 && s.y === 7, 'wyjście na DROGĘ DO RADZYNIOWA');
await zrzut('06-droga');
s = await krok('right', 14);
ok(s.zajety || s.okna, 'MAREK zauważa gracza (' + s.x + ',' + s.y + ')');
await czekaj(1500); await zrzut('07-walka');
await klikajA(600);
s = await K(); ok(s.flagi.pokonany_marek && s.scena === 'swiat', 'walka z MARKIEM wygrana, powrót do świata');
await zrzut('08-po-walce');
// --- dalej do Radzyniowa ---
await teleport('droga', 33, 7); await czekaj(300); await krok('right', 3); await czekaj(500);
s = await K(); ok(s.mapa === 'radzyniowo', 'dotarcie do RADZYNIOWA');
await zrzut('09-radzyniowo');
// --- babcia: drzwi (5,4), wejście z (5,5) ---
await teleport('radzyniowo', 5, 5); await czekaj(300); await krok('up', 1); await czekaj(500);
s = await K(); ok(s.mapa === 'dom_babci', 'wejście do domu babci Danusi');
await krok('right', 2); await krok('up', 2);   // (6,3) patrzy na babcię (6,2)
await klawisz('Space'); await czekaj(300); await zrzut('10-babcia'); await klikajA();
s = await K(); ok(s.plecak.pierog === 3, 'babcia daje 3 pierogi');
const lecz = await strona.evaluate(() => window.KULFONY2.G.leczenie);
ok(lecz.mapa === 'radzyniowo' && lecz.x === 5 && lecz.y === 5, 'dom babci = punkt powrotu');
// --- warsztat: drzwi (18,4), wejście z (18,5) ---
await teleport('radzyniowo', 18, 5); await czekaj(300); await krok('up', 1); await czekaj(500);
s = await K(); ok(s.mapa === 'warsztat', 'wejście do warsztatu wujka Jacka');
await zrzut('11-warsztat');
await krok('up', 3); await krok('left', 2); await krok('up', 1);   // (5,3) patrzy na Jacka (5,2); stoły warsztatowe omijamy z prawej
await klawisz('Space'); await czekaj(200);
await klikajA(800);
s = await K(); ok(s.flagi.jacek_pokonany, 'wujek Jacek pokonany – prosi o deski na tratwę');
// --- połamany most: bez tratwy nie popłyniesz ---
await teleport('radzyniowo', 22, 8); await czekaj(300); await krok('right', 1); await czekaj(300);
s = await K(); ok(s.okna && s.mapa === 'radzyniowo' && s.x === 22, 'bez tratwy przez rzekę się nie przepłynie');
await zrzut('12-most'); await klikajA();
// --- deski: od babci (na piechotę) i ze sklepiku (flaga – sklep testujemy osobno) ---
await teleport('radzyniowo', 5, 5); await czekaj(300); await krok('up', 1); await czekaj(500);
await krok('right', 2); await krok('up', 2); await klawisz('Space'); await czekaj(300); await klikajA();
await strona.evaluate(() => { window.KULFONY2.G.flagi.deska_sklep = 1; });
await teleport('warsztat', 7, 6); await czekaj(300);
await krok('up', 3); await krok('left', 2); await krok('up', 1); await klawisz('Space'); await czekaj(200); await klikajA();
s = await K(); ok(s.flagi.deska_babcia && s.flagi.tratwa, 'babcia daje deskę, wujek Jacek buduje TRATWĘ');
await teleport('radzyniowo', 22, 8); await czekaj(300); await krok('right', 1); await czekaj(700);
s = await K(); ok(s.mapa === 'trzcinowy' && s.x === 0, 'tratwą przez WIELKĄ RZEKĘ na TRZCINOWY SZLAK');
await zrzut('12b-trzcinowy');
await teleport('radzyniowo', 12, 8); await czekaj(300);

// --- zapis i wczytanie ---
await strona.reload(); await strona.waitForFunction(() => window.KULFONY2 && window.KULFONY2.okna, null, { timeout: 30000 });
await zrzut('13-tytul-z-zapisem');
await klawisz('ArrowDown'); await klawisz('Space', 1, 300); await klawisz('Space'); await czekaj(500); await klikajA();
s = await K(); ok(s && s.mapa === 'radzyniowo' && s.flagi.jacek_pokonany && s.druzyna.length === 1, 'po odświeżeniu zapis się wczytuje');

// --- wydajność na mapach (programowa karta graficzna w chmurze – liczby orientacyjne) ---
const wyniki = {};
for (const [m, x, y] of [['kulfonowo', 9, 9], ['droga', 18, 7], ['radzyniowo', 12, 8], ['lab', 5, 6]]) {
  await teleport(m, x, y); await czekaj(4500);
  wyniki[m] = await strona.evaluate(() => window.KULFONY2.info());
}
for (const [m, i] of Object.entries(wyniki)) console.log(`  · ${m}: ${i.fps} FPS, ${i.wywolania} wywołań rysowania, ${i.trojkaty} trójkątów, jakość ${i.jakosc}`);
console.log('  · karta graficzna: ' + wyniki.kulfonowo.gpu);
const zapisaneBledy = await strona.evaluate(() => localStorage.getItem('kulfony2_bledy'));
ok(!zapisaneBledy, 'gra nie zapisała żadnego błędu');
ok(bledyStrony.length === 0, 'brak błędów JavaScript na stronie' + (bledyStrony.length ? ': ' + bledyStrony.slice(0, 3).join(' | ') : ''));

await przegladarka.close(); serwer.close();
console.log(bledy ? `\nTEST W PRZEGLĄDARCE: ${bledy} BŁĘDÓW` : '\nTEST W PRZEGLĄDARCE: OK');
process.exit(bledy ? 1 : 0);
