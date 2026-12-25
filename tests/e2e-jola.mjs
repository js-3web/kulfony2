// =====================================================================
// TEST SCENY Z BABCIĄ JOLĄ I NERO W PRZEGLĄDARCE (2.23)
//   wejście na DROGĘ ZWYCIĘZCÓW → babcia z pieskiem → atak LABRAPIESŁA → STRACH I PANIKA → wchodzi drużyna gracza
//   → nagroda → babcia odchodzi z NERO na rękach → STAROŻYTNA KULFOKULA: gra pyta przed rzutem i łapie TYRANOKULFOSA.
// Uruchom:  node tests/e2e-jola.mjs     (SKALA=2 – ostrzejsze zrzuty)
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
const strona = await przegladarka.newPage({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: +process.env.SKALA || 1 });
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

const opcja = tekst => strona.locator('.menu-poz', { hasText: tekst }).last();
// klika opcję menu; dopóki żadnego menu nie ma, przewija dymki spacją
async function kliknij(tekst) {
  for (let i = 0; i < 80; i++) {
    if (await opcja(tekst).isVisible()) { await opcja(tekst).dispatchEvent('pointerdown'); await czekaj(350); return true; }
    if (!(await strona.locator('.menu-poz').first().isVisible().catch(() => false))) await strona.keyboard.press('Space');
    await czekaj(150);
  }
  throw new Error('Nie ma opcji ' + tekst);
}
// spacja, aż na ekranie pojawi się tekst; przed każdą spacją czeka, aż bieżące zdanie się dopisze (litery pojawiają się po kolei)
async function spacjaDo(re, razy = 40) {
  const jest = async () => re.test(await strona.evaluate(() => document.body.innerText));
  for (let i = 0; i < razy; i++) {
    for (let j = 0, bylo = ''; j < 40; j++) { if (await jest()) return true; const t = await strona.evaluate(() => document.body.innerText); if (t === bylo && j > 3) break; bylo = t; await czekaj(70); }
    if (!(await strona.locator('.menu-poz').first().isVisible().catch(() => false))) await strona.keyboard.press('Space'); await czekaj(60);
  }
  return false;
}

// klika A (pierwsza opcja: WALCZ, pierwszy ruch), aż walka się skończy i wróci mapa – dalej już nie klika, żeby nie przewinąć rozmowy
async function walczDoKonca(maks = 500) { for (let i = 0; i < maks; i++) { if ((await K()).scena === 'swiat') return true; await strona.keyboard.press('Space'); await czekaj(100); } return false; }

console.log('KULFONY 2 – babcia Jola i NERO w przeglądarce');
await strona.goto(URL_GRY);
await strona.waitForFunction(() => window.KULFONY2 && window.KULFONY2.okna, null, { timeout: 30000 });
await klawisz('ArrowDown'); await klawisz('Space', 1, 300); await klawisz('Space'); await strona.waitForSelector('#imie-forma:not([hidden])');
await strona.fill('#imie', 'TYMEK'); await strona.click('#imie-forma button[type=submit]');
await strona.waitForFunction(() => window.KULFONY2.G);
await klikajA();
await strona.evaluate(() => { const k = window.KULFONY2; k.dodajKulfona('wydrokrol', 62); k.dodajKulfona('wielokulfonos', 50); Object.assign(k.G.flagi, { starter: 'wydrus', lab_zamkniety: 1, tyrano_spotkany: 1, pokonany_klonowski: 1 }); k.G.kd = 19; k.G.druzyna[0].ruchy = [{ id: 'tsunami', pp: 5 }]; k.ustawLosowanie(() => 0.5);
  const s = k.scena3d, org = s.polecenie; window.__ataki = []; s.polecenie = (typ, d) => { if (typ === 'atak') window.__ataki.push(d.ruch); return org(typ, d); }; });
const doAtaku = async id => { for (let i = 0; i < 300; i++) { if ((await strona.evaluate(() => window.__ataki)).includes(id)) return true; if (i % 12 === 11) await strona.keyboard.press('Space'); await czekaj(100); } return false; };

// --- 1. spotkanie ---
await strona.evaluate(() => window.KULFONY2.scena3d.pogoda.wymus({ rodzaj: 'slonce', godzina: 12 }));   // zawsze słoneczne południe – zrzuty nie zależą od pory dnia w grze
await teleport('droga_zwyciezcow', 0, 20); await czekaj(1500);
let s = await K(); for (let i = 0; i < 5 && !s.zajety; i++) s = await krok('right', 1);
ok(s.zajety && s.x === 3, 'scena zaczyna się trzy kroki za wejściem (' + s.x + ',' + s.y + ')');
await czekaj(1500); await zrzut('j01-nadchodzi');
for (let i = 0; i < 6 && !await czekajNaTekst(/nim kupy/); i++);   // babcia najpierw podchodzi – nie klikamy, żeby nie przewinąć jej słów
ok(/zebrać po nim\s+kupy/.test(await strona.evaluate(() => document.body.innerText)), 'babcia prosi o pomoc'); await zrzut('j02-spotkanie');
ok((await strona.evaluate(() => window.KULFONY2.info())).wywolania <= 80, 'scena w budżecie rysowania');
await kliknij('JASNE, BABCIU!'); ok(await spacjaDo(/HAU! HAU! HAU!/), 'rozmowę przerywa szczekanie'); await strona.keyboard.press('Space');
await czekaj(150); await strona.keyboard.press('Space'); await czekaj(900); await zrzut('j03-pedzi');
ok(await spacjaDo(/pędzi prosto na NERO/, 60), 'LABRAPIESEŁ atakuje'); await zrzut('j04-labrapiesel');

// --- 2. walka: najpierw NERO, potem gracz ---
ok(await doAtaku('szczek'), 'walka się zaczyna, LABRAPIESEŁ szczeka'); await czekaj(500); await zrzut('j05-szczek');
ok(await doAtaku('panika'), 'NERO używa STRACH I PANIKA'); for (let i = 0; i < 4; i++) { await czekaj(350); await zrzut('j06-panika' + i); }
ok(await spacjaDo(/pomóż mojemu Nerusiowi/), 'babcia woła o pomoc'); await zrzut('j07-wolanie');
ok(await spacjaDo(/Naprzód, WYDROKRÓL/), 'do tej samej walki wchodzi drużyna gracza'); await czekaj(500); await zrzut('j08-gracz');
await kliknij('UCIEKAJ'); ok(await spacjaDo(/Nie możesz zostawić NERO/), 'nie można uciec');
await kliknij('WALCZ');   // menu pamięta ostatni wybór (UCIEKAJ), więc raz klikamy WALCZ
await walczDoKonca(); ok(await czekajNaTekst(/podkula ogon/), 'wygrana, LABRAPIESEŁ ucieka'); await zrzut('j09-ucieka');

// --- 3. nagroda i pożegnanie ---
ok(await spacjaDo(/kup sobie coś ładnego/), 'pieniądze'); await zrzut('j10-pieniadze');
ok(await spacjaDo(/prababcia JADZIA/), 'opowieść o kuli'); ok(await spacjaDo(/STAROŻYTNĄ KULFOKULĘ/), 'STAROŻYTNA KULFOKULA'); await zrzut('j11-kula');
ok(await spacjaDo(/na rączki/, 60), 'NERO na rękach'); await zrzut('j12-na-rekach');
await spacjaDo(/wpadnij na obiad/); await strona.keyboard.press('Space'); await czekaj(200); await strona.keyboard.press('Space'); await czekaj(900); await zrzut('j13-odchodzi');
await klikajA(); s = await K();
ok(!s.zajety && s.mapa === 'droga_zwyciezcow' && s.flagi.jola_nagroda && s.plecak.starozytna === 1, 'gracz idzie dalej z kulą w plecaku');
ok(await strona.evaluate(() => window.KULFONY2.G.kd) === 5019, 'dostał 5000 KD');
await krok('right', 1); await krok('left', 1); s = await K(); ok(!s.zajety, 'scena się nie powtarza');

// --- 4. kula w akcji: pyta, a potem łapie najsilniejszą legendę z pełnym PŻ ---
await strona.evaluate(() => window.KULFONY2.ustawLosowanie(() => 0.99)); await teleport('dolina_tyrana', 11, 7); await czekaj(1200); await strona.keyboard.press('ArrowUp'); await czekaj(300); await strona.keyboard.press('Space');
await kliknij('WALCZ!'); await kliknij('PLECAK'); await zrzut('j14-plecak'); await kliknij('STAROŻYTNA'); ok(await spacjaDo(/To jedyna STAROŻYTNA/), 'gra pyta przed rzutem'); await zrzut('j15-pytanie');
await kliknij('TAK, RZUCAM!'); ok(await spacjaDo(/TYRANOKULFOS został złapany/, 80), 'TYRANOKULFOS złapany za pierwszym razem'); await klikajA(); s = await K(); ok(s.plecak.starozytna === 0, 'kula zużyta');

const zapisaneBledy = await strona.evaluate(() => localStorage.getItem('kulfony2_bledy'));
ok(!zapisaneBledy, 'gra nie zapisała żadnego błędu' + (zapisaneBledy ? ': ' + zapisaneBledy.slice(0, 300) : ''));
ok(bledyStrony.length === 0, 'brak błędów JavaScript na stronie' + (bledyStrony.length ? ': ' + bledyStrony.slice(0, 3).join(' | ') : ''));
await przegladarka.close(); serwer.close();
console.log(bledy ? `\nTEST BABCI JOLI: ${bledy} BŁĘDÓW` : '\nTEST BABCI JOLI: OK');
process.exit(bledy ? 1 : 0);
