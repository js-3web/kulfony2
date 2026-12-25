// =====================================================================
// TEST LINY AWARYJNEJ I PRZEDMIOTÓW TRZYMANYCH – w przeglądarce (Playwright), prawdziwymi klawiszami:
// zakup w sklepie, danie przedmiotu Kulfonowi, wyjście LINĄ z kopalni, walka z TERMOSEM, zapis w chmurze.
// Zrzuty ekranu: tests/zrzuty/przedmioty-*.png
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
await kontekst.addInitScript(() => localStorage.setItem('kulfony2_jakosc', 'niska'));   // szybszy test
const bledyStrony = [];

function gracz(strona) {
  strona.on('pageerror', e => bledyStrony.push(e.message));
  const czekaj = ms => strona.waitForTimeout(ms);
  const K = () => strona.evaluate(() => { const k = window.KULFONY2; return k && k.G ? { mapa: k.G.mapa, x: k.G.x, y: k.G.y, zajety: k.zajety, okna: k.okna, idzie: k.idzie, plecak: k.G.plecak, imie: k.G.imie, flagi: k.G.flagi, kier: k.G.kier } : null; });
  return {
    strona, czekaj, K,
    async klikajA(maks = 200) { await strona.bringToFront(); for (let i = 0; i < maks; i++) { const s = await K(); if (s && !s.zajety && !s.okna && !s.idzie) return true; await strona.keyboard.press('Space'); await czekaj(100); } return false; },
    async krok(kier, ile = 1) { await strona.bringToFront(); const KL = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' }[kier]; for (let i = 0; i < ile; i++) { await strona.keyboard.down(KL); await czekaj(60); await strona.keyboard.up(KL); for (let j = 0; j < 50; j++) { const s = await K(); if (!s.idzie) break; await czekaj(30); } await czekaj(60); } },
    async opcja(tekst) {   // przewija menu do opcji z tym tekstem i wybiera ją
      for (let i = 0; i < 24; i++) { const t = await strona.evaluate(() => (document.querySelector('.menu-poz.wybrana') || {}).textContent || ''); if (t.includes(tekst)) break; await strona.keyboard.press('ArrowDown'); await czekaj(120); }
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

console.log('KULFONY 2 – test LINY I PRZEDMIOTÓW TRZYMANYCH');
const F = gracz(await kontekst.newPage()); await F.start('franek');
const zrzut = n => F.strona.screenshot({ path: path.join(ZRZUTY, 'przedmioty-' + n + '.png') });
const stan = () => F.strona.evaluate(() => { const G = window.KULFONY2.G; return { mapa: G.mapa, x: G.x, y: G.y, kd: G.kd, p: { ...G.plecak }, dr: G.druzyna.map(m => ({ ...m })) }; });
// Zapamiętuje każdy napis z dymków. Przy wolnym rysowaniu dwa naciśnięcia spacji trafiają do jednej klatki
// i dymek znika, zanim test go zobaczy – dlatego ważne napisy sprawdzamy w tej historii, a nie na ekranie.
await F.strona.evaluate(() => { window.napisy = []; new MutationObserver(() => { for (const e of document.querySelectorAll('.dymek-tekst')) if (e.textContent && window.napisy.at(-1) !== e.textContent) window.napisy.push(e.textContent); }).observe(document.getElementById('ui'), { childList: true, subtree: true, characterData: true }); });
const bylo = async re => { for (let i = 0; i < 60; i++) { if (await F.strona.evaluate(z => window.napisy.some(t => new RegExp(z).test(t)), re.source)) return true; await F.strona.keyboard.press('Space'); await F.czekaj(150); } return false; };
const widac = re => F.strona.evaluate(z => new RegExp(z).test(document.getElementById('ui').textContent), re.source);
const spacjaDo = async re => { for (let i = 0; i < 60; i++) { if (await widac(re)) return true; await F.strona.keyboard.press('Space'); await F.czekaj(150); } return false; };
const start = async co => { await F.klikajA(); await F.strona.keyboard.press('Enter'); await F.czekaj(400); await F.opcja(co); };
const kliknij = async t => { await F.strona.locator('.menu-poz', { hasText: t }).last().dispatchEvent('pointerdown'); await F.czekaj(400); };   // menu walki ma dwie kolumny – prościej kliknąć
const zamknij = async () => { for (let i = 0; i < 12 && (await F.K()).okna; i++) { await F.strona.keyboard.press('Escape'); await F.czekaj(200); } };

await F.strona.evaluate(() => { const k = window.KULFONY2, G = k.G; k.dodajKulfona('zarowiec', 30); k.dodajKulfona('wydrowiec', 30); G.kd = 20000;
  for (const f of ['tratwa', 'odznaka_klosa', 'odznaka_kamienia', 'odznaka_fali', 'odznaka_wiatru', 'odznaka_metropolii', 'odznaka_ognia']) G.flagi[f] = 1; });

// --- sklep
await F.teleport('centrum_zbozyce', 7, 3); await F.czekaj(600); await F.krok('up'); await F.strona.keyboard.press('Space');
ok(await spacjaDo(/Co kupujesz/), 'sklep otwarty');
const lista = await F.strona.evaluate(() => [...document.querySelectorAll('.menu-poz')].map(e => e.textContent));
ok(['LINA AWARYJNA', 'CZERWONA OPASKA', 'DREWNIANA TARCZA', 'SZYBKIE TRAMPKI', 'TERMOS Z ZUPĄ', 'MĄDRA KSIĄŻKA'].every(n => lista.some(t => t.includes(n))) && !lista.some(t => t.includes('KONICZYNA')), 'w sklepie jest lina i 5 przedmiotów, bez KONICZYNY');
await F.opcja('LINA AWARYJNA'); await F.opcja('×1'); await spacjaDo(/Co kupujesz/);
for (const n of ['CZERWONA OPASKA', 'TERMOS Z ZUPĄ']) { await F.opcja(n); if (n.startsWith('CZ')) await zrzut('0-zakup'); await spacjaDo(/Co kupujesz/); }
await zrzut('1-sklep');
const ekran = await F.strona.evaluate(() => { const r = document.querySelector('.menu').getBoundingClientRect(); return [r.top, r.bottom, innerHeight]; });
ok(ekran[0] >= 0 && ekran[1] <= ekran[2], 'długa lista mieści się na ekranie (' + ekran.map(Math.round) + ')');
await zamknij(); await F.klikajA();
let s = await stan(); ok(s.p.lina === 1 && s.p.opaska === 1 && s.p.termos === 1 && s.kd === 20000 - 300 - 1500 - 2500, 'kupione: LINA, OPASKA, TERMOS (po jednej sztuce, bez pytania „ile”)');

// --- dawanie: z ekranu KULFONY i z PLECAKA
const atk0 = s.dr[0].atk;
await start('KULFONY'); await F.strona.keyboard.press('Space'); await F.czekaj(300); await F.opcja('PRZEDMIOT'); await zrzut('2-wybor-przedmiotu'); await F.opcja('CZERWONA OPASKA');
ok(await bylo(/trzyma teraz: CZERWONA OPASKA/), 'napis: trzyma teraz CZERWONĄ OPASKĘ');
await F.czekaj(800); await F.strona.keyboard.press('Space'); await F.czekaj(300); await zrzut('3-druzyna');
s = await stan(); ok(s.dr[0].przedmiot === 'opaska' && s.p.opaska === 0 && s.dr[0].atk === Math.floor(atk0 * 1.15), 'ATAK ' + atk0 + ' → ' + s.dr[0].atk);
await F.strona.keyboard.press('Space'); await F.czekaj(300); await F.opcja('INFO'); await zrzut('4-info'); ok(await widac(/Trzyma: CZERWONA OPASKA/), 'INFO pokazuje przedmiot'); await zamknij();
await start('PLECAK'); await F.opcja('TERMOS'); await F.strona.keyboard.press('Space'); await F.czekaj(900); await zamknij();
s = await stan(); ok(s.dr[0].przedmiot === 'termos' && s.p.opaska === 1 && s.p.termos === 0 && s.dr[0].atk === atk0, 'zamiana z PLECAKA: OPASKA wraca do plecaka');

// --- lina
await F.klikajA(); await F.teleport('droga', 3, 7); await F.czekaj(500); await start('PLECAK'); await F.opcja('LINA'); ok(await bylo(/LINA się nie przyda/), 'na zwykłej drodze lina nie działa'); await zamknij();
ok((await stan()).p.lina === 1, 'i się nie zużywa');
await F.klikajA(); await F.teleport('kopalnia', 6, 6); await F.czekaj(500); await start('PLECAK'); await F.opcja('LINA'); await zrzut('5-lina-w-kopalni'); await F.opcja('TAK'); await F.klikajA(); await F.czekaj(700);
s = await stan(); ok(s.mapa === 'skalkowo' && s.x === 9 && s.y === 4 && s.p.lina === 0, 'LINA: z kopalni przed wejście w SKAŁKOWIE'); await zrzut('6-na-dworze');

// --- walka z TERMOSEM
await F.strona.evaluate(() => { const k = window.KULFONY2; k.G.druzyna[0].pz = 20; k.G.plecak.lina = 1; const m = k.MAPY.droga; let pole = null;
  for (let y = 1; y < m.h && !pole; y++) for (let x = 1; x < m.w && !pole; x++) if (m.kafle[y][x] === ',' && m.kafle[y][x - 1] === ',') pole = [x - 1, y];
  k.teleport('droga', ...pole); });
await F.czekaj(500); await F.strona.evaluate(() => window.KULFONY2.ustawLosowanie(() => 0.01)); for (let i = 0; i < 6 && !(await F.K()).zajety; i++) { await F.strona.keyboard.down(i % 2 ? 'ArrowLeft' : 'ArrowRight'); await F.czekaj(250); await F.strona.keyboard.up(i % 2 ? 'ArrowLeft' : 'ArrowRight'); await F.czekaj(500); }   // krok w trawie; przy wolnym rysowaniu krótkie naciśnięcie mogłoby przepaść
ok(await spacjaDo(/Co zrobi/), 'walka w trawie');
await kliknij('PLECAK'); await kliknij('LINA'); ok(await bylo(/nie ma czasu na wiązanie/), 'w walce lina nie działa');
await F.czekaj(800); await F.strona.keyboard.press('Space'); await F.czekaj(300); await F.strona.keyboard.press('Escape'); await F.czekaj(300);
await F.strona.evaluate(() => window.KULFONY2.ustawLosowanie(() => 0.5));
await kliknij('WALCZ'); await kliknij('TANIEC ZAPAŁU');   // ruch bez obrażeń – dziki nie zemdleje, więc tura dojdzie do końca
const popija = await bylo(/popija z TERMOSU/); if (popija) await zrzut('7-termos'); ok(popija, 'TERMOS leczy na koniec tury');
await F.strona.evaluate(() => window.KULFONY2.ustawLosowanie(() => 0.01)); await spacjaDo(/Co zrobi/); if (await widac(/UCIEKAJ/)) await kliknij('UCIEKAJ'); await F.klikajA(); await F.strona.evaluate(() => window.KULFONY2.ustawLosowanie());

// --- zapis i ponowne wejście do gry
await F.strona.evaluate(() => window.KULFONY2.teleport('kulfonowo', 9, 9)); await start('ZAPISZ'); await F.klikajA(); await F.czekaj(2500);
const chmura = await F.strona.evaluate(() => { const d = JSON.parse(localStorage.getItem('kulfony2_chmura_test:franek')); return (d.dane || d.stan || d).druzyna[0].przedmiot; });
ok(chmura === 'termos', 'trzymany przedmiot jest w zapisie w chmurze');
await F.start('franek'); s = await stan(); ok(s.dr[0].przedmiot === 'termos' && s.p.opaska === 1, 'po ponownym wejściu do gry wszystko na miejscu');

ok(!bledyStrony.length, 'brak błędów na stronie' + (bledyStrony.length ? ': ' + bledyStrony.join(' | ') : ''));
await przegladarka.close(); serwer.close();
console.log(bledy ? '\n✗ BŁĘDY: ' + bledy : '\nLINA I PRZEDMIOTY OK');
process.exit(bledy ? 1 : 0);
