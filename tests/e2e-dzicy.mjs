// =====================================================================
// TEST: DRUŻYNA BRACI W TRAWIE (2.16) – dwie karty (FRANEK i TYMEK) przez kanał
// lokalny. Krok w trawie, gdy brat jest blisko → walka 2 na 2 z DWOMA dzikimi.
// TYMEK łapie jednego KULFOKULĄ (trafia do niego, nie do FRANKA).
// Uruchom:  node tests/e2e-dzicy.mjs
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


console.log('KULFONY 2 – drużyna braci i walka 2 na 2 z dwoma dzikimi Kulfonami w trawie (2.16)');
const F = gracz(await kontekst.newPage()), T = gracz(await kontekst.newPage());
for (const g of [F, T]) await g.strona.addInitScript(() => { window.__testy = true; });
await F.start('franek'); await T.start('tymek');

// drużyna: FRANEK zaprasza TYMKA
await F.teleport('droga', 4, 7); await T.teleport('droga', 5, 7); await F.czekaj(2500);
await F.strona.evaluate(() => { window.KULFONY2.G.kier = 'right'; });
await F.strona.bringToFront(); await F.strona.keyboard.press('Space'); await F.czekaj(500);
await F.opcja('ZAPROŚ'); await F.czekaj(1000);
await T.strona.bringToFront(); await T.czekaj(800);
const pyt = await T.strona.evaluate(() => [...document.querySelectorAll('.dymek-tekst')].map(e => e.textContent).join(' '));
ok(/zaprasza cię do drużyny/.test(pyt) && /dzikimi Kulfonami/.test(pyt), 'TYMEK dostaje zaproszenie, w którym są też dzikie Kulfony');
await T.strona.keyboard.press('Space'); await T.czekaj(1500);   // TAK
await F.klikajA(); await T.klikajA();
ok(await F.strona.evaluate(() => !!window.KULFONY2.Online.partner) && await T.strona.evaluate(() => !!window.KULFONY2.Online.partner), 'FRANEK i TYMEK są w drużynie');

// trawa na DRODZE (x 24–32): trenerzy pokonani, żeby nie przeszkadzali; TYMEK ma KULFOKULE
for (const g of [F, T]) await g.strona.evaluate(() => { const K = window.KULFONY2; K.G.druzyna = []; K.dodajKulfona('zarus', 10); K.dodajKulfona('kicajek', 6); K.G.flagi.pokonany_marek = 1; K.G.flagi.pokonany_zosia = 1; K.G.plecak = { kula: 5 }; });
await T.teleport('droga', 28, 8); await F.teleport('droga', 26, 6); await F.czekaj(2500);
const pdPrzed = await T.strona.evaluate(() => window.KULFONY2.G.druzyna[0].pd);
await F.strona.evaluate(() => window.KULFONY2.ustawLosowanie(() => 0.01));   // spotkanie na pewno; kula zawsze łapie
await F.krok('right', 1);
for (let i = 0; i < 40 && !(await F.strona.evaluate(() => window.KULFONY2.scena === 'walka')); i++) await F.czekaj(200);
await F.czekaj(2500); await T.strona.bringToFront(); await T.czekaj(1500);
ok(await F.strona.evaluate(() => window.KULFONY2.scena === 'walka') && await T.strona.evaluate(() => window.KULFONY2.scena === 'walka'), 'krok w trawie → obaj bracia na arenie');
const tekst = g => g.strona.evaluate(() => document.body.innerText);
let tF = await tekst(F);
ok(/Dwa dzikie Kulfony wyskakują z trawy/.test(tF), 'tekst: dwa dzikie Kulfony wyskakują z trawy');
await F.strona.screenshot({ path: path.join(ZRZUTY, '40-dzicy-2na2-franek.png') });

// walka: TYMEK raz rzuca KULFOKULĘ (PLECAK → KULFOKULA → pierwszy cel), reszta – A/Spacja
let rzucil = false, widacDwoch = false;
for (let i = 0; i < 400; i++) {
  const a = await F.K(), b = await T.K();
  if (!a.zajety && !a.okna && !b.zajety && !b.okna) break;
  if (!widacDwoch) widacDwoch = await F.strona.evaluate(() => ['hud-e', 'hud-e2'].every(id => getComputedStyle(document.getElementById(id)).visibility === 'visible'));
  if (!rzucil && /TYMEK: Co zrobi/.test(await tekst(T))) {
    await T.strona.bringToFront();
    const m = await T.strona.evaluate(() => [...document.querySelectorAll('.menu-poz')].map(e => e.textContent));
    ok(m.some(t => t.includes('UCIEKAJ')), 'menu TYMKA ma UCIEKAJ (' + m.join(', ') + ')');
    await T.strona.keyboard.press('ArrowRight'); await T.czekaj(200); await T.strona.keyboard.press('Space'); await T.czekaj(600);   // PLECAK
    await T.strona.keyboard.press('Space'); await T.czekaj(600);   // KULFOKULA
    await T.strona.screenshot({ path: path.join(ZRZUTY, '41-dzicy-ktorego-lapiesz.png') });
    await T.strona.keyboard.press('Space'); await T.czekaj(600);   // pierwszy cel
    rzucil = true; continue;
  }
  if (i === 20) await T.strona.screenshot({ path: path.join(ZRZUTY, '42-dzicy-2na2-tymek.png') });
  const g = i % 2 ? F : T;
  await g.strona.bringToFront(); await g.strona.keyboard.press('Space'); await g.czekaj(150);
}
ok(widacDwoch, 'pasek PŻ obu dzikich Kulfonów widoczny');
ok(rzucil, 'TYMEK rzucił KULFOKULĘ');
const dT = await T.strona.evaluate(() => { const G = window.KULFONY2.G; return { dr: G.druzyna.map(m => m.id + ':' + m.lvl), kula: G.plecak.kula, pd: G.druzyna[0].pd }; });
const dF = await F.strona.evaluate(() => window.KULFONY2.G.druzyna.map(m => m.id));
ok(dT.dr.length === 3 && dT.kula === 4, 'złapany dziki Kulfon jest w drużynie TYMKA (' + dT.dr.join(', ') + '), kula zużyta');
ok(dF.length === 2, 'FRANEK nie dostał złapanego Kulfona (' + dF.join(', ') + ')');
ok(dT.pd > pdPrzed, 'Kulfon TYMKA dostał PD (' + pdPrzed + ' → ' + dT.pd + ')');
ok(await F.strona.evaluate(() => window.KULFONY2.scena === 'swiat') && await T.strona.evaluate(() => window.KULFONY2.scena === 'swiat'), 'po walce obaj wracają do świata');

ok(bledyStrony.length === 0, 'brak błędów JavaScript' + (bledyStrony.length ? ': ' + bledyStrony.slice(0, 3).join(' | ') : ''));
await przegladarka.close(); serwer.close();
console.log(bledy ? `\nTEST DZIKICH 2 NA 2: ${bledy} BŁĘDÓW` : '\nTEST DZIKICH 2 NA 2: OK');
process.exit(bledy ? 1 : 0);
