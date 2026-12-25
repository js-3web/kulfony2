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
// TEST MIEJSC Z NAGRODAMI W PRZEGLĄDARCE (src/dane/mapy-miejsca.js)
//   Do każdego miejsca wchodzimy z drogi, pokonujemy strażnika i otwieramy ZŁOTĄ SKRZYNIĘ.
// Uruchom:  node tests/e2e-miejsca.mjs            (wszystkie)
//           node tests/e2e-miejsca.mjs grota lustra   (tylko wybrane: grota wieza wyspa lustra ognista krysztalowa)
// =====================================================================
const WYBRANE = process.argv.slice(2), robimy = n => !WYBRANE.length || WYBRANE.includes(n);
const opcja = tekst => strona.locator('.menu-poz', { hasText: tekst }).last();
// przewija wszystko do końca; w menu zawsze bierze WALCZ, KOP albo pierwszą opcję
async function doKonca() {
  for (let i = 0; i < 500; i++) {
    const st = await K(); if (!st.zajety && !st.okna && !st.idzie) return true;
    if (await opcja('WALCZ').isVisible().catch(() => false)) { await opcja('WALCZ').dispatchEvent('pointerdown', {}, { timeout: 600 }).catch(() => {}); await czekaj(200); }   // menu mogło się właśnie zamknąć
    await strona.keyboard.press('Space'); await czekaj(80);
  }
  return false;
}
const trasa = async (...ruchy) => { for (const r of ruchy) { const [kier, ile] = r.split(' '); await krok(kier, +ile || 1); } return K(); };
const KIERUNKI = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
// naciska strzałkę, aż postać naprawdę się obróci (na wolnym komputerze gra potrafi przegapić bardzo krótkie naciśnięcie)
async function obroc(kier) { for (let i = 0; i < 10; i++) { await strona.keyboard.down(KIERUNKI[kier]); await czekaj(60); await strona.keyboard.up(KIERUNKI[kier]); await czekaj(200); if (await strona.evaluate(() => window.KULFONY2.G.kier) === kier) return; } }
async function uzyj(kier) { await obroc(kier); await strona.keyboard.press('Space'); await czekaj(300); return doKonca(); }
const kd = () => strona.evaluate(() => window.KULFONY2.G.kd);
const flaga = f => strona.evaluate(f => { window.KULFONY2.G.flagi[f] = 1; }, f);
const ulecz = () => strona.evaluate(() => { for (const m of window.KULFONY2.G.druzyna) { for (const s of ['atk', 'obr', 'szyb', 'maxpz']) m[s] = 900; m.pz = 900; for (const r of m.ruchy) r.pp = 30; } });
let s;

console.log('KULFONY 2 – miejsca z nagrodami w przeglądarce');
await strona.goto(URL_GRY);
await strona.waitForFunction(() => window.KULFONY2 && window.KULFONY2.okna, null, { timeout: 30000 });
await klawisz('ArrowDown'); await klawisz('Space', 1, 300); await klawisz('Space'); await strona.waitForSelector('#imie-forma:not([hidden])');
await strona.fill('#imie', 'TYMEK'); await strona.click('#imie-forma button[type=submit]');
await strona.waitForFunction(() => window.KULFONY2.G);
await klikajA();
await strona.evaluate(() => { const k = window.KULFONY2; k.dodajKulfona('wydrowiec', 60); k.G.flagi.starter = 'wydrus'; k.G.flagi.tratwa = 1; k.G.kd = 0; k.G.plecak = {};
  k.G.druzyna[0].ruchy = [{ id: 'strzal', pp: 25 }, { id: 'drapniecie', pp: 35 }]; k.ustawLosowanie(() => 0.5); });   // 0,5: żadnych dzikich z trawy, a każdy atak trafia
await ulecz();

if (robimy('grota')) {
  await teleport('droga', 22, 3); await czekaj(500); s = await trasa('up 2'); await czekaj(600); s = await K();
  ok(s.mapa === 'grota' && s.x === 8 && s.y === 11, 'z DROGI wchodzi się do ŚWIETLISTEJ GROTY (' + s.mapa + ' ' + s.x + ',' + s.y + ')');
  await teleport('grota', 8, 4); await uzyj('up'); s = await K(); ok(s.flagi.zlapany_straznik_grota, 'KRYSZTAŁEK pokonany, zszedł z drogi');
  await trasa('up 2'); await uzyj('up'); ok(await kd() >= 500 && (await K()).plecak.kula === 5, 'ZŁOTA SKRZYNIA: 500 KD i 5 KULFOKUL'); await zrzut('m1-grota');
}
if (robimy('wieza')) {
  await ulecz(); await teleport('wawoz', 12, 3); await czekaj(500); await trasa('up 2'); await czekaj(600); s = await K(); ok(s.mapa === 'wieza1', 'z WĄWOZU wchodzi się do WIEŻY WICHRÓW');
  await teleport('wieza1', 4, 1); await krok('up'); await doKonca(); s = await K(); ok(s.mapa === 'wieza1', 'bez wygranej schody są zamknięte');
  await teleport('wieza1', 7, 4); await krok('up'); await doKonca(); s = await K(); ok(s.flagi.pokonany_wiatrowa, 'WIATROWA IGA pokonana');
  await teleport('wieza1', 4, 1); await krok('up'); await czekaj(700); s = await K(); ok(s.mapa === 'wieza2', 'schody na piętro 2'); await zrzut('m2-pietro2');
  await flaga('pokonany_latawiec'); await teleport('wieza2', 6, 1); await krok('up'); await czekaj(700); s = await K(); ok(s.mapa === 'wieza3', 'schody na dach'); await zrzut('m2-dach');
  await krok('up'); await doKonca(); s = await K(); ok(s.flagi.pokonany_mistrz_wichrow, 'MISTRZ WICHRÓW pokonany');
  const przed = await kd(); await teleport('wieza3', 5, 2); await uzyj('up'); ok(await kd() === przed + 1200, 'ZŁOTA SKRZYNIA na dachu: 1200 KD'); await zrzut('m2-skrzynia');
}
if (robimy('wyspa')) {
  await ulecz(); await teleport('rejs', 16, 1); await czekaj(500); await trasa('up 2'); await czekaj(700); s = await K(); ok(s.mapa === 'wyspa_skarbow', 'z REJSU wpływa się na WYSPĘ SKARBÓW'); await zrzut('m3-pomost');
  await teleport('wyspa_skarbow', 6, 2); await uzyj('left'); s = await K(); ok(s.flagi.kopiec_5_2 && !s.flagi.skarb_wyspa, 'zły kopiec: KRABEK zamiast skarbu');
  const przed = await kd(); await teleport('wyspa_skarbow', 17, 5); await uzyj('right'); s = await K(); ok(s.flagi.skarb_wyspa && await kd() >= przed + 2000, 'dobry kopiec: skarb'); await zrzut('m3-skarb');
}
if (robimy('lustra')) {
  await ulecz(); await teleport('park', 11, 4); await czekaj(500); await trasa('up 2'); await czekaj(600); s = await K(); ok(s.mapa === 'dom_luster', 'z PARKU wchodzi się do DOMU LUSTER');
  s = await trasa('up 2', 'left'); await czekaj(800); s = await K(); ok(s.x === 4 && s.y === 7 && s.mapa === 'dom_luster', 'lustro przenosi do drugiego lustra (' + s.x + ',' + s.y + ')'); await zrzut('m4-lustro');
  s = await trasa('left', 'right'); await czekaj(800); s = await K(); ok(s.x === 6 && s.y === 9, 'to samo lustro działa z powrotem');
  await teleport('dom_luster', 13, 3); await krok('right'); await czekaj(800); s = await K(); ok(s.x === 6 && s.y === 7, 'lustro z prawego górnego pokoju prowadzi do SOBOWTÓRA');
  await trasa('right 2'); await uzyj('up'); s = await K(); ok(s.flagi.pokonany_sobowtor, 'SOBOWTÓR pokonany'); await zrzut('m4-sobowtor');
  const przed = await kd(); await trasa('left', 'up 2'); await uzyj('right'); s = await K(); ok(await kd() === przed + 2500 && s.plecak.superkula >= 5, 'ZŁOTA SKRZYNIA: 2500 KD i 5 SUPERKUL');
}
if (robimy('ognista')) {
  await ulecz(); await teleport('pustkowia', 16, 10); await czekaj(500); await trasa('up 2'); await czekaj(600); s = await K(); ok(s.mapa === 'ognista1', 'z PUSTKOWI wchodzi się do OGNISTEJ JASKINI');
  await teleport('ognista1', 6, 2); await trasa('up 2'); await czekaj(700); s = await K(); ok(s.mapa === 'ognista2', 'schody prowadzą do SERCA JASKINI'); await zrzut('m5-serce');
  await teleport('ognista2', 6, 3); await uzyj('up'); s = await K(); ok(s.flagi.zlapany_straznik_ognista, 'WULKANOŻUK pokonany');
  const przed = await kd(); await krok('up'); await uzyj('up'); ok(await kd() === przed + 3000, 'ZŁOTA SKRZYNIA: 3000 KD'); await zrzut('m5-skrzynia');
}
if (robimy('krysztalowa')) {
  await ulecz(); await teleport('orle_szczyty', 15, 20); await czekaj(500); await trasa('up 2'); await czekaj(600); s = await K(); ok(s.mapa === 'krysztalowa', 'ze SZCZYTÓW wchodzi się do KRYSZTAŁOWEJ GROTY');
  // rozwiązanie zagadki lodowej liczymy z mapy (przeszukiwanie wszerz), a potem naprawdę jedziemy
  await teleport('krysztalowa', 7, 10); await czekaj(500);
  const droga = await strona.evaluate(() => {
    const m = window.KULFONY2.MAPY.krysztalowa, k = (x, y) => (m.kafle[y] || [])[x] || '#', w = (x, y) => '_,i'.includes(k(x, y)) && !(x === 7 && y === 2), D = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
    const q = [[7, 10, []]], od = new Set(['7,10']);
    while (q.length) { const [x0, y0, d] = q.shift(); if (x0 === 7 && y0 === 3) return d; for (const [n, [a, b]] of Object.entries(D)) { let x = x0, y = y0; if (!w(x + a, y + b)) continue; do { x += a; y += b; } while (k(x, y) === 'i' && w(x + a, y + b)); if (!od.has(x + ',' + y)) { od.add(x + ',' + y); q.push([x, y, [...d, n]]); } } }
  });
  for (const d of droga) { await krok(d); await czekaj(150); for (let i = 0; i < 40 && (await K()).idzie; i++) await czekaj(50); }
  s = await K(); ok(s.x === 7 && s.y === 3, 'zagadka lodowa do przejechania: ' + droga.join(' ') + ' → ' + s.x + ',' + s.y); await zrzut('m6-lod');
  await uzyj('up'); const przed = await kd(); await krok('up'); await uzyj('up'); s = await K(); ok(await kd() === przed + 4000 && s.plecak.zlotakula === 1, 'ZŁOTA SKRZYNIA: 4000 KD i ZŁOTA KULA'); await zrzut('m6-skrzynia');
}
ok(bledyStrony.length === 0, 'brak błędów w konsoli' + (bledyStrony.length ? ': ' + bledyStrony.slice(0, 3).join(' | ') : ''));
await przegladarka.close(); serwer.close();
console.log(bledy ? 'BŁĘDY: ' + bledy : 'WSZYSTKO OK'); process.exit(bledy ? 1 : 0);
