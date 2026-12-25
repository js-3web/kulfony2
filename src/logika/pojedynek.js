// =====================================================================
// POJEDYNEK BRACI (2.17) – 1 na 1 między dwoma graczami online,
// po zaproszeniu i akceptacji. Sama logika, bez rysowania – jak walka2.js.
//
// Zasady (sparing „na niby”):
//   • walczą KOPIE drużyn, wyleczone do pełna – po walce każdy ma swoje
//     Kulfony dokładnie takie, jak przed nią (bez ran, bez zużytych PP),
//   • nie ma PD, KD ani plecaka (działa tylko to, co Kulfony trzymają) – wygrywa ten, kto lepiej dobierze
//     Kulfony i ruchy; nikt nic nie traci,
//   • można się poddać (PODDAJ SIĘ).
// Strony: p = zapraszający (gospodarz, liczy walkę), e = przyjmujący.
// Gracz = { G, imie, akcja(W, s) → Promise<akcja>, zmiana(W, s) → Promise<numer> }
// Akcja: { t: 'ruch', i } | { t: 'zmiana', i } | { t: 'poddaj' }
// =====================================================================
import { RUCHY } from '../dane/kulfony.js';
import { rnd, wylecz } from './kulfon.js';
import { atak } from './walka2.js';
import { opisRuchu, pierwszenstwo } from './walka.js';
import { koniecTury } from './trzymane.js';

export const STRONY = ['p', 'e'];
const PRZECIW = { p: 'e', e: 'p' };
const zero = () => ({ atk: 0, obr: 0 });

// Kopia drużyny do pojedynku: osobne obiekty (ruchy też), wszyscy w pełni sił
export function kopiaDruzyny(druzyna) {
  return druzyna.map(m => { const k = JSON.parse(JSON.stringify(m)); wylecz(k); return k; });
}

// Zwraca 'p' albo 'e' – kto wygrał
export async function pojedynek(opt, port) {
  const [A, B] = opt.gracze;
  const W = { pojedynek: true, dwa: false, sloty: { p: null, e: null }, idx: { p: -1, e: -1 }, st: { p: zero(), e: zero() }, gracz: { p: A, e: B }, runda: 0 };
  W.kto = s => W.sloty[s];
  for (const [g, h] of [[A, B], [B, A]]) for (const m of h.G.druzyna) g.G.widziane[m.id] = 1;
  await port.anim('start', W);
  let wygral = null;
  try {
    await port.mow('POJEDYNEK! ' + A.imie + ' kontra ' + B.imie + '!');
    for (const s of STRONY) await wyslij(W, s, W.gracz[s].G.druzyna.findIndex(m => m.pz > 0), port);
    wygral = await petla(W, port);
  } finally { await port.anim('koniec', W); }
  return wygral;
}

async function wyslij(W, s, i, port) {
  const g = W.gracz[s];
  W.idx[s] = i; W.sloty[s] = g.G.druzyna[i]; W.st[s] = zero(); if (W.trzyma) W.trzyma[s] = 0;
  await port.anim('wyslij', { strona: s, m: W.sloty[s] });
  await port.mow(g.imie + ': Naprzód, ' + W.sloty[s].nazwa + '!');
}

async function petla(W, port) {
  for (;;) {
    const wyb = await Promise.all(STRONY.map(s => W.gracz[s].akcja(W, s)));
    const akcje = { p: wyb[0], e: wyb[1] };
    // 1. poddanie się
    for (const s of STRONY) if (akcje[s].t === 'poddaj') {
      await port.mow(W.gracz[s].imie + ' poddaje się!');
      return wygrana(W, PRZECIW[s], port);
    }
    // 2. zmiany Kulfonów – przed atakami
    for (const s of STRONY) {
      const a = akcje[s], g = W.gracz[s];
      if (a.t === 'zmiana' && g.G.druzyna[a.i] && g.G.druzyna[a.i].pz > 0 && a.i !== W.idx[s]) {
        await port.mow(g.imie + ': Wróć, ' + W.sloty[s].nazwa + '!'); await port.anim('powrot', { strona: s });
        await wyslij(W, s, a.i, port);
      }
    }
    // 3. ataki w kolejności SZYBKOŚCI
    const kolejka = STRONY.filter(s => akcje[s].t === 'ruch').map(s => ({ s, i: akcje[s].i, m: W.sloty[s] }));
    kolejka.sort((a, b) => (pierwszenstwo(b.m, b.i) - pierwszenstwo(a.m, a.i)) || (b.m.szyb - a.m.szyb) || (rnd() - 0.5));
    for (const k of kolejka) {
      if (W.sloty[k.s] !== k.m || k.m.pz <= 0) continue;
      const cel = PRZECIW[k.s]; if (!W.sloty[cel] || W.sloty[cel].pz <= 0) continue;
      await atak(W, k.s, cel, k.i, port);
      const r = await mdlenia(W, port); if (r) return r;
    }
    await koniecTury(W, STRONY.map(s => [s, W.sloty[s]]), port);
    W.runda++;
  }
}

async function mdlenia(W, port) {
  for (const s of STRONY) {
    const m = W.sloty[s]; if (!m || m.pz > 0) continue;
    const g = W.gracz[s];
    await port.anim('mdleje', { strona: s });
    await port.mow(g.imie + ': ' + m.nazwa + ' mdleje!');
    const wolne = g.G.druzyna.map((k, i) => i).filter(i => g.G.druzyna[i].pz > 0);
    if (!wolne.length) { await port.mow(g.imie + ' nie ma już sprawnych Kulfonów!'); return wygrana(W, PRZECIW[s], port); }
    let i = await g.zmiana(W, s);
    if (!wolne.includes(i)) i = wolne[0];
    await wyslij(W, s, i, port);
  }
  return null;
}

async function wygrana(W, s, port) {
  await port.anim('wygrana', {});
  await port.mow(W.gracz[s].imie + ' wygrywa pojedynek! Brawo!');
  await port.mow('To był sparing: Kulfony obu graczy są całe i zdrowe.');
  return s;
}

// Menu ruchu w pojedynku (to samo u gospodarza i u brata). G = { druzyna } (kopia z pojedynku),
// m = walczący Kulfon, wrog = { id } przeciwnik (do opisu skuteczności).
export async function menuPojedynku(G, m, wrog, port, imie = '') {
  for (;;) {
    const c = await port.wybierz(['WALCZ', 'KULFONY', 'PODDAJ SIĘ'], { tytul: (imie ? imie + ': ' : '') + 'Co zrobi ' + m.nazwa + '?', kolumny: 2, anuluj: false, zapamietaj: 'pojedynek' });
    if (c === 0) {
      if (m.ruchy.every(r => r.pp <= 0)) { await port.mow(m.nazwa + ' nie ma już siły na ruchy! Atakuje z rozpędu!'); return { t: 'ruch', i: -1 }; }
      const k = await port.wybierz(m.ruchy.map(r => RUCHY[r.id].nazwa + '  ' + r.pp + '/' + RUCHY[r.id].pp), { tytul: 'Który ruch?', kolumny: 2, info: i => wrog ? opisRuchu(m.ruchy[i], wrog) : '' });
      if (k < 0) continue;
      if (m.ruchy[k].pp <= 0) { await port.mow('Brak PP na ten ruch!'); continue; }
      return { t: 'ruch', i: k };
    }
    if (c === 1) {
      const i = await port.druzyna(G, 'walka');
      if (i < 0) continue;
      if (G.druzyna[i] === m) { await port.mow(G.druzyna[i].nazwa + ' już walczy!'); continue; }
      if (G.druzyna[i].pz <= 0) { await port.mow('Ten Kulfon nie ma sił do walki!'); continue; }
      return { t: 'zmiana', i };
    }
    if (c === 2) {
      const t = await port.wybierz(['NIE', 'TAK, PODDAJĘ SIĘ'], { tytul: 'Na pewno się poddajesz?' });
      if (t === 1) return { t: 'poddaj' };
    }
  }
}
