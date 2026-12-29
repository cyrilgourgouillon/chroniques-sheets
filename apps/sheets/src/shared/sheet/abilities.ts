import { getLanguage, inBothLanguages, t } from '@/shared/i18n';
import { normalized } from '@/shared/utils/normalized';

export const ABILITIES = [
  { key: 'force', labelKey: 'strengthLabel' as const, shortKey: 'strengthShort' as const },
  { key: 'dexterite', labelKey: 'dexterity' as const, shortKey: 'dexterityShort' as const },
  { key: 'constitution', labelKey: 'constitution' as const, shortKey: 'constitutionShort' as const },
  { key: 'intelligence', labelKey: 'intelligence' as const, shortKey: 'intelligenceShort' as const },
  { key: 'sagesse', labelKey: 'wisdom' as const, shortKey: 'wisdomShort' as const },
  { key: 'charisme', labelKey: 'charisma' as const, shortKey: 'charismaShort' as const },
];

const SHORTEST_ABILITY_NAME = 3;

/** The ability a player means by `dex`, `DEXT`, `dextérité` or `dexterity`. Three letters tell them apart. */
export function findAbility(name: string) {
  const start = normalized(name).trim();
  if (start.length < SHORTEST_ABILITY_NAME) return undefined;
  return ABILITIES.find(({ labelKey }) => normalized(inBothLanguages(labelKey)).split(' ').some((label) => label.startsWith(start)));
}

export const SKILLS = [
  {
    key: 'athletisme', labelKey: 'athletics' as const, ability: 'force',
  },
  {
    key: 'acrobaties', labelKey: 'acrobaticsSkill' as const, ability: 'dexterite',
  },
  {
    key: 'discretion', labelKey: 'stealth' as const, ability: 'dexterite',
  },
  {
    key: 'escamotage', labelKey: 'sleightOfHand' as const, ability: 'dexterite',
  },
  {
    key: 'arcanes', labelKey: 'arcana' as const, ability: 'intelligence',
  },
  {
    key: 'histoire', labelKey: 'historySkill' as const, ability: 'intelligence',
  },
  {
    key: 'investigation', labelKey: 'investigation' as const, ability: 'intelligence',
  },
  {
    key: 'nature', labelKey: 'nature' as const, ability: 'intelligence',
  },
  {
    key: 'religion', labelKey: 'religion' as const, ability: 'intelligence',
  },
  {
    key: 'dressage', labelKey: 'animalHandling' as const, ability: 'sagesse',
  },
  {
    key: 'intuition', labelKey: 'insight' as const, ability: 'sagesse',
  },
  {
    key: 'medecine', labelKey: 'medicine' as const, ability: 'sagesse',
  },
  {
    key: 'perception', labelKey: 'perception' as const, ability: 'sagesse',
  },
  {
    key: 'survie', labelKey: 'survival' as const, ability: 'sagesse',
  },
  {
    key: 'intimidation', labelKey: 'intimidation' as const, ability: 'charisme',
  },
  {
    key: 'persuasion', labelKey: 'persuasion' as const, ability: 'charisme',
  },
  {
    key: 'representation', labelKey: 'performance' as const, ability: 'charisme',
  },
  {
    key: 'tromperie', labelKey: 'deception' as const, ability: 'charisme',
  },
];

export type SkillSortOrder = 'name' | 'ability';

export const sortSkills = (skills: typeof SKILLS, order: SkillSortOrder = 'name') => {
  const language = getLanguage();
  const abilityOrder = new Map(ABILITIES.map(({ key }, index) => [key, index]));
  return [...skills].sort((left, right) => {
    if (order === 'ability') {
      const abilityDifference = (abilityOrder.get(left.ability) ?? Infinity)
        - (abilityOrder.get(right.ability) ?? Infinity);
      if (abilityDifference !== 0) return abilityDifference;
    }
    return t(left.labelKey).localeCompare(t(right.labelKey), language, { sensitivity: 'base' });
  });
};
