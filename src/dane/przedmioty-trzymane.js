// =====================================================================
// LINA AWARYJNA i PRZEDMIOTY TRZYMANE przez Kulfony. Same dane.
//
// ucieczka: true  – lina: wyprowadza z jaskini, wieży itp. (zasady: src/logika/lina.js)
// trzymany: {…}   – Kulfon może to trzymać (jeden Kulfon = jeden przedmiot). Możliwe bonusy:
//   atk, obr, szyb – mnożnik statystyki (1.15 = o 15% więcej)
//   pd             – mnożnik zdobywanego doświadczenia
//   coTure         – co turę walki leczy taką część wszystkich PŻ (1/16)
//   ratuje         – raz na walkę cios, który by go powalił, zostawia mu 1 PŻ
// Nowy przedmiot = nowy wpis tutaj; nic więcej nie trzeba zmieniać.
// od = flaga, po której towar pojawia się w sklepach; cena 0 = nie do kupienia.
// =====================================================================
export const LINA_I_TRZYMANE = {
  lina: { nazwa: 'LINA AWARYJNA', ikona: '🪢', cena: 300, ucieczka: true, od: 'tratwa', opis: 'Szybko wyprowadza na zewnątrz z jaskini, wieży albo laboratorium. Działa raz.' },
  opaska: { nazwa: 'CZERWONA OPASKA', ikona: '🎀', cena: 1500, od: 'odznaka_klosa', trzymany: { atk: 1.15 }, opis: 'Do trzymania. ATAK Kulfona większy o 15%.' },
  tarcza: { nazwa: 'DREWNIANA TARCZA', ikona: '🛡️', cena: 1500, od: 'odznaka_kamienia', trzymany: { obr: 1.15 }, opis: 'Do trzymania. OBRONA Kulfona większa o 15%.' },
  trampki: { nazwa: 'SZYBKIE TRAMPKI', ikona: '👟', cena: 1500, od: 'odznaka_fali', trzymany: { szyb: 1.2 }, opis: 'Do trzymania. SZYBKOŚĆ Kulfona większa o 20%.' },
  termos: { nazwa: 'TERMOS Z ZUPĄ', ikona: '🍲', cena: 2500, od: 'odznaka_wiatru', trzymany: { coTure: 1 / 16 }, opis: 'Do trzymania. Co turę walki Kulfon odzyskuje trochę PŻ.' },
  ksiazka: { nazwa: 'MĄDRA KSIĄŻKA', ikona: '📘', cena: 4000, od: 'odznaka_metropolii', trzymany: { pd: 1.5 }, opis: 'Do trzymania. Kulfon zdobywa o połowę więcej doświadczenia.' },
  koniczyna: { nazwa: 'CZTEROLISTNA KONICZYNA', ikona: '🍀', cena: 0, trzymany: { ratuje: true }, opis: 'Do trzymania. Raz na walkę ratuje Kulfona przed zemdleniem (zostaje mu 1 PŻ).' }
};
