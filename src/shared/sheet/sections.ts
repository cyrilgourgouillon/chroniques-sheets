import type { TranslationKey } from '@/shared/i18n';
import type { TileId } from './tileLayout';

/** On a phone, the sheet is read one chapter at a time. */
export type Chapter = 'tests' | 'combat' | 'magie' | 'sac' | 'histoire';

/** The blocks of the page. The format also knows a few older ones, now part of these. */
export const SECTIONS = [
  { id: 'caracteristiques', labelKey: 'abilityScores' },
  { id: 'armes', labelKey: 'attacks' },
  { id: 'capacites', labelKey: 'features' },
  { id: 'sorts', labelKey: 'magicBlock' },
  { id: 'equipement', labelKey: 'bag' },
  { id: 'header', labelKey: 'character' },
  { id: 'maitrises', labelKey: 'proficiencies' },
  { id: 'quetes', labelKey: 'quests' },
  { id: 'notes', labelKey: 'notes' },
] as const satisfies readonly { id: TileId; labelKey: TranslationKey }[];

export type SectionId = typeof SECTIONS[number]['id'];

export const sectionLabelKey = (id: SectionId): TranslationKey => SECTIONS.find((section) => section.id === id)!.labelKey;

/** The anchor of a block on the page. */
export const sectionAnchor = (id: string) => `section-${id}`;
