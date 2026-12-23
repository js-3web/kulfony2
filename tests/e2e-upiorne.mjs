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


// =====================================================================
// TEST LEGOWISKA UPIORNEJ ŚWINKI W PRZEGLĄDARCE (2.20)
//   KAMILEK zatrzymuje gracza na SZLAKU NADMORSKIM i ucieka → ukryta ścieżka ze strzałką → nawiedzone legowisko
//   (świnek nie da się karmić ani łapać) → PYSIEK → wesoła plansza → marchewki od KAMILKA → złapany WENGLIN.
// Uruchom:  node tests/e2e-upiorne.mjs
// =====================================================================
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
// Spacja, aż pokaże się menu walki („Co zrobi …?”)
async function doMenuWalki() {
  for (let i = 0; i < 80; i++) { if (await strona.evaluate(() => /Co zrobi/.test(document.body.innerText))) return true; await strona.keyboard.press('Space'); await czekaj(150); }
  return false;
}

console.log('KULFONY 2 – legowisko upiornej świnki w przeglądarce');
await strona.goto(URL_GRY);
await strona.waitForFunction(() => window.KULFONY2 && window.KULFONY2.okna, null, { timeout: 30000 });
await klawisz('ArrowDown'); await klawisz('Space', 1, 300); await klawisz('Space'); await strona.waitForSelector('#imie-forma:not([hidden])');
await strona.fill('#imie', 'TYMEK'); await strona.click('#imie-forma button[type=submit]');
await strona.waitForFunction(() => window.KULFONY2.G);
await klikajA();
// stan podobny do zapisu Tymka z 23.12 (SZLAK NADMORSKI przed Portowem)
await strona.evaluate(() => { const k = window.KULFONY2; k.dodajKulfona('wydrowiec', 40);
  for (const o of ['odznaka_klosa', 'odznaka_kamienia', 'tratwa', 'jacek_pokonany', 'kilof', 'zawal_usuniety', 'chrumas_obudzony']) k.G.flagi[o] = 1;
  k.G.flagi.starter = 'wydrus'; k.G.flagi['pokonany_mewiarka'] = 1; k.G.kd = 0; k.G.druzyna[0].ruchy = [{ id: 'strzal', pp: 25 }]; k.G.plecak = { kula: 5, marchewka: 1 }; k.ustawLosowanie(() => 0.99); });
// spotkanie z wybraną świnką: pierwsza liczba = „coś wyskoczyło z trawy”, następne = która świnka i przebieg walki
const nastepna = v => strona.evaluate(v => { let n = 0; window.KULFONY2.ustawLosowanie(() => n++ ? v : 0.01); }, v);

// walczy do końca walki i przewija wszystkie teksty (kursor w menu walki pamięta ostatni wybór, dlatego WALCZ wybieramy wprost)
async function dokonczWalke() {
  for (let i = 0; i < 300; i++) {
    const st = await K(); if (!st.zajety && !st.okna) return true;
    if (await opcja('WALCZ').isVisible().catch(() => false)) { await opcja('WALCZ').dispatchEvent('pointerdown'); await czekaj(250); }
    await strona.keyboard.press('Space'); await czekaj(90);
  }
  return false;
}

// --- 1. przed KAMILKIEM ścieżki nie widać ---
await teleport('nadmorski', 19, 6); await czekaj(2500); await zrzut('u01-przed-kamilkiem');
ok(!(await K()).flagi.kamilek, 'jeszcze bez KAMILKA');

// --- 2. KAMILEK podbiega, ostrzega i ucieka; pokazuje się ścieżka ---
await strona.keyboard.down('ArrowRight'); for (let i = 0; i < 40 && !(await K()).zajety; i++) await czekaj(50); await strona.keyboard.up('ArrowRight');
let s = await K(); ok(s.zajety && s.x === 20, 'gra zatrzymuje gracza na szlaku (' + s.x + ',' + s.y + ')');
if (!await spacjaDo(/RATUNKU/)) throw new Error('KAMILEK nie wybiegł'); await zrzut('u02-krzyk');
ok(await spacjaDo(/tam jest DUCH/), 'KAMILEK ostrzega przed duchem'); await zrzut('u03-kamilek');
ok(await spacjaDo(/uciekam do domu/), 'KAMILEK mówi, że ucieka'); await strona.keyboard.press('Space'); await czekaj(500); await zrzut('u04-ucieka');
ok(await spacjaDo(/STRZAŁKĄ/), 'podpowiedź o strzałce'); await klikajA(); s = await K();
ok(s.flagi.kamilek && !s.zajety, 'KAMILEK uciekł, gracz może iść dalej');
await krok('right', 2); await krok('right', 2); await czekaj(900); await zrzut('u05-strzalka');
s = await K(); ok(s.x === 24, 'gracz stoi na nowej ścieżce'); ok(!(await K()).okna, 'KAMILEK nie wybiega drugi raz');

// --- 3. wejście do nawiedzonego legowiska ---
for (let i = 0; i < 9 && (await K()).mapa === 'nadmorski'; i++) await krok('up', 1);
await czekaj(2500); s = await K(); ok(s.mapa === 'upiorne', 'ścieżka prowadzi do legowiska'); await krok('up', 2); await czekaj(1200); await zrzut('u06-nawiedzone');
const info = await strona.evaluate(() => window.KULFONY2.info());
ok(info.wywolania <= 40, 'nawiedzona mapa w budżecie: ' + info.wywolania + ' wywołań, ' + info.trojkaty + ' trójkątów');

// --- 4. WENGLIN atakuje; nie da się go nakarmić ani złapać ---
await teleport('upiorne', 4, 6); await czekaj(1500); await nastepna(0.5); await krok('right', 1);
ok(await doMenuWalki(), 'WENGLIN atakuje'); await zrzut('u07-wenglin');
ok(await strona.evaluate(() => /WENGLIN/.test(document.body.innerText)), 'to WENGLIN');
await kliknij('PLECAK'); await kliknij('MARCHEWKA'); ok(await spacjaDo(/zaczarowany/), 'zaczarowanej świnki nie da się nakarmić');
ok((await K()).plecak.marchewka === 1, 'marchewka nie przepadła');
ok(await doMenuWalki(), 'walka trwa'); await strona.evaluate(() => window.KULFONY2.ustawLosowanie(() => 0.99)); await kliknij('UCIEKAJ'); await klikajA();
await nastepna(0.8); await teleport('upiorne', 4, 5); await czekaj(1200); await krok('right', 1); ok(await doMenuWalki(), 'WĄSACZ atakuje'); await zrzut('u08-wasacz');
ok(await strona.evaluate(() => /WĄSACZ/.test(document.body.innerText)), 'to WĄSACZ'); await dokonczWalke();

// --- 5. PYSIEK ---
await strona.evaluate(() => { const k = window.KULFONY2; k.ustawLosowanie(() => 0.5); for (const m of k.G.druzyna) m.pz = m.maxpz; });
await teleport('upiorne', 8, 3); await czekaj(1500); await krok('up', 1); await zrzut('u09-pysiek');
await klawisz('Space'); await kliknij('WALCZ Z DUCHEM'); ok(await doMenuWalki(), 'walka z duchem'); await zrzut('u10-walka-z-pyskiem');
ok(await dokonczWalke() && (await K()).flagi.pysiek_pokonany, 'PYSIEK pokonany');
await czekaj(500); await krok('down', 4); await czekaj(1200); await zrzut('u11-wesole');
s = await K(); ok(s.mapa === 'upiorne' && s.flagi.pysiek_pokonany, 'legowisko odczarowane');

// --- 6. KAMILEK daje marchewki, świnkę da się złapać ---
await teleport('upiorne', 10, 8); await czekaj(1200); await strona.evaluate(() => window.KULFONY2.ustawLosowanie(() => 0.99)); await krok('down', 1);
await klawisz('Space'); ok(await spacjaDo(/MARCHEWKĘ ×3/), 'KAMILEK daje trzy marchewki'); await zrzut('u12-kamilek-wraca'); await klikajA();
ok((await K()).plecak.marchewka === 4, 'cztery marchewki w plecaku');
await teleport('upiorne', 4, 6); await czekaj(1200); await nastepna(0.5); await krok('right', 1); ok(await doMenuWalki(), 'spotkanie z WENGLINEM'); await zrzut('u13-wesola-walka');
await kliknij('PLECAK'); await kliknij('MARCHEWKA'); ok(await doMenuWalki(), 'WENGLIN zjadł marchewkę i został');
await strona.evaluate(() => window.KULFONY2.ustawLosowanie(() => 0.01)); await kliknij('PLECAK'); await kliknij('KULFOKULA'); await klikajA(); s = await K();
ok(s.druzyna.some(d => d.startsWith('wenglin')), 'WENGLIN złapany: ' + s.druzyna.join(', '));
await strona.evaluate(() => window.KULFONY2.ustawLosowanie(() => 0.99));
await teleport('upiorne', 8, 12); await czekaj(1000); await krok('down', 1); await czekaj(600); if ((await K()).mapa === 'upiorne') await krok('down', 1); await czekaj(1500);
s = await K(); ok(s.mapa === 'nadmorski' && s.x === 24, 'wyjście wraca na SZLAK NADMORSKI');

const zapisaneBledy = await strona.evaluate(() => localStorage.getItem('kulfony2_bledy'));
ok(!zapisaneBledy, 'gra nie zapisała żadnego błędu' + (zapisaneBledy ? ': ' + zapisaneBledy.slice(0, 300) : ''));
ok(bledyStrony.length === 0, 'brak błędów JavaScript na stronie' + (bledyStrony.length ? ': ' + bledyStrony.slice(0, 3).join(' | ') : ''));
await przegladarka.close(); serwer.close();
console.log(bledy ? `\nTEST UPIORNEGO LEGOWISKA: ${bledy} BŁĘDÓW` : '\nTEST UPIORNEGO LEGOWISKA: OK');
process.exit(bledy ? 1 : 0);
