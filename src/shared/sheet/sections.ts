import type { TranslationKey } from '@/shared/i18n';
import type { TileId } from './tileLayout';
import type { SheetData } from './types';

type SheetSection = {
  id: TileId;
  label: string;
  labelKey: TranslationKey;
  foldable?: false;
};

/** Navigation labels and fold support for the sheet's tile anchors. */
export const SECTIONS: readonly SheetSection[] = [
  {
    id: 'header', label: 'Identité', labelKey: 'identityNav', foldable: false,
  },
  {
    id: 'combat',
    label: 'Combat',
    labelKey: 'combat',
    foldable: false,
  },
  {
    id: 'caracteristiques',
    label: 'Caractéristiques',
    labelKey: 'abilityScores',
    foldable: false,
  },
  { id: 'armes', label: 'Armes', labelKey: 'weapons' },
  { id: 'capacites', label: 'Capacités', labelKey: 'featuresNav' },
  { id: 'emplacements_sorts', label: 'Emplacements', labelKey: 'slots' },
  { id: 'sorts', label: 'Sorts', labelKey: 'spellsPanelName' },
  { id: 'pieces', label: 'Pièces', labelKey: 'coins' },
  { id: 'equipement', label: 'Équipement', labelKey: 'equipmentPanelName' },
  { id: 'maitrises', label: 'Maîtrises', labelKey: 'proficienciesNav' },
  { id: 'quetes', label: 'Quêtes', labelKey: 'questsNav' },
  { id: 'notes', label: 'Notes', labelKey: 'notes' },
];

/** The short name of a block, as in the navigation. */
export const sectionLabelKey = (id: TileId) => SECTIONS.find((section) => section.id === id)!.labelKey;

/** The sheet field holding one section's fold state. */
export const foldField = (id: string) => `section_${id}_replie`;

/** Folds or unfolds every block that can be. */
export const withSectionsFolded = (data: SheetData, visible: readonly TileId[], folded: boolean): SheetData => ({
  ...data,
  ...Object.fromEntries(SECTIONS.filter(({ id, foldable }) => foldable !== false && visible.includes(id)).map(({ id }) => [foldField(id), String(folded)])),
});

/** The anchor a jump link points at. */
export const sectionAnchor = (id: string) => `section-${id}`;
