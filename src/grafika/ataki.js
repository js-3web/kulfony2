// =====================================================================
// ATAKI – osobna animacja KAŻDEGO zwykłego ruchu. Zasada: na ekranie ma być
// dosłownie to, co mówi nazwa, i ma to wyraźnie lecieć w przeciwnika:
//   DRAPNIĘCIE = doskok, machnięcie łapą i ślady pazurów na trafionym,
//   BĄBELKI = strumień baniek, które pękają na celu, FALA = ściana wody…
// Najmocniejsze ruchy każdego typu (RZEKA LAWY itd.) są w popisowe.js.
//
// Nowy ruch: dopisz funkcję o nazwie takiej jak id w RUCHY (dane/kulfony.js).
// Test w tests/logika.test.mjs pilnuje, żeby żaden ruch nie został bez animacji.
//
// Co dostaje funkcja – S („scenka”):
//   S.atak, S.cel  – modele Kulfonów (S.cel = null, gdy atak chybił: przeciwnik uskoczył),
//   S.A, S.C       – środki obu Kulfonów, S.D – kierunek ataku, S.L – odległość,
//   S.poz(u, v, y) – punkt u metrów od atakującego w stronę celu, v w bok, na wysokości y,
//   S.kier         – +1, gdy atak idzie w prawo ekranu, −1, gdy w lewo.
// t = sekundy od początku animacji. Klocki rysujemy od nowa w każdej klatce.
// =====================================================================
import { PI2, V, losuj, wybierz, gladko, odcinek, luk, garb, zSkali, kol, OGNISTE, WODNE, ZIEMNE, LODOWE, SKALNE, TECZA, GLAZ } from './pomoc3d.js';

// Litery 3×5 do okrzyków („HAU!”, „WRRR”): każda cyfra to jeden wiersz zapisany dwójkowo (4 = lewy klocek, 2 = środkowy, 1 = prawy)
const LITERY = { A: [2, 5, 7, 5, 5], B: [6, 5, 6, 5, 6], E: [7, 4, 6, 4, 7], H: [5, 5, 7, 5, 5], F: [7, 4, 6, 4, 4], I: [2, 2, 2, 2, 2], L: [4, 4, 4, 4, 7], K: [5, 5, 6, 5, 5], M: [5, 7, 7, 5, 5], P: [6, 5, 6, 4, 4], R: [6, 5, 6, 5, 5], U: [5, 5, 5, 5, 7], W: [5, 5, 7, 7, 5], '!': [2, 2, 2, 0, 2], '?': [6, 1, 2, 0, 2] };

export function zwykleAtaki(Z) {
  const { T, stale, swiecace, klocek, belka, grupa, macierz, gwiazda, podrzuc, graj, ile, raz, pole, kamera } = Z;
  const zbliz = () => kamera(0, -0.15, -0.9, 0.05);
  const pysk = S => S.poz(0.55 * S.skala, 0, S.A.y + 0.05);

  // ---------------- wspólne klocki do budowania ataków ----------------
  const przodem = S => { if (S.kier < 0) S.atak.scale.x = -S.atakSkala; };   // ptaki i gąsienice są narysowane bokiem (patrzą w prawo) – atakując w lewo, odwracają się; po ruchu skala wraca sama
  // Doskok do przeciwnika: t0→t1 biegnie, do t2 stoi przy nim, do t3 wraca na miejsce
  function doskok(S, t, t0, t1, t2, t3, { odstep = 1.05, skok = 0.45 } = {}) {
    const q = t < t2 ? gladko(odcinek(t, t0, t1)) : 1 - gladko(odcinek(t, t2, t3)), p = S.poz((S.L - odstep) * q, 0, S.a0.y);
    p.y += skok * (luk(odcinek(t, t0, t1)) + luk(odcinek(t, t2, t3))); S.atak.position.copy(p);
  }
  const kurzBiegu = (S, dt, ilosc = 60) => { for (let i = ile(ilosc, dt); i > 0; i--) T.dodaj(S.atak.position.clone().setY(0.12), V(-S.D.x + losuj(-0.6, 0.6), losuj(0.4, 1.2), -S.D.z + losuj(-0.6, 0.6)), wybierz(['#e0d8c8', '#c8b8a0', '#ffffff']), { r: losuj(0.07, 0.14), zycie: 0.45, g: -0.3 }); };
  // Punkt na łuku cięcia: w = 0 (góra, od strony atakującego) … 1 (dół, po drugiej stronie)
  const ciecie = (S, w, j, sk, odwrotnie) => { const x = (w - 0.5) * 1.75 * sk * S.kier * (odwrotnie ? -1 : 1); return V(S.C.x + x + j * 0.3 * sk * S.kier * (odwrotnie ? -1 : 1), S.C.y + (0.72 - w * 1.35 + 0.22 * Math.sin(w * Math.PI) + j * 0.2) * sk, S.C.z + 0.62 + 0.25 * (S.skalaCelu - 1)); };
  // Ślady pazurów: trzy zwężające się szramy, rysowane do miejsca q; f = 1…0 znikanie
  function slady(S, q, f, brzeg, srodek, { sk = 1, odwrotnie = false } = {}) {
    if (q <= 0 || f <= 0) return;
    const kat = -0.66 * S.kier * (odwrotnie ? -1 : 1);
    for (let j = -1; j <= 1; j++) for (let i = 0; i < 16; i++) {
      const w = i / 15; if (w > q) break; const p = ciecie(S, w, j, sk, odwrotnie), g = (0.05 + 0.13 * Math.sin(w * Math.PI)) * f * sk;
      klocek(swiecace, p.x, p.y, p.z, 0.17 * sk, g * 2, 0.06, brzeg, 0, 0, kat); klocek(swiecace, p.x, p.y, p.z + 0.06, 0.17 * sk, g, 0.06, srodek, 0, 0, kat);
    }
  }
  // Łapa z trzema pazurami jadąca po łuku cięcia (kolor futra atakującego)
  function lapa(S, q, futro, pazury, { sk = 1, odwrotnie = false } = {}) {
    if (q <= 0 || q >= 1) return; const k = S.kier * (odwrotnie ? -1 : 1);
    for (let j = -1; j <= 1; j++) { const p = ciecie(S, q, j, sk, odwrotnie); klocek(stale, p.x - 0.1 * k, p.y + 0.12, p.z + 0.14, 0.24 * sk, 0.24 * sk, 0.24 * sk, futro, 0, 0, -0.66 * k); klocek(swiecace, p.x + 0.09 * k, p.y - 0.06, p.z + 0.16, 0.3 * sk, 0.09 * sk, 0.1, pazury, 0, 0, -0.66 * k); }
    const p = ciecie(S, q, 0, sk, odwrotnie); klocek(stale, p.x - 0.36 * k * sk, p.y + 0.34 * sk, p.z + 0.12, 0.62 * sk, 0.6 * sk, 0.32 * sk, futro, 0, 0, -0.66 * k);
    klocek(stale, p.x - 0.78 * k * sk, p.y + 0.68 * sk, p.z + 0.05, 0.6 * sk, 0.42 * sk, 0.28 * sk, futro, 0, 0, -0.66 * k);
  }
  // Szczęki: górny i dolny łuk zębów wokół punktu p; o = 1 otwarte, 0 zaciśnięte
  function szczeki(p, o, sk, dziaslo, zab) {
    for (const g of [1, -1]) for (let i = 0; i < 7; i++) {
      const k = (i / 6 - 0.5) * 2, x = p.x + k * 0.72 * sk, y = p.y + g * (0.12 + o * 0.85) * sk, z = p.z + (0.62 - k * k * 0.32) * sk, dl = (i % 2 ? 0.24 : 0.4) * sk;
      klocek(stale, x, y + g * 0.26 * sk, z, 0.27 * sk, 0.22 * sk, 0.3 * sk, dziaslo); klocek(stale, x, y + g * (0.17 * sk - dl / 2), z, 0.17 * sk, dl, 0.16 * sk, zab); klocek(stale, x, y + g * (0.17 * sk - dl), z, 0.09 * sk, 0.12 * sk, 0.09 * sk, zab);
    }
  }
  // Komiksowa gwiazda uderzenia
  function uderzenie(p, q, sk = 1, k1 = '#ffd840', k2 = '#ffffff') {
    if (q <= 0 || q >= 1) return; const R = Math.sin(Math.sqrt(q) * Math.PI) * 1.05 * sk;
    for (let i = 0; i < 12; i++) { const a = i / 12 * PI2 + 0.2, d = R * (i % 2 ? 0.65 : 1.1), P = V(p.x, p.y, p.z + 0.6); belka(swiecace, P, V(P.x + Math.cos(a) * d, P.y + Math.sin(a) * d, P.z), 0.13 * sk * (1 - q) + 0.04, kol(i % 2 ? k1 : k2)); }
  }
  function napis(tekst, p, sk, kolor, obwodka = kol('#201828')) {
    const w = tekst.length * 4 - 1;
    [...tekst].forEach((zn, n) => (LITERY[zn] || []).forEach((wiersz, y) => { for (let x = 0; x < 3; x++) if (wiersz & (4 >> x)) { const X = p.x + (n * 4 + x - w / 2 + 0.5) * sk, Y = p.y + (2 - y) * sk; klocek(stale, X, Y, p.z - sk * 0.6, sk * 1.5, sk * 1.5, sk * 0.8, obwodka); klocek(swiecace, X, Y, p.z, sk, sk, sk, kolor); } }));
  }
  // Fale dźwięku: łuki lecące od pyska do przeciwnika, coraz szersze
  function faleDzwieku(S, t, czas, barwy, { ileFal = 4, szer = 1, gr = 0.12 } = {}) {
    const P = pysk(S);
    for (let n = 0; n < ileFal; n++) { const q = odcinek(t, n * 0.13, n * 0.13 + czas); if (q <= 0 || q >= 1) continue; const c = P.clone().lerp(S.C, q), R = (0.25 + q * 0.95) * szer, f = Math.min(1, (1 - q) * 4);
      for (let i = 0; i < 15; i++) { const a = (i / 14 - 0.5) * 2.5; klocek(swiecace, c.x + S.D.x * (Math.cos(a) - 1) * R + S.B.x * Math.sin(a) * R * 0.45, c.y + Math.sin(a) * R, c.z + S.D.z * (Math.cos(a) - 1) * R + S.B.z * Math.sin(a) * R * 0.45, gr * f, gr * 1.6 * f, gr * f, barwy[n % barwy.length], 0, 0, a * S.kier); } }
  }
  const drzyj = (S, t, od, sila = 0.06) => { if (S.cel && t > od) S.cel.position.x = S.cel0.x + Math.sin(t * 60) * sila; };
  const serce = (p, s, k) => { for (const [x, y, w, h] of [[-0.26, 0.2, 0.42, 0.4], [0.26, 0.2, 0.42, 0.4], [0, 0, 0.94, 0.3], [0, -0.22, 0.62, 0.24], [0, -0.42, 0.28, 0.22]]) klocek(swiecace, p.x + x * s, p.y + y * s, p.z, w * s, h * s, 0.18 * s, k); };
  const banka = (p, r, t) => {   // bańka z klocków: przezroczysta kulka z jasną obwódką i białym odblaskiem
    klocek(swiecace, p.x, p.y, p.z, r * 1.5, r * 1.5, r * 1.5, kol('#58b4f8')); klocek(swiecace, p.x, p.y, p.z, r * 1.9, r * 1.05, r * 1.05, kol('#8cd0ff')); klocek(swiecace, p.x, p.y, p.z, r * 1.05, r * 1.9, r * 1.05, kol('#8cd0ff'));
    klocek(swiecace, p.x - r * 0.4, p.y + r * 0.45, p.z + r * 0.85, r * 0.5, r * 0.5, r * 0.16, kol('#ffffff')); klocek(swiecace, p.x + r * 0.35, p.y - r * 0.4, p.z + r * 0.85, r * 0.22, r * 0.22, r * 0.16, kol('#d8f0ff'));
  };
  const plomyk = (p, s, t, f) => { const m = 0.8 + 0.3 * Math.sin(t * 22 + f); klocek(swiecace, p.x, p.y + s * 0.3, p.z, s, s, s, OGNISTE[2], 0, f, 0); klocek(swiecace, p.x, p.y + s * 0.85 * m, p.z, s * 0.66, s * 0.9 * m, s * 0.66, OGNISTE[4], 0, f + t * 3, 0); klocek(swiecace, p.x, p.y + s * 1.45 * m, p.z, s * 0.32, s * 0.7 * m, s * 0.32, OGNISTE[6], 0, f, 0); };
  // punkty na powierzchni trafionego Kulfona (błoto, lód, płomyki, które się go trzymają)
  const naCelu = (S, n) => Array.from({ length: n }, (_, i) => { const m = 0.55 * S.skalaCelu; return V(S.C.x + losuj(-m, m), S.C.y + losuj(-m, m), S.C.z + 0.42 * S.skalaCelu + losuj(0, 0.12)); });

  return {
    // ================= pazury, zęby, uderzenia =================
    async drapniecie(S) {   // doskok → łapa → trzy szramy zostają na przeciwniku
      const r = raz(), futro = kol(S.paleta[0]); zbliz();
      await graj(1.15, (t, dt) => {
        doskok(S, t, 0, 0.26, 0.62, 1.0); if (t < 0.26) kurzBiegu(S, dt);
        const q = gladko(odcinek(t, 0.28, 0.5)); lapa(S, odcinek(t, 0.26, 0.52), futro, kol('#ffffff'));
        slady(S, q, S.cel ? 1 - gladko(odcinek(t, 0.9, 1.15)) : 1 - gladko(odcinek(t, 0.45, 0.6)), kol('#a01020'), kol('#fff0e8'));
        r('cios', t > 0.42, () => { T.wstrzas(0.35); T.wybuch(S.C, ['#ffffff', '#ffd0c0'], 14, { sila: 3, g: 3, r: 0.07, zycie: 0.4 }); });
        podrzuc(S, odcinek(t, 0.42, 0.72), 0.12, 0, 0.3);
      });
    },
    async pazur(S) {   // OGNISTY PAZUR: dwa płonące cięcia na krzyż
      const r = raz(), futro = kol(S.paleta[0]); zbliz();
      await graj(1.35, (t, dt) => {
        S.nastroj(0.35 * luk(odcinek(t, 0, 1.35))); doskok(S, t, 0, 0.26, 0.85, 1.25);
        const f = S.cel ? 1 - gladko(odcinek(t, 1.05, 1.35)) : 1 - gladko(odcinek(t, 0.6, 0.8)), o = [[0.28, 0.5, false], [0.52, 0.74, true]];
        for (const [a, b, odwrotnie] of o) {
          const q = odcinek(t, a, b); lapa(S, q, futro, kol('#ffd440'), { sk: 1.1, odwrotnie }); slady(S, gladko(q), f, OGNISTE[1], OGNISTE[5], { sk: 1.1, odwrotnie });
          if (q > 0 && f > 0) for (let i = ile(90, dt); i > 0; i--) T.dodaj(ciecie(S, losuj(0, q), losuj(-1, 1), 1.1, odwrotnie), V(losuj(-0.3, 0.3), losuj(0.8, 2), 0.2), wybierz(['#ff5a1a', '#ffb020', '#fff060']), { g: -1.5, r: losuj(0.06, 0.15), zycie: 0.45 });
        }
        r('a', t > 0.42, () => T.wstrzas(0.4)); r('b', t > 0.66, () => { T.wstrzas(0.6); T.wybuch(S.C, ['#ff5a1a', '#ffb020', '#fff060'], 30, { sila: 3.5, g: -1, r: 0.12, zycie: 0.6 }); });
        podrzuc(S, odcinek(t, 0.45, 0.95), 0.2, 0, 0.35);
      });
    },
    async smoczy(S) {   // SMOCZY PAZUR: olbrzymia fioletowa łapa smoka spada z góry
      const r = raz(); kamera(0, 0.4, 0.6, 0.35);
      await graj(1.4, (t, dt) => {
        S.nastroj(0.6 * luk(odcinek(t, 0, 1.4))); S.atak.position.y = S.a0.y + 0.5 * luk(odcinek(t, 0, 0.45));
        const q = odcinek(t, 0.42, 0.72), sk = 1.75, f = S.cel ? 1 - gladko(odcinek(t, 1.1, 1.4)) : 1 - gladko(odcinek(t, 0.75, 0.95));
        if (t < 0.42) { const w = gladko(odcinek(t, 0.05, 0.35)); lapa(S, 0.02, kol('#6a34c8'), kol('#ffe0a0'), { sk: sk * w }); for (let i = ile(80, dt); i > 0; i--) T.dodaj(ciecie(S, 0, losuj(-1, 1), sk, false), V(losuj(-1, 1), losuj(0, 1), 0), wybierz(['#8040e0', '#ff7020']), { r: 0.1, zycie: 0.4 }); }
        else lapa(S, Math.max(0.02, q), kol('#6a34c8'), kol('#ffe0a0'), { sk });
        slady(S, gladko(q), f, kol('#7030e0'), kol('#ffb040'), { sk });
        r('cios', t > 0.6, () => { T.wstrzas(0.9); T.blysk(0.25); T.wybuch(S.C, ['#8040e0', '#ff7020', '#ffd040'], 45, { sila: 4.5, g: 2, r: 0.14, zycie: 0.7 }); T.pierscien(S.C.clone().setY(0.15), ['#8040e0', '#ffd040'], 30, 4, 0.1); });
        podrzuc(S, odcinek(t, 0.6, 1.0), 0.3, 0, 0.5);
      });
    },
    async ugryzienie(S) {   // MOCNE UGRYZIENIE: wielkie szczęki otwierają się i KŁAP
      const r = raz(); zbliz();
      await graj(1.2, (t, dt) => {
        doskok(S, t, 0, 0.3, 0.75, 1.1); if (t < 0.3) kurzBiegu(S, dt);
        const p = gladko(odcinek(t, 0.1, 0.32)) * (1 - gladko(odcinek(t, 0.85, 1.1))), o = t < 0.45 ? 1 : 1 - Math.pow(odcinek(t, 0.45, 0.56), 2);
        if (p > 0) szczeki(S.C, o, 1.05 * p * Math.max(1, S.skalaCelu * 0.95), kol('#c83048'), kol('#ffffff'));
        r('klap', t > 0.55, () => { T.wstrzas(0.7); T.wybuch(S.C, ['#ffffff', '#ffe060', '#ff8080'], 26, { sila: 3.5, g: 3, r: 0.09, zycie: 0.5 }); });
        if (S.cel) { const s = 1 - 0.25 * luk(odcinek(t, 0.53, 0.85)); S.cel.scale.y = S.celSkala * s; } drzyj(S, t < 0.85 ? t : 0, 0.55, 0.05); if (S.cel && t >= 0.85) S.cel.position.x = S.cel0.x;
      });
    },
    async kasanie(S) {   // KĄSANIE KOSTEK: małe szczęki kłapią przy samych nogach
      const r = raz(); kamera(0, -0.5, -1.2, -0.1);
      await graj(1.25, (t, dt) => {
        doskok(S, t, 0, 0.25, 0.9, 1.2, { skok: 0.15 }); if (t < 0.25) kurzBiegu(S, dt);
        for (let n = 0; n < 3; n++) { const a = 0.28 + n * 0.2, q = odcinek(t, a, a + 0.22); if (q <= 0 || q >= 1) continue; const p = V(S.C.x + (n - 1) * 0.42 * S.kier, 0.3, S.C.z + 0.25); szczeki(p, q < 0.55 ? 1 - Math.pow(q / 0.55, 2) : 0, 0.55, kol('#603090'), kol('#ffffff'));
          r('k' + n, q > 0.5, () => { T.wstrzas(0.25); T.wybuch(p, ['#c080ff', '#ffffff', '#ff6070'], 10, { sila: 2.4, g: 3, r: 0.07, zycie: 0.35 }); }); }
        if (S.cel) { S.cel.position.y = S.cel0.y + 0.28 * Math.abs(Math.sin(odcinek(t, 0.38, 0.98) * Math.PI * 3)); }   // podskakuje z nogi na nogę
      });
    },
    async szarza(S) {   // SZARŻA: rozbieg i zderzenie
      const r = raz(); zbliz();
      await graj(1.0, (t, dt) => {
        if (t < 0.2) S.atak.position.copy(S.poz(-0.5 * gladko(t / 0.2), 0, S.a0.y)); else if (t < 0.42) S.atak.position.lerpVectors(S.poz(-0.5, 0, S.a0.y), S.poz(S.L - 0.95, 0, S.a0.y), Math.pow(odcinek(t, 0.2, 0.42), 1.6)); else doskok(S, t, 0, 0.01, 0.5, 0.92, { odstep: 0.95 });
        if (t < 0.45) kurzBiegu(S, dt, 130);
        if (t > 0.22 && t < 0.46) for (let i = 0; i < 6; i++) { const p = S.atak.position.clone().add(V(S.B.x * (i - 2.5) * 0.24, 0.25 + (i * 0.37) % 1.1, S.B.z * (i - 2.5) * 0.24)); belka(swiecace, p.clone().addScaledVector(S.D, -0.5), p.clone().addScaledVector(S.D, -1.5 - (i % 3) * 0.3), 0.05, kol('#ffffff')); }
        r('bum', t > 0.42, () => { T.wstrzas(0.6); T.wybuch(S.C, ['#ffffff', '#f8f0c0'], 20, { sila: 3.5, g: 2, r: 0.09, zycie: 0.4 }); });
        uderzenie(S.C, odcinek(t, 0.42, 0.72)); podrzuc(S, odcinek(t, 0.42, 0.85), 0.35, 0, 0.7);
      });
    },
    async trykanie(S) {   // TRYKANIE: grzebie nogą, pochyla głowę i tryka czołem – BUM!
      const r = raz(); zbliz();
      await graj(1.45, (t, dt) => {
        const g = odcinek(t, 0, 0.45), a = S.atak; a.rotation.z = -0.35 * S.kier * gladko(odcinek(t, 0.1, 0.4)) * (1 - gladko(odcinek(t, 0.8, 1.0)));
        if (g < 1) { a.position.copy(S.poz(-0.75 * gladko(g), 0, S.a0.y)); a.position.y += 0.1 * Math.abs(Math.sin(t * 28)); for (let i = ile(70, dt); i > 0; i--) T.dodaj(a.position.clone().setY(0.12), V(-S.D.x * 3 + losuj(-0.6, 0.6), losuj(0.6, 1.6), -S.D.z * 3), wybierz(['#c8b8a0', '#a08868']), { r: 0.13, zycie: 0.45 }); }
        else if (t < 0.66) { a.position.lerpVectors(S.poz(-0.75, 0, S.a0.y), S.poz(S.L - 0.85, 0, S.a0.y), Math.pow(odcinek(t, 0.45, 0.66), 1.8)); kurzBiegu(S, dt, 200); for (let i = 0; i < 9; i++) { const p = a.position.clone().add(V(S.B.x * (i - 4) * 0.2, 0.2 + (i * 0.43) % 1.3, S.B.z * (i - 4) * 0.2)); belka(swiecace, p.clone().addScaledVector(S.D, -0.5), p.clone().addScaledVector(S.D, -2 - (i % 3) * 0.4), 0.07, kol(i % 2 ? '#ffffff' : '#ffe880')); } }
        else doskok(S, t, 0, 0.01, 0.8, 1.3, { odstep: 0.85 });
        r('bum', t > 0.65, () => { T.wstrzas(1.1); T.blysk(0.25); T.wybuch(S.C, ['#ffffff', '#ffe060', '#c8b8a0'], 45, { sila: 5, g: 3, r: 0.12, zycie: 0.6 }); T.pierscien(S.C.clone().setY(0.15), ['#ffffff', '#ffe880'], 34, 4.5, 0.1); });
        uderzenie(S.C, odcinek(t, 0.65, 1.05), 1.5); const q = odcinek(t, 0.68, 1.3); if (q > 0 && q < 1) napis('BUM!', V(S.C.x * 0.85, S.C.y + 1.3 + q * 0.4, S.C.z + 0.7), 0.13 * Math.min(1, q * 6) * Math.min(1, (1 - q) * 6), kol('#ffd840'), kol('#a02010'));
        podrzuc(S, odcinek(t, 0.65, 1.3), 0.7, 0, 1.1);
      });
    },
    async tupniecie(S) {   // TUPNIĘCIE: wielki skok i lądowanie prosto na przeciwniku
      const r = raz(); kamera(0, 0.4, 0.4, 0.4);
      await graj(1.35, (t, dt) => {
        const q = odcinek(t, 0.05, 0.55), a = S.atak, wys = 1.15 * S.skalaCelu;
        if (t < 0.7) { a.position.copy(S.poz(S.L * gladko(q), 0, S.a0.y)); a.position.y += 3 * Math.sin(Math.pow(q, 0.8) * Math.PI) * (1 - q * 0.2) + (S.cel ? wys * gladko(q) * (1 - 0.4 * luk(odcinek(t, 0.55, 0.7))) : 0); }
        else { const w = odcinek(t, 0.7, 1.25); a.position.lerpVectors(S.poz(S.L, 0, S.a0.y + (S.cel ? wys : 0)), S.a0, gladko(w)); a.position.y += 1.2 * luk(w); }
        r('tup', t > 0.55, () => { T.wstrzas(1.1); T.wybuch(S.C.clone().setY(0.2), ['#e0d0b0', '#b89868', '#ffffff'], 50, { sila: 4, g: 3, r: 0.16, zycie: 0.7 }); T.pierscien(S.C.clone().setY(0.12), ['#d8c8a8', '#ffffff'], 44, 5, 0.14); });
        for (let j = 0; j < 2; j++) { const w = odcinek(t, 0.56 + j * 0.12, 1.0 + j * 0.12); if (w > 0 && w < 1) for (let i = 0; i < 26; i++) { const k = i / 26 * PI2, R = 0.6 + w * 2.2, b = 0.22 * (1 - w); klocek(stale, S.C.x + Math.cos(k) * R, b, S.C.z + Math.sin(k) * R * 0.8, b, b * 2.4, b, ZIEMNE[2 + i % 2], 0, -k, 0); } }
        if (S.cel) S.cel.scale.y = S.celSkala * (1 - 0.5 * luk(odcinek(t, 0.53, 0.95)));   // spłaszczony jak w kreskówce
      });
    },
    async wariat(S) {   // MAŁY, ALE WARIAT: odbija się od przeciwnika z każdej strony jak piłeczka
      const r = raz(), n = 6, P = Array.from({ length: n + 1 }, (_, i) => { const a = i * 2.4 + 0.6; return V(S.C.x + Math.cos(a) * 1.35, S.a0.y + (i % 2) * 0.9, S.C.z + Math.sin(a) * 1.0 + 0.25); }); zbliz();
      await graj(1.5, (t, dt) => {
        const a = S.atak, od = 0.2, kr = 0.15;
        if (t < od) a.position.lerpVectors(S.a0, P[0], gladko(t / od)); else if (t < od + n * kr) { const i = Math.floor((t - od) / kr), q = (t - od - i * kr) / kr; const c = S.C.clone().setY(S.a0.y + 0.2); if (q < 0.5) a.position.lerpVectors(P[i], c, q); else a.position.lerpVectors(c.clone().lerp(P[i], 0.5), P[i + 1], (q - 0.5) * 2); r('h' + i, q > 0.45, () => { T.wstrzas(0.35); T.wybuch(S.C, ['#ffffff', '#ffe060', '#c080ff'], 12, { sila: 3.5, g: 2, r: 0.08, zycie: 0.35 }); }); uderzenie(S.C.clone().add(V((i % 3 - 1) * 0.4, (i % 2) * 0.5 - 0.1, 0)), odcinek(q, 0.4, 1), 0.7, '#c080ff'); }
        else { const w = odcinek(t, od + n * kr, 1.45); a.position.lerpVectors(P[n], S.a0, gladko(w)); a.position.y += 0.9 * luk(w); }
        a.rotation.y = S.aKat + (t < 1.1 ? t * 22 : 0); for (let i = ile(80, dt); i > 0; i--) T.dodaj(a.position.clone().setY(a.position.y + 0.5), V(0, 0, 0), wybierz(['#8040a0', '#c080ff', '#402060']), { r: 0.12, zycie: 0.3 });
        drzyj(S, t < 1.15 ? t : 0, 0.25, 0.08); if (S.cel && t >= 1.15) S.cel.position.x = S.cel0.x;
      });
    },

    // ================= ptaki i robaki =================
    async dziob(S) {   // DZIOBNIĘCIE: trzy szybkie stuknięcia dziobem
      const r = raz(); zbliz(); przodem(S);
      await graj(1.2, t => {
        doskok(S, t, 0, 0.26, 0.86, 1.15, { odstep: 1.25 });
        for (let n = 0; n < 3; n++) { const a = 0.28 + n * 0.19, q = odcinek(t, a, a + 0.18); if (q <= 0 || q >= 1) continue; const w = luk(q), kon = S.C.clone().add(V(-S.kier * (0.95 - 0.75 * w), 0.35 - n * 0.22, 0.45)), M = [[0, 0, 0, 0.5, 0.46, 0.4, 0], [0.32, -0.02, 0, 0.3, 0.32, 0.28, 1], [0.54, -0.05, 0, 0.22, 0.18, 0.18, 1], [0.7, -0.08, 0, 0.14, 0.09, 0.1, 2]];
          S.atak.position.addScaledVector(S.D, 0.3 * w); S.atak.rotation.z = -0.35 * S.kier * w;
          for (const [x, y, z, sx, sy, sz, k] of M) klocek(stale, kon.x + x * S.kier, kon.y + y, kon.z + z, sx, sy, sz, kol(['#ff9020', '#ffb030', '#fff0b0'][k]));
          r('d' + n, q > 0.45, () => { T.wstrzas(0.25); T.wybuch(kon.clone().add(V(S.kier * 0.7, 0, 0)), ['#ffffff', '#ffe060'], 9, { sila: 2.6, g: 1, r: 0.07, zycie: 0.35 }); }); uderzenie(kon.clone().add(V(S.kier * 0.7, 0, -0.1)), odcinek(q, 0.4, 1), 0.5); }
        if (S.cel) S.cel.position.x = S.cel0.x + S.kier * 0.14 * Math.abs(Math.sin(odcinek(t, 0.34, 0.86) * Math.PI * 3));
      });
    },
    async skrzydlo(S) {   // CIOS SKRZYDŁEM: wielkie skrzydło zamiata przeciwnika
      const r = raz(), k1 = kol(S.paleta[0]), k2 = kol(S.paleta[1]); zbliz(); przodem(S);
      await graj(1.2, (t, dt) => {
        doskok(S, t, 0, 0.28, 0.72, 1.12, { odstep: 1.7, skok: 0.8 });
        const q = gladko(odcinek(t, 0.24, 0.6)), f = gladko(odcinek(t, 0.12, 0.28)) * (1 - gladko(odcinek(t, 0.62, 0.8)));
        if (f > 0) { const o = S.C.clone().add(V(-S.kier * 1.15, 0.1, 0.35)), kat0 = 1.9 - q * 2.6;   // skrzydło obraca się wokół barku, 8 piór w wachlarzu
          for (let i = 0; i < 8; i++) { const a = kat0 - i * 0.13, dl = (1.5 + 0.55 * Math.sin((i + 1) / 9 * Math.PI)) * f, c = Math.cos(a) * S.kier, s = Math.sin(a); klocek(stale, o.x + c * dl * 0.5, o.y + s * dl * 0.5, o.z + i * 0.05, dl, 0.24, 0.1, i % 2 ? k1 : k2, 0, 0, a * S.kier); klocek(stale, o.x + c * dl, o.y + s * dl, o.z + i * 0.05, 0.24, 0.2, 0.09, kol('#ffffff'), 0, 0, a * S.kier); }
          for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) { const a = kat0 + 0.12 + i * 0.09, R = 1.5 + j * 0.24; if (q > 0.05 && q < 0.98) klocek(swiecace, o.x + Math.cos(a) * R * S.kier, o.y + Math.sin(a) * R, o.z + 0.3, 0.16, 0.05, 0.05, kol('#e0f0ff'), 0, 0, (a + 1.57) * S.kier); } }
        r('cios', t > 0.44, () => { T.wstrzas(0.6); T.wybuch(S.C, [S.paleta[0], S.paleta[1], '#ffffff'], 24, { sila: 3, g: 0.8, r: 0.11, zycie: 0.9 }); });
        uderzenie(S.C, odcinek(t, 0.44, 0.75), 0.9, '#a0d0ff'); podrzuc(S, odcinek(t, 0.44, 0.95), 0.45, 0, 0.8);
      });
    },
    async ukaszenie(S) {   // UKĄSZENIE: żądło wbija się dwa razy i zostaje czerwony bąbel
      const r = raz(); zbliz(); przodem(S);
      await graj(1.3, t => {
        doskok(S, t, 0, 0.28, 0.75, 1.1, { odstep: 1.45, skok: 0.9 }); S.atak.position.y += 0.35 * odcinek(t, 0.1, 0.28) * (1 - odcinek(t, 0.75, 1.1)) + 0.05 * Math.sin(t * 50);
        const cel = S.C.clone().add(V(-S.kier * 0.2, 0.15, 0.5));
        for (let n = 0; n < 2; n++) { const q = odcinek(t, 0.3 + n * 0.22, 0.52 + n * 0.22); if (q <= 0 || q >= 1) continue; const w = luk(q), x = cel.x - S.kier * (0.95 - 0.85 * w); [[0, 0.3, '#303020'], [0.24, 0.22, '#e8d040'], [0.46, 0.15, '#303020'], [0.66, 0.09, '#fff8d0'], [0.82, 0.05, '#ffffff']].forEach(([u, g, k]) => klocek(stale, x + (u - 0.82) * S.kier, cel.y + (0.82 - u) * 0.45, cel.z, 0.28, g, g, kol(k), 0, 0, -0.42 * S.kier));
          r('z' + n, q > 0.45, () => { T.wstrzas(0.25); T.wybuch(cel, ['#e0f040', '#a0c020', '#ffffff'], 12, { sila: 2.4, g: 1, r: 0.07, zycie: 0.4 }); }); }
        const b = gladko(odcinek(t, 0.42, 0.75)) * (1 - gladko(odcinek(t, 1.12, 1.3))); if (b > 0 && S.cel) { const s = 0.34 * b * (1 + 0.15 * Math.sin(t * 16)); klocek(swiecace, cel.x, cel.y, cel.z, s, s, s * 0.6, kol('#ff3040')); klocek(swiecace, cel.x, cel.y, cel.z + 0.12, s * 0.45, s * 0.45, s * 0.4, kol('#ffc0c0')); }
        drzyj(S, t < 1.1 ? t : 0, 0.42, 0.04); if (S.cel && t >= 1.1) S.cel.position.x = S.cel0.x;
      });
    },
    async pylek(S) {   // ŁASKOCZĄCY PYŁEK: złota chmurka płynie do przeciwnika, a ten aż się wierci
      const py = Array.from({ length: 95 }, () => ({ o: losuj(0, 0.35), v: losuj(-0.8, 0.8), y: losuj(-0.6, 0.9), u: losuj(-0.7, 0.7), f: losuj(0, 6), s: losuj(0.07, 0.17), k: kol(wybierz(['#ffe060', '#fff4b0', '#ffc030', '#ffb0d8'])) })); zbliz();
      await graj(1.6, t => {
        S.atak.position.y = S.a0.y + 0.35 * luk(odcinek(t, 0, 0.6)) + 0.04 * Math.sin(t * 40) * (1 - odcinek(t, 0.5, 0.7)); const P = pysk(S), z = 1 - gladko(odcinek(t, 1.3, 1.6));
        for (const p of py) { const q = gladko(odcinek(t, p.o, p.o + 0.75)); if (q <= 0) continue; const sz = 0.25 + q * 0.75, op = 0.55 * odcinek(t, p.o + 0.75, 1.6); klocek(swiecace, P.x + (S.C.x - P.x) * q + S.D.x * p.u * sz + 0.12 * Math.sin(t * 5 + p.f), Math.max(0.08, P.y + (S.C.y + 0.25 - P.y) * q + p.y * sz + 0.35 * luk(q) + 0.1 * Math.sin(t * 7 + p.f) - op), P.z + (S.C.z - P.z) * q + p.v * sz + 0.35 * q, p.s * z, p.s * z, p.s * z, p.k, t * 3 + p.f, p.f, 0); }
        if (S.cel && t > 0.75) { S.cel.rotation.z = 0.16 * Math.sin(t * 32) * (1 - odcinek(t, 1.35, 1.6)); S.cel.position.y = S.cel0.y + 0.12 * Math.abs(Math.sin(t * 18)) * (1 - odcinek(t, 1.35, 1.6)); }
      });
    },

    // ================= woda =================
    async babelki(S) {   // BĄBELKI: Kulfon wydmuchuje strumień baniek, które pękają na przeciwniku
      const r = raz(), b = Array.from({ length: 28 }, (_, i) => ({ o: i * 0.033, r: losuj(0.13, 0.31), v: losuj(-0.55, 0.55), y: losuj(-0.45, 0.65), f: losuj(0, 6), l: losuj(0.55, 0.75) })); zbliz();
      await graj(1.75, (t, dt) => {
        const P = pysk(S), dm = odcinek(t, 0, 0.12) * (1 - odcinek(t, 0.9, 1.05)); S.atak.scale.x = S.atakSkala * (1 + 0.09 * dm * (1 + Math.sin(t * 28) * 0.6));   // nadyma się i dmucha
        b.forEach((x, i) => { const q = odcinek(t, x.o, x.o + x.l); if (q <= 0) return; const p = P.clone().lerp(S.C, q * 0.94); p.addScaledVector(S.B, x.v * luk(q * 0.85) * 1.1); p.y += x.y * luk(q * 0.8) + 0.1 * Math.sin(t * 9 + x.f); p.z += 0.35 * q;
          if (q < 1) banka(p, x.r * Math.min(1, 0.3 + q * 2.4) * (1 + 0.07 * Math.sin(t * 14 + x.f)), t);
          else r('p' + i, true, () => { T.wybuch(p, ['#ffffff', '#b4e2ff', '#58b4f8'], 7, { sila: 2.4, g: 5, r: 0.07, zycie: 0.4 }); if (i % 5 === 0) T.wstrzas(0.15); }); });
        drzyj(S, t < 1.6 ? t : 0, 0.7, 0.035); if (S.cel && t >= 1.6) S.cel.position.x = S.cel0.x;
      });
    },
    async strzal(S) {   // WODNY STRZAŁ: mocny strumień jak ze strażackiego węża
      const r = raz(); zbliz();
      await graj(1.3, (t, dt) => {
        const P = pysk(S), q = odcinek(t, 0.18, 0.36), z = odcinek(t, 0.92, 1.12); S.atak.position.copy(S.poz(-0.25 * luk(odcinek(t, 0, 0.95)), 0, S.a0.y));
        if (q > 0 && z < 1) { const n = 34; for (let i = 0; i < n; i++) { const w = i / (n - 1); if (w > q || w < z) continue; const p = P.clone().lerp(S.C, w), g = (0.24 + 0.16 * w) * (1 + 0.28 * Math.sin(w * 22 - t * 46)); p.y += 0.22 * luk(w); klocek(swiecace, p.x, p.y, p.z, 0.26, g * 1.5, g * 1.5, WODNE[2 + (i + Math.floor(t * 30)) % 3], 0, -S.kat + 1.57, 0); klocek(swiecace, p.x, p.y + g * 0.3, p.z + g * 0.7, 0.24, g * 0.5, 0.06, kol('#ffffff'), 0, 0, 0); } }
        if (q >= 1 && z < 1) { for (let i = ile(240, dt); i > 0; i--) T.dodaj(S.C.clone().add(V(0, losuj(-0.2, 0.3), 0.3)), V(-S.D.x * losuj(0, 2.5) + losuj(-2, 2), losuj(0.5, 4), losuj(-1, 2.4)), wybierz(['#ffffff', '#b4e2ff', '#58b4f8', '#2c80e4']), { g: 9, r: losuj(0.07, 0.15), zycie: 0.6 }); r('s', true, () => T.wstrzas(0.6)); }
        if (S.cel) { const w = gladko(odcinek(t, 0.36, 0.5)) * (1 - gladko(odcinek(t, 0.98, 1.25))); S.cel.position.set(S.cel0.x + S.D.x * 0.55 * w, S.cel0.y, S.cel0.z + S.D.z * 0.55 * w); }
      });
    },
    async fala(S) {   // FALA: wysoka fala z pianą i zawiniętym grzbietem sunie w przeciwnika
      const r = raz(); kamera(0, 0.35, 0.4, 0.15);
      const woda = (front, wal, f, t) => Z.fala(S, front, wal, f, t, 1.9);
      await graj(1.45, (t, dt) => {
        S.nastroj(0.4 * luk(odcinek(t, 0, 1.45))); S.atak.position.y = S.a0.y + 0.45 * luk(odcinek(t, 0, 0.35));
        const front = 0.4 + Math.pow(odcinek(t, 0.1, 1.45), 1.25) * (S.L + 2.4), wal = 1.95 * gladko(odcinek(t, 0.1, 0.5)) * (1 - 0.75 * odcinek(t, 1.1, 1.45)); woda(front, wal, 1, t);
        for (let i = ile(170, dt); i > 0; i--) T.dodaj(S.poz(front + 0.3, losuj(-1.9, 1.9), wal * losuj(0.75, 1.05)), V(S.D.x * losuj(1, 3), losuj(0.5, 2), S.D.z * losuj(1, 3)), wybierz(['#ffffff', '#c8ecff', '#80c8ff']), { g: 8, r: losuj(0.06, 0.13), zycie: 0.55 });
        r('chlust', front > S.L - 0.5, () => { S.t0 = t; T.wstrzas(0.7); T.wybuch(S.C, ['#ffffff', '#80c8ff', '#3a90f0'], 60, { sila: 5, g: 9, r: 0.13, zycie: 0.9, w_gore: 1.2 }); });
        if (S.t0) podrzuc(S, (t - S.t0) / (1.45 - S.t0), 0.7, 0, 0.6);
      });
      graj(0.6, t => woda(S.L + 5, 0, 1 - gladko(t / 0.6), t + 1.45));
    },

    // ================= ogień =================
    async iskierka(S) {   // ISKIERKA: garść płomyków skacze po ziemi do przeciwnika i osiada na nim
      const r = raz(), n = 6, sk = Array.from({ length: n }, (_, i) => ({ o: i * 0.09, v: (i - 2.5) * 0.22, s: losuj(0.17, 0.26), f: losuj(0, 6) })), P2 = naCelu(S, 5); zbliz();
      await graj(1.45, (t, dt) => {
        S.atak.position.y = S.a0.y + 0.3 * luk(odcinek(t, 0, 0.3)); const P = pysk(S);
        sk.forEach((x, i) => { const q = odcinek(t, 0.08 + x.o, 0.62 + x.o); if (q <= 0) return; if (q >= 1) { r('i' + i, true, () => { T.wstrzas(0.2); T.wybuch(S.C, ['#ff5a1a', '#ffb020', '#fff060'], 9, { sila: 2.8, g: -0.5, r: 0.09, zycie: 0.5 }); }); return; }
          const p = P.clone().lerp(S.C, q); p.addScaledVector(S.B, x.v * 2 * luk(q)); p.y = q < 0.55 ? P.y * (1 - Math.pow(q / 0.55, 2)) + 0.12 : 0.12 + (S.C.y) * Math.sin((q - 0.55) / 0.45 * Math.PI * 0.62) * 1.05; plomyk(p, x.s, t, x.f);
          for (let k = ile(45, dt); k > 0; k--) T.dodaj(p, V(losuj(-0.3, 0.3), losuj(0.3, 1), 0), wybierz(['#ff5a1a', '#ffb020', '#fff060']), { g: -1, r: 0.07, zycie: 0.35 }); });
        const f = gladko(odcinek(t, 0.7, 0.95)) * (1 - gladko(odcinek(t, 1.2, 1.45))); if (f > 0 && S.cel) P2.forEach((p, i) => plomyk(p, 0.17 * f, t, i));
      });
    },
    async plomien(S) {   // PŁOMIEŃ: Kulfon zieje ogniem jak miotacz, stożek płomieni obejmuje przeciwnika
      const r = raz(), P0 = naCelu(S, 9); zbliz();
      await graj(1.5, (t, dt) => {
        S.nastroj(0.6 * luk(odcinek(t, 0, 1.5))); S.atak.position.copy(S.poz(-0.35 * gladko(odcinek(t, 0, 0.2)) + 0.6 * gladko(odcinek(t, 0.2, 0.32)) - 0.25 * gladko(odcinek(t, 1.1, 1.4)), 0, S.a0.y));
        const P = pysk(S), q = odcinek(t, 0.24, 0.52), z = odcinek(t, 1.02, 1.28);
        if (q > 0 && z < 1) for (let i = 0; i < 150; i++) { const w = (i / 150 + t * 1.7) % 1; if (w > q || w < z) continue; const p = P.clone().lerp(S.C, w * 1.06), R = 0.08 + w * 0.78, a = i * 2.4 + t * 6, rr = R * Math.sqrt((i * 0.618) % 1), s = (0.13 + w * 0.3) * (0.8 + 0.4 * Math.sin(i + t * 30)); klocek(swiecace, p.x + S.B.x * Math.cos(a) * rr, p.y + Math.sin(a) * rr + w * 0.15, p.z + S.B.z * Math.cos(a) * rr, s, s * 1.2, s, zSkali(OGNISTE, 1.05 - w * 0.75 - rr / R * 0.3 + 0.12 * Math.sin(i)), a, i, 0); }
        if (q >= 1) { r('c', true, () => { T.wstrzas(0.6); T.blysk(0.2); }); if (z < 1) for (let i = ile(130, dt); i > 0; i--) T.dodaj(S.C.clone().add(V(losuj(-0.6, 0.6), losuj(-0.5, 0.4), losuj(-0.2, 0.6))), V(S.D.x + losuj(-0.8, 0.8), losuj(1.5, 3.5), S.D.z), wybierz(['#ff5a1a', '#ffb020', '#fff060', '#403030']), { g: -1.5, r: losuj(0.08, 0.2), zycie: 0.6 }); }
        const f = gladko(odcinek(t, 0.55, 0.8)) * (1 - gladko(odcinek(t, 1.25, 1.5))); if (f > 0 && S.cel) P0.forEach((p, i) => plomyk(p, 0.24 * f, t, i));
      });
    },

    // ================= trawa =================
    async bicz(S) {   // LIŚCIOWY BICZ: dwa pnącza smagają przeciwnika z lewej i z prawej
      const r = raz(); zbliz();
      await graj(1.35, t => {
        for (let n = 0; n < 2; n++) { const a = 0.12 + n * 0.4, wys = gladko(odcinek(t, a - 0.1, a + 0.12)) * (1 - gladko(odcinek(t, a + 0.36, a + 0.6))); if (wys <= 0) continue; const q = gladko(odcinek(t, a + 0.08, a + 0.28)), str = n ? -1 : 1;
          const P = S.poz(0.35, str * 0.35, S.A.y), K = S.C.clone().addScaledVector(S.B, str * 1.5 * (1 - 2 * q * 0.62)).add(V(0, 1.3 * (1 - q), 0.35)), W = P.clone().lerp(K, 0.5).addScaledVector(S.B, str * 1.5 * (1 - q)).add(V(0, 1.7 * (1 - q * 0.75), 0)); let o = P.clone();
          for (let i = 1; i <= 20; i++) { const w = i / 20 * wys, p = P.clone().multiplyScalar((1 - w) * (1 - w)).addScaledVector(W, 2 * w * (1 - w)).addScaledVector(K, w * w); belka(stale, o, p.clone().lerp(o, -0.15), 0.17 - i * 0.004, kol(i % 2 ? '#2f8a38' : '#48b048')); if (i % 3 === 0) klocek(stale, p.x, p.y + 0.13, p.z, 0.3, 0.07, 0.18, kol('#80d850'), 0, i, 0.4); o = p; }
          r('b' + n, q > 0.8, () => { T.wstrzas(0.45); T.wybuch(S.C, ['#80d050', '#c0f080', '#ffffff'], 18, { sila: 3.4, g: 2, r: 0.09, zycie: 0.5 }); }); uderzenie(S.C, odcinek(t, a + 0.24, a + 0.5), 0.75, '#80e060'); }
        if (S.cel) S.cel.position.addVectors(S.cel0, S.B.clone().multiplyScalar(-0.35 * luk(odcinek(t, 0.36, 0.62)) + 0.35 * luk(odcinek(t, 0.76, 1.05))));
      });
    },
    async liscie(S) {   // OSTRE LIŚCIE: wirujące liście lecą jak noże i zostawiają nacięcia
      const r = raz(), n = 22, l = Array.from({ length: n }, (_, i) => ({ o: 0.12 + i * 0.032, v: losuj(-0.75, 0.75), y: losuj(-0.55, 0.6), f: losuj(0, 6), s: losuj(0.8, 1.3), k: kol(wybierz(['#3aa040', '#58c050', '#80d850', '#2f8a38'])) })), rany = naCelu(S, 6).map(p => ({ p, k: losuj(-0.9, 0.9) })); zbliz();
      await graj(1.4, (t, dt) => {
        S.atak.rotation.y = S.aKat + gladko(odcinek(t, 0, 0.5)) * PI2; const P = S.A.clone();
        l.forEach((x, i) => { const q = odcinek(t, x.o, x.o + 0.36); if (t < x.o && t > 0.02) { const a = x.f + t * 12, R = 1.05; lisc(V(P.x + Math.cos(a) * R, P.y + x.y, P.z + Math.sin(a) * R), x.s * odcinek(t, 0, 0.15), a, x.k); return; } if (q <= 0 || q >= 1) { r('l' + i, q >= 1 && i % 3 === 0, () => { T.wstrzas(0.22); T.wybuch(S.C, ['#80d050', '#c0f080'], 6, { sila: 2.6, g: 3, r: 0.08, zycie: 0.4 }); }); return; }
          const p = P.clone().lerp(S.C, q * 1.12); p.addScaledVector(S.B, x.v * (0.4 + 0.6 * luk(q))); p.y += x.y; lisc(p, x.s, t * 26 + x.f, x.k); belka(swiecace, p, p.clone().addScaledVector(S.D, -0.55), 0.035, kol('#e0ffd0')); });
        const f = 1 - gladko(odcinek(t, 1.15, 1.4)); if (S.cel) rany.forEach((c, i) => { const q = odcinek(t, 0.5 + i * 0.08, 0.58 + i * 0.08) * f; if (q > 0) { klocek(swiecace, c.p.x, c.p.y, c.p.z + 0.12, 0.5 * q, 0.09, 0.05, kol('#2a7030'), 0, 0, c.k); klocek(swiecace, c.p.x, c.p.y, c.p.z + 0.17, 0.44 * q, 0.04, 0.05, kol('#f0ffe0'), 0, 0, c.k); } });
        drzyj(S, t < 1.15 ? t : 0, 0.5, 0.05); if (S.cel && t >= 1.15) S.cel.position.x = S.cel0.x;
      });
      function lisc(p, s, a, k) { klocek(stale, p.x, p.y, p.z, 0.4 * s, 0.05, 0.2 * s, k, 0.5, a, 0.3); klocek(stale, p.x, p.y + 0.02, p.z, 0.3 * s, 0.06, 0.05, kol('#c0f080'), 0.5, a, 0.3); }
    },
    async kolce(S) {   // KOLCZASTE PNĄCZA: korzeń biegnie pod ziemią, wyrasta przy przeciwniku i go oplata
      const r = raz(); kamera(0, 0, -0.5, 0.1); const m = Math.max(1, S.skalaCelu * 0.95);
      const pnacza = (t, q, f) => { for (let i = 0; i < 24; i++) { const u = 0.6 + i / 23 * (S.L - 0.9), w = gladko(odcinek(q * (S.L + 0.4), u, u + 0.7)) * f; if (w > 0) { const p = S.poz(u, 0.28 * Math.sin(i * 0.9), 0); klocek(stale, p.x, 0.1 * w, p.z, 0.34, 0.26 * w, 0.24, kol(i % 2 ? '#2f7a38' : '#3f9a44'), 0, -S.kat + 1.57 + 0.5 * Math.cos(i * 0.9), 0); if (i % 2) klocek(stale, p.x, 0.32 * w, p.z, 0.08, 0.26 * w, 0.08, kol('#f0e0b0'), 0.3 * Math.sin(i * 3), 0, 0.3 * Math.cos(i * 5)); } } };
      const oplot = (t, q, f, sciska) => { for (let n = 0; n < 2; n++) for (let i = 0; i < 40; i++) { const w = i / 39; if (w > q) break; const a = w * 11 + n * Math.PI, R = (1.0 - 0.28 * sciska - w * 0.18) * m * f, y = 0.1 + w * 1.55 * m, x = S.C.x + Math.cos(a) * R, z = S.C.z + Math.sin(a) * R * 0.85; klocek(stale, x, y, z, 0.3 * f, 0.17 * f, 0.19 * f, kol(i % 2 ? '#2f7a38' : '#48a84a'), 0, -a + 1.57, 0.12); if (i % 3 === 0) klocek(stale, x + Math.cos(a) * 0.16, y + 0.05, z + Math.sin(a) * 0.16, 0.26 * f, 0.07, 0.07, kol('#f0e0b0'), 0, -a, 0.3); } };
      await graj(1.65, t => {
        S.atak.position.y = S.a0.y + 0.4 * luk(odcinek(t, 0, 0.25)); r('t', t > 0.24, () => T.wstrzas(0.3)); pnacza(t, odcinek(t, 0.2, 0.65), 1);
        const sc = gladko(odcinek(t, 1.02, 1.18)); oplot(t, gladko(odcinek(t, 0.6, 1.0)), 1, sc);
        r('sc', t > 1.12, () => { T.wstrzas(0.75); T.wybuch(S.C, ['#80d050', '#3aa040', '#f0e0b0', '#ffffff'], 36, { sila: 3.6, g: 2, r: 0.1, zycie: 0.6 }); });
        if (S.cel) S.cel.scale.x = S.celSkala * (1 - 0.22 * sc); drzyj(S, t, 1.05, 0.05);
      });
      graj(0.45, t => { const f = 1 - gladko(t / 0.45); pnacza(t, 1, f); oplot(t, f, f, 1); });
    },

    // ================= ziemia i kamień =================
    async grudka(S) {   // GRUDKA BŁOTA: kula błota leci łukiem i rozbryzguje się na przeciwniku
      const r = raz(), P2 = naCelu(S, 13).map(p => ({ p, s: losuj(0.16, 0.38), v: losuj(0.15, 0.6) })); zbliz();
      await graj(1.35, (t, dt) => {
        S.atak.position.copy(S.poz(-0.35 * luk(odcinek(t, 0, 0.3)) + 0.3 * luk(odcinek(t, 0.22, 0.5)), 0, S.a0.y)); const q = odcinek(t, 0.24, 0.64);
        if (t < 0.24) blotko(S.A.clone().add(V(-S.kier * 0.2, 0.95 * S.skala, 0.2)), 0.4 * gladko(t / 0.2), t * 6); else if (q < 1) { const p = S.A.clone().add(V(0, 0.8, 0)).lerp(S.C, q); p.y += 1.35 * luk(q); blotko(p, 0.42, t * 12); for (let i = ile(60, dt); i > 0; i--) T.dodaj(p, V(losuj(-0.4, 0.4), 0, 0), wybierz(['#604020', '#8a6038']), { g: 7, r: 0.09, zycie: 0.5 }); }
        r('plask', q >= 1, () => { T.wstrzas(0.45); T.wybuch(S.C.clone().add(V(0, 0, 0.3)), ['#604020', '#8a6038', '#4a3018'], 36, { sila: 3.8, g: 8, r: 0.14, zycie: 0.7 }); });
        if (q >= 1 && S.cel) { const w = t - 0.64, f = 1 - gladko(odcinek(t, 1.15, 1.35)); P2.forEach((b, i) => { klocek(stale, b.p.x, Math.max(0.1, b.p.y - w * b.v), b.p.z + 0.08, b.s * f, b.s * f * (1 + w), 0.12, ZIEMNE[i % 3]); }); }   // błoto spływa
        podrzuc(S, odcinek(t, 0.64, 0.95), 0.12, 0, 0.35);
      });
      function blotko(p, s, a) { grupa(GLAZ, macierz(p, a, a * 0.7, 0, s * 1.3), ZIEMNE); }
    },
    async wstrzas(S) {   // WSTRZĄS: tupnięcie i garb ziemi, który biegnie pod przeciwnika i go podrzuca
      const r = raz(); kamera(0, 0.1, -0.3, 0);
      await graj(1.35, (t, dt) => {
        S.atak.position.y = S.a0.y + 0.9 * luk(odcinek(t, 0, 0.3)); r('tup', t > 0.29, () => { T.wstrzas(0.7); T.pierscien(S.a0.clone().setY(0.1), ['#b08850', '#8a6038'], 26, 3, 0.1); });
        const front = odcinek(t, 0.3, 0.85) * (S.L + 0.2), f = 1 - gladko(odcinek(t, 1.0, 1.3));
        if (t > 0.3) pole(S, stale, (u, v, s) => { const b = gladko((0.95 - Math.abs(v)) / 0.5); if (u < 0.5 || !b || u > front + 1) return null; const h = (0.85 * garb(front - u, 0.55) * (0.6 + 0.6 * s) + (u < front ? 0.14 * s : 0)) * b * f; return [h, ZIEMNE[h > 0.35 ? 2 + Math.floor(s * 2) : Math.floor(s * 5)]]; });
        if (t > 0.3 && t < 0.9) for (let i = ile(80, dt); i > 0; i--) T.dodaj(S.poz(front, losuj(-0.7, 0.7), 0.4), V(losuj(-0.8, 0.8), losuj(1.5, 3.4), losuj(-0.5, 0.5)), wybierz(['#8a6038', '#b08850', '#604020']), { g: 10, r: losuj(0.07, 0.15), zycie: 0.55 });
        r('cios', t > 0.84, () => { T.wstrzas(0.9); T.wybuch(S.C.clone().setY(0.2), ['#8a6038', '#b08850', '#d8c0a0'], 34, { sila: 4, g: 8, r: 0.14, zycie: 0.7 }); }); podrzuc(S, odcinek(t, 0.82, 1.3), 1.0, 0, 0.2);
      });
    },
    async kamyk(S) {   // RZUT KAMYKIEM: kamień leci łukiem, trafia w głowę i odskakuje
      const r = raz(); zbliz();
      await graj(1.2, t => {
        S.atak.position.copy(S.poz(-0.3 * luk(odcinek(t, 0, 0.28)) + 0.35 * luk(odcinek(t, 0.2, 0.46)), 0, S.a0.y)); const G0 = S.C.clone().add(V(0, 0.5 * S.skalaCelu, 0.2)), q = odcinek(t, 0.22, 0.6), kam = (p, a) => grupa(GLAZ, macierz(p, a, a * 0.6, 0, 0.48), SKALNE);
        if (t < 0.22) kam(S.A.clone().add(V(-S.kier * 0.25, 0.9 * S.skala, 0.2)), t * 5); else if (q < 1) { const p = S.A.clone().add(V(0, 0.8, 0)).lerp(G0, q); p.y += 1.3 * luk(q); kam(p, t * 16); for (let i = 1; i < 6; i++) { const w = Math.max(0, q - i * 0.045), o = S.A.clone().add(V(0, 0.8, 0)).lerp(G0, w); o.y += 1.3 * luk(w); klocek(swiecace, o.x, o.y, o.z, 0.2 - i * 0.03, 0.2 - i * 0.03, 0.2 - i * 0.03, kol('#e8e4dc')); } }
        else { const w = t - 0.6, p = V(G0.x + S.kier * (S.cel ? -1.7 : 1.7) * w, G0.y + 2.6 * w - 9 * w * w, G0.z + 1.1 * w); if (p.y > 0.2) kam(p, t * 10); else kam(p.setY(0.2), 2); }
        r('stuk', q >= 1, () => { T.wstrzas(0.4); T.wybuch(G0, ['#b0a898', '#ffffff', '#ffe060'], 16, { sila: 3, g: 5, r: 0.08, zycie: 0.45 }); }); uderzenie(G0, odcinek(t, 0.6, 0.86), 0.7);
        if (S.cel) { const w = odcinek(t, 0.62, 1.2); if (w > 0 && w < 1) for (let i = 0; i < 4; i++) { const a = i / 4 * PI2 + t * 8; gwiazda(V(G0.x + Math.cos(a) * 0.6, G0.y + 0.55, G0.z + Math.sin(a) * 0.35), 0.24 * Math.min(1, (1 - w) * 5), kol('#ffe060'), t * 5); } }   // gwiazdki kręcą się nad głową
        podrzuc(S, odcinek(t, 0.6, 0.9), 0.08, 0, 0.3);
      });
    },

    // ================= lód =================
    async szron(S) {   // SZRON: mroźny oddech, przeciwnik obrasta kryształkami lodu
      const r = raz(), P2 = naCelu(S, 16).map(p => ({ p, s: losuj(0.12, 0.28), k: losuj(-0.8, 0.8) })), pl = Array.from({ length: 80 }, () => ({ f: Math.random(), a: losuj(0, PI2), r: Math.sqrt(Math.random()), s: losuj(0.05, 0.13) })); zbliz();
      await graj(1.45, t => {
        const P = pysk(S), q = odcinek(t, 0.1, 0.45), z = odcinek(t, 0.85, 1.15), f = 1 - gladko(odcinek(t, 1.2, 1.45));
        if (z < 1) for (const x of pl) { const w = (x.f + t * 1.35) % 1; if (w > q || w < z) continue; const p = P.clone().lerp(S.C, w * 1.05), R = (0.1 + w * 0.85) * x.r, a = x.a + t * 3; klocek(swiecace, p.x + S.B.x * Math.cos(a) * R, p.y + Math.sin(a) * R, p.z + S.B.z * Math.cos(a) * R, x.s * 2.2, x.s * 0.6, x.s * 0.6, kol('#ffffff'), 0, 0, a); klocek(swiecace, p.x + S.B.x * Math.cos(a) * R, p.y + Math.sin(a) * R, p.z + S.B.z * Math.cos(a) * R, x.s * 0.6, x.s * 2.2, x.s * 0.6, kol('#c8eeff'), 0, 0, a); }
        pole(S, stale, (u, v, s) => { const b = gladko((0.45 + Math.max(0, u) * 0.16 - Math.abs(v)) / 0.4); return u < 0.6 || u > q * (S.L + 0.9) || !b || s < 0.2 ? null : [(0.05 + 0.05 * s) * b * f, zSkali(LODOWE, s)]; });
        if (S.cel) P2.forEach((c, i) => { const w = gladko(odcinek(t, 0.45 + i * 0.03, 0.6 + i * 0.03)) * c.s * f; if (w > 0.01) klocek(stale, c.p.x, c.p.y, c.p.z + 0.08, w, w * 2, w, LODOWE[1 + i % 3], 0.3, 0.5, c.k); });
        r('b', t > 0.95, () => { T.wstrzas(0.35); T.wybuch(S.C, ['#ffffff', '#c8f0ff'], 20, { sila: 2.6, g: 2, r: 0.07, zycie: 0.6 }); }); drzyj(S, t < 1.25 ? t : 0, 0.5, 0.045); if (S.cel && t >= 1.25) S.cel.position.x = S.cel0.x;   // trzęsie się z zimna
      });
    },
    async sopel(S) {   // LODOWY SOPEL: trzy wielkie sople celują w przeciwnika i lecą jak oszczepy
      const r = raz(); kamera(0, 0.1, -0.3, 0.2);
      await graj(1.4, (t, dt) => {
        S.nastroj(0.3 * luk(odcinek(t, 0, 1.4)));
        for (let n = 0; n < 3; n++) { const o = S.poz(-0.1, (n - 1) * 0.95, S.A.y + 0.95 * S.skala + (n === 1 ? 0.35 : 0)), kon = S.C.clone().add(V((n - 1) * 0.25, 0.25 - n * 0.2, 0.15)), w = gladko(odcinek(t, n * 0.06, 0.32 + n * 0.06)), q = Math.pow(odcinek(t, 0.42 + n * 0.16, 0.62 + n * 0.16), 1.5);
          if (q < 1) { const p = o.clone().lerp(kon, q), d = kon.clone().sub(o).normalize(); [[0, 0.3, 0.34], [0.34, 0.6, 0.27], [0.6, 0.85, 0.18], [0.85, 1.12, 0.09]].forEach(([a, b, g], i) => belka(stale, p.clone().addScaledVector(d, (a - 0.55) * 1.35 * w), p.clone().addScaledVector(d, (b - 0.55) * 1.35 * w), g * w, LODOWE[i])); if (q > 0) for (let i = ile(80, dt); i > 0; i--) T.dodaj(p, V(losuj(-0.4, 0.4), losuj(-0.3, 0.3), 0), wybierz(['#ffffff', '#c8f0ff']), { r: 0.08, zycie: 0.4 }); }
          r('s' + n, q >= 1, () => { T.wstrzas(0.5); T.wybuch(kon, ['#ffffff', '#a8def8', '#80c8f0'], 24, { sila: 4, g: 7, r: 0.13, zycie: 0.6 }); }); }
        if (S.cel) { let x = 0; for (let n = 0; n < 3; n++) x += 0.4 * luk(odcinek(t, 0.62 + n * 0.16, 0.86 + n * 0.16)); S.cel.position.set(S.cel0.x + S.D.x * x, S.cel0.y, S.cel0.z + S.D.z * x); }
      });
    },
    async zamrozenie(S) {   // ZAMROŻENIE: Kulfon chowa się w bryle lodu (ruch na siebie)
      const r = raz(), m = S.skala, B = V(S.a0.x, 0, S.a0.z); kamera(S.A.x * 0.35, -0.2, -1.5, 0.1);
      const kolce = Array.from({ length: 12 }, (_, i) => ({ a: i / 12 * PI2, h: losuj(0.6, 1.2) * m, g: losuj(0.2, 0.32) }));
      const lod = (q, t) => { if (q <= 0) return; const b = 1.62 * m; klocek(swiecace, B.x, b * 0.58 * q, B.z, b, b * 1.16 * q, b * 0.95, kol('#a0dcfc'), 0, 0.3, 0); klocek(swiecace, B.x - b * 0.28, b * 0.75 * q, B.z + b * 0.52, 0.12, b * 0.5 * q, 0.05, kol('#ffffff'), 0, 0.3, 0.3); for (const k of kolce) { const R = 0.98 * m; klocek(stale, B.x + Math.cos(k.a) * R, k.h * 0.42 * q, B.z + Math.sin(k.a) * R, k.g, k.h * q, k.g, LODOWE[Math.floor(k.h * 3) % 4], Math.sin(k.a) * 0.3, k.a, -Math.cos(k.a) * 0.3); } };
      await graj(1.35, (t, dt) => {
        S.nastroj(0.4 * luk(odcinek(t, 0, 1.35))); for (let i = ile(110, dt); i > 0 && t < 0.6; i--) { const a = losuj(0, PI2); T.dodaj(V(B.x + Math.cos(a) * 1.8, losuj(0.1, 2), B.z + Math.sin(a) * 1.8), V(-Math.cos(a) * 3.4 - Math.sin(a) * 2, 0.3, -Math.sin(a) * 3.4 + Math.cos(a) * 2), wybierz(['#ffffff', '#c8f0ff', '#80d0f8']), { r: losuj(0.06, 0.13), zycie: 0.45 }); }
        S.atak.scale.y = S.atakSkala * (1 - 0.28 * gladko(odcinek(t, 0.15, 0.45))); lod(gladko(odcinek(t, 0.35, 0.65)), t); r('trzask', t > 0.62, () => { T.wstrzas(0.35); T.wybuch(V(B.x, 0.8 * m, B.z), ['#ffffff', '#c8f0ff'], 26, { sila: 2.8, g: 2, r: 0.08, zycie: 0.6 }); });
        const g = odcinek(t, 0.8, 1.2); if (g > 0 && g < 1) gwiazda(V(B.x + (0.7 - g * 1.4) * m, 1.7 * m, B.z + 0.9), 0.5 * luk(g), kol('#e8faff'), g * 3);
      });
      graj(0.4, t => lod(1 - gladko(t / 0.4), t));
    },

    // ================= mrok =================
    async cien(S) {   // CIEŃ: ciemna plama pełznie po ziemi, a przy przeciwniku wstaje jako stwór z czerwonymi oczami
      const r = raz(); kamera(0, 0, -0.6, 0.1);
      await graj(1.6, (t, dt) => {
        S.nastroj(0.65 * luk(odcinek(t, 0, 1.6))); const q = gladko(odcinek(t, 0.05, 0.6)), w = gladko(odcinek(t, 0.6, 0.85)), z = 1 - gladko(odcinek(t, 1.3, 1.55)), p = S.poz(q * S.L, 0.35 * Math.sin(q * 9) * (1 - q), 0);
        for (let i = 0; i < 30; i++) { const a = i * 2.4, R = 0.95 * Math.sqrt(i / 30) * z; klocek(stale, p.x + Math.cos(a) * R, 0.1, p.z + Math.sin(a) * R * 0.75, 0.36 * z, 0.05, 0.36 * z, kol(i % 3 ? '#160a26' : '#2c1648'), 0, a, 0); }
        for (let i = 0; i < 12 && t < 0.7; i++) { const u = q - i * 0.05; if (u > 0) { const o = S.poz(u * S.L, 0.35 * Math.sin(u * 9) * (1 - u), 0); klocek(stale, o.x, 0.09, o.z, 0.5 - i * 0.035, 0.04, 0.42 - i * 0.03, kol('#1c0e30')); } }
        if (w > 0 && z > 0) { const b = S.C.clone().add(V(S.kier * 0.15, 0, -0.75)), h = 2.7 * w * z, fala = Math.sin(t * 8) * 0.06; for (let i = 0; i < 9; i++) { const y = (i + 0.5) / 9, sz = (1.5 - y * 0.55 + (i > 5 ? 0.25 : 0)) * z; klocek(stale, b.x + fala * i * 0.4, y * h, b.z, sz, h / 9 + 0.02, 0.5, kol(i % 2 ? '#241040' : '#2e1650')); }
          for (const k of [-1, 1]) { klocek(swiecace, b.x + k * 0.3 + fala * 3, h * 0.8, b.z + 0.3, 0.3 * w, 0.14 * w, 0.1, kol('#ff3048'), 0, 0, -0.3 * k); const zam = gladko(odcinek(t, 0.85, 1.05)); for (let i = 0; i < 6; i++) { const a = i / 5; klocek(stale, b.x + k * (0.85 - a * a * 0.5 * zam) + fala, h * 0.55 - a * 0.35 * zam + (1 - zam) * a * 0.8, b.z + 0.1 + a * 1.35, 0.26, 0.24, 0.3, kol('#2e1650')); } } }   // ramiona obejmują cel
        r('lap', t > 1.03, () => { T.wstrzas(0.55); T.wybuch(S.C, ['#8040a0', '#402060', '#c080ff'], 34, { sila: 3, g: -0.4, r: 0.14, zycie: 0.7 }); }); drzyj(S, t < 1.4 ? t : 0, 0.95, 0.06); if (S.cel && t >= 1.4) S.cel.position.x = S.cel0.x;
      });
    },
    async upiorny_pisk(S) {   // UPIORNY PISK (duch PYSIEK): falujące kręgi krzyku, a w środku blady cień świnki leci przez przeciwnika
      const r = raz(); kamera(0, 0.1, -0.4, 0.2);
      await graj(1.6, (t, dt) => {
        S.nastroj(0.8 * luk(odcinek(t, 0, 1.6))); S.atak.position.y = S.a0.y + 0.35 * luk(odcinek(t, 0, 1.4)); const P = pysk(S);
        for (let n = 0; n < 5; n++) { const q = odcinek(t, 0.1 + n * 0.14, 0.8 + n * 0.14); if (q <= 0 || q >= 1) continue; const c = P.clone().lerp(S.C, q), R = 0.25 + q * 0.95, f = Math.min(1, (1 - q) * 4); for (let i = 0; i < 24; i++) { const a = i / 24 * PI2, w = R * (1 + 0.16 * Math.sin(a * 5 + t * 14)); klocek(swiecace, c.x + S.B.x * Math.cos(a) * w, c.y + Math.sin(a) * w, c.z + S.B.z * Math.cos(a) * w, 0.13 * f, 0.13 * f, 0.13 * f, kol(n % 2 ? '#a050f0' : '#e0b0ff')); } }
        const q = gladko(odcinek(t, 0.35, 1.25)); if (q > 0 && q < 1) { const p = P.clone().lerp(S.C.clone().addScaledVector(S.D, 0.9), q); p.y += 0.25 * Math.sin(t * 9) + 0.2; p.z += 0.5; const s = 0.95 * luk(q * 0.85 + 0.1), k = S.kier, bl = kol('#e8e0ff');
          for (const [x, y, w, h] of [[0, 0, 1.0, 0.66], [0.55, 0.05, 0.42, 0.5], [0.8, -0.03, 0.18, 0.24], [0.38, 0.38, 0.2, 0.2], [-0.62, 0.04 + 0.08 * Math.sin(t * 16), 0.34, 0.4], [-0.92, -0.05 + 0.1 * Math.sin(t * 16 + 1), 0.3, 0.24]]) klocek(swiecace, p.x + x * s * k, p.y + y * s, p.z, w * s, h * s, 0.4 * s, bl); klocek(swiecace, p.x + 0.6 * s * k, p.y + 0.14 * s, p.z + 0.24 * s, 0.13 * s, 0.17 * s, 0.05, kol('#401060')); klocek(swiecace, p.x + 0.72 * s * k, p.y - 0.14 * s, p.z + 0.24 * s, 0.17 * s, 0.13 * s, 0.05, kol('#401060')); }
        for (let i = ile(60, dt); i > 0; i--) T.dodaj(S.poz(losuj(0.5, S.L), losuj(-1.2, 1.2), 0.15), V(0, losuj(0.6, 1.4), 0), wybierz(['#a050f0', '#e0b0ff', '#6030a0']), { r: losuj(0.06, 0.14), zycie: 0.7 });
        r('b', t > 0.95, () => { T.wstrzas(0.6); T.wybuch(S.C, ['#a050f0', '#e0b0ff', '#ffffff'], 34, { sila: 3.4, g: -0.4, r: 0.1, zycie: 0.7 }); }); cofnij(S, t - 0.4);
      });
    },
    async szczek(S) {   // GROŹNE SZCZEKNIĘCIE
      zbliz(); const r = raz();
      await graj(1.25, t => { const q = odcinek(t, 0.05, 1.1); S.atak.position.copy(S.poz(0.45 * (luk(odcinek(t, 0, 0.3)) + luk(odcinek(t, 0.4, 0.7))), 0, S.a0.y + 0.15 * luk(odcinek(t, 0, 0.3)))); faleDzwieku(S, t, 0.6, [kol('#a040f0'), kol('#ff3860')], { ileFal: 5, szer: 1.15, gr: 0.16 }); okrzyk(S, 'HAU!', q, 0.16, '#ff5070'); r('b', t > 0.6, () => T.wstrzas(0.4)); cofnij(S, t); });
    },
    // ================= ruchy bez obrażeń =================
    async panika(S) {   // STRACH I PANIKA: NERO trzęsie się, biega w kółko, płacze i piszczy, a przeciwnik głupieje
      const r = raz(), lza = ['#a0dcff', '#ffffff', '#60b8f0']; zbliz();
      await graj(1.85, (t, dt) => {
        const b = odcinek(t, 0.4, 1.55), R = 0.75 * Math.min(1, luk(b) * 2.5), a = gladko(b) * PI2 * 3;   // trzy kółka wokół własnego miejsca
        S.atak.position.set(S.a0.x + Math.sin(a) * R + (t < 0.4 ? 0.07 * Math.sin(t * 80) : 0), S.a0.y + (b > 0 && b < 1 ? 0.16 * Math.abs(Math.sin(t * 26)) : 0), S.a0.z + (Math.cos(a) - 1) * R * 0.6);
        S.atak.rotation.y = S.aKat + a; if (b > 0 && b < 1) kurzBiegu(S, dt, 40);
        for (let i = ile(70, dt); i > 0; i--) T.dodaj(S.atak.position.clone().setY(S.A.y + 0.25), V(losuj(-1.6, 1.6), losuj(1.2, 2.6), losuj(-0.6, 1.2)), wybierz(lza), { g: 6, r: losuj(0.05, 0.1), zycie: 0.6 });
        faleDzwieku(S, t, 0.7, [kol('#fff080'), kol('#ffffff')], { ileFal: 8, szer: 0.8, gr: 0.08 }); okrzyk(S, 'AAA!', odcinek(t, 0.05, 1.6), 0.13, '#fff080');
        const z = odcinek(t, 0.75, 1.8); if (S.cel && z > 0 && z < 1) { const s = 0.17 * Math.min(1, z * 6) * Math.min(1, (1 - z) * 6); napis('???', V(S.C.x, S.C.y + 1.05 * S.skalaCelu + 0.05 * Math.sin(t * 9), S.C.z + 0.5), s, kol('#ffffff')); S.cel.rotation.z = 0.14 * Math.sin(t * 7) * luk(z); }
        r('start', t > 0.4, () => T.wstrzas(0.2));
      });
    },
    async warkniecie(S) {   // WARKNIĘCIE: niskie, czerwone fale dźwięku i WRRR
      zbliz(); await graj(1.2, t => { S.atak.position.x = S.a0.x + 0.05 * Math.sin(t * 70) * (1 - odcinek(t, 0.8, 1)); faleDzwieku(S, t, 0.65, [kol('#ff7030'), kol('#d02828')], { ileFal: 4, gr: 0.17 }); okrzyk(S, 'WRRR', odcinek(t, 0.02, 1.05), 0.14, '#ff8040'); cofnij(S, t); });
    },
    async pisk(S) {   // PISK: cieniutkie, gęste, jasne fale i PIII!
      zbliz(); await graj(1.2, t => { S.atak.position.y = S.a0.y + 0.14 * Math.abs(Math.sin(t * 22)) * (1 - odcinek(t, 0.7, 0.9)); faleDzwieku(S, t, 0.5, [kol('#fff080'), kol('#ffffff')], { ileFal: 6, szer: 0.8, gr: 0.075 }); okrzyk(S, 'PIII!', odcinek(t, 0.02, 1.05), 0.11, '#fff080'); cofnij(S, t); });
    },
    async machniecie(S) {   // MACHNIĘCIE: Kulfon odwraca się i macha ogonem, podmuch leci w przeciwnika
      const k1 = kol(S.paleta[0]), k2 = kol(S.paleta[1]); zbliz();
      await graj(1.35, (t, dt) => {
        const q = gladko(odcinek(t, 0, 0.22)) * (1 - gladko(odcinek(t, 1.1, 1.35))), w = Math.sin(t * 15); S.atak.rotation.y = S.aKat + q * Math.PI * 0.85 + 0.18 * w * q;
        const b = S.poz(0.45 * S.skala, 0, S.A.y - 0.25); for (let i = 0; i < 11; i++) { const u = i / 10, a = w * 0.95 * u; const p = V(b.x + S.D.x * u * 1.35 * q, b.y + u * u * 0.75 + 0.1, b.z + S.D.z * u * 1.35 * q).addScaledVector(S.B, a * 0.9 * q); klocek(stale, p.x, p.y, p.z, 0.3 * q, 0.3 * q, 0.3 * q, i > 7 ? k2 : k1, 0, a, 0); }
        for (let n = 0; n < 4; n++) { const z = odcinek(t, 0.25 + n * 0.2, 0.65 + n * 0.2); if (z <= 0 || z >= 1) continue; const s = n % 2 ? 1 : -1; for (let i = 0; i < 11; i++) { const a = (i / 10 - 0.5) * 1.8, p = S.poz(1.3 + z * (S.L - 1.6) + Math.cos(a) * 0.5, s * 0.25 + Math.sin(a) * (0.5 + z * 0.5), S.A.y + s * Math.sin(a) * 0.2); klocek(swiecace, p.x, p.y, p.z, 0.15, 0.06, 0.15, kol('#ffffff'), 0, -a, 0); } }
        cofnij(S, t);
      });
    },
    async hartowanie(S) {   // HARTOWANIE: stalowe płyty zamykają się wokół Kulfona, błysk na pancerzu
      const r = raz(), m = S.skala, B = S.A.clone(); kamera(S.A.x * 0.35, -0.2, -1.5, 0.1);
      const plyty = (q, f) => { for (let y = 0; y < 3; y++) for (let i = 0; i < 9; i++) { const a = i / 9 * PI2 + y * 0.35, R = (2.6 - 1.62 * q) * m; klocek(stale, B.x + Math.cos(a) * R, (0.35 + y * 0.55) * m, B.z + Math.sin(a) * R, 0.1, 0.48 * m * f, 0.56 * m * f, SKALNE[1 + (i + y) % 3], 0, -a, 0); } };
      await graj(1.25, (t, dt) => { const q = gladko(odcinek(t, 0.05, 0.42)); if (t < 1.0) plyty(q, Math.min(1, t * 6) * (1 - gladko(odcinek(t, 0.8, 1.0)))); r('brzdek', t > 0.42, () => { T.wstrzas(0.35); T.wybuch(B, ['#ffffff', '#ffe880', '#d0d8e0'], 26, { sila: 3.4, g: 3, r: 0.07, zycie: 0.5 }); }); const g = odcinek(t, 0.5, 0.95); if (g > 0 && g < 1) gwiazda(V(B.x + (0.6 - 1.2 * g) * m, B.y + 0.55 * m, B.z + 1.25 * m), 0.75 * luk(g), kol('#ffffff'), g * 3); S.atak.scale.setScalar(S.atakSkala * (1 + 0.12 * luk(odcinek(t, 0.85, 1.25)))); });
    },
    async taniec(S) {   // TANIEC ZAPAŁU: podskoki, obroty, nutki i kolorowy parkiet
      const nuty = Array.from({ length: 9 }, (_, i) => ({ a: i * 2.4, o: i * 0.11, k: TECZA[i % 6] })); kamera(S.A.x * 0.35, -0.1, -1.3, 0.15);
      await graj(1.7, t => { const f = Math.min(1, t * 5) * (1 - gladko(odcinek(t, 1.4, 1.7)));
        S.atak.position.set(S.a0.x + 0.4 * Math.sin(t * 9.2) * f, S.a0.y + 0.4 * Math.abs(Math.sin(t * 9.2)) * f, S.a0.z); S.atak.rotation.y = S.aKat + gladko(odcinek(t, 0.7, 1.35)) * PI2 * 2; S.atak.rotation.z = 0.2 * Math.sin(t * 9.2) * f;
        for (let x = -3; x <= 3; x++) for (let z = -2; z <= 2; z++) klocek(swiecace, S.a0.x + x * 0.44, 0.13, S.a0.z + z * 0.44, 0.4 * f, 0.05, 0.4 * f, TECZA[(x + z + 12 + Math.floor(t * 4)) % 6]);
        for (const n of nuty) { const q = odcinek(t, n.o, n.o + 0.8); if (q <= 0 || q >= 1) continue; const s = 0.2 * luk(q), x = S.a0.x + Math.cos(n.a) * 1.25 + 0.15 * Math.sin(t * 6 + n.a), y = 0.6 + q * 1.9, z = S.a0.z + 0.5 + Math.sin(n.a) * 0.5; klocek(swiecace, x, y, z, s * 1.3, s, s, n.k); klocek(swiecace, x + s * 0.55, y + s * 1.4, z, s * 0.35, s * 2.6, s * 0.5, n.k); klocek(swiecace, x + s * 1.05, y + s * 2.5, z, s * 1.1, s * 0.5, s * 0.5, n.k); } });
    },

    // ================= wróżki =================
    async blask(S) {   // BLASK: nad Kulfonem rozbłyska gwiazda i leci w przeciwnika, sypiąc światłem
      const r = raz(); zbliz();
      await graj(1.3, (t, dt) => { S.nastroj(0.45 * luk(odcinek(t, 0, 1.3))); const g = S.A.clone().add(V(0, 1.15 * S.skala, 0.2)), q = Math.pow(odcinek(t, 0.42, 0.78), 1.4), p = g.clone().lerp(S.C.clone().add(V(0, 0.1, 0.4)), q), R = gladko(odcinek(t, 0, 0.35));
        if (q < 1) { for (let i = 0; i < 10; i++) { const a = i / 10 * PI2 + t * 3, d = (0.55 + 0.25 * (i % 2) + 0.1 * Math.sin(t * 16 + i)) * R; belka(swiecace, p.clone().add(V(Math.cos(a) * 0.3 * R, Math.sin(a) * 0.3 * R, 0)), p.clone().add(V(Math.cos(a) * d * 1.3, Math.sin(a) * d * 1.3, 0)), 0.09 * R, kol(i % 2 ? '#ffe060' : '#ffb0e0')); } gwiazda(p, 0.95 * R, kol('#fff0a0'), t * 4); for (let i = ile(110, dt); i > 0; i--) T.dodaj(p, V(losuj(-0.8, 0.8), losuj(-0.8, 0.8), 0), wybierz(['#ffffff', '#ffe060', '#ffb0e0']), { r: 0.08, zycie: 0.45 }); }
        r('b', q >= 1, () => { T.blysk(0.45); T.wstrzas(0.35); T.wybuch(S.C, ['#ffffff', '#ffe060', '#ffb0e0'], 40, { sila: 4, g: 0, r: 0.1, zycie: 0.6 }); }); uderzenie(S.C, odcinek(t, 0.78, 1.25), 1.4, '#ffb0e0'); podrzuc(S, odcinek(t, 0.78, 1.15), 0.1, 0, 0.3); });
    },
    async berek(S) {   // ZABAWA W BERKA: goni dookoła przeciwnika z tęczowym śladem i klepie: BEREK!
      const r = raz(), P0 = Math.atan2(S.A.z - S.C.z, S.A.x - S.C.x), ob = q => { const a = P0 + q * PI2 * 1.5; return V(S.C.x + Math.cos(a) * 1.55, S.a0.y, S.C.z + Math.sin(a) * 1.15); }; zbliz();
      const miejsce = t => t < 0.22 ? S.a0.clone().lerp(ob(0), gladko(t / 0.22)) : t < 0.95 ? ob(odcinek(t, 0.22, 0.95)) : ob(1).lerp(S.a0, gladko(odcinek(t, 1.15, 1.55)));
      await graj(1.6, t => { const p = miejsce(t); S.atak.position.copy(p); S.atak.position.y += t < 0.95 ? 0.22 * Math.abs(Math.sin(t * 20)) : 0.6 * luk(odcinek(t, 1.15, 1.55)); if (t > 0.95 && t < 1.15) S.atak.position.lerp(S.C.clone().setY(S.a0.y), 0.3 * luk(odcinek(t, 0.95, 1.15)));
        if (t < 1.25) for (let i = 1; i < 26; i++) { const w = t - i * 0.016; if (w < 0 || w > 0.95) continue; const o = miejsce(w), g = 0.12 * (1 - i / 26); TECZA.forEach((k, j) => klocek(swiecace, o.x, 0.3 + j * 0.13, o.z, 0.14, g, 0.14, k)); }
        r('klep', t > 1.03, () => { T.wstrzas(0.4); T.wybuch(S.C, ['#ff80c0', '#ffe060', '#ffffff', '#80d0ff'], 28, { sila: 3.4, g: 1, r: 0.09, zycie: 0.6 }); }); if (S.cel) S.cel.rotation.y = S.celKat + 6.28 * gladko(odcinek(t, 1.03, 1.45));
        const q = odcinek(t, 1.0, 1.6); if (q > 0 && q < 1) napis('BEREK!', V(S.C.x - S.kier * 0.25, S.C.y + 1.25 + 0.3 * q, S.C.z + 0.5), 0.11 * Math.min(1, q * 7) * Math.min(1, (1 - q) * 6), kol('#ff90d0'), kol('#603080')); });
    },
    async przytulas(S) {   // PRZYTULAS: podbiega, ściska z całej siły, lecą serduszka
      const r = raz(), sc = Array.from({ length: 9 }, (_, i) => ({ x: losuj(-1, 1), o: 0.4 + i * 0.09, s: losuj(0.25, 0.48), k: kol(i % 2 ? '#ff4080' : '#ff90c0') })); zbliz();
      await graj(1.75, (t, dt) => { doskok(S, t, 0, 0.32, 1.2, 1.6, { odstep: 0.8, skok: 0.3 }); const u = gladko(odcinek(t, 0.32, 0.5)) * (1 - gladko(odcinek(t, 1.12, 1.25))), pul = u * (0.14 + 0.05 * Math.sin(t * 16)); S.atak.scale.x = S.atakSkala * (1 - pul); if (S.cel) { S.cel.scale.x = S.celSkala * (1 - pul); S.cel.rotation.z = 0.12 * Math.sin(t * 10) * u; } S.atak.rotation.z = -0.22 * S.kier * u;
        const g = S.C.clone().add(V(-S.kier * 0.35, 0.5, 0.5)); if (S.cel) sc.forEach(h => { const q = odcinek(t, h.o, h.o + 0.85); if (q > 0 && q < 1) serce(V(g.x + h.x + 0.12 * Math.sin(t * 6 + h.x * 9), g.y + q * 1.5, g.z), h.s * Math.min(1, q * 5) * Math.min(1, (1 - q) * 4), h.k); });
        r('s', t > 0.45 && S.cel, () => T.wybuch(g, ['#ff80b0', '#ffc0e0', '#ffffff'], 18, { sila: 2, g: -0.6, r: 0.09, zycie: 0.8 })); });
    },

    // ================= TYRANOKULFOS (2.22) =================
    async ryk_tyrana(S) {   // RYK TYRANA: nabiera powietrza, potem wielkie ogniste fale dźwięku i RRRAAA!
      const r = raz(); zbliz();
      await graj(1.7, (t, dt) => {
        const wdech = gladko(odcinek(t, 0, 0.35)) * (1 - gladko(odcinek(t, 0.35, 0.5))), ryk = luk(odcinek(t, 0.38, 1.55)); S.nastroj(0.4 * ryk);
        S.atak.rotation.x = -0.18 * wdech + 0.16 * ryk; S.atak.scale.setScalar(S.atakSkala * (1 + 0.06 * wdech + 0.1 * ryk)); S.atak.position.x = S.a0.x + 0.05 * Math.sin(t * 60) * ryk;
        if (t > 0.4) { faleDzwieku(S, t - 0.4, 0.62, [kol('#ff8a1c'), kol('#ffd440'), kol('#e03020')], { ileFal: 6, szer: 1.5, gr: 0.2 }); okrzyk(S, 'RRRAAA!', odcinek(t, 0.42, 1.6), 0.16, '#ff7020'); }
        r('ryk', t > 0.42, () => T.wstrzas(1.2));
        if (t > 0.45 && t < 1.2) for (let i = ile(90, dt); i > 0; i--) T.dodaj(S.poz(losuj(0.6, S.L + 0.6), losuj(-1.3, 1.3), 0.15), V(S.D.x * 2, losuj(0.6, 1.8), S.D.z * 2), wybierz(['#c8b8a0', '#8a7a68', '#e0d8c8']), { r: losuj(0.08, 0.18), zycie: 0.6 });
        cofnij(S, t - 0.3);
      });
    },
    async miazdzenie(S) {   // MIAŻDŻĄCE SZCZĘKI: skok i ogromna paszcza zamyka się dwa razy
      const r = raz(); kamera(0, 0.25, 0.3, 0.2);
      await graj(1.75, (t, dt) => {
        S.nastroj(0.45 * luk(odcinek(t, 0, 1.75))); doskok(S, t, 0.05, 0.4, 1.2, 1.65, { odstep: 1.35, skok: 0.7 }); if (t < 0.4) kurzBiegu(S, dt, 120);
        const p = gladko(odcinek(t, 0.15, 0.42)) * (1 - gladko(odcinek(t, 1.3, 1.55))), o = t < 0.55 ? 1 : t < 0.66 ? 1 - Math.pow(odcinek(t, 0.55, 0.66), 2) : t < 0.92 ? gladko(odcinek(t, 0.72, 0.88)) * 0.8 : 0.8 * (1 - Math.pow(odcinek(t, 0.92, 1.02), 2));
        if (p > 0) szczeki(S.C, o, 1.6 * p * Math.max(1, S.skalaCelu * 0.8), kol('#c42038'), kol('#fff8e0'));
        for (const [n, a] of [[0, 0.65], [1, 1.01]]) { r('klap' + n, t > a, () => { T.wstrzas(0.8 + 0.3 * n); T.wybuch(S.C, ['#ffffff', '#ffd440', '#8040e0', '#ff7020'], 34 + 14 * n, { sila: 4 + n, g: 3, r: 0.12, zycie: 0.6 }); }); uderzenie(S.C, odcinek(t, a, a + 0.3), 1.3 + 0.3 * n, '#ff8a1c'); }
        if (S.cel) { S.cel.scale.y = S.celSkala * (1 - 0.3 * luk(odcinek(t, 0.63, 0.85)) - 0.35 * luk(odcinek(t, 0.99, 1.4))); S.cel.position.x = S.cel0.x + (t > 0.65 && t < 1.4 ? Math.sin(t * 60) * 0.06 : 0); }
      });
    },

    // ================= LOGOKULFON mamy Ani (2.22) =================
    async jezyk(S) {   // ZAKRĘCENIE JĘZYKIEM: długi język strzela, owija przeciwnika i zakręca nim jak bąkiem
      const r = raz(), roz = kol('#ff5a88'), jasny = kol('#ff9ab8'), P = V(S.a0.x + 0.15 * S.kier, S.A.y - 0.3 * S.skala, S.a0.z + 0.6 * S.skala), m = 0.75 * S.skalaCelu; zbliz();   // P = usta (przód twarzy)
      await graj(1.8, t => {
        const q = gladko(odcinek(t, 0.12, 0.45)) * (1 - gladko(odcinek(t, 1.4, 1.75))), zwoj = S.cel ? gladko(odcinek(t, 0.42, 0.72)) * (1 - gladko(odcinek(t, 1.3, 1.5))) : 0;
        const cel = S.C.clone().addScaledVector(S.D, -m); cel.z += 0.25;
        for (let i = 0; i < 34 * q; i++) { const u = i / 33, a = u * 16 - t * 24, f = 0.22 * Math.sin(u * Math.PI), p = P.clone().lerp(cel, u); klocek(stale, p.x, p.y + Math.sin(a) * f + 0.25 * luk(u), p.z + Math.cos(a) * f, 0.25, 0.17, 0.25, i % 3 ? roz : jasny, 0, 0, Math.sin(a) * 0.4); }
        for (let i = 0; i < 48 * zwoj; i++) { const u = i / 47, a = Math.PI + u * PI2 * 2.5 - t * 14; klocek(stale, S.C.x + Math.cos(a) * m * 1.12, S.C.y - 0.35 + u * 0.8, S.C.z + Math.sin(a) * m * 1.12, 0.24, 0.18, 0.24, i % 4 ? roz : jasny, 0, -a, 0); }
        if (S.cel && t > 0.6) { const o = gladko(odcinek(t, 0.62, 1.6)); S.cel.rotation.y = S.celKat + o * PI2 * 3; S.cel.position.y = S.cel0.y + 0.35 * luk(odcinek(t, 0.62, 1.5)); }
        r('cmok', t > 0.44, () => { T.wstrzas(0.35); T.wybuch(cel, ['#ff9ab8', '#ffffff', '#a0e0ff'], 22, { sila: 2.6, g: 4, r: 0.08, zycie: 0.5 }); }); okrzyk(S, 'BLEEE!', odcinek(t, 0.1, 1.1), 0.12, '#ff80a8');
        r('koniec', t > 1.42, () => T.wybuch(S.C, ['#ffe060', '#ffffff', '#ff9ab8'], 26, { sila: 3.2, g: 0, r: 0.1, zycie: 0.6 }));
      });
    },
    async dmuchanie(S) {   // DMUCHANIE: nadyma policzki i dmucha – smugi i kręciołki wiatru spychają przeciwnika
      const r = raz(), jasne = kol('#ffffff'), nieb = kol('#a8dcff'); zbliz();
      await graj(1.75, (t, dt) => {
        const nadety = gladko(odcinek(t, 0, 0.45)) * (1 - gladko(odcinek(t, 0.5, 1.35))), w = gladko(odcinek(t, 0.48, 0.65)) * (1 - gladko(odcinek(t, 1.3, 1.5))), P = pysk(S);
        S.atak.scale.set(S.atakSkala * (1 + 0.22 * nadety), S.atakSkala * (1 + 0.06 * nadety), S.atakSkala * (1 + 0.15 * nadety)); S.atak.rotation.z = (0.12 * nadety * (t < 0.5 ? 1 : 0) - 0.12 * w) * S.kier;
        if (t < 0.45) for (let i = ile(60, dt); i > 0; i--) { const p = P.clone().add(V(S.D.x * losuj(0.8, 1.8), losuj(-0.8, 0.8), losuj(-0.6, 0.6))); T.dodaj(p, P.clone().sub(p).multiplyScalar(2.6), '#d8f0ff', { r: 0.07, zycie: 0.35 }); }   // wciąga powietrze
        if (w > 0) for (let i = 0; i < 30; i++) { const q = (t * 2.1 + i * 0.137) % 1, s = szer(q), v = ((i * 0.618) % 1 - 0.5) * 2 * s, y = ((i * 0.377) % 1 - 0.5) * 2 * s, p = P.clone().lerp(S.C.clone().addScaledVector(S.D, 0.7), q).addScaledVector(S.B, v); p.y += y; belka(swiecace, p, p.clone().addScaledVector(S.D, 0.45 + 0.7 * q), 0.12 * w * Math.min(1, (1 - q) * 5), i % 2 ? jasne : nieb); }
        for (let n = 0; n < 3; n++) { const q = odcinek(t, 0.55 + n * 0.2, 1.15 + n * 0.2); if (q <= 0 || q >= 1) continue; const c = P.clone().lerp(S.C, q); for (let i = 0; i < 14; i++) { const a = i * 0.55 - t * 16, R = 0.085 * i * (0.5 + 0.6 * q); klocek(swiecace, c.x + Math.cos(a) * R, c.y + Math.sin(a) * R, c.z + 0.6, 0.18, 0.18, 0.18, i % 2 ? jasne : nieb); } }
        okrzyk(S, 'FIUUU!', odcinek(t, 0.5, 1.5), 0.11, '#a8dcff'); r('b', t > 0.95, () => { T.wstrzas(0.45); T.wybuch(S.C, ['#ffffff', '#a8dcff', '#d8f0ff'], 26, { sila: 3.6, g: 0, r: 0.09, zycie: 0.6 }); });
        if (S.cel) { const c = gladko(odcinek(t, 0.8, 1.1)) * (1 - gladko(odcinek(t, 1.4, 1.72))); S.cel.position.x = S.cel0.x + S.D.x * 0.9 * c + 0.04 * Math.sin(t * 50) * c; S.cel.position.z = S.cel0.z + S.D.z * 0.9 * c; S.cel.rotation.z = -0.2 * c * S.kier; }
      });
      function szer(q) { return 0.12 + q * 0.8; }
    },
    async masowanie(S) {   // MASOWANIE: dwie wielkie małpie dłonie ugniatają przeciwnika, aż robi się miękki
      const r = raz(), futro = kol(S.paleta[0]), dlon = kol(S.paleta[1]), m = S.skalaCelu, sc = Array.from({ length: 6 }, (_, i) => ({ x: losuj(-0.9, 0.9), o: 0.5 + i * 0.13 })); zbliz();
      await graj(1.85, t => {
        doskok(S, t, 0, 0.3, 1.45, 1.8, { odstep: 2.2, skok: 0.35 }); const jest = gladko(odcinek(t, 0.25, 0.42)) * (1 - gladko(odcinek(t, 1.4, 1.55))), g = Math.sin(t * 15);
        if (jest > 0) for (const k of [-1, 1]) { const x = S.C.x + k * (0.78 * m - 0.12 * (1 + g * k) + (1 - jest) * 0.8), y = S.C.y + 0.32 * m + 0.2 * g * k, z = S.C.z + 0.75 * m;
          klocek(stale, x + k * 0.36, y + 0.3, z - 0.1, 0.5 * jest, 0.42 * jest, 0.42 * jest, futro, 0, 0, 0.6 * k); klocek(stale, x, y, z, 0.5 * jest, 0.5 * jest, 0.36 * jest, dlon, 0, 0, 0.3 * k);
          for (let i = 0; i < 4; i++) klocek(stale, x - k * (0.3 + 0.05 * g * k), y + 0.2 - i * 0.15, z + 0.12, 0.36 * jest, 0.12 * jest, 0.16 * jest, dlon, 0, 0, 0.25 * g * k); }
        if (S.cel && jest > 0) { S.cel.scale.set(S.celSkala * (1 + 0.1 * g * jest), S.celSkala * (1 - 0.1 * jest - 0.09 * g * jest), S.celSkala); S.cel.rotation.z = 0.08 * g * jest; }
        if (S.cel) sc.forEach(h => { const q = odcinek(t, h.o, h.o + 0.8); if (q > 0 && q < 1) serce(V(S.C.x + h.x + 0.1 * Math.sin(t * 6 + h.x * 9), S.C.y + 0.5 + q * 1.4, S.C.z + 0.75 * m + 0.3), 0.36 * Math.min(1, q * 5) * Math.min(1, (1 - q) * 4), kol('#ff90c0')); });
        r('u', t > 0.45, () => T.wybuch(S.C, ['#ffd0f0', '#ffffff', '#ffe8a0'], 18, { sila: 2, g: -0.5, r: 0.09, zycie: 0.8 }));
      });
    },
    async zabawa(S) {   // ZABAWA: wielka kolorowa piłka odbija się od przeciwnika, wieża z klocków, balony i konfetti – HAHA!
      const r = raz(), balony = Array.from({ length: 7 }, (_, i) => ({ x: losuj(-1.6, 1.6), z: losuj(-0.6, 0.7), o: 0.55 + i * 0.09, k: TECZA[i % 6] })); kamera(0, 0.25, 0.2, 0.25);
      const pilka = (p, R, kat) => { for (let i = 0; i < 6; i++) { const a = kat + i / 6 * PI2; klocek(stale, p.x + Math.cos(a) * R * 0.5, p.y + Math.sin(a) * R * 0.5, p.z, R * 0.95, R * 0.95, R * 1.25, TECZA[i], 0, 0, a); } klocek(stale, p.x, p.y, p.z, R * 0.7, R * 0.7, R * 1.7, kol('#ffffff'), 0, 0, kat); };
      await graj(1.88, (t, dt) => {
        const s = Math.abs(Math.sin(t * 8.4)), f = 1 - gladko(odcinek(t, 1.6, 1.88)); S.atak.position.y = S.a0.y + 0.4 * s * f; S.atak.rotation.z = 0.16 * Math.sin(t * 8.4) * f;
        const glowa = S.C.clone().add(V(-0.35 * S.kier, 0.55 * S.skalaCelu, 0.45)), start = S.A.clone().add(V(0.3 * S.kier, 0.9 * S.skala, 0.4));   // piłka: rzut, trzy odbicia od głowy
        const odb = [0.42, 0.78, 1.12, 1.5]; let p = null; if (t < odb[0]) { const q = odcinek(t, 0.08, odb[0]); p = start.clone().lerp(glowa, q); p.y += 1.1 * luk(q); } else for (let n = 0; n < 3; n++) if (t >= odb[n] && t < odb[n + 1]) { p = glowa.clone(); p.y += (1.15 - 0.15 * n) * luk(odcinek(t, odb[n], odb[n + 1])); }
        if (p) pilka(p.add(V(0, 0.42, 0)), 0.52 * Math.min(1, t * 8), t * 6); else if (t < 1.75) { const q = odcinek(t, 1.5, 1.75), e = glowa.clone().add(V(S.D.x * 2 * q, 0.42 + 1.5 * q, 0)); pilka(e, 0.52 * (1 - q), t * 9); }
        odb.slice(0, 3).forEach((o, n) => { r('p' + n, t > o, () => { T.wstrzas(0.3 + 0.1 * n); T.wybuch(glowa, ['#ff5a6a', '#ffa040', '#ffe860', '#70e080', '#60b0ff', '#c080ff'], 22 + 8 * n, { sila: 3.4 + 0.4 * n, g: 3, r: 0.11, zycie: 0.8 }); }); });
        const nogi = S.C.clone().setY(0); for (let i = 0; i < 10; i++) { const q = gladko(odcinek(t, 0.45 + i * 0.05, 0.65 + i * 0.05)) * f; if (q <= 0) continue; const kol2 = i % 2 ? 1 : -1, pietro = Math.floor(i / 2); klocek(stale, nogi.x + kol2 * (0.95 * S.skalaCelu + 0.1), 0.2 + pietro * 0.36 + (1 - q) * 2, nogi.z + 0.35, 0.34 * q, 0.34 * q, 0.34 * q, TECZA[i % 6], 0, 0.3 * kol2 + pietro * 0.4, 0); }   // dwie wieże z klocków
        for (const b of balony) { const q = odcinek(t, b.o, b.o + 1); if (q <= 0 || q >= 1) continue; const z = Math.min(1, q * 6) * Math.min(1, (1 - q) * 5), x = S.C.x + b.x + 0.15 * Math.sin(t * 5 + b.x * 7), y = 0.5 + q * 2.6; klocek(swiecace, x, y, S.C.z + b.z, 0.4 * z, 0.5 * z, 0.4 * z, b.k); klocek(swiecace, x, y, S.C.z + b.z, 0.52 * z, 0.34 * z, 0.5 * z, b.k); klocek(stale, x, y - 0.5 * z, S.C.z + b.z, 0.03, 0.5 * z, 0.03, kol('#ffffff')); }
        if (t > 0.42 && t < 1.55) for (let i = ile(110, dt); i > 0; i--) T.dodaj(V(S.C.x + losuj(-1.8, 1.8), losuj(2.2, 3.2), S.C.z + losuj(-0.8, 1)), V(losuj(-0.4, 0.4), losuj(-1.6, -0.6), 0), wybierz(['#ff5a6a', '#ffa040', '#ffe860', '#70e080', '#60b0ff', '#c080ff']), { r: losuj(0.06, 0.12), zycie: 1 });
        const n = odcinek(t, 0.7, 1.75); if (n > 0 && n < 1) napis('HAHAHA!', V(S.C.x - S.kier * 0.5, S.C.y + 1.0 * S.skalaCelu + 0.25 * n, S.C.z + 0.3 + 0.7 * S.skalaCelu), 0.13 * Math.min(1, n * 7) * Math.min(1, (1 - n) * 6), kol('#ffe860'), kol('#603080'));
        if (S.cel) { S.cel.rotation.z = 0.14 * Math.sin(t * 20) * (t > 0.42 ? f : 0); S.cel.scale.y = S.celSkala * (1 - 0.16 * odb.slice(0, 3).reduce((q, o) => q + luk(odcinek(t, o, o + 0.2)), 0)); S.cel.rotation.y = S.celKat + gladko(odcinek(t, 1.1, 1.75)) * PI2; }
      });
    }
  };

  // okrzyk leci od pyska w stronę przeciwnika i rośnie
  function okrzyk(S, tekst, q, sk, barwa) { if (q <= 0 || q >= 1) return; const p = S.A.clone().lerp(S.C, 0.12 + 0.5 * gladko(q)); napis(tekst, V(p.x, S.A.y + 1.15 * S.skala - 0.1 * q, p.z + 0.6), sk * (0.6 + 0.6 * q) * Math.min(1, q * 8) * Math.min(1, (1 - q) * 6), kol(barwa)); }
  // wystraszony przeciwnik cofa się i kuli
  function cofnij(S, t) { if (!S.cel) return; const q = gladko(odcinek(t, 0.45, 0.65)) * (1 - gladko(odcinek(t, 0.95, 1.18))); S.cel.position.set(S.cel0.x + S.D.x * 0.4 * q + 0.05 * Math.sin(t * 55) * q, S.cel0.y, S.cel0.z + S.D.z * 0.4 * q); S.cel.scale.y = S.celSkala * (1 - 0.18 * q); }
}
// gdy ruch nie ma animacji (np. brat gra nowszą wersją): najbliższy ruch tego samego typu
export const ZASTEPCZY = { 'OGIEŃ': 'iskierka', 'WODA': 'babelki', 'TRAWA': 'liscie', 'LATAJĄCY': 'skrzydlo', 'ROBAL': 'ukaszenie', 'ZIEMNY': 'grudka', 'KAMIEŃ': 'kamyk', 'LÓD': 'szron', 'MROK': 'cien', 'WRÓŻKA': 'blask', 'SMOK': 'smoczy', 'NORMALNY': 'szarza' };
