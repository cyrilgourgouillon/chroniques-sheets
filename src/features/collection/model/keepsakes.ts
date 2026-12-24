import { DAY_SIGHTS, NIGHT_SIGHTS, PARTY_SIGHTS } from '@/features/appearance/pixels/sights';

/** What the search understands and never offers. */
export const WORD_KEEPSAKES = ['meow', 'abracadabra', 'tavern', 'mimic', 'cheat', 'dracarys', 'nox', 'mellon', 'yeepee', 'answer', 'dog', 'insult'] as const;
/** What only happens to who plays. */
export const EVENT_KEEPSAKES = ['jail', 'box', 'visit', 'moth', 'hamster', 'lostEye', 'marshmallow', 'whelp', 'nothing', 'grave', 'race', 'credits', 'code'] as const;
export const SIGHT_KEEPSAKES = [...NIGHT_SIGHTS, ...DAY_SIGHTS, ...PARTY_SIGHTS] as const;

export type WordKeepsake = (typeof WORD_KEEPSAKES)[number];
export type EventKeepsake = (typeof EVENT_KEEPSAKES)[number];
export type SightKeepsake = (typeof SIGHT_KEEPSAKES)[number];
export type Keepsake = SightKeepsake | WordKeepsake | EventKeepsake | 'cat';

export const KEEPSAKES: readonly Keepsake[] = [...SIGHT_KEEPSAKES, 'cat', ...WORD_KEEPSAKES, ...EVENT_KEEPSAKES];
/** It takes the rarest dice, which nobody is expected to have: neither is this. */
export const RAREST_SIGHT: Keepsake = 'totality';
/** What everybody can find. */
export const COMMON_KEEPSAKES = KEEPSAKES.filter((keepsake) => keepsake !== RAREST_SIGHT);

/** The first time, and who was there. */
export interface Memory {
  on: string;
  who: string;
}

export type Memories = Readonly<Partial<Record<Keepsake, Memory>>>;

/** Whatever is stored, only what the notebook knows is kept. */
export function normalizeMemories(stored: unknown): Memories {
  if (!stored || typeof stored !== 'object') return {};
  const source = stored as Record<string, unknown>;
  return Object.fromEntries(KEEPSAKES.flatMap((keepsake) => {
    const memory = source[keepsake];
    if (!memory || typeof memory !== 'object') return [];
    const { on, who } = memory as Record<string, unknown>;
    return typeof on === 'string' && Number.isFinite(Date.parse(on)) ? [[keepsake, { on, who: typeof who === 'string' ? who : '' }]] : [];
  }));
}
