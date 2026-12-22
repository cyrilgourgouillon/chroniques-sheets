import { inBothLanguages, t, type TranslationKey } from '@/shared/i18n';
import { normalized } from './search';

const DAMAGE_TYPES = [
  'acidDamage', 'bludgeoning', 'coldDamage', 'fireDamage', 'forceDamage', 'lightningDamage', 'necroticDamage', 'piercing', 'poisonDamage', 'psychicDamage',
  'radiantDamage', 'slashing', 'thunderDamage',
] as const satisfies readonly TranslationKey[];

/** Resisted or doubled, as it is written or as it is said. */
const HALF = /^\/\s*2$|^(?:moitie|demi|resist\w*|half)$/;
const DOUBLE = /^[x×*]\s*2$|^(?:double|vulnerab\w*)$/;
const LINKING_WORDS = new Set(['de', 'du', 'd', 'degats', 'en', 'of', 'damage']);

export interface DamageWords {
  type?: string;
  /** Applied to the number typed, rounded down. */
  factor: 0.5 | 1 | 2;
}

/** `feu`, `/2`, `de froid moitié`: what may follow a number of damage. Null as soon as a word means something else. */
export function readDamageWords(text: string): DamageWords | null {
  const words = normalized(text).replace(/([/x×*])\s*2(?=\s|$)/g, ' $12 ').split(/[\s']+/).filter(Boolean);
  const read: DamageWords = { factor: 1 };
  for (const word of words) {
    const type = DAMAGE_TYPES.find((key) => normalized(inBothLanguages(key)).split(' ').includes(word));
    if (HALF.test(word)) read.factor = 0.5;
    else if (DOUBLE.test(word)) read.factor = 2;
    else if (type && !read.type) read.type = t(type).toLocaleLowerCase();
    else if (!LINKING_WORDS.has(word)) return null;
  }
  return read;
}
