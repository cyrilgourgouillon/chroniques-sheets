import type { D20Color, DiceSetId } from './diceSets';
import { GEMS } from './gems';

/** What a set of a single colour is recognized by, as it is found. */
const OWN_COLORS: Partial<Record<DiceSetId, string>> = {
  ember: '#d8480f', obsidian: '#3b2d57', fate: '#201b2b', code: '#0c9a35', paper: '#2b4a9e', phylactery: '#b3183a', kintsugi: '#5f9588', jelly: '#5cb524', forgotten: '#7f3a63',
};

/** The colour that each choice shows. `whole` is the set that takes it entirely: any other has several of its own, and there is none to show. */
export function swatchOf(color: D20Color, whole: DiceSetId | null): string | undefined {
  if (color === 'theme') return 'var(--stone)';
  if (color !== 'set') return GEMS[color].ramp[2];
  return whole ? OWN_COLORS[whole] : undefined;
}
