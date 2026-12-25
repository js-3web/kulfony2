// =====================================================================
// DŹWIĘK – kiedy i co gra (Web Audio API).
//   muzyka: nuty są w src/dane/piosenki.js, aranżację układa src/logika/aranz.js, instrumenty gra src/orkiestra.js
//   efekty (klik, cios, grzmot…): prosty syntezator w stylu Game Boya z części 1 – fala prostokątna (sq), trójkątna (tri) i szum
// =====================================================================
import { PIOSENKI } from './dane/piosenki.js';
import { rozpisz } from './logika/aranz.js';
import { Orkiestra } from './orkiestra.js';

const NAPRZOD = 0.7;    // tyle sekund nut zlecamy z góry – gdy grafika na chwilę przytnie, muzyka gra dalej
const GLOSNOSC_MUZYKI = 1.37;   // zmierzone tak, by muzyka była tak samo głośna jak dawna (ok. -20 LUFS) i nie zagłuszała efektów

export const Dzwiek = {
  ac: null, glosnosc: null, orkiestra: null, wyciszony: false, teraz: null, miejsce: 'laka', sek: null, zegar: null, fale: {}, szumBuf: null,
  odblokuj() {   // przeglądarki pozwalają grać dopiero po pierwszym kliknięciu / klawiszu
    if (this.ac) { if (this.ac.state === 'suspended') this.ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { this.ac = new AC(); } catch (e) { return; }
    this.glosnosc = this.ac.createGain(); this.glosnosc.gain.value = this.wyciszony ? 0 : 0.18; this.glosnosc.connect(this.ac.destination);
    for (const d of [0.125, 0.25, 0.5]) this.fale[d] = this.fala(d);
    const n = this.ac.sampleRate * 0.5; this.szumBuf = this.ac.createBuffer(1, n, this.ac.sampleRate);
    const ch = this.szumBuf.getChannelData(0); for (let i = 0; i < n; i++) ch[i] = Math.random() * 2 - 1;
    const muzyka = this.ac.createGain(); muzyka.gain.value = GLOSNOSC_MUZYKI; muzyka.connect(this.glosnosc); this.orkiestra = new Orkiestra(this.ac, muzyka);
    if (this.teraz) { const w = this.teraz; this.teraz = null; this.graj(w, this.miejsce); }
  },
  fala(d) { const n = 32, re = new Float32Array(n), im = new Float32Array(n); for (let i = 1; i < n; i++) re[i] = 2 / (i * Math.PI) * Math.sin(i * Math.PI * d); return this.ac.createPeriodicWave(re, im); },
  // miejsce = brzmienie mapy (BRZMIENIA w piosenki.js). Ta sama piosenka w innym miejscu gra dalej, tylko innymi instrumentami.
  graj(nazwa, miejsce = 'laka') {
    if (this.teraz === nazwa) { if (this.miejsce !== miejsce) this.przebierz(miejsce); return; }
    this.stop(); this.teraz = nazwa; this.miejsce = miejsce;
    const p = PIOSENKI[nazwa]; if (!this.ac || !p) return;   // przed pierwszym kliknięciem tylko pamiętamy, co ma grać
    const roz = rozpisz(p, miejsce);
    this.sek = { p, roz, krok: 60 / p.bpm / 2, t0: this.ac.currentTime + 0.06, nr: 0, i: 0, szyna: this.orkiestra.szyna(roz.poglos) };
    this.zegar = setInterval(() => this.tik(), 50); this.tik();
  },
  przebierz(miejsce) {
    this.miejsce = miejsce; const q = this.sek; if (!q) return;
    const przebieg = q.roz.przebiegi[q.nr], k = q.i < przebieg.length ? przebieg[q.i].k : q.roz.kroki;
    q.roz = rozpisz(q.p, miejsce); q.i = q.roz.przebiegi[q.nr].findIndex(e => e.k >= k); if (q.i < 0) q.i = q.roz.przebiegi[q.nr].length;
    this.orkiestra.ustawPoglos(q.szyna, q.roz.poglos);
  },
  // Szum deszczu: zapętlony szum przepuszczony przez filtr; ile = 0…1 (siła deszczu)
  deszcz(ile) {
    if (!this.ac || (!ile && !this.szmer)) return;
    if (!this.szmer) { const a = this.ac, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = this.szumBuf; s.loop = true; f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 0.4; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(this.glosnosc); s.start(); this.szmer = { g, ile: 0 }; }
    if (Math.abs(ile - this.szmer.ile) > 0.02 || (!ile && this.szmer.ile)) { this.szmer.ile = ile; this.szmer.g.gain.setTargetAtTime(ile * 0.3, this.ac.currentTime, 0.4); }
  },
  stop() {
    if (this.zegar) clearInterval(this.zegar);
    if (this.sek) this.orkiestra.wycisz(this.sek.szyna);
    this.zegar = null; this.sek = null;
  },
  tik() {   // co 50 ms: zleć nuty, które wypadają w najbliższych NAPRZOD sekundach
    const q = this.sek; if (!q) return;
    const teraz = this.ac.currentTime;
    for (;;) {
      const przebieg = q.roz.przebiegi[q.nr];
      if (q.i >= przebieg.length) {
        if (!q.p.petla) { clearInterval(this.zegar); this.zegar = null; return; }   // fanfara skończona; szyna zostaje, żeby wybrzmiała
        q.t0 += q.roz.kroki * q.krok; q.nr = (q.nr + 1) % q.roz.przebiegi.length; q.i = 0; continue;
      }
      const e = przebieg[q.i]; let t = q.t0 + e.k * q.krok;
      if (t < teraz - 0.05) { q.t0 += teraz + 0.05 - t; t = teraz + 0.05; }   // karta była uśpiona: gramy dalej od tego miejsca, bez nadrabiania
      if (t > teraz + NAPRZOD) return;
      this.orkiestra.graj(q.szyna, e.i, e.n, Math.max(t, teraz), e.dl * q.krok, e.v); q.i++;
    }
  },
  nuta(c, f, t, d) {
    const a = this.ac, g = a.createGain(); g.connect(this.glosnosc);
    if (c.typ === 'szum') {
      const s = a.createBufferSource(); s.buffer = this.szumBuf;
      const fl = a.createBiquadFilter(); fl.type = f === 'K' ? 'lowpass' : 'highpass'; fl.frequency.value = f === 'K' ? 400 : 3000;
      s.connect(fl); fl.connect(g); const dd = f === 'K' ? 0.12 : 0.07;
      g.gain.setValueAtTime(c.vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dd); s.start(t); s.stop(t + dd + 0.02); return;
    }
    const o = a.createOscillator();
    if (c.typ === 'tri') o.type = 'triangle'; else o.setPeriodicWave(this.fale[c.duty || 0.25]);
    o.frequency.value = f; o.connect(g); const koniec = t + d * 0.9;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(c.vol, t + 0.005);
    g.gain.setValueAtTime(c.vol * 0.8, Math.max(t + 0.006, koniec - 0.03)); g.gain.linearRampToValueAtTime(0, koniec);
    o.start(t); o.stop(koniec + 0.01);
  },
  efekt(typ) {
    if (!this.ac || this.wyciszony) return;
    const t = this.ac.currentTime, sq = v => ({ typ: 'sq', duty: 0.5, vol: v });
    if (typ === 'klik') this.nuta(sq(0.25), 1320, t, 0.04);
    else if (typ === 'popis') {   // najmocniejszy ruch: narastające buczenie (ładowanie mocy), pomruk i grzmot
      [110, 131, 165, 220, 294].forEach((f, i) => this.nuta(sq(0.1 + i * 0.04), f, t + i * 0.1, 0.1));
      for (let i = 0; i < 9; i++) this.nuta({ typ: 'szum', vol: 0.15 + i * 0.05 }, 'K', t + 0.5 + i * 0.09, 0.1);
      for (let i = 0; i < 6; i++) { this.nuta({ typ: 'szum', vol: 0.9 - i * 0.13 }, 'K', t + 1.35 + i * 0.08, 0.1); this.nuta({ typ: 'szum', vol: 0.4 - i * 0.06 }, 'S', t + 1.37 + i * 0.08, 0.1); }
    }
    else if (typ === 'ryk') {   // TYRANOKULFOS: niski, warczący dźwięk zjeżdżający w dół + szum
      for (let i = 0; i < 22; i++) { this.nuta(sq(0.42 - i * 0.012), 150 - i * 4 + (i % 2) * 24, t + i * 0.06, 0.07); this.nuta({ typ: 'szum', vol: 0.6 - i * 0.02 }, 'K', t + i * 0.06, 0.1); }
    }
    else if (typ === 'grzmot') { for (let i = 0; i < 14; i++) this.nuta({ typ: 'szum', vol: 0.34 * (1 - i / 14) * (i % 4 === 1 ? 0.5 : 1) }, 'K', t + i * 0.12, 0.16); }   // daleki, cichnący grzmot
    else if (typ === 'bum') this.nuta(sq(0.3), 110, t, 0.08);
    else if (typ === 'cios') { this.nuta({ typ: 'szum', vol: 0.7 }, 'K', t, 0.1); this.nuta({ typ: 'szum', vol: 0.5 }, 'S', t + 0.04, 0.1); }
    else if (typ === 'kula') { this.nuta({ typ: 'sq', duty: 0.25, vol: 0.3 }, 660, t, 0.06); this.nuta({ typ: 'sq', duty: 0.25, vol: 0.3 }, 990, t + 0.07, 0.08); }
    else if (typ === 'wyzej') [523, 659, 784, 1047].forEach((f, i) => this.nuta({ typ: 'sq', duty: 0.25, vol: 0.3 }, f, t + i * 0.07, 0.07));
    else if (typeof typ === 'number') this.nuta({ typ: 'tri', vol: 0.5 }, [262, 294, 330, 349, 392][typ] || 262, t, 0.4);   // PIEŚŃ FAL: DO RE MI FA SOL
    else if (typ === 'drzwi') { this.nuta(sq(0.2), 392, t, 0.06); this.nuta(sq(0.2), 523, t + 0.07, 0.08); }
  },
  przelacz() {
    this.wyciszony = !this.wyciszony;
    if (this.glosnosc) this.glosnosc.gain.value = this.wyciszony ? 0 : 0.18;
    try { localStorage.setItem('kulfony2_cisza', this.wyciszony ? '1' : '0'); } catch (e) {}
    return this.wyciszony;
  }
};
try { Dzwiek.wyciszony = localStorage.getItem('kulfony2_cisza') === '1'; } catch (e) {}
