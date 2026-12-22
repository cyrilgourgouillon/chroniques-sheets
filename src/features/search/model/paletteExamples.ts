import type { TranslationKey } from '@/shared/i18n';

/** One example for each thing the palette understands. Shown under the empty field and in the help. */
export const PALETTE_EXAMPLES: readonly { query: Record<'fr' | 'en', string>; meaningKey: TranslationKey; /** Short enough for the empty palette. */ starter?: true }[] = [
  { query: { fr: 'épée', en: 'sword' }, meaningKey: 'exampleName' },
  { query: { fr: 'dégâts épée', en: 'damage sword' }, meaningKey: 'exampleAction' },
  { query: { fr: 'athlétisme av', en: 'athletics adv' }, meaningKey: 'exampleAdvantage', starter: true },
  { query: { fr: '2d6+3', en: '2d6+3' }, meaningKey: 'exampleDice', starter: true },
  { query: { fr: '1d8+{{dex}}', en: '1d8+{{dex}}' }, meaningKey: 'exampleAbility' },
  { query: { fr: '-12', en: '-12' }, meaningKey: 'exampleDamage', starter: true },
  { query: { fr: '+8 pv', en: '+8 hp' }, meaningKey: 'exampleHeal' },
  { query: { fr: '+5 temp', en: '+5 temp' }, meaningKey: 'exampleTemporary' },
  { query: { fr: '+10 po', en: '+10 gp' }, meaningKey: 'exampleCoins', starter: true },
  { query: { fr: '-1 potion', en: '-1 potion' }, meaningKey: 'exampleStock' },
  { query: { fr: '+300 px', en: '+300 xp' }, meaningKey: 'exampleExperience' },
  { query: { fr: '+ sort boule de feu', en: '+ spell fireball' }, meaningKey: 'exampleAdd', starter: true },
  { query: { fr: '>', en: '>' }, meaningKey: 'exampleCommands', starter: true },
];
