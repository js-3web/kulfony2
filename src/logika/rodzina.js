// =====================================================================
// RODZINA – obowiązki, nagrody i prezenty od taty (czysta logika, bez sieci).
//
// Skąd to się bierze: w części 1 tata potwierdza obowiązki chłopców w panelu,
// a gra zamienia je na bonusy. Od wersji 2.11 to samo działa w KULFONACH 2.
// Obowiązek zgłasza się raz, ale każda część gry wypłaca nagrodę OSOBNO –
// to dwie osobne historie (decyzja taty z 9.12.2026).
//
// Prezent (wiersz z tabeli k2_prezenty albo wiadomość „na żywo”) ma postać
//   { kind: 'przedmiot'|'kulfon'|'walka'|'wiadomosc'|'teleport'|'leczenie'|'dziki'|'postep', payload: {...} }
// ('postep' – tylko część 2: tata zalicza synowi krok fabuły, na którym ten utknął; patrz podpowiedzi.js)
// – tak samo jak w części 1. prezentRodziny() zamienia go na zmiany w grze
// i zwraca, co gra ma jeszcze pokazać (teksty, walkę, dzikiego Kulfona, przeniesienie).
// =====================================================================
import { GATUNKI, PRZEDMIOTY } from '../dane/kulfony.js';
import { MAPY } from '../dane/mapy.js';
import { stworzKulfona, wylecz } from './kulfon.js';
import { naprawPostep } from './podpowiedzi.js';

const dodaj = (G, id, ile) => { G.plecak[id] = Math.min(999, (G.plecak[id] || 0) + ile); };
const dodajKD = (G, ile) => { G.kd = Math.min(999999, G.kd + ile); };

// ---------------------------------------------------------------- obowiązki
// Mały bonus za potwierdzony obowiązek – jak w części 1 (tam „kula” = 1 SUPERKULA + 100 KD, decyzja Jarka 5.12)
export const BONUS = {
  kula: ['SUPERKULA i 100 KD', G => { dodaj(G, 'superkula', 1); dodajKD(G, 100); }],
  mikstura: ['MIKSTURA', G => dodaj(G, 'mikstura', 1)],
  kd: ['100 KD', G => dodajKD(G, 100)]
};
export function nagrodaObowiazku(G, bonus, nazwa) {
  const [opis, daj] = BONUS[bonus] || BONUS.kula; daj(G);
  return ['TATA JAREK potwierdził: „' + nazwa + '”!', 'Bonus: +1 ' + opis + '. Brawo!'];
}
// Duża nagroda za tydzień (≥ 80% punktów) – jak w części 1
export function nagrodaTygodnia(G, procent) {
  dodaj(G, 'kula', 5); dodaj(G, 'mikstura', 3); dodajKD(G, 1000);
  return ['SUPER TYDZIEŃ! Wykonane obowiązki: ' + procent + '%!', 'DUŻA NAGRODA: 5× KULFOKULA, 3× MIKSTURA i 1000 KD!',
    'A w prawdziwym świecie… TATA JAREK ma dla ciebie 5 MINUT TELEFONU!', 'Idź do taty i pokaż mu ten ekran!'];
}
// Dzień tygodnia w Polsce: 1 = poniedziałek … 7 = niedziela (komputer może mieć inną strefę)
export function dzisiajPL(teraz = new Date()) { return teraz.toLocaleDateString('sv-SE', { timeZone: 'Europe/Warsaw' }); }
export function dzienTygodnia(teraz = new Date()) { const d = new Date(dzisiajPL(teraz) + 'T12:00:00'); return d.getDay() || 7; }
// Opis stanu obowiązku na ekranie OBOWIĄZKI
export function stanObowiazku(ob, log, dzien) {
  if (!ob.days.includes(dzien)) return 'dziś wolne';
  if (!log) return 'zrobione? naciśnij A';
  return { zgloszone: 'czeka na tatę', potwierdzone: 'zaliczone! ✔', odrzucone: 'niezaliczone ✖' }[log.status] || log.status;
}

// ---------------------------------------------------------------- walka z tatą
// Drużyna taty: Kulfony z Zarzecza (PUSZEK – bo to pies taty z dzieciństwa)
export const PULA_TATY = ['puszek', 'gackor', 'zarogad', 'pingwinor', 'kozioron', 'elfira'];
export const TRUDNOSCI = ['ŁATWA', 'TRUDNA', 'SUPER TATA'];
export const poziomGracza = G => (G.druzyna || []).reduce((m, k) => Math.max(m, k.lvl || 1), 5);
export function walkaTaty(poziom, trudnosc) {
  const [n, lvl] = trudnosc === 0 ? [2, Math.max(2, poziom - 2)] : trudnosc === 1 ? [3, poziom + 3] : [6, poziom + 12];
  return { team: PULA_TATY.slice(0, n).map(id => [id, Math.min(100, lvl)]), money: trudnosc === 2 ? 2000 : 300,
    text: trudnosc === 2 ? 'TATA JAREK: Czas na SUPERKULFONY taty! Hehe!' : 'TATA JAREK: Sprawdźmy, czego się nauczyłeś!' };
}
// Trener „TATA JAREK” dla walki: gatunki z części 1 (wysłane z jej panelu) zamieniamy na Kulfony z Zarzecza
export function trenerTaty(p) {
  const team = (p.team || []).slice(0, 6).map(([id, l], i) => [GATUNKI[id] ? id : PULA_TATY[i % PULA_TATY.length], Math.max(2, Math.min(100, l | 0 || 5))]);
  return { imie: 'TATA JAREK', przyjazny: true, kd: Math.max(0, Math.min(5000, p.money | 0 || 300)), druzyna: team,
    przegrana: ['TATA JAREK: No proszę! Pokonałeś tatę!', 'Jestem z ciebie dumny, mistrzu!'], wygrana: ['TATA JAREK: Hehe! Potrenuj jeszcze trochę!'] };
}

// ---------------------------------------------------------------- prezenty
// Zwraca { linie: [...], walka?, dziki?, teleport?, leczenie? } albo null (nieznany prezent)
export function prezentRodziny(G, g) {
  const p = g.payload || {}, od = p.from || 'TATA JAREK';
  if (g.kind === 'przedmiot') {
    const n = Math.max(1, Math.min(999999, p.n | 0 || 1));
    if (p.id === 'kd') { dodajKD(G, n); return { linie: ['Przesyłka! Nadawca: ' + od + '.', 'W środku: ' + n + ' KD!'] }; }
    if (!PRZEDMIOTY[p.id] || PRZEDMIOTY[p.id].jedyna) return null;   // STAROŻYTNA KULFOKULA jest tylko od babci Joli
    dodaj(G, p.id, Math.min(99, n));
    return { linie: ['Przesyłka! Nadawca: ' + od + '.', 'W środku: ' + Math.min(99, n) + '× ' + PRZEDMIOTY[p.id].nazwa + '!'] };
  }
  if (g.kind === 'kulfon') {
    const id = p.id || (p.mon && p.mon.id), lvl = Math.max(1, Math.min(100, (p.lvl || (p.mon && p.mon.lvl)) | 0 || 5));
    if (!GATUNKI[id]) {   // Kulfon z części 1 – w Zarzeczu takiego nie ma
      dodaj(G, 'superkula', 3);
      return { linie: [od + ' przysyła Kulfona z dawnej krainy… ale on nie mieszka w Zarzeczu.', 'W zamian w paczce są 3 SUPERKULE!'] };
    }
    const k = stworzKulfona(id, lvl); G.widziane[id] = 1; G.zlapane[id] = 1;
    if (G.druzyna.length < 6) G.druzyna.push(k); else G.skrzynka.push(k);
    return { linie: [od + ' przysyła ci Kulfona!', 'Do drużyny dołącza ' + k.nazwa + ' (poziom ' + k.lvl + ')!' + (G.druzyna.includes(k) ? '' : ' Trafia do SKRZYNKI.')] };
  }
  if (g.kind === 'wiadomosc') return { linie: ['Wiadomość od TATY JARKA:', String(p.text || '').slice(0, 200)] };
  if (g.kind === 'leczenie') { for (const m of G.druzyna) wylecz(m); return { linie: ['TATA JAREK leczy twoje Kulfony! Są w pełni sił!'], leczenie: true }; }
  if (g.kind === 'teleport') {
    if (!MAPY[p.map]) return null;   // mapa z części 1 – nic nie robimy
    return { linie: ['TATA JAREK cię przywołuje! Wszystko wiruje…'], teleport: { mapa: p.map, x: p.x | 0, y: p.y | 0, kier: p.dir || 'down' } };
  }
  if (g.kind === 'dziki') {
    if (!GATUNKI[p.id]) return null;
    G.widziane[p.id] = 1;
    const k = stworzKulfona(p.id, Math.max(2, Math.min(100, p.lvl | 0 || 5)));
    return { linie: ['Coś szeleści w pobliżu… To dziki ' + k.nazwa + '!', 'Zesłał go TATA JAREK. Spróbuj go złapać!'], dziki: k };
  }
  if (g.kind === 'postep') {
    const r = naprawPostep(G, p.krok | 0);
    return r || { linie: ['TATA JAREK chciał ci pomóc w wyprawie, ale ten krok masz już za sobą!'] };
  }
  if (g.kind === 'walka' && Array.isArray(p.team) && p.team.length) {
    return { linie: ['Nagle słychać kroki… To TATA JAREK!', String(p.text || 'TATA JAREK: Sprawdźmy, czego się nauczyłeś!').slice(0, 200)], walka: trenerTaty(p) };
  }
  return null;
}

// Krótki opis zapisu syna dla taty (START → PANEL TATY → STAN CHŁOPCÓW)
export function opisZapisu(imie, G, mapy = MAPY) {
  if (!G) return imie + ': jeszcze nie grał w KULFONY 2.';
  const odz = Object.keys(G.flagi || {}).filter(f => f.startsWith('odznaka_')).length, t = Math.floor((G.czasGry || 0) / 60);
  const druzyna = (G.druzyna || []).map(k => (GATUNKI[k.id] ? GATUNKI[k.id].nazwa : k.id) + ' ' + k.lvl).join(', ') || '—';
  return imie + ': ' + (mapy[G.mapa] ? mapy[G.mapa].nazwa : G.mapa) + ' · odznaki ' + odz + '/8 · ' + (G.kd || 0) + ' KD · ' + Math.floor(t / 60) + ' h ' + t % 60 + ' min · ' + druzyna;
}
