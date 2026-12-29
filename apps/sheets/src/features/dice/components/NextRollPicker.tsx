import { t } from '@/shared/i18n';
import type { RollMode } from '@chroniques/dice-core';
import { Segments } from '@chroniques/ui/controls';
import { useNextRoll } from '../context/NextRollContext';

/** From the worst to the best, as on a scale. */
const MODES = [
  { value: 'desavantage', labelKey: 'disadvantage' },
  { value: 'normal', labelKey: 'normalRoll' },
  { value: 'avantage', labelKey: 'advantage' },
] as const satisfies readonly { value: RollMode; labelKey: string }[];

/** Chooses how the next d20 is rolled, before clicking it. */
export default function NextRollPicker() {
  const next = useNextRoll();
  return <Segments label={t('nextRoll')} hint={t('nextRollHint')} value={next.mode} options={MODES.map(({ value, labelKey }) => ({ value, label: t(labelKey) }))} onPick={next.setMode} onBand />;
}
