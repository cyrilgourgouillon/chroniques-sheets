import type { DiceSetId } from '../../model/diceSets';
import { billiards } from './billiards';
import { bone } from './bone';
import { code } from './code';
import { dragon } from './dragon';
import { ember } from './ember';
import { fate } from './fate';
import { frost } from './frost';
import { gems } from './gems';
import { glass } from './glass';
import { night } from './night';
import { obsidian } from './obsidian';
import { opal } from './opal';
import { paper } from './paper';
import { phylactery } from './phylactery';
import { pixels } from './pixels';
import { steel } from './steel';
import type { Triumph } from './theatre';

/** What each set does for its natural 20. */
export const TRIUMPHS: Record<DiceSetId, Triumph> = {
  gems, ember, dragon, obsidian, bone, frost, night, steel, fate, code, billiards, glass, pixels, paper, phylactery, opal,
};

/** A soft glow would betray what they are made of. */
export const HARD_EDGED: readonly DiceSetId[] = ['pixels', 'paper'];
