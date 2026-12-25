// =====================================================================
// TEST MYSZKI – w przeglądarce (Playwright), prawdziwymi zdarzeniami myszy:
//  • trzymany przycisk = postać idzie za kursorem, puszczony = staje,
//  • przeszkody: obchodzi bokiem, a na wprost postaci odwraca się do niej,
//  • wejście do domu, rozmowa w trakcie trzymania, kursor poza oknem gry,
//  • samo przesuwanie myszki, prawy przycisk i dotyk palcem nie ruszają gracza.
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
const S = await (await przegladarka.newContext({ viewport: { width: 960, height: 640 } })).newPage();
const bledyStrony = []; S.on('pageerror', e => bledyStrony.push(e.message));
const czekaj = ms => S.waitForTimeout(ms);
const K = () => S.evaluate(() => { const k = window.KULFONY2; return k && k.G ? { mapa: k.G.mapa, x: k.G.x, y: k.G.y, kier: k.G.kier, zajety: k.zajety, okna: k.okna, idzie: k.idzie } : null; });
const stoi = async () => { for (let i = 0; i < 100; i++) { const s = await K(); if (!s.idzie && !s.zajety && !s.okna) return s; await czekaj(50); } return K(); };
const czekajNa = async (warunek, ms = 15000) => { for (const t = Date.now(); Date.now() - t < ms;) { const s = await K(); if (warunek(s)) return s; await czekaj(40); } return null; };
const ustaw = async (mapa, x, y) => { await S.mouse.up(); await S.evaluate(([m, x, y]) => window.KULFONY2.teleport(m, x, y), [mapa, x, y]); await czekaj(600); };
// piksel na stronie, pod którym leży miejsce oddalone o (dx, dy) pól od gracza
const piksel = (dx, dy) => S.evaluate(([dx, dy]) => {
  const r = document.getElementById('ekran').getBoundingClientRect(), s = window.KULFONY2.scena3d; let x = 0, y = 0;
  for (let i = 0; i < 60; i++) { const p = s.podKursorem(x, y); x += (dx - p.dx) * 0.04; y -= (dy - p.dy) * 0.04; }
  return [r.left + (x + 1) / 2 * r.width, r.top + (1 - y) / 2 * r.height];
}, [dx, dy]);
const najedz = async (dx, dy) => S.mouse.move(...await piksel(dx, dy));
const opis = s => s ? `${s.mapa} ${s.x},${s.y} ${s.kier}` : 'brak';

console.log('KULFONY 2 – test sterowania myszką');
await S.goto(URL_GRY + '?siec=lokalna&konto=franek');
await S.waitForFunction(() => window.KULFONY2 && window.KULFONY2.okna, null, { timeout: 30000 });
for (let i = 0; i < 80; i++) { const s = await K(); if (s && !s.zajety && !s.okna) break; await S.keyboard.press('Space'); await czekaj(250); }

// ---- 1. trzymanie, zmiana kierunku, puszczenie ----
await ustaw('kulfonowo', 6, 7);
await najedz(4, 0); await czekaj(400);
let s = await stoi(); ok(s.x === 6 && s.y === 7, 'sam ruch myszki bez przycisku nic nie robi (' + opis(s) + ')');
await S.mouse.down(); s = await czekajNa(s => s.x >= 9);
ok(s && s.y === 7, 'trzymam przycisk na prawo od postaci → idzie w prawo bez przerwy (' + opis(s) + ')');
await najedz(0, 4); s = await czekajNa(s => s.y >= 9);
ok(!!s && s.kier === 'down', 'przesuwam kursor w dół → skręca w dół (' + opis(s) + ')');
await S.mouse.up(); s = await stoi(); await czekaj(500); const p = await K();
ok(p.x === s.x && p.y === s.y, 'puszczam przycisk → staje (' + opis(p) + ')');

// ---- 2. kursor na postaci ----
await ustaw('kulfonowo', 9, 7); await najedz(0, 0); await S.mouse.down(); await czekaj(500); s = await K();
ok(s.x === 9 && s.y === 7, 'przycisk na samej postaci → stoi (' + opis(s) + ')');

// ---- 3. przeszkody: dom na drodze do góry i w lewo; TATA na wprost ----
await ustaw('kulfonowo', 7, 6); await najedz(-3, -5); await S.mouse.down(); s = await czekajNa(s => s.y <= 2);
ok(!!s, 'kursor w lewo do góry → idzie wzdłuż domu (' + opis(s || await K()) + ')');
await ustaw('kulfonowo', 5, 7); await najedz(-4, 0.2); await S.mouse.down(); await czekajNa(s => s.x === 3); await czekaj(700); s = await K();
ok(s.x === 3 && s.y === 7 && s.kier === 'left', 'na wprost taty → podchodzi i staje twarzą do niego (' + opis(s) + ')');
await S.keyboard.press('Space'); await czekaj(300);
ok((await K()).okna, 'spacja z trzymaną myszką → rozmowa');
await najedz(4, 0); await czekaj(600); s = await K();
ok(s.x === 3 && s.y === 7, 'w czasie rozmowy postać stoi (' + opis(s) + ')');
await S.mouse.up();
for (let i = 0; i < 40 && (await K()).zajety; i++) { await S.mouse.click(...await S.evaluate(() => { const r = document.getElementById('ekran').getBoundingClientRect(); return [r.left + r.width / 2, r.bottom - 60]; })); await czekaj(250); }
s = await K(); if (s.zajety) for (let i = 0; i < 40 && (await K()).zajety; i++) { await S.keyboard.press('Space'); await czekaj(200); }
await czekaj(400); s = await K();
ok(!s.zajety && s.x === 3 && s.y === 7, 'klikanie w dymek kończy rozmowę i nie rusza postaci (' + opis(s) + ')');

// ---- 4. drzwi domu i kursor poza oknem gry ----
await ustaw('kulfonowo', 3, 7); await najedz(0, -4); await S.mouse.down(); s = await czekajNa(s => s.mapa === 'dom_gracza');
ok(!!s, 'kursor nad drzwiami → wchodzi do domu (' + opis(s || await K()) + ')');
await ustaw('kulfonowo', 6, 7); await najedz(4, 0); await S.mouse.down(); await S.mouse.move(958, 330); s = await czekajNa(s => s.x >= 9);
ok(!!s, 'kursor wyjechał na brzeg strony → dalej idzie (' + opis(s || await K()) + ')');
await S.mouse.up(); await stoi(); s = await K(); await najedz(-4, 0); await czekaj(500); const po = await K();
ok(po.x === s.x, 'przycisk puszczony poza ekranem gry → stoi (' + opis(po) + ')');

// ---- 5. prawy przycisk i palec nie sterują; klawiatura ma pierwszeństwo ----
await ustaw('kulfonowo', 9, 7); await najedz(4, 0); await S.mouse.down({ button: 'right' }); await czekaj(500); await S.mouse.up({ button: 'right' }); s = await K();
ok(s.x === 9, 'prawy przycisk nic nie robi (' + opis(s) + ')');
await S.evaluate(() => { const e = document.getElementById('ekran'), r = e.getBoundingClientRect(); e.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', button: 0, buttons: 1, pointerId: 9, clientX: r.right - 50, clientY: r.top + 300, bubbles: true })); });
await czekaj(500); s = await K(); ok(s.x === 9, 'dotyk palcem nic nie robi – od tego jest krzyżak (' + opis(s) + ')');
await najedz(4, 0); await S.mouse.down(); await S.keyboard.down('ArrowLeft'); s = await czekajNa(s => s.x <= 6);
ok(!!s, 'strzałka w lewo wygrywa z myszką w prawo (' + opis(s || await K()) + ')');
await S.keyboard.up('ArrowLeft'); await S.mouse.up();

// ---- 6. kliknięcie osoby albo skrzyni obok = SPACJA ----
const klik = async (dx, dy) => S.mouse.click(...await piksel(dx, dy));   // szybkie: wciśnij i od razu puść
const koniecRozmowy = async () => { for (let i = 0; i < 60 && (await K()).zajety; i++) { await S.keyboard.press('Space'); await czekaj(150); } await czekaj(300); return K(); };
await ustaw('kulfonowo', 3, 7); await klik(-1, 0); s = await czekajNa(s => s.okna, 5000);
ok(!!s && s.kier === 'left', 'klik w tatę obok → odwraca się i rozmawia (' + opis(s || await K()) + ')');
s = await koniecRozmowy(); ok(s.x === 3 && s.y === 7 && !s.zajety, 'po rozmowie postać stoi, rozmowa nie zaczyna się od nowa (' + opis(s) + ')');
await najedz(-1, 0); await S.mouse.down(); await czekajNa(s => s.okna, 5000); await koniecRozmowy(); await najedz(4, 0); await czekaj(600); s = await K(); await S.mouse.up();
ok(s.x === 3 && !s.zajety, 'przycisk trzymany przez całą rozmowę → postać nie rusza sama (' + opis(s) + ')');
await ustaw('kulfocentrum', 5, 3); await klik(0, -2); s = await czekajNa(s => s.okna, 5000);
ok(!!s && s.kier === 'up', 'klik w pielęgniarkę za ladą → rozmowa (' + opis(s || await K()) + ')');
await koniecRozmowy();
await ustaw('droga', 34, 3); const kd = () => S.evaluate(() => JSON.stringify([window.KULFONY2.G.plecak, window.KULFONY2.G.kd, window.KULFONY2.G.flagi])); const przed = await kd();
await klik(0, -1); s = await czekajNa(s => s.okna, 5000); await koniecRozmowy();
ok(!!s && await kd() !== przed, 'klik w skrzynię obok → otwiera ją');
await ustaw('kulfonowo', 5, 7); await klik(-3, 0); await czekaj(500); s = await K();
ok(!s.okna && !s.zajety && s.y === 7, 'klik w tatę z daleka → bez rozmowy (' + opis(s) + ')');

ok(bledyStrony.length === 0, 'brak błędów JavaScript' + (bledyStrony.length ? ': ' + bledyStrony.slice(0, 3).join(' | ') : ''));
await przegladarka.close(); serwer.close();
console.log(bledy ? `\nTEST MYSZKI: ${bledy} BŁĘDÓW` : '\nTEST MYSZKI: OK');
process.exit(bledy ? 1 : 0);
