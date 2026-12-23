/** What a rest rarely shows. */
export const NIGHT_SIGHTS = ['shootingStars', 'fullMoon', 'northernLights'] as const;
export const DAY_SIGHTS = ['dragon', 'crow', 'butterfly'] as const;
export type NightSight = (typeof NIGHT_SIGHTS)[number];
export type DaySight = (typeof DAY_SIGHTS)[number];

/** One rest out of so many has something to tell. */
export const REST_PER_SIGHT = 7;

const LARGE_PRIME = 2147483647;
/** From 0 to 1, always the same for a text, and far from what a text that hardly differs gives. */
function scramble(text: string) {
  const number = [...text].reduce((sum, letter) => (sum * 48271 + (letter.codePointAt(0) ?? 0)) % LARGE_PRIME, 1);
  // The decimals of a large sine follow no order: two nights in a row have nothing in common.
  const spread = Math.sin(number) * 43758.5453;
  return spread - Math.floor(spread);
}

/**
 * What this rest shows, if anything. The moment itself decides, not chance: opening the panel again
 * at the same moment of the game does not change the sky.
 */
export function sightOf<Sight>(sights: readonly Sight[], moment: string): Sight | null {
  return sights[Math.floor(scramble(moment) * REST_PER_SIGHT * sights.length)] ?? null;
}
