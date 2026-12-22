// =====================================================================
// SCHOWKI – ukryte przedmioty do znalezienia: w szafach, na półkach, pod
// łóżkami, kamieniami i za dziwnymi drzewami. Same dane.
//
// Klucz „x,y” wskazuje kafel, który JUŻ jest na mapie i blokuje drogę (szafa,
// kamień, drzewo…). Dzięki temu schowek nie zmienia mapy i nikt nie utknie
// w starym zapisie. Pilnuje tego tests/walidator-map.mjs.
//
// Wpis: [id, przedmiot, ile] albo [id, 'kd', ile] (monety).
// id trafia do zapisu gracza jako flaga „skarb_<id>”, więc raz nadanego NIE zmieniamy
// (współrzędne wolno – np. gdy drzewo zostanie przesunięte).
// =====================================================================
const S = {
  // --- Kulfonowo i Radzyniowo
  dom_gracza: { '1,1': ['dom_szafa', 'kula', 2], '7,1': ['dom_lozko', 'kd', 50] },
  kulfonowo: { '17,0': ['kulfonowo_drzewo', 'mikstura', 1], '19,15': ['kulfonowo_staw', 'kd', 100] },
  lab: { '9,1': ['lab_polka', 'kula', 1] },
  kulfocentrum: { '9,4': ['kulfocentrum_kwiat', 'mikstura', 1] },
  droga: { '12,2': ['droga_drzewo', 'kula', 3], '30,10': ['droga_kamien', 'kd', 150] },
  radzyniowo: { '20,15': ['radzyniowo_kamien', 'kula', 2], '12,0': ['radzyniowo_drzewo', 'kd', 100] },
  dom_babci: { '1,1': ['babcia_kuchnia', 'pierog', 2], '4,1': ['babcia_szafa', 'kd', 80] },
  warsztat: { '9,6': ['warsztat_szafa', 'mikstura', 2], '2,3': ['warsztat_szafka', 'kula', 2] },
  sklepik: { '6,4': ['sklepik_kwiat', 'kd', 50] },
  // --- Zarzecze: rozdziały 1–4
  trzcinowy: { '13,0': ['trzcinowy_drzewo', 'kula', 3], '31,9': ['trzcinowy_wschod', 'mikstura', 2] },
  zbozyce: { '27,9': ['zbozyce_drzewo', 'kd', 200], '0,14': ['zbozyce_zachod', 'mikstura', 2] },
  zagroda: { '9,5': ['zagroda_kwiat', 'mikstura', 1] },
  wawoz: { '16,4': ['wawoz_kamien', 'kd', 200], '7,12': ['wawoz_kamien2', 'kula', 3], '9,17': ['wawoz_kamien3', 'mikstura', 2], '8,8': ['wawoz_skala', 'supermikstura', 1] },
  skalkowo: { '18,4': ['skalkowo_kamien', 'kd', 200], '19,10': ['skalkowo_kamien2', 'mikstura', 2] },
  dom_skalkowo: { '1,1': ['skalkowo_szafa', 'supermikstura', 1] },
  kopalnia: { '3,3': ['kopalnia_skala', 'supermikstura', 1] },
  warzywniak: { '6,4': ['warzywniak_kwiat', 'marchewka', 1] },
  nadmorski: { '14,4': ['nadmorski_kamien', 'kula', 5], '10,10': ['nadmorski_plaza', 'kd', 250], '30,10': ['nadmorski_plaza2', 'mikstura', 2] },
  chrumasowa_sciezka: { '7,9': ['chrumasowa_drzewo', 'kula', 5] },
  legowisko: { '6,1': ['legowisko_drzewo', 'kd', 300] },
  portowo: { '10,0': ['portowo_drzewo', 'kula', 5] },
  dom_rybaka: { '2,1': ['rybak_szafa', 'supermikstura', 1], '7,1': ['rybak_lozko', 'kd', 150] },
  przystan: { '6,1': ['przystan_szafa', 'ozywiacz', 1] },
  rejs: { '7,3': ['rejs_skala', 'kd', 300] },
  wyspa: { '21,2': ['wyspa_drzewo', 'superkula', 2], '29,5': ['wyspa_wschod', 'mikstura', 3] },
  stacja: { '9,1': ['stacja_polka', 'supermikstura', 1] },
  latarnia: { '7,1': ['latarnia_polka', 'kula', 5] },
  // --- Hrubieszawa
  szosa: { '3,9': ['szosa_drzewo', 'superkula', 1], '13,11': ['szosa_drzewo2', 'kd', 300] },
  srodmiescie: { '0,11': ['srodmiescie_drzewo', 'kd', 300] },
  park: { '12,5': ['park_drzewo', 'supermikstura', 2], '23,11': ['park_drzewo2', 'superkula', 2], '2,7': ['park_drzewo3', 'kd', 300] },
  fabryczna: { '25,10': ['fabryczna_drzewo', 'ozywiacz', 1] },
  galeria: { '1,1': ['galeria_polka', 'superkula', 1] },
  recepcja: { '1,1': ['recepcja_kwiat', 'kd', 250] },
  lab1: { '11,1': ['lab1_polka', 'supermikstura', 1] },
  lab2: { '5,3': ['lab2_polka', 'ozywiacz', 1] },
  // --- Wulkanowo i Mroźnica
  pustkowia: { '3,7': ['pustkowia_skala', 'supermikstura', 2], '16,21': ['pustkowia_skala2', 'kd', 400] },
  wulkanowo: { '18,0': ['wulkanowo_skala', 'superkula', 2] },
  dom_wulkanowo: { '1,1': ['wulkanowo_szafa', 'megamikstura', 1] },
  kuznia: { '3,1': ['kuznia_stol', 'supermikstura', 2] },
  kaldera: { '9,12': ['kaldera_skala', 'ozywiacz', 1] },
  przelecz: { '10,7': ['przelecz_drzewo', 'supermikstura', 2] },
  mroznica: { '7,0': ['mroznica_drzewo', 'superkula', 2] },
  dom_pasterza: { '2,1': ['pasterz_szafa', 'megamikstura', 1], '7,1': ['pasterz_lozko', 'kd', 300] },
  jaskinia: { '2,1': ['jaskinia_skala', 'ozywiacz', 2] },
  // --- Orle Szczyty i Liga
  orle_szczyty: { '8,4': ['szczyty_skala', 'megamikstura', 1], '4,19': ['szczyty_skala2', 'superkula', 3] },
  gniazdowo: { '8,0': ['gniazdowo_skala', 'kd', 500] },
  dom_gniazdowo: { '1,1': ['gniazdowo_szafa', 'ozywiacz', 1] },
  arena: { '10,5': ['arena_skala', 'supermikstura', 2] },
  orle_gniazdo: { '14,8': ['orle_gniazdo_skala', 'megamikstura', 1] },
  droga_zwyciezcow: { '7,11': ['droga_zw_skala', 'ozywiacz', 2] },
  liga_hol: { '9,4': ['liga_kwiat', 'megamikstura', 1] }
};

// Rozpakowanie krótkich wpisów: SCHOWKI[mapa]['x,y'] = { id, przedmiot, ile } albo { id, kd }
export const SCHOWKI = Object.fromEntries(Object.entries(S).map(([mapa, l]) => [mapa,
  Object.fromEntries(Object.entries(l).map(([k, [id, co, ile]]) => [k, co === 'kd' ? { id, kd: ile } : { id, przedmiot: co, ile }]))]));

// Co gracz widzi, gdy przeszukuje dany kafel. Tylko w tych kaflach wolno coś schować.
export const GDZIE = {
  s: 'Zaglądasz do szafy, za ubrania…', r: 'Zaglądasz za książki na półce…', q: 'Zaglądasz do szafki pod kuchenką…', l: 'Zaglądasz pod łóżko…',
  P: 'Zaglądasz pod doniczkę…', w: 'Szperasz między narzędziami…', K: 'Odsuwasz kamień i patrzysz pod spód…',
  T: 'Zaglądasz za dziwne drzewo…', R: 'Wkładasz rękę w szczelinę w skale…'
};
export const PUSTE = {
  s: 'W szafie zostały już same ubrania.', r: 'Na półce zostały już same książki.', q: 'Szafka pod kuchenką jest już pusta.', l: 'Pod łóżkiem jest już tylko kurz.',
  P: 'Pod doniczką nic już nie ma.', w: 'Zostały już same narzędzia.', K: 'Pod kamieniem nic już nie ma.',
  T: 'Za dziwnym drzewem nic już nie ma.', R: 'Szczelina w skale jest już pusta.'
};
