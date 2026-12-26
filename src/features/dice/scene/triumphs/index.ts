import type { DiceSetId } from '../../model/diceSets';
import type { Gem } from '../../model/gems';
import { billiards } from './billiards';
import { bone } from './bone';
import { code } from './code';
import { dragon } from './dragon';
import { eclipse } from './eclipse';
import { ember } from './ember';
import { fate } from './fate';
import { forgotten } from './forgotten';
import { frost } from './frost';
import { gems } from './gems';
import { glass } from './glass';
import { jelly } from './jelly';
import { kintsugi } from './kintsugi';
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
  gems, ember, dragon, obsidian, bone, frost, night, steel, fate, code, billiards, glass, pixels, paper, phylactery, opal, kintsugi, jelly, forgotten, eclipse,
};

/** Those that shine in a colour of their d20, which is that of the theme. */
export const OWN_LIGHT: Partial<Record<DiceSetId, (gem: Pick<Gem, 'ramp' | 'metal'>) => string>> = { jelly: ({ ramp }) => ramp[3] };

/** No common glow for them: it would betray what the first ones are made of, wash out the colours of a page or of a cloth, and the last one has a sun. */
export const WITHOUT_GLOW: readonly DiceSetId[] = ['pixels', 'paper', 'billiards', 'forgotten', 'eclipse'];
