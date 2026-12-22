// =====================================================================
// TEST LISTY ZMIAN (2.18.0) – w przeglądarce (Playwright): okno CO NOWEGO? pokazuje się
// każdemu graczowi raz po aktualizacji. Zrzuty ekranu: tests/zrzuty/zmiany-*.png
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
const TYPY = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png' };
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
const kontekst = await przegladarka.newContext({ viewport: { width: 960, height: 640 } });
const bledyStrony = [];


const KLUCZ = 'kulfony2_zapis_v1:FRANEK';
const stary = { wersja: 1, imie: 'FRANEK', mapa: 'kulfonowo', x: 9, y: 9, druzyna: [{ id: 'zarus', lvl: 12 }], flagi: { starter: 'zarus' }, czasGry: 3600, zapisano: 1 };   // zapis sprzed 2.18 (bez pola „zmiany”)
const s = await kontekst.newPage();
s.on('pageerror', e => bledyStrony.push(e.message));
const czekaj = ms => s.waitForTimeout(ms);
const okno = () => s.evaluate(() => { const e = document.querySelector('.nowosci'); return e ? { wersje: [...e.querySelectorAll('h2')].map(x => x.textContent), punkty: e.querySelectorAll('.nowosc').length } : null; });
const stan = () => s.evaluate(() => { const k = window.KULFONY2; return { gra: k.tryb === 'gra', zmiany: k.G && k.G.zmiany, zajety: k.zajety, okna: k.okna, wersja: k.wersja }; });
const wybrane = () => s.evaluate(() => (document.querySelector('.menu-poz.wybrana') || {}).textContent || '');
async function opcja(tekst) {
  await s.waitForSelector('.menu-poz.wybrana', { timeout: 30000 });
  for (let i = 0; i < 25 && !(await wybrane()).includes(tekst); i++) { await s.keyboard.press('ArrowDown'); await czekaj(120); }
  await s.keyboard.press('Space'); await czekaj(400);
}
// ekran tytułowy → gra; wraca, gdy gra ruszyła i widać okno albo wolnego gracza
async function wejdz(adres, ...opcje) {
  await s.goto(URL_GRY + adres);
  await s.waitForFunction(() => window.KULFONY2 && window.KULFONY2.okna, null, { timeout: 30000 });
  for (const o of opcje) await opcja(o);
  for (let i = 0; i < 80 && !(await stan()).gra; i++) { if (await s.evaluate(() => !!document.querySelector('.dymek-dalej'))) await s.keyboard.press('Space'); await czekaj(250); }
  await czekaj(600);
}
async function zamknij() { await czekaj(1200); await s.keyboard.press('Space'); await czekaj(400); }

console.log('KULFONY 2 – test LISTY ZMIAN');
// 1. stary zapis: lista ostatniej aktualizacji, nie znika od szybkiego klikania
await s.goto(URL_GRY); await s.evaluate(([k, d]) => localStorage.setItem(k, JSON.stringify(d)), [KLUCZ, stary]);
await wejdz('', 'GRA BEZ INTERNETU', 'FRANEK');
let o = await okno(), st = await stan();
ok(o && o.wersje.length === 1 && o.wersje[0].includes(st.wersja) && o.punkty > 0, 'stary zapis widzi listę ostatniej aktualizacji: ' + JSON.stringify(o));
ok(st.zmiany === '', 'dopóki okno jest otwarte, lista nie jest uznana za widzianą');
await czekaj(600); await s.screenshot({ path: path.join(ZRZUTY, 'zmiany-1-po-aktualizacji.png') });
await zamknij(); st = await stan();
ok(!(await okno()) && !st.okna && !st.zajety && st.zmiany === st.wersja, 'A zamyka okno, gracz może chodzić, zapis pamięta ' + st.zmiany);

// 2. drugie uruchomienie – już bez listy
await wejdz('', 'GRA BEZ INTERNETU', 'FRANEK');
ok(!(await okno()) && !(await stan()).okna, 'drugie uruchomienie: bez listy');

// 3. OPCJE → CO NOWEGO?
await s.keyboard.press('Enter'); await opcja('OPCJE'); await opcja('CO NOWEGO?');
o = await okno();
ok(o && o.wersje.length > 1, 'START → OPCJE → CO NOWEGO? pokazuje ostatnie aktualizacje (' + (o && o.wersje.length) + ')');
await czekaj(1100); await s.screenshot({ path: path.join(ZRZUTY, 'zmiany-2-z-opcji.png') });
await zamknij(); ok(!(await okno()), 'okno z OPCJI się zamyka');

// 4. ktoś nie grał od 2.16.0 – dostaje też pominiętą 2.17.0
await s.goto(URL_GRY); await s.evaluate(([k, d]) => localStorage.setItem(k, JSON.stringify({ ...d, zmiany: '2.16.0' })), [KLUCZ, stary]);
await wejdz('', 'GRA BEZ INTERNETU', 'FRANEK');
o = await okno(); ok(o && o.wersje.length >= 2 && !o.wersje.some(w => w.includes('2.16.0')), 'po przerwie widać wszystkie pominięte aktualizacje: ' + (o && o.wersje.length));

// 5. nowy gracz online: intro bez listy zmian
await wejdz('?siec=lokalna&konto=tymek', 'GRAJ ONLINE');
st = await stan(); ok(!(await okno()) && st.zmiany === st.wersja, 'nowy gracz: bez listy zmian');

// 6. gracz online ze starym zapisem w chmurze – lista raz, także po „przesiadce” na inny komputer
await s.goto(URL_GRY); await s.evaluate(d => localStorage.setItem('kulfony2_chmura_test:franek', JSON.stringify(d)), stary);
await wejdz('?siec=lokalna&konto=franek', 'GRAJ ONLINE');
ok(await okno(), 'online: stary zapis z chmury widzi listę');
await zamknij(); await czekaj(2500);
await s.evaluate(() => localStorage.removeItem('kulfony2_online_kopia:lok-franek'));   // inny komputer = brak kopii w przeglądarce, tylko chmura
await wejdz('?siec=lokalna&konto=franek', 'GRAJ ONLINE');
ok(!(await okno()), 'online: na drugim komputerze lista się nie powtarza');

// 7. tata w podglądzie świata też widzi listę raz
await wejdz('?siec=lokalna&konto=tata', 'PODGLĄD ŚWIATA');
ok(await okno(), 'tata w podglądzie widzi listę'); await zamknij();
await wejdz('?siec=lokalna&konto=tata', 'PODGLĄD ŚWIATA');
ok(!(await okno()), 'tata w podglądzie: drugi raz bez listy');

// 8. mały ekran – okno się mieści, przycisk A widać
await s.setViewportSize({ width: 640, height: 400 });
await s.goto(URL_GRY); await s.evaluate(([k, d]) => localStorage.setItem(k, JSON.stringify({ ...d, zmiany: '2.15.0' })), [KLUCZ, stary]);
await wejdz('', 'GRA BEZ INTERNETU', 'FRANEK'); await czekaj(1100);
const miesci = await s.evaluate(() => { const g = document.getElementById('okno-gry').getBoundingClientRect(), p = document.querySelector('.nowosci .mrug').getBoundingClientRect(), h = document.querySelector('.nowosci h1').getBoundingClientRect(); return h.top >= g.top && p.bottom <= g.bottom; });
ok(miesci, 'mały ekran: tytuł i „naciśnij A” się mieszczą');
await s.screenshot({ path: path.join(ZRZUTY, 'zmiany-3-maly-ekran.png') });

ok(!bledyStrony.length, 'brak błędów na stronie' + (bledyStrony.length ? ': ' + bledyStrony.join(' | ') : ''));
await przegladarka.close(); serwer.close();
console.log(bledy ? '\n✗ BŁĘDY: ' + bledy : '\nLISTA ZMIAN OK');
process.exit(bledy ? 1 : 0);
