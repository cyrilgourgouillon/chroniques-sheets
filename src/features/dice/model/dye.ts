import { closestGem, GEM_NAMES, GEMS } from './gems';
import { diceSetNamed, type DiceSetId } from './diceSets';
import {
  channelsOfHex, hueOf, tintTowards, type Channels, type Tint,
} from './tint';

/** What `--dice-dye` says when the d20 is like the other dice of its set, and `--dice-tint` when a set keeps its own colour. */
export const NO_DYE = 'none';

/** The gems are matched on the light itself, as the 3D scene counts it, and not on what a screen is told. */
const linear = (channel: number) => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);

/** The hue of a dye, which is the accent of a theme, the name of a gem, or `none`. */
export function hueOfDye(dye: string) {
  if (dye === NO_DYE || !dye) return undefined;
  const gem = GEM_NAMES.find((name) => name === dye);
  return gem ? GEMS[gem].hue : hueOf(channelsOfHex(dye).map(linear) as unknown as Channels);
}

/** What a dye does to a set that has a single colour. Null when it keeps its own. */
export function tintOf(set: DiceSetId, dye: string): Tint | null {
  const { ownHue } = diceSetNamed(set);
  const hue = hueOfDye(dye);
  return ownHue && hue !== undefined ? tintTowards(GEMS[closestGem(hue)].ramp[2], ownHue) : null;
}
