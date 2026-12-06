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


// =====================================================================
// TEST ZARZECZA W PRZEGLĄDARCE – rozdziały 1–4: wycieczka po mapach (zrzuty, FPS),
// zboże i odznaka, dźwignie w kopalni, regaty, mgła na wyspie i PIEŚŃ FAL.
// Uruchom:  node tests/e2e-zarzecze.mjs
// =====================================================================
console.log('KULFONY 2 – Zarzecze w przeglądarce');
await strona.goto(URL_GRY);
await strona.waitForFunction(() => window.KULFONY2 && window.KULFONY2.okna, null, { timeout: 30000 });
await klawisz('ArrowDown'); await klawisz('Space', 1, 300); await klawisz('Space'); await strona.waitForSelector('#imie-forma:not([hidden])');
await strona.fill('#imie', 'ZARZECZE'); await strona.click('#imie-forma button[type=submit]');
await strona.waitForFunction(() => window.KULFONY2.G);
await strona.evaluate(() => window.KULFONY2.ustawLosowanie(() => 0.99));
await klikajA();
await strona.evaluate(() => { const k = window.KULFONY2; k.dodajKulfona('zarogrom', 60); Object.assign(k.G.flagi, { tratwa: 1, jacek_pokonany: 1 }); });

// --- wycieczka po mapach ---
const wyniki = {};
for (const [m, x, y, n] of [['trzcinowy', 10, 7, 'z01-trzcinowy'], ['zbozyce', 13, 8, 'z02-zbozyce'], ['zagroda', 5, 6, 'z03-zagroda'], ['wawoz', 9, 12, 'z04-wawoz'],
  ['skalkowo', 10, 9, 'z05-skalkowo'], ['kopalnia', 6, 6, 'z06-kopalnia'], ['nadmorski', 16, 7, 'z07-nadmorski'], ['portowo', 14, 8, 'z08-portowo'],
  ['rejs', 8, 6, 'z09-rejs'], ['wyspa', 14, 9, 'z10-wyspa'], ['stacja', 5, 6, 'z11-stacja'], ['latarnia', 4, 6, 'z12-latarnia']]) {
  await teleport(m, x, y); await czekaj(2500);
  wyniki[m] = await strona.evaluate(() => window.KULFONY2.info());
  await zrzut(n);
}
for (const [m, i] of Object.entries(wyniki)) console.log(`  · ${m}: ${i.fps} FPS, ${i.wywolania} wywołań, ${i.trojkaty} trójkątów`);

// --- zboże: bez ODZNAKI KŁOSA nie przejdziesz ---
await teleport('zbozyce', 13, 4); await czekaj(300); await krok('up', 1); await klikajA();
let s = await K(); ok(s.y === 4, 'zboże blokuje drogę bez ODZNAKI KŁOSA');
await strona.evaluate(() => { window.KULFONY2.G.flagi.odznaka_klosa = 1; });
await krok('up', 1); s = await K(); ok(s.y === 3, 'z ODZNAKĄ KŁOSA przechodzi się przez zboże');

// --- kopalnia: dźwignia (2,5) z pomocą Kulfona ---
await teleport('kopalnia', 3, 5); await czekaj(400); await krok('left', 1); await klawisz('Space'); await czekaj(300);
for (let i = 0; i < 6; i++) await klawisz('Space', 1, 200);
await klikajA(); s = await K();
ok(s.flagi.zawal_usuniety, 'dźwignie przełączone – zawał w kopalni rozbity');
await zrzut('z13-kopalnia-odgruzowana');

// --- regaty: start u Bosmana, dopływamy do boi ---
await teleport('przystan', 5, 2); await czekaj(400); await krok('up', 1); await klawisz('Space'); await czekaj(300);
for (let i = 0; i < 60; i++) { s = await K(); if (s.mapa === 'regaty') break; await klawisz('Space', 1, 150); }
ok(s.mapa === 'regaty', 'Bosman Ryś startuje REGATY (łódka na wodzie)');
await czekaj(800); await zrzut('z14-regaty');
await teleport('regaty', 26, 5); await czekaj(300); await krok('right', 1); await czekaj(800);
await klikajA(); s = await K();
ok(s.flagi.regaty && s.mapa === 'przystan', 'dopłynięcie do boi wygrywa regaty, powrót do przystani');

// --- Wyspa Mgieł: PIEŚŃ FAL przy zatoce ---
await strona.evaluate(() => { window.KULFONY2.G.flagi.piesn_fal = 1; });
await teleport('wyspa', 16, 14); await czekaj(400); await krok('left', 1); await klawisz('Space'); await czekaj(300);
const widac = t => strona.evaluate(t => document.body.innerText.includes(t), t);
for (const [i, prawo] of [0, 2, 4, 0].entries()) {
  for (let j = 0; j < 20 && !(await widac('Nuta ' + (i + 1) + ' z 4')); j++) await klawisz('Space', 1, 250);   // tekst pisze się literka po literce
  await klawisz('ArrowRight', prawo, 120); await klawisz('Space', 1, 700);
}
await klikajA(); s = await K();
ok(s.flagi.wieloryb_wezwany, 'PIEŚŃ FAL (DO–MI–SOL–DO) wzywa WIELOKULFONOSA');
await czekaj(600); await zrzut('z15-wieloryb');

const zapisaneBledy = await strona.evaluate(() => localStorage.getItem('kulfony2_bledy'));
ok(!zapisaneBledy, 'gra nie zapisała żadnego błędu' + (zapisaneBledy ? ': ' + zapisaneBledy.slice(0, 300) : ''));
ok(bledyStrony.length === 0, 'brak błędów JavaScript na stronie' + (bledyStrony.length ? ': ' + bledyStrony.slice(0, 3).join(' | ') : ''));
await przegladarka.close(); serwer.close();
console.log(bledy ? `\nTEST ZARZECZA: ${bledy} BŁĘDÓW` : '\nTEST ZARZECZA: OK');
process.exit(bledy ? 1 : 0);
