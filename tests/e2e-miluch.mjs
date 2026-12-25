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
    const pisze = await strona.evaluate(() => { const d = document.querySelector('.dymek-dalej'); return !!d && d.style.visibility === 'hidden'; });   // tekst jeszcze się „pisze” – czekamy, żeby go nie przeskoczyć
    if (!pisze && !(await strona.locator('.menu-poz').first().isVisible().catch(() => false))) await strona.keyboard.press('Space');
    await czekaj(150);
  }
  throw new Error('Nie ma opcji ' + tekst);
}
// spacja, aż na ekranie pojawi się tekst
async function spacjaDo(re) {
  for (let i = 0; i < 60; i++) {
    // treść i „czy tekst jeszcze się pisze” czytamy W TEJ SAMEJ chwili: przy dwóch osobnych odczytach tekst potrafił
    // dopisać się pomiędzy nimi i spacja przeskakiwała właśnie ten dymek, na który test czekał
    const { tekst, pisze } = await strona.evaluate(() => { const d = document.querySelector('.dymek-dalej'); return { tekst: document.body.innerText, pisze: !!d && d.style.visibility === 'hidden' }; });
    if (re.test(tekst)) return true;
    if (!pisze && !(await strona.locator('.menu-poz').first().isVisible().catch(() => false))) await strona.keyboard.press('Space');
    await czekaj(150);
  }
  return false;
}

// =====================================================================
// TEST MILUCHA W PRZEGLĄDARCE (2.14): wiatr porywa pelerynę Franka → gniazdo mewek
// → ryba od rybaka z Portowa → MILUCH wraca na ramiona → klawisz L leczy drużynę.
// Uruchom:  node tests/e2e-miluch.mjs
// =====================================================================
console.log('KULFONY 2 – MILUCH Franka w przeglądarce');
await strona.goto(URL_GRY);
await strona.waitForFunction(() => window.KULFONY2 && window.KULFONY2.okna, null, { timeout: 30000 });
await klawisz('ArrowDown'); await klawisz('Space', 1, 300); await klawisz('Space'); await strona.waitForSelector('#imie-forma:not([hidden])');
await strona.fill('#imie', 'FRANEK'); await strona.click('#imie-forma button[type=submit]');
await strona.waitForFunction(() => window.KULFONY2.G);
await klikajA();
await strona.evaluate(() => { const k = window.KULFONY2; k.dodajKulfona('zarus', 25); k.ustawLosowanie(() => 0.99);   // 0.99 = bez dzikich Kulfonów po drodze
  for (const o of ['odznaka_klosa', 'odznaka_kamienia', 'tratwa', 'jacek_pokonany', 'kilof', 'zawal_usuniety']) k.G.flagi[o] = 1;
  k.G.flagi.kamilek = 1;   // bez sceny z KAMILKIEM (2.20), która wybiega w tym samym miejscu i zasłaniała klawisz L
  k.G.flagi.starter = 'zarus'; k.G.zlapane.zarus = 1; k.G.plecak = { kula: 5 }; });

// --- 1. wiatr na Szlaku Nadmorskim ---
await teleport('nadmorski', 20, 6); await czekaj(1500);
await krok('right', 1);
ok(await spacjaDo(/SILNY WIATR|MEWEK|GNIAZDA|MÓJ MILUCH/), 'pierwszy krok nad morzem: wiatr i mewki porywają MILUCHA');
await klikajA(); let s = await K();
ok(s.flagi.miluch_porwany && !s.flagi.miluch, 'MILUCH porwany do gniazda mewek');

// --- 2. gniazdo: mewki nie oddają ---
await teleport('nadmorski', 28, 3); await czekaj(1200); await krok('up', 1); await czekaj(300); await zrzut('m01-gniazdo-mewek');
await klawisz('Space'); await kliknij('ZABIERZ PELERYNĘ'); await klikajA();
await klawisz('Space'); await kliknij('POGOŃ MEWKI'); ok(await spacjaDo(/PORTOWA/), 'po 2 próbach podpowiedź: ryby w Portowie'); await klikajA();
ok(!(await K()).flagi.miluch, 'bez ryby mewki nie oddają peleryny');

// --- 3. rybak w Portowie daje rybę ---
await teleport('portowo', 17, 11); await czekaj(1200); await krok('up', 1); await krok('up', 1);
await klawisz('Space'); ok(await spacjaDo(/ŚWIEŻĄ RYBĘ!/), 'RYBAK daje ŚWIEŻĄ RYBĘ'); await klikajA();
ok((await K()).plecak.ryba === 1, 'ryba w plecaku');

// --- 4. ryba dla mewek → MILUCH wraca ---
await teleport('nadmorski', 28, 3); await czekaj(1200); await krok('up', 1);
await klawisz('Space'); await kliknij('DAJ IM RYBĘ'); await klikajA(); s = await K();
ok(s.flagi.miluch && !s.plecak.ryba, 'MILUCH znowu na ramionach Franka');
await krok('down', 3); await krok('up', 1); await czekaj(800); await zrzut('m02-franek-w-miluchu');

// --- 5. klawisz L leczy drużynę ---
await strona.evaluate(() => { for (const m of window.KULFONY2.G.druzyna) m.pz = 1; });
await klawisz('KeyL', 1, 300); ok(await spacjaDo(/odzyskują 30% sił/), 'L: MILUCH leczy drużynę'); await klikajA();
s = await strona.evaluate(() => window.KULFONY2.G.druzyna.map(m => m.pz));
ok(s.every(pz => pz > 1), 'PŻ po leczeniu: ' + s.join(', '));
await klawisz('KeyL', 1, 300); ok(await spacjaDo(/odpoczywa/), 'drugi raz od razu – peleryna odpoczywa'); await klikajA();

const zapisaneBledy = await strona.evaluate(() => localStorage.getItem('kulfony2_bledy'));
ok(!zapisaneBledy, 'gra nie zapisała żadnego błędu' + (zapisaneBledy ? ': ' + zapisaneBledy.slice(0, 300) : ''));
ok(bledyStrony.length === 0, 'brak błędów JavaScript na stronie' + (bledyStrony.length ? ': ' + bledyStrony.slice(0, 3).join(' | ') : ''));
await przegladarka.close(); serwer.close();
console.log(bledy ? `\nTEST MILUCHA: ${bledy} BŁĘDÓW` : '\nTEST MILUCHA: OK');
process.exit(bledy ? 1 : 0);
