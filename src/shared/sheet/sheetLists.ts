/**
 * The sheet's growable lists.
 *
 * Field keys are 1-based (`arme1_nom`), row indexes are 0-based everywhere in
 * the code. `rowFields(row)` lists every key a row owns, which is what adding
 * and removing rows shuffles around.
 */

export interface SheetList {
  key: string;
  defaultRows: number;
  field: (row: number, column: string) => string;
  rowFields: (row: number) => string[];
}

/** One field per row: `capacite3`. */
const singleFieldList = (key: string, defaultRows: number, prefix: string) => ({
  key,
  defaultRows,
  field: (row: number) => `${prefix}${row + 1}`,
  rowFields: (row: number) => [`${prefix}${row + 1}`],
});

/** Several named fields per row: `arme3_nom`. */
const multiFieldList = (key: string, defaultRows: number, prefix: string, fields: readonly string[]) => ({
  key,
  defaultRows,
  fields,
  field: (row: number, name: string) => `${prefix}${row + 1}_${name}`,
  rowFields: (row: number) => fields.map((name) => `${prefix}${row + 1}_${name}`),
});

export const WEAPONS = multiFieldList('armes', 6, 'arme', [
  'nom',
  'bonus',
  'bonus_degats',
  'degats',
  'degats_de',
  'type_degats',
  'botte',
  'proprietes',
  'maitrise',
  'caracteristique',
  'munition',
  'jets',
  'notes',
  'combat',
  'replie',
]);

// Keep the original `capaciteN` and `capacite_utiliseeN` keys so old sheets
// retain their titles and used state. New fields simply default to blank/false.
export const CLASS_FEATURES = {
  key: 'capacites',
  defaultRows: 8,
  field: (row: number, name = 'titre') => (name === 'titre' ? `capacite${row + 1}` : `capacite${row + 1}_${name}`),
  rowFields: (row: number) => [
    `capacite${row + 1}`,
    `capacite${row + 1}_description`,
    `capacite${row + 1}_innee`,
    `capacite${row + 1}_repos_court`,
    `capacite${row + 1}_repos_long`,
    `capacite${row + 1}_usages_max`,
    `capacite${row + 1}_usages_depenses`,
    `capacite${row + 1}_recup_court`,
    `capacite${row + 1}_recup_long`,
    `capacite${row + 1}_recup_court_quantite`,
    `capacite${row + 1}_recup_long_quantite`,
    `capacite${row + 1}_jets`,
    `capacite_utilisee${row + 1}`,
    `capacite${row + 1}_combat`,
    `capacite${row + 1}_replie`,
  ],
};

export const CLASS_FEATURES_USED = singleFieldList('capacites_utilisees', 8, 'capacite_utilisee');

export const SPELLS = multiFieldList('sorts', 8, 'sort', [
  'niveau',
  'nom',
  'temps',
  'portee',
  'cantrip',
  'concentration',
  'rituel',
  'verbale',
  'somatique',
  'materiel',
  'notes',
  'jets',
  'combat',
  'replie',
]);

export const INVENTORY = multiFieldList('inventaire', 1, 'inventaire', ['nom', 'quantite', 'jets', 'combat']);

export const MAGIC_ITEMS = singleFieldList('liens_magiques', 3, 'lien_magique');

/** Friends of the table: what their own sheet says of who they are, and nothing else of it. */
export const COMPANIONS = multiFieldList('compagnons', 1, 'compagnon', [
  'nom',
  'classe',
  'niveau',
  'espece',
  'avatar_gender',
  'avatar_race',
  'avatar_skin_color',
  'avatar_hair_style',
  'avatar_beard_style',
  'avatar_hair_color',
  'avatar_shirt_color',
  'avatar_shirt_style',
  'avatar_trousers_color',
  'avatar_trousers_style',
  'avatar_weapon',
  'avatar_hat_color',
  'avatar_hat_style',
  'avatar_glasses',
  'avatar_scene',
]);

/** Quests are never removed, only folded away — `replie` is that fold state. */
export const QUESTS = multiFieldList('quetes', 2, 'quete', [
  'titre',
  'statut',
  'pnj',
  'lieu',
  'recompense',
  'description',
  'notes',
  'replie',
]);
