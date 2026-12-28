import { useState } from 'react';
import { recoveryText } from '@/features/campaign/model/recoveryText';
import { t } from '@/shared/i18n';
import { fieldText } from '@/shared/sheet/fieldText';
import { classFeatureRecovery, classFeatureUsage } from '@/shared/sheet/model/classFeatureUsage';
import { useSheet, useSheetField } from '@/shared/sheet/SheetContext';
import { CLASS_FEATURES } from '@/shared/sheet/sheetLists';
import type { SheetData } from '@/shared/sheet/types';
import {
  Choice, Fold, Folds, Line, Stepper, Write,
} from '../fields';
import RollsEditor from '../RollsEditor';
import { firstWords, rollsSummary } from '../summaries';
import KeepAtHand from './KeepAtHand';

type Rhythm = 'short' | 'long' | 'never' | 'custom';

/** The three usual ways to get uses back. Anything else is set rest by rest. */
function rhythmOf(data: SheetData, row: number): Rhythm {
  const [short, long] = (['court', 'long'] as const).map((rest) => classFeatureRecovery(data, row, rest).mode);
  if (short === 'all' && long === 'all') return 'short';
  if (short === 'none' && long === 'all') return 'long';
  return short === 'none' && long === 'none' ? 'never' : 'custom';
}

const REST_KEYS = { court: 'afterShortRest', long: 'afterLongRest' } as const;

export default function FeaturePanel({ row, isNew }: { row: number; isNew: boolean }) {
  const { data, apply, update } = useSheet();
  const at = (column: string) => CLASS_FEATURES.field(row, column);
  const usage = classFeatureUsage(data, row);
  const [maximum, setMaximum] = useSheetField(at('usages_max'));
  const [custom, setCustom] = useState(() => rhythmOf(data, row) === 'custom');
  const setRhythm = (rhythm: string) => {
    setCustom(rhythm === 'custom');
    if (rhythm === 'custom') return;
    apply((sheet) => ({
      ...sheet, [at('recup_court')]: rhythm === 'short' ? 'all' : 'none', [at('recup_long')]: rhythm === 'never' ? 'none' : 'all',
    }));
  };
  const amounts = [{ value: 'none', label: t('restoreNothing') }, { value: 'partial', label: t('restoreSome') }, { value: 'all', label: t('restoreEverything') }];
  return (
    <Folds>
      <Fold title={t('uses')} summary={usage ? t(usage.maximum > 1 ? 'severalUses' : 'oneUse', { count: usage.maximum }) : t('alwaysActiveOne')} start={isNew}>
        <Choice
          big
          label={t('uses')}
          value={usage ? 'limited' : 'always'}
          options={[
            { value: 'limited', label: t('limitedUses'), detail: t('limitedUsesHint') },
            { value: 'always', label: t('alwaysActiveOne'), detail: t('alwaysActiveHint') },
          ]}
          onPick={(value) => update(at('innee'), String(value === 'always'))}
        />
        {usage && <Line label={t('numberOfUses')}><Stepper label={t('numberOfUses')} value={maximum} min={1} placeholder="1" onChange={setMaximum} /></Line>}
      </Fold>
      {usage && (
        <Fold title={t('featureRecovery')} summary={recoveryText(data, row) || t('never')}>
          <Choice
            label={t('featureRecovery')}
            value={custom ? 'custom' : rhythmOf(data, row)}
            options={[
              { value: 'short', label: t('shortRest') }, { value: 'long', label: t('longRest') }, { value: 'never', label: t('never') }, { value: 'custom', label: t('customRecovery') },
            ]}
            onPick={setRhythm}
          />
          {custom && (['court', 'long'] as const).map((rest) => {
            const { mode } = classFeatureRecovery(data, row, rest);
            const label = t(REST_KEYS[rest]);
            const amountField = at(`recup_${rest}_quantite`);
            return (
              <div className="custom-rest" key={rest}>
                <p>{label}</p>
                <Choice label={label} value={mode} options={amounts} onPick={(next) => update(at(`recup_${rest}`), next)} />
                {mode === 'partial' && <Stepper label={t('usesRestored', { rest: label })} value={fieldText(data[amountField])} min={1} placeholder="1" onChange={(value) => update(amountField, value)} />}
              </div>
            );
          })}
        </Fold>
      )}
      <Fold title={t('effect')} summary={firstWords(data[at('description')])}><Write label={t('effect')} field={at('description')} placeholder={t('featureEffectHint')} /></Fold>
      <Fold title={t('diceToRoll')} summary={rollsSummary(data, at('jets'))}><RollsEditor field={at('jets')} suggestion={t('rollNameHint')} /></Fold>
      <KeepAtHand field={at('combat')} />
    </Folds>
  );
}
