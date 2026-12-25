// =====================================================================
// TEST POGODY I PÓR DNIA: każda pogoda rysuje się bez błędów shaderów, zmiana map nie zostawia śmieci w pamięci
// karty graficznej, a wyłącznik w OPCJACH działa i jest pamiętany.
// Uruchom:  node tests/e2e-pogoda.mjs   (zrzuty: tests/zrzuty/)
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


const KLUCZ = 'kulfony2_zapis_v1:FRANEK';
const stary = { wersja: 1, imie: 'FRANEK', mapa: 'kulfonowo', x: 9, y: 9, druzyna: [{ id: 'zarus', lvl: 12 }], flagi: { starter: 'zarus' }, czasGry: 3600, zapisano: 1 };   // zapis sprzed 2.18 (bez pola „zmiany”)
const s = await kontekst.newPage();
await s.addInitScript(() => {   // licznik żywych buforów karty graficznej
  window.__bufory = 0; const P = window.WebGL2RenderingContext.prototype, c = P.createBuffer, d = P.deleteBuffer;
  P.createBuffer = function () { window.__bufory++; return c.apply(this, arguments); };
  P.deleteBuffer = function (b) { if (b) window.__bufory--; return d.apply(this, arguments); };
});
s.on('console', m => { if (m.type() === 'error' && /shader|webgl|three/i.test(m.text())) bledyStrony.push(m.text().slice(0, 300)); });
s.on('pageerror', e => bledyStrony.push(e.message));
const czekaj = ms => s.waitForTimeout(ms);
const okno = () => s.evaluate(() => { const e = document.querySelector('.nowosci'); return e ? { wersje: [...e.querySelectorAll('h2')].map(x => x.textContent), punkty: e.querySelectorAll('.nowosc').length } : null; });
const stan = () => s.evaluate(() => { const k = window.KULFONY2; return { gra: k.tryb === 'gra', zmiany: k.G && k.G.zmiany, zajety: k.zajety, okna: k.okna, wersja: k.wersja }; });
const wybrane = () => s.evaluate(() => (document.querySelector('.menu-poz.wybrana') || {}).textContent || '');
async function opcja(tekst) {
  await s.waitForSelector('.menu-poz.wybrana', { timeout: 30000 });
  for (let i = 0; i < 25 && !(await wybrane()).includes(tekst); i++) { await s.keyboard.press('ArrowDown'); await czekaj(120); }
  await s.keyboard.press('Space'); await czekaj(400);
}
async function wejdz(adres, ...opcje) {
  await s.goto(URL_GRY + adres);
  await s.waitForFunction(() => window.KULFONY2 && window.KULFONY2.okna, null, { timeout: 30000 });
  for (const o of opcje) await opcja(o);
  for (let i = 0; i < 80 && !(await stan()).gra; i++) { if (await s.evaluate(() => !!document.querySelector('.dymek-dalej'))) await s.keyboard.press('Space'); await czekaj(250); }
  await czekaj(600);
}

console.log('KULFONY 2 – test POGODY');
await s.goto(URL_GRY); await s.evaluate(([k, d]) => { localStorage.setItem('kulfony2_jakosc', 'niska'); localStorage.setItem(k, JSON.stringify(d)); }, [KLUCZ, { ...stary, zmiany: '99.0.0' }]);
await wejdz('?shadery=1', 'GRA BEZ INTERNETU', 'FRANEK');   // z włączonym sprawdzaniem shaderów
if (await okno()) { await czekaj(1200); await s.keyboard.press('Space'); await czekaj(400); }

// 1. każda pogoda w dzień i w nocy, przy niskiej i wysokiej jakości
const { OPISY } = await import('../src/logika/pogoda.js');
for (const jakosc of ['niska', 'wysoka']) {
  const w = await s.evaluate(([rodzaje, jakosc]) => {
    const S = window.KULFONY2.scena3d; S.ustawJakosc(jakosc, true);
    return rodzaje.map(r => { S.pogoda.wymus({ rodzaj: r, godzina: r === 'burza' ? 22 : 12, tecza: r === 'slonce' ? 1 : 0 }); for (let i = 0; i < 3; i++) S.klatka(1.5); return [r, S.pogoda.stan().rodzaj, S.info().wywolania]; });
  }, [Object.keys(OPISY), jakosc]);
  ok(w.every(([a, b, n]) => a === b && n > 0 && n <= 80), jakosc + ': rysuje się każda pogoda (' + w.map(x => x[0] + ' ' + x[2]).join(', ') + ' wywołań)');
}
await s.evaluate(() => { const S = window.KULFONY2.scena3d; S.pogoda.wymus({ rodzaj: 'deszcz', godzina: 12, tecza: 0 }); for (let i = 0; i < 4; i++) S.klatka(1); }); await s.screenshot({ path: path.join(ZRZUTY, 'pogoda-1-deszcz.png') });
ok(await s.evaluate(() => window.KULFONY2.scena3d.pogoda.stan().deszcz > 0.5), 'w deszczu naprawdę pada');

// 2. zmiana map nie zostawia buforów
const okrazenie = () => s.evaluate(() => { const S = window.KULFONY2.scena3d, M = window.KULFONY2.MAPY; S.ustawJakosc('niska', true); for (const id of ['droga', 'dom_gracza', 'nadmorski', 'mroznica', 'wulkanowo', 'kulfonowo']) { S.ustawMape(id, M[id].npc, {}); S.klatka(0.05); } return window.__bufory; });
const b1 = await okrazenie(), b2 = await okrazenie(); ok(b1 > 0 && b1 === b2, 'zmiana map nie zostawia śmieci w pamięci (' + b1 + ' → ' + b2 + ')');
await s.evaluate(() => window.KULFONY2.scena3d.pogoda.wymus(null));

// 3. wyłącznik w OPCJACH
await wejdz('', 'GRA BEZ INTERNETU', 'FRANEK');
await s.keyboard.press('Enter'); await opcja('OPCJE'); await opcja('POGODA I PORY DNIA: WŁ.');
ok(await s.evaluate(() => localStorage.getItem('kulfony2_pogoda')) === '0', 'OPCJE → POGODA wyłącza pogodę'); await czekaj(1500);
await s.screenshot({ path: path.join(ZRZUTY, 'pogoda-2-opcje.png') });
let st = await s.evaluate(() => window.KULFONY2.scena3d.pogoda.stan()); ok(st.rodzaj === 'slonce' && st.godzina > 8 && st.godzina < 17, 'po wyłączeniu jest słoneczny dzień: ' + st.rodzaj + ', godzina ' + st.godzina);
await wejdz('', 'GRA BEZ INTERNETU', 'FRANEK'); st = await s.evaluate(() => window.KULFONY2.scena3d.pogoda.stan()); ok(st.rodzaj === 'slonce', 'wybór jest pamiętany po ponownym uruchomieniu gry');
await s.keyboard.press('Enter'); await opcja('OPCJE'); await opcja('POGODA I PORY DNIA: WYŁ.'); ok(await s.evaluate(() => localStorage.getItem('kulfony2_pogoda')) === '1', 'można ją znowu włączyć');

ok(!bledyStrony.length, 'brak błędów na stronie' + (bledyStrony.length ? ': ' + bledyStrony.join(' | ') : ''));
await przegladarka.close(); serwer.close();
console.log(bledy ? '\n✗ BŁĘDY: ' + bledy : '\nPOGODA OK');
process.exit(bledy ? 1 : 0);
