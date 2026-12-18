// =====================================================================
// TEST MAPY ŚWIATA (2.16.0) – w przeglądarce (Playwright): menu START → MAPA
// pokazuje tylko odwiedzone miejsca, ??? obok nich i gwiazdkę tam, gdzie gracz.
// Zrzuty ekranu: tests/zrzuty/mapa-*.png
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
  const K = () => strona.evaluate(() => { const k = window.KULFONY2; return k && k.G ? { mapa: k.G.mapa, x: k.G.x, y: k.G.y, zajety: k.zajety, okna: k.okna, idzie: k.idzie, plecak: k.G.plecak, imie: k.G.imie, flagi: k.G.flagi, kier: k.G.kier } : null; });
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


console.log('KULFONY 2 – test MAPY ŚWIATA (2.16.0)');
const F = gracz(await kontekst.newPage());
await F.start('franek');
const strona = F.strona;
const menuOtwarte = () => strona.evaluate(() => !!document.querySelector('.menu-poz.wybrana'));
const otworzMape = async () => {
  await F.klikajA();
  for (let i = 0; i < 5 && !(await menuOtwarte()); i++) { await strona.keyboard.press('Enter'); await F.czekaj(500); }
  await F.opcja('MAPA'); await F.czekaj(400);
};
const naMapie = () => strona.evaluate(() => { const s = document.querySelector('svg.mapa-swiata'); return s && {
  byl: [...s.querySelectorAll('.miejsce:not(.nieznane)')].map(g => g.dataset.id),
  nieznane: [...s.querySelectorAll('.miejsce.nieznane')].map(g => g.dataset.id),
  ja: (s.querySelector('.miejsce.ja') || {}).dataset?.id, gdzie: document.querySelector('.plansza.mapa .gdzie').textContent }; });

// 1. nowa gra: tylko Kulfonowo i ??? obok
await F.teleport('kulfonowo', 9, 9); await F.czekaj(600);
await otworzMape();
let m = await naMapie();
ok(m && m.byl.join() === 'kulfonowo', 'na początku na mapie jest tylko KULFONOWO (' + (m && m.byl) + ')');
ok(m && m.nieznane.join() === 'droga', 'obok niego ??? – DROGA jeszcze nieodkryta');
ok(m && m.ja === 'kulfonowo', 'gwiazdka TY w Kulfonowie');
await strona.screenshot({ path: path.join(ZRZUTY, 'mapa-1-poczatek.png') });
await strona.keyboard.press('Space'); await F.czekaj(400);
ok(!(await naMapie()), 'A zamyka mapę');
await F.klikajA();

// 2. po przejściu drogi: nowe miejsca dopisują się same, w Kulfocentrum gwiazdka na mieście
await F.teleport('droga', 5, 7); await F.czekaj(600);
await F.teleport('radzyniowo', 5, 9); await F.czekaj(600);
await F.teleport('warsztat', 5, 5); await F.czekaj(600);
await otworzMape();
m = await naMapie();
ok(m && ['kulfonowo', 'droga', 'radzyniowo'].every(id => m.byl.includes(id)), 'odwiedzone: Kulfonowo, Droga, Radzyniowo');
ok(m && m.nieznane.includes('trzcinowy') && !m.byl.includes('zbozyce') && !m.nieznane.includes('zbozyce'), 'za rzeką tylko ???, dalej nic');
ok(m && m.ja === 'radzyniowo' && m.gdzie.includes('WARSZTAT'), 'w warsztacie gwiazdka na Radzyniowie, napis: ' + (m && m.gdzie));
await strona.keyboard.press('Escape'); await F.czekaj(400);
ok(!(await naMapie()), 'B (Esc) też zamyka mapę');
await F.klikajA();

// 3. daleko w grze (zrzut ekranu całej mapy)
await strona.evaluate(() => { const G = window.KULFONY2.G; for (const id of ['trzcinowy', 'zbozyce', 'wawoz', 'skalkowo', 'nadmorski', 'portowo', 'rejs', 'wyspa', 'szosa', 'srodmiescie', 'park', 'fabryczna', 'pustkowia', 'wulkanowo', 'kaldera', 'przelecz']) G.odwiedzone[id] = 1; });
await F.teleport('mroznica', 5, 8); await F.czekaj(600);
await otworzMape();
m = await naMapie();
ok(m && m.ja === 'mroznica' && m.nieznane.includes('orle_szczyty') && m.nieznane.includes('chrumasowa_sciezka'), 'gra w połowie: gwiazdka w Mroźnicy, ??? na Orlich Szczytach i Chrumasowej Ścieżce');
await strona.screenshot({ path: path.join(ZRZUTY, 'mapa-2-polowa-gry.png') });
await strona.keyboard.press('Space'); await F.czekaj(300); await F.klikajA();

// 4. zapis pamięta odwiedzone
await F.klikajA();
for (let i = 0; i < 5 && !(await menuOtwarte()); i++) { await strona.keyboard.press('Enter'); await F.czekaj(500); }
await F.opcja('ZAPISZ'); await F.klikajA(); await F.czekaj(2500);   // menu START → ZAPISZ (konto testowe trzyma „chmurę” w localStorage)
const zap = await strona.evaluate(() => { const s = localStorage.getItem('kulfony2_chmura_test:franek'); if (!s) return -1; const d = JSON.parse(s); const g = d.dane || d.stan || d; return Object.keys((g && g.odwiedzone) || {}).length; });
ok(zap >= 18, 'zapis gry zawiera odwiedzone miejsca (' + zap + ')');

ok(!bledyStrony.length, 'brak błędów na stronie' + (bledyStrony.length ? ': ' + bledyStrony.join(' | ') : ''));
await przegladarka.close(); serwer.close();
console.log(bledy ? '\n✗ BŁĘDY: ' + bledy : '\nMAPA ŚWIATA OK');
process.exit(bledy ? 1 : 0);
