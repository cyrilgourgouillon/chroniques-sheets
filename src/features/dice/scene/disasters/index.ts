import type { DiceSetId } from '../../model/diceSets';
import { bloodMoon } from '../triumphs/eclipse';
import type { Triumph } from '../triumphs/theatre';
import { miscue } from './billiards';
import { toDust } from './bone';
import { blueScreen } from './code';
import { pittance } from './dragon';
import { fizzle } from './ember';
import { wrongHour } from './fate';
import { vanished } from './forgotten';
import { thinIce } from './frost';
import { strayStone } from './glass';
import { digested } from './jelly';
import { stickyTape } from './kintsugi';
import { blackHole } from './night';
import { unbroken } from './obsidian';
import { greyDay } from './opal';
import { badMark } from './paper';
import { devoured } from './phylactery';
import { blownUp } from './pixels';
import { meltdown } from './steel';

/** What each set does for its natural 1: its 20, gone wrong. The Gems have the storm, see `criticalFailure`. */
export const DISASTERS: Partial<Record<DiceSetId, Triumph>> = {
  ember: fizzle,
  dragon: pittance,
  obsidian: unbroken,
  bone: toDust,
  frost: thinIce,
  night: blackHole,
  steel: meltdown,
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
  forgotten: vanished,
  eclipse: bloodMoon,
};
