import {
  getLanguage, inBothLanguages, t, type TranslationKey,
} from '@/shared/i18n';
import { normalized } from '@/shared/utils/normalized';

export const ABILITIES = [
  { key: 'force', label: 'Force', labelKey: 'strengthLabel' as const },
  { key: 'dexterite', label: 'Dextérité', labelKey: 'dexterity' as const },
  { key: 'constitution', label: 'Constitution', labelKey: 'constitution' as const },
  { key: 'intelligence', label: 'Intelligence', labelKey: 'intelligence' as const },
  { key: 'sagesse', label: 'Sagesse', labelKey: 'wisdom' as const },
  { key: 'charisme', label: 'Charisme', labelKey: 'charisma' as const },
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
    key: 'athletisme', label: 'Athlétisme', labelKey: 'athletics' as const, ability: 'force',
  },
  {
    key: 'acrobaties', label: 'Acrobaties', labelKey: 'acrobaticsSkill' as const, ability: 'dexterite',
  },
  {
    key: 'discretion', label: 'Discrétion', labelKey: 'stealth' as const, ability: 'dexterite',
  },
  {
    key: 'escamotage', label: 'Escamotage', labelKey: 'sleightOfHand' as const, ability: 'dexterite',
  },
  {
    key: 'arcanes', label: 'Arcanes', labelKey: 'arcana' as const, ability: 'intelligence',
  },
  {
    key: 'histoire', label: 'Histoire', labelKey: 'historySkill' as const, ability: 'intelligence',
  },
  {
    key: 'investigation', label: 'Investigation', labelKey: 'investigation' as const, ability: 'intelligence',
  },
  {
    key: 'nature', label: 'Nature', labelKey: 'nature' as const, ability: 'intelligence',
  },
  {
    key: 'religion', label: 'Religion', labelKey: 'religion' as const, ability: 'intelligence',
  },
  {
    key: 'dressage', label: 'Dressage', labelKey: 'animalHandling' as const, ability: 'sagesse',
  },
  {
    key: 'intuition', label: 'Intuition', labelKey: 'insight' as const, ability: 'sagesse',
  },
  {
    key: 'medecine', label: 'Médecine', labelKey: 'medicine' as const, ability: 'sagesse',
  },
  {
    key: 'perception', label: 'Perception', labelKey: 'perception' as const, ability: 'sagesse',
  },
  {
    key: 'survie', label: 'Survie', labelKey: 'survival' as const, ability: 'sagesse',
  },
  {
    key: 'intimidation', label: 'Intimidation', labelKey: 'intimidation' as const, ability: 'charisme',
  },
  {
    key: 'persuasion', label: 'Persuasion', labelKey: 'persuasion' as const, ability: 'charisme',
  },
  {
    key: 'representation', label: 'Représentation', labelKey: 'performance' as const, ability: 'charisme',
  },
  {
    key: 'tromperie', label: 'Tromperie', labelKey: 'deception' as const, ability: 'charisme',
  },
];

export type SkillSortOrder = 'name' | 'ability';

export const SKILL_SORT_OPTIONS: { value: SkillSortOrder; label: string; labelKey: TranslationKey }[] = [
  { value: 'name', label: 'Nom', labelKey: 'name' as const },
  { value: 'ability', label: 'Caractéristique puis nom', labelKey: 'abilityThenName' as const },
];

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
