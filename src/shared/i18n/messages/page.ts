/** The page: the band, the blocks and what they roll. */
export const page = {
  // The band
  classAndLevel: { fr: '{className} de niveau {level}', en: 'Level {level} {className}' },
  editIdentity: { fr: 'Modifier l’identité', en: 'Edit identity' },
  editHitPoints: { fr: 'Modifier les points de vie', en: 'Edit hit points' },
  editDefense: { fr: 'Modifier la défense', en: 'Edit defense' },
  editNotes: { fr: 'Modifier les notes', en: 'Edit notes' },
  armorClassEdit: { fr: 'Classe d’armure {value}, modifier', en: 'Armor class {value}, edit' },
  hitPointsOutOf: { fr: '/ {maximum} PV', en: '/ {maximum} HP' },
  temporaryAmount: { fr: '+{amount} temporaires', en: '+{amount} temporary' },
  hitPointAmount: { fr: 'Points de vie à retirer ou à rendre', en: 'Hit points to take or give back' },
  healing: { fr: 'Soins', en: 'Heal' },
  temporary: { fr: 'Temporaires', en: 'Temporary' },
  rollTheSave: { fr: 'Lancer la sauvegarde', en: 'Roll the save' },

  // Any block
  modify: { fr: 'Modifier', en: 'Edit' },
  editNamed: { fr: 'Modifier : {name}', en: 'Edit: {name}' },
  orderRows: { fr: 'Ordonner', en: 'Reorder' },
  orderRowsOf: { fr: 'Ordonner : {title}', en: 'Reorder: {title}' },
  readCard: { fr: 'Lire le détail', en: 'Read the details' },
  foldCard: { fr: 'Replier', en: 'Fold' },
  keepAtHand: { fr: 'Garder sous la main', en: 'Keep at hand' },
  putAway: { fr: 'Ranger', en: 'Put away' },
  putAwayList: { fr: 'Rangé :', en: 'Put away:' },
  seeOnAidedd: { fr: 'Voir sur AideDD', en: 'See on AideDD' },
  unspecified: { fr: 'Non précisé', en: 'Not specified' },

  // Supplies
  spend: { fr: 'Dépenser', en: 'Spend' },
  giveBack: { fr: 'Rendre', en: 'Give back' },
  spendNamed: { fr: 'Dépenser : {name}', en: 'Spend: {name}' },
  restoreNamed: { fr: 'Rendre : {name}', en: 'Give back: {name}' },
  supplyLeft: { fr: '{name} : {left} sur {total}', en: '{name}: {left} of {total}' },

  // Checks
  proficientSave: { fr: 'Sauvegarde maîtrisée', en: 'Proficient save' },
  sortByAbility: { fr: 'Trier par carac.', en: 'Sort by ability' },
  sortByName: { fr: 'Trier par nom', en: 'Sort by name' },

  // Attacks and features
  noAbility: { fr: 'Aucune', en: 'None' },
  rollBoth: { fr: 'Lancer les deux', en: 'Roll both' },
  emptyWeapons: { fr: 'Aucune arme. Ajoutez-en une pour lancer ses attaques d’ici.', en: 'No weapon yet. Add one to roll its attacks from here.' },
  features: { fr: 'Capacités', en: 'Features' },
  alwaysActive: { fr: 'Toujours actives', en: 'Always active' },
  neverRecovers: { fr: 'Sans repos', en: 'No recovery' },
  perShortRest: { fr: '{amount} par repos court', en: '{amount} per short rest' },
  emptyFeatures: { fr: 'Ajoutez ce que votre classe et votre espèce vous apportent.', en: 'Add what your class and species give you.' },
  castsSpellsQuestion: { fr: 'Ce personnage lance des sorts ?', en: 'Does this character cast spells?' },

  // Magic
  magicBlock: { fr: 'Magie', en: 'Magic' },
  editCasting: { fr: 'Régler l’incantation', en: 'Set up spellcasting' },
  editSlots: { fr: 'Régler les emplacements de sorts', en: 'Set up spell slots' },
  editSlotsOf: { fr: 'Niveau {level}, régler les emplacements de sorts', en: 'Level {level}, set up spell slots' },
  spellSaveDcEdit: { fr: 'DD de sauvegarde {value}, régler l’incantation', en: 'Spell save DC {value}, set up spellcasting' },
  slotsOfLevel: { fr: 'Emplacements de niveau {level}', en: 'Level {level} slots' },
  withoutLevel: { fr: 'Sans niveau', en: 'No level' },
  levelShort: { fr: 'Niv. {level}', en: 'Lvl {level}' },
  exhausted: { fr: 'Épuisé', en: 'Exhausted' },
  noSlotLeft: { fr: 'Plus d’emplacement', en: 'No slot left' },
  spendSlotFor: { fr: '{name} : dépenser un emplacement de niveau {level}', en: '{name}: spend a level {level} slot' },
  noSlotFor: { fr: '{name} : plus d’emplacement', en: '{name}: no slot left' },
  bonusAction: { fr: 'Action bonus', en: 'Bonus action' },
  reaction: { fr: 'Réaction', en: 'Reaction' },
  component: { fr: 'Composante', en: 'Component' },

  // The bag
  bag: { fr: 'Sac', en: 'Bag' },
  atHand: { fr: 'Sous la main', en: 'At hand' },
  editCoins: { fr: 'Modifier les pièces : {coins}', en: 'Edit coins: {coins}' },
  emptyBag: { fr: 'Le sac est vide.', en: 'The bag is empty.' },
  magicItems: { fr: 'Objets liés', en: 'Attuned items' },
  addBagNotes: { fr: 'Ajouter des notes', en: 'Add notes' },
  editBagNotes: { fr: 'Modifier ces notes', en: 'Edit these notes' },

  // The story
  proficiencies: { fr: 'Maîtrises', en: 'Proficiencies' },
  languages: { fr: 'Langues', en: 'Languages' },
  idealLabel: { fr: 'Idéal', en: 'Ideal' },
  bondLabel: { fr: 'Lien', en: 'Bond' },
  flawLabel: { fr: 'Défaut', en: 'Flaw' },
  quests: { fr: 'Quêtes', en: 'Quests' },
  closedQuests: { fr: 'Quêtes closes :', en: 'Closed quests:' },
  emptyStory: { fr: 'Décrivez son allure, ses idéaux ou ses défauts.', en: 'Describe their looks, ideals, or flaws.' },
  emptyProficiencies: { fr: 'Aucune maîtrise notée.', en: 'No proficiency noted.' },
  emptyQuests: { fr: 'Aucune quête en cours.', en: 'No quest in progress.' },
  emptyNotes: { fr: 'Rien pour l’instant.', en: 'Nothing yet.' },

  // The chapters of a phone
  chapters: { fr: 'Chapitres de la fiche', en: 'Sheet chapters' },
  chapterChecks: { fr: 'Tests', en: 'Checks' },
  chapterCombat: { fr: 'Combat', en: 'Combat' },
  chapterStory: { fr: 'Histoire', en: 'Story' },
} as const;
