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
