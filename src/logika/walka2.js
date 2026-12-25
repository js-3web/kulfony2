// =====================================================================
// WALKA 2 NA 2 – bracia (albo syn z tatą) razem przeciw trenerowi
// albo (od 2.17) przeciw DWÓM DZIKIM Kulfonom z trawy.
// Sama logika, bez rysowania – jak walka.js.
//
// Strony na arenie:  p, p2 – Kulfony graczy (p = gracz-gospodarz, p2 = partner)
//                    e, e2 – Kulfony trenera (wychodzą dwa naraz) albo dwa dzikie
// Gospodarz (ten, kogo zauważył trener / kto wszedł w trawę) liczy całą walkę u siebie.
// Partner tylko wybiera ruchy – przez internet. Dlatego każdy gracz to obiekt:
//   { G, imie, akcja(W, s) → Promise<akcja>, zmiana(W, s) → Promise<numer albo -1> }
// Akcja: { t: 'ruch', i, cel } | { t: 'zmiana', i } | { t: 'leczenie', id, cel } | { t: 'ozyw', id, cel }
//        tylko z dzikimi: { t: 'kula', id, cel } | { t: 'ucieczka' }
// Walka z dzikimi: opt.dzicy = [Kulfon, Kulfon] zamiast opt.trener. Złapany Kulfon trafia do tego,
// kto rzucił KULFOKULĘ; ucieczka udaje się całej drużynie naraz (albo nikomu).
// =====================================================================
import { GATUNKI, RUCHY, PRZEDMIOTY, skutecznosc } from '../dane/kulfony.js';
import { stworzKulfona, rnd, losInt, pdZaWygrana, pdDla, dodajPD, wylecz } from './kulfon.js';
import { obrazenia, nauczRuchu, sprawdzEwolucje, czyKryt, przytulas, przytulony, szansaZlapania, pierwszenstwo, schowajSie, zaslonietyLodem, przestrasz, naPewnoRzucic } from './walka.js';
import { zadajObrazenia, tekstRatunku, koniecTury } from './trzymane.js';

export const STRONY_P = ['p', 'p2'], STRONY_E = ['e', 'e2'];
const PRZECIW = { p: 'e', p2: 'e2', e: 'p', e2: 'p2' };
const NAZWA_STAT = { atk: 'ATAK', obr: 'OBRONA' };
const zero = () => ({ atk: 0, obr: 0 });

// Zasady drużyny (jak TEAM_RULES w części 1): każdy dostaje PEŁNE PD i pełną nagrodę KD.
export const ZASADY_DRUZYNY = { pelnePD: true, kdDlaKazdego: true };

export async function walka2(opt, port) {
  const [A, B] = opt.gracze;
  const dzicy = Array.isArray(opt.dzicy) && opt.dzicy.length > 0;
  const wrog = dzicy ? opt.dzicy.slice(0, 2) : opt.trener.druzyna.map(([id, l]) => stworzKulfona(id, l));
  const W = { dwa: true, dzicy, trener: dzicy ? null : opt.trener, wrog, nast: 0, sloty: { p: null, p2: null, e: null, e2: null },
    idx: { p: -1, p2: -1 }, st: { p: zero(), p2: zero(), e: zero(), e2: zero() },
    uczestnicy: { p: new Set(), p2: new Set() }, gracz: { p: A, p2: B }, runda: 0 };
  W.kto = s => W.sloty[s];
  for (const g of [A, B]) for (const m of wrog) g.G.widziane[m.id] = 1;
  await port.anim('start', W);
  let wynik;
  try {
    if (dzicy) await port.mow('Dwa dzikie Kulfony wyskakują ' + (opt.morze ? 'z fal' : 'z trawy') + ': ' + wrog.map(m => m.nazwa).join(' i ') + '! Drużyna ' + A.imie + ' i ' + B.imie + ' walczy razem!');
    else await port.mow(opt.trener.imie + ' walczy z drużyną ' + A.imie + ' i ' + B.imie + '!');
    for (const s of STRONY_E) await wyslijWroga(W, s, port);
    for (const s of STRONY_P) { const i = W.gracz[s].G.druzyna.findIndex(m => m.pz > 0); if (i >= 0) await wyslijGracza(W, s, i, port); }
    wynik = await petla(W, port);
    if (wynik === 'wygrana') for (const g of [A, B]) await sprawdzEwolucje(g.G, port);
  } finally { await port.anim('koniec', W); }
  if (wynik === 'przegrana') for (const g of [A, B]) {
    for (const m of g.G.druzyna) wylecz(m);
    if (dzicy || !opt.trener.przyjazny) g.G.kd -= Math.floor(g.G.kd / 2);   // jak w walce 1 na 1: przegrana gubi połowę KD
  }
  return wynik;
}

async function wyslijWroga(W, s, port) {
  if (W.nast >= W.wrog.length) { W.sloty[s] = null; return; }
  W.sloty[s] = W.wrog[W.nast++]; W.st[s] = zero(); if (W.trzyma) W.trzyma[s] = 0;
  await port.anim('wyslij', { strona: s, m: W.sloty[s] });
  if (!W.dzicy) await port.mow(W.trener.imie + ' wysyła ' + W.sloty[s].nazwa + '!');
}
async function wyslijGracza(W, s, i, port) {
  const g = W.gracz[s];
  W.idx[s] = i; W.sloty[s] = g.G.druzyna[i]; W.st[s] = zero(); if (W.trzyma) W.trzyma[s] = 0; W.uczestnicy[s].add(i);
  await port.anim('wyslij', { strona: s, m: W.sloty[s] });
  await port.mow(g.imie + ': Naprzód, ' + W.sloty[s].nazwa + '!');
}

const zywe = (W, strony) => strony.filter(s => W.sloty[s] && W.sloty[s].pz > 0);

async function petla(W, port) {
  for (;;) {
    // 1. obaj gracze wybierają naraz (partner u siebie, przez internet)
    const st = zywe(W, STRONY_P), akcje = {};
    const wyb = await Promise.all(st.map(s => W.gracz[s].akcja(W, s)));
    st.forEach((s, i) => akcje[s] = wyb[i]);
    // 2a. ucieczka (tylko z dzikimi): udaje się albo nie – dla całej drużyny naraz
    const uciekaS = W.dzicy && st.find(s => akcje[s].t === 'ucieczka');
    if (uciekaS) {
      await port.mow(W.gracz[uciekaS].imie + ': Uciekamy!');
      const szybMy = Math.max(...st.map(s => W.sloty[s].szyb)), szybOni = Math.max(...zywe(W, STRONY_E).map(s => W.sloty[s].szyb));
      if (szybMy >= szybOni || rnd() < 0.6) { await port.mow('Udało się uciec!'); return 'ucieczka'; }
      await port.mow('Nie udało się uciec!');
    }
    // 2b. zmiana Kulfona, mikstury i KULFOKULE – przed atakami
    for (const s of st) {
      const a = akcje[s], g = W.gracz[s];
      if (a.t === 'kula' && W.dzicy && g.G.plecak[a.id] > 0 && PRZEDMIOTY[a.id] && PRZEDMIOTY[a.id].lapie) {
        const cel = celDla(W, s, a.cel); if (!cel) continue;
        g.G.plecak[a.id]--;
        if (await rzutKula(W, s, cel, a.id, port) && !zywe(W, STRONY_E).length) return koniecDzikich(W, port);
      } else if (a.t === 'zmiana' && g.G.druzyna[a.i] && g.G.druzyna[a.i].pz > 0 && a.i !== W.idx[s] && !Object.values(W.sloty).includes(g.G.druzyna[a.i])) {
        await port.mow(g.imie + ': Wróć, ' + W.sloty[s].nazwa + '!'); await port.anim('powrot', { strona: s });
        await wyslijGracza(W, s, a.i, port);
      } else if (a.t === 'ozyw' && g.G.plecak[a.id] > 0 && PRZEDMIOTY[a.id] && PRZEDMIOTY[a.id].ozywia) {
        const m = g.G.druzyna[a.cel];
        if (m && m.pz <= 0) {
          g.G.plecak[a.id]--; m.pz = Math.max(1, Math.floor(m.maxpz * PRZEDMIOTY[a.id].ozywia));
          await port.mow(g.imie + ': ' + m.nazwa + ' budzi się i znowu może walczyć!');
        }
      } else if (a.t === 'leczenie' && g.G.plecak[a.id] > 0 && PRZEDMIOTY[a.id] && PRZEDMIOTY[a.id].leczy) {
        const m = g.G.druzyna[a.cel];
        if (m && m.pz > 0) {
          g.G.plecak[a.id]--; const ile = Math.min(PRZEDMIOTY[a.id].leczy, m.maxpz - m.pz); m.pz += ile;
          await port.anim('pz', { strona: m === W.sloty[s] ? s : null });
          await port.mow(g.imie + ' leczy: ' + m.nazwa + ' odzyskuje ' + ile + ' PŻ!');
        }
      }
    }
    // 3. ataki – wszyscy w kolejności SZYBKOŚCI
    const kolejka = [];
    for (const s of st) if (akcje[s].t === 'ruch') kolejka.push({ s, i: akcje[s].i, cel: akcje[s].cel, m: W.sloty[s] });
    for (const s of zywe(W, STRONY_E)) { const p = zywe(W, STRONY_P); if (p.length) kolejka.push({ s, i: ruchWroga(W.sloty[s]), cel: p[losInt(0, p.length - 1)], m: W.sloty[s] }); }
    kolejka.sort((a, b) => (pierwszenstwo(b.m, b.i) - pierwszenstwo(a.m, a.i)) || (b.m.szyb - a.m.szyb) || (rnd() - 0.5));
    for (const k of kolejka) {
      if (W.sloty[k.s] !== k.m || k.m.pz <= 0) continue;        // ten Kulfon już zemdlał albo zszedł
      const cel = celDla(W, k.s, k.cel); if (!cel) continue;
      await atak(W, k.s, cel, k.i, port);
      const r = await mdlenia(W, port); if (r) return r;
    }
    await koniecTury(W, STRONY_P.map(s => [s, W.sloty[s]]), port);
    W.runda++;
  }
}

// Gdy wybrany cel już zemdlał, atak idzie w drugiego przeciwnika
function celDla(W, s, cel) {
  const wrogie = s.startsWith('p') ? STRONY_E : STRONY_P;
  if (cel && wrogie.includes(cel) && W.sloty[cel] && W.sloty[cel].pz > 0) return cel;
  return zywe(W, wrogie)[0] || null;
}

function ruchWroga(m) {
  const ok = m.ruchy.map((r, i) => i).filter(i => m.ruchy[i].pp > 0);
  if (!ok.length) return -1;
  const sila = ok.filter(i => RUCHY[m.ruchy[i].id].moc > 0);
  if (sila.length && rnd() < 0.75) return sila[losInt(0, sila.length - 1)];
  return ok[losInt(0, ok.length - 1)];
}

const pre = (s, W) => W && W.pojedynek ? W.gracz[s].imie + ': ' : s.startsWith('e') ? (W && W.dzicy ? 'Dziki ' : 'Wrogi ') : '';

// KULFOKULA w walce 2 na 2: łapie gracz, który rzucił – złapany Kulfon znika z areny i trafia do JEGO drużyny
async function rzutKula(W, s, cel, id, port) {
  const g = W.gracz[s], P = PRZEDMIOTY[id], E = W.sloty[cel];
  await port.mow(g.imie + ' rzuca ' + (P.biernik || P.nazwa) + ' w ' + E.nazwa + '!');
  const p = szansaZlapania(E, P.lapie), zlapany = rnd() < p;
  const potrz = zlapany ? 3 : Math.min(2, Math.floor(rnd() * 3 * p + rnd() * 1.2));
  await port.anim('kula', { strona: cel, potrzasniecia: potrz, zlapany });
  if (!zlapany) { await port.mow(['O nie! Kulfon się wyrwał!', 'Ech! Było blisko!', 'Argh! Prawie się udało!'][potrz]); return false; }
  g.G.widziane[E.id] = 1; g.G.zlapane[E.id] = 1;
  W.sloty[cel] = null; W.st[cel] = zero(); if (W.trzyma) W.trzyma[cel] = 0;
  await port.anim('zabierz', { strona: cel });
  await port.mow('Hura! ' + E.nazwa + ' został złapany! Trafia do: ' + g.imie + '.');
  if (g.G.druzyna.length < 6) g.G.druzyna.push(E);
  else { (g.G.skrzynka = g.G.skrzynka || []).push(E); await port.mow(E.nazwa + ' trafia do SKRZYNKI (' + g.imie + '). Wyjmiesz go u pielęgniarki w KULFOCENTRUM.'); }
  W.zlapane = (W.zlapane || 0) + 1;
  return true;
}
async function koniecDzikich(W, port) {
  await port.anim('wygrana', {});
  if (!W.zlapane) await port.mow('Dzikie Kulfony pokonane!');
  return 'wygrana';
}

export async function atak(W, s, sD, idx, port) {   // używa też pojedynek.js
  const A = W.sloty[s], D = W.sloty[sD];
  const slot = idx >= 0 ? A.ruchy[idx] : null, idRuchu = slot ? slot.id : 'szarza', r = RUCHY[idRuchu];
  if (await przytulony(W, s, A, port)) return;
  if (slot) { if (slot.pp <= 0) return atak(W, s, sD, -1, port); slot.pp--; }
  await port.mow(pre(s, W) + A.nazwa + ' używa: ' + r.nazwa + (r.moc ? ' na ' + D.nazwa : '') + '!');
  const chybil = rnd() * 100 >= r.cel;   // losujemy PRZED animacją, żeby było widać, że przeciwnik uskoczył
  await port.anim('atak', { strona: s, cel: sD, ruch: idRuchu, typ: r.typ, moc: r.moc, chybil });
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
  if (r.wariat && A.pz * 3 < A.maxpz) await port.mow(A.nazwa + ' jest mały, ale WARIAT! Bije podwójnie!');
  const { obr, e } = obrazenia(A, D, r, W.st[s].atk, W.st[sD].obr, kryt, 0.85 + rnd() * 0.15);
  if (e === 0) { await port.mow('To nie działa na ' + D.nazwa + '...'); return; }
  await port.anim('trafienie', { strona: sD, e, kryt, typ: r.typ });
  const uratowany = zadajObrazenia(W, D, obr);
  await port.anim('pz', { strona: sD });
  if (uratowany) await port.mow(tekstRatunku(D));
  if (kryt) await port.mow('Trafienie krytyczne!');
  if (e > 1) await port.mow('To bardzo skuteczne!'); else if (e < 1) await port.mow('To niezbyt skuteczne...');
  await przestrasz(W, sD, D, r, port);
}

// Po każdym ataku: kto zemdlał? Zwraca 'wygrana' / 'przegrana' albo null (walka trwa)
async function mdlenia(W, port) {
  for (const s of STRONY_E) {
    const m = W.sloty[s]; if (!m || m.pz > 0) continue;
    await port.anim('mdleje', { strona: s });
    await port.mow(pre(s, W) + m.nazwa + ' mdleje!');
    // PD: każdy gracz dostaje PEŁNE PD dla swoich Kulfonów, które walczyły i stoją (dzielone między jego Kulfony)
    for (const sp of STRONY_P) {
      const g = W.gracz[sp], zywi = [...W.uczestnicy[sp]].filter(i => g.G.druzyna[i] && g.G.druzyna[i].pz > 0);
      if (!zywi.length) continue;
      const kazdy = Math.max(1, Math.floor(pdZaWygrana(m, !W.dzicy) / zywi.length));   // za trenera ×1,5 – jak 1 na 1
      for (const i of zywi) await dajPD(g.G.druzyna[i], kazdy, port, W, sp);
      W.uczestnicy[sp] = new Set(W.idx[sp] >= 0 && W.sloty[sp] ? [W.idx[sp]] : []);
    }
    await wyslijWroga(W, s, port);
  }
  if (!zywe(W, STRONY_E).length) {
    if (W.dzicy) return koniecDzikich(W, port);
    await port.anim('wygrana', {});
    await port.mow('Pokonano: ' + W.trener.imie + '!');
    for (const t of W.trener.przegrana || []) await port.mow(t);
    if (W.trener.kd) for (const sp of STRONY_P) { const g = W.gracz[sp]; g.G.kd += W.trener.kd; await port.mow(g.imie + ' otrzymuje ' + W.trener.kd + ' KD!'); }
    return 'wygrana';
  }
  for (const s of STRONY_P) {
    const m = W.sloty[s]; if (!m || m.pz > 0) continue;
    const g = W.gracz[s];
    await port.anim('mdleje', { strona: s });
    await port.mow(m.nazwa + ' (' + g.imie + ') mdleje!');
    W.sloty[s] = null; W.idx[s] = -1;
    const wolne = g.G.druzyna.map((k, i) => i).filter(i => g.G.druzyna[i].pz > 0);
    if (wolne.length) {
      let i = await g.zmiana(W, s);
      if (!wolne.includes(i)) i = wolne[0];
      await wyslijGracza(W, s, i, port);
    } else await port.mow(g.imie + ' nie ma już sprawnych Kulfonów!');
  }
  if (!zywe(W, STRONY_P).length) {
    if (W.trener && W.trener.przyjazny) { for (const t of W.trener.wygrana || ['Dobra walka! Trenujcie dalej!']) await port.mow(t); }
    else { await port.mow('Drużyna przegrywa…'); await port.mow('…i biegnie tam, gdzie ostatnio leczyła Kulfony!'); }
    return 'przegrana';
  }
  return null;
}

async function dajPD(m, ile0, port, W, s) {
  const ile = pdDla(m, ile0);
  await port.mow(m.nazwa + ' zdobywa ' + ile + ' pkt. doświadczenia!');
  for (const z of dodajPD(m, ile)) {
    if (z.typ === 'poziom') { if (m === W.sloty[s]) await port.anim('pz', { strona: s }); await port.anim('poziom', {}); await port.mow(m.nazwa + ' awansuje na poziom ' + z.lvl + '!'); }
    if (z.typ === 'ruch') {
      // nowy ruch partnera: pytanie „zapomnieć?” zadaje jego gra (gracz.nauka), gospodarza – port
      const g = W.gracz[s];
      if (g.nauka) await g.nauka(m, z.id); else await nauczRuchu(m, z.id, port);
    }
  }
}

// ---------------------------------------------------------------------
// Menu „Co zrobi …?” w walce 2 na 2 – to samo u gospodarza i u partnera.
// G = { druzyna, plecak } (u partnera: kopia z walki), m = walczący Kulfon,
// cele = [{ s, nazwa, id }] żywi przeciwnicy. Zwraca akcję.
export async function menuWalki2(G, m, cele, port, imie = '', dzicy = false) {
  for (;;) {
    const c = await port.wybierz(dzicy ? ['WALCZ', 'PLECAK', 'KULFONY', 'UCIEKAJ'] : ['WALCZ', 'PLECAK', 'KULFONY'], { tytul: (imie ? imie + ': ' : '') + 'Co zrobi ' + m.nazwa + '?', kolumny: 2, anuluj: false, zapamietaj: 'walka2' });
    if (c === 0) {
      if (m.ruchy.every(r => r.pp <= 0)) { await port.mow(m.nazwa + ' nie ma już siły na ruchy! Atakuje z rozpędu!'); return { t: 'ruch', i: -1, cel: cele[0] && cele[0].s }; }
      const k = await port.wybierz(m.ruchy.map(r => RUCHY[r.id].nazwa + '  ' + r.pp + '/' + RUCHY[r.id].pp), { tytul: 'Który ruch?', kolumny: 2,
        info: i => { const r = RUCHY[m.ruchy[i].id]; if (r.przytul) return r.typ + ' · przeciwnik nie może się ruszyć 1–2 tury'; if (r.schowaj) return r.typ + ' · chowa się: do końca tury nic go nie zrani'; if (!r.moc) return r.typ + ' · zmienia ' + NAZWA_STAT[r.efekt[0]]; return r.typ + ' · moc ' + r.moc; } });
      if (k < 0) continue;
      if (m.ruchy[k].pp <= 0) { await port.mow('Brak PP na ten ruch!'); continue; }
      const r = RUCHY[m.ruchy[k].id];
      let cel = cele[0] && cele[0].s;
      if ((r.moc || r.przytul) && cele.length > 1) {
        const j = await port.wybierz(cele.map(x => x.nazwa + opisSkutecznosci(r.typ, x.id)), { tytul: 'W kogo?' });
        if (j < 0) continue; cel = cele[j].s;
      }
      return { t: 'ruch', i: k, cel };
    }
    if (c === 1) {
      const r = await port.plecak(G, true);
      if (!r) continue;
      if (PRZEDMIOTY[r.id].lapie) {
        if (!dzicy) { await port.mow('Nie można łapać Kulfonów innego trenera!'); continue; }
        if (!cele.length) continue;
        let cel = cele[0].s;
        if (cele.length > 1) { const j = await port.wybierz(cele.map(x => x.nazwa + '  Lv ' + (x.lvl || '?')), { tytul: 'Którego Kulfona łapiesz?' }); if (j < 0) continue; cel = cele[j].s; }
        if (!await naPewnoRzucic(port, r.id, cele.find(x => x.s === cel).nazwa)) continue;
        return { t: 'kula', id: r.id, cel };
      }
      if (PRZEDMIOTY[r.id].przysmak) { await port.mow(dzicy ? 'Przy dwóch dzikich Kulfonach nie ma czasu na przekąski!' : 'W walce z trenerem nie ma czasu na przekąski!'); continue; }
      const x = G.druzyna[r.cel];
      if (PRZEDMIOTY[r.id].ozywia) {   // 2.15.1: OŻYWIACZ działa też w walce 2 na 2
        if (!x || x.pz > 0) { await port.mow('OŻYWIACZ działa tylko na zemdlonego Kulfona.'); continue; }
        return { t: 'ozyw', id: r.id, cel: r.cel };
      }
      if (!x || x.pz <= 0) { await port.mow('Ten Kulfon zemdlał – mikstura go nie obudzi.'); continue; }
      if (x.pz >= x.maxpz) { await port.mow(x.nazwa + ' ma pełne PŻ.'); continue; }
      return { t: 'leczenie', id: r.id, cel: r.cel };
    }
    if (c === 2) {
      const i = await port.druzyna(G, 'walka');
      if (i < 0) continue;
      if (G.druzyna[i] === m || G.druzyna[i].wWalce) { await port.mow(G.druzyna[i].nazwa + ' już walczy!'); continue; }
      if (G.druzyna[i].pz <= 0) { await port.mow('Ten Kulfon nie ma sił do walki!'); continue; }
      return { t: 'zmiana', i };
    }
    if (c === 3) return { t: 'ucieczka' };
  }
}
function opisSkutecznosci(typ, id) {
  const e = skutecznosc(typ, GATUNKI[id].typ);
  return e > 1 ? '  (bardzo skuteczny!)' : e === 0 ? '  (nie działa)' : e < 1 ? '  (słabo)' : '';
}

// Cele dla menu: żywi przeciwnicy strony s
// (dwa takie same Kulfony, np. 2× PEŁZAK – dopisujemy, który stoi z lewej, a który z prawej)
export function celeDla(W, s) {
  const c = zywe(W, s.startsWith('p') ? STRONY_E : STRONY_P).map(x => ({ s: x, nazwa: W.sloty[x].nazwa, id: W.sloty[x].id, lvl: W.sloty[x].lvl }));
  if (c.length === 2 && c[0].nazwa === c[1].nazwa) for (const x of c) x.nazwa += x.s.endsWith('2') ? ' (z prawej)' : ' (z lewej)';
  return c;
}

// Najlepszy ruch „automatem” (partner się rozłączył albo długo nie odpowiada)
export function automat(W, s) {
  const m = W.sloty[s], cele = celeDla(W, s);
  let naj = { t: 'ruch', i: -1, cel: cele[0] && cele[0].s }, max = -1;
  m.ruchy.forEach((r, i) => {
    if (r.pp <= 0) return; const R = RUCHY[r.id]; if (!R.moc) return;
    for (const c of cele) { const w = R.moc * skutecznosc(R.typ, GATUNKI[c.id].typ); if (w > max) { max = w; naj = { t: 'ruch', i, cel: c.s }; } }
  });
  return naj;
}

// Sojusznik sterowany przez komputer (finał z dr. Klonowskim, gdy brata nie ma obok):
// opis = { imie, druzyna: [[gatunek, poziom], ...] }. Wybiera najsilniejszy ruch, nowe ruchy dopisuje bez pytania.
export function graczKomputer(opis) {
  const G = { imie: opis.imie, druzyna: opis.druzyna.map(([id, l]) => stworzKulfona(id, l)), plecak: {}, kd: 0, widziane: {}, zlapane: {}, flagi: {} };
  return { G, imie: opis.imie, komputer: true,
    akcja: async (W, s) => automat(W, s),
    zmiana: async () => G.druzyna.findIndex(m => m.pz > 0),
    nauka: async (m, id) => { if (m.ruchy.length < 4) m.ruchy.push({ id, pp: RUCHY[id].pp }); } };
}

// Lekka kopia Kulfona do wysłania przez internet (do rysowania u partnera)
export const migawka = m => m ? { id: m.id, nazwa: m.nazwa, lvl: m.lvl, pz: m.pz, maxpz: m.maxpz, pd: m.pd } : null;
export const migawkaSlotow = W => ({ p: migawka(W.sloty.p), p2: migawka(W.sloty.p2), e: migawka(W.sloty.e), e2: migawka(W.sloty.e2) });
