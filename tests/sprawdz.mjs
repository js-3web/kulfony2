// Wszystkie szybkie testy naraz:  node tests/sprawdz.mjs   (z --e2e także test w przeglądarce)
import { execFileSync } from 'node:child_process';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const pliki = [];
(function szukaj(k) { for (const f of readdirSync(k)) { const p = join(k, f); if (statSync(p).isDirectory()) szukaj(p); else if (/\.(m?js)$/.test(f)) pliki.push(p); } })('src');
for (const f of readdirSync('tests')) if (/\.(m?js)$/.test(f)) pliki.push(join('tests', f));
const uruchom = (opis, args) => { console.log('\n▶ ' + opis); execFileSync(process.execPath, args, { stdio: 'inherit' }); };
for (const p of pliki) execFileSync(process.execPath, ['--check', p], { stdio: 'inherit' });
console.log('▶ node --check: ' + pliki.length + ' plików bez błędów składni');
uruchom('walidator map', ['tests/walidator-map.mjs']);
uruchom('testy logiki', ['--test', '--test-reporter=spec', 'tests/logika.test.mjs']);
if (process.argv.includes('--e2e')) { uruchom('test w przeglądarce', ['tests/e2e.mjs']); uruchom('Zarzecze w przeglądarce', ['tests/e2e-zarzecze.mjs']); uruchom('Hrubieszawa w przeglądarce', ['tests/e2e-hrubieszawa.mjs']); uruchom('Wulkanowo w przeglądarce', ['tests/e2e-wulkanowo.mjs']); uruchom('Mroźnica w przeglądarce', ['tests/e2e-mroznica.mjs']); uruchom('Orle Szczyty w przeglądarce', ['tests/e2e-szczyty.mjs']); uruchom('Liga w przeglądarce', ['tests/e2e-liga.mjs']); uruchom('gra po finale w przeglądarce', ['tests/e2e-po-finale.mjs']); uruchom('test gry online (3 karty)', ['tests/e2e-online.mjs']); uruchom('funkcje taty w przeglądarce', ['tests/e2e-tata.mjs']); uruchom('zagadka z CHRUMASEM w przeglądarce', ['tests/e2e-chrumas.mjs']); uruchom('legowisko upiornej świnki w przeglądarce', ['tests/e2e-upiorne.mjs']); uruchom('TYRANOKULFOS i mama Ania w przeglądarce', ['tests/e2e-tyranokulfos.mjs']); uruchom('babcia Jola i NERO w przeglądarce', ['tests/e2e-jola.mjs']); uruchom('MILUCH Franka w przeglądarce', ['tests/e2e-miluch.mjs']); uruchom('poprawki z przeglądu (Czempion 2 na 2, przywołanie, zapis)', ['tests/e2e-poprawki.mjs']); uruchom('reszta przeglądu (pamięć karty, pad, wymiana, CO DALEJ?)', ['tests/e2e-drobne.mjs']); uruchom('mapa świata w menu START', ['tests/e2e-mapa.mjs']); uruchom('lista zmian po aktualizacji', ['tests/e2e-zmiany.mjs']); uruchom('walki online 2.17 (dzikie 2 na 2, pojedynek)', ['tests/e2e-walki-online.mjs']); uruchom('szukanie ukrytych przedmiotów', ['tests/e2e-schowki.mjs']); uruchom('ścieżki i przejścia między mapami', ['tests/e2e-przejscia.mjs']); uruchom('ruchy popisowe (wielkie animacje)', ['tests/e2e-ruchy.mjs']); uruchom('tła walk zgodne z terenem', ['tests/e2e-areny.mjs']); uruchom('sterowanie myszką', ['tests/e2e-mysz.mjs']); uruchom('lina awaryjna i przedmioty trzymane', ['tests/e2e-przedmioty.mjs']); uruchom('pogoda i pory dnia', ['tests/e2e-pogoda.mjs']); uruchom('miejsca z nagrodami', ['tests/e2e-miejsca.mjs']); }
console.log('\nWSZYSTKO OK');
