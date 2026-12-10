// =====================================================================
// TEST POPRAWEK Z PRZEGLĄDU 10.12 (2.15.1) – w przeglądarce (Playwright):
//  • bracia razem pokonują CZEMPIONA 2 na 2 → OBAJ zostają Czempionami (wcześniej pomocnik utykał),
//  • przywołanie przez tatę na pole w ścianie → syn ląduje na wolnym polu obok,
//  • gra bez internetu: NOWA GRA z zajętym imieniem pyta, zanim nadpisze starą grę.
// Uruchom:  node tests/e2e-poprawki.mjs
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

function gracz(strona) {
  strona.on('pageerror', e => bledyStrony.push(e.message));
  const czekaj = ms => strona.waitForTimeout(ms);
  const K = () => strona.evaluate(() => { const k = window.KULFONY2; return k && k.G ? { mapa: k.G.mapa, x: k.G.x, y: k.G.y, zajety: k.zajety, okna: k.okna, idzie: k.idzie, plecak: k.G.plecak, imie: k.G.imie, flagi: k.G.flagi } : null; });
  return {
    strona, czekaj, K,
    async klikajA(maks = 200) { await strona.bringToFront(); for (let i = 0; i < maks; i++) { const s = await K(); if (s && !s.zajety && !s.okna && !s.idzie) return true; await strona.keyboard.press('Space'); await czekaj(100); } return false; },
    async krok(kier, ile = 1) { await strona.bringToFront(); const KL = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' }[kier]; for (let i = 0; i < ile; i++) { await strona.keyboard.down(KL); await czekaj(60); await strona.keyboard.up(KL); for (let j = 0; j < 50; j++) { const s = await K(); if (!s.idzie) break; await czekaj(30); } await czekaj(60); } },
    async opcja(tekst) {   // przewija menu do opcji z tym tekstem i wybiera ją
      for (let i = 0; i < 12; i++) { const t = await strona.evaluate(() => (document.querySelector('.menu-poz.wybrana') || {}).textContent || ''); if (t.includes(tekst)) break; await strona.keyboard.press('ArrowDown'); await czekaj(120); }
      await strona.keyboard.press('Space'); await czekaj(500);
    },
    teleport: (m, x, y) => strona.evaluate(([m, x, y]) => window.KULFONY2.teleport(m, x, y), [m, x, y]),
    inni: async () => (await strona.bringToFront(), await strona.waitForTimeout(1200), strona.evaluate(() => window.KULFONY2.Online.lista().map(o => ({ id: o.id, imie: o.imie, rola: o.rola, mapa: o.mapa, x: o.x, y: o.y })))),
    async start(konto, ktora = 0) {
      await strona.goto(URL_GRY + '?siec=lokalna&konto=' + konto);
      await strona.waitForFunction(() => window.KULFONY2 && window.KULFONY2.okna, null, { timeout: 30000 });
      for (let i = 0; i < ktora; i++) { await strona.keyboard.press('ArrowDown'); await czekaj(100); }
      await strona.keyboard.press('Space'); await czekaj(400);
      for (let i = 0; i < 40 && !(await strona.evaluate(() => !!window.KULFONY2.G)); i++) { await strona.keyboard.press('Space'); await czekaj(250); }
      await this.klikajA();
    }
  };
}

console.log('KULFONY 2 – test poprawek z przeglądu');
const F = gracz(await kontekst.newPage()), T = gracz(await kontekst.newPage());
for (const g of [F, T]) await g.strona.addInitScript(() => { window.__testy = true; });
await F.start('franek'); await T.start('tymek');
// drużyna braci
await F.teleport('kulfonowo', 7, 14); await T.teleport('kulfonowo', 8, 14); await F.czekaj(2500);
await F.strona.evaluate(() => { window.KULFONY2.G.kier = 'right'; });
await F.strona.bringToFront(); await F.strona.keyboard.press('Space'); await F.czekaj(500);
await F.opcja('ZAPROŚ'); await F.czekaj(1000);
await T.strona.bringToFront(); await T.czekaj(800); await T.strona.keyboard.press('Space'); await T.czekaj(1500);
await F.klikajA(); await T.klikajA();
ok(await F.strona.evaluate(() => !!window.KULFONY2.Online.partner) && await T.strona.evaluate(() => !!window.KULFONY2.Online.partner), 'FRANEK i TYMEK są w drużynie');

// ---- 1. Czempion 2 na 2: obaj bracia zostają Czempionami ----
for (const g of [F, T]) await g.strona.evaluate(() => {
  const K = window.KULFONY2; K.G.druzyna = []; K.dodajKulfona('zarogrom', 100); K.dodajKulfona('wydrokrol', 100); K.ustawLosowanie(() => 0.5);
  for (const f of ['odznaka_szczytu', 'pokonany_klonowski', 'liga_1', 'liga_2', 'liga_3', 'liga_4']) K.G.flagi[f] = 1;
});
await T.teleport('liga_mistrz', 6, 3); await F.teleport('liga_mistrz', 6, 1); await F.czekaj(2500);
await F.strona.evaluate(() => { window.KULFONY2.G.kier = 'right'; });
await F.strona.bringToFront(); await F.strona.keyboard.press('Space'); await F.czekaj(400);
let arena = false;
for (let i = 0; i < 900; i++) {
  const a = await F.K(), b = await T.K();
  if (!arena) arena = await T.strona.evaluate(() => window.KULFONY2.scena === 'walka');
  if (a.flagi.czempion && b.flagi.czempion && !a.zajety && !a.okna && !b.zajety && !b.okna) break;
  // FRANEK po finale stoi przed Czempionem – kolejne A zaczęłoby rewanż, więc wtedy naciskamy tylko u TYMKA
  const g = i % 2 && !(a.flagi.czempion && !a.zajety && !a.okna) ? F : T;
  await g.strona.bringToFront(); await g.strona.keyboard.press('Space'); await g.czekaj(120);
}
await F.teleport('kulfonowo', 9, 9);
let a = await F.K(), b = await T.K();
ok(arena, 'TYMEK walczy razem z FRANKIEM (2 na 2) z CZEMPIONEM');
ok(a.flagi.czempion, 'FRANEK (gospodarz walki) zostaje CZEMPIONEM');
ok(b.flagi.czempion && b.flagi.most_otwarty, 'TYMEK (pomocnik) też zostaje CZEMPIONEM i ma most');
const prezT = await T.strona.evaluate(() => [...window.KULFONY2.G.druzyna, ...window.KULFONY2.G.skrzynka].map(m => m.id));
ok(prezT.includes('puszek') && prezT.includes('czikulinda'), 'TYMEK dostaje PUSZKA i CZIKULINDĘ');
ok(!['liga_1', 'liga_5'].some(f => b.flagi[f]), 'u TYMKA Liga czeka na rewanż (komnaty wyzerowane)');

// ---- 2. przywołanie na pole w ścianie ----
// prezent „teleport” jak z panelu taty (tata w podglądzie stoi w ścianie domu w Kulfonowie, pole 2,3)
// prezent „teleport” trafia do gry TYMKA tą samą drogą co z kanału (Online.d.prezent → kolejka zadań)
await T.strona.evaluate(() => window.KULFONY2.Online.d.prezent({ g: { kind: 'teleport', payload: { map: 'kulfonowo', x: 2, y: 3 } } }, 'TATA'));
await T.strona.bringToFront();
for (let i = 0; i < 30; i++) { const k = await T.K(); if (k.mapa === 'kulfonowo' && !k.zajety && !k.okna) break; await T.strona.keyboard.press('Space'); await T.czekaj(400); }
b = await T.K();
const wolne = await T.strona.evaluate(([x, y]) => { const K = window.KULFONY2, M = K.MAPY.kulfonowo; return !'BRFKrslqwh~'.includes(M.kafle[y][x]); }, [b.x, b.y]);
ok(b.mapa === 'kulfonowo' && !(b.x === 2 && b.y === 3) && wolne, 'przywołanie do ściany: TYMEK stoi na wolnym polu (' + b.x + ',' + b.y + ')');

// ---- 3. gra bez internetu: NOWA GRA z zajętym imieniem ----
const S = gracz(await kontekst.newPage());
await S.strona.goto(URL_GRY); await S.strona.waitForFunction(() => window.KULFONY2 && window.KULFONY2.okna, null, { timeout: 30000 });
await S.strona.evaluate(() => { localStorage.setItem('kulfony2_zapis_v1:BOLEK', JSON.stringify({ wersja: 1, imie: 'BOLEK', mapa: 'kulfonowo', x: 9, y: 9, druzyna: [{ id: 'zarus', lvl: 30 }], flagi: { starter: 'zarus' }, czasGry: 3600, zapisano: Date.now() })); });
await S.strona.reload(); await S.strona.waitForFunction(() => window.KULFONY2 && window.KULFONY2.okna, null, { timeout: 30000 });
await S.opcja('GRA BEZ INTERNETU'); await S.opcja('NOWA GRA');
await S.strona.waitForSelector('#imie-forma:not([hidden])'); await S.strona.fill('#imie', 'bolek'); await S.strona.click('#imie-forma button[type=submit]'); await S.czekaj(600);
const pytanie = await S.strona.evaluate(() => document.body.innerText);
ok(/Gra BOLEK już jest/.test(pytanie), 'NOWA GRA z imieniem BOLEK pyta, czy skasować starą grę');
await S.strona.keyboard.press('Space'); await S.czekaj(600);   // NIE, WRÓĆ
const zostal = await S.strona.evaluate(() => JSON.parse(localStorage.getItem('kulfony2_zapis_v1:BOLEK')).druzyna[0].lvl);
ok(zostal === 30 && await S.strona.evaluate(() => !window.KULFONY2.G), 'po „NIE” stara gra BOLKA zostaje (ZARUŚ poz. 30)');

ok(bledyStrony.length === 0, 'brak błędów JavaScript' + (bledyStrony.length ? ': ' + bledyStrony.slice(0, 3).join(' | ') : ''));
await przegladarka.close(); serwer.close();
console.log(bledy ? `\nTEST POPRAWEK: ${bledy} BŁĘDÓW` : '\nTEST POPRAWEK: OK');
process.exit(bledy ? 1 : 0);
