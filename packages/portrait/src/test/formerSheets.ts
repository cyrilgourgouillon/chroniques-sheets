/** The answers of the workshop before 6.5.0. They never change: sheets have been written with them. */
const FORMER = {
  avatar_gender: ['male', 'female'],
  avatar_skin_color: ['default', 'porcelain', 'fair', 'tan', 'amber', 'brown', 'ebony', 'moss', 'teal', 'ocean', 'plum', 'rose', 'crimson', 'copper', 'gold', 'silver', 'charcoal', 'white'],
  avatar_hair_color: ['default', 'black', 'brown', 'blond', 'copper', 'silver', 'white', 'teal', 'plum', 'chestnut', 'ash', 'burgundy', 'pink', 'blue', 'ice', 'moss', 'lavender'],
  avatar_hair_style: ['default', 'short', 'long', 'curly', 'braids', 'bun', 'ponytail', 'mohawk', 'shaved'],
  avatar_beard_style: ['default', 'none', 'stubble', 'mustache', 'goatee', 'short', 'full', 'long', 'braided'],
  avatar_shirt_style: ['tunic', 'doublet', 'robe', 'armor', 'cape', 'tabard', 'coat', 'vest', 'mail'],
  avatar_shirt_color: ['crimson', 'coral', 'rose', 'plum', 'violet', 'navy', 'ocean', 'ice', 'teal', 'moss', 'lime', 'gold', 'sand', 'brown', 'steel', 'charcoal', 'black', 'white'],
  avatar_trousers_style: ['straight', 'puffy', 'leggings', 'shorts', 'greaves', 'cargo', 'skirt', 'kilt', 'riding'],
  avatar_trousers_color: ['plum', 'navy', 'brown', 'charcoal', 'sand', 'white', 'crimson', 'teal'],
  avatar_hat_style: ['none', 'cap', 'hood', 'wizard', 'crown', 'beret', 'helmet', 'circlet'],
  avatar_hat_color: ['gold', 'crimson', 'navy', 'moss', 'steel', 'black', 'white', 'plum'],
  avatar_glasses: ['none', 'clear', 'sun'],
  avatar_weapon: ['none', 'axe', 'sword_one', 'sword_two', 'bow', 'sword_shield', 'boxing', 'staff'],
  avatar_scene: ['auto', 'tower', 'forest', 'forge', 'tavern', 'steppe', 'road'],
  classe: ['Magicienne', 'Rôdeur', 'Guerrier', 'Barde', 'Moine', 'Clerc', ''],
  niveau: ['1', '5', '11', '17', ''],
} as const;
export const FORMER_RACES = ['human', 'elf', 'dwarf', 'halfling', 'gnome', 'orc', 'tiefling', 'dragonborn'] as const;

/** Always the same sheets for a species, with some answers missing, as in the files of the players. */
export function formerSheets(race: (typeof FORMER_RACES)[number], count = 40): Record<string, string>[] {
  let seed = 7919 * (FORMER_RACES.indexOf(race) + 1);
  const next = (below: number) => {
    seed = (seed * 48271) % 2147483647;
    return seed % below;
  };
  return Array.from({ length: count }, () => ({
    avatar_race: race,
    ...Object.fromEntries(Object.entries(FORMER).flatMap(([field, answers]) => {
      const answer = answers[next(answers.length)];
      return next(7) === 0 ? [] : [[field, answer]];
    })),
  }));
}
