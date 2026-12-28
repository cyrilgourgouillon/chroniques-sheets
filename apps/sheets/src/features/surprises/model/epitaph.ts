type Words = Record<'fr' | 'en', string>;

/** For who never wrote what would be their downfall. */
export const EPITAPHS: readonly Words[] = [
  { fr: 'Le plan était bon, sur le papier.', en: 'The plan was good, on paper.' },
  { fr: 'Il restait une potion. Au fond du sac.', en: 'There was one potion left. At the bottom of the bag.' },
  { fr: 'La lumière au bout du tunnel était un dragon.', en: 'The light at the end of the tunnel was a dragon.' },
  { fr: '« Et si on se séparait ? »', en: '“What if we split up?”' },
  { fr: 'Le levier disait pourtant de ne pas tirer.', en: 'And yet the lever said not to pull.' },
  { fr: 'Ce n’était pas un coffre.', en: 'It was not a chest.' },
];

const LONGEST = 140;

/** The first sentence, without the marks of its layout. */
function firstSentence(text: string) {
  const plain = text.replace(/[*_`#>~]+/g, '').replace(/^\s*(?:[-+]|\d+\.)\s+/gm, '').trim();
  const [line = ''] = plain.split(/\n+/);
  const [sentence = ''] = /^.*?[.!?…](?=\s|$)|^.+$/u.exec(line) ?? [];
  return sentence.trim();
}

/** Their own flaw is the best epitaph. Without one, always the same words for the same name. */
export function epitaphOf(flaw: string, name: string): Words {
  const own = firstSentence(flaw);
  if (own && own.length <= LONGEST) return { fr: `« ${own} »`, en: `“${own}”` };
  const seed = [...name].reduce((sum, letter) => sum + (letter.codePointAt(0) ?? 0), 0);
  return EPITAPHS[seed % EPITAPHS.length];
}
