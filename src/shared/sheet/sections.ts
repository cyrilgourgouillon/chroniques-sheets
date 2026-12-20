import type { TranslationKey } from '@/shared/i18n';
import type { TileId } from './tileLayout';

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

/** The sheet field holding one section's fold state. */
export const foldField = (id: string) => `section_${id}_replie`;

/** The anchor a jump link points at. */
export const sectionAnchor = (id: string) => `section-${id}`;
