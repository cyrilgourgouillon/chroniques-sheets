import {
  EVENT_KEEPSAKES, WORD_KEEPSAKES, type EventKeepsake, type Memories, type WordKeepsake,
} from '@/features/collection/model/keepsakes';

type Clue = Record<'fr' | 'en', string>;

/** What the door tells of the secrets still to be found. */
const CLUES: Record<WordKeepsake | EventKeepsake, Clue> = {
  meow: { fr: 'Appelez-le comme vous appelleriez n’importe quel autre. Il viendra peut-être.', en: 'Call it as you would any other of its kind. It may come.' },
  abracadabra: { fr: 'Le plus vieux mot des magiciens. Il rate une fois sur une.', en: 'The oldest word of all wizards. It fails every single time.' },
  tavern: { fr: 'Toutes les aventures y commencent. Demandez l’endroit par son nom.', en: 'Every adventure starts there. Ask for the place by its name.' },
  mimic: { fr: 'Ce n’est pas un coffre. Dites ce que c’est.', en: 'It is not a chest. Say what it is.' },
  cheat: { fr: 'Le dé n’aime pas ça. Avouez, pour voir.', en: 'The die does not like it. Confess, and see.' },
  dracarys: { fr: 'Une mère l’a appris à ses trois enfants. Les villes s’en souviennent.', en: 'A mother taught it to her three children. Cities still remember.' },
  nox: { fr: 'En latin, c’est la nuit. Un autre mot rallume.', en: 'In Latin, it is the night. Another word brings the light back.' },
  mellon: { fr: 'Vous l’avez déjà dit, puisque la porte est ouverte.', en: 'You have already said it, since the door is open.' },
  yeepee: { fr: 'Un cri de joie. Ne lésinez pas sur les e.', en: 'A cry of joy. Be generous with the e’s.' },
  answer: { fr: 'La réponse à la grande question. Un nombre, rien de plus.', en: 'The answer to the great question. A number, nothing more.' },
  dog: { fr: 'Un petit chien, noir et brun. Les dés en gros carrés portent son nom.', en: 'A small dog, black and brown. The dice made of big squares bear its name.' },
  jail: { fr: 'Un dé qui échoue deux fois de suite finit mal.', en: 'A die that fails twice in a row ends badly.' },
  moth: { fr: 'Dépensez tout. Quelque chose vivait au fond de la bourse.', en: 'Spend it all. Something was living at the bottom of the purse.' },
  box: { fr: 'Frappez au d20 comme à une porte. Une fois par face.', en: 'Knock on the d20 as you would on a door. Once for each face.' },
  visit: { fr: 'Taisez-vous une minute ou deux. Il aime les tables calmes.', en: 'Be quiet for a minute or two. It likes a calm table.' },
  hamster: { fr: 'Un rôdeur ne voyageait jamais sans son hamster. Portez son nom.', en: 'A ranger never travelled without his hamster. Bear his name.' },
  lostEye: { fr: 'Portez le nom de la liche qui a perdu une main, et le reste.', en: 'Bear the name of the lich who lost a hand, and more.' },
  marshmallow: { fr: 'Le feu de camp aime qu’on s’occupe de lui.', en: 'The campfire likes to be taken care of.' },
  grave: { fr: 'Trois fois non, et la colline vous attend. Ne vous pressez pas.', en: 'No, three times over, and the hill awaits. Do not hurry.' },
  race: { fr: 'Un vieux magicien l’a crié sur un pont. Trois points d’exclamation, pas un de moins.', en: 'An old wizard cried it on a bridge: run. Three exclamation marks, not one less.' },
  credits: { fr: 'Quelqu’un a laissé son cœur tout en bas de la page.', en: 'Someone left their heart at the very bottom of the page.' },
};

const HIDDEN = [...WORD_KEEPSAKES, ...EVENT_KEEPSAKES];

/** One secret still to be found, another one each time that the door opens. Null when nothing is left. */
export function clueAt(memories: Memories, turn: number): Clue | null {
  const missing = HIDDEN.filter((keepsake) => !memories[keepsake]);
  return missing.length ? CLUES[missing[turn % missing.length]] : null;
}
