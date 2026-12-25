// =====================================================================
// OKNA – dymki z tekstem, menu, ekran drużyny, plecak, sklep, KULFODEKS.
// Zwykły HTML nad sceną 3D (łatwiej o ostry tekst niż w 3D).
// Każde okno to obietnica (Promise): gra czeka, aż gracz coś wybierze.
// Otwarte okna leżą na STOSIE – klawisze trafiają do okna na wierzchu.
// =====================================================================
import { GATUNKI, RUCHY, PRZEDMIOTY, DEKS, liniaEwolucji } from '../dane/kulfony.js';
import { TPL } from '../dane/szablony.js';
import { portret } from '../grafika/portrety.js';
import { pdNaPoziom } from '../logika/kulfon.js';
import { trzyma, doTrzymania, dajPrzedmiot, zabierzPrzedmiot } from '../logika/trzymane.js';
import { Sterowanie } from './sterowanie.js';
import { Dzwiek } from '../dzwiek.js';

const $ = id => document.getElementById(id);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
const stos = [];
export const otwarte = () => stos.length > 0;

export function obsluzKlawisze() {
  for (const k of [...Sterowanie.wcisniete]) {
    if (!stos.length) return;
    Sterowanie.wcisniete.delete(k);
    stos[stos.length - 1].klawisz(k);
  }
}
// Każde nowe okno dostaje wyższą warstwę (z-index) niż poprzednie – podmenu nigdy nie chowa się pod panelem.
const warstwa = () => 10 + stos.length * 2;
function otworz(okno) { stos.push(okno); okno.el.style.zIndex = warstwa(); $('ui').appendChild(okno.el); }
function zamknij(okno) { const i = stos.indexOf(okno); if (i >= 0) stos.splice(i, 1); okno.el.remove(); }

// Rysuje Kulfona/postać z pikseli na zwykłym <canvas> (ikonki w menu)
export function obrazek(szablon, pal, px = 4, cien = false) {
  const c = el('canvas', 'piksele'); c.width = c.height = 16 * px; const g = c.getContext('2d');
  const kol = { k: '#282828', w: '#ffffff', a: pal[0], b: pal[1], c: pal[2], d: pal[3] || '#404060', h: pal[4] || '#583818' };
  TPL[szablon].forEach((w, y) => [...w].forEach((ch, x) => { if (kol[ch]) { g.fillStyle = cien ? '#303848' : kol[ch]; g.fillRect(x * px, y * px, px, px); } }));
  return c;
}
// Kulfon w menu: zdjęcie modelu 3D (src/grafika/portrety.js); obrazek z pikseli tylko awaryjnie
const obrazekKulfona = (id, px, cien) => portret(id, 16 * px, cien, () => obrazek(GATUNKI[id].szablon, GATUNKI[id].paleta, 8));

// ------------------------------------------------------------------ karta Kulfona (podgląd statystyk)
// k = id gatunku (np. 'zarus') albo konkretny Kulfon z drużyny ({ id, lvl, atk, … }).
// Paski pokazują, jak silny jest GATUNEK (wartości bazowe), liczby – prawdziwe statystyki na danym poziomie.
const STATY = [['PŻ', 0, 'maxpz'], ['ATAK', 1, 'atk'], ['OBRONA', 2, 'obr'], ['SZYBKOŚĆ', 3, 'szyb']];
export function opisFormy(id, lvl = 0) {
  const l = liniaEwolucji(id), i = l.indexOf(id), g = GATUNKI[id];
  const dalej = !g.ewo ? (l.length > 1 ? 'Ostatnia forma – już nie ewoluuje' : '')
    : lvl >= g.ewo[0] ? 'Gotowy! Ewoluuje w ' + GATUNKI[g.ewo[1]].nazwa + ' po najbliższej wygranej walce'   // ewolucja jest sprawdzana po walce
    : 'Ewoluuje na poziomie ' + g.ewo[0] + ' w ' + GATUNKI[g.ewo[1]].nazwa;
  return { forma: l.length > 1 ? 'Forma ' + (i + 1) + ' z ' + l.length : 'Jedyna forma (nie ewoluuje)', linia: l.length > 1 ? l.map(x => GATUNKI[x].nazwa).join(' → ') : '', dalej };
}
const opisTrzymanego = m => trzyma(m).ikona + ' Trzyma: ' + trzyma(m).nazwa + ' – ' + trzyma(m).opis.replace('Do trzymania. ', '');
const ikonaTrzymanego = m => trzyma(m) ? ' ' + trzyma(m).ikona : '';
export function kartaKulfona(k) {
  const m = typeof k === 'string' ? null : k, id = m ? m.id : k, g = GATUNKI[id], f = opisFormy(id, m ? m.lvl : 0);
  const e = el('div', 'karta'), prawa = el('div', 'karta-prawa'), naglowek = el('div', 'karta-naglowek');
  naglowek.append(el('b', '', m ? m.nazwa : g.nazwa), el('span', 'typ typ-' + g.typ, g.typ));
  if (g.lap <= 3) naglowek.append(el('span', 'typ legenda', 'LEGENDA'));
  if (m) naglowek.append(el('span', 'lvl', 'Lv ' + m.lvl));
  const forma = el('div', 'karta-forma'); forma.append(el('b', '', f.forma)); if (f.linia) forma.append(el('span', '', '  ·  ' + f.linia));
  const st = el('div', 'karta-staty');
  for (const [n, b, pole] of STATY) {
    const pasek = el('div', 'karta-pasek'), w = el('div', 'karta-pasek-w'); w.style.width = Math.min(100, g.baza[b] / 1.3) + '%'; pasek.append(w);
    st.append(el('span', '', n), pasek, el('b', '', m ? (pole === 'maxpz' ? m.pz + '/' + m.maxpz : m[pole]) : g.baza[b]));
  }
  prawa.append(naglowek, forma, el('div', 'karta-ewo', f.dalej || '\u00a0'), st);
  if (m && trzyma(m)) prawa.append(el('div', 'karta-trzyma', opisTrzymanego(m)));
  if (m) prawa.append(el('div', 'karta-ruchy', 'Ruchy: ' + m.ruchy.map(r => RUCHY[r.id].nazwa).join(', ')));
  else prawa.append(el('div', 'karta-ruchy', 'Statystyki bazowe gatunku (im dłuższy pasek, tym silniejszy).'));
  e.append(obrazekKulfona(id, 4), prawa);
  return e;
}

// ------------------------------------------------------------------ dymek
let szybkoscTekstu = 60;   // znaków na sekundę
export function mow(tekst, o = {}) {
  return new Promise(res => {
    const e = el('div', 'dymek'), t = el('div', 'dymek-tekst'), s = el('div', 'dymek-dalej', '▼');
    e.append(t, s);
    let i = 0, start = performance.now(), gotowe = false;
    const okno = {
      el: e,
      klawisz(k) {
        if (k !== 'a' && k !== 'b') return;
        if (!gotowe) { t.textContent = tekst; dopisane(); return; }
        Dzwiek.efekt('klik'); zamknij(okno); res();
      }
    };
    // cały tekst widać; o.auto = po tylu milisekundach okno zamknie się samo (także gdy gracz przyspieszył pisanie)
    const dopisane = () => { gotowe = true; s.style.visibility = 'visible'; if (o.auto) setTimeout(() => { if (e.isConnected) okno.klawisz('a'); }, o.auto); };
    s.style.visibility = 'hidden'; otworz(okno);
    const krok = () => {
      if (gotowe || !e.isConnected) return;
      i = Math.min(tekst.length, Math.floor((performance.now() - start) / 1000 * szybkoscTekstu));
      t.textContent = tekst.slice(0, i);
      if (i >= tekst.length) return dopisane();
      requestAnimationFrame(krok);
    };
    krok();
    e.addEventListener('pointerdown', ev => { ev.preventDefault(); okno.klawisz('a'); });
  });
}

// ------------------------------------------------------------------ menu
const pamietane = {};
export function wybierz(opcje, o = {}) {
  return new Promise(res => {
    const e = el('div', 'menu' + (o.kolumny === 2 ? ' dwie' : '') + (o.klasa ? ' ' + o.klasa : ''));
    let tytul = null;
    if (o.tytul) { tytul = el('div', 'dymek tytul'); tytul.append(el('div', 'dymek-tekst', o.tytul)); }
    const lista = el('div', 'menu-lista'), info = el('div', 'menu-info'), podglad = el('div', 'menu-podglad'), karta = el('div', 'menu-karta');
    const pozycje = opcje.map((t, i) => {
      const p = el('div', 'menu-poz', t); lista.append(p);
      p.addEventListener('pointerdown', ev => { ev.preventDefault(); wyb = i; rysuj(); okno.klawisz('a'); });
      p.addEventListener('pointerenter', ev => { if (ev.pointerType === 'mouse' && wyb !== i) { wyb = i; rysuj(); } });   // najechanie myszką = podgląd
      return p;
    });
    e.append(lista); if (o.info) e.append(info); if (o.podglad) e.prepend(podglad); if (o.karta) e.prepend(karta);
    let wyb = Math.min(pamietane[o.zapamietaj] || 0, opcje.length - 1);
    const rysuj = () => {
      pozycje.forEach((p, i) => p.classList.toggle('wybrana', i === wyb));
      if (pozycje[wyb] && pozycje[wyb].scrollIntoView) pozycje[wyb].scrollIntoView({ block: 'nearest' });
      if (o.info) info.textContent = o.info(wyb) || '';
      if (o.podglad) { podglad.textContent = ''; const id = o.podglad(wyb); if (id) podglad.append(obrazekKulfona(id, 6)); }
      if (o.karta) { karta.textContent = ''; const k = o.karta(wyb); if (k) karta.append(kartaKulfona(k)); }
    };
    const kol = o.kolumny || 1;
    const okno = {
      el: e,
      klawisz(k) {
        const n = opcje.length;
        if (k === 'up') wyb = (wyb - kol + n) % n; else if (k === 'down') wyb = (wyb + kol) % n;
        else if (k === 'left' && kol > 1) wyb = (wyb - 1 + n) % n; else if (k === 'right' && kol > 1) wyb = (wyb + 1) % n;
        else if (k === 'a') { Dzwiek.efekt('klik'); if (o.zapamietaj) pamietane[o.zapamietaj] = wyb; zamknij(okno); if (tytul) tytul.remove(); res(wyb); return; }
        else if ((k === 'b' || (k === 'start' && o.startZamyka)) && o.anuluj !== false) { zamknij(okno); if (tytul) tytul.remove(); res(-1); return; }
        else return;
        rysuj();
      }
    };
    if (tytul) { tytul.style.zIndex = warstwa() + 1; $('ui').appendChild(tytul); }
    rysuj(); otworz(okno);
    // Opis pod listą ma stałą wysokość (najdłuższy z opisów) – menu nie „skacze” przy chodzeniu góra/dół.
    if (o.info) { let h = 0; for (let i = 0; i < opcje.length; i++) { info.textContent = o.info(i) || ''; h = Math.max(h, info.offsetHeight); } info.style.minHeight = h + 'px'; rysuj(); }
  });
}

// ------------------------------------------------------------------ pasek PŻ
export function pasekPZ(pz, max, klasa = '') {
  const p = el('div', 'pz ' + klasa), w = el('div', 'pz-w'), proc = Math.max(0, pz / max);
  w.style.width = (proc * 100) + '%'; w.className = 'pz-w ' + (proc > 0.5 ? 'zielony' : proc > 0.2 ? 'zolty' : 'czerwony');
  p.append(el('span', 'pz-l', 'PŻ'), w); return p;
}

// ------------------------------------------------------------------ drużyna
// tryb: 'pole' (ze świata), 'walka', 'musisz' (po omdleniu – bez anulowania), 'cel' (na kogo użyć przedmiotu)
export function druzyna(G, tryb = 'pole', tytulTekst) {
  return new Promise(res => {
    const e = el('div', 'panel druzyna');
    const naglowek = el('div', 'panel-tytul', tytulTekst || (tryb === 'musisz' ? 'Wybierz kolejnego Kulfona' : tryb === 'cel' ? 'Na którego Kulfona?' : 'KULFONY'));
    const lista = el('div', 'druzyna-lista'), karta = el('div', 'druzyna-karta'); e.append(naglowek, lista, karta);
    let wyb = 0, zamiana = -1;
    const rysuj = () => {
      lista.textContent = ''; karta.textContent = '';
      if (G.druzyna[wyb]) karta.append(kartaKulfona(G.druzyna[wyb]));
      G.druzyna.forEach((m, i) => {
        const r = el('div', 'druzyna-poz' + (i === wyb ? ' wybrana' : '') + (m.pz <= 0 ? ' zemdlal' : '') + (i === zamiana ? ' zamiana' : ''));
        const opis = el('div', 'druzyna-opis');
        opis.append(el('b', '', m.nazwa + ikonaTrzymanego(m)), el('span', 'lvl', ' Lv ' + m.lvl), pasekPZ(m.pz, m.maxpz), el('span', 'pz-liczby', m.pz + '/' + m.maxpz));
        r.append(obrazekKulfona(m.id, 3), opis);
        r.addEventListener('pointerdown', ev => { ev.preventDefault(); wyb = i; rysuj(); okno.klawisz('a'); });
        r.addEventListener('pointerenter', ev => { if (ev.pointerType === 'mouse' && wyb !== i) { wyb = i; rysuj(); } });   // najechanie = podgląd statystyk
        lista.append(r);
      });
      if (!G.druzyna.length) lista.append(el('div', 'pusto', 'Nie masz jeszcze żadnego Kulfona.'));
    };
    const koniec = v => { zamknij(okno); res(v); };
    const okno = {
      el: e,
      async klawisz(k) {
        const n = G.druzyna.length;
        if (k === 'up' && n) wyb = (wyb - 1 + n) % n; else if (k === 'down' && n) wyb = (wyb + 1) % n;
        else if (k === 'b' && tryb !== 'musisz') { if (zamiana >= 0) zamiana = -1; else return koniec(-1); }
        else if (k === 'a' && n) {
          Dzwiek.efekt('klik');
          if (tryb !== 'pole') return koniec(wyb);
          if (zamiana >= 0) { const t = G.druzyna[zamiana]; G.druzyna[zamiana] = G.druzyna[wyb]; G.druzyna[wyb] = t; zamiana = -1; rysuj(); return; }
          const c = await wybierz(['INFO', 'ZAMIEŃ MIEJSCE', 'PRZEDMIOT', 'WRÓĆ'], { klasa: 'male' });
          if (c === 0) await infoKulfona(G.druzyna[wyb]);
          if (c === 1) zamiana = wyb;
          if (c === 2) await przedmiotKulfona(G, G.druzyna[wyb]);
        } else return;
        rysuj();
      }
    };
    rysuj(); otworz(okno);
  });
}

// Co Kulfon ma trzymać? Lista z plecaka + zabranie tego, co już trzyma.
async function przedmiotKulfona(G, m) {
  const ids = doTrzymania(G).filter(id => id !== m.przedmiot), t = trzyma(m);
  if (!ids.length && !t) return mow('Nie masz nic do trzymania. Takie przedmioty (np. CZERWONA OPASKA) są w sklepach, gdy zdobędziesz odznaki. Dają je też babcia, wujek Jacek i profesor.');
  const opcje = [...ids.map(id => PRZEDMIOTY[id].ikona + ' ' + PRZEDMIOTY[id].nazwa + '  ×' + G.plecak[id]), ...(t ? ['ZABIERZ: ' + t.nazwa] : []), 'WRÓĆ'];
  const c = await wybierz(opcje, { tytul: t ? m.nazwa + ' trzyma: ' + t.nazwa : 'Co ma trzymać ' + m.nazwa + '?', klasa: 'szerokie', info: i => i < ids.length ? PRZEDMIOTY[ids[i]].opis : t && i === ids.length ? 'Przedmiot wróci do plecaka.' : '' });
  if (c < 0 || opcje[c] === 'WRÓĆ') return;
  if (c < ids.length) return dajITekst(G, m, ids[c]);
  zabierzPrzedmiot(G, m); await mow(t.nazwa + ' wraca do plecaka.');
}
export async function dajITekst(G, m, id) {
  const stary = trzyma(m);
  if (!dajPrzedmiot(G, m, id)) return mow(m.nazwa + ' już to trzyma. Jeden Kulfon może trzymać jeden przedmiot.');
  Dzwiek.efekt('wyzej');
  await mow(m.nazwa + ' trzyma teraz: ' + PRZEDMIOTY[id].nazwa + '!' + (stary ? ' ' + stary.nazwa + ' wraca do plecaka.' : ''));
}

export function infoKulfona(m) {
  return new Promise(res => {
    const g = GATUNKI[m.id], e = el('div', 'panel info');
    const lewa = el('div', 'info-lewa'); lewa.append(obrazekKulfona(m.id, 8), el('div', 'info-nr', 'Nr ' + String(g.nr).padStart(3, '0')));
    const prawa = el('div', 'info-prawa');
    prawa.append(el('h2', '', m.nazwa), el('div', 'typ typ-' + g.typ, g.typ), el('div', '', 'Poziom ' + m.lvl));
    prawa.append(pasekPZ(m.pz, m.maxpz), el('div', 'pz-liczby', m.pz + ' / ' + m.maxpz + ' PŻ'));
    const st = el('div', 'staty'); for (const [n, v] of [['ATAK', m.atk], ['OBRONA', m.obr], ['SZYBKOŚĆ', m.szyb]]) st.append(el('span', '', n), el('b', '', v));
    prawa.append(st);
    if (trzyma(m)) prawa.append(el('div', 'info-trzyma', opisTrzymanego(m)));
    if (m.lvl < 100) prawa.append(el('div', 'info-pd', 'Do poziomu ' + (m.lvl + 1) + ': ' + (pdNaPoziom(m.lvl + 1) - m.pd) + ' PD'));
    const ruchy = el('div', 'ruchy'); for (const r of m.ruchy) ruchy.append(el('div', 'ruch', RUCHY[r.id].nazwa + '  ·  ' + RUCHY[r.id].typ + '  ·  PP ' + r.pp + '/' + RUCHY[r.id].pp));
    e.append(lewa, prawa, ruchy, el('p', 'opis', g.opis));
    const okno = { el: e, klawisz(k) { if (k === 'a' || k === 'b') { zamknij(okno); res(); } } };
    e.addEventListener('pointerdown', ev => { ev.preventDefault(); okno.klawisz('b'); });
    otworz(okno);
  });
}

// ------------------------------------------------------------------ plecak
export async function plecak(G, wWalce) {
  for (;;) {
    const ids = Object.keys(PRZEDMIOTY).filter(id => G.plecak[id] > 0);
    if (!ids.length) { await mow('Plecak jest pusty.'); return null; }
    const c = await wybierz(ids.map(id => PRZEDMIOTY[id].nazwa + '  ×' + G.plecak[id]), { tytul: 'PLECAK  ·  ' + G.kd + ' KD', info: i => PRZEDMIOTY[ids[i]].opis, klasa: 'szerokie' });
    if (c < 0) return null;
    const id = ids[c], p = PRZEDMIOTY[id];
    if (p.lapie) { if (!wWalce) { await mow('KULFOKULĘ rzuca się w walce z dzikim Kulfonem.'); continue; } return { id }; }
    if (p.ucieczka) { if (wWalce) { await mow('W walce nie ma czasu na wiązanie LINY!'); continue; } return { id }; }
    if (p.trzymany && wWalce) { await mow('To przedmiot do trzymania. Daj go Kulfonowi przed walką: START → KULFONY → PRZEDMIOT.'); continue; }
    if (p.leczy || p.ozywia || p.trzymany) { const cel = await druzyna(G, 'cel'); if (cel < 0) continue; return { id, cel }; }
    if (p.przysmak) { if (!wWalce) { await mow(id === 'ryba' ? 'Fuj, surowa ryba! Ale ktoś na pewno by się na nią połakomił… Ktoś, kto ma dziób?' : 'Mniam… ale to nie dla ciebie! Ktoś inny przepada za MARCHEWKĄ. Poczęstuj go – w walce albo gdy zaśnie na drodze.'); continue; } return { id }; }
  }
}

// ------------------------------------------------------------------ sklep
// lista = tylko te towary (warzywniak); bez listy – zwykły sklep (bez towarów „tylkoWarzywniak”)
export async function sklep(G, lista) {
  const towar = lista || Object.keys(PRZEDMIOTY).filter(id => PRZEDMIOTY[id].cena > 0 && !PRZEDMIOTY[id].tylkoWarzywniak && (!PRZEDMIOTY[id].od || G.flagi[PRZEDMIOTY[id].od]));   // lepszy towar po zdobyciu odznak
  for (;;) {
    const c = await wybierz([...towar.map(id => PRZEDMIOTY[id].nazwa + '  ' + PRZEDMIOTY[id].cena + ' KD'), 'WYJDŹ'], { tytul: 'Masz ' + G.kd + ' KD. Co kupujesz?', info: i => i < towar.length ? PRZEDMIOTY[towar[i]].opis + ' (w plecaku: ' + (G.plecak[towar[i]] || 0) + ')' : '', klasa: 'szerokie' });
    if (c < 0 || c >= towar.length) return;
    const id = towar[c], cena = PRZEDMIOTY[id].cena;
    const ile = PRZEDMIOTY[id].trzymany ? 1 : [1, 5, 10][await wybierz(['×1  (' + cena + ' KD)', '×5  (' + cena * 5 + ' KD)', '×10  (' + cena * 10 + ' KD)'], { tytul: 'Ile sztuk?' })];
    if (!ile) continue;
    if (G.kd < cena * ile) { await mow('Masz za mało KD. Wygrywaj walki, żeby zarobić!'); continue; }
    G.kd -= cena * ile; G.plecak[id] = (G.plecak[id] || 0) + ile;
    Dzwiek.efekt('wyzej'); await mow('Proszę bardzo! ' + PRZEDMIOTY[id].nazwa + ' ×' + ile + '.');
  }
}

// ------------------------------------------------------------------ skrzynka
export async function skrzynka(G) {
  for (;;) {
    const c = await wybierz(['WYJMIJ KULFONA', 'ODŁÓŻ KULFONA', 'WYJDŹ'], { tytul: 'SKRZYNKA: ' + G.skrzynka.length + ' Kulfonów' });
    if (c === 0) {
      if (!G.skrzynka.length) { await mow('Skrzynka jest pusta.'); continue; }
      if (G.druzyna.length >= 6) { await mow('W drużynie jest już 6 Kulfonów. Najpierw któregoś odłóż.'); continue; }
      const i = await wybierz(G.skrzynka.map(m => m.nazwa + '  Lv ' + m.lvl + ikonaTrzymanego(m)), { tytul: 'Którego wyjąć?', klasa: 'szerokie' });
      if (i >= 0) { const m = G.skrzynka.splice(i, 1)[0]; G.druzyna.push(m); await mow(m.nazwa + ' dołącza do drużyny!'); }
    } else if (c === 1) {
      const i = await druzyna(G, 'cel', 'Którego odłożyć?'); if (i < 0) continue;
      if (G.druzyna.filter((m, j) => j !== i && m.pz > 0).length === 0) { await mow('Musisz mieć przy sobie przynajmniej jednego sprawnego Kulfona!'); continue; }
      const m = G.druzyna.splice(i, 1)[0]; G.skrzynka.push(m); await mow(m.nazwa + ' odpoczywa w skrzynce.');
    } else return;
  }
}

// ------------------------------------------------------------------ KULFODEKS
export function kulfodeks(G) {
  return new Promise(res => {
    const e = el('div', 'panel deks'), siatka = el('div', 'deks-siatka');
    const zl = DEKS.filter(id => G.zlapane[id]).length, wid = DEKS.filter(id => G.widziane[id]).length;
    e.append(el('div', 'panel-tytul', 'KULFODEKS  ·  widziane ' + wid + '  ·  złapane ' + zl + ' / ' + DEKS.length), siatka);
    let wyb = 0;
    const kafle = DEKS.map((id, i) => {
      const k = el('div', 'deks-poz'), g = GATUNKI[id];
      if (G.widziane[id]) k.append(obrazekKulfona(id, 4, !G.zlapane[id])); else k.append(el('div', 'nieznany', '?'));
      k.append(el('div', 'deks-nazwa', String(g.nr).padStart(3, '0') + ' ' + (G.widziane[id] ? g.nazwa : '???')));
      if (G.zlapane[id]) k.classList.add('zlapany');
      siatka.append(k); return k;
    });
    const opis = el('div', 'deks-opis'); e.append(opis);
    const rysuj = () => {
      kafle.forEach((k, i) => k.classList.toggle('wybrana', i === wyb));
      kafle[wyb].scrollIntoView({ block: 'nearest' });   // 63 Kulfony – lista się przewija
      const id = DEKS[wyb], g = GATUNKI[id];
      opis.textContent = G.zlapane[id] ? g.nazwa + ' (' + g.typ + '): ' + g.opis : G.widziane[id] ? g.nazwa + ': widziany, jeszcze nie złapany.' : 'Jeszcze nie spotkany.';
    };
    const okno = { el: e, klawisz(k) {
      const n = DEKS.length, kol = 4;
      if (k === 'left') wyb = (wyb - 1 + n) % n; else if (k === 'right') wyb = (wyb + 1) % n;
      else if (k === 'up') wyb = (wyb - kol + n) % n; else if (k === 'down') wyb = (wyb + kol) % n;
      else if (k === 'a' || k === 'b' || k === 'start') { zamknij(okno); res(); return; }
      rysuj();
    } };
    rysuj(); otworz(okno);
  });
}

// ------------------------------------------------------------------ wpisywanie tekstu (czat, wiadomość od taty)
// Zwykłe pole <input>: Enter = wyślij, Esc = wróć. Klawisze gry nie działają, gdy kursor jest w polu.
export function wpisz(tytul, max = 200) {
  return new Promise(res => {
    const f = el('form', 'wpisz'), lab = el('label', '', tytul), inp = el('input'), przyciski = el('div', 'imiona');
    inp.maxLength = max; inp.autocomplete = 'off'; inp.spellcheck = false; inp.id = 'wpisz-pole';
    const ok = el('button', '', 'WYŚLIJ'), wroc = el('button', '', 'WRÓĆ'); ok.type = 'submit'; wroc.type = 'button';
    przyciski.append(ok, wroc); f.append(lab, inp, przyciski);
    const okno = { el: f, klawisz() {} };
    const koniec = v => { zamknij(okno); Sterowanie.wyczysc(); res(v); };
    f.onsubmit = e => { e.preventDefault(); const v = inp.value.trim(); koniec(v || null); };
    wroc.onclick = () => koniec(null);
    inp.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); koniec(null); } });
    otworz(okno); setTimeout(() => inp.focus(), 0);
  });
}

// ------------------------------------------------------------------ plansza (np. koniec etapu)
export function plansza(html) {
  return new Promise(res => {
    const e = el('div', 'plansza'); e.innerHTML = html;
    const okno = { el: e, klawisz(k) { if (k === 'a' || k === 'start') { zamknij(okno); res(); } } };
    e.addEventListener('pointerdown', ev => { ev.preventDefault(); okno.klawisz('a'); });
    otworz(okno);
  });
}

// ------------------------------------------------------------------ CO NOWEGO? (2.18.0) – lista zmian po aktualizacji
// lista = wpisy z dane/zmiany.js. Góra/dół przewija. Przez pierwszą sekundę okna nie da się zamknąć,
// żeby szybkie klikanie A na ekranie tytułowym nie zamknęło go, zanim ktokolwiek je zobaczy.
export function coNowego(lista) {
  return new Promise(res => {
    const e = el('div', 'plansza nowosci'), tresc = el('div', 'nowosci-lista'), dalej = el('p', 'mrug', 'naciśnij A');
    for (const z of lista) {
      tresc.append(el('h2', '', 'WERSJA ' + z.wersja + '  ·  ' + z.data));
      for (const [ikona, tytul, opis] of z.zmiany) {
        const w = el('div', 'nowosc'), t = el('div');
        t.append(el('b', '', tytul), el('span', '', opis)); w.append(el('div', 'nowosc-ikona', ikona), t); tresc.append(w);
      }
    }
    e.append(el('h1', '', 'CO NOWEGO?'), tresc, dalej);
    dalej.style.visibility = 'hidden';
    let gotowe = false;
    setTimeout(() => { gotowe = true; dalej.style.visibility = 'visible'; }, 1000);
    const okno = { el: e, klawisz(k) {
      if (k === 'up' || k === 'down') tresc.scrollBy({ top: k === 'up' ? -80 : 80 });
      else if (gotowe && (k === 'a' || k === 'b' || k === 'start')) { Dzwiek.efekt('klik'); zamknij(okno); res(); }
    } };
    e.addEventListener('click', () => okno.klawisz('a'));   // 'click', a nie 'pointerdown' – przewijanie listy palcem nie zamyka okna
    otworz(okno);
    if (tresc.scrollHeight > tresc.clientHeight + 4) dalej.textContent = '▲▼ przewijanie   ·   naciśnij A';
  });
}

// ------------------------------------------------------------------ HUD walki
const STRONY_HUD = ['e', 'p', 'e2', 'p2'];
const ktoW = (W, s) => W.kto ? W.kto(s) : s === 'e' ? W.E : s === 'p' ? W.P : null;
export const HUD = {
  W: null, wys: { e: 0, p: 0, e2: 0, p2: 0 },
  pokaz(W) { this.W = W; $('hud-walki').hidden = false; $('hud-walki').classList.toggle('dwa', !!W.dwa); for (const s of STRONY_HUD) { this.wys[s] = null; this.ramka(s).dataset.ukryty = '0'; } this.odswiez(true); },
  ukryj() { this.W = null; $('hud-walki').hidden = true; },
  ramka(s) { return $('hud-' + s); },
  odswiez(natychmiast) {
    const W = this.W; if (!W) return;
    for (const s of STRONY_HUD) {
      const m = ktoW(W, s), r = this.ramka(s);
      if (!m || r.dataset.ukryty === '1') { r.style.visibility = 'hidden'; continue; }
      r.style.visibility = 'visible';
      if (r.dataset.kto !== m.id + m.lvl + m.nazwa) { natychmiast = true; r.dataset.kto = m.id + m.lvl + m.nazwa; }
      if (natychmiast || this.wys[s] === null) this.wys[s] = m.pz;
      r.querySelector('.hud-nazwa').textContent = m.nazwa;
      r.querySelector('.hud-lvl').textContent = 'Lv ' + m.lvl;
      const proc = Math.max(0, this.wys[s] / m.maxpz), w = r.querySelector('.pz-w');
      w.style.width = (proc * 100) + '%'; w.className = 'pz-w ' + (proc > 0.5 ? 'zielony' : proc > 0.2 ? 'zolty' : 'czerwony');
      if (r.querySelector('.hud-liczby')) {
        r.querySelector('.hud-liczby').textContent = Math.round(this.wys[s]) + ' / ' + m.maxpz;
        const a = pdNaPoziom(m.lvl), b = pdNaPoziom(m.lvl + 1);
        r.querySelector('.pd-w').style.width = Math.max(0, Math.min(1, (m.pd - a) / (b - a))) * 100 + '%';
      }
    }
  },
  ukryjStrone(s, ukryj) { this.ramka(s).dataset.ukryty = ukryj ? '1' : '0'; this.odswiez(); },
  // płynne „spadanie” paska PŻ – czekamy, aż dojdzie do prawdziwej wartości
  animujPZ(s) {
    return new Promise(res => {
      const W = this.W; if (!W || !s) { this.odswiez(true); return res(); }
      const m = ktoW(W, s); if (!m) { this.odswiez(true); return res(); }
      const start = this.wys[s] ?? m.pz, kon = m.pz, t0 = performance.now(), czas = Math.min(900, 200 + Math.abs(kon - start) * 25);
      const krok = () => {
        const k = Math.min(1, (performance.now() - t0) / czas); this.wys[s] = start + (kon - start) * k; this.odswiez();
        if (k < 1 && this.W) requestAnimationFrame(krok); else res();
      };
      krok();
    });
  }
};

// ------------------------------------------------------------------ MAPA ŚWIATA (2.16.0)
// Dostaje gotowe dane z logika/mapa-swiata.js → danePlanszy() i rysuje je jako SVG
// (grafika wektorowa: kratki, kreski i napisy – sama się skaluje do wielkości ekranu).
const SVG = 'http://www.w3.org/2000/svg';
const sv = (tag, at, txt) => { const e = document.createElementNS(SVG, tag); for (const k in at) e.setAttribute(k, at[k]); if (txt !== undefined) e.textContent = txt; return e; };
export function mapaSwiata(d) {
  const KX = 116, KY = 50, SZ = 106, WY = 38, M = 8;   // odstęp kratek, wielkość kratki, margines
  const ks = d.miejsca.map(p => p.k), ws = d.miejsca.map(p => p.w);
  const k0 = Math.min(...ks), w0 = Math.min(...ws);
  const szer = (Math.max(...ks) - k0) * KX + SZ + 2 * M, wys = (Math.max(...ws) - w0) * KY + WY + 2 * M + 14;
  const poz = p => [(p.k - k0) * KX + M, (p.w - w0) * KY + M];   // lewy górny róg kratki
  const srodek = p => { const [x, y] = poz(p); return [x + SZ / 2, y + WY / 2]; };
  // na początku gry miejsc jest mało – nie powiększamy ich na cały ekran (najmniej 6 × 6 kratek)
  const sMin = 5 * KX + SZ + 2 * M, hMin = 5 * KY + WY + 2 * M + 14;
  const vx = Math.min(0, (szer - sMin) / 2), vy = Math.min(0, (wys - hMin) / 2);
  const svg = sv('svg', { viewBox: `${vx} ${vy} ${Math.max(szer, sMin)} ${Math.max(wys, hMin)}`, class: 'mapa-swiata', role: 'img', 'aria-label': 'Mapa świata' });
  const po = Object.fromEntries(d.miejsca.map(p => [p.id, p]));
  for (const r of d.drogi) {
    const [x1, y1] = srodek(po[r.a]), [x2, y2] = srodek(po[r.b]);
    svg.append(sv('line', { x1, y1, x2, y2, class: 'droga' + (r.znana ? '' : ' nieznana') }));
  }
  for (const p of d.miejsca) {
    const [x, y] = poz(p), g = sv('g', { class: 'miejsce ' + p.typ + (p.ja ? ' ja' : ''), 'data-id': p.id });
    g.append(sv('rect', { x, y, width: SZ, height: WY, rx: 6 }));
    // długie nazwy w dwóch linijkach (dzielimy na spacji najbliżej środka)
    let linie = [p.n];
    if (p.n.length > 11 && p.n.includes(' ')) {
      const sp = [...p.n].map((c, i) => c === ' ' ? i : -1).filter(i => i > 0);
      const i = sp.reduce((a, b) => Math.abs(b - p.n.length / 2) < Math.abs(a - p.n.length / 2) ? b : a);
      linie = [p.n.slice(0, i), p.n.slice(i + 1)];
    }
    linie.forEach((t, i) => g.append(sv('text', { x: x + SZ / 2, y: y + WY / 2 + (i - (linie.length - 1) / 2) * 14 + 5, ...(p.ja ? { dx: 6 } : {}) }, t)));
    if (p.typ === 'miasto') g.append(sv('text', { x: x + SZ - 9, y: y + 12, class: 'krzyz' }, '✚'));
    if (p.ja) g.append(sv('text', { x: x + 11, y: y + WY / 2 + 6, class: 'ty' }, '★'));
    svg.append(g);
  }
  // inni gracze online – małe imiona pod kratką
  const ileNa = {};
  for (const o of d.gracze) {
    const p = po[o.miejsce], [x, y] = poz(p), n = ileNa[o.miejsce] = (ileNa[o.miejsce] || 0) + 1;
    svg.append(sv('text', { x: x + SZ / 2, y: y + WY + 12 * n, class: 'inny' }, '● ' + o.imie));
  }
  const e = el('div', 'plansza mapa');
  e.append(el('h1', '', 'MAPA ZARZECZA'), el('p', 'gdzie', 'Jesteś tu: ' + d.gdzie), svg,
    el('p', 'legenda', `★ = tu jesteś   ✚ = Kulfocentrum   ??? = jeszcze tam nie byłeś   Odkryte: ${d.ile} z ${d.wszystkich}`), el('p', 'mrug', 'naciśnij A'));
  return new Promise(res => {
    const okno = { el: e, klawisz(k) { if (k === 'a' || k === 'b' || k === 'start') { zamknij(okno); res(); } } };
    e.addEventListener('pointerdown', ev => { ev.preventDefault(); okno.klawisz('a'); });
    otworz(okno);
  });
}
