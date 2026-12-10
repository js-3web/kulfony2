// =====================================================================
// GRA ONLINE – widzimy się nawzajem na żywo.
//
// Jak to działa (prosto):
//  • Każda gra wysyła przez kanał krótkie wiadomości: „jestem na mapie X,
//    przeszedłem pola A, B, C”. Inne gry rysują wtedy tę postać i przesuwają
//    ją po tych polach.
//  • Wysyłamy TYLKO gdy ktoś jeszcze jest online i w paczkach co 0,7 s,
//    a gdy stoimy – nic. Darmowy plan Supabase ma limit 2 mln wiadomości
//    miesięcznie (każdy odbiorca liczy się osobno), więc oszczędzamy.
//  • Tata ma dodatki: może być niewidzialny, chodzić przez ściany (tryb boga),
//    oglądać grę chłopców i dawać im prezenty.
// =====================================================================
import { STROJE, WYGLAD } from './dane/mapy.js';
import { GATUNKI } from './dane/kulfony.js';
import { ukryteNpc } from './logika/swiat.js';
import { stworzKulfona, wylecz } from './logika/kulfon.js';

const CO_ILE = 700;          // ms między paczkami kroków
const PRZYPOMNIENIE = 20000; // ms: stojąc, raz na 20 s przypominamy „tu jestem”
const SZYBKOSC = 4.6;

export const Online = {
  aktywny: false, konto: null, kanal: null, tryb: 'gra',   // 'gra' | 'podglad' (tata ogląda)
  ukryty: false, bog: false, sledzony: null,
  inni: new Map(),          // uid → { imie, rola, stroj, mapa, x, y, fx, fy, kier, kolejka, kul, emo }
  kroki: [], ostatnio: 0, ostatniaPoz: 0, d: null,
  partner: null,            // uid brata (albo taty) w drużynie – tylko na czas gry
  oczekujace: new Map(), licznik: 0,
  obslugi: {},              // pytania od innych: typ → async (dane, odKogo) => odpowiedź
  na: {},                   // zdarzenia skierowane do mnie: typ → (dane, odKogo) => …

  // d = { G(), scena, mow(t), dymek(t), dzwiek(nazwa), poPrezencie() }
  async start(konto, tryb, d) {
    this.konto = konto; this.tryb = tryb; this.d = d; this.aktywny = true;
    this.ukryty = tryb === 'podglad'; this.bog = tryb === 'podglad';
    this.kanal = konto.kanal();
    const ok = await this.kanal.dolacz({
      wiadomosc: (t, dane) => { try { this.odbierz(t, dane); } catch (e) { console.error(e); } },
      dolaczyl: (k, info) => this.dolaczyl(k, info),
      odszedl: k => this.odszedl(k)
    });
    if (!ok) { this.aktywny = false; return false; }
    if (!this.ukryty) await this.kanal.pokaz(this.mojeInfo());
    this.odswiezNpc();
    // wysyłanie na zegarze (nie w pętli rysowania) – działa też, gdy karta gry jest w tle
    this.zegar = setInterval(() => this.wysylaj(performance.now()), 200);
    return true;
  },
  stop() { clearInterval(this.zegar); if (this.kanal) this.kanal.zamknij(); this.kanal = null; this.aktywny = false; this.inni.clear(); this.odswiezNpc(); },

  jaTata() { return this.konto && this.konto.rola === 'tata'; },
  mojeInfo() { const G = this.d.G(); return { u: this.konto.uid, imie: G ? G.imie : this.konto.imie, rola: this.konto.rola, stroj: G ? G.stroj : 0, pel: G && String(G.imie).toUpperCase() === 'FRANEK' && (!G.flagi.miluch_porwany || G.flagi.miluch) ? 1 : 0,
    cz: G && G.flagi.czempion ? String(G.flagi.czempion_data || '?').slice(0, 10) : 0 }; },   // cz – data tytułu CZEMPIONA (wspólna SALA SŁAWY)
  paleta(o) { return o.rola === 'tata' ? WYGLAD.tata : (STROJE[o.stroj] || STROJE[0]).paleta; },
  ktosJest() { return this.inni.size > 0; },

  // ------------------------------------------------ obecność
  dolaczyl(k, info) {
    if (info && info.cz && info.rola !== 'tata' && this.d.slawa) this.d.slawa(String(info.imie || '?').slice(0, 10), String(info.cz).slice(0, 10));
    const o = this.inni.get(k);
    if (o) { Object.assign(o, { imie: info.imie, rola: info.rola, stroj: info.stroj, pel: info.pel || 0 }); this.odswiezNpc(); return; }
    this.inni.set(k, { imie: info.imie || '?', rola: info.rola, stroj: info.stroj || 0, pel: info.pel || 0, mapa: null, x: 0, y: 0, fx: 0, fy: 0, kier: 'down', kolejka: [], kul: null });
    if (info.rola !== 'tata' || !this.jaTata()) this.d.dymek(info.imie + ' jest w grze!');
    this.wyslijStan();   // nowy gracz od razu dowie się, gdzie jesteśmy
    this.odswiezNpc();
  },
  odszedl(k) {
    const o = this.inni.get(k); if (!o) return;
    this.inni.delete(k); this.d.dymek(o.imie + ' wyszedł z gry.');
    for (const [id, p] of this.oczekujace) if (p.od === k) { clearTimeout(p.zegar); this.oczekujace.delete(id); p.rej(new Error('rozłączony')); }
    if (this.partner === k) { this.partner = null; this.d.dymek('Drużyna rozwiązana – ' + o.imie + ' wyszedł.'); }
    if (this.sledzony === k) this.sledzony = null;
    this.odswiezNpc();
    if (this.poOdejsciu) this.poOdejsciu(k);   // np. przerwana walka 2 na 2 u partnera
  },
  // NPC taty w Kulfonowie znika, gdy prawdziwy tata jest w grze (u wszystkich)
  odswiezNpc() {
    const tata = (this.jaTata() && this.aktywny) || [...this.inni.values()].some(o => o.rola === 'tata');
    if (tata) ukryteNpc.add('tata'); else ukryteNpc.delete('tata');
  },
  async ustawUkryty(u) {
    this.ukryty = u;
    if (u) await this.kanal.ukryj(); else { await this.kanal.pokaz(this.mojeInfo()); this.wyslijStan(); }
  },
  async zmienionoWyglad() { if (this.aktywny && !this.ukryty) { await this.kanal.pokaz(this.mojeInfo()); } },

  // ------------------------------------------------ wysyłanie
  wyslijStan(teleport = true) {
    if (!this.aktywny || this.ukryty || !this.ktosJest()) return;
    const G = this.d.G(); if (!G) return;
    const kul = this.d.kulfon();
    this.kanal.wyslij('poz', { u: this.konto.uid, m: G.mapa, s: [[G.x, G.y]], k: G.kier, kul, t: teleport ? 1 : 0 });
    this.kroki = []; this.ostatniaPoz = performance.now();
  },
  krok(x, y) { if (this.aktywny && !this.ukryty) this.kroki.push([x, y]); },
  nowaMapa() { this.kroki = []; this.wyslijStan(true); },
  emotka(znak) {
    if (this.aktywny && !this.ukryty && this.ktosJest()) this.kanal.wyslij('emo', { u: this.konto.uid, e: znak });
    if (this.d) this.d.scena.emotka('gracz', znak);
  },
  wysylaj(teraz) {
    const G = this.d.G();
    if (!this.aktywny || !G || this.ukryty || !this.ktosJest()) { this.kroki = []; return; }
    if (this.kroki.length && teraz - this.ostatnio > CO_ILE) {
      this.ostatnio = teraz;
      this.kanal.wyslij('poz', { u: this.konto.uid, m: G.mapa, s: this.kroki, k: G.kier, kul: this.d.kulfon() });
      this.kroki = []; this.ostatniaPoz = teraz;
    } else if (!this.kroki.length && teraz - this.ostatniaPoz > PRZYPOMNIENIE) this.wyslijStan(false);
  },
  aktualizuj(dt) {
    if (!this.aktywny) return;
    // ruch innych po ich ścieżkach (im dłuższa kolejka, tym szybciej doganiają)
    for (const o of this.inni.values()) {
      if (!o.kolejka.length) { o.idzie = false; continue; }
      const [tx, ty] = o.kolejka[0], v = SZYBKOSC * (1 + o.kolejka.length * 0.3) * dt;
      const ex = tx - o.fx, ey = ty - o.fy, l = Math.hypot(ex, ey);
      o.idzie = true;
      if (Math.abs(ex) > 0.01 || Math.abs(ey) > 0.01) o.kier = Math.abs(ex) > Math.abs(ey) ? (ex > 0 ? 'right' : 'left') : (ey > 0 ? 'down' : 'up');
      if (l <= v) { o.fx = tx; o.fy = ty; o.kolejka.shift(); if (o.kp) { o.kp.x = o.x; o.kp.y = o.y; } o.x = tx; o.y = ty; if (!o.kolejka.length && o.kierDocelowy) o.kier = o.kierDocelowy; }
      else { o.fx += ex / l * v; o.fy += ey / l * v; }
      if (o.kp) { const kx = o.kp.x - o.kp.fx, ky = o.kp.y - o.kp.fy, kl = Math.hypot(kx, ky); if (kl > 0.01) { o.kp.kier = Math.abs(kx) > Math.abs(ky) ? (kx > 0 ? 'right' : 'left') : (ky > 0 ? 'down' : 'up'); const w = Math.min(kl, v); o.kp.fx += kx / kl * w; o.kp.fy += ky / kl * w; } }
    }
  },

  // ------------------------------------------------ odbieranie
  odbierz(t, d) {
    if (!d || d.u === this.konto.uid) return;
    let o = this.inni.get(d.u);
    if (t === 'poz') {
      if (!o) { o = { imie: '…', rola: 'gracz', stroj: 0, mapa: null, x: 0, y: 0, fx: 0, fy: 0, kier: 'down', kolejka: [], kul: null }; this.inni.set(d.u, o); }
      const nowa = o.mapa !== d.m, [lx, ly] = d.s[d.s.length - 1];
      if (nowa || d.t || Math.abs(lx - o.x) + Math.abs(ly - o.y) > 12) {   // nowa mapa albo teleport: od razu na miejsce
        o.mapa = d.m; o.x = o.fx = lx; o.y = o.fy = ly; o.kolejka = []; o.kier = d.k;
        o.kp = { x: lx, y: ly, fx: lx, fy: ly, kier: d.k };
      } else { o.kolejka.push(...d.s); o.kierDocelowy = d.k; }
      o.kul = d.kul && GATUNKI[d.kul] ? d.kul : null;
      if (this.sledzony === d.u) this.d.sledz(o);
      return;
    }
    if (t === 'emo' && o) {
      const G = this.d.G();
      if (G && o.mapa === G.mapa) { this.d.scena.emotka(d.u, d.e); this.d.dzwiek('klik'); }
      return;
    }
    if (t === 'prezent' && d.do === this.konto.uid && o && o.rola === 'tata') return this.d.prezent(d, o.imie);
    if (d.do !== this.konto.uid) return;
    if (t === 'pyt') {   // ktoś o coś pyta – odpowiadamy (np. „walczysz ze mną?”, „który ruch?”)
      const h = this.obslugi[d.typ];
      Promise.resolve(h ? h(d.dane, d.u) : null)
        .then(w => this.kanal.wyslij('odp', { u: this.konto.uid, do: d.u, id: d.id, w }))
        .catch(() => this.kanal.wyslij('odp', { u: this.konto.uid, do: d.u, id: d.id, blad: 1 }));
      return;
    }
    if (t === 'odp') { const p = this.oczekujace.get(d.id); if (!p) return; clearTimeout(p.zegar); this.oczekujace.delete(d.id); return d.blad ? p.rej(new Error('błąd u gracza')) : p.res(d.w); }
    if (t === 'do' && this.na[d.typ]) this.na[d.typ](d.dane, d.u);
  },
  // Pytanie do innego gracza i czekanie na odpowiedź (z limitem czasu)
  zapytaj(doUid, typ, dane, ms = 30000) {
    const id = this.konto.uid + ':' + (++this.licznik);
    return new Promise((res, rej) => {
      if (!this.aktywny || !this.inni.has(doUid)) return rej(new Error('gracza nie ma'));
      const zegar = setTimeout(() => { this.oczekujace.delete(id); rej(new Error('brak odpowiedzi')); }, ms);
      this.oczekujace.set(id, { res, rej, od: doUid, zegar });
      this.kanal.wyslij('pyt', { u: this.konto.uid, do: doUid, id, typ, dane });
    });
  },
  wyslijDo(doUid, typ, dane) { if (this.aktywny) this.kanal.wyslij('do', { u: this.konto.uid, do: doUid, typ, dane }); },

  // ------------------------------------------------ dla rysowania
  doRysowania(G) {
    const lista = [];
    for (const [id, o] of this.inni) {
      if (o.mapa !== G.mapa) continue;
      lista.push({ id, imie: o.imie, paleta: this.paleta(o), peleryna: !!o.pel, kolorImienia: o.rola === 'tata' ? '#f8c030' : '#ffffff',
        fx: o.fx, fy: o.fy, kier: o.kier, idzie: o.idzie,
        kulfon: o.kul && o.kp ? { id: o.kul, fx: o.kp.fx, fy: o.kp.fy, kier: o.kp.kier, idzie: o.idzie, widoczny: Math.hypot(o.kp.fx - o.fx, o.kp.fy - o.fy) > 0.3 } : null });
    }
    return lista;
  },
  ktoNa(mapa, x, y) { for (const [id, o] of this.inni) if (o.mapa === mapa && o.x === x && o.y === y && !o.kolejka.length) return { id, ...o }; return null; },
  lista() { return [...this.inni.entries()].map(([id, o]) => ({ id, ...o })); },

  // ------------------------------------------------ prezenty od taty
  dajPrezent(doUid, co) { this.kanal.wyslij('prezent', { u: this.konto.uid, do: doUid, ...co }); }
};

// Zastosowanie prezentu u odbiorcy (czysta logika – sprawdzana w testach)
export function przyjmijPrezent(G, p) {
  if (p.co === 'kule') { G.plecak.kula = Math.min(999, G.plecak.kula + 5); return '5 KULFOKUL'; }
  if (p.co === 'mikstury') { G.plecak.mikstura = Math.min(999, G.plecak.mikstura + 5); return '5 MIKSTUR'; }
  if (p.co === 'kd') { G.kd = Math.min(999999, G.kd + 500); return '500 KD'; }
  if (p.co === 'lecz') { for (const m of G.druzyna) wylecz(m); return 'leczenie całej drużyny'; }
  if (p.co === 'kulfon' && GATUNKI[p.id]) {
    const k = stworzKulfona(p.id, Math.max(1, Math.min(100, p.lvl | 0 || 5)));
    G.widziane[k.id] = 1; G.zlapane[k.id] = 1;
    if (G.druzyna.length < 6) G.druzyna.push(k); else G.skrzynka.push(k);
    return 'Kulfona ' + k.nazwa + ' (poz. ' + k.lvl + ')';
  }
  return null;
}
