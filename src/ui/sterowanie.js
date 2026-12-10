// =====================================================================
// STEROWANIE – klawiatura i przyciski dotykowe zamieniane na „przyciski konsoli”.
// Klawisze jak w części 1: strzałki/WASD, A = spacja/Z, B = X/Esc/Backspace, START = Enter.
// =====================================================================
import { Dzwiek } from '../dzwiek.js';

const MAPA = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  Space: 'a', KeyZ: 'a', KeyX: 'b', Escape: 'b', Backspace: 'b', Enter: 'start', KeyM: 'cisza', KeyF: 'fps',
  KeyQ: 'emo', KeyG: 'bog', KeyU: 'ukryj', KeyP: 'panel', KeyO: 'obowiazki', KeyT: 'czat', KeyL: 'leczenie',   // Q – pomachaj; G, U, P – tylko tata; O – obowiązki; T – czat; L – leczenie MILUCHEM / CHRUMASEM
  Digit0: 'k0', Digit1: 'k1', Digit2: 'k2', Digit3: 'k3', Digit4: 'k4', Digit5: 'k5', Digit6: 'k6', Digit7: 'k7', Digit8: 'k8', Digit9: 'k9' };   // tata w podglądzie: oczami gracza 1–9, 0 – swobodnie
const KIERUNKI = ['up', 'down', 'left', 'right'];

export const Sterowanie = {
  trzymane: [],          // kierunki trzymane teraz (ostatni = najważniejszy)
  wcisniete: new Set(),  // przyciski wciśnięte od ostatniego sprawdzenia
  sluchacze: [],
  wcisnij(k) {
    Dzwiek.odblokuj();
    if (KIERUNKI.includes(k) && !this.trzymane.includes(k)) this.trzymane.push(k);
    this.wcisniete.add(k);
    for (const f of this.sluchacze) f(k);
  },
  pusc(k) { this.trzymane = this.trzymane.filter(x => x !== k); },
  wez(k) { if (this.wcisniete.has(k)) { this.wcisniete.delete(k); return true; } return false; },
  kierunek() { return this.trzymane[this.trzymane.length - 1] || null; },
  wyczysc() { this.wcisniete.clear(); },
  podlacz() {
    addEventListener('keydown', e => {
      if (e.target.tagName === 'INPUT') return;
      const k = MAPA[e.code]; if (!k) return;
      e.preventDefault();
      if (e.repeat && !KIERUNKI.includes(k)) return;
      this.wcisnij(k);
    });
    addEventListener('keyup', e => { const k = MAPA[e.code]; if (k) this.pusc(k); });
    addEventListener('blur', () => { this.trzymane = []; });
    document.querySelectorAll('[data-k]').forEach(b => {
      const k = b.dataset.k;
      b.addEventListener('pointerdown', e => { e.preventDefault(); this.wcisnij(k); b.classList.add('wcisniety'); });
      const pusc = () => { this.pusc(k); b.classList.remove('wcisniety'); };
      for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, pusc);
    });
  }
};
