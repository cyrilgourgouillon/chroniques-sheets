export type TranslateControl = (
  key: 'rollPercentileTens' | 'rollPercentileOnes' | 'rollDie' | 'rerollThisDie',
  values?: Record<string, number>,
) => string;
