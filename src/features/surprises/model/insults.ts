import type { Language } from '@/shared/i18n';
import { ABILITIES } from '@/shared/sheet/abilities';
import { fieldInteger } from '@/shared/sheet/fieldText';
import type { SheetData } from '@/shared/sheet/types';

type Verse = Readonly<Record<Language, string>>;
type Ability = (typeof ABILITIES)[number]['key'];

/** What a bard has to say of each ability, once it is somebody's lowest. `{score}` is what it is worth. */
const VERSES: Record<Ability, readonly Verse[]> = {
  force: [
    { fr: 'Avec {score} en Force, c’est ton sac qui te porte.', en: 'With {score} in Strength, your backpack is the one carrying you.' },
    { fr: 'Tu as perdu un bras de fer contre une fougère. Elle n’a pas forcé.', en: 'You lost an arm wrestling match to a fern. It was not even trying.' },
    { fr: 'Quand tu enfonces une porte, elle demande si tout va bien.', en: 'When you try to break down a door, it asks if you are all right.' },
    { fr: 'Ton épée a demandé à être confiée à quelqu’un d’autre.', en: 'Your sword has asked to be given to somebody else.' },
  ],
  dexterite: [
    { fr: 'Avec {score} en Dextérité, tu trébuches sur les ombres.', en: 'With {score} in Dexterity, you trip over shadows.' },
    { fr: 'Le village d’à côté t’a entendu arriver discrètement.', en: 'The next village over heard you sneaking up.' },
    { fr: 'Tu as raté une chaise. Tu étais déjà assis dessus.', en: 'You missed a chair. You were already sitting on it.' },
    { fr: 'Les pièges se sentent coupables. Ils te préviennent, maintenant.', en: 'The traps feel guilty. They warn you now.' },
  ],
  constitution: [
    { fr: 'Avec {score} en Constitution, un courant d’air compte comme une rencontre.', en: 'With {score} in Constitution, a draught counts as an encounter.' },
    { fr: 'Tu as attrapé un rhume en lisant le mot « marais ».', en: 'You caught a cold from reading the word “swamp”.' },
    { fr: 'Le guérisseur t’a fait une carte de fidélité. Elle est pleine.', en: 'The healer gave you a loyalty card. It is full.' },
    { fr: 'Même la soupe de l’auberge tient mieux debout que toi.', en: 'Even the soup at the inn stands up better than you do.' },
  ],
  intelligence: [
    { fr: 'Avec {score} en Intelligence, tu négocies avec les portes. Et tu perds.', en: 'With {score} in Intelligence, you haggle with doors. And you lose.' },
    { fr: 'Le flagelleur mental t’a rendu ton cerveau. Il n’avait plus faim.', en: 'The mind flayer gave your brain back. It was no longer hungry.' },
    { fr: 'On t’a donné une carte. Tu as cherché le roi de cœur.', en: 'They handed you a map. You asked which suit was trumps.' },
    { fr: 'Tu as demandé son nom au squelette. Trois fois.', en: 'You asked the skeleton for its name. Three times.' },
  ],
  sagesse: [
    { fr: 'Avec {score} en Sagesse, tu as caressé le coffre qui respirait.', en: 'With {score} in Wisdom, you petted the chest that was breathing.' },
    { fr: 'Tu as suivi la lumière au bout du tunnel. C’était le dragon.', en: 'You followed the light at the end of the tunnel. It was the dragon.' },
    { fr: 'Un gobelin t’a vendu ta propre bourse. Deux fois.', en: 'A goblin sold you your own purse. Twice.' },
    { fr: 'On a crié « piège ! ». Tu as demandé où, en marchant dessus.', en: 'Someone shouted “trap!”. You asked where, while standing on it.' },
  ],
  charisme: [
    { fr: 'Avec {score} en Charisme, même ton miroir regarde ailleurs.', en: 'With {score} in Charisma, even your mirror looks the other way.' },
    { fr: 'Ton cheval dit à tout le monde qu’il voyage seul.', en: 'Your horse tells everyone that it travels alone.' },
    { fr: 'Tu as essayé de charmer une statue. Elle est partie.', en: 'You tried to charm a statue. It left.' },
    { fr: 'Les mendiants te donnent une pièce pour que tu avances.', en: 'Beggars give you a coin so that you keep walking.' },
  ],
};

/** Nothing is written yet: that too can be made fun of. */
const ON_NOBODY: readonly Verse[] = [
  { fr: 'Ta fiche est encore plus vide que ta bourse. Reviens quand tu sauras qui tu es.', en: 'Your sheet is even emptier than your purse. Come back when you know who you are.' },
  { fr: 'Je cherche ton point faible. Pour l’instant, c’est tout le reste.', en: 'I am looking for your weak spot. So far, it is everything else.' },
];

/** Somebody without a weakness is hard to like. */
const ON_THE_PERFECT: readonly Verse[] = [
  { fr: 'Aucune faiblesse ? Alors c’est ta personnalité.', en: 'No weakness at all? Then it must be your personality.' },
  { fr: 'Rien sous {score}. Tu dois être épuisant en soirée.', en: 'Nothing below {score}. You must be exhausting at parties.' },
];
const PERFECT = 14;

/** What the bard sings this time. Each one asked for is another one, and the abilities as low as each other take turns. */
export function insultFor(data: SheetData, turn: number): Verse {
  const scores = ABILITIES.map(({ key }) => ({ key, score: fieldInteger(data[key]) })).filter(({ score }) => score > 0);
  const lowest = Math.min(...scores.map(({ score }) => score));
  const weakest = scores.filter(({ score }) => score === lowest);
  let verses = ON_NOBODY;
  if (weakest.length) verses = lowest >= PERFECT ? ON_THE_PERFECT : weakest.flatMap(({ key }) => VERSES[key]);
  const { fr, en } = verses[turn % verses.length];
  const filled = (text: string) => text.replace('{score}', String(lowest));
  return { fr: filled(fr), en: filled(en) };
}
