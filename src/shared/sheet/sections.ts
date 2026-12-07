/**
 * Every section of the sheet, in the order it appears on the page.
 *
 * The ids match the ones the panels are built with, so this list drives both the
 * jump nav and "tout replier". Adding a panel means adding it here too — the two
 * places are deliberately separate because most panels are not interchangeable
 * components, they are hand-written blocks.
 */
export const SECTIONS = [
  {
    id: 'combat',
    label: 'Combat',
    labelKey: 'combat' as const,
    foldable: false,
  },
  {
    id: 'caracteristiques',
    label: 'Caractéristiques',
    labelKey: 'abilityScores' as const,
    foldable: false,
  },
  { id: 'armes', label: 'Armes', labelKey: 'weapons' as const },
  { id: 'capacites', label: 'Capacités', labelKey: 'featuresNav' as const },
  { id: 'emplacements_sorts', label: 'Emplacements', labelKey: 'slots' as const },
  { id: 'sorts', label: 'Sorts', labelKey: 'spellsPanelName' as const },
  { id: 'pieces', label: 'Pièces', labelKey: 'coins' as const },
  { id: 'equipement', label: 'Équipement', labelKey: 'equipmentPanelName' as const },
  { id: 'maitrises', label: 'Maîtrises', labelKey: 'proficienciesNav' as const },
  { id: 'quetes', label: 'Quêtes', labelKey: 'questsNav' as const },
  { id: 'notes', label: 'Notes', labelKey: 'notes' as const },
];

/** The sheet field holding one section's fold state. */
export const foldField = (id) => `section_${id}_replie`;

/** The anchor a jump link points at. */
export const sectionAnchor = (id) => `section-${id}`;
