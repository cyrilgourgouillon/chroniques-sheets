/** What a rest rarely shows. */
export const NIGHT_SIGHTS = ['shootingStars', 'fullMoon', 'northernLights', 'bloodMoon'] as const;
export const DAY_SIGHTS = ['dragon', 'crow', 'butterfly', 'cube'] as const;
export type NightSight = (typeof NIGHT_SIGHTS)[number];
export type DaySight = (typeof DAY_SIGHTS)[number];
/** Where the party is sometimes found, rather than at the inn. */
export const PARTY_SIGHTS = ['snow', 'bivouac', 'village', 'dungeon', 'peak', 'baths', 'totality'] as const;
export type PartySight = (typeof PARTY_SIGHTS)[number];

/** One rest out of so many has something to tell. */
export const REST_PER_SIGHT = 5;

const LARGE_PRIME = 2147483647;
/** From 0 to 1, always the same for a text, and far from what a text that hardly differs gives. */
export function scramble(text: string) {
  const number = [...text].reduce((sum, letter) => (sum * 48271 + (letter.codePointAt(0) ?? 0)) % LARGE_PRIME, 1);
  // The decimals of a large sine follow no order: two nights in a row have nothing in common.
  const spread = Math.sin(number) * 43758.5453;
  return spread - Math.floor(spread);
}

/**
 * What this rest shows, if anything. The moment itself decides, not chance: opening the panel again
 * at the same moment of the game does not change the sky. What nobody has seen yet comes first: a game does not last
 * long enough to wait for chance to show everything.
 */
export function sightOf<Sight>(sights: readonly Sight[], moment: string, isKnown: (sight: Sight) => boolean = () => false): Sight | null {
  const unseen = sights.filter((sight) => !isKnown(sight));
  const choice = unseen.length ? unseen : sights;
  return choice[Math.floor(scramble(moment) * REST_PER_SIGHT * choice.length)] ?? null;
}

/** Which of the friends comes along this time. */
export const friendOf = <Friend>(friends: readonly Friend[], moment: string): Friend | null => friends[Math.floor(scramble(`friend|${moment}`) * friends.length)] ?? null;

/** Where the cat sleeps tonight: most often by the fire, sometimes on the blanket, and now and then on a head. */
export function bedOf(moment: string): 'fire' | 'blanket' | 'head' {
  const share = scramble(`bed|${moment}`);
  if (share < 0.55) return 'fire';
  return share < 0.85 ? 'blanket' : 'head';
}
