import type { TranslationKey } from '@/shared/i18n';

interface PaletteExample {
  query: Record<'fr' | 'en', string>;
  meaningKey: TranslationKey;
  /** Short enough for the empty palette. */
  starter?: true;
}

/** One example for each thing the palette understands, by what the player wants. Shown under the empty field and in the help. */
export const PALETTE_EXAMPLE_GROUPS: readonly { titleKey: TranslationKey; examples: readonly PaletteExample[] }[] = [
  {
    titleKey: 'examplesRoll',
    examples: [
      { query: { fr: 'dégâts épée', en: 'damage sword' }, meaningKey: 'exampleAction' },
      { query: { fr: 'athlétisme av', en: 'athletics adv' }, meaningKey: 'exampleAdvantage', starter: true },
      { query: { fr: 'athlétisme dd 15', en: 'athletics dc 15' }, meaningKey: 'exampleTarget' },
      { query: { fr: 'épée x3', en: 'sword x3' }, meaningKey: 'exampleSeries' },
      { query: { fr: '2d6+3', en: '2d6+3' }, meaningKey: 'exampleDice', starter: true },
      { query: { fr: '1d8+{{dex}}', en: '1d8+{{dex}}' }, meaningKey: 'exampleAbility' },
      { query: { fr: 'dé de vie', en: 'hit die' }, meaningKey: 'exampleHitDie' },
      { query: { fr: 'encore', en: 'again' }, meaningKey: 'exampleAgain' },
      { query: { fr: 'nouveau tour', en: 'new turn' }, meaningKey: 'exampleTurn' },
    ],
  },
  {
    titleKey: 'examplesCount',
    examples: [
      { query: { fr: '-12', en: '-12' }, meaningKey: 'exampleDamage', starter: true },
      { query: { fr: '-12 feu', en: '-12 fire' }, meaningKey: 'exampleTypedDamage' },
      { query: { fr: '-12/2', en: '-12/2' }, meaningKey: 'exampleResistance' },
      { query: { fr: '+8 pv', en: '+8 hp' }, meaningKey: 'exampleHeal' },
      { query: { fr: 'pv 35', en: 'hp 35' }, meaningKey: 'exampleExact' },
      { query: { fr: '+5 temp', en: '+5 temp' }, meaningKey: 'exampleTemporary' },
      { query: { fr: '+1 emplacement 2', en: '+1 slot 2' }, meaningKey: 'exampleSlot' },
      { query: { fr: '+1 second souffle', en: '+1 second wind' }, meaningKey: 'exampleUse' },
      { query: { fr: '+empoisonné', en: '+poisoned' }, meaningKey: 'exampleState' },
      { query: { fr: '+empoisonné 3', en: '+poisoned 3' }, meaningKey: 'exampleTimedState' },
      { query: { fr: 'effet bénédiction 10', en: 'effect bless 10' }, meaningKey: 'exampleEffect' },
      { query: { fr: '-état', en: '-condition' }, meaningKey: 'exampleStateList' },
      { query: { fr: '+inspiration', en: '+inspiration' }, meaningKey: 'exampleInspiration' },
      { query: { fr: '+10 po', en: '+10 gp' }, meaningKey: 'exampleCoins', starter: true },
      { query: { fr: '-5 po', en: '-5 gp' }, meaningKey: 'examplePay' },
      { query: { fr: '20 po en pp', en: '20 gp in pp' }, meaningKey: 'exampleExchange' },
      { query: { fr: '-1 potion', en: '-1 potion' }, meaningKey: 'exampleStock' },
      { query: { fr: '+300 px', en: '+300 xp' }, meaningKey: 'exampleExperience' },
    ],
  },
  {
    titleKey: 'examplesWrite',
    examples: [
      { query: { fr: 'épée', en: 'sword' }, meaningKey: 'exampleName' },
      { query: { fr: '+ sort boule de feu', en: '+ spell fireball' }, meaningKey: 'exampleAdd', starter: true },
      { query: { fr: 'note le baron ment', en: 'note the baron lies' }, meaningKey: 'exampleNote' },
      { query: { fr: 'quête baron terminée', en: 'quest baron completed' }, meaningKey: 'exampleQuest' },
      { query: { fr: 'thème', en: 'theme' }, meaningKey: 'exampleTheme' },
      { query: { fr: '>', en: '>' }, meaningKey: 'exampleCommands', starter: true },
    ],
  },
];

/** The first ones to try. */
export const STARTER_EXAMPLES = PALETTE_EXAMPLE_GROUPS.flatMap(({ examples }) => examples).filter(({ starter }) => starter);
