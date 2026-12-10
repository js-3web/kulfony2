// =====================================================================
// TEST RESZTY PRZEGLĄDU (2.15.2) – w przeglądarce (Playwright):
//  • pamięć karty graficznej nie rośnie przy zmianach mapy (bufory są zwalniane),
//  • gospodarz walki 2 na 2 wychodzi z gry → brat od razu wraca do gry (nie czeka 3 minut),
//  • zapis „na pożegnanie” trafia do chmury od razu, bez czekania 1,5 s,
//  • wymiana Kulfonów z potwierdzeniem w obie strony,
//  • menu START: CO DALEJ?, POMOC; pad do gry; konsola (F12) bez narzędzi na zwykłej stronie.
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
  const K = () => strona.evaluate(() => { const k = window.KULFONY2; return k && k.G ? { mapa: k.G.mapa, x: k.G.x, y: k.G.y, zajety: k.zajety, okna: k.okna, idzie: k.idzie, plecak: k.G.plecak, imie: k.G.imie, flagi: k.G.flagi, kier: k.G.kier } : null; });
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

console.log('KULFONY 2 – test reszty przeglądu (2.15.2)');
const F = gracz(await kontekst.newPage()), T = gracz(await kontekst.newPage());
// licznik buforów karty graficznej (WebGL): ile utworzono, ile zwolniono
for (const g of [F, T]) await g.strona.addInitScript(() => {
  window.__testy = true; window.__bufory = 0;
  for (const P of [window.WebGL2RenderingContext, window.WebGLRenderingContext].filter(Boolean).map(c => c.prototype)) {
    const c = P.createBuffer, d = P.deleteBuffer;
    P.createBuffer = function () { window.__bufory++; return c.apply(this, arguments); };
    P.deleteBuffer = function (b) { if (b) window.__bufory--; return d.apply(this, arguments); };
  }
});
await F.start('franek'); await T.start('tymek');

// ---- 1. pamięć karty graficznej ----
const trasa = ['radzyniowo', 'kulfonowo', 'portowo', 'srodmiescie', 'wulkanowo', 'mroznica', 'gniazdowo', 'kulfonowo'];
const naMapie = async m => { await F.teleport(m, 5, 5); await F.czekaj(700); };
for (const m of trasa) await naMapie(m);
const b0 = await F.strona.evaluate(() => window.__bufory);
for (let i = 0; i < 3; i++) for (const m of trasa) await naMapie(m);
const b1 = await F.strona.evaluate(() => window.__bufory);
ok(b1 - b0 < 24, 'po 24 zmianach mapy bufory karty graficznej nie rosną (' + b0 + ' → ' + b1 + ')');

// ---- 2. menu START: CO DALEJ? i POMOC ----
await F.strona.bringToFront(); await F.strona.keyboard.press('Enter'); await F.czekaj(500);
const menu = await F.strona.evaluate(() => [...document.querySelectorAll('.menu-poz')].map(e => e.textContent));
ok(menu.includes('CO DALEJ?') && menu.includes('POMOC'), 'menu START ma CO DALEJ? i POMOC');
await F.opcja('CO DALEJ?');
await F.czekaj(1500);
const rada = await F.strona.evaluate(() => (document.querySelector('.dymek') || {}).textContent || '');
ok(/PROFESORA|RADZYNIOWA|DESKI|TRATW/.test(rada), 'CO DALEJ? podpowiada pierwszy krok: ' + rada.slice(0, 70));
for (let i = 0; i < 10 && await F.strona.evaluate(() => !!document.querySelector('.dymek')); i++) { await F.strona.keyboard.press('Space'); await F.czekaj(400); }
await F.opcja('POMOC');
ok(/POMOC – STEROWANIE/.test(await F.strona.evaluate(() => document.body.innerText)), 'ekran POMOC z klawiszami');
for (let i = 0; i < 15; i++) { const k = await F.K(); if (!k.okna && !k.zajety) break; await F.strona.keyboard.press(await F.strona.evaluate(() => !!document.querySelector('.dymek, .plansza')) ? 'Space' : 'Escape'); await F.czekaj(400); }
ok(!(await F.K()).okna, 'menu START zamknięte');

// ---- 3. pad do gry: krzyżak w prawo = krok w prawo ----
await F.teleport('kulfonowo', 9, 9); await F.czekaj(800);
await F.strona.evaluate(() => {
  const przyciski = () => Array.from({ length: 17 }, () => ({ pressed: false, value: 0 }));
  window.__pad = { axes: [0, 0, 0, 0], buttons: przyciski(), connected: true, mapping: 'standard', id: 'test' };
  navigator.getGamepads = () => [window.__pad];
  window.dispatchEvent(new Event('gamepadconnected'));
});
await F.strona.evaluate(() => { window.KULFONY2.G.kier = 'up'; });
const p0 = await F.K();
for (const [przycisk, os] of [[15, null], [null, [-1, 0]]]) {   // krzyżak w prawo, potem gałka w lewo
  await F.strona.evaluate(([b, o]) => { if (b !== null) window.__pad.buttons[b] = { pressed: true, value: 1 }; if (o) window.__pad.axes = [o[0], o[1], 0, 0]; }, [przycisk, os]);
  await F.czekaj(400);
  await F.strona.evaluate(() => { window.__pad.buttons = window.__pad.buttons.map(() => ({ pressed: false, value: 0 })); window.__pad.axes = [0, 0, 0, 0]; });
  await F.czekaj(700);
}
const p1 = await F.K();
ok(p1.x !== p0.x || p1.y !== p0.y || p1.kier !== 'up', 'pad: krzyżak i gałka ruszają graczem (' + p0.x + ',' + p0.y + ' ' + 'up → ' + p1.x + ',' + p1.y + ' ' + p1.kier + ')');
await F.strona.evaluate(() => { navigator.getGamepads = () => []; });

// ---- 4. zapis na pożegnanie: od razu w „chmurze” ----
await F.strona.evaluate(() => { window.KULFONY2.G.kd = 4321; window.KULFONY2.Online && 0; });
await F.strona.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('visibilitychange')); });
const chmura = await F.strona.evaluate(() => JSON.parse(localStorage.getItem('kulfony2_chmura_test:franek') || '{}').kd);
ok(chmura === 4321, 'karta chowana → zapis w chmurze od razu (KD ' + chmura + ')');
await F.strona.evaluate(() => { delete document.hidden; });

// ---- 5. wymiana Kulfonów z potwierdzeniem ----
for (const [g, ids] of [[F, ['zarus', 'kicajek']], [T, ['wydrus', 'pelzak']]]) await g.strona.evaluate(ids => {
  const K = window.KULFONY2; K.G.druzyna = []; for (const id of ids) K.dodajKulfona(id, 20);
}, ids);
await F.teleport('kulfonowo', 7, 14); await T.teleport('kulfonowo', 8, 14); await F.czekaj(2500);
await F.strona.evaluate(() => { window.KULFONY2.G.kier = 'right'; });
await F.strona.bringToFront(); await F.strona.keyboard.press('Space'); await F.czekaj(500);
await F.opcja('WYMIANA'); await F.czekaj(500);
await F.strona.keyboard.press('ArrowDown'); await F.czekaj(150); await F.strona.keyboard.press('Space'); await F.czekaj(1200);   // daję KICAJKA (2.)
await T.strona.bringToFront(); await T.czekaj(800); await T.strona.keyboard.press('Space'); await T.czekaj(600);   // WYBIERZ, KOGO DASZ
await T.strona.keyboard.press('ArrowDown'); await T.czekaj(150); await T.strona.keyboard.press('Space'); await T.czekaj(3000);   // daję PEŁZAKA (2.)
await F.klikajA(); await T.klikajA();
const dF = await F.strona.evaluate(() => window.KULFONY2.G.druzyna.map(m => m.id)), dT = await T.strona.evaluate(() => window.KULFONY2.G.druzyna.map(m => m.id));
ok(dF.includes('pelzak') && !dF.includes('kicajek') && dT.includes('kicajek') && !dT.includes('pelzak'), 'wymiana: FRANEK ma PEŁZAKA, TYMEK ma KICAJKA (' + dF + ' | ' + dT + ')');

// ---- 6. gospodarz walki 2 na 2 wychodzi z gry ----
await F.strona.evaluate(() => { window.KULFONY2.G.kier = 'right'; });
await F.strona.bringToFront(); await F.strona.keyboard.press('Space'); await F.czekaj(500);
await F.opcja('ZAPROŚ'); await F.czekaj(1000);
await T.strona.bringToFront(); await T.czekaj(800); await T.strona.keyboard.press('Space'); await T.czekaj(1500);
await F.klikajA(); await T.klikajA();
for (const g of [F, T]) await g.strona.evaluate(() => {
  const K = window.KULFONY2; K.G.druzyna = []; K.dodajKulfona('zarogrom', 100); K.dodajKulfona('wydrokrol', 100); K.ustawLosowanie(() => 0.5);
  for (const f of ['odznaka_szczytu', 'pokonany_klonowski', 'liga_1', 'liga_2', 'liga_3', 'liga_4']) K.G.flagi[f] = 1;
});
await T.teleport('liga_mistrz', 6, 3); await F.teleport('liga_mistrz', 6, 1); await F.czekaj(2500);
await F.strona.evaluate(() => { window.KULFONY2.G.kier = 'right'; });
await F.strona.bringToFront(); await F.strona.keyboard.press('Space'); await F.czekaj(400);
let wWalce = false;
for (let i = 0; i < 80 && !wWalce; i++) { wWalce = await T.strona.evaluate(() => window.KULFONY2.scena === 'walka'); if (!wWalce) { await F.strona.bringToFront(); await F.strona.keyboard.press('Space'); await F.czekaj(250); } }
ok(wWalce, 'TYMEK jest w walce 2 na 2 z CZEMPIONEM');
await F.strona.close();
const t0 = Date.now(); let wolny = false;
await T.strona.bringToFront();
for (let i = 0; i < 60 && !wolny; i++) { const k = await T.K(); wolny = k.zajety === 0 && T.strona && !(await T.strona.evaluate(() => window.KULFONY2.scena === 'walka')); if (!wolny) { await T.strona.keyboard.press('Space'); await T.czekaj(500); } }
const sek = Math.round((Date.now() - t0) / 1000);
ok(wolny && sek < 30, 'gospodarz wyszedł → TYMEK wraca do gry po ' + sek + ' s (wcześniej do 3 minut)');

// ---- 7. konsola na zwykłej stronie: bez narzędzi ----
const Z = await kontekst.newPage();
await Z.goto(URL_GRY.replace('localhost', '127.0.0.2')); await Z.waitForFunction(() => window.KULFONY2 && window.KULFONY2.wersja, null, { timeout: 30000 });
const narz = await Z.evaluate(() => Object.keys(window.KULFONY2));
ok(narz.length === 1 && narz[0] === 'wersja', 'na zwykłej stronie konsola daje tylko wersję (' + narz.join(',') + ')');

ok(bledyStrony.length === 0, 'brak błędów JavaScript' + (bledyStrony.length ? ': ' + bledyStrony.slice(0, 3).join(' | ') : ''));
await przegladarka.close(); serwer.close();
console.log(bledy ? `\nTEST RESZTY PRZEGLĄDU: ${bledy} BŁĘDÓW` : '\nTEST RESZTY PRZEGLĄDU: OK');
process.exit(bledy ? 1 : 0);
