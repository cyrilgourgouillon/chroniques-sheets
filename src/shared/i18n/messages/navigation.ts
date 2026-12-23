export const navigation = {
  quickTourStart: { fr: 'Lancer le tour rapide', en: 'Start quick tour' },
  quickTourFirstCharacterTitle: { fr: 'Votre premier personnage !', en: 'Your first character!' },
  quickTourFirstCharacterPrompt: {
    fr: 'Vous venez de créer ou d’importer votre premier personnage. Voulez-vous découvrir l’application avec un tour rapide ?',
    en: 'You’ve just created or imported your first character. Would you like a quick tour of the app?',
  },
  quickTourPromptYes: { fr: 'Oui, lancer le tour', en: 'Yes, start the tour' },
  quickTourPromptNo: { fr: 'Non, merci', en: 'No, thanks' },
  quickTourProgress: { fr: 'Étape {current} sur {total}', en: 'Step {current} of {total}' },
  quickTourClose: { fr: 'Fermer', en: 'Close' },
  quickTourPrevious: { fr: 'Précédent', en: 'Previous' },
  quickTourNext: { fr: 'Suivant', en: 'Next' },
  quickTourFinish: { fr: 'Terminer', en: 'Finish' },
  quickTourBandTitle: { fr: 'En un coup d’œil', en: 'At a glance' },
  quickTourBandDescription: {
    fr: 'Tout ce qu’on vous demande à la table : CA, initiative, vitesse, inspiration et repos. Cliquez sur ce que vous voulez modifier : le nom, le portrait, la CA…',
    en: 'Everything the table asks for: AC, initiative, speed, inspiration, and rests. Click what you want to change: the name, the portrait, the AC…',
  },
  quickTourHitPointsTitle: { fr: 'Points de vie', en: 'Hit points' },
  quickTourHitPointsDescription: {
    fr: 'Écrivez un nombre, puis choisissez Dégâts, Soins ou Temporaires. À 0 PV, les sauvegardes contre la mort apparaissent ici.',
    en: 'Type a number, then choose Damage, Heal, or Temporary. At 0 HP, death saves show up here.',
  },
  quickTourAbilitiesTitle: { fr: 'Une forme de dé se lance', en: 'A die shape rolls' },
  quickTourAbilitiesDescription: {
    fr: 'Cliquez sur un bonus pour lancer le test ou la sauvegarde. Un hexagone plein signale une sauvegarde maîtrisée. À côté des compétences, un point signale une maîtrise, et deux une expertise.',
    en: 'Click a bonus to roll the check or the save. A filled hexagon marks a proficient save. Beside the skills, one dot marks a proficiency, and two an expertise.',
  },
  quickTourWeaponsTitle: { fr: 'Un nom s’ouvre', en: 'A name opens' },
  quickTourWeaponsDescription: {
    fr: 'Chaque arme montre son attaque et ses dégâts. Cliquez sur son nom pour lire son texte, la modifier ou la ranger.',
    en: 'Each weapon shows its attack and damage. Click its name to read its text, edit it, or put it away.',
  },
  quickTourSuppliesTitle: { fr: 'Un rond se dépense', en: 'A bead is spent' },
  quickTourSuppliesDescription: {
    fr: 'Plein, il est disponible. Vide, un clic le rend. Les repos rendent ce qui doit l’être.',
    en: 'Full, it is available. Empty, a click gives it back. Rests restore what they should.',
  },
  quickTourDiceTitle: { fr: 'Les dés, toujours là', en: 'Dice, always there' },
  quickTourDiceDescription: {
    fr: 'Choisissez avantage ou désavantage avant un d20, lancez un dé seul, ou ouvrez les jets libres, les favoris et l’historique.',
    en: 'Choose advantage or disadvantage before a d20, roll a single die, or open custom rolls, favorites, and history.',
  },
  quickTourSearchTitle: { fr: 'La recherche agit', en: 'The search acts' },
  quickTourSearchDescription: {
    fr: 'Tapez « épée », « -12 », « +10 po » ou « repos court » : elle trouve, et elle fait.',
    en: 'Type “sword”, “-12”, “+10 gp”, or “short rest”: it finds things, and does them.',
  },
  quickTourMenuTitle: { fr: 'Vos personnages et vos fichiers', en: 'Your characters and files' },
  quickTourMenuDescription: {
    fr: 'Changez de personnage, importez ou exportez une fiche, revenez en arrière dans l’historique, choisissez un thème et la place des blocs.',
    en: 'Switch characters, import or export a sheet, go back in history, and choose a theme and the place of each block.',
  },
} as const;
