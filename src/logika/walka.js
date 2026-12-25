// =====================================================================
// SILNIK WALKI – sama logika. Nic tu nie rysuje.
// Walka „rozmawia” z resztą gry przez PORT – obiekt z kilkoma funkcjami:
//   port.mow(tekst)               – pokaż tekst, czekaj na A
//   port.wybierz(opcje, o)        – menu, zwraca numer opcji albo -1 (B)
//   port.druzyna(G, tryb)         – wybór Kulfona z drużyny, zwraca numer albo -1
//   port.plecak(G, wWalce)        – wybór przedmiotu, zwraca { id, cel } albo null
//   port.anim(typ, dane)          – animacja w grafice (np. 'atak', 'trafienie')
// W grze port to prawdziwe okienka i scena 3D; w testach – „udawany” port.
// Ten sam pomysł co w części 1 (startBattle/battleLoop), tylko oddzielony od rysowania.
// =====================================================================
import { GATUNKI, RUCHY, PRZEDMIOTY, skutecznosc } from '../dane/kulfony.js';
import { MAPY } from '../dane/mapy.js';
import { nawiedzona } from './swiat.js';
import { stworzKulfona, przelicz, rnd, losInt, pdZaWygrana, pdDla, dodajPD, ewolucjaGotowa, ewoluuj, wylecz } from './kulfon.js';
import { zadajObrazenia, tekstRatunku, koniecTury } from './trzymane.js';

export const ozyw = (m, czesc) => { m.pz = Math.max(1, Math.floor(m.maxpz * czesc)); };
const mnoznik = s => s >= 0 ? (2 + s) / 2 : 2 / (2 - s);   // stopnie wzmocnienia −6…+6
const NAZWA_STAT = { atk: 'ATAK', obr: 'OBRONA' };

// Skąd wyskakuje dziki Kulfon. Strażnicy skarbów mają własny tekst (opt.skad).
const skadWyskoczyl = m => m && m.morze ? ' wyskoczył z fal!' : m && m.wnetrze ? ' wyskoczył z ukrycia!' : ' wyskoczył z trawy!';

export async function walka(G, opt, port) {
  if (!G.druzyna.some(m => m.pz > 0)) { await port.mow('Nie masz sprawnych Kulfonów – walka się nie zaczyna.'); return 'brak'; }
  const wrog = opt.dziki ? [opt.dziki] : opt.trener.druzyna.map(([id, l]) => stworzKulfona(id, l));
  const pi = G.druzyna.findIndex(m => m.pz > 0);
  const W = { dziki: !!opt.dziki, skad: opt.skad, legenda: !!opt.legenda, duch: !!opt.duch, nawiedzone: !!opt.dziki && !opt.duch && !!GATUNKI[opt.dziki.id].przysmak && nawiedzona(G.mapa, G.flagi || {}), trener: opt.trener || null, wrog, wi: 0, E: wrog[0], pi, P: G.druzyna[pi],
    st: { p: { atk: 0, obr: 0 }, e: { atk: 0, obr: 0 } }, runda: 0, uczestnicy: new Set([pi]) };
  G.widziane[W.E.id] = 1;
  await port.anim('start', W);
  let wynik;
  try {
    wynik = await petla(G, W, port, opt);
    if (wynik === 'wygrana' || wynik === 'zlapany') await sprawdzEwolucje(G, port);
  } finally { await port.anim('koniec', W); }
  if (wynik === 'przegrana') { for (const m of G.druzyna) wylecz(m); }
  return wynik;
}

const pre = (W, s) => s === 'e' ? (W.duch ? 'Duch ' : W.dziki ? 'Dziki ' : 'Wrogi ') : '';

// opt.wstep(W, port)   – własny początek walki zamiast „Dziki … wyskoczył z trawy!” (2.23: najpierw na arenie stoi NERO babci Joli)
// opt.bezUcieczki      – zdanie, które gracz widzi, gdy wybierze UCIEKAJ (wtedy uciec się nie da)
async function petla(G, W, port, opt = {}) {
  if (opt.wstep) { await opt.wstep(W, port); W.P = G.druzyna[W.pi]; }
  else if (W.duch) await port.mow('UUUIIIIK! Duch ' + W.E.nazwa + ' leci prosto na ciebie!');
  else if (W.nawiedzone) await port.mow('Zaczarowany ' + W.E.nazwa + ' wypada z mgły i atakuje! Oczy świecą mu na fioletowo!');
  else if (W.legenda) await port.mow('Legendarny ' + W.E.nazwa + ' staje do walki!');
  else if (W.dziki) await port.mow('Dziki ' + W.E.nazwa + (W.skad || skadWyskoczyl(MAPY[G.mapa])));
  else {
    await port.mow(W.trener.imie + ' chce walczyć!');
    await port.anim('wyslij', { strona: 'e' });
    await port.mow(W.trener.imie + ' wysyła ' + W.E.nazwa + '!');
  }
  await port.anim('wyslij', { strona: 'p' });
  await port.mow('Naprzód, ' + W.P.nazwa + '!');
  // Wybredny Kulfon (CHRUMAS): bez swojego przysmaku od razu ucieka z walki
  const przysmak = W.dziki && !W.legenda && !W.nawiedzone && GATUNKI[W.E.id].przysmak;
  W.glodny = !!przysmak;
  if (W.glodny) await port.mow(W.E.nazwa + ' węszy nerwowo i rozgląda się… Wygląda na BARDZO głodnego!');
  for (;;) {
    const akcja = await menuWalki(G, W, port);
    if (akcja.t === 'przysmak') {
      G.plecak[akcja.id]--;
      await port.mow(G.imie + ' rzuca ' + (PRZEDMIOTY[akcja.id].biernik || PRZEDMIOTY[akcja.id].nazwa) + '!');
      if (W.glodny && akcja.id === przysmak) {
        W.glodny = false; W.nakarmiony = true;
        await port.anim('status', { strona: 'e', w_gore: true });   // podskakuje z radości
        await port.mow(W.E.nazwa + ' chrupie… chrum, chrum! Jest zachwycony i już nie ucieknie!');
        await port.mow('(Teraz osłab go w walce i rzuć KULFOKULĘ.)');
        W.runda++; continue;   // je – w tej turze nie atakuje
      }
      await port.mow(W.E.nazwa + ' nie zwraca uwagi na ' + (PRZEDMIOTY[akcja.id].biernik || PRZEDMIOTY[akcja.id].nazwa) + '.');
    } else if (W.glodny && akcja.t !== 'ucieczka') {
      // nic nie zużywamy – tylko uczymy, że trzeba go najpierw nakarmić
      G.flagi[W.E.id + '_uciekl'] = 1;   // np. chrumas_uciekl – hodowczyni da wtedy wyraźniejszą podpowiedź
      await port.mow(W.E.nazwa + ' nie wyczuł nic do jedzenia… i UCIEKŁ w krzaki!');
      return 'ucieczka';
    }
    if (akcja.t === 'ucieczka') {
      if (!W.dziki) { await port.mow('Z walki z trenerem nie można uciec!'); continue; }
      if (W.duch) { await port.mow('Duch zagradza drogę! Nie można uciec!'); continue; }
      if (W.legenda) { await port.mow('Z walki z legendą nie można uciec!'); continue; }
      if (opt.bezUcieczki) { await port.mow(opt.bezUcieczki); continue; }
      if (W.P.szyb >= W.E.szyb || rnd() < 0.6) { await port.mow('Udało się uciec!'); return 'ucieczka'; }
      await port.mow('Nie udało się uciec!');
    } else if (akcja.t === 'kula') {
      G.plecak[akcja.id]--; if (await rzutKula(G, W, port, akcja.id)) return 'zlapany';
    } else if (akcja.t === 'leczenie') {
      G.plecak[akcja.id]--; const m = G.druzyna[akcja.cel], ile = Math.min(PRZEDMIOTY[akcja.id].leczy, m.maxpz - m.pz);
      m.pz += ile; await port.anim('pz', { strona: m === W.P ? 'p' : null });
      await port.mow(m.nazwa + ' odzyskuje ' + ile + ' PŻ!');
    } else if (akcja.t === 'ozyw') {
      G.plecak[akcja.id]--; ozyw(G.druzyna[akcja.cel], PRZEDMIOTY[akcja.id].ozywia);
      await port.mow(G.druzyna[akcja.cel].nazwa + ' budzi się i znowu może walczyć!');
    } else if (akcja.t === 'zmiana') {
      await port.mow('Wróć, ' + W.P.nazwa + '!'); await port.anim('powrot', { strona: 'p' });
      W.pi = akcja.i; W.P = G.druzyna[akcja.i]; W.st.p = { atk: 0, obr: 0 }; puscPrzytul(W, 'p'); W.uczestnicy.add(akcja.i);
      await port.anim('wyslij', { strona: 'p' }); await port.mow('Naprzód, ' + W.P.nazwa + '!');
    }
    if (akcja.t === 'ruch') {
      const ei = ruchWroga(W);
      const prP = pierwszenstwo(W.P, akcja.i), prE = pierwszenstwo(W.E, ei);
      const pPierwszy = prP !== prE ? prP > prE : W.P.szyb > W.E.szyb || (W.P.szyb === W.E.szyb && rnd() < 0.5);
      for (const s of pPierwszy ? ['p', 'e'] : ['e', 'p']) {
        await atak(W, s, s === 'p' ? akcja.i : ei, port);
        if (W.E.pz <= 0 || W.P.pz <= 0) break;
      }
    } else await atak(W, 'e', ruchWroga(W), port);
    if (W.E.pz <= 0) { const r = await wrogMdleje(G, W, port); if (r) return r; }
    if (W.P.pz <= 0) { const r = await graczMdleje(G, W, port); if (r) return r; }
    await koniecTury(W, [['p', W.P]], port);
    W.runda++;
  }
}

async function menuWalki(G, W, port) {
  for (;;) {
    const c = await port.wybierz(['WALCZ', 'PLECAK', 'KULFONY', 'UCIEKAJ'], { tytul: 'Co zrobi ' + W.P.nazwa + '?', kolumny: 2, anuluj: false, zapamietaj: 'walka' });
    if (c === 0) {
      if (W.P.ruchy.every(r => r.pp <= 0)) { await port.mow(W.P.nazwa + ' nie ma już siły na ruchy! Atakuje z rozpędu!'); return { t: 'ruch', i: -1 }; }
      const k = await port.wybierz(W.P.ruchy.map(r => RUCHY[r.id].nazwa + '  ' + r.pp + '/' + RUCHY[r.id].pp), { tytul: 'Który ruch?', kolumny: 2, info: i => opisRuchu(W.P.ruchy[i], W.E) });
      if (k < 0) continue;
      if (W.P.ruchy[k].pp <= 0) { await port.mow('Brak PP na ten ruch!'); continue; }
      return { t: 'ruch', i: k };
    }
    if (c === 1) {
      const r = await port.plecak(G, true);
      if (!r) continue;
      if (PRZEDMIOTY[r.id].lapie) {
        if (!W.dziki) { await port.mow('Nie można łapać Kulfonów innego trenera!'); continue; }
        if (W.duch) { await port.mow('KULFOKULA przeleciałaby przez ducha na wylot! Ducha nie da się złapać.'); continue; }
        if (W.nawiedzone) { await port.mow(W.E.nazwa + ' jest zaczarowany przez ducha! Dopóki duch straszy, świnek nie da się złapać.'); continue; }
        if (!await naPewnoRzucic(port, r.id, W.E.nazwa)) continue;
        return { t: 'kula', id: r.id };
      }
      if (PRZEDMIOTY[r.id].ozywia) {
        const m = G.druzyna[r.cel];
        if (!m || m.pz > 0) { await port.mow('OŻYWIACZ działa tylko na zemdlonego Kulfona.'); continue; }
        return { t: 'ozyw', id: r.id, cel: r.cel };
      }
      if (PRZEDMIOTY[r.id].leczy) {
        const m = G.druzyna[r.cel];
        if (!m || m.pz <= 0) { await port.mow('Ten Kulfon zemdlał – mikstura go nie obudzi.'); continue; }
        if (m.pz >= m.maxpz) { await port.mow(m.nazwa + ' ma pełne PŻ.'); continue; }
        return { t: 'leczenie', id: r.id, cel: r.cel };
      }
      if (PRZEDMIOTY[r.id].przysmak) {
        if (!W.dziki) { await port.mow('W walce z trenerem nie ma czasu na przekąski!'); continue; }
        if (W.duch || W.nawiedzone) { await port.mow(W.duch ? 'Duch tylko patrzy na smakołyk i smutno wzdycha: „Uuu…”' : W.E.nazwa + ' jest zaczarowany i nawet nie patrzy na jedzenie. Najpierw trzeba pokonać ducha!'); continue; }
        return { t: 'przysmak', id: r.id };
      }
      continue;
    }
    if (c === 2) {
      const i = await port.druzyna(G, 'walka');
      if (i < 0) continue;
      if (i === W.pi) { await port.mow(W.P.nazwa + ' już walczy!'); continue; }
      if (G.druzyna[i].pz <= 0) { await port.mow('Ten Kulfon nie ma sił do walki!'); continue; }
      return { t: 'zmiana', i };
    }
    if (c === 3) return { t: 'ucieczka' };
  }
}

// Kula, która jest tylko jedna w grze: pytamy, zanim poleci. Pierwsza odpowiedź to NIE, żeby nie wyrzucić jej, klikając za szybko.
export async function naPewnoRzucic(port, id, nazwa) {
  const p = PRZEDMIOTY[id];
  if (!p.jedyna) return true;
  await port.mow('To jedyna ' + p.nazwa + ' w całej grze! Na pewno chcesz ją rzucić w ' + nazwa + '?');
  return await port.wybierz(['NIE, ZACHOWAM JĄ', 'TAK, RZUCAM!'], { tytul: 'Rzucić ją teraz?' }) === 1;
}

export function opisRuchu(slot, cel) {
  const r = RUCHY[slot.id];
  if (r.przytul) return r.typ + ' · przeciwnik nie może się ruszyć 1–2 tury';
  if (r.schowaj) return r.typ + ' · chowa się: do końca tury nic go nie zrani';
  if (!r.moc) return r.typ + ' · zmienia ' + NAZWA_STAT[r.efekt[0]];
  const e = skutecznosc(r.typ, GATUNKI[cel.id].typ);
  return r.typ + ' · moc ' + r.moc + (e > 1 ? ' · BARDZO SKUTECZNY' : e === 0 ? ' · NIE DZIAŁA' : e < 1 ? ' · słabo skuteczny' : '') + (r.przestrasz ? ' · może przestraszyć' : '');
}

function ruchWroga(W) {
  const ok = W.E.ruchy.map((r, i) => i).filter(i => W.E.ruchy[i].pp > 0);
  if (!ok.length) return -1;
  const sila = ok.filter(i => RUCHY[W.E.ruchy[i].id].moc > 0);
  if (sila.length && rnd() < 0.75) return sila[losInt(0, sila.length - 1)];
  return ok[losInt(0, ok.length - 1)];
}

// Wzór obrażeń jak w części 1: ((2·lvl/5+2)·moc·A/D)/50+2, ×1,5 za zgodny typ, ×skuteczność, ×1,5 krytyk, ×(0,85–1)
export function obrazenia(A, D, ruch, stA = 0, stD = 0, krytyk = false, losowy = 1) {
  const e = skutecznosc(ruch.typ, GATUNKI[D.id].typ);
  const moc = ruch.wariat && A.pz * 3 < A.maxpz ? ruch.moc * 2 : ruch.moc;   // MAŁY, ALE WARIAT: w opałach bije dwa razy mocniej
  let d = Math.floor(((2 * A.lvl / 5 + 2) * moc * (A.atk * mnoznik(stA)) / (D.obr * mnoznik(stD))) / 50) + 2;
  if (GATUNKI[A.id].typ === ruch.typ) d *= 1.5;
  d *= e; if (krytyk) d *= 1.5;
  return { obr: e === 0 ? 0 : Math.max(1, Math.floor(d * losowy)), e };
}

async function atak(W, s, idx, port) {
  const A = s === 'p' ? W.P : W.E, D = s === 'p' ? W.E : W.P, sD = s === 'p' ? 'e' : 'p';
  const slot = idx >= 0 ? A.ruchy[idx] : null, idRuchu = slot ? slot.id : 'szarza', r = RUCHY[idRuchu];
  if (await przytulony(W, s, A, port)) return;
  if (slot) slot.pp--;
  await port.mow(pre(W, s) + A.nazwa + ' używa: ' + r.nazwa + '!');
  const chybil = rnd() * 100 >= r.cel;   // losujemy PRZED animacją, żeby było widać, że przeciwnik uskoczył
  await port.anim('atak', { strona: s, ruch: idRuchu, typ: r.typ, moc: r.moc, chybil });
  if (chybil) { await port.mow('Ale chybił!'); return; }
  if (r.schowaj) return schowajSie(W, s, A, port);
  if (!r.naSiebie && await zaslonietyLodem(W, sD, D, port)) return;
  if (r.przytul) return przytulas(W, s, sD, D, port);
  if (!r.moc) {
    const [stat, zm] = r.efekt, kto = r.naSiebie ? s : sD, st = W.st[kto], ofiara = r.naSiebie ? A : D;
    if ((zm < 0 && st[stat] <= -6) || (zm > 0 && st[stat] >= 6)) { await port.mow('Nic się nie stało!'); return; }
    st[stat] = Math.max(-6, Math.min(6, st[stat] + zm));
    await port.anim('status', { strona: kto, w_gore: zm > 0 });
    await port.mow(ofiara.nazwa + ': ' + NAZWA_STAT[stat] + (zm > 0 ? ' rośnie!' : ' spada!'));
    return;
  }
  const kryt = czyKryt(r);
  const { obr, e } = obrazenia(A, D, r, W.st[s].atk, W.st[sD].obr, kryt, 0.85 + rnd() * 0.15);
  if (e === 0) { await port.mow('To nie działa na ' + D.nazwa + '...'); return; }
  await port.anim('trafienie', { strona: sD, e, kryt, typ: r.typ });
  if (r.wariat && A.pz * 3 < A.maxpz) await port.mow(A.nazwa + ' jest mały, ale WARIAT! Bije podwójnie!');
  const uratowany = zadajObrazenia(W, D, obr);
  await port.anim('pz', { strona: sD });
  if (uratowany) await port.mow(tekstRatunku(D));
  if (kryt) await port.mow('Trafienie krytyczne!');
  if (e > 1) await port.mow('To bardzo skuteczne!'); else if (e < 1) await port.mow('To niezbyt skuteczne...');
  await przestrasz(W, sD, D, r, port);
}

// --- ruchy specjalne części 2 (wspólne dla walki 1 na 1 i 2 na 2) ---
export const czyKryt = r => rnd() < 1 / (r.kryt || 16);
// PRZYTULAS: trafiony Kulfon 1–2 tury nie może się ruszyć; nie działa dwa razy pod rząd
export async function przytulas(W, s, sD, D, port) {
  W.trzyma = W.trzyma || {}; W.ostPrzytul = W.ostPrzytul || {};
  if (W.ostPrzytul[s] === W.runda - 1 || W.trzyma[sD] > 0) { W.ostPrzytul[s] = -9; await port.mow('Nic się nie stało! (PRZYTULAS nie działa dwa razy pod rząd)'); return; }
  W.ostPrzytul[s] = W.runda; W.trzyma[sD] = rnd() < 0.5 ? 1 : 2;
  await port.anim('status', { strona: sD, w_gore: false });
  await port.mow(D.nazwa + ' jest mocno przytulony i nie może się ruszyć!');
}
export async function przytulony(W, s, A, port) {
  if (!W.trzyma || !(W.trzyma[s] > 0)) return false;
  W.trzyma[s]--;
  await port.mow(A.nazwa + ' jest przytulony i nie może się ruszyć!');
  return true;
}
// ZAMROŻENIE (2.20): Kulfon chowa się w bryle lodu i do końca tury nic go nie rani. Rusza się wtedy PIERWSZY
// (inaczej wolna świnka chowałaby się już po ciosie). Nie działa dwa razy pod rząd, żeby walka nie trwała bez końca.
export const pierwszenstwo = (m, i) => i >= 0 && m.ruchy[i] && RUCHY[m.ruchy[i].id].schowaj ? 1 : 0;
export async function schowajSie(W, s, A, port) {
  W.schowany = W.schowany || {}; const ost = W.schowany[s];
  if (ost && ost.m === A && ost.runda === W.runda - 1) { await port.mow('Lód jeszcze nie zdążył zamarznąć! (ZAMROŻENIE nie działa dwa razy pod rząd)'); return; }
  W.schowany[s] = { m: A, runda: W.runda };
  await port.mow(A.nazwa + ' chowa się w bryle lodu! W tej turze nic go nie zrani.');
}
export async function zaslonietyLodem(W, s, D, port) {
  const x = W.schowany && W.schowany[s];
  if (!x || x.m !== D || x.runda !== W.runda) return false;
  await port.mow('Atak odbija się od lodu! ' + D.nazwa + ' siedzi w środku cały i zdrowy.');
  return true;
}
// TRYKANIE (2.20): r.przestrasz % szans, że trafiony się przestraszy i straci ODROBINĘ ataku
// (pół stopnia, czyli ok. 20%; zwykłe ruchy, np. WARKNIĘCIE, zabierają cały stopień)
export async function przestrasz(W, s, D, r, port) {
  if (!r.przestrasz || D.pz <= 0 || rnd() * 100 >= r.przestrasz || W.st[s].atk <= -6) return;
  W.st[s].atk = Math.max(-6, W.st[s].atk - 0.5);
  await port.anim('status', { strona: s, w_gore: false });
  await port.mow(D.nazwa + ' przestraszył się! Jego ATAK odrobinę spada!');
}
const puscPrzytul = (W, s) => { if (W.trzyma) W.trzyma[s] = 0; };

async function wrogMdleje(G, W, port) {
  await port.anim('mdleje', { strona: 'e' });
  await port.mow(W.duch ? 'Duch ' + W.E.nazwa + ' rozpływa się w białą mgiełkę!' : pre(W, 'e') + W.E.nazwa + ' mdleje!');
  // PD dostaje każdy Kulfon, który brał udział w walce z tym przeciwnikiem i nadal stoi (dzielone po równo)
  const zywi = [...W.uczestnicy].filter(i => G.druzyna[i] && G.druzyna[i].pz > 0);
  const cale = pdZaWygrana(W.E, !W.dziki), kazdy = Math.max(1, Math.floor(cale / Math.max(1, zywi.length)));
  for (const i of zywi) await dajPD(G.druzyna[i], kazdy, port, W);
  // 2.15.1: po finale z dr. Klonowskim reszta drużyny „patrzy i uczy się” – połowa PD dla Kulfonów, które nie walczyły
  // (mniej nabijania poziomów przed Ligą: przy 6 Kulfonach ok. 3,5 raza mniej walk)
  const widzowie = G.flagi && G.flagi.pokonany_klonowski ? G.druzyna.filter((m, i) => m.pz > 0 && !zywi.includes(i)) : [];
  if (widzowie.length) {
    const pol = Math.max(1, Math.floor(cale / 2));
    await port.mow('Reszta drużyny patrzy i uczy się: +' + pol + ' PD dla każdego!');
    for (const m of widzowie) await dajPD(m, pol, port, W, pdDla(m, pol) === pol);   // z KSIĄŻKĄ dostaje więcej – wtedy osobny napis
  }
  W.uczestnicy = new Set([W.pi]);
  if (!W.dziki) {
    W.wi++;
    if (W.wi < W.wrog.length) {
      W.E = W.wrog[W.wi]; W.st.e = { atk: 0, obr: 0 }; puscPrzytul(W, 'e'); G.widziane[W.E.id] = 1;
      await port.anim('wyslij', { strona: 'e' });
      await port.mow(W.trener.imie + ' wysyła ' + W.E.nazwa + '!'); return null;
    }
    await port.anim('wygrana', {});
    await port.mow('Pokonano: ' + W.trener.imie + '!');
    for (const t of W.trener.przegrana || []) await port.mow(t);
    if (W.trener.kd) { G.kd += W.trener.kd; await port.mow(G.imie + ' otrzymuje ' + W.trener.kd + ' KD za wygraną!'); }
  } else await port.anim('wygrana', {});
  return 'wygrana';
}

async function dajPD(m, ile0, port, W, cicho = false) {
  const ile = pdDla(m, ile0);
  if (!cicho) await port.mow(m.nazwa + ' zdobywa ' + ile + ' pkt. doświadczenia!');
  for (const z of dodajPD(m, ile)) {
    if (z.typ === 'poziom') { if (m === W.P) await port.anim('pz', { strona: 'p' }); await port.anim('poziom', {}); await port.mow(m.nazwa + ' awansuje na poziom ' + z.lvl + '!'); }
    if (z.typ === 'ruch') await nauczRuchu(m, z.id, port);
  }
}

export async function nauczRuchu(m, id, port) {
  const r = RUCHY[id];
  if (m.ruchy.length < 4) { m.ruchy.push({ id, pp: r.pp }); await port.mow(m.nazwa + ' uczy się ruchu ' + r.nazwa + '!'); return true; }
  await port.mow(m.nazwa + ' chce nauczyć się ruchu ' + r.nazwa + ', ale zna już 4 ruchy.');
  const c = await port.wybierz(['TAK', 'NIE'], { tytul: 'Zapomnieć jeden ze starych ruchów?' });
  if (c === 0) {
    const k = await port.wybierz(m.ruchy.map(x => RUCHY[x.id].nazwa), { tytul: 'Który ruch zapomnieć?' });
    if (k >= 0) {
      const stary = RUCHY[m.ruchy[k].id].nazwa; m.ruchy[k] = { id, pp: r.pp };
      await port.mow('Raz, dwa, trzy... ' + m.nazwa + ' zapomina ' + stary + ' i uczy się ' + r.nazwa + '!'); return true;
    }
  }
  await port.mow(m.nazwa + ' nie nauczył się ruchu ' + r.nazwa + '.');
  return false;
}

async function graczMdleje(G, W, port) {
  await port.anim('mdleje', { strona: 'p' });
  await port.mow(W.P.nazwa + ' mdleje!');
  if (G.druzyna.some(m => m.pz > 0)) {
    let i = -1;
    while (i < 0 || G.druzyna[i].pz <= 0) i = await port.druzyna(G, 'musisz');
    W.pi = i; W.P = G.druzyna[i]; W.st.p = { atk: 0, obr: 0 }; puscPrzytul(W, 'p'); W.uczestnicy.add(i);
    await port.anim('wyslij', { strona: 'p' });
    await port.mow('Naprzód, ' + W.P.nazwa + '!'); return null;
  }
  if (W.trener && W.trener.przyjazny) {
    await port.mow(G.imie + ' nie ma już sprawnych Kulfonów!');
    for (const t of W.trener.wygrana || ['Dobra walka! Trenuj dalej!']) await port.mow(t);
    return 'przegrana';
  }
  const strata = Math.floor(G.kd / 2); G.kd -= strata;
  await port.mow(G.imie + ' nie ma już sprawnych Kulfonów!');
  await port.mow(G.imie + ' w pośpiechu gubi ' + strata + ' KD...');
  await port.mow('...i biegnie tam, gdzie ostatnio leczył Kulfony!');
  return 'przegrana';
}

// Szansa złapania (wzór z części 1): im mniej PŻ, tym łatwiej
export function szansaZlapania(E, mnoznikKuli = 1) {
  const p = ((3 * E.maxpz - 2 * E.pz) * GATUNKI[E.id].lap) / (3 * E.maxpz * 255);
  return Math.min(1, p * 1.4 * mnoznikKuli + 0.05);
}

async function rzutKula(G, W, port, id) {
  const P = PRZEDMIOTY[id];
  await port.mow(G.imie + ' rzuca ' + (P.biernik || P.nazwa) + '!');
  const p = szansaZlapania(W.E, P.lapie), zlapany = rnd() < p;
  const potrz = zlapany ? 3 : Math.min(2, Math.floor(rnd() * 3 * p + rnd() * 1.2));
  await port.anim('kula', { potrzasniecia: potrz, zlapany });
  if (zlapany) {
    const E = W.E; G.widziane[E.id] = 1; G.zlapane[E.id] = 1;
    await port.mow('Hura! ' + E.nazwa + ' został złapany!');
    if (G.druzyna.length < 6) G.druzyna.push(E);
    else { G.skrzynka.push(E); await port.mow(E.nazwa + ' trafia do SKRZYNKI. Wyjmiesz go u pielęgniarki w KULFOCENTRUM.'); }
    return true;
  }
  await port.mow(['O nie! Kulfon się wyrwał!', 'Ech! Było blisko!', 'Argh! Prawie się udało!'][potrz]);
  return false;
}

export async function sprawdzEwolucje(G, port) {
  for (const m of G.druzyna) {
    const doId = ewolucjaGotowa(m);
    if (!doId) continue;
    const stara = m.nazwa;
    await port.mow('Co się dzieje? ' + stara + ' zaczyna świecić!');
    await port.anim('ewolucja', { m, doId });
    ewoluuj(m, doId); G.widziane[doId] = 1; G.zlapane[doId] = 1;
    await port.mow('Gratulacje! ' + stara + ' ewoluował w ' + m.nazwa + '!');
  }
}

export { przelicz };
