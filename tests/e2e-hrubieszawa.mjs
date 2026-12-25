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

// =====================================================================
// TEST HRUBIESZAWY W PRZEGLĄDARCE – rozdział 5: wycieczka po metropolii (zrzuty, FPS),
// pościg za PUSZKIEM, odznaka, miotła Henryka, wjazd techniczny, przyciski i boss w laboratorium.
// Uruchom:  node tests/e2e-hrubieszawa.mjs
// =====================================================================
console.log('KULFONY 2 – Hrubieszawa w przeglądarce');
await strona.goto(URL_GRY);
await strona.waitForFunction(() => window.KULFONY2 && window.KULFONY2.okna, null, { timeout: 30000 });
await klawisz('ArrowDown'); await klawisz('Space', 1, 300); await klawisz('Space'); await strona.waitForSelector('#imie-forma:not([hidden])');
await strona.fill('#imie', 'METROPOLIA'); await strona.click('#imie-forma button[type=submit]');
await strona.waitForFunction(() => window.KULFONY2.G);
await strona.evaluate(() => window.KULFONY2.ustawLosowanie(() => 0.99));
await klikajA();
await strona.evaluate(() => { const k = window.KULFONY2; k.dodajKulfona('zarogrom', 80); Object.assign(k.G.flagi, { tratwa: 1, jacek_pokonany: 1, odznaka_klosa: 1, odznaka_kamienia: 1, odznaka_fali: 1, odznaka_wiatru: 1, lodz: 1, kilof: 1 }); });

// --- wycieczka po mapach ---
const wyniki = {};
for (const [m, x, y, n] of [['szosa', 9, 12, 'h01-szosa'], ['srodmiescie', 13, 8, 'h02-srodmiescie'], ['park', 12, 9, 'h03-park'], ['fabryczna', 13, 9, 'h04-fabryczna'],
  ['galeria', 5, 3, 'h05-galeria'], ['recepcja', 5, 3, 'h06-recepcja'], ['lab1', 6, 8, 'h07-lab1'], ['lab2', 6, 6, 'h08-lab2']]) {
  await teleport(m, x, y); await czekaj(2500);
  wyniki[m] = await strona.evaluate(() => window.KULFONY2.info());
  await zrzut(n);
}
for (const [m, i] of Object.entries(wyniki)) console.log(`  · ${m}: ${i.fps} FPS, ${i.wywolania} wywołań, ${i.trojkaty} trójkątów`);
ok(Object.values(wyniki).every(i => i.trojkaty < 450000), 'każda mapa poniżej 450 tys. trójkątów (razem z cieniami)');

// --- pościg za PUSZKIEM: trzy razy ucieka, za trzecim dajemy radę ---
async function zagadaj(m, x, y, kier) { await teleport(m, x, y); await czekaj(400); await krok(kier, 1); await klawisz('Space'); await czekaj(300); await klikajA(); return K(); }
let s = await zagadaj('park', 11, 7, 'up'); ok(s.flagi.puszek_1, 'PUSZEK ucieka za pierwszym razem');
s = await zagadaj('park', 22, 13, 'up'); ok(s.flagi.puszek_2, 'PUSZEK ucieka za drugim razem');
s = await zagadaj('park', 23, 3, 'up'); ok(s.flagi.puszek_zlapany, 'PUSZEK złapany');
// w walkach losowanie 0.5 (przy 0.99 każdy atak chybia – a 0.99 trzymamy w trawie, żeby nie było dzikich spotkań)
await strona.evaluate(() => window.KULFONY2.ustawLosowanie(() => 0.5));
s = await zagadaj('park', 7, 9, 'left'); ok(s.flagi.odznaka_metropolii, 'MŁODY JAREK pokonany – ODZNAKA METROPOLII');

// --- miotła i kod Henryka ---
s = await zagadaj('fabryczna', 13, 6, 'up'); ok(s.mapa === 'fabryczna', 'stalowe drzwi magazynu zamknięte bez kodu');
s = await zagadaj('fabryczna', 12, 12, 'down'); ok(s.flagi.miotla, 'MIOTŁA znaleziona w skrzyni');
s = await zagadaj('fabryczna', 15, 7, 'right'); ok(s.flagi.kod_lab, 'Henryk zdradza kod do wjazdu technicznego');
await teleport('fabryczna', 13, 6); await czekaj(400); await krok('up', 1); await czekaj(1500); s = await K();
ok(s.mapa === 'lab1', 'z kodem wchodzimy do laboratorium');

// --- przyciski: drugi przytrzymuje Kulfon ---
await teleport('lab1', 6, 5); await czekaj(300); await krok('up', 1); s = await K(); ok(s.y === 5, 'laserowa bariera blokuje drogę');
await zrzut('h09-bariera');
s = await zagadaj('lab1', 2, 6, 'left'); ok(s.flagi.lab_drzwi, 'oba przyciski wciśnięte – bariera wyłączona');
await czekaj(500); await zrzut('h10-bariera-wylaczona');
await teleport('lab1', 6, 5); await czekaj(300); await krok('up', 1); s = await K(); ok(s.y === 4, 'przez wyłączoną barierę da się przejść');

// --- boss: dr Klonowski i CZIKULINDA ---
s = await zagadaj('lab2', 5, 2, 'right');
for (let i = 0; i < 5 && !s.flagi.lab_zamkniety; i++) { await klikajA(); s = await K(); }
ok(s.flagi.lab_zamkniety, 'CZIKULINDA pokonana, laboratorium zamknięte (koniec rozdziału 5)');
await czekaj(600); await zrzut('h11-koniec-rozdzialu');
await klikajA();

const zapisaneBledy = await strona.evaluate(() => localStorage.getItem('kulfony2_bledy'));
ok(!zapisaneBledy, 'gra nie zapisała żadnego błędu' + (zapisaneBledy ? ': ' + zapisaneBledy.slice(0, 300) : ''));
ok(bledyStrony.length === 0, 'brak błędów JavaScript na stronie' + (bledyStrony.length ? ': ' + bledyStrony.slice(0, 3).join(' | ') : ''));
await przegladarka.close(); serwer.close();
console.log(bledy ? `\nTEST HRUBIESZAWY: ${bledy} BŁĘDÓW` : '\nTEST HRUBIESZAWY: OK');
process.exit(bledy ? 1 : 0);
