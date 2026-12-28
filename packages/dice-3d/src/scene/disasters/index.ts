import type { DiceSetId } from '../../model/diceSets';
import type { Triumph } from '../triumphs/theatre';
import { miscue } from './billiards';
import { bloodMoon } from './bloodMoon';
import { cursed } from './bone';
import { blueScreen } from './code';
import { dusty } from './dragon';
import { fizzle } from './ember';
import { wrongHour } from './fate';
import { smudged } from './forgotten';
import { thawed } from './frost';
import { storm } from './gems';
import { strayStone } from './glass';
import { digested } from './jelly';
import { stickyTape } from './kintsugi';
import { blackHole } from './night';
import { unbroken } from './obsidian';
import { greyDay } from './opal';
import { badMark } from './paper';
import { devoured } from './phylactery';
import { blownUp } from './pixels';
import { rusted } from './steel';

/** What each set does for its natural 1: its 20, gone wrong. */
export const DISASTERS: Record<DiceSetId, Triumph> = {
  gems: storm,
  ember: fizzle,
  dragon: dusty,
  obsidian: unbroken,
  bone: cursed,
  frost: thawed,
  night: blackHole,
  steel: rusted,
  fate: wrongHour,
  code: blueScreen,
  billiards: miscue,
  glass: strayStone,
  pixels: blownUp,
  paper: badMark,
  phylactery: devoured,
  opal: greyDay,
  kintsugi: stickyTape,
  jelly: digested,
  forgotten: smudged,
  eclipse: bloodMoon,
};
