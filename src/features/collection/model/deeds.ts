import {
  DEATH_SAVE_SUCCESS, deathSaveMarks, isCollectionFight, restOf,
} from '@/features/character/model';
import { rollContribution } from '@/features/session/model';
import { DICE_SETS, type DiceSetId, type Roll } from '@/features/dice/model';
import type { TranslationKey } from '@/shared/i18n';
import { fieldText } from '@/shared/sheet/fieldText';
import {
  concentrationSpell, pendingConcentrationSave, readHitPoints, type SheetHistoryEntry,
} from '@/shared/sheet/model';
import type { SheetData } from '@/shared/sheet/types';

/** What the collection remembers of the games, all characters together. */
export type Deed = 'naturalOnes' | 'naturalTwenties' | 'highestBlows' | 'returns' | 'heldSpells' | 'nights' | 'longFights' | 'twists' | 'commands' | 'handThrows' | 'copies' | 'touches' | 'deathSaves' | 'themes';
/** What was just done. A theme only counts the first time. */
export type Deeds = Partial<Record<Exclude<Deed, 'themes'>, number>> & { theme?: string };

interface Find {
  set: DiceSetId;
  /** Without one, the set comes once enough of the others are found. */
  earnedBy?: { deed: Deed; times: number };
  /** Told once it is done. */
  storyKey: TranslationKey;
  /** What the notebook says of it before. */
  riddleKey: TranslationKey;
}

/** The long rests after which a cat has made up its mind. */
export const NIGHTS_BEFORE_CAT = 10;
/** How close it has come in the meantime, from 0 to 1. The first night, nobody has seen it. */
export const nearnessOfCat = (nights: number) => (nights ? Math.min(1, nights / (NIGHTS_BEFORE_CAT - 1)) : undefined);
/** The sets that call the last one. Not all of them: who never casts a spell will not hold any. */
export const SETS_BEFORE_OPAL = 10;
const COPIES = 3;
/** A sheet that writes itself to a file is as safe as with all its copies. */
export const LINKED_FILE: Deeds = { copies: COPIES };

export const FINDS: readonly Find[] = [
  {
    set: 'ember', earnedBy: { deed: 'naturalOnes', times: 10 }, storyKey: 'emberStory', riddleKey: 'emberRiddle',
  },
  {
    set: 'dragon', earnedBy: { deed: 'naturalTwenties', times: 10 }, storyKey: 'dragonStory', riddleKey: 'dragonRiddle',
  },
  {
    set: 'obsidian', earnedBy: { deed: 'highestBlows', times: 5 }, storyKey: 'obsidianStory', riddleKey: 'obsidianRiddle',
  },
  {
    set: 'bone', earnedBy: { deed: 'returns', times: 3 }, storyKey: 'boneStory', riddleKey: 'boneRiddle',
  },
  {
    set: 'frost', earnedBy: { deed: 'heldSpells', times: 5 }, storyKey: 'frostStory', riddleKey: 'frostRiddle',
  },
  {
    set: 'night', earnedBy: { deed: 'nights', times: 3 }, storyKey: 'nightStory', riddleKey: 'nightRiddle',
  },
  {
    set: 'steel', earnedBy: { deed: 'longFights', times: 1 }, storyKey: 'steelStory', riddleKey: 'steelRiddle',
  },
  {
    set: 'fate', earnedBy: { deed: 'twists', times: 5 }, storyKey: 'fateStory', riddleKey: 'fateRiddle',
  },
  {
    set: 'code', earnedBy: { deed: 'commands', times: 25 }, storyKey: 'codeStory', riddleKey: 'codeRiddle',
  },
  {
    set: 'billiards', earnedBy: { deed: 'handThrows', times: 30 }, storyKey: 'billiardsStory', riddleKey: 'billiardsRiddle',
  },
  {
    set: 'glass', earnedBy: { deed: 'themes', times: 6 }, storyKey: 'glassStory', riddleKey: 'glassRiddle',
  },
  {
    set: 'pixels', earnedBy: { deed: 'touches', times: 20 }, storyKey: 'pixelsStory', riddleKey: 'pixelsRiddle',
  },
  {
    set: 'paper', earnedBy: { deed: 'copies', times: COPIES }, storyKey: 'paperStory', riddleKey: 'paperRiddle',
  },
  {
    set: 'phylactery', earnedBy: { deed: 'deathSaves', times: 6 }, storyKey: 'phylacteryStory', riddleKey: 'phylacteryRiddle',
  },
  { set: 'opal', storyKey: 'opalStory', riddleKey: 'opalRiddle' },
];

export const FOUND_SETS = DICE_SETS.map(({ id }) => id).filter((id) => FINDS.some(({ set }) => set === id));

const isHighest = (dice: Roll['dice']) => dice.length > 0 && dice.every(({ value, sides, dropped }) => dropped || value === sides);

/** The blows of a weapon whose damage dice could not be higher, critical hits included. */
export function countHighestBlows({
  request, dice, damage, strikes,
}: Roll) {
  if (strikes) return strikes.filter((strike) => strike.damage && isHighest(strike.damage.dice)).length;
  if (damage) return isHighest(damage.dice) ? 1 : 0;
  // The dice that complete a critical hit belong to a blow already counted.
  return request.isDamage && request.alreadyDealt === undefined && isHighest(dice) ? 1 : 0;
}

const D20 = 20;

/** The times when the second d20 changed everything: an advantage that wiped out a 1, a disadvantage that took a 20 away. */
function countTwists({ dice, strikes }: Roll) {
  return (strikes?.map(({ result }) => result.dice) ?? [dice]).filter((thrown) => {
    const [one, other, ...more] = thrown.filter(({ sides }) => sides === D20);
    if (!other || more.length || one.dropped === other.dropped) return false;
    const [kept, lost] = one.dropped ? [other, one] : [one, other];
    return kept.value !== lost.value && (lost.value === 1 || lost.value === D20);
  }).length;
}

export function deedsOfRoll(roll: Roll, { theme, isByHand }: { theme: string; isByHand: boolean }): Deeds {
  const eligible = roll.request.fromSheet === true && roll.request.expression.groups.filter(({ sides }) => sides === D20).reduce((count, group) => count + group.count, 0) === 1;
  const { failures, triumphs } = eligible ? rollContribution(roll) : {};
  return {
    naturalOnes: failures, naturalTwenties: triumphs, highestBlows: countHighestBlows(roll), twists: eligible ? countTwists(roll) : 0, handThrows: isByHand ? 1 : 0, theme,
  };
}

export function deedsOfChange({
  before, changes, mergeKey, label,
}: SheetHistoryEntry<SheetData>): Deeds {
  // A sheet that replaces another has lived nothing.
  if (label) return {};
  if (restOf(mergeKey)) return { nights: restOf(mergeKey) === 'long' ? 1 : 0 };
  const after = { ...before };
  changes.forEach(({ field, after: value }) => { after[field] = value; });
  const wasDown = fieldText(before.points_vie_actuel).trim() !== '' && readHitPoints(before).current === 0;
  const spell = concentrationSpell(before);
  const isHeld = pendingConcentrationSave(before) !== null && pendingConcentrationSave(after) === null && concentrationSpell(after) === spell;
  return {
    returns: wasDown && readHitPoints(after).current > 0 ? 1 : 0,
    heldSpells: isHeld ? 1 : 0,
    longFights: !isCollectionFight(before) && isCollectionFight(after) ? 1 : 0,
    deathSaves: Math.max(0, deathSaveMarks(after, DEATH_SAVE_SUCCESS) - deathSaveMarks(before, DEATH_SAVE_SUCCESS)),
    touches: changes.filter(({ field }) => field.startsWith('avatar_')).length,
  };
}
