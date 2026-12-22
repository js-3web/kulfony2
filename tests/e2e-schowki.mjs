// =====================================================================
// TEST SZUKANIA PRZEDMIOTÓW – w przeglądarce (Playwright), gra online dwóch braci
// na kanale lokalnym: szafa, dziwne drzewo, kamień i skała; każdy brat ma własne skarby.
// Zrzuty ekranu: tests/zrzuty/schowki-*.png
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


console.log('KULFONY 2 – test SZUKANIA PRZEDMIOTÓW');
const F = gracz(await kontekst.newPage()); await F.start('franek');
const zrzut = n => F.strona.screenshot({ path: path.join(ZRZUTY, 'schowki-' + n + '.png') });
const tekst = o => o.strona.evaluate(() => [...document.querySelectorAll('body *')].filter(e => !e.children.length && e.offsetParent && /znajduje|nic już|już same|Zaglądasz|Odsuwasz|Wkładasz/.test(e.textContent)).map(e => e.textContent).join(' '));
// staje na (x, y), odwraca się w stronę kier i naciska A; zwraca wszystkie napisy z okienka
async function szukaj(o, mapa, x, y, kier, nazwa) {
  await o.klikajA(); await o.teleport(mapa, x, y); await o.czekaj(700); await o.klikajA();
  await o.krok(kier); const s = await o.K();
  ok(s.mapa === mapa && s.x === x && s.y === y && s.kier === kier, `${mapa}: gracz stoi przed schowkiem (${s.x},${s.y},${s.kier})`);
  if (nazwa) await zrzut(nazwa);
  const teksty = []; await o.strona.keyboard.press('Space');
  for (let i = 0; i < 80; i++) {
    await o.czekaj(120); const t = await tekst(o); if (t) teksty.push(t);
    const k = await o.K(); if (i > 3 && !k.zajety && !k.okna) break;
    if (i % 4 === 3) await o.strona.keyboard.press('Space');
  }
  return teksty.join(' | ');
}
const dane = o => o.strona.evaluate(() => ({ p: { ...window.KULFONY2.G.plecak }, kd: window.KULFONY2.G.kd, f: { ...window.KULFONY2.G.flagi } }));

let przed = await dane(F);
let t = await szukaj(F, 'dom_gracza', 1, 2, 'up', '1-szafa');
let po = await dane(F);
ok(po.p.kula === przed.p.kula + 2 && po.f.skarb_dom_szafa && /znajduje/.test(t), 'szafa w domu: KULFOKULA ×2');
t = await szukaj(F, 'dom_gracza', 1, 2, 'up');
ok((await dane(F)).p.kula === po.p.kula && /już same ubrania/.test(t), 'ta sama szafa drugi raz: pusto');

przed = po;
await szukaj(F, 'kulfonowo', 17, 1, 'up', '2-dziwne-drzewo');
po = await dane(F); ok(po.p.mikstura === przed.p.mikstura + 1, 'za dziwnym drzewem: MIKSTURA');
await zrzut('3-dziwne-drzewo-po');
przed = po;
await szukaj(F, 'droga', 29, 10, 'right', '4-kamien');
po = await dane(F); ok(po.kd === przed.kd + 150, 'pod kamieniem: 150 KD');
await szukaj(F, 'pustkowia', 3, 8, 'up', '5-skala');
await szukaj(F, 'przelecz', 10, 8, 'up', '6-drzewo-w-sniegu');
po = await dane(F); ok(po.f.skarb_pustkowia_skala && po.f.skarb_przelecz_drzewo, 'skała na Pustkowiach i drzewo na Przełęczy przeszukane');
await F.czekaj(2500);
const chmura = await F.strona.evaluate(() => { const d = JSON.parse(localStorage.getItem('kulfony2_chmura_test:franek')); return (d.dane || d.stan || d).flagi; });
ok(chmura.skarb_dom_szafa && chmura.skarb_droga_kamien, 'znalezione skarby są w zapisie w chmurze');

const T = gracz(await kontekst.newPage()); await T.start('tymek');
przed = await dane(T); await szukaj(T, 'dom_gracza', 1, 2, 'up'); po = await dane(T);
ok(po.p.kula === przed.p.kula + 2, 'TYMEK w tej samej szafie znajduje swoje KULFOKULE');

ok(!bledyStrony.length, 'brak błędów na stronie' + (bledyStrony.length ? ': ' + bledyStrony.join(' | ') : ''));
await przegladarka.close(); serwer.close();
console.log(bledy ? '\n✗ BŁĘDY: ' + bledy : '\nSZUKANIE PRZEDMIOTÓW OK');
process.exit(bledy ? 1 : 0);
