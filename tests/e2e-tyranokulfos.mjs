// =====================================================================
// TEST SCENY Z TYRANOKULFOSEM I MAMĄ ANIĄ W PRZEGLĄDARCE (2.22)
//   wejście na DYMNE PUSTKOWIA → olbrzym zagradza drogę i ryczy → mama przylatuje → walka pokazowa LOGOKULFONA
//   → TYRANOKULFOS ucieka → wskazówki, wyleczona drużyna → DOLINA TYRANOKULFOSA przy DRODZE ZWYCIĘZCÓW.
// Uruchom:  node tests/e2e-tyranokulfos.mjs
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
const czekajNaTekst = async re => { for (let i = 0; i < 30; i++) { if (re.test(await strona.evaluate(() => document.body.innerText))) return true; await czekaj(150); } return false; };
const zrzut = n => strona.screenshot({ path: path.join(ZRZUTY, n + '.png') });

const opcja = tekst => strona.locator('.menu-poz', { hasText: tekst }).last();
// klika opcję menu; dopóki żadnego menu nie ma, przewija dymki spacją
async function kliknij(tekst) {
  for (let i = 0; i < 80; i++) {
    if (await opcja(tekst).isVisible()) { await opcja(tekst).dispatchEvent('pointerdown'); await czekaj(350); return true; }
    if (!(await strona.locator('.menu-poz').first().isVisible().catch(() => false))) await strona.keyboard.press('Space');
    await czekaj(150);
  }
  throw new Error('Nie ma opcji ' + tekst);
}
// spacja, aż na ekranie pojawi się tekst; przed każdą spacją czeka, aż bieżące zdanie się dopisze (litery pojawiają się po kolei)
async function spacjaDo(re, razy = 40) {
  const jest = async () => re.test(await strona.evaluate(() => document.body.innerText));
  for (let i = 0; i < razy; i++) {
    for (let j = 0, bylo = ''; j < 40; j++) { if (await jest()) return true; const t = await strona.evaluate(() => document.body.innerText); if (t === bylo && j > 3) break; bylo = t; await czekaj(70); }
    if (!(await strona.locator('.menu-poz').first().isVisible().catch(() => false))) await strona.keyboard.press('Space'); await czekaj(60);
  }
  return false;
}

console.log('KULFONY 2 – TYRANOKULFOS i mama Ania w przeglądarce');
await strona.goto(URL_GRY);
await strona.waitForFunction(() => window.KULFONY2 && window.KULFONY2.okna, null, { timeout: 30000 });
await klawisz('ArrowDown'); await klawisz('Space', 1, 300); await klawisz('Space'); await strona.waitForSelector('#imie-forma:not([hidden])');
await strona.fill('#imie', 'TYMEK'); await strona.click('#imie-forma button[type=submit]');
await strona.waitForFunction(() => window.KULFONY2.G);
await klikajA();
// stan podobny do zapisu Tymka z 24.12, tylko po zamknięciu laboratorium
await strona.evaluate(() => { const k = window.KULFONY2; k.dodajKulfona('wydrowiec', 36); k.G.flagi.lab_zamkniety = 1; k.G.flagi.starter = 'wydrus'; k.G.flagi.odznaka_klosa = 1; k.G.druzyna[0].pz = 5; k.ustawLosowanie(() => 0.99);
  const s = k.scena3d, org = s.polecenie; window.__ataki = []; s.polecenie = (typ, d) => { if (typ === 'atak') window.__ataki.push(d.ruch); return org(typ, d); }; });
const ataki = () => strona.evaluate(() => window.__ataki.slice());
const doAtaku = async n => { for (let i = 0; i < 400; i++) { if ((await ataki()).length >= n) return true; await czekaj(100); } return false; };

// --- 1. ziemia drży, na drodze staje TYRANOKULFOS ---
await teleport('pustkowia', 9, 25); await czekaj(1500);
let s = await K(); for (let i = 0; i < 6 && !s.zajety; i++) s = await krok('up', 1);
ok(s.zajety && s.mapa === 'pustkowia', 'scena zaczyna się na ścieżce (' + s.x + ',' + s.y + ')');
ok(await spacjaDo(/OGROMNEGO/), 'ziemia się trzęsie'); await strona.keyboard.press('Space'); await czekaj(100); await strona.keyboard.press('Space'); await czekaj(1800); await zrzut('t01-nadchodzi');
ok(await spacjaDo(/król Kulfonów/, 200), 'TYRANOKULFOS zagradza drogę'); await zrzut('t02-tyranokulfos');
const rys = (await strona.evaluate(() => window.KULFONY2.info())).wywolania; ok(rys <= 100, 'scena w budżecie rysowania: ' + rys + ' wywołań');   // olbrzym, mama i cały kadr z daleka
ok(await spacjaDo(/Samolot/, 80), 'coś leci po niebie'); await strona.keyboard.press('Space'); await czekaj(150); await strona.keyboard.press('Space');
for (let i = 0; i < 6; i++) { await czekaj(450); await zrzut('t03-lot' + i); }
ok(await spacjaDo(/To MAMA ANIA/, 80), 'przylatuje mama Ania'); await zrzut('t04-mama');
ok(await spacjaDo(/Stań za mną, synku/, 80), 'mama staje do walki'); await zrzut('t05-mama-staje');

// --- 2. walka pokazowa toczy się SAMA (gracz nic nie naciska) ---
await strona.keyboard.press('Space'); await czekaj(200); await strona.keyboard.press('Space');
for (let i = 0; i < 100 && (await K()).scena !== 'walka'; i++) await czekaj(100);
ok((await K()).scena === 'walka', 'zaczyna się walka mamy'); await czekajNaTekst(/LOGOKULFON, do/); await zrzut('t06-walka');
await czekajNaTekst(/MEGA EWOLUCJA/); for (let i = 0; i < 60 && !/urósł/.test(await strona.evaluate(() => document.body.innerText)); i++) { await czekaj(300); if (i === 6) await zrzut('t07-mega'); }
await zrzut('t08-logokulfon');
const NAZWY = ['ryk', 'jezyk', 'szczeki', 'dmuchanie', 'trzesienie', 'masowanie', 'zabawa'];
for (let i = 0; i < 7; i++) { if (!await doAtaku(i + 1)) throw new Error('Walka stanęła przed atakiem ' + NAZWY[i]); await czekaj(700); await zrzut('t1' + i + '-' + NAZWY[i]); }
ok(JSON.stringify(await ataki()) === JSON.stringify(['ryk_tyrana', 'jezyk', 'miazdzenie', 'dmuchanie', 'trzesienie', 'masowanie', 'zabawa']), 'wszystkie ataki po kolei, na końcu ZABAWA');
let smiech = false; for (let i = 0; i < 6 && !smiech; i++) smiech = await czekajNaTekst(/śmieje się/);
ok(smiech, 'TYRANOKULFOS przegrywa ze śmiechu');
for (let i = 0; i < 150 && (await K()).scena === 'walka'; i++) { await czekaj(200); if (i === 12) await zrzut('t20-ucieka'); }
ok((await K()).scena === 'swiat', 'walka skończyła się sama'); await czekaj(1500); await zrzut('t21-ucieka-mapa');

// --- 3. mama uspokaja, leczy i podpowiada ---
ok(await spacjaDo(/Już spokojnie, synku/, 150), 'mama uspokaja'); await zrzut('t22-spokojnie');
ok(await spacjaDo(/DRODZE ZWYCIĘZCÓW/, 100), 'mama mówi, gdzie szukać TYRANOKULFOSA');
ok(await spacjaDo(/zupa/, 60), 'mama się żegna'); await klikajA(); s = await K();
ok(!s.zajety && s.mapa === 'pustkowia' && s.flagi.tyrano_spotkany, 'gracz może iść dalej');
ok(await strona.evaluate(() => { const m = window.KULFONY2.G.druzyna; return m.length === 1 && m[0].pz === m[0].maxpz; }), 'drużyna wyleczona i bez zmian');
await czekaj(600); await zrzut('t23-dalej'); const y0 = s.y; await krok('up', 1); await krok('up', 1); s = await K(); ok(s.y < y0 && !s.zajety, 'droga wolna, scena się nie powtarza');

// --- 4. dolina przed PAŁACEM LIGI ---
await teleport('droga_zwyciezcow', 17, 15); await czekaj(1500); await zrzut('t30-wejscie'); await krok('right', 2); await krok('right', 1); await czekaj(2000); s = await K();
ok(s.mapa === 'dolina_tyrana', 'ścieżka na wschód prowadzi do doliny'); await teleport('dolina_tyrana', 11, 8); await czekaj(1800); await zrzut('t31-dolina'); await krok('up', 1);
s = await K(); ok(s.y === 7, 'gracz stoi przed TYRANOKULFOSEM'); await strona.keyboard.press('Space'); ok(await spacjaDo(/NAJSILNIEJSZY KULFON/), 'TYRANOKULFOS ryczy na powitanie'); await kliknij('WALCZ!');
ok(await spacjaDo(/Legendarny TYRANOKULFOS/, 60), 'prawdziwa walka z legendą'); await czekaj(600); await zrzut('t32-walka');

const zapisaneBledy = await strona.evaluate(() => localStorage.getItem('kulfony2_bledy'));
ok(!zapisaneBledy, 'gra nie zapisała żadnego błędu' + (zapisaneBledy ? ': ' + zapisaneBledy.slice(0, 300) : ''));
ok(bledyStrony.length === 0, 'brak błędów JavaScript na stronie' + (bledyStrony.length ? ': ' + bledyStrony.slice(0, 3).join(' | ') : ''));
await przegladarka.close(); serwer.close();
console.log(bledy ? `\nTEST TYRANOKULFOSA: ${bledy} BŁĘDÓW` : '\nTEST TYRANOKULFOSA: OK');
process.exit(bledy ? 1 : 0);
