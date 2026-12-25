// =====================================================================
// STEROWANIE – klawiatura, pad i przyciski dotykowe zamieniane na „przyciski konsoli”; do tego chodzenie za myszką.
// Klawisze jak w części 1: strzałki/WASD, A = spacja/Z, B = X/Esc/Backspace, START = Enter.
// =====================================================================
import { Dzwiek } from '../dzwiek.js';
import { kierunekGalki } from '../logika/galka.js';

const MAPA = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  Space: 'a', KeyZ: 'a', KeyX: 'b', Escape: 'b', Backspace: 'b', Enter: 'start', KeyM: 'cisza', KeyF: 'fps',
  KeyQ: 'emo', KeyG: 'bog', KeyU: 'ukryj', KeyP: 'panel', KeyO: 'obowiazki', KeyT: 'czat', KeyL: 'leczenie',   // Q – pomachaj; G, U, P – tylko tata; O – obowiązki; T – czat; L – leczenie MILUCHEM / CHRUMASEM
  Digit0: 'k0', Digit1: 'k1', Digit2: 'k2', Digit3: 'k3', Digit4: 'k4', Digit5: 'k5', Digit6: 'k6', Digit7: 'k7', Digit8: 'k8', Digit9: 'k9' };   // tata w podglądzie: oczami gracza 1–9, 0 – swobodnie
const KIERUNKI = ['up', 'down', 'left', 'right'];

// Safari na iPhonie przy przytrzymaniu pokazuje lupę, a przy przesunięciu od brzegu cofa stronę – na przyciskach gry to wyłączamy.
const bezGestow = e => e.addEventListener('touchstart', ev => ev.preventDefault(), { passive: false });

export const Sterowanie = {
  trzymane: [],          // kierunki trzymane teraz (ostatni = najważniejszy)
  wcisniete: new Set(),  // przyciski wciśnięte od ostatniego sprawdzenia
  sluchacze: [],
  mysz: null,            // { x, y } – gdzie na ekranie gry jest kursor (od -1 do 1), dopóki trzymamy lewy przycisk myszy
  wcisnij(k) {
    Dzwiek.odblokuj();
    if (KIERUNKI.includes(k) && !this.trzymane.includes(k)) this.trzymane.push(k);
    this.wcisniete.add(k);
    for (const f of this.sluchacze) f(k);
  },
  pusc(k) { this.trzymane = this.trzymane.filter(x => x !== k); },
  klik: null,            // { x, y } – świeże wciśnięcie przycisku myszy, którego gra jeszcze nie obsłużyła
  wez(k) { if (this.wcisniete.has(k)) { this.wcisniete.delete(k); return true; } return false; },
  kierunek() { return this.trzymane[this.trzymane.length - 1] || null; },
  // drugi kierunek, gdy gałka jest wychylona na ukos (klawiatura, pad i myszka mają tylko cztery kierunki)
  galka: null,           // { kier, ukos } – dokąd wychylona jest gałka na telefonie
  ukos(kier) { return this.galka && this.galka.kier === kier ? this.galka.ukos : null; },
  wezKierunki() { for (const k of KIERUNKI) this.wcisniete.delete(k); },
  wezKlik() { const k = this.klik; this.klik = null; return k; },
  wyczysc() { this.wcisniete.clear(); this.klik = null; },
  podlacz() {
    addEventListener('keydown', e => {
      if (e.target.tagName === 'INPUT') return;
      const k = MAPA[e.code]; if (!k) return;
      e.preventDefault();
      if (e.repeat && !KIERUNKI.includes(k)) return;
      this.wcisnij(k);
    });
    addEventListener('keyup', e => { const k = MAPA[e.code]; if (k) this.pusc(k); });
    addEventListener('blur', () => { this.trzymane = []; this.mysz = null; if (this.puscGalke) this.puscGalke(); });
    // Telefony włączają dźwięk dopiero, gdy palec ODERWIE się od ekranu – samo dotknięcie (pointerdown) im nie wystarcza.
    addEventListener('pointerup', () => Dzwiek.odblokuj());
    addEventListener('gamepadconnected', () => this.pad());
    document.querySelectorAll('[data-k]').forEach(b => {
      const k = b.dataset.k;
      b.addEventListener('pointerdown', e => { e.preventDefault(); this.wcisnij(k); b.classList.add('wcisniety'); });
      const pusc = () => { this.pusc(k); b.classList.remove('wcisniety'); };
      for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, pusc);
      bezGestow(b);
    });
  },

  // GAŁKA (kółko na telefonie). Palec może się ślizgać bez odrywania – także poza kółko – a postać
  // skręca od razu za nim. Główny kierunek trafia do „trzymanych” jak strzałka z klawiatury, więc gałka
  // działa też w menu; drugi kierunek (na ukos) gra bierze z ukos().
  podlaczGalke(kolo) {
    const kulka = kolo.querySelector('.galka-kulka');
    let palec = null, budzik = 0;
    const powtarzaj = ms => { budzik = setTimeout(() => { if (!this.galka) return; this.wcisniete.add(this.galka.kier); powtarzaj(150); }, ms); };   // przytrzymana gałka przewija długie listy
    const ustaw = nowy => {
      const stary = this.galka; this.galka = nowy;
      if ((stary && stary.kier) === (nowy && nowy.kier)) return;
      clearTimeout(budzik);
      if (nowy) { this.wcisnij(nowy.kier); powtarzaj(420); }
      if (stary) this.pusc(stary.kier);
    };
    const ruch = e => {
      const r = kolo.getBoundingClientRect(), R = r.width / 2;
      let x = (e.clientX - r.left) / R - 1, y = (e.clientY - r.top) / R - 1; const l = Math.hypot(x, y);
      if (l > 1) { x /= l; y /= l; }   // kulka nie wyjeżdża poza kółko, ale kierunek liczymy dalej
      kulka.style.transform = `translate(${x * R * 0.6}px, ${y * R * 0.6}px)`;
      ustaw(kierunekGalki(x, y, this.galka));
    };
    this.puscGalke = () => { palec = null; ustaw(null); kulka.style.transform = ''; kolo.classList.remove('wcisniety'); };
    kolo.addEventListener('pointerdown', e => {
      if (palec !== null) return;
      e.preventDefault(); palec = e.pointerId; kolo.setPointerCapture(palec);   // palec „należy” do gałki, dopóki się nie oderwie
      kolo.classList.add('wcisniety'); Dzwiek.odblokuj(); ruch(e);
    });
    kolo.addEventListener('pointermove', e => { if (e.pointerId === palec) ruch(e); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) kolo.addEventListener(ev, e => { if (e.pointerId === palec) this.puscGalke(); });
    bezGestow(kolo);
  },

  // MYSZKA – wciśnij i trzymaj lewy przycisk na ekranie gry, a postać idzie w stronę kursora.
  // Tu tylko zapamiętujemy, gdzie jest kursor; kierunek wylicza src/logika/myszka.js przed każdym krokiem.
  // Reagujemy tylko na myszkę: palec ma na ekranie swoją gałkę.
  podlaczMysz(ekran) {
    const zapisz = e => {
      const r = ekran.getBoundingClientRect(); if (!r.width || !r.height) return;
      this.mysz = { x: (e.clientX - r.left) / r.width * 2 - 1, y: 1 - (e.clientY - r.top) / r.height * 2 };   // układ grafiki 3D: środek = 0, góra = +1
    };
    ekran.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      Dzwiek.odblokuj();
      ekran.setPointerCapture(e.pointerId);   // kursor „należy” do ekranu gry, także gdy wyjedzie poza jego brzeg
      zapisz(e); this.klik = this.mysz;
    });
    ekran.addEventListener('pointermove', e => { if (!this.mysz || e.pointerType !== 'mouse') return; if (e.buttons & 1) zapisz(e); else this.mysz = null; });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) ekran.addEventListener(ev, () => { this.mysz = null; });
  },

  // PAD DO GRY (2.15.2) – przeglądarka podaje stan pada (Gamepad API); sprawdzamy go co klatkę
  // i zamieniamy na te same „przyciski konsoli” co klawiatura. Układ „standard” (Xbox/PlayStation):
  // 0 = A (dół), 1 = B (prawo), 9 = START, 12–15 = krzyżak; lewa gałka też chodzi.
  pad() {
    if (this.padDziala) return; this.padDziala = true;
    const PRZYCISKI = { 0: 'a', 1: 'b', 2: 'b', 3: 'leczenie', 9: 'start', 8: 'start', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };
    let bylo = new Set();
    const krok = () => {
      const pady = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
      if (!pady.length) { for (const k of bylo) this.pusc(k); bylo = new Set(); this.padDziala = false; return; }   // pad odłączony – czekamy na gamepadconnected
      const teraz = new Set();
      for (const p of pady) {
        p.buttons.forEach((b, i) => { if ((b.pressed || b.value > 0.5) && PRZYCISKI[i]) teraz.add(PRZYCISKI[i]); });
        const [x = 0, y = 0] = p.axes;
        if (Math.abs(x) > 0.5 || Math.abs(y) > 0.5) teraz.add(Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'down' : 'up'));
      }
      for (const k of teraz) if (!bylo.has(k)) this.wcisnij(k);
      for (const k of bylo) if (!teraz.has(k)) this.pusc(k);
      bylo = teraz;
      requestAnimationFrame(krok);
    };
    requestAnimationFrame(krok);
  }
};
