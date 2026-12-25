// =====================================================================
// TEST FUNKCJI TATY (Playwright) – karty jednej przeglądarki udają komputery
// FRANKA, TYMKA i TATY; „baza” jest lokalna (adres ?siec=lokalna&konto=…).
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

function gracz(strona) {
  strona.on('pageerror', e => bledyStrony.push(e.message));
  const czekaj = ms => strona.waitForTimeout(ms);
  const K = () => strona.evaluate(() => { const k = window.KULFONY2; return k && k.G ? { mapa: k.G.mapa, x: k.G.x, y: k.G.y, zajety: k.zajety, okna: k.okna, idzie: k.idzie, plecak: k.G.plecak, imie: k.G.imie, flagi: k.G.flagi, scena: k.scena } : null; });
  return {
    strona, czekaj, K,
    async klikajA(maks = 200) { await strona.bringToFront(); for (let i = 0; i < maks; i++) { const s = await K(); if (s && !s.zajety && !s.okna && !s.idzie) return true; await strona.keyboard.press('Space'); await czekaj(100); } return false; },
    async krok(kier, ile = 1) { await strona.bringToFront(); const KL = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' }[kier]; for (let i = 0; i < ile; i++) { await strona.keyboard.down(KL); await czekaj(60); await strona.keyboard.up(KL); for (let j = 0; j < 50; j++) { const s = await K(); if (!s.idzie) break; await czekaj(30); } await czekaj(60); } },
    async opcja(tekst) {   // przewija menu do opcji z tym tekstem i wybiera ją
      for (let i = 0; i < 12; i++) { const t = await strona.evaluate(() => (document.querySelector('.menu-poz.wybrana') || {}).textContent || ''); if (t.includes(tekst)) break; await strona.keyboard.press('ArrowDown'); await czekaj(120); }
      await strona.keyboard.press('Space'); await czekaj(500);
    },
    teleport: (m, x, y) => strona.evaluate(([m, x, y]) => window.KULFONY2.teleport(m, x, y), [m, x, y]),
    inni: async () => (await strona.bringToFront(), await strona.waitForTimeout(1200), strona.evaluate(() => window.KULFONY2.Online.lista().map(o => ({ id: o.id, imie: o.imie, rola: o.rola, mapa: o.mapa, x: o.x, y: o.y })))),
    async start(konto, ktora = 0) {
      await strona.goto(URL_GRY + '?siec=lokalna&konto=' + konto);
      await strona.waitForFunction(() => window.KULFONY2 && window.KULFONY2.okna, null, { timeout: 30000 });
      for (let i = 0; i < ktora; i++) { await strona.keyboard.press('ArrowDown'); await czekaj(100); }
      await strona.keyboard.press('Space'); await czekaj(400);
      for (let i = 0; i < 40 && !(await strona.evaluate(() => !!window.KULFONY2.G)); i++) { await strona.keyboard.press('Space'); await czekaj(250); }
      await this.klikajA();
    }
  };
}
const tekst = g => g.strona.evaluate(() => document.body.innerText);
async function czekajNa(g, re, ms = 8000) { for (let t = 0; t < ms; t += 200) { if (re.test(await tekst(g))) return true; await g.czekaj(200); } return false; }
// zamyka wszystkie okna klawiszem Esc (B) – menu panelu i ekranu obowiązków wracają w pętli, więc spacja by je otwierała od nowa
async function zamknij(g) { await g.strona.bringToFront(); for (let i = 0; i < 40; i++) { const st = await g.K(); if (st && !st.zajety && !st.okna) return; await g.strona.keyboard.press('Escape'); await g.czekaj(250); } }
const baza = g => g.strona.evaluate(() => JSON.parse(localStorage.getItem('kulfony2_rodzina_test') || '{}'));
async function panel(g, ...kroki) {   // P → kolejne opcje menu po tekście
  await g.strona.bringToFront(); await g.strona.keyboard.press('KeyP'); await g.czekaj(500);
  for (const k of kroki) await g.opcja(k);
}

// =====================================================================
// TEST FUNKCJI TATY (jak w części 1) – dwie karty: FRANEK i TATA, „baza” lokalna.
// Obowiązki (zgłoszenie → potwierdzenie → bonus), walka z tatą, wydarzenie 2× PD,
// czat, przywołanie, wiadomość dla syna poza grą, przełączenie na podgląd i klawisz 1.
// Uruchom:  node tests/e2e-tata.mjs
// =====================================================================
console.log('KULFONY 2 – funkcje taty jak w części 1');
const F = gracz(await kontekst.newPage()), J = gracz(await kontekst.newPage());
await F.start('franek');
await F.strona.evaluate(() => { const K = window.KULFONY2; K.dodajKulfona('zarogrom', 60); K.ustawLosowanie(() => 0.5); K.G.flagi.nowa = 0; });
await F.teleport('kulfonowo', 7, 12); await F.klikajA();
await J.start('tata', 0);
await J.teleport('kulfonowo', 9, 9); await J.czekaj(2500);

// --- 1. obowiązek: FRANEK zgłasza (klawisz O), TATA zalicza w panelu, bonus wpada do gry ---
await F.strona.bringToFront(); await F.strona.keyboard.press('KeyO');
ok(await czekajNa(F, /OBOWIĄZKI · tydzień/), 'klawisz O otwiera ekran OBOWIĄZKI');
await F.strona.screenshot({ path: path.join(ZRZUTY, 't01-obowiazki.png') });
await F.strona.keyboard.press('Space'); await F.czekaj(500);            // „Pościelić łóżko”
await F.opcja('TAK'); await F.czekaj(500);
let b = await baza(F);
ok(b.logi && b.logi.some(l => l.status === 'zgloszone' && l.player === 'lok-franek'), 'zgłoszenie trafia do bazy');
await zamknij(F);
await panel(J, 'OBOWIĄZKI DO POTWIERDZENIA');
ok(await czekajNa(J, /FRANEK · Pościelić łóżko/), 'tata widzi zgłoszenie FRANKA');
await J.strona.screenshot({ path: path.join(ZRZUTY, 't02-tata-potwierdza.png') });
await J.strona.keyboard.press('Space'); await J.czekaj(400); await J.opcja('ZALICZONE');
await zamknij(J);
ok(await czekajNa(F, /potwierdził/), 'FRANEK dostaje wiadomość: TATA potwierdził');
await F.klikajA(); let s = await F.K();
ok(s.plecak.superkula === 1, 'bonus: +1 SUPERKULA (i 100 KD)');

// --- 2. walka z tatą zesłana z panelu ---
const kdPrzed = s.plecak && (await F.strona.evaluate(() => window.KULFONY2.G.kd));
await panel(J, 'GRACZE…', 'FRANEK', 'WALKA Z TATĄ…', 'ŁATWA'); await zamknij(J);
ok(await czekajNa(F, /To TATA JAREK/), 'u FRANKA: „Nagle słychać kroki… To TATA JAREK!”');
let bylaWalka = false;
for (let i = 0; i < 300 && !bylaWalka; i++) { const st = await F.K(); if (st.scena === 'walka') { bylaWalka = true; break; } if (st.zajety || st.okna) await F.strona.keyboard.press('Space'); await F.czekaj(150); }
await F.strona.screenshot({ path: path.join(ZRZUTY, 't03-walka-z-tata.png') });
ok(bylaWalka, 'walka z TATĄ JARKIEM się zaczyna');
await F.klikajA(800);
ok((await F.strona.evaluate(() => window.KULFONY2.G.kd)) > kdPrzed, 'wygrana z tatą daje KD');

// --- 3. wydarzenie 2× PD ---
await panel(J, 'WYDARZENIA…', '2× PD'); await zamknij(J);
ok(await czekajNa(F, /PODWÓJNE PD/), 'FRANEK widzi: TATA włączył PODWÓJNE PD');

// --- 3b. menu wyboru Kulfona (prezent): karta ze statystykami i formą ewolucji, stała szerokość menu ---
await panel(J, 'GRACZE…', 'FRANEK', 'PREZENT…', 'KULFON…');
{
  const wymiary = [];
  for (let i = 0; i < 6; i++) { wymiary.push(await J.strona.evaluate(() => { const r = document.querySelector('.menu').getBoundingClientRect(); return Math.round(r.width) + 'x' + Math.round(r.height); })); await J.strona.keyboard.press('ArrowDown'); await J.czekaj(120); }
  ok(new Set(wymiary).size === 1, 'menu wyboru Kulfona nie zmienia rozmiaru przy chodzeniu w dół (' + wymiary[0] + ')');
  const karta = await J.strona.evaluate(() => (document.querySelector('.menu .karta') || {}).innerText || '');
  ok(/Forma \d z \d|Jedyna forma/.test(karta) && /ATAK/.test(karta), 'karta Kulfona pokazuje formę ewolucji i statystyki');
  await J.strona.keyboard.press('Space'); await J.czekaj(400);
  const karta2 = await J.strona.evaluate(() => (document.querySelector('.menu .karta') || {}).innerText || '');
  ok(/Lv 5/.test(karta2), 'przy wyborze poziomu karta pokazuje statystyki na tym poziomie');
}
await zamknij(J);
// panel taty: opis pod menu nie zmienia jego rozmiaru
await J.strona.bringToFront(); await J.strona.keyboard.press('KeyP'); await J.czekaj(500);
{
  const wymiary = [];
  for (let i = 0; i < 8; i++) { wymiary.push(await J.strona.evaluate(() => { const r = document.querySelector('.menu').getBoundingClientRect(); return Math.round(r.width) + 'x' + Math.round(r.height); })); await J.strona.keyboard.press('ArrowDown'); await J.czekaj(120); }
  ok(new Set(wymiary).size === 1, 'PANEL TATY ma stały rozmiar przy chodzeniu góra/dół (' + [...new Set(wymiary)].join(', ') + ')');
}
await zamknij(J);

// --- 4. czat ---
await J.strona.bringToFront(); await J.strona.keyboard.press('KeyT'); await J.czekaj(600);
await J.strona.keyboard.press('Space'); await J.czekaj(300); await J.opcja('NAPISZ');
await J.strona.fill('#wpisz-pole', 'Obiad za 5 minut!'); await J.strona.keyboard.press('Enter'); await J.czekaj(400); await zamknij(J);
ok(await czekajNa(F, /TATA JAREK: OBIAD ZA 5 MINUT!|TATA JAREK: Obiad za 5 minut!/i), 'wiadomość z czatu pojawia się u FRANKA');

// --- 5. przywołanie syna do taty ---
await panel(J, 'GRACZE…', 'FRANEK', 'PRZYWOŁAJ'); await zamknij(J);
ok(await czekajNa(F, /przywołuje/), 'FRANEK: „TATA JAREK cię przywołuje!”');
await F.klikajA(); await F.czekaj(800); s = await F.K(); const t = await J.K();
ok(s.mapa === t.mapa && Math.abs(s.x - t.x) + Math.abs(s.y - t.y) === 1, 'FRANEK stoi obok taty (' + s.x + ',' + s.y + ' / ' + t.x + ',' + t.y + ')');

// --- 6. wiadomość dla TYMKA, który nie gra – dostaje ją przy wejściu ---
await panel(J, 'GRACZE…', 'TYMEK', 'WIADOMOŚĆ');
await J.strona.fill('#wpisz-pole', 'Pamiętaj o lekcjach'); await J.strona.keyboard.press('Enter'); await J.czekaj(400); await zamknij(J);
b = await baza(J); ok(b.prezenty.some(g => g.target === 'lok-tymek' && g.kind === 'wiadomosc'), 'wiadomość czeka w bazie (TYMEK poza grą)');
const T = gracz(await kontekst.newPage());
await T.strona.goto(URL_GRY + '?siec=lokalna&konto=tymek'); await T.strona.waitForFunction(() => window.KULFONY2 && window.KULFONY2.okna, null, { timeout: 30000 });
let przeczytal = false;   // wejście do gry: spacja przez ekran tytułowy i dymki, po drodze szukamy wiadomości od taty
for (let i = 0; i < 600 && !przeczytal; i++) {
  // dymek wypisuje się litera po literze – czytamy i klikamy dopiero, gdy jest cały (inaczej spacja przeskakiwała wiadomość)
  if (await T.strona.evaluate(() => { const d = document.querySelector('.dymek-dalej'); return !!d && d.style.visibility === 'hidden'; })) { await T.czekaj(100); continue; }
  const t = await tekst(T);
  if (/Wiadomość od TATY/i.test(t)) { await T.czekaj(600); await T.strona.keyboard.press('Space'); przeczytal = await czekajNa(T, /PAMIĘTAJ O LEKCJACH/i, 5000); break; }
  const st = await T.K(); if (!st || st.zajety || st.okna) await T.strona.keyboard.press('Space');
  await T.czekaj(400);
}
ok(przeczytal, 'TYMEK po wejściu czyta wiadomość od taty');
await T.strona.close();

// --- 7. tata przełącza się na podgląd i patrzy oczami FRANKA (klawisz 1) ---
await panel(J, 'WRÓĆ DO PODGLĄDU');
let wPodgladzie = false;
for (let i = 0; i < 120 && !wPodgladzie; i++) {
  try { const st = await J.strona.evaluate(() => { const k = window.KULFONY2; return k ? { G: !!k.G, tr: k.Online && k.Online.tryb, o: k.okna || k.zajety } : null; });
    if (st && st.G && st.tr === 'podglad') { wPodgladzie = true; break; }
    if (st && st.o) await J.strona.keyboard.press('Space'); } catch (e) { /* strona się przeładowuje */ }
  await J.czekaj(500);
}
ok(wPodgladzie, 'po przełączeniu tata jest w PODGLĄDZIE ŚWIATA (bez ponownego logowania)'); await zamknij(J);
await J.czekaj(2500); await J.strona.keyboard.press('Digit1'); await J.czekaj(800);
const sl = await J.strona.evaluate(() => window.KULFONY2.Online.sledzony);
ok(sl === 'lok-franek', 'klawisz 1 – oczami FRANKA');
await panel(J, 'STAN CHŁOPCÓW');
ok(await czekajNa(J, /FRANEK: .*odznaki/), 'STAN CHŁOPCÓW pokazuje zapis FRANKA');
await J.strona.screenshot({ path: path.join(ZRZUTY, 't04-stan-chlopcow.png') });

ok(bledyStrony.length === 0, 'brak błędów JavaScript' + (bledyStrony.length ? ': ' + bledyStrony.slice(0, 3).join(' | ') : ''));
await przegladarka.close(); serwer.close();
console.log(bledy ? `\nTEST TATY: ${bledy} BŁĘDÓW` : '\nTEST TATY: OK');
process.exit(bledy ? 1 : 0);
