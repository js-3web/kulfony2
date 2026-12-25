// =====================================================================
// TEST MUZYKI w prawdziwej grze: gra dźwięk po pierwszym klawiszu, zmiana krainy zmienia instrumenty bez przerywania melodii,
// zmiana piosenki ucisza starą, a wyciszenie (M) naprawdę wycisza.
// Uruchom:  node tests/e2e-muzyka.mjs   (ok. 1 min)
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
const zapis = { wersja: 1, imie: 'FRANEK', mapa: 'kulfonowo', x: 9, y: 9, druzyna: [{ id: 'zarus', lvl: 12 }], flagi: { starter: 'zarus' }, czasGry: 3600, zapisano: 1, zmiany: '99.0.0' };
const s = await kontekst.newPage();
s.on('pageerror', e => bledyStrony.push(e.message));
const czekaj = ms => s.waitForTimeout(ms);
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


console.log('KULFONY 2 – test MUZYKI');
await s.goto(URL_GRY); await s.evaluate(([k, d]) => { localStorage.setItem('kulfony2_jakosc', 'niska'); localStorage.setItem(k, JSON.stringify(d)); }, [KLUCZ, zapis]);
await wejdz('', 'GRA BEZ INTERNETU', 'FRANEK');
await s.evaluate(async () => {   // podsłuch: jak głośno jest na wyjściu i jakie instrumenty zostały zlecone
  const D = window.D = (await import('./src/dzwiek.js')).Dzwiek, a = window.ucho = D.ac.createAnalyser(); a.fftSize = 32768; D.glosnosc.connect(a);
  window.glosno = () => { const d = new Float32Array(a.fftSize); a.getFloatTimeDomainData(d); return Math.sqrt(d.reduce((x, y) => x + y * y, 0) / d.length); };
  window.grali = new Set(); const stare = D.orkiestra.graj; D.orkiestra.graj = function (sz, i) { window.grali.add(i); return stare.apply(this, arguments); };
});
const muzyka = () => s.evaluate(() => ({ teraz: D.teraz, miejsce: D.miejsce, glosno: glosno(), grali: [...grali], t0: D.sek && D.sek.t0, nr: D.sek && D.sek.nr }));
const idz = (mapa, x, y) => s.evaluate(([m, x, y]) => { grali.clear(); window.KULFONY2.teleport(m, x, y); }, [mapa, x, y]);

await czekaj(3000); let m = await muzyka();
ok(m.teraz === 'miasto' && m.miejsce === 'laka' && m.glosno > 0.01, 'KULFONOWO: gra „miasto” (głośność ' + m.glosno.toFixed(3) + ')');
await idz('droga', 5, 5); await czekaj(3000); m = await muzyka(); const przed = m;
ok(m.teraz === 'droga' && m.grali.includes('gitara') && !m.grali.includes('dzwonki'), 'droga: ' + m.grali.join(', '));
await idz('przelecz', 5, 5); await czekaj(3000); m = await muzyka();
ok(m.teraz === 'droga' && m.miejsce === 'snieg' && m.grali.includes('dzwonki') && !m.grali.includes('gitara'), 'śnieg: ' + m.grali.join(', '));
ok(m.glosno > 0.01 && (m.nr !== przed.nr || Math.abs(m.t0 - przed.t0) < 1), 'melodia gra dalej, nie zaczyna się od nowa');
await s.evaluate(() => { D.graj('trener'); }); await czekaj(2500); m = await muzyka();
ok(m.teraz === 'trener' && m.grali.includes('smyczek'), 'walka z trenerem: ' + m.grali.join(', '));
await s.evaluate(() => D.przelacz()); await czekaj(1200); m = await muzyka(); ok(m.glosno < 1e-4, 'wyciszenie działa');
await s.evaluate(() => { D.przelacz(); D.graj('wygrana'); }); await czekaj(6500); m = await muzyka();
ok(m.glosno < 0.002 && m.teraz === 'wygrana', 'fanfara gra raz i cichnie (' + m.glosno.toFixed(4) + ')');
ok(!bledyStrony.length, 'bez błędów na stronie' + (bledyStrony.length ? ': ' + bledyStrony.join(' | ') : ''));

await przegladarka.close(); serwer.close();
console.log(bledy ? '\nBŁĘDY: ' + bledy : '\nMUZYKA OK'); process.exit(bledy ? 1 : 0);
