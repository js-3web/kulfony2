// =====================================================================
// TEST TELEFONU – w przeglądarce udającej telefon (Playwright), prawdziwymi zdarzeniami dotyku:
//  • gra zajmuje cały ekran poziomo i pionowo, a okna nie chowają się pod gałką i przyciskami,
//  • gałka: ślizganie palca zmienia kierunek bez odrywania, tylko linie proste, menu,
//  • dwa palce naraz (gałka + A), pełny ekran na Androidzie i instrukcja na iPhonie.
// Zrzuty ekranu: node tests/e2e-telefon.mjs KATALOG
// =====================================================================
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const KORZEN = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), ZRZUTY = process.argv[2];
const TYPY = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const serwer = http.createServer((req, res) => {
  const p = path.join(KORZEN, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  const plik = p.endsWith('/') ? p + 'index.html' : p;
  if (!plik.startsWith(KORZEN) || !fs.existsSync(plik)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPY[path.extname(plik)] || 'application/octet-stream' }); fs.createReadStream(plik).pipe(res);
}).listen(0);
const URL_GRY = 'http://localhost:' + serwer.address().port + '/?siec=lokalna&konto=';

let bledy = 0;
const przegladarka = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
if (ZRZUTY) fs.mkdirSync(ZRZUTY, { recursive: true });

const pionowy = v => v.height > v.width;
async function telefon(nazwa, viewport, konto, iphone) {
  const ok = (w, opis) => { console.log((w ? '  ✓ ' : '  ✗ ') + '[' + nazwa + '] ' + opis); if (!w) bledy++; };
  const kontekst = await przegladarka.newContext({ viewport, hasTouch: true, isMobile: true, deviceScaleFactor: ZRZUTY ? 2 : 1 }), S = await kontekst.newPage();
  await S.addInitScript(() => localStorage.setItem('kulfony2_jakosc', 'niska'));   // bez karty graficznej wysoka jakość ledwo się rusza
  // iPhone: Safari nie ma pełnego ekranu dla stron, za to ma navigator.standalone
  if (iphone) await S.addInitScript(() => { for (const p of ['fullscreenEnabled', 'webkitFullscreenEnabled']) Object.defineProperty(document, p, { value: false }); Object.defineProperty(navigator, 'standalone', { value: false }); });
  const bledyStrony = []; S.on('pageerror', e => bledyStrony.push(e.message)); S.on('response', r => { if (r.status() === 404) bledyStrony.push('404 ' + r.url()); });
  const cdp = await kontekst.newCDPSession(S); if (iphone) await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: pionowy(viewport) ? { top: 59, bottom: 34 } : { left: 59, right: 59, bottom: 21 } });   // wycięcie na kamerę i pasek systemowy
  const czekaj = ms => S.waitForTimeout(ms);
  const zrzut = async n => { if (ZRZUTY) { await czekaj(500); await S.screenshot({ path: path.join(ZRZUTY, nazwa + '-' + n + '.png') }); } };
  const K = () => S.evaluate(() => { const k = window.KULFONY2; return k && k.G ? { mapa: k.G.mapa, x: k.G.x, y: k.G.y, kier: k.G.kier, zajety: k.zajety, okna: k.okna, idzie: k.idzie, scena: k.scena } : null; });
  const czekajNa = async (warunek, ms = 15000) => { for (const t = Date.now(); Date.now() - t < ms;) { const s = await K(); if (warunek(s)) return s; await czekaj(30); } return null; };
  const opis = s => s ? `${s.mapa} ${s.x},${s.y} ${s.kier}` : 'brak';
  const ramka = sel => S.evaluate(sel => { const e = [...document.querySelectorAll(sel)].pop(); if (!e) return null; const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, p: r.right, d: r.bottom, sx: r.left + r.width / 2, sy: r.top + r.height / 2, r: r.width / 2 }; }, sel);
  const zachodza = (a, b) => a && b && Math.min(a.p, b.p) - Math.max(a.l, b.l) > 1 && Math.min(a.d, b.d) - Math.max(a.t, b.t) > 1;
  // palce: id → [x, y]; każde wywołanie wysyła aktualny stan wszystkich palców
  const palce = new Map(), wyslij = type => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...palce].map(([id, [x, y]]) => ({ id, x, y })) });
  const poloz = async (id, x, y) => { palce.set(id, [x, y]); await wyslij('touchStart'); }, przesun = async (id, x, y) => { palce.set(id, [x, y]); await wyslij('touchMove'); }, podnies = async id => { palce.delete(id); await wyslij('touchEnd'); };
  const G = await (async () => { await S.goto(URL_GRY + konto); await S.waitForFunction(() => window.KULFONY2 && window.KULFONY2.okna, null, { timeout: 30000 }); return ramka('#galka'); })();
  const wychyl = (dx, dy) => [G.sx + dx * G.r, G.sy + dy * G.r];
  const stuknij = async sel => { const r = await ramka(sel); await poloz(5, r.sx, r.sy); await czekaj(40); await podnies(5); };
  const ustaw = async (mapa, x, y) => { await S.evaluate(([m, x, y]) => window.KULFONY2.teleport(m, x, y), [mapa, x, y]); await czekaj(300); };
  const bezOkien = async () => { for (let i = 0; i < 80; i++) { const s = await K(); if (s && !s.zajety && !s.okna) return s; await stuknij('#dotyk .a'); await czekaj(120); } return K(); };
  const okna = () => S.evaluate(() => [...document.querySelectorAll('#ui > *')].map(e => e.className));
  const okienkaWolne = async (sel, opis) => { const o = await ramka(sel), ster = await Promise.all(['#galka', '#dotyk .a', '#dotyk .b', '#dotyk .start'].map(ramka)); ok(o && !ster.some(s => zachodza(o, s)) && o.l >= 0 && o.p <= viewport.width && o.t >= 0 && o.d <= viewport.height, opis); };

  // ---- ekran ----
  const pion = pionowy(viewport), e = await ramka('#ekran');
  ok(e.l === 0 && e.t === 0 && e.p === viewport.width && (pion ? e.d > viewport.height * 0.68 : e.d === viewport.height), `obraz gry: ${Math.round(e.p - e.l)} × ${Math.round(e.d - e.t)} z ${viewport.width} × ${viewport.height}`);
  await okienkaWolne('.menu.tytulowe', 'menu tytułowe nie leży pod sterowaniem'); await zrzut('1-tytul');
  if (iphone) {
    await stuknij('#pelny-ekran'); await czekaj(200);
    ok(await S.evaluate(() => /Do ekranu głównego/.test(document.querySelector('.plansza')?.textContent || '')), 'iPhone: PEŁNY EKRAN pokazuje, jak dodać grę do ekranu głównego'); await zrzut('2-instrukcja');
    ok(await S.evaluate(() => { const p = document.querySelector('.plansza'); return !!p && p.scrollHeight <= p.clientHeight + 1; }), 'instrukcja mieści się na ekranie');
    await stuknij('#dotyk .a'); await czekaj(200); ok(!(await okna()).includes('plansza'), 'A zamyka instrukcję');
  }
  await stuknij('.menu.tytulowe .menu-poz:first-child'); await czekaj(300);
  if (!iphone) ok(await S.waitForFunction(() => !!document.fullscreenElement && document.getElementById('pelny-ekran').hidden, null, { timeout: 5000 }).catch(() => false), 'Android: pierwsze stuknięcie włącza pełny ekran, a przycisk znika');
  else ok(await S.evaluate(() => getComputedStyle(document.getElementById('pelny-ekran')).display === 'none' || !document.getElementById('tytul').hidden), 'iPhone: w grze przycisku nie ma');
  await czekajNa(s => s); await bezOkien();

  // ---- gałka: jeden palec, bez odrywania ----
  await ustaw('kulfonowo', 6, 7); await poloz(1, ...wychyl(0.8, 0)); let s = await czekajNa(s => s.x >= 9);
  ok(s && s.y === 7, 'gałka w prawo → idzie w prawo (' + opis(s) + ')');
  await przesun(1, ...wychyl(0.05, 0.9)); s = await czekajNa(s => s.y >= 9); ok(s && s.kier === 'down', 'palec zjeżdża w dół bez odrywania → skręca w dół (' + opis(s) + ')');
  await przesun(1, ...wychyl(-1.9, 0.1)); const x0 = (await K()).x; s = await czekajNa(s => s.x < x0); ok(!!s, 'palec wyjechał poza kółko w lewo → idzie w lewo (' + opis(s) + ')');
  await przesun(1, ...wychyl(0.02, 0.05)); await czekajNa(s => !s.idzie); s = await K(); await czekaj(400); let p = await K(); ok(p.x === s.x && p.y === s.y, 'palec na środku kółka → stoi');
  await podnies(1);
  // palec na skos (45°) i drgający wokół przekątnej: postać idzie jedną prostą, bez kroków po przekątnej i bez schodków
  await S.evaluate(() => { const k = window.KULFONY2; window.nagraj = () => { window.slad = []; window.sladBudzik = setInterval(() => { const t = k.G.x + ',' + k.G.y; if (window.slad.at(-1) !== t) window.slad.push(t); }, 5); }; });
  const slad = () => S.evaluate(() => { clearInterval(window.sladBudzik); return window.slad.map(t => t.split(',').map(Number)); }), tekst = t => t.map(p => p.join(',')).join(' → ');
  await ustaw('kulfonowo', 6, 12); await S.evaluate(() => window.nagraj()); await poloz(1, ...wychyl(0.65, 0.55));
  for (let i = 0; i < 12 && (await K()).x < 9; i++) { await przesun(1, ...(i % 2 ? wychyl(0.62, 0.58) : wychyl(0.55, 0.65))); await czekaj(120); }
  await czekajNa(s => s.x >= 9); let t = await slad(); ok(t.length >= 4 && t.every(p => p[1] === 12), 'palec na skos → idzie jedną prostą w prawo (' + tekst(t) + ')');
  await S.evaluate(() => window.nagraj()); await przesun(1, ...wychyl(0.2, 0.9)); await czekajNa(s => s.y >= 14); await podnies(1); await czekajNa(s => !s.idzie); t = await slad();
  ok(t.at(-1)[1] >= 14 && t.slice(1).every((p, i) => Math.abs(p[0] - t[i][0]) + Math.abs(p[1] - t[i][1]) === 1), 'palec wyraźnie w dół → skręca w dół, żaden krok nie idzie po przekątnej (' + tekst(t) + ')');
  s = await K(); await czekaj(400); p = await K(); ok(p.x === s.x && p.y === s.y, 'palec oderwany → stoi (' + opis(p) + ')');
  await czekajNa(s => !s.idzie); await ustaw('kulfonowo', 3, 7); await poloz(1, ...wychyl(0, -0.9)); s = await czekajNa(s => s.mapa === 'dom_gracza'); await podnies(1); ok(!!s, 'prosto w drzwi → wchodzi do domu');
  await czekajNa(s => !s.zajety);

  // ---- dwa palce: gałka trzymana, drugi palec na A ----
  await ustaw('kulfonowo', 5, 7); await poloz(1, ...wychyl(-0.9, 0)); await czekajNa(s => s.x === 3); await czekaj(300); await stuknij('#dotyk .a'); s = await czekajNa(s => s.okna, 5000);
  ok(!!s, 'gałka w stronę taty + A drugim palcem → rozmowa'); await okienkaWolne('.dymek', 'dymek nie leży pod sterowaniem'); await zrzut('3-rozmowa');
  await podnies(1); await bezOkien();

  // ---- menu gałką ----
  await S.evaluate(() => { const k = window.KULFONY2; for (const [i, l] of [['zarus', 12], ['chrumas', 20]]) k.dodajKulfona(i, l); });
  await ustaw('kulfonowo', 9, 7); await zrzut('4-swiat'); await stuknij('#dotyk .start'); await czekajNa(s => s.okna); await okienkaWolne('.menu.start', 'menu START nie leży pod sterowaniem');
  const wybrana = () => S.evaluate(() => [...document.querySelectorAll('.menu .menu-poz')].findIndex(e => e.classList.contains('wybrana')));
  const przed = await wybrana(); await poloz(1, ...wychyl(0, 0.9)); await czekaj(150); const po1 = await wybrana(); await czekaj(1100); const po2 = await wybrana(); await podnies(1);
  ok(przed === 0 && po1 === 1 && po2 >= 3, `gałka w dół przesuwa wybór, a przytrzymana przewija dalej (${przed} → ${po1} → ${po2})`); await zrzut('5-start');
  await S.evaluate(() => { [...document.querySelectorAll('.menu .menu-poz')].find(e => e.textContent === 'KULFONY').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); });
  await czekaj(300); await okienkaWolne('.panel', 'ekran KULFONY nie leży pod sterowaniem'); await zrzut('6-kulfony'); await stuknij('#dotyk .b'); await czekaj(200);
  for (const [i, co] of ['MAPA', 'KULFODEKS', 'OPCJE'].entries()) {
    await S.evaluate(co => { [...document.querySelectorAll('.menu .menu-poz')].find(e => e.textContent === co).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); }, co); await czekaj(400); await zrzut('7' + 'abc'[i] + '-' + co.toLowerCase());
    if (co === 'OPCJE') ok(await S.evaluate(() => /PEŁNY EKRAN/.test(document.querySelector('.menu.szerokie').textContent)), 'OPCJE mają PEŁNY EKRAN');
    await stuknij('#dotyk .b'); await czekaj(250);
  }
  await stuknij('#dotyk .b'); await czekajNa(s => !s.zajety);

  // ---- walka: cały HUD i menu widoczne, Kulfony w kadrze ----
  await S.evaluate(() => window.KULFONY2.ustawLosowanie(() => 0.01)); await ustaw('droga', 3, 2); await poloz(1, ...wychyl(0.9, 0)); s = await czekajNa(s => s.scena === 'walka'); await podnies(1);
  await S.evaluate(() => window.KULFONY2.ustawLosowanie(() => 0.5)); ok(!!s, 'spotkanie w trawie → walka');
  for (let i = 0; i < 60 && !(await S.evaluate(() => !!document.querySelector('.menu.w-walce'))); i++) { await stuknij('#dotyk .a'); await czekaj(200); }
  await czekaj(400); await okienkaWolne('.menu.w-walce', 'menu walki nie leży pod sterowaniem'); await okienkaWolne('#hud-e', 'pasek przeciwnika widać'); await okienkaWolne('#hud-p', 'pasek mojego Kulfona widać');
  ok(!zachodza(await ramka('#hud-p'), await ramka('.menu.w-walce')), 'pasek nie zachodzi na menu walki'); await zrzut('8-walka');

  ok(bledyStrony.length === 0, 'brak błędów' + (bledyStrony.length ? ': ' + bledyStrony.slice(0, 3).join(' | ') : ''));
  await kontekst.close();
}

console.log('KULFONY 2 – test telefonu');
const TELEFONY = [['iphone-poziomo', { width: 852, height: 393 }, 'franek', true], ['android-pionowo', { width: 390, height: 763 }, 'tymek', false], ['tablet-poziomo', { width: 1024, height: 768 }, 'franek', false]];
await Promise.all(TELEFONY.map(t => telefon(...t)));
await przegladarka.close(); serwer.close();
console.log(bledy ? `\nTEST TELEFONU: ${bledy} BŁĘDÓW` : '\nTEST TELEFONU: OK');
process.exit(bledy ? 1 : 0);
