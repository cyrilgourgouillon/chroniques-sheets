import {
  EVENT_KEEPSAKES, WORD_KEEPSAKES, type EventKeepsake, type Memories, type WordKeepsake,
} from './keepsakes';

type Clue = Record<'fr' | 'en', string>;

/** What the notebook and the door tell of the secrets still to be found. */
export const SECRET_CLUES: Record<WordKeepsake | EventKeepsake, Clue> = {
  meow: { fr: 'Il reconnaîtrait sa propre voix même au milieu du vacarme.', en: 'He would recognise his own voice even in the middle of the racket.' },
  abracadabra: { fr: 'Tout apprenti connaît cette vieille formule. Certains finissent par coasser.', en: 'Every apprentice knows this old spell. Some end up croaking.' },
  tavern: { fr: 'Avant la première quête, c’est souvent là qu’on essuie les chopes.', en: 'Before the first quest, this is usually where the mugs get wiped.' },
  mimic: { fr: 'Les vieilles serrures grincent. Celle-ci mâche.', en: 'Old locks creak. This one chews.' },
  cheat: { fr: 'Le dé sait reconnaître la main qui décide pour lui.', en: 'The die knows when a hand makes up its mind for it.' },
  dracarys: { fr: 'Dans la langue d’une reine, le feu tenait en un souffle.', en: 'In a queen’s tongue, fire fit into a single breath.' },
  nox: { fr: 'Les Romains avaient un mot pour ce qui tombe quand la dernière lampe s’éteint.', en: 'The Romans had a word for what falls when the last lamp goes out.' },
  mellon: { fr: 'La pierre répond dans la langue des elfes à ceux qui se présentent en amis.', en: 'The stone answers in the tongue of the Elves to those who come as friends.' },
  yeepee: { fr: 'La joie fait un drôle d’écho autour d’un p.', en: 'Joy makes a curious echo around a p.' },
  answer: { fr: 'La machine avait trouvé la réponse depuis longtemps. La question, elle, se faisait attendre.', en: 'The machine had found the answer long ago. The question was still keeping everyone waiting.' },
  dog: { fr: 'Les pattes du petit chien tiennent dans quelques carrés. Il porte le nom d’un seul.', en: 'The little dog’s paws fit inside a few squares. He is named after just one.' },
  insult: { fr: 'Un barde n’a pas besoin d’épée. Il suffit de lui demander d’être désagréable.', en: 'A bard needs no sword. Just ask for something unpleasant.' },
  jail: { fr: 'Le premier faux pas se pardonne. Au suivant, le dé entend un verrou claquer.', en: 'The first stumble is forgiven. At the next, the die hears a lock click shut.' },
  moth: { fr: 'Au fond de la bourse, quelque chose attend qu’on lui fasse de la place.', en: 'Something at the bottom of the purse is waiting for a little room.' },
  box: { fr: 'Le dé qui indique le chemin a autant de faces que la serrure a de crans.', en: 'The die that shows the way has as many faces as the lock has pins.' },
  visit: { fr: 'Il s’approche quand la table a oublié de bouger.', en: 'He comes closer when the table forgets to move.' },
  hamster: { fr: 'Le nom de ce rôdeur évoque une épée et une poche qui remue.', en: 'This ranger’s name brings to mind a sword and a pocket that wriggles.' },
  lostEye: { fr: 'Certaines reliques ont gardé le nom de leur maître. L’une d’elles vous regarde encore.', en: 'Some relics still bear their master’s name. One of them is still watching you.' },
  marshmallow: { fr: 'À force de remuer les braises, on finit par y faire dorer autre chose.', en: 'Stir the embers long enough and you might end up toasting something else.' },
  whelp: { fr: 'Un trésor finit toujours par attirer quelqu’un. Même un tout petit quelqu’un.', en: 'A hoard always ends up attracting someone. Even a very small someone.' },
  nothing: { fr: 'Vingt faces, douze, dix, huit, six, quatre… Et en dessous ?', en: 'Twenty faces, twelve, ten, eight, six, four… And below that?' },
  grave: { fr: 'Sur la colline, les pierres portent les noms de ceux que la troisième chance a abandonnés.', en: 'On the hill, the stones bear the names of those whose third chance failed them.' },
  race: { fr: 'Sur le pont, le magicien n’a eu le temps que d’un mot. L’écho a claqué trois fois.', en: 'On the bridge, the wizard had time for just one word. Its echo rang out three times.' },
  credits: { fr: 'On a oublié un battement tout en bas de la page.', en: 'A single beat was left at the very bottom of the page.' },
  code: { fr: 'Haut, haut… La suite se transmet de manette en manette depuis des générations.', en: 'Up, up… The rest has been handed down from gamepad to gamepad for generations.' },
};

const HIDDEN = [...WORD_KEEPSAKES, ...EVENT_KEEPSAKES];

/** One secret still to be found, another one each time that the door opens. Null when nothing is left. */
export function clueAt(memories: Memories, turn: number): Clue | null {
  const missing = HIDDEN.filter((keepsake) => !memories[keepsake]);
  return missing.length ? SECRET_CLUES[missing[turn % missing.length]] : null;
}
