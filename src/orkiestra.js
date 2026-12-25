// =====================================================================
// ORKIESTRA – instrumenty muzyki. Nie ma tu ani jednego nagrania: każdy dźwięk liczy komputer.
//
// Są dwa sposoby:
//   1. „Szarpane i uderzane” (gitara, harfa, kalimba, dzwonki, bębny) – raz obliczona fala trafia do pamięci (bufora)
//      i potem jest tylko odtwarzana. To tanie, więc nie zabiera czasu grafice.
//   2. „Dmuchane i smyczkowe” (flet, róg, smyczki…) – oscylator (źródło fali) → filtr (ucina ostre wysokie tony)
//      → obwiednia (jak dźwięk narasta i cichnie). Długość nuty jest dowolna, więc gra na żywo.
// Całość przechodzi przez pogłos – echo pomieszczenia, dzięki któremu muzyka brzmi „w przestrzeni”.
// Działa i na zwykłym AudioContext, i na OfflineAudioContext (nagrywanie próbek w testach).
// =====================================================================
import { czestotliwosc } from './logika/aranz.js';

// Fale: ile każdej składowej harmonicznej (2×, 3×, 4×… wyższej od podstawowej). Mało składowych = miękko, dużo = ostro.
const FALE = {
  flet: [1, 0.32, 0.14, 0.05, 0.02], okaryna: [1, 0.05, 0.1, 0.01], zjawa: [1, 0.12, 0.03],
  stroik: [1, 0.55, 0.6, 0.35, 0.3, 0.2, 0.15, 0.1, 0.08, 0.05], bas: [1, 0.5, 0.28, 0.14, 0.07, 0.03]
};
// Dmuchane i smyczkowe: glos = głośność, wst/wyb = narastanie/wybrzmiewanie w sekundach, filtr w Hz,
// rozstroj = dwa oscylatory lekko „obok siebie” (w setnych półtonu) dają szeroki, żywy dźwięk
const GRANE = {
  flet: { fala: 'flet', glos: 0.34, wst: 0.035, wyb: 0.1, filtr: 4200, wibrato: 7, oddech: 0.05 },
  okaryna: { fala: 'okaryna', glos: 0.3, wst: 0.03, wyb: 0.12, filtr: 3500, wibrato: 5, oddech: 0.03 },
  zjawa: { fala: 'zjawa', glos: 0.3, wst: 0.14, wyb: 0.45, filtr: 3000, wibrato: 26 },
  akordeon: { fala: 'stroik', glos: 0.28, wst: 0.03, wyb: 0.07, filtr: 2600, rozstroj: 7 },
  rog: { fala: 'sawtooth', glos: 0.35, wst: 0.03, wyb: 0.09, filtr: 1700, blysk: 2.2, rozstroj: 4 },
  puls: { fala: 'puls', glos: 0.5, wst: 0.006, wyb: 0.04, filtr: 2400 },   // dźwięk Game Boya, tylko przytulony filtrem
  smyczki: { fala: 'sawtooth', glos: 0.11, wst: 0.16, wyb: 0.35, filtr: 1500, rozstroj: 9 },
  bas: { fala: 'bas', glos: 0.45, wst: 0.008, wyb: 0.08, filtr: 900, gasnie: 0.45 }
};
// Krótkie pociągnięcie smyczka: 12 kolejnych składowych, każda podwójna (lekko rozstrojona) – jak kilka skrzypiec naraz
const SMYCZEK = Array.from({ length: 12 }, (_, i) => i + 1).flatMap(n => [[n, 1 / n / (1 + n * n / 40), 0.12 / (1 + n / 8)], [n * 1.004, 0.8 / n / (1 + n * n / 40), 0.12 / (1 + n / 8)]]);
// Uderzane i krótkie: [ile razy wyższa składowa, głośność, po ilu sekundach cichnie]
const UDERZANE = {
  kalimba: { glos: 0.5, skl: [[1, 1, 0.55], [2, 0.12, 0.3], [5.4, 0.16, 0.07]] },
  marimba: { glos: 0.55, skl: [[1, 1, 0.3], [3.93, 0.3, 0.08], [9.2, 0.08, 0.03]] },
  dzwonki: { glos: 0.36, skl: [[1, 1, 0.8], [2, 0.1, 0.6], [4, 0.3, 0.3], [6.8, 0.06, 0.1]] },
  smyczek: { glos: 0.3, wst: 0.012, skl: SMYCZEK }
};
const SZARPANE = {   // jasno = które składowe jeszcze słychać w szarpnięciu, trwa = sekundy do prawie ciszy
  gitara: { glos: 0.5, jasno: 2.5, trwa: 2.2 },
  harfa: { glos: 0.45, jasno: 4, trwa: 3 }
};
const BEBNY = { K: 0.6, S: 0.42, m: 0.3, h: 0.28, H: 0.26, T: 0.5, C: 0.3 };
export const INSTRUMENTY = [...Object.keys(GRANE), ...Object.keys(UDERZANE), ...Object.keys(SZARPANE), ...Object.keys(BEBNY)];
// Gdzie kto siedzi: -1 lewo, 0 środek, 1 prawo
const MIEJSCA = { gitara: -0.3, harfa: 0.3, kalimba: 0.18, marimba: 0.22, dzwonki: 0.2, rog: -0.12, smyczek: 0.25, puls: 0.1, h: 0.35, H: -0.35, m: 0.1, C: -0.2 };
const SUCHE = ['K', 'S', 'bas'];   // bas i mocne bębny bez pogłosu, inaczej robi się dudnienie

function losowe(ziarno) { let s = ziarno >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2147483648 - 1; }; }
const wyrownaj = (d, szczyt = 1) => { let m = 0; for (const x of d) m = Math.max(m, Math.abs(x)); if (m) for (let i = 0; i < d.length; i++) d[i] *= szczyt / m; return d; };

// Struna (metoda Karplusa–Stronga): krótki szum krąży w pętli długości jednego drgania i w każdym obiegu trochę się wygładza –
// dokładnie tak gaśnie prawdziwa struna: najpierw znikają wysokie tony, na końcu zostaje ciepły, niski.
export function struna(sr, f, { jasno, trwa }) {
  const okres = sr / f - 0.5, N = Math.floor(okres), ulamek = okres - N, C = (1 - ulamek) / (1 + ulamek);   // C stroi strunę co do ułamka próbki
  const petla = new Float32Array(N), los = losowe(N * 7919), wy = new Float32Array(Math.floor(sr * trwa)), g = Math.pow(0.001, 1 / (f * trwa));
  for (let i = 0; i < N; i++) petla[i] = los();
  const a = 1 - Math.exp(-2 * Math.PI * jasno * f / sr);   // miękkie szarpnięcie: szum traci tony wyższe niż jasno × podstawowy
  for (let raz = 0, w = 0; raz < 2; raz++) for (let i = -N; i < N; i++) { w += a * (petla[(i + N) % N] - w); if (i >= 0) petla[i] = w; }
  const sr0 = petla.reduce((a, b) => a + b, 0) / N; for (let i = 0; i < N; i++) petla[i] -= sr0;
  let j = 0, pop = 0, apX = 0, apY = 0;
  for (let i = 0; i < wy.length; i++) {
    const x = petla[j], sred = g * 0.5 * (x + pop), y = C * (sred - apY) + apX; pop = x; apX = sred; apY = y;
    petla[j] = y; if (++j === N) j = 0;
    wy[i] = x * Math.min(1, i / (sr * 0.002)) * Math.min(1, (wy.length - i) / (sr * 0.05));
  }
  return wyrownaj(wy);
}
function uderzenie(sr, f, skl, wst = 0.002) {
  const trwa = Math.max(...skl.map(s => s[2])) * 4, wy = new Float32Array(Math.floor(sr * trwa));
  for (const [krot, glos, gasnie] of skl) {
    if (f * krot > sr * 0.45) continue;
    const c = 2 * Math.cos(2 * Math.PI * f * krot / sr), g = Math.exp(-1 / (sr * gasnie)); let a = 0, b = Math.sin(2 * Math.PI * f * krot / sr), sila = glos;
    for (let i = 0; i < wy.length; i++) { wy[i] += a * sila; const n = c * b - a; a = b; b = n; sila *= g; }   // sinus liczony „z poprzednich dwóch próbek” – dużo szybciej niż Math.sin
  }
  for (let i = 0, n = sr * wst; i < n; i++) wy[i] *= i / n;
  return wyrownaj(wy);
}
function beben(sr, z) {
  const los = losowe(z.charCodeAt(0) * 104729), dl = { K: 0.28, S: 0.2, m: 0.16, h: 0.09, H: 0.16, T: 0.5, C: 1.6 }[z], wy = new Float32Array(Math.floor(sr * dl));
  let faza = 0, lp = 0, hp = 0;
  const dolny = 1 - Math.exp(-2 * Math.PI * { K: 900, S: 6000, m: 4500, h: 9000, H: 11000, T: 700, C: 9000 }[z] / sr), gorny = 1 - Math.exp(-2 * Math.PI * { K: 20, S: 700, m: 1200, h: 3500, H: 5000, T: 20, C: 2500 }[z] / sr);
  for (let i = 0; i < wy.length; i++) {
    const t = i / sr; lp += dolny * (los() - lp); hp += gorny * (lp - hp); const szum = lp - hp; let x;
    if (z === 'K' || z === 'T') { const f = z === 'K' ? 50 + 95 * Math.exp(-t / 0.03) : 88 + 60 * Math.exp(-t / 0.06); faza += 2 * Math.PI * f / sr; x = Math.sin(faza) * Math.exp(-t / (z === 'K' ? 0.07 : 0.13)) + szum * 0.5 * Math.exp(-t / 0.012); }
    else if (z === 'S') { faza += 2 * Math.PI * 190 / sr; x = szum * Math.exp(-t / 0.05) + 0.35 * Math.sin(faza) * Math.exp(-t / 0.035); }
    else x = szum * Math.min(1, t / { m: 0.012, h: 0.012, H: 0.002, C: 0.003 }[z]) * Math.exp(-t / { m: 0.035, h: 0.018, H: 0.035, C: 0.35 }[z]);
    wy[i] = x * Math.min(1, (wy.length - i) / (sr * 0.01));
  }
  return wyrownaj(wy);
}

export class Orkiestra {
  constructor(ac, wyjscie) {
    this.ac = ac; this.wyjscie = wyjscie; this.bufory = new Map(); this.fale = {};
    for (const [n, skl] of Object.entries(FALE)) this.fale[n] = ac.createPeriodicWave(new Float32Array(skl.length + 1), new Float32Array([0, ...skl]));
    const pr = new Float32Array(24); for (let i = 1; i < 24; i++) pr[i] = 2 / (i * Math.PI) * Math.sin(i * Math.PI * 0.25); this.fale.puls = ac.createPeriodicWave(pr, new Float32Array(24));   // fala prostokątna 25%
    // pogłos: „odcisk” sali – gasnący, coraz ciemniejszy szum, inny dla lewego i prawego ucha
    const sr = ac.sampleRate, odcisk = ac.createBuffer(2, Math.floor(sr * 2), sr);
    for (let c = 0; c < 2; c++) { const d = odcisk.getChannelData(c), los = losowe(c * 77 + 5); let lp = 0; for (let i = Math.floor(sr * 0.012); i < d.length; i++) { const t = i / sr; lp += (0.08 + 0.4 * Math.exp(-t / 0.25)) * (los() - lp); d[i] = lp * Math.exp(-t / 0.42); } }
    this.poglos = ac.createConvolver(); this.poglos.buffer = odcisk; this.poglos.connect(wyjscie);
    this.oddech = this.bufor('oddech', () => { const d = new Float32Array(sr), los = losowe(3); for (let i = 0; i < d.length; i++) d[i] = los(); return d; });
  }
  bufor(klucz, licz) {
    let b = this.bufory.get(klucz);
    if (!b) { const d = licz(); b = this.ac.createBuffer(1, d.length, this.ac.sampleRate); b.copyToChannel(d, 0); this.bufory.set(klucz, b); }
    return b;
  }
  // SZYNA = osobny „kabel” jednej piosenki: przy zmianie muzyki stara szyna cichnie, a nowa już gra
  szyna(poglos) {
    const a = this.ac, s = { sucha: a.createGain(), mokra: a.createGain(), kanaly: {} };
    s.sucha.connect(this.wyjscie); s.mokra.gain.value = poglos; s.mokra.connect(this.poglos); return s;
  }
  ustawPoglos(s, ile) { s.mokra.gain.setTargetAtTime(ile, this.ac.currentTime, 0.4); }
  wycisz(s) {
    const t = this.ac.currentTime; for (const g of [s.sucha.gain, s.mokra.gain]) g.setTargetAtTime(0, t, 0.12);
    setTimeout(() => { s.sucha.disconnect(); s.mokra.disconnect(); }, 1500);
  }
  kanal(s, i) {
    if (s.kanaly[i]) return s.kanaly[i];
    const g = this.ac.createGain(); let wy = g;
    if (MIEJSCA[i] && this.ac.createStereoPanner) { wy = this.ac.createStereoPanner(); wy.pan.value = MIEJSCA[i]; g.connect(wy); }
    wy.connect(s.sucha); if (!SUCHE.includes(i)) wy.connect(s.mokra);
    return s.kanaly[i] = g;
  }
  // Zagraj: i = instrument albo znak bębna, n = numer nuty, t = kiedy (s), d = jak długo (s), v = głośność
  graj(s, i, n, t, d, v) {
    const cel = this.kanal(s, i), sr = this.ac.sampleRate;
    if (BEBNY[i]) return this.odtworz(cel, this.bufor(i, () => beben(sr, i)), t, v * BEBNY[i]);
    const f = czestotliwosc(n), szarp = SZARPANE[i], ud = UDERZANE[i];
    if (szarp) return this.odtworz(cel, this.bufor(i + n, () => struna(sr, f, szarp)), t, v * szarp.glos, d + 0.25);
    if (ud) return this.odtworz(cel, this.bufor(i + n, () => uderzenie(sr, f, ud.skl, ud.wst)), t, v * ud.glos);
    this.dmuchaj(cel, GRANE[i], f, t, d, v);
  }
  odtworz(cel, bufor, t, v, d) {
    const a = this.ac, z = a.createBufferSource(), g = a.createGain(); z.buffer = bufor; g.gain.setValueAtTime(v, t); z.connect(g); g.connect(cel); z.start(t);
    if (d && d < bufor.duration) { g.gain.setTargetAtTime(0, t + d, 0.08); z.stop(t + d + 0.5); }   // palec tłumi strunę
  }
  dmuchaj(cel, o, f, t, d, v) {
    const a = this.ac, g = a.createGain(), fl = a.createBiquadFilter(), szczyt = v * o.glos, koniec = t + Math.max(d * 0.94, o.wst + 0.02), stop = koniec + o.wyb * 3;
    fl.type = 'lowpass'; fl.Q.value = 0.5; fl.frequency.setValueAtTime(o.filtr * (o.blysk || 1), t); if (o.blysk) fl.frequency.setTargetAtTime(o.filtr, t + o.wst, 0.09);
    g.gain.value = 0;   // bez tego pierwsza próbka nuty potrafi zagrać pełną głośnością i słychać trzask
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(szczyt, t + o.wst);
    g.gain.setTargetAtTime(o.gasnie ? 0 : szczyt * 0.8, t + o.wst, o.gasnie || 0.15); g.gain.setTargetAtTime(0, koniec, o.wyb / 2);
    fl.connect(g); g.connect(cel);
    let wib = null;
    if (o.wibrato && d > 0.3) {   // lekkie falowanie wysokości, dopiero w dłuższych nutach – jak u żywego muzyka
      const l = a.createOscillator(); wib = a.createGain(); wib.gain.value = 0; l.frequency.value = 5.2; wib.gain.setValueAtTime(0, t); wib.gain.linearRampToValueAtTime(0, t + 0.12); wib.gain.linearRampToValueAtTime(o.wibrato, t + 0.45); l.connect(wib); l.start(t); l.stop(stop);
    }
    for (const roz of o.rozstroj ? [-o.rozstroj, o.rozstroj] : [0]) {
      const q = a.createOscillator(); if (this.fale[o.fala]) q.setPeriodicWave(this.fale[o.fala]); else q.type = o.fala;
      q.frequency.value = f; q.detune.value = roz; if (wib) wib.connect(q.detune); q.connect(fl); q.start(t); q.stop(stop);
    }
    if (o.oddech) {   // szmer powietrza na początku nuty
      const z = a.createBufferSource(), p = a.createBiquadFilter(), h = a.createGain(); z.buffer = this.oddech; z.loop = true; p.type = 'bandpass'; p.frequency.value = Math.min(6000, f * 3); p.Q.value = 1;
      h.gain.value = 0; h.gain.setValueAtTime(0, t); h.gain.linearRampToValueAtTime(o.oddech * v, t + 0.02); h.gain.setTargetAtTime(o.oddech * v * 0.25, t + 0.03, 0.06); h.gain.setTargetAtTime(0, koniec, 0.04);
      z.connect(p); p.connect(h); h.connect(cel); z.start(t, (t * 7.3) % 0.9); z.stop(stop);
    }
  }
}
