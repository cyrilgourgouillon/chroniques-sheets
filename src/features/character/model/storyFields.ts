/** The free texts that describe the character, in the order the page shows them. */
export const STORY_FIELDS = [
  { field: 'apparence', labelKey: 'appearance', hintKey: 'appearanceHint' },
  { field: 'trait_personnalite', labelKey: 'personality', hintKey: 'personalityHint' },
  { field: 'ideal', labelKey: 'idealLabel', hintKey: 'idealHint' },
  { field: 'lien', labelKey: 'bondLabel', hintKey: 'bondHint' },
  { field: 'defaut', labelKey: 'flawLabel', hintKey: 'flawHint' },
] as const;

export const ARMOR_FIELDS = [
  { field: 'armures_legeres', labelKey: 'lightArmor' },
  { field: 'armures_intermediaires', labelKey: 'mediumArmor' },
  { field: 'armures_lourdes', labelKey: 'heavyArmor' },
  { field: 'armures_boucliers', labelKey: 'shields' },
] as const;

export const PROFICIENCY_FIELDS = [
  { field: 'armes_maitrises', labelKey: 'weapons', hintKey: 'weaponProficienciesHint' },
  { field: 'outils_maitrises', labelKey: 'tools', hintKey: 'toolProficienciesHint' },
  { field: 'langues', labelKey: 'languages', hintKey: 'languagesHint' },
] as const;
