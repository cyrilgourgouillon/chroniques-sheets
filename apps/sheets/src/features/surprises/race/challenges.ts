import { savingThrowBonus, skillBonus } from '@/features/character/model';
import { t, type TranslationKey } from '@/shared/i18n';
import { ABILITIES, SKILLS } from '@/shared/sheet/abilities';
import type { SheetData } from '@/shared/sheet/types';
import type { FoeName } from './cast';

type Test = { save: 'force' | 'dexterite' | 'constitution' | 'sagesse' } | { skill: (typeof SKILLS)[number]['key'] };

/** What each foe asks for when it is touched, and what comes of it. */
export const CHALLENGES: Record<FoeName, { test: Test; passedKey: TranslationKey; failedKey: TranslationKey }> = {
  mimic: { test: { skill: 'escamotage' }, passedKey: 'raceMimicPassed', failedKey: 'raceMimicFailed' },
  cube: { test: { save: 'constitution' }, passedKey: 'raceCubePassed', failedKey: 'raceCubeFailed' },
  pit: { test: { save: 'dexterite' }, passedKey: 'racePitPassed', failedKey: 'racePitFailed' },
  bat: { test: { skill: 'perception' }, passedKey: 'raceBatPassed', failedKey: 'raceBatFailed' },
  hen: { test: { skill: 'discretion' }, passedKey: 'raceHenPassed', failedKey: 'raceHenFailed' },
  cabbages: { test: { skill: 'tromperie' }, passedKey: 'raceCabbagesPassed', failedKey: 'raceCabbagesFailed' },
  well: { test: { save: 'force' }, passedKey: 'raceWellPassed', failedKey: 'raceWellFailed' },
  tomato: { test: { skill: 'representation' }, passedKey: 'raceTomatoPassed', failedKey: 'raceTomatoFailed' },
  stump: { test: { skill: 'acrobaties' }, passedKey: 'raceStumpPassed', failedKey: 'raceStumpFailed' },
  wolf: { test: { skill: 'dressage' }, passedKey: 'raceWolfPassed', failedKey: 'raceWolfFailed' },
  mushroom: { test: { save: 'constitution' }, passedKey: 'raceMushroomPassed', failedKey: 'raceMushroomFailed' },
  wisp: { test: { save: 'sagesse' }, passedKey: 'raceWispPassed', failedKey: 'raceWispFailed' },
  crab: { test: { skill: 'nature' }, passedKey: 'raceCrabPassed', failedKey: 'raceCrabFailed' },
  siren: { test: { skill: 'intuition' }, passedKey: 'raceSirenPassed', failedKey: 'raceSirenFailed' },
  quicksand: { test: { skill: 'survie' }, passedKey: 'raceQuicksandPassed', failedKey: 'raceQuicksandFailed' },
  gull: { test: { skill: 'intimidation' }, passedKey: 'raceGullPassed', failedKey: 'raceGullFailed' },
  lava: { test: { skill: 'athletisme' }, passedKey: 'raceLavaPassed', failedKey: 'raceLavaFailed' },
  kobold: { test: { skill: 'persuasion' }, passedKey: 'raceKoboldPassed', failedKey: 'raceKoboldFailed' },
  book: { test: { skill: 'arcanes' }, passedKey: 'raceBookPassed', failedKey: 'raceBookFailed' },
  flame: { test: { save: 'dexterite' }, passedKey: 'raceFlamePassed', failedKey: 'raceFlameFailed' },
};

/** The roll that a foe asks for, with the bonus that the sheet gives. */
export function testOf(foe: FoeName, data: SheetData) {
  const { test } = CHALLENGES[foe];
  if ('save' in test) {
    const ability = ABILITIES.find(({ key }) => key === test.save) ?? ABILITIES[0];
    return { label: t('raceSave', { ability: t(ability.labelKey) }), bonus: savingThrowBonus(data, ability.key) };
  }
  const skill = SKILLS.find(({ key }) => key === test.skill) ?? SKILLS[0];
  return { label: t(skill.labelKey), bonus: skillBonus(data, skill) };
}

export type Outcome = 'triumph' | 'saved' | 'again' | 'caught';

/** A natural 20 always saves, a natural 1 never does. In between, a lucky die throws a failure again. */
export function outcomeOf({
  natural, total, difficulty, rerolls,
}: { natural: number; total: number; difficulty: number; rerolls: number }): Outcome {
  if (natural === 20) return 'triumph';
  if (natural === 1) return 'caught';
  if (total >= difficulty) return 'saved';
  return rerolls > 0 ? 'again' : 'caught';
}
