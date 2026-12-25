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
// TEST WULKANOWA W PRZEGLĄDARCE – rozdział 6: wycieczka (zrzuty, FPS), wyjście z Hrubieszawy,
// lider Kowal Bogdan, strażnik Kaldery, trzy pochodnie i przebudzenie DRAKOKULFONA.
// Uruchom:  node tests/e2e-wulkanowo.mjs
// =====================================================================
console.log('KULFONY 2 – Wulkanowo w przeglądarce');
await strona.goto(URL_GRY);
await strona.waitForFunction(() => window.KULFONY2 && window.KULFONY2.okna, null, { timeout: 30000 });
await klawisz('ArrowDown'); await klawisz('Space', 1, 300); await klawisz('Space'); await strona.waitForSelector('#imie-forma:not([hidden])');
await strona.fill('#imie', 'WULKAN'); await strona.click('#imie-forma button[type=submit]');
await strona.waitForFunction(() => window.KULFONY2.G);
await strona.evaluate(() => window.KULFONY2.ustawLosowanie(() => 0.99));
await klikajA();
await strona.evaluate(() => { const k = window.KULFONY2; k.dodajKulfona('wydrokrol', 80);
  Object.assign(k.G.flagi, { tratwa: 1, jacek_pokonany: 1, odznaka_klosa: 1, odznaka_kamienia: 1, odznaka_fali: 1, odznaka_wiatru: 1, odznaka_metropolii: 1, lodz: 1, kilof: 1 }); });
async function zagadaj(m, x, y, kier) { await teleport(m, x, y); await czekaj(400); await krok(kier, 1); await klawisz('Space'); await czekaj(300); await klikajA(); return K(); }

// --- ulica na północ zamknięta, dopóki działa laboratorium ---
await teleport('srodmiescie', 8, 1); await czekaj(400); await krok('up', 1); await klikajA(); let s = await K();
ok(s.mapa === 'srodmiescie', 'policja zamyka drogę na Dymne Pustkowia przed rozdziałem 5');
await strona.evaluate(() => { window.KULFONY2.G.flagi.lab_zamkniety = 1; });
await krok('up', 1); await czekaj(1500); s = await K(); ok(s.mapa === 'pustkowia', 'po zamknięciu laboratorium droga na północ otwarta');

// --- wycieczka po mapach ---
const wyniki = {};
for (const [m, x, y, n] of [['pustkowia', 9, 14, 'w01-pustkowia'], ['wulkanowo', 11, 7, 'w02-wulkanowo'], ['kuznia', 6, 6, 'w03-kuznia'], ['kaldera', 11, 10, 'w04-kaldera']]) {
  await teleport(m, x, y); await czekaj(2500);
  wyniki[m] = await strona.evaluate(() => window.KULFONY2.info());
  await zrzut(n);
}
for (const [m, i] of Object.entries(wyniki)) console.log(`  · ${m}: ${i.fps} FPS, ${i.wywolania} wywołań, ${i.trojkaty} trójkątów`);
ok(Object.values(wyniki).every(i => i.trojkaty < 450000), 'każda mapa poniżej 450 tys. trójkątów (razem z cieniami)');

// --- Kaldera zamknięta bez odznaki, potem Kowal Bogdan ---
await teleport('wulkanowo', 11, 1); await czekaj(400); await krok('up', 1); await klikajA(); s = await K();
ok(s.mapa === 'wulkanowo', 'strażnik nie wpuszcza do Kaldery bez ODZNAKI OGNIA');
await strona.evaluate(() => window.KULFONY2.ustawLosowanie(() => 0.5));
s = await zagadaj('kuznia', 6, 3, 'up'); ok(s.flagi.odznaka_ognia, 'Kowal Bogdan pokonany – ODZNAKA OGNIA');
await strona.evaluate(() => window.KULFONY2.ustawLosowanie(() => 0.99));

// --- pochodnie: wodny Kulfon nie zapali, ognisty tak ---
s = await zagadaj('kaldera', 3, 9, 'up'); ok(!s.flagi.pochodnia_3_8, 'WYDROKRÓL nie zapali pochodni');
await strona.evaluate(() => window.KULFONY2.dodajKulfona('zarzyk', 34));
s = await zagadaj('kaldera', 3, 9, 'up'); ok(s.flagi.pochodnia_3_8, 'ŻARZYK zapala pierwszą pochodnię');
await czekaj(500); await zrzut('w05-pochodnia');
s = await zagadaj('kaldera', 19, 9, 'up');
s = await zagadaj('kaldera', 6, 18, 'up');
ok(s.flagi.smok_obudzony, 'trzy pochodnie płoną – DRAKOKULFON się budzi (koniec rozdziału 6)');
await teleport('kaldera', 10, 5); await czekaj(1500); await zrzut('w06-drakokulfon');

const zapisaneBledy = await strona.evaluate(() => localStorage.getItem('kulfony2_bledy'));
ok(!zapisaneBledy, 'gra nie zapisała żadnego błędu' + (zapisaneBledy ? ': ' + zapisaneBledy.slice(0, 300) : ''));
ok(bledyStrony.length === 0, 'brak błędów JavaScript na stronie' + (bledyStrony.length ? ': ' + bledyStrony.slice(0, 3).join(' | ') : ''));
await przegladarka.close(); serwer.close();
console.log(bledy ? `\nTEST WULKANOWA: ${bledy} BŁĘDÓW` : '\nTEST WULKANOWA: OK');
process.exit(bledy ? 1 : 0);
