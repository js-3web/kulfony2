// =====================================================================
// MIEJSCA Z NAGRODAMI – sześć bocznych miejsc, do których można zajrzeć po drodze.
// Nie są potrzebne do ukończenia gry. W każdym: walki po PD, Kulfony do złapania, a na końcu ZŁOTA SKRZYNIA.
//
//   1. ŚWIETLISTA GROTA    przy DRODZE DO RADZYNIOWA   poz. 4–8     jaskinia ze świecącym mchem
//   2. WIEŻA WICHRÓW       w KAMIENNYM WĄWOZIE         poz. 14–17   trzy piętra, na każdym trener
//   3. WYSPA SKARBÓW       na północ od REJSU          poz. 20–25   trzy kawałki mapy pirata i sześć kopców
//   4. DOM LUSTER          w PARKU w Hrubieszawie      poz. 28–32   labirynt: lustro przenosi do innego lustra
//   5. OGNISTA JASKINIA    na DYMNYCH PUSTKOWIACH      poz. 33–38   ścieżki między lawą, dwa poziomy
//   6. KRYSZTAŁOWA GROTA   na ORLICH SZCZYTACH         poz. 43–48   zagadka lodowa
//
// Kafle tylko dla tych miejsc (opis reszty w mapy.js):
//   U schody w górę   O lustro (przejście do pary z m.lustra)   Q świecący kryształ   x kopiec z krzyżykiem
//   , we wnętrzu = świecący mech, siedzą w nim dzikie Kulfony   ~ we wnętrzu = podziemne jeziorko
// Pola map:
//   lina      – dokąd wyciąga LINA AWARYJNA (true = przed drzwi, albo { mapa, x, y })
//   niskie    – ściany działowe wewnątrz są niskie, żeby było widać cały budynek
//   lustra    – pary pól połączonych lustrami
//   drzewa: 'palmy' – zamiast zwykłych drzew rosną palmy
//   pogoda: 'slonce' – na WYSPIE SKARBÓW zawsze świeci słońce (śnieg na palmach zasłaniałby krzyżyki)
//   mech      – kolor świecącego mchu; mapa z tym polem jest rysowana jak naturalna jaskinia
// Strażnik (npc.straznik) to dziki Kulfon, który pilnuje skarbu. Schodzi z drogi dopiero pokonany albo złapany.
// Teksty i przebieg: src/logika/fabula-miejsca.js
// =====================================================================

const MECH = '#58c8a0';   // domyślny kolor świecącego mchu w jaskiniach

export const MAPY_MIEJSC = {
  // ------------------------------------------------------------------ 1
  grota: {
    nazwa: 'ŚWIETLISTA GROTA', arena: 'jaskinia', wnetrze: true, muzyka: 'droga', sciany: '#4a4858', podloga: '#6a6478', mech: MECH, lina: true,
    kafle: [
      '#################',
      '#RRRRRR_c_RRRRRR#',
      '#RRQ,,RR_RR__QRR#',
      '#R,,,,RR_RR,,,RR#',
      '#R,,,_____,,,,_R#',
      '#RR,__~~~___,,RR#',
      '#Q____~~~~____QR#',
      '#R_____~~____R_R#',
      '#R,,RR____RR_,,R#',
      '#R,,,R_QS_R__,,R#',
      '#RR,,______,,,RR#',
      '#RRRRRR___RRRRRR#',
      '########E########'],
    wyjscie: [8, 12],
    tabliczki: { '8,9': ['ŚWIETLISTA GROTA', 'Mech świeci tu sam z siebie. A w mchu coś chodzi…', 'W głębi, za jeziorkiem, ktoś zostawił ZŁOTĄ SKRZYNIĘ. Pilnuje jej wielki KRYSZTAŁEK.'] },
    skrzynie: { '8,1': { flaga: 'skarb_grota', zlota: true, nagroda: { kd: 500, przedmioty: { kula: 5, mikstura: 2, lina: 1 } } } },
    spotkania: { szansa: 0.13, lista: [['gacek', 4, 6, 25], ['swietlik', 4, 6, 30], ['kamyczek', 5, 7, 15], ['krysztalek', 5, 7, 15], ['skalniak', 5, 7, 15]] },
    npc: [
      { id: 'felek', x: 12, y: 7, kier: 'left', wyglad: 'gornik', trener: { imie: 'ODKRYWCA FELEK', wzrok: 4, druzyna: [['gacek', 5], ['swietlik', 6]], kd: 200,
          zaczepka: ['FELEK: Ha! Myślałem, że tylko ja znam tę grotę!', 'Odkrywca sprawdza odkrywcę. Walczymy!'], przegrana: ['FELEK: Dobra, dobra. Skrzynia może być twoja.'] },
        poWalce: ['FELEK: KRYSZTAŁEK przy skrzyni nie przepuści nikogo bez walki.', 'Ale można go ZŁAPAĆ, jeśli masz KULFOKULĘ!'] },
      { id: 'straznik_grota', x: 8, y: 3, kier: 'down', legenda: ['krysztalek', 8], straznik: true, zapora: true, rozmiar: 1.3,
        powitanie: ['KRYSZTAŁEK świeci na cały korytarz i nie rusza się z miejsca.', 'Pilnuje ZŁOTEJ SKRZYNI!'] }]
  },

  // ------------------------------------------------------------------ 2
  wieza1: {
    nazwa: 'WIEŻA WICHRÓW', wnetrze: true, niskie: true, muzyka: 'trener', sciany: '#a8b8d0', podloga: '#8a7a6a', lina: true,
    kafle: [
      '###########',
      '#rr_U____r#',
      '#_________#',
      '#######_t_#',
      '#_____#___#',
      '#_P_S_____#',
      '#_____#___#',
      '#P_______P#',
      '#####E#####'],
    wyjscie: [5, 8],
    przejscia: [{ x: 4, y: 1, kier: 'up', do: 'wieza2', tx: 5, ty: 7, drzwi: true, wymaga: 'pokonany_wiatrowa', bez: ['WIATROWA IGA: Na schody dopiero po walce ze mną!'] }],
    tabliczki: { '4,5': ['WIEŻA WICHRÓW', 'Trzy piętra, trzy walki. Schody otwierają się po wygranej.', 'Kto dojdzie na dach, dostanie nagrodę!'] },
    npc: [{ id: 'wiatrowa', x: 7, y: 2, kier: 'down', wyglad: 'dziewczynka', trener: { imie: 'WIATROWA IGA', wzrok: 5, druzyna: [['cwirka', 14], ['wazkun', 14]], kd: 380,
        zaczepka: ['IGA: Czujesz ten przeciąg? To moje Kulfony machają skrzydłami!'], przegrana: ['IGA: Zdmuchnąłeś mnie! Schody są twoje.'] },
      poWalce: ['IGA: Piętro wyżej wieje jeszcze mocniej. Trzymaj czapkę!'] }]
  },
  wieza2: {
    nazwa: 'WIEŻA – PIĘTRO 2', wnetrze: true, niskie: true, muzyka: 'trener', sciany: '#98acd0', podloga: '#8a7a6a', lina: { mapa: 'wawoz', x: 12, y: 2 },
    kafle: [
      '###########',
      '#r____U_rr#',
      '#_________#',
      '#_t_#######',
      '#___#_____#',
      '#_____P_c_#',
      '#___#_____#',
      '#P___u___P#',
      '###########'],
    przejscia: [
      { x: 5, y: 7, kier: 'down', do: 'wieza1', tx: 4, ty: 1, drzwi: true },
      { x: 6, y: 1, kier: 'up', do: 'wieza3', tx: 5, ty: 7, drzwi: true, wymaga: 'pokonany_latawiec', bez: ['LATAWCOWY KUBA: Hola! Najpierw walka, potem dach!'] }],
    skrzynie: { '8,5': { flaga: 'skrzynia_wieza2', przedmiot: 'mikstura', ile: 3 } },
    npc: [{ id: 'latawiec', x: 3, y: 2, kier: 'down', wyglad: 'chlopiec', trener: { imie: 'LATAWCOWY KUBA', wzrok: 5, druzyna: [['trzmielot', 15], ['gacek', 15], ['cwirka', 15]], kd: 420,
        zaczepka: ['KUBA: Mój latawiec zaczepił się o dach. A ty zaczepiłeś się o mnie!'], przegrana: ['KUBA: Latawiec i tak poleciał sam…'] },
      poWalce: ['KUBA: Na dachu mieszka MISTRZ WICHRÓW. Mówi szeptem, ale walczy głośno.'] }]
  },
  wieza3: {
    nazwa: 'WIEŻA – DACH', arena: 'szczyty', wnetrze: true, niebo: '#a8d4f8', muzyka: 'trener', sciany: '#b8c8e0', podloga: '#a8a098', lina: { mapa: 'wawoz', x: 12, y: 2 },
    kafle: [
      '###########',
      '#P___c___P#',
      '####___####',
      '#_________#',
      '#_P_____P_#',
      '#_________#',
      '#_________#',
      '#P___u___P#',
      '###########'],
    przejscia: [{ x: 5, y: 7, kier: 'down', do: 'wieza2', tx: 6, ty: 1, drzwi: true }],
    skrzynie: { '5,1': { flaga: 'skarb_wieza', zlota: true, wymaga: 'pokonany_mistrz_wichrow', bez: ['MISTRZ WICHRÓW: Skrzynia otworzy się dopiero, gdy mnie pokonasz!'], nagroda: { kd: 1200, przedmioty: { kula: 5, supermikstura: 2, trampki: 1 } } } },
    npc: [{ id: 'mistrz_wichrow', x: 5, y: 3, kier: 'down', wyglad: 'wanda', trener: { imie: 'MISTRZ WICHRÓW', wzrok: 4, druzyna: [['sowka', 16], ['cwirka', 16], ['wichrzyk', 17]], kd: 800,
        zaczepka: ['MISTRZ WICHRÓW: Ciii… Słyszysz? Wiatr mówi, że jesteś dobry.', 'Sprawdzę, czy wiatr się nie myli!'], przegrana: ['MISTRZ WICHRÓW: Wiatr miał rację. ZŁOTA SKRZYNIA za mną jest twoja!'] },
      poWalce: ['MISTRZ WICHRÓW: Z tego dachu widać całe SKAŁKOWO. I chyba kogoś, kto znowu zapomniał czapki.'] }]
  },

  // ------------------------------------------------------------------ 3
  wyspa_skarbow: {
    nazwa: 'WYSPA SKARBÓW', brzmienie: 'morze', muzyka: 'wioska', niebo: '#90d8f8', pogoda: 'slonce', obrzeze: '~', drzewa: 'palmy', lina: { mapa: 'portowo', x: 20, y: 8 },
    kafle: [
      '~~~~~~~~~~~~~~~~~~~~~~',
      '~~~~~ppppppppppppp~~~~',
      '~~pKpx.TTTT..fpppppp~~',
      '~~pp..T,,,,T..xfpppp~~',
      '~pp..T,,,,,,T....pKpp~',
      '~pS..,,,,,,,T..,,.xpp~',
      '~pp..,,,TT,,..,,,,.pp~',
      '~ppT..,,TT.....,,,.pp~',
      '~pp.T.......S...,,..x~',
      '~ppx..T.=========..pp~',
      '~~pp..T.=..f...T...pp~',
      '~~ppp...=......fx.pp~~',
      '~~~ppSpp=ppppppppppp~~',
      '~~~~pppp=pppppppp~~~~~',
      '~~~~~~~~d~~~~~~~~~~~~~',
      '~~~~~~~~d~~~~~~~~~~~~~'],
    przejscia: [{ x: 8, y: 15, kier: 'down', do: 'rejs', tx: 16, ty: 0 }],
    tabliczki: {
      '2,5': ['KAWAŁEK MAPY PIRATA (1 z 3)', '„Mój skarb leży po tej stronie wyspy, gdzie WSCHODZI SŁOŃCE. Czyli po PRAWEJ. Arrr!”'],
      '12,8': ['KAWAŁEK MAPY PIRATA (2 z 3)', '„Mam katar od KWIATÓW! Obok mojego kopca nie rośnie ani jeden. A psik!”'],
      '5,12': ['KAWAŁEK MAPY PIRATA (3 z 3)', '„Żeby nie zapomnieć, tuż obok kopca położyłem WIELKI KAMIEŃ.”']
    },
    skarb: '18,5',   // pod tym kopcem leży skarb (tylko on pasuje do wszystkich trzech wskazówek)
    spotkania: { szansa: 0.12, lista: [['papuzka', 20, 23, 25], ['piaskus', 20, 22, 20], ['krabek', 20, 23, 20], ['zolwik', 20, 23, 15], ['rafka', 21, 23, 10], ['osmiorniczka', 21, 23, 10]] },
    npc: [
      { id: 'makrela', x: 14, y: 10, kier: 'up', wyglad: 'bosman', trener: { imie: 'KAPITAN MAKRELA', wzrok: 3, druzyna: [['krabek', 22], ['osmiorniczka', 22], ['papuzka', 23]], kd: 700,
          zaczepka: ['KAPITAN MAKRELA: Arrr! Szukam tu skarbu od SIEDMIU LAT!', 'Nie oddam go bez walki!'], przegrana: ['KAPITAN MAKRELA: Arrr… Szukaj sobie. Ja idę łowić makrele.'] },
        poWalce: ['KAPITAN MAKRELA: Mapa jest podarta na TRZY kawałki. Wiszą na tabliczkach.', 'Przeczytaj wszystkie, zanim zaczniesz kopać. Pod złymi kopcami siedzą KRABKI!'] },
      { id: 'papuga_pirata', x: 7, y: 11, kier: 'down', szablon: 'bird', paleta: ['#40c040', '#f8e040', '#e03030'], mowi: ['PAPUGA: Kwa! Kopce z KRZYŻYKIEM! Stań obok i naciśnij A! Kwa!', 'PAPUGA: Kapitan nie umie czytać! Kwa, kwa!'] }]
  },

  // ------------------------------------------------------------------ 4
  dom_luster: {
    nazwa: 'DOM LUSTER', wnetrze: true, niskie: true, muzyka: 'centrum', sciany: '#9a68b8', podloga: '#a894b8', lina: true,
    // dziewięć pokoików 4×3; z pokoju do pokoju przechodzi się tylko przez lustra
    kafle: [
      '################',
      '#O__O#O___#O__P#',
      '#____#____#____#',
      '#O_P_#_P_O#P__O#',
      '################',
      '#O__O#P_c_#O__O#',
      '#____#____#____#',
      '#P__O#O__P#P__O#',
      '################',
      '#O__P#O__O#c__O#',
      '#____#____#____#',
      '#O__O#O_S_#P___#',
      '#######E########'],
    wyjscie: [7, 12],
    lustra: [
      ['6,9', '4,7'],     // start → pokój po lewej
      ['9,9', '11,5'],    // start → pokój po prawej (dobra droga)
      ['1,5', '1,3'],     // lewy → górny lewy
      ['4,1', '14,9'],    // górny lewy → dolny prawy (trenerka i mała skrzynia)
      ['4,5', '14,5'],    // lewy → prawy
      ['14,7', '1,9'],    // prawy → dolny lewy (dobra droga)
      ['4,11', '6,1'],    // dolny lewy → górny środkowy (dobra droga)
      ['1,11', '6,11'],   // dolny lewy → z powrotem na start
      ['9,3', '11,1'],    // górny środkowy → górny prawy (dobra droga)
      ['14,3', '6,7'],    // górny prawy → środek: SOBOWTÓR i ZŁOTA SKRZYNIA
      ['1,1', '1,1']],    // zepsute lustro: pokazuje tylko ciebie
    tabliczki: { '8,11': ['DOM LUSTER', 'Wejdź w lustro, a wyjdziesz z innego!', 'ZŁOTA SKRZYNIA stoi w środkowym pokoju. Kto znajdzie do niej drogę?'] },
    skrzynie: {
      '11,9': { flaga: 'skrzynia_lustra', przedmiot: 'supermikstura', ile: 2 },
      '8,5': { flaga: 'skarb_lustra', zlota: true, wymaga: 'pokonany_sobowtor', bez: ['Skrzynia ma zamek w kształcie lustra. Twój SOBOWTÓR kręci głową: najpierw walka!'], nagroda: { kd: 2500, przedmioty: { superkula: 5 } } } },
    npc: [
      { id: 'lusterniczka', x: 12, y: 10, kier: 'right', wyglad: 'lilianna', trener: { imie: 'LUSTERNICZKA LOLA', wzrok: 3, druzyna: [['rudka', 29], ['rafka', 29], ['krysztalor', 30]], kd: 720,
          zaczepka: ['LOLA: Która z nas jest prawdziwa? Ja! A może ja? Walczymy!'], przegrana: ['LOLA: Obie przegrałyśmy…'] },
        poWalce: ['LOLA: Do środkowego pokoju prowadzi tylko JEDNO lustro. Jest w prawym górnym rogu domu.'] },
      { id: 'szopirat_lustra', x: 3, y: 10, kier: 'down', legenda: ['szopirat', 32], straznik: true, rozmiar: 1.2,
        powitanie: ['SZOPIRAT przymierza przed lustrem skradzioną czapkę policjanta.', 'Zauważył cię! Chce uciec z łupem!'], pokonany: 'SZOPIRAT zostawia czapkę i znika w lustrze.' },
      { id: 'sobowtor', x: 8, y: 6, kier: 'down', wyglad: 'gracz', skrypt: 'sobowtor' }]
  },

  // ------------------------------------------------------------------ 5
  ognista1: {
    nazwa: 'OGNISTA JASKINIA', arena: 'wulkan', wnetrze: true, muzyka: 'droga', sciany: '#5a3a30', podloga: '#6a5048', mech: '#8a9450', lina: true,
    kafle: [
      '#################',
      '#RRRR_U_RRRRR,,R#',
      '#R,,____RLLR,,,R#',
      '#R,,,_LLLLL_,,_R#',
      '#R__LLLLLLL___RR#',
      '#RR_LLLc_____LLR#',
      '#R__LL__RR_LLLLR#',
      '#R_____RRR__LL_R#',
      '#RLL____R______R#',
      '#RLLLL____,,,__R#',
      '#R,,LL___,,,,,RR#',
      '#R,,,__S_RRRRRRR#',
      '########E########'],
    wyjscie: [8, 12],
    przejscia: [{ x: 6, y: 1, kier: 'up', do: 'ognista2', tx: 6, ty: 9, drzwi: true }],
    tabliczki: { '7,11': ['OGNISTA JASKINIA', 'Schody w głąb są po lewej stronie, za lawą.', 'WODNE Kulfony mile widziane!'] },
    skrzynie: { '7,5': { flaga: 'skrzynia_ognista', przedmiot: 'ozywiacz', ile: 2 } },
    spotkania: { szansa: 0.13, lista: [['zarzyk', 33, 35, 25], ['zarozuk', 33, 36, 25], ['lawosz', 33, 36, 20], ['gejzernik', 34, 36, 15], ['smoczatko', 34, 36, 8]] },
    npc: [
      { id: 'strazaczka', x: 5, y: 7, kier: 'down', wyglad: 'mama', trener: { imie: 'STRAŻACZKA BEATA', wzrok: 3, druzyna: [['gejzernik', 34], ['kaczor', 35], ['skorupiak', 35]], kd: 850,
          zaczepka: ['BEATA: Uwaga, gorąco! Dalej puszczam tylko tych, co umieją gasić pożary!'], przegrana: ['BEATA: Ugaszona! Idź, ale trzymaj się ścieżki.'] },
        poWalce: ['BEATA: Na dole siedzi WULKANOŻUK, wielki jak piec. WODA i KAMIEŃ to twoi przyjaciele.'] },
      { id: 'kucharz', x: 12, y: 8, kier: 'left', wyglad: 'sprzedawca', trener: { imie: 'KUCHARZ PIOTREK', wzrok: 3, druzyna: [['zarozuk', 35], ['dymek', 35]], kd: 820,
          zaczepka: ['PIOTREK: Piekę na lawie najlepszą pizzę w Zarzeczu! Głodny? Najpierw walka!'], przegrana: ['PIOTREK: Ojej, przypaliła się!'] },
        poWalce: ['PIOTREK: Pizza z lawy ma tylko jedną wadę. Trzeba na nią długo dmuchać.'] }]
  },
  ognista2: {
    nazwa: 'SERCE JASKINI', arena: 'wulkan', wnetrze: true, muzyka: 'trener', sciany: '#4a2a24', podloga: '#5a4038', mech: '#8a9450', lina: { mapa: 'pustkowia', x: 16, y: 10 },
    kafle: [
      '#############',
      '#RRLR_c_RLRR#',
      '#RLLLR_RLLLR#',
      '#RLLL___LLLR#',
      '#R_LL___LL_R#',
      '#R,,_____,,R#',
      '#R,,,_L_,,,R#',
      '#R,,_LLL_,,R#',
      '#RR___L___RR#',
      '#RRR__u__RRR#',
      '#############'],
    przejscia: [{ x: 6, y: 9, kier: 'down', do: 'ognista1', tx: 6, ty: 1, drzwi: true }],
    skrzynie: { '6,1': { flaga: 'skarb_ognista', zlota: true, nagroda: { kd: 3000, przedmioty: { superkula: 5, ozywiacz: 2, termos: 1 } } } },
    spotkania: { szansa: 0.13, lista: [['lawosz', 34, 37, 25], ['zarozuk', 34, 37, 25], ['smoczatko', 35, 37, 15], ['burysiek', 34, 37, 15], ['jezozaur', 35, 37, 15]] },
    npc: [{ id: 'straznik_ognista', x: 6, y: 2, kier: 'down', legenda: ['wulkanozuk', 38], straznik: true, zapora: true, rozmiar: 1.7,
      powitanie: ['Pancerz WULKANOŻUKA żarzy się jak piec. Słychać syczenie.', 'Zagradza drogę do ZŁOTEJ SKRZYNI!'] }]
  },

  // ------------------------------------------------------------------ 6
  krysztalowa: {
    nazwa: 'KRYSZTAŁOWA GROTA', arena: 'lodowa', wnetrze: true, teren: 'lod', muzyka: 'duch', sciany: '#8890d0', podloga: '#c8d0f0', mech: '#b080f0', lina: true,
    kafle: [
      '###############',
      '#QRRRR_c_RRRRQ#',
      '#RRRRRR_RRRRRR#',
      '#RRRRRR_RRRRRR#',
      '#iiiiiRiiiRiRi#',
      '#iiiiiRiiiRiii#',
      '#Riiiiiiiiiiii#',
      '#iRRiiiiRiiiii#',
      '#iiiiiiRiRiiRR#',
      '#iiiiiiiiiiiii#',
      '#_____________#',
      '#,,,_______,,,#',
      '#Q,,,_S__,,,,Q#',
      '#######E#######'],
    wyjscie: [7, 13],
    tabliczki: { '6,12': ['KRYSZTAŁOWA GROTA', 'Na lodzie nie skręcisz: jedziesz, aż się w coś stukniesz.', 'Najpierw popatrz, gdzie leżą kamienie. Potem jedź!'] },
    skrzynie: { '7,1': { flaga: 'skarb_krysztalowa', zlota: true, nagroda: { kd: 4000, przedmioty: { zlotakula: 1, megamikstura: 3, koniczyna: 1 } } } },
    spotkania: { szansa: 0.14, lista: [['sopelek', 43, 45, 20], ['platek', 42, 42, 15], ['krysztalor', 43, 46, 25], ['elfik', 43, 45, 15], ['szronolis', 44, 46, 10]] },
    npc: [
      { id: 'zimorodka', x: 11, y: 10, kier: 'left', wyglad: 'ola', trener: { imie: 'ŁYŻWIARKA HANIA', wzrok: 4, druzyna: [['fokarz', 45], ['szronolis', 45], ['krysztalor', 46]], kd: 1050,
          zaczepka: ['HANIA: Trenuję piruety. A ty trenujesz walki? To pokaż!'], przegrana: ['HANIA: Upadek na punkty!'] },
        poWalce: ['HANIA: Pojedź na próbę i patrz, gdzie się zatrzymasz. Zawsze możesz zjechać na dół i spróbować od nowa.'] },
      { id: 'straznik_krysztalowa', x: 7, y: 2, kier: 'down', legenda: ['sniezynka', 48], straznik: true, zapora: true, rozmiar: 1.5,
        powitanie: ['ŚNIEŻYNKA wiruje w powietrzu, a cała grota zaczyna dzwonić.', 'To ona pilnuje największego skarbu gór!'] }]
  }
};

// Lista miejsc dla podpowiedzi CO DALEJ? – od najłatwiejszego.
// przy = mapa, z której się wchodzi; skarb = flaga ZŁOTEJ SKRZYNI; poz = jak silne powinny być Kulfony
export const MIEJSCA = [
  { mapa: 'grota', przy: 'droga', skarb: 'skarb_grota', poz: 5, gdzie: 'ŚWIETLISTA GROTA na północy DROGI DO RADZYNIOWA, za mostkiem' },
  { mapa: 'wieza1', przy: 'wawoz', skarb: 'skarb_wieza', poz: 15, gdzie: 'WIEŻA WICHRÓW na północy KAMIENNEGO WĄWOZU' },
  { mapa: 'wyspa_skarbow', przy: 'rejs', skarb: 'skarb_wyspa', poz: 22, gdzie: 'WYSPA SKARBÓW: w połowie REJSU popłyń na północ' },
  { mapa: 'dom_luster', przy: 'park', skarb: 'skarb_lustra', poz: 30, gdzie: 'DOM LUSTER w PARKU w HRUBIESZAWIE' },
  { mapa: 'ognista1', przy: 'pustkowia', skarb: 'skarb_ognista', poz: 35, gdzie: 'OGNISTA JASKINIA na DYMNYCH PUSTKOWIACH' },
  { mapa: 'krysztalowa', przy: 'orle_szczyty', skarb: 'skarb_krysztalowa', poz: 45, gdzie: 'KRYSZTAŁOWA GROTA na ORLICH SZCZYTACH' }
];
