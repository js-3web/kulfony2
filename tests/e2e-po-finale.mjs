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

// TEST GRY PO FINALE W PRZEGLĄDARCE – nowy most w Radzyniowie, klony starterów w zamkniętym laboratorium
// (łapanie ZŁOTĄ KULĄ), rewanż z liderką Haliną i nagroda profesora za pełny KULFODEKS.
// Uruchom:  node tests/e2e-po-finale.mjs
// =====================================================================
console.log('KULFONY 2 – gra po finale w przeglądarce');
await strona.goto(URL_GRY);
await strona.waitForFunction(() => window.KULFONY2 && window.KULFONY2.okna, null, { timeout: 30000 });
await klawisz('ArrowDown'); await klawisz('Space', 1, 300); await klawisz('Space'); await strona.waitForSelector('#imie-forma:not([hidden])');
await strona.fill('#imie', 'FRANEK'); await strona.click('#imie-forma button[type=submit]');
await strona.waitForFunction(() => window.KULFONY2.G);
await klikajA();
await strona.evaluate(() => { const k = window.KULFONY2; k.dodajKulfona('zarogrom', 95);
  for (const o of ['starter', 'odznaka_klosa', 'odznaka_kamienia', 'odznaka_fali', 'odznaka_wiatru', 'odznaka_metropolii', 'odznaka_ognia', 'odznaka_lodu', 'odznaka_szczytu',
    'tratwa', 'jacek_pokonany', 'kod_lab', 'lab_drzwi', 'lab_zamkniety', 'pokonany_klonowski', 'czempion', 'most_otwarty']) k.G.flagi[o] = 1;
  k.G.flagi.starter = 'zarus'; k.G.zlapane.zarus = 1; });

// --- nowy most ---
await teleport('radzyniowo', 21, 8); await czekaj(2500); await zrzut('p01-most-imienia');
await krok('up', 1); await klawisz('Space'); await czekaj(300);
let tekst = await strona.evaluate(() => document.body.innerText);
ok(/MOST IMIENIA FRANEK/.test(tekst), 'tabliczka: MOST IMIENIA FRANEK');
await klikajA();
await krok('right', 1); await krok('right', 1); await czekaj(1500); let s = await K();
ok(s.mapa === 'trzcinowy', 'przez nowy most do Zarzecza');

// --- klony w laboratorium: łapiemy ŻARUSIA ZŁOTĄ KULĄ ---
await teleport('lab2', 6, 5); await czekaj(2500); await zrzut('p02-klony-w-kapsulach');
await strona.evaluate(() => { window.KULFONY2.G.plecak = { zlotakula: 1 }; window.KULFONY2.ustawLosowanie(() => 0.5); });
await teleport('lab2', 2, 3); await czekaj(400); await krok('up', 1); await klawisz('Space');
let menu = false;
for (let i = 0; i < 80 && !menu; i++) { menu = await strona.evaluate(() => /Co zrobi/.test(document.body.innerText)); if (!menu) { await strona.keyboard.press('Space'); await czekaj(150); } }
ok(menu, 'walka z klonem ŻARUSIEM');
await zrzut('p03-walka-z-klonem');
await czekaj(600); await klawisz('ArrowRight', 1, 400); await klawisz('Space', 1, 800); await klawisz('Space', 1, 600);   // PLECAK → ZŁOTA KULA
await klikajA(); s = await K();
ok(s.flagi.zlapany_kapsula_zarus && /^zar(us|owiec):40$/.test(s.druzyna[1]), 'ZŁOTA KULA łapie klona – ŻARUŚ (lv 40, od razu ewoluuje) w drużynie');

// --- rewanż z Haliną (wynik dowolny – sprawdzamy, że walka rusza i blokuje się do jutra) ---
await strona.evaluate(() => { const G = window.KULFONY2.G; for (const m of G.druzyna) { m.pz = m.maxpz; for (const r of m.ruchy) r.pp = 99; } G.druzyna.sort((a, b) => (b.id === 'zarogrom') - (a.id === 'zarogrom')); });
await teleport('zagroda', 5, 2); await czekaj(1200); await krok('up', 1); await klawisz('Space');
ok(await czekajNaTekst(/Rewanż\?/), 'Halina proponuje rewanż');
// menu walki pamięta ostatni wybór (PLECAK) – wracamy kursorem na WALCZ
for (let i = 0; i < 600; i++) {
  const st = await K(); if (st && !st.zajety && !st.okna && !st.idzie) break;
  if (await strona.evaluate(() => /Co zrobi/.test(document.body.innerText))) { await klawisz('ArrowLeft', 1, 100); await klawisz('ArrowUp', 1, 100); }
  await strona.keyboard.press('Space'); await czekaj(120);
}
s = await K();
ok(typeof s.flagi.rewanz_halina === 'string', 'rewanż zapisany na dziś');
await krok('up', 1); await klawisz('Space');
ok(await czekajNaTekst(/Wróć jutro/), 'drugi rewanż tego samego dnia – „wróć jutro”');
await klikajA();

// --- profesor: pełny KULFODEKS ---
await strona.evaluate(async () => { const { GATUNKI } = await import('./src/dane/kulfony.js'); for (const id of Object.keys(GATUNKI)) window.KULFONY2.G.zlapane[id] = 1; });
await teleport('lab', 4, 3); await czekaj(1200); await krok('up', 1); await klawisz('Space');
let koniec = false;
for (let i = 0; i < 40 && !koniec; i++) { koniec = await strona.evaluate(() => document.body.innerText.includes('KULFODEKS UKOŃCZONY')); if (!koniec) { await strona.keyboard.press('Space'); await czekaj(150); } }
await czekaj(400); await zrzut('p04-kulfodeks-ukonczony');
await klikajA(); s = await K();
ok(koniec && s.flagi.kulfodeks_pelny && s.plecak.zlotakula === 3, 'profesor: KULFODEKS UKOŃCZONY i ZŁOTA KULA ×3');

const zapisaneBledy = await strona.evaluate(() => localStorage.getItem('kulfony2_bledy'));
ok(!zapisaneBledy, 'gra nie zapisała żadnego błędu' + (zapisaneBledy ? ': ' + zapisaneBledy.slice(0, 300) : ''));
ok(bledyStrony.length === 0, 'brak błędów JavaScript na stronie' + (bledyStrony.length ? ': ' + bledyStrony.slice(0, 3).join(' | ') : ''));
await przegladarka.close(); serwer.close();
console.log(bledy ? `\nTEST GRY PO FINALE: ${bledy} BŁĘDÓW` : '\nTEST GRY PO FINALE: OK');
process.exit(bledy ? 1 : 0);
