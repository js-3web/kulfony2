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
// TEST ZAGADKI Z CHRUMASEM W PRZEGLĄDARCE (2.13)
//   ogromny śpiący CHRUMAS blokuje odnogę → marchewka z warzywniaka w Skałkowie (gratis bez KD)
//   → CHRUMAS idzie jeść, przejście wolne → w Legowisku dziki CHRUMAS ucieka bez marchewki,
//   z marchewką da się go złapać → TYMEK ustawia go jako TOWARZYSZA na stałe.
// Uruchom:  node tests/e2e-chrumas.mjs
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
// spacja, aż na ekranie pojawi się tekst
async function spacjaDo(re) {
  for (let i = 0; i < 60; i++) { if (re.test(await strona.evaluate(() => document.body.innerText))) return true; if (!(await strona.locator('.menu-poz').first().isVisible().catch(() => false))) await strona.keyboard.press('Space'); await czekaj(150); }
  return false;
}
// Spacja, aż pokaże się menu walki („Co zrobi …?”)
async function doMenuWalki() {
  for (let i = 0; i < 80; i++) { if (await strona.evaluate(() => /Co zrobi/.test(document.body.innerText))) return true; await strona.keyboard.press('Space'); await czekaj(150); }
  return false;
}

console.log('KULFONY 2 – zagadka z CHRUMASEM w przeglądarce');
await strona.goto(URL_GRY);
await strona.waitForFunction(() => window.KULFONY2 && window.KULFONY2.okna, null, { timeout: 30000 });
await klawisz('ArrowDown'); await klawisz('Space', 1, 300); await klawisz('Space'); await strona.waitForSelector('#imie-forma:not([hidden])');
await strona.fill('#imie', 'TYMEK'); await strona.click('#imie-forma button[type=submit]');
await strona.waitForFunction(() => window.KULFONY2.G);
await klikajA();
await strona.evaluate(() => { const k = window.KULFONY2; k.dodajKulfona('zarus', 25);
  for (const o of ['odznaka_klosa', 'odznaka_kamienia', 'tratwa', 'jacek_pokonany', 'kilof', 'zawal_usuniety']) k.G.flagi[o] = 1;
  k.G.flagi.starter = 'zarus'; k.G.zlapane.zarus = 1; k.G.kd = 0; k.G.plecak = { kula: 5 }; });

// --- 1. ogromny śpiący CHRUMAS w przejściu ---
await teleport('nadmorski', 11, 3); await czekaj(2500); await zrzut('c01-spiacy-chrumas');
let s = await krok('up', 1); s = await krok('up', 1);
ok(s.mapa === 'nadmorski' && s.y === 2, 'śpiący CHRUMAS nie przepuszcza (gracz stoi na ' + s.x + ',' + s.y + ')');
const info = await strona.evaluate(() => window.KULFONY2.info());
ok(info.wywolania <= 40, 'mapa z olbrzymem i chmurką „zzz” mieści się w budżecie: ' + info.wywolania + ' wywołań rysowania, ' + info.trojkaty + ' trójkątów');
await klawisz('Space'); ok(await spacjaDo(/Mar… mar… chew/), 'przez sen mamrocze „mar… chew…”');
await kliknij('SZTURCHNIJ'); await klikajA();
ok(!(await K()).flagi.chrumas_obudzony, 'szturchanie go nie budzi');

// --- 2. warzywniak w Skałkowie – bez KD jedna MARCHEWKA za darmo ---
await teleport('skalkowo', 16, 12); await czekaj(1500);
s = await krok('up', 1); await czekaj(1200); s = await K();
ok(s.mapa === 'warzywniak', 'drzwi warzywniaka w Skałkowie prowadzą do środka');
await krok('right', 1); await krok('up', 1); await krok('up', 1); await zrzut('c02-warzywniak');
await klawisz('Space'); await klikajA(); s = await K();
ok(s.plecak.marchewka === 1, 'PANI BASIA daje MARCHEWKĘ za darmo, gdy nie ma się KD');

// --- 3. MARCHEWKA budzi olbrzyma ---
await teleport('nadmorski', 11, 2); await czekaj(1500); await krok('up', 1);
await klawisz('Space'); ok(await spacjaDo(/Poczuł MARCHEWKĘ/), 'olbrzym czuje marchewkę w plecaku');
await kliknij('DAJ MU MARCHEWKĘ'); await klikajA(); s = await K();
ok(s.flagi.chrumas_obudzony && !s.plecak.marchewka, 'CHRUMAS zjadł marchewkę i poszedł');
await krok('up', 1); await krok('up', 1); await krok('up', 1); await czekaj(1500); s = await K();
ok(s.mapa === 'chrumasowa_sciezka', 'przejście na CHRUMASOWĄ ŚCIEŻKĘ wolne');

// --- 4. Legowisko: bez marchewki dziki CHRUMAS ucieka ---
await teleport('legowisko', 9, 12); await czekaj(2500); await zrzut('c03-legowisko');
await strona.evaluate(() => window.KULFONY2.ustawLosowanie(() => 0.01));   // od razu spotkanie, pierwszy z listy = CHRUMAS
await krok('up', 1);
ok(await spacjaDo(/głodnego/), 'dziki CHRUMAS wyskakuje z trawy i jest głodny (podpowiedź)');
ok(await doMenuWalki(), 'menu walki');
await zrzut('c04-walka-z-chrumasem');
await kliknij('WALCZ'); await kliknij(/SZARŻA|DRAPNIĘCIE|ŻAR|.+/);
ok(await spacjaDo(/UCIEKŁ/), 'bez marchewki CHRUMAS od razu ucieka');
await klikajA(); s = await K();
ok(s.flagi.chrumas_uciekl && !s.druzyna.some(d => d.startsWith('chrumas')), 'flaga chrumas_uciekl, nie złapany');

// Zosia daje marchewkę i podpowiedź
await strona.evaluate(() => window.KULFONY2.ustawLosowanie(() => 0.99));   // bez spotkań po drodze
await teleport('legowisko', 7, 11); await czekaj(1200); await krok('up', 1);
await klawisz('Space'); ok(await spacjaDo(/PLECAK i daj mu MARCHEWKĘ/), 'hodowczyni ZOSIA mówi, co zrobić');
await klikajA(); s = await K(); ok(s.plecak.marchewka === 1, 'ZOSIA daje MARCHEWKĘ');

// --- 5. z MARCHEWKĄ – łapiemy ---
await teleport('legowisko', 9, 12); await czekaj(1200);
await strona.evaluate(() => window.KULFONY2.ustawLosowanie(() => 0.01));
await krok('up', 1); ok(await doMenuWalki(), 'drugie spotkanie z CHRUMASEM');
await kliknij('PLECAK'); await kliknij('MARCHEWKA');
ok(await doMenuWalki() && (await K()).plecak.marchewka === 0, 'CHRUMAS zjadł marchewkę i został w walce');
await kliknij('PLECAK'); await kliknij('KULFOKULA');
await klikajA(); s = await K();
ok(s.druzyna.some(d => d.startsWith('chrumas')), 'CHRUMAS złapany: ' + s.druzyna.join(', '));

// --- 6. TOWARZYSZ dla Tymka ---
await strona.evaluate(() => window.KULFONY2.ustawLosowanie(() => 0.99));
await teleport('nadmorski', 13, 5); await czekaj(1500);
ok(await strona.evaluate(() => window.KULFONY2.scena3d.kulfonId === window.KULFONY2.G.druzyna[0].id), 'przed wyborem za Tymkiem idzie pierwszy z drużyny');
await klawisz('Enter', 1, 400); await kliknij('TOWARZYSZ'); await kliknij('USTAW CHRUMASA'); await kliknij('ZAMKNIJ'); await klikajA();
ok(await strona.evaluate(() => window.KULFONY2.scena3d.kulfonId) === 'chrumas' && (await K()).flagi.towarzysz === 'chrumas', 'CHRUMAS chodzi za Tymkiem na stałe');
await krok('left', 3); await czekaj(1200); await zrzut('c05-towarzysz-tymka');
await teleport('skalkowo', 12, 12); await czekaj(1200);
ok(await strona.evaluate(() => window.KULFONY2.scena3d.kulfonId) === 'chrumas', 'po zmianie mapy CHRUMAS dalej idzie za Tymkiem');

const zapisaneBledy = await strona.evaluate(() => localStorage.getItem('kulfony2_bledy'));
ok(!zapisaneBledy, 'gra nie zapisała żadnego błędu' + (zapisaneBledy ? ': ' + zapisaneBledy.slice(0, 300) : ''));
ok(bledyStrony.length === 0, 'brak błędów JavaScript na stronie' + (bledyStrony.length ? ': ' + bledyStrony.slice(0, 3).join(' | ') : ''));
await przegladarka.close(); serwer.close();
console.log(bledy ? `\nTEST CHRUMASA: ${bledy} BŁĘDÓW` : '\nTEST CHRUMASA: OK');
process.exit(bledy ? 1 : 0);
