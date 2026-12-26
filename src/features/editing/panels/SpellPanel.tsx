import { isCantrip, SPELL_COMPONENTS } from '@/features/magic/model';
import { t } from '@/shared/i18n';
import { fieldText } from '@/shared/sheet/fieldText';
import { useSheet, useSheetField } from '@/shared/sheet/SheetContext';
import { SPELLS } from '@/shared/sheet/sheetLists';
import { normalized } from '@/shared/utils/normalized';
import { range } from '@/shared/utils/range';
import {
  Choice, Fold, Folds, PickOrType, Toggles, Write, type Option,
} from '../fields';
import RollsEditor from '../RollsEditor';
import { firstWords, rollsSummary } from '../summaries';
import KeepAtHand from './KeepAtHand';

const HIGHEST_LEVEL = 9;
/** `1 action` and `action` are the same answer. */
const withoutCount = (time: string) => normalized(time).replace(/^1\s+/, '').trim();

export default function SpellPanel({ row, isNew }: { row: number; isNew: boolean }) {
  const { data, apply } = useSheet();
  const at = (column: string) => SPELLS.field(row, column);
  const [time, setTime] = useSheetField(at('temps'));
  const [reach, setReach] = useSheetField(at('portee'));
  const castingTimes: Option[] = [
    { value: t('oneAction'), label: t('action') }, { value: t('bonusAction'), label: t('bonusAction') }, { value: t('oneReaction'), label: t('reaction') },
  ];
  const ranges: Option[] = [t('rangeSelf'), t('rangeTouch'), ...t('usualRanges').split(', ')].map((value) => ({ value, label: value }));
  const traits = [
    { field: at('concentration'), label: t('concentration') },
    { field: at('rituel'), label: t('ritual') },
    ...Object.entries(SPELL_COMPONENTS).map(([column, label]) => ({ field: at(column), label: t(label) })),
  ];
  const level = isCantrip(data, row) ? '0' : fieldText(data[at('niveau')]).trim();
  let levelSummary = t('toChoose');
  if (level === '0') levelSummary = t('cantripOne');
  else if (level) levelSummary = t('levelNumber', { level });
  const known = castingTimes.find(({ value }) => withoutCount(value) === withoutCount(time));
  return (
    <Folds>
      <Fold title={t('level')} summary={levelSummary} start={isNew}>
        <Choice
          label={t('level')}
          value={level}
          options={[{ value: '0', label: t('cantripShort') }, ...range(HIGHEST_LEVEL).map((index) => ({ value: String(index + 1), label: String(index + 1) }))]}
          onPick={(next) => apply((sheet) => ({ ...sheet, [at('niveau')]: next, [at('cantrip')]: String(next === '0') }))}
        />
      </Fold>
      <Fold title={t('castingTime')} summary={known?.label ?? (time || t('unspecified'))}>
        <PickOrType label={t('castingTime')} value={known?.value ?? time} options={castingTimes} placeholder="10 minutes" onPick={setTime} />
      </Fold>
      <Fold title={t('range')} summary={reach || t('unspecified')}>
        <PickOrType label={t('range')} value={reach} options={ranges} placeholder={t('rangeHint')} onPick={setReach} />
      </Fold>
      <Fold title={t('particulars')} summary={traits.filter(({ field }) => data[field] === 'true').map(({ label }) => label).join(', ') || t('noneYetFeminine')}><Toggles items={traits} /></Fold>
      <Fold title={t('effect')} summary={firstWords(data[at('notes')])}><Write label={t('effect')} field={at('notes')} placeholder={t('spellEffectHint')} /></Fold>
      <Fold title={t('diceToRoll')} summary={rollsSummary(data, at('jets'))}><RollsEditor field={at('jets')} suggestion={t('rollNameHint')} /></Fold>
      <KeepAtHand field={at('combat')} />
    </Folds>
  );
}
