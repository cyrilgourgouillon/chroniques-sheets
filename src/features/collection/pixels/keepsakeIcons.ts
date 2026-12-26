import type { PixelGrid } from '@/features/appearance/pixels/PixelGrid';
import { drawRows } from '@/features/appearance/pixels/rows';
import type { EventKeepsake, WordKeepsake } from '../model/keepsakes';

/** The same few colours for all of them, as if they came out of one box of paint. */
const PAINTS = {
  o: '#1d1328',
  k: '#1d1328',
  w: '#fffaf0',
  g: '#aeb1c6',
  G: '#6f7390',
  r: '#d8354a',
  R: '#ff8f7a',
  d: '#8a1f3a',
  y: '#ffd45e',
  a: '#f0902e',
  b: '#a5663c',
  B: '#d39a62',
  D: '#6a4230',
  n: '#4fb676',
  N: '#2f7a52',
  u: '#4f8fe0',
  U: '#a9d8ff',
  v: '#8a5fc0',
  V: '#c9a5f0',
  p: '#f5a5b8',
  c: '#f3dfc2',
};
const whole = (...rows: readonly string[]) => drawRows(rows, PAINTS);
/** Written by its left half. */
const mirrored = (...halves: readonly string[]) => whole(...halves.map((half) => half + [...half].reverse().join('')));

export const IVY_KEEPSAKE_ICON = whole(
  '................',
  '....n.....nn....',
  '....nn...nNn....',
  '...nNNn.nnN.....',
  '....nNn..NN.....',
  '.....NN.NN......',
  '......NBN..nnn..',
  '.......B..nNNn..',
  '...nnn.B.nNNn...',
  '...nNNnB.NN.....',
  '....nnNBNN......',
  '......NB..nn....',
  '.......B.nNNn...',
  '......B.NNn.....',
  '......BN........',
  '.....B..........',
);

/** What was said, and what happened, sixteen pixels wide. */
export const KEEPSAKE_ICONS: Record<WordKeepsake | EventKeepsake, PixelGrid> = {
  meow: mirrored('........', '.oo.....', '.ogo....', '.opgo...', '.opggooo', '.ogggGgG', 'oggggggg', 'ogwwoggg', 'ogwwoggg', 'ogggggww', 'oGGggwwp', 'ogggwwkw', 'oGGggwwk', '.ogggwww', '..oooooo', '........'),
  abracadabra: mirrored('........', '..ooo...', '.onnno..', 'onwwnno.', 'onwkwnoo', 'onwkwnnn', 'onnwnnnn', 'onnnnnnn', 'onnnnnkn', 'onkkkkkk', '.onnnnnn', '.oNnwwww', 'onNnwwww', 'onnoNwww', '.ooo.ooo', '........'),
  tavern: whole('..ooooooooo.....', '.owwwwwwwwwo....', 'owwwwwwwwwwwo...', 'owwwwwwwwwwwo...', '.owwoywwyowwoooo', '.oyoyyoyyyoyoggo', '.oyyyyyyyyyaoogo', '.oyayyyayyyao.go', '.oyayyyayyyao.go', '.oyayyyayyyao.go', '.oyayyyayyyaoogo', '.oyayyyayyyaoggo', '.oyyyyyyyyyaooo.', '.oggggggggggo...', '.oooooooooooo...', '................'),
  mimic: whole('................', '..oooooooooooo..', '.obBBBBBBBBBBbo.', 'obbwkbbbbbbwkbbo', 'obbwwbbbbbbwwbbo', 'oyyyyyyyyyyyyyyo', 'owwowwowwowwowwo', '.oddddddddddddo.', '.oddddppppddddo.', 'owdwwdppppdwwdwo', 'oyyyyyppppyyyyyo', 'obbbbbppppbbbbbo', 'obbbbbbppbbbbbbo', 'obbbbbbbbbbbbbbo', 'oDDDDDDDDDDDDDDo', 'oooooooooooooooo'),
  cheat: whole('...oooooooooo...', '..owwwwwwwwwwo..', '..owrwwwwwwwwo..', '..owwwwwwwwwwo..', '..owwwwkkwwwwo..', '..owwwkkkkwwwo..', '..owwkkkkkkwwo..', '..owkkkkkkkkwo..', '..owkkkkkkkkwo..', '..owkkwkkwkkwo..', '..owwwwkkwwwwo..', '..owwwkkkkwwwo..', '..owwwwwwwwwwo..', '..owwwwwwwwrwo..', '..owwwwwwwwwwo..', '...oooooooooo...'),
  dracarys: whole('.......o........', '......oro.......', '.....orro...o...', '..o..orrro.oro..', '.oro.orrrooro...', '.orroorrrrrro...', '.orrrrraarrrro..', '.orrraaaaarrro..', 'orrraaayaaarrro.', 'orraaayyyaarrro.', 'orraayyyyyaarro.', 'orraayywyyaarro.', 'oraayywwwyyaaro.', '.oraywwwwwyaro..', '..orayywyyaro...', '...ooooooooo....'),
  nox: whole('................', '.....ooooo......', '...oocccco......', '..occccoo....y..', '..occco.........', '.occcco..w......', '.occcco.........', '.occcco.....w...', '.occccco........', '.occcccco....o..', '..occccccoooco..', '..occcccccccco..', '...occcccccco...', '....oocccccoo...', '......ooooo.....', '................'),
  mellon: mirrored('.....ooo', '...ooUUU', '..oUUooo', '.oUoovvv', '.oUovvvv', 'oUovvvvy', 'oUovvyyy', 'oUovvvyy', 'oUovvvyv', 'oUovvvvv', 'oUovvvvv', 'oUovvvvy', 'oUovvvvv', 'oUovvvvv', 'oUovvvvv', 'oooooooo'),
  yeepee: mirrored('.......y', '.......y', '..r.....', '...r...w', '....r...', '.....y..', '.u....y.', '..uuU..w', '..uuU..w', '.u....y.', '.....y..', '....r...', '...r...w', '..r.....', '.......y', '.......y'),
  answer: whole('................', '................', '.....yy..yyyyy..', '....yyy.yyyyyyy.', '...yyyy.yy...yy.', '..yy.yy......yy.', '.yy..yy.....yyy.', '.yy..yy....yyy..', '.yyyyyyy..yyy...', '.yyyyyyy.yyy....', '.....yy.yyy.....', '.....yy.yyyyyyy.', '.....yy.yyyyyyy.', '................', '................', '................'),
  dog: mirrored('........', '...ooooo', '.oobbbbb', 'oDDobbbb', 'oDDDobbb', 'oDDDobbb', 'oDDobwkb', '.oDobkkb', '..oobbBB', '...obBBk', '...oBBkk', '...oBBBk', '...ooBBo', '....ooop', '......op', '.......o'),
  insult: whole('............oo..', '...........oBbo.', '..........obBbo.', '.........ooboo..', '........oDo.....', '.......oDo...yy.', '..oooooDo....y..', '.oBBBoDo....yy..', 'oBBcBBbo....yy..', 'oBckkBbo........', 'oBckkcBo.y......', 'obBccBBoyy......', 'obbBBBbo........', '.obbbbo.........', '..oooo..........', '................'),
  jail: whole('oooooooooooooooo', 'ogggggggggggggGo', 'oooooooooooooooo', 'og..og..og..og..', 'og..ogrrog..og..', 'og.rogrrogr.og..', 'og.rogrrogrrog..', 'ogrrogwwogrrog..', 'ogrRogwwogRrog..', 'ogrrogwwogrrog..', 'ogrrogrrogrrog..', 'og.rogrrogr.og..', 'og..ogddog..og..', 'oooooooooooooooo', 'ogggggggggggggGo', 'oooooooooooooooo'),
  box: whole('......y..y......', '...y...yy...y...', '....y......y....', '.....orro..u....', '..ooorRRrooUuo..', '.obborrrroUuuobo', '.obbboddoouuoobo', '.obbbboooooobbbo', '.oyyyyyyyyyyyyyo', '.obbbbbbyybbbbbo', '.oBBBBBByyBBBBBo', '.obbbbbbbbbbbbbo', '.oDDDDDDDDDDDDDo', '.oyDDDDDDDDDDDyo', '.ooooooooooooooo', '................'),
  visit: whole('................', '..cc.cc.........', '..cc.cc.........', 'cc.....cc.......', 'cc.ccc.cc.......', '..ccccc.........', '..ccccc.........', '...c.c...cc.cc..', '.........cc.cc..', '.......cc.....cc', '.......cc.ccc.cc', '.........ccccc..', '.........ccccc..', '..........c.c...', '................', '................'),
  moth: mirrored('........', '.....g..', '......g.', '.ooo..oo', 'occcoooG', 'occbccog', '.occbcoG', '.oocccog', '...oocoG', '..occcog', '.ocbccoG', '.occcoog', '..oooo.o', '........', '........', '........'),
  hamster: mirrored('........', '.ooo....', 'obbboooo', 'obpbbbbb', '.obbbbbb', '.obbbbbB', 'obbwkbBw', 'obbkkbww', 'obbbbwww', 'obwwwwpp', 'obwwwwww', '.owwwwwk', '.obwwwww', '..oobwww', '....oooo', '........'),
  lostEye: mirrored('........', '........', '.....ooo', '...oowww', '..owwwnn', '.owwwnNk', 'owwwwnkk', 'owwwwnkk', '.owwwnNk', '..owwwnn', '...oowww', '.....ooo', '......r.', '.....r..', '........', '........'),
  marshmallow: whole('..........ooo...', '.........owwwo..', '........owwwwwo.', '........owccwwo.', '........occaaco.', '.........occco..', '........boooo...', '.......bb.......', '......bb........', '.....bb...r.....', '....bb...rar....', '...bb..rrayarr..', '..bb...raayyar..', '.bb....rayyyar..', '.b......rrrrr...', '................'),
  whelp: mirrored('........', '.oo.....', '.oyo....', '..oyoooo', '..orRRRR', '.orRRRRr', '.orRrrrr', '.orywkrr', '.orykkrr', '..orrrrr', '..orrrrr', '...orrkr', '...orccc', '....occc', '.....ooo', '........'),
  nothing: whole('......g..g......', '...g........g...', '................', '.g....yyyy....g.', '.....yy..yy.....', '.........yy.....', '.g......yy....g.', '.......yy.......', '.......yy.......', '.g............g.', '.......yy.......', '.......yy.......', '.g............g.', '...g........g...', '......g..g......', '................'),
  grave: whole('................', '.....oooooo.....', '...ooggggggoo...', '..ogggggggggGo..', '..oggGGGGGggGo..', '..ogggggggggGo..', '..oggGGGGGggGo..', '..ogggggggggGo..', '..ogggggggggGo..', '..ogggggggggGo..', '..ogggggggggGo..', '.nogggggggggGon.', 'nnnonngggngnonnn', 'nNnnnnNnnnnNnnnn', '.NNNNNNNNNNNNNN.', '................'),
  race: whole('.......oooo.....', '.....oorrrroo...', 'w...orrrRRrrro..', '...orrrRRRRrrro.', '...orrRRRRRRrro.', 'ww.orRRwwwwRRro.', '...orRRRwwRRRro.', '...oRRRRRRRRRRo.', 'w..oddddddddddo.', '...oddrrrrrrddo.', '....oddrrrrddo..', '.....ooddddoo...', '.......oooo.....', 'BBB.BBBBBB.BBBBB', '.DD..DDDD...DDD.', '................'),
  credits: mirrored('........', '..ooo...', '.orrro..', 'orRRrro.', 'orRrrrro', 'orrrrrrr', 'orrrrrrr', 'orrrrrrr', '.orrrrrr', '..orrrrr', '...orrrr', '....orrr', '.....orr', '......or', '.......o', '........'),
  code: whole('.....oo.........', '......oo........', '.......oo.......', '.......oo.......', '..oooooooooooo..', '.oggggggggggggo.', 'oggggggggggggggo', 'oggoggggggggrrgo', 'ogooogggggggrrgo', 'oggoggGgGrrgggGo', 'oggggggggrrgggGo', 'oGGGGGGGGGGGGGGo', '.oGGGooooooGGGo.', '..ooo......ooo..', '................', '................'),
  everyDie: whole('.......oo.......', '......owwo......', '.....owwyyo.....', '.....oyyyyo.....', '......oyyo......', '....oo.oo.oo....', '...oVVo..oNNo...', '..oVwvvooNwNNo..', '..ovvvvooNNNNo..', '...ovvo..onno...', '..oooo.oo.oooo..', '.oRRo.oUUo.oyyo.', 'oRwrroUwuuoywaao', 'orrrrouuuuoaaaao', '.orro.ouuo.oaao.', '..oo...oo...oo..'),
  tower: whole('........oo......', '.......oyyo.....', '......oyyaao....', '.....oooooooo...', '.....oUUUUuo....', '.....oUwwuuo....', '.....oUwuuuo....', '.....ouuuuuo....', '....oooooooo....', '...onnnnnnNNo...', '...onnwwnnNNo...', '...onnwnnNNNo...', '....oNNNNNNo....', '.oooooooooooooo.', '.orryrrrrrryrdo.', '.oooooooooooooo.'),
  ritual: whole('.......y........', '..y...oooo...y..', '....ooywwyoo....', '...oywkkkkwyo...', '...oykkkkkkyo...', 'y.oywkkkkkkwyo.y', '..oywkkkkkkwyo..', '...oykkkkkkyo...', '...oywkkkkwyo...', '..y.ooywwyoo.y..', '......oooo......', '..oooo....oooo..', '.oyyaao..oUggGo.', '.oyayao..oggGGo.', '.oyaaao..ogGGGo.', '..oooo....oooo..'),
};
