// =====================================================================
// WYDARZENIA ŚWIATA włączane przez tatę (jak w części 1, ale osobna tabela k2_wydarzenia):
//   xp2     – podwójne PD za wygrane walki
//   rzadkie – „deszcz rzadkich Kulfonów”: w trawie częściej wyskakują rzadkie gatunki
// Trzymamy tu tylko czas końca (ms). Gra ustawia go po wczytaniu z serwera.
// =====================================================================
export const WYDARZENIA = { xp2: 0, rzadkie: 0 };
export const aktywne = (klucz, teraz = Date.now()) => (WYDARZENIA[klucz] || 0) > teraz;
export function ustawWydarzenia(lista) {   // lista wierszy z bazy: [{ key, until }]
  WYDARZENIA.xp2 = 0; WYDARZENIA.rzadkie = 0;
  for (const w of lista || []) if (w.key in WYDARZENIA) WYDARZENIA[w.key] = Date.parse(w.until) || 0;
}
