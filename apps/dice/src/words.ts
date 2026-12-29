import type { Roll, RollMode } from '@chroniques/dice-core';
import type { useThrowAnimation } from '@chroniques/dice-react';
import type { Language } from './storage';

export type Translate = (fr: string, en: string) => string;

export const modeNames = (t: Translate): Record<RollMode, string> => ({
  normal: t('Normal', 'Normal'), avantage: t('Avantage', 'Advantage'), desavantage: t('Désavantage', 'Disadvantage'),
});
/** Beside a formula: a normal roll goes without saying. */
export const modeNote = (t: Translate, mode: RollMode) => (mode === 'normal' ? undefined : modeNames(t)[mode]);

export const criticalTitle = (t: Translate, critical: Roll['critical']) => (critical === 'reussite' ? t('Coup critique', 'Critical hit') : t('Échec critique', 'Critical failure'));

/** The result as screen readers announce it. */
export const announce = (t: Translate, { request, total, critical }: Roll) => [
  `${request.formula} : ${total}`, critical && criticalTitle(t, critical),
].filter(Boolean).join(', ');

type TranslateControl = Parameters<typeof useThrowAnimation>[2]['translate'];
export const dieLabels: Record<Language, TranslateControl> = {
  fr: (key, values) => ({
    rollDie: `Lancer le d${values?.sides}`,
    rollPercentileTens: 'Lancer les dizaines',
    rollPercentileOnes: 'Lancer les unités',
    rerollThisDie: `Relancer le d${values?.sides} (${values?.value})`,
  })[key],
  en: (key, values) => ({
    rollDie: `Roll d${values?.sides}`,
    rollPercentileTens: 'Roll tens',
    rollPercentileOnes: 'Roll ones',
    rerollThisDie: `Reroll d${values?.sides} (${values?.value})`,
  })[key],
};
