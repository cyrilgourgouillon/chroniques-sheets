import {
  activeConditions, activeEffects, currentRound, DEATH_SAVE_ACTION, DEATH_SAVE_BOXES, DEATH_SAVE_FAILURE, DEATH_SAVE_SUCCESS, deathSaveMarks, exhaustionLevel, isPartSpent, restOf, TURN_PARTS, type TurnPart,
} from '@/features/character/model';
import { rollContribution } from '@/features/session/model';
import {
  conjunctionOf, DICE_SETS, type DiceSetId, type Roll,
} from '@/features/dice/model';
import type { TranslationKey } from '@/shared/i18n';
import { fieldText } from '@/shared/sheet/fieldText';
import {
  concentrationSpell, getSheetChanges, pendingConcentrationSave, readHitPoints, type SheetHistoryEntry,
} from '@/shared/sheet/model';
import type { SheetData } from '@/shared/sheet/types';

/** What the collection remembers of the games, all characters together. */
export type Deed = 'naturalOnes' | 'naturalTwenties' | 'highestBlows' | 'returns' | 'heldSpells' | 'nights' | 'longFights' | 'twists' | 'commands' | 'handThrows' | 'copies' | 'touches' | 'deathSaves' | 'narrowEscapes' | 'conjunctions' | 'afflictions' | 'lastLines' | 'jsonFixes' | 'themes';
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

/** The rounds that make a fight a long one. */
const LONG_FIGHT = 10;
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
    set: 'code', earnedBy: { deed: 'jsonFixes', times: 5 }, storyKey: 'codeStory', riddleKey: 'codeRiddle',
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
  {
    set: 'kintsugi', earnedBy: { deed: 'narrowEscapes', times: 1 }, storyKey: 'kintsugiStory', riddleKey: 'kintsugiRiddle',
  },
  {
    set: 'jelly', earnedBy: { deed: 'afflictions', times: 4 }, storyKey: 'jellyStory', riddleKey: 'jellyRiddle',
  },
  {
    set: 'forgotten', earnedBy: { deed: 'lastLines', times: 1 }, storyKey: 'forgottenStory', riddleKey: 'forgottenRiddle',
  },
  {
    set: 'eclipse', earnedBy: { deed: 'conjunctions', times: 1 }, storyKey: 'eclipseStory', riddleKey: 'eclipseRiddle',
  },
  { set: 'opal', storyKey: 'opalStory', riddleKey: 'opalRiddle' },
];

export const FOUND_SETS = DICE_SETS.map(({ id }) => id).filter((id) => FINDS.some(({ set }) => set === id));
/** The one that nothing gives: neither the box, nor the old code. */
export const RAREST_SET: DiceSetId = 'eclipse';
/** All that can be had at once. */
export const GIVEN_SETS: readonly DiceSetId[] = FOUND_SETS.filter((set) => set !== RAREST_SET);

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
  // Nothing is taken back once it is done, and what a completed roll had already done does not count twice.
  const { failures = 0, triumphs = 0 } = eligible ? rollContribution(roll) : {};
  const known = roll.completes?.roll;
  return {
    naturalOnes: eligible ? Math.max(0, failures) : undefined,
    naturalTwenties: eligible ? Math.max(0, triumphs) : undefined,
    highestBlows: Math.max(0, countHighestBlows(roll) - (known ? countHighestBlows(known) : 0)),
    twists: eligible ? Math.max(0, countTwists(roll) - (known ? countTwists(known) : 0)) : 0,
    // The two of them have to fall together.
    conjunctions: eligible && !known && conjunctionOf(roll.dice) ? 1 : 0,
    handThrows: isByHand ? 1 : 0,
    theme,
  };
}

type Change = SheetHistoryEntry<SheetData>;

function sheetAfter({ before, changes }: Change): SheetData {
  const after = { ...before };
  changes.forEach(({ field, after: value }) => { after[field] = value; });
  return after;
}

/**
 * What a change adds since it was last looked at, or null. Quick changes of the same field are a single line of
 * the history, that grows: whoever tries ten colours in a row has made ten touches all the same.
 */
export function sinceLastLook(change: Change, known: Change | undefined): Change | null {
  if (!known) return change;
  if (known === change) return null;
  const before = sheetAfter(known);
  return { ...change, before, changes: getSheetChanges(before, sheetAfter(change)) };
}

/** A fight that goes on without a turn let go: its round, and the parts of a turn that were used so far. */
export interface Fight {
  round: number;
  parts: readonly TurnPart[];
}

/** The same fight after a change of the sheet. Null once it is over, or once a turn went by without doing anything. */
export function followFight(fight: Fight | null, change: Change): Fight | null {
  if (change.label) return null;
  const [from, to] = [currentRound(change.before), currentRound(sheetAfter(change))];
  if (to === null) return null;
  if (to === from) return fight;
  if (to === 1) return { round: 1, parts: [] };
  const spent = TURN_PARTS.filter((part) => isPartSpent(change.before, part));
  // The rounds may have gone back, when a turn was undone. They cannot have gone on unseen.
  if (!fight || from === null || from > fight.round || !spent.length) return null;
  return { round: to, parts: TURN_PARTS.filter((part) => fight.parts.includes(part) || spent.includes(part)) };
}

/** Long enough, and fought with everything one has. */
export const isLongFight = (fight: Fight | null) => fight !== null && fight.round >= LONG_FIGHT && fight.parts.length === TURN_PARTS.length;

/** Two failures against death, and the next save holds: the third success, or a natural 20. Who marks them by hand counts too. */
function hasNarrowlyEscaped({ before, mergeKey }: Change, after: SheetData) {
  if (deathSaveMarks(before, DEATH_SAVE_FAILURE) !== DEATH_SAVE_BOXES - 1) return false;
  if (deathSaveMarks(before, DEATH_SAVE_SUCCESS) < DEATH_SAVE_BOXES && deathSaveMarks(after, DEATH_SAVE_SUCCESS) === DEATH_SAVE_BOXES) return true;
  return mergeKey === `action:${DEATH_SAVE_ACTION}` && readHitPoints(before).current === 0 && readHitPoints(after).current > 0;
}

/** Everything that acts on a character, for better or for worse, by name. */
const afflictionsOf = (sheet: SheetData) => [
  ...activeEffects(sheet).map((name) => `effect:${name}`), ...activeConditions(sheet).map(({ value }) => value), ...(exhaustionLevel(sheet) ? ['exhaustion'] : []),
];

/** What a change of the sheet tells by itself. A long fight takes many of them: it is followed apart. */
export function deedsOfChange(change: Change): Deeds {
  const { before, changes, mergeKey } = change;
  // A sheet that replaces another has lived nothing.
  if (change.label) return {};
  if (restOf(mergeKey)) return { nights: restOf(mergeKey) === 'long' ? 1 : 0 };
  const after = sheetAfter(change);
  const wasDown = fieldText(before.points_vie_actuel).trim() !== '' && readHitPoints(before).current === 0;
  const spell = concentrationSpell(before);
  const isHeld = pendingConcentrationSave(before) !== null && pendingConcentrationSave(after) === null && concentrationSpell(after) === spell;
  return {
    returns: wasDown && readHitPoints(after).current > 0 ? 1 : 0,
    heldSpells: isHeld ? 1 : 0,
    deathSaves: Math.max(0, deathSaveMarks(after, DEATH_SAVE_SUCCESS) - deathSaveMarks(before, DEATH_SAVE_SUCCESS)),
    narrowEscapes: hasNarrowlyEscaped(change, after) ? 1 : 0,
    afflictions: afflictionsOf(after).filter((name) => !afflictionsOf(before).includes(name)).length,
    // A style that is pasted, or taken back, changes the whole portrait: it is still a single gesture.
    touches: changes.some(({ field }) => field.startsWith('avatar_')) ? 1 : 0,
  };
}
