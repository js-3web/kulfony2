// =====================================================================
// TEST RUCHÓW POPISOWYCH (2 karty przez kanał lokalny) – prawdziwe walki, prawdziwe klawisze:
// 1) FRANEK sam w trawie: SMOCZY ODDECH na dzikim Kulfonie,
// 2) POJEDYNEK: NURKOWANIE Z NIEBA TYMKA (szybszy) i RZEKA LAWY FRANKA – obaj bracia widzą te same animacje,
// 3) po walce na arenie nic nie zostaje, a gra nie zgłasza błędów.
// Wygląd i odstawianie Kulfonów na miejsce sprawdza szybki test w logika.test.mjs.
// Uruchom:  node tests/e2e-ruchy.mjs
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

// podsłuch poleceń dla sceny: zapisujemy każdy atak i to, ile trwał
const podsluch = g => g.strona.evaluate(() => {
  const s = window.KULFONY2.scena3d, org = s.polecenie; window.__ataki = [];
  s.polecenie = async (typ, d) => { const t0 = performance.now(), r = await org(typ, d); if (typ === 'atak') window.__ataki.push({ ruch: d.ruch, chybil: d.chybil, typ: d.typ, moc: d.moc, strona: d.strona, ms: Math.round(performance.now() - t0) }); return r; };
});
const ataki = g => g.strona.evaluate(() => window.__ataki.splice(0));
const druzyna = (g, id, lvl, ruch) => g.strona.evaluate(([id, lvl, ruch]) => { const K = window.KULFONY2; K.G.druzyna = []; K.dodajKulfona(id, lvl); K.G.druzyna[0].ruchy = [{ ...K.G.druzyna[0].ruchy[0], id: ruch, pp: 5 }]; K.G.flagi.pokonany_marek = K.G.flagi.pokonany_zosia = 1; }, [id, lvl, ruch]);
const tekst = g => g.strona.evaluate(() => document.body.innerText);
const scena = g => g.strona.evaluate(() => window.KULFONY2.scena);

console.log('KULFONY 2 – ruchy popisowe w prawdziwych walkach');
const F = gracz(await kontekst.newPage());
await F.start('franek'); await podsluch(F);
await druzyna(F, 'drakokulfon', 45, 'oddech');
await F.teleport('droga', 26, 6); await F.czekaj(600);
await F.strona.evaluate(() => window.KULFONY2.ustawLosowanie(() => 0.01));   // spotkanie na pewno, atak na pewno trafia
await F.krok('right', 1);
for (let i = 0; i < 40 && await scena(F) !== 'walka'; i++) await F.czekaj(200);
ok(await scena(F) === 'walka', 'walka z dzikim Kulfonem w trawie');
await F.klikajA(200);
const solo = await ataki(F), smok = solo.find(a => a.ruch === 'oddech');
ok(smok && smok.moc === 95 && smok.ms > 1500, 'SMOCZY ODDECH pokazuje wielką animację (' + JSON.stringify(smok) + ')');
ok(await scena(F) === 'swiat', 'po walce FRANEK wraca do świata');

const T = gracz(await kontekst.newPage());
await T.start('tymek'); await podsluch(T);
await druzyna(F, 'zarogrom', 60, 'lawa'); await druzyna(T, 'sokolik', 60, 'nurkowanie');
for (const g of [F, T]) await g.strona.evaluate(() => window.KULFONY2.ustawLosowanie(() => 0.5));
await F.teleport('droga', 10, 3); await T.teleport('droga', 11, 3); await F.czekaj(2500);
await F.strona.evaluate(() => { window.KULFONY2.G.kier = 'right'; });
await F.strona.bringToFront(); await F.strona.keyboard.press('Space'); await F.czekaj(500);
await F.opcja('POJEDYNEK'); await F.czekaj(1000);
await T.strona.bringToFront(); await T.czekaj(800);
ok(/wyzywa cię na POJEDYNEK/.test(await tekst(T)), 'TYMEK dostaje wyzwanie na pojedynek');
await T.strona.keyboard.press('Space'); await T.czekaj(2000);
for (let i = 0; i < 300; i++) {
  if (i > 3 && await scena(F) === 'swiat' && await scena(T) === 'swiat') break;   // koniec od razu – kolejna spacja przy bracie otworzyłaby nowe wyzwanie
  const g = i % 2 ? F : T; await g.strona.bringToFront(); await g.strona.keyboard.press('Space'); await g.czekaj(150);
}
const aF = await ataki(F), aT = await ataki(T), opis = l => l.map(a => a.ruch + ' ' + a.moc + (a.chybil ? ' (pudło)' : '')).join(', ');
ok(aF.some(a => a.ruch === 'lawa' && a.moc === 95 && a.strona === 'p') && aF.some(a => a.ruch === 'nurkowanie' && a.moc === 90 && a.strona === 'e') && aF.every(a => a.ms > 1500), 'FRANEK widzi swoją RZEKĘ LAWY i NURKOWANIE TYMKA (' + opis(aF) + ')');
ok(opis(aF) === opis(aT) && aT.every(a => a.ms > 1500), 'TYMEK widzi dokładnie te same wielkie animacje (' + opis(aT) + ')');
ok(aF.every((a, i) => aT[i] && a.strona !== aT[i].strona), 'u TYMKA strony są zamienione (jego Kulfon stoi z przodu)');
await F.czekaj(1200);
ok(await scena(F) === 'swiat' && await scena(T) === 'swiat', 'po pojedynku obaj wracają do świata');

ok(bledyStrony.length === 0, 'brak błędów JavaScript' + (bledyStrony.length ? ': ' + bledyStrony.slice(0, 3).join(' | ') : ''));
await przegladarka.close(); serwer.close();
console.log(bledy ? `\nTEST RUCHÓW POPISOWYCH: ${bledy} BŁĘDÓW` : '\nTEST RUCHÓW POPISOWYCH: OK');
process.exit(bledy ? 1 : 0);
