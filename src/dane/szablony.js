// Szablony pikseli 16×16 (z części 1, js-3web/kulfony) + nowe dla części 2.
// Litery: k = kontur, w = biały, a/b/c/d/h = kolory z palety (pal[0..4]), kropka = pusto.
export const TPL = {"hd":["....kkkkkkkk....","...kcccccccck...","..kcccccccccck..","..kkkkkkkkkkkk..","...khaaaaaahk...","...kakaaaakak...","...kaaaaaaaak...","....kaaaaaak....","...kbbbbbbbbk...","..kabbbbbbbbak..","..kakbbbbbbkak..","...kkbbbbbbkk...","....kddddddk....","....kddkkddk....","....kkk..kkk....","................"],
  "hu":["....kkkkkkkk....","...kcccccccck...","..kcccccccccck..","..kkkkkkkkkkkk..","...khhhhhhhhk...","...khhhhhhhhk...","...khhhhhhhhk...","....khhhhhhk....","...kbbbbbbbbk...","..kabbbbbbbbak..","..kakbbbbbbkak..","...kkbbbbbbkk...","....kddddddk....","....kddkkddk....","....kkk..kkk....","................"],
  "hl":["....kkkkkkkk....","...kcccccccck...",".kccccccccccck..","..kkkkkkkkkkkk..","...kaaaaahhhk...","...kakaaaahhk...","...kaaaaaaahk...","....kaaaaaak....","....kbbbbbbk....","....kbbaabbk....","....kbbaabbk....","....kkbbbbkk....","....kddddddk....","....kddkkddk....","....kkk..kkk....","................"],
  "bunny":["....kk....kk....","...kak...kak....","...kck...kck....","...kck...kck....","...kak...kak....","..kkaakkkaakk...","..kaaaaaaaaak...",".kawkaaaawkaak..",".kaakkaaakkaak..",".kaaaaacaaaaak..","..kaaaacaaaak...","..kbbaaaaabbk...",".kaaaaaaaaaaak..",".kaakaaaaakaak..","..kk.kkkkk.kk...","................"],
  "bird":["................",".....kkkkk......","....kaaaaak.....","...kaaawkaak....","...kaaakkaakccc.","...kaaaaaakccc..","..kkaaaaaaakk...",".kbbkaaaaaakbk..","kbbbbkaaaakbbbk.","kbbbbkaaaakbbbbk",".kbbkaaaaaakbbk.","..kk.kaaaak.kk..","......kcck......",".....kc..ck.....","................","................"],
  "caterpillar":["................","................","................","..........kk.k..",".........kcckc..",".........kaaak..","..kk.kk.kawaak..",".kbbkbbkkakkak..","kbbbbbbbbaaaak..","kbcbbcbbcbaak...","kbbbbbbbbbbk....",".kkkkkkkkkkk....","..k.k.k.k.k.....","................"],
  "frog":["................","................","...kkk....kkk...","..kawwk..kwwak..","..kawkk..kkwak..",".kaaaaakkaaaaak.",".kaaaaaaaaaaaak.","kaacaaaaaaaacaak","kaaakkkkkkkkaaak",".kaaaaaaaaaaaak.","..kbbbbbbbbbbk..",".kaakbbbbbbkaak.","kaaak.kkkk.kaaak","kkkk........kkkk","................"],
  "mole":["................","................",".....kkkkkk.....","....kaaaaaak....","...kaaaaaaaak...","..kaakkaakkaak..","..kaakwaakwaak..","..kaaaaccaaaak..",".kkaaacbbcaaakk.","kwwkaaaccaaakwwk","kwkwkaaaaaakwkwk",".kk.kaaaaaak.kk.","....kbbbbbbk....","...kaakkkkaak...","...kkk....kkk...","................"],
  "butterfly":["................",".kkk......kkk...","kaaak....kaaak..","kacaak..kaacak..","kaaaakkkkaaaak..",".kaaabkkbaaak...","..kaabkkbaak....","..kbbkwwkbbk....",".kbcbkkkkbcbk...",".kbbbbkkbbbbk...","..kbbk..kbbk....","...kk....kk.....","................"],
  "olddog":["................","................","...kkk....kkk...","..kdddkkkkdddk..","..kddaaaaaaddk..","..kdaaaaaaaadk..","..kdakkaakkadk..","...kaaabbaaak...","...kabbkkbbak...","....kbbccbbk....","...kaakbbkaak...","..kaaaaaaaaaak..","..kaabaaaabaak..","..kaabaaaabaakk.","..kkbbk..kbbkak.","...kkk....kkkk.."],
  "squirrel":["................","...k.k......kk..","..kakak....kbbk.","..kaaaak..kbbbbk",".kawkaak..kbbbbk",".kaaaaak.kbbbbk.","kcaaaaak.kbbbk..",".kkaaaakkbbbk...","...kaaaaabbk....","..kaccaaaak.....","..kacckaaak.....","..kaaaaaaak.....","...kaak.kak.....","...kkk..kk......","................","................"],
  "mouse":["................",".kkk.......kkk..","kbbbk.....kbbbk.","kbcbk.....kbcbk.","kbbbkkkkkkkbbbk.",".kkkaaaaaaakkk..","...kawkaaawkak..","...kaakkakkaak..","...kaaaakaaaak..","....kaacccaak...","....kaaaaaaak...","...kaaaaaaaaak.k","...kaaaaaaaaakk.","....kaakkkaak...","....kk.....kk...","................"],
  "snail":["................","..k...k.........","..c...c.........","..k...k..kkkkk..","..ka.kak.kbbbbbk","..kaaaak.kbcccbk","..kawwak.kbcbbck","..kakkak.kbccbck","..kaaaakkkbbbcbk","..kaaaaaaakbbbk.",".kaaaaaaaaakkk..","kaaaaaaaaaaaak..","kkkkkkkkkkkkk...","................","................","................"]};

// Nowe Kulfony części 2 – rysujemy tylko LEWĄ połowę (8 znaków), prawa to lustrzane odbicie.
const sym = rows => rows.map(r => r + [...r].reverse().join(''));
Object.assign(TPL, {
  // ŻARUŚ – piesek z płomykiem na czubku głowy
  zarus: sym([
    '........', '.......k', '......kc', '.k...kcc', 'kak..kcc', 'kaak.kck', 'kaaakkkk', '.kaaaaaa',
    '.kawkaaa', '.kakkaaa', '.kaaaaak', '..kbbaaa', '...kbbbb', '..kabbbb', '..kak...', '...k....']),
  // WYDRUŚ – wydra z kropelką na głowie
  wydrus: sym([
    '........', '.......c', '..kkk..k', '.kaaakkk', '.kaaaaaa', 'kaaaaaaa', 'kaawkaaa', 'kaakkaab',
    'kaaabbbk', '.kaabbbb', '..kaaaaa', '.kabbbbb', 'kaabbbbb', 'kaakbbbb', '.kk.kaaa', '....kkkk']),
  // MCHUŚ – niedźwiadek z mchu z kiełkiem na głowie
  mchus: sym([
    '......c.', '.....cc.', '.kk...ck', 'kaak.kkk', 'kaakkaaa', '.kaaaaaa', '.kaaaaaa', '.kawkaaa',
    '.kakkaaa', '.kaaabbb', '..kaabbk', '.kkkaaaa', 'kaakbbbb', 'kaakbbbb', '.kkaaaaa', '..kkk.kk'])
});

// Kulfony Zarzecza (część 2, rozdziały 1–8 i legendy) – też tylko lewa połowa.
Object.assign(TPL, {
  kamien: sym(['........', '........', '........', '.....kkk', '...kkaaa', '..kaaaaa', '.kaabaaa', '.kaaaaaa',
    'kaawkaaa', 'kaakkaaa', 'kaaaaaab', 'kabaaaaa', 'kaaaaacc', '.kbaaaaa', '..kkkkkk', '........']),
  nietoperz: sym(['........', '.....k.k', '.....kak', 'k...kaaa', 'kk..kawk', 'kbk.kakk', 'kbbkkaaa', 'kbbbkaaa',
    'kbbbbkac', 'kbkbbkaa', 'kk.kbkaa', 'k...kkaa', '.....kkk', '........', '........', '........']),
  krab: sym(['........', '.kk.....', 'kaak....', 'kaak....', '.kak..kk', '..kk.kwk', '...k.kkk', '...kkkaa',
    '..kaaaaa', '.kaaaaaa', '.kabaaaa', '.kaaaaac', '..kaaaaa', '.kakkkkk', '.k.k.k..', '........']),
  meduza: sym(['........', '....kkkk', '...kaaaa', '..kaaaaa', '.kaabaaa', '.kaawkaa', '.kaakkaa', '.kaaaaac',
    '.kbbbbbb', '..kbkbkb', '..kb.kb.', '..kb.kb.', '...k..kb', '......k.', '........', '........']),
  foka: sym(['........', '........', '....kkkk', '...kaaaa', '..kaaaaa', '..kawkaa', '..kakkaa', '..kaaacc',
    '..kaaaab', '.kaaaabb', 'kaaaabbb', 'kaaaabbb', 'kaakabbb', '.kk.kaaa', '....kkkk', '........']),
  duszek: sym(['........', '....kkkk', '...kaaaa', '..kaaaaa', '..kaaaaa', '.kaacaaa', '.kaacaaa', '.kaaaaaa',
    '.kaaaakk', '.kaaaaaa', 'kaaaaaba', 'kaaaabba', 'kaaabbaa', 'kakaakak', 'kk.kk.kk', '........']),
  puszek: sym(['........', '.kk.....', 'kddk....', 'kddk..kk', 'kdak.kaa', '.kaakaaa', '.kaaaaaa', '.kadwkaa',
    '.kaddkaa', '.kaaaaad', '..kaaacc', '...kaaaa', '..kaabaa', '..kadkaa', '..kak.ka', '...k..kk']),
  czikulinda: sym(['........', '......cc', '..kk.kcc', '.kaak.kk', 'kaaakaaa', 'kabakaaa', 'kabaaaaa', 'kbaawkaa',
    'kbaakkaa', 'kbaaaaak', '.kaaaacc', '..kaaaaa', '.kaaaaaa', 'kaabaaaa', 'kaakkaak', '.kk..kk.']),
  jaszczurka: sym(['........', '........', '....kkkk', '...kaaaa', '..kawkaa', '..kakkaa', '..kaaaaa', '...kcccc',
    '..kaaaaa', '.kabbbbb', 'kaabbbbb', 'kakabbbb', 'kk.kaaaa', '...kakka', '...kk..k', '........']),
  pingwin: sym(['........', '....kkkk', '...kaaaa', '..kaaaaa', '..kawkab', '..kakkab', '..kaaacc', '.kaaabbb',
    'kaaabbbb', 'kaakbbbb', 'kaakbbbb', 'kakkbbbb', '.k.kbbbb', '...kaaaa', '..kccckk', '..kkkk..']),
  koziol: sym(['........', '.kk.....', 'kcck....', '.kcck...', '..kcckkk', '...kkaaa', '..kkaaaa', '.kaaawka',
    '..kaakka', '...kaaaa', '...kaaab', '....kaab', '....kbbb', '...kaaaa', '..kaakaa', '..kk.kkk']),
  kwiat: sym(['...kk...', '..kaak.k', '.kaaakka', 'kaaakbbb', 'kaakbbbb', '.kkbwkbb', 'kaakbkkb', 'kaakbbbc',
    '.kkkbbbk', '..kaakkk', '...kdddk', '....kkdk', '..kddkdk', '.kdddkdk', '..kkkkdk', '....kkkk']),
  wieloryb: sym(['.....c.c', '......cc', '.......c', '....kkkk', '..kkaaaa', '.kaaaaaa', 'kaaaaaaa', 'kaawkaaa',
    'kaakkaaa', 'kaaaaaaa', 'kabbbbbb', 'kabbbbbb', '.kbbbbbb', 'kakkkkkk', 'kk......', '........']),
  smok: sym(['.k......', 'kbk...kk', 'kbbk.kaa', 'kbbbkaaa', 'kbbbkawk', 'kbbkaakk', '.kbkaaaa', '..kkaaac',
    '..kaaacc', '.kaaaccc', '.kaaaccc', 'kaakaccc', 'kak.kaaa', 'kk..kaak', '....kkk.', '........']),
  mamut: sym(['....kkkk', '..kkdddd', '.kdaaaaa', 'kdaaaaaa', 'kaaawkaa', 'kaaakkaa', 'kaaaaaaa', '.kaaaaaa',
    'kbkaaaaa', 'kbbkaaaa', '.kbbkaak', '..kbkaak', '..kaaaak', '..kaakaa', '..kaakaa', '..kkkkkk']),
  orzel: sym(['........', '....kkkk', '...kbbbb', '..kbbbbb', 'k.kbwkbb', 'kk.kbkkb', 'kak.kbbc', 'kaak.kcc',
    'kaaakaak', 'kaaaaaaa', '.kaaaaaa', '..kaaaaa', '...kaaaa', '...kaaka', '...kckkc', '...kk..k']),
  elf: sym(['........', 'k.....cc', 'bk...kcc', 'bbk.kaaa', 'bbbkaaaa', 'bbkaawka', 'bbkaakka', 'bkkaaaaa',
    'bbkaaacc', 'bbbkaaaa', '.bbkcccc', '..kccccc', '..kccccc', '...kaaaa', '...kakka', '...kk..k'])
});

// ---------------------------------------------------------------------
// Nowe Kulfony (wersja 2.12) – też tylko lewa połowa, prawa to odbicie.
Object.assign(TPL, {
  pszczola: sym(['........', '.....k..', '......k.', '.kkk..kk', 'kwwwkkaa', 'kwwwkaaa', '.kwwkwka', '..kkkaaa',
    '...kbbbb', '..kaaaaa', '..kbbbbb', '..kaaaaa', '...kbbbb', '....kaaa', '.....kkk', '.......k']),
  grzyb: sym(['........', '....kkkk', '..kkaaaa', '.kaawwaa', 'kaaawwaa', 'kaaaaaaw', 'kawwaaaa', 'kkkkkkkk',
    '...kbbbb', '...kbwkb', '...kbbbb', '...kbbkk', '...kbbbb', '..kbbbbb', '..kkkkkk', '........']),
  zolw: sym(['........', '........', '....kkkk', '...kbbbb', '..kbbkbb', '.kbbkbbb', '.kbbbbkk', 'kbbbbkaa',
    'kbbbkaaa', 'kbbkawka', '.kbkaaaa', '.kbbkaaa', '..kbbkkk', '..kaak..', '..kaak..', '..kkkk..']),
  kot: sym(['........', '..k.....', '..kk....', '..kak...', '..kaakkk', '..kaaaaa', '.kaawkaa', '.kaaaaaa',
    '.kaaaaak', '..kaaaaa', '...kkaaa', '....kaab', '...kaabb', '...kaabb', '...kaka.', '....k.k.']),
  smoczek: sym(['........', '...k....', '...kk...', '....kkkk', '...kaaaa', '..kaawka', '..kaaaaa', '..kaabbb',
    'kk..kaaa', 'kbk.kaab', 'kbbkaabb', '.kbkaabb', '..kaaabb', '..kaaaaa', '..kaak..', '...kk...']),
  jez: sym(['........', '...k.k.k', '..kbkbkb', '.kbbbbbb', 'kbbbbbbb', 'kbbkaaaa', 'kbkaawka', 'kbkaaaaa',
    'kbkaaaak', 'kbbkaaaa', '.kbbkaaa', '.kbbbkkk', '..kbbbbb', '..kbbbbb', '...kak..', '...kk...']),
  biedronka: sym(['........', '....k...', '.....k..', '....kkkk', '...kbbbb', '...kbwkb', '..kkkkkk', '.kaaaaak',
    'kaabbaak', 'kabbbaak', 'kaabaaak', 'kaaaabbk', '.kaaabbk', '..kaaaak', '...kkkkk', '........']),
  krysztal: sym(['.......k', '......ka', '.....kaa', '..k..kaw', '.kak.kaa', '.kaakkaa', '.kaakaaa', '..kkawka',
    '...kaaaa', '..kbaaaa', '.kbbaaaa', '.kbbbaaa', '..kbbbaa', '...kbbbb', '....kkkk', '........']),
  osmiornica: sym(['........', '....kkkk', '...kaaaa', '..kaaaaa', '..kaaaaa', '..kawkaa', '..kaaaaa', '..kaaaaa',
    '...kaaaa', '..kaaaaa', '.kaakaak', '.ka.kaak', '.ka.ka.k', 'ka...ka.', 'k.....k.', '........']),
  sowa: sym(['........', '.kk.....', '.kak.kkk', '.kaakaaa', '.kawwwaa', '.kawkwab', '.kawwwab', '.kaaaaaa',
    '.kabbbaa', 'kaabbbba', 'kaabbbbb', 'kaabbbbb', '.kaabbbb', '..kaaaaa', '...kkkkk', '....k..k']),
  szop: sym(['........', '..kk....', '..kak...', '..kaakkk', '.kaaaaaa', '.kbbbbaa', '.kbwkbba', '.kbbbbaa',
    '.kaaaaak', '..kaaaaa', '...kkaaa', '...kaaww', '..kaaaww', '..kaaaaa', '...kaak.', '....kk..']),
  zuk: sym(['..k.....', '...k....', '....kkkk', '...kbbbb', '...kbwkb', '..kkkkkk', 'k.kaaaak', '.kaaaaak',
    'kkaaaaak', '.kaabaak', 'kkaabaak', '.kaaaaak', 'kkaaaaak', '..kaaaak', '...kkkkk', '........']),
  lis: sym(['........', '.k......', '.kk.....', '.kak....', '.kaak.kk', '.kaaakaa', '..kaaaaa', '..kawkaa',
    '..kbaaaa', '...kbbbk', '....kbbb', '....kaab', '...kaabb', '...kaaab', '...kak..', '...kk...']),
  platek: sym(['.......k', '..k...ka', '..kk..ka', '...kk.ka', '....kkaa', 'kkkkkaaa', 'kaaaawka', 'kkkkkaaa',
    '....kkaa', '...kk.ka', '..kk..ka', '..k...ka', '.......k', '........', '........', '........']),
  mrowka: sym(['........', '...k....', '....k...', '....kkkk', '...kaaaa', '...kwkaa', '...kaaaa', '....kkaa',
    '.k...kaa', '..kkkaaa', '....kaaa', '.k.kaaaa', '..kkaaaa', '...kaaaa', '..k.kkkk', '.k......']),
  trzcina: sym(['......kk', '.....kbb', '.....kbb', '.....kbb', '.....kbb', '......kk', '.k..kkaa', '.kakaaaa',
    '..kkawka', '....kaaa', '..kkaaaa', '.kakaaaa', '..k.kaaa', '....kaaa', '...kaaaa', '...kkkkk']),
  trybik: sym(['......kk', '..kk..ka', '..kakkaa', '...kaaaa', 'kk.kaaaa', 'kaakawka', '.kaaaaaa', '.kaaabbb',
    '.kaaabkk', 'kaaaabbb', 'kk.kaaaa', '...kaaaa', '..kakkaa', '..kk..ka', '......kk', '........']),
  balwan: sym(['.....kkk', '....kbbb', '....kbbb', '...kkkkk', '....kaaa', '...kawka', '...kaaad', '....kaaa',
    '...kkaaa', '..kaaaak', '.kaaaaaa', 'kaaaaaak', 'kaaaaaaa', 'kaaaaaaa', '.kaaaaaa', '..kkkkkk'])
});

// ---------------------------------------------------------------------
// OZDOBY EWOLUCJI: forma 2 i 3 dostają na głowie coś nowego (rogi, koronę,
// płomień…), żeby od razu było widać, że Kulfon „awansował”.
// Liczymy to z szablonu formy 1 – nie trzeba rysować każdej formy od nowa.
//   rodzaj: 'rogi' | 'korona' | 'plomien' | 'kolce' | 'czulki' | 'grzywa' | 'liscie' | 'pletwa'
//   forma:  2 albo 3 (forma 3 ma ozdobę większą)
// CHRUMAS (2.13) – otyła świnka morska: małe uszka, pyzate policzki, wielki brzuszek
Object.assign(TPL, {
  swinka: sym(['........', '........', '........', '........', '..cc....', '.kcaaaaa', '.kaaaaaa', 'kaawkaaa',
    'kaakkaaa', 'kaaaaaak', 'kccaaabb', 'kaabbbbb', 'kabbbbbb', 'kabbbbbb', '.kbbbbbb', '..kckkkk'])
});
// GNIAZDO MEWEK (2.14) – a/b plecionka z patyków, c/d pasy MILUCHA (zielony/biały) wystające z gniazda
TPL.gniazdo = ['................', '................', '................', '................', '................', '................', '................',
  '.....cdcdc......', '....cdcdcdc.....', '..kkkcdcdckkkk..', '.kbababababababk', 'kabababababababk', 'kbababababababak', '.kababababababk.', '..kkkkkkkkkkkk..', '................'];
TPL.gniazdo_puste = TPL.gniazdo.map(r => r.replace(/[cd]/g, '.'));   // to samo gniazdo bez peleryny
// ten sam CHRUMAS, ale śpi – zamknięte oczy (kreski)
TPL.swinka_spi = TPL.swinka.map((r, i) => i === 7 ? 'kaaaaaaaaaaaaaak' : i === 8 ? 'kakkkaaaaaakkkak' : r);
// WENGLIN (2.20) – ta sama świnka z małą białą plamką z boku pyszczka; WĄSACZ – z sumiastymi wąsami (kolor d)
TPL.swinka_lata = TPL.swinka.map((r, i) => i === 9 ? 'kaaaaaakkwwaaaak' : i === 10 ? 'kccaaabbwwwaacck' : i === 11 ? 'kaabbbbbbwwbbaak' : r);
TPL.swinka_wasy = TPL.swinka.map((r, i) => i === 9 ? 'kdaaaaakkaaaaadk' : i === 10 ? 'kddaddddddddaddk' : i === 11 ? 'kaddddbbbbddddak' : r);

// TYRANOKULFOS (2.22) – pomarańczowe brwi (h), nozdrza, paszcza pełna zębów, malutkie łapki i wielkie nogi.
// LOGOKULFON (2.22) – wielka małpa po MEGA EWOLUCJI: złoty czub (h), okrągłe uszy, uśmiech i wystawiony język (c).
Object.assign(TPL, {
  tyran: sym(['....kkkk', '..kkdaaa', '.khhdaaa', '.kawhhaa', '.kawkaaa', '.kaaaaka', '.kwcwccw', '.kcccccc',
    '.kckwckw', '.kaaaaaa', '..kkdabb', 'kakaabbb', '.kkaabbb', '.kaaabbb', 'kaaakkkk', 'kwkwk...']),
  malpa: sym(['.....k.h', '....khkh', '...kkhhh', '...kaaaa', '.kkaaaaa', 'kbbkabbb', 'kbbkbwkb', '.kkkbkkb',
    '..kabbbb', '.kaakkbb', 'kaaabkkk', 'kaaaakcc', 'kaakabcc', 'kaakaabb', 'kbbkaaaa', '.kk.kkkk'])
});
// Wielkie Kulfony w 3D składamy z RÓŻNYCH plasterków (od przodu do tyłu), a nie z sześciu takich samych jak reszta:
// dzięki temu TYRANOKULFOS ma wystający pysk, łapki, grzbiet i ogon. Plasterki mogą być szersze i wyższe niż 16 × 16.
// PLASTERKI[szablon] = [[plasterek, ile razy, czy zostawić czarny obrys], …]; składa je modelKulfona w woksele.js.
Object.assign(TPL, {
  tyran_pysk: sym(['........', '........', '........', '........', '.....kkk', '...kkaaa', '...kakaa', '...kaaaa', '...kwcwc', '...kcccc', '...kcwcw', '...kaaaa', '....kkkk', '........', '........', '........', '........', '........', '........', '........']),
  tyran_glowa: sym(['........', '...kkkkk', '.kkkdaaa', '.hhhhaaa', '.kwwkhha', '.kwwkaaa', '.kaaaaaa', '..kaaaaa', '..kaaacc', '..kaaacc', '..kaaacc', '...kaaaa', '....kkkk', '........', '........', '........', '........', '........', '........', '........']),
  tyran_lapki: sym(['........', '........', '........', '....kkkk', '...kaaaa', '...kaaaa', '...kaaaa', '...kaaaa', '...kaaaa', '...kaaaa', '...kaaaa', '...kaaaa', '.kkkkkaa', 'kaaaakbb', 'kwkwkkbb', '....kbbb', '....kbbb', '.....kkk', 'kaaaak..', 'kwkwkw..']),
  tyran_tulow: sym(['........', '........', '........', '......kh', '.....kaa', '....kaaa', '....kaaa', '....kaaa', '...kaaaa', '...kaaaa', '..kaaaaa', '..kaaabb', '..kaabbb', '.kkaabbb', 'kaaabbbb', 'kaaaabbb', 'kaaaabbb', 'kaaaakkk', 'kaaaak..', 'kaaaak..']),
  tyran_plecy: sym(['........', '........', '........', '........', '........', '......kh', '......hh', '.....kaa', '....kaaa', '....kadd', '...kaaaa', '...kaadd', '...kaaaa', '..kkaadd', '.kaaaaaa', '.kaaaadd', '.kaaaaaa', '.kaakkkk', '.kaak...', '.kaaak..']),
  tyran_kuper: sym(['........', '........', '........', '........', '........', '........', '........', '........', '........', '........', '......kh', '......hh', '....kaaa', '....kadd', '....kaaa', '....kadd', '.....kaa', '......kk', '........', '........']),
  // ogon wystaje w bok (szerszy plasterek, bez odbicia)
  tyran_ogon: ['', '', '', '', '', '', '', '.......................kk', '......................kak', '.....................kdak', '....................kaaak', '...................kaaak.', '......kkkkkk....kkkadak..', '.....kaaaaaakkkkaaaaak...', '.....kadaadaaaadaadak....', '.....kaaaaaaaaaaaakk.....', '......kaaaaaaaakkk.......', '.......kkkkkkkk..........', '', ''].map(r => r.padEnd(25, '.')),
  malpa_buzia: sym(['........', '........', '........', '........', '........', '........', '........', '........', '....bbbb', '....kbbb', '....bkkk', '.....bcc', '......cc', '......cc', '........', '........']),
  malpa_rece: sym(['........', '........', '........', '........', '........', '........', '........', '........', '....bbbb', '.kkkbbbb', 'kaaakbbb', 'kaaak.bb', 'kaaak...', 'kaaak...', 'kbbbk...', 'kbbbk...'])
});
// BABCIA JOLA (2.23) – NERO: mały czarny piesek z wielkimi przestraszonymi oczami i czerwoną obrożą (c).
// LABRAPIESEŁ: wielki, biały i puchaty; bez czarnego obrysu (futro ma miękki brzeg w kolorze b), d = oklapnięte uszy, c = język.
Object.assign(TPL, {
  nero: sym(['........', '........', '........', '.kk.kkkk', 'kaakaaaa', 'kaaaaaaa', 'kaawwwaa', 'kaawkwaa', '.kawwwaa', '..kaabbb',
    '..kabbkk', '...kabbb', '...kcccc', '..kaaaaa', '..kaakaa', '..kkk.kk']),
  labrapiesel: sym(['........', '....bbbb', '...baaaa', '.ddaaaaa', 'dddaaaaa', 'dddakkaa', 'dddakwaa', 'dddaaaab', '.ddaaabb', '..baabkk',
    '..baaabb', '.baaaaak', 'baaaaacc', 'baaaaacc', 'baaabaaa', 'bbbb.bbb']),
  labra_pysk: sym(['........', '........', '........', '........', '........', '........', '........', '.......b', '.....bkk', '....bbkk',
    '....bbbb', '.....bbk', '......cc', '......cc', '........', '........']),
  labra_tulow: sym(['........', '........', '........', '........', '........', '....aaaa', '...aaaaa', '.aaaaaaa', 'aaaaaaaa', 'aaaaaaaa',
    'aaaaaaaa', 'aaaaaaaa', 'aaaaaaaa', 'aaaaaaaa', '.aaa.aaa', '.bbb....']),
  labra_ogon: sym(['........', '......aa', '.....aaa', '.....aaa', '.....aaa', '......aa', '......aa', '......aa', '.....aaa', '...aaaaa',
    '..aaaaaa', '..aaaaaa', '...aaaaa', '........', '........', '........'])
});
export const PLASTERKI = {
  tyran: [['tyran_pysk', 4], ['tyran_glowa', 1, true], ['tyran_glowa', 2], ['tyran_lapki', 1, true], ['tyran_tulow', 4], ['tyran_plecy', 2], ['tyran_kuper', 1], ['tyran_ogon', 2]],
  malpa: [['malpa_buzia', 1], ['malpa_rece', 1], ['malpa', 1, true], ['malpa', 5]],
  labrapiesel: [['labra_pysk', 2], ['labrapiesel', 1, true], ['labrapiesel', 3], ['labra_tulow', 5], ['labra_ogon', 2]]
};

export function ozdob(wzor, rodzaj, forma, kolor = 'c') {
  const R = wzor.map(r => [...r.padEnd(16, '.').slice(0, 16)]), W = 16, c = kolor;
  while (R.length < 16) R.unshift(Array(W).fill('.'));   // krótsze szablony z części 1 – stawiamy na ziemi
  const daj = (x, y, ch) => { if (y >= 0 && y < 16 && x >= 0 && x < W && R[y][x] === '.') R[y][x] = ch; };
  const dajObie = (x, y, ch) => { daj(x, y, ch); daj(W - 1 - x, y, ch); };   // symetrycznie
  const gora = x => { let y = 0; while (y < 16 && R[y][x] === '.') y++; return y; };   // pierwszy zajęty wiersz w kolumnie
  // gdy nad głową nie ma miejsca, a pod spodem jest – przesuwamy postać w dół
  const potrzeba = forma >= 3 ? 3 : 2;
  let T = 0; while (T < 15 && !/[^.]/.test(R[T].join(''))) T++;
  let dol = 0; while (dol < 15 && !/[^.]/.test(R[15 - dol].join(''))) dol++;
  const przesun = Math.max(0, Math.min(potrzeba - T, dol));
  for (let i = 0; i < przesun; i++) { R.pop(); R.unshift(Array(W).fill('.')); }
  // „głowa”: pierwszy wiersz, w którym postać ma co najmniej 6 pól szerokości (pomija czułki i uszy)
  let H = 0; while (H < 15 && R[H].join('').replace(/^\.+|\.+$/g, '').length < 6) H++;
  const glowa = R[H].join(''), L = Math.min(glowa.search(/[^.]/), 6), P = W - 1 - L;
  const sr = Math.min(gora(7), gora(8));   // czubek głowy na środku
  const duza = forma >= 3;
  // ozdoba stoi na postaci: kolumna x dostaje piksele od swojego czubka w górę
  const slupek = (x, ile, ch = c) => { const y0 = gora(x); for (let i = 1; i <= ile; i++) daj(x, y0 - i, ch); };
  const slupekObie = (x, ile, ch = c) => { slupek(x, ile, ch); slupek(W - 1 - x, ile, ch); };
  if (rodzaj === 'rogi') {
    slupekObie(L + 1, duza ? 3 : 2); slupekObie(L, duza ? 2 : 1);
    if (duza) { const y = gora(L + 1); dajObie(L + 1, y - 1, 'k'); }
  } else if (rodzaj === 'korona') {
    for (let x = Math.max(L + 1, 4); x <= 7; x++) slupekObie(x, 1);
    slupekObie(Math.max(L + 1, 4), 2); slupekObie(7, duza ? 3 : 2);
    if (duza) { slupekObie(Math.max(L + 1, 4) + 1, 2); const y = gora(7); dajObie(7, y - 1, 'w'); }
  } else if (rodzaj === 'plomien') {
    slupekObie(7, duza ? 4 : 3); slupekObie(6, duza ? 3 : 2); if (duza) { slupekObie(5, 2); dajObie(7, gora(7) - 1, 'w'); }
  } else if (rodzaj === 'kolce') {
    for (let x = 0; x < W; x++) { const y = gora(x); if (y < 16 && (duza ? x % 2 === 0 : x % 3 === 1)) { daj(x, y - 1, c); if (duza) daj(x, y - 2, c); } }
  } else if (rodzaj === 'czulki') {
    const y = sr; dajObie(5, y - 1, 'k'); dajObie(4, y - 2, 'k'); dajObie(3, y - 3, c); if (duza) { dajObie(2, y - 3, c); dajObie(3, y - 4, c); dajObie(2, y - 4, c); }
  } else if (rodzaj === 'liscie') {
    slupekObie(7, 2); dajObie(5, sr - 2, c); dajObie(6, sr - 1, c); dajObie(4, sr - 2, c);
    if (duza) { slupekObie(7, 3); dajObie(3, sr - 3, c); dajObie(4, sr - 3, c); }
  } else if (rodzaj === 'pletwa') {
    slupekObie(7, duza ? 4 : 3, c); slupekObie(6, duza ? 2 : 1, c);
  } else {   // grzywa / czub
    slupekObie(7, duza ? 4 : 3); slupekObie(6, duza ? 3 : 2); slupekObie(5, duza ? 2 : 1);
  }
  return R.map(r => r.join(''));
}
