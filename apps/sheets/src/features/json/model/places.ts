import { rowTitleField, ROW_LISTS, type RowListKey } from '@/shared/sheet/rowLists';
import { sectionAnchor } from '@/shared/sheet/sections';
import { ADDED_FIELDS } from '@chroniques/portrait';
import type { JsonPath } from './tree';

const block = (id: string) => `#${sectionAnchor(id)}`;
const field = (name: string) => `[data-field="${name}"]`;
const inBand = (selector: string) => `#sheet-band ${selector}`;

const ROWS: Record<string, RowListKey> = {
  weapons: 'armes', classFeatures: 'capacites', quests: 'quetes', 'spells.known': 'sorts', 'equipment.inventory': 'inventaire', 'equipment.magicItems': 'liens_magiques',
};

/**
 * Where the page shows each part of the JSON, or has the button that changes it when only a window does. A name comes
 * before the shorter ones that it starts with. What is neither on the page nor behind one of its buttons has no place.
 */
const PLACES: readonly (readonly [name: string, ...places: string[]])[] = [
  ['character.identity', inBand('.who > div')],
  ['character.appearance.avatar', inBand('.who-portrait')],
  ['character.appearance.description', field('apparence'), block('header')],
  ['character.background.personality', field('trait_personnalite'), block('header')],
  ['character.background.ideal', field('ideal'), block('header')],
  ['character.background.bond', field('lien'), block('header')],
  ['character.background.flaw', field('defaut'), block('header')],
  ['character', block('header')],
  ['characteristics.skills', block('competences')],
  ['characteristics.proficiencyBonus', inBand('.stats dl')],
  ['characteristics', block('caracteristiques')],
  ['life.hitPoints', inBand('.hp-gauge')],
  ['life.hitDice', inBand('.hp-gauge')],
  ['life.deathSaves', inBand('.death'), inBand('.hp-gauge')],
  ['life.inspiration', inBand('.spark')],
  ['life', inBand('.who > div')],
  ['combat.armorClass', inBand('.shield')],
  ['combat.shield', inBand('.shield')],
  ['combat.initiative', inBand('.stats > div')],
  ['combat.speed', inBand('.stats dl')],
  ['combat.size', inBand('.shield')],
  ['combat.passivePerception', inBand('.stats dl')],
  ['combat.turn', '.turn'],
  ['combat', inBand('.state-list')],
  ['spells.casting', `${block('sorts')} .fact-button`],
  ['spells', block('sorts')],
  ['spellSlots', block('sorts')],
  ['proficiencies', block('maitrises')],
  ['equipment.currency', `${block('equipement')} .coins`, block('equipement')],
  ['equipment.notes', `${block('equipement')} .bag-notes`],
  ['equipment', block('equipement')],
  ['notes', block('notes')],
  ['companions', inBand('.companion-faces')],
  ...ADDED_FIELDS.map((name) => [`other.${name}`, inBand('.who-portrait')] as const),
];

/** What to look for on the page for a value of the JSON, the most precise first. */
export function placesOf(path: JsonPath): string[] {
  const name = path.join('.');
  const list = Object.entries(ROWS).find(([key]) => name.startsWith(`${key}.`));
  if (list) {
    const [key, rows] = list;
    return [field(rowTitleField(rows, Number(path[key.split('.').length]))), block(ROW_LISTS[rows].section)];
  }
  const [first, kind, own] = path;
  const [, ...places] = PLACES.find(([key]) => name === key || name.startsWith(`${key}.`)) ?? [''];
  if (first !== 'characteristics' || !own) return places;
  return [kind === 'skills' ? `[data-skill="${own}"]` : field(own), ...places];
}
