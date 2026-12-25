// =====================================================================
// PEŁNY EKRAN na telefonie i tablecie – bez pasków przeglądarki.
//  • Android, iPad: przeglądarka ma do tego polecenie (Fullscreen API). Wolno je wydać tylko
//    w odpowiedzi na dotknięcie, dlatego włączamy pełny ekran przy pierwszym stuknięciu w grę.
//  • iPhone: Safari nie ma tego polecenia (stan na grudzień 2026, WebKit bug 206854). Pełny ekran daje tam
//    dodanie gry do ekranu głównego – instrukcję pokazuje main.js → pelnyEkran().
// =====================================================================
const dok = document, strona = dok.documentElement;
const dotykowy = () => matchMedia('(pointer: coarse)').matches;
const wlacz = strona.requestFullscreen || strona.webkitRequestFullscreen;
const wylacz = dok.exitFullscreen || dok.webkitExitFullscreen;
const wlaczony = () => !!(dok.fullscreenElement || dok.webkitFullscreenElement);
// uruchomiona ikoną z ekranu głównego – pasków już nie ma
const jakoAplikacja = () => navigator.standalone === true || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;

export const PelnyEkran = {
  mozna: () => !!wlacz && !!(dok.fullscreenEnabled || dok.webkitFullscreenEnabled),
  potrzebny: () => dotykowy() && (wlaczony() || !jakoAplikacja()),
  // Zwraca true, gdy się udało. Odmowa przeglądarki nie może zatrzymać gry.
  async przelacz() {
    try { await (wlaczony() ? wylacz.call(dok) : wlacz.call(strona, { navigationUI: 'hide' })); return true; } catch (e) { console.warn('Pełny ekran:', e.message); return false; }
  },
  podlacz(przycisk, poKliknieciu) {
    const odswiez = () => { przycisk.hidden = !dotykowy() || wlaczony() || jakoAplikacja(); przycisk.classList.toggle('instrukcja', !this.mozna()); };
    przycisk.addEventListener('click', poKliknieciu);
    for (const ev of ['fullscreenchange', 'webkitfullscreenchange']) dok.addEventListener(ev, odswiez);
    matchMedia('(pointer: coarse)').addEventListener('change', odswiez);
    odswiez();
    // Android: pierwsze stuknięcie w grę włącza pełny ekran samo (kilka prób, bo przeglądarka może odmówić przy przesunięciu palca).
    // Kto potem z niego wyjdzie, ma przycisk. Na iPadzie tylko przycisk: tam Safari kończy pełny ekran przy pociągnięciu palcem w dół.
    const apple = 'standalone' in navigator; let proby = 5;
    if (this.mozna() && !apple) {
      const sam = async e => {
        if (!dotykowy() || jakoAplikacja() || przycisk.contains(e.target)) return;
        if (!wlaczony()) await this.przelacz();
        if (wlaczony() || --proby <= 0) dok.removeEventListener('pointerup', sam);
      };
      dok.addEventListener('pointerup', sam);
    }
  }
};
