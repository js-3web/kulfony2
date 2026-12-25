// =====================================================================
// TEST GRY ONLINE (Playwright) – trzy karty jednej przeglądarki udają
// trzy komputery: FRANEK, TYMEK i TATA. Zamiast internetu (Supabase) używają
// kanału lokalnego (adres ?siec=lokalna&konto=…), który działa tak samo.
// Sprawdza: widzimy się nawzajem, ruch brata, NPC taty znika, prezent od taty,
// tata niewidzialny, zapis „w chmurze” i jego wczytanie po odświeżeniu.
// Uruchom:  node tests/e2e-online.mjs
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
  const K = () => strona.evaluate(() => { const k = window.KULFONY2; return k && k.G ? { mapa: k.G.mapa, x: k.G.x, y: k.G.y, zajety: k.zajety, okna: k.okna, idzie: k.idzie, plecak: k.G.plecak, imie: k.G.imie, flagi: k.G.flagi } : null; });
  return {
    strona, czekaj, K,
    async klikajA(maks = 200) { await strona.bringToFront(); for (let i = 0; i < maks; i++) { const s = await K(); if (s && !s.zajety && !s.okna && !s.idzie) return true; await strona.keyboard.press('Space'); await czekaj(100); } return false; },
    async krok(kier, ile = 1) { await strona.bringToFront(); const KL = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' }[kier]; for (let i = 0; i < ile; i++) { await strona.keyboard.down(KL); await czekaj(60); await strona.keyboard.up(KL); for (let j = 0; j < 50; j++) { const s = await K(); if (!s.idzie) break; await czekaj(30); } await czekaj(60); } },
    async opcja(tekst) {   // przewija menu do opcji z tym tekstem i wybiera ją
      for (let i = 0; i < 12; i++) { const t = await strona.evaluate(() => (document.querySelector('.menu-poz.wybrana') || {}).textContent || ''); if (t.includes(tekst)) break; await strona.keyboard.press('ArrowDown'); await czekaj(120); }
      await strona.keyboard.press('Space'); await czekaj(500);
    },
    // czeka na konkretne zdarzenie zamiast sztywnych kilku chwil – na wolnym komputerze test nie gubi kroków
    async az(warunek, ms = 20000) { await strona.bringToFront(); for (let t = 0; t < ms; t += 200) { if (await strona.evaluate(warunek)) return true; await czekaj(200); } return false; },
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

console.log('KULFONY 2 – test gry online (3 karty)');
const F = gracz(await kontekst.newPage()), T = gracz(await kontekst.newPage()), J = gracz(await kontekst.newPage());
for (const g of [F, T, J]) await g.strona.addInitScript(() => { window.__testy = true; localStorage.setItem('kulfony2_jakosc', 'niska'); });

await F.start('franek');
let s = await F.K(); ok(s && s.imie === 'FRANEK' && s.mapa === 'dom_gracza', 'FRANEK zaczyna nową grę online w domu');
await T.start('tymek');
s = await T.K(); ok(s && s.imie === 'TYMEK', 'TYMEK zaczyna nową grę online');

await F.teleport('kulfonowo', 7, 14); await T.teleport('kulfonowo', 9, 14); await F.czekaj(2500);
let fi = await F.inni();
ok(fi.some(o => o.imie === 'TYMEK' && o.mapa === 'kulfonowo' && o.x === 9 && o.y === 14), 'FRANEK widzi TYMKA w Kulfonowie na (9,14)');
await T.krok('right', 2); await T.czekaj(1800);
fi = await F.inni();
ok(fi.some(o => o.imie === 'TYMEK' && o.x === 11), 'FRANEK widzi, jak TYMEK idzie 2 pola w prawo (' + JSON.stringify(fi.map(o => o.x)) + ')');
await T.krok('left', 2); await T.czekaj(1500);
await F.strona.screenshot({ path: path.join(ZRZUTY, '20-online-bracia.png') });

// FRANEK podchodzi i rozmawia z bratem
await F.krok('right', 1); await F.czekaj(1200);
await F.strona.keyboard.press('Space'); await F.czekaj(400);
const menu = await F.strona.evaluate(() => [...document.querySelectorAll('.menu-poz')].map(e => e.textContent));
ok(menu.includes('POMACHAJ'), 'A przy bracie otwiera menu gracza: ' + menu.join(', '));
await F.strona.keyboard.press('Space'); await F.czekaj(300); await F.klikajA();

// TATA dołącza swoją postacią
await J.start('tata', 0);
s = await J.K(); ok(s && s.imie === 'TATA' && s.mapa === 'kulfonowo' && s.x === 2 && s.y === 7, 'TATA zaczyna obok domu w Kulfonowie (2,7)');
await F.czekaj(2500);
fi = await F.inni();
ok(fi.some(o => o.rola === 'tata'), 'FRANEK widzi TATĘ');
const npcTaty = await F.strona.evaluate(() => window.KULFONY2.ukryteNpc.has('tata'));
ok(npcTaty, 'NPC taty znika u FRANKA, gdy prawdziwy tata gra');
await J.strona.screenshot({ path: path.join(ZRZUTY, '21-online-tata.png') });

// prezent od taty
const uidF = await F.strona.evaluate(() => window.KULFONY2.Online.konto.uid);
const kulePrzed = (await F.K()).plecak.kula;
await J.strona.evaluate(u => window.KULFONY2.Online.dajPrezent(u, { co: 'kule' }), uidF);
await J.strona.evaluate(u => window.KULFONY2.Online.dajPrezent(u, { co: 'kulfon', id: 'kicajek', lvl: 10 }), uidF);
await F.czekaj(800); await F.strona.screenshot({ path: path.join(ZRZUTY, '22-online-prezent.png') });
await F.klikajA();
for (let i = 0; i < 40 && (await F.K()).plecak.kula !== kulePrzed + 5; i++) { await F.klikajA(); await F.czekaj(250); }   // oba prezenty czekają w kolejce – dajemy grze chwilę
s = await F.K();
const druzynaF = await F.strona.evaluate(() => window.KULFONY2.G.druzyna.map(m => m.id + ':' + m.lvl));
ok(s.plecak.kula === kulePrzed + 5, 'prezent od taty: +5 KULFOKUL (' + kulePrzed + ' → ' + s.plecak.kula + ')');
ok(druzynaF.includes('kicajek:10'), 'prezent od taty: KICAJEK poz. 10 w drużynie');

// tata niewidzialny
await J.strona.keyboard.press('KeyU'); await F.czekaj(4500);
fi = await F.inni();
ok(!fi.some(o => o.rola === 'tata'), 'tata niewidzialny (U) znika z listy graczy u FRANKA');

// zapis w „chmurze” i wczytanie po odświeżeniu
await F.teleport('kulfonowo', 5, 9); await F.czekaj(2500);
await F.start('franek');
s = await F.K();
ok(s && s.mapa === 'kulfonowo' && s.x === 5 && s.y === 9, 'po odświeżeniu gra FRANKA wczytuje się z chmury (' + (s && s.mapa) + ' ' + (s && s.x) + ',' + (s && s.y) + ')');
const kul = await F.strona.evaluate(() => window.KULFONY2.G.plecak.kula);
ok(kul === kulePrzed + 5, 'prezent jest w zapisie');

// tata w podglądzie podąża za TYMKIEM
await J.start('tata', 1);
await J.czekaj(2500);
const uidT = await T.strona.evaluate(() => window.KULFONY2.Online.konto.uid);
await J.strona.evaluate(u => { window.KULFONY2.Online.sledzony = u; }, uidT);
await T.teleport('droga', 10, 7); await J.czekaj(2500);
s = await J.K(); ok(s && s.mapa === 'droga', 'tata w PODGLĄDZIE jedzie kamerą za TYMKIEM na DROGĘ');
const widzaTate = await T.inni();
ok(!widzaTate.some(o => o.rola === 'tata'), 'tata w podglądzie jest niewidoczny dla chłopców');

// ---- drużyna braci i walka 2 na 2 z trenerem MARKIEM ----
await J.strona.evaluate(() => { window.KULFONY2.Online.sledzony = null; });
for (const g of [F, T]) await g.strona.evaluate(() => { const K = window.KULFONY2; K.G.druzyna = []; K.dodajKulfona('zarus', 10); K.dodajKulfona('kicajek', 6); K.ustawLosowanie(() => 0.5); delete K.G.flagi.pokonany_marek; });
await F.teleport('droga', 4, 7); await T.teleport('droga', 5, 7); await F.czekaj(2500);
await F.strona.evaluate(() => { window.KULFONY2.G.kier = 'right'; });
await F.strona.bringToFront(); await F.strona.keyboard.press('Space'); await F.czekaj(500);
await F.opcja('ZAPROŚ'); await F.czekaj(1000);
await T.az(() => /zaprasza cię do drużyny/.test([...document.querySelectorAll('.dymek-tekst')].map(e => e.textContent).join(' ')));
await T.az(() => !!document.querySelector('.menu-poz')); await T.czekaj(200);
const pyt = await T.strona.evaluate(() => [...document.querySelectorAll('.dymek-tekst')].map(e => e.textContent).join(' '));
ok(/zaprasza cię do drużyny/.test(pyt), 'TYMEK dostaje zaproszenie do drużyny');
await T.strona.keyboard.press('Space'); await T.czekaj(1500);   // TAK
await F.klikajA(); await T.klikajA();
const partnerzy = [await F.strona.evaluate(() => window.KULFONY2.Online.partner), await T.strona.evaluate(() => window.KULFONY2.Online.partner)];
ok(partnerzy[0] && partnerzy[1], 'FRANEK i TYMEK są w drużynie');
// MAREK (12,5) patrzy w dół: FRANEK wchodzi na (12,7), TYMEK stoi blisko
for (let proba = 0; proba < 3 && !(await F.strona.evaluate(() => window.KULFONY2.scena === 'walka')); proba++) {
  await F.klikajA(); await T.klikajA();
  await T.teleport('droga', 10, 7); await F.teleport('droga', 11, 7); await F.czekaj(2500);
  await F.krok('right', 1); await F.czekaj(1500);
  for (let i = 0; i < 15 && !(await F.strona.evaluate(() => window.KULFONY2.scena === 'walka')); i++) { await F.strona.keyboard.press('Space'); await F.czekaj(400); }
}
await F.czekaj(2500); await T.az(() => window.KULFONY2.scena === 'walka');
const w2 = await F.strona.evaluate(() => window.KULFONY2.scena);
const w2T = await T.strona.evaluate(() => window.KULFONY2.scena);
ok(w2 === 'walka' && w2T === 'walka', 'walka 2 na 2: obaj bracia są na arenie (' + w2 + ', ' + w2T + ')');
await F.strona.screenshot({ path: path.join(ZRZUTY, '23-walka-2na2-franek.png') });
await T.strona.screenshot({ path: path.join(ZRZUTY, '24-walka-2na2-tymek.png') });
const pdPrzed = await T.strona.evaluate(() => window.KULFONY2.G.druzyna[0].pd);
for (let i = 0; i < 300; i++) {
  const a = await F.K(), b = await T.K();
  if (!a.zajety && !a.okna && !b.zajety && !b.okna) break;
  if (i === 14) { await F.strona.screenshot({ path: path.join(ZRZUTY, '25-walka-2na2-w-trakcie.png') }); }
  const g = i % 2 ? F : T;
  await g.strona.bringToFront(); await g.strona.keyboard.press('Space'); await g.czekaj(150);
}
const fK = await F.K(), tK = await T.K();
ok(fK.flagi.pokonany_marek && tK.flagi.pokonany_marek, 'MAREK pokonany 2 na 2 – flaga u obu braci');
const pdPo = await T.strona.evaluate(() => window.KULFONY2.G.druzyna.map(m => m.pd));
ok(pdPo[0] > pdPrzed, 'Kulfon TYMKA dostał PD (' + pdPrzed + ' → ' + pdPo[0] + ')');
ok(await T.strona.evaluate(() => window.KULFONY2.scena === 'swiat') && await F.strona.evaluate(() => window.KULFONY2.scena === 'swiat'), 'po walce obaj wracają do świata');

// ---- wymiana Kulfonów: FRANEK daje KICAJKA, TYMEK daje ZARUSIA ----
await F.klikajA(); await T.klikajA();   // domknij rozmowy po walce
await T.teleport('droga', 6, 7); await F.teleport('droga', 5, 7); await F.czekaj(2500);
await F.az(() => window.KULFONY2.Online.lista().some(o => o.mapa === 'droga' && o.x === 6 && o.y === 7));   // FRANEK widzi już brata na nowym miejscu
await F.strona.evaluate(() => { window.KULFONY2.G.kier = 'right'; });
await F.strona.keyboard.press('Space'); await F.az(() => !!document.querySelector('.menu-poz'), 5000);
await F.strona.screenshot({ path: path.join(ZRZUTY, '26-przed-wymiana.png') });
await F.opcja('WYMIANA');
await F.az(() => /Którego Kulfona dajesz/.test(document.body.innerText)); await F.czekaj(300);   // bez tego strzałka ginęła i obaj dawali ŻARUSIA
await F.strona.keyboard.press('ArrowDown'); await F.az(() => /KICAJEK/.test((document.querySelector('.wybrana, .wybrany') || {}).textContent || ''), 1500); await F.strona.keyboard.press('Space'); await F.czekaj(1500);   // drugi Kulfon (KICAJEK)
await T.az(() => !!document.querySelector('.menu-poz')); await T.czekaj(300);
const propozycja = await T.strona.evaluate(() => (document.body.innerText.match(/proponuje wymianę: [^?]*\?/) || ['BRAK'])[0]);
await T.strona.screenshot({ path: path.join(ZRZUTY, '27-wymiana-tymek.png') });
ok(/KICAJEK/.test(propozycja), 'TYMEK widzi propozycję: ' + propozycja);
await T.strona.keyboard.press('Space'); await T.az(() => /Kogo dajesz za/.test(document.body.innerText)); await T.czekaj(300);   // WYBIERZ, KOGO DASZ
await T.strona.keyboard.press('Space'); await T.czekaj(1500);  // pierwszy (ZARUŚ)
// wynik czytamy od razu: dalsze klikanie spacji otwierało menu brata drugi raz i odwracało wymianę
await F.az(() => window.KULFONY2.G.druzyna.every(m => m.id === 'zarus')); await T.az(() => window.KULFONY2.G.druzyna.every(m => m.id === 'kicajek'));
const dF = await F.strona.evaluate(() => window.KULFONY2.G.druzyna.map(m => m.id)), dT = await T.strona.evaluate(() => window.KULFONY2.G.druzyna.map(m => m.id));
ok(dF.filter(x => x === 'zarus').length === 2 && !dF.includes('kicajek'), 'FRANEK po wymianie: ' + dF.join(', '));
ok(dT.filter(x => x === 'kicajek').length === 2 && !dT.includes('zarus'), 'TYMEK po wymianie: ' + dT.join(', '));

ok(bledyStrony.length === 0, 'brak błędów JavaScript' + (bledyStrony.length ? ': ' + bledyStrony.slice(0, 3).join(' | ') : ''));
await przegladarka.close(); serwer.close();
console.log(bledy ? `\nTEST ONLINE: ${bledy} BŁĘDÓW` : '\nTEST ONLINE: OK');
process.exit(bledy ? 1 : 0);
