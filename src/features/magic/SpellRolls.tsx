import { RollExpressionFields, RollExpressionName } from '@/features/dice';
import { useSheet } from '@/shared/sheet/SheetContext';
import { SPELLS } from '@/shared/sheet/sheetLists';

export function SpellRollFields({ row }: { row: number }) {
  const { data } = useSheet();
  const name = String(data[SPELLS.field(row, 'nom')] ?? '');
  return <RollExpressionFields field={SPELLS.field(row, 'jets')} name={name} />;
}

export const SpellRollName = RollExpressionName;
