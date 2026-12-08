// =====================================================================
// TESTY LOGIKI – bez przeglądarki, w samym Node:  node --test tests/
// Sprawdzają walkę, zapis i fabułę na „udawanym” porcie (bez okienek i grafiki).
// =====================================================================
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { GATUNKI, RUCHY } from '../src/dane/kulfony.js';
import { MAPY, DOM } from '../src/dane/mapy.js';
import { stworzKulfona, dodajPD, ustawLosowanie, pdNaPoziom, wylecz } from '../src/logika/kulfon.js';
import { walka, obrazenia, szansaZlapania } from '../src/logika/walka.js';
import { nowyStan, napraw, zapisz, wczytaj, listaZapisow, doPliku, zPliku } from '../src/logika/stan.js';
import { trenerWidzi, losujSpotkanie, coPrzedGraczem, moznaWejsc } from '../src/logika/swiat.js';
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
    wybierz: async (opcje, o) => wybory.length ? wybory.shift() : (o && o.tytul === 'Który ruch?' ? najlepszyRuch(opcje, o) : 0),
    druzyna: async (G, tryb) => tryb === 'musisz' ? G.druzyna.findIndex(m => m.pz > 0) : -1,
    plecak: async () => null, leczenie: async () => {}, sklep: async () => {}, skrzynka: async () => {}, zapisz: () => {}, koniecEtapu: async () => { p.koniec = true; },
    walka: opt => walka(p.G, opt, p)
  };
  return p;
}
const staly = v => () => v;
// „rozsądny gracz”: bardzo skuteczny ruch > zwykły atak > słaby > zmiana statystyk
function najlepszyRuch(opcje, o) {
  let best = 0, bv = -1;
  opcje.forEach((_, j) => { const t = o.info(j); const v = /BARDZO/.test(t) ? 3 : /moc/.test(t) ? 2 : /słabo/.test(t) ? 1 : 0; if (v > bv) { bv = v; best = j; } });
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
  // podtrenowany: wygrywa i kończy etap
  G.druzyna[0] = stworzKulfona('zarowiec', 16);
  await SKRYPTY.jacek(G, p, MAPY.warsztat.npc[0]);
  assert.ok(G.flagi.jacek_pokonany); assert.ok(p.koniec, 'pokazuje planszę końca etapu');
  assert.ok(p.teksty.some(t => /Most będzie gotowy/.test(t)));
  ustawLosowanie();
});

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
