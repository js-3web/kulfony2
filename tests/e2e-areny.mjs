// =====================================================================
// TEST TEŁ WALKI (2 karty przez kanał lokalny) – prawdziwe walki, prawdziwe klawisze:
// 1) dziki Kulfon z fal na morzu → tratwa; dziki w trawie w śniegu → śnieżna arena,
// 2) wiele teł po kolei nie zostawia śmieci w pamięci karty graficznej i mieści się w budżecie rysowania,
// 3) POJEDYNEK na plaży: obaj bracia widzą to samo tło.
// Uruchom:  node tests/e2e-areny.mjs   (zrzuty: tests/zrzuty/)
// =====================================================================
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const KORZEN = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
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

const tlo = g => g.strona.evaluate(() => ({ scena: window.KULFONY2.scena, arena: window.KULFONY2.scena3d.arena }));
const doWalki = async g => { for (let i = 0; i < 60 && (await tlo(g)).scena !== 'walka'; i++) await g.czekaj(200); return tlo(g); };
const ZRZUTY = path.join(KORZEN, 'tests', 'zrzuty'); fs.mkdirSync(ZRZUTY, { recursive: true });

console.log('KULFONY 2 – tła walk zgodne z terenem');
const F = gracz(await kontekst.newPage());
// licznik buforów karty graficznej (WebGL): utworzone minus zwolnione
await F.strona.addInitScript(() => {
  window.__bufory = 0; const P = window.WebGL2RenderingContext.prototype, c = P.createBuffer, d = P.deleteBuffer;
  P.createBuffer = function () { window.__bufory++; return c.apply(this, arguments); };
  P.deleteBuffer = function (b) { if (b) window.__bufory--; return d.apply(this, arguments); };
});
await F.start('franek');
await F.strona.evaluate(() => { const K = window.KULFONY2; K.G.druzyna = []; K.dodajKulfona('drakokulfon', 60); });

// --- 1. dzikie Kulfony na dwóch różnych mapach ---
// pole ze spotkaniami, z którego da się zrobić krok w prawo na takie samo
const pole = (g, mapa, znak) => g.strona.evaluate(([mapa, znak]) => { const m = window.KULFONY2.MAPY[mapa]; for (let y = 1; y < m.h - 1; y++) for (let x = 1; x < m.w - 2; x++) if (m.kafle[y][x] === znak && m.kafle[y][x + 1] === znak && !m.npc.some(n => Math.abs(n.x - x) + Math.abs(n.y - y) < 7)) return [x, y]; }, [mapa, znak]);
for (const [mapa, znak, ma] of [['rejs', '~', 'morze'], ['przelecz', ',', 'snieg']]) {
  const [x, y] = await pole(F, mapa, znak);
  await F.strona.evaluate(() => window.KULFONY2.ustawLosowanie(() => 0.5)); await F.teleport(mapa, x, y); await F.czekaj(500); await F.klikajA(20);
  await F.strona.evaluate(() => window.KULFONY2.ustawLosowanie(() => 0.01));
  await F.krok('right', 1);
  const t = await doWalki(F);
  ok(t.scena === 'walka' && t.arena === ma, mapa + ': tło walki „' + t.arena + '”');
  await F.czekaj(1500); await F.strona.screenshot({ path: path.join(ZRZUTY, 'a-' + ma + '.png') });
  await F.klikajA(200); ok((await tlo(F)).scena === 'swiat', 'po walce powrót do świata');
}

// --- 2. pamięć karty graficznej: dwa okrążenia przez wszystkie tła ---
const okrazenie = () => F.strona.evaluate(async () => {
  const S = window.KULFONY2.scena3d, w = [];
  for (const rodzaj of ['laka', 'morze', 'jaskinia', 'miasto', 'laboratorium', 'wulkan', 'palac', 'szczyty']) { S.polecenie('start', { arena: { rodzaj, mapa: null }, dwa: true }); S.klatka(0.05); w.push([rodzaj, S.arena, S.info().wywolania]); }
  S.polecenie('koniec'); S.klatka(0.05); return { w, bufory: window.__bufory };
});
const o1 = await okrazenie(), o2 = await okrazenie();
ok(o1.w.every(([a, b]) => a === b), 'każde tło pojawia się po kolei');
ok(o1.w.every(([, , n]) => n <= 34), 'najwięcej wywołań rysowania: ' + Math.max(...o1.w.map(x => x[2])));
ok(o1.bufory > 0 && o2.bufory === o1.bufory, 'drugie okrążenie nie zostawia nowych buforów w pamięci (' + o1.bufory + ' → ' + o2.bufory + ')');

// --- 3. pojedynek braci na plaży ---
const T = gracz(await kontekst.newPage());
await T.start('tymek');
for (const [g, id] of [[F, 'zarogrom'], [T, 'sokolik']]) await g.strona.evaluate(id => { const K = window.KULFONY2; K.G.druzyna = []; K.dodajKulfona(id, 60); K.ustawLosowanie(() => 0.5); }, id);
const [px, py] = await pole(F, 'nadmorski', 'p');
await F.teleport('nadmorski', px, py); await T.teleport('nadmorski', px + 1, py); await F.czekaj(2500);
await F.strona.evaluate(() => { window.KULFONY2.G.kier = 'right'; });
await F.strona.bringToFront(); await F.strona.keyboard.press('Space'); await F.czekaj(500);
await F.opcja('POJEDYNEK'); await F.czekaj(1000);
await T.strona.bringToFront(); await T.czekaj(800); await T.strona.keyboard.press('Space');
await F.strona.bringToFront(); const tF = await doWalki(F); await T.strona.bringToFront(); const tT = await doWalki(T);
ok(tF.arena === 'plaza' && tT.arena === 'plaza' && tT.scena === 'walka', 'FRANEK i TYMEK walczą na tej samej plaży (' + tF.arena + ', ' + tT.arena + ')');

ok(bledyStrony.length === 0, 'brak błędów JavaScript' + (bledyStrony.length ? ': ' + bledyStrony.slice(0, 3).join(' | ') : ''));
await przegladarka.close(); serwer.close();
console.log(bledy ? `\nTEST TEŁ WALKI: ${bledy} BŁĘDÓW` : '\nTEST TEŁ WALKI: OK');
process.exit(bledy ? 1 : 0);
