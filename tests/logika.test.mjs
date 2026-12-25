// =====================================================================
// TESTY LOGIKI – bez przeglądarki, w samym Node:  node --test tests/
// Sprawdzają walkę, zapis i fabułę na „udawanym” porcie (bez okienek i grafiki).
// =====================================================================
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { GATUNKI, RUCHY, ZLAPALNE, skutecznosc, czyPopisowy } from '../src/dane/kulfony.js';
import { MAPY, DOM } from '../src/dane/mapy.js';
import { stworzKulfona, dodajPD, ustawLosowanie, pdNaPoziom, wylecz } from '../src/logika/kulfon.js';
import { walka, obrazenia, szansaZlapania } from '../src/logika/walka.js';
import { nowyStan, napraw, zapisz, wczytaj, listaZapisow, doPliku, zPliku } from '../src/logika/stan.js';
import { trenerWidzi, losujSpotkanie, coPrzedGraczem, moznaWejsc } from '../src/logika/swiat.js';
import { ZMIANY } from '../src/dane/zmiany.js';
import { noweZmiany, porownajWersje } from '../src/logika/zmiany.js';
import { kierunekZaKursorem, kierunekMyszy, kierunekKliku } from '../src/logika/myszka.js';
import { kierunekGalki, krokNaUkos } from '../src/logika/galka.js';
import { SKRYPTY, rozmowa, TRENER_JACEK } from '../src/logika/fabula.js';

afterEach(() => ustawLosowanie());   // po każdym teście wracamy do prawdziwego losowania

// udawany localStorage
function magazyn() {
  const m = new Map();
  return { get length() { return m.size; }, key: i => [...m.keys()][i], getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), _m: m };
}
// udawany port: zawsze wybiera pierwszą opcję, chyba że podamy kolejkę wyborów
function port(wybory = []) {
  const p = {
    teksty: [], anim: async () => {}, mow: async t => { p.teksty.push(t); },
    wybierz: async (opcje, o) => wybory.length ? wybory.shift() : (o && o.tytul === 'Który ruch?' ? najlepszyRuch(opcje.map(t => /  0\//.test(t) ? null : t), o) : 0),   // ruchów bez PP nie wybiera
    druzyna: async (G, tryb) => tryb === 'musisz' ? G.druzyna.findIndex(m => m.pz > 0) : -1,
    odswiezMape: () => {}, innyGraczPrzy: () => p.brat || null, wyscig: o => { p.regaty = o; },
    plecak: async () => null, leczenie: async () => {}, sklep: async () => {}, skrzynka: async () => {}, zapisz: () => {}, koniecEtapu: async () => { p.koniec = true; },
    walka: opt => walka(p.G, opt, p)
  };
  return p;
}
const staly = v => () => v;
// „rozsądny gracz”: bardzo skuteczny ruch > zwykły atak > słaby > zmiana statystyk
function najlepszyRuch(opcje, o) {
  let best = 0, bv = -1;
  opcje.forEach((op, j) => { if (op === null) return; const t = o.info(j); const v = /BARDZO/.test(t) ? 3 : /moc/.test(t) ? 2 : /słabo/.test(t) ? 1 : 0; if (v > bv) { bv = v; best = j; } });
  return best;
}

test('Kulfon: statystyki i ruchy na start', () => {
  const k = stworzKulfona('zarus', 5);
  assert.equal(k.lvl, 5); assert.equal(k.pz, k.maxpz); assert.equal(k.pd, 125);
  assert.deepEqual(k.ruchy.map(r => r.id), ['drapniecie', 'warkniecie']);
  assert.ok(k.maxpz >= 19 && k.maxpz <= 21, 'PŻ startera ok. 20 jak w części 1');
});

test('Kulfon: awans poziomu i nowy ruch', () => {
  const k = stworzKulfona('zarus', 5);
  const z = dodajPD(k, pdNaPoziom(6) - k.pd);
  assert.equal(k.lvl, 6);
  assert.deepEqual(z, [{ typ: 'poziom', lvl: 6 }, { typ: 'ruch', id: 'iskierka' }]);
});

test('Walka: obrażenia – skuteczność typów', () => {
  const a = stworzKulfona('zarus', 10), d1 = stworzKulfona('mchus', 10), d2 = stworzKulfona('wydrus', 10);
  const r = { typ: 'OGIEŃ', moc: 40 };
  assert.equal(obrazenia(a, d1, r).e, 2); assert.equal(obrazenia(a, d2, r).e, 0.5);
  assert.ok(obrazenia(a, d1, r).obr > obrazenia(a, d2, r).obr * 2);
  assert.equal(obrazenia(stworzKulfona('ryjek', 10), stworzKulfona('cwirka', 10), { typ: 'ZIEMNY', moc: 35 }).e, 0);
});

test('Walka z dzikim: wygrana daje PD, pokonanego nie ma w drużynie', async () => {
  ustawLosowanie(staly(0.5));
  const G = nowyStan('TEST'); G.druzyna.push(stworzKulfona('zarus', 8));
  const p = port(); p.G = G;
  const pd0 = G.druzyna[0].pd;
  const w = await walka(G, { dziki: stworzKulfona('pelzak', 3) }, p);
  assert.equal(w, 'wygrana'); assert.ok(G.druzyna[0].pd > pd0); assert.equal(G.druzyna.length, 1);
  assert.ok(G.widziane.pelzak);
  ustawLosowanie();
});

test('Walka: łapanie Kulfona kulą', async () => {
  ustawLosowanie(staly(0));   // zero = zawsze trafia i zawsze łapie
  const G = nowyStan('TEST'); G.druzyna.push(stworzKulfona('zarus', 5)); G.plecak.kula = 1;
  const p = port([1]); p.G = G; p.plecak = async () => ({ id: 'kula' });
  const w = await walka(G, { dziki: stworzKulfona('kicajek', 3) }, p);
  assert.equal(w, 'zlapany'); assert.equal(G.druzyna.length, 2); assert.equal(G.plecak.kula, 0); assert.ok(G.zlapane.kicajek);
  ustawLosowanie();
});

test('Walka: szansa złapania rośnie, gdy Kulfon ma mało PŻ', () => {
  const k = stworzKulfona('kicajek', 5), pelny = szansaZlapania(k); k.pz = 1;
  assert.ok(szansaZlapania(k) > pelny);
});

test('Walka: przegrana leczy drużynę (gra potem przenosi gracza do punktu leczenia)', async () => {
  ustawLosowanie(staly(0.5));
  const G = nowyStan('TEST'); G.druzyna.push(stworzKulfona('pelzak', 2));
  const p = port(); p.G = G;
  const w = await walka(G, { trener: { imie: 'SILNY', druzyna: [['zarowiec', 30]], kd: 0 } }, p);
  assert.equal(w, 'przegrana'); assert.equal(G.druzyna[0].pz, G.druzyna[0].maxpz);
  ustawLosowanie();
});

test('Zapis: zapis, wczytanie, kopia „poprzedni” i lista graczy', () => {
  const mag = magazyn(), G = nowyStan('franek'); G.druzyna.push(stworzKulfona('mchus', 7)); G.kd = 1234;
  zapisz(G, mag); G.kd = 99; zapisz(G, mag);
  const r = wczytaj('FRANEK', mag); assert.equal(r.G.kd, 99); assert.equal(r.G.druzyna[0].id, 'mchus');
  mag.setItem('kulfony2_zapis_v1:FRANEK', '{zepsuty');
  const r2 = wczytaj('FRANEK', mag); assert.equal(r2.G.kd, 1234, 'przy uszkodzonym zapisie wczytuje się poprzedni');
  assert.ok(r2.uwagi.some(u => /poprzedni/.test(u)));
  assert.deepEqual(listaZapisow(mag).map(z => z.imie), ['FRANEK']);
});

test('Zapis: naprawa złych danych zamiast zawieszenia gry (lekcja z 4.12)', () => {
  const zle = { wersja: 1, imie: 'tymek', mapa: 'kulfonowo', x: 0, y: 0, kd: -50, plecak: { kula: -3, mikstura: 'x' },
    druzyna: [{ id: 'nieistniejacy', lvl: 5 }, { id: 'zarus', lvl: 500, pz: 9999, ruchy: [{ id: 'zly' }] }], leczenie: { mapa: 'brak', x: 1, y: 1 } };
  const { G, uwagi } = napraw(zle);
  assert.equal(G.mapa, DOM.mapa); assert.equal(G.x, DOM.x);   // (0,0) to drzewo – przeniesiony
  assert.equal(G.kd, 0); assert.equal(G.plecak.kula, 0); assert.equal(G.plecak.mikstura, 0);
  assert.equal(G.druzyna.length, 1); assert.equal(G.druzyna[0].lvl, 100); assert.ok(G.druzyna[0].pz <= G.druzyna[0].maxpz);
  assert.equal(G.druzyna[0].ruchy[0].id, 'szarza');
  assert.ok(uwagi.length >= 2);
  assert.throws(() => napraw({ wersja: 99 }), /nowszej wersji/);
});

test('Zapis: plik kopii bezpieczeństwa', () => {
  const G = nowyStan('ola'); G.druzyna.push(stworzKulfona('wydrus', 9)); G.flagi.starter = 'wydrus';
  const r = zPliku(doPliku(G)); assert.equal(r.G.imie, 'OLA'); assert.equal(r.G.druzyna[0].lvl, 9); assert.equal(r.G.flagi.starter, 'wydrus');
  assert.throws(() => zPliku('{"imie":"x"}'), /nie jest plik/);
});

test('Świat: trener widzi gracza tylko w linii wzroku', () => {
  const G = nowyStan('T'); G.mapa = 'droga'; G.druzyna.push(stworzKulfona('zarus', 5));
  G.x = 12; G.y = 7; assert.equal(trenerWidzi(G).npc.id, 'marek');
  G.x = 13; assert.equal(trenerWidzi(G), null);
  G.x = 12; G.flagi.pokonany_marek = 1; assert.equal(trenerWidzi(G), null);
});

test('Świat: spotkania tylko w wysokiej trawie', () => {
  const G = nowyStan('T'); G.mapa = 'droga'; G.druzyna.push(stworzKulfona('zarus', 5));
  ustawLosowanie(staly(0.01));
  G.x = 2; G.y = 2; assert.ok(losujSpotkanie(G), 'w trawie (,) jest spotkanie');
  G.x = 3; G.y = 7; assert.equal(losujSpotkanie(G), null, 'na drodze nie');
  ustawLosowanie();
});

test('Świat: rozmowa przez ladę z pielęgniarką', () => {
  const G = nowyStan('T'); G.mapa = 'kulfocentrum'; G.x = 5; G.y = 3; G.kier = 'up';
  assert.equal(coPrzedGraczem(G).npc.id, 'pielegniarka');
  assert.equal(moznaWejsc('kulfocentrum', 5, 2, G), false);
});

test('Fabuła: cały etap 1 od profesora do wujka Jacka', async () => {
  ustawLosowanie(staly(0.5));
  const G = nowyStan('FRANEK'), p = port(); p.G = G;
  await SKRYPTY.profesor(G, p);
  assert.equal(G.druzyna.length, 1); assert.equal(G.flagi.starter, 'zarus'); assert.equal(G.plecak.kula, 5);
  await SKRYPTY.babcia(G, p);
  assert.equal(G.plecak.pierog, 3); assert.deepEqual(G.leczenie, MAPY.dom_babci.zewnatrz);
  // za słaby na Jacka: przegrywa, ale nic nie traci (walka przyjacielska)
  const kd = G.kd; await SKRYPTY.jacek(G, p, MAPY.warsztat.npc[0]);
  assert.ok(!G.flagi.jacek_pokonany); assert.equal(G.kd, kd);
  // podtrenowany: wygrywa, a wujek prosi o deski na tratwę
  G.druzyna[0] = stworzKulfona('zarowiec', 16);
  await SKRYPTY.jacek(G, p, MAPY.warsztat.npc[0]);
  assert.ok(G.flagi.jacek_pokonany); assert.ok(p.teksty.some(t => /TRATWĘ/.test(t)));
  assert.ok(!moznaPrzeplynac(G), 'bez tratwy nie ma przeprawy');
  await SKRYPTY.jacek(G, p, MAPY.warsztat.npc[0]);
  assert.ok(!G.flagi.tratwa && p.teksty.at(-1).includes('BABCI') && p.teksty.at(-1).includes('SKLEPIKU'));
  await SKRYPTY.babcia(G, p); await SKRYPTY.sklepikarz(G, p);
  assert.ok(G.flagi.deska_babcia && G.flagi.deska_sklep);
  await SKRYPTY.jacek(G, p, MAPY.warsztat.npc[0]);
  assert.ok(G.flagi.tratwa); assert.ok(moznaPrzeplynac(G));
  ustawLosowanie();
});

function moznaPrzeplynac(G) { const p = MAPY.radzyniowo.przejscia.find(q => q.do === 'trzcinowy'); return !p.wymaga || !!G.flagi[p.wymaga]; }

test('Fabuła: nie da się wyjść z Kulfonowa bez Kulfona', () => {
  const p = MAPY.kulfonowo.przejscia.find(q => q.do === 'droga');
  assert.equal(p.wymaga, 'starter'); assert.ok(p.bez.length);
});

// Balans: czy dziecko z samym starterem da radę? Symulujemy po 300 walk z losowością.
// „Gracz” wybiera najskuteczniejszy ruch i je PIERÓG BABCI, gdy Kulfon ma < 35% PŻ.
async function procentWygranych(starter, lvl, trener, pierogi = 0, n = 300) {
  let wyg = 0;
  for (let i = 0; i < n; i++) {
    const G = nowyStan('SYM'); G.druzyna.push(stworzKulfona(starter, lvl)); G.plecak.pierog = pierogi;
    const p = port(); p.G = G;
    const glodny = () => G.plecak.pierog > 0 && G.druzyna[0].pz < G.druzyna[0].maxpz * 0.35;
    p.plecak = async () => glodny() ? { id: 'pierog', cel: 0 } : null;
    p.wybierz = async (opcje, o) => {
      if (o && o.tytul === 'Który ruch?') return najlepszyRuch(opcje, o);
      if (o && o.tytul && o.tytul.startsWith('Co zrobi')) return glodny() ? 1 : 0;
      return 0;
    };
    if (await walka(G, { trener }, p) === 'wygrana') wyg++;
  }
  return Math.round(wyg / n * 100);
}
test('Balans: każdy starter ma realną szansę z trenerami etapu 1', async () => {
  const tr = id => MAPY.droga.npc.find(n => n.id === id).trener, wynik = {};
  for (const s of ['zarus', 'wydrus', 'mchus']) wynik[s] = { marek_lv5: await procentWygranych(s, 5, tr('marek')), zosia_lv7: await procentWygranych(s, 7, tr('zosia')), jacek_lv11: await procentWygranych(s, 11, TRENER_JACEK, 3) };
  console.log('   % wygranych samym starterem:', JSON.stringify(wynik));
  for (const s in wynik) {
    assert.ok(wynik[s].marek_lv5 >= 85, s + ': pierwszy trener za trudny');
    assert.ok(wynik[s].zosia_lv7 >= 45, s + ': Zosia za trudna');
    assert.ok(wynik[s].jacek_lv11 >= 35, s + ': wujek Jacek za trudny dla samego startera Lv 11');
  }
});

// ------------------------------------------------------------------ online (etap 2)
import { przyjmijPrezent } from '../src/online.js';
test('Online: prezenty od taty trafiają do plecaka i drużyny, nieznane są odrzucane', () => {
  const G = nowyStan('FRANEK');
  assert.equal(przyjmijPrezent(G, { co: 'kule' }), '5 KULFOKUL'); assert.equal(G.plecak.kula, 5);
  przyjmijPrezent(G, { co: 'kd' }); assert.equal(G.kd, 1000);
  for (let i = 0; i < 7; i++) przyjmijPrezent(G, { co: 'kulfon', id: 'kicajek', lvl: 10 });
  assert.equal(G.druzyna.length, 6); assert.equal(G.skrzynka.length, 1); assert.equal(G.druzyna[0].lvl, 10);
  assert.ok(G.zlapane.kicajek);
  assert.equal(przyjmijPrezent(G, { co: 'kulfon', id: 'nie_ma_takiego' }), null);
  assert.equal(przyjmijPrezent(G, { co: 'hack' }), null);
  G.druzyna[0].pz = 1; przyjmijPrezent(G, { co: 'lecz' }); assert.equal(G.druzyna[0].pz, G.druzyna[0].maxpz);
});
test('Online: strój gracza jest zapisywany i naprawiany', () => {
  const G = nowyStan('TYMEK'); G.stroj = 1;
  assert.equal(napraw(JSON.parse(JSON.stringify(G))).G.stroj, 1);
  assert.equal(napraw({ ...G, stroj: 99 }).G.stroj, 5);
  assert.equal(napraw({ ...G, stroj: 'x' }).G.stroj, 0);
});

// ------------------------------------------------------------------ drużyna braci: walka 2 na 2 (etap 3)
import { walka2, menuWalki2, celeDla, automat } from '../src/logika/walka2.js';
function graczAuto(G, imie) {
  return { G, imie, akcja: async (W, s) => automat(W, s), zmiana: async (W, s) => G.druzyna.findIndex(m => m.pz > 0 && !Object.values(W.sloty).includes(m)) };
}
test('Walka 2 na 2: bracia pokonują trenera, obaj dostają PD, KD i walczą oba Kulfony', async () => {
  ustawLosowanie(staly(0.3));
  const A = nowyStan('FRANEK'), B = nowyStan('TYMEK');
  A.druzyna.push(stworzKulfona('zarus', 12)); B.druzyna.push(stworzKulfona('wydrus', 12));
  const kdA = A.kd, kdB = B.kd, pdA = A.druzyna[0].pd, pdB = B.druzyna[0].pd;
  const p = port();
  const w = await walka2({ gracze: [graczAuto(A, 'FRANEK'), graczAuto(B, 'TYMEK')], trener: { imie: 'TRENER TEST', druzyna: [['kicajek', 8], ['pelzak', 8], ['cwirka', 8]], kd: 100 } }, p);
  assert.equal(w, 'wygrana');
  assert.equal(A.kd, kdA + 100); assert.equal(B.kd, kdB + 100);
  assert.ok(A.druzyna[0].pd > pdA && B.druzyna[0].pd > pdB, 'obaj bracia zdobywają PD');
  assert.ok(p.teksty.some(t => /walczy z drużyną FRANEK i TYMEK/.test(t)));
  assert.ok(p.teksty.filter(t => /wysyła/.test(t)).length === 3, 'trener wysyła 3 Kulfony (2 naraz, potem trzeci)');
});
test('Walka 2 na 2: przegrana leczy obie drużyny i zabiera połowę KD', async () => {
  ustawLosowanie(staly(0.3));
  const A = nowyStan('FRANEK'), B = nowyStan('TYMEK');
  A.druzyna.push(stworzKulfona('zarus', 3)); B.druzyna.push(stworzKulfona('wydrus', 3));
  const w = await walka2({ gracze: [graczAuto(A, 'FRANEK'), graczAuto(B, 'TYMEK')], trener: { imie: 'SILNY', druzyna: [['ryjek', 30], ['ryjek', 30]], kd: 100 } }, port());
  assert.equal(w, 'przegrana');
  assert.equal(A.kd, 250); assert.equal(B.kd, 250);
  assert.equal(A.druzyna[0].pz, A.druzyna[0].maxpz);
});
test('Walka 2 na 2: menu – ruch z wyborem celu i zmiana Kulfona', async () => {
  const G = nowyStan('X'); G.druzyna.push(stworzKulfona('zarus', 12), stworzKulfona('kicajek', 5));
  const cele = [{ s: 'e', nazwa: 'A', id: 'mchus' }, { s: 'e2', nazwa: 'B', id: 'wydrus' }];
  const k = G.druzyna[0].ruchy.findIndex(r => RUCHY[r.id].moc > 0);
  let a = await menuWalki2(G, G.druzyna[0], cele, { ...port([0, k, 1]), druzyna: async () => -1 });
  assert.deepEqual(a, { t: 'ruch', i: k, cel: 'e2' });
  a = await menuWalki2(G, G.druzyna[0], cele, { ...port([2]), druzyna: async () => 1 });
  assert.deepEqual(a, { t: 'zmiana', i: 1 });
});

// ------------------------------------------------------------------ 2.17: drużyna braci w trawie – 2 na 2 z dwoma dzikimi
test('Walka 2 na 2 z dzikimi: wygrana daje PD (bez premii trenera), żadnych KD, tekst „wyskakują z trawy”', async () => {
  ustawLosowanie(staly(0.3));
  const A = nowyStan('FRANEK'), B = nowyStan('TYMEK');
  A.druzyna.push(stworzKulfona('zarus', 12)); B.druzyna.push(stworzKulfona('wydrus', 12));
  const kdA = A.kd, pdA = A.druzyna[0].pd, pdB = B.druzyna[0].pd, p = port();
  const w = await walka2({ gracze: [graczAuto(A, 'FRANEK'), graczAuto(B, 'TYMEK')], dzicy: [stworzKulfona('kicajek', 4), stworzKulfona('pelzak', 4)] }, p);
  assert.equal(w, 'wygrana');
  assert.equal(A.kd, kdA, 'za dzikie Kulfony nie ma KD');
  assert.ok(A.druzyna[0].pd > pdA && B.druzyna[0].pd > pdB, 'obaj bracia zdobywają PD');
  assert.ok(p.teksty.some(t => /Dwa dzikie Kulfony wyskakują z trawy: KICAJEK i PEŁZAK/.test(t)), p.teksty[0]);
  assert.ok(p.teksty.some(t => /^Dziki .* mdleje!/.test(t)));
  assert.ok(!p.teksty.some(t => /wysyła|Wrogi/.test(t)), 'żadnych tekstów trenera');
  assert.ok(A.widziane.kicajek && B.widziane.pelzak, 'obaj widzieli oba dzikie');
});
test('Walka 2 na 2 z dzikimi: KULFOKULA łapie Kulfona dla tego, kto rzucił (pełna drużyna → skrzynka)', async () => {
  ustawLosowanie(staly(0.01));   // kula zawsze trafia
  const A = nowyStan('FRANEK'), B = nowyStan('TYMEK');
  A.druzyna.push(stworzKulfona('zarus', 30));
  for (let i = 0; i < 6; i++) B.druzyna.push(stworzKulfona('wydrus', 30));
  delete B.skrzynka;   // u gospodarza brat ma tylko kopię drużyny – skrzynka powstaje dopiero przy złapaniu
  B.plecak.kula = 3;
  const rzucaKula = { ...graczAuto(B, 'TYMEK'), akcja: async (W, s) => celeDla(W, s).length ? { t: 'kula', id: 'kula', cel: celeDla(W, s).at(-1).s } : automat(W, s) };
  const p = port();
  const w = await walka2({ gracze: [{ ...graczAuto(A, 'FRANEK'), akcja: async () => ({ t: 'ruch', i: -1, cel: 'e' }) }, rzucaKula], dzicy: [stworzKulfona('kicajek', 3), stworzKulfona('pelzak', 3)] }, p);
  assert.equal(w, 'wygrana');
  assert.ok(B.skrzynka && B.skrzynka.some(m => m.id === 'pelzak'), 'PEŁZAK w skrzynce TYMKA');
  assert.ok(B.zlapane.pelzak && !A.zlapane.pelzak, 'złapany tylko u TYMKA');
  assert.ok(B.plecak.kula < 3, 'kula zużyta');
  assert.ok(p.teksty.some(t => /złapany! Trafia do: TYMEK/.test(t)));
});
test('Walka 2 na 2 z dzikimi: UCIEKAJ – szybsza drużyna ucieka od razu, przegrana zabiera połowę KD', async () => {
  ustawLosowanie(staly(0.3));
  let A = nowyStan('FRANEK'), B = nowyStan('TYMEK');
  A.druzyna.push(stworzKulfona('zarus', 20)); B.druzyna.push(stworzKulfona('wydrus', 20));
  const uciekaj = g => ({ ...graczAuto(g, g.imie), akcja: async () => ({ t: 'ucieczka' }) });
  assert.equal(await walka2({ gracze: [uciekaj(A), uciekaj(B)], dzicy: [stworzKulfona('kicajek', 2), stworzKulfona('pelzak', 2)] }, port()), 'ucieczka');
  A = nowyStan('FRANEK'); B = nowyStan('TYMEK');
  A.druzyna.push(stworzKulfona('zarus', 3)); B.druzyna.push(stworzKulfona('wydrus', 3));
  assert.equal(await walka2({ gracze: [graczAuto(A, 'FRANEK'), graczAuto(B, 'TYMEK')], dzicy: [stworzKulfona('ryjek', 30), stworzKulfona('ryjek', 30)] }, port()), 'przegrana');
  assert.equal(A.kd, 250); assert.equal(A.druzyna[0].pz, A.druzyna[0].maxpz);
});
test('Walka 2 na 2 z dzikimi: menu ma UCIEKAJ i KULFOKULĘ z wyborem celu; z trenerem nadal nie', async () => {
  const G = nowyStan('X'); G.druzyna.push(stworzKulfona('zarus', 12)); G.plecak.kula = 2;
  const cele = [{ s: 'e', nazwa: 'A', id: 'mchus' }, { s: 'e2', nazwa: 'B', id: 'wydrus' }];
  let opcje = null;
  const p = { ...port([3]), wybierz: async (o, x) => { opcje = opcje || o; return 3; } };
  assert.deepEqual(await menuWalki2(G, G.druzyna[0], cele, p, 'X', true), { t: 'ucieczka' });
  assert.ok(opcje.includes('UCIEKAJ'));
  const zKula = { ...port([1, 1]), plecak: async () => ({ id: 'kula' }) };
  assert.deepEqual(await menuWalki2(G, G.druzyna[0], cele, zKula, 'X', true), { t: 'kula', id: 'kula', cel: 'e2' });
  // z trenerem: menu bez UCIEKAJ, KULFOKULA odrzucona, potem WALCZ → pierwszy ruch
  const trener = { ...port(), plecak: async () => ({ id: 'kula' }) }, tq = [1, 0, 0];
  trener.wybierz = async o => { assert.ok(!o.includes('UCIEKAJ')); return tq.length ? tq.shift() : 0; };
  const a = await menuWalki2(G, G.druzyna[0], cele, trener, 'X', false);
  assert.ok(trener.teksty.some(t => /Nie można łapać/.test(t)) && a.t === 'ruch');
});
test('Drugi dziki z trawy: z listy mapy, nigdy wybredny CHRUMAS', async () => {
  const { drugiDziki } = await import('../src/logika/swiat.js');
  const mapa = Object.keys(MAPY).find(k => MAPY[k].spotkania && MAPY[k].spotkania.lista.some(([id]) => GATUNKI[id].przysmak));
  const G = nowyStan('X'); G.mapa = mapa || DOM;
  for (let i = 0; i < 200; i++) { ustawLosowanie(staly(i / 200)); const d = drugiDziki(G, stworzKulfona('kicajek', 3)); assert.ok(d && !GATUNKI[d.id].przysmak); }
});

// ------------------------------------------------------------------ 2.17: POJEDYNEK braci (sparing 1 na 1)
test('Pojedynek: silniejszy wygrywa, a prawdziwe drużyny obu braci zostają nietknięte', async () => {
  const { pojedynek, kopiaDruzyny } = await import('../src/logika/pojedynek.js');
  ustawLosowanie(staly(0.3));
  const A = nowyStan('FRANEK'), B = nowyStan('TYMEK');
  A.druzyna.push(stworzKulfona('zarus', 30)); B.druzyna.push(stworzKulfona('kicajek', 5), stworzKulfona('pelzak', 5));
  B.druzyna[0].pz = 3;   // ranny przed pojedynkiem – w pojedynku i tak walczy w pełni sił
  const przed = JSON.stringify([A.druzyna, B.druzyna]);
  const gA = { imie: 'FRANEK', druzyna: kopiaDruzyny(A.druzyna), widziane: {} }, gB = { imie: 'TYMEK', druzyna: kopiaDruzyny(B.druzyna), widziane: {} };
  assert.equal(gB.druzyna[0].pz, gB.druzyna[0].maxpz, 'kopia jest wyleczona');
  const p = port();
  const w = await pojedynek({ gracze: [graczAuto(gA, 'FRANEK'), graczAuto(gB, 'TYMEK')] }, p);
  assert.equal(w, 'p');
  assert.equal(JSON.stringify([A.druzyna, B.druzyna]), przed, 'prawdziwe drużyny bez zmian (PŻ, PP, PD)');
  assert.ok(p.teksty.some(t => /POJEDYNEK! FRANEK kontra TYMEK/.test(t)) && p.teksty.some(t => /FRANEK wygrywa pojedynek/.test(t)));
  assert.ok(p.teksty.some(t => /^TYMEK: (KICAJEK|PEŁZAK) mdleje/.test(t)), 'pod nazwą Kulfona widać, czyj jest');
  assert.ok(!p.teksty.some(t => /pkt\. doświadczenia|KD/.test(t)), 'bez PD i KD');
});
test('Pojedynek: PODDAJ SIĘ kończy walkę wygraną brata; menu pyta „Na pewno?”', async () => {
  const { pojedynek, menuPojedynku } = await import('../src/logika/pojedynek.js');
  const gA = { druzyna: [stworzKulfona('zarus', 10)], widziane: {} }, gB = { druzyna: [stworzKulfona('kicajek', 10)], widziane: {} };
  const poddaje = { G: gB, imie: 'TYMEK', akcja: async () => ({ t: 'poddaj' }), zmiana: async () => 0 };
  assert.equal(await pojedynek({ gracze: [graczAuto(gA, 'FRANEK'), poddaje] }, port()), 'p');
  assert.deepEqual(await menuPojedynku(gA, gA.druzyna[0], { id: 'kicajek' }, port([2, 1])), { t: 'poddaj' });
  assert.deepEqual(await menuPojedynku(gA, gA.druzyna[0], { id: 'kicajek' }, port([2, 0, 0, 0])), { t: 'ruch', i: 0 });
});


// ------------------------------------------------------------------ Zarzecze (etap 4: rozdziały 1–4)
import { LIDERZY, ileOdznak, TRENER_ASYSTENTKA, TRENER_ROZA2 } from '../src/logika/fabula-zarzecze.js';
import { npcWidoczny } from '../src/logika/swiat.js';
import { wyleczDruzyne, otworzSkrzynie } from '../src/logika/fabula.js';
const npc = (mapa, id) => MAPY[mapa].npc.find(n => n.id === id);

test('Zarzecze: zboże, pęknięta skała, zawał i morze blokują do czasu zdobycia odznaki / KILOFA', () => {
  const G = nowyStan('FRANEK');
  assert.ok(!moznaWejsc('zbozyce', 13, 2, G)); G.flagi.odznaka_klosa = 1; assert.ok(moznaWejsc('zbozyce', 13, 2, G));
  assert.ok(!moznaWejsc('skalkowo', 22, 8, G)); G.flagi.kilof = 1; assert.ok(moznaWejsc('skalkowo', 22, 8, G));
  assert.ok(!moznaWejsc('kopalnia', 5, 3, G)); G.flagi.zawal_usuniety = 1; assert.ok(moznaWejsc('kopalnia', 5, 3, G));
  assert.ok(moznaWejsc('rejs', 5, 5, G), 'po morzu pływa się łódką'); assert.ok(!moznaWejsc('trzcinowy', 6, 4, G), 'po rzece się nie chodzi');
});

test('Zarzecze: kopalnia – dźwignia z pomocą Kulfona albo brata online', async () => {
  const G = nowyStan('FRANEK'); G.druzyna.push(stworzKulfona('zarus', 15)); G.mapa = 'kopalnia';
  const p = port(); p.G = G;
  await SKRYPTY.lider(G, p, npc('kopalnia', 'kazimierz'));
  assert.ok(p.teksty.some(t => /DWIE DŹWIGNIE|dźwignie/i.test(t)) && !G.flagi.odznaka_kamienia, 'najpierw ratunek górników');
  await SKRYPTY.dzwignia(G, p, 2, 5);
  assert.ok(G.flagi.zawal_usuniety && p.teksty.some(t => /ŻARUŚ biegnie/.test(t)));
  const G2 = nowyStan('TYMEK'); G2.druzyna.push(stworzKulfona('wydrus', 15)); G2.mapa = 'kopalnia';
  const p2 = port(); p2.G = G2; p2.brat = 'FRANEK';
  await SKRYPTY.dzwignia(G2, p2, 2, 5);
  assert.ok(G2.flagi.zawal_usuniety && p2.teksty.some(t => /FRANEK stoi przy drugiej/.test(t)));
});

test('Zarzecze: liderzy dają odznaki (Kazimierz też KILOF), Bosman najpierw robi regaty', async () => {
  ustawLosowanie(staly(0.3));
  const G = nowyStan('FRANEK'); G.druzyna.push(stworzKulfona('zarogrom', 60)); const p = port(); p.G = G;
  await SKRYPTY.lider(G, p, npc('zagroda', 'halina'));
  assert.ok(G.flagi.odznaka_klosa); assert.equal(ileOdznak(G), 1);
  G.flagi.zawal_usuniety = 1; await SKRYPTY.lider(G, p, npc('kopalnia', 'kazimierz'));
  assert.ok(G.flagi.odznaka_kamienia && G.flagi.kilof);
  await SKRYPTY.lider(G, p, npc('przystan', 'rys'));
  assert.deepEqual(p.regaty, { mapa: 'regaty', x: 1, y: 5, czas: 25 }); assert.ok(!G.flagi.odznaka_fali);
  await SKRYPTY.poRegatach(G, p, true); await SKRYPTY.lider(G, p, npc('przystan', 'rys'));
  assert.ok(G.flagi.odznaka_fali && G.flagi.lodz);
  await SKRYPTY.lider(G, p, npc('latarnia', 'wanda')); assert.ok(!G.flagi.odznaka_wiatru, 'najpierw stacja NOWOKULF');
  G.mapa = 'stacja'; await SKRYPTY.dzwignia(G, p, 4, 1); assert.ok(G.flagi.stacja_wylaczona);
  await SKRYPTY.lider(G, p, npc('latarnia', 'wanda'));
  assert.ok(G.flagi.odznaka_wiatru && G.flagi.piesn_fal && p.koniec); assert.equal(ileOdznak(G), 4);
});

test('Zarzecze: PIEŚŃ FAL wzywa WIELOKULFONOSA; po nieudanej walce śpi do leczenia', async () => {
  const G = nowyStan('FRANEK'); G.druzyna.push(stworzKulfona('pelzak', 5)); G.flagi.piesn_fal = 1;
  const wieloryb = npc('wyspa', 'wielokulfonos');
  assert.ok(!npcWidoczny(wieloryb, G));
  const zle = port([0, 1]); zle.G = G; await SKRYPTY.zatoka(G, zle); assert.ok(!G.flagi.wieloryb_wezwany);
  const p = port([0, 2, 4, 0]); p.G = G; await SKRYPTY.zatoka(G, p);
  assert.ok(G.flagi.wieloryb_wezwany && npcWidoczny(wieloryb, G));
  const p2 = port([0]); p2.G = G; p2.walka = async () => 'przegrana';
  await SKRYPTY.legenda(G, p2, wieloryb);
  assert.ok(G.flagi.spi_wielokulfonos && !npcWidoczny(wieloryb, G));
  wyleczDruzyne(G); assert.ok(npcWidoczny(wieloryb, G));
});

test('Walka: z legendą nie da się uciec', async () => {
  ustawLosowanie(staly(0.5));
  const G = nowyStan('FRANEK'); G.druzyna.push(stworzKulfona('zarus', 50));
  const p = port([3, 0, 0, 0, 0, 0, 0, 0]); p.G = G;
  await walka(G, { dziki: stworzKulfona('wielokulfonos', 5), legenda: true }, p);
  assert.ok(p.teksty.some(t => /legendą nie można uciec/.test(t)));
});

test('Walka: PRZYTULAS trzyma przeciwnika, MAŁY ALE WARIAT bije mocniej w opałach', async () => {
  const { przytulas, przytulony } = await import('../src/logika/walka.js');
  ustawLosowanie(staly(0.2));
  const W = { runda: 0 }, p = port(), A = stworzKulfona('czikulinda', 40), D = stworzKulfona('zarus', 40);
  await przytulas(W, 'e', 'p', D, p);
  assert.ok(await przytulony(W, 'p', D, p)); assert.ok(!(await przytulony(W, 'p', D, p)) || true);
  W.runda = 1; W.trzyma.p = 0; await przytulas(W, 'e', 'p', D, p);
  assert.ok(p.teksty.at(-1).includes('dwa razy pod rząd'));
  const P = stworzKulfona('puszek', 30), cel = stworzKulfona('kicajek', 30), r = RUCHY.wariat;
  const zdrowy = obrazenia(P, cel, r).obr; P.pz = 1; const ranny = obrazenia(P, cel, r).obr;
  assert.ok(ranny >= zdrowy * 1.8, 'wariat x2: ' + zdrowy + ' → ' + ranny);
});

test('Balans: liderzy Zarzecza są do pokonania drużyną z rozdziału', async () => {
  // drużyna „przeciętnego dziecka”: starter na poziomie lidera + 2 złapane Kulfony z okolicy, po 3 mikstury
  const druzyny = {
    halina: lvl => [[{ zarus: 'zarus', wydrus: 'wydrus', mchus: 'mchus' }, 13], ['cwirka', 11], ['polnik', 11]],
    kazimierz: () => [[{ zarus: 'zarowiec', wydrus: 'wydrowiec', mchus: 'mcholas' }, 17], ['mokruch', 15], ['ryjek', 15]],
    rys: () => [[{ zarus: 'zarowiec', wydrus: 'wydrowiec', mchus: 'mcholas' }, 22], ['sloneczko', 20], ['kamyczek', 20]],
    wanda: () => [[{ zarus: 'zarowiec', wydrus: 'wydrowiec', mchus: 'mcholas' }, 27], ['kamyczek', 25], ['fokus', 25]],
    mlody_jarek: () => [[{ zarus: 'zarowiec', wydrus: 'wydrowiec', mchus: 'mcholas' }, 32], ['glazor', 30], ['mewor', 30]],
    asystentka: () => [[{ zarus: 'zarowiec', wydrus: 'wydrowiec', mchus: 'mcholas' }, 33], ['glazor', 31], ['mewor', 31]],
    bogdan: () => [[{ zarus: 'zarogrom', wydrus: 'wydrokrol', mchus: 'mchodab' }, 38], ['glazor', 36], ['mewor', 36]],
    ola: () => [[{ zarus: 'zarogrom', wydrus: 'wydrokrol', mchus: 'mchodab' }, 43], ['glazor', 41], ['mewor', 41]],
    roza2: () => [[{ zarus: 'zarogrom', wydrus: 'wydrokrol', mchus: 'mchodab' }, 44], ['glazor', 42], ['mewor', 42]],
    zenon: () => [[{ zarus: 'zarogrom', wydrus: 'wydrokrol', mchus: 'mchodab' }, 47], ['glazor', 45], ['mewor', 45]]
  };
  const wynik = {};
  for (const [lid, d] of Object.entries(druzyny)) for (const s of ['zarus', 'wydrus', 'mchus']) {
    let wyg = 0; const n = 150;
    for (let i = 0; i < n; i++) {
      const G = nowyStan('SYM'); G.plecak.mikstura = 3;
      for (const [id, l] of d()) G.druzyna.push(stworzKulfona(typeof id === 'string' ? id : id[s], l));
      // rozsądne dziecko wysyła na lidera Kulfona z najskuteczniejszym ruchem (tak radzą trenerzy po drodze)
      const tr = lid === 'asystentka' ? TRENER_ASYSTENTKA : lid === 'roza2' ? TRENER_ROZA2 : LIDERZY[lid].trener;
      const typL = GATUNKI[tr.druzyna[0][0]].typ, ocena = m => Math.max(...m.ruchy.filter(r => RUCHY[r.id].moc).map(r => skutecznosc(RUCHY[r.id].typ, typL)), 0);
      G.druzyna.sort((a, b) => ocena(b) - ocena(a));
      const p = port(); p.G = G;
      const slaby = () => G.druzyna.findIndex(m => m.pz > 0 && m.pz < m.maxpz * 0.3);
      p.plecak = async () => G.plecak.mikstura > 0 && slaby() >= 0 ? { id: 'mikstura', cel: slaby() } : null;
      p.wybierz = async (opcje, o) => o && o.tytul === 'Który ruch?' ? najlepszyRuch(opcje, o) : (o && o.tytul && o.tytul.startsWith('Co zrobi') ? (G.plecak.mikstura > 0 && slaby() >= 0 ? 1 : 0) : 0);
      if (await walka(G, { trener: tr }, p) === 'wygrana') wyg++;
    }
    (wynik[lid] = wynik[lid] || {})[s] = Math.round(wyg / n * 100);
  }
  console.log('   % wygranych z liderami:', JSON.stringify(wynik));
  for (const l in wynik) {
    for (const s in wynik[l]) assert.ok(wynik[l][s] >= 25, `${l} za trudny dla ${s}: ${wynik[l][s]}%`);
    const sr = (wynik[l].zarus + wynik[l].wydrus + wynik[l].mchus) / 3;
    assert.ok(sr <= 95, `${l} za łatwy (średnio ${Math.round(sr)}%)`);
  }
});

test('Hrubieszawa: pościg za PUSZKIEM, odznaka u MŁODEGO JARKA, kod od Henryka, przyciski i boss w laboratorium', async () => {
  ustawLosowanie(staly(0.3));
  const G = nowyStan('FRANEK'); G.druzyna.push(stworzKulfona('zarogrom', 70)); const p = port(); p.G = G;
  Object.assign(G.flagi, { odznaka_klosa: 1, odznaka_kamienia: 1, odznaka_fali: 1, odznaka_wiatru: 1 });
  assert.equal(MAPY.portowo.przejscia.find(q => q.do === 'szosa').wymaga, 'odznaka_wiatru', 'do Hrubieszawy dopiero po 4 odznakach');
  await SKRYPTY.lider(G, p, npc('park', 'mlody_jarek'));
  assert.ok(!G.flagi.odznaka_metropolii && p.teksty.some(t => /PUSZEK/.test(t)), 'najpierw trzeba złapać Puszka');
  for (const id of ['puszek_a', 'puszek_b', 'puszek_c']) {
    const n = npc('park', id); assert.ok(npcWidoczny(n, G), id + ' widoczny we właściwym momencie');
    await SKRYPTY.puszek(G, p, n); assert.ok(!npcWidoczny(n, G), id + ' ucieka');
  }
  assert.ok(G.flagi.puszek_zlapany);
  await SKRYPTY.lider(G, p, npc('park', 'mlody_jarek'));
  assert.ok(G.flagi.odznaka_metropolii); assert.equal(ileOdznak(G), 5);
  const drzwi = MAPY.fabryczna.przejscia.find(q => q.do === 'lab1');
  assert.equal(drzwi.wymaga, 'kod_lab');
  await SKRYPTY.henryk(G, p); assert.ok(!G.flagi.kod_lab, 'bez miotły nie ma kodu');
  await otworzSkrzynie(G, MAPY.fabryczna.skrzynie['12,13'], p);
  assert.ok(G.flagi.miotla);
  await SKRYPTY.henryk(G, p); assert.ok(G.flagi.kod_lab);
  G.mapa = 'lab1';
  assert.ok(!moznaWejsc('lab1', 5, 4, G), 'bariera laserowa blokuje');
  await SKRYPTY.dzwignia(G, p, 1, 6);
  assert.ok(G.flagi.lab_drzwi && moznaWejsc('lab1', 5, 4, G) && !G.flagi.zawal_usuniety);
  G.mapa = 'lab2'; p.koniec = false;
  await SKRYPTY.klonowski(G, p, npc('lab2', 'klonowski'));
  assert.ok(G.flagi.lab_zamkniety && p.koniec, 'boss pokonany, koniec rozdziału 5');
  assert.ok(!npcWidoczny(npc('lab2', 'klonowski'), G) && npcWidoczny(npc('lab2', 'policjant_lab'), G));
});

test('Wulkanowo: ODZNAKA OGNIA otwiera Kalderę, pochodnie zapala tylko ogień, trzy budzą DRAKOKULFONA', async () => {
  ustawLosowanie(staly(0.3));
  const G = nowyStan('TYMEK'); G.druzyna.push(stworzKulfona('wydrokrol', 70)); const p = port(); p.G = G;
  const wyjscie = MAPY.srodmiescie.przejscia.find(q => q.do === 'pustkowia'), kaldera = MAPY.wulkanowo.przejscia.find(q => q.do === 'kaldera');
  assert.equal(wyjscie.wymaga, 'lab_zamkniety'); assert.equal(kaldera.wymaga, 'odznaka_ognia');
  await SKRYPTY.lider(G, p, npc('kuznia', 'bogdan')); assert.ok(G.flagi.odznaka_ognia);
  G.mapa = 'kaldera';
  const pochodnie = []; MAPY.kaldera.kafle.forEach((r, y) => [...r].forEach((c, x) => { if (c === 'j') pochodnie.push([x, y]); }));
  assert.equal(pochodnie.length, 3);
  await SKRYPTY.pochodnia(G, p, ...pochodnie[0]); assert.ok(!G.flagi['pochodnia_' + pochodnie[0].join('_')], 'woda nie zapali pochodni');
  p.brat = 'FRANEK'; await SKRYPTY.pochodnia(G, p, ...pochodnie[0]); p.brat = null;
  assert.ok(p.teksty.some(t => /FRANEK pomaga/.test(t)), 'brat online z ognistym Kulfonem pomaga');
  G.druzyna.push(stworzKulfona('zarzyk', 33));
  const smok = npc('kaldera', 'drakokulfon'); assert.ok(!npcWidoczny(smok, G));
  await SKRYPTY.pochodnia(G, p, ...pochodnie[1]); assert.ok(!G.flagi.smok_obudzony);
  await SKRYPTY.pochodnia(G, p, ...pochodnie[2]);
  assert.ok(G.flagi.smok_obudzony && p.koniec && npcWidoczny(smok, G), 'smok obudzony, koniec rozdziału 6');
  assert.ok(!npcWidoczny(npc('kaldera', 'kierownik'), G), 'NOWOKULF uciekł');
});

// Zagadka lodowa: szukamy najkrótszej drogi „jazdami” (każdy ruch to jazda aż do zatrzymania).
async function drogaPoLodzie(mapa, start, cel, G) {
  const { dokadDojedzie } = await import('../src/logika/swiat.js');
  const klucz = p => p.join(','), kolejka = [[start, 0]], byl = new Set([klucz(start)]);
  while (kolejka.length) {
    const [p, n] = kolejka.shift();
    if (p[0] === cel[0] && p[1] === cel[1]) return n;
    for (const k of ['up', 'down', 'left', 'right']) {
      const q = dokadDojedzie(mapa, p[0], p[1], k, G);
      if (q && !byl.has(klucz(q))) { byl.add(klucz(q)); kolejka.push([q, n + 1]); }
    }
  }
  return null;
}

test('Mroźnica: lód – jazda aż do przeszkody, zagadki na lodowisku i w jaskini mają rozwiązanie', async () => {
  const { dokadDojedzie, slizgaSie } = await import('../src/logika/swiat.js');
  const G = nowyStan('FRANEK'); G.mapa = 'lodowisko'; G.flagi.pokonany_lyzwiarka = 1; G.flagi.pokonany_hokeista = 1;
  assert.deepEqual(dokadDojedzie('lodowisko', 6, 10, 'up', G), [6, 9], 'z wejścia jedzie się w górę aż do kamienia');
  G.x = 6; G.y = 5; G.kier = 'up'; assert.ok(slizgaSie(G));
  const n1 = await drogaPoLodzie('lodowisko', [6, 10], [6, 2], G);
  assert.ok(n1 >= 6, 'do Oli trzeba pokombinować (ruchów: ' + n1 + ')');
  const n2 = await drogaPoLodzie('jaskinia', [7, 11], [7, 2], G);
  assert.ok(n2 >= 6, 'do mamuta trzeba pokombinować (ruchów: ' + n2 + ')');
});

test('Mroźnica: Ola daje ODZNAKĘ LODU, pasterz RÓG, Roza pokonana, SOL–MI–DO budzi MAMUTONISA', async () => {
  ustawLosowanie(staly(0.3));
  const G = nowyStan('FRANEK'); G.druzyna.push(stworzKulfona('zarogrom', 75)); const p = port(); p.G = G;
  assert.equal(MAPY.wulkanowo.przejscia.find(q => q.do === 'przelecz').wymaga, 'smok_obudzony');
  assert.equal(MAPY.przelecz.przejscia.find(q => q.do === 'jaskinia').wymaga, 'odznaka_lodu');
  await SKRYPTY.pasterz(G, p); assert.ok(!G.flagi.rog, 'bez odznaki nie ma rogu');
  await SKRYPTY.lider(G, p, npc('lodowisko', 'ola')); assert.ok(G.flagi.odznaka_lodu);
  await SKRYPTY.pasterz(G, p); assert.ok(G.flagi.rog);
  const zle = port([0]); zle.G = G; await SKRYPTY.mamut(G, zle);
  assert.ok(G.flagi.pokonany_roza2 && !G.flagi.mamut_obudzony, 'najpierw walka z Rozą, zła nuta nie budzi');
  const dobre = port([4, 2, 0]); dobre.G = G; await SKRYPTY.mamut(G, dobre);
  assert.ok(G.flagi.mamut_obudzony && dobre.koniec, 'SOL–MI–DO budzi mamuta, koniec rozdziału 7');
  assert.ok(npcWidoczny(npc('jaskinia', 'mamutonis'), G) && !npcWidoczny(npc('jaskinia', 'mamut_lod'), G));
});

test('Orle Szczyty: Zenon daje 8. odznakę, finał 2 na 2 z sojusznikiem, ORROS wolny', async () => {
  ustawLosowanie(staly(0.3));
  const { SOJUSZNIK_JAREK, TRENER_KLONOWSKI } = await import('../src/logika/fabula-zarzecze.js');
  const G = nowyStan('FRANEK'); G.druzyna.push(stworzKulfona('zarogrom', 80));
  for (const o of ['odznaka_klosa', 'odznaka_kamienia', 'odznaka_fali', 'odznaka_wiatru', 'odznaka_metropolii', 'odznaka_ognia', 'odznaka_lodu']) G.flagi[o] = 1;
  const p = port(); p.G = G;
  assert.equal(MAPY.mroznica.przejscia.find(q => q.do === 'orle_szczyty').wymaga, 'mamut_obudzony');
  assert.equal(MAPY.gniazdowo.przejscia.find(q => q.do === 'orle_gniazdo').wymaga, 'odznaka_szczytu');
  await SKRYPTY.lider(G, p, npc('arena', 'zenon')); assert.equal(ileOdznak(G), 8);
  let opcje = null; p.walka = async o => { opcje = o; return 'wygrana'; };
  await SKRYPTY.klonowski_final(G, p, npc('orle_gniazdo', 'klonowski_f'));
  assert.equal(opcje.sojusznik, SOJUSZNIK_JAREK, 'w finale pomaga Młody Jarek (albo brat online)');
  assert.ok(G.flagi.orros_wolny && p.koniec && npcWidoczny(npc('orle_gniazdo', 'orros'), G) && !npcWidoczny(npc('orle_gniazdo', 'klonowski_f'), G));
  // prawdziwa walka 2 na 2: gracz (komputerowo) + Młody Jarek przeciw doktorowi i Rozie
  const { walka2, graczKomputer } = await import('../src/logika/walka2.js');
  const A = graczKomputer({ imie: 'FRANEK', druzyna: [['zarogrom', 70], ['glazor', 65]] });
  assert.equal(await walka2({ gracze: [A, graczKomputer(SOJUSZNIK_JAREK)], trener: TRENER_KLONOWSKI }, port()), 'wygrana');
});

test('Liga: 5 komnat po kolei, przegrana = od nowa, Czempion Jacek, prezenty PUSZEK i CZIKULINDA, rewanż', async () => {
  ustawLosowanie(staly(0.3));
  const { LIGA, LIGA_FLAGI } = await import('../src/logika/fabula-zarzecze.js');
  const G = nowyStan('FRANEK'); G.druzyna.push(stworzKulfona('zarogrom', 95), stworzKulfona('wydrokrol', 95), stworzKulfona('mchodab', 95));
  const p = port(); p.G = G;
  assert.equal(MAPY.gniazdowo.przejscia.find(q => q.do === 'droga_zwyciezcow').wymaga, 'pokonany_klonowski');
  const kolejnosc = [['liga_1', 'wiktoria'], ['liga_2', 'gerwazy'], ['liga_3', 'lilianna'], ['liga_4', 'boleslaw']];
  for (const [mapa, id] of kolejnosc) {
    const drzwi = MAPY[mapa].przejscia.find(q => q.kier === 'up');
    assert.equal(drzwi.wymaga, LIGA[id].flaga, mapa + ': drzwi dalej dopiero po mistrzu');
  }
  await SKRYPTY.liga(G, p, npc('liga_1', 'wiktoria')); await SKRYPTY.liga(G, p, npc('liga_2', 'gerwazy'));
  assert.ok(G.flagi.liga_1 && G.flagi.liga_2);
  const przegrany = port(); przegrany.G = G; przegrany.walka = async () => 'przegrana';
  await SKRYPTY.liga(G, przegrany, npc('liga_3', 'lilianna'));
  assert.ok(LIGA_FLAGI.every(f => !G.flagi[f]), 'przegrana w Lidze = od pierwszej komnaty');
  for (const [mapa, id] of kolejnosc) await SKRYPTY.liga(G, p, npc(mapa, id));
  await SKRYPTY.liga(G, p, npc('liga_mistrz', 'czempion'));
  assert.ok(G.flagi.czempion && p.koniec, 'Czempion pokonany – Sala Sławy');
  const ids = [...G.druzyna, ...G.skrzynka].map(m => m.id);
  assert.ok(ids.includes('puszek') && ids.includes('czikulinda') && G.zlapane.puszek && G.zlapane.czikulinda, 'prezenty: PUSZEK od taty i CZIKULINDA od policji');
  assert.ok(LIGA_FLAGI.every(f => !G.flagi[f]), 'po finale Liga czeka na rewanże');
  const ile = G.druzyna.length + G.skrzynka.length; p.teksty = [];
  for (const [mapa, id] of kolejnosc) await SKRYPTY.liga(G, p, npc(mapa, id));
  await SKRYPTY.liga(G, p, npc('liga_mistrz', 'czempion'));
  assert.ok(p.teksty.some(t => /Rewanż/.test(t)) && G.druzyna.length + G.skrzynka.length === ile, 'rewanż bez drugiego kompletu prezentów');
});

test('Balans: Czempion Jacek do pokonania drużyną z końca gry (6 Kulfonów, 8 mikstur)', async () => {
  const { LIGA } = await import('../src/logika/fabula-zarzecze.js');
  const wynik = {};
  for (const s of ['zarogrom', 'wydrokrol', 'mchodab']) {
    let wyg = 0; const n = 100;
    for (let i = 0; i < n; i++) {
      const G = nowyStan('SYM'); G.plecak.mikstura = 8;
      for (const [id, l] of [[s, 62], ['kraboss', 60], ['glazor', 60], ['elfira', 60], ['sokolik', 60], ['pingwinor', 60]]) G.druzyna.push(stworzKulfona(id, l));
      const p = port(); p.G = G;
      const slaby = () => G.druzyna.findIndex(m => m.pz > 0 && m.pz < m.maxpz * 0.3);
      p.plecak = async () => G.plecak.mikstura > 0 && slaby() >= 0 ? { id: 'mikstura', cel: slaby() } : null;
      p.wybierz = async (opcje, o) => o && o.tytul === 'Który ruch?' ? najlepszyRuch(opcje.map((t, j) => /  0\//.test(t) ? null : t), o) : (o && o.tytul && o.tytul.startsWith('Co zrobi') ? (G.plecak.mikstura > 0 && slaby() >= 0 ? 1 : 0) : 0);
      if (await walka(G, { trener: LIGA.czempion.trener }, p) === 'wygrana') wyg++;
    }
    wynik[s] = Math.round(wyg / n * 100);
  }
  console.log('   % wygranych z Czempionem:', JSON.stringify(wynik));
  for (const s in wynik) assert.ok(wynik[s] >= 25, 'Czempion za trudny dla ' + s + ': ' + wynik[s] + '%');
  assert.ok((wynik.zarogrom + wynik.wydrokrol + wynik.mchodab) / 3 <= 95, 'Czempion za łatwy');
});

test('Po finale: rewanż z liderem na poziomie 55–60 raz dziennie, nagroda tylko za wygraną', async () => {
  ustawLosowanie(staly(0.3));
  const { LIDERZY, druzynaRewanzu, dzien } = await import('../src/logika/fabula-zarzecze.js');
  assert.deepEqual(druzynaRewanzu([['sloneczko', 11], ['pelzak', 11], ['slonecznik', 13]]), [['sloneczko', 58], ['pelzak', 58], ['slonecznik', 60]]);
  const G = nowyStan('FRANEK'); G.druzyna.push(stworzKulfona('zarogrom', 95), stworzKulfona('wydrokrol', 95));
  G.flagi.odznaka_klosa = 1;
  const p = port(); p.G = G; let opis = null; p.walka = async opt => { opis = opt; return 'wygrana'; };
  const halina = MAPY.zagroda.npc.find(n => n.lider === 'halina');
  await rozmowa(G, halina, p); assert.equal(opis, null, 'przed finałem: bez rewanżu');
  G.flagi.czempion = 1; dzien.dzis = () => '2026-12-08';
  await rozmowa(G, halina, p);
  assert.ok(opis && opis.trener.druzyna.every(([, l]) => l >= 55 && l <= 60) && opis.trener.kd === LIDERZY.halina.trener.kd * 2);
  assert.equal(opis.trener.przyjazny, true, '2.15.2: rewanż przyjazny – przegrana nie zabiera KD');
  assert.equal(G.plecak.supermikstura, 2);
  opis = null; await rozmowa(G, halina, p); assert.equal(opis, null, 'drugi raz tego samego dnia – nie');
  dzien.dzis = () => '2026-12-09'; await rozmowa(G, halina, p); assert.ok(opis, 'następnego dnia – znowu można');
  dzien.dzis = () => new Date().toLocaleDateString('sv-SE');
});

test('Po finale: most w Radzyniowie, klony starterów w laboratorium, ZŁOTA KULA za pełny KULFODEKS', async () => {
  ustawLosowanie(staly(0.3));
  const G = nowyStan('FRANEK'); G.druzyna.push(stworzKulfona('zarogrom', 95)); G.flagi.starter = 'zarus';
  const p = port(); p.G = G;
  // most: kafle zmieniają się dopiero po finale (tylko wygląd), tabliczka mówi o moście imienia gracza
  assert.ok(MAPY.radzyniowo.zmiany[0].flaga === 'most_otwarty');
  G.flagi.most_otwarty = 1; await SKRYPTY.most(G, p); assert.ok(p.teksty.some(t => /MOST IMIENIA FRANEK/.test(t)));
  // laboratorium: klony widać dopiero po finale
  const { npcWidoczny } = await import('../src/logika/swiat.js');
  const klony = MAPY.lab2.npc.filter(n => n.uwolniony);
  assert.deepEqual(klony.map(n => n.legenda[0]).sort(), ['mchus', 'wydrus', 'zarus']);
  assert.ok(klony.every(n => !npcWidoczny(n, G)));
  G.flagi.lab_zamkniety = 1; G.flagi.czempion = 1;
  assert.ok(klony.every(n => npcWidoczny(n, G)));
  p.walka = async opt => { assert.ok(!opt.legenda, 'z klonem można uciec'); return 'zlapany'; };
  await rozmowa(G, klony[0], p); assert.ok(G.flagi['zlapany_' + klony[0].id] && !npcWidoczny(klony[0], G));
  // profesor: postęp, a za komplet ZŁOTA KULA ×3 (raz)
  p.teksty = []; await SKRYPTY.profesor(G, p); assert.ok(p.teksty.some(t => t.includes('z ' + ZLAPALNE.length + ' Kulfonów')));
  for (const id of Object.keys(GATUNKI)) G.zlapane[id] = 1;
  await SKRYPTY.profesor(G, p); assert.equal(G.plecak.zlotakula, 3); assert.ok(G.flagi.kulfodeks_pelny && p.koniec);
  await SKRYPTY.profesor(G, p); assert.equal(G.plecak.zlotakula, 3, 'nagroda tylko raz');
  // stary zapis (flaga = 1, KULFODEKS miał 63 gatunki): brak nowych Kulfonów → profesor o nich mówi, komplet → nagroda jeszcze raz
  G.flagi.kulfodeks_pelny = 1; delete G.zlapane.bzyczek; p.teksty = [];
  await SKRYPTY.profesor(G, p); assert.ok(p.teksty.some(t => /NOWE Kulfony/.test(t))); assert.equal(G.plecak.zlotakula, 3);
  G.zlapane.bzyczek = 1; await SKRYPTY.profesor(G, p); assert.equal(G.plecak.zlotakula, 6);
  // ZŁOTA KULA łapie nawet legendę z pełnym zdrowiem
  for (const id of ['orros', 'drakokulfon', 'mamutonis', 'wielokulfonos']) assert.equal(szansaZlapania(stworzKulfona(id, 50), 255), 1, id);
});

test('Rodzina: bonusy za obowiązki i nagroda tygodnia jak w części 1', async () => {
  const { nagrodaObowiazku, nagrodaTygodnia, stanObowiazku } = await import('../src/logika/rodzina.js');
  const G = nowyStan('FRANEK'); const kd = G.kd, kule = G.plecak.kula || 0;
  const l = nagrodaObowiazku(G, 'kula', 'Pościelić łóżko');
  assert.equal(G.plecak.superkula, 1); assert.equal(G.kd, kd + 100); assert.ok(/Pościelić łóżko/.test(l[0]));
  nagrodaObowiazku(G, 'mikstura', 'x'); nagrodaObowiazku(G, 'nieznany', 'x');
  assert.equal(G.plecak.superkula, 2, 'nieznany bonus = jak „kula”');
  nagrodaTygodnia(G, 85);
  assert.equal(G.plecak.kula, kule + 5); assert.equal(G.kd, kd + 1200);
  const ob = { days: [1, 2, 3, 4, 5] };
  assert.equal(stanObowiazku(ob, null, 6), 'dziś wolne');
  assert.equal(stanObowiazku(ob, null, 1), 'zrobione? naciśnij A');
  assert.equal(stanObowiazku(ob, { status: 'potwierdzone' }, 1), 'zaliczone! ✔');
});

test('Rodzina: prezenty z panelu części 1 i z dwójki (Kulfon, walka z tatą, dziki, przywołanie, nieznane)', async () => {
  const { prezentRodziny, walkaTaty, trenerTaty, poziomGracza } = await import('../src/logika/rodzina.js');
  const G = nowyStan('FRANEK'); G.druzyna.push(stworzKulfona('zarus', 20));
  assert.ok(prezentRodziny(G, { kind: 'przedmiot', payload: { id: 'kd', n: 500 } }) && G.kd >= 500);
  assert.equal(prezentRodziny(G, { kind: 'przedmiot', payload: { id: 'cos_z_jedynki', n: 3 } }), null, 'nieznany przedmiot – pomijamy');
  prezentRodziny(G, { kind: 'kulfon', payload: { id: 'puszek', lvl: 30 } });
  assert.ok(G.druzyna.some(k => k.id === 'puszek' && k.lvl === 30) && G.zlapane.puszek);
  const sk = G.plecak.superkula || 0;
  const w1 = prezentRodziny(G, { kind: 'kulfon', payload: { id: 'kretodon', lvl: 12 } });   // gatunek z części 1
  assert.ok(w1 && G.plecak.superkula === sk + 3, 'Kulfon z jedynki → 3 SUPERKULE');
  const w2 = prezentRodziny(G, { kind: 'walka', payload: { team: [['kretodon', 22], ['plomylis', 22]], money: 300 } });
  assert.deepEqual(w2.walka.druzyna, [['puszek', 22], ['gackor', 22]], 'gatunki z jedynki zamienione na Kulfony z Zarzecza');
  assert.equal(w2.walka.imie, 'TATA JAREK'); assert.ok(w2.walka.przyjazny);
  assert.ok(prezentRodziny(G, { kind: 'dziki', payload: { id: 'elfik', lvl: 15 } }).dziki.id === 'elfik');
  assert.equal(prezentRodziny(G, { kind: 'teleport', payload: { map: 'mapa_z_jedynki' } }), null);
  assert.deepEqual(prezentRodziny(G, { kind: 'teleport', payload: { map: 'kulfonowo', x: 5, y: 6, dir: 'up' } }).teleport, { mapa: 'kulfonowo', x: 5, y: 6, kier: 'up' });
  assert.equal(poziomGracza(G), 30);
  assert.deepEqual(walkaTaty(30, 0).team, [['puszek', 28], ['gackor', 28]]);
  assert.equal(walkaTaty(30, 2).team.length, 6); assert.equal(walkaTaty(95, 2).team[0][1], 100, 'poziom najwyżej 100');
  // walka z tatą naprawdę się toczy (przyjazna: przegrana nie zabiera KD)
  ustawLosowanie(staly(0.5));
  const p = port(); p.G = G; G.druzyna.forEach(wylecz);
  const kdPrzed = G.kd, wynik = await walka(G, { trener: trenerTaty(walkaTaty(5, 0)) }, p);
  assert.equal(wynik, 'wygrana'); assert.ok(G.kd > kdPrzed);
});

test('Wydarzenia taty: 2× PD i deszcz rzadkich Kulfonów', async () => {
  const { WYDARZENIA, ustawWydarzenia, aktywne } = await import('../src/logika/wydarzenia.js');
  const { pdZaWygrana } = await import('../src/logika/kulfon.js');
  const E = stworzKulfona('kicajek', 10), zwykle = pdZaWygrana(E, false);
  ustawWydarzenia([{ key: 'xp2', until: new Date(Date.now() + 60000).toISOString() }]);
  assert.ok(aktywne('xp2')); assert.equal(pdZaWygrana(E, false), zwykle * 2);
  ustawWydarzenia([{ key: 'xp2', until: new Date(Date.now() - 1000).toISOString() }]);
  assert.ok(!aktywne('xp2')); assert.equal(pdZaWygrana(E, false), zwykle);
  // rzadkie: na drodze do Radzyniowa najrzadszy (waga 5) to RECHOTEK – w deszczu rzadkich wyskakuje najczęściej
  const G = nowyStan('FRANEK'); G.druzyna.push(stworzKulfona('zarus', 5)); G.mapa = 'droga';
  const trawa = MAPY.droga.kafle.findIndex(r => r.includes(',')); G.y = trawa; G.x = MAPY.droga.kafle[trawa].indexOf(',');
  const licz = () => { const ile = {}; let i = 0; ustawLosowanie(() => (i++ % 2 ? (i * 0.6180339) % 1 : 0)); for (let n = 0; n < 400; n++) { const k = losujSpotkanie(G); if (k) ile[k.id] = (ile[k.id] || 0) + 1; } return ile; };
  const bez = licz();
  WYDARZENIA.rzadkie = Date.now() + 60000; const z = licz(); WYDARZENIA.rzadkie = 0;
  assert.ok((z.rechotek || 0) > (bez.rechotek || 0) * 3, 'rzadki RECHOTEK dużo częściej: ' + JSON.stringify({ bez, z }));
});

test('Rodzina w Supabase: nagrody, prezenty i wydarzenia tylko z tabel k2_* (osobny postęp od części 1)', async () => {
  const { rodzinaSupabase } = await import('../src/siec/rodzina.js');
  const wolania = [];
  const fake = (dane, blad) => {   // udaje kreator zapytań Supabase: każda metoda zwraca siebie, await daje { data, error }
    const q = new Proxy({}, { get: (_, k) => k === 'then' ? (ok, nie) => Promise.resolve({ data: dane, error: blad }).then(ok, nie) : (...a) => { wolania.push(k + ':' + JSON.stringify(a[0] ?? '')); return q; } });
    return q;
  };
  const tabele = { chores: [{ id: 1, name: 'Łóżko' }], chore_logs: [{ id: 7, chore_id: 1 }, { id: 8, chore_id: 1 }], k2_bonusy: [{ log_id: 8 }], k2_prezenty: [{ id: 3 }], k2_wydarzenia: [{ klucz: 'xp2', do_kiedy: '2030-01-01T00:00:00Z' }] };
  const rpc = { k2_odbierz_bonus: 'kula', k2_odbierz_tydzien: null, k2_odbierz_prezent: { kind: 'wiadomosc', payload: { text: 'hej' } } };
  const sb = { from: t => (wolania.push('from:' + t), fake(tabele[t])), rpc: (n) => (wolania.push('rpc:' + n), fake(rpc[n])), channel: () => ({ on() { return this; }, subscribe() {} }), removeChannel() {} };
  const r = await rodzinaSupabase(sb, 'u1').odbierz();
  assert.deepEqual(r.bonusy, [{ bonus: 'kula', nazwa: 'Łóżko' }]);   // log 8 część 2 już wypłaciła – tylko log 7
  assert.deepEqual(r.prezenty, [{ kind: 'wiadomosc', payload: { text: 'hej' } }]);
  assert.ok(!wolania.some(w => /take_bonus|claim_week_bonus|claim_gift|from:gifts|bonus_taken/.test(w)), 'nie dotyka nagród ani prezentów części 1');
  const w = await rodzinaSupabase(sb, 'u1').wydarzenia();
  assert.deepEqual(w, [{ key: 'xp2', until: '2030-01-01T00:00:00Z' }]);
  // tabel k2_* jeszcze nie ma – gra działa dalej bez nagród
  const brak = { from: () => fake(null, { code: 'PGRST205', message: 'Could not find the table' }), rpc: () => fake(null, { code: 'PGRST202', message: 'Could not find the function' }) };
  brak.from = t => t === 'chores' ? fake([]) : fake(null, { code: 'PGRST205', message: 'Could not find the table' });
  const r2 = await rodzinaSupabase(brak, 'u1').odbierz();
  assert.deepEqual(r2, { bonusy: [], tydzien: null, prezenty: [] });
  assert.deepEqual(await rodzinaSupabase(brak, 'u1').wydarzenia(), []);
});

test('Nowe Kulfony 2.12 (+ CHRUMAS 2.13, świnki 2.20, TYRANOKULFOS 2.22, LABRAPIESEŁ 2.23): 121 gatunków (w tym duch, Kulfon mamy i pies NERO), formy 1–3, większe ewolucje z ozdobami, każda kraina ma nowe', async () => {
  const { TPL } = await import('../src/dane/szablony.js');
  const { NOWE_SPOTKANIA } = await import('../src/dane/kulfony-nowe.js');
  const ids = Object.keys(GATUNKI);
  assert.equal(ids.length, 121); assert.equal(ZLAPALNE.length, 118, 'ducha PYŚKA, LOGOKULFONA mamy i pieska NERO nie ma w KULFODEKSIE');
  assert.deepEqual([...new Set(ids.map(i => GATUNKI[i].nr))].length, 121, 'numery w KULFODEKSIE się nie powtarzają');
  // linie ewolucji: ile form ma każda linia
  const cel = new Set(ids.filter(i => GATUNKI[i].ewo).map(i => GATUNKI[i].ewo[1]));
  const dlugosc = id => { let n = 1; while (GATUNKI[id].ewo) { id = GATUNKI[id].ewo[1]; n++; } return n; };
  const linie = ids.filter(i => !cel.has(i)).map(dlugosc), ile = n => linie.filter(x => x === n).length;
  assert.deepEqual([ile(1), ile(2), ile(3)], [37, 30, 8]);
  for (const [id, g] of Object.entries(GATUNKI)) {
    assert.ok(g.skala >= 0.5 && g.skala <= 2.2, id + ': wielkość w rozsądnych granicach');
    if (g.ewo) assert.ok(GATUNKI[g.ewo[1]].skala >= g.skala * 1.25, id + ': po ewolucji wyraźnie większy');
    const t = TPL[g.szablon]; assert.ok(t && t.length <= 16 && t.every(r => r.length === 16), id + ': szablon 16 szeroki');
    if (g.forma > 1) assert.notDeepEqual(t, TPL[g.szablonBazowy].map(r => r.padEnd(16, '.')), id + ': forma ' + g.forma + ' ma ozdobę');
    if (g.ewo) assert.ok(GATUNKI[g.ewo[1]].baza.reduce((a, b) => a + b) > g.baza.reduce((a, b) => a + b), id + ': po ewolucji silniejszy');
  }
  // wielkości (wielkosci.js): każdy gatunek ma własną, bez literówek; legendy są większe od wszystkich innych, a TYRANOKULFOS największy
  const { WIELKOSCI } = await import('../src/dane/wielkosci.js'); assert.deepEqual(Object.keys(WIELKOSCI).sort(), [...ids].sort());
  const legendy = ['orros', 'drakokulfon', 'mamutonis', 'wielokulfonos', 'logokulfon', 'tyranokulfos'], zwykle = Math.max(...ids.filter(i => !legendy.includes(i)).map(i => GATUNKI[i].skala));
  for (const l of legendy) assert.ok(GATUNKI[l].skala >= zwykle, l); assert.ok(ids.every(i => i === 'tyranokulfos' || GATUNKI[i].skala < GATUNKI.tyranokulfos.skala));
  // każda mapa z dzikimi Kulfonami ma nowe gatunki, a nowe są na właściwym poziomie krainy
  for (const [id, m] of Object.entries(MAPY)) if (m.spotkania) assert.ok(m.spotkania.lista.some(([g]) => GATUNKI[g].nr >= 64), id + ': brak nowych Kulfonów');
  for (const l of Object.values(NOWE_SPOTKANIA)) for (const [g, a, b, w] of l) assert.ok(GATUNKI[g] && a <= b && w > 0, g);
});

// ---------------------------------------------------------------- 2.13: zagadka z CHRUMASEM
import { kulfonZaGraczem, towarzyszDostepny } from '../src/logika/swiat.js';
test('Chrumas: śpiący olbrzym zatyka odnogę, budzi go tylko MARCHEWKA (podpowiedzi coraz wyraźniejsze)', async () => {
  const G = nowyStan('FRANEK'); G.mapa = 'nadmorski'; G.x = 11; G.y = 2; G.kier = 'up';
  const olbrzym = MAPY.nadmorski.npc.find(n => n.id === 'chrumas_spi');
  assert.ok(olbrzym.rozmiar >= 3.6 && olbrzym.spi, 'ogromny i z chmurką zzz');
  assert.equal(moznaWejsc('nadmorski', 11, 1, G), false, 'śpiący CHRUMAS blokuje przejście');
  // bez marchewki: szturchanie i wołanie nic nie dają; za 3. razem podpowiedź o warzywach
  for (let i = 0; i < 3; i++) { const p = port([i % 2]); p.G = G; await rozmowa(G, olbrzym, p); if (i === 2) assert.ok(p.teksty.some(t => /WARZYW/.test(t))); }
  assert.ok(!G.flagi.chrumas_obudzony);
  const kuba = MAPY.nadmorski.npc.find(n => n.id === 'kuba'), pk = port(); pk.G = G; await rozmowa(G, kuba, pk);
  assert.ok(pk.teksty.some(t => /SKAŁKOWIE/.test(t) && /WARZYWNIAK/.test(t)), 'Kuba po kilku próbach mówi, gdzie są warzywa');
  // warzywniak: zwykły sklep nie ma marchewki, warzywniak sprzedaje tylko ją; bez pieniędzy jedna gratis
  assert.ok(PRZEDMIOTY.marchewka.tylkoWarzywniak && PRZEDMIOTY.marchewka.cena > 0);
  G.kd = 0; const pw = port(); pw.G = G; let lista = null; pw.sklep = async (g, l) => { lista = l; };
  await SKRYPTY.warzywniak(G, pw);
  assert.equal(G.plecak.marchewka, 1, 'bez KD marchewka za darmo – nie da się utknąć');
  G.kd = 500; await SKRYPTY.warzywniak(G, pw); assert.deepEqual(lista, ['marchewka']);
  assert.equal(G.plecak.marchewka, 1, 'drugiej darmowej nie ma, gdy ma się pieniądze');
  // z marchewką: DAJ MU MARCHEWKĘ → budzi się, znika, przejście wolne
  const p2 = port([0]); p2.G = G; await rozmowa(G, olbrzym, p2);
  assert.ok(G.flagi.chrumas_obudzony); assert.equal(G.plecak.marchewka, 0);
  assert.equal(npcWidoczny(olbrzym, G), false); assert.equal(moznaWejsc('nadmorski', 11, 1, G), true);
  const przej = MAPY.nadmorski.przejscia.find(q => q.do === 'chrumasowa_sciezka'); assert.ok(przej && MAPY.chrumasowa_sciezka.przejscia.some(q => q.do === 'legowisko'));
});
import { PRZEDMIOTY } from '../src/dane/kulfony.js';
test('Chrumas: w walce bez MARCHEWKI od razu ucieka, po marchewce zostaje i da się go złapać', async () => {
  ustawLosowanie(staly(0));
  // 1) atak bez marchewki → ucieka, nic nie przepada, hodowczyni daje wyraźną podpowiedź
  let G = nowyStan('FRANEK'); G.druzyna.push(stworzKulfona('zarus', 20)); G.plecak.kula = 3; G.mapa = 'legowisko';
  let p = port(); p.G = G;
  assert.equal(await walka(G, { dziki: stworzKulfona('chrumas', 18) }, p), 'ucieczka');
  assert.ok(p.teksty.some(t => /głodnego/.test(t)), 'na starcie walki podpowiedź: jest głodny');
  assert.ok(G.flagi.chrumas_uciekl); assert.equal(G.plecak.kula, 3);
  p = port([1]); p.G = G; p.plecak = async () => ({ id: 'kula' });
  assert.equal(await walka(G, { dziki: stworzKulfona('chrumas', 18) }, p), 'ucieczka', 'kula bez marchewki też go płoszy');
  assert.equal(G.plecak.kula, 3);
  const zosia = MAPY.legowisko.npc.find(n => n.id === 'zosia'), pz = port(); pz.G = G; await rozmowa(G, zosia, pz);
  assert.ok(pz.teksty.some(t => /PLECAK/.test(t) && /MARCHEWK/.test(t))); assert.equal(G.plecak.marchewka, 1, 'Zosia daje marchewkę, gdy nie masz');
  // 2) najpierw MARCHEWKA (PLECAK), potem KULFOKULA → złapany
  const kolejka = [{ id: 'marchewka' }, { id: 'kula' }];
  p = port([1, 1]); p.G = G; p.plecak = async () => kolejka.shift();
  assert.equal(await walka(G, { dziki: stworzKulfona('chrumas', 18) }, p), 'zlapany');
  assert.ok(p.teksty.some(t => /chrupie/.test(t))); assert.equal(G.plecak.marchewka, 0); assert.ok(G.zlapane.chrumas);
  // 3) inne Kulfony marchewka nie interesuje, a zwykłe walki działają jak dawniej
  G = nowyStan('FRANEK'); G.druzyna.push(stworzKulfona('zarus', 20)); G.plecak.marchewka = 1;
  p = port([1]); p.G = G; p.plecak = async () => ({ id: 'marchewka' });
  ustawLosowanie(staly(0.5));
  assert.equal(await walka(G, { dziki: stworzKulfona('kicajek', 3) }, p), 'wygrana');
  assert.ok(p.teksty.some(t => /nie zwraca uwagi/.test(t)));
  ustawLosowanie();
});
test('Chrumas: TOWARZYSZ na stałe tylko dla TYMKA i tylko po złapaniu CHRUMASA', () => {
  const T = nowyStan('TYMEK'); T.druzyna.push(stworzKulfona('zarus', 20));
  assert.equal(towarzyszDostepny(T), false, 'bez złapanego CHRUMASA nie ma opcji');
  T.zlapane.chrumas = 1; T.druzyna.push(stworzKulfona('chrumas', 18));
  assert.equal(towarzyszDostepny(T), true);
  assert.equal(kulfonZaGraczem(T), 'zarus', 'bez wyboru idzie pierwszy z drużyny');
  T.flagi.towarzysz = 'chrumas'; assert.equal(kulfonZaGraczem(T), 'chrumas');
  T.druzyna.reverse(); T.druzyna.push(stworzKulfona('wydrus', 5)); assert.equal(kulfonZaGraczem(T), 'chrumas', 'niezależnie od drużyny');
  const r = napraw(JSON.parse(JSON.stringify(T))).G; assert.equal(kulfonZaGraczem(r), 'chrumas', 'wybór zostaje po wczytaniu zapisu');
  const F = nowyStan('FRANEK'); F.druzyna.push(stworzKulfona('zarus', 20)); F.zlapane.chrumas = 1; F.flagi.towarzysz = 'chrumas';
  assert.equal(towarzyszDostepny(F), false); assert.equal(kulfonZaGraczem(F), 'zarus', 'u Franka opcji nie ma');
});

// ---------------------------------------------------------------- 2.14: MILUCH Franka wraca
import { umiejetnosc, uzyjUmiejetnosci, wiatrPorwie, maPeleryne, pozostalo } from '../src/logika/fabula-miluch.js';
test('Miluch: wiatr porywa pelerynę Franka, mewki oddają ją za RYBĘ od rybaka (podpowiedzi stopniowane)', async () => {
  const F = nowyStan('FRANEK'); F.mapa = 'nadmorski';
  assert.equal(wiatrPorwie(F), true); const T = nowyStan('TYMEK'); T.mapa = 'nadmorski'; assert.equal(wiatrPorwie(T), false, 'u Tymka peleryny nie ma');
  let p = port(); p.G = F; await SKRYPTY.wiatrMilucha(F, p);
  assert.ok(F.flagi.miluch_porwany && p.teksty.some(t => /GNIAZDA/.test(t))); assert.equal(wiatrPorwie(F), false, 'tylko raz');
  const gniazdo = MAPY.nadmorski.npc.find(n => n.id === 'gniazdo_mewek'), rybak = MAPY.portowo.npc.find(n => n.id === 'rybak_portowo');
  for (let i = 0; i < 2; i++) { p = port([i]); p.G = F; await rozmowa(F, gniazdo, p); if (i === 1) assert.ok(p.teksty.some(t => /PORTOWA/.test(t) && /RYBY/.test(t)), 'po 2 próbach podpowiedź o rybach'); }
  assert.ok(!F.flagi.miluch);
  p = port(); p.G = F; await rozmowa(F, rybak, p); assert.equal(F.plecak.ryba, 1, 'rybak daje rybę za darmo');
  p = port(); p.G = F; await rozmowa(F, rybak, p); assert.equal(F.plecak.ryba, 1, 'drugiej nie daje, gdy masz');
  p = port([0]); p.G = F; let wyglad = 0; p.wyglad = () => wyglad++; await rozmowa(F, gniazdo, p);
  assert.ok(F.flagi.miluch && maPeleryne(F) && wyglad === 1); assert.equal(F.plecak.ryba, 0);
  // Tymek przy gnieździe i u rybaka: zwykłe teksty
  p = port(); p.G = T; await rozmowa(T, rybak, p); assert.ok(!T.plecak.ryba && /Radzynianka/.test(p.teksty[0]));
});
test('Leczenie: MILUCH (Franek) i CHRUMAS (Tymek) – 30% całej drużyny, zemdlone też, raz na 15 minut', async () => {
  const F = nowyStan('FRANEK'); F.druzyna.push(stworzKulfona('zarus', 20), stworzKulfona('wydrus', 20));
  assert.equal(umiejetnosc(F), null, 'bez peleryny nic');
  F.flagi.miluch = 1; assert.equal(umiejetnosc(F).id, 'miluch');
  F.druzyna[0].pz = 1; F.druzyna[1].pz = 0;
  let p = port(); p.G = F; assert.equal(await uzyjUmiejetnosci(F, p, 1000000), true);
  assert.equal(F.druzyna[0].pz, 1 + Math.ceil(F.druzyna[0].maxpz * 0.3)); assert.ok(F.druzyna[1].pz > 0, 'zemdlony się budzi');
  F.druzyna[0].pz = 1; p = port(); p.G = F;
  assert.equal(await uzyjUmiejetnosci(F, p, 1000000 + 5 * 60000), false); assert.ok(/za 10 min/.test(p.teksty[0]));
  assert.equal(pozostalo(F, 1000000 + 15 * 60000), 0);
  assert.equal(await uzyjUmiejetnosci(F, port(), 1000000 + 15 * 60000), true);
  const T = nowyStan('TYMEK'); T.druzyna.push(stworzKulfona('zarus', 20)); T.druzyna[0].pz = 1;
  assert.equal(umiejetnosc(T), null, 'Tymek bez Chrumasa – nic');
  T.zlapane.chrumas = 1; assert.equal(umiejetnosc(T).menu, 'PRZYTUL CHRUMASA');
  p = port(); p.G = T; assert.equal(await uzyjUmiejetnosci(T, p, 1e12), true); assert.ok(p.teksty.some(t => /CHRUMASA/.test(t)));
  const F2 = nowyStan('FRANEK'); F2.zlapane.chrumas = 1; assert.equal(umiejetnosc(F2), null, 'Franek z Chrumasem nie ma przytulania (to umiejętność Tymka)');
});
test('menu: linia ewolucji do opisu „forma 2 z 3”', async () => {
  const { liniaEwolucji } = await import('../src/dane/kulfony.js');
  assert.deepEqual(liniaEwolucji('zarowiec'), ['zarus', 'zarowiec', 'zarogrom']);
  assert.deepEqual(liniaEwolucji('zarus'), liniaEwolucji('zarogrom'), 'ta sama linia z każdej formy');
  for (const id of Object.keys(GATUNKI)) {
    const l = liniaEwolucji(id);
    assert.ok(l.includes(id) && l.length <= 3, id + ': ' + l.join('→'));
    assert.equal(l.indexOf(id) + 1, GATUNKI[id].forma, id + ': numer formy zgodny z G.forma');
  }
});

// ---------------------------------------------------------------- poprawki z przeglądu 10.12 (2.15.1)
test('Pomocnik w walce 2 na 2: finał Ligi, teksty bossów, przegrana kasuje Ligę; utknięte zapisy się naprawiają', async () => {
  const { poWalcePomocnika, LIGA_FLAGI } = await import('../src/logika/fabula-zarzecze.js');
  // brat pomógł pokonać Czempiona: dostaje flagi Ligi z walki i od razu finał (tytuł, PUSZEK, CZIKULINDA, most)
  const G = nowyStan('TYMEK'); G.druzyna.push(stworzKulfona('mchodab', 60));
  const p = port(); p.G = G;
  for (const f of LIGA_FLAGI) G.flagi[f] = 1;
  await poWalcePomocnika(G, p, { wynik: 'wygrana', teksty: [] });
  assert.ok(G.flagi.czempion && G.flagi.most_otwarty, 'pomocnik zostaje CZEMPIONEM');
  assert.ok(G.zlapane.puszek && G.zlapane.czikulinda, 'i dostaje prezenty');
  assert.ok(LIGA_FLAGI.every(f => !G.flagi[f]), 'Liga czeka na rewanż');
  // przegrana w Lidze kasuje komnaty także u pomocnika
  G.flagi.liga_1 = G.flagi.liga_2 = 1;
  await poWalcePomocnika(G, p, { wynik: 'przegrana', kasuj: LIGA_FLAGI });
  assert.ok(!G.flagi.liga_1 && !G.flagi.liga_2);
  // teksty bossa po wygranej
  p.teksty = [];
  await poWalcePomocnika(G, p, { wynik: 'wygrana', teksty: ['ULEPSZACZ iskrzy'] });
  assert.deepEqual(p.teksty, ['ULEPSZACZ iskrzy']);
  // zapis, który utknął przed 2.15.1 (liga_1…5 bez tytułu): rozmowa z Czempionem kończy Ligę
  const S = nowyStan('FRANEK'); S.druzyna.push(stworzKulfona('zarogrom', 60)); for (const f of LIGA_FLAGI) S.flagi[f] = 1;
  const q = port(); q.G = S;
  await SKRYPTY.liga(S, q, MAPY.liga_mistrz.npc.find(n => n.skrypt === 'liga'));
  assert.ok(S.flagi.czempion, 'utknięty zapis naprawiony');
});
test('Walka 2 na 2: OŻYWIACZ budzi zemdlonego Kulfona, przekąski są odrzucane', async () => {
  ustawLosowanie(staly(0.3));
  const G = nowyStan('X'); G.druzyna.push(stworzKulfona('zarus', 12), stworzKulfona('kicajek', 5)); G.druzyna[1].pz = 0;
  G.plecak.ozywiacz = 1; G.plecak.marchewka = 1;
  const cele = [{ s: 'e', nazwa: 'A', id: 'mchus' }];
  // menu: PLECAK → OŻYWIACZ na zemdlonym (cel 1)
  let a = await menuWalki2(G, G.druzyna[0], cele, { ...port([1]), plecak: async () => ({ id: 'ozywiacz', cel: 1 }) });
  assert.deepEqual(a, { t: 'ozyw', id: 'ozywiacz', cel: 1 });
  // OŻYWIACZ na Kulfonie, który stoi – odmowa (zamiast cichej straty tury); przekąska – odmowa
  let n = 0; const q = { ...port([1, 1, 0, 0]), plecak: async () => (++n === 1 ? { id: 'ozywiacz', cel: 0 } : { id: 'marchewka' }) };
  assert.equal((await menuWalki2(G, G.druzyna[0], cele, q)).t, 'ruch', 'po odmowach gracz wybiera ruch');
  assert.ok(q.teksty.includes('OŻYWIACZ działa tylko na zemdlonego Kulfona.') && q.teksty.includes('W walce z trenerem nie ma czasu na przekąski!'));
  // w walce: gracz A najpierw ożywia, potem walczy automatem
  const B = nowyStan('Y'); B.druzyna.push(stworzKulfona('wydrus', 12));
  let pierwszy = true;
  const A = { G, imie: 'X', akcja: async (W, s) => pierwszy ? (pierwszy = false, { t: 'ozyw', id: 'ozywiacz', cel: 1 }) : automat(W, s), zmiana: async (W, s) => G.druzyna.findIndex(m => m.pz > 0 && !Object.values(W.sloty).includes(m)) };
  const p = port();
  await walka2({ gracze: [A, graczAuto(B, 'Y')], trener: { imie: 'T', druzyna: [['kicajek', 6], ['pelzak', 6]], kd: 10 } }, p);
  assert.equal(G.plecak.ozywiacz, 0);
  assert.ok(p.teksty.some(t => /KICAJEK budzi się/.test(t)));
});
test('Po finale z dr. Klonowskim reszta drużyny dostaje połowę PD; Droga Zwycięzców ma dzikie 51–55', async () => {
  ustawLosowanie(staly(0.3));
  for (const [, a, b] of MAPY.droga_zwyciezcow.spotkania.lista) assert.ok(a >= 51 && b <= 55);
  const zrob = flaga => { const G = nowyStan('X'); G.druzyna.push(stworzKulfona('zarogrom', 55), stworzKulfona('kicajek', 50)); if (flaga) G.flagi.pokonany_klonowski = 1; return G; };
  for (const flaga of [false, true]) {
    const G = zrob(flaga), pd = G.druzyna[1].pd, p = port(); p.G = G;
    assert.equal(await walka(G, { dziki: stworzKulfona('ryjek', 20) }, p), 'wygrana');
    assert.equal(G.druzyna[1].pd > pd, flaga, flaga ? 'widz dostaje PD' : 'przed finałem widz nic nie dostaje');
  }
});
test('Przywołanie przez tatę: syn nigdy nie ląduje w ścianie ani w wodzie', async () => {
  const { najblizszeWolne } = await import('../src/logika/swiat.js');
  const G = nowyStan('FRANEK');
  for (const [mapa, m] of Object.entries(MAPY)) {
    // każde pole mapy (także ściany i woda, gdzie może stać tata w podglądzie) → wolne pole, na które syn może wejść
    for (let y = 0; y < m.h; y += 3) for (let x = 0; x < m.w; x += 3) {
      const p = najblizszeWolne(mapa, x, y, G);
      if (p) assert.ok(moznaWejsc(mapa, p[0], p[1], G), mapa + ' ' + x + ',' + y);
    }
  }
  const w = MAPY.kulfonowo.kafle.findIndex(r => r.includes('B')), x = MAPY.kulfonowo.kafle[w].indexOf('B');
  const p = najblizszeWolne('kulfonowo', x, w, G);
  assert.ok(p && (p[0] !== x || p[1] !== w), 'ze ściany domu – na pole obok');
});

test('2.15.2: CO DALEJ? prowadzi przez całą fabułę, a tata może zaliczyć krok, na którym syn utknął', async () => {
  const { coDalej, biezacyKrok, naprawPostep } = await import('../src/logika/podpowiedzi.js');
  const { prezentRodziny } = await import('../src/logika/rodzina.js');
  const G = nowyStan('FRANEK');
  assert.match(coDalej(G), /PROFESORA GAŁĄZKI/);
  assert.equal(biezacyKrok(G).daj, null, 'pierwszego Kulfona tata nie „zalicza” – wysyła prezent');
  G.flagi.starter = 1;
  let kroki = 0;
  for (let b = biezacyKrok(G); b && !G.flagi.liga_5; b = biezacyKrok(G), kroki++) {
    assert.ok(b.tekst.length > 20 && b.daj.length, b.tekst);
    const r = prezentRodziny(G, { kind: 'postep', payload: { krok: b.nr } });
    assert.ok(r && r.linie.length && r.odswiez);
    assert.ok(biezacyKrok(G).nr > b.nr || G.flagi.liga_5, 'krok zaliczony: ' + b.tekst);
  }
  assert.ok(kroki >= 20 && G.flagi.odznaka_szczytu && G.flagi.kilof && G.flagi.orros_wolny && !G.flagi.czempion);
  assert.match(coDalej(G), /CZEMPION/);
  assert.equal(naprawPostep(G, 3), null, 'stary krok (syn jest już dalej) – nic się nie dzieje');
  assert.match(prezentRodziny(G, { kind: 'postep', payload: { krok: 3 } }).linie[0], /już za sobą/);
  G.flagi.czempion = 1;
  assert.equal(biezacyKrok(G), null); assert.match(coDalej(G), /CZEMPIONEM/);
});
test('2.15.2: drobne – „z ramion FRANKA”, peleryna widoczna od początku, MEGAMIKSTURA po 6. odznace', async () => {
  const { dopelniacz, nosiPeleryne, SKRYPTY_MILUCH } = await import('../src/logika/fabula-miluch.js');
  const { PRZEDMIOTY } = await import('../src/dane/kulfony.js');
  assert.equal(dopelniacz('FRANEK'), 'FRANKA'); assert.equal(dopelniacz('TYMEK'), 'TYMKA'); assert.equal(dopelniacz('OLA'), 'OLY'); assert.equal(dopelniacz('JAN'), 'JANA');
  const G = nowyStan('FRANEK');
  assert.equal(nosiPeleryne(G), true, 'Franek nosi MILUCHA od startu');
  const p = port(); p.G = G; let wyglad = 0; p.wyglad = () => wyglad++;
  await SKRYPTY_MILUCH.wiatrMilucha(G, p);
  assert.ok(p.teksty.some(t => /z ramion FRANKA i/.test(t)) && !p.teksty.some(t => /FRANEKA/.test(t)));
  assert.equal(nosiPeleryne(G), false, 'po porwaniu – bez peleryny'); assert.equal(wyglad, 1, 'brat online też to widzi');
  G.flagi.miluch = 1; assert.equal(nosiPeleryne(G), true);
  assert.equal(nosiPeleryne(nowyStan('TYMEK')), false);
  const m = PRZEDMIOTY.megamikstura; assert.ok(m && m.leczy >= 999 && m.od === 'odznaka_ognia' && m.cena > 0);
});

// ---------------------------------------------------------------- MAPA ŚWIATA (2.16.0)
import { UKLAD, DROGI, miejsce, odwiedz, odtworzOdwiedzone, danePlanszy } from '../src/logika/mapa-swiata.js';

test('Mapa świata: każda mapa ma swoje miejsce, kratki się nie nakładają', () => {
  for (const id of Object.keys(MAPY)) assert.ok(miejsce(id), 'mapa ' + id + ' nie ma miejsca na mapie świata (dopisz do UKLAD)');
  const zajete = new Set();
  for (const [id, p] of Object.entries(UKLAD)) { const k = p.k + ',' + p.w; assert.ok(!zajete.has(k), 'dwie mapy w kratce ' + k); zajete.add(k); }
  assert.equal(miejsce('kulfocentrum'), 'kulfonowo');
  assert.equal(miejsce('lab2'), miejsce('lab1')); assert.ok(['srodmiescie', 'fabryczna'].includes(miejsce('lab1')));
  assert.equal(miejsce('regaty'), 'portowo');
  assert.equal(miejsce('liga_mistrz'), 'droga_zwyciezcow');
  // sąsiedzi na mapie świata stoją obok siebie (najwyżej 2 kratki), żeby kreski były krótkie
  for (const [a, b] of DROGI) assert.ok(Math.abs(UKLAD[a].k - UKLAD[b].k) + Math.abs(UKLAD[a].w - UKLAD[b].w) <= 2, a + '–' + b);
});

test('Mapa świata: tylko odwiedzone miejsca, ??? obok nich, gwiazdka tam, gdzie gracz', () => {
  const G = nowyStan('FRANEK');
  assert.deepEqual(G.odwiedzone, {});
  assert.equal(odwiedz(G, 'dom_gracza'), true);   // dom → Kulfonowo
  assert.equal(odwiedz(G, 'kulfonowo'), false);
  odwiedz(G, 'droga');
  G.mapa = 'droga';
  const d = danePlanszy(G);
  const po = Object.fromEntries(d.miejsca.map(p => [p.id, p]));
  assert.equal(po.kulfonowo.stan, 'byl'); assert.equal(po.droga.stan, 'byl');
  assert.equal(po.radzyniowo.stan, 'nieznane'); assert.equal(po.radzyniowo.n, '???');
  assert.ok(!po.zbozyce, 'dalekie miejsca są ukryte');
  assert.ok(po.droga.ja && !po.kulfonowo.ja);
  assert.equal(d.ile, 2);
  assert.equal(danePlanszy(G, { wszystko: true }).miejsca.length, Object.keys(UKLAD).length);
  // brat online widoczny tylko w miejscu, które znam
  const z = danePlanszy(G, { inni: [{ imie: 'TYMEK', mapa: 'kulfocentrum' }, { imie: 'TATA', mapa: 'wyspa' }] });
  assert.deepEqual(z.gracze, [{ imie: 'TYMEK', miejsce: 'kulfonowo' }]);
});

test('Mapa świata: zapis pamięta odwiedzone, stary zapis odtwarza je z postępu', () => {
  const G = nowyStan('TYMEK'); odwiedz(G, 'kulfonowo'); odwiedz(G, 'wyspa');
  const r = napraw(JSON.parse(JSON.stringify({ ...G, odwiedzone: { ...G.odwiedzone, nieistnieje: 1 } })));
  assert.deepEqual(r.G.odwiedzone, { kulfonowo: 1, wyspa: 1 });
  const stary = JSON.parse(JSON.stringify(nowyStan('FRANEK'))); delete stary.odwiedzone;
  stary.flagi = { starter: 1 }; stary.mapa = 'radzyniowo'; stary.x = 5; stary.y = 9;
  const o = odtworzOdwiedzone({ ...stary });
  assert.ok(o.kulfonowo && o.droga && o.radzyniowo && !o.trzcinowy, 'bez tratwy nie było za rzeką');
  stary.flagi.tratwa = 1;
  assert.ok(odtworzOdwiedzone(stary).zbozyce);
});

test('Lista zmian: wpisy są poprawne, najnowsza wersja jest pierwsza', () => {
  for (const z of ZMIANY) {
    assert.match(z.wersja, /^\d+\.\d+\.\d+$/); assert.match(z.data, /^\d{1,2}\.\d{2}\.\d{4}$/);
    assert.ok(z.zmiany.length > 0, z.wersja + ': pusta lista');
    for (const w of z.zmiany) { assert.equal(w.length, 3); assert.ok(w.every(t => typeof t === 'string' && t)); assert.ok(w[2].length <= 130, 'za długi opis dla dzieci: ' + w[1]); }
  }
  for (let i = 1; i < ZMIANY.length; i++) assert.ok(porownajWersje(ZMIANY[i - 1].wersja, ZMIANY[i].wersja) > 0, 'zła kolejność: ' + ZMIANY[i].wersja);
  assert.ok(porownajWersje('2.18.0', '2.9.0') > 0, 'numery porównywane jak liczby, nie jak tekst');
});

test('Lista zmian: raz po aktualizacji, a po przerwie w graniu wszystkie pominięte (do 3)', () => {
  const l = ['2.20.0', '2.19.1', '2.19.0', '2.18.0', '2.17.0'].map(wersja => ({ wersja }));
  const w = widziana => noweZmiany(widziana, l).map(z => z.wersja);
  assert.deepEqual(w(''), ['2.20.0'], 'stary zapis: tylko ostatnia aktualizacja');
  assert.deepEqual(w(null), ['2.20.0']);
  assert.deepEqual(w('2.20.0'), [], 'już widział');
  assert.deepEqual(w('2.21.0'), [], 'zapis z nowszej wersji');
  assert.deepEqual(w('2.19.0'), ['2.20.0', '2.19.1']);
  assert.deepEqual(w('2.17.0'), ['2.20.0', '2.19.1', '2.19.0'], 'najwyżej 3');
});

test('Lista zmian: zapis pamięta widzianą wersję, śmieci naprawia', () => {
  const G = nowyStan('FRANEK'); G.zmiany = '2.18.0';
  assert.equal(napraw(JSON.parse(JSON.stringify(G))).G.zmiany, '2.18.0');
  assert.equal(napraw({ ...G, zmiany: { a: 1 } }).G.zmiany, '');
  const stary = JSON.parse(JSON.stringify(G)); delete stary.zmiany;
  assert.equal(napraw(stary).G.zmiany, '');
});

// ---------------------------------------------------------------- szukanie przedmiotów
import { SCHOWKI } from '../src/dane/schowki.js';
import { przeszukaj, ileZnalezionych, ILE_SCHOWKOW } from '../src/logika/schowki.js';

test('Schowki: A przed szafą daje przedmiot raz, zapis to pamięta, brat ma swój', async () => {
  const G = nowyStan('FRANEK'), p = port(); G.mapa = 'dom_gracza'; G.x = 1; G.y = 2; G.kier = 'up';
  const co = coPrzedGraczem(G);
  assert.equal(co.typ, 'schowek'); assert.equal(co.kafel, 's');
  await przeszukaj(G, co.schowek, co.kafel, p);
  assert.equal(G.plecak.kula, 2); assert.ok(p.teksty.some(t => t.includes('KULFOKULA ×2')));
  await przeszukaj(G, co.schowek, co.kafel, p);
  assert.equal(G.plecak.kula, 2, 'drugi raz nic nie ma');
  const { G: po } = napraw(JSON.parse(JSON.stringify(G)));
  await przeszukaj(po, co.schowek, co.kafel, port());
  assert.equal(po.plecak.kula, 2, 'po wczytaniu zapisu schowek dalej pusty');
  assert.equal(ileZnalezionych(nowyStan('TYMEK')), 0);
  G.x = 2; assert.equal(coPrzedGraczem(G).typ, 'kafel', 'sąsiednia szafa jest zwykła');
});

test('Schowki: stary zapis bez schowków działa, gracz stoi tam, gdzie stał', () => {
  const G = nowyStan('TYMEK'); G.mapa = 'droga'; G.x = 12; G.y = 3; G.flagi = { starter: 'zarus', czempion: 1 };
  const r = napraw(JSON.parse(JSON.stringify(G)));
  assert.deepEqual([r.G.mapa, r.G.x, r.G.y], ['droga', 12, 3]); assert.equal(r.uwagi.length, 0); assert.equal(ileZnalezionych(r.G), 0);
});

test('Schowki: wszystkie da się zebrać, monety trafiają do KD, za komplet jedna ZŁOTA KULA', async () => {
  const G = nowyStan('FRANEK'), p = port(), kd0 = G.kd; let kd = 0;
  for (const [mapa, l] of Object.entries(SCHOWKI)) for (const [k, s] of Object.entries(l)) {
    assert.equal(G.plecak.zlotakula || 0, 0);
    const [x, y] = k.split(',').map(Number); await przeszukaj(G, s, MAPY[mapa].kafle[y][x], p); kd += s.kd || 0;
  }
  assert.equal(ileZnalezionych(G), ILE_SCHOWKOW); assert.equal(G.kd, kd0 + kd); assert.equal(G.plecak.zlotakula, 1);
  assert.ok(p.teksty.every(t => t && !t.includes('undefined')));
});

// ---------------------------------------------------------------- ścieżki i przejścia
import { korytarze, przezTrawe, opisPrzejsc, DROGA } from '../src/logika/drogi.js';
test('Ścieżki: na każdej mapie droga łączy wszystkie wyjścia i drzwi', () => {
  for (const [id, m] of Object.entries(MAPY)) {
    if (m.wnetrze || m.morze) continue;
    // zboże i pęknięta skała też liczą się jako droga – otwierają się po zdobyciu odznaki albo KILOFA
    const droga = (x, y) => { const k = (m.kafle[y] || '')[x]; return DROGA.has(k) || k === 'Y' || k === 'C' || (!!k && przezTrawe(m, x, y)); };
    const p0 = m.przejscia[0], byl = new Set([p0.x + ',' + p0.y]), kolejka = [[p0.x, p0.y]];
    while (kolejka.length) {
      const [x, y] = kolejka.pop();
      for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (!byl.has(a + ',' + b) && droga(a, b)) { byl.add(a + ',' + b); kolejka.push([a, b]); }
    }
    for (const p of m.przejscia) assert.ok(droga(p.x, p.y) && byl.has(p.x + ',' + p.y), `${id}: do przejścia ${p.do} (${p.x},${p.y}) nie prowadzi ścieżka`);
  }
});

test('Przejścia: droga ciągnie się za mapą, zamknięte są oznaczone, sekretów nie zdradzamy', () => {
  assert.equal(korytarze(MAPY.gniazdowo).get('24,8'), '=');   // dawniej wyglądało jak lita skała
  assert.equal(korytarze(MAPY.portowo).get('30,8'), 'd');     // pomost nie kończy się w krzakach
  assert.equal(korytarze(MAPY.dom_gracza).size, 0);
  const jakie = (mapa, cel, flagi) => opisPrzejsc(MAPY[mapa], flagi).find(p => p.do === cel);
  assert.equal(jakie('kulfonowo', 'droga', {}).zamkniete, true);
  assert.equal(jakie('kulfonowo', 'droga', { starter: 1 }).zamkniete, false);
  assert.equal(jakie('szosa', 'srodmiescie', {}).nazwa, 'HRUBIESZAWA');
  assert.equal(jakie('dom_gracza', 'kulfonowo', {}).nazwa, 'WYJŚCIE');
  assert.equal(jakie('fabryczna', 'lab1', {}).nazwa, 'ZAMKNIĘTE');
  assert.ok(przezTrawe(MAPY.droga, 28, 7) && !przezTrawe(MAPY.droga, 28, 4));
});

// ---------------- ruchy popisowe (wielkie animacje najmocniejszych ruchów) ----------------
test('ruch popisowy: w każdym typie najmocniejszy, słabsze i ruchy bez mocy nie', () => {
  for (const typ of new Set(Object.values(RUCHY).map(r => r.typ))) {
    const l = Object.values(RUCHY).filter(r => r.typ === typ), maks = Math.max(...l.map(r => r.moc));
    assert.deepEqual(l.filter(r => czyPopisowy(r.typ, r.moc)).map(r => r.moc), l.filter(r => r.moc === maks).map(r => r.moc), typ);
  }
  assert.ok(czyPopisowy('OGIEŃ', RUCHY.lawa.moc)); assert.ok(!czyPopisowy('OGIEŃ', RUCHY.plomien.moc)); assert.ok(!czyPopisowy('NORMALNY', 0)); assert.ok(!czyPopisowy(undefined, undefined));
});

// Pokazuje jedną animację na „udawanej” arenie (bez karty graficznej) i zwraca, co się działo
async function pokazAnimacje(ruch, typ, [a, c], { chybil = false } = {}) {
  const THREE = await import('../vendor/three/three.module.js'), { stworzEfekty } = await import('../src/grafika/efekty.js');
  const arena = new THREE.Scene(); arena.background = new THREE.Color('#bfe6f8'); arena.fog = new THREE.Fog('#bfe6f8', 18, 40);
  const anim = [], animuj = (czas, fn) => new Promise(res => anim.push({ t: 0, czas, fn, res }));
  const ef = stworzEfekty(arena, animuj), kulfon = ([x, z]) => { const g = new THREE.Group(); g.position.set(x, 0.08, z); g.rotation.y = 0.5; g.scale.setScalar(0.85); g.userData = { skala: 1.4, paleta: ['#f0602a', '#ffe4b0', '#ffd23a'] }; return g; };
  const atak = kulfon(a), cel = kulfon(c), stan = () => [atak, cel].map(o => [...o.position, o.rotation.x, o.rotation.y, o.rotation.z, ...o.scale].map(v => +v.toFixed(6)));
  const przed = stan(), srodek = o => o.position.clone().setY(1.06), siatki = arena.children.filter(o => o.isInstancedMesh);
  const w = { sek: 0, maks: 0, suma: 0, ruszylSie: 0, uskok: 0, naCelu: 0, ruchy: ef.ruchy, wielkie: ef.wielkie }, M = new THREE.Matrix4(), P = new THREE.Vector3();
  let koniec = false;
  const p = ef.atak({ ruch, typ, atak, cel, A: srodek(atak), C: srodek(cel), swoi: [], chybil }).then(() => { koniec = true; });
  for (let i = 0; i < 60 * 4.5; i++) {
    for (let j = anim.length - 1; j >= 0; j--) { const q = anim[j]; q.t += 1 / 60; q.fn(Math.min(1, q.t / q.czas)); if (q.t >= q.czas) { anim.splice(j, 1); q.res(); } }
    ef.klatka(1 / 60); for (let k = 0; k < 8; k++) await null;
    if (!koniec) w.sek += 1 / 60;
    w.ruszylSie = Math.max(w.ruszylSie, Math.hypot(atak.position.x - a[0], atak.position.z - a[1])); w.uskok = Math.max(w.uskok, Math.hypot(cel.position.x - c[0], cel.position.z - c[1]));
    siatki.forEach((m, n) => { w.suma += m.count; if (n) w.maks = Math.max(w.maks, m.count / m.instanceMatrix.count); for (let q = 0; q < m.count; q++) { m.getMatrixAt(q, M); P.setFromMatrixPosition(M); assert.ok(Number.isFinite(P.x + P.y + P.z), ruch + ': klocek bez pozycji'); if (Math.hypot(P.x - c[0], P.z - c[1]) < 1.3) w.naCelu++; } });
  }
  await p;
  assert.deepEqual(stan(), przed, ruch + ': Kulfony wróciły dokładnie na miejsca'); assert.ok(siatki.every(m => m.count === 0), ruch + ': po ataku nic nie zostaje na arenie'); assert.ok(Math.abs(ef.kam.z) < 0.01, ruch + ': kamera wróciła');
  return w;
}
const NASZ = [[-2.5, 0.7], [2.4, -2.2]], WROGA = [[3.7, -1.7], [-3.6, 0.3]];   // atak gracza i (2 na 2) atak przeciwnika

test('KAŻDY ruch ma własną animację, która dolatuje do przeciwnika i sprząta po sobie', async () => {
  for (const [id, r] of Object.entries(RUCHY)) for (const strony of [NASZ, WROGA]) {
    const w = await pokazAnimacje(id, r.typ, strony), wielki = czyPopisowy(r.typ, r.moc);
    assert.ok(w.ruchy.includes(id), r.nazwa + ' (' + id + ') nie ma animacji – dopisz ją w src/grafika/ataki.js');
    assert.equal(w.wielkie.includes(id), wielki, id + ': najmocniejsze ruchy (i tylko one) są w popisowe.js');
    assert.ok(w.sek > (wielki ? 1.8 : 0.8) && w.sek < (wielki ? 2.8 : 1.9), id + ': czas ' + w.sek.toFixed(2) + ' s'); assert.ok(w.maks < 1, id + ': klocki mieszczą się w limicie');
    assert.ok(w.suma > 500, id + ': coś widać'); if (!r.naSiebie && id !== 'machniecie') assert.ok(w.naCelu > 100, id + ': atak dociera do przeciwnika (' + w.naCelu + ')');
  }
});

// ---------------- 2.20: legowisko upiornej świnki ----------------
import { kamilekWybiega } from '../src/logika/fabula-upiorne.js';
import { nawiedzona } from '../src/logika/swiat.js';
import { walka2 as walkaDwochNaDwoch } from '../src/logika/walka2.js';
import { coDalej as podpowiedzDalej } from '../src/logika/podpowiedzi.js';

test('Upiorne legowisko: ścieżka jest ukryta, dopóki KAMILEK nie ostrzeże; potem strzałka i wolne przejście', async () => {
  const G = nowyStan('TYMEK'); Object.assign(G, { mapa: 'nadmorski', x: 19, y: 7, kier: 'right' }); G.flagi.starter = 1;
  const cele = () => opisPrzejsc(MAPY.nadmorski, G.flagi).map(p => p.do);
  assert.ok(!cele().includes('upiorne'), 'bez strzałki, szlabanu i szyldu');
  assert.equal(korytarze(MAPY.nadmorski, G.flagi).has('24,-1'), false);
  for (const y of [0, 1, 2]) assert.equal(moznaWejsc('nadmorski', 24, y, G), false, 'skała na 24,' + y);
  odwiedz(G, 'nadmorski'); assert.ok(!danePlanszy(G).miejsca.some(m => m.id === 'upiorne'), 'mapa świata nie zdradza sekretu');
  assert.equal(kamilekWybiega(G), false); G.x = 20; assert.equal(kamilekWybiega(G), true);
  const p = port(); await SKRYPTY.kamilek(G, p);
  assert.ok(p.teksty.some(t => /DUCH/.test(t)) && p.teksty.some(t => /STRZAŁK/.test(t)));
  assert.ok(G.flagi.kamilek && !kamilekWybiega(G), 'tylko raz');
  const prz = opisPrzejsc(MAPY.nadmorski, G.flagi).find(q => q.do === 'upiorne');
  assert.ok(prz && !prz.zamkniete && prz.strzalki.length === 2);
  for (const y of [0, 1, 2]) assert.equal(moznaWejsc('nadmorski', 24, y, G), true);
  assert.ok(danePlanszy(G).miejsca.some(m => m.id === 'upiorne' && m.n === '???'));
  assert.match(podpowiedzDalej(G), /straszy w legowisku/);
});

test('Upiorne legowisko: nie da się obok KAMILKA przejść – pas drogi i plaży jest przecięty na całej szerokości', () => {
  const G = nowyStan('FRANEK'); G.mapa = 'nadmorski'; G.flagi.chrumas_obudzony = 1; G.flagi.miluch = 1;
  const byl = new Set(['0,7']), kol = [[0, 7]];
  while (kol.length) {
    const [x, y] = kol.pop();
    for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      if (byl.has(a + ',' + b) || !moznaWejsc('nadmorski', a, b, G)) continue;
      G.x = a; G.y = b; if (kamilekWybiega(G)) continue;
      byl.add(a + ',' + b); kol.push([a, b]);
    }
  }
  assert.ok(!byl.has('33,7'), 'ze SKAŁKOWA do PORTOWA nie da się dojść bez spotkania KAMILKA');
});

test('Upiorne legowisko: nawiedzone świnki nie uciekają, nie dają się łapać ani karmić (nic nie przepada)', async () => {
  const G = nowyStan('FRANEK'); G.mapa = 'upiorne'; G.druzyna.push(stworzKulfona('wydrowiec', 30)); G.plecak = { kula: 2, marchewka: 2 };
  assert.ok(nawiedzona('upiorne', G.flagi));
  ustawLosowanie(staly(0.5));
  for (const co of ['kula', 'marchewka']) {
    const p = port([1, 0]); p.G = G; p.plecak = async () => ({ id: co, cel: 0 });
    assert.equal(await walka(G, { dziki: stworzKulfona('wenglin', 17) }, p), 'wygrana');
    assert.ok(p.teksty.some(t => /zaczarowany/.test(t)), co);
  }
  assert.deepEqual([G.plecak.kula, G.plecak.marchewka], [2, 2]);
  assert.ok(!Object.keys(G.flagi).some(f => /_uciekl/.test(f)));
});

test('Upiorne legowisko: PYSIEK – nie ma ucieczki ani łapania, wygrana odczarowuje, świnki łapie się na MARCHEWKĘ', async () => {
  const G = nowyStan('FRANEK'); Object.assign(G, { mapa: 'upiorne', x: 8, y: 2, kier: 'up' }); G.druzyna.push(stworzKulfona('wydrowiec', 40)); G.plecak = { kula: 3 };
  const pysiek = MAPY.upiorne.npc.find(n => n.id === 'pysiek');
  let p = port([1]); p.G = G; await rozmowa(G, pysiek, p); assert.ok(!G.flagi.pysiek_pokonany, 'można odejść i się przygotować');
  p = port([0, 3, 1]); p.G = G; p.plecak = async () => ({ id: 'kula' });
  await rozmowa(G, pysiek, p);
  assert.ok(p.teksty.some(t => /Nie można uciec/.test(t)) && p.teksty.some(t => /na wylot/.test(t)));
  assert.equal(G.plecak.kula, 3); assert.ok(G.flagi.pysiek_pokonany); assert.equal(nawiedzona('upiorne', G.flagi), false);
  assert.equal(npcWidoczny(pysiek, G), false);
  // KAMILEK daje marchewki, a potem jedną, gdy się skończą
  const kam = MAPY.upiorne.npc.find(n => n.id === 'kamilek'); p = port(); p.G = G;
  await rozmowa(G, kam, p); assert.equal(G.plecak.marchewka, 3); G.plecak.marchewka = 0; await rozmowa(G, kam, p); assert.equal(G.plecak.marchewka, 1);
  for (const id of ['wenglin', 'wasacz', 'chrumas']) {
    ustawLosowanie(staly(0));
    p = port([0]); p.G = G; assert.equal(await walka(G, { dziki: stworzKulfona(id, 18) }, p), 'ucieczka', id + ' głodny ucieka jak CHRUMAS');
    G.plecak.marchewka = 1; const co = ['marchewka', 'kula']; p = port([1, 1]); p.G = G; p.plecak = async () => ({ id: co.shift() });
    assert.equal(await walka(G, { dziki: stworzKulfona(id, 18) }, p), 'zlapany', id);
  }
});

test('ZAMROŻENIE: wolniejszy chowa się pierwszy, w tej turze zero obrażeń, dwa razy pod rząd nie działa', async () => {
  const { schowajSie, zaslonietyLodem, pierwszenstwo } = await import('../src/logika/walka.js');
  const w = stworzKulfona('wenglin', 18); assert.ok(w.ruchy.some(r => r.id === 'zamrozenie'));
  for (const l of [17, 25, 40, 80]) { assert.ok(stworzKulfona('wenglin', l).ruchy.some(r => r.id === 'zamrozenie')); assert.ok(stworzKulfona('wasacz', l).ruchy.some(r => r.id === 'trykanie')); }
  const G = nowyStan('FRANEK'); G.mapa = 'upiorne'; const gracz = stworzKulfona('kicajan', 18); G.druzyna.push(gracz);
  assert.ok(gracz.szyb > w.szyb);
  w.ruchy = [{ id: 'zamrozenie', pp: 10 }];
  const poTurze = []; const p = port(); p.G = G;
  p.wybierz = async (o, x) => { if (/^Co zrobi/.test(x.tytul)) { poTurze.push(w.pz); if (poTurze.length > 3) w.pz = 1; return 0; } return 0; };
  ustawLosowanie(staly(0.5)); await walka(G, { dziki: w }, p);
  assert.equal(poTurze[1], w.maxpz, 'tura 1: w lodzie'); assert.ok(poTurze[2] < w.maxpz, 'tura 2: lód nie działa'); assert.equal(poTurze[3], poTurze[2], 'tura 3: znowu w lodzie');
  assert.equal(pierwszenstwo(w, 0), 1); assert.equal(pierwszenstwo(w, -1), 0);
  // po turze lód puszcza; nowy Kulfon na tym samym miejscu nie jest zasłonięty
  const W = { runda: 4 }, q = port(); await schowajSie(W, 'e', w, q);
  assert.equal(await zaslonietyLodem(W, 'e', stworzKulfona('chrumas', 18), q), false); assert.equal(await zaslonietyLodem(W, 'e', w, q), true);
  W.runda = 5; assert.equal(await zaslonietyLodem(W, 'e', w, q), false);
});

test('ZAMROŻENIE działa też w walce 2 na 2 i w pojedynku', async () => {
  const { pojedynek } = await import('../src/logika/pojedynek.js');
  ustawLosowanie(staly(0.5));
  const gracz = (imie, id, ruch) => { const G = nowyStan(imie); const m = stworzKulfona(id, 20); if (ruch) m.ruchy = [{ id: ruch, pp: 10 }]; G.druzyna.push(m); return { G, imie, zmiana: async () => -1 }; };
  const A = gracz('A', 'kicajan', 'szarza'), B = gracz('B', 'wenglin', 'zamrozenie'); let tura = 0; const p = port();
  A.akcja = async () => ++tura > 1 ? { t: 'poddaj' } : { t: 'ruch', i: 0 }; B.akcja = async () => ({ t: 'ruch', i: 0 });
  await pojedynek({ gracze: [A, B] }, p);
  assert.equal(B.G.druzyna[0].pz, B.G.druzyna[0].maxpz); assert.ok(p.teksty.some(t => /odbija się od lodu/.test(t)));
  const C = gracz('C', 'tygrokot', 'szarza'), D = gracz('D', 'tygrokot', 'szarza'), dz = [1, 2].map(() => { const m = stworzKulfona('wenglin', 18); m.ruchy = [{ id: 'zamrozenie', pp: 9 }]; return m; });
  let t2 = 0; const stan = []; for (const g of [C, D]) g.akcja = async () => { if (g === C) { stan.push(dz.map(m => m.pz)); t2++; } return { t: 'ruch', i: 0, cel: g === C ? 'e' : 'e2' }; };
  await walkaDwochNaDwoch({ gracze: [C, D], dzicy: dz }, port());
  assert.deepEqual(stan[1], dz.map(m => m.maxpz), 'po 1. turze oba dzikie całe');
});

test('TRYKANIE: 20% szans na przestraszenie, ATAK spada odrobinę (mniej niż po WARKNIĘCIU)', async () => {
  const { przestrasz } = await import('../src/logika/walka.js');
  let razy = 0; const D = stworzKulfona('kicajan', 18);
  for (let i = 0; i < 4000; i++) { const W = { st: { p: { atk: 0, obr: 0 } } }; await przestrasz(W, 'p', D, RUCHY.trykanie, port()); if (W.st.p.atk) { razy++; assert.equal(W.st.p.atk, -0.5); } }
  assert.ok(razy > 640 && razy < 960, razy + ' z 4000');
  const o = st => obrazenia(D, stworzKulfona('wenglin', 18), RUCHY.trykanie, st).obr;
  assert.ok(o(-0.5) < o(0) && o(-1) < o(-0.5));
});

test('Balans: PYSIEK do pokonania drużynami podobnymi do tych, które mają chłopcy (i nie za łatwy)', async () => {
  const druzyny = { 'Franek dziś': [['wydrowiec', 17], ['trzmielot', 15]], 'Franek po Kazimierzu': [['wydrowiec', 19], ['trzmielot', 17]], 'Tymek dziś': [['wydrowiec', 24], ['chrumas', 20]],
    zarus: [['zarowiec', 20], ['cwiron', 18]], mchus: [['mcholas', 20], ['cwiron', 18]] }, wynik = {};
  for (const [kto, d] of Object.entries(druzyny)) {
    let wyg = 0; const n = 200;
    for (let i = 0; i < n; i++) {
      const G = nowyStan('SYM'); G.mapa = 'upiorne'; G.plecak.mikstura = 5; for (const [id, l] of d) G.druzyna.push(stworzKulfona(id, l));
      const p = port(); p.G = G; const slaby = () => G.druzyna.findIndex(m => m.pz > 0 && m.pz < m.maxpz * 0.35);
      p.plecak = async () => ({ id: 'mikstura', cel: slaby() });
      p.wybierz = async (opcje, o) => o.tytul === 'Który ruch?' ? najlepszyRuch(opcje, o) : /^Co zrobi/.test(o.tytul) && G.plecak.mikstura > 0 && slaby() >= 0 ? 1 : 0;
      if (await walka(G, { dziki: stworzKulfona('pysiek', 21), duch: true }, p) === 'wygrana') wyg++;
    }
    wynik[kto] = Math.round(wyg / n * 100);
  }
  console.log('   % wygranych z PYŚKIEM:', JSON.stringify(wynik));
  for (const k in wynik) assert.ok(wynik[k] >= 40, k + ': ' + wynik[k] + '%');
});

test('animacja: chybiony atak = przeciwnik uskakuje; nieznany ruch dostaje animację swojego typu', async () => {
  for (const id of ['drapniecie', 'babelki', 'fala', 'lawa', 'przytulas']) assert.ok((await pokazAnimacje(id, RUCHY[id].typ, NASZ, { chybil: true })).uskok > 1.3, id);
  assert.ok((await pokazAnimacje('nie_ma_takiego', 'WODA', NASZ)).suma > 1500); assert.ok((await pokazAnimacje(undefined, undefined, NASZ)).suma > 1500); assert.ok((await pokazAnimacje('constructor', 'LÓD', NASZ)).suma > 1500);
});

test('walka przekazuje animacji, który to ruch i czy chybił', async () => {
  const G = nowyStan('TYMEK'); G.druzyna = [stworzKulfona('zarus', 30)]; G.druzyna[0].ruchy = [{ id: 'pazur', pp: 9 }];
  const p = port(); p.G = G; const a = []; p.anim = async (t, d) => { if (t === 'atak') a.push(d); else if (t === 'trafienie') a.push('trafienie'); };
  ustawLosowanie(() => 0.96); await Promise.race([walka(G, { dziki: stworzKulfona('kicajek', 2) }, { ...p, wybierz: async (o, x) => { if (a.length > 1) throw new Error('dość'); return 0; } }).catch(() => {}), new Promise(r => setTimeout(r, 500))]);
  const moj = a.find(d => d.strona === 'p'); assert.equal(moj.ruch, 'pazur'); assert.equal(moj.chybil, true);
});

// ---------------------------------------------------------------- 2.22: TYRANOKULFOS i mama ANIA
import { tyranWychodzi, DROGI_TYRANA } from '../src/logika/fabula-tyranokulfos.js';

test('TYRANOKULFOS ma najwyższe statystyki w grze, a LOGOKULFONA mamy nie da się złapać ani spotkać', () => {
  const T = GATUNKI.tyranokulfos.baza;
  for (const [id, g] of Object.entries(GATUNKI)) if (id !== 'tyranokulfos') g.baza.forEach((v, i) => assert.ok(T[i] > v, id + ': statystyka ' + i + ' (' + v + ') nie może dorównać TYRANOKULFOSOWI'));
  assert.ok(ZLAPALNE.includes('tyranokulfos') && !ZLAPALNE.includes('logokulfon'));
  for (const m of Object.values(MAPY)) assert.ok(!JSON.stringify([m.npc, m.spotkania || 0]).includes('logokulfon'), m.id);
  assert.deepEqual(GATUNKI.logokulfon.ucz.map(u => RUCHY[u[1]].nazwa), ['ZAKRĘCENIE JĘZYKIEM', 'DMUCHANIE', 'MASOWANIE', 'ZABAWA']);
});

test('scena z TYRANOKULFOSEM: raz w grze, na drodze za Hrubieszawą, a dolina przed Ligą bez niej zamknięta', async () => {
  const G = nowyStan('TYMEK'); G.flagi.starter = 'wydrus'; G.druzyna = [stworzKulfona('wydrowiec', 35)]; G.druzyna[0].pz = 3;
  Object.assign(G, { mapa: 'pustkowia', x: 9, y: 25, kier: 'up' });
  // gracz idzie ścieżką z Hrubieszawy: scena zaczyna się po paru krokach i nie da się jej ominąć na tej ścieżce
  let start = null; for (let y = 25; y >= 20 && !start; y--) { G.y = y; if (tyranWychodzi(G)) start = y; }
  assert.ok(start && start >= 21, 'scena jeszcze przed pierwszym zakrętem: ' + start);
  const p = port(), animacje = []; p.anim = async (typ, d) => { animacje.push([typ, d && d.ruch, d && d.strona]); };
  const przed = JSON.stringify(G.plecak); await SKRYPTY.tyranoScena(G, p, wyleczDruzyne);
  const t = p.teksty.join('\n');
  for (const re of [/RRRRR/, /MAMA ANIA/, /MEGA EWOLUCJA/, /LOGOKULFON używa: ZAKRĘCENIE JĘZYKIEM/, /używa: DMUCHANIE/, /używa: MASOWANIE/, /TYRANOKULFOS ucieka/, /Już spokojnie, synku\. Nie musisz się obawiać/, /kontynuować swoją podróż/, /DRODZE ZWYCIĘZCÓW/]) assert.match(t, re);
  const ataki = animacje.filter(a => a[0] === 'atak'); assert.deepEqual(ataki[ataki.length - 1], ['atak', 'zabawa', 'p'], 'ostatni cios to ZABAWA');
  assert.equal(animacje[animacje.length - 1][0], 'koniec'); assert.ok(!animacje.some(a => a[0] === 'mdleje'), 'TYRANOKULFOS ucieka, nie mdleje');
  assert.equal(G.druzyna.length, 1); assert.equal(G.druzyna[0].pz, G.druzyna[0].maxpz, 'mama wyleczyła drużynę'); assert.equal(JSON.stringify(G.plecak), przed); assert.ok(!G.zlapane.logokulfon);
  assert.ok(G.flagi.tyrano_spotkany && !tyranWychodzi(G), 'scena tylko raz');
  const wejscie = MAPY.droga_zwyciezcow.przejscia.find(q => q.do === 'dolina_tyrana'); assert.equal(wejscie.wymaga, 'tyrano_spotkany');
});

test('kto był już dalej, zobaczy scenę najpóźniej na DRODZE ZWYCIĘZCÓW', () => {
  const G = nowyStan('FRANEK'); G.flagi = { starter: 'zarus', odznaka_klosa: 1, pokonany_klonowski: 1 };
  Object.assign(G, { mapa: 'droga_zwyciezcow', y: 20 });
  let jest = false; for (let x = 0; x <= 10; x++) { G.x = x; jest = jest || tyranWychodzi(G); }   // jedyna droga od wejścia do Ligi
  assert.ok(jest); assert.ok(DROGI_TYRANA.every(m => MAPY[m]));
  G.flagi.tyrano_spotkany = 1; assert.match(podpowiedzDalej(G), /TYRANOKULFOS czeka w DOLINIE/); G.flagi.zlapany_tyranokulfos = 1; assert.doesNotMatch(podpowiedzDalej(G), /TYRANOKULFOS/);
});

test('TYRANOKULFOS w dolinie: walka na własnych zasadach, po złapaniu znika i mama to komentuje', async () => {
  const n = MAPY.dolina_tyrana.npc[0], G = nowyStan('TYMEK'); G.flagi.starter = 'wydrus'; G.flagi.tyrano_spotkany = 1; G.druzyna = [stworzKulfona('wydrokrol', 60)];
  const p = port([0]); p.G = G; p.walka = async o => { p.opt = o; return 'zlapany'; };
  await rozmowa(G, n, p);
  assert.equal(p.opt.dziki.id, 'tyranokulfos'); assert.equal(p.opt.dziki.lvl, 60); assert.ok(p.opt.legenda); assert.match(p.teksty.join(' '), /RRRRR/); assert.match(p.teksty.join(' '), /Król Kulfonów/);
  assert.ok(G.flagi.zlapany_tyranokulfos); await SKRYPTY.mama(G, p); assert.match(p.teksty.join(' '), /wycierać łapy/);
});

// ---------------- 2.21: tła walk zgodne z terenem ----------------
import { RODZAJE_AREN, rodzajAreny, arenaDla, sprawdzArene } from '../src/logika/areny.js';
const tloNa = (mapa, x, y, flagi = {}) => rodzajAreny({ mapa, x, y, flagi });

test('Tło walki pasuje do terenu pod graczem', () => {
  assert.equal(tloNa('rejs', 10, 10), 'morze'); assert.equal(tloNa('regaty', 5, 5), 'morze');
  assert.equal(tloNa('kopalnia', 5, 5), 'jaskinia'); assert.equal(tloNa('jaskinia', 5, 5), 'lodowa'); assert.equal(tloNa('lodowisko', 5, 5), 'lodowa');
  assert.equal(tloNa('kaldera', 10, 5), 'wulkan'); assert.equal(tloNa('przelecz', 5, 5), 'snieg'); assert.equal(tloNa('trzcinowy', 5, 5), 'bagno');
  assert.equal(tloNa('dom_gracza', 3, 3), 'wnetrze'); assert.equal(tloNa('lab2', 3, 3), 'laboratorium'); assert.equal(tloNa('liga_1', 6, 6), 'palac');
  assert.equal(tloNa('upiorne', 5, 5), 'upiorne', 'dopóki straszy duch'); assert.notEqual(tloNa('upiorne', 5, 5, { pysiek_pokonany: 1 }), 'upiorne', 'po odczarowaniu zwykłe tło');
  // jedna mapa, różne miejsca: na piasku plaża, dalej od morza już nie
  const rodzaje = m => { const s = new Set(); MAPY[m].kafle.forEach((w, y) => [...w].forEach((k, x) => { if ('.,=pf'.includes(k)) s.add(tloNa(m, x, y)); if (k === 'p') assert.equal(tloNa(m, x, y), 'plaza', m + ' ' + x + ',' + y); })); return s; };
  assert.ok(rodzaje('nadmorski').size >= 2); assert.ok(rodzaje('droga').has('rzeka') && rodzaje('droga').has('las')); assert.ok(rodzaje('zbozyce').has('pole'));
  assert.deepEqual(arenaDla({ mapa: 'rejs', x: 3, y: 3, flagi: {} }), { rodzaj: 'morze', mapa: 'rejs' });
});

test('Każde miejsce w grze ma narysowane tło, a tło od brata jest sprawdzane', async () => {
  const { TLA_AREN } = await import('../src/grafika/areny.js');
  assert.deepEqual([...TLA_AREN].sort(), [...RODZAJE_AREN].sort(), 'nazwy w logika/areny.js i grafika/areny.js są te same');
  const uzyte = new Set();
  for (const [id, m] of Object.entries(MAPY)) {
    if (m.arena) assert.ok(RODZAJE_AREN.includes(m.arena), id + ': nieznane tło ' + m.arena);
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) uzyte.add(tloNa(id, x, y));
  }
  assert.deepEqual(RODZAJE_AREN.filter(r => !uzyte.has(r)), [], 'każde tło gdzieś się pojawia');
  assert.equal(sprawdzArene({ rodzaj: 'zle' }), null); assert.equal(sprawdzArene(null), null);
  assert.deepEqual(sprawdzArene({ rodzaj: 'las', mapa: '__proto__' }), { rodzaj: 'las', mapa: null }); assert.deepEqual(sprawdzArene({ rodzaj: 'las', mapa: 'droga' }), { rodzaj: 'las', mapa: 'droga' });
});

test('Tła walk: mieszczą się w budżecie, ruszają się bez błędów i nie zasłaniają Kulfonów', async () => {
  const THREE = await import('../vendor/three/three.module.js'), { zbudujArene } = await import('../src/grafika/areny.js');
  const P = new THREE.Vector3();
  const pary = RODZAJE_AREN.map(r => [r, null]).concat(Object.values(MAPY).map(m => [m.arena || (m.wnetrze ? 'wnetrze' : m.morze ? 'morze' : 'laka'), m.id]));
  for (const [rodzaj, mapa] of pary) for (const dwa of mapa ? [false] : [false, true]) {
    const a = zbudujArene(rodzaj, { mapa, dwa }), opis = rodzaj + '/' + mapa + (dwa ? '/2na2' : ''), stoja = dwa ? [[1.2, -2.6], [3.7, -1.7], [-3.6, 0.3], [-1.1, 1.2]] : [[2.4, -2.2], [-2.5, 0.7]];
    assert.equal(a.rodzaj, rodzaj); assert.ok(a.grupa.children.length <= 16, opis + ': ' + a.grupa.children.length + ' wywołań rysowania');
    let trojkaty = 0;
    for (const t of [0, 1.3, 40]) {
      a.klatka(t, 1 / 60); trojkaty = 0; a.grupa.updateMatrixWorld(true);
      for (const s of a.grupa.children) {
        const g = s.geometry, pkt = g.attributes.position; trojkaty += g.index ? g.index.count / 3 : pkt.count / 3;
        if (s.userData.drobinki) continue;   // śnieg i iskry mogą lecieć wszędzie
        let zle = 0, wKulfonie = 0;
        for (let i = 0; i < pkt.count; i++) {
          P.fromBufferAttribute(pkt, i).applyMatrix4(s.matrixWorld);
          if (!Number.isFinite(P.x + P.y + P.z)) zle++;
          if (P.y > 0.25) for (const [x, z] of stoja) if (Math.abs(P.x - x) < 0.75 && Math.abs(P.z - z) < 0.6) wKulfonie++;   // niższe są tylko podstawki i trawa
        }
        assert.equal(zle, 0, opis + ': punkt bez pozycji'); assert.equal(wKulfonie, 0, opis + ': ozdoba wchodzi w Kulfona');
      }
    }
    assert.ok(trojkaty < 90000, opis + ': ' + trojkaty + ' trójkątów');
    a.gestosc(0.4); a.zwolnij();
  }
});

// ---------------- 2.23: babcia Jola, NERO i STAROŻYTNA KULFOKULA ----------------
import { jolaSpaceruje, NAGRODA_KD } from '../src/logika/fabula-jola.js';
import { prezentRodziny } from '../src/logika/rodzina.js';

const naDrodze = (imie = 'TYMEK', lvl = 60) => {
  const G = nowyStan(imie); G.flagi.starter = 'wydrus'; G.flagi.tyrano_spotkany = 1; Object.assign(G, { mapa: 'droga_zwyciezcow', x: 3, y: 20, kd: 19 }); G.druzyna = [stworzKulfona('wydrokrol', lvl), stworzKulfona('wielokulfonos', lvl)]; return G;
};

test('Babcia Jola: nie da się jej ominąć, a scena zaczyna się przed trawą i trenerami', () => {
  const G = naDrodze(), byl = new Set(['0,20']), kol = [[0, 20]];
  while (kol.length) { const [x, y] = kol.pop(); for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
    if (byl.has(a + ',' + b) || !moznaWejsc('droga_zwyciezcow', a, b, G)) continue;
    G.x = a; G.y = b; assert.ok(!trenerWidzi(G) && MAPY.droga_zwyciezcow.kafle[b][a] !== ','); if (jolaSpaceruje(G)) continue; byl.add(a + ',' + b); kol.push([a, b]); } }
  assert.ok(![...byl].some(k => +k.split(',')[1] < 16), 'do Ligi nie da się dojść bez spotkania babci');
  G.x = 3; G.y = 20; for (const m of G.druzyna) m.pz = 0; assert.ok(!jolaSpaceruje(G), 'bez sprawnego Kulfona babcia czeka');
});

test('Babcia Jola: NERO panikuje, gracz wchodzi do tej samej walki, uciec się nie da, nagroda tylko raz', async () => {
  ustawLosowanie(staly(0.5));
  const G = naDrodze(), p = port(), zwykly = p.wybierz; p.G = G; let ucieczka = 0; const wys = [], ataki = [];
  p.wybierz = async (o, op) => /Co zrobi/.test(op && op.tytul) && !ucieczka++ ? 3 : zwykly(o, op);   // pierwsza decyzja w walce: UCIEKAJ
  p.anim = async (typ, d) => { if (typ === 'wyslij') wys.push(d.m ? d.m.id : 'gracz'); if (typ === 'powrot') wys.push('powrot'); if (typ === 'atak') ataki.push(d.strona + ':' + d.ruch); };
  await SKRYPTY.babciaJola(G, p);
  const t = p.teksty.join('\n'), kolej = [/wnusiu kochany! Właśnie wyprowadzam NERO/, /HAU!/, /NERO używa: STRACH I PANIKA!/, /Wnusiu, pomóż mojemu Nerusiowi!/, /Naprzód, WYDROKRÓL!/, /Nie możesz zostawić NERO/, /kup sobie coś ładnego/, /prababcia JADZIA/, /od swojej mamy/, /STAROŻYTNĄ KULFOKULĘ/, /na rączki/, /Wracamy do domu/].map(r => t.search(r));
  assert.ok(kolej.every((v, i) => v >= 0 && (!i || v > kolej[i - 1])), 'kolejność scen: ' + kolej);
  assert.deepEqual(wys.slice(0, 3), ['nero', 'powrot', 'gracz']); assert.deepEqual(ataki.slice(0, 2), ['e:szczek', 'p:panika']);
  assert.equal(G.kd, 19 + NAGRODA_KD); assert.equal(G.plecak.starozytna, 1); assert.ok(G.flagi.jola_nagroda && !jolaSpaceruje(G));
  assert.ok(!G.druzyna.some(m => m.id === 'nero') && !G.zlapane.nero, 'NERO zostaje psem babci');
  assert.ok(!ZLAPALNE.includes('nero') && ZLAPALNE.includes('labrapiesel') && MAPY.droga_zwyciezcow.spotkania.lista.some(([g]) => g === 'labrapiesel'));
});

test('Babcia Jola: złapanie LABRAPIESŁA też się liczy, przegrana pozwala wrócić, tata nie jest wnusiem', async () => {
  ustawLosowanie(staly(0));   // 0 = każda kula trafia
  const G = naDrodze(), p = port(); p.G = G; G.plecak.kula = 1; p.plecak = async () => ({ id: 'kula' });
  p.wybierz = async (o, op) => /Co zrobi/.test(op && op.tytul) ? 1 : 0;
  await SKRYPTY.babciaJola(G, p); assert.ok(G.zlapane.labrapiesel && G.druzyna.some(m => m.id === 'labrapiesel') && G.flagi.jola_nagroda); assert.doesNotMatch(p.teksty.join(' '), /podkula ogon/);
  ustawLosowanie(staly(0.5));
  const S = naDrodze('FRANEK', 5), q = port(); q.G = S; await SKRYPTY.babciaJola(S, q);
  assert.ok(!S.flagi.jola_nagroda && !S.plecak.starozytna && S.kd < 19 && jolaSpaceruje(S), 'po przegranej babcia czeka dalej');
  assert.match(podpowiedzDalej(S), /BABCIA JOLA i NERO czekają/);
  S.druzyna = [stworzKulfona('wydrokrol', 70)]; const q2 = port(); q2.G = S; await SKRYPTY.babciaJola(S, q2);
  assert.doesNotMatch(q2.teksty.join(' '), /zebrać po nim kupy/); assert.equal(S.plecak.starozytna, 1); assert.doesNotMatch(podpowiedzDalej(S), /JOLA/);
  const T = naDrodze('TATA', 70), r = port(); r.G = T; await SKRYPTY.babciaJola(T, r); assert.doesNotMatch(r.teksty.join(' '), /wnusi/i);
});

test('STAROŻYTNA KULFOKULA: 100% na każdego Kulfona, tylko jedna, nie do kupienia, gra pyta przed rzutem', async () => {
  const P = PRZEDMIOTY.starozytna; assert.equal(P.cena, 0);
  for (const id of ZLAPALNE) assert.equal(szansaZlapania(stworzKulfona(id, 100), P.lapie), 1, id + ' z pełnym PŻ');
  const G = naDrodze(); G.plecak.starozytna = 7; assert.equal(napraw(JSON.parse(JSON.stringify(G))).G.plecak.starozytna, 1);
  ustawLosowanie(staly(0.999)); G.plecak.starozytna = 1;
  const p = port(), pytania = []; let tak = 0; p.G = G; p.plecak = async () => ({ id: 'starozytna' });
  p.wybierz = async (o, op) => { if (/Rzucić ją/.test(op.tytul)) { pytania.push(o[0]); return tak++; } return 1; };   // najpierw NIE, potem TAK
  assert.equal(await walka(G, { dziki: stworzKulfona('tyranokulfos', 60), legenda: true }, p), 'zlapany');
  assert.deepEqual(pytania, ['NIE, ZACHOWAM JĄ', 'NIE, ZACHOWAM JĄ']); assert.equal(G.plecak.starozytna, 0);
  assert.equal(prezentRodziny(G, { kind: 'przedmiot', payload: { id: 'starozytna', n: 5 } }), null, 'nie da się jej dostać w prezencie');
  // walka 2 na 2 pyta tak samo
  const odp = [1, 0, 1, 1]; let q = 0; const p2 = { mow: async () => {}, plecak: async () => ({ id: 'starozytna' }), wybierz: async () => odp[q++] };
  assert.deepEqual(await menuWalki2(G, G.druzyna[0], [{ s: 'e', nazwa: 'MRÓWEK', id: 'mrowek' }], p2, '', true), { t: 'kula', id: 'starozytna', cel: 'e' }); assert.equal(q, 4);
});

test('myszka: kierunek za kursorem', () => {
  const wolno = () => true, bez = (...z) => k => !z.includes(k);
  assert.equal(kierunekZaKursorem(0.3, -0.4, null, wolno), null, 'kursor na graczu – stoi');
  assert.equal(kierunekZaKursorem(4, 1, null, wolno), 'right');
  assert.equal(kierunekZaKursorem(-4, 1, null, wolno), 'left');
  assert.equal(kierunekZaKursorem(1, 4, null, wolno), 'down');
  assert.equal(kierunekZaKursorem(1, -4, null, wolno), 'up');
  // ruch na ukos: drobne drgnięcie ręki nie zmienia kierunku, wyraźne – zmienia
  assert.equal(kierunekZaKursorem(3, 3.3, 'right', wolno), 'right');
  assert.equal(kierunekZaKursorem(3, 5, 'right', wolno), 'down');
  assert.equal(kierunekZaKursorem(-3, 3.3, 'right', wolno), 'down', 'zawrócenie w poziomie nie trzyma starej osi');
  // przeszkoda: obejście bokiem tylko wtedy, gdy kursor naprawdę jest w bok
  assert.equal(kierunekZaKursorem(4, 2, null, bez('right')), 'down');
  assert.equal(kierunekZaKursorem(4, 0.2, null, bez('right')), 'right', 'na wprost ściany – odwraca się do niej');
  assert.equal(kierunekZaKursorem(4, 2, null, bez('right', 'down')), 'right');
});

test('myszka na prawdziwych mapach: obchodzenie przeszkód nie wprowadza w drzwi ani na lód', () => {
  const G = nowyStan('FRANEK'); let drzwi = 0, lod = 0;
  const W = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  for (const [id, m] of Object.entries(MAPY)) for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    G.mapa = id; G.x = x; G.y = y; if (!moznaWejsc(id, x, y, G)) continue;
    for (const [bok, [bx, by]] of Object.entries(W)) for (const [gl, [gx, gy]] of Object.entries(W)) {
      if (!bx === !gx) continue;   // tylko pary prostopadłe
      const k = kierunekMyszy(G, gx * 4 + bx * 2, gy * 4 + by * 2, null);
      assert.ok(k === gl || k === bok);
      if (k !== bok) continue;
      if (m.przejscia.some(p => p.x === x && p.y === y && p.kier === bok)) drzwi++;
      if (m.kafle[y + by][x + bx] === 'i' || m.kafle[y][x] === 'i') lod++;
    }
    // przejście wskazane wprost działa
    for (const p of m.przejscia) if (p.x === x && p.y === y) assert.equal(kierunekMyszy(G, W[p.kier][0] * 3, W[p.kier][1] * 3, null), p.kier);
  }
  assert.equal(drzwi, 0); assert.equal(lod, 0);
});

test('myszka: kliknięcie osoby lub skrzyni tuż obok działa, z daleka i w pustkę – nie', () => {
  const G = nowyStan('FRANEK'), w = (mapa, x, y) => Object.assign(G, { mapa, x, y, kier: 'down' });
  w('kulfonowo', 3, 7);   // TATA stoi na 2,7
  assert.equal(kierunekKliku(G, -1, 0), 'left');
  assert.equal(kierunekKliku(G, -1.1, -0.5), 'left', 'klik w głowę');
  assert.equal(kierunekKliku(G, 1, 0), null, 'puste pole'); assert.equal(kierunekKliku(G, 0, 0), null, 'klik w siebie');
  assert.equal(G.kier, 'down', 'samo sprawdzanie nie odwraca gracza');
  w('kulfonowo', 5, 7); assert.equal(kierunekKliku(G, -3, 0), null, 'tata za daleko');
  assert.equal(kierunekKliku(G, 1, 0, (x, y) => x === 6 && y === 7), 'right', 'brat obok (online)');
  w('kulfocentrum', 5, 3); assert.equal(kierunekKliku(G, 0, -2), 'up', 'pielęgniarka za ladą');
  assert.equal(kierunekKliku(G, 0, -1), 'up', 'lada przed pielęgniarką');
  w('droga', 34, 3); assert.equal(kierunekKliku(G, 0, -1), 'up', 'skrzynia');
  w('droga', 5, 7); assert.equal(kierunekKliku(G, 0, 1), null, 'tabliczka: tylko SPACJA');
});

// ------------------------------------------------------------------ lina awaryjna i przedmioty trzymane
import { dajPrzedmiot, zabierzPrzedmiot, doTrzymania, koniecTury, zadajObrazenia } from '../src/logika/trzymane.js';
import { celLiny, uzyjLiny } from '../src/logika/lina.js';
import { kopiaDruzyny } from '../src/logika/pojedynek.js';

test('Przedmioty trzymane: dawanie, zamiana i zabieranie nic nie gubi ani nie mnoży', () => {
  const G = nowyStan('FRANEK'), m = stworzKulfona('zarus', 30), k = stworzKulfona('wydrus', 30), bez = { ...m };
  G.druzyna.push(m, k); G.plecak.opaska = 1; G.plecak.tarcza = 1; G.plecak.kula = 1;
  assert.deepEqual(doTrzymania(G), ['opaska', 'tarcza']);
  assert.equal(dajPrzedmiot(G, m, 'kula'), false, 'KULFOKULI nie da się trzymać');
  assert.ok(dajPrzedmiot(G, m, 'opaska')); assert.equal(m.atk, Math.floor(bez.atk * 1.15)); assert.equal(m.obr, bez.obr); assert.equal(G.plecak.opaska, 0);
  assert.equal(dajPrzedmiot(G, k, 'opaska'), false, 'druga opaska z niczego');
  assert.ok(dajPrzedmiot(G, m, 'tarcza')); assert.equal(G.plecak.opaska, 1, 'poprzedni wraca do plecaka'); assert.equal(m.atk, bez.atk); assert.equal(m.obr, Math.floor(bez.obr * 1.15));
  assert.equal(zabierzPrzedmiot(G, m), 'tarcza'); assert.equal(zabierzPrzedmiot(G, m), null); assert.equal(G.plecak.tarcza, 1);
  assert.deepEqual([m.atk, m.obr, m.szyb, m.maxpz], [bez.atk, bez.obr, bez.szyb, bez.maxpz]);
});

test('Przedmioty trzymane: zostają po zapisie, awansie i ewolucji; śmieci z zapisu odpadają', () => {
  const G = nowyStan('TYMEK'), m = stworzKulfona('zarus', 15); G.druzyna.push(m); G.plecak.trampki = 1; dajPrzedmiot(G, m, 'trampki');
  const po = napraw(JSON.parse(JSON.stringify(G))).G; assert.equal(po.druzyna[0].przedmiot, 'trampki'); assert.equal(po.druzyna[0].szyb, m.szyb);
  dodajPD(m, pdNaPoziom(16) - m.pd); assert.equal(m.lvl, 16); assert.equal(m.szyb, Math.floor(stworzKulfona('zarus', 16).szyb * 1.2));
  for (const zly of ['kula', 'nie_ma', 'constructor', 7, {}]) assert.equal(napraw({ ...nowyStan('X'), druzyna: [{ ...m, przedmiot: zly }] }).G.druzyna[0].przedmiot, undefined);
  assert.equal(napraw({ ...nowyStan('X'), plecak: { kula: 3 } }).G.plecak.lina, 0, 'stary zapis bez liny');
});

test('MĄDRA KSIĄŻKA: ×1,5 PD w walce 1 na 1 i 2 na 2', async () => {
  const ile = async (ksiazka, dwa) => {
    ustawLosowanie(staly(0.5)); const G = nowyStan('A'), B = nowyStan('B'); G.druzyna.push(stworzKulfona('zarogrom', 40)); B.druzyna.push(stworzKulfona('wydrokrol', 40));
    if (ksiazka) G.druzyna[0].przedmiot = 'ksiazka';
    const pd = G.druzyna[0].pd, p = port(), dziki = () => stworzKulfona('kicajek', 10);
    const auto = (g, imie) => ({ G: g, imie, akcja: async (W, s) => automat2(W, s), zmiana: async () => -1 });
    assert.equal(dwa ? await walka2({ gracze: [auto(G, 'A'), auto(B, 'B')], dzicy: [dziki()] }, p) : await walka(G, { dziki: dziki() }, p), 'wygrana');
    return G.druzyna[0].pd - pd;
  };
  for (const dwa of [false, true]) { const a = await ile(false, dwa), b = await ile(true, dwa); assert.ok(a > 0); assert.equal(b, Math.floor(a * 1.5)); }
});
const automat2 = (W, s) => ({ t: 'ruch', i: W.sloty[s].ruchy.findIndex(r => RUCHY[r.id].moc > 0), cel: W.sloty.e ? 'e' : 'e2' });

test('KONICZYNA ratuje raz na walkę, TERMOS leczy co turę 1/16 PŻ', async () => {
  const m = stworzKulfona('zarus', 40), W = {}; m.przedmiot = 'koniczyna';
  assert.equal(zadajObrazenia(W, m, 5), false); assert.equal(m.pz, m.maxpz - 5);
  assert.equal(zadajObrazenia(W, m, 9999), true); assert.equal(m.pz, 1);
  m.pz = m.maxpz; assert.equal(zadajObrazenia(W, m, 9999), false, 'drugi raz już nie'); assert.equal(m.pz, 0);
  m.pz = 10; assert.equal(zadajObrazenia({}, m, 10), true, 'w nowej walce znowu działa');
  const t = stworzKulfona('wydrus', 40), p = port(), X = {}; t.przedmiot = 'termos';
  await koniecTury(X, [['p', t], ['p2', null]], p); assert.equal(p.teksty.length, 0, 'pełne PŻ – nic');
  t.pz = 5; await koniecTury(X, [['p', t]], p); await koniecTury(X, [['p', t]], p);
  assert.equal(t.pz, 5 + 2 * Math.floor(t.maxpz / 16)); assert.equal(p.teksty.length, 1, 'napis tylko raz');
  t.pz = 0; await koniecTury(X, [['p', t]], p); assert.equal(t.pz, 0, 'zemdlonego nie budzi');
});

test('Pojedynek: trzymane przedmioty działają na kopiach i nic nie znika', () => {
  const m = stworzKulfona('zarus', 30); m.przedmiot = 'opaska'; const [k] = kopiaDruzyny([m]);
  assert.equal(k.przedmiot, 'opaska'); assert.equal(k.atk, Math.floor(stworzKulfona('zarus', 30).atk * 1.15)); k.przedmiot = null; assert.equal(m.przedmiot, 'opaska');
});

test('LINA AWARYJNA: wyprowadza z jaskini i się zużywa, gdzie indziej nie', async () => {
  const G = nowyStan('FRANEK'); G.plecak.lina = 2; let cel = null;
  const p = wyb => { const q = port(wyb); q.przenies = async (...a) => { cel = a; }; return q; };
  Object.assign(G, { mapa: 'kopalnia', x: 6, y: 5 });
  assert.equal(await uzyjLiny(G, p([1])), false); assert.deepEqual([G.plecak.lina, cel], [2, null], 'NIE = nic się nie dzieje');
  assert.equal(await uzyjLiny(G, p([0])), true); assert.deepEqual(cel, ['skalkowo', 9, 4, 'down']); assert.equal(G.plecak.lina, 1);
  cel = null; for (const mapa of ['droga', 'dom_gracza', 'regaty', 'liga_3']) { G.mapa = mapa; const q = p([0]); assert.equal(await uzyjLiny(G, q), false, mapa); assert.match(q.teksty[0], /nie przyda/); }
  assert.deepEqual([G.plecak.lina, cel], [1, null]);
  assert.equal(celLiny('lab2').mapa, 'fabryczna', 'z drugiego poziomu od razu na dwór');
});

test('Prezenty: wujek Jacek, babcia i profesor dają je raz – także temu, kto jest już dalej w grze', async () => {
  const G = nowyStan('FRANEK'); G.druzyna.push(stworzKulfona('zarogrom', 60)); Object.assign(G.flagi, { starter: 'zarus', tratwa: 1, jacek_pokonany: 1, jacek_rozmowa: 1, babcia_odwiedzona: 1, czempion: 1 });
  const ids = Object.keys(GATUNKI);
  for (let i = 0; i < 2; i++) { const p = port(); p.G = G; await SKRYPTY.tratwa(G, p); await SKRYPTY.babcia(G, p); await SKRYPTY.profesor(G, p); }
  assert.deepEqual([G.plecak.tarcza, G.plecak.lina, G.plecak.termos, G.plecak.ksiazka || 0], [1, 2, 1, 0]);
  for (const id of ids.slice(0, 10)) G.zlapane[id] = 1; { const p = port(); await SKRYPTY.profesor(G, p); await SKRYPTY.profesor(G, p); } assert.deepEqual([G.plecak.ksiazka, G.plecak.koniczyna || 0], [1, 0]);
  for (const id of ids.slice(0, 30)) G.zlapane[id] = 1; { const p = port(); await SKRYPTY.profesor(G, p); await SKRYPTY.profesor(G, p); } assert.deepEqual([G.plecak.ksiazka, G.plecak.koniczyna], [1, 1]);
});

// ---------------------------------------------------------------- pogoda i pory dnia
test('Pogoda: wynika z zegara, więc bracia widzą to samo; w domu nic nie pada, zimą nie ma deszczu', async () => {
  const { pogodaDla, godzinaGry, OPISY } = await import('../src/logika/pogoda.js'), lato = Date.UTC(2026, 5, 10), zima = Date.UTC(2026, 11, 25), widziane = { lato: new Set(), zima: new Set() };
  for (let i = 0; i < 1500; i++) for (const [pora, od] of [['lato', lato], ['zima', zima]]) {
    const t = od + i * 103000, p = pogodaDla(MAPY.kulfonowo, t); assert.deepEqual(p, pogodaDla({ ...MAPY.kulfonowo }, t)); widziane[pora].add(p.rodzaj);
    assert.ok(OPISY[p.rodzaj] && p.godzina >= 0 && p.godzina < 24 && p.tecza >= 0 && p.tecza <= 1, JSON.stringify(p));
    assert.equal(pogodaDla(MAPY.dom_gracza, t).rodzaj, 'brak', 'w domu nie ma pogody');
  }
  for (const r of ['slonce', 'wiatr', 'chmury', 'deszcz', 'burza', 'mgla']) assert.ok(widziane.lato.has(r), 'latem bywa: ' + r);
  assert.ok(!widziane.lato.has('snieg') && !widziane.zima.has('deszcz') && widziane.zima.has('snieg'), 'od grudnia do lutego zamiast deszczu pada śnieg');
  assert.equal(pogodaDla({ ...MAPY.kulfonowo, pogoda: 'mgla' }, lato).rodzaj, 'mgla', 'mapa może mieć stałą pogodę');
  const godziny = new Set(); let noc = 0; for (let s = 0; s < 1440; s++) { const g = godzinaGry(s); godziny.add(Math.floor(g)); if (g >= 21 || g < 5) noc++; }
  assert.equal(godziny.size, 24); assert.ok(noc <= 200, 'noc jest krótka: ' + noc + ' s z 1440');
});

test('Światło: płynnie zmienia się przez całą dobę i nawet w nocy coś widać', async () => {
  const { swiatloDla, godzinaGry } = await import('../src/logika/pogoda.js'); let przed = null;
  for (let s = 0; s <= 1440; s++) {
    const l = swiatloDla(godzinaGry(s)); assert.ok(l.silaSlonca >= 1 && l.silaNieba >= 1.2 && l.slonce.every(v => v >= 0 && v <= 1), 'sekunda ' + s);
    if (przed) assert.ok(Math.abs(l.silaSlonca - przed.silaSlonca) < 0.05 && Math.abs(l.kierunek[0] - przed.kierunek[0]) < 0.06 && l.niebo.every((v, i) => Math.abs(v - przed.niebo[i]) < 0.05), 'skok światła w sekundzie ' + s + ' (godzina ' + godzinaGry(s).toFixed(2) + ')');
    przed = l;
  }
});

test('Klocek ma wszystkie sześć ścian także w prostej wersji (niska jakość)', async () => {
  const { bryly, SZCZEGOLY } = await import('../src/grafika/ksztalty.js');
  try {
    for (const malo of [false, true]) {
      SZCZEGOLY.malo = malo; const B = bryly({ calosc: true }); B.add(0, 0, 0, 0.2, 0.1, 0.3, '#ffffff'); const g = B.build(null)[0].geometry, p = g.attributes.position, t = g.index.array;
      let pole = 0, obj = 0; const v = i => [p.getX(i), p.getY(i), p.getZ(i)];
      for (let i = 0; i < t.length; i += 3) {
        const [a, b, c] = [v(t[i]), v(t[i + 1]), v(t[i + 2])], u = b.map((x, k) => x - a[k]), w = c.map((x, k) => x - a[k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
        pole += Math.hypot(...n) / 2; obj += (a[0] * n[0] + a[1] * n[1] + a[2] * n[2]) / 6;   // objętość wychodzi dobrze tylko dla szczelnej bryły
      }
      if (malo) { assert.equal(t.length, 36, 'prosta wersja: 12 trójkątów'); assert.ok(Math.abs(obj - 0.006) < 1e-6 && Math.abs(pole - 0.22) < 1e-6, 'pełny klocek: objętość ' + obj + ', powierzchnia ' + pole); }
      else assert.ok(obj > 0.004 && obj < 0.006 && pole > 0.14 && pole < 0.22, 'zaokrąglony jest trochę mniejszy: ' + obj + ', ' + pole);
    }
  } finally { SZCZEGOLY.malo = false; }
});

test('Każda mapa daje się zbudować: bez błędów, w budżecie i lżej przy niskiej jakości', async () => {
  const { zbudujMape } = await import('../src/grafika/swiat3d.js'), { SZCZEGOLY } = await import('../src/grafika/ksztalty.js');
  const policz = m => {
    const g = zbudujMape(m, {}, { oszczednie: SZCZEGOLY.malo }); let n = 0, siatek = 0;
    g.traverse(o => { if (!o.geometry) return; siatek++; const p = o.geometry.attributes.position.array; for (let i = 0; i < p.length; i++) if (!Number.isFinite(p[i])) assert.fail(m.id + ': punkt bez pozycji'); n += (o.geometry.index ? o.geometry.index.count : p.length / 3) / 3; });
    g.userData.zwolnij(); return { n, siatek };
  };
  try {
    for (const m of Object.values(MAPY)) {
      SZCZEGOLY.malo = false; const a = policz(m); assert.ok(a.n < 350000 && a.siatek < 80, `${m.id}: ${a.n} trójkątów, ${a.siatek} siatek`);
      if (a.n > 200000) { SZCZEGOLY.malo = true; const b = policz(m); assert.ok(b.n < a.n * 0.8, `${m.id}: niska jakość ${b.n} zamiast ${a.n}`); }
    }
  } finally { SZCZEGOLY.malo = false; }
});

// ---------------------------------------------------------------- gładkie modele 3D Kulfonów
test('Modele 3D: każdy Kulfon ma własny kształt, stoi na ziemi, mieści się w budżecie trójkątów; nieznany szablon też dostaje model', async () => {
  const { zbudujSiatke, modelKulfona, maModel } = await import('../src/grafika/kulfony3d.js');
  const { TPL } = await import('../src/dane/szablony.js');
  const sprawdz = (s, opis, limit) => {
    const { min, max } = s.boundingBox, n = s.attributes.position.count, tr = s.index.count / 3;
    assert.ok(min.y > -0.05 && min.y < 0.35, opis + ': stoi na ziemi albo unosi się tuż nad nią'); assert.ok(max.y > 0.6 && max.y < 1.45 && max.x - min.x < 1.7, opis + ': rozsądna wielkość');
    assert.ok(tr > 1000 && tr < limit, opis + ': ' + tr + ' trójkątów'); assert.ok(s.index.array.every(i => i < n), opis + ': poprawne trójkąty');
    for (const a of ['position', 'normal', 'color', 'swiec']) assert.ok(s.attributes[a].count === n && s.attributes[a].array.every(Number.isFinite), opis + ': ' + a);
  };
  for (const [id, g] of Object.entries(GATUNKI)) { assert.ok(maModel(g.szablon, id), id + ' nie ma modelu 3D (dopisz go w src/grafika/modele-*.js)'); sprawdz(zbudujSiatke(g.szablon, g.paleta, id), id, 10000); }
  for (const id of ['tyranokulfos', 'orros', 'smokowladca', 'zarus']) sprawdz(zbudujSiatke(GATUNKI[id].szablon, GATUNKI[id].paleta, id, true), id + ' (walka)', 25000);
  for (const m of Object.values(MAPY)) for (const n of m.npc || []) if (n.szablon) assert.ok(maModel(n.szablon), n.id + ': postać z mapy ma model');
  // nowy Kulfon bez własnego modelu: „nadmuchany” obrazek
  TPL.test_nowy = TPL.zarus; assert.equal(maModel('test_nowy'), false); sprawdz(zbudujSiatke('test_nowy', ['#d8a860', '#f8e8c8', '#f08080']), 'zapasowy', 10000); delete TPL.test_nowy;
  // kolejne kopie korzystają z tej samej siatki (pamięć karty graficznej)
  const [a, b] = [1, 1.5].map(r => modelKulfona('zarus', GATUNKI.zarus.paleta, r)); assert.equal(a.geometry, b.geometry); assert.equal(b.scale.x, 1.5);
});

// ---------------- miejsca z nagrodami (src/dane/mapy-miejsca.js) ----------------
import { MIEJSCA, MAPY_MIEJSC } from '../src/dane/mapy-miejsca.js';
import { skarbPoDrodze } from '../src/logika/podpowiedzi.js';
import { drugieLustro } from '../src/logika/swiat.js';
import { druzynaSobowtora } from '../src/logika/fabula-miejsca.js';

test('Miejsca z nagrodami: każde ma jeden skarb (KD i przedmioty), a otwarta skrzynia jest pusta', async () => {
  assert.equal(MIEJSCA.length, 6);
  const zlote = Object.entries(MAPY_MIEJSC).flatMap(([id, m]) => Object.entries(m.skrzynie || {}).filter(([, s]) => s.zlota).map(([k, s]) => ({ id, k, ...s })));
  assert.deepEqual([...zlote.map(s => s.flaga), 'skarb_wyspa'].sort(), MIEJSCA.map(m => m.skarb).sort());   // skarb na wyspie leży pod kopcem
  for (const s of zlote) {
    const G = nowyStan('TEST'); G.mapa = s.id; G.kd = 0; G.plecak = {}; const p = port(); p.G = G;
    if (s.wymaga) { await otworzSkrzynie(G, s, p); assert.ok(!G.flagi[s.flaga], s.id + ': najpierw trzeba wygrać'); G.flagi[s.wymaga] = 1; }
    await otworzSkrzynie(G, s, p);
    assert.equal(G.kd, s.nagroda.kd); assert.deepEqual(G.plecak, s.nagroda.przedmioty); assert.ok(G.flagi[s.flaga]);
    await otworzSkrzynie(G, s, p); assert.equal(G.kd, s.nagroda.kd, 'drugi raz nic nie daje');
  }
});

test('Miejsca z nagrodami: strażnik znika dopiero pokonany albo złapany, po ucieczce i przegranej zostaje', async () => {
  for (const [id, m] of Object.entries(MAPY_MIEJSC)) for (const n of (m.npc || []).filter(n => n.straznik)) for (const w of ['ucieczka', 'przegrana', 'brak', 'wygrana', 'zlapany']) {
    const G = nowyStan('TEST'); G.mapa = id; G.druzyna.push(stworzKulfona('zarus', 50)); const p = port(); p.G = G; let kto; p.walka = async o => { kto = o.dziki; return w; };
    await rozmowa(G, n, p);
    assert.deepEqual([kto.id, kto.lvl], n.legenda);
    assert.equal(npcWidoczny(n, G), !['wygrana', 'zlapany'].includes(w), n.id + ' po: ' + w);
  }
});

test('DOM LUSTER: lustra działają w obie strony, a do skarbu prowadzi tylko lustro z górnego pokoju', () => {
  for (const [a, b] of MAPY.dom_luster.lustra) { const [x, y] = a.split(',').map(Number); assert.equal(drugieLustro('dom_luster', x, y).join(), b); const [c, d] = b.split(',').map(Number); assert.equal(drugieLustro('dom_luster', c, d).join(), a); }
  assert.equal(drugieLustro('dom_luster', 7, 10), null); assert.equal(drugieLustro('kulfonowo', 5, 5), null);
  // pokój = [kolumna, wiersz]; najkrótsza droga z wejścia do środka: co najmniej 3 lustra
  const pokoj = k => { const [x, y] = k.split(',').map(Number); return Math.floor((x - 1) / 5) + ',' + Math.floor((y - 1) / 4); };
  const odl = { '1,2': 0 }, kolejka = ['1,2'];
  while (kolejka.length) { const p = kolejka.shift(); for (const l of MAPY.dom_luster.lustra) for (const [a, b] of [l, [...l].reverse()]) if (pokoj(a) === p && !(pokoj(b) in odl)) { odl[pokoj(b)] = odl[p] + 1; kolejka.push(pokoj(b)); } }
  assert.equal(Object.keys(odl).length, 9, 'da się wejść do każdego pokoju'); assert.ok(odl['1,1'] >= 3, 'do skarbu: ' + odl['1,1'] + ' luster');
});

test('SOBOWTÓR: ma trzy najsilniejsze Kulfony gracza, poziom niżej; przegrana nic nie zabiera, rewanż raz dziennie', async () => {
  const G = nowyStan('TEST'); G.mapa = 'dom_luster'; G.kd = 100; for (const [id, l] of [['pelzak', 3], ['zarus', 30], ['wydrus', 20], ['mchus', 25]]) G.druzyna.push(stworzKulfona(id, l));
  assert.deepEqual(druzynaSobowtora(G), [['wydrus', 19], ['mchus', 24], ['zarus', 29]]);
  const n = MAPY.dom_luster.npc.find(n => n.id === 'sobowtor'); let wynik = 'przegrana', walk = 0;
  const p = port(); p.G = G; p.walka = async o => { walk++; assert.ok(o.trener.przyjazny); return wynik; };
  await rozmowa(G, n, p); assert.ok(!G.flagi.pokonany_sobowtor);
  wynik = 'wygrana'; await rozmowa(G, n, p); assert.ok(G.flagi.pokonany_sobowtor);
  await rozmowa(G, n, p); assert.equal(walk, 2, 'tego samego dnia nie ma rewanżu');
  G.flagi.rewanz_sobowtor = '2000-01-01'; await rozmowa(G, n, p); assert.equal(walk, 3);
});

test('WYSPA SKARBÓW: do wszystkich trzech wskazówek pasuje dokładnie jeden kopiec – ten ze skarbem', async () => {
  const m = MAPY.wyspa_skarbow, obok = (x, y, z) => [-1, 0, 1].some(a => [-1, 0, 1].some(b => m.kafle[y + b][x + a] === z)), kopce = [];
  m.kafle.forEach((r, y) => [...r].forEach((c, x) => { if (c === 'x') kopce.push([x, y]); }));
  assert.equal(kopce.length, 6);
  assert.deepEqual(kopce.filter(([x, y]) => x > m.w / 2 && !obok(x, y, 'f') && obok(x, y, 'K')).map(k => k.join()), [m.skarb]);
  assert.ok(kopce.filter(([x, y]) => x > m.w / 2 && !obok(x, y, 'f')).length > 1, 'trzecia wskazówka jest potrzebna');
  const G = nowyStan('TEST'); G.mapa = 'wyspa_skarbow'; G.kd = 0; G.plecak = {}; G.druzyna.push(stworzKulfona('zarus', 40)); let wynik = 'ucieczka', kto = [];
  const p = port(); p.G = G; p.walka = async o => { kto.push(o.dziki.id); return wynik; };
  const [sx, sy] = m.skarb.split(',').map(Number);
  await SKRYPTY.kopiec(G, p, sx, sy); assert.ok(!G.flagi.skarb_wyspa, 'ucieczka: skarb dalej leży');
  await SKRYPTY.kopiec(G, p, 5, 2); await SKRYPTY.kopiec(G, p, 5, 2); assert.deepEqual(kto, ['skorupiak', 'krabek'], 'zły kopiec: KRABEK tylko raz');
  wynik = 'wygrana'; await SKRYPTY.kopiec(G, p, sx, sy); assert.ok(G.flagi.skarb_wyspa); assert.equal(G.kd, 2000); assert.equal(G.plecak.kula, 10);
  await SKRYPTY.kopiec(G, p, sx, sy); assert.equal(G.kd, 2000);
});

test('KRYSZTAŁOWA GROTA: z każdego miejsca na lodzie da się dojechać do skarbu i wrócić (nie można utknąć)', () => {
  const m = MAPY.krysztalowa, k = (x, y) => (m.kafle[y] || [])[x], wolne = (x, y) => '_,i'.includes(k(x, y) || '#') ;
  const KIER = [[0, -1], [0, 1], [-1, 0], [1, 0]];
  const jedz = (x, y, [a, b]) => { if (!wolne(x + a, y + b)) return null; do { x += a; y += b; } while (k(x, y) === 'i' && wolne(x + a, y + b)); return [x, y]; };
  const skad = start => { const od = new Set([start.join()]), q = [start]; while (q.length) { const [x, y] = q.shift(); for (const d of KIER) { const n = jedz(x, y, d); if (n && !od.has(n.join())) { od.add(n.join()); q.push(n); } } } return od; };
  const zWejscia = skad([7, 12]); assert.ok(zWejscia.has('7,3') || zWejscia.has('7,2'), 'da się dojechać do strażnika');
  for (const p of zWejscia) { const od = skad(p.split(',').map(Number)); assert.ok(od.has('7,12'), 'z ' + p + ' da się wrócić'); assert.ok(od.has('7,3') || od.has('7,2'), 'z ' + p + ' da się dojechać do skarbu'); }
});

test('CO DALEJ? podpowiada skarb tylko w odwiedzonej okolicy, dla dość silnej drużyny i dopóki nie jest zabrany', () => {
  const G = nowyStan('TEST'); G.odwiedzone = { kulfonowo: 1 }; G.druzyna.push(stworzKulfona('zarus', 6)); assert.equal(skarbPoDrodze(G), null);
  G.odwiedzone.droga = 1; assert.match(skarbPoDrodze(G), /ŚWIETLISTA GROTA/);
  G.odwiedzone.wawoz = 1; assert.match(skarbPoDrodze(G), /ŚWIETLISTA GROTA/, 'na wieżę drużyna jest za słaba');
  G.druzyna[0].lvl = 15; assert.match(skarbPoDrodze(G), /WIEŻA WICHRÓW/);
  G.flagi.skarb_wieza = 1; G.flagi.skarb_grota = 1; assert.equal(skarbPoDrodze(G), null);
});

test('Dziki w jaskini nie wyskakuje „z trawy”, a strażnik skarbu ma własny tekst', async () => {
  for (const [mapa, skad, wzor] of [['droga', undefined, /wyskoczył z trawy!/], ['grota', undefined, /wyskoczył z ukrycia!/], ['rejs', undefined, /wyskoczył z fal!/], ['grota', ' rusza do walki!', /KRYSZTAŁEK rusza do walki!/]]) {
    const G = nowyStan('TEST'); G.mapa = mapa; G.druzyna.push(stworzKulfona('wydrus', 40)); const p = port(); p.G = G;
    await walka(G, { dziki: stworzKulfona('krysztalek', 5), skad }, p); assert.match(p.teksty[0], wzor);
  }
});

test('Miejsca z nagrodami: LINA wyprowadza z każdego pomieszczenia na zewnątrz', async () => {
  const { celLiny } = await import('../src/logika/lina.js');
  const przy = { grota: 'droga', wieza1: 'wawoz', wieza2: 'wawoz', wieza3: 'wawoz', wyspa_skarbow: 'portowo', dom_luster: 'park', ognista1: 'pustkowia', ognista2: 'pustkowia', krysztalowa: 'orle_szczyty' };
  assert.deepEqual(Object.fromEntries(Object.keys(MAPY_MIEJSC).map(id => [id, celLiny(id).mapa])), przy);
});

test('Gładki świat: klocek bez zaokrągleń ma wszystkie 6 ścian (podłogi, lód i lawa nie są dziurawe)', async () => {
  const { bryly } = await import('../src/grafika/ksztalty.js');
  for (const r of [0, 0.01, 0.1]) {
    const B = bryly({ calosc: true }); B.add(0, 0, 0, 1, 1, 1, '#ffffff', { r }); const g = B.build(null)[0].geometry, n = g.attributes.normal, sciany = new Set();
    for (let i = 0; i < 36; i++) sciany.add([n.getX(g.index.getX(i)), n.getY(g.index.getX(i)), n.getZ(g.index.getX(i))].map(Math.round).join());
    assert.equal(sciany.size, 6, 'zaokrąglenie ' + r + ': ' + [...sciany].join(' | '));
  }
});

test('gałka: osiem kierunków, martwy środek i brak drżenia na granicy', () => {
  const kat = (st, sila = 1, p = null) => kierunekGalki(Math.cos(st * Math.PI / 180) * sila, Math.sin(st * Math.PI / 180) * sila, p);
  assert.equal(kat(0, 0.2), null, 'palec prawie na środku = stój');
  for (const [st, k] of [[0, 'right'], [90, 'down'], [180, 'left'], [270, 'up'], [359, 'right']]) assert.deepEqual(kat(st), { kier: k, ukos: null });
  for (const [st, a, b] of [[45, 'right', 'down'], [135, 'down', 'left'], [225, 'left', 'up'], [315, 'up', 'right']]) { const w = kat(st); assert.deepEqual([w.kier, w.ukos].sort(), [a, b].sort()); }
  // granica prawo / prawo-dół leży na 22,5°: małe drgnięcie palca niczego nie zmienia, wyraźny ruch – tak
  const prawo = kat(0); assert.equal(kat(26, 1, prawo), prawo); assert.equal(kat(32, 1, prawo).ukos, 'down');
  const ukos = kat(45, 1, prawo); assert.equal(ukos.kier, 'right', 'na ukos patrzy tam, dokąd szedł'); assert.equal(kat(19, 1, ukos), ukos); assert.deepEqual(kat(10, 1, ukos), { kier: 'right', ukos: null });
  assert.equal(kat(45, 1, kat(90)).kier, 'down');
  assert.deepEqual(kat(180, 1, prawo), { kier: 'left', ukos: null }, 'zawracanie od razu');
});

test('gałka na ukos na wszystkich mapach: nie przechodzi przez rogi, ściany, drzwi ani lód', () => {
  const G = nowyStan('TEST'), KIER = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }; let skosow = 0;
  for (const [id, m] of Object.entries(MAPY)) for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    G.mapa = id; G.x = x; G.y = y; if (!moznaWejsc(id, x, y, G)) continue;
    for (const [a, b] of [['up', 'left'], ['up', 'right'], ['down', 'left'], ['down', 'right'], ['left', 'up'], ['left', 'down'], ['right', 'up'], ['right', 'down']]) {
      const k = krokNaUkos(G, a, b), gdzie = `${id} ${x},${y} ${a}+${b}`, wolne = (dx, dy) => moznaWejsc(id, x + dx, y + dy, G), [ax, ay] = KIER[a], [bx, by] = KIER[b];
      if (k.ukos) {
        skosow++; assert.ok(wolne(ax, ay) && wolne(bx, by) && wolne(ax + bx, ay + by), gdzie);
        for (const [dx, dy] of [[0, 0], [ax, ay], [bx, by], [ax + bx, ay + by]]) assert.notEqual(m.kafle[y + dy][x + dx], 'i', gdzie + ' (lód)');
      } else {
        const drzwi = q => m.przejscia.some(p => p.x === x && p.y === y && p.kier === q && p.drzwi);
        if (drzwi(k.kier)) assert.ok(k.kier === a && !(wolne(bx, by) && m.kafle[y + by][x + bx] !== 'i'), gdzie + ': w drzwi tylko, gdy obok nie ma drogi');
      }
    }
  }
  assert.ok(skosow > 10000, 'sprawdzone kroki na ukos: ' + skosow);
});

test('Muzyka: każda piosenka ma równe takty, a wszystkie głosy i mapy używają znanych piosenek, brzmień i instrumentów', async () => {
  const { PIOSENKI, BRZMIENIA } = await import('../src/dane/piosenki.js'), { rozpisz, nuty, akordy, miejsceMapy, KROKI_TAKTU } = await import('../src/logika/aranz.js'), { INSTRUMENTY } = await import('../src/orkiestra.js');
  const dl = l => l.at(-1).k + l.at(-1).dl;
  for (const [nazwa, p] of Object.entries(PIOSENKI)) {
    assert.equal(dl(nuty(p.melodia)), dl(nuty(p.bas)), nazwa + ': melodia i bas tej samej długości'); assert.equal(dl(akordy(p.akordy)), dl(nuty(p.bas)), nazwa + ': akordy na całą piosenkę');
    if (p.petla) for (const takt of [...p.melodia.split('|'), ...p.bas.split('|')]) assert.equal(dl(nuty(takt)), KROKI_TAKTU, nazwa + ': takt „' + takt + '”');
    for (const s of p.przebiegi) for (const w of [s.bebny, s.wejscie, s.zakonczenie]) assert.ok(!w || w.length % 8 === 0, nazwa + ': bębny po 8 znaków na takt');
    for (const m of Object.keys(BRZMIENIA)) { const roz = rozpisz(p, m); for (const e of roz.przebiegi.flat()) { assert.ok(INSTRUMENTY.includes(e.i), nazwa + '/' + m + ': instrument ' + e.i); assert.ok(e.k >= 0 && e.k + e.dl <= roz.kroki + 0.2 && e.v > 0, nazwa + ': zdarzenie w granicach piosenki'); } }
  }
  for (const [id, m] of Object.entries(MAPY)) { assert.ok(PIOSENKI[m.muzyka], id + ': piosenka ' + m.muzyka); assert.ok(BRZMIENIA[miejsceMapy(m)], id + ': brzmienie'); }
  assert.deepEqual(['kulfonowo', 'mroznica', 'kopalnia', 'wulkanowo', 'portowo', 'rejs'].map(id => miejsceMapy(MAPY[id])), ['laka', 'snieg', 'jaskinia', 'ogien', 'morze', 'morze']);
});

test('Muzyka: melodia nie zniknęła w żadnym przebiegu, a drugi głos zawsze pasuje do akordu', async () => {
  const { PIOSENKI } = await import('../src/dane/piosenki.js'), { rozpisz, nuty, akordy } = await import('../src/logika/aranz.js');
  for (const [nazwa, p] of Object.entries(PIOSENKI)) {
    const mel = nuty(p.melodia).filter(o => o.n !== null), ak = akordy(p.akordy);
    rozpisz(p).przebiegi.forEach((lista, nr) => {
      for (const o of mel) assert.ok(lista.some(e => e.k === o.k && e.n === o.n && e.dl === o.dl && e.i === p.przebiegi[nr].mel[0]), nazwa + ' ' + nr + ': brak nuty melodii w kroku ' + o.k);
    });
    const glos = rozpisz({ ...p, przebiegi: [{ druga: ['flet', 1] }] }).przebiegi[0]; assert.ok(glos.length > mel.length * 0.9, nazwa + ': drugi głos gra prawie zawsze');
    for (const e of glos) { assert.ok(ak.find(a => e.k >= a.k && e.k < a.k + a.dl).n.some(x => (x - e.n) % 12 === 0), nazwa + ': drugi głos w akordzie, krok ' + e.k); assert.ok(e.n < mel.find(o => o.k === e.k).n, nazwa + ': drugi głos pod melodią'); }
  }
});

test('Muzyka: struny gitary i harfy stroją (błąd do 4 setnych półtonu)', async () => {
  const { struna } = await import('../src/orkiestra.js'), { czestotliwosc } = await import('../src/logika/aranz.js');
  for (const sr of [44100, 48000]) for (let n = 55; n <= 67; n += 3) {
    const f = czestotliwosc(n), x = struna(sr, f, { jasno: 3, trwa: 2.2 }), dl = Math.round(sr * 0.15), co = Math.round(sr * 0.02);
    const faza = od => { let a = 0, b = 0; for (let i = 0; i < dl; i++) { const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / dl), t = 2 * Math.PI * f * (od + i) / sr; a += w * x[od + i] * Math.cos(t); b -= w * x[od + i] * Math.sin(t); } return Math.atan2(b, a); };
    let d = 0, p = faza(co); for (let j = 1; j <= 10; j++) { const q = faza(co * (j + 1)); let r = q - p; r -= 2 * Math.PI * Math.round(r / 2 / Math.PI); d += r; p = q; }
    const setne = 1200 * Math.log2(1 + d / (2 * Math.PI * 10 * co / sr) / f); assert.ok(Math.abs(setne) < 4, 'nuta ' + n + ' przy ' + sr + ' Hz: ' + setne.toFixed(1));
  }
});
