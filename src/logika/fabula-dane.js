// Stałe fabuły etapu 1 (osobny plik, żeby walidator map mógł je czytać bez reszty gry).
export const STARTERY = ['zarus', 'wydrus', 'mchus'];
export const POZIOM_STARTERA = 5;
export const ETAP = 9;   // ostatni gotowy rozdział Zarzecza
// Kulfony, które gracz dostaje w fabule (prezenty), oraz te z rozdziałów, których jeszcze nie ma w grze
// (walidator map nie zgłasza ich jako „nie do zdobycia”; lista maleje z każdym rozdziałem).
export const PREZENTY_FABULY = ['puszek', 'czikulinda'];   // po finale Ligi: PUSZEK od taty, CZIKULINDA od policji
export const JESZCZE_NIEDOSTEPNE = [];
