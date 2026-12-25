// =====================================================================
// DŹWIĘK – syntezator w stylu Game Boya (Web Audio API), przeniesiony z części 1.
// Fala prostokątna (sq), trójkątna (tri) i szum (bębny). Nuty: 'C5:2' = C w 5. oktawie, 2 kroki.
// =====================================================================
const NUTA = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 };
function czest(s) {
  const m = /^([A-G])(#|b)?(\d)$/.exec(s); if (!m) return 0;
  return 440 * Math.pow(2, (NUTA[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (m[3] - 4) * 12) / 12);
}
const mel = str => str.replace(/\|/g, ' ').trim().split(/\s+/).map(t => { const [n, l] = t.split(':'); return [n === '-' ? 0 : czest(n), +(l || 1)]; });
const beben = (wzor, takty) => { const o = []; for (let i = 0; i < takty; i++) for (const c of wzor) o.push([c === '-' ? 0 : c, 1]); return o; };

export const PIOSENKI = {
  // nowe melodie części 2
  miasto: { bpm: 112, petla: true, ch: [
    { typ: 'sq', duty: 0.25, vol: 0.42, nuty: mel('G4 C5 E5 G5 | F5:2 E5:2 | D5 E5 F5 D5 | E5:4 | G4 C5 E5 G5 | A5:2 G5:2 | F5 E5 D5 B4 | C5:4 | E5 E5 F5 G5 | A5:2 F5:2 | G5 F5 E5 D5 | E5:2 C5:2 | D5 D5 E5 F5 | G5:2 E5:2 | D5 C5 B4 D5 | C5:4') },
    { typ: 'tri', vol: 0.7, nuty: mel('C3:2 G3:2 | F3:2 C3:2 | G3:2 B2:2 | C3:2 G2:2 | C3:2 G3:2 | F3:2 C3:2 | G3:2 G2:2 | C3:4 | A2:2 E3:2 | F3:2 C3:2 | C3:2 G3:2 | A2:2 E3:2 | G2:2 D3:2 | C3:2 E3:2 | G2:2 G3:2 | C3:4') }] },
  droga: { bpm: 138, petla: true, ch: [
    { typ: 'sq', duty: 0.25, vol: 0.42, nuty: mel('D5 F#5 A5 F#5 | G5:2 E5:2 | F#5 E5 D5 C#5 | D5:4 | B4 D5 G5 D5 | E5:2 C#5:2 | D5 E5 F#5 A5 | A5:4 | G5 F#5 E5 D5 | E5:2 B4:2 | C#5 D5 E5 F#5 | D5:4') },
    { typ: 'tri', vol: 0.7, nuty: mel('D3:2 A3:2 | E3:2 B2:2 | A2:2 E3:2 | D3:2 A2:2 | G2:2 D3:2 | A2:2 E3:2 | D3:2 F#3:2 | A2:2 A3:2 | E3:2 B3:2 | A2:2 E3:2 | A2:2 C#3:2 | D3:4') },
    { typ: 'szum', vol: 0.16, nuty: beben('K-S-', 12) }] },
  wioska: { bpm: 100, petla: true, ch: [
    { typ: 'sq', duty: 0.125, vol: 0.4, nuty: mel('E5:2 D5 C5 | D5:2 G4:2 | C5 D5 E5 G5 | E5:4 | F5:2 E5 D5 | C5:2 A4:2 | B4 C5 D5 B4 | C5:4 | G5:2 E5 G5 | A5:2 G5:2 | F5 E5 D5 E5 | C5:4') },
    { typ: 'tri', vol: 0.7, nuty: mel('C3:4 | G2:4 | A2:4 | C3:4 | F2:4 | F2:4 | G2:4 | C3:4 | C3:4 | F2:4 | G2:4 | C3:4') }] },
  centrum: { bpm: 120, petla: true, ch: [
    { typ: 'sq', duty: 0.25, vol: 0.38, nuty: mel('C5 E5 G5 E5 | F5 A5 C6 A5 | G5:2 E5:2 | D5:4 | C5 E5 G5 E5 | F5 A5 G5 F5 | E5:2 D5:2 | C5:4') },
    { typ: 'tri', vol: 0.65, nuty: mel('C3:2 G2:2 | F3:2 C3:2 | C3:2 E3:2 | G2:4 | C3:2 G2:2 | F3:2 G3:2 | G2:2 G2:2 | C3:4') }] },
  duch: { bpm: 84, petla: true, ch: [   // nawiedzone legowisko (2.20): cicho, wolno i trochę strasznie
    { typ: 'sq', duty: 0.125, vol: 0.26, nuty: mel('E5:2 -:2 | D#5:2 -:2 | E5 G5 F#5 D#5 | E5:4 | C5:2 -:2 | B4:2 -:2 | C5 E5 D#5 B4 | E4:4') },
    { typ: 'tri', vol: 0.6, nuty: mel('E2:4 | B2:4 | C3:4 | B2:4 | A2:4 | G2:4 | F#2:4 | E2:4') }] },
  // z części 1 (znane chłopcom)
  walka: { bpm: 160, petla: true, ch: [
    { typ: 'sq', duty: 0.5, vol: 0.4, nuty: mel('E5 E5 D5 E5 | G5 E5 D5 B4 | C5 C5 B4 C5 | D5 C5 B4 A4 | E5 E5 D5 E5 | G5 A5 B5 G5 | F#5 E5 D#5 F#5 | E5:4') },
    { typ: 'tri', vol: 0.75, nuty: mel('E2 E3 E2 E3 | E2 E3 E2 E3 | A2 A3 A2 A3 | A2 A3 B2 B3 | E2 E3 E2 E3 | C3 C4 C3 C4 | B2 B3 B2 B3 | E2 E3 E2 E3') },
    { typ: 'szum', vol: 0.25, nuty: beben('KSKS', 8) }] },
  wygrana: { bpm: 140, petla: false, ch: [
    { typ: 'sq', duty: 0.25, vol: 0.45, nuty: mel('C5 E5 G5 C6:2 G5 C6:4 -:2') },
    { typ: 'tri', vol: 0.7, nuty: mel('C3:2 E3:2 G3:2 C3:6') }] },
  leczenie: { bpm: 140, petla: false, ch: [
    { typ: 'sq', duty: 0.25, vol: 0.45, nuty: mel('C5 E5 G5 E5 C6:4') },
    { typ: 'tri', vol: 0.7, nuty: mel('C3:4 G3:4') }] }
};
PIOSENKI.trener = Object.assign({}, PIOSENKI.walka, { bpm: 176 });

export const Dzwiek = {
  ac: null, glosnosc: null, wyciszony: false, teraz: null, chce: null, sek: null, zegar: null, fale: {}, szumBuf: null,
  odblokuj() {   // przeglądarki pozwalają grać dopiero po pierwszym kliknięciu / klawiszu
    if (this.ac) { if (this.ac.state === 'suspended') this.ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { this.ac = new AC(); } catch (e) { return; }
    this.glosnosc = this.ac.createGain(); this.glosnosc.gain.value = this.wyciszony ? 0 : 0.18; this.glosnosc.connect(this.ac.destination);
    for (const d of [0.125, 0.25, 0.5]) this.fale[d] = this.fala(d);
    const n = this.ac.sampleRate * 0.5; this.szumBuf = this.ac.createBuffer(1, n, this.ac.sampleRate);
    const ch = this.szumBuf.getChannelData(0); for (let i = 0; i < n; i++) ch[i] = Math.random() * 2 - 1;
    if (this.chce) { const w = this.chce; this.chce = null; this.teraz = null; this.graj(w); }
  },
  fala(d) { const n = 32, re = new Float32Array(n), im = new Float32Array(n); for (let i = 1; i < n; i++) re[i] = 2 / (i * Math.PI) * Math.sin(i * Math.PI * d); return this.ac.createPeriodicWave(re, im); },
  graj(nazwa) {
    if (this.teraz === nazwa) return;
    this.teraz = nazwa; this.stop();
    if (!this.ac) { this.chce = nazwa; return; }
    const p = PIOSENKI[nazwa]; if (!p) return;
    const t0 = this.ac.currentTime + 0.05;
    this.sek = { p, krok: 60 / p.bpm / 2, ch: p.ch.map(c => Object.assign({ i: 0, t: t0 }, c)) };
    this.zegar = setInterval(() => this.tik(), 25); this.tik();
  },
  // Szum deszczu: zapętlony szum przepuszczony przez filtr; ile = 0…1 (siła deszczu)
  deszcz(ile) {
    if (!this.ac || (!ile && !this.szmer)) return;
    if (!this.szmer) { const a = this.ac, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = this.szumBuf; s.loop = true; f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 0.4; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(this.glosnosc); s.start(); this.szmer = { g, ile: 0 }; }
    if (Math.abs(ile - this.szmer.ile) > 0.02 || (!ile && this.szmer.ile)) { this.szmer.ile = ile; this.szmer.g.gain.setTargetAtTime(ile * 0.3, this.ac.currentTime, 0.4); }
  },
  stop() { if (this.zegar) clearInterval(this.zegar); this.zegar = null; this.sek = null; },
  tik() {
    const q = this.sek; if (!q) return;
    const teraz = this.ac.currentTime; let zyje = false;
    for (const c of q.ch) {
      if (c.t < teraz - 0.2) c.t = teraz;
      while (c.i < c.nuty.length && c.t < teraz + 0.15) {
        const [f, dl] = c.nuty[c.i], d = dl * q.krok;
        if (f) this.nuta(c, f, c.t, d);
        c.t += d; c.i++;
        if (c.i >= c.nuty.length && q.p.petla) c.i = 0;
      }
      if (c.i < c.nuty.length) zyje = true;
    }
    if (!zyje) { this.stop(); }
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
