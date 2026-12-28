import { readRollExpressions } from '@/features/dice';
import { t } from '@/shared/i18n';
import { useSheet } from '@/shared/sheet/SheetContext';
import { INVENTORY } from '@/shared/sheet/sheetLists';
import {
  Fold, Folds, NumberLine, Section,
} from '../fields';
import RollsEditor from '../RollsEditor';
import { rollsSummary } from '../summaries';
import KeepAtHand from './KeepAtHand';

export default function ItemPanel({ row }: { row: number }) {
  const { data } = useSheet();
  const at = (column: string) => INVENTORY.field(row, column);
  return (
    <>
      <Section><NumberLine label={t('quantity')} field={at('quantite')} /></Section>
      <Folds>
        <Fold title={t('diceToRoll')} summary={rollsSummary(data, at('jets'))}><RollsEditor field={at('jets')} suggestion={t('rollNameHint')} /></Fold>
        <KeepAtHand field={at('combat')} fallback={readRollExpressions(data, at('jets')).length > 0} hint={t('keepItemAtHandHint')} />
      </Folds>
    </>
  );
}
