// =====================================================================
// TEST PRZEJŚĆ – w przeglądarce (Playwright): szlaban przy zamkniętym wyjściu, który
// znika po zdobyciu flagi, szyld tylko z bliska, przejście na drugą mapę i pamięć karty graficznej.
// Zrzuty ekranu: tests/zrzuty/przejscia-*.png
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

console.log('KULFONY 2 – test ścieżek i przejść');
const F = gracz(await kontekst.newPage());
await F.strona.addInitScript(() => {   // licznik tekstur karty graficznej (szyldy to tekstury)
  window.__tekstury = 0;
  for (const P of [WebGL2RenderingContext.prototype]) {
    const c = P.createTexture, d = P.deleteTexture;
    P.createTexture = function () { window.__tekstury++; return c.apply(this, arguments); };
    P.deleteTexture = function (t) { if (t) window.__tekstury--; return d.apply(this, arguments); };
  }
});
await F.start('franek');
const strona = F.strona;
const przejscie = cel => strona.evaluate(cel => window.KULFONY2.scena3d.przejscia().find(p => p.do === cel), cel);
const zrzut = n => strona.screenshot({ path: path.join(ZRZUTY, 'przejscia-' + n + '.png') });

// 1. zamknięte wyjście z Kulfonowa: szlaban; po dostaniu startera otwiera się bez zmiany mapy
await strona.evaluate(() => { delete window.KULFONY2.G.flagi.starter; });
await F.teleport('kulfonowo', 17, 7); await F.czekaj(900);
let p = await przejscie('droga');
ok(p && p.zamkniete && p.szyld, 'bez Kulfona wyjście z Kulfonowa jest zamknięte i podpisane (' + (p && p.nazwa) + ')');
await zrzut('1-zamkniete');
await strona.evaluate(() => window.KULFONY2.dodajKulfona('kicajek', 9));
await strona.waitForFunction(() => { const p = window.KULFONY2.scena3d.przejscia().find(p => p.do === 'droga'); return !p.zamkniete && p.szyld; }, null, { timeout: 20000 }).catch(() => {});   // na wolnym komputerze pół sekundy gry trwa dłużej
p = await przejscie('droga');
ok(p && !p.zamkniete && p.szyld, 'ze starterem szlaban znika od razu, bez wychodzenia z mapy');
await zrzut('2-otwarte');

// 2. szyld widać tylko z bliska
await F.teleport('kulfonowo', 6, 7); await F.czekaj(900);
ok(!(await przejscie('droga')).szyld, 'z daleka szyldu nie widać');

// 3. gracz wychodzi przejściem i ląduje na drugiej mapie, gdzie jest podpisana droga powrotna
await F.teleport('kulfonowo', 18, 7); await F.czekaj(300);
await F.krok('right', 2); await F.czekaj(1500);
ok((await F.K()).mapa === 'droga', 'wyjście w prawo prowadzi na DROGĘ DO RADZYNIOWA');
ok((await przejscie('kulfonowo')).szyld, 'po drugiej stronie stoi szyld KULFONOWO');

// 4. pamięć: tekstury szyldów są zwalniane przy zmianie mapy
const zmiany = async () => { for (const [m, x, y] of [['kulfonowo', 18, 7], ['wawoz', 9, 2], ['portowo', 17, 2], ['dom_gracza', 3, 5]]) { await F.teleport(m, x, y); await F.czekaj(350); } };
await zmiany(); const t0 = await strona.evaluate(() => window.__tekstury);
await zmiany(); await zmiany(); await zmiany(); const t1 = await strona.evaluate(() => window.__tekstury);
ok(t1 - t0 < 4, 'po 12 zmianach mapy tekstury nie rosną (' + t0 + ' → ' + t1 + ')');

ok(!bledyStrony.length, 'brak błędów na stronie' + (bledyStrony.length ? ': ' + bledyStrony.join(' | ') : ''));
await przegladarka.close(); serwer.close();
console.log(bledy ? '\n✗ BŁĘDY: ' + bledy : '\nPRZEJŚCIA OK');
process.exit(bledy ? 1 : 0);
