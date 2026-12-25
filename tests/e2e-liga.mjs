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
// TEST LIGI W PRZEGLĄDARCE – rozdział 9: Droga Zwycięzców, Pałac Ligi, 4 mistrzów i Czempion Jacek
// (przechodzimy przez drzwi komnat jak gracz), prezenty po finale. Zrzuty i FPS.
// Uruchom:  node tests/e2e-liga.mjs
// =====================================================================
console.log('KULFONY 2 – Liga w przeglądarce');
await strona.goto(URL_GRY);
await strona.waitForFunction(() => window.KULFONY2 && window.KULFONY2.okna, null, { timeout: 30000 });
await klawisz('ArrowDown'); await klawisz('Space', 1, 300); await klawisz('Space'); await strona.waitForSelector('#imie-forma:not([hidden])');
await strona.fill('#imie', 'CZEMPION'); await strona.click('#imie-forma button[type=submit]');
await strona.waitForFunction(() => window.KULFONY2.G);
await strona.evaluate(() => window.KULFONY2.ustawLosowanie(() => 0.99));
await klikajA();
await strona.evaluate(() => { const k = window.KULFONY2; k.dodajKulfona('zarogrom', 95); k.dodajKulfona('wydrokrol', 95); k.dodajKulfona('mchodab', 95);
  for (const o of ['odznaka_klosa', 'odznaka_kamienia', 'odznaka_fali', 'odznaka_wiatru', 'odznaka_metropolii', 'odznaka_ognia', 'odznaka_lodu', 'odznaka_szczytu',
    'tratwa', 'jacek_pokonany', 'lab_zamkniety', 'smok_obudzony', 'mamut_obudzony', 'lodz', 'kilof', 'pokonany_bartus_liga', 'pokonany_as_liga', 'pokonany_asa_liga']) k.G.flagi[o] = 1; });

// --- Droga Zwycięzców dopiero po dr. Klonowskim ---
await teleport('gniazdowo', 22, 8); await czekaj(400); await krok('right', 1); await klikajA(); let s = await K();
ok(s.mapa === 'gniazdowo', 'Droga Zwycięzców zamknięta przed finałem z NOWOKULF');
await strona.evaluate(() => { window.KULFONY2.G.flagi.pokonany_klonowski = 1; });
await krok('right', 1); await czekaj(1500); s = await K(); ok(s.mapa === 'droga_zwyciezcow', 'po pokonaniu doktora Droga Zwycięzców otwarta');

const wyniki = {};
async function pomiar(m, x, y, n) { await teleport(m, x, y); await czekaj(2500); wyniki[m] = await strona.evaluate(() => window.KULFONY2.info()); await zrzut(n); }
await pomiar('droga_zwyciezcow', 10, 8, 'l01-droga-zwyciezcow');
await teleport('droga_zwyciezcow', 9, 5); await czekaj(400); await krok('up', 1); await czekaj(1500); s = await K();
ok(s.mapa === 'liga_hol', 'drzwi Pałacu Ligi prowadzą do holu');
await zrzut('l02-hol');

// --- komnaty: mistrz → drzwi w górę → następna komnata ---
await strona.evaluate(() => window.KULFONY2.ustawLosowanie(() => 0.5));
await teleport('liga_hol', 5, 1); await czekaj(400); await krok('up', 2); await czekaj(1500); s = await K();
ok(s.mapa === 'liga_1', 'z holu do pierwszej komnaty');
// test zawsze wybiera pierwszy ruch (spacja), więc przed walką: pełne PŻ i PP, a na przód Kulfon z dobrym typem
const naPrzod = id => strona.evaluate(id => { const G = window.KULFONY2.G; G.druzyna.sort((a, b) => (b.id === id) - (a.id === id)); for (const m of G.druzyna) { m.pz = m.maxpz; for (const r of m.ruchy) r.pp = 99; } }, id);
const PRZOD = { liga_1: 'zarogrom', liga_2: 'wydrokrol', liga_3: 'zarogrom', liga_4: 'zarogrom', liga_mistrz: 'wydrokrol' };
for (const [mapa, flaga, nast, n] of [['liga_1', 'liga_1', 'liga_2', 'l03-komnata-mroku'], ['liga_2', 'liga_2', 'liga_3', 'l04-komnata-kamienia'], ['liga_3', 'liga_3', 'liga_4', 'l05-komnata-wrozek'], ['liga_4', 'liga_4', 'liga_mistrz', 'l06-komnata-wiatru']]) {
  await naPrzod(PRZOD[mapa]);
  await teleport(mapa, 6, 1); await czekaj(1200); wyniki[mapa] = await strona.evaluate(() => window.KULFONY2.info()); await zrzut(n);
  await teleport(mapa, 6, 0); await czekaj(300); await krok('up', 1); await klikajA(); s = await K(); ok(s.mapa === mapa, mapa + ': drzwi zamknięte przed walką');
  await teleport(mapa, 6, 1); await czekaj(300); await krok('right', 1); await klawisz('Space'); await czekaj(300); await klikajA(); s = await K();
  ok(s.flagi[flaga], mapa + ': mistrz pokonany');
  await krok('up', 2); await czekaj(1500); s = await K(); ok(s.mapa === nast, mapa + ' → ' + nast);
}
await teleport('liga_mistrz', 6, 1); await czekaj(1200); wyniki.liga_mistrz = await strona.evaluate(() => window.KULFONY2.info()); await zrzut('l07-komnata-czempiona');
await naPrzod(PRZOD.liga_mistrz); await teleport('liga_mistrz', 6, 1); await czekaj(300); await krok('right', 1); await klawisz('Space'); await czekaj(300);
// walka z 5 Kulfonami Czempiona i długi finał. Plansza SALI SŁAWY sprawdzana po KAŻDYM naciśnięciu:
// przy sprawdzaniu co 15 naciśnięć test ją przeskakiwał, a spacja zaczynała rozmowę (i rewanż) z Czempionem od nowa.
const salaSlawy = () => strona.evaluate(() => document.body.innerText.includes('CZEMPION ZARZECZA'));
let sala = false;
for (let i = 0; i < 250 && !sala; i++) {
  // test sprawdza przebieg finału, nie balans (balans: tests/logika.test.mjs) – leczymy drużynę między seriami
  await strona.evaluate(() => { for (const m of window.KULFONY2.G.druzyna) { m.pz = m.maxpz; for (const r of m.ruchy) r.pp = 99; } });
  for (let j = 0; j < 15; j++) { if ((sala = await salaSlawy())) break; await strona.keyboard.press('Space'); await czekaj(90); }
}
ok(sala, 'plansza CZEMPION ZARZECZA się pokazuje'); await czekaj(500); await zrzut('l08-sala-slawy');
await klikajA(); s = await K();
ok(s.flagi.czempion, 'Czempion Jacek pokonany – SALA SŁAWY');
const ma = await strona.evaluate(() => [...window.KULFONY2.G.druzyna, ...window.KULFONY2.G.skrzynka].map(m => m.id));
ok(ma.includes('puszek') && ma.includes('czikulinda'), 'prezenty po finale: PUSZEK i CZIKULINDA');
for (const [m, i] of Object.entries(wyniki)) console.log(`  · ${m}: ${i.fps} FPS, ${i.wywolania} wywołań, ${i.trojkaty} trójkątów`);
ok(Object.values(wyniki).every(i => i.trojkaty < 450000), 'każda mapa poniżej 450 tys. trójkątów (razem z cieniami)');

const zapisaneBledy = await strona.evaluate(() => localStorage.getItem('kulfony2_bledy'));
ok(!zapisaneBledy, 'gra nie zapisała żadnego błędu' + (zapisaneBledy ? ': ' + zapisaneBledy.slice(0, 300) : ''));
ok(bledyStrony.length === 0, 'brak błędów JavaScript na stronie' + (bledyStrony.length ? ': ' + bledyStrony.slice(0, 3).join(' | ') : ''));
await przegladarka.close(); serwer.close();
console.log(bledy ? `\nTEST LIGI: ${bledy} BŁĘDÓW` : '\nTEST LIGI: OK');
process.exit(bledy ? 1 : 0);
